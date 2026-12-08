import {
  ALL_APPLICATION_STATUSES,
  type ApplicationMethod,
  type ApplicationStatus,
  type ApplicationSummaryIndex,
  type ApplicationsYearFile,
  type JobApplicationRecord,
  type JobPlatform,
} from '../../shared/types/application'
import { parseLocalDate } from './heatmap'

const VALID_STATUSES = new Set<string>(ALL_APPLICATION_STATUSES)
const VALID_PLATFORMS = new Set<JobPlatform>([
  'linkedin',
  'glints',
  'jobstreet',
  'indeed',
  'instagram',
  'custom',
  'other',
])
const VALID_METHODS = new Set<ApplicationMethod>([
  'gmail_extension_direct',
  'gmail_extension_draft',
  'portal_extension',
  'manual_dashboard',
])
const VALID_WORKPLACE_TYPES = new Set(['Remote', 'Hybrid', 'On-site', 'Unspecified'])
const VALID_MATCH_LEVELS = new Set(['High', 'Moderate', 'Low'])
const VALID_IMPORTANCES = new Set(['Crucial', 'Preferred'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined
}

function normalizeAnalysis(raw: unknown): JobApplicationRecord['analysis'] | undefined {
  if (!isRecord(raw)) return undefined
  const score = typeof raw.score === 'number' && Number.isFinite(raw.score)
    ? Math.max(0, Math.min(100, Math.round(raw.score)))
    : null
  if (score === null) return undefined

  const matchLevel = typeof raw.matchLevel === 'string' && VALID_MATCH_LEVELS.has(raw.matchLevel)
    ? (raw.matchLevel as 'High' | 'Moderate' | 'Low')
    : (score >= 75 ? 'High' : score >= 50 ? 'Moderate' : 'Low')

  const matchedSkills = Array.isArray(raw.matchedSkills)
    ? raw.matchedSkills
        .filter(isRecord)
        .filter(item => typeof item.skill === 'string')
        .map(item => ({
          skill: String(item.skill),
          cvEvidenceSnippet: typeof item.cvEvidenceSnippet === 'string' ? item.cvEvidenceSnippet : '',
        }))
    : []

  const missingSkills = Array.isArray(raw.missingSkills)
    ? raw.missingSkills
        .filter(isRecord)
        .filter(item => typeof item.missingRequirement === 'string')
        .map(item => ({
          missingRequirement: String(item.missingRequirement),
          importance: (typeof item.importance === 'string' && VALID_IMPORTANCES.has(item.importance)
            ? item.importance
            : 'Preferred') as 'Crucial' | 'Preferred',
          mitigationAdvice: typeof item.mitigationAdvice === 'string' ? item.mitigationAdvice : '',
        }))
    : []

  const interviewTips = Array.isArray(raw.interviewTips)
    ? raw.interviewTips.filter((tip): tip is string => typeof tip === 'string' && tip.trim().length > 0)
    : []

  return {
    score,
    matchLevel,
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    matchedSkills,
    missingSkills,
    interviewTips,
    analyzedAt: typeof raw.analyzedAt === 'string' ? raw.analyzedAt : new Date().toISOString(),
    cvFileName: asOptionalString(raw.cvFileName),
  }
}

function normalizeEmailDispatch(raw: unknown): JobApplicationRecord['emailDispatch'] | undefined {
  if (!isRecord(raw)) return undefined
  if (typeof raw.recipientEmail !== 'string' || typeof raw.subject !== 'string') {
    return undefined
  }

  return {
    recipientEmail: raw.recipientEmail,
    subject: raw.subject,
    action: raw.action === 'draft' ? 'draft' : 'direct',
    messageId: asOptionalString(raw.messageId),
    draftId: asOptionalString(raw.draftId),
    attachmentName: asOptionalString(raw.attachmentName),
    dispatchedAt: typeof raw.dispatchedAt === 'string' ? raw.dispatchedAt : new Date().toISOString(),
  }
}

/**
 * Runtime type guard & sanitizer for a single JobApplicationRecord downloaded from Drive or IndexedDB.
 * Returns null if critical identity fields (`id`, `appliedDateLocal`, `job.title`, `job.company`) are invalid.
 */
export function validateApplicationRecord(raw: unknown): JobApplicationRecord | null {
  if (!isRecord(raw)) return null
  if (typeof raw.id !== 'string' || !raw.id.trim()) return null
  if (typeof raw.appliedDateLocal !== 'string' || !parseLocalDate(raw.appliedDateLocal)) return null
  if (!isRecord(raw.job)) return null

  const title = typeof raw.job.title === 'string' ? raw.job.title.trim() : ''
  const company = typeof raw.job.company === 'string' ? raw.job.company.trim() : ''
  if (!title || !company) return null

  const status: ApplicationStatus = typeof raw.status === 'string' && VALID_STATUSES.has(raw.status)
    ? (raw.status as ApplicationStatus)
    : 'applied'

  const platform: JobPlatform = typeof raw.job.platform === 'string' && VALID_PLATFORMS.has(raw.job.platform as JobPlatform)
    ? (raw.job.platform as JobPlatform)
    : 'other'

  const method: ApplicationMethod = typeof raw.method === 'string' && VALID_METHODS.has(raw.method as ApplicationMethod)
    ? (raw.method as ApplicationMethod)
    : 'manual_dashboard'

  const source: 'extension' | 'dashboard' = raw.source === 'extension' ? 'extension' : 'dashboard'

  const fallbackIso = new Date().toISOString()
  const appliedAt = typeof raw.appliedAt === 'string' && !Number.isNaN(Date.parse(raw.appliedAt))
    ? raw.appliedAt
    : fallbackIso
  const createdAt = typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
    ? raw.createdAt
    : appliedAt
  const updatedAt = typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
    ? raw.updatedAt
    : createdAt
  const statusUpdatedAt = typeof raw.statusUpdatedAt === 'string' && !Number.isNaN(Date.parse(raw.statusUpdatedAt))
    ? raw.statusUpdatedAt
    : updatedAt

  const workplaceType = typeof raw.job.workplaceType === 'string' && VALID_WORKPLACE_TYPES.has(raw.job.workplaceType)
    ? (raw.job.workplaceType as 'Remote' | 'Hybrid' | 'On-site' | 'Unspecified')
    : 'Unspecified'

  const deletedAt = raw.deletedAt === null || raw.deletedAt === undefined
    ? null
    : (typeof raw.deletedAt === 'string' ? raw.deletedAt : null)

  return {
    id: raw.id.trim(),
    schemaVersion: 1,
    appliedAt,
    appliedDateLocal: raw.appliedDateLocal.trim(),
    timezone: typeof raw.timezone === 'string' && raw.timezone.trim() ? raw.timezone : 'UTC',
    status,
    statusUpdatedAt,
    method,
    source,
    dedupeKey: typeof raw.dedupeKey === 'string' ? raw.dedupeKey : '',
    job: {
      title,
      company,
      url: asOptionalString(raw.job.url),
      platform,
      location: asOptionalString(raw.job.location),
      workplaceType,
      recruiterEmail: asOptionalString(raw.job.recruiterEmail),
      descriptionSnippet: asOptionalString(raw.job.descriptionSnippet),
    },
    analysis: normalizeAnalysis(raw.analysis),
    emailDispatch: normalizeEmailDispatch(raw.emailDispatch),
    extensionVersion: asOptionalString(raw.extensionVersion),
    notes: asOptionalString(raw.notes),
    followUpDate: asOptionalString(raw.followUpDate),
    createdAt,
    updatedAt,
    deletedAt,
  }
}

/**
 * Validates and sanitizes an ApplicationsYearFile payload.
 * Throws if the root structure is not an object with an array `records` field.
 */
export function validateApplicationsYearFile(raw: unknown, expectedYear: number): ApplicationsYearFile {
  if (!isRecord(raw) || !Array.isArray(raw.records)) {
    throw new Error(`Invalid year file format for ${expectedYear}: expected JSON object with records array`)
  }

  const validRecords: JobApplicationRecord[] = []
  for (const item of raw.records) {
    const normalized = validateApplicationRecord(item)
    if (normalized) {
      validRecords.push(normalized)
    }
  }

  const year = typeof raw.year === 'number' && Number.isInteger(raw.year) && raw.year >= 2000 && raw.year <= 2100
    ? raw.year
    : expectedYear

  const updatedAt = typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
    ? raw.updatedAt
    : new Date().toISOString()

  return {
    schemaVersion: 1,
    year,
    updatedAt,
    records: validRecords,
  }
}

/**
 * Validates an ApplicationSummaryIndex payload. Returns null if malformed.
 */
export function validateSummaryIndex(raw: unknown): ApplicationSummaryIndex | null {
  if (!isRecord(raw)) return null
  if (!Array.isArray(raw.years)) return null
  if (typeof raw.totalApplications !== 'number' || !Number.isFinite(raw.totalApplications)) return null
  if (!isRecord(raw.dailyCounts) || !isRecord(raw.statusCounts) || !isRecord(raw.dedupeMap)) return null

  const years = raw.years
    .filter((y): y is number => typeof y === 'number' && Number.isInteger(y))
    .sort((a, b) => b - a)

  const dailyCounts: Record<string, number> = {}
  for (const [dateKey, count] of Object.entries(raw.dailyCounts)) {
    if (parseLocalDate(dateKey) && typeof count === 'number' && Number.isFinite(count) && count >= 0) {
      dailyCounts[dateKey] = Math.floor(count)
    }
  }

  const statusCounts = {} as Record<ApplicationStatus, number>
  for (const status of ALL_APPLICATION_STATUSES) {
    const val = raw.statusCounts[status]
    statusCounts[status] = typeof val === 'number' && Number.isFinite(val) && val >= 0
      ? Math.floor(val)
      : 0
  }

  const dedupeMap: ApplicationSummaryIndex['dedupeMap'] = {}
  for (const [key, entry] of Object.entries(raw.dedupeMap)) {
    if (!isRecord(entry)) continue
    if (
      typeof entry.applicationId === 'string'
      && typeof entry.appliedDateLocal === 'string'
      && typeof entry.status === 'string'
      && VALID_STATUSES.has(entry.status)
      && typeof entry.year === 'number'
      && Number.isInteger(entry.year)
    ) {
      dedupeMap[key] = {
        applicationId: entry.applicationId,
        appliedDateLocal: entry.appliedDateLocal,
        status: entry.status as ApplicationStatus,
        year: entry.year,
      }
    }
  }

  return {
    schemaVersion: 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    years,
    totalApplications: Math.max(0, Math.floor(raw.totalApplications)),
    dailyCounts,
    statusCounts,
    dedupeMap,
  }
}
