<script setup lang="ts">
import { ArrowUpRight, CalendarDays, X } from 'lucide-vue-next'
import { getLocalDateString } from '~/utils/applicationMerge'
import {
  buildHeatmapGrid,
  formatLocalDate,
  formatShortMonth,
  type HeatmapCell,
  type HeatmapLevel,
  type HeatmapPeriod,
} from '~/utils/heatmap'

const props = withDefaults(defineProps<{
  dailyCounts: Record<string, number>
  availableYears: number[]
  period: HeatmapPeriod
  selectedDate: string | null
  historyBasePath?: string
}>(), {
  historyBasePath: undefined,
})

const emit = defineEmits<{
  'update:period': [value: HeatmapPeriod]
  'update:selectedDate': [value: string | null]
}>()

const { t, locale } = useI18n()

const scrollContainer = ref<HTMLElement | null>(null)
const hoveredCell = ref<HeatmapCell | null>(null)

const todayLocal = computed(() => getLocalDateString())

const grid = computed(() =>
  buildHeatmapGrid(props.dailyCounts, props.period, todayLocal.value),
)

const weekGridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${grid.value.weeks.length}, minmax(0, 1fr))`,
}))

const periodOptions = computed<Array<{ value: string; label: string }>>(() => {
  const currentYear = Number.parseInt(todayLocal.value.slice(0, 4), 10)
  const years = Array.from(new Set([currentYear, ...props.availableYears])).sort((a, b) => b - a)

  return [
    { value: 'rolling_12m', label: t('dashboard.heatmap.rolling12m') },
    ...years.map(year => ({
      value: String(year),
      label: String(year),
    })),
  ]
})

const monthHeaderMap = computed(() => {
  const map = new Map<number, string>()
  for (const label of grid.value.monthLabels) {
    map.set(label.weekIndex, formatShortMonth(label.month, label.year, locale.value))
  }
  return map
})

const dayRowLabels = computed(() => [
  '',
  t('dashboard.heatmap.days.mon'),
  '',
  t('dashboard.heatmap.days.wed'),
  '',
  t('dashboard.heatmap.days.fri'),
  '',
])

const levelClass = (level: HeatmapLevel): string => {
  switch (level) {
    case 1:
      return 'bg-indigo-200 hover:bg-indigo-300 dark:bg-indigo-900/75 dark:hover:bg-indigo-800'
    case 2:
      return 'bg-indigo-400 hover:bg-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-600'
    case 3:
      return 'bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400'
    case 4:
      return 'bg-emerald-500 hover:bg-emerald-600 dark:bg-emerald-400 dark:hover:bg-emerald-300'
    default:
      return 'bg-slate-200/80 hover:bg-slate-300/80 dark:bg-slate-800 dark:hover:bg-slate-700'
  }
}

const formatCellTooltip = (cell: HeatmapCell): string => {
  const formattedDate = formatLocalDate(cell.date, locale.value, 'medium')
  if (cell.count === 0) {
    return t('dashboard.heatmap.tooltipZero', { date: formattedDate })
  }
  if (cell.count === 1) {
    return t('dashboard.heatmap.tooltipOne', { date: formattedDate })
  }
  return t('dashboard.heatmap.tooltipMany', { count: cell.count, date: formattedDate })
}

const activeStatusText = computed(() => {
  if (hoveredCell.value) {
    return formatCellTooltip(hoveredCell.value)
  }
  if (props.selectedDate) {
    const count = props.dailyCounts[props.selectedDate] ?? 0
    return formatCellTooltip({
      date: props.selectedDate,
      count,
      level: 0,
      inRange: true,
      dayOfWeek: 0,
    })
  }
  return t('dashboard.heatmap.clickHint')
})

const handlePeriodSelect = (event: Event) => {
  const raw = (event.target as HTMLSelectElement).value
  if (raw === 'rolling_12m') {
    emit('update:period', 'rolling_12m')
  }
  else {
    const parsed = Number.parseInt(raw, 10)
    if (!Number.isNaN(parsed)) {
      emit('update:period', parsed)
    }
  }
}

const handleCellClick = (cell: HeatmapCell) => {
  if (!cell.inRange) return
  if (props.selectedDate === cell.date) {
    emit('update:selectedDate', null)
  }
  else {
    emit('update:selectedDate', cell.date)
  }
}

const scrollToLatest = async () => {
  await nextTick()
  if (scrollContainer.value) {
    scrollContainer.value.scrollLeft = scrollContainer.value.scrollWidth
  }
}

onMounted(() => {
  scrollToLatest()
})

watch(() => props.period, () => {
  scrollToLatest()
})
</script>

<template>
  <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
    <!-- Header -->
    <div class="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
          <CalendarDays class="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            {{ t('dashboard.heatmap.title') }}
          </h2>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {{ t('dashboard.heatmap.summary', { count: grid.totalCount, days: grid.activeDaysCount }) }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <template v-if="selectedDate">
          <NuxtLink
            v-if="historyBasePath"
            :to="{ path: historyBasePath, query: { date: selectedDate } }"
            class="inline-flex h-8 items-center gap-1 rounded-full bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
          >
            <span>{{ t('dashboard.heatmap.viewDateHistory', { date: formatLocalDate(selectedDate, locale, 'short') }) }}</span>
            <ArrowUpRight class="h-3.5 w-3.5" />
          </NuxtLink>

          <button
            type="button"
            class="inline-flex h-8 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300"
            @click="emit('update:selectedDate', null)"
          >
            <span>{{ t('dashboard.heatmap.selectedDateChip', { date: formatLocalDate(selectedDate, locale, 'medium') }) }}</span>
            <X class="h-3.5 w-3.5" />
          </button>
        </template>

        <select
          :value="String(period)"
          :aria-label="t('dashboard.heatmap.periodSelector')"
          class="h-8 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          @change="handlePeriodSelect"
        >
          <option
            v-for="opt in periodOptions"
            :key="opt.value"
            :value="opt.value"
          >
            {{ opt.label }}
          </option>
        </select>
      </div>
    </div>

    <!-- Full-Width Edge-to-Edge Heatmap Grid (scrollable on small mobile viewports) -->
    <div
      ref="scrollContainer"
      class="mt-4 overflow-x-auto pb-1.5"
      @mouseleave="hoveredCell = null"
    >
      <div class="flex w-full min-w-[700px] flex-col gap-1.5">
        <!-- Month Labels Row (exact same column tracks as week columns) -->
        <div class="flex items-center gap-2">
          <div class="w-8 shrink-0" aria-hidden="true" />
          <div class="grid flex-1 gap-[3px]" :style="weekGridStyle">
            <div
              v-for="(_, weekIdx) in grid.weeks"
              :key="`m-${weekIdx}`"
              class="relative h-4 text-[10px] font-medium text-slate-500 dark:text-slate-400"
            >
              <span
                v-if="monthHeaderMap.has(weekIdx)"
                class="absolute left-0 whitespace-nowrap"
              >
                {{ monthHeaderMap.get(weekIdx) }}
              </span>
            </div>
          </div>
        </div>

        <!-- Day Labels + 52-53 Full-Width Week Columns -->
        <div class="flex items-stretch gap-2">
          <!-- Weekday Labels aligned to the 7 dynamic square rows -->
          <div class="grid w-8 shrink-0 grid-rows-7 gap-[3px] text-right text-[10px] font-medium text-slate-500 dark:text-slate-400">
            <span
              v-for="(label, idx) in dayRowLabels"
              :key="idx"
              class="flex items-center justify-end pr-1 leading-none"
            >
              {{ label }}
            </span>
          </div>

          <!-- Week Columns spanning 100% width -->
          <div
            class="grid flex-1 gap-[3px]"
            :style="weekGridStyle"
            role="grid"
            :aria-label="t('dashboard.heatmap.title')"
          >
            <div
              v-for="(week, weekIdx) in grid.weeks"
              :key="`w-${weekIdx}`"
              class="grid grid-rows-7 gap-[3px]"
              role="row"
            >
              <template v-for="cell in week" :key="cell.date">
                <button
                  v-if="cell.inRange"
                  type="button"
                  :title="formatCellTooltip(cell)"
                  :aria-label="formatCellTooltip(cell)"
                  :aria-pressed="selectedDate === cell.date"
                  class="aspect-square w-full rounded-[3px] transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  :class="[
                    levelClass(cell.level),
                    selectedDate === cell.date
                      ? 'ring-2 ring-slate-900 ring-offset-1 dark:ring-white dark:ring-offset-gray-900'
                      : '',
                  ]"
                  @mouseenter="hoveredCell = cell"
                  @focus="hoveredCell = cell"
                  @blur="hoveredCell = null"
                  @click="handleCellClick(cell)"
                />
                <span
                  v-else
                  aria-hidden="true"
                  class="aspect-square w-full rounded-[3px] bg-transparent"
                />
              </template>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Footer: Live Tooltip Readout + Legend -->
    <div class="mt-3 flex flex-col justify-between gap-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800/80 sm:flex-row sm:items-center">
      <p
        class="min-h-4 font-medium"
        :class="hoveredCell || selectedDate
          ? 'text-slate-800 dark:text-slate-200'
          : 'text-slate-500 dark:text-slate-400'"
      >
        {{ activeStatusText }}
      </p>

      <div class="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
        <span>{{ t('dashboard.heatmap.less') }}</span>
        <span class="h-3 w-3 rounded-[3px] bg-slate-200/80 dark:bg-slate-800" :title="t('dashboard.heatmap.level0')" />
        <span class="h-3 w-3 rounded-[3px] bg-indigo-200 dark:bg-indigo-900/75" :title="t('dashboard.heatmap.level1')" />
        <span class="h-3 w-3 rounded-[3px] bg-indigo-400 dark:bg-indigo-700" :title="t('dashboard.heatmap.level2')" />
        <span class="h-3 w-3 rounded-[3px] bg-indigo-600 dark:bg-indigo-500" :title="t('dashboard.heatmap.level3')" />
        <span class="h-3 w-3 rounded-[3px] bg-emerald-500 dark:bg-emerald-400" :title="t('dashboard.heatmap.level4')" />
        <span>{{ t('dashboard.heatmap.more') }}</span>
      </div>
    </div>
  </section>
</template>
