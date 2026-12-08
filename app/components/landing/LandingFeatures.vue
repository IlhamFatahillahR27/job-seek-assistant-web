<script setup lang="ts">
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  MailCheck,
  Paperclip,
  ScanSearch,
  ShieldCheck,
  Sparkles,
} from 'lucide-vue-next'

const { t } = useI18n()

const miniHeatLevels = [0, 1, 2, 3, 1, 4, 2, 3, 1, 2, 4, 3, 2, 1, 3, 4]
const pipelineStages = ['Applied', 'Screening', 'Interview', 'Offer']

const heatTone = (lvl: number) => {
  if (lvl === 4) return 'bg-emerald-500'
  if (lvl === 3) return 'bg-indigo-600'
  if (lvl === 2) return 'bg-indigo-400'
  if (lvl === 1) return 'bg-indigo-200 dark:bg-indigo-900/70'
  return 'bg-slate-200 dark:bg-slate-800'
}
</script>

<template>
  <section id="features" class="py-18 sm:py-22">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="max-w-2xl">
        <p class="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          {{ t('landing.features.eyebrow') }}
        </p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {{ t('landing.features.title') }}
        </h2>
        <p class="mt-2.5 text-base text-slate-600 dark:text-slate-300">
          {{ t('landing.features.subtitle') }}
        </p>
      </div>

      <!-- Asymmetric 12-Column Bento Grid -->
      <div class="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <!-- Bento 1 (Large 7 cols): AI Match Anti-Halusinasi -->
        <article class="group relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-white p-6 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md dark:border-indigo-900/60 dark:from-indigo-950/35 dark:via-gray-900 dark:to-gray-900 lg:col-span-7 sm:p-7">
          <div class="flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
            <div class="max-w-md">
              <span class="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
                <Sparkles class="h-5 w-5" />
              </span>
              <h3 class="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
                {{ t('landing.features.items.aiMatch.title') }}
              </h3>
              <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {{ t('landing.features.items.aiMatch.description') }}
              </p>
            </div>

            <!-- Inline visual micro-card -->
            <div class="shrink-0 rounded-2xl border border-indigo-200/70 bg-white/95 p-3.5 shadow-sm dark:border-slate-800 dark:bg-gray-950/90 sm:w-44">
              <div class="flex items-center justify-between text-xs font-bold">
                <span class="text-slate-500">{{ t('landing.features.badges.score') }}</span>
                <span class="text-emerald-600 dark:text-emerald-400">88% High</span>
              </div>
              <div class="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div class="h-full w-[88%] rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500" />
              </div>
              <p class="mt-2.5 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 class="h-3.5 w-3.5" />
                {{ t('landing.features.badges.cvGrounded') }}
              </p>
            </div>
          </div>
        </article>

        <!-- Bento 2 (5 cols): Multi-Tone Email & Direct Gmail -->
        <article class="group rounded-3xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-white to-white p-6 shadow-xs transition-all hover:border-emerald-300 hover:shadow-md dark:border-emerald-900/50 dark:from-emerald-950/25 dark:via-gray-900 dark:to-gray-900 lg:col-span-5 sm:p-7">
          <div class="flex items-center justify-between">
            <span class="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20">
              <MailCheck class="h-5 w-5" />
            </span>
            <span class="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Paperclip class="h-3 w-3" />
              CV.pdf
            </span>
          </div>
          <h3 class="mt-4 text-lg font-extrabold text-slate-900 dark:text-white">
            {{ t('landing.features.items.emailGmail.title') }}
          </h3>
          <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {{ t('landing.features.items.emailGmail.description') }}
          </p>
          <div class="mt-4 flex flex-wrap gap-1.5">
            <span class="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">Formal</span>
            <span class="rounded-lg bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">Impact</span>
            <span class="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">Concise</span>
          </div>
        </article>

        <!-- Bento 3 (4 cols): Google Drive CV Memory -->
        <article class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-sky-300 hover:shadow-md dark:border-slate-800 dark:bg-gray-900/80 lg:col-span-4">
          <div class="flex items-center justify-between">
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
              <FileText class="h-5 w-5" />
            </span>
            <div class="flex gap-1.5 text-[10px] font-bold">
              <span class="rounded-md bg-sky-50 px-2 py-0.5 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">PDF</span>
              <span class="rounded-md bg-indigo-50 px-2 py-0.5 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">Docs</span>
            </div>
          </div>
          <h3 class="mt-4 text-base font-bold text-slate-900 dark:text-white">
            {{ t('landing.features.items.cvMemory.title') }}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {{ t('landing.features.items.cvMemory.description') }}
          </p>
        </article>

        <!-- Bento 4 (4 cols — High-Contrast Dark Card): Multi-Portal & Instagram Vision -->
        <article class="rounded-3xl border border-slate-800 bg-slate-900 p-6 text-white shadow-md transition-transform hover:-translate-y-0.5 dark:border-indigo-800/60 dark:bg-indigo-950/60 lg:col-span-4">
          <div class="flex items-center justify-between">
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/20 text-amber-300">
              <ScanSearch class="h-5 w-5" />
            </span>
            <span class="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-amber-300">
              Multimodal Vision
            </span>
          </div>
          <h3 class="mt-4 text-base font-bold text-white">
            {{ t('landing.features.items.scraper.title') }}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-slate-300">
            {{ t('landing.features.items.scraper.description') }}
          </p>
        </article>

        <!-- Bento 5 (4 cols): 100% Privacy-First -->
        <article class="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs transition-all hover:border-emerald-300 hover:shadow-md dark:border-slate-800 dark:bg-gray-900/80 lg:col-span-4">
          <div class="flex items-center justify-between">
            <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400">
              <ShieldCheck class="h-5 w-5" />
            </span>
            <span class="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              appDataFolder
            </span>
          </div>
          <h3 class="mt-4 text-base font-bold text-slate-900 dark:text-white">
            {{ t('landing.features.items.privacy.title') }}
          </h3>
          <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {{ t('landing.features.items.privacy.description') }}
          </p>
        </article>

        <!-- Bento 6 (Full-Width 12 cols Spotlight): 1-Year Heatmap & Pipeline -->
        <article class="rounded-3xl border border-slate-200 bg-gradient-to-r from-white via-indigo-50/40 to-emerald-50/50 p-6 shadow-xs transition-all hover:border-indigo-300 hover:shadow-md dark:border-slate-800 dark:from-gray-900 dark:via-indigo-950/25 dark:to-emerald-950/20 lg:col-span-12 sm:p-7">
          <div class="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div class="max-w-xl">
              <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400">
                <CalendarDays class="h-5 w-5" />
              </span>
              <h3 class="mt-3 text-lg font-extrabold text-slate-900 dark:text-white">
                {{ t('landing.features.items.heatmap.title') }}
              </h3>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {{ t('landing.features.items.heatmap.description') }}
              </p>
            </div>

            <!-- Visual Heatmap + Pipeline Flow -->
            <div class="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-xs dark:border-slate-800 dark:bg-gray-950/85">
              <div class="flex flex-wrap items-center gap-1.5">
                <template v-for="(stage, idx) in pipelineStages" :key="stage">
                  <span
                    class="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                    :class="idx === 3
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : idx === 2
                        ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'"
                  >
                    {{ stage }}
                  </span>
                  <ArrowRight v-if="idx < pipelineStages.length - 1" class="h-3 w-3 text-slate-400" />
                </template>
              </div>
              <div class="grid grid-cols-16 gap-1">
                <span
                  v-for="(lvl, i) in miniHeatLevels"
                  :key="i"
                  class="h-3.5 w-3.5 rounded-[3px]"
                  :class="heatTone(lvl)"
                />
              </div>
            </div>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>
