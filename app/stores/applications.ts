import { defineStore } from 'pinia'
import type {
  ApplicationStatus,
  ApplicationSummaryIndex,
  DriveFileMeta,
  JobApplicationRecord,
  JobPlatform,
} from '../../shared/types/application'
import { applicationSyncService } from '~/services/applicationSync'
import { DriveApiError } from '~/services/driveAppData'
import {
  loadCachedSnapshot,
  type CachedSyncMeta,
  type CachedYearEntry,
  type LocalCachedSnapshot,
} from '~/services/localCache'
import {
  extractYearFromLocalDate,
  getLocalDateString,
  getLocalTimezone,
  normalizeDedupeKey,
} from '~/utils/applicationMerge'
import { parseLocalDate } from '~/utils/heatmap'

export type SyncStatus = 'idle' | 'hydrating' | 'syncing' | 'synced' | 'offline' | 'error'

export interface ManualApplicationInput {
  title: string
  company: string
  appliedDateLocal: string
  url?: string
  platform: JobPlatform
  location?: string
  workplaceType?: 'Remote' | 'Hybrid' | 'On-site' | 'Unspecified'
  status: ApplicationStatus
  recruiterEmail?: string
  notes?: string
}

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

  async function upsertApplication(
    record: JobApplicationRecord,
    options?: { previousYear?: number },
  ): Promise<boolean> {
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
        options,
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

  function getRecordById(id: string): JobApplicationRecord | undefined {
    return allActiveRecords.value.find(r => r.id === id)
  }

  function buildAppliedAtIso(appliedDateLocal: string, fallbackIso: string): string {
    const today = getLocalDateString()
    if (appliedDateLocal === today) {
      return fallbackIso
    }
    const parsed = parseLocalDate(appliedDateLocal)
    if (!parsed) return fallbackIso
    // Midday local time keeps ISO timestamp cleanly aligned with the chosen local date
    const localNoon = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0)
    return localNoon.toISOString()
  }

  async function createManualApplication(input: ManualApplicationInput): Promise<JobApplicationRecord | null> {
    const nowIso = new Date().toISOString()
    const appliedDateLocal = input.appliedDateLocal || getLocalDateString()
    const job = {
      title: input.title.trim(),
      company: input.company.trim(),
      url: input.url?.trim() || undefined,
      platform: input.platform,
      location: input.location?.trim() || undefined,
      workplaceType: input.workplaceType || 'Unspecified',
      recruiterEmail: input.recruiterEmail?.trim() || undefined,
    }

    const record: JobApplicationRecord = {
      id: crypto.randomUUID(),
      schemaVersion: 1,
      appliedAt: buildAppliedAtIso(appliedDateLocal, nowIso),
      appliedDateLocal,
      timezone: getLocalTimezone(),
      status: input.status,
      statusUpdatedAt: nowIso,
      method: 'manual_dashboard',
      source: 'dashboard',
      dedupeKey: normalizeDedupeKey(job),
      job,
      notes: input.notes?.trim() || undefined,
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    }

    const ok = await upsertApplication(record)
    return ok ? record : null
  }

  async function updateApplicationDetails(id: string, input: ManualApplicationInput): Promise<boolean> {
    const existing = getRecordById(id)
    if (!existing) return false

    const nowIso = new Date().toISOString()
    const nextDateLocal = input.appliedDateLocal || existing.appliedDateLocal
    const previousYear = extractYearFromLocalDate(existing.appliedDateLocal) ?? undefined
    const nextJob = {
      ...existing.job,
      title: input.title.trim(),
      company: input.company.trim(),
      url: input.url?.trim() || undefined,
      platform: input.platform,
      location: input.location?.trim() || undefined,
      workplaceType: input.workplaceType || 'Unspecified',
      recruiterEmail: input.recruiterEmail?.trim() || undefined,
    }

    const statusChanged = existing.status !== input.status
    const dateChanged = existing.appliedDateLocal !== nextDateLocal

    return await upsertApplication(
      {
        ...existing,
        appliedDateLocal: nextDateLocal,
        appliedAt: dateChanged ? buildAppliedAtIso(nextDateLocal, nowIso) : existing.appliedAt,
        status: input.status,
        statusUpdatedAt: statusChanged ? nowIso : existing.statusUpdatedAt,
        dedupeKey: normalizeDedupeKey(nextJob),
        job: nextJob,
        notes: input.notes?.trim() || undefined,
        updatedAt: nowIso,
      },
      { previousYear },
    )
  }

  async function updateApplicationNotes(id: string, notes: string): Promise<boolean> {
    const existing = getRecordById(id)
    if (!existing) return false

    const trimmed = notes.trim()
    const currentNotes = existing.notes?.trim() ?? ''
    if (trimmed === currentNotes) return true

    const nowIso = new Date().toISOString()
    return await upsertApplication({
      ...existing,
      notes: trimmed || undefined,
      updatedAt: nowIso,
    })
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
    getRecordById,
    upsertApplication,
    createManualApplication,
    updateApplicationDetails,
    updateApplicationNotes,
    updateApplicationStatus,
    softDeleteApplication,
    resetState,
  }
})
