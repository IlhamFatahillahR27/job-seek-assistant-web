<script setup lang="ts">
import { ArrowLeft, FileText } from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

useSeoMeta({
  title: () => t('legal.terms.metaTitle'),
  ogTitle: () => t('legal.terms.metaTitle'),
  description: () => t('legal.terms.metaDescription'),
  ogDescription: () => t('legal.terms.metaDescription'),
  ogImage: () => `${config.public.siteUrl}/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  ogType: 'article',
})
</script>

<template>
  <article class="mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
    <NuxtLink
      :to="localePath('/')"
      class="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
    >
      <ArrowLeft class="h-4 w-4" />
      <span>{{ t('common.backHome') }}</span>
    </NuxtLink>

    <header class="mt-6 border-b border-slate-200 pb-8 dark:border-slate-800">
      <div class="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300">
        <FileText class="h-3.5 w-3.5" />
        <span>Legal</span>
      </div>
      <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
        {{ t('legal.terms.title') }}
      </h1>
      <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {{ t('legal.lastUpdated') }}
      </p>
      <p class="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('legal.terms.intro') }}
      </p>
    </header>

    <div class="mt-10 space-y-8 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.terms.sections.usage.title') }}
        </h2>
        <p class="mt-3">{{ t('legal.terms.sections.usage.body') }}</p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.terms.sections.responsibility.title') }}
        </h2>
        <p class="mt-3">{{ t('legal.terms.sections.responsibility.body') }}</p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.terms.sections.thirdParty.title') }}
        </h2>
        <p class="mt-3">{{ t('legal.terms.sections.thirdParty.body') }}</p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.terms.sections.disclaimer.title') }}
        </h2>
        <p class="mt-3">{{ t('legal.terms.sections.disclaimer.body') }}</p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.terms.sections.changes.title') }}
        </h2>
        <p class="mt-3">{{ t('legal.terms.sections.changes.body') }}</p>
      </section>
    </div>
  </article>
</template>
