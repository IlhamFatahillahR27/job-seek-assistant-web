<script setup lang="ts">
import { ArrowLeft, ExternalLink, Mail, ShieldCheck } from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

useSeoMeta({
  title: () => t('legal.privacy.metaTitle'),
  ogTitle: () => t('legal.privacy.metaTitle'),
  description: () => t('legal.privacy.metaDescription'),
  ogDescription: () => t('legal.privacy.metaDescription'),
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
      <div class="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
        <ShieldCheck class="h-3.5 w-3.5" />
        <span>Zero-External-Database</span>
      </div>
      <h1 class="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
        {{ t('legal.privacy.title') }}
      </h1>
      <p class="mt-2 text-sm text-slate-500 dark:text-slate-400">
        {{ t('legal.lastUpdated') }}
      </p>
      <p class="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('legal.privacy.intro') }}
      </p>
    </header>

    <div class="mt-10 space-y-8 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.overview.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.overview.body') }}
        </p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.scopes.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.scopes.body') }}
        </p>
        <ul class="mt-4 list-disc space-y-2.5 pl-5">
          <li>{{ t('legal.privacy.sections.scopes.items.email') }}</li>
          <li>{{ t('legal.privacy.sections.scopes.items.profile') }}</li>
          <li>{{ t('legal.privacy.sections.scopes.items.appdata') }}</li>
        </ul>
        <div class="mt-4 rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-sm text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
          {{ t('legal.privacy.sections.scopes.extensionNote') }}
        </div>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.storage.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.storage.body') }}
        </p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.aiKey.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.aiKey.body') }}
        </p>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.limitedUse.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.limitedUse.body') }}
        </p>
        <div class="mt-4">
          <a
            href="https://developers.google.com/terms/api-services-user-data-policy"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:border-indigo-400 hover:bg-indigo-100/70 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
          >
            <span>{{ t('legal.privacy.sections.limitedUse.policyLinkLabel') }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </div>
      </section>

      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.control.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.control.body') }}
        </p>
        <div class="mt-4 flex flex-wrap gap-3">
          <a
            v-if="config.public.supportEmail"
            :href="`mailto:${config.public.supportEmail}`"
            class="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/60 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:border-indigo-400 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-300"
          >
            <Mail class="h-3.5 w-3.5" />
            <span>{{ config.public.supportEmail }}</span>
          </a>
          <a
            href="https://myaccount.google.com/permissions"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
          >
            <span>myaccount.google.com/permissions</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
          <a
            :href="config.public.githubRepoUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
          >
            <span>{{ t('common.viewGithub') }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </div>
      </section>
    </div>
  </article>
</template>
