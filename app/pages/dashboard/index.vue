<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Cloud,
  CloudOff,
  Code2,
  Database,
  ExternalLink,
  FolderSync,
  PlusCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-vue-next'
import type { JobApplicationRecord } from '../../../shared/types/application'
import {
  getLocalDateString,
  getLocalTimezone,
  normalizeDedupeKey,
} from '~/utils/applicationMerge'

definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
})

const { t, locale } = useI18n()
const config = useRuntimeConfig()
const authStore = useAuthStore()
const applicationsStore = useApplicationsStore()

useSeoMeta({
  title: () => t('dashboard.metaTitle'),
  robots: 'noindex, nofollow',
})

const isInspectorOpen = ref(true)
const inspectorTab = ref<'summary' | 'years' | 'driveMeta'>('summary')
const isCreatingSample = ref(false)

const formattedLastSynced = computed(() => {
  if (!applicationsStore.lastSyncedAt) {
    return t('dashboard.sync.neverSynced')
  }
  try {
    const dt = new Date(applicationsStore.lastSyncedAt)
    return t('dashboard.sync.lastSynced', {
      time: dt.toLocaleTimeString(locale.value === 'id' ? 'id-ID' : 'en-US', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    })
  }
  catch {
    return applicationsStore.lastSyncedAt
  }
})

const syncBadgeLabel = computed(() => {
  switch (applicationsStore.syncStatus) {
    case 'hydrating':
      return t('dashboard.sync.hydrating')
    case 'syncing':
      return t('dashboard.sync.syncing')
    case 'synced':
      return t('dashboard.sync.synced')
    case 'offline':
      return t('dashboard.sync.offline')
    case 'error':
      return t('dashboard.sync.error')
    default:
      return t('dashboard.sync.idle')
  }
})

const yearFilesPlain = computed(() => {
  const out: Record<number, unknown> = {}
  for (const [year, entry] of Object.entries(applicationsStore.yearEntries)) {
    out[Number(year)] = entry.file
  }
  return out
})

const handleOnline = async () => {
  applicationsStore.updateOnlineState()
  if (authStore.isAuthenticated) {
    await applicationsStore.syncNow()
  }
}

const handleOffline = () => {
  applicationsStore.updateOnlineState()
}

const handleReauth = async () => {
  const ok = await authStore.signInWithGoogle({ prompt: '' })
  if (ok) {
    await applicationsStore.syncNow()
  }
}

const handleCreateSampleRecord = async () => {
  isCreatingSample.value = true
  try {
    const nowIso = new Date().toISOString()
    const appliedDateLocal = getLocalDateString()
    const sampleJob = {
      title: 'Frontend Engineer (Phase 1 Test)',
      company: 'Job Seek Assistant Demo Corp',
      url: 'https://example.com/jobs/frontend-phase1-test',
      platform: 'custom' as const,
      location: 'Remote',
      workplaceType: 'Remote' as const,
    }
    const record: JobApplicationRecord = {
      id: crypto.randomUUID(),
      schemaVersion: 1,
      appliedAt: nowIso,
      appliedDateLocal,
      timezone: getLocalTimezone(),
      status: 'applied',
      statusUpdatedAt: nowIso,
      method: 'manual_dashboard',
      source: 'dashboard',
      dedupeKey: normalizeDedupeKey(sampleJob),
      job: sampleJob,
      notes: 'Created from Phase 1 Web Dashboard to verify Google Drive appDataFolder read/write sync.',
      createdAt: nowIso,
      updatedAt: nowIso,
      deletedAt: null,
    }
    await applicationsStore.upsertApplication(record)
  }
  finally {
    isCreatingSample.value = false
  }
}

onMounted(async () => {
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  await applicationsStore.hydrateAndSync()
})

onBeforeUnmount(() => {
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
})
</script>

<template>
  <div class="space-y-6">
    <!-- Offline Banner -->
    <div
      v-if="applicationsStore.isOffline"
      role="status"
      class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
    >
      <CloudOff class="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <p class="font-bold">{{ t('dashboard.offline.title') }}</p>
        <p class="mt-0.5 text-xs leading-relaxed">{{ t('dashboard.offline.description') }}</p>
      </div>
    </div>

    <!-- Re-auth Banner (HTTP 401 without wiping local cache) -->
    <div
      v-if="authStore.needsReauth"
      role="alert"
      class="flex flex-col justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center"
    >
      <div class="flex items-start gap-3">
        <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <p class="font-bold">{{ t('dashboard.reauth.title') }}</p>
          <p class="mt-0.5 text-xs leading-relaxed">{{ t('dashboard.reauth.description') }}</p>
        </div>
      </div>
      <button
        type="button"
        class="inline-flex shrink-0 items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
        @click="handleReauth"
      >
        {{ t('dashboard.reauth.action') }}
      </button>
    </div>

    <!-- Header & Sync Status -->
    <div class="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:flex-row sm:items-center">
      <div class="flex items-center gap-4">
        <img
          v-if="authStore.user?.picture"
          :src="authStore.user.picture"
          :alt="authStore.user.name"
          class="h-12 w-12 rounded-full ring-2 ring-indigo-100 dark:ring-indigo-900"
          referrerpolicy="no-referrer"
        >
        <div>
          <h1 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {{ t('dashboard.header.welcome', { name: authStore.user?.name || '' }) }}
          </h1>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {{ t('dashboard.header.subtitle') }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <span
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          :class="applicationsStore.syncStatus === 'synced'
            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
            : applicationsStore.syncStatus === 'offline'
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
              : applicationsStore.syncStatus === 'error'
                ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'"
        >
          <CheckCircle2 v-if="applicationsStore.syncStatus === 'synced'" class="h-3.5 w-3.5" />
          <RefreshCw v-else-if="applicationsStore.syncStatus === 'syncing'" class="h-3.5 w-3.5 animate-spin" />
          <Cloud v-else class="h-3.5 w-3.5" />
          <span>{{ syncBadgeLabel }}</span>
        </span>

        <span class="text-xs text-slate-500 dark:text-slate-400">
          {{ formattedLastSynced }}
        </span>

        <span
          v-if="applicationsStore.hasPendingChanges"
          class="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
        >
          {{ t('dashboard.sync.pendingBadge', { count: applicationsStore.pendingYears.length }) }}
        </span>
      </div>
    </div>

    <!-- Summary Cards (Phase 1 AppData Sync Overview) -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900">
        <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
          {{ t('dashboard.summary.totalApplications') }}
        </p>
        <p class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
          {{ applicationsStore.summary?.totalApplications ?? applicationsStore.allActiveRecords.length }}
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900">
        <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
          {{ t('dashboard.summary.activeYears') }}
        </p>
        <p class="mt-2 text-xl font-bold text-indigo-600 dark:text-indigo-400">
          {{ applicationsStore.availableYears.length ? applicationsStore.availableYears.join(', ') : t('dashboard.summary.noYears') }}
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900">
        <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
          {{ t('dashboard.summary.driveFiles') }}
        </p>
        <p class="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
          {{ applicationsStore.remoteFiles.length }}
        </p>
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900">
        <p class="text-xs font-medium text-slate-500 dark:text-slate-400">
          {{ t('dashboard.summary.cacheState') }}
        </p>
        <p class="mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600 dark:text-emerald-400">
          <Database class="h-4 w-4" />
          <span>{{ t('dashboard.summary.cacheReady') }}</span>
        </p>
      </div>
    </div>

    <!-- Empty State with Sample Sync Write Test -->
    <div
      v-if="applicationsStore.allActiveRecords.length === 0 && applicationsStore.syncStatus !== 'syncing'"
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-gray-900"
    >
      <FolderSync class="mx-auto h-10 w-10 text-indigo-600 dark:text-indigo-400" />
      <h2 class="mt-4 text-lg font-bold text-slate-900 dark:text-white">
        {{ t('dashboard.empty.title') }}
      </h2>
      <p class="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('dashboard.empty.description', { version: config.public.extensionVersion }) }}
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <span>{{ t('common.installEdge') }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          :disabled="isCreatingSample"
          class="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:text-indigo-600 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          @click="handleCreateSampleRecord"
        >
          <PlusCircle class="h-4 w-4" />
          <span>{{ isCreatingSample ? t('dashboard.empty.creatingSample') : t('dashboard.empty.createSample') }}</span>
        </button>
      </div>
    </div>

    <!-- AppData Raw JSON Inspector (Phase 1 Exit Criteria Verification) -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Code2 class="h-5 w-5" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">
              {{ t('dashboard.inspector.title') }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ t('dashboard.inspector.subtitle') }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:text-slate-200"
          @click="isInspectorOpen = !isInspectorOpen"
        >
          <span>{{ isInspectorOpen ? t('dashboard.inspector.hide') : t('dashboard.inspector.show') }}</span>
          <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': isInspectorOpen }" />
        </button>
      </div>

      <div v-if="isInspectorOpen" class="p-6">
        <div class="flex flex-wrap gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="inspectorTab === 'summary'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
            @click="inspectorTab = 'summary'"
          >
            {{ t('dashboard.inspector.summaryTab') }}
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="inspectorTab === 'years'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
            @click="inspectorTab = 'years'"
          >
            {{ t('dashboard.inspector.yearsTab', { count: Object.keys(applicationsStore.yearEntries).length }) }}
          </button>
          <button
            type="button"
            class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
            :class="inspectorTab === 'driveMeta'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
            @click="inspectorTab = 'driveMeta'"
          >
            {{ t('dashboard.inspector.driveMetaTab', { count: applicationsStore.remoteFiles.length }) }}
          </button>
        </div>

        <pre
          v-if="inspectorTab === 'summary'"
          class="mt-4 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-emerald-300"
        >{{ applicationsStore.summary ? JSON.stringify(applicationsStore.summary, null, 2) : t('dashboard.inspector.noData') }}</pre>

        <pre
          v-else-if="inspectorTab === 'years'"
          class="mt-4 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-indigo-200"
        >{{ Object.keys(yearFilesPlain).length ? JSON.stringify(yearFilesPlain, null, 2) : t('dashboard.inspector.noData') }}</pre>

        <pre
          v-else
          class="mt-4 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed text-sky-200"
        >{{ applicationsStore.remoteFiles.length ? JSON.stringify(applicationsStore.remoteFiles, null, 2) : t('dashboard.inspector.noData') }}</pre>
      </div>
    </section>

    <!-- Phase 2 Roadmap Note -->
    <div class="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-6 dark:border-indigo-900/60 dark:bg-indigo-950/30">
      <div class="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
        <Sparkles class="h-3.5 w-3.5" />
        <span>{{ t('dashboard.phase2Notice.badge') }}</span>
      </div>
      <h2 class="mt-3 text-base font-bold text-slate-900 dark:text-white">
        {{ t('dashboard.phase2Notice.title') }}
      </h2>
      <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('dashboard.phase2Notice.description') }}
      </p>
    </div>
  </div>
</template>
