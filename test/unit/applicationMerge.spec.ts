import { describe, expect, it } from 'vitest'
import type { ApplicationsYearFile, JobApplicationRecord } from '../../shared/types/application'
import {
  getLocalDateString,
  mergeRecords,
  normalizeDedupeKey,
  recomputeSummaryIndex,
} from '../../app/utils/applicationMerge'

function makeRecord(overrides: Partial<JobApplicationRecord> = {}): JobApplicationRecord {
  return {
    id: 'rec-1',
    schemaVersion: 1,
    appliedAt: '2026-11-14T02:00:00.000Z',
    appliedDateLocal: '2026-11-14',
    timezone: 'Asia/Jakarta',
    status: 'applied',
    statusUpdatedAt: '2026-11-14T02:00:00.000Z',
    method: 'portal_extension',
    source: 'extension',
    dedupeKey: 'linkedin.com/jobs/view/123',
    job: {
      title: 'Frontend Engineer',
      company: 'Acme Corp',
      url: 'https://www.linkedin.com/jobs/view/123/',
      platform: 'linkedin',
    },
    createdAt: '2026-11-14T02:00:00.000Z',
    updatedAt: '2026-11-14T02:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

describe('normalizeDedupeKey', () => {
  it('normalizes job URLs by removing www, trailing slash, and tracking query params', () => {
    const keyA = normalizeDedupeKey({
      url: 'https://www.linkedin.com/jobs/view/987654/?utm_source=share&trk=public_jobs&currentJobId=987654',
      company: 'Acme',
      title: 'SWE',
    })
    const keyB = normalizeDedupeKey({
      url: 'https://linkedin.com/jobs/view/987654?currentJobId=987654&utm_medium=social',
      company: 'Acme',
      title: 'SWE',
    })
    expect(keyA).toBe('linkedin.com/jobs/view/987654?currentJobId=987654')
    expect(keyA).toBe(keyB)
  })

  it('falls back to normalized company::title when URL is absent or invalid', () => {
    expect(
      normalizeDedupeKey({
        company: '  PT Teknologi  Maju ',
        title: 'Senior   Vue Developer',
      }),
    ).toBe('pt teknologi maju::senior vue developer')

    expect(
      normalizeDedupeKey({
        url: 'not-a-valid-url',
        company: 'Studio ID',
        title: 'UI Engineer',
      }),
    ).toBe('studio id::ui engineer')
  })
})

describe('mergeRecords', () => {
  it('merges distinct local and remote records and sorts newest appliedAt first', () => {
    const local = [
      makeRecord({ id: 'local-1', appliedAt: '2026-11-15T01:00:00.000Z', appliedDateLocal: '2026-11-15' }),
    ]
    const remote = [
      makeRecord({ id: 'remote-1', appliedAt: '2026-11-14T01:00:00.000Z', appliedDateLocal: '2026-11-14' }),
    ]

    const merged = mergeRecords(local, remote)
    expect(merged.map(r => r.id)).toEqual(['local-1', 'remote-1'])
  })

  it('resolves conflicts with Last-Write-Wins using updatedAt timestamp', () => {
    const remoteOlder = makeRecord({
      id: 'shared-1',
      status: 'applied',
      updatedAt: '2026-11-14T02:00:00.000Z',
    })
    const localNewer = makeRecord({
      id: 'shared-1',
      status: 'interview',
      notes: 'Scheduled HR call',
      updatedAt: '2026-11-15T09:30:00.000Z',
    })

    const merged1 = mergeRecords([localNewer], [remoteOlder])
    expect(merged1).toHaveLength(1)
    expect(merged1[0]?.status).toBe('interview')
    expect(merged1[0]?.notes).toBe('Scheduled HR call')

    const remoteNewer = makeRecord({
      id: 'shared-1',
      status: 'offer',
      updatedAt: '2026-11-18T12:00:00.000Z',
    })
    const merged2 = mergeRecords([localNewer], [remoteNewer])
    expect(merged2[0]?.status).toBe('offer')
  })

  it('preserves soft-deleted records so deletions propagate across devices', () => {
    const remoteActive = makeRecord({
      id: 'del-1',
      updatedAt: '2026-11-14T02:00:00.000Z',
      deletedAt: null,
    })
    const localDeleted = makeRecord({
      id: 'del-1',
      updatedAt: '2026-11-16T02:00:00.000Z',
      deletedAt: '2026-11-16T02:00:00.000Z',
    })

    const merged = mergeRecords([localDeleted], [remoteActive])
    expect(merged).toHaveLength(1)
    expect(merged[0]?.deletedAt).toBe('2026-11-16T02:00:00.000Z')
  })
})

describe('recomputeSummaryIndex', () => {
  it('computes accurate counts, dailyCounts, statusCounts, dedupeMap, and excludes soft-deleted records', () => {
    const yearFiles: Record<number, ApplicationsYearFile> = {
      2026: {
        schemaVersion: 1,
        year: 2026,
        updatedAt: '2026-11-20T00:00:00.000Z',
        records: [
          makeRecord({
            id: 'a1',
            appliedDateLocal: '2026-11-14',
            status: 'interview',
            dedupeKey: 'job-a',
          }),
          makeRecord({
            id: 'a2',
            appliedDateLocal: '2026-11-14',
            status: 'applied',
            dedupeKey: 'job-b',
          }),
          makeRecord({
            id: 'a3-deleted',
            appliedDateLocal: '2026-11-15',
            status: 'rejected',
            dedupeKey: 'job-deleted',
            deletedAt: '2026-11-16T00:00:00.000Z',
          }),
        ],
      },
      2025: {
        schemaVersion: 1,
        year: 2025,
        updatedAt: '2025-12-20T00:00:00.000Z',
        records: [
          makeRecord({
            id: 'b1',
            appliedAt: '2025-12-01T02:00:00.000Z',
            appliedDateLocal: '2025-12-01',
            status: 'offer',
            dedupeKey: 'job-2025',
          }),
        ],
      },
    }

    const summary = recomputeSummaryIndex(yearFiles, '2026-11-20T10:00:00.000Z')

    expect(summary.schemaVersion).toBe(1)
    expect(summary.years).toEqual([2026, 2025])
    expect(summary.totalApplications).toBe(3)
    expect(summary.dailyCounts).toEqual({
      '2026-11-14': 2,
      '2025-12-01': 1,
    })
    expect(summary.statusCounts).toEqual({
      applied: 1,
      screening: 0,
      interview: 1,
      technical_test: 0,
      offer: 1,
      rejected: 0,
      no_response: 0,
    })
    expect(summary.dedupeMap['job-a']).toEqual({
      applicationId: 'a1',
      appliedDateLocal: '2026-11-14',
      status: 'interview',
      year: 2026,
    })
    expect(summary.dedupeMap['job-deleted']).toBeUndefined()
  })
})

describe('getLocalDateString', () => {
  it('formats YYYY-MM-DD using local calendar date', () => {
    const dt = new Date(2026, 10, 7, 23, 45, 0) // Nov 7, 2026 local
    expect(getLocalDateString(dt)).toBe('2026-11-07')
  })
})
