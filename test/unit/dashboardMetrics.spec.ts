import { describe, expect, it } from 'vitest'
import type { JobApplicationRecord } from '../../shared/types/application'
import {
  calculateDashboardKpis,
  calculateStreaks,
  filterRecordsByKpiPeriod,
  getDefaultKpiPeriod,
  getPreviousKpiPeriod,
  shiftKpiPeriod,
} from '../../app/utils/dashboardMetrics'

function makeRecord(overrides: Partial<JobApplicationRecord> = {}): JobApplicationRecord {
  const date = overrides.appliedDateLocal ?? '2026-12-07'
  return {
    id: crypto.randomUUID(),
    schemaVersion: 1,
    appliedAt: `${date}T08:00:00.000Z`,
    appliedDateLocal: date,
    timezone: 'Asia/Jakarta',
    status: 'applied',
    statusUpdatedAt: `${date}T08:00:00.000Z`,
    method: 'portal_extension',
    source: 'extension',
    dedupeKey: `company::${date}`,
    job: {
      title: 'Frontend Engineer',
      company: 'Acme Corp',
      platform: 'linkedin',
    },
    createdAt: `${date}T08:00:00.000Z`,
    updatedAt: `${date}T08:00:00.000Z`,
    deletedAt: null,
    ...overrides,
  }
}

describe('dashboardMetrics — KPI timeframes (daily / monthly / yearly) & streaks', () => {
  it('computes default and previous KPI periods across year boundaries accurately', () => {
    expect(getDefaultKpiPeriod('daily', '2026-01-01')).toEqual({ timeframe: 'daily', value: '2026-01-01' })
    expect(getPreviousKpiPeriod({ timeframe: 'daily', value: '2026-01-01' })).toEqual({
      timeframe: 'daily',
      value: '2025-12-31',
    })

    expect(getPreviousKpiPeriod({ timeframe: 'monthly', value: '2026-01' })).toEqual({
      timeframe: 'monthly',
      value: '2025-12',
    })
    expect(shiftKpiPeriod({ timeframe: 'monthly', value: '2025-12' }, 1)).toEqual({
      timeframe: 'monthly',
      value: '2026-01',
    })

    expect(getPreviousKpiPeriod({ timeframe: 'yearly', value: '2026' })).toEqual({
      timeframe: 'yearly',
      value: '2025',
    })
  })

  it('calculates currentStreak when applied today, when applied yesterday only, and when broken', () => {
    const todayCounts = {
      '2026-12-05': 1,
      '2026-12-06': 2,
      '2026-12-07': 1,
    }
    expect(calculateStreaks(todayCounts, '2026-12-07')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      appliedToday: true,
    })

    // Still alive if user applied yesterday
    const yesterdayCounts = {
      '2026-12-04': 1,
      '2026-12-05': 1,
      '2026-12-06': 1,
    }
    expect(calculateStreaks(yesterdayCounts, '2026-12-07')).toEqual({
      currentStreak: 3,
      longestStreak: 3,
      appliedToday: false,
    })

    // Broken if 2+ days gap, while preserving historical longestStreak across leap-year boundary
    const brokenCounts = {
      '2024-02-27': 1,
      '2024-02-28': 1,
      '2024-02-29': 2,
      '2024-03-01': 1,
      '2026-12-04': 1,
    }
    expect(calculateStreaks(brokenCounts, '2026-12-07')).toEqual({
      currentStreak: 0,
      longestStreak: 4,
      appliedToday: false,
    })
  })

  it('filters records and computes KPIs accurately for daily, monthly, and yearly modes', () => {
    const records: JobApplicationRecord[] = [
      // Today: 2 applications (1 analyzed 80%, 1 interview)
      makeRecord({
        appliedDateLocal: '2026-12-07',
        status: 'interview',
        analysis: {
          score: 80,
          matchLevel: 'High',
          summary: 'Strong fit',
          matchedSkills: [],
          missingSkills: [],
          interviewTips: [],
          analyzedAt: '2026-12-07T08:00:00.000Z',
        },
      }),
      makeRecord({ appliedDateLocal: '2026-12-07', status: 'applied' }),
      // Yesterday: 1 application (offer, analyzed 90%)
      makeRecord({
        appliedDateLocal: '2026-12-06',
        status: 'offer',
        analysis: {
          score: 90,
          matchLevel: 'High',
          summary: 'Great fit',
          matchedSkills: [],
          missingSkills: [],
          interviewTips: [],
          analyzedAt: '2026-12-06T08:00:00.000Z',
        },
      }),
      // Previous month (Nov 2026): 1 application (rejected)
      makeRecord({ appliedDateLocal: '2026-11-15', status: 'rejected' }),
      // Previous year (2025): 1 application (screening)
      makeRecord({ appliedDateLocal: '2025-10-10', status: 'screening' }),
      // Soft-deleted record must be ignored
      makeRecord({ appliedDateLocal: '2026-12-07', deletedAt: '2026-12-07T09:00:00.000Z' }),
    ]

    const dailyCounts = {
      '2026-12-07': 2,
      '2026-12-06': 1,
      '2026-11-15': 1,
      '2025-10-10': 1,
    }

    // Daily mode (2026-12-07 vs 2026-12-06)
    const daily = calculateDashboardKpis(
      records,
      dailyCounts,
      { timeframe: 'daily', value: '2026-12-07' },
      '2026-12-07',
    )
    expect(daily.totalCount).toBe(2)
    expect(daily.previousPeriodCount).toBe(1)
    expect(daily.periodDelta).toBe(1)
    expect(daily.avgMatchScore).toBe(80)
    expect(daily.analyzedCount).toBe(1)
    expect(daily.activeProgressCount).toBe(1)
    expect(daily.responseRate).toBe(50)
    expect(daily.currentStreak).toBe(2)

    // Monthly mode (2026-12 vs 2026-11)
    const monthly = calculateDashboardKpis(
      records,
      dailyCounts,
      { timeframe: 'monthly', value: '2026-12' },
      '2026-12-07',
    )
    expect(monthly.totalCount).toBe(3)
    expect(monthly.previousPeriodCount).toBe(1)
    expect(monthly.periodDelta).toBe(2)
    expect(monthly.avgMatchScore).toBe(85) // (80 + 90) / 2
    expect(monthly.analyzedCount).toBe(2)
    expect(monthly.activeProgressCount).toBe(2) // interview + offer
    expect(monthly.offerCount).toBe(1)
    expect(monthly.responseRate).toBe(67)

    // Yearly mode (2026 vs 2025)
    const yearly = calculateDashboardKpis(
      records,
      dailyCounts,
      { timeframe: 'yearly', value: '2026' },
      '2026-12-07',
    )
    expect(yearly.totalCount).toBe(4)
    expect(yearly.previousPeriodCount).toBe(1)
    expect(yearly.periodDelta).toBe(3)
    expect(yearly.activeProgressCount).toBe(2)
    expect(yearly.responseRate).toBe(50)

    expect(filterRecordsByKpiPeriod(records, { timeframe: 'yearly', value: '2025' })).toHaveLength(1)
  })
})
