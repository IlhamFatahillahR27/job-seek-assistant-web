import {
  ALL_APPLICATION_STATUSES,
  type ApplicationStatus,
  type ApplicationSummaryIndex,
  type ApplicationsYearFile,
  type JobApplicationRecord,
} from '../../shared/types/application'

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'fbclid',
  'gclid',
  'ref',
  'refid',
  'trk',
  'trackingid',
  'source',
])

function normalizeTextToken(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
}

/**
 * Generates a deterministic deduplication key identical to the Extension contract:
 * - Normalized job URL (tracking params stripped, lowercase host, no trailing slash)
 * - Fallback to "company::title" when URL is absent or invalid.
 */
export function normalizeDedupeKey(job: { url?: string; company: string; title: string }): string {
  const rawUrl = job.url?.trim()
  if (rawUrl) {
    try {
      const parsed = new URL(rawUrl)
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        const cleanParams = new URLSearchParams()
        const entries = Array.from(parsed.searchParams.entries())
          .filter(([k]) => !TRACKING_PARAMS.has(k.toLowerCase()))
          .sort(([a], [b]) => a.localeCompare(b))

        for (const [k, v] of entries) {
          cleanParams.append(k, v)
        }

        const hostname = parsed.hostname.toLowerCase().replace(/^www\./, '')
        const pathname = parsed.pathname.replace(/\/+$/, '') || '/'
        const query = cleanParams.toString()
        return `${hostname}${pathname}${query ? `?${query}` : ''}`
      }
    }
    catch {
      // Invalid URL — fall through to company::title
    }
  }

  return `${normalizeTextToken(job.company)}::${normalizeTextToken(job.title)}`
}

function parseTimestampMs(iso: string | undefined): number {
  if (!iso) return 0
  const parsed = Date.parse(iso)
  return Number.isNaN(parsed) ? 0 : parsed
}

/**
 * Last-Write-Wins per record merge using `updatedAt` ISO 8601 UTC timestamp.
 * Preserves soft-deleted records (`deletedAt != null`) so deletes propagate safely across devices.
 */
export function mergeRecords(
  localRecords: JobApplicationRecord[],
  remoteRecords: JobApplicationRecord[],
): JobApplicationRecord[] {
  const merged = new Map<string, JobApplicationRecord>()

  for (const record of remoteRecords) {
    merged.set(record.id, record)
  }

  for (const local of localRecords) {
    const existing = merged.get(local.id)
    if (!existing) {
      merged.set(local.id, local)
      continue
    }

    const localUpdated = parseTimestampMs(local.updatedAt)
    const remoteUpdated = parseTimestampMs(existing.updatedAt)

    if (localUpdated >= remoteUpdated) {
      merged.set(local.id, local)
    }
  }

  return Array.from(merged.values()).sort((a, b) => {
    const appliedDiff = parseTimestampMs(b.appliedAt) - parseTimestampMs(a.appliedAt)
    if (appliedDiff !== 0) return appliedDiff
    return parseTimestampMs(b.updatedAt) - parseTimestampMs(a.updatedAt)
  })
}

export function createEmptyStatusCounts(): Record<ApplicationStatus, number> {
  const counts = {} as Record<ApplicationStatus, number>
  for (const status of ALL_APPLICATION_STATUSES) {
    counts[status] = 0
  }
  return counts
}

/**
 * Recomputes `jsa-summary-index.v1.json` strictly from active (`deletedAt == null`) records across all years.
 */
export function recomputeSummaryIndex(
  yearFiles: Record<number, ApplicationsYearFile>,
  nowIso: string = new Date().toISOString(),
): ApplicationSummaryIndex {
  const dailyCounts: Record<string, number> = {}
  const statusCounts = createEmptyStatusCounts()
  const dedupeMap: ApplicationSummaryIndex['dedupeMap'] = {}
  const activeYearsSet = new Set<number>()

  let totalApplications = 0

  // Process chronologically newest year first so dedupeMap points to the latest active application if duplicated
  const sortedYears = Object.keys(yearFiles)
    .map(y => Number.parseInt(y, 10))
    .filter(y => !Number.isNaN(y))
    .sort((a, b) => b - a)

  for (const year of sortedYears) {
    const file = yearFiles[year]
    if (!file) continue

    const sortedRecords = [...file.records].sort(
      (a, b) => parseTimestampMs(b.appliedAt) - parseTimestampMs(a.appliedAt),
    )

    for (const record of sortedRecords) {
      if (record.deletedAt) continue

      totalApplications += 1
      const recordYear = extractYearFromLocalDate(record.appliedDateLocal) ?? year
      activeYearsSet.add(recordYear)

      const dateKey = record.appliedDateLocal
      dailyCounts[dateKey] = (dailyCounts[dateKey] ?? 0) + 1

      if (Object.hasOwn(statusCounts, record.status)) {
        statusCounts[record.status] += 1
      }

      if (record.dedupeKey && !Object.hasOwn(dedupeMap, record.dedupeKey)) {
        dedupeMap[record.dedupeKey] = {
          applicationId: record.id,
          appliedDateLocal: record.appliedDateLocal,
          status: record.status,
          year: recordYear,
        }
      }
    }
  }

  return {
    schemaVersion: 1,
    updatedAt: nowIso,
    years: Array.from(activeYearsSet).sort((a, b) => b - a),
    totalApplications,
    dailyCounts,
    statusCounts,
    dedupeMap,
  }
}

export function extractYearFromLocalDate(appliedDateLocal: string): number | null {
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(appliedDateLocal)
  if (!match || !match[1]) return null
  return Number.parseInt(match[1], 10)
}

/**
 * Formats a Date into local YYYY-MM-DD (never UTC-shifted).
 */
export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  }
  catch {
    return 'UTC'
  }
}
