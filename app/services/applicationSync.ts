import {
  SUMMARY_INDEX_FILENAME,
  getYearFileName,
  parseYearFromFileName,
  type ApplicationSummaryIndex,
  type ApplicationsYearFile,
  type DriveFileMeta,
  type JobApplicationRecord,
} from '../../shared/types/application'
import {
  extractYearFromLocalDate,
  mergeRecords,
  recomputeSummaryIndex,
} from '../utils/applicationMerge'
import { DriveAppDataService, driveAppDataService } from './driveAppData'
import {
  loadCachedSnapshot,
  saveCachedSnapshot,
  type CachedYearEntry,
  type LocalCachedSnapshot,
} from './localCache'

export interface SyncResult {
  summary: ApplicationSummaryIndex | null
  yearEntries: Record<number, CachedYearEntry>
  remoteFiles: DriveFileMeta[]
  lastSyncedAt: string
  pendingYears: number[]
}

export interface CacheAdapter {
  load: (userSub: string) => Promise<LocalCachedSnapshot>
  save: (userSub: string, snapshot: LocalCachedSnapshot) => Promise<void>
}

const defaultCacheAdapter: CacheAdapter = {
  load: loadCachedSnapshot,
  save: saveCachedSnapshot,
}

function toYearFilesMap(entries: Record<number, CachedYearEntry>): Record<number, ApplicationsYearFile> {
  const map: Record<number, ApplicationsYearFile> = {}
  for (const [y, entry] of Object.entries(entries)) {
    const year = Number.parseInt(y, 10)
    if (!Number.isNaN(year) && entry) {
      map[year] = entry.file
    }
  }
  return map
}

export class ApplicationSyncService {
  private readonly drive: DriveAppDataService
  private readonly cache: CacheAdapter

  constructor(
    drive: DriveAppDataService = driveAppDataService,
    cache: CacheAdapter = defaultCacheAdapter,
  ) {
    this.drive = drive
    this.cache = cache
  }

  /**
   * Full bidirectional sync between local IndexedDB snapshot and Google Drive `appDataFolder`.
   * - Downloads any remote year file newer than cached `modifiedTime` and merges per-record (LWW).
   * - Pushes pending local years and updates `jsa-summary-index.v1.json`.
   */
  async syncAll(
    accessToken: string,
    userSub: string,
    currentSnapshot?: LocalCachedSnapshot,
  ): Promise<SyncResult> {
    const snapshot: LocalCachedSnapshot = currentSnapshot
      ? {
          summary: currentSnapshot.summary,
          yearEntries: { ...currentSnapshot.yearEntries },
          meta: {
            ...currentSnapshot.meta,
            pendingYears: [...currentSnapshot.meta.pendingYears],
          },
        }
      : await this.cache.load(userSub)

    const remoteFiles = await this.drive.listAppDataFiles(accessToken)
    const remoteSummaryMeta = remoteFiles.find(f => f.name === SUMMARY_INDEX_FILENAME)
    const remoteYearMetas = new Map<number, DriveFileMeta>()

    for (const file of remoteFiles) {
      const year = parseYearFromFileName(file.name)
      if (year !== null) {
        remoteYearMetas.set(year, file)
      }
    }

    const pendingSet = new Set<number>(snapshot.meta.pendingYears)
    const nowIso = new Date().toISOString()
    let summaryNeedsUpload = false

    // 1. Download remote year files that are missing locally or have a newer modifiedTime
    for (const [year, remoteMeta] of remoteYearMetas.entries()) {
      const localEntry = snapshot.yearEntries[year]
      const remoteIsNewer = !localEntry || localEntry.modifiedTime !== remoteMeta.modifiedTime

      if (remoteIsNewer) {
        const remoteFile = await this.drive.downloadJsonFile<ApplicationsYearFile>(
          accessToken,
          remoteMeta.id,
        )

        const mergedRecords = localEntry
          ? mergeRecords(localEntry.file.records, remoteFile.records)
          : remoteFile.records

        snapshot.yearEntries[year] = {
          file: {
            schemaVersion: 1,
            year,
            updatedAt: nowIso,
            records: mergedRecords,
          },
          fileId: remoteMeta.id,
          modifiedTime: remoteMeta.modifiedTime,
        }
      }
    }

    // 2. Push any pending local year files safely after merging with latest remote
    for (const year of Array.from(pendingSet)) {
      const entry = snapshot.yearEntries[year]
      if (!entry) {
        pendingSet.delete(year)
        continue
      }

      const fileName = getYearFileName(year)
      const remoteMeta = remoteYearMetas.get(year)
      const updatedFile: ApplicationsYearFile = {
        schemaVersion: 1,
        year,
        updatedAt: nowIso,
        records: entry.file.records,
      }

      const uploadedMeta = remoteMeta
        ? await this.drive.updateJsonFile(accessToken, remoteMeta.id, updatedFile)
        : await this.drive.createJsonFile(accessToken, fileName, updatedFile)

      snapshot.yearEntries[year] = {
        file: updatedFile,
        fileId: uploadedMeta.id,
        modifiedTime: uploadedMeta.modifiedTime,
      }
      pendingSet.delete(year)
      summaryNeedsUpload = true
    }

    // 3. Recompute or download summary index
    const hasYearEntries = Object.keys(snapshot.yearEntries).length > 0
    if (hasYearEntries) {
      const computedSummary = recomputeSummaryIndex(toYearFilesMap(snapshot.yearEntries), nowIso)
      snapshot.summary = computedSummary

      if (summaryNeedsUpload || !remoteSummaryMeta) {
        const uploadedSummary = remoteSummaryMeta
          ? await this.drive.updateJsonFile(accessToken, remoteSummaryMeta.id, computedSummary)
          : await this.drive.createJsonFile(accessToken, SUMMARY_INDEX_FILENAME, computedSummary)

        snapshot.meta.summaryFileId = uploadedSummary.id
        snapshot.meta.summaryModifiedTime = uploadedSummary.modifiedTime
      }
      else {
        snapshot.meta.summaryFileId = remoteSummaryMeta.id
        snapshot.meta.summaryModifiedTime = remoteSummaryMeta.modifiedTime
      }
    }
    else if (remoteSummaryMeta) {
      snapshot.summary = await this.drive.downloadJsonFile<ApplicationSummaryIndex>(
        accessToken,
        remoteSummaryMeta.id,
      )
      snapshot.meta.summaryFileId = remoteSummaryMeta.id
      snapshot.meta.summaryModifiedTime = remoteSummaryMeta.modifiedTime
    }

    snapshot.meta.lastSyncedAt = nowIso
    snapshot.meta.pendingYears = Array.from(pendingSet)

    await this.cache.save(userSub, snapshot)

    return {
      summary: snapshot.summary,
      yearEntries: snapshot.yearEntries,
      remoteFiles,
      lastSyncedAt: nowIso,
      pendingYears: snapshot.meta.pendingYears,
    }
  }

  /**
   * Optimistic concurrency write for a single record:
   * 1. Merges record into local snapshot and persists to IndexedDB immediately.
   * 2. Checks Drive `modifiedTime` before PATCH; downloads & merges if remote changed.
   * 3. Uploads updated year file + recomputed `jsa-summary-index.v1.json`.
   */
  async upsertRecordWithMerge(
    accessToken: string | null,
    userSub: string,
    record: JobApplicationRecord,
    currentSnapshot: LocalCachedSnapshot,
  ): Promise<{ snapshot: LocalCachedSnapshot; syncedToDrive: boolean }> {
    const nowIso = new Date().toISOString()
    const year = extractYearFromLocalDate(record.appliedDateLocal) ?? new Date().getFullYear()

    const snapshot: LocalCachedSnapshot = {
      summary: currentSnapshot.summary,
      yearEntries: { ...currentSnapshot.yearEntries },
      meta: {
        ...currentSnapshot.meta,
        pendingYears: Array.from(new Set([...currentSnapshot.meta.pendingYears, year])),
      },
    }

    const existingEntry = snapshot.yearEntries[year]
    const optimisticRecords = mergeRecords(
      [record],
      existingEntry ? existingEntry.file.records : [],
    )

    snapshot.yearEntries[year] = {
      file: {
        schemaVersion: 1,
        year,
        updatedAt: nowIso,
        records: optimisticRecords,
      },
      fileId: existingEntry?.fileId,
      modifiedTime: existingEntry?.modifiedTime,
    }
    snapshot.summary = recomputeSummaryIndex(toYearFilesMap(snapshot.yearEntries), nowIso)

    // Always persist locally first (Local-First safety)
    await this.cache.save(userSub, snapshot)

    if (!accessToken) {
      return { snapshot, syncedToDrive: false }
    }

    const fileName = getYearFileName(year)
    const remoteMeta = await this.drive.findAppDataFile(accessToken, fileName)

    let finalRecords = optimisticRecords
    if (remoteMeta && remoteMeta.modifiedTime !== existingEntry?.modifiedTime) {
      const remoteFile = await this.drive.downloadJsonFile<ApplicationsYearFile>(
        accessToken,
        remoteMeta.id,
      )
      finalRecords = mergeRecords(optimisticRecords, remoteFile.records)
    }

    const finalYearFile: ApplicationsYearFile = {
      schemaVersion: 1,
      year,
      updatedAt: nowIso,
      records: finalRecords,
    }

    const uploadedYearMeta = remoteMeta
      ? await this.drive.updateJsonFile(accessToken, remoteMeta.id, finalYearFile)
      : await this.drive.createJsonFile(accessToken, fileName, finalYearFile)

    snapshot.yearEntries[year] = {
      file: finalYearFile,
      fileId: uploadedYearMeta.id,
      modifiedTime: uploadedYearMeta.modifiedTime,
    }

    const finalSummary = recomputeSummaryIndex(toYearFilesMap(snapshot.yearEntries), nowIso)
    snapshot.summary = finalSummary

    const remoteSummaryMeta = await this.drive.findAppDataFile(accessToken, SUMMARY_INDEX_FILENAME)
    const uploadedSummaryMeta = remoteSummaryMeta
      ? await this.drive.updateJsonFile(accessToken, remoteSummaryMeta.id, finalSummary)
      : await this.drive.createJsonFile(accessToken, SUMMARY_INDEX_FILENAME, finalSummary)

    snapshot.meta.summaryFileId = uploadedSummaryMeta.id
    snapshot.meta.summaryModifiedTime = uploadedSummaryMeta.modifiedTime
    snapshot.meta.lastSyncedAt = nowIso
    snapshot.meta.pendingYears = snapshot.meta.pendingYears.filter(y => y !== year)

    await this.cache.save(userSub, snapshot)

    return { snapshot, syncedToDrive: true }
  }
}

export const applicationSyncService = new ApplicationSyncService()
