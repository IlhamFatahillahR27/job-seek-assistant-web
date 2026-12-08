import type {
  ApplicationStatus,
  JobApplicationRecord,
  JobPlatform,
} from '../../shared/types/application'

export type AnalysisFilterMode = 'all' | 'with_analysis' | 'without_analysis'

export type ApplicationSortMode = 'newest' | 'oldest' | 'highest_score'

export interface ApplicationFilterCriteria {
  search: string
  status: 'all' | ApplicationStatus
  platform: 'all' | JobPlatform
  analysis: AnalysisFilterMode
  selectedDate: string | null
  dateFrom: string
  dateTo: string
  sort: ApplicationSortMode
}

export function createDefaultFilterCriteria(): ApplicationFilterCriteria {
  return {
    search: '',
    status: 'all',
    platform: 'all',
    analysis: 'all',
    selectedDate: null,
    dateFrom: '',
    dateTo: '',
    sort: 'newest',
  }
}

export function hasActiveFilters(criteria: ApplicationFilterCriteria): boolean {
  return Boolean(
    criteria.search.trim()
    || criteria.status !== 'all'
    || criteria.platform !== 'all'
    || criteria.analysis !== 'all'
    || criteria.selectedDate
    || criteria.dateFrom
    || criteria.dateTo,
  )
}

function parseTimeMs(iso: string | undefined): number {
  if (!iso) return 0
  const ms = Date.parse(iso)
  return Number.isNaN(ms) ? 0 : ms
}

export function filterAndSortApplications(
  records: JobApplicationRecord[],
  criteria: ApplicationFilterCriteria,
): JobApplicationRecord[] {
  const query = criteria.search.trim().toLowerCase()

  const filtered = records.filter((record) => {
    if (record.deletedAt) return false

    if (criteria.status !== 'all' && record.status !== criteria.status) {
      return false
    }

    if (criteria.platform !== 'all' && record.job.platform !== criteria.platform) {
      return false
    }

    if (criteria.analysis === 'with_analysis' && !record.analysis) {
      return false
    }
    if (criteria.analysis === 'without_analysis' && record.analysis) {
      return false
    }

    if (criteria.selectedDate && record.appliedDateLocal !== criteria.selectedDate) {
      return false
    }

    if (!criteria.selectedDate) {
      if (criteria.dateFrom && record.appliedDateLocal < criteria.dateFrom) {
        return false
      }
      if (criteria.dateTo && record.appliedDateLocal > criteria.dateTo) {
        return false
      }
    }

    if (query) {
      const haystack = [
        record.job.title,
        record.job.company,
        record.job.location ?? '',
        record.job.recruiterEmail ?? '',
        record.notes ?? '',
      ]
        .join(' ')
        .toLowerCase()

      if (!haystack.includes(query)) {
        return false
      }
    }

    return true
  })

  return filtered.sort((a, b) => {
    if (criteria.sort === 'oldest') {
      const dateCmp = a.appliedDateLocal.localeCompare(b.appliedDateLocal)
      if (dateCmp !== 0) return dateCmp
      return parseTimeMs(a.appliedAt) - parseTimeMs(b.appliedAt)
    }

    if (criteria.sort === 'highest_score') {
      const scoreA = a.analysis?.score ?? -1
      const scoreB = b.analysis?.score ?? -1
      if (scoreB !== scoreA) return scoreB - scoreA
      return parseTimeMs(b.appliedAt) - parseTimeMs(a.appliedAt)
    }

    // Default: newest
    const dateCmp = b.appliedDateLocal.localeCompare(a.appliedDateLocal)
    if (dateCmp !== 0) return dateCmp
    return parseTimeMs(b.appliedAt) - parseTimeMs(a.appliedAt)
  })
}

/**
 * Only allows http:// or https:// URLs to prevent XSS via javascript: or data: links.
 */
export function sanitizeExternalUrl(rawUrl?: string): string | null {
  const trimmed = rawUrl?.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return null
  }
  catch {
    return null
  }
}

function matchesDomain(host: string, domain: string): boolean {
  return host === domain || host.endsWith(`.${domain}`)
}

function matchesDomainLabel(host: string, label: string): boolean {
  const parts = host.split('.')
  // Match `<label>.<tld>` or `sub.<label>.<tld>` / `sub.<label>.co.<tld>`
  return parts.length >= 2 && (parts[parts.length - 2] === label || parts[parts.length - 3] === label)
}

export function inferPlatformFromUrl(rawUrl: string): JobPlatform | null {
  const safe = sanitizeExternalUrl(rawUrl)
  if (!safe) return null

  try {
    const host = new URL(safe).hostname.toLowerCase().replace(/^www\./, '')
    if (matchesDomain(host, 'linkedin.com')) return 'linkedin'
    if (matchesDomain(host, 'glints.com')) return 'glints'
    if (matchesDomainLabel(host, 'jobstreet') || matchesDomain(host, 'seek.com') || matchesDomainLabel(host, 'seek')) {
      return 'jobstreet'
    }
    if (matchesDomainLabel(host, 'indeed')) return 'indeed'
    if (matchesDomain(host, 'instagram.com')) return 'instagram'
    if (
      matchesDomain(host, 'greenhouse.io')
      || matchesDomain(host, 'lever.co')
      || matchesDomain(host, 'workable.com')
      || matchesDomain(host, 'ashbyhq.com')
      || host.startsWith('careers.')
      || host.startsWith('jobs.')
    ) {
      return 'custom'
    }
    return null
  }
  catch {
    return null
  }
}
