<script setup lang="ts">
import {
  AlertTriangle,
  CloudOff,
  ExternalLink,
  FolderSync,
  Plus,
} from 'lucide-vue-next'
import type { ApplicationStatus, JobApplicationRecord } from '../../../../shared/types/application'
import type { ManualApplicationInput } from '~/stores/applications'
import { parseLocalDate } from '~/utils/heatmap'

definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const authStore = useAuthStore()
const applicationsStore = useApplicationsStore()

useSeoMeta({
  title: () => t('dashboard.applications.metaTitle'),
  robots: 'noindex, nofollow',
})

const initialDateQuery = (): string | null => {
  const raw = typeof route.query.date === 'string' ? route.query.date : ''
  return raw && parseLocalDate(raw) ? raw : null
}

const selectedDate = ref<string | null>(initialDateQuery())
const selectedRecordId = ref<string | null>(null)
const isFormModalOpen = ref(false)
const editingRecord = ref<JobApplicationRecord | null>(null)
const isSubmittingForm = ref(false)
const isDeletingRecord = ref(false)
const updatingStatusIds = ref<Record<string, boolean>>({})

const selectedRecord = computed<JobApplicationRecord | null>(() => {
  if (!selectedRecordId.value) return null
  return applicationsStore.getRecordById(selectedRecordId.value) ?? null
})

const isEmptyState = computed(() =>
  applicationsStore.allActiveRecords.length === 0
  && applicationsStore.syncStatus !== 'hydrating'
  && applicationsStore.syncStatus !== 'syncing',
)

// Keep ?date= query param in sync when cleared or changed
watch(selectedDate, (nextDate) => {
  const currentQueryDate = typeof route.query.date === 'string' ? route.query.date : null
  if (nextDate === currentQueryDate) return

  const nextQuery = { ...route.query }
  if (nextDate) {
    nextQuery.date = nextDate
  }
  else {
    delete nextQuery.date
  }
  router.replace({ query: nextQuery })
})

watch(() => route.query.date, () => {
  const parsed = initialDateQuery()
  if (parsed !== selectedDate.value) {
    selectedDate.value = parsed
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
  if (applicationsStore.allActiveRecords.length === 0) {
    await applicationsStore.hydrateAndSync()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
})
</script>

<template>
  <div class="space-y-5">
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

    <!-- Re-auth Banner -->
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

    <!-- Empty State -->
    <section
      v-if="isEmptyState"
      class="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-gray-900 sm:p-10"
    >
      <span class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
        <FolderSync class="h-6 w-6" />
      </span>
      <h1 class="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
        {{ t('dashboard.empty.title') }}
      </h1>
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

    <!-- Dedicated Application History List -->
    <DashboardApplicationList
      v-else
      v-model:selected-date="selectedDate"
      :records="applicationsStore.allActiveRecords"
      :updating-ids="updatingStatusIds"
      @select="selectedRecordId = $event.id"
      @status-change="handleInlineStatusChange"
      @add-manual="openCreateModal"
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
