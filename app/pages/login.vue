<script setup lang="ts">
import {
  AlertCircle,
  ArrowLeft,
  Award,
  Bot,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  CloudCheck,
  FileText,
  Flame,
  Globe,
  Loader2,
  Lock,
  MailCheck,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-vue-next'

import { sanitizeRedirectPath } from '~/utils/authRedirect'

definePageMeta({
  layout: false,
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const route = useRoute()
const router = useRouter()
const { isDark, toggleTheme } = useTheme()
const authStore = useAuthStore()

useSeoMeta({
  title: () => t('auth.login.metaTitle'),
  robots: 'noindex, nofollow',
})

const isScopesOpen = ref(false)

const otherLocale = computed(() => (locale.value === 'id' ? 'en' : 'id'))

const redirectTarget = computed(() => {
  const origin = import.meta.client ? window.location.origin : 'https://app.local'
  return sanitizeRedirectPath(route.query.redirect, localePath('/dashboard'), origin)
})

const errorText = computed(() => {
  switch (authStore.errorCode) {
    case 'popup_closed':
      return t('auth.errors.popupClosed')
    case 'access_denied':
      return t('auth.errors.accessDenied')
    case 'script_failed':
      return t('auth.errors.scriptFailed')
    case 'missing_client_id':
      return t('auth.errors.missingClientId')
    case 'generic':
      return t('auth.errors.generic')
    default:
      return null
  }
})

// Visual heatmap levels for Desktop & Tablet device screens
const desktopHeatmap = [
  0, 1, 2, 1, 0, 3, 2, 1, 4, 2, 1, 3, 2, 4, 2, 1,
  1, 0, 2, 3, 2, 1, 0, 2, 3, 4, 2, 1, 3, 2, 1, 3,
  2, 1, 0, 2, 4, 3, 1, 2, 1, 3, 4, 2, 3, 4, 2, 4,
]

const tabletHeatmap = [
  1, 2, 0, 3, 2, 4, 1, 2,
  0, 2, 3, 1, 4, 2, 3, 2,
  2, 1, 3, 4, 2, 1, 3, 4,
]

const heatCellClass = (level: number) => {
  switch (level) {
    case 1:
      return 'bg-indigo-300/80 dark:bg-indigo-900'
    case 2:
      return 'bg-indigo-500/85 dark:bg-indigo-700'
    case 3:
      return 'bg-indigo-600 dark:bg-indigo-500'
    case 4:
      return 'bg-emerald-500 dark:bg-emerald-400'
    default:
      return 'bg-slate-200 dark:bg-slate-800'
  }
}

onMounted(async () => {
  authStore.restoreSession()
  if (authStore.isAuthenticated) {
    await router.replace(redirectTarget.value)
  }
})

const handleGoogleSignIn = async () => {
  const ok = await authStore.signInWithGoogle()
  if (ok) {
    await router.replace(redirectTarget.value)
  }
}
</script>

<template>
  <div class="relative grid min-h-screen grid-cols-1 bg-white text-slate-900 dark:bg-gray-950 dark:text-slate-100 lg:grid-cols-12">
    <!-- Left Visual Showcase Panel (Desktop) — Multi-Device Dashboard Frames -->
    <aside class="relative hidden overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-700 to-slate-900 p-8 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:p-12">
      <!-- Ambient Background Glow, Subtle Dot Pattern & Watermark Ornaments -->
      <div
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.16)_1px,transparent_1px)] [background-size:24px_24px] opacity-30"
      />
      <div aria-hidden="true" class="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-emerald-400/20 blur-3xl" />
      <div aria-hidden="true" class="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-400/25 blur-3xl" />

      <!-- Ultra-subtle Corner Watermark Silhouettes -->
      <Search
        aria-hidden="true"
        class="pointer-events-none absolute top-16 -left-10 h-44 w-44 -rotate-12 text-white/[0.05]"
        :stroke-width="1.25"
      />
      <Sparkles
        aria-hidden="true"
        class="pointer-events-none absolute right-2 bottom-12 h-40 w-40 rotate-12 text-white/[0.05]"
        :stroke-width="1.25"
      />

      <!-- Brand Top-Left -->
      <div class="relative z-10 flex items-center justify-between">
        <NuxtLink
          :to="localePath('/')"
          class="group inline-flex items-center gap-2.5 focus:outline-none"
        >
          <span class="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white ring-1 ring-white/25 backdrop-blur-xs transition-transform group-hover:scale-105">
            <Briefcase class="h-4.5 w-4.5" />
            <CheckCircle2 class="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-indigo-700 text-emerald-400" />
          </span>
          <span class="text-base font-bold tracking-tight text-white">
            {{ t('brand.name') }}
          </span>
        </NuxtLink>

        <span class="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-emerald-300 ring-1 ring-white/15 backdrop-blur-xs">
          <ShieldCheck class="h-3.5 w-3.5" />
          <span>{{ t('auth.login.showcaseBadge') }}</span>
        </span>
      </div>

      <!-- Centerpiece: Multi-Device Dashboard Frames (Desktop, Laptop, Tablet, Phone) -->
      <div class="relative z-10 mx-auto my-4 w-full max-w-xl">
        <h2 class="mb-6 text-center text-2xl font-extrabold tracking-tight text-white xl:text-3xl xl:leading-tight">
          {{ t('auth.login.showcaseHeadline') }}
        </h2>

        <!-- Layered 4-Device Stage with Floating Product Ornaments -->
        <div class="relative mx-auto h-[355px] w-full max-w-[560px] xl:h-[385px]">
          <!-- Subtle Dashed Concentric Orbit Rings behind devices -->
          <svg
            aria-hidden="true"
            viewBox="0 0 560 380"
            fill="none"
            class="pointer-events-none absolute inset-0 h-full w-full text-white/15"
          >
            <circle cx="280" cy="185" r="165" stroke="currentColor" stroke-width="1" stroke-dasharray="5 7" />
            <circle cx="280" cy="185" r="225" stroke="currentColor" stroke-width="1" stroke-dasharray="3 9" opacity="0.55" />
          </svg>

          <!-- Floating Ornament 1 (Top-Left): Magnifying Glass / Job Discovery -->
          <div
            aria-hidden="true"
            class="jsa-float pointer-events-none absolute -top-3 left-2 z-40 flex items-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 shadow-xl backdrop-blur-md"
          >
            <span class="flex h-7 w-7 items-center justify-center rounded-xl bg-sky-400/25 text-sky-200 ring-1 ring-sky-300/40">
              <Search class="h-3.5 w-3.5" />
            </span>
            <div class="leading-tight">
              <p class="text-[10px] font-bold text-white">Smart Scraper</p>
              <p class="text-[8px] text-indigo-200">6+ Job Portals</p>
            </div>
          </div>

          <!-- Floating Ornament 2 (Top-Right): AI Match Sparkle / Bot -->
          <div
            aria-hidden="true"
            class="jsa-float-delayed pointer-events-none absolute -top-4 right-2 z-40 flex items-center gap-2 rounded-2xl border border-white/25 bg-white/15 px-3 py-2 shadow-xl backdrop-blur-md"
          >
            <span class="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/40">
              <Bot class="h-4 w-4" />
            </span>
            <div class="leading-tight">
              <p class="flex items-center gap-1 text-[10px] font-bold text-white">
                <span>Gemini AI</span>
                <Sparkles class="h-2.5 w-2.5 text-amber-300" />
              </p>
              <p class="text-[8px] text-emerald-200">Zero-Hallucination</p>
            </div>
          </div>

          <!-- Floating Ornament 3 (Mid-Left): CV Memory Icon Tile -->
          <div
            aria-hidden="true"
            class="jsa-float-slow pointer-events-none absolute top-24 left-1 z-20 flex h-10 w-10 -rotate-12 items-center justify-center rounded-2xl border border-white/20 bg-white/12 text-amber-200 shadow-lg backdrop-blur-md"
          >
            <FileText class="h-4.5 w-4.5" />
          </div>

          <!-- Floating Ornament 4 (Mid-Right Accent): Gmail Dispatch Icon Tile -->
          <div
            aria-hidden="true"
            class="jsa-float pointer-events-none absolute top-11 right-40 z-10 flex h-9 w-9 rotate-12 items-center justify-center rounded-xl border border-white/20 bg-violet-400/25 text-violet-100 shadow-lg backdrop-blur-md"
          >
            <MailCheck class="h-4 w-4" />
          </div>

          <!-- Floating Ornament 5 (Bottom-Center Accent): Offer / Milestone Badge -->
          <div
            aria-hidden="true"
            class="jsa-float-delayed pointer-events-none absolute bottom-1 left-[265px] z-40 hidden items-center gap-1.5 rounded-full border border-emerald-300/35 bg-emerald-500/25 px-2.5 py-1 text-[9px] font-bold text-emerald-100 shadow-lg backdrop-blur-md xl:inline-flex"
          >
            <Award class="h-3 w-3 text-emerald-300" />
            <span>Pipeline Sync</span>
          </div>

          <!-- 1. DESKTOP MONITOR FRAME (Center Back) -->
          <div class="group absolute top-5 left-1/2 w-[350px] -translate-x-1/2 transition-transform duration-300 hover:-translate-y-1 xl:w-[385px]">
            <!-- Monitor Bezel -->
            <div class="rounded-t-2xl rounded-b-lg border-[6px] border-slate-900 bg-slate-900 shadow-2xl ring-1 ring-white/20">
              <!-- Screen Canvas (ready for future real dashboard screenshot image) -->
              <div class="overflow-hidden rounded-lg bg-slate-50 p-3 text-slate-900 dark:bg-gray-950 dark:text-slate-100">
                <!-- Mini Browser Chrome -->
                <div class="flex items-center justify-between border-b border-slate-200 pb-2 dark:border-slate-800">
                  <div class="flex items-center gap-1">
                    <span class="h-1.5 w-1.5 rounded-full bg-rose-400" />
                    <span class="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    <span class="ml-1.5 text-[9px] font-bold text-slate-500 dark:text-slate-400">Dashboard</span>
                  </div>
                  <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[8px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CloudCheck class="h-2.5 w-2.5" />
                    Synced
                  </span>
                </div>

                <!-- 4 Mini KPI Cards -->
                <div class="mt-2 grid grid-cols-4 gap-1.5">
                  <div class="rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-gray-900">
                    <p class="text-[7px] text-slate-400">Total</p>
                    <p class="text-xs font-extrabold text-indigo-600 dark:text-indigo-400">48</p>
                  </div>
                  <div class="rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-gray-900">
                    <p class="text-[7px] text-slate-400">Streak</p>
                    <p class="text-xs font-extrabold text-amber-600 dark:text-amber-400">12d</p>
                  </div>
                  <div class="rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-gray-900">
                    <p class="text-[7px] text-slate-400">AI Match</p>
                    <p class="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">88%</p>
                  </div>
                  <div class="rounded-md border border-slate-200 bg-white p-1.5 dark:border-slate-800 dark:bg-gray-900">
                    <p class="text-[7px] text-slate-400">Active</p>
                    <p class="text-xs font-extrabold text-violet-600 dark:text-violet-400">6</p>
                  </div>
                </div>

                <!-- Mini 1-Year Heatmap -->
                <div class="mt-2 rounded-md border border-slate-200 bg-white p-2 dark:border-slate-800 dark:bg-gray-900">
                  <div class="grid grid-cols-16 gap-[3px]">
                    <span
                      v-for="(lvl, idx) in desktopHeatmap"
                      :key="`d-${idx}`"
                      class="aspect-square rounded-[2px]"
                      :class="heatCellClass(lvl)"
                    />
                  </div>
                </div>

                <!-- Mini Table Rows -->
                <div class="mt-2 space-y-1">
                  <div class="flex items-center justify-between rounded bg-white px-2 py-1 text-[8px] ring-1 ring-slate-200/80 dark:bg-gray-900 dark:ring-slate-800">
                    <span class="font-bold text-slate-800 dark:text-slate-100">Senior Frontend • Nusantara</span>
                    <span class="rounded-full bg-violet-100 px-1.5 py-0.5 font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">Interview</span>
                  </div>
                  <div class="flex items-center justify-between rounded bg-white px-2 py-1 text-[8px] ring-1 ring-slate-200/80 dark:bg-gray-900 dark:ring-slate-800">
                    <span class="font-bold text-slate-800 dark:text-slate-100">Fullstack Vue • Acme Tech</span>
                    <span class="rounded-full bg-emerald-100 px-1.5 py-0.5 font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">Offer</span>
                  </div>
                </div>
              </div>
              <!-- Monitor Chin -->
              <div class="flex h-3 items-center justify-center bg-slate-900">
                <span class="h-1 w-1 rounded-full bg-slate-600" />
              </div>
            </div>
            <!-- Monitor Stand Neck & Base -->
            <div class="mx-auto h-5 w-14 bg-gradient-to-b from-slate-800 to-slate-700 shadow-inner" />
            <div class="mx-auto h-1.5 w-28 rounded-full bg-slate-700/90 shadow-lg ring-1 ring-white/15" />
          </div>

          <!-- 2. TABLET FRAME (Right Mid) -->
          <div class="absolute top-14 right-0 z-20 w-[160px] transition-transform duration-300 hover:-translate-y-1 xl:w-[175px]">
            <div class="rounded-2xl border-[5px] border-slate-900 bg-slate-900 shadow-2xl ring-1 ring-white/25">
              <div class="overflow-hidden rounded-[10px] bg-white p-2 text-slate-900 dark:bg-gray-900 dark:text-slate-100">
                <!-- Tablet KPI Toggle -->
                <div class="flex items-center justify-between gap-1">
                  <div class="flex gap-0.5 rounded bg-slate-100 p-0.5 text-[7px] font-bold dark:bg-slate-800">
                    <span class="rounded bg-indigo-600 px-1 py-0.5 text-white">1M</span>
                    <span class="px-1 py-0.5 text-slate-500">1Y</span>
                  </div>
                  <span class="inline-flex items-center gap-0.5 text-[7px] font-bold text-amber-600 dark:text-amber-400">
                    <Flame class="h-2.5 w-2.5" />
                    12d
                  </span>
                </div>

                <!-- Tablet Mini Heatmap -->
                <div class="mt-2 rounded bg-slate-50 p-1.5 dark:bg-gray-950">
                  <div class="grid grid-cols-8 gap-0.5">
                    <span
                      v-for="(lvl, idx) in tabletHeatmap"
                      :key="`t-${idx}`"
                      class="aspect-square rounded-[2px]"
                      :class="heatCellClass(lvl)"
                    />
                  </div>
                </div>

                <!-- Tablet Mini Row -->
                <div class="mt-1.5 flex items-center justify-between rounded bg-emerald-50 px-1.5 py-1 text-[7px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <span>Response Rate</span>
                  <span>34%</span>
                </div>
              </div>
            </div>
          </div>

          <!-- 3. LAPTOP FRAME (Bottom Left) -->
          <div class="absolute bottom-2 left-0 z-30 w-[235px] transition-transform duration-300 hover:-translate-y-1 xl:w-[255px]">
            <!-- Laptop Lid -->
            <div class="mx-2 rounded-t-xl border-[5px] border-b-0 border-slate-900 bg-slate-900 shadow-2xl ring-1 ring-white/25">
              <!-- Tiny webcam -->
              <div class="flex justify-center py-0.5">
                <span class="h-1 w-1 rounded-full bg-slate-700" />
              </div>
              <!-- Screen: AI Match Detail Drawer Preview -->
              <div class="overflow-hidden rounded-t-md bg-white p-2.5 text-slate-900 dark:bg-gray-900 dark:text-slate-100">
                <div class="flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <span class="inline-flex items-center gap-0.5 rounded bg-indigo-50 px-1.5 py-0.5 text-[7px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      <Sparkles class="h-2 w-2" />
                      AI Analysis
                    </span>
                    <p class="mt-1 truncate text-[9px] font-extrabold text-slate-900 dark:text-white">
                      Frontend Engineer
                    </p>
                    <p class="truncate text-[7px] text-slate-500">Nusantara • Hybrid</p>
                  </div>
                  <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-[3px] border-emerald-500 bg-emerald-50 text-[9px] font-extrabold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                    88%
                  </div>
                </div>

                <div class="mt-2 space-y-1">
                  <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div class="h-full w-[88%] rounded-full bg-emerald-500" />
                  </div>
                  <div class="flex items-center justify-between text-[7px] text-slate-500 dark:text-slate-400">
                    <span>Matched: Vue 3, TS, Nuxt</span>
                    <span class="font-bold text-emerald-600 dark:text-emerald-400">High</span>
                  </div>
                </div>
              </div>
            </div>
            <!-- Laptop Base / Keyboard Deck -->
            <div class="relative h-2.5 w-full rounded-b-xl bg-gradient-to-b from-slate-300 to-slate-400 shadow-xl dark:from-slate-700 dark:to-slate-800">
              <span class="absolute top-0 left-1/2 h-1 w-10 -translate-x-1/2 rounded-b bg-slate-500/70" />
            </div>
          </div>

          <!-- 4. SMARTPHONE FRAME (Bottom Right Foreground) -->
          <div class="absolute right-6 bottom-0 z-40 w-[96px] transition-transform duration-300 hover:-translate-y-1.5 xl:right-8 xl:w-[104px]">
            <div class="rounded-[20px] border-[4px] border-slate-950 bg-slate-950 p-0.5 shadow-2xl ring-1 ring-white/30">
              <div class="overflow-hidden rounded-[14px] bg-slate-50 p-2 text-slate-900 dark:bg-gray-950 dark:text-slate-100">
                <!-- Dynamic Island Notch -->
                <div class="mx-auto mb-1.5 h-1.5 w-8 rounded-full bg-slate-900 dark:bg-slate-800" />

                <!-- Mobile Header Stat -->
                <div class="rounded-lg bg-indigo-600 p-1.5 text-white">
                  <p class="text-[6px] opacity-80">{{ t('dashboard.kpi.reset.thisMonth') }}</p>
                  <div class="flex items-baseline justify-between">
                    <span class="text-xs font-extrabold">14</span>
                    <span class="text-[7px] font-bold text-emerald-300">+4</span>
                  </div>
                </div>

                <!-- Mobile Cards -->
                <div class="mt-1.5 space-y-1">
                  <div class="rounded-md bg-white p-1.5 ring-1 ring-slate-200/80 dark:bg-gray-900 dark:ring-slate-800">
                    <p class="truncate text-[7px] font-bold">Vue Dev</p>
                    <div class="mt-0.5 flex items-center justify-between text-[6px]">
                      <span class="text-emerald-600 font-bold">91%</span>
                      <span class="rounded bg-violet-100 px-1 text-violet-700 dark:bg-violet-950 dark:text-violet-300">Intv</span>
                    </div>
                  </div>
                  <div class="rounded-md bg-white p-1.5 ring-1 ring-slate-200/80 dark:bg-gray-900 dark:ring-slate-800">
                    <p class="truncate text-[7px] font-bold">UI Eng</p>
                    <div class="mt-0.5 flex items-center justify-between text-[6px]">
                      <span class="text-slate-400">Manual</span>
                      <span class="rounded bg-indigo-100 px-1 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">App</span>
                    </div>
                  </div>
                </div>

                <!-- Home Indicator Bar -->
                <div class="mx-auto mt-2 h-0.5 w-8 rounded-full bg-slate-300 dark:bg-slate-700" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Compact Visual Pillars Footer -->
      <div class="relative z-10 flex flex-wrap items-center justify-center gap-2 text-xs text-indigo-100/90">
        <span class="rounded-full bg-white/10 px-3 py-1 font-medium ring-1 ring-white/15">
          {{ t('auth.login.pillZeroDb') }}
        </span>
        <span class="rounded-full bg-white/10 px-3 py-1 font-medium ring-1 ring-white/15">
          {{ t('auth.login.pillDriveSync') }}
        </span>
        <span class="rounded-full bg-white/10 px-3 py-1 font-medium ring-1 ring-white/15">
          {{ t('auth.login.pillFree') }}
        </span>
      </div>
    </aside>

    <!-- Right Clean Auth Panel -->
    <main class="relative flex min-h-screen flex-col justify-between p-6 sm:p-10 lg:col-span-6">
      <!-- Minimal Floating Top Bar (Back + Locale + Theme) -->
      <div class="flex items-center justify-between gap-3">
        <NuxtLink
          :to="localePath('/')"
          class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
        >
          <ArrowLeft class="h-4 w-4" />
          <span>{{ t('common.backHome') }}</span>
        </NuxtLink>

        <div class="flex items-center gap-2">
          <NuxtLink
            :to="switchLocalePath(otherLocale)"
            class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-700"
            :aria-label="t('nav.language')"
          >
            <Globe class="h-3.5 w-3.5" />
            <span>{{ locale.toUpperCase() }}</span>
          </NuxtLink>

          <button
            type="button"
            class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:text-slate-300 dark:hover:border-indigo-700"
            :aria-label="t('theme.toggle')"
            @click="toggleTheme"
          >
            <Sun v-if="isDark" class="h-4 w-4" />
            <Moon v-else class="h-4 w-4" />
          </button>
        </div>
      </div>

      <!-- Centered Login Card (No Icon Above Title, Clean Typography) -->
      <div class="mx-auto my-auto w-full max-w-sm py-10">
        <div class="text-center">
          <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            {{ t('auth.login.title') }}
          </h1>
          <p class="mt-2.5 text-sm text-slate-500 dark:text-slate-400">
            {{ t('auth.login.subtitle') }}
          </p>
        </div>

        <!-- Missing Client ID Notice (Dev Only) -->
        <div
          v-if="!authStore.hasValidClientId"
          class="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <p class="font-bold">{{ t('auth.login.missingClientIdTitle') }}</p>
          <p class="mt-1">{{ t('auth.login.missingClientIdBody') }}</p>
        </div>

        <!-- Error Alert -->
        <div
          v-if="errorText"
          role="alert"
          class="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
        >
          <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
          <span>{{ errorText }}</span>
        </div>

        <!-- Primary Official Google Sign-In CTA -->
        <div class="mt-8">
          <button
            type="button"
            :disabled="authStore.isLoading || !authStore.hasValidClientId"
            class="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-800 shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:bg-slate-50 hover:shadow-md disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-gray-900 dark:text-white dark:hover:border-indigo-600 dark:hover:bg-slate-800"
            @click="handleGoogleSignIn"
          >
            <Loader2 v-if="authStore.isLoading" class="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
            <svg v-else class="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
              <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
              <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>{{ authStore.isLoading ? t('auth.login.signingIn') : t('auth.login.button') }}</span>
          </button>
        </div>

        <!-- Compact Collapsible Scopes Disclosure -->
        <div class="mt-6">
          <button
            type="button"
            class="mx-auto flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-slate-200"
            :aria-expanded="isScopesOpen"
            @click="isScopesOpen = !isScopesOpen"
          >
            <Lock class="h-3.5 w-3.5 text-emerald-500" />
            <span>{{ t('auth.login.scopesToggle') }}</span>
            <ChevronDown class="h-3.5 w-3.5 transition-transform" :class="{ 'rotate-180': isScopesOpen }" />
          </button>

          <div
            v-if="isScopesOpen"
            class="mt-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-gray-900 dark:text-slate-300"
          >
            <ul class="space-y-2">
              <li class="flex items-start gap-2">
                <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{{ t('auth.login.scopeProfile') }}</span>
              </li>
              <li class="flex items-start gap-2">
                <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{{ t('auth.login.scopeAppData') }}</span>
              </li>
            </ul>
            <p class="mt-2.5 border-t border-slate-200 pt-2 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
              {{ t('auth.login.noSensitiveNote') }}
            </p>
          </div>
        </div>
      </div>

      <!-- Subtle Legal Footer Line -->
      <div class="text-center text-xs text-slate-400 dark:text-slate-500">
        <span>{{ t('auth.login.consentPrefix') }}</span>
        {{ ' ' }}
        <NuxtLink :to="localePath('/privacy')" class="font-medium text-slate-600 hover:text-indigo-600 hover:underline dark:text-slate-300 dark:hover:text-indigo-400">
          {{ t('footer.links.privacy') }}
        </NuxtLink>
        {{ ' ' }}
        <span>{{ t('auth.login.and') }}</span>
        {{ ' ' }}
        <NuxtLink :to="localePath('/terms')" class="font-medium text-slate-600 hover:text-indigo-600 hover:underline dark:text-slate-300 dark:hover:text-indigo-400">
          {{ t('footer.links.terms') }}
        </NuxtLink>
      </div>
    </main>
  </div>
</template>
