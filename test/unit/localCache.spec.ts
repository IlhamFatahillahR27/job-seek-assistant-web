import { beforeEach, describe, expect, it, vi } from 'vitest'

const memoryIdb = new Map<string, unknown>()
let shouldThrowOnSet = false

vi.mock('idb-keyval', () => ({
  get: vi.fn(async (key: string) => memoryIdb.get(key)),
  set: vi.fn(async (key: string, val: unknown) => {
    if (shouldThrowOnSet) {
      throw new DOMException('Quota exceeded', 'QuotaExceededError')
    }
    memoryIdb.set(key, val)
  }),
  del: vi.fn(async (key: string) => {
    memoryIdb.delete(key)
  }),
  keys: vi.fn(async () => Array.from(memoryIdb.keys())),
}))

import {
  clearUserCache,
  loadCachedSnapshot,
  saveCachedSnapshot,
  type LocalCachedSnapshot,
} from '../../app/services/localCache'

describe('localCache service', () => {
  beforeEach(() => {
    memoryIdb.clear()
    shouldThrowOnSet = false
    // Provide a stub indexedDB global so happy-dom enables cache paths
    vi.stubGlobal('indexedDB', {})
  })

  it('saves, loads, and clears user-scoped IndexedDB snapshots cleanly', async () => {
    const snapshot: LocalCachedSnapshot = {
      summary: {
        schemaVersion: 1,
        updatedAt: '2026-12-08T00:00:00.000Z',
        years: [2026],
        totalApplications: 1,
        dailyCounts: { '2026-12-08': 1 },
        statusCounts: {
          applied: 1,
          screening: 0,
          interview: 0,
          technical_test: 0,
          offer: 0,
          rejected: 0,
          no_response: 0,
        },
        dedupeMap: {},
      },
      yearEntries: {
        2026: {
          file: {
            schemaVersion: 1,
            year: 2026,
            updatedAt: '2026-12-08T00:00:00.000Z',
            records: [
              {
                id: 'r-1',
                schemaVersion: 1,
                appliedAt: '2026-12-08T08:00:00.000Z',
                appliedDateLocal: '2026-12-08',
                timezone: 'Asia/Jakarta',
                status: 'applied',
                statusUpdatedAt: '2026-12-08T08:00:00.000Z',
                method: 'manual_dashboard',
                source: 'dashboard',
                dedupeKey: 'acme::dev',
                job: { title: 'Dev', company: 'Acme', platform: 'linkedin' },
                createdAt: '2026-12-08T08:00:00.000Z',
                updatedAt: '2026-12-08T08:00:00.000Z',
                deletedAt: null,
              },
            ],
          },
          fileId: 'f-2026',
          modifiedTime: '2026-12-08T08:00:00.000Z',
        },
      },
      meta: {
        lastSyncedAt: '2026-12-08T08:00:00.000Z',
        summaryFileId: 'f-sum',
        summaryModifiedTime: '2026-12-08T08:00:00.000Z',
        pendingYears: [],
      },
    }

    const saved = await saveCachedSnapshot('user-a', snapshot)
    expect(saved).toBe(true)

    const loaded = await loadCachedSnapshot('user-a')
    expect(loaded.summary?.totalApplications).toBe(1)
    expect(loaded.yearEntries[2026]?.file.records).toHaveLength(1)
    expect(loaded.meta.summaryFileId).toBe('f-sum')

    // Other user remains isolated
    const loadedOther = await loadCachedSnapshot('user-b')
    expect(loadedOther.summary).toBeNull()
    expect(Object.keys(loadedOther.yearEntries)).toHaveLength(0)

    await clearUserCache('user-a')
    const afterClear = await loadCachedSnapshot('user-a')
    expect(afterClear.summary).toBeNull()
    expect(Object.keys(afterClear.yearEntries)).toHaveLength(0)
  })

  it('returns false from saveCachedSnapshot when IndexedDB throws QuotaExceededError', async () => {
    shouldThrowOnSet = true
    const ok = await saveCachedSnapshot('user-a', {
      summary: null,
      yearEntries: {},
      meta: { pendingYears: [2026] },
    })
    expect(ok).toBe(false)
  })
})
