<script setup lang="ts">
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Compass,
  ExternalLink,
  FolderSync,
  Plus,
  RefreshCw,
} from 'lucide-vue-next'
import type { ApplicationStatus, JobApplicationRecord } from '../../../shared/types/application'
import type { TourStepDefinition } from '~/components/dashboard/DashboardTour.vue'
import type { ManualApplicationInput } from '~/stores/applications'
import { getDefaultKpiPeriod, type KpiTimeframe } from '~/utils/dashboardMetrics'
import type { HeatmapPeriod } from '~/utils/heatmap'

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

const kpiTimeframe = ref<KpiTimeframe>('monthly')
const kpiPeriodValue = ref<string>(getDefaultKpiPeriod('monthly').value)
const heatmapPeriod = ref<HeatmapPeriod>('rolling_12m')
const selectedDate = ref<string | null>(null)

const selectedRecordId = ref<string | null>(null)
const isFormModalOpen = ref(false)
const editingRecord = ref<JobApplicationRecord | null>(null)
const isSubmittingForm = ref(false)
const isDeletingRecord = ref(false)
const updatingStatusIds = ref<Record<string, boolean>>({})
const isTourOpen = ref(false)

const tourSteps: TourStepDefinition[] = [
  {
    id: 'nav',
    selector: '[data-tour="nav-menu"]',
    titleKey: 'dashboard.tour.steps.nav.title',
    descriptionKey: 'dashboard.tour.steps.nav.description',
  },
  {
    id: 'sync',
    selector: '[data-tour="sync-action"]',
    titleKey: 'dashboard.tour.steps.sync.title',
    descriptionKey: 'dashboard.tour.steps.sync.description',
  },
  {
    id: 'add-manual',
    selector: '[data-tour="add-manual"]',
    titleKey: 'dashboard.tour.steps.addManual.title',
    descriptionKey: 'dashboard.tour.steps.addManual.description',
  },
  {
    id: 'empty-onboarding',
    selector: '[data-tour="empty-onboarding"]',
    titleKey: 'dashboard.tour.steps.emptyOnboarding.title',
    descriptionKey: 'dashboard.tour.steps.emptyOnboarding.description',
  },
  {
    id: 'kpi',
    selector: '[data-tour="kpi-section"]',
    titleKey: 'dashboard.tour.steps.kpi.title',
    descriptionKey: 'dashboard.tour.steps.kpi.description',
  },
  {
    id: 'heatmap',
    selector: '[data-tour="heatmap-section"]',
    titleKey: 'dashboard.tour.steps.heatmap.title',
    descriptionKey: 'dashboard.tour.steps.heatmap.description',
  },
  {
    id: 'history',
    selector: '[data-tour="history-section"]',
    titleKey: 'dashboard.tour.steps.history.title',
    descriptionKey: 'dashboard.tour.steps.history.description',
  },
]

const selectedRecord = computed<JobApplicationRecord | null>(() => {
  if (!selectedRecordId.value) return null
  return applicationsStore.getRecordById(selectedRecordId.value) ?? null
})

const dailyCounts = computed<Record<string, number>>(() => {
  if (applicationsStore.summary?.dailyCounts) {
    return applicationsStore.summary.dailyCounts
  }
  const counts: Record<string, number> = {}
  for (const rec of applicationsStore.allActiveRecords) {
    counts[rec.appliedDateLocal] = (counts[rec.appliedDateLocal] ?? 0) + 1
  }
  return counts
})

const isEmptyState = computed(() =>
  applicationsStore.allActiveRecords.length === 0
  && applicationsStore.syncStatus !== 'hydrating'
  && applicationsStore.syncStatus !== 'syncing',
)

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

// Keep daily KPI aligned when user clicks a specific date on the Heatmap while in daily KPI mode
watch(selectedDate, (nextDate) => {
  if (nextDate && kpiTimeframe.value === 'daily') {
    kpiPeriodValue.value = nextDate
  }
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

const openCreateModal = () => {
  editingRecord.value = null
  isFormModalOpen.value = true
}

const openEditModal = (record: JobApplicationRecord) => {
  editingRecord.value = record
  isFormModalOpen.value = true
}

const closeFormModal = () => {
  isFormModalOpen.value = false
  editingRecord.value = null
}

const handleFormSubmit = async (payload: ManualApplicationInput) => {
  isSubmittingForm.value = true
  try {
    if (editingRecord.value) {
      const ok = await applicationsStore.updateApplicationDetails(editingRecord.value.id, payload)
      if (ok) {
        closeFormModal()
      }
    }
    else {
      const created = await applicationsStore.createManualApplication(payload)
      if (created) {
        closeFormModal()
      }
    }
  }
  finally {
    isSubmittingForm.value = false
  }
}

const handleInlineStatusChange = async (payload: { id: string; status: ApplicationStatus }) => {
  updatingStatusIds.value = { ...updatingStatusIds.value, [payload.id]: true }
  try {
    await applicationsStore.updateApplicationStatus(payload.id, payload.status)
  }
  finally {
    const next = { ...updatingStatusIds.value }
    delete next[payload.id]
    updatingStatusIds.value = next
  }
}

const handleDrawerStatusChange = async (status: ApplicationStatus) => {
  if (!selectedRecord.value) return
  await handleInlineStatusChange({ id: selectedRecord.value.id, status })
}

const handleDrawerSaveNotes = async (notes: string) => {
  if (!selectedRecord.value) return
  await applicationsStore.updateApplicationNotes(selectedRecord.value.id, notes)
}

const handleDrawerDelete = async () => {
  if (!selectedRecord.value) return
  isDeletingRecord.value = true
  try {
    const ok = await applicationsStore.softDeleteApplication(selectedRecord.value.id)
    if (ok) {
      selectedRecordId.value = null
    }
  }
  finally {
    isDeletingRecord.value = false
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

    <!-- Header & Primary Actions -->
    <div class="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6 lg:flex-row lg:items-center">
      <div class="flex items-center gap-4">
        <img
          v-if="authStore.user?.picture"
          :src="authStore.user.picture"
          :alt="authStore.user.name"
          class="h-12 w-12 rounded-full ring-2 ring-indigo-100 dark:ring-indigo-900"
          referrerpolicy="no-referrer"
        >
        <div class="min-w-0">
          <h1 class="truncate text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {{ t('dashboard.header.welcome', { name: authStore.user?.name || '' }) }}
          </h1>
          <div class="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span
              class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
              :class="applicationsStore.syncStatus === 'synced'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                : applicationsStore.syncStatus === 'offline'
                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                  : applicationsStore.syncStatus === 'error'
                    ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300'
                    : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'"
            >
              <CheckCircle2 v-if="applicationsStore.syncStatus === 'synced'" class="h-3 w-3" />
              <RefreshCw v-else-if="applicationsStore.syncStatus === 'syncing'" class="h-3 w-3 animate-spin" />
              <Cloud v-else class="h-3 w-3" />
              <span>{{ syncBadgeLabel }}</span>
            </span>

            <span class="text-slate-500 dark:text-slate-400">
              {{ formattedLastSynced }}
            </span>

            <span
              v-if="applicationsStore.hasPendingChanges"
              class="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
            >
              {{ t('dashboard.sync.pendingBadge', { count: applicationsStore.pendingYears.length }) }}
            </span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          class="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-950 dark:text-slate-200 dark:hover:border-indigo-600 dark:hover:text-indigo-300"
          @click="isTourOpen = true"
        >
          <Compass class="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>{{ t('dashboard.actions.startTour') }}</span>
        </button>

        <button
          type="button"
          data-tour="add-manual"
          class="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
          @click="openCreateModal"
        >
          <Plus class="h-4 w-4" />
          <span>{{ t('dashboard.actions.addManual') }}</span>
        </button>
      </div>
    </div>

    <!-- Empty State Onboarding -->
    <section
      v-if="isEmptyState"
      data-tour="empty-onboarding"
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center dark:border-slate-700 dark:bg-gray-900 sm:p-10"
    >
      <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
        <FolderSync class="h-6 w-6" />
      </span>
      <h2 class="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
        {{ t('dashboard.empty.title') }}
      </h2>
      <p class="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('dashboard.empty.description', { version: config.public.extensionVersion }) }}
      </p>
      <div class="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
        >
          <span>{{ t('dashboard.empty.installCta', { version: config.public.extensionVersion }) }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>

        <button
          type="button"
          class="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 transition-colors hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
          @click="openCreateModal"
        >
          <Plus class="h-4 w-4" />
          <span>{{ t('dashboard.actions.addManual') }}</span>
        </button>
      </div>
    </section>

    <!-- Active Dashboard Content: KPI Cards + 1-Year Heatmap + Application History -->
    <template v-else>
      <!-- KPI Cards with Harian / Bulanan / Tahunan Filter -->
      <div data-tour="kpi-section">
        <DashboardKpiCards
          v-model:timeframe="kpiTimeframe"
          v-model:period-value="kpiPeriodValue"
          :records="applicationsStore.allActiveRecords"
          :daily-counts="dailyCounts"
          :available-years="applicationsStore.availableYears"
        />
      </div>

      <!-- 1-Year Heatmap -->
      <div data-tour="heatmap-section">
        <DashboardHeatmap
          v-model:period="heatmapPeriod"
          v-model:selected-date="selectedDate"
          :daily-counts="dailyCounts"
          :available-years="applicationsStore.availableYears"
        />
      </div>

      <!-- Applications History (Table Desktop / Cards Mobile) -->
      <div data-tour="history-section">
        <DashboardApplicationList
          v-model:selected-date="selectedDate"
          :records="applicationsStore.allActiveRecords"
          :updating-ids="updatingStatusIds"
          @select="selectedRecordId = $event.id"
          @status-change="handleInlineStatusChange"
          @add-manual="openCreateModal"
        />
      </div>
    </template>

    <!-- Interactive Spotlight User Guide Tour (Intro.js Style) -->
    <DashboardTour
      :open="isTourOpen"
      :steps="tourSteps"
      @close="isTourOpen = false"
    />

    <!-- Slide-over Detail Drawer -->
    <DashboardApplicationDetailDrawer
      :record="selectedRecord"
      :is-saving-status="Boolean(selectedRecord && updatingStatusIds[selectedRecord.id])"
      :is-deleting="isDeletingRecord"
      @close="selectedRecordId = null"
      @status-change="handleDrawerStatusChange"
      @save-notes="handleDrawerSaveNotes"
      @edit="selectedRecord && openEditModal(selectedRecord)"
      @delete="handleDrawerDelete"
    />

    <!-- Manual Add / Edit Modal -->
    <DashboardApplicationFormModal
      :open="isFormModalOpen"
      :editing-record="editingRecord"
      :dedupe-map="applicationsStore.summary?.dedupeMap"
      :is-submitting="isSubmittingForm"
      @close="closeFormModal"
      @submit="handleFormSubmit"
    />
  </div>
</template>
