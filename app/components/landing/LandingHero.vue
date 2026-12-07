<script setup lang="ts">
import {
  AlertTriangle,
  ArrowDownRight,
  CalendarDays,
  CheckCircle2,
  CloudCheck,
  ExternalLink,
  Flame,
  MailCheck,
  Paperclip,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-vue-next'

type FanCardId = 'heatmap' | 'email' | 'analysis'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

const activeCard = ref<FanCardId | null>(null)
const demoApplied = ref(false)

const highlights = computed(() => [
  {
    key: 'grounded',
    icon: Sparkles,
    iconBg: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400',
    title: t('landing.hero.highlights.groundedTitle'),
    sub: t('landing.hero.highlights.groundedSub'),
  },
  {
    key: 'gmail',
    icon: MailCheck,
    iconBg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/80 dark:text-emerald-400',
    title: t('landing.hero.highlights.gmailTitle'),
    sub: t('landing.hero.highlights.gmailSub'),
  },
  {
    key: 'privacy',
    icon: ShieldCheck,
    iconBg: 'bg-amber-100 text-amber-600 dark:bg-amber-950/80 dark:text-amber-400',
    title: t('landing.hero.highlights.privacyTitle'),
    sub: t('landing.hero.highlights.privacySub'),
  },
])

const fanPills = computed(() => [
  { id: 'heatmap' as FanCardId, label: t('landing.hero.mockup.tabs.heatmap'), icon: CalendarDays },
  { id: 'email' as FanCardId, label: t('landing.hero.mockup.tabs.email'), icon: MailCheck },
  { id: 'analysis' as FanCardId, label: t('landing.hero.mockup.tabs.analysis'), icon: Sparkles },
])

const heroHeatmapLevels = [
  0, 1, 2, 1, 0, 3, 2, 1, 4, 2, 1, 3, 2, 4,
  1, 0, 1, 3, 2, 1, 0, 2, 3, 4, 2, 1, 3, 3,
  2, 1, 0, 2, 4, 3, 1, 2, 1, 3, 4, 2, 1, 2,
  0, 2, 3, 1, 2, 0, 2, 3, 2, 1, 3, 4, 3, 4,
]

const heatCellClass = (level: number) => {
  switch (level) {
    case 1:
      return 'bg-indigo-200 dark:bg-indigo-900/70'
    case 2:
      return 'bg-indigo-400 dark:bg-indigo-700'
    case 3:
      return 'bg-indigo-600 dark:bg-indigo-500'
    case 4:
      return 'bg-emerald-500 dark:bg-emerald-400'
    default:
      return 'bg-slate-200/80 dark:bg-slate-800'
  }
}

const cardTransformClass = (id: FanCardId) => {
  const hovered = activeCard.value

  if (hovered === id) {
    const ringMap: Record<FanCardId, string> = {
      heatmap: 'ring-2 ring-emerald-500/45',
      email: 'ring-2 ring-violet-500/45',
      analysis: 'ring-2 ring-indigo-500/45',
    }
    return `z-40 rotate-0 translate-x-0 translate-y-2 sm:translate-x-2 scale-[1.02] opacity-100 shadow-2xl ${ringMap[id]}`
  }

  if (hovered === null) {
    // Resting quarter-circle fan layout (kipas 1/4 lingkaran)
    if (id === 'heatmap') {
      return 'z-10 -rotate-11 -translate-x-1 -translate-y-6 sm:-translate-x-3 sm:-translate-y-7 opacity-95 shadow-lg'
    }
    if (id === 'email') {
      return 'z-20 -rotate-2 translate-x-2 translate-y-3 sm:translate-x-4 sm:translate-y-3 opacity-98 shadow-xl'
    }
    return 'z-30 rotate-7 translate-x-4 translate-y-12 sm:translate-x-10 sm:translate-y-13 opacity-100 shadow-2xl'
  }

  // Subtle retreat when a sibling card is focused/hovered
  if (id === 'heatmap') {
    return 'z-10 -rotate-14 -translate-x-2 -translate-y-8 sm:-translate-x-5 sm:-translate-y-9 scale-[0.94] opacity-55 shadow-md'
  }
  if (id === 'email') {
    return hovered === 'heatmap'
      ? 'z-20 rotate-5 translate-x-4 translate-y-10 sm:translate-x-8 sm:translate-y-11 scale-[0.95] opacity-60 shadow-md'
      : 'z-20 -rotate-6 translate-x-1 translate-y-1 sm:translate-x-2 sm:translate-y-1 scale-[0.95] opacity-60 shadow-md'
  }
  return 'z-10 rotate-11 translate-x-6 translate-y-16 sm:translate-x-12 sm:translate-y-17 scale-[0.93] opacity-55 shadow-md'
}

const selectCard = (id: FanCardId) => {
  activeCard.value = id
}
</script>

<template>
  <section id="hero" class="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-indigo-50/75 via-white to-white py-14 dark:border-slate-800/80 dark:from-indigo-950/30 dark:via-gray-950 dark:to-gray-950 sm:py-22">
    <!-- Subtle dot grid & ambient glows -->
    <div
      aria-hidden="true"
      class="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] opacity-45 [background-size:24px_24px] [mask-image:radial-gradient(ellipse_75%_65%_at_50%_15%,#000_55%,transparent_100%)] dark:bg-[radial-gradient(#334155_1px,transparent_1px)] dark:opacity-35"
    />
    <div aria-hidden="true" class="pointer-events-none absolute -top-28 right-0 h-96 w-96 rounded-full bg-indigo-500/15 blur-3xl dark:bg-indigo-500/20" />
    <div aria-hidden="true" class="pointer-events-none absolute -bottom-24 left-0 h-80 w-80 rounded-full bg-emerald-500/12 blur-3xl dark:bg-emerald-500/10" />

    <div class="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
      <!-- Left Copy, Focused CTA & Compact Highlights -->
      <div class="lg:col-span-5">
        <div class="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-xs backdrop-blur-xs dark:border-indigo-800/70 dark:bg-indigo-950/70 dark:text-indigo-300">
          <span class="relative flex h-2 w-2">
            <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span class="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
          <span>{{ t('landing.hero.badge') }}</span>
        </div>

        <h1 class="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:leading-[1.1]">
          {{ t('landing.hero.title') }}
          <span class="bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500 bg-clip-text text-transparent dark:from-indigo-400 dark:via-violet-400 dark:to-emerald-400">
            {{ t('landing.hero.titleAccent') }}
          </span>
        </h1>

        <p class="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
          {{ t('landing.hero.subtitle') }}
        </p>

        <!-- Primary Action + Scroll Cue -->
        <div class="mt-7 flex flex-wrap items-center gap-3">
          <a
            :href="config.public.edgeStoreUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700"
          >
            <span>{{ t('landing.hero.ctaPrimary') }}</span>
            <ExternalLink class="h-4 w-4" />
          </a>

          <NuxtLink
            :to="`${localePath('/')}#how-it-works`"
            class="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/80 px-4 text-sm font-semibold text-slate-700 backdrop-blur-xs transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-gray-900/80 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-300"
          >
            <span>{{ t('landing.hero.ctaHowItWorks') }}</span>
            <ArrowDownRight class="h-4 w-4" />
          </NuxtLink>
        </div>

        <p class="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
          <ShieldCheck class="h-3.5 w-3.5 text-emerald-500" />
          <span>{{ t('landing.hero.trustNote', { version: config.public.extensionVersion }) }}</span>
        </p>

        <!-- Compact 3-Pillar Strip -->
        <div class="mt-7 grid grid-cols-3 gap-2.5">
          <div
            v-for="item in highlights"
            :key="item.key"
            class="rounded-xl border border-slate-200/80 bg-white/85 p-3 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-gray-900/75"
          >
            <span class="inline-flex h-7 w-7 items-center justify-center rounded-lg" :class="item.iconBg">
              <component :is="item.icon" class="h-3.5 w-3.5" />
            </span>
            <p class="mt-2 text-xs font-bold leading-tight text-slate-900 dark:text-white">
              {{ item.title }}
            </p>
            <p class="mt-0.5 text-[11px] leading-tight text-slate-500 dark:text-slate-400">
              {{ item.sub }}
            </p>
          </div>
        </div>
      </div>

      <!-- Right Column: Quarter-Circle Fanned Stacked Cards (Kipas 1/4 Lingkaran) -->
      <div class="lg:col-span-7">
        <div
          class="relative mx-auto max-w-xl pt-8 pb-4 sm:px-4"
          @mouseleave="activeCard = null"
        >
          <!-- Decorative Quarter-Circle Arc Guide -->
          <svg
            aria-hidden="true"
            viewBox="0 0 420 420"
            class="pointer-events-none absolute -bottom-2 -left-4 h-[360px] w-[360px] text-indigo-300/60 dark:text-indigo-800/40 sm:h-[420px] sm:w-[420px]"
            fill="none"
          >
            <path
              d="M 20 20 A 380 380 0 0 1 400 400"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-dasharray="6 6"
            />
            <path
              d="M 20 110 A 290 290 0 0 1 310 400"
              stroke="currentColor"
              stroke-width="1"
              stroke-dasharray="4 6"
              opacity="0.6"
            />
          </svg>

          <!-- Stacked Fan Stage -->
          <div class="relative mx-auto h-[355px] w-full max-w-[440px] sm:h-[375px] sm:max-w-[470px]">
            <!-- Card 1 (Back-Left Arc): 1-Year Heatmap -->
            <div
              tabindex="0"
              role="button"
              :aria-label="t('landing.hero.mockup.tabs.heatmap')"
              class="absolute inset-x-0 top-6 origin-bottom-left cursor-pointer rounded-2xl border border-emerald-200/90 bg-white/95 p-4 transition-all duration-300 ease-out focus:outline-none dark:border-emerald-900/70 dark:bg-gray-900/95 sm:p-5"
              :class="cardTransformClass('heatmap')"
              @mouseenter="selectCard('heatmap')"
              @focus="selectCard('heatmap')"
              @click="selectCard('heatmap')"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  <CalendarDays class="h-3.5 w-3.5" />
                  {{ t('landing.hero.mockup.dashboardBadge') }}
                </span>
                <span class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/80 dark:text-amber-300">
                  <Flame class="h-3 w-3" />
                  {{ t('landing.hero.mockup.streakValue') }}
                </span>
              </div>

              <div class="mt-3.5 grid grid-cols-3 gap-2">
                <div class="rounded-xl bg-slate-50 p-2.5 dark:bg-gray-950">
                  <p class="text-[10px] font-medium text-slate-500">{{ t('landing.hero.mockup.totalLabel') }}</p>
                  <p class="mt-0.5 text-lg font-extrabold text-indigo-600 dark:text-indigo-400">{{ t('landing.hero.mockup.totalValue') }}</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-2.5 dark:bg-gray-950">
                  <p class="text-[10px] font-medium text-slate-500">{{ t('landing.hero.mockup.streakLabel') }}</p>
                  <p class="mt-0.5 text-lg font-extrabold text-amber-600 dark:text-amber-400">{{ t('landing.hero.mockup.streakValue') }}</p>
                </div>
                <div class="rounded-xl bg-slate-50 p-2.5 dark:bg-gray-950">
                  <p class="text-[10px] font-medium text-slate-500">{{ t('landing.hero.mockup.interviewLabel') }}</p>
                  <p class="mt-0.5 text-lg font-extrabold text-emerald-600 dark:text-emerald-400">{{ t('landing.hero.mockup.interviewValue') }}</p>
                </div>
              </div>

              <div class="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-gray-950/70">
                <div class="grid grid-cols-14 gap-1">
                  <span
                    v-for="(lvl, idx) in heroHeatmapLevels"
                    :key="idx"
                    class="aspect-square rounded-[3px]"
                    :class="heatCellClass(lvl)"
                  />
                </div>
              </div>

              <div class="mt-3 flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400">
                <span class="inline-flex items-center gap-1.5 font-medium">
                  <CloudCheck class="h-3.5 w-3.5" />
                  {{ t('landing.hero.mockup.syncedText') }}
                </span>
              </div>
            </div>

            <!-- Card 2 (Middle Arc): Gmail Draft & Dispatch -->
            <div
              tabindex="0"
              role="button"
              :aria-label="t('landing.hero.mockup.tabs.email')"
              class="absolute inset-x-0 top-6 origin-bottom-left cursor-pointer rounded-2xl border border-violet-200/90 bg-white/95 p-4 transition-all duration-300 ease-out focus:outline-none dark:border-violet-900/70 dark:bg-gray-900/95 sm:p-5"
              :class="cardTransformClass('email')"
              @mouseenter="selectCard('email')"
              @focus="selectCard('email')"
              @click="selectCard('email')"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-950 dark:text-violet-300">
                  <MailCheck class="h-3.5 w-3.5" />
                  {{ t('landing.hero.mockup.tabs.email') }}
                </span>
                <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                  <Paperclip class="h-3 w-3" />
                  CV_2026.pdf
                </span>
              </div>

              <div class="mt-3 flex items-center gap-1.5">
                <span class="rounded-md bg-violet-600 px-2 py-0.5 text-[10px] font-semibold text-white">Impact</span>
                <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Formal</span>
                <span class="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">Concise</span>
              </div>

              <div class="mt-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-xs dark:border-slate-800 dark:bg-gray-950/70">
                <p class="text-[11px] text-slate-500">
                  <strong class="text-slate-800 dark:text-slate-200">{{ t('landing.hero.mockup.emailTo') }}:</strong>
                  hiring@nusantaratech.example
                </p>
                <p class="mt-1 truncate font-bold text-slate-900 dark:text-white">
                  {{ t('landing.hero.mockup.emailSubject') }}
                </p>
                <p class="mt-2 line-clamp-2 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  {{ t('landing.hero.mockup.emailPreview') }}
                </p>
              </div>

              <div class="mt-3 flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  {{ t('landing.hero.mockup.emailAutoLog') }}
                </span>
                <span class="inline-flex h-7 items-center gap-1.5 rounded-lg bg-violet-600 px-3 text-[11px] font-semibold text-white">
                  <Send class="h-3 w-3" />
                  {{ t('landing.hero.mockup.emailSendBtn') }}
                </span>
              </div>
            </div>

            <!-- Card 3 (Front-Right Arc): AI Match Analysis -->
            <div
              tabindex="0"
              role="button"
              :aria-label="t('landing.hero.mockup.tabs.analysis')"
              class="absolute inset-x-0 top-6 origin-bottom-left cursor-pointer rounded-2xl border border-indigo-200/90 bg-white/95 p-4 transition-all duration-300 ease-out focus:outline-none dark:border-indigo-900/70 dark:bg-gray-900/95 sm:p-5"
              :class="cardTransformClass('analysis')"
              @mouseenter="selectCard('analysis')"
              @focus="selectCard('analysis')"
              @click="selectCard('analysis')"
            >
              <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                  <span class="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    <Sparkles class="h-3 w-3" />
                    {{ t('landing.hero.mockup.tabs.analysis') }}
                  </span>
                  <p class="mt-2 truncate text-sm font-bold text-slate-900 dark:text-white">
                    {{ t('landing.hero.mockup.jobTitle') }}
                  </p>
                  <p class="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {{ t('landing.hero.mockup.company') }}
                  </p>
                </div>

                <!-- Circular SVG Score Gauge -->
                <div class="relative flex h-14 w-14 shrink-0 items-center justify-center">
                  <svg class="h-14 w-14 -rotate-90" viewBox="0 0 36 36" aria-hidden="true">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="currentColor" stroke-width="3" class="text-slate-200 dark:text-slate-800" />
                    <circle
                      cx="18"
                      cy="18"
                      r="15.5"
                      fill="none"
                      stroke="currentColor"
                      stroke-width="3"
                      stroke-linecap="round"
                      stroke-dasharray="97.4"
                      stroke-dashoffset="11.7"
                      class="text-emerald-500"
                    />
                  </svg>
                  <div class="absolute text-center leading-none">
                    <span class="text-xs font-extrabold text-slate-900 dark:text-white">88%</span>
                    <span class="block text-[9px] font-semibold text-emerald-600 dark:text-emerald-400">High</span>
                  </div>
                </div>
              </div>

              <div class="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div class="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-2.5 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                  <p class="flex items-center gap-1 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    <CheckCircle2 class="h-3.5 w-3.5" />
                    {{ t('landing.hero.mockup.matchedTitle') }}
                  </p>
                  <p class="mt-1 text-[11px] leading-snug text-slate-700 dark:text-slate-300">
                    • {{ t('landing.hero.mockup.matched1') }}
                  </p>
                </div>
                <div class="rounded-xl border border-amber-200/80 bg-amber-50/60 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                  <p class="flex items-center gap-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle class="h-3.5 w-3.5" />
                    {{ t('landing.hero.mockup.missingTitle') }}
                  </p>
                  <p class="mt-1 text-[11px] leading-snug text-slate-700 dark:text-slate-300">
                    • {{ t('landing.hero.mockup.missing1') }}
                  </p>
                </div>
              </div>

              <div class="mt-3 flex items-center justify-between gap-2">
                <span class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  <CloudCheck class="h-3.5 w-3.5 text-emerald-500" />
                  {{ t('landing.hero.mockup.extensionBadge') }}
                </span>
                <button
                  type="button"
                  class="inline-flex h-7 items-center gap-1 rounded-lg px-3 text-[11px] font-semibold text-white transition-colors"
                  :class="demoApplied ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700'"
                  @click.stop="demoApplied = !demoApplied"
                >
                  <CheckCircle2 class="h-3.5 w-3.5" />
                  <span>{{ demoApplied ? t('landing.hero.mockup.appliedDone') : t('landing.hero.mockup.appliedButton') }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Interactive Pill Bar + Hover Hint (also works for touch/mobile) -->
          <div class="mt-12 flex flex-col items-center gap-2.5 sm:mt-14">
            <div class="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white/90 p-1 shadow-xs backdrop-blur-xs dark:border-slate-800 dark:bg-gray-900/90">
              <button
                v-for="pill in fanPills"
                :key="pill.id"
                type="button"
                class="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-semibold transition-all"
                :class="(activeCard ?? 'analysis') === pill.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400'"
                @mouseenter="selectCard(pill.id)"
                @click="selectCard(pill.id)"
              >
                <component :is="pill.icon" class="h-3 w-3" />
                <span>{{ pill.label }}</span>
              </button>
            </div>
            <p class="text-[11px] font-medium text-slate-400 dark:text-slate-500">
              {{ t('landing.hero.mockup.fanHint') }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
