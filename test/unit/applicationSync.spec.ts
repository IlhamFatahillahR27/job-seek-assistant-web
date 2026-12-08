import { describe, expect, it, vi } from 'vitest'
import type {
  ApplicationsYearFile,
  DriveFileMeta,
  JobApplicationRecord,
} from '../../shared/types/application'
import { ApplicationSyncService, type CacheAdapter } from '../../app/services/applicationSync'
import type { DriveAppDataService } from '../../app/services/driveAppData'
import type { LocalCachedSnapshot } from '../../app/services/localCache'

function createSampleRecord(overrides: Partial<JobApplicationRecord> = {}): JobApplicationRecord {
  return {
    id: 'r-1',
    schemaVersion: 1,
    appliedAt: '2026-11-14T08:00:00.000Z',
    appliedDateLocal: '2026-11-14',
    timezone: 'Asia/Jakarta',
    status: 'applied',
    statusUpdatedAt: '2026-11-14T08:00:00.000Z',
    method: 'manual_dashboard',
    source: 'dashboard',
    dedupeKey: 'acme::frontend',
    job: {
      title: 'Frontend',
      company: 'Acme',
      platform: 'linkedin',
    },
    createdAt: '2026-11-14T08:00:00.000Z',
    updatedAt: '2026-11-14T08:00:00.000Z',
    deletedAt: null,
    ...overrides,
  }
}

function createMemoryCache(initial?: LocalCachedSnapshot): CacheAdapter & { current: LocalCachedSnapshot } {
  const store = {
    current: initial ?? {
      summary: null,
      yearEntries: {},
      meta: { pendingYears: [] },
    },
    async load() {
      return store.current
    },
    async save(_sub: string, snapshot: LocalCachedSnapshot) {
      store.current = snapshot
    },
  }
  return store
}

describe('ApplicationSyncService', () => {
  it('downloads newer remote year file and merges with local records during syncAll', async () => {
    const localRecord = createSampleRecord({
      id: 'shared-1',
      status: 'interview',
      updatedAt: '2026-11-16T00:00:00.000Z',
    })
    const remoteYearFile: ApplicationsYearFile = {
      schemaVersion: 1,
      year: 2026,
      updatedAt: '2026-11-15T00:00:00.000Z',
      records: [
        createSampleRecord({
          id: 'shared-1',
          status: 'applied',
          updatedAt: '2026-11-14T08:00:00.000Z',
        }),
        createSampleRecord({
          id: 'ext-2',
          source: 'extension',
          dedupeKey: 'glints::vue',
          appliedDateLocal: '2026-11-15',
          appliedAt: '2026-11-15T05:00:00.000Z',
        }),
      ],
    }

    const remoteFiles: DriveFileMeta[] = [
      { id: 'f-2026', name: 'jsa-applications-2026.v1.json', modifiedTime: '2026-11-15T05:00:00.000Z' },
      { id: 'f-summary', name: 'jsa-summary-index.v1.json', modifiedTime: '2026-11-15T05:00:00.000Z' },
    ]

    const mockDrive = {
      listAppDataFiles: vi.fn().mockResolvedValue(remoteFiles),
      downloadJsonFile: vi.fn().mockResolvedValue(remoteYearFile),
      updateJsonFile: vi.fn().mockImplementation(async (_tok: string, id: string) => ({
        id,
        name: id === 'f-2026' ? 'jsa-applications-2026.v1.json' : 'jsa-summary-index.v1.json',
        modifiedTime: '2026-11-16T01:00:00.000Z',
      })),
      createJsonFile: vi.fn(),
      findAppDataFile: vi.fn(),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache({
      summary: null,
      yearEntries: {
        2026: {
          file: {
            schemaVersion: 1,
            year: 2026,
            updatedAt: '2026-11-16T00:00:00.000Z',
            records: [localRecord],
          },
          fileId: 'f-2026',
          modifiedTime: '2026-11-14T08:00:00.000Z',
        },
      },
      meta: { pendingYears: [2026] },
    })

    const syncService = new ApplicationSyncService(mockDrive, cache)
    const result = await syncService.syncAll('tok', 'user-1')

    expect(result.pendingYears).toEqual([])
    expect(result.summary?.totalApplications).toBe(2)
    expect(result.summary?.statusCounts.interview).toBe(1)
    expect(result.summary?.statusCounts.applied).toBe(1)
    expect(mockDrive.updateJsonFile).toHaveBeenCalledTimes(2)
  })

  it('persists locally and marks pendingYears when offline (accessToken is null)', async () => {
    const mockDrive = {
      listAppDataFiles: vi.fn(),
      findAppDataFile: vi.fn(),
      downloadJsonFile: vi.fn(),
      createJsonFile: vi.fn(),
      updateJsonFile: vi.fn(),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache()
    const syncService = new ApplicationSyncService(mockDrive, cache)
    const record = createSampleRecord({ id: 'offline-1' })

    const { snapshot, syncedToDrive } = await syncService.upsertRecordWithMerge(
      null,
      'user-1',
      record,
      cache.current,
    )

    expect(syncedToDrive).toBe(false)
    expect(snapshot.meta.pendingYears).toEqual([2026])
    expect(snapshot.summary?.totalApplications).toBe(1)
    expect(mockDrive.findAppDataFile).not.toHaveBeenCalled()
  })

  it('checks Drive modifiedTime before PATCH and merges concurrent extension record', async () => {
    const extensionRecord = createSampleRecord({
      id: 'ext-concurrent',
      source: 'extension',
      dedupeKey: 'linkedin::backend',
      appliedDateLocal: '2026-11-16',
    })
    const webRecord = createSampleRecord({
      id: 'web-new',
      source: 'dashboard',
      dedupeKey: 'custom::frontend',
      appliedDateLocal: '2026-11-17',
    })

    const mockDrive = {
      findAppDataFile: vi.fn()
        .mockResolvedValueOnce({
          id: 'f-2026',
          name: 'jsa-applications-2026.v1.json',
          modifiedTime: '2026-11-16T10:00:00.000Z', // newer than cached
        })
        .mockResolvedValueOnce(null), // summary file doesn't exist yet
      downloadJsonFile: vi.fn().mockResolvedValue({
        schemaVersion: 1,
        year: 2026,
        updatedAt: '2026-11-16T10:00:00.000Z',
        records: [extensionRecord],
      }),
      updateJsonFile: vi.fn().mockResolvedValue({
        id: 'f-2026',
        name: 'jsa-applications-2026.v1.json',
        modifiedTime: '2026-11-17T01:00:00.000Z',
      }),
      createJsonFile: vi.fn().mockResolvedValue({
        id: 'f-summary',
        name: 'jsa-summary-index.v1.json',
        modifiedTime: '2026-11-17T01:00:00.000Z',
      }),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache()
    const syncService = new ApplicationSyncService(mockDrive, cache)

    const { snapshot, syncedToDrive } = await syncService.upsertRecordWithMerge(
      'valid-token',
      'user-1',
      webRecord,
      cache.current,
    )

    expect(syncedToDrive).toBe(true)
    expect(snapshot.meta.pendingYears).toEqual([])
    expect(snapshot.yearEntries[2026]?.file.records).toHaveLength(2)
    expect(snapshot.summary?.totalApplications).toBe(2)
  })

  it('relocates a record safely across years using a LWW tombstone in the previous year file', async () => {
    const original2025 = createSampleRecord({
      id: 'move-1',
      appliedDateLocal: '2025-12-30',
      appliedAt: '2025-12-30T10:00:00.000Z',
      updatedAt: '2025-12-30T10:00:00.000Z',
    })
    const moved2026 = createSampleRecord({
      id: 'move-1',
      appliedDateLocal: '2026-01-03',
      appliedAt: '2026-01-03T12:00:00.000Z',
      updatedAt: '2026-01-03T12:00:00.000Z',
    })

    const mockDrive = {
      findAppDataFile: vi.fn().mockResolvedValue(null),
      downloadJsonFile: vi.fn(),
      updateJsonFile: vi.fn(),
      createJsonFile: vi.fn().mockImplementation(async (_tok: string, name: string) => ({
        id: `id-${name}`,
        name,
        modifiedTime: '2026-01-03T12:01:00.000Z',
      })),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache({
      summary: null,
      yearEntries: {
        2025: {
          file: {
            schemaVersion: 1,
            year: 2025,
            updatedAt: '2025-12-30T10:00:00.000Z',
            records: [original2025],
          },
          fileId: 'f-2025',
          modifiedTime: '2025-12-30T10:00:00.000Z',
        },
      },
      meta: { pendingYears: [] },
    })

    const syncService = new ApplicationSyncService(mockDrive, cache)
    const { snapshot, syncedToDrive } = await syncService.upsertRecordWithMerge(
      'valid-token',
      'user-1',
      moved2026,
      cache.current,
      { previousYear: 2025 },
    )

    expect(syncedToDrive).toBe(true)
    expect(snapshot.meta.pendingYears).toEqual([])
    expect(snapshot.summary?.totalApplications).toBe(1)
    expect(snapshot.summary?.years).toEqual([2026])
    expect(snapshot.yearEntries[2025]?.file.records[0]?.deletedAt).toBeTruthy()
    expect(snapshot.yearEntries[2026]?.file.records[0]?.deletedAt).toBeNull()
  })

  it('merges duplicate Drive files for the same year during syncAll and deletes orphan duplicate', async () => {
    const recFromPrimary = createSampleRecord({ id: 'rec-primary', dedupeKey: 'a::1' })
    const recFromDup = createSampleRecord({ id: 'rec-dup', dedupeKey: 'b::2' })

    const remoteFiles: DriveFileMeta[] = [
      { id: 'f-2026-old', name: 'jsa-applications-2026.v1.json', modifiedTime: '2026-11-14T08:00:00.000Z' },
      { id: 'f-2026-new', name: 'jsa-applications-2026.v1.json', modifiedTime: '2026-11-15T08:00:00.000Z' },
      { id: 'f-summary', name: 'jsa-summary-index.v1.json', modifiedTime: '2026-11-15T08:00:00.000Z' },
    ]

    const mockDrive = {
      listAppDataFiles: vi.fn().mockResolvedValue(remoteFiles),
      downloadJsonFile: vi.fn().mockImplementation(async (_tok: string, id: string) => ({
        schemaVersion: 1,
        year: 2026,
        updatedAt: '2026-11-15T08:00:00.000Z',
        records: id === 'f-2026-new' ? [recFromPrimary] : [recFromDup],
      })),
      updateJsonFile: vi.fn().mockImplementation(async (_tok: string, id: string) => ({
        id,
        name: id === 'f-summary' ? 'jsa-summary-index.v1.json' : 'jsa-applications-2026.v1.json',
        modifiedTime: '2026-11-16T00:00:00.000Z',
      })),
      createJsonFile: vi.fn(),
      findAppDataFile: vi.fn(),
      findAppDataFiles: vi.fn(),
      deleteFile: vi.fn().mockResolvedValue(undefined),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache()
    const syncService = new ApplicationSyncService(mockDrive, cache)
    const result = await syncService.syncAll('tok', 'user-1')

    expect(result.yearEntries[2026]?.file.records.map(r => r.id).sort()).toEqual(['rec-dup', 'rec-primary'])
    expect(result.summaryFileId).toBe('f-summary')
    expect(result.summaryModifiedTime).toBe('2026-11-16T00:00:00.000Z')
    expect(mockDrive.deleteFile).toHaveBeenCalledWith('tok', 'f-2026-old')
  })

  it('persists first-year upload incrementally if cross-year second upload fails', async () => {
    const original2025 = createSampleRecord({
      id: 'move-partial',
      appliedDateLocal: '2025-12-30',
      appliedAt: '2025-12-30T10:00:00.000Z',
      updatedAt: '2025-12-30T10:00:00.000Z',
    })
    const moved2026 = createSampleRecord({
      id: 'move-partial',
      appliedDateLocal: '2026-01-03',
      appliedAt: '2026-01-03T12:00:00.000Z',
      updatedAt: '2026-01-03T12:00:00.000Z',
    })

    const mockDrive = {
      findAppDataFiles: vi.fn().mockResolvedValue([]),
      findAppDataFile: vi.fn().mockResolvedValue(null),
      downloadJsonFile: vi.fn(),
      updateJsonFile: vi.fn(),
      createJsonFile: vi.fn()
        .mockResolvedValueOnce({
          id: 'id-2025',
          name: 'jsa-applications-2025.v1.json',
          modifiedTime: '2026-01-03T12:01:00.000Z',
        })
        .mockRejectedValueOnce(new Error('Simulated network drop on 2026 upload')),
    } as unknown as DriveAppDataService

    const cache = createMemoryCache({
      summary: null,
      yearEntries: {
        2025: {
          file: { schemaVersion: 1, year: 2025, updatedAt: '2025-12-30T10:00:00.000Z', records: [original2025] },
          fileId: 'f-2025',
          modifiedTime: '2025-12-30T10:00:00.000Z',
        },
      },
      meta: { pendingYears: [] },
    })

    const syncService = new ApplicationSyncService(mockDrive, cache)
    await expect(
      syncService.upsertRecordWithMerge('tok', 'user-1', moved2026, cache.current, { previousYear: 2025 }),
    ).rejects.toThrow('Simulated network drop')

    // 2025 succeeded and must already be removed from pendingYears, while 2026 stays pending
    expect(cache.current.meta.pendingYears).toEqual([2026])
    expect(cache.current.yearEntries[2025]?.fileId).toBe('id-2025')
  })
})
