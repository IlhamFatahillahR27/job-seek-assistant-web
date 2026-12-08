import { del, get, keys, set } from 'idb-keyval'
import type {
  ApplicationSummaryIndex,
  ApplicationsYearFile,
} from '../../shared/types/application'
import {
  validateApplicationsYearFile,
  validateSummaryIndex,
} from '../utils/schemaValidation'

export interface CachedYearEntry {
  file: ApplicationsYearFile
  fileId?: string
  modifiedTime?: string
}

export interface CachedSyncMeta {
  lastSyncedAt?: string
  summaryFileId?: string
  summaryModifiedTime?: string
  pendingYears: number[]
}

export interface LocalCachedSnapshot {
  summary: ApplicationSummaryIndex | null
  yearEntries: Record<number, CachedYearEntry>
  meta: CachedSyncMeta
}

const PREFIX = 'jsa:v1'

function summaryKey(userSub: string): string {
  return `${PREFIX}:${userSub}:summary`
}

function metaKey(userSub: string): string {
  return `${PREFIX}:${userSub}:meta`
}

function yearKey(userSub: string, year: number): string {
  return `${PREFIX}:${userSub}:year:${year}`
}

function userKeyPrefix(userSub: string): string {
  return `${PREFIX}:${userSub}:`
}

export async function loadCachedSnapshot(userSub: string): Promise<LocalCachedSnapshot> {
  const empty: LocalCachedSnapshot = {
    summary: null,
    yearEntries: {},
    meta: { pendingYears: [] },
  }

  if (!userSub || typeof indexedDB === 'undefined') {
    return empty
  }

  try {
    const [rawSummary, rawMeta, allKeys] = await Promise.all([
      get<unknown>(summaryKey(userSub)),
      get<Partial<CachedSyncMeta>>(metaKey(userSub)),
      keys(),
    ])

    const yearEntries: Record<number, CachedYearEntry> = {}
    const prefix = `${userKeyPrefix(userSub)}year:`

    const yearKeys = allKeys
      .map(k => String(k))
      .filter(k => k.startsWith(prefix))

    await Promise.all(
      yearKeys.map(async (k) => {
        const yearStr = k.slice(prefix.length)
        const year = Number.parseInt(yearStr, 10)
        if (Number.isNaN(year)) return
        const entry = await get<Partial<CachedYearEntry>>(k)
        if (!entry?.file) return
        try {
          yearEntries[year] = {
            file: validateApplicationsYearFile(entry.file, year),
            fileId: typeof entry.fileId === 'string' ? entry.fileId : undefined,
            modifiedTime: typeof entry.modifiedTime === 'string' ? entry.modifiedTime : undefined,
          }
        }
        catch {
          // Skip corrupted local cache entry; Drive sync will heal it
        }
      }),
    )

    const pendingYears = Array.isArray(rawMeta?.pendingYears)
      ? rawMeta.pendingYears.filter((y): y is number => typeof y === 'number' && Number.isInteger(y))
      : []

    return {
      summary: validateSummaryIndex(rawSummary),
      yearEntries,
      meta: {
        lastSyncedAt: typeof rawMeta?.lastSyncedAt === 'string' ? rawMeta.lastSyncedAt : undefined,
        summaryFileId: typeof rawMeta?.summaryFileId === 'string' ? rawMeta.summaryFileId : undefined,
        summaryModifiedTime: typeof rawMeta?.summaryModifiedTime === 'string' ? rawMeta.summaryModifiedTime : undefined,
        pendingYears,
      },
    }
  }
  catch {
    return empty
  }
}

/**
 * Persists snapshot to browser IndexedDB.
 * Returns `true` on success, `false` if IndexedDB is unavailable or throws (e.g. QuotaExceededError).
 */
export async function saveCachedSnapshot(
  userSub: string,
  snapshot: LocalCachedSnapshot,
): Promise<boolean> {
  if (!userSub || typeof indexedDB === 'undefined') return false

  try {
    const writes: Promise<void>[] = [
      set(metaKey(userSub), snapshot.meta),
    ]

    if (snapshot.summary) {
      writes.push(set(summaryKey(userSub), snapshot.summary))
    }

    for (const [yearStr, entry] of Object.entries(snapshot.yearEntries)) {
      const year = Number.parseInt(yearStr, 10)
      if (!Number.isNaN(year) && entry) {
        writes.push(set(yearKey(userSub, year), entry))
      }
    }

    await Promise.all(writes)
    return true
  }
  catch {
    return false
  }
}

export async function clearUserCache(userSub: string): Promise<boolean> {
  if (!userSub || typeof indexedDB === 'undefined') return false

  try {
    const allKeys = await keys()
    const prefix = userKeyPrefix(userSub)
    const userKeys = allKeys.filter(k => String(k).startsWith(prefix))
    await Promise.all(userKeys.map(k => del(k)))
    return true
  }
  catch {
    return false
  }
}
