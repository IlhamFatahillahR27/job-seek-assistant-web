<script setup lang="ts">
import { BarChart3, Download, PlayCircle, Send, Sparkles } from 'lucide-vue-next'

const { t } = useI18n()
const config = useRuntimeConfig()

const steps = computed(() => [
  {
    number: '01',
    icon: Download,
    iconBg: 'bg-indigo-600 text-white shadow-indigo-600/25',
    offsetClass: 'lg:mt-0',
    title: t('landing.howItWorks.steps.step1.title'),
    description: t('landing.howItWorks.steps.step1.description'),
  },
  {
    number: '02',
    icon: Sparkles,
    iconBg: 'bg-violet-600 text-white shadow-violet-600/25',
    offsetClass: 'lg:mt-6',
    title: t('landing.howItWorks.steps.step2.title'),
    description: t('landing.howItWorks.steps.step2.description'),
  },
  {
    number: '03',
    icon: Send,
    iconBg: 'bg-emerald-600 text-white shadow-emerald-600/25',
    offsetClass: 'lg:mt-0',
    title: t('landing.howItWorks.steps.step3.title'),
    description: t('landing.howItWorks.steps.step3.description'),
  },
  {
    number: '04',
    icon: BarChart3,
    iconBg: 'bg-amber-500 text-white shadow-amber-500/25',
    offsetClass: 'lg:mt-6',
    title: t('landing.howItWorks.steps.step4.title'),
    description: t('landing.howItWorks.steps.step4.description'),
  },
])
</script>

<template>
  <section id="how-it-works" class="border-y border-slate-200/70 bg-slate-50/70 py-18 dark:border-slate-800/80 dark:bg-gray-900/40 sm:py-22">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="mx-auto max-w-xl text-center">
        <p class="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
          {{ t('landing.howItWorks.eyebrow') }}
        </p>
        <h2 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
          {{ t('landing.howItWorks.title') }}
        </h2>
        <p class="mt-2.5 text-base text-slate-600 dark:text-slate-300">
          {{ t('landing.howItWorks.subtitle') }}
        </p>
      </div>

      <!-- Staggered Connected Steps -->
      <div class="relative mt-12">
        <!-- Decorative connector line on desktop -->
        <div
          aria-hidden="true"
          class="pointer-events-none absolute top-14 right-12 left-12 hidden h-0.5 bg-gradient-to-r from-indigo-300 via-emerald-300 to-amber-300 dark:from-indigo-800 dark:via-emerald-800 dark:to-amber-800 lg:block"
        />

        <div class="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div
            v-for="step in steps"
            :key="step.number"
            class="relative rounded-3xl border border-slate-200/90 bg-white p-6 shadow-xs transition-all hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-gray-900"
            :class="step.offsetClass"
          >
            <div class="flex items-center justify-between">
              <span class="inline-flex h-11 w-11 items-center justify-center rounded-2xl shadow-md" :class="step.iconBg">
                <component :is="step.icon" class="h-5 w-5" />
              </span>
              <span class="text-3xl font-black tracking-tighter text-slate-200 dark:text-slate-800">
                {{ step.number }}
              </span>
            </div>
            <h3 class="mt-5 text-base font-bold text-slate-900 dark:text-white">
              {{ step.title }}
            </h3>
            <p class="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {{ step.description }}
            </p>
          </div>
        </div>
      </div>

      <!-- Compact Video Guide Slot Banner (upgraded in Phase 2 WEB-6) -->
      <div class="mx-auto mt-10 flex max-w-3xl items-center gap-3.5 rounded-2xl border border-dashed border-indigo-300/90 bg-indigo-50/50 px-5 py-3.5 dark:border-indigo-800/70 dark:bg-indigo-950/25">
        <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-400">
          <PlayCircle class="h-5 w-5" />
        </span>
        <div class="text-xs sm:text-sm">
          <span class="font-bold text-slate-900 dark:text-white">{{ t('landing.howItWorks.videoNoticeTitle') }}</span>
          <span class="mx-1.5 text-slate-400">•</span>
          <span class="text-slate-600 dark:text-slate-300">{{ t('landing.howItWorks.videoNoticeBody', { version: config.public.extensionVersion }) }}</span>
        </div>
      </div>
    </div>
  </section>
</template>
