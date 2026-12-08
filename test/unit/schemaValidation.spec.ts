import { describe, expect, it } from 'vitest'
import {
  validateApplicationRecord,
  validateApplicationsYearFile,
  validateSummaryIndex,
} from '../../app/utils/schemaValidation'

describe('schemaValidation runtime guards', () => {
  it('validates a well-formed year file and filters out malformed records without crashing', () => {
    const raw = {
      schemaVersion: 1,
      year: 2026,
      updatedAt: '2026-12-08T00:00:00.000Z',
      records: [
        {
          id: 'rec-valid',
          schemaVersion: 1,
          appliedAt: '2026-12-08T02:00:00.000Z',
          appliedDateLocal: '2026-12-08',
          timezone: 'Asia/Jakarta',
          status: 'interview',
          statusUpdatedAt: '2026-12-08T02:00:00.000Z',
          method: 'portal_extension',
          source: 'extension',
          dedupeKey: 'acme::frontend',
          job: {
            title: 'Frontend Engineer',
            company: 'Acme',
            platform: 'linkedin',
          },
          analysis: {
            score: 140, // Should clamp to 100
            summary: 'Great match',
            matchedSkills: [{ skill: 'Vue 3', cvEvidenceSnippet: 'Built Nuxt app' }],
            missingSkills: [],
            interviewTips: ['Highlight TypeScript'],
          },
          createdAt: '2026-12-08T02:00:00.000Z',
          updatedAt: '2026-12-08T02:00:00.000Z',
          deletedAt: null,
        },
        // Malformed entries that must be dropped safely
        null,
        { id: '', appliedDateLocal: '2026-12-08', job: { title: 'No ID', company: 'X' } },
        { id: 'bad-date', appliedDateLocal: 'not-a-date', job: { title: 'Dev', company: 'Y' } },
        { id: 'no-job', appliedDateLocal: '2026-12-08' },
      ],
    }

    const validated = validateApplicationsYearFile(raw, 2026)
    expect(validated.year).toBe(2026)
    expect(validated.records).toHaveLength(1)
    expect(validated.records[0]?.id).toBe('rec-valid')
    expect(validated.records[0]?.analysis?.score).toBe(100)
    expect(validated.records[0]?.analysis?.matchLevel).toBe('High')
  })

  it('falls back safely when status or platform are unexpected values', () => {
    const rec = validateApplicationRecord({
      id: 'rec-2',
      appliedDateLocal: '2026-12-08',
      status: 'constructor',
      job: {
        title: 'Backend Dev',
        company: 'Beta',
        platform: 'unknown_portal',
      },
    })

    expect(rec).not.toBeNull()
    expect(rec?.status).toBe('applied')
    expect(rec?.job.platform).toBe('other')
  })

  it('throws when year file root payload is corrupted (not object or records not array)', () => {
    expect(() => validateApplicationsYearFile(null, 2026)).toThrow()
    expect(() => validateApplicationsYearFile({ records: 'corrupted' }, 2026)).toThrow()
    expect(() => validateApplicationsYearFile([], 2026)).toThrow()
  })

  it('validates summary index and returns null on malformed payloads', () => {
    expect(validateSummaryIndex(null)).toBeNull()
    expect(validateSummaryIndex({ years: 'bad' })).toBeNull()

    const valid = validateSummaryIndex({
      schemaVersion: 1,
      updatedAt: '2026-12-08T00:00:00.000Z',
      years: [2025, 2026],
      totalApplications: 3,
      dailyCounts: { '2026-12-08': 2, 'invalid-date': 99 },
      statusCounts: { applied: 2, interview: 1 },
      dedupeMap: {
        'acme::dev': {
          applicationId: 'r1',
          appliedDateLocal: '2026-12-08',
          status: 'applied',
          year: 2026,
        },
      },
    })

    expect(valid).not.toBeNull()
    expect(valid?.years).toEqual([2026, 2025])
    expect(valid?.dailyCounts).toEqual({ '2026-12-08': 2 })
    expect(valid?.statusCounts.applied).toBe(2)
    expect(valid?.statusCounts.offer).toBe(0)
  })
})
