<script setup lang="ts">
import { ArrowLeft, FileSearch } from 'lucide-vue-next'
import type { ApplicationStatus } from '../../../../shared/types/application'
import type { ManualApplicationInput } from '~/stores/applications'

definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
})

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const localePath = useLocalePath()
const applicationsStore = useApplicationsStore()

const recordId = computed(() => String(route.params.id ?? ''))
const record = computed(() => applicationsStore.getRecordById(recordId.value))

const isSavingStatus = ref(false)
const isDeleting = ref(false)
const isEditModalOpen = ref(false)
const isSubmittingEdit = ref(false)

useSeoMeta({
  title: () => record.value
    ? `${record.value.job.title} — ${t('brand.name')}`
    : t('dashboard.detail.metaTitle'),
  robots: 'noindex, nofollow',
})

onMounted(async () => {
  if (!applicationsStore.hasHydrated) {
    await applicationsStore.hydrateAndSync()
  }
})

const handleStatusChange = async (status: ApplicationStatus) => {
  if (!record.value) return
  isSavingStatus.value = true
  try {
    await applicationsStore.updateApplicationStatus(record.value.id, status)
  }
  finally {
    isSavingStatus.value = false
  }
}

const handleSaveNotes = async (targetRecordId: string, notes: string): Promise<boolean> => {
  const result = await applicationsStore.updateApplicationNotes(targetRecordId, notes)
  return result.savedLocally
}

const handleEditSubmit = async (payload: ManualApplicationInput) => {
  if (!record.value) return
  isSubmittingEdit.value = true
  try {
    const result = await applicationsStore.updateApplicationDetails(record.value.id, payload)
    if (result.savedLocally) {
      isEditModalOpen.value = false
    }
  }
  finally {
    isSubmittingEdit.value = false
  }
}

const handleDelete = async () => {
  if (!record.value) return
  isDeleting.value = true
  try {
    const result = await applicationsStore.softDeleteApplication(record.value.id)
    if (result.savedLocally) {
      await router.push(localePath('/dashboard/applications'))
    }
  }
  finally {
    isDeleting.value = false
  }
}
</script>

<template>
  <div class="space-y-6">
    <div>
      <NuxtLink
        :to="localePath('/dashboard/applications')"
        class="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>{{ t('dashboard.detail.backToHistory') }}</span>
      </NuxtLink>
    </div>

    <div
      v-if="record"
      class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900"
    >
      <DashboardApplicationDetailContent
        :record="record"
        :is-saving-status="isSavingStatus"
        :is-deleting="isDeleting"
        :save-notes-handler="handleSaveNotes"
        @status-change="handleStatusChange"
        @edit="isEditModalOpen = true"
        @delete="handleDelete"
      />
    </div>

    <div
      v-else-if="applicationsStore.syncStatus === 'hydrating' || applicationsStore.syncStatus === 'syncing'"
      class="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-gray-900 dark:text-slate-400"
    >
      {{ t('common.loading') }}
    </div>

    <div
      v-else
      class="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-gray-900"
    >
      <FileSearch class="mx-auto h-10 w-10 text-slate-400" />
      <h1 class="mt-4 text-lg font-bold text-slate-900 dark:text-white">
        {{ t('dashboard.detail.notFoundTitle') }}
      </h1>
      <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {{ t('dashboard.detail.notFoundDescription') }}
      </p>
      <NuxtLink
        :to="localePath('/dashboard/applications')"
        class="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
      >
        <ArrowLeft class="h-3.5 w-3.5" />
        <span>{{ t('dashboard.detail.backToHistory') }}</span>
      </NuxtLink>
    </div>

    <DashboardApplicationFormModal
      :open="isEditModalOpen"
      :editing-record="record ?? null"
      :is-submitting="isSubmittingEdit"
      @close="isEditModalOpen = false"
      @submit="handleEditSubmit"
    />
  </div>
</template>
