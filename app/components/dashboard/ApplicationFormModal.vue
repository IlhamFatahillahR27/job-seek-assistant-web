<script setup lang="ts">
import { AlertTriangle, Plus, Save, X } from 'lucide-vue-next'
import {
  ALL_APPLICATION_STATUSES,
  type ApplicationStatus,
  type ApplicationSummaryIndex,
  type JobApplicationRecord,
  type JobPlatform,
} from '../../../shared/types/application'
import type { ManualApplicationInput } from '~/stores/applications'
import { inferPlatformFromUrl, sanitizeExternalUrl } from '~/utils/applicationFilter'
import { getLocalDateString, normalizeDedupeKey } from '~/utils/applicationMerge'
import { ALL_JOB_PLATFORMS, ALL_WORKPLACE_TYPES } from '~/utils/applicationPresentation'
import { formatLocalDate, parseLocalDate } from '~/utils/heatmap'

const props = defineProps<{
  open: boolean
  editingRecord?: JobApplicationRecord | null
  dedupeMap?: ApplicationSummaryIndex['dedupeMap']
  isSubmitting?: boolean
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: ManualApplicationInput]
}>()

const { t, locale } = useI18n()

const modalDialogRef = ref<HTMLElement | null>(null)
const isModalOpen = computed(() => props.open)
useDialogA11y(isModalOpen, modalDialogRef)

const minAllowedYear = 2000
const maxAllowedYear = computed(() => new Date().getFullYear() + 1)
const minDateAttr = `${minAllowedYear}-01-01`
const maxDateAttr = computed(() => `${maxAllowedYear.value}-12-31`)

const form = reactive<ManualApplicationInput>({
  title: '',
  company: '',
  appliedDateLocal: getLocalDateString(),
  url: '',
  platform: 'linkedin',
  location: '',
  workplaceType: 'Unspecified',
  status: 'applied',
  recruiterEmail: '',
  notes: '',
})

const validationError = ref<string | null>(null)
const platformTouched = ref(false)

const isEditMode = computed(() => Boolean(props.editingRecord))

const populateForm = () => {
  validationError.value = null
  platformTouched.value = false

  if (props.editingRecord) {
    const rec = props.editingRecord
    form.title = rec.job.title
    form.company = rec.job.company
    form.appliedDateLocal = rec.appliedDateLocal
    form.url = rec.job.url ?? ''
    form.platform = rec.job.platform
    form.location = rec.job.location ?? ''
    form.workplaceType = rec.job.workplaceType ?? 'Unspecified'
    form.status = rec.status
    form.recruiterEmail = rec.job.recruiterEmail ?? ''
    form.notes = rec.notes ?? ''
    platformTouched.value = true
  }
  else {
    form.title = ''
    form.company = ''
    form.appliedDateLocal = getLocalDateString()
    form.url = ''
    form.platform = 'other'
    form.location = ''
    form.workplaceType = 'Unspecified'
    form.status = 'applied'
    form.recruiterEmail = ''
    form.notes = ''
  }
}

watch(
  () => [props.open, props.editingRecord] as const,
  ([isOpen]) => {
    if (isOpen) {
      populateForm()
    }
  },
  { immediate: true },
)

watch(
  () => form.url,
  (nextUrl) => {
    if (platformTouched.value || !nextUrl) return
    const inferred = inferPlatformFromUrl(nextUrl)
    if (inferred) {
      form.platform = inferred
    }
  },
)

const duplicateHit = computed(() => {
  if (isEditMode.value || !props.dedupeMap) return null
  if (!form.title.trim() || !form.company.trim()) return null

  const key = normalizeDedupeKey({
    url: form.url,
    company: form.company,
    title: form.title,
  })
  return props.dedupeMap[key] ?? null
})

const handleSubmit = () => {
  validationError.value = null

  const title = form.title.trim()
  const company = form.company.trim()
  const dateLocal = form.appliedDateLocal.trim()

  if (!title || !company || !dateLocal) {
    validationError.value = t('dashboard.form.requiredError')
    return
  }

  const parsedDate = parseLocalDate(dateLocal)
  if (!parsedDate || parsedDate.getFullYear() < minAllowedYear || parsedDate.getFullYear() > maxAllowedYear.value) {
    validationError.value = t('dashboard.form.invalidDateError', {
      minYear: minAllowedYear,
      maxYear: maxAllowedYear.value,
    })
    return
  }

  if (form.url?.trim() && !sanitizeExternalUrl(form.url)) {
    validationError.value = t('dashboard.form.invalidUrlError')
    return
  }

  emit('submit', {
    title: title.slice(0, 150),
    company: company.slice(0, 120),
    appliedDateLocal: dateLocal,
    url: form.url?.trim().slice(0, 500) || undefined,
    platform: form.platform,
    location: form.location?.trim().slice(0, 120) || undefined,
    workplaceType: form.workplaceType,
    status: form.status,
    recruiterEmail: form.recruiterEmail?.trim().slice(0, 150) || undefined,
    notes: form.notes?.trim().slice(0, 5000) || undefined,
  })
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.open) {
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
      enter-active-class="transition-opacity duration-150 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="open"
        class="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        :aria-label="isEditMode ? t('dashboard.form.editTitle') : t('dashboard.form.createTitle')"
        @click.self="emit('close')"
      >
        <div
          ref="modalDialogRef"
          tabindex="-1"
          class="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl focus:outline-none dark:border-slate-800 dark:bg-gray-900"
        >
          <!-- Modal Header -->
          <div class="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div>
              <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
                {{ isEditMode ? t('dashboard.form.editTitle') : t('dashboard.form.createTitle') }}
              </h2>
              <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {{ isEditMode ? t('dashboard.form.editSubtitle') : t('dashboard.form.createSubtitle') }}
              </p>
            </div>
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
              :aria-label="t('common.close')"
              @click="emit('close')"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <!-- Form Body -->
          <form class="flex-1 space-y-4 overflow-y-auto px-6 py-5" @submit.prevent="handleSubmit">
            <!-- Validation Error -->
            <div
              v-if="validationError"
              role="alert"
              class="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {{ validationError }}
            </div>

            <!-- Non-blocking Duplicate Warning -->
            <div
              v-if="duplicateHit"
              role="status"
              class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
              <p class="leading-relaxed">
                {{ t('dashboard.form.duplicateWarning', {
                  date: formatLocalDate(duplicateHit.appliedDateLocal, locale, 'medium'),
                  status: t(`dashboard.status.${duplicateHit.status}`),
                }) }}
              </p>
            </div>

            <!-- Required Fields -->
            <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div class="sm:col-span-2">
                <label for="jsa-job-title" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.titleLabel') }} <span class="text-rose-500">*</span>
                </label>
                <input
                  id="jsa-job-title"
                  v-model="form.title"
                  type="text"
                  maxlength="150"
                  required
                  :placeholder="t('dashboard.form.titlePlaceholder')"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <div>
                <label for="jsa-job-company" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.companyLabel') }} <span class="text-rose-500">*</span>
                </label>
                <input
                  id="jsa-job-company"
                  v-model="form.company"
                  type="text"
                  maxlength="120"
                  required
                  :placeholder="t('dashboard.form.companyPlaceholder')"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <div>
                <label for="jsa-applied-date" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.dateLabel') }} <span class="text-rose-500">*</span>
                </label>
                <input
                  id="jsa-applied-date"
                  v-model="form.appliedDateLocal"
                  type="date"
                  :min="minDateAttr"
                  :max="maxDateAttr"
                  required
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <!-- Optional Fields -->
              <div class="sm:col-span-2">
                <label for="jsa-job-url" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.urlLabel') }}
                </label>
                <input
                  id="jsa-job-url"
                  v-model="form.url"
                  type="url"
                  maxlength="500"
                  :placeholder="t('dashboard.form.urlPlaceholder')"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <div>
                <label for="jsa-job-platform" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.platformLabel') }}
                </label>
                <select
                  id="jsa-job-platform"
                  v-model="form.platform"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                  @change="platformTouched = true"
                >
                  <option v-for="pf in ALL_JOB_PLATFORMS" :key="pf" :value="pf">
                    {{ t(`dashboard.platform.${pf}`) }}
                  </option>
                </select>
              </div>

              <div>
                <label for="jsa-job-status" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.statusLabel') }}
                </label>
                <select
                  id="jsa-job-status"
                  v-model="form.status"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
                  <option v-for="st in ALL_APPLICATION_STATUSES" :key="st" :value="st as ApplicationStatus">
                    {{ t(`dashboard.status.${st}`) }}
                  </option>
                </select>
              </div>

              <div>
                <label for="jsa-job-location" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.locationLabel') }}
                </label>
                <input
                  id="jsa-job-location"
                  v-model="form.location"
                  type="text"
                  maxlength="120"
                  :placeholder="t('dashboard.form.locationPlaceholder')"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <div>
                <label for="jsa-job-workplace" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.workplaceLabel') }}
                </label>
                <select
                  id="jsa-job-workplace"
                  v-model="form.workplaceType"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
                  <option v-for="wp in ALL_WORKPLACE_TYPES" :key="wp" :value="wp">
                    {{ t(`dashboard.workplace.${wp}`) }}
                  </option>
                </select>
              </div>

              <div class="sm:col-span-2">
                <label for="jsa-recruiter-email" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.recruiterEmailLabel') }}
                </label>
                <input
                  id="jsa-recruiter-email"
                  v-model="form.recruiterEmail"
                  type="email"
                  maxlength="150"
                  :placeholder="t('dashboard.form.recruiterEmailPlaceholder')"
                  class="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                >
              </div>

              <div class="sm:col-span-2">
                <label for="jsa-job-notes" class="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  {{ t('dashboard.form.notesLabel') }}
                </label>
                <textarea
                  id="jsa-job-notes"
                  v-model="form.notes"
                  rows="3"
                  maxlength="5000"
                  :placeholder="t('dashboard.form.notesPlaceholder')"
                  class="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950 dark:text-slate-100"
                />
              </div>
            </div>

            <!-- Modal Footer -->
            <div class="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
              <button
                type="button"
                class="inline-flex h-9 items-center rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                @click="emit('close')"
              >
                {{ t('dashboard.actions.cancel') }}
              </button>
              <button
                type="submit"
                :disabled="isSubmitting"
                class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700 disabled:opacity-60"
              >
                <Save v-if="isEditMode" class="h-3.5 w-3.5" />
                <Plus v-else class="h-3.5 w-3.5" />
                <span>
                  {{ isSubmitting
                    ? t('dashboard.form.saving')
                    : (isEditMode ? t('dashboard.form.saveChanges') : t('dashboard.form.submitCreate')) }}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
