<script setup lang="ts">
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Mail,
  Maximize2,
  PanelRight,
  Sparkles,
  X,
} from 'lucide-vue-next'

type TabId = 'instagram' | 'analysis' | 'email' | 'dashboard'
type MockupStyle = 'browser-single' | 'sidepanel-duo' | 'browser-tabbed'

interface CuratedImage {
  id: string
  src: string
  width: number
  height: number
  label: string
  address?: string
}

interface ShowcaseScene {
  id: TabId
  icon: typeof Sparkles
  style: MockupStyle
  accent: 'amber' | 'indigo' | 'emerald' | 'violet'
  tabLabel: string
  badge: string
  title: string
  description: string
  highlights: [string, string, string]
  images: CuratedImage[]
}

const { t } = useI18n()
const config = useRuntimeConfig()

const activeTab = ref<TabId>('instagram')
const focusedIndex = ref(0)
const isLightboxOpen = ref(false)
const lightboxIndex = ref(0)
const lightboxDialogRef = ref<HTMLElement | null>(null)

useDialogA11y(isLightboxOpen, lightboxDialogRef)

const displaySiteHost = computed(() => {
  try {
    return new URL(config.public.siteUrl).host
  }
  catch {
    return 'jobseekassistant.pages.dev'
  }
})

const scenes = computed<ShowcaseScene[]>(() => [
  {
    id: 'instagram',
    icon: Camera,
    style: 'browser-single',
    accent: 'amber',
    tabLabel: t('landing.screenshots.tabs.instagram.label'),
    badge: t('landing.screenshots.tabs.instagram.badge'),
    title: t('landing.screenshots.tabs.instagram.title'),
    description: t('landing.screenshots.tabs.instagram.description'),
    highlights: [
      t('landing.screenshots.tabs.instagram.highlights.h1'),
      t('landing.screenshots.tabs.instagram.highlights.h2'),
      t('landing.screenshots.tabs.instagram.highlights.h3'),
    ],
    images: [
      {
        id: 'instagram-vision',
        src: '/images/screenshots/extension-instagram-vision-extract.webp',
        width: 1920,
        height: 958,
        label: t('landing.screenshots.tabs.instagram.caption'),
        address: t('landing.screenshots.tabs.instagram.address'),
      },
    ],
  },
  {
    id: 'analysis',
    icon: Sparkles,
    style: 'sidepanel-duo',
    accent: 'indigo',
    tabLabel: t('landing.screenshots.tabs.analysis.label'),
    badge: t('landing.screenshots.tabs.analysis.badge'),
    title: t('landing.screenshots.tabs.analysis.title'),
    description: t('landing.screenshots.tabs.analysis.description'),
    highlights: [
      t('landing.screenshots.tabs.analysis.highlights.h1'),
      t('landing.screenshots.tabs.analysis.highlights.h2'),
      t('landing.screenshots.tabs.analysis.highlights.h3'),
    ],
    images: [
      {
        id: 'analysis-score',
        src: '/images/screenshots/extension-analysis-match-score.webp',
        width: 387,
        height: 912,
        label: t('landing.screenshots.tabs.analysis.panels.score'),
      },
      {
        id: 'analysis-gaps',
        src: '/images/screenshots/extension-analysis-skill-gaps.webp',
        width: 387,
        height: 907,
        label: t('landing.screenshots.tabs.analysis.panels.gaps'),
      },
    ],
  },
  {
    id: 'email',
    icon: Mail,
    style: 'sidepanel-duo',
    accent: 'emerald',
    tabLabel: t('landing.screenshots.tabs.email.label'),
    badge: t('landing.screenshots.tabs.email.badge'),
    title: t('landing.screenshots.tabs.email.title'),
    description: t('landing.screenshots.tabs.email.description'),
    highlights: [
      t('landing.screenshots.tabs.email.highlights.h1'),
      t('landing.screenshots.tabs.email.highlights.h2'),
      t('landing.screenshots.tabs.email.highlights.h3'),
    ],
    images: [
      {
        id: 'email-composer',
        src: '/images/screenshots/extension-email-composer-dispatch.webp',
        width: 387,
        height: 907,
        label: t('landing.screenshots.tabs.email.panels.composer'),
      },
      {
        id: 'email-guardrail',
        src: '/images/screenshots/extension-email-tone-guardrail.webp',
        width: 387,
        height: 907,
        label: t('landing.screenshots.tabs.email.panels.guardrail'),
      },
    ],
  },
  {
    id: 'dashboard',
    icon: CalendarDays,
    style: 'browser-tabbed',
    accent: 'violet',
    tabLabel: t('landing.screenshots.tabs.dashboard.label'),
    badge: t('landing.screenshots.tabs.dashboard.badge'),
    title: t('landing.screenshots.tabs.dashboard.title'),
    description: t('landing.screenshots.tabs.dashboard.description'),
    highlights: [
      t('landing.screenshots.tabs.dashboard.highlights.h1'),
      t('landing.screenshots.tabs.dashboard.highlights.h2'),
      t('landing.screenshots.tabs.dashboard.highlights.h3'),
    ],
    images: [
      {
        id: 'dashboard-overview',
        src: '/images/screenshots/dashboard-overview-heatmap.webp',
        width: 1920,
        height: 954,
        label: t('landing.screenshots.tabs.dashboard.views.overview'),
        address: `${displaySiteHost.value}/dashboard`,
      },
      {
        id: 'dashboard-history',
        src: '/images/screenshots/dashboard-application-history.webp',
        width: 1920,
        height: 956,
        label: t('landing.screenshots.tabs.dashboard.views.history'),
        address: `${displaySiteHost.value}/dashboard/applications`,
      },
    ],
  },
])

const currentScene = computed<ShowcaseScene>(() =>
  scenes.value.find(scene => scene.id === activeTab.value) ?? scenes.value[0]!,
)

const activeImage = computed<CuratedImage>(() =>
  currentScene.value.images[focusedIndex.value] ?? currentScene.value.images[0]!,
)

const lightboxImage = computed<CuratedImage>(() =>
  currentScene.value.images[lightboxIndex.value] ?? currentScene.value.images[0]!,
)

const badgeToneClass = computed(() => {
  switch (currentScene.value.accent) {
    case 'amber':
      return 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
    case 'emerald':
      return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
    case 'violet':
      return 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300'
    default:
      return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
  }
})

const stageGlowClass = computed(() => {
  switch (currentScene.value.accent) {
    case 'amber':
      return 'from-amber-400/20 via-indigo-500/15 to-rose-400/15'
    case 'emerald':
      return 'from-emerald-400/20 via-teal-500/15 to-indigo-400/15'
    case 'violet':
      return 'from-violet-400/20 via-indigo-500/15 to-emerald-400/15'
    default:
      return 'from-indigo-400/20 via-sky-500/15 to-emerald-400/15'
  }
})

watch(activeTab, () => {
  focusedIndex.value = 0
  lightboxIndex.value = 0
})

const openLightbox = (index: number) => {
  lightboxIndex.value = index
  isLightboxOpen.value = true
}

const handlePanelClick = (index: number) => {
  if (focusedIndex.value === index) {
    openLightbox(index)
  }
  else {
    focusedIndex.value = index
  }
}

const stepLightbox = (delta: number) => {
  const count = currentScene.value.images.length
  if (count <= 1) return
  lightboxIndex.value = (lightboxIndex.value + delta + count) % count
}

const handleKeydown = (e: KeyboardEvent) => {
  if (!isLightboxOpen.value) return
  if (e.key === 'Escape') {
    isLightboxOpen.value = false
  }
  else if (e.key === 'ArrowLeft') {
    stepLightbox(-1)
  }
  else if (e.key === 'ArrowRight') {
    stepLightbox(1)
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
  <section id="screenshots" class="relative overflow-hidden py-20 sm:py-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Section Heading -->
      <div class="mx-auto max-w-2xl text-center">
        <p class="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          {{ t('landing.screenshots.eyebrow') }}
        </p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {{ t('landing.screenshots.title') }}
        </h2>
        <p class="mt-3 text-base text-slate-600 dark:text-slate-300">
          {{ t('landing.screenshots.subtitle') }}
        </p>
      </div>

      <!-- Segmented Pill Switcher -->
      <div class="mt-9 flex justify-center">
        <div
          role="tablist"
          class="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-slate-200/90 bg-slate-100/80 p-1.5 backdrop-blur-xs dark:border-slate-800 dark:bg-gray-900/90"
        >
          <button
            v-for="scene in scenes"
            :key="scene.id"
            type="button"
            role="tab"
            :aria-selected="activeTab === scene.id"
            class="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all sm:text-sm"
            :class="activeTab === scene.id
              ? 'bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200/80 dark:bg-indigo-600 dark:text-white dark:ring-indigo-500'
              : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'"
            @click="activeTab = scene.id"
          >
            <component :is="scene.icon" class="h-4 w-4" />
            <span>{{ scene.tabLabel }}</span>
          </button>
        </div>
      </div>

      <!-- Curated Open-Canvas Showcase (Mockups float directly without outer card clutter) -->
      <div class="relative mt-12">
        <!-- LAYOUT A: Asymmetric Editorial Split + Floating Dual Layered Side Panel Mockups -->
        <div
          v-if="currentScene.style === 'sidepanel-duo'"
          class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
        >
          <!-- Editorial Column -->
          <div class="lg:col-span-5">
            <span
              class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
              :class="badgeToneClass"
            >
              <component :is="currentScene.icon" class="h-3.5 w-3.5" />
              <span>{{ currentScene.badge }}</span>
            </span>

            <h3 class="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              {{ currentScene.title }}
            </h3>
            <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
              {{ currentScene.description }}
            </p>

            <ul class="mt-6 space-y-2.5">
              <li
                v-for="point in currentScene.highlights"
                :key="point"
                class="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-200"
              >
                <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{{ point }}</span>
              </li>
            </ul>

            <!-- Panel Switcher Controls -->
            <div class="mt-7 flex flex-wrap items-center gap-2">
              <button
                v-for="(shot, idx) in currentScene.images"
                :key="shot.id"
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all"
                :class="focusedIndex === idx
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900 dark:text-slate-300'"
                @click="focusedIndex = idx"
              >
                <PanelRight class="h-3.5 w-3.5" />
                <span>{{ shot.label }}</span>
              </button>

              <button
                type="button"
                class="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900 dark:text-slate-300"
                @click="openLightbox(focusedIndex)"
              >
                <Maximize2 class="h-3.5 w-3.5" />
                <span>{{ t('landing.screenshots.zoomHint') }}</span>
              </button>
            </div>
          </div>

          <!-- Floating Dual Layered Side Panel Mockups -->
          <div class="relative lg:col-span-7">
            <!-- Soft Ambient Glow Behind Mockups -->
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr opacity-80 blur-3xl transition-colors duration-500"
              :class="stageGlowClass"
            />

            <div class="relative mx-auto flex max-w-xl items-center justify-center py-2">
              <div class="grid w-full grid-cols-1 items-center gap-5 sm:grid-cols-2 sm:gap-0">
                <div
                  v-for="(shot, idx) in currentScene.images"
                  :key="shot.id"
                  class="group relative transition-all duration-300 ease-out"
                  :class="[
                    idx === 0 ? 'sm:-mr-6' : 'sm:-ml-6 sm:mt-10',
                    focusedIndex === idx
                      ? 'z-20 scale-100 opacity-100'
                      : 'z-10 sm:scale-[0.93] sm:opacity-80 hover:sm:scale-[0.96] hover:sm:opacity-95',
                  ]"
                >
                  <!-- Browser Side Panel Bezel Mockup -->
                  <div
                    class="overflow-hidden rounded-2xl border bg-slate-900 p-1.5 shadow-2xl shadow-slate-950/25 transition-all dark:bg-slate-950"
                    :class="focusedIndex === idx
                      ? 'border-indigo-500/70 ring-4 ring-indigo-500/15'
                      : 'border-slate-700/80'"
                  >
                    <!-- Mini Side Panel Chrome Header -->
                    <div class="flex items-center justify-between px-2.5 py-1.5 text-[10px] font-semibold text-slate-300">
                      <span class="inline-flex items-center gap-1.5 truncate">
                        <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        <span class="truncate">{{ shot.label }}</span>
                      </span>
                      <span class="shrink-0 font-mono text-[9px] text-slate-500">v{{ config.public.extensionVersion }}</span>
                    </div>

                    <!-- Crisp Screenshot Inside Bezel -->
                    <button
                      type="button"
                      class="relative block w-full overflow-hidden rounded-xl bg-white text-left focus:outline-none"
                      :class="focusedIndex === idx ? 'cursor-zoom-in' : 'cursor-pointer'"
                      :aria-label="`${shot.label} — ${t('landing.screenshots.zoomHint')}`"
                      @click="handlePanelClick(idx)"
                    >
                      <img
                        :src="shot.src"
                        :alt="shot.label"
                        :width="shot.width"
                        :height="shot.height"
                        loading="lazy"
                        decoding="async"
                        class="max-h-[480px] w-full object-cover object-top"
                      >
                      <span
                        v-if="focusedIndex === idx"
                        class="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-900/80 px-2.5 py-1 text-[11px] font-semibold text-white opacity-0 backdrop-blur-xs transition-opacity group-hover:opacity-100"
                      >
                        <Maximize2 class="h-3 w-3" />
                        <span>{{ t('landing.screenshots.zoomHint') }}</span>
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- LAYOUT B: Floating Desktop Browser Mockup (Instagram Vision AI & Web Dashboard) -->
        <div v-else class="relative">
          <!-- Open Editorial Header + Highlights -->
          <div class="mx-auto grid max-w-5xl grid-cols-1 items-end gap-6 lg:grid-cols-12">
            <div class="lg:col-span-7">
              <span
                class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                :class="badgeToneClass"
              >
                <component :is="currentScene.icon" class="h-3.5 w-3.5" />
                <span>{{ currentScene.badge }}</span>
              </span>
              <h3 class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                {{ currentScene.title }}
              </h3>
              <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base">
                {{ currentScene.description }}
              </p>
            </div>

            <ul class="space-y-2 lg:col-span-5">
              <li
                v-for="point in currentScene.highlights"
                :key="point"
                class="flex items-start gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 sm:text-sm"
              >
                <CheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{{ point }}</span>
              </li>
            </ul>
          </div>

          <!-- Floating Realistic Desktop Browser Window Mockup -->
          <div class="relative mx-auto mt-9 max-w-5xl">
            <!-- Soft Ambient Glow Behind Browser Frame -->
            <div
              aria-hidden="true"
              class="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-r opacity-75 blur-3xl transition-colors duration-500"
              :class="stageGlowClass"
            />

            <!-- Browser Frame -->
            <div class="relative overflow-hidden rounded-2xl border border-slate-300/90 bg-slate-900 shadow-2xl shadow-slate-950/25 ring-1 ring-slate-900/10 dark:border-slate-700 dark:ring-white/10">
              <!-- Browser Top Chrome: Traffic Lights + Interactive Tabs (for Dashboard) / Address Bar -->
              <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-slate-900 px-4 py-2.5">
                <div class="flex items-center gap-3">
                  <div class="flex items-center gap-1.5">
                    <span class="h-3 w-3 rounded-full bg-rose-400/90" />
                    <span class="h-3 w-3 rounded-full bg-amber-400/90" />
                    <span class="h-3 w-3 rounded-full bg-emerald-400/90" />
                  </div>

                  <!-- Live Interactive Browser Tabs (when multiple views exist, e.g. Dashboard) -->
                  <div
                    v-if="currentScene.images.length > 1"
                    class="flex items-center gap-1"
                  >
                    <button
                      v-for="(shot, idx) in currentScene.images"
                      :key="shot.id"
                      type="button"
                      class="rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-all"
                      :class="focusedIndex === idx
                        ? 'bg-slate-800 text-white shadow-xs ring-1 ring-slate-700'
                        : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'"
                      @click="focusedIndex = idx"
                    >
                      {{ shot.label }}
                    </button>
                  </div>
                </div>

                <!-- Faux HTTPS Address Pill -->
                <div class="hidden max-w-xs flex-1 items-center justify-center gap-1.5 truncate rounded-lg bg-slate-800/90 px-3 py-1 text-[11px] font-medium text-slate-300 md:flex">
                  <Lock class="h-3 w-3 shrink-0 text-emerald-400" />
                  <span class="truncate">{{ activeImage.address }}</span>
                </div>

                <button
                  type="button"
                  class="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-200 transition-colors hover:border-indigo-400 hover:text-white"
                  @click="openLightbox(focusedIndex)"
                >
                  <Maximize2 class="h-3 w-3" />
                  <span>{{ t('landing.screenshots.zoomHint') }}</span>
                </button>
              </div>

              <!-- Browser Viewport -->
              <button
                type="button"
                class="group relative block w-full cursor-zoom-in overflow-hidden bg-slate-950 focus:outline-none"
                :aria-label="`${activeImage.label} — ${t('landing.screenshots.zoomHint')}`"
                @click="openLightbox(focusedIndex)"
              >
                <img
                  :key="activeImage.id"
                  :src="activeImage.src"
                  :alt="activeImage.label"
                  :width="activeImage.width"
                  :height="activeImage.height"
                  loading="lazy"
                  decoding="async"
                  class="max-h-[560px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                >
                <span class="pointer-events-none absolute right-4 bottom-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white opacity-0 shadow-lg backdrop-blur-xs transition-opacity group-hover:opacity-100">
                  <Maximize2 class="h-3.5 w-3.5" />
                  <span>{{ t('landing.screenshots.zoomHint') }}</span>
                </span>
              </button>
            </div>
          </div>

          <p class="mt-5 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
            {{ t('landing.screenshots.clickToZoom') }}
          </p>
        </div>
      </div>
    </div>

    <!-- Lightbox Modal -->
    <Teleport to="body">
      <div
        v-if="isLightboxOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-xs sm:p-6"
        role="dialog"
        aria-modal="true"
        :aria-label="lightboxImage.label"
        @click.self="isLightboxOpen = false"
      >
        <div
          ref="lightboxDialogRef"
          tabindex="-1"
          class="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl focus:outline-none dark:bg-gray-900"
        >
          <div class="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <div class="min-w-0">
              <h3 class="truncate text-sm font-bold text-slate-900 dark:text-white">
                {{ lightboxImage.label }}
              </h3>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                {{ currentScene.title }}
                <template v-if="currentScene.images.length > 1">
                  • {{ lightboxIndex + 1 }} / {{ currentScene.images.length }}
                </template>
              </p>
            </div>
            <button
              type="button"
              class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              :aria-label="t('common.close')"
              @click="isLightboxOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>

          <div class="relative flex flex-1 items-center justify-center overflow-auto bg-slate-100 p-4 dark:bg-gray-950 sm:p-6">
            <img
              :key="lightboxImage.id"
              :src="lightboxImage.src"
              :alt="lightboxImage.label"
              class="max-h-[76vh] max-w-full rounded-lg object-contain shadow-lg"
            >

            <template v-if="currentScene.images.length > 1">
              <button
                type="button"
                class="absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-800 shadow-lg transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900/90 dark:text-slate-100"
                :aria-label="t('landing.screenshots.prevImage')"
                @click="stepLightbox(-1)"
              >
                <ChevronLeft class="h-5 w-5" />
              </button>
              <button
                type="button"
                class="absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/90 text-slate-800 shadow-lg transition hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:bg-gray-900/90 dark:text-slate-100"
                :aria-label="t('landing.screenshots.nextImage')"
                @click="stepLightbox(1)"
              >
                <ChevronRight class="h-5 w-5" />
              </button>
            </template>
          </div>

          <div
            v-if="currentScene.images.length > 1"
            class="flex flex-wrap items-center justify-center gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-gray-950/70"
          >
            <button
              v-for="(shot, idx) in currentScene.images"
              :key="shot.id"
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="lightboxIndex === idx
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 dark:border-slate-800 dark:bg-gray-900 dark:text-slate-300'"
              @click="lightboxIndex = idx"
            >
              {{ shot.label }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>
