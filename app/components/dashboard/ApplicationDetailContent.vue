<script setup lang="ts">
import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Lightbulb,
  Mail,
  MapPin,
  Paperclip,
  Pencil,
  Save,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-vue-next'
import {
  ALL_APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplicationRecord,
} from '../../../shared/types/application'
import { sanitizeExternalUrl } from '~/utils/applicationFilter'
import {
  getMatchScoreBadgeClasses,
  getStatusBadgeClasses,
} from '~/utils/applicationPresentation'
import { formatLocalDate } from '~/utils/heatmap'

const props = defineProps<{
  record: JobApplicationRecord
  isSavingStatus?: boolean
  isDeleting?: boolean
  saveNotesHandler?: (recordId: string, notes: string) => Promise<boolean>
}>()

const emit = defineEmits<{
  'status-change': [status: ApplicationStatus]
  'save-notes': [notes: string]
  'edit': []
  'delete': []
}>()

const { t, locale } = useI18n()

const notesDraft = ref(props.record.notes ?? '')
const notesSaveState = ref<'idle' | 'dirty' | 'saving' | 'saved' | 'error'>('idle')
const showDeleteConfirm = ref(false)
const showDescription = ref(!props.record.analysis)

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let activeSaveSeq = 0

const clearDebounce = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
}

const persistNotesFor = async (targetRecordId: string, draft: string, existingNotes: string | undefined) => {
  clearDebounce()
  const trimmed = draft.trim()
  const existing = (existingNotes ?? '').trim()
  if (trimmed === existing) {
    if (props.record.id === targetRecordId) {
      notesSaveState.value = 'saved'
    }
    return
  }

  const seq = ++activeSaveSeq
  if (props.record.id === targetRecordId) {
    notesSaveState.value = 'saving'
  }

  if (props.saveNotesHandler) {
    try {
      const ok = await props.saveNotesHandler(targetRecordId, draft)
      if (props.record.id === targetRecordId && seq === activeSaveSeq) {
        notesSaveState.value = ok ? 'saved' : 'error'
      }
    }
    catch {
      if (props.record.id === targetRecordId && seq === activeSaveSeq) {
        notesSaveState.value = 'error'
      }
    }
  }
  else {
    emit('save-notes', draft)
    if (props.record.id === targetRecordId && seq === activeSaveSeq) {
      notesSaveState.value = 'saved'
    }
  }
}

const triggerSaveNotes = () => {
  void persistNotesFor(props.record.id, notesDraft.value, props.record.notes)
}

watch(
  () => props.record.id,
  (_nextId, prevId) => {
    if (prevId && notesSaveState.value === 'dirty') {
      void persistNotesFor(prevId, notesDraft.value, undefined)
    }
    clearDebounce()
    notesDraft.value = props.record.notes ?? ''
    notesSaveState.value = 'idle'
    showDeleteConfirm.value = false
    showDescription.value = !props.record.analysis
  },
)

watch(
  () => props.record.notes,
  (nextNotes) => {
    const incoming = nextNotes ?? ''
    if (notesSaveState.value !== 'dirty' && incoming !== notesDraft.value) {
      notesDraft.value = incoming
    }
  },
)

const handleNotesInput = () => {
  notesSaveState.value = 'dirty'
  clearDebounce()
  debounceTimer = setTimeout(() => {
    triggerSaveNotes()
  }, 850)
}

onBeforeUnmount(() => {
  if (notesSaveState.value === 'dirty') {
    void persistNotesFor(props.record.id, notesDraft.value, props.record.notes)
  }
  clearDebounce()
})

const safeJobUrl = computed(() => sanitizeExternalUrl(props.record.job.url))

const scoreStrokeOffset = computed(() => {
  const score = Math.max(0, Math.min(100, props.record.analysis?.score ?? 0))
  const circumference = 97.4
  return circumference * (1 - score / 100)
})

const scoreGaugeColorClass = computed(() => {
  const level = props.record.analysis?.matchLevel
  if (level === 'High') return 'text-emerald-500'
  if (level === 'Moderate') return 'text-amber-500'
  return 'text-rose-500'
})

const formatIsoDateTime = (iso?: string) => {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString(locale.value === 'id' ? 'id-ID' : 'en-US', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  catch {
    return iso
  }
}

const handleStatusSelect = (event: Event) => {
  const next = (event.target as HTMLSelectElement).value as ApplicationStatus
  emit('status-change', next)
}
</script>

<template>
  <div class="space-y-6">
    <!-- Header Info -->
    <div class="space-y-4">
      <div class="flex flex-wrap items-center gap-2">
        <DashboardApplicationStatusBadge kind="platform" :value="record.job.platform" />
        <span
          v-if="record.job.workplaceType && record.job.workplaceType !== 'Unspecified'"
          class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
        >
          {{ t(`dashboard.workplace.${record.job.workplaceType}`) }}
        </span>
        <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {{ t(`dashboard.method.${record.method}`) }}
        </span>
        <span
          v-if="record.extensionVersion"
          class="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
        >
          Ext v{{ record.extensionVersion }}
        </span>
      </div>

      <div>
        <h2 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {{ record.job.title }}
        </h2>
        <div class="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span class="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100">
            <Building2 class="h-3.5 w-3.5 text-slate-400" />
            {{ record.job.company }}
          </span>
          <span v-if="record.job.location" class="inline-flex items-center gap-1">
            <MapPin class="h-3.5 w-3.5 text-slate-400" />
            {{ record.job.location }}
          </span>
          <span class="inline-flex items-center gap-1">
            <Calendar class="h-3.5 w-3.5 text-slate-400" />
            {{ formatLocalDate(record.appliedDateLocal, locale, 'long') }}
          </span>
        </div>
      </div>

      <!-- Status Selector + Actions Bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-900/60">
        <div class="flex items-center gap-2">
          <label :for="`status-select-${record.id}`" class="text-xs font-semibold text-slate-600 dark:text-slate-300">
            {{ t('dashboard.detail.statusLabel') }}:
          </label>
          <select
            :id="`status-select-${record.id}`"
            :value="record.status"
            :disabled="isSavingStatus"
            class="h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-semibold focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-60"
            :class="getStatusBadgeClasses(record.status)"
            @change="handleStatusSelect"
          >
            <option
              v-for="st in ALL_APPLICATION_STATUSES"
              :key="st"
              :value="st"
              class="bg-white text-slate-900 dark:bg-gray-900 dark:text-slate-100"
            >
              {{ t(`dashboard.status.${st}`) }}
            </option>
          </select>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <a
            v-if="safeJobUrl"
            :href="safeJobUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900 dark:text-slate-200"
          >
            <span>{{ t('dashboard.detail.openJobLink') }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900 dark:text-slate-200"
            @click="emit('edit')"
          >
            <Pencil class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.actions.edit') }}</span>
          </button>

          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:bg-gray-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
            @click="showDeleteConfirm = true"
          >
            <Trash2 class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.actions.delete') }}</span>
          </button>
        </div>
      </div>

      <!-- Delete Confirmation Panel -->
      <div
        v-if="showDeleteConfirm"
        role="alertdialog"
        class="flex flex-col justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-4 text-xs text-rose-900 dark:border-rose-900/80 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center"
      >
        <div>
          <p class="font-bold">{{ t('dashboard.detail.deleteConfirmTitle') }}</p>
          <p class="mt-0.5 leading-relaxed">{{ t('dashboard.detail.deleteConfirmBody') }}</p>
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="rounded-lg border border-rose-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-gray-900 dark:text-slate-200"
            @click="showDeleteConfirm = false"
          >
            {{ t('dashboard.actions.cancel') }}
          </button>
          <button
            type="button"
            :disabled="isDeleting"
            class="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            @click="emit('delete')"
          >
            {{ isDeleting ? t('dashboard.detail.deleting') : t('dashboard.detail.confirmDelete') }}
          </button>
        </div>
      </div>
    </div>

    <!-- Section 1: AI Match Analysis -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-gray-900">
      <div class="flex items-center justify-between gap-2">
        <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Sparkles class="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>{{ t('dashboard.detail.aiSectionTitle') }}</span>
        </h3>
        <span
          v-if="record.analysis"
          class="rounded-full border px-2.5 py-0.5 text-[11px] font-bold"
          :class="getMatchScoreBadgeClasses(record.analysis.matchLevel)"
        >
          {{ record.analysis.matchLevel }} Match
        </span>
      </div>

      <!-- Condition A: Analysis Available -->
      <div v-if="record.analysis" class="mt-4 space-y-5">
        <div class="flex flex-col gap-4 rounded-xl bg-slate-50 p-4 dark:bg-gray-950/70 sm:flex-row sm:items-center">
          <!-- Score Gauge -->
          <div class="relative flex h-20 w-20 shrink-0 items-center justify-center">
            <svg class="h-20 w-20 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                class="text-slate-200 dark:text-slate-800"
              />
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-linecap="round"
                stroke-dasharray="97.4"
                :stroke-dashoffset="scoreStrokeOffset"
                :class="scoreGaugeColorClass"
              />
            </svg>
            <div class="absolute text-center leading-none">
              <span class="text-base font-extrabold text-slate-900 dark:text-white">
                {{ record.analysis.score }}%
              </span>
            </div>
          </div>

          <div class="min-w-0 flex-1 space-y-1.5">
            <p class="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {{ record.analysis.summary }}
            </p>
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span v-if="record.analysis.cvFileName" class="inline-flex items-center gap-1">
                <FileText class="h-3 w-3" />
                {{ record.analysis.cvFileName }}
              </span>
              <span v-if="record.analysis.analyzedAt">
                {{ t('dashboard.detail.analyzedAt', { time: formatIsoDateTime(record.analysis.analyzedAt) }) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Matched Skills -->
        <div v-if="record.analysis.matchedSkills.length > 0">
          <h4 class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.detail.matchedSkills', { count: record.analysis.matchedSkills.length }) }}</span>
          </h4>
          <ul class="mt-2.5 space-y-2">
            <li
              v-for="(item, idx) in record.analysis.matchedSkills"
              :key="`matched-${idx}`"
              class="rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
            >
              <p class="text-xs font-bold text-slate-900 dark:text-white">{{ item.skill }}</p>
              <p v-if="item.cvEvidenceSnippet" class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                “{{ item.cvEvidenceSnippet }}”
              </p>
            </li>
          </ul>
        </div>

        <!-- Missing Skills -->
        <div v-if="record.analysis.missingSkills.length > 0">
          <h4 class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
            <AlertTriangle class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.detail.missingSkills', { count: record.analysis.missingSkills.length }) }}</span>
          </h4>
          <ul class="mt-2.5 space-y-2">
            <li
              v-for="(item, idx) in record.analysis.missingSkills"
              :key="`missing-${idx}`"
              class="rounded-xl border border-amber-200/80 bg-amber-50/50 p-3 dark:border-amber-900/50 dark:bg-amber-950/20"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-xs font-bold text-slate-900 dark:text-white">{{ item.missingRequirement }}</p>
                <span
                  class="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  :class="item.importance === 'Crucial'
                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'"
                >
                  {{ item.importance }}
                </span>
              </div>
              <p v-if="item.mitigationAdvice" class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {{ item.mitigationAdvice }}
              </p>
            </li>
          </ul>
        </div>

        <!-- Interview Tips -->
        <div v-if="record.analysis.interviewTips.length > 0">
          <h4 class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
            <Lightbulb class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.detail.interviewTips') }}</span>
          </h4>
          <ul class="mt-2.5 space-y-1.5 rounded-xl border border-indigo-200/70 bg-indigo-50/40 p-3.5 text-xs leading-relaxed text-slate-700 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:text-slate-200">
            <li
              v-for="(tip, idx) in record.analysis.interviewTips"
              :key="`tip-${idx}`"
              class="flex items-start gap-2"
            >
              <span class="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[10px] font-bold text-white">
                {{ idx + 1 }}
              </span>
              <span>{{ tip }}</span>
            </li>
          </ul>
        </div>
      </div>

      <!-- Condition B: No Analysis -->
      <div
        v-else
        class="mt-3 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 dark:border-slate-800 dark:bg-gray-950/60 dark:text-slate-300"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
        <div>
          <p class="font-semibold text-slate-800 dark:text-slate-200">
            {{ t('dashboard.detail.noAnalysisTitle') }}
          </p>
          <p class="mt-0.5 leading-relaxed">
            {{ t('dashboard.detail.noAnalysisDescription') }}
          </p>
        </div>
      </div>

      <!-- Optional Job Description Snippet (escaped plain text, never v-html) -->
      <div v-if="record.job.descriptionSnippet" class="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          class="flex w-full items-center justify-between text-xs font-semibold text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
          @click="showDescription = !showDescription"
        >
          <span>{{ t('dashboard.detail.descriptionSnippetTitle') }}</span>
          <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': showDescription }" />
        </button>
        <p
          v-if="showDescription"
          class="mt-2.5 whitespace-pre-line rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-gray-950/70 dark:text-slate-300"
        >
          {{ record.job.descriptionSnippet }}
        </p>
      </div>
    </section>

    <!-- Section 2: Email Dispatch Metadata (if present) -->
    <section
      v-if="record.emailDispatch"
      class="rounded-2xl border border-violet-200/80 bg-violet-50/40 p-5 dark:border-violet-900/50 dark:bg-violet-950/20"
    >
      <div class="flex items-center justify-between gap-2">
        <h3 class="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <Mail class="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <span>{{ t('dashboard.detail.emailSectionTitle') }}</span>
        </h3>
        <span class="rounded-full bg-violet-100 px-2.5 py-0.5 text-[11px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
          {{ record.emailDispatch.action === 'direct'
            ? t('dashboard.detail.emailDirect')
            : t('dashboard.detail.emailDraft') }}
        </span>
      </div>

      <dl class="mt-3 grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
        <div>
          <dt class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {{ t('dashboard.detail.emailRecipient') }}
          </dt>
          <dd class="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
            {{ record.emailDispatch.recipientEmail }}
          </dd>
        </div>
        <div>
          <dt class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {{ t('dashboard.detail.emailSentAt') }}
          </dt>
          <dd class="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
            {{ formatIsoDateTime(record.emailDispatch.dispatchedAt) }}
          </dd>
        </div>
        <div class="sm:col-span-2">
          <dt class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {{ t('dashboard.detail.emailSubject') }}
          </dt>
          <dd class="mt-0.5 font-semibold text-slate-800 dark:text-slate-100">
            {{ record.emailDispatch.subject }}
          </dd>
        </div>
        <div v-if="record.emailDispatch.attachmentName" class="sm:col-span-2">
          <dt class="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {{ t('dashboard.detail.emailAttachment') }}
          </dt>
          <dd class="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
            <Paperclip class="h-3.5 w-3.5" />
            <span>{{ record.emailDispatch.attachmentName }}</span>
          </dd>
        </div>
      </dl>
    </section>

    <!-- Recruiter Email Info (if present outside emailDispatch) -->
    <section
      v-else-if="record.job.recruiterEmail"
      class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs dark:border-slate-800 dark:bg-gray-900"
    >
      <span class="inline-flex items-center gap-2 font-medium text-slate-500 dark:text-slate-400">
        <Mail class="h-3.5 w-3.5" />
        {{ t('dashboard.detail.recruiterEmail') }}
      </span>
      <span class="font-semibold text-slate-800 dark:text-slate-200">{{ record.job.recruiterEmail }}</span>
    </section>

    <!-- Section 3: Personal Notes (Auto-Save Debounce + Manual Save) -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-gray-900">
      <div class="flex items-center justify-between gap-2">
        <label :for="`notes-input-${record.id}`" class="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <StickyNote class="h-4 w-4 text-amber-500" />
          <span>{{ t('dashboard.detail.notesTitle') }}</span>
        </label>

        <div class="flex items-center gap-2 text-[11px]">
          <span
            v-if="notesSaveState === 'saving'"
            class="text-indigo-600 dark:text-indigo-400"
          >
            {{ t('dashboard.detail.notesSaving') }}
          </span>
          <span
            v-else-if="notesSaveState === 'saved'"
            class="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400"
          >
            <Check class="h-3 w-3" />
            {{ t('dashboard.detail.notesSaved') }}
          </span>
          <span
            v-else-if="notesSaveState === 'error'"
            class="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400"
          >
            <AlertCircle class="h-3 w-3" />
            {{ t('dashboard.detail.notesSaveFailed') }}
          </span>
          <button
            type="button"
            class="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
            @click="triggerSaveNotes"
          >
            <Save class="h-3 w-3" />
            <span>{{ t('dashboard.actions.save') }}</span>
          </button>
        </div>
      </div>

      <textarea
        :id="`notes-input-${record.id}`"
        v-model="notesDraft"
        rows="4"
        maxlength="5000"
        :placeholder="t('dashboard.detail.notesPlaceholder')"
        class="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-gray-950/70 dark:text-slate-100 dark:focus:bg-gray-950"
        @input="handleNotesInput"
      />
    </section>
  </div>
</template>
