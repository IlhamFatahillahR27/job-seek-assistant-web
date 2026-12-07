import { defineStore } from 'pinia'
import type {
  ApplicationStatus,
  ApplicationSummaryIndex,
  DriveFileMeta,
  JobApplicationRecord,
} from '../../shared/types/application'
import { applicationSyncService } from '~/services/applicationSync'
import { DriveApiError } from '~/services/driveAppData'
import {
  loadCachedSnapshot,
  type CachedSyncMeta,
  type CachedYearEntry,
  type LocalCachedSnapshot,
} from '~/services/localCache'

export type SyncStatus = 'idle' | 'hydrating' | 'syncing' | 'synced' | 'offline' | 'error'

export const useApplicationsStore = defineStore('applications', () => {
  const summary = ref<ApplicationSummaryIndex | null>(null)
  const yearEntries = ref<Record<number, CachedYearEntry>>({})
  const meta = ref<CachedSyncMeta>({ pendingYears: [] })
  const remoteFiles = ref<DriveFileMeta[]>([])
  const syncStatus = ref<SyncStatus>('idle')
  const errorMessage = ref<string | null>(null)
  const isOffline = ref(false)

  const allActiveRecords = computed<JobApplicationRecord[]>(() => {
    const records: JobApplicationRecord[] = []
    for (const entry of Object.values(yearEntries.value)) {
      for (const rec of entry.file.records) {
        if (!rec.deletedAt) {
          records.push(rec)
        }
      }
    }
    return records.sort((a, b) => Date.parse(b.appliedAt) - Date.parse(a.appliedAt))
  })

  const availableYears = computed<number[]>(() => {
    if (summary.value?.years.length) {
      return summary.value.years
    }
    return Object.keys(yearEntries.value)
      .map(y => Number.parseInt(y, 10))
      .filter(y => !Number.isNaN(y))
      .sort((a, b) => b - a)
  })

  const lastSyncedAt = computed(() => meta.value.lastSyncedAt ?? null)
  const pendingYears = computed(() => meta.value.pendingYears)
  const hasPendingChanges = computed(() => meta.value.pendingYears.length > 0)

  function getSnapshot(): LocalCachedSnapshot {
    return {
      summary: summary.value,
      yearEntries: yearEntries.value,
      meta: meta.value,
    }
  }

  function applySnapshot(snapshot: LocalCachedSnapshot) {
    summary.value = snapshot.summary
    yearEntries.value = snapshot.yearEntries
    meta.value = snapshot.meta
  }

  function updateOnlineState() {
    if (import.meta.client) {
      isOffline.value = !navigator.onLine
    }
  }

  async function hydrateFromCache() {
    const authStore = useAuthStore()
    const userSub = authStore.user?.sub
    if (!userSub) return

    syncStatus.value = 'hydrating'
    const cached = await loadCachedSnapshot(userSub)
    applySnapshot(cached)
    updateOnlineState()
    syncStatus.value = isOffline.value ? 'offline' : 'idle'
  }

  async function syncNow() {
    const authStore = useAuthStore()
    const userSub = authStore.user?.sub
    if (!userSub) return

    updateOnlineState()
    if (isOffline.value) {
      syncStatus.value = 'offline'
      return
    }

    if (!authStore.accessToken) {
      authStore.markSessionExpired()
      return
    }

    syncStatus.value = 'syncing'
    errorMessage.value = null

    try {
      const result = await applicationSyncService.syncAll(
        authStore.accessToken,
        userSub,
        getSnapshot(),
      )

      summary.value = result.summary
      yearEntries.value = result.yearEntries
      remoteFiles.value = result.remoteFiles
      meta.value = {
        ...meta.value,
        lastSyncedAt: result.lastSyncedAt,
        pendingYears: result.pendingYears,
      }
      syncStatus.value = 'synced'
    }
    catch (err) {
      if (err instanceof DriveApiError && err.isAuthError) {
        authStore.markSessionExpired()
        syncStatus.value = 'error'
        errorMessage.value = 'AUTH_EXPIRED'
        return
      }

      updateOnlineState()
      if (isOffline.value) {
        syncStatus.value = 'offline'
        return
      }

      syncStatus.value = 'error'
      errorMessage.value = err instanceof Error ? err.message : 'Sync failed'
    }
  }

  async function hydrateAndSync() {
    await hydrateFromCache()
    await syncNow()
  }

  async function upsertApplication(record: JobApplicationRecord): Promise<boolean> {
    const authStore = useAuthStore()
    const userSub = authStore.user?.sub
    if (!userSub) return false

    updateOnlineState()
    errorMessage.value = null

    try {
      const tokenToUse = isOffline.value ? null : authStore.accessToken
      if (tokenToUse) {
        syncStatus.value = 'syncing'
      }

      const { snapshot, syncedToDrive } = await applicationSyncService.upsertRecordWithMerge(
        tokenToUse,
        userSub,
        record,
        getSnapshot(),
      )

      applySnapshot(snapshot)
      syncStatus.value = syncedToDrive ? 'synced' : (isOffline.value ? 'offline' : 'idle')
      return true
    }
    catch (err) {
      if (err instanceof DriveApiError && err.isAuthError) {
        authStore.markSessionExpired()
        syncStatus.value = 'error'
        errorMessage.value = 'AUTH_EXPIRED'
        // Local optimistic change is already persisted in IndexedDB
        const cached = await loadCachedSnapshot(userSub)
        applySnapshot(cached)
        return false
      }

      const cached = await loadCachedSnapshot(userSub)
      applySnapshot(cached)
      updateOnlineState()
      syncStatus.value = isOffline.value ? 'offline' : 'error'
      errorMessage.value = err instanceof Error ? err.message : 'Failed to save record'
      return false
    }
  }

  async function updateApplicationStatus(id: string, status: ApplicationStatus): Promise<boolean> {
    const existing = allActiveRecords.value.find(r => r.id === id)
    if (!existing) return false

    const nowIso = new Date().toISOString()
    return await upsertApplication({
      ...existing,
      status,
      statusUpdatedAt: nowIso,
      updatedAt: nowIso,
    })
  }

  async function softDeleteApplication(id: string): Promise<boolean> {
    const existing = allActiveRecords.value.find(r => r.id === id)
    if (!existing) return false

    const nowIso = new Date().toISOString()
    return await upsertApplication({
      ...existing,
      deletedAt: nowIso,
      updatedAt: nowIso,
    })
  }

  function resetState() {
    summary.value = null
    yearEntries.value = {}
    meta.value = { pendingYears: [] }
    remoteFiles.value = []
    syncStatus.value = 'idle'
    errorMessage.value = null
  }

  return {
    summary,
    yearEntries,
    meta,
    remoteFiles,
    syncStatus,
    errorMessage,
    isOffline,
    allActiveRecords,
    availableYears,
    lastSyncedAt,
    pendingYears,
    hasPendingChanges,
    updateOnlineState,
    hydrateFromCache,
    syncNow,
    hydrateAndSync,
    upsertApplication,
    updateApplicationStatus,
    softDeleteApplication,
    resetState,
  }
})
