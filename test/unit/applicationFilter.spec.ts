import { describe, expect, it } from 'vitest'
import type { JobApplicationRecord } from '../../shared/types/application'
import {
  createDefaultFilterCriteria,
  filterAndSortApplications,
  inferPlatformFromUrl,
  sanitizeExternalUrl,
} from '../../app/utils/applicationFilter'

function makeApp(overrides: Partial<JobApplicationRecord> = {}): JobApplicationRecord {
  return {
    id: crypto.randomUUID(),
    schemaVersion: 1,
    appliedAt: '2026-11-14T08:00:00.000Z',
    appliedDateLocal: '2026-11-14',
    timezone: 'Asia/Jakarta',
    status: 'applied',
    statusUpdatedAt: '2026-11-14T08:00:00.000Z',
    method: 'portal_extension',
    source: 'extension',
    dedupeKey: 'acme::frontend',
    job: {
      title: 'Frontend Engineer',
      company: 'Acme Tech',
      platform: 'linkedin',
      location: 'Jakarta',
    },
    createdAt: '2026-11-14T08:00:00.000Z',
    updatedAt: '2026-11-14T08:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

describe('applicationFilter utilities', () => {
  const sampleRecords: JobApplicationRecord[] = [
    makeApp({
      id: 'a1',
      appliedDateLocal: '2026-11-14',
      appliedAt: '2026-11-14T10:00:00.000Z',
      status: 'interview',
      job: { title: 'Senior Vue Engineer', company: 'Nusantara', platform: 'linkedin', location: 'Remote' },
      notes: 'Interview with CTO on Monday',
      analysis: {
        score: 88,
        matchLevel: 'High',
        summary: 'Great match',
        matchedSkills: [],
        missingSkills: [],
        interviewTips: [],
        analyzedAt: '2026-11-14T09:50:00.000Z',
      },
    }),
    makeApp({
      id: 'a2',
      appliedDateLocal: '2026-11-10',
      appliedAt: '2026-11-10T07:00:00.000Z',
      status: 'applied',
      job: { title: 'Backend Engineer', company: 'Glints Partner', platform: 'glints', location: 'Bandung' },
    }),
    makeApp({
      id: 'a3',
      appliedDateLocal: '2026-11-18',
      appliedAt: '2026-11-18T12:00:00.000Z',
      status: 'offer',
      job: { title: 'Fullstack Dev', company: 'StartupX', platform: 'instagram', location: 'Jakarta' },
      analysis: {
        score: 72,
        matchLevel: 'Moderate',
        summary: 'Good fit',
        matchedSkills: [],
        missingSkills: [],
        interviewTips: [],
        analyzedAt: '2026-11-18T11:55:00.000Z',
      },
    }),
  ]

  it('filters by search query across title, company, location, and notes', () => {
    const byNotes = filterAndSortApplications(sampleRecords, {
      ...createDefaultFilterCriteria(),
      search: 'cto',
    })
    expect(byNotes.map(r => r.id)).toEqual(['a1'])

    const byLocation = filterAndSortApplications(sampleRecords, {
      ...createDefaultFilterCriteria(),
      search: 'bandung',
    })
    expect(byLocation.map(r => r.id)).toEqual(['a2'])
  })

  it('filters by status, platform, analysis availability, exact date, and date range', () => {
    expect(
      filterAndSortApplications(sampleRecords, {
        ...createDefaultFilterCriteria(),
        analysis: 'without_analysis',
      }).map(r => r.id),
    ).toEqual(['a2'])

    expect(
      filterAndSortApplications(sampleRecords, {
        ...createDefaultFilterCriteria(),
        selectedDate: '2026-11-14',
      }).map(r => r.id),
    ).toEqual(['a1'])

    expect(
      filterAndSortApplications(sampleRecords, {
        ...createDefaultFilterCriteria(),
        dateFrom: '2026-11-12',
        dateTo: '2026-11-18',
      }).map(r => r.id),
    ).toEqual(['a3', 'a1'])
  })

  it('sorts by newest, oldest, and highest AI score', () => {
    expect(
      filterAndSortApplications(sampleRecords, {
        ...createDefaultFilterCriteria(),
        sort: 'oldest',
      }).map(r => r.id),
    ).toEqual(['a2', 'a1', 'a3'])

    expect(
      filterAndSortApplications(sampleRecords, {
        ...createDefaultFilterCriteria(),
        sort: 'highest_score',
      }).map(r => r.id),
    ).toEqual(['a1', 'a3', 'a2'])
  })

  it('infers known job platforms from URL and rejects unsafe URL protocols', () => {
    expect(inferPlatformFromUrl('https://www.linkedin.com/jobs/view/12345')).toBe('linkedin')
    expect(inferPlatformFromUrl('https://glints.com/id/opportunities/jobs/abc')).toBe('glints')
    expect(inferPlatformFromUrl('https://id.jobstreet.com/id/job/999')).toBe('jobstreet')
    expect(inferPlatformFromUrl('https://www.instagram.com/p/xyz')).toBe('instagram')
    expect(inferPlatformFromUrl('https://boards.greenhouse.io/acme/jobs/1')).toBe('custom')
    expect(inferPlatformFromUrl('https://evil-linkedin.com/jobs/1')).toBeNull()
    expect(inferPlatformFromUrl('https://notglints.com/jobs/1')).toBeNull()

    expect(sanitizeExternalUrl('javascript:alert(1)')).toBeNull()
    expect(sanitizeExternalUrl('data:text/html,<h1>x</h1>')).toBeNull()
    expect(sanitizeExternalUrl('https://example.com/job/1')).toBe('https://example.com/job/1')
  })
})
