<script setup lang="ts">
import {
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
      const result = await applicationsStore.updateApplicationDetails(editingRecord.value.id, payload)
      if (result.savedLocally) {
        closeFormModal()
      }
    }
    else {
      const result = await applicationsStore.createManualApplication(payload)
      if (result.savedLocally) {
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

const handleDrawerSaveNotes = async (recordId: string, notes: string): Promise<boolean> => {
  const result = await applicationsStore.updateApplicationNotes(recordId, notes)
  return result.savedLocally
}

const handleDrawerDelete = async () => {
  if (!selectedRecord.value) return
  isDeletingRecord.value = true
  try {
    const result = await applicationsStore.softDeleteApplication(selectedRecord.value.id)
    if (result.savedLocally) {
      selectedRecordId.value = null
    }
  }
  finally {
    isDeletingRecord.value = false
  }
}

onMounted(async () => {
  if (!applicationsStore.hasHydrated) {
    await applicationsStore.hydrateAndSync()
  }
})
</script>

<template>
  <div class="space-y-5">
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
      :disable-escape="isFormModalOpen"
      :save-notes-handler="handleDrawerSaveNotes"
      @close="selectedRecordId = null"
      @status-change="handleDrawerStatusChange"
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
