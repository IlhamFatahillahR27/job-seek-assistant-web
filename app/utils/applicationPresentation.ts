import type {
  ApplicationStatus,
  JobPlatform,
} from '../../shared/types/application'

export const ALL_JOB_PLATFORMS: readonly JobPlatform[] = [
  'linkedin',
  'glints',
  'jobstreet',
  'indeed',
  'instagram',
  'custom',
  'other',
] as const

export const ALL_WORKPLACE_TYPES = [
  'Remote',
  'Hybrid',
  'On-site',
  'Unspecified',
] as const

export function getStatusBadgeClasses(status: ApplicationStatus): string {
  switch (status) {
    case 'applied':
      return 'border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300'
    case 'screening':
      return 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900/70 dark:bg-sky-950/60 dark:text-sky-300'
    case 'interview':
      return 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/70 dark:bg-violet-950/60 dark:text-violet-300'
    case 'technical_test':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300'
    case 'offer':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300'
    case 'rejected':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300'
    case 'no_response':
      return 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
  }
}

export function getPlatformBadgeClasses(platform: JobPlatform): string {
  switch (platform) {
    case 'linkedin':
      return 'bg-sky-100/90 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
    case 'glints':
      return 'bg-amber-100/90 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
    case 'jobstreet':
      return 'bg-blue-100/90 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300'
    case 'indeed':
      return 'bg-indigo-100/90 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
    case 'instagram':
      return 'bg-pink-100/90 text-pink-800 dark:bg-pink-950/70 dark:text-pink-300'
    case 'custom':
      return 'bg-emerald-100/90 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
    default:
      return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
  }
}

export function getMatchScoreBadgeClasses(matchLevel: 'High' | 'Moderate' | 'Low'): string {
  switch (matchLevel) {
    case 'High':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/60 dark:text-emerald-300'
    case 'Moderate':
      return 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/70 dark:bg-amber-950/60 dark:text-amber-300'
    case 'Low':
      return 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/70 dark:bg-rose-950/60 dark:text-rose-300'
  }
}
