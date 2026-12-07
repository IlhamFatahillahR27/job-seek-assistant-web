<script setup lang="ts">
import { Briefcase, CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-gray-900/50">
    <div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div class="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
        <!-- Column 1: Brand -->
        <div class="lg:col-span-1">
          <NuxtLink :to="localePath('/')" class="inline-flex items-center gap-2.5">
            <span class="relative flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Briefcase class="h-4 w-4" />
              <CheckCircle2 class="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white text-emerald-500 dark:bg-gray-900" />
            </span>
            <span class="text-base font-bold text-slate-900 dark:text-white">
              {{ t('brand.name') }}
            </span>
          </NuxtLink>
          <p class="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            {{ t('footer.description') }}
          </p>
          <div class="mt-4 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <ShieldCheck class="h-3.5 w-3.5" />
            <span>{{ t('common.extensionRequired', { version: config.public.extensionVersion }) }}</span>
          </div>
        </div>

        <!-- Column 2: Product -->
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
            {{ t('footer.productTitle') }}
          </h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li>
              <a
                :href="config.public.edgeStoreUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                <span>{{ t('footer.links.edgeStore') }}</span>
                <ExternalLink class="h-3.5 w-3.5" />
              </a>
            </li>
            <li>
              <NuxtLink
                :to="localePath('/dashboard')"
                class="text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.dashboard') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink
                :to="`${localePath('/')}#features`"
                class="text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.features') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink
                :to="`${localePath('/')}#how-it-works`"
                class="text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.howItWorks') }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Column 3: Resources -->
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
            {{ t('footer.resourcesTitle') }}
          </h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li>
              <a
                :href="config.public.githubRepoUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                <span>{{ t('footer.links.github') }}</span>
                <ExternalLink class="h-3.5 w-3.5" />
              </a>
            </li>
            <li>
              <NuxtLink
                :to="`${localePath('/')}#faq`"
                class="text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.faq') }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Column 4: Legal (Required for Google OAuth Verification) -->
        <div>
          <h3 class="text-xs font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
            {{ t('footer.legalTitle') }}
          </h3>
          <ul class="mt-4 space-y-2.5 text-sm">
            <li>
              <NuxtLink
                :to="localePath('/privacy')"
                class="font-medium text-slate-700 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.privacy') }}
              </NuxtLink>
            </li>
            <li>
              <NuxtLink
                :to="localePath('/terms')"
                class="font-medium text-slate-700 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
              >
                {{ t('footer.links.terms') }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </div>

      <div class="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 sm:flex-row">
        <p>{{ t('footer.rights', { year: currentYear }) }}</p>
        <p>{{ t('footer.zeroDbNote') }}</p>
      </div>
    </div>
  </footer>
</template>
