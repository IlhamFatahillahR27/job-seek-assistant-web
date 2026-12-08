<script setup lang="ts">
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  X,
} from 'lucide-vue-next'

export interface TourStepDefinition {
  id: string
  selector: string
  titleKey: string
  descriptionKey: string
}

const props = defineProps<{
  open: boolean
  steps: TourStepDefinition[]
}>()

const emit = defineEmits<{
  close: []
}>()

const { t } = useI18n()

const activeSteps = ref<TourStepDefinition[]>([])
const currentIndex = ref(0)
const targetRect = ref<{ top: number; left: number; width: number; height: number } | null>(null)
const viewport = ref({ width: 1280, height: 800 })
const popoverRef = ref<HTMLElement | null>(null)
const isTourActive = computed(() => Boolean(props.open && currentStep.value))

useDialogA11y(isTourActive, popoverRef, { lockScroll: false })

const measureTimers = new Set<ReturnType<typeof setTimeout>>()

const clearMeasureTimers = () => {
  for (const timer of measureTimers) {
    clearTimeout(timer)
  }
  measureTimers.clear()
}

const PADDING = 8

const currentStep = computed(() => activeSteps.value[currentIndex.value] ?? null)
const isFirstStep = computed(() => currentIndex.value === 0)
const isLastStep = computed(() => currentIndex.value >= activeSteps.value.length - 1)

const updateViewport = () => {
  if (!import.meta.client) return
  viewport.value = {
    width: window.innerWidth,
    height: window.innerHeight,
  }
}

const measureTarget = () => {
  if (!import.meta.client || !props.open || !currentStep.value) {
    targetRect.value = null
    return
  }

  updateViewport()
  const el = document.querySelector(currentStep.value.selector) as HTMLElement | null
  if (!el) {
    targetRect.value = null
    return
  }

  const rect = el.getBoundingClientRect()
  const clampedTop = Math.max(8, rect.top - PADDING)
  const clampedLeft = Math.max(8, rect.left - PADDING)
  const maxWidth = viewport.value.width - clampedLeft - 8
  const maxHeight = viewport.value.height - clampedTop - 8

  targetRect.value = {
    top: clampedTop,
    left: clampedLeft,
    width: Math.min(rect.width + PADDING * 2, maxWidth),
    height: Math.min(rect.height + PADDING * 2, Math.max(40, maxHeight)),
  }
}

const scrollToCurrentTarget = async () => {
  if (!import.meta.client || !currentStep.value) return
  const el = document.querySelector(currentStep.value.selector) as HTMLElement | null
  if (!el) {
    targetRect.value = null
    return
  }

  el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' })
  clearMeasureTimers()
  measureTarget()
  for (const delay of [180, 420]) {
    const id = setTimeout(() => {
      measureTimers.delete(id)
      measureTarget()
    }, delay)
    measureTimers.add(id)
  }
}

const startTour = async () => {
  if (!import.meta.client) return
  await nextTick()
  activeSteps.value = props.steps.filter(step => Boolean(document.querySelector(step.selector)))
  if (activeSteps.value.length === 0) {
    emit('close')
    return
  }
  currentIndex.value = 0
  await scrollToCurrentTarget()
}

const nextStep = () => {
  if (isLastStep.value) {
    emit('close')
    return
  }
  currentIndex.value += 1
}

const prevStep = () => {
  if (isFirstStep.value) return
  currentIndex.value -= 1
}

const spotlightStyle = computed(() => {
  if (!targetRect.value) return {}
  return {
    top: `${targetRect.value.top}px`,
    left: `${targetRect.value.left}px`,
    width: `${targetRect.value.width}px`,
    height: `${targetRect.value.height}px`,
    boxShadow: '0 0 0 9999px rgba(2, 6, 23, 0.62)',
  }
})

const popoverStyle = computed(() => {
  const cardWidth = Math.min(360, viewport.value.width - 24)
  const estimatedHeight = 225
  const margin = 14

  if (!targetRect.value) {
    return {
      width: `${cardWidth}px`,
      top: `${Math.max(16, (viewport.value.height - estimatedHeight) / 2)}px`,
      left: `${Math.max(12, (viewport.value.width - cardWidth) / 2)}px`,
    }
  }

  const r = targetRect.value
  const spaceBelow = viewport.value.height - (r.top + r.height)
  const spaceAbove = r.top

  let top: number
  if (spaceBelow >= estimatedHeight + margin) {
    top = r.top + r.height + margin
  }
  else if (spaceAbove >= estimatedHeight + margin) {
    top = r.top - estimatedHeight - margin
  }
  else {
    // Target fills most of viewport (e.g. tall history section): anchor cleanly near bottom
    top = Math.max(16, viewport.value.height - estimatedHeight - 20)
  }

  const preferredLeft = r.left + r.width / 2 - cardWidth / 2
  const left = Math.min(
    Math.max(12, preferredLeft),
    viewport.value.width - cardWidth - 12,
  )

  return {
    width: `${cardWidth}px`,
    top: `${Math.round(top)}px`,
    left: `${Math.round(left)}px`,
  }
})

watch(() => props.open, (isOpen) => {
  if (isOpen) {
    startTour()
  }
  else {
    clearMeasureTimers()
    targetRect.value = null
  }
})

watch(currentIndex, () => {
  if (props.open) {
    scrollToCurrentTarget()
  }
})

const handleKeydown = (event: KeyboardEvent) => {
  if (!props.open) return
  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
  }
  else if (event.key === 'ArrowRight' || event.key === 'Enter') {
    event.preventDefault()
    nextStep()
  }
  else if (event.key === 'ArrowLeft') {
    event.preventDefault()
    prevStep()
  }
}

let rafId: number | null = null
const scheduleMeasure = () => {
  if (!props.open) return
  if (rafId !== null) cancelAnimationFrame(rafId)
  rafId = requestAnimationFrame(() => {
    measureTarget()
    rafId = null
  })
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', scheduleMeasure, { passive: true })
  window.addEventListener('scroll', scheduleMeasure, { passive: true, capture: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', scheduleMeasure)
  window.removeEventListener('scroll', scheduleMeasure, true)
  clearMeasureTimers()
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <Teleport to="body">
    <div v-if="open && currentStep" class="fixed inset-0 z-70" role="dialog" aria-modal="true" :aria-label="t(currentStep.titleKey)">
      <!-- Backdrop Click Catcher (when targetRect is absent, renders translucent veil; when present, spotlight box-shadow provides the veil) -->
      <div
        class="fixed inset-0"
        :class="targetRect ? 'bg-transparent' : 'bg-slate-950/60 backdrop-blur-xs'"
        @click="emit('close')"
      />

      <!-- Spotlight Cutout Ring -->
      <div
        v-if="targetRect"
        aria-hidden="true"
        class="pointer-events-none fixed z-70 rounded-2xl ring-2 ring-indigo-500 ring-offset-2 ring-offset-transparent transition-all duration-300 ease-out dark:ring-indigo-400"
        :style="spotlightStyle"
      />

      <!-- Floating Intro Popover Card -->
      <div
        ref="popoverRef"
        tabindex="-1"
        class="fixed z-80 rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl transition-all duration-300 ease-out focus:outline-none dark:border-slate-700 dark:bg-gray-900"
        :style="popoverStyle"
      >
        <!-- Header: Step Counter + Close -->
        <div class="flex items-center justify-between gap-2">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
            <Compass class="h-3.5 w-3.5" />
            <span>{{ t('dashboard.tour.stepOf', { current: currentIndex + 1, total: activeSteps.length }) }}</span>
          </span>

          <button
            type="button"
            class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            :aria-label="t('common.close')"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>

        <!-- Step Title & Concise Copy -->
        <h3 class="mt-3 text-sm font-extrabold text-slate-900 dark:text-white">
          {{ t(currentStep.titleKey) }}
        </h3>
        <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {{ t(currentStep.descriptionKey) }}
        </p>

        <!-- Step Progress Dots -->
        <div class="mt-4 flex items-center gap-1.5">
          <button
            v-for="(step, idx) in activeSteps"
            :key="step.id"
            type="button"
            class="h-1.5 rounded-full transition-all"
            :class="idx === currentIndex
              ? 'w-5 bg-indigo-600 dark:bg-indigo-400'
              : 'w-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600'"
            :aria-label="t('dashboard.tour.stepOf', { current: idx + 1, total: activeSteps.length })"
            @click="currentIndex = idx"
          />
        </div>

        <!-- Action Footer -->
        <div class="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
          <button
            type="button"
            class="text-xs font-semibold text-slate-500 transition-colors hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            @click="emit('close')"
          >
            {{ t('dashboard.tour.skip') }}
          </button>

          <div class="flex items-center gap-2">
            <button
              v-if="!isFirstStep"
              type="button"
              class="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
              @click="prevStep"
            >
              <ArrowLeft class="h-3.5 w-3.5" />
              <span>{{ t('dashboard.tour.prev') }}</span>
            </button>

            <button
              type="button"
              class="inline-flex h-8 items-center gap-1 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
              @click="nextStep"
            >
              <span>{{ isLastStep ? t('dashboard.tour.finish') : t('dashboard.tour.next') }}</span>
              <Check v-if="isLastStep" class="h-3.5 w-3.5" />
              <ArrowRight v-else class="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
