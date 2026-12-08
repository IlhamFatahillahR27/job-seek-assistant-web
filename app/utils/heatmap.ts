import { getLocalDateString } from './applicationMerge'

export type HeatmapPeriod = 'rolling_12m' | number

export type HeatmapLevel = 0 | 1 | 2 | 3 | 4

export interface HeatmapCell {
  date: string
  count: number
  level: HeatmapLevel
  inRange: boolean
  dayOfWeek: number
}

export interface HeatmapMonthLabel {
  weekIndex: number
  month: number
  year: number
}

export interface HeatmapGridData {
  period: HeatmapPeriod
  startDate: string
  endDate: string
  weeks: HeatmapCell[][]
  monthLabels: HeatmapMonthLabel[]
  totalCount: number
  activeDaysCount: number
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim())
  if (!match || !match[1] || !match[2] || !match[3]) return null

  const year = Number.parseInt(match[1], 10)
  const month = Number.parseInt(match[2], 10)
  const day = Number.parseInt(match[3], 10)

  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year
    || parsed.getMonth() !== month - 1
    || parsed.getDate() !== day
  ) {
    return null
  }
  return parsed
}

export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Adds/subtracts whole calendar days using local Date arithmetic (never UTC-shifted).
 */
export function addLocalDays(dateStr: string, deltaDays: number): string {
  const base = parseLocalDate(dateStr) ?? new Date()
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + deltaDays)
  return formatLocalDateKey(next)
}

/**
 * 5-level intensity scale per spec FR-WEB-03:
 * 0 -> 0, 1 -> 1, 2-3 -> 2, 4-5 -> 3, >=6 -> 4
 */
export function getHeatmapLevel(count: number): HeatmapLevel {
  if (count <= 0) return 0
  if (count === 1) return 1
  if (count <= 3) return 2
  if (count <= 5) return 3
  return 4
}

export function buildHeatmapGrid(
  dailyCounts: Record<string, number>,
  period: HeatmapPeriod = 'rolling_12m',
  todayLocal: string = getLocalDateString(),
): HeatmapGridData {
  const safeYear = typeof period === 'number'
    ? (Number.isInteger(period) && period >= 1970 && period <= 2100 ? period : new Date().getFullYear())
    : null

  const endDate = safeYear === null
    ? todayLocal
    : `${safeYear}-12-31`

  const startDate = safeYear === null
    ? addLocalDays(todayLocal, -364)
    : `${safeYear}-01-01`

  const startParsed = parseLocalDate(startDate) ?? new Date()
  const endParsed = parseLocalDate(endDate) ?? new Date()

  // Pad backward to Sunday (0) and forward to Saturday (6)
  const gridStart = addLocalDays(startDate, -startParsed.getDay())
  const gridEnd = addLocalDays(endDate, 6 - endParsed.getDay())

  const weeks: HeatmapCell[][] = []
  const monthLabels: HeatmapMonthLabel[] = []

  let cursor = gridStart
  let totalCount = 0
  let activeDaysCount = 0
  let weekIndex = 0
  let lastSeenMonthKey = ''

  while (cursor <= gridEnd && weekIndex < 60) {
    const week: HeatmapCell[] = []
    let firstInRangeCellForWeek: HeatmapCell | null = null
    let firstOfMonthCell: HeatmapCell | null = null

    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
      const inRange = cursor >= startDate && cursor <= endDate
      const rawCount = inRange ? Math.max(0, dailyCounts[cursor] ?? 0) : 0
      const cell: HeatmapCell = {
        date: cursor,
        count: rawCount,
        level: getHeatmapLevel(rawCount),
        inRange,
        dayOfWeek,
      }

      if (inRange) {
        totalCount += rawCount
        if (rawCount > 0) activeDaysCount += 1
        if (!firstInRangeCellForWeek) firstInRangeCellForWeek = cell
        if (cursor.endsWith('-01')) firstOfMonthCell = cell
      }

      week.push(cell)
      cursor = addLocalDays(cursor, 1)
    }

    weeks.push(week)

    const labelCandidate = firstOfMonthCell ?? (weekIndex === 0 ? firstInRangeCellForWeek : null)
    if (labelCandidate) {
      const parsed = parseLocalDate(labelCandidate.date)
      if (parsed) {
        const month = parsed.getMonth()
        const year = parsed.getFullYear()
        const monthKey = `${year}-${month}`

        if (monthKey !== lastSeenMonthKey) {
          const prevLabel = monthLabels[monthLabels.length - 1]
          if (prevLabel && weekIndex - prevLabel.weekIndex < 3) {
            // Avoid colliding month headers at the very start of the grid
            if (prevLabel.weekIndex === 0) {
              monthLabels[monthLabels.length - 1] = { weekIndex, month, year }
            }
          }
          else {
            monthLabels.push({ weekIndex, month, year })
          }
          lastSeenMonthKey = monthKey
        }
      }
    }

    weekIndex += 1
  }

  return {
    period,
    startDate,
    endDate,
    weeks,
    monthLabels,
    totalCount,
    activeDaysCount,
  }
}

export function formatLocalDate(
  dateStr: string,
  locale: string = 'id',
  style: 'short' | 'medium' | 'long' = 'medium',
): string {
  const parsed = parseLocalDate(dateStr)
  if (!parsed) return dateStr

  const localeTag = locale === 'id' ? 'id-ID' : 'en-US'
  try {
    if (style === 'short') {
      return new Intl.DateTimeFormat(localeTag, {
        day: 'numeric',
        month: 'short',
      }).format(parsed)
    }
    if (style === 'long') {
      return new Intl.DateTimeFormat(localeTag, {
        weekday: 'short',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(parsed)
    }
    return new Intl.DateTimeFormat(localeTag, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(parsed)
  }
  catch {
    return dateStr
  }
}

export function formatShortMonth(monthIndex: number, year: number, locale: string = 'id'): string {
  const localeTag = locale === 'id' ? 'id-ID' : 'en-US'
  try {
    return new Intl.DateTimeFormat(localeTag, { month: 'short' }).format(new Date(year, monthIndex, 1))
  }
  catch {
    return String(monthIndex + 1)
  }
}
