import { createPinia, setActivePinia } from 'pinia'
import { computed, ref } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { JobApplicationRecord } from '../../shared/types/application'
import { DriveApiError } from '../../app/services/driveAppData'
import type { LocalCachedSnapshot } from '../../app/services/localCache'

// Stub Nuxt auto-imported globals used inside Pinia stores
vi.stubGlobal('ref', ref)
vi.stubGlobal('computed', computed)
vi.stubGlobal('useRuntimeConfig', () => ({
  public: {
    googleClientId: 'valid-test-client.apps.googleusercontent.com',
  },
}))

const mockLoadCachedSnapshot = vi.fn<(_sub: string) => Promise<LocalCachedSnapshot>>()
const mockClearUserCache = vi.fn<(_sub: string) => Promise<boolean>>()
const mockSyncAll = vi.fn()
const mockUpsertRecordWithMerge = vi.fn()
const mockRevokeGoogleToken = vi.fn().mockResolvedValue(undefined)

vi.mock('~/services/localCache', () => ({
  loadCachedSnapshot: (sub: string) => mockLoadCachedSnapshot(sub),
  saveCachedSnapshot: vi.fn().mockResolvedValue(true),
  clearUserCache: (sub: string) => mockClearUserCache(sub),
}))

vi.mock('~/services/applicationSync', () => ({
  applicationSyncService: {
    syncAll: (...args: unknown[]) => mockSyncAll(...args),
    upsertRecordWithMerge: (...args: unknown[]) => mockUpsertRecordWithMerge(...args),
  },
}))

vi.mock('~/services/googleAuth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/services/googleAuth')>()
  return {
    ...actual,
    revokeGoogleToken: (token: string) => mockRevokeGoogleToken(token),
  }
})

import { useAuthStore } from '../../app/stores/auth'
import { useApplicationsStore } from '../../app/stores/applications'

function makeRecord(id: string, overrides: Partial<JobApplicationRecord> = {}): JobApplicationRecord {
  return {
    id,
    schemaVersion: 1,
    appliedAt: '2026-12-08T08:00:00.000Z',
    appliedDateLocal: '2026-12-08',
    timezone: 'Asia/Jakarta',
    status: 'applied',
    statusUpdatedAt: '2026-12-08T08:00:00.000Z',
    method: 'manual_dashboard',
    source: 'dashboard',
    dedupeKey: `acme::${id}`,
    job: { title: `Role ${id}`, company: 'Acme', platform: 'linkedin' },
    createdAt: '2026-12-08T08:00:00.000Z',
    updatedAt: '2026-12-08T08:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

describe('Pinia stores: auth & applications', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.stubGlobal('useAuthStore', useAuthStore)
    sessionStorage.clear()
    mockLoadCachedSnapshot.mockReset()
    mockClearUserCache.mockReset().mockResolvedValue(true)
    mockSyncAll.mockReset()
    mockUpsertRecordWithMerge.mockReset()
    mockRevokeGoogleToken.mockReset().mockResolvedValue(undefined)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('authStore proactively marks session expired via checkTokenExpiry when token expires', () => {
    const authStore = useAuthStore()
    authStore.user = { sub: 'u1', email: 'u1@example.com', name: 'User One' }
    authStore.accessToken = 'tok-123'
    authStore.expiresAt = Date.now() - 1000 // already expired
    authStore.needsReauth = false

    expect(authStore.checkTokenExpiry()).toBe(false)
    expect(authStore.isAuthenticated).toBe(false)
    expect(authStore.needsReauth).toBe(true)
    expect(authStore.accessToken).toBeNull()
  })

  it('authStore restores active session from sessionStorage and clears it on logout', async () => {
    sessionStorage.setItem('jsa_auth_session_v1', JSON.stringify({
      accessToken: 'live-token',
      expiresAt: Date.now() + 60_000,
      user: { sub: 'u1', email: 'u1@example.com', name: 'User One' },
    }))

    const authStore = useAuthStore()
    authStore.restoreSession()

    expect(authStore.isAuthenticated).toBe(true)
    expect(authStore.user?.email).toBe('u1@example.com')

    await authStore.logout()
    expect(authStore.isAuthenticated).toBe(false)
    expect(authStore.user).toBeNull()
    expect(mockClearUserCache).toHaveBeenCalledWith('u1')
    expect(mockRevokeGoogleToken).toHaveBeenCalledWith('live-token')
  })

  it('applicationsStore serializes concurrent upsertApplication calls via mutex queue without lost updates', async () => {
    const authStore = useAuthStore()
    authStore.user = { sub: 'u1', email: 'u1@example.com', name: 'User One' }
    authStore.accessToken = 'valid-token'
    authStore.expiresAt = Date.now() + 60_000

    const executionOrder: string[] = []
    mockUpsertRecordWithMerge.mockImplementation(async (_tok, _sub, record: JobApplicationRecord, current: LocalCachedSnapshot) => {
      executionOrder.push(`start:${record.id}`)
      await new Promise(resolve => setTimeout(resolve, record.id === 'r1' ? 25 : 5))
      executionOrder.push(`end:${record.id}`)

      const existing = current.yearEntries[2026]?.file.records ?? []
      return {
        syncedToDrive: true,
        localCacheSaved: true,
        snapshot: {
          summary: null,
          yearEntries: {
            2026: {
              file: {
                schemaVersion: 1,
                year: 2026,
                updatedAt: record.updatedAt,
                records: [...existing, record],
              },
            },
          },
          meta: { pendingYears: [] },
        },
      }
    })

    const appStore = useApplicationsStore()
    const [res1, res2] = await Promise.all([
      appStore.upsertApplication(makeRecord('r1')),
      appStore.upsertApplication(makeRecord('r2')),
    ])

    expect(res1.savedLocally).toBe(true)
    expect(res2.savedLocally).toBe(true)
    // Strictly serialized: r1 finishes BEFORE r2 begins
    expect(executionOrder).toEqual(['start:r1', 'end:r1', 'start:r2', 'end:r2'])
    expect(appStore.allActiveRecords.map(r => r.id).sort()).toEqual(['r1', 'r2'])
  })

  it('applicationsStore returns savedLocally=true when Drive fails after local cache persist and surfaces errorMessage', async () => {
    const authStore = useAuthStore()
    authStore.user = { sub: 'u1', email: 'u1@example.com', name: 'User One' }
    authStore.accessToken = 'valid-token'
    authStore.expiresAt = Date.now() + 60_000

    const rec = makeRecord('r-local')
    mockUpsertRecordWithMerge.mockRejectedValueOnce(
      new DriveApiError(403, 'Storage full', { reason: 'storageQuotaExceeded', isQuotaExceeded: true, isAuthError: false }),
    )
    mockLoadCachedSnapshot.mockResolvedValueOnce({
      summary: null,
      yearEntries: {
        2026: {
          file: { schemaVersion: 1, year: 2026, updatedAt: rec.updatedAt, records: [rec] },
        },
      },
      meta: { pendingYears: [2026] },
    })

    const appStore = useApplicationsStore()
    const result = await appStore.upsertApplication(rec)

    expect(result.savedLocally).toBe(true)
    expect(result.syncedToDrive).toBe(false)
    expect(appStore.errorMessage).toBe('DRIVE_QUOTA_EXCEEDED')
    expect(appStore.notice?.key).toBe('savedLocallyPendingSync')
    // Quota error must NOT expire the user session
    expect(authStore.needsReauth).toBe(false)
  })

  it('applicationsStore preserves summaryFileId and summaryModifiedTime in memory after syncNow', async () => {
    const authStore = useAuthStore()
    authStore.user = { sub: 'u1', email: 'u1@example.com', name: 'User One' }
    authStore.accessToken = 'valid-token'
    authStore.expiresAt = Date.now() + 60_000

    mockSyncAll.mockResolvedValueOnce({
      summary: null,
      yearEntries: {},
      remoteFiles: [],
      lastSyncedAt: '2026-12-08T10:00:00.000Z',
      pendingYears: [],
      summaryFileId: 'sum-file-123',
      summaryModifiedTime: '2026-12-08T10:00:00.000Z',
      localCacheSaved: true,
    })

    const appStore = useApplicationsStore()
    await appStore.syncNow()

    expect(appStore.meta.summaryFileId).toBe('sum-file-123')
    expect(appStore.meta.summaryModifiedTime).toBe('2026-12-08T10:00:00.000Z')
    expect(appStore.syncStatus).toBe('synced')
  })
})
