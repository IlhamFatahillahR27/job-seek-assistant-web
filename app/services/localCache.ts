import { del, get, keys, set } from 'idb-keyval'
import type {
  ApplicationSummaryIndex,
  ApplicationsYearFile,
} from '../../shared/types/application'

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
    const [summary, meta, allKeys] = await Promise.all([
      get<ApplicationSummaryIndex>(summaryKey(userSub)),
      get<CachedSyncMeta>(metaKey(userSub)),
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
        const entry = await get<CachedYearEntry>(k)
        if (entry) {
          yearEntries[year] = entry
        }
      }),
    )

    return {
      summary: summary ?? null,
      yearEntries,
      meta: meta ?? { pendingYears: [] },
    }
  }
  catch {
    return empty
  }
}

export async function saveCachedSnapshot(
  userSub: string,
  snapshot: LocalCachedSnapshot,
): Promise<void> {
  if (!userSub || typeof indexedDB === 'undefined') return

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
  }
  catch {
    // Best-effort local persistence
  }
}

export async function clearUserCache(userSub: string): Promise<void> {
  if (!userSub || typeof indexedDB === 'undefined') return

  try {
    const allKeys = await keys()
    const prefix = userKeyPrefix(userSub)
    const userKeys = allKeys.filter(k => String(k).startsWith(prefix))
    await Promise.all(userKeys.map(k => del(k)))
  }
  catch {
    // Ignore IndexedDB cleanup errors
  }
}
