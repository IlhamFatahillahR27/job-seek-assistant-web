<script setup lang="ts">
import {
  CalendarDays,
  Camera,
  CheckCircle2,
  Mail,
  Maximize2,
  Paperclip,
  Sparkles,
  X,
} from 'lucide-vue-next'

type TabId = 'analysis' | 'email' | 'instagram' | 'dashboard'

const { t } = useI18n()

const activeTab = ref<TabId>('analysis')
const isLightboxOpen = ref(false)

const tabs = computed(() => [
  {
    id: 'analysis' as TabId,
    icon: Sparkles,
    label: t('landing.screenshots.tabs.analysis.label'),
    title: t('landing.screenshots.tabs.analysis.title'),
    description: t('landing.screenshots.tabs.analysis.description'),
  },
  {
    id: 'email' as TabId,
    icon: Mail,
    label: t('landing.screenshots.tabs.email.label'),
    title: t('landing.screenshots.tabs.email.title'),
    description: t('landing.screenshots.tabs.email.description'),
  },
  {
    id: 'instagram' as TabId,
    icon: Camera,
    label: t('landing.screenshots.tabs.instagram.label'),
    title: t('landing.screenshots.tabs.instagram.title'),
    description: t('landing.screenshots.tabs.instagram.description'),
  },
  {
    id: 'dashboard' as TabId,
    icon: CalendarDays,
    label: t('landing.screenshots.tabs.dashboard.label'),
    title: t('landing.screenshots.tabs.dashboard.title'),
    description: t('landing.screenshots.tabs.dashboard.description'),
  },
])

const currentTab = computed(() => tabs.value.find(item => item.id === activeTab.value) ?? tabs.value[0]!)

const handleKeydown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && isLightboxOpen.value) {
    isLightboxOpen.value = false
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
  <section id="screenshots" class="py-20 sm:py-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-2xl text-center">
        <p class="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          {{ t('landing.screenshots.eyebrow') }}
        </p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {{ t('landing.screenshots.title') }}
        </h2>
        <p class="mt-4 text-base text-slate-600 dark:text-slate-300">
          {{ t('landing.screenshots.subtitle') }}
        </p>
      </div>

      <!-- Tab Switcher -->
      <div
        role="tablist"
        class="mt-10 flex flex-wrap items-center justify-center gap-2"
      >
        <button
          v-for="tab in tabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          class="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all"
          :class="activeTab === tab.id
            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
            : 'border border-slate-200 bg-white text-slate-700 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:bg-gray-900 dark:text-slate-300 dark:hover:border-indigo-700'"
          @click="activeTab = tab.id"
        >
          <component :is="tab.icon" class="h-4 w-4" />
          <span>{{ tab.label }}</span>
        </button>
      </div>

      <!-- Showcase Frame -->
      <div class="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-gray-900">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-gray-950/70">
          <div class="flex items-center gap-2">
            <span class="h-3 w-3 rounded-full bg-rose-400" />
            <span class="h-3 w-3 rounded-full bg-amber-400" />
            <span class="h-3 w-3 rounded-full bg-emerald-400" />
            <span class="ml-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              {{ t('landing.screenshots.placeholderBadge') }}
            </span>
          </div>
          <button
            type="button"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            @click="isLightboxOpen = true"
          >
            <Maximize2 class="h-3.5 w-3.5" />
            <span>{{ t('landing.screenshots.zoomHint') }}</span>
          </button>
        </div>

        <!-- Visual Preview Stage (ready to replace with final HD screenshots in INT-2) -->
        <div
          class="cursor-pointer bg-gradient-to-br from-slate-100 via-indigo-50/40 to-emerald-50/40 p-6 dark:from-gray-950 dark:via-indigo-950/20 dark:to-gray-950 sm:p-10"
          @click="isLightboxOpen = true"
        >
          <!-- Analysis Preview -->
          <div v-if="activeTab === 'analysis'" class="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-12">
            <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900 md:col-span-5">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">CV Match Score</span>
                <span class="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">High</span>
              </div>
              <p class="mt-3 text-4xl font-black text-slate-900 dark:text-white">88%</p>
              <div class="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div class="h-full w-[88%] rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500" />
              </div>
              <p class="mt-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Strong alignment in Vue 3, TypeScript, and modern frontend architecture backed by direct CV evidence.
              </p>
            </div>
            <div class="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900 md:col-span-7">
              <p class="text-xs font-bold uppercase tracking-wide text-emerald-600 dark:text-emerald-400">Matched Skills &amp; Evidence</p>
              <div class="rounded-lg bg-emerald-50/70 p-3 text-xs text-slate-700 dark:bg-emerald-950/30 dark:text-slate-200">
                <strong>Nuxt / Vue 3 + TypeScript</strong> — "Built scalable web applications with strict TypeScript &amp; SSR/SSG"
              </div>
              <div class="rounded-lg bg-amber-50/70 p-3 text-xs text-slate-700 dark:bg-amber-950/30 dark:text-slate-200">
                <strong>Missing (Preferred): GraphQL</strong> — Emphasize REST caching &amp; typed API schema experience during interview.
              </div>
            </div>
          </div>

          <!-- Email Preview -->
          <div v-else-if="activeTab === 'email'" class="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900">
            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div class="flex items-center gap-2 text-xs font-semibold">
                <span class="rounded-md bg-indigo-600 px-2.5 py-1 text-white">Impact Tone</span>
                <span class="rounded-md bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Formal</span>
                <span class="rounded-md bg-slate-100 px-2.5 py-1 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Concise</span>
              </div>
              <span class="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Paperclip class="h-3.5 w-3.5" />
                CV_Frontend_2026.pdf
              </span>
            </div>
            <div class="mt-4 space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <p><strong class="text-slate-900 dark:text-white">To:</strong> hiring@company.example</p>
              <p><strong class="text-slate-900 dark:text-white">Subject:</strong> Application for Senior Frontend Engineer — Portfolio &amp; CV</p>
              <p class="rounded-lg bg-slate-50 p-3 leading-relaxed dark:bg-gray-950">
                Dear Hiring Team, I am excited to apply for the Senior Frontend Engineer role. Based on your requirements in Vue/Nuxt and performance engineering...
              </p>
            </div>
            <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 class="h-4 w-4" />
                Auto-log as Applied to Dashboard after Gmail send
              </span>
              <span class="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white">Send via Gmail</span>
            </div>
          </div>

          <!-- Instagram Vision Preview -->
          <div v-else-if="activeTab === 'instagram'" class="mx-auto grid max-w-4xl grid-cols-1 gap-4 md:grid-cols-12">
            <div class="flex flex-col items-center justify-center rounded-xl border border-dashed border-indigo-300 bg-indigo-50/70 p-6 text-center dark:border-indigo-800 dark:bg-indigo-950/30 md:col-span-5">
              <Camera class="h-10 w-10 text-indigo-600 dark:text-indigo-400" />
              <p class="mt-3 text-sm font-bold text-slate-900 dark:text-white">WE ARE HIRING</p>
              <p class="mt-1 text-xs text-slate-600 dark:text-slate-300">UI/UX &amp; Frontend Developer • Apply: hr@studio.id</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900 md:col-span-7">
              <span class="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Gemini Multimodal Vision Extracted
              </span>
              <dl class="mt-3 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <dt class="text-slate-400">Role</dt>
                  <dd class="font-semibold text-slate-900 dark:text-white">Frontend Developer</dd>
                </div>
                <div>
                  <dt class="text-slate-400">Recruiter Email</dt>
                  <dd class="font-semibold text-indigo-600 dark:text-indigo-400">hr@studio.id</dd>
                </div>
                <div>
                  <dt class="text-slate-400">Workplace</dt>
                  <dd class="font-semibold text-slate-900 dark:text-white">Hybrid — Bandung</dd>
                </div>
                <div>
                  <dt class="text-slate-400">Platform</dt>
                  <dd class="font-semibold text-slate-900 dark:text-white">Instagram Flyer</dd>
                </div>
              </dl>
            </div>
          </div>

          <!-- Dashboard Heatmap Preview -->
          <div v-else class="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-gray-900">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div class="rounded-lg bg-slate-50 p-3 dark:bg-gray-950">
                <p class="text-[11px] text-slate-500">Total Applied</p>
                <p class="mt-1 text-xl font-extrabold text-slate-900 dark:text-white">48</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3 dark:bg-gray-950">
                <p class="text-[11px] text-slate-500">Current Streak</p>
                <p class="mt-1 text-xl font-extrabold text-amber-600 dark:text-amber-400">12d</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3 dark:bg-gray-950">
                <p class="text-[11px] text-slate-500">Avg AI Score</p>
                <p class="mt-1 text-xl font-extrabold text-indigo-600 dark:text-indigo-400">84%</p>
              </div>
              <div class="rounded-lg bg-slate-50 p-3 dark:bg-gray-950">
                <p class="text-[11px] text-slate-500">Active Interviews</p>
                <p class="mt-1 text-xl font-extrabold text-emerald-600 dark:text-emerald-400">6</p>
              </div>
            </div>
            <div class="mt-4 grid grid-cols-12 gap-1.5 sm:grid-cols-24">
              <span
                v-for="n in 48"
                :key="n"
                class="aspect-square rounded-[3px]"
                :class="n % 7 === 0 ? 'bg-emerald-500' : n % 5 === 0 ? 'bg-indigo-600' : n % 3 === 0 ? 'bg-indigo-300 dark:bg-indigo-800' : 'bg-slate-200 dark:bg-slate-800'"
              />
            </div>
          </div>
        </div>

        <!-- Caption Bar -->
        <div class="border-t border-slate-200 px-6 py-5 dark:border-slate-800">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">
            {{ currentTab.title }}
          </h3>
          <p class="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {{ currentTab.description }}
          </p>
        </div>
      </div>
    </div>

    <!-- Lightbox Modal -->
    <Teleport to="body">
      <div
        v-if="isLightboxOpen"
        class="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        :aria-label="currentTab.title"
        @click.self="isLightboxOpen = false"
      >
        <div class="w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-700 bg-white shadow-2xl dark:bg-gray-900">
          <div class="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              {{ currentTab.title }}
            </h3>
            <button
              type="button"
              class="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              :aria-label="t('common.close')"
              @click="isLightboxOpen = false"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
          <div class="p-6">
            <p class="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {{ currentTab.description }}
            </p>
            <div class="mt-5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 p-10 text-center dark:border-indigo-800 dark:bg-indigo-950/25">
              <component :is="currentTab.icon" class="mx-auto h-12 w-12 text-indigo-600 dark:text-indigo-400" />
              <p class="mt-3 text-sm font-semibold text-slate-900 dark:text-white">
                {{ currentTab.label }}
              </p>
              <p class="mt-1 text-xs text-slate-500 dark:text-slate-400">
                {{ t('landing.screenshots.placeholderBadge') }}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </section>
</template>
