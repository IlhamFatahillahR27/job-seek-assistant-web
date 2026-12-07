export type ApplicationStatus =
  | 'applied'
  | 'screening'
  | 'interview'
  | 'technical_test'
  | 'offer'
  | 'rejected'
  | 'no_response'

export type ApplicationMethod =
  | 'gmail_extension_direct'
  | 'gmail_extension_draft'
  | 'portal_extension'
  | 'manual_dashboard'

export type JobPlatform =
  | 'linkedin'
  | 'glints'
  | 'jobstreet'
  | 'indeed'
  | 'instagram'
  | 'custom'
  | 'other'

export interface JobApplicationRecord {
  id: string                        // UUID v4
  schemaVersion: 1
  appliedAt: string                 // ISO 8601 UTC timestamp
  appliedDateLocal: string          // "YYYY-MM-DD" sesuai timezone lokal user (kunci Heatmap)
  timezone: string                  // contoh: "Asia/Jakarta"
  status: ApplicationStatus
  statusUpdatedAt: string           // ISO 8601 UTC
  method: ApplicationMethod
  source: 'extension' | 'dashboard'
  dedupeKey: string                 // Normalized URL atau "company::title"

  job: {
    title: string
    company: string
    url?: string
    platform: JobPlatform
    location?: string
    workplaceType?: 'Remote' | 'Hybrid' | 'On-site' | 'Unspecified'
    recruiterEmail?: string
    descriptionSnippet?: string     // Maks ~1.500 karakter
  }

  // Opsional: HANYA ada jika user telah menjalankan Analisa AI sebelum klik Applied
  analysis?: {
    score: number                   // 0 - 100
    matchLevel: 'High' | 'Moderate' | 'Low'
    summary: string
    matchedSkills: Array<{
      skill: string
      cvEvidenceSnippet: string
    }>
    missingSkills: Array<{
      missingRequirement: string
      importance: 'Crucial' | 'Preferred'
      mitigationAdvice: string
    }>
    interviewTips: string[]
    analyzedAt: string
    cvFileName?: string
  }

  // Metadata Pengiriman Email (Opsional — terisi jika melalui tab Email Extension)
  emailDispatch?: {
    recipientEmail: string
    subject: string
    action: 'direct' | 'draft'
    messageId?: string
    draftId?: string
    attachmentName?: string
    dispatchedAt: string
  }

  extensionVersion?: string         // Opsional, misal "1.3.0" (jika source === 'extension')
  notes?: string
  followUpDate?: string             // "YYYY-MM-DD" (Fase 2)
  createdAt: string                 // ISO 8601 UTC
  updatedAt: string                 // ISO 8601 UTC
  deletedAt?: string | null         // Soft delete untuk sinkronisasi aman
}

export interface ApplicationsYearFile {
  schemaVersion: 1
  year: number
  updatedAt: string
  records: JobApplicationRecord[]
}

export interface ApplicationSummaryIndex {
  schemaVersion: 1
  updatedAt: string
  years: number[]                   // Contoh: [2026, 2025]
  totalApplications: number         // Total record aktif (deletedAt == null)
  dailyCounts: Record<string, number> // Key: "YYYY-MM-DD" -> jumlah lamaran hari itu
  statusCounts: Record<ApplicationStatus, number>
  dedupeMap: Record<string, {       // Key: dedupeKey
    applicationId: string
    appliedDateLocal: string
    status: ApplicationStatus
    year: number
  }>
}

export interface GoogleUserProfile {
  sub: string
  email: string
  name: string
  picture?: string
}

export interface DriveFileMeta {
  id: string
  name: string
  modifiedTime: string
  size?: string
}

export const ALL_APPLICATION_STATUSES: readonly ApplicationStatus[] = [
  'applied',
  'screening',
  'interview',
  'technical_test',
  'offer',
  'rejected',
  'no_response',
] as const

export const SUMMARY_INDEX_FILENAME = 'jsa-summary-index.v1.json'

export function getYearFileName(year: number): string {
  return `jsa-applications-${year}.v1.json`
}

export function parseYearFromFileName(name: string): number | null {
  const match = /^jsa-applications-(\d{4})\.v1\.json$/.exec(name)
  if (!match || !match[1]) return null
  return Number.parseInt(match[1], 10)
}
