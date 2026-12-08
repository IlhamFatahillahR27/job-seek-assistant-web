<script setup lang="ts">
import { Maximize2, X } from 'lucide-vue-next'
import type { ApplicationStatus, JobApplicationRecord } from '../../../shared/types/application'

const props = defineProps<{
  record: JobApplicationRecord | null
  isSavingStatus?: boolean
  isDeleting?: boolean
  disableEscape?: boolean
  saveNotesHandler?: (recordId: string, notes: string) => Promise<boolean>
}>()

const emit = defineEmits<{
  'close': []
  'status-change': [status: ApplicationStatus]
  'save-notes': [notes: string]
  'edit': []
  'delete': []
}>()

const { t } = useI18n()
const localePath = useLocalePath()

const drawerPanelRef = ref<HTMLElement | null>(null)
const isDrawerOpen = computed(() => Boolean(props.record))

useDialogA11y(isDrawerOpen, drawerPanelRef)

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.record && !props.disableEscape) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition-opacity duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="record"
        class="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        :aria-label="record.job.title"
        @click.self="emit('close')"
      >
        <div
          ref="drawerPanelRef"
          tabindex="-1"
          class="flex h-full w-full max-w-2xl flex-col bg-slate-50 shadow-2xl focus:outline-none dark:bg-gray-950"
        >
          <!-- Top Sticky Drawer Header -->
          <div class="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-gray-900">
            <p class="truncate text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {{ t('dashboard.detail.drawerTitle') }}
            </p>
            <div class="flex items-center gap-2">
              <NuxtLink
                :to="localePath(`/dashboard/applications/${record.id}`)"
                class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
                @click="emit('close')"
              >
                <Maximize2 class="h-3.5 w-3.5" />
                <span class="hidden sm:inline">{{ t('dashboard.actions.openFullPage') }}</span>
              </NuxtLink>

              <button
                type="button"
                class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
                :aria-label="t('common.close')"
                @click="emit('close')"
              >
                <X class="h-4 w-4" />
              </button>
            </div>
          </div>

          <!-- Scrollable Content -->
          <div class="flex-1 overflow-y-auto p-5 sm:p-6">
            <DashboardApplicationDetailContent
              :record="record"
              :is-saving-status="isSavingStatus"
              :is-deleting="isDeleting"
              :save-notes-handler="saveNotesHandler"
              @status-change="emit('status-change', $event)"
              @save-notes="emit('save-notes', $event)"
              @edit="emit('edit')"
              @delete="emit('delete')"
            />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
