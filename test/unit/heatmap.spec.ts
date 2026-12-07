import { describe, expect, it } from 'vitest'
import {
  addLocalDays,
  buildHeatmapGrid,
  formatLocalDate,
  getHeatmapLevel,
  parseLocalDate,
} from '../../app/utils/heatmap'

describe('heatmap utilities', () => {
  it('maps counts to the 5-level intensity scale per spec FR-WEB-03', () => {
    expect(getHeatmapLevel(0)).toBe(0)
    expect(getHeatmapLevel(-1)).toBe(0)
    expect(getHeatmapLevel(1)).toBe(1)
    expect(getHeatmapLevel(2)).toBe(2)
    expect(getHeatmapLevel(3)).toBe(2)
    expect(getHeatmapLevel(4)).toBe(3)
    expect(getHeatmapLevel(5)).toBe(3)
    expect(getHeatmapLevel(6)).toBe(4)
    expect(getHeatmapLevel(15)).toBe(4)
  })

  it('rejects impossible calendar dates and handles local day arithmetic without UTC drift', () => {
    expect(parseLocalDate('2026-02-30')).toBeNull()
    expect(parseLocalDate('2024-02-29')).not.toBeNull()
    expect(addLocalDays('2024-02-28', 1)).toBe('2024-02-29')
    expect(addLocalDays('2026-01-01', -1)).toBe('2025-12-31')
  })

  it('builds a rolling 365-day grid ending on todayLocal with accurate totals', () => {
    const grid = buildHeatmapGrid(
      {
        '2026-12-07': 4,
        '2026-06-15': 2,
        '2025-12-08': 1, // First day in rolling 365-day window (364 days before 2026-12-07)
        '2025-12-07': 5, // Outside rolling 365-day window
      },
      'rolling_12m',
      '2026-12-07',
    )

    const inRangeCells = grid.weeks.flat().filter(c => c.inRange)
    expect(inRangeCells).toHaveLength(365)
    expect(inRangeCells[0]?.date).toBe('2025-12-08')
    expect(inRangeCells[inRangeCells.length - 1]?.date).toBe('2026-12-07')
    expect(grid.totalCount).toBe(7) // 4 + 2 + 1 (excludes 2025-12-07)
    expect(grid.activeDaysCount).toBe(3)
    expect(grid.weeks.length).toBeGreaterThanOrEqual(52)
    expect(grid.weeks.length).toBeLessThanOrEqual(54)
  })

  it('builds a full calendar year grid for regular and leap years', () => {
    const grid2026 = buildHeatmapGrid({ '2026-01-01': 1, '2026-12-31': 6 }, 2026)
    const cells2026 = grid2026.weeks.flat().filter(c => c.inRange)
    expect(cells2026).toHaveLength(365)
    expect(grid2026.totalCount).toBe(7)
    expect(cells2026[cells2026.length - 1]?.level).toBe(4)

    const grid2024 = buildHeatmapGrid({ '2024-02-29': 3 }, 2024)
    const cells2024 = grid2024.weeks.flat().filter(c => c.inRange)
    expect(cells2024).toHaveLength(366)
    expect(grid2024.totalCount).toBe(3)
  })

  it('formats YYYY-MM-DD using local calendar date without shifting day', () => {
    const formattedEn = formatLocalDate('2026-11-14', 'en', 'medium')
    expect(formattedEn).toContain('14')
    expect(formattedEn).toContain('2026')
  })
})
