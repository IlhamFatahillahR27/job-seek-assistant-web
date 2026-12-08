<script setup lang="ts">
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Film,
  Play,
  PlayCircle,
  Sparkles,
} from 'lucide-vue-next'
import {
  GUIDE_CHAPTERS,
  buildYoutubeEmbedUrl,
  parseVideoSource,
  resolveGuideVideoUrl,
  type GuideChapter,
} from '~/utils/videoGuide'

const props = withDefaults(defineProps<{
  variant?: 'full' | 'compact'
  showInstallCta?: boolean
}>(), {
  variant: 'full',
  showInstallCta: true,
})

const { t, locale } = useI18n()
const config = useRuntimeConfig()

const isPlaying = ref(false)
const activeChapterId = ref<string>(GUIDE_CHAPTERS[0]?.id ?? 'install')
const startAtSeconds = ref(0)
const videoElement = ref<HTMLVideoElement | null>(null)

const resolved = computed(() =>
  resolveGuideVideoUrl(
    locale.value,
    config.public.guideVideoIdUrl,
    config.public.guideVideoEnUrl,
  ),
)

const videoSource = computed(() => parseVideoSource(resolved.value.url))

const youtubeIframeSrc = computed(() => {
  if (!videoSource.value || videoSource.value.kind !== 'youtube') return ''
  return buildYoutubeEmbedUrl(videoSource.value.videoId, startAtSeconds.value, true)
})

const activeChapter = computed<GuideChapter>(() =>
  GUIDE_CHAPTERS.find(c => c.id === activeChapterId.value) ?? GUIDE_CHAPTERS[0]!,
)

watch(() => locale.value, () => {
  isPlaying.value = false
  startAtSeconds.value = 0
})

const handlePlay = (seconds = 0) => {
  if (!videoSource.value) return
  startAtSeconds.value = seconds
  isPlaying.value = true

  if (videoSource.value.kind === 'direct') {
    nextTick(() => {
      if (videoElement.value) {
        videoElement.value.currentTime = seconds
        videoElement.value.play().catch(() => {
          // Autoplay may be blocked by browser policy; native controls remain available
        })
      }
    })
  }
}

const handleChapterClick = (chapter: GuideChapter) => {
  activeChapterId.value = chapter.id
  if (videoSource.value) {
    handlePlay(chapter.seconds)
  }
}
</script>

<template>
  <div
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

    <!-- Main Layout: Player/Visual + Chapters -->
    <div
      class="grid grid-cols-1 gap-6 p-5 sm:p-6"
      :class="variant === 'full' ? 'lg:grid-cols-12' : 'lg:grid-cols-12'"
    >
      <!-- Left: Video Facade / Player OR Graceful Visual Step Preview -->
      <div :class="variant === 'full' ? 'lg:col-span-7' : 'lg:col-span-6'">
        <!-- Case A: Video URL is configured in .env -->
        <div
          v-if="videoSource"
          class="relative aspect-video w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800"
        >
          <!-- Lazy-load Click-to-Play Facade -->
          <button
            v-if="!isPlaying"
            type="button"
            class="group relative flex h-full w-full items-center justify-center focus:outline-none"
            :aria-label="t('guide.video.playButton')"
            @click="handlePlay(activeChapter.seconds)"
          >
            <img
              v-if="videoSource.kind === 'youtube'"
              :src="videoSource.thumbnailUrl"
              :alt="t('guide.video.title')"
              loading="lazy"
              class="h-full w-full object-cover opacity-80 transition-transform duration-300 group-hover:scale-105"
            >
            <div
              v-else
              class="h-full w-full bg-gradient-to-br from-indigo-950 via-slate-900 to-emerald-950"
            />

            <div class="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />

            <span class="relative flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/40 transition-transform duration-200 group-hover:scale-110">
              <Play class="ml-0.5 h-7 w-7 fill-current" />
            </span>

            <div class="absolute right-4 bottom-4 left-4 flex items-center justify-between text-left text-xs text-white">
              <span class="font-semibold">{{ t('guide.video.clickToPlay') }}</span>
              <span class="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-medium backdrop-blur-xs">
                <Clock class="h-3 w-3" />
                {{ t('guide.video.durationBadge') }}
              </span>
            </div>
          </button>

          <!-- Mounted YouTube privacy-enhanced iframe (loaded only after click) -->
          <iframe
            v-else-if="videoSource.kind === 'youtube'"
            :key="youtubeIframeSrc"
            :src="youtubeIframeSrc"
            :title="t('guide.video.title')"
            class="h-full w-full"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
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

        <!-- Case B: Graceful Fallback when video URL is not yet configured in .env -->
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

      <!-- Right: 5 Interactive Chapter Timestamps -->
      <div :class="variant === 'full' ? 'lg:col-span-5' : 'lg:col-span-6'" class="flex flex-col justify-between">
        <div>
          <p class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {{ t('guide.video.chaptersTitle') }}
          </p>

          <ol class="mt-3 space-y-2">
            <li v-for="(chapter, idx) in GUIDE_CHAPTERS" :key="chapter.id">
              <button
                type="button"
                class="flex w-full items-start gap-3 rounded-xl border p-3 text-left transition-all"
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
