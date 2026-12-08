<script setup lang="ts">
import {
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  ShieldCheck,
  Sparkles,
} from 'lucide-vue-next'

definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
})

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

useSeoMeta({
  title: () => t('guide.page.metaTitle'),
  robots: 'noindex, nofollow',
})

const tips = computed(() => [
  {
    key: 'noAi',
    icon: CheckCircle2,
    tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-400',
    title: t('guide.page.tips.noAiTitle'),
    body: t('guide.page.tips.noAiBody'),
  },
  {
    key: 'gmailAuto',
    icon: MailCheck,
    tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-400',
    title: t('guide.page.tips.gmailAutoTitle'),
    body: t('guide.page.tips.gmailAutoBody'),
  },
  {
    key: 'sameAccount',
    icon: ShieldCheck,
    tone: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400',
    title: t('guide.page.tips.sameAccountTitle'),
    body: t('guide.page.tips.sameAccountBody'),
  },
])
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
      <h1 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
        {{ t('guide.page.title') }}
      </h1>
      <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {{ t('guide.page.subtitle', { version: config.public.extensionVersion }) }}
      </p>
    </div>

    <!-- Interactive Video & Chapter Walkthrough -->
    <ExtensionGuideVideo variant="full" :show-install-cta="true" />

    <!-- 3 Practical Tips -->
    <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
      <article
        v-for="tip in tips"
        :key="tip.key"
        class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900"
      >
        <span class="inline-flex h-10 w-10 items-center justify-center rounded-xl" :class="tip.tone">
          <component :is="tip.icon" class="h-5 w-5" />
        </span>
        <h2 class="mt-3.5 text-sm font-bold text-slate-900 dark:text-white">
          {{ tip.title }}
        </h2>
        <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          {{ tip.body }}
        </p>
      </article>
    </div>

    <!-- Back to Dashboard CTA -->
    <div class="flex flex-col justify-between gap-4 rounded-2xl border border-indigo-200/80 bg-indigo-50/70 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/30 sm:flex-row sm:items-center sm:p-6">
      <div class="flex items-start gap-3">
        <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
          <Sparkles class="h-5 w-5" />
        </span>
        <div>
          <h2 class="text-sm font-extrabold text-slate-900 dark:text-white">
            {{ t('guide.page.readyTitle') }}
          </h2>
          <p class="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
            {{ t('guide.page.readyBody') }}
          </p>
        </div>
      </div>

      <NuxtLink
        :to="localePath('/dashboard')"
        class="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-700"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>{{ t('dashboard.detail.backToDashboard') }}</span>
      </NuxtLink>
    </div>
  </div>
</template>
