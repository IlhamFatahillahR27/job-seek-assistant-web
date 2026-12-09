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

const storageItems = computed(() => [
  {
    key: 'extensionLocal',
    label: t('legal.privacy.sections.storage.items.extensionLocal.label'),
    body: t('legal.privacy.sections.storage.items.extensionLocal.body'),
  },
  {
    key: 'extensionSession',
    label: t('legal.privacy.sections.storage.items.extensionSession.label'),
    body: t('legal.privacy.sections.storage.items.extensionSession.body'),
  },
  {
    key: 'webStorage',
    label: t('legal.privacy.sections.storage.items.webStorage.label'),
    body: t('legal.privacy.sections.storage.items.webStorage.body'),
  },
  {
    key: 'zeroDb',
    label: t('legal.privacy.sections.storage.items.zeroDb.label'),
    body: t('legal.privacy.sections.storage.items.zeroDb.body'),
  },
])

const permissionItems = computed(() => [
  {
    key: 'sidePanel',
    label: t('legal.privacy.sections.permissions.items.sidePanel.label'),
    body: t('legal.privacy.sections.permissions.items.sidePanel.body'),
  },
  {
    key: 'storage',
    label: t('legal.privacy.sections.permissions.items.storage.label'),
    body: t('legal.privacy.sections.permissions.items.storage.body'),
  },
  {
    key: 'activeTab',
    label: t('legal.privacy.sections.permissions.items.activeTab.label'),
    body: t('legal.privacy.sections.permissions.items.activeTab.body'),
  },
  {
    key: 'scripting',
    label: t('legal.privacy.sections.permissions.items.scripting.label'),
    body: t('legal.privacy.sections.permissions.items.scripting.body'),
  },
  {
    key: 'identity',
    label: t('legal.privacy.sections.permissions.items.identity.label'),
    body: t('legal.privacy.sections.permissions.items.identity.body'),
  },
  {
    key: 'scopedScripts',
    label: t('legal.privacy.sections.permissions.items.scopedScripts.label'),
    body: t('legal.privacy.sections.permissions.items.scopedScripts.body'),
  },
  {
    key: 'optionalHosts',
    label: t('legal.privacy.sections.permissions.items.optionalHosts.label'),
    body: t('legal.privacy.sections.permissions.items.optionalHosts.body'),
  },
  {
    key: 'hostPermissions',
    label: t('legal.privacy.sections.permissions.items.hostPermissions.label'),
    body: t('legal.privacy.sections.permissions.items.hostPermissions.body'),
  },
])

const controlItems = computed(() => [
  t('legal.privacy.sections.control.items.extensionReset'),
  t('legal.privacy.sections.control.items.optionalHosts'),
  t('legal.privacy.sections.control.items.dashboardControl'),
  t('legal.privacy.sections.control.items.googleRevoke'),
])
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
        {{ t('legal.privacy.lastUpdated') }}
      </p>
      <p class="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300">
        {{ t('legal.privacy.intro') }}
      </p>
    </header>

    <div class="mt-10 space-y-10 text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-base">
      <!-- 1. Overview -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.overview.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.overview.body') }}
        </p>
      </section>

      <!-- 2. Local Storage & Ephemeral Session Storage -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.storage.title') }}
        </h2>
        <ul class="mt-4 list-disc space-y-3 pl-5">
          <li v-for="item in storageItems" :key="item.key">
            <strong class="font-semibold text-slate-900 dark:text-white">{{ item.label }}:</strong>
            {{ item.body }}
          </li>
        </ul>
      </section>

      <!-- 3. External Services, APIs & Google OAuth Scopes -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.externalServices.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.externalServices.body') }}
        </p>

        <!-- Web Dashboard OAuth Scopes -->
        <div class="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/50">
          <h3 class="text-base font-bold text-slate-900 dark:text-white">
            {{ t('legal.privacy.sections.externalServices.webScopesTitle') }}
          </h3>
          <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
            {{ t('legal.privacy.sections.externalServices.webScopesBody') }}
          </p>
          <ul class="mt-3 list-disc space-y-2 pl-5 text-sm">
            <li>{{ t('legal.privacy.sections.externalServices.webScopes.email') }}</li>
            <li>{{ t('legal.privacy.sections.externalServices.webScopes.profile') }}</li>
            <li>{{ t('legal.privacy.sections.externalServices.webScopes.appdata') }}</li>
          </ul>
          <div class="mt-4 rounded-lg border border-indigo-200 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-indigo-950 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 sm:text-sm">
            {{ t('legal.privacy.sections.externalServices.extensionNote') }}
          </div>
        </div>

        <!-- Browser Extension External APIs -->
        <h3 class="mt-6 text-base font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.externalServices.extensionApisTitle') }}
        </h3>
        <div class="mt-3 space-y-4">
          <div class="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h4 class="font-semibold text-slate-900 dark:text-white">
              {{ t('legal.privacy.sections.externalServices.apis.gemini.title') }}
            </h4>
            <ul class="mt-2 list-disc space-y-2 pl-5 text-sm">
              <li>{{ t('legal.privacy.sections.externalServices.apis.gemini.points.text') }}</li>
              <li>{{ t('legal.privacy.sections.externalServices.apis.gemini.points.vision') }}</li>
              <li>{{ t('legal.privacy.sections.externalServices.apis.gemini.points.keyHeader') }}</li>
            </ul>
          </div>

          <div class="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h4 class="font-semibold text-slate-900 dark:text-white">
              {{ t('legal.privacy.sections.externalServices.apis.drive.title') }}
            </h4>
            <ul class="mt-2 list-disc space-y-2 pl-5 text-sm">
              <li>{{ t('legal.privacy.sections.externalServices.apis.drive.points.readonly') }}</li>
              <li>{{ t('legal.privacy.sections.externalServices.apis.drive.points.appdata') }}</li>
            </ul>
          </div>

          <div class="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h4 class="font-semibold text-slate-900 dark:text-white">
              {{ t('legal.privacy.sections.externalServices.apis.gmail.title') }}
            </h4>
            <p class="mt-2 text-sm">
              {{ t('legal.privacy.sections.externalServices.apis.gmail.body') }}
            </p>
          </div>

          <div class="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
            <h4 class="font-semibold text-slate-900 dark:text-white">
              {{ t('legal.privacy.sections.externalServices.apis.revocation.title') }}
            </h4>
            <p class="mt-2 text-sm">
              {{ t('legal.privacy.sections.externalServices.apis.revocation.body') }}
            </p>
          </div>
        </div>
      </section>

      <!-- 4. Permissions & Host Justification -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.permissions.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.permissions.body') }}
        </p>
        <ul class="mt-4 list-disc space-y-2.5 pl-5">
          <li v-for="item in permissionItems" :key="item.key">
            <strong class="font-semibold text-slate-900 dark:text-white">{{ item.label }}:</strong>
            {{ item.body }}
          </li>
        </ul>
      </section>

      <!-- 5. No Remote Code Execution -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.noRemoteCode.title') }}
        </h2>
        <p class="mt-3">
          {{ t('legal.privacy.sections.noRemoteCode.body') }}
        </p>
      </section>

      <!-- 6. Google API Services User Data Policy Compliance -->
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

      <!-- 7. User Choices, Data Control & Contact -->
      <section>
        <h2 class="text-xl font-bold text-slate-900 dark:text-white">
          {{ t('legal.privacy.sections.control.title') }}
        </h2>
        <ul class="mt-4 list-disc space-y-2.5 pl-5">
          <li v-for="(item, idx) in controlItems" :key="idx">
            {{ item }}
          </li>
        </ul>
        <p class="mt-4">
          {{ t('legal.privacy.sections.control.contactBody') }}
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
