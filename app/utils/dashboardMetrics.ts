import type { ApplicationStatus, JobApplicationRecord } from '../../shared/types/application'
import { getLocalDateString } from './applicationMerge'
import { addLocalDays, formatLocalDate, parseLocalDate } from './heatmap'

export type KpiTimeframe = 'daily' | 'monthly' | 'yearly'

export interface KpiPeriodFilter {
  timeframe: KpiTimeframe
  /** 'YYYY-MM-DD' for daily, 'YYYY-MM' for monthly, 'YYYY' for yearly */
  value: string
}

export interface StreakMetrics {
  currentStreak: number
  longestStreak: number
  appliedToday: boolean
}

export interface DashboardKpiMetrics extends StreakMetrics {
  timeframe: KpiTimeframe
  periodValue: string
  previousPeriodValue: string
  totalCount: number
  previousPeriodCount: number
  periodDelta: number
  avgMatchScore: number | null
  analyzedCount: number
  activeProgressCount: number
  offerCount: number
  responseRate: number
}

const ACTIVE_PROGRESS_STATUSES = new Set<ApplicationStatus>([
  'screening',
  'interview',
  'technical_test',
  'offer',
])

export function getDefaultKpiPeriod(
  timeframe: KpiTimeframe,
  todayLocal: string = getLocalDateString(),
): KpiPeriodFilter {
  if (timeframe === 'daily') {
    return { timeframe, value: todayLocal }
  }
  if (timeframe === 'monthly') {
    return { timeframe, value: todayLocal.slice(0, 7) }
  }
  return { timeframe, value: todayLocal.slice(0, 4) }
}

export function shiftKpiPeriod(filter: KpiPeriodFilter, delta: -1 | 1): KpiPeriodFilter {
  if (filter.timeframe === 'daily') {
    return {
      timeframe: 'daily',
      value: addLocalDays(filter.value, delta),
    }
  }

  if (filter.timeframe === 'monthly') {
    const match = /^(\d{4})-(\d{2})$/.exec(filter.value)
    if (match && match[1] && match[2]) {
      const year = Number.parseInt(match[1], 10)
      const month = Number.parseInt(match[2], 10)
      const shifted = new Date(year, month - 1 + delta, 1)
      const nextYear = shifted.getFullYear()
      const nextMonth = String(shifted.getMonth() + 1).padStart(2, '0')
      return {
        timeframe: 'monthly',
        value: `${nextYear}-${nextMonth}`,
      }
    }
    return filter
  }

  const yearNum = Number.parseInt(filter.value, 10)
  if (!Number.isNaN(yearNum)) {
    return {
      timeframe: 'yearly',
      value: String(yearNum + delta),
    }
  }
  return filter
}

export function getPreviousKpiPeriod(filter: KpiPeriodFilter): KpiPeriodFilter {
  return shiftKpiPeriod(filter, -1)
}

export function isCurrentKpiPeriod(
  filter: KpiPeriodFilter,
  todayLocal: string = getLocalDateString(),
): boolean {
  return filter.value === getDefaultKpiPeriod(filter.timeframe, todayLocal).value
}

export function formatKpiPeriodLabel(filter: KpiPeriodFilter, locale: string = 'id'): string {
  const localeTag = locale === 'id' ? 'id-ID' : 'en-US'

  if (filter.timeframe === 'daily') {
    return formatLocalDate(filter.value, locale, 'medium')
  }

  if (filter.timeframe === 'monthly') {
    const match = /^(\d{4})-(\d{2})$/.exec(filter.value)
    if (match && match[1] && match[2]) {
      const year = Number.parseInt(match[1], 10)
      const month = Number.parseInt(match[2], 10)
      try {
        return new Intl.DateTimeFormat(localeTag, {
          month: 'long',
          year: 'numeric',
        }).format(new Date(year, month - 1, 1))
      }
      catch {
        return filter.value
      }
    }
    return filter.value
  }

  return filter.value
}

export function filterRecordsByKpiPeriod(
  records: JobApplicationRecord[],
  filter: KpiPeriodFilter,
): JobApplicationRecord[] {
  return records.filter((record) => {
    if (record.deletedAt) return false
    const dateKey = record.appliedDateLocal
    if (!dateKey) return false

    if (filter.timeframe === 'daily') {
      return dateKey === filter.value
    }
    return dateKey.startsWith(`${filter.value}-`)
  })
}

export function calculateStreaks(
  dailyCounts: Record<string, number>,
  todayLocal: string = getLocalDateString(),
): StreakMetrics {
  const appliedToday = (dailyCounts[todayLocal] ?? 0) > 0
  const yesterdayLocal = addLocalDays(todayLocal, -1)
  const appliedYesterday = (dailyCounts[yesterdayLocal] ?? 0) > 0

  let currentStreak = 0
  if (appliedToday || appliedYesterday) {
    let cursor = appliedToday ? todayLocal : yesterdayLocal
    while ((dailyCounts[cursor] ?? 0) > 0) {
      currentStreak += 1
      cursor = addLocalDays(cursor, -1)
    }
  }

  const activeDates = Object.entries(dailyCounts)
    .filter(([dateKey, count]) => count > 0 && parseLocalDate(dateKey) !== null)
    .map(([dateKey]) => dateKey)
    .sort()

  let longestStreak = 0
  let running = 0
  let prevDate: string | null = null

  for (const dateKey of activeDates) {
    if (prevDate && addLocalDays(prevDate, 1) === dateKey) {
      running += 1
    }
    else {
      running = 1
    }
    if (running > longestStreak) {
      longestStreak = running
    }
    prevDate = dateKey
  }

  return {
    currentStreak,
    longestStreak,
    appliedToday,
  }
}

export function calculateDashboardKpis(
  records: JobApplicationRecord[],
  dailyCounts: Record<string, number>,
  filter: KpiPeriodFilter,
  todayLocal: string = getLocalDateString(),
): DashboardKpiMetrics {
  const currentRecords = filterRecordsByKpiPeriod(records, filter)
  const previousFilter = getPreviousKpiPeriod(filter)
  const previousRecords = filterRecordsByKpiPeriod(records, previousFilter)

  const totalCount = currentRecords.length
  const previousPeriodCount = previousRecords.length
  const periodDelta = totalCount - previousPeriodCount

  let scoreSum = 0
  let analyzedCount = 0
  let activeProgressCount = 0
  let offerCount = 0

  for (const record of currentRecords) {
    if (record.analysis && typeof record.analysis.score === 'number' && !Number.isNaN(record.analysis.score)) {
      scoreSum += record.analysis.score
      analyzedCount += 1
    }

    if (ACTIVE_PROGRESS_STATUSES.has(record.status)) {
      activeProgressCount += 1
    }

    if (record.status === 'offer') {
      offerCount += 1
    }
  }

  const avgMatchScore = analyzedCount > 0 ? Math.round(scoreSum / analyzedCount) : null
  const responseRate = totalCount > 0 ? Math.round((activeProgressCount / totalCount) * 100) : 0
  const streaks = calculateStreaks(dailyCounts, todayLocal)

  return {
    timeframe: filter.timeframe,
    periodValue: filter.value,
    previousPeriodValue: previousFilter.value,
    totalCount,
    previousPeriodCount,
    periodDelta,
    avgMatchScore,
    analyzedCount,
    activeProgressCount,
    offerCount,
    responseRate,
    ...streaks,
  }
}
