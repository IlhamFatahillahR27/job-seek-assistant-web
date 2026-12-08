<script setup lang="ts">
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-vue-next'
import type { JobApplicationRecord } from '../../../shared/types/application'
import {
  calculateDashboardKpis,
  formatKpiPeriodLabel,
  getDefaultKpiPeriod,
  isCurrentKpiPeriod,
  shiftKpiPeriod,
  type KpiPeriodFilter,
  type KpiTimeframe,
} from '~/utils/dashboardMetrics'

const props = defineProps<{
  records: JobApplicationRecord[]
  dailyCounts: Record<string, number>
  availableYears: number[]
  timeframe: KpiTimeframe
  periodValue: string
}>()

const emit = defineEmits<{
  'update:timeframe': [value: KpiTimeframe]
  'update:periodValue': [value: string]
}>()

const { t, locale } = useI18n()

const todayLocal = useTodayLocal()

const currentYearNum = computed(() => Number.parseInt(todayLocal.value.slice(0, 4), 10))
const currentMonthNum = computed(() => Number.parseInt(todayLocal.value.slice(5, 7), 10))

const selectedMonthParts = computed(() => {
  const match = /^(\d{4})-(\d{2})$/.exec(props.periodValue)
  if (match && match[1] && match[2]) {
    return {
      year: Number.parseInt(match[1], 10),
      month: Number.parseInt(match[2], 10),
    }
  }
  return {
    year: currentYearNum.value,
    month: currentMonthNum.value,
  }
})

const monthOptions = computed(() => {
  const localeTag = locale.value === 'id' ? 'id-ID' : 'en-US'
  const maxMonth = selectedMonthParts.value.year >= currentYearNum.value ? currentMonthNum.value : 12
  return Array.from({ length: 12 }, (_, idx) => {
    const monthNum = idx + 1
    const label = new Intl.DateTimeFormat(localeTag, { month: 'short' }).format(new Date(2026, idx, 1))
    return {
      value: String(monthNum).padStart(2, '0'),
      label,
      disabled: monthNum > maxMonth,
    }
  })
})

const handleMonthSelect = (event: Event) => {
  const nextMonth = (event.target as HTMLSelectElement).value
  const year = selectedMonthParts.value.year
  emit('update:periodValue', `${year}-${nextMonth}`)
}

const handleMonthYearSelect = (event: Event) => {
  const nextYear = Number.parseInt((event.target as HTMLSelectElement).value, 10)
  if (Number.isNaN(nextYear)) return
  const maxMonth = nextYear >= currentYearNum.value ? currentMonthNum.value : 12
  const clampedMonth = Math.min(selectedMonthParts.value.month, maxMonth)
  emit('update:periodValue', `${nextYear}-${String(clampedMonth).padStart(2, '0')}`)
}

const activeFilter = computed<KpiPeriodFilter>(() => ({
  timeframe: props.timeframe,
  value: props.periodValue,
}))

const kpis = computed(() =>
  calculateDashboardKpis(props.records, props.dailyCounts, activeFilter.value, todayLocal.value),
)

const periodDisplayLabel = computed(() =>
  formatKpiPeriodLabel(activeFilter.value, locale.value),
)

const isCurrentPeriod = computed(() =>
  isCurrentKpiPeriod(activeFilter.value, todayLocal.value),
)

const isNextDisabled = computed(() => {
  const defaultCurrent = getDefaultKpiPeriod(props.timeframe, todayLocal.value).value
  return props.periodValue >= defaultCurrent
})

const yearOptions = computed(() => {
  const currentYear = Number.parseInt(todayLocal.value.slice(0, 4), 10)
  const selectedYear = Number.parseInt(props.periodValue.slice(0, 4), 10)
  const years = new Set<number>([currentYear, ...props.availableYears])
  if (!Number.isNaN(selectedYear)) {
    years.add(selectedYear)
  }
  return Array.from(years).sort((a, b) => b - a)
})

const timeframeTabs = computed<Array<{ id: KpiTimeframe; label: string }>>(() => [
  { id: 'daily', label: t('dashboard.kpi.timeframes.daily') },
  { id: 'monthly', label: t('dashboard.kpi.timeframes.monthly') },
  { id: 'yearly', label: t('dashboard.kpi.timeframes.yearly') },
])

const deltaComparisonLabel = computed(() => {
  if (props.timeframe === 'daily') return t('dashboard.kpi.comparison.vsYesterday')
  if (props.timeframe === 'monthly') return t('dashboard.kpi.comparison.vsLastMonth')
  return t('dashboard.kpi.comparison.vsLastYear')
})

const resetCurrentLabel = computed(() => {
  if (props.timeframe === 'daily') return t('dashboard.kpi.reset.today')
  if (props.timeframe === 'monthly') return t('dashboard.kpi.reset.thisMonth')
  return t('dashboard.kpi.reset.thisYear')
})

const scoreColorClass = computed(() => {
  const score = kpis.value.avgMatchScore
  if (score === null) return 'text-slate-400 dark:text-slate-500'
  if (score >= 75) return 'text-emerald-600 dark:text-emerald-400'
  if (score >= 50) return 'text-amber-600 dark:text-amber-400'
  return 'text-rose-600 dark:text-rose-400'
})

const selectTimeframe = (nextTimeframe: KpiTimeframe) => {
  if (nextTimeframe === props.timeframe) return
  const nextDefault = getDefaultKpiPeriod(nextTimeframe, todayLocal.value)
  emit('update:timeframe', nextTimeframe)
  emit('update:periodValue', nextDefault.value)
}

const shiftPeriod = (delta: -1 | 1) => {
  if (delta === 1 && isNextDisabled.value) return
  const next = shiftKpiPeriod(activeFilter.value, delta)
  emit('update:periodValue', next.value)
}

const resetToCurrent = () => {
  const nextDefault = getDefaultKpiPeriod(props.timeframe, todayLocal.value)
  emit('update:periodValue', nextDefault.value)
}

const handlePickerChange = (event: Event) => {
  const value = (event.target as HTMLInputElement | HTMLSelectElement).value
  if (value) {
    emit('update:periodValue', value)
  }
}
</script>

<template>
  <section aria-label="KPI" class="space-y-4">
    <!-- KPI Filter Toolbar (Harian / Bulanan / Tahunan) -->
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div class="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-gray-900" role="tablist">
        <button
          v-for="tab in timeframeTabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="timeframe === tab.id"
          class="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
          :class="timeframe === tab.id
            ? 'bg-indigo-600 text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'"
          @click="selectTimeframe(tab.id)"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- Contextual Period Navigator -->
      <div class="flex flex-wrap items-center gap-2">
        <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-gray-900">
          <button
            type="button"
            class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
            :aria-label="t('dashboard.kpi.prevPeriod')"
            @click="shiftPeriod(-1)"
          >
            <ChevronLeft class="h-4 w-4" />
          </button>

          <div class="relative flex items-center px-1.5">
            <Calendar class="mr-1.5 h-3.5 w-3.5 shrink-0 text-indigo-500 dark:text-indigo-400" />

            <input
              v-if="timeframe === 'daily'"
              type="date"
              :value="periodValue"
              :max="todayLocal"
              :aria-label="t('dashboard.kpi.selectDate')"
              class="cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
              @change="handlePickerChange"
            >

            <div v-else-if="timeframe === 'monthly'" class="flex items-center gap-1">
              <select
                :value="String(selectedMonthParts.month).padStart(2, '0')"
                :aria-label="t('dashboard.kpi.selectMonth')"
                class="cursor-pointer bg-transparent text-xs font-semibold text-slate-800 focus:outline-none dark:bg-gray-900 dark:text-slate-100"
                @change="handleMonthSelect"
              >
                <option
                  v-for="m in monthOptions"
                  :key="m.value"
                  :value="m.value"
                  :disabled="m.disabled"
                >
                  {{ m.label }}
                </option>
              </select>
              <select
                :value="String(selectedMonthParts.year)"
                :aria-label="t('dashboard.kpi.selectYear')"
                class="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-slate-800 focus:outline-none dark:bg-gray-900 dark:text-slate-100"
                @change="handleMonthYearSelect"
              >
                <option v-for="y in yearOptions" :key="y" :value="String(y)">
                  {{ y }}
                </option>
              </select>
            </div>

            <select
              v-else
              :value="periodValue"
              :aria-label="t('dashboard.kpi.selectYear')"
              class="cursor-pointer bg-transparent pr-1 text-xs font-semibold text-slate-800 focus:outline-none dark:bg-gray-900 dark:text-slate-100"
              @change="handlePickerChange"
            >
              <option v-for="y in yearOptions" :key="y" :value="String(y)">
                {{ y }}
              </option>
            </select>
          </div>

          <button
            type="button"
            :disabled="isNextDisabled"
            class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
            :aria-label="t('dashboard.kpi.nextPeriod')"
            @click="shiftPeriod(1)"
          >
            <ChevronRight class="h-4 w-4" />
          </button>
        </div>

        <button
          v-if="!isCurrentPeriod"
          type="button"
          class="inline-flex h-9 items-center rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
          @click="resetToCurrent"
        >
          {{ resetCurrentLabel }}
        </button>
      </div>
    </div>

    <!-- 4 KPI Cards -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Card 1: Total Applications in Selected Period -->
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-gray-900">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {{ t('dashboard.kpi.totalTitle') }}
            </p>
            <p class="mt-0.5 text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
              {{ periodDisplayLabel }}
            </p>
          </div>
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
            <Briefcase class="h-4 w-4" />
          </span>
        </div>

        <p class="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {{ kpis.totalCount }}
        </p>

        <div class="mt-2.5 flex items-center gap-1.5 text-xs">
          <span
            class="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 font-semibold"
            :class="kpis.periodDelta > 0
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
              : kpis.periodDelta < 0
                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'"
          >
            <TrendingUp v-if="kpis.periodDelta > 0" class="h-3 w-3" />
            <TrendingDown v-else-if="kpis.periodDelta < 0" class="h-3 w-3" />
            <span>{{ kpis.periodDelta > 0 ? `+${kpis.periodDelta}` : kpis.periodDelta }}</span>
          </span>
          <span class="truncate text-slate-500 dark:text-slate-400">
            {{ deltaComparisonLabel }} ({{ kpis.previousPeriodCount }})
          </span>
        </div>
      </article>

      <!-- Card 2: Current & Longest Streak -->
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-gray-900">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {{ t('dashboard.kpi.streakTitle') }}
            </p>
            <p class="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {{ t('dashboard.kpi.longestStreak', { count: kpis.longestStreak }) }}
            </p>
          </div>
          <span
            class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            :class="kpis.currentStreak > 0
              ? 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-400'
              : 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'"
          >
            <Flame class="h-4 w-4" />
          </span>
        </div>

        <p class="mt-3 flex items-baseline gap-1.5 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          <span>{{ kpis.currentStreak }}</span>
          <span class="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {{ t('dashboard.kpi.daysUnit') }}
          </span>
        </p>

        <div class="mt-2.5 flex items-center gap-1.5 text-xs">
          <CheckCircle2
            v-if="kpis.appliedToday"
            class="h-3.5 w-3.5 shrink-0 text-emerald-500"
          />
          <span
            :class="kpis.appliedToday
              ? 'font-medium text-emerald-700 dark:text-emerald-400'
              : 'text-slate-500 dark:text-slate-400'"
          >
            {{ kpis.appliedToday ? t('dashboard.kpi.appliedToday') : t('dashboard.kpi.keepStreakHint') }}
          </span>
        </div>
      </article>

      <!-- Card 3: Average AI Match Score -->
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-gray-900">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {{ t('dashboard.kpi.avgScoreTitle') }}
            </p>
            <p class="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {{ periodDisplayLabel }}
            </p>
          </div>
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400">
            <Sparkles class="h-4 w-4" />
          </span>
        </div>

        <p class="mt-3 text-3xl font-extrabold tracking-tight" :class="scoreColorClass">
          {{ kpis.avgMatchScore !== null ? `${kpis.avgMatchScore}%` : '—' }}
        </p>

        <p class="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
          {{ kpis.analyzedCount > 0
            ? t('dashboard.kpi.analyzedCount', { count: kpis.analyzedCount })
            : t('dashboard.kpi.noAnalyzedYet') }}
        </p>
      </article>

      <!-- Card 4: Active Progress (Interview / Offer) & Response Rate -->
      <article class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors dark:border-slate-800 dark:bg-gray-900">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
              {{ t('dashboard.kpi.activeProgressTitle') }}
            </p>
            <p class="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {{ periodDisplayLabel }}
            </p>
          </div>
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
            <Award class="h-4 w-4" />
          </span>
        </div>

        <div class="mt-3 flex items-baseline gap-2">
          <p class="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {{ kpis.activeProgressCount }}
          </p>
          <span
            v-if="kpis.offerCount > 0"
            class="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300"
          >
            {{ t('dashboard.kpi.offersBadge', { count: kpis.offerCount }) }}
          </span>
        </div>

        <p class="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
          {{ t('dashboard.kpi.responseRate', { rate: kpis.responseRate }) }}
        </p>
      </article>
    </div>
  </section>
</template>
