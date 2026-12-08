<script setup lang="ts">
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Filter,
  Mail,
  MapPin,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-vue-next'
import {
  ALL_APPLICATION_STATUSES,
  type ApplicationStatus,
  type JobApplicationRecord,
  type JobPlatform,
} from '../../../shared/types/application'
import {
  createDefaultFilterCriteria,
  filterAndSortApplications,
  hasActiveFilters,
  sanitizeExternalUrl,
  type AnalysisFilterMode,
  type ApplicationFilterCriteria,
  type ApplicationSortMode,
} from '~/utils/applicationFilter'
import {
  ALL_JOB_PLATFORMS,
  getMatchScoreBadgeClasses,
  getStatusBadgeClasses,
} from '~/utils/applicationPresentation'
import { formatLocalDate } from '~/utils/heatmap'

const props = defineProps<{
  records: JobApplicationRecord[]
  selectedDate: string | null
  updatingIds: Record<string, boolean>
}>()

const emit = defineEmits<{
  'update:selectedDate': [value: string | null]
  'select': [record: JobApplicationRecord]
  'status-change': [payload: { id: string; status: ApplicationStatus }]
  'add-manual': []
}>()

const { t, locale } = useI18n()

const PAGE_SIZE = 20

const search = ref('')
const statusFilter = ref<'all' | ApplicationStatus>('all')
const platformFilter = ref<'all' | JobPlatform>('all')
const analysisFilter = ref<AnalysisFilterMode>('all')
const dateFrom = ref('')
const dateTo = ref('')
const sortMode = ref<ApplicationSortMode>('newest')
const currentPage = ref(1)

const criteria = computed<ApplicationFilterCriteria>(() => ({
  search: search.value,
  status: statusFilter.value,
  platform: platformFilter.value,
  analysis: analysisFilter.value,
  selectedDate: props.selectedDate,
  dateFrom: dateFrom.value,
  dateTo: dateTo.value,
  sort: sortMode.value,
}))

const filteredRecords = computed(() =>
  filterAndSortApplications(props.records, criteria.value),
)

const isFiltered = computed(() => hasActiveFilters(criteria.value))

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRecords.value.length / PAGE_SIZE)))

const paginatedRecords = computed(() => {
  const start = (currentPage.value - 1) * PAGE_SIZE
  return filteredRecords.value.slice(start, start + PAGE_SIZE)
})

const showingRange = computed(() => {
  const total = filteredRecords.value.length
  if (total === 0) return { start: 0, end: 0, total: 0 }
  const start = (currentPage.value - 1) * PAGE_SIZE + 1
  const end = Math.min(total, currentPage.value * PAGE_SIZE)
  return { start, end, total }
})

watch(
  [search, statusFilter, platformFilter, analysisFilter, () => props.selectedDate, dateFrom, dateTo, sortMode],
  () => {
    currentPage.value = 1
  },
)

watch(totalPages, (pages) => {
  if (currentPage.value > pages) {
    currentPage.value = pages
  }
})

const resetAllFilters = () => {
  const defaults = createDefaultFilterCriteria()
  search.value = defaults.search
  statusFilter.value = defaults.status
  platformFilter.value = defaults.platform
  analysisFilter.value = defaults.analysis
  dateFrom.value = defaults.dateFrom
  dateTo.value = defaults.dateTo
  sortMode.value = defaults.sort
  emit('update:selectedDate', null)
}

const handleInlineStatusChange = (recordId: string, event: Event) => {
  const nextStatus = (event.target as HTMLSelectElement).value as ApplicationStatus
  emit('status-change', { id: recordId, status: nextStatus })
}

const getSafeUrl = (url?: string) => sanitizeExternalUrl(url)
</script>

<template>
  <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-gray-900">
    <!-- Section Header + Search & Filters -->
    <div class="border-b border-slate-200 p-5 dark:border-slate-800 sm:p-6">
      <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            {{ t('dashboard.list.title') }}
          </h2>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {{ t('dashboard.list.showingCount', showingRange) }}
          </p>
        </div>

        <button
          type="button"
          class="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
          @click="emit('add-manual')"
        >
          <Plus class="h-4 w-4" />
          <span>{{ t('dashboard.actions.addManual') }}</span>
        </button>
      </div>

      <!-- Filter Controls -->
      <div class="mt-4 grid grid-cols-1 gap-2.5 md:grid-cols-12">
        <!-- Search Input -->
        <div class="relative md:col-span-4">
          <Search class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            v-model="search"
            type="text"
            :placeholder="t('dashboard.list.searchPlaceholder')"
            :aria-label="t('dashboard.list.searchPlaceholder')"
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-gray-900"
          >
          <button
            v-if="search"
            type="button"
            class="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            :aria-label="t('dashboard.list.clearSearch')"
            @click="search = ''"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>

        <!-- Status Filter -->
        <div class="md:col-span-2">
          <select
            v-model="statusFilter"
            :aria-label="t('dashboard.list.filterStatus')"
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="all">{{ t('dashboard.list.allStatuses') }}</option>
            <option v-for="st in ALL_APPLICATION_STATUSES" :key="st" :value="st">
              {{ t(`dashboard.status.${st}`) }}
            </option>
          </select>
        </div>

        <!-- Platform Filter -->
        <div class="md:col-span-2">
          <select
            v-model="platformFilter"
            :aria-label="t('dashboard.list.filterPlatform')"
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="all">{{ t('dashboard.list.allPlatforms') }}</option>
            <option v-for="pf in ALL_JOB_PLATFORMS" :key="pf" :value="pf">
              {{ t(`dashboard.platform.${pf}`) }}
            </option>
          </select>
        </div>

        <!-- AI Analysis Filter -->
        <div class="md:col-span-2">
          <select
            v-model="analysisFilter"
            :aria-label="t('dashboard.list.filterAnalysis')"
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="all">{{ t('dashboard.list.allAnalysis') }}</option>
            <option value="with_analysis">{{ t('dashboard.list.withAnalysis') }}</option>
            <option value="without_analysis">{{ t('dashboard.list.withoutAnalysis') }}</option>
          </select>
        </div>

        <!-- Sort Selector -->
        <div class="md:col-span-2">
          <select
            v-model="sortMode"
            :aria-label="t('dashboard.list.sortBy')"
            class="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
          >
            <option value="newest">{{ t('dashboard.list.sortNewest') }}</option>
            <option value="oldest">{{ t('dashboard.list.sortOldest') }}</option>
            <option value="highest_score">{{ t('dashboard.list.sortHighestScore') }}</option>
          </select>
        </div>
      </div>

      <!-- Secondary Date Range + Active Filter Chips -->
      <div class="mt-3 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-2 text-xs">
          <!-- Heatmap Date Chip -->
          <button
            v-if="selectedDate"
            type="button"
            class="inline-flex h-7 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300"
            @click="emit('update:selectedDate', null)"
          >
            <span>{{ t('dashboard.heatmap.selectedDateChip', { date: formatLocalDate(selectedDate, locale, 'medium') }) }}</span>
            <X class="h-3.5 w-3.5" />
          </button>

          <!-- Date Range Inputs (when no single heatmap day is locked) -->
          <div v-else class="flex flex-wrap items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <Filter class="h-3.5 w-3.5 shrink-0" />
            <span class="text-[11px] font-medium">{{ t('dashboard.list.dateRange') }}:</span>
            <input
              v-model="dateFrom"
              type="date"
              :aria-label="t('dashboard.list.dateFrom')"
              class="h-7 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
            <span>–</span>
            <input
              v-model="dateTo"
              type="date"
              :aria-label="t('dashboard.list.dateTo')"
              class="h-7 rounded-lg border border-slate-200 bg-slate-50 px-2 text-[11px] font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
          </div>
        </div>

        <button
          v-if="isFiltered"
          type="button"
          class="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-indigo-600 dark:hover:text-indigo-300"
          @click="resetAllFilters"
        >
          <RotateCcw class="h-3 w-3" />
          <span>{{ t('dashboard.list.resetFilters') }}</span>
        </button>
      </div>
    </div>

    <!-- Filtered Empty State -->
    <div
      v-if="filteredRecords.length === 0"
      class="px-6 py-12 text-center"
    >
      <p class="text-sm font-bold text-slate-900 dark:text-white">
        {{ t('dashboard.list.noMatchTitle') }}
      </p>
      <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
        {{ t('dashboard.list.noMatchDescription') }}
      </p>
      <button
        v-if="isFiltered"
        type="button"
        class="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300"
        @click="resetAllFilters"
      >
        <RotateCcw class="h-3.5 w-3.5" />
        <span>{{ t('dashboard.list.resetFilters') }}</span>
      </button>
    </div>

    <!-- Desktop Table View (md+) -->
    <div v-else class="hidden overflow-x-auto md:block">
      <table class="w-full border-collapse text-left">
        <thead>
          <tr class="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
            <th class="px-6 py-3">{{ t('dashboard.list.columns.positionCompany') }}</th>
            <th class="px-4 py-3">{{ t('dashboard.list.columns.platform') }}</th>
            <th class="px-4 py-3">{{ t('dashboard.list.columns.dateMethod') }}</th>
            <th class="px-4 py-3">{{ t('dashboard.list.columns.aiScore') }}</th>
            <th class="px-6 py-3 text-right">{{ t('dashboard.list.columns.status') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100 text-sm dark:divide-slate-800/80">
          <tr
            v-for="record in paginatedRecords"
            :key="record.id"
            tabindex="0"
            class="cursor-pointer transition-colors hover:bg-indigo-50/40 focus:bg-indigo-50/60 focus:outline-none dark:hover:bg-indigo-950/25 dark:focus:bg-indigo-950/40"
            @click="emit('select', record)"
            @keydown.enter="emit('select', record)"
          >
            <!-- Position & Company -->
            <td class="px-6 py-4">
              <div class="flex items-start gap-2">
                <div class="min-w-0">
                  <div class="flex items-center gap-1.5">
                    <p class="truncate font-bold text-slate-900 dark:text-white">
                      {{ record.job.title }}
                    </p>
                    <a
                      v-if="getSafeUrl(record.job.url)"
                      :href="getSafeUrl(record.job.url)!"
                      target="_blank"
                      rel="noopener noreferrer"
                      :title="t('dashboard.detail.openJobLink')"
                      class="shrink-0 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400"
                      @click.stop
                    >
                      <ExternalLink class="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <div class="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                    <span class="font-medium text-slate-700 dark:text-slate-300">{{ record.job.company }}</span>
                    <span v-if="record.job.location" class="inline-flex items-center gap-0.5">
                      <MapPin class="h-3 w-3" />
                      {{ record.job.location }}
                    </span>
                    <span
                      v-if="record.job.workplaceType && record.job.workplaceType !== 'Unspecified'"
                      class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                    >
                      {{ t(`dashboard.workplace.${record.job.workplaceType}`) }}
                    </span>
                  </div>
                </div>
              </div>
            </td>

            <!-- Platform -->
            <td class="px-4 py-4">
              <DashboardApplicationStatusBadge kind="platform" :value="record.job.platform" />
            </td>

            <!-- Date & Method -->
            <td class="px-4 py-4">
              <p class="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {{ formatLocalDate(record.appliedDateLocal, locale, 'medium') }}
              </p>
              <p class="mt-0.5 inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
                <Mail v-if="record.emailDispatch" class="h-3 w-3 text-violet-500" />
                <span>{{ t(`dashboard.method.${record.method}`) }}</span>
              </p>
            </td>

            <!-- AI Score -->
            <td class="px-4 py-4">
              <span
                v-if="record.analysis"
                class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap"
                :class="getMatchScoreBadgeClasses(record.analysis.matchLevel)"
              >
                <Sparkles class="h-3 w-3" />
                <span>{{ record.analysis.score }}% • {{ record.analysis.matchLevel }}</span>
              </span>
              <span
                v-else
                class="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
              >
                {{ t('dashboard.list.noAnalysisBadge') }}
              </span>
            </td>

            <!-- Inline Status Dropdown -->
            <td class="px-6 py-4 text-right" @click.stop>
              <select
                :value="record.status"
                :disabled="Boolean(updatingIds[record.id])"
                :aria-label="t('dashboard.list.changeStatusAria', { title: record.job.title })"
                class="h-8 cursor-pointer rounded-lg border px-2.5 text-xs font-semibold transition-colors focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-60"
                :class="getStatusBadgeClasses(record.status)"
                @change="handleInlineStatusChange(record.id, $event)"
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
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Mobile Card View (< md) -->
    <div v-if="filteredRecords.length > 0" class="divide-y divide-slate-100 dark:divide-slate-800/80 md:hidden">
      <article
        v-for="record in paginatedRecords"
        :key="`m-${record.id}`"
        class="p-4 transition-colors active:bg-indigo-50/40 dark:active:bg-indigo-950/30"
        @click="emit('select', record)"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <p class="truncate text-sm font-bold text-slate-900 dark:text-white">
              {{ record.job.title }}
            </p>
            <p class="mt-0.5 truncate text-xs font-medium text-slate-600 dark:text-slate-300">
              {{ record.job.company }}
            </p>
          </div>
          <a
            v-if="getSafeUrl(record.job.url)"
            :href="getSafeUrl(record.job.url)!"
            target="_blank"
            rel="noopener noreferrer"
            class="shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-500 dark:border-slate-700 dark:text-slate-300"
            :aria-label="t('dashboard.detail.openJobLink')"
            @click.stop
          >
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </div>

        <div class="mt-2.5 flex flex-wrap items-center gap-1.5">
          <DashboardApplicationStatusBadge kind="platform" :value="record.job.platform" />

          <span
            v-if="record.analysis"
            class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold"
            :class="getMatchScoreBadgeClasses(record.analysis.matchLevel)"
          >
            <Sparkles class="h-3 w-3" />
            <span>{{ record.analysis.score }}%</span>
          </span>
          <span
            v-else
            class="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
          >
            {{ t('dashboard.list.noAnalysisBadge') }}
          </span>
        </div>

        <div class="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
          <div class="text-[11px] text-slate-500 dark:text-slate-400">
            <span class="font-semibold text-slate-700 dark:text-slate-200">
              {{ formatLocalDate(record.appliedDateLocal, locale, 'medium') }}
            </span>
            <span class="mx-1">•</span>
            <span>{{ t(`dashboard.method.${record.method}`) }}</span>
          </div>

          <div @click.stop>
            <select
              :value="record.status"
              :disabled="Boolean(updatingIds[record.id])"
              :aria-label="t('dashboard.list.changeStatusAria', { title: record.job.title })"
              class="h-7 rounded-lg border px-2 text-[11px] font-semibold focus:outline-none disabled:opacity-60"
              :class="getStatusBadgeClasses(record.status)"
              @change="handleInlineStatusChange(record.id, $event)"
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
        </div>
      </article>
    </div>

    <!-- Pagination Footer -->
    <div
      v-if="totalPages > 1"
      class="flex items-center justify-between border-t border-slate-200 px-5 py-3.5 text-xs dark:border-slate-800 sm:px-6"
    >
      <span class="text-slate-500 dark:text-slate-400">
        {{ t('dashboard.list.pageOf', { page: currentPage, total: totalPages }) }}
      </span>
      <div class="flex items-center gap-1.5">
        <button
          type="button"
          :disabled="currentPage <= 1"
          class="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          @click="currentPage -= 1"
        >
          <ChevronLeft class="h-3.5 w-3.5" />
          <span>{{ t('dashboard.list.prevPage') }}</span>
        </button>
        <button
          type="button"
          :disabled="currentPage >= totalPages"
          class="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700 dark:text-slate-200"
          @click="currentPage += 1"
        >
          <span>{{ t('dashboard.list.nextPage') }}</span>
          <ChevronRight class="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  </section>
</template>
