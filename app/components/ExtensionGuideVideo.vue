<script setup lang="ts">
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  PanelRight,
  Play,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-vue-next'
import {
  GUIDE_CHAPTERS,
  buildYoutubeEmbedUrl,
  buildYoutubePlayerCommand,
  buildYoutubeWatchUrl,
  formatVideoDuration,
  parseVideoSource,
  resolveGuideVideoUrl,
  type GuideChapter,
} from '~/utils/videoGuide'

interface GuideVideoMeta {
  idUrl: string
  enUrl: string
  idDurationSeconds: number | null
  enDurationSeconds: number | null
}

const props = withDefaults(defineProps<{
  variant?: 'full' | 'compact' | 'landing'
  showInstallCta?: boolean
  showChapters?: boolean
}>(), {
  variant: 'full',
  showInstallCta: true,
  showChapters: undefined,
})

const { t, locale } = useI18n()
const config = useRuntimeConfig()

const isLanding = computed(() => props.variant === 'landing')
const chaptersVisible = computed(() => props.showChapters ?? !isLanding.value)

const isPlaying = ref(false)
const activeChapterId = ref<string>(GUIDE_CHAPTERS[0]?.id ?? 'install')
const initialStartSeconds = ref(0)
const isIframeReady = ref(false)
const pendingSeekSeconds = ref<number | null>(null)
const videoElement = ref<HTMLVideoElement | null>(null)
const iframeElement = ref<HTMLIFrameElement | null>(null)

// Shared runtime metadata: resolves Cloudflare Runtime env fallback + real YouTube duration
const guideVideoMeta = useState<GuideVideoMeta | null>('jsa-guide-video-meta', () => null)

const effectiveIdUrl = computed(() =>
  config.public.guideVideoIdUrl?.trim() || guideVideoMeta.value?.idUrl || '',
)
const effectiveEnUrl = computed(() =>
  config.public.guideVideoEnUrl?.trim() || guideVideoMeta.value?.enUrl || '',
)

onMounted(async () => {
  if (guideVideoMeta.value) return
  try {
    const data = await $fetch<Partial<GuideVideoMeta>>('/api/guide-video')
    if (data) {
      guideVideoMeta.value = {
        idUrl: data.idUrl?.trim() || '',
        enUrl: data.enUrl?.trim() || '',
        idDurationSeconds: typeof data.idDurationSeconds === 'number' ? data.idDurationSeconds : null,
        enDurationSeconds: typeof data.enDurationSeconds === 'number' ? data.enDurationSeconds : null,
      }
    }
  }
  catch {
    // Static-only host or unavailable endpoint; keep build-time URL & graceful fallback
  }
})

const resolved = computed(() =>
  resolveGuideVideoUrl(
    locale.value,
    effectiveIdUrl.value,
    effectiveEnUrl.value,
  ),
)

const videoSource = computed(() => parseVideoSource(resolved.value.url))

const formattedDuration = computed(() => {
  if (!guideVideoMeta.value || !resolved.value.resolvedLocale) return null
  const seconds = resolved.value.resolvedLocale === 'en'
    ? guideVideoMeta.value.enDurationSeconds
    : guideVideoMeta.value.idDurationSeconds
  return formatVideoDuration(seconds)
})

const youtubeWatchUrl = computed(() => {
  if (!videoSource.value || videoSource.value.kind !== 'youtube') return null
  return buildYoutubeWatchUrl(videoSource.value.videoId)
})

const youtubeIframeSrc = computed(() => {
  if (!videoSource.value || videoSource.value.kind !== 'youtube') return ''
  const origin = import.meta.client ? window.location.origin : undefined
  return buildYoutubeEmbedUrl(videoSource.value.videoId, initialStartSeconds.value, true, {
    enableJsApi: true,
    origin,
  })
})

const activeChapter = computed<GuideChapter>(() =>
  GUIDE_CHAPTERS.find(c => c.id === activeChapterId.value) ?? GUIDE_CHAPTERS[0]!,
)

const landingHighlights = computed(() => [
  {
    key: 'sidePanel',
    icon: PanelRight,
    iconTone: 'bg-indigo-100/90 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400',
    title: t('guide.video.landing.highlights.sidePanelTitle'),
    description: t('guide.video.landing.highlights.sidePanelDesc'),
  },
  {
    key: 'autoSync',
    icon: RefreshCw,
    iconTone: 'bg-emerald-100/90 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400',
    title: t('guide.video.landing.highlights.autoSyncTitle'),
    description: t('guide.video.landing.highlights.autoSyncDesc'),
  },
  {
    key: 'flexible',
    icon: Sparkles,
    iconTone: 'bg-violet-100/90 text-violet-600 dark:bg-violet-950/80 dark:text-violet-400',
    title: t('guide.video.landing.highlights.flexibleTitle'),
    description: t('guide.video.landing.highlights.flexibleDesc'),
  },
])

const landingMetrics = computed(() => [
  {
    key: 'portals',
    value: t('guide.video.landing.metrics.portalsValue'),
    label: t('guide.video.landing.metrics.portalsLabel'),
  },
  {
    key: 'languages',
    value: t('guide.video.landing.metrics.languagesValue'),
    label: t('guide.video.landing.metrics.languagesLabel'),
  },
  {
    key: 'privacy',
    value: t('guide.video.landing.metrics.privacyValue'),
    label: t('guide.video.landing.metrics.privacyLabel'),
  },
])

watch(() => locale.value, () => {
  isPlaying.value = false
  isIframeReady.value = false
  initialStartSeconds.value = 0
  pendingSeekSeconds.value = null
})

const sendYoutubeCommand = (func: 'seekTo' | 'playVideo' | 'pauseVideo', args: unknown[] = []) => {
  const target = iframeElement.value?.contentWindow
  if (!target) return
  target.postMessage(
    buildYoutubePlayerCommand(func, args),
    'https://www.youtube-nocookie.com',
  )
}

const handleIframeLoad = () => {
  isIframeReady.value = true
  const target = iframeElement.value?.contentWindow
  if (target) {
    target.postMessage(
      JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }),
      'https://www.youtube-nocookie.com',
    )
  }
  if (pendingSeekSeconds.value !== null) {
    const seekSec = pendingSeekSeconds.value
    pendingSeekSeconds.value = null
    sendYoutubeCommand('seekTo', [seekSec, true])
    sendYoutubeCommand('playVideo')
  }
}

const handlePlay = (seconds = 0) => {
  if (!videoSource.value) return

  if (videoSource.value.kind === 'youtube') {
    if (!isPlaying.value) {
      initialStartSeconds.value = seconds
      isIframeReady.value = false
      pendingSeekSeconds.value = null
      isPlaying.value = true
    }
    else if (isIframeReady.value) {
      sendYoutubeCommand('seekTo', [seconds, true])
      sendYoutubeCommand('playVideo')
    }
    else {
      pendingSeekSeconds.value = seconds
    }
    return
  }

  isPlaying.value = true
  nextTick(() => {
    if (videoElement.value) {
      videoElement.value.currentTime = seconds
      videoElement.value.play().catch(() => {
        // Autoplay may be blocked by browser policy; native controls remain available
      })
    }
  })
}

const handleChapterClick = (chapter: GuideChapter) => {
  activeChapterId.value = chapter.id
  if (videoSource.value) {
    handlePlay(chapter.seconds)
  }
}
</script>

<template>
  <!-- LANDING MODE: Card-free dedicated video stage + supporting editorial elements (no chapters) -->
  <div
    v-if="isLanding"
    class="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12"
  >
    <!-- Left: Dedicated Single Video Stage (7 cols) -->
    <div class="lg:col-span-7">
      <div class="relative">
        <!-- Soft ambient glow (no card chrome) -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-tr from-indigo-500/20 via-violet-500/10 to-emerald-500/20 blur-2xl dark:from-indigo-500/20 dark:via-violet-500/10 dark:to-emerald-500/15"
        />

        <!-- Case A: Video URL is configured -->
        <div
          v-if="videoSource"
          class="relative aspect-video w-full overflow-hidden rounded-2xl bg-slate-950 shadow-2xl shadow-indigo-950/15 ring-1 ring-slate-900/10 dark:shadow-black/50 dark:ring-white/10"
        >
          <!-- Lazy-load Click-to-Play Facade -->
          <button
            v-if="!isPlaying"
            type="button"
            class="group relative flex h-full w-full cursor-pointer items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            :aria-label="t('guide.video.playButton')"
            @click="handlePlay(0)"
          >
            <img
              v-if="videoSource.kind === 'youtube'"
              :src="videoSource.thumbnailUrl"
              :alt="t('guide.video.title')"
              loading="lazy"
              class="absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-[1.03]"
            >
            <div
              v-else
              class="absolute inset-0 h-full w-full bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950"
            />

            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-slate-950/35" />

            <!-- Top floating demo pill -->
            <div class="absolute top-4 left-4 z-10 inline-flex items-center gap-2 rounded-full bg-slate-950/65 px-3 py-1.5 text-[11px] font-semibold text-white/95 ring-1 ring-white/15 backdrop-blur-md">
              <span class="h-2 w-2 rounded-full bg-emerald-400" />
              <span>{{ t('guide.video.landing.badgeDemo', { version: config.public.extensionVersion }) }}</span>
            </div>

            <!-- Centered Play Button -->
            <span class="relative z-10 flex h-18 w-18 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xl shadow-indigo-600/50 ring-8 ring-white/15 transition-all duration-300 group-hover:scale-110 group-hover:bg-indigo-500">
              <Play class="ml-0.5 h-8 w-8 fill-current" />
            </span>

            <!-- Bottom caption strip -->
            <div class="absolute right-4 bottom-4 left-4 z-10 flex items-center justify-between gap-2 text-left text-xs text-white">
              <span class="font-semibold tracking-tight">{{ t('guide.video.clickToPlay') }}</span>
              <span
                v-if="formattedDuration"
                class="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums ring-1 ring-white/10 backdrop-blur-md"
              >
                <Clock class="h-3 w-3 text-indigo-300" />
                {{ formattedDuration }}
              </span>
            </div>
          </button>

          <!-- Mounted YouTube privacy-enhanced iframe (loaded only after click) -->
          <iframe
            v-else-if="videoSource.kind === 'youtube'"
            ref="iframeElement"
            :key="videoSource.videoId"
            :src="youtubeIframeSrc"
            :title="t('guide.video.title')"
            class="h-full w-full border-0"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            @load="handleIframeLoad"
          />

          <!-- Mounted direct MP4/WebM fallback -->
          <video
            v-else
            ref="videoElement"
            :src="videoSource.src"
            controls
            playsinline
            class="h-full w-full"
          />
        </div>

        <!-- Case B: Card-free Cinema Fallback when URL is not yet configured -->
        <div
          v-else
          class="relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-2xl ring-1 ring-white/10 sm:p-8"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-indigo-200 ring-1 ring-white/15">
              <Film class="h-3.5 w-3.5" />
              {{ t('guide.video.fallbackBadge') }}
            </span>
          </div>

          <div class="my-auto max-w-md py-4">
            <p class="text-lg font-extrabold tracking-tight text-white sm:text-xl">
              {{ t('guide.video.title') }}
            </p>
            <p class="mt-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
              {{ t('guide.video.subtitle') }}
            </p>
          </div>

          <div class="flex items-center gap-2 text-[11px] text-emerald-300">
            <ShieldCheck class="h-3.5 w-3.5 shrink-0" />
            <span>{{ t('guide.video.privacyNote') }}</span>
          </div>
        </div>
      </div>

      <!-- Clean inline footer below video stage (no box/card) -->
      <div class="mt-3.5 flex flex-wrap items-center justify-between gap-3 px-1 text-[11px] text-slate-500 dark:text-slate-400">
        <span class="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 class="h-3.5 w-3.5 shrink-0" />
          <span>{{ t('guide.video.privacyNote') }}</span>
        </span>

        <a
          v-if="youtubeWatchUrl"
          :href="youtubeWatchUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1 font-semibold text-indigo-600 transition-colors hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          <span>{{ t('guide.video.landing.watchOnYoutube') }}</span>
          <ExternalLink class="h-3 w-3" />
        </a>
      </div>

      <p
        v-if="videoSource && resolved.isFallbackLocale"
        class="mt-1.5 px-1 text-[11px] text-slate-500 dark:text-slate-400"
      >
        {{ t('guide.video.fallbackLocaleNote') }}
      </p>
    </div>

    <!-- Right: Supporting Editorial Content (5 cols, strictly card-free) -->
    <div class="lg:col-span-5">
      <div class="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
        <PlayCircle class="h-4 w-4" />
        <span>{{ t('guide.video.landing.eyebrow') }}</span>
      </div>

      <h3 class="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
        {{ t('guide.video.landing.title') }}
      </h3>
      <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('guide.video.landing.subtitle') }}
      </p>

      <!-- Borderless highlight rows separated by subtle hairlines -->
      <ul class="mt-6 divide-y divide-slate-200/80 dark:divide-slate-800/80">
        <li
          v-for="item in landingHighlights"
          :key="item.key"
          class="flex items-start gap-3.5 py-3.5 first:pt-0 last:pb-0"
        >
          <span
            class="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            :class="item.iconTone"
          >
            <component :is="item.icon" class="h-4 w-4" />
          </span>
          <div>
            <p class="text-sm font-bold text-slate-900 dark:text-white">
              {{ item.title }}
            </p>
            <p class="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {{ item.description }}
            </p>
          </div>
        </li>
      </ul>

      <!-- Clean inline micro-metrics strip (no cards) -->
      <div class="mt-6 grid grid-cols-3 gap-4 border-t border-slate-200/80 pt-5 dark:border-slate-800/80">
        <div v-for="metric in landingMetrics" :key="metric.key">
          <p class="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
            {{ metric.value }}
          </p>
          <p class="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {{ metric.label }}
          </p>
        </div>
      </div>

      <!-- Action Links -->
      <div class="mt-6 flex flex-wrap items-center gap-4">
        <a
          v-if="showInstallCta"
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
        >
          <span>{{ t('common.installEdge') }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>

        <a
          href="#screenshots"
          class="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 transition-colors hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400"
        >
          <span>{{ t('guide.video.landing.exploreScreenshots') }}</span>
          <ArrowRight class="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  </div>

  <!-- DASHBOARD MODES (full / compact): Structured Walkthrough with Live Iframe Chapter Control -->
  <div
    v-else
    class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-gray-900"
  >
    <!-- Header Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800 sm:px-6">
      <div class="flex items-center gap-3">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
          <PlayCircle class="h-5 w-5" />
        </span>
        <div>
          <h3 class="text-sm font-bold text-slate-900 dark:text-white sm:text-base">
            {{ t('guide.video.title') }}
          </h3>
          <p class="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {{ t('guide.video.subtitle') }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
          <Sparkles class="h-3 w-3" />
          {{ t('common.extensionRequired', { version: config.public.extensionVersion }) }}
        </span>

        <a
          v-if="showInstallCta"
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
        >
          <span>{{ t('common.installEdge') }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>
      </div>
    </div>

    <!-- Main Layout: Player/Visual + Optional Chapters -->
    <div
      class="grid grid-cols-1 gap-6 p-5 sm:p-6"
      :class="chaptersVisible ? 'lg:grid-cols-12' : ''"
    >
      <!-- Left: Video Facade / Player OR Graceful Visual Step Preview -->
      <div :class="chaptersVisible ? (variant === 'full' ? 'lg:col-span-7' : 'lg:col-span-6') : ''">
        <!-- Case A: Video URL is configured -->
        <div
          v-if="videoSource"
          class="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800"
        >
          <!-- Lazy-load Click-to-Play Facade -->
          <button
            v-if="!isPlaying"
            type="button"
            class="group relative flex h-full w-full cursor-pointer items-center justify-center focus:outline-none"
            :aria-label="t('guide.video.playButton')"
            @click="handlePlay(chaptersVisible ? activeChapter.seconds : 0)"
          >
            <img
              v-if="videoSource.kind === 'youtube'"
              :src="videoSource.thumbnailUrl"
              :alt="t('guide.video.title')"
              loading="lazy"
              class="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105"
            >
            <div
              v-else
              class="absolute inset-0 h-full w-full bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950"
            />

            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />

            <span class="relative z-10 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/40 transition-transform duration-200 group-hover:scale-110">
              <Play class="ml-0.5 h-7 w-7 fill-current" />
            </span>

            <div class="absolute right-4 bottom-4 left-4 z-10 flex items-center justify-between text-left text-xs text-white">
              <span class="font-semibold">{{ t('guide.video.clickToPlay') }}</span>
              <span
                v-if="formattedDuration"
                class="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 font-mono text-[11px] font-medium tabular-nums backdrop-blur-xs"
              >
                <Clock class="h-3 w-3" />
                {{ formattedDuration }}
              </span>
            </div>
          </button>

          <!-- Mounted YouTube privacy-enhanced iframe (controlled via postMessage without reload) -->
          <iframe
            v-else-if="videoSource.kind === 'youtube'"
            ref="iframeElement"
            :key="videoSource.videoId"
            :src="youtubeIframeSrc"
            :title="t('guide.video.title')"
            class="h-full w-full border-0"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen
            @load="handleIframeLoad"
          />

          <!-- Mounted direct MP4/WebM fallback -->
          <video
            v-else
            ref="videoElement"
            :src="videoSource.src"
            controls
            playsinline
            class="h-full w-full"
          />
        </div>

        <!-- Case B: Graceful Fallback when video URL is not yet configured -->
        <div
          v-else
          class="flex h-full min-h-[240px] flex-col justify-between rounded-xl border border-dashed border-indigo-300/90 bg-gradient-to-br from-indigo-50/90 via-white to-emerald-50/60 p-5 dark:border-indigo-800/80 dark:from-indigo-950/40 dark:via-gray-900 dark:to-emerald-950/25"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
              <Film class="h-3.5 w-3.5" />
              {{ t('guide.video.fallbackBadge') }}
            </span>
            <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <Clock class="h-3 w-3" />
              {{ t('guide.video.durationBadge') }}
            </span>
          </div>

          <!-- Active Chapter Visual Highlight Card -->
          <div class="my-5 rounded-xl border border-slate-200/90 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-gray-950/90">
            <div class="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <span class="rounded bg-indigo-50 px-2 py-0.5 font-mono text-[11px] dark:bg-indigo-950">
                {{ activeChapter.timestampLabel }}
              </span>
              <span>{{ t(activeChapter.titleKey) }}</span>
            </div>
            <p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {{ t(activeChapter.descriptionKey) }}
            </p>
          </div>

          <p class="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            {{ t('guide.video.fallbackNote') }}
          </p>
        </div>

        <!-- Fallback locale notice when video is playing in alternate language -->
        <p
          v-if="videoSource && resolved.isFallbackLocale"
          class="mt-2 text-[11px] text-slate-500 dark:text-slate-400"
        >
          {{ t('guide.video.fallbackLocaleNote') }}
        </p>
      </div>

      <!-- Right: 5 Interactive Chapter Timestamps (Live YouTube postMessage seeking) -->
      <div
        v-if="chaptersVisible"
        :class="variant === 'full' ? 'lg:col-span-5' : 'lg:col-span-6'"
        class="flex flex-col justify-between"
      >
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ t('guide.video.chaptersTitle') }}
          </p>

          <ol class="mt-3 space-y-2">
            <li v-for="(chapter, idx) in GUIDE_CHAPTERS" :key="chapter.id">
              <button
                type="button"
                class="flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-all"
                :class="activeChapterId === chapter.id
                  ? 'border-indigo-300 bg-indigo-50/70 dark:border-indigo-700 dark:bg-indigo-950/40'
                  : 'border-slate-200/80 bg-slate-50/50 hover:border-indigo-200 hover:bg-white dark:border-slate-800 dark:bg-gray-950/50 dark:hover:border-indigo-900'"
                @click="handleChapterClick(chapter)"
              >
                <span
                  class="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold"
                  :class="activeChapterId === chapter.id
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'"
                >
                  {{ idx + 1 }}
                </span>

                <div class="min-w-0 flex-1">
                  <div class="flex items-center justify-between gap-2">
                    <span class="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {{ t(chapter.titleKey) }}
                    </span>
                    <span class="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-600 ring-1 ring-slate-200 dark:bg-gray-900 dark:text-indigo-400 dark:ring-slate-700">
                      {{ chapter.timestampLabel }}
                    </span>
                  </div>
                  <p class="mt-0.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">
                    {{ t(chapter.descriptionKey) }}
                  </p>
                </div>
              </button>
            </li>
          </ol>
        </div>

        <div class="mt-4 flex items-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <CheckCircle2 class="h-3.5 w-3.5 shrink-0" />
          <span>{{ t('guide.video.privacyNote') }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
