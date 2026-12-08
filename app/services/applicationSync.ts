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
import {
  validateApplicationsYearFile,
  validateSummaryIndex,
} from '../utils/schemaValidation'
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
  summaryFileId?: string
  summaryModifiedTime?: string
  localCacheSaved: boolean
}

export interface CacheAdapter {
  load: (userSub: string) => Promise<LocalCachedSnapshot>
  save: (userSub: string, snapshot: LocalCachedSnapshot) => Promise<boolean | void>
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

function sortFilesNewestFirst(files: DriveFileMeta[]): DriveFileMeta[] {
  return [...files].sort((a, b) => Date.parse(b.modifiedTime) - Date.parse(a.modifiedTime))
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

  private async cleanupDuplicateFiles(accessToken: string, duplicateFiles: DriveFileMeta[]): Promise<void> {
    if (!duplicateFiles.length || typeof this.drive.deleteFile !== 'function') return
    for (const dup of duplicateFiles) {
      try {
        await this.drive.deleteFile(accessToken, dup.id)
      }
      catch {
        // Best-effort cleanup; merged records are already safe in the primary file
      }
    }
  }

  /**
   * Full bidirectional sync between local IndexedDB snapshot and Google Drive `appDataFolder`.
   * - Downloads any remote year file newer than cached `modifiedTime` and merges per-record (LWW).
   * - Merges and cleans up duplicate Drive files sharing the same year filename.
   * - Validates downloaded JSON payloads at runtime before merging.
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
    const remoteSummaryMetas = sortFilesNewestFirst(
      remoteFiles.filter(f => f.name === SUMMARY_INDEX_FILENAME),
    )
    const remoteSummaryMeta = remoteSummaryMetas[0]
    const duplicateSummaryMetas = remoteSummaryMetas.slice(1)

    const remoteYearGroups = new Map<number, DriveFileMeta[]>()
    for (const file of remoteFiles) {
      const year = parseYearFromFileName(file.name)
      if (year !== null) {
        const list = remoteYearGroups.get(year) ?? []
        list.push(file)
        remoteYearGroups.set(year, list)
      }
    }

    const remotePrimaryYearMetas = new Map<number, DriveFileMeta>()
    const remoteDuplicateYearMetas = new Map<number, DriveFileMeta[]>()
    for (const [year, files] of remoteYearGroups.entries()) {
      const sorted = sortFilesNewestFirst(files)
      remotePrimaryYearMetas.set(year, sorted[0]!)
      if (sorted.length > 1) {
        remoteDuplicateYearMetas.set(year, sorted.slice(1))
      }
    }

    const pendingSet = new Set<number>(snapshot.meta.pendingYears)
    const nowIso = new Date().toISOString()
    let summaryNeedsUpload = duplicateSummaryMetas.length > 0

    // 1. Download remote year files that are missing locally, newer than cache, or have duplicates
    for (const [year, primaryMeta] of remotePrimaryYearMetas.entries()) {
      const duplicates = remoteDuplicateYearMetas.get(year) ?? []
      const localEntry = snapshot.yearEntries[year]
      const remoteIsNewer = !localEntry || localEntry.modifiedTime !== primaryMeta.modifiedTime || duplicates.length > 0

      if (remoteIsNewer) {
        const filesToRead = [primaryMeta, ...duplicates]
        let combinedRemoteRecords: JobApplicationRecord[] = []

        for (const meta of filesToRead) {
          const rawRemote = await this.drive.downloadJsonFile<unknown>(accessToken, meta.id)
          const validated = validateApplicationsYearFile(rawRemote, year)
          combinedRemoteRecords = mergeRecords(combinedRemoteRecords, validated.records)
        }

        const mergedRecords = localEntry
          ? mergeRecords(localEntry.file.records, combinedRemoteRecords)
          : combinedRemoteRecords

        snapshot.yearEntries[year] = {
          file: {
            schemaVersion: 1,
            year,
            updatedAt: nowIso,
            records: mergedRecords,
          },
          fileId: primaryMeta.id,
          modifiedTime: primaryMeta.modifiedTime,
        }

        if (duplicates.length > 0) {
          // Force write-back of deduplicated merged records to primary file before deleting duplicates
          pendingSet.add(year)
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
      const remoteMeta = remotePrimaryYearMetas.get(year)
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

      // Clean up duplicate Drive files only AFTER primary upload succeeds
      const duplicates = remoteDuplicateYearMetas.get(year)
      if (duplicates?.length) {
        await this.cleanupDuplicateFiles(accessToken, duplicates)
      }

      // Persist incrementally after each year succeeds
      snapshot.meta.pendingYears = Array.from(pendingSet)
      await this.cache.save(userSub, snapshot)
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

        if (duplicateSummaryMetas.length > 0) {
          await this.cleanupDuplicateFiles(accessToken, duplicateSummaryMetas)
        }
      }
      else {
        snapshot.meta.summaryFileId = remoteSummaryMeta.id
        snapshot.meta.summaryModifiedTime = remoteSummaryMeta.modifiedTime
      }
    }
    else if (remoteSummaryMeta) {
      const rawSummary = await this.drive.downloadJsonFile<unknown>(
        accessToken,
        remoteSummaryMeta.id,
      )
      snapshot.summary = validateSummaryIndex(rawSummary)
      snapshot.meta.summaryFileId = remoteSummaryMeta.id
      snapshot.meta.summaryModifiedTime = remoteSummaryMeta.modifiedTime
    }

    snapshot.meta.lastSyncedAt = nowIso
    snapshot.meta.pendingYears = Array.from(pendingSet)

    const saved = await this.cache.save(userSub, snapshot)

    return {
      summary: snapshot.summary,
      yearEntries: snapshot.yearEntries,
      remoteFiles,
      lastSyncedAt: nowIso,
      pendingYears: snapshot.meta.pendingYears,
      summaryFileId: snapshot.meta.summaryFileId,
      summaryModifiedTime: snapshot.meta.summaryModifiedTime,
      localCacheSaved: saved !== false,
    }
  }

  /**
   * Optimistic concurrency write for a single record:
   * 1. Merges record into local snapshot and persists to IndexedDB immediately.
   *    If the record's year changed (`previousYear !== targetYear`), writes a soft-delete
   *    tombstone in `previousYear` so LWW merges never resurrect the old entry.
   * 2. Checks Drive `modifiedTime` (and duplicate files) before PATCH; downloads & merges if remote changed.
   * 3. Persists snapshot incrementally to IndexedDB after each year file succeeds uploading.
   * 4. Uploads recomputed `jsa-summary-index.v1.json`.
   */
  async upsertRecordWithMerge(
    accessToken: string | null,
    userSub: string,
    record: JobApplicationRecord,
    currentSnapshot: LocalCachedSnapshot,
    options?: { previousYear?: number },
  ): Promise<{ snapshot: LocalCachedSnapshot; syncedToDrive: boolean; localCacheSaved: boolean }> {
    const nowIso = new Date().toISOString()
    const year = extractYearFromLocalDate(record.appliedDateLocal) ?? new Date().getFullYear()
    const previousYear = options?.previousYear && options.previousYear !== year
      ? options.previousYear
      : null

    const affectedYears = previousYear ? [previousYear, year] : [year]
    const snapshot: LocalCachedSnapshot = {
      summary: currentSnapshot.summary,
      yearEntries: { ...currentSnapshot.yearEntries },
      meta: {
        ...currentSnapshot.meta,
        pendingYears: Array.from(new Set([...currentSnapshot.meta.pendingYears, ...affectedYears])),
      },
    }

    // If moving across years, write a LWW tombstone in the old year file
    if (previousYear !== null) {
      const prevEntry = snapshot.yearEntries[previousYear]
      const prevExisting = prevEntry?.file.records.find(r => r.id === record.id)
      if (prevEntry && prevExisting) {
        const tombstone: JobApplicationRecord = {
          ...prevExisting,
          deletedAt: nowIso,
          updatedAt: nowIso,
        }
        snapshot.yearEntries[previousYear] = {
          file: {
            schemaVersion: 1,
            year: previousYear,
            updatedAt: nowIso,
            records: mergeRecords([tombstone], prevEntry.file.records),
          },
          fileId: prevEntry.fileId,
          modifiedTime: prevEntry.modifiedTime,
        }
      }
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
    const initialSaved = await this.cache.save(userSub, snapshot)
    const localCacheSaved = initialSaved !== false

    if (!accessToken) {
      return { snapshot, syncedToDrive: false, localCacheSaved }
    }

    for (const targetYear of affectedYears) {
      const localTargetEntry = snapshot.yearEntries[targetYear]
      if (!localTargetEntry) continue

      const fileName = getYearFileName(targetYear)
      const remoteMatches = typeof this.drive.findAppDataFiles === 'function'
        ? await this.drive.findAppDataFiles(accessToken, fileName)
        : (await this.drive.findAppDataFile(accessToken, fileName).then(f => (f ? [f] : [])))

      const remoteMeta = remoteMatches[0] ?? null
      const duplicateMetas = remoteMatches.slice(1)

      let finalRecords = localTargetEntry.file.records
      if (
        remoteMeta
        && (remoteMeta.modifiedTime !== localTargetEntry.modifiedTime || duplicateMetas.length > 0)
      ) {
        let combinedRemoteRecords: JobApplicationRecord[] = []
        for (const meta of remoteMatches) {
          const rawRemote = await this.drive.downloadJsonFile<unknown>(accessToken, meta.id)
          const validated = validateApplicationsYearFile(rawRemote, targetYear)
          combinedRemoteRecords = mergeRecords(combinedRemoteRecords, validated.records)
        }
        finalRecords = mergeRecords(localTargetEntry.file.records, combinedRemoteRecords)
      }

      const finalYearFile: ApplicationsYearFile = {
        schemaVersion: 1,
        year: targetYear,
        updatedAt: nowIso,
        records: finalRecords,
      }

      const uploadedYearMeta = remoteMeta
        ? await this.drive.updateJsonFile(accessToken, remoteMeta.id, finalYearFile)
        : await this.drive.createJsonFile(accessToken, fileName, finalYearFile)

      snapshot.yearEntries[targetYear] = {
        file: finalYearFile,
        fileId: uploadedYearMeta.id,
        modifiedTime: uploadedYearMeta.modifiedTime,
      }

      // Remove only this completed year from pendingYears and persist incrementally
      // so a partial failure on a subsequent year never loses this upload's state
      snapshot.meta.pendingYears = snapshot.meta.pendingYears.filter(y => y !== targetYear)
      snapshot.summary = recomputeSummaryIndex(toYearFilesMap(snapshot.yearEntries), nowIso)
      await this.cache.save(userSub, snapshot)

      if (duplicateMetas.length > 0) {
        await this.cleanupDuplicateFiles(accessToken, duplicateMetas)
      }
    }

    const finalSummary = recomputeSummaryIndex(toYearFilesMap(snapshot.yearEntries), nowIso)
    snapshot.summary = finalSummary

    const remoteSummaryMatches = typeof this.drive.findAppDataFiles === 'function'
      ? await this.drive.findAppDataFiles(accessToken, SUMMARY_INDEX_FILENAME)
      : (await this.drive.findAppDataFile(accessToken, SUMMARY_INDEX_FILENAME).then(f => (f ? [f] : [])))

    const remoteSummaryMeta = remoteSummaryMatches[0] ?? null
    const duplicateSummaryMetas = remoteSummaryMatches.slice(1)

    const uploadedSummaryMeta = remoteSummaryMeta
      ? await this.drive.updateJsonFile(accessToken, remoteSummaryMeta.id, finalSummary)
      : await this.drive.createJsonFile(accessToken, SUMMARY_INDEX_FILENAME, finalSummary)

    snapshot.meta.summaryFileId = uploadedSummaryMeta.id
    snapshot.meta.summaryModifiedTime = uploadedSummaryMeta.modifiedTime
    snapshot.meta.lastSyncedAt = nowIso

    const finalSaved = await this.cache.save(userSub, snapshot)

    if (duplicateSummaryMetas.length > 0) {
      await this.cleanupDuplicateFiles(accessToken, duplicateSummaryMetas)
    }

    return {
      snapshot,
      syncedToDrive: true,
      localCacheSaved: localCacheSaved && finalSaved !== false,
    }
  }
}

export const applicationSyncService = new ApplicationSyncService()
