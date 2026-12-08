<script setup lang="ts">
import {
  ArrowLeftRight,
  Code2,
  Database,
  ExternalLink,
  HardDrive,
  KeyRound,
  Laptop,
  Lock,
  ShieldCheck,
} from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()

const cards = computed(() => [
  {
    key: 'appData',
    icon: Database,
    span: 'sm:col-span-2',
    title: t('landing.privacy.cards.appData.title'),
    description: t('landing.privacy.cards.appData.description'),
  },
  {
    key: 'byok',
    icon: KeyRound,
    span: 'sm:col-span-1',
    title: t('landing.privacy.cards.byok.title'),
    description: t('landing.privacy.cards.byok.description'),
  },
  {
    key: 'leastPrivilege',
    icon: Lock,
    span: 'sm:col-span-1',
    title: t('landing.privacy.cards.leastPrivilege.title'),
    description: t('landing.privacy.cards.leastPrivilege.description'),
  },
  {
    key: 'openSource',
    icon: Code2,
    span: 'sm:col-span-2',
    title: t('landing.privacy.cards.openSource.title'),
    description: t('landing.privacy.cards.openSource.description'),
  },
])
</script>

<template>
  <section id="privacy" class="border-y border-slate-200/70 bg-slate-50/70 py-18 dark:border-slate-800/80 dark:bg-gray-900/40 sm:py-22">
    <div class="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
      <!-- Left Visual Architecture Trust Card (5 cols) -->
      <div class="relative overflow-hidden rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950 p-7 text-white shadow-xl lg:col-span-5">
        <div aria-hidden="true" class="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-emerald-500/20 blur-3xl" />

        <div class="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
          <ShieldCheck class="h-3.5 w-3.5" />
          <span>{{ t('landing.privacy.eyebrow') }}</span>
        </div>

        <h2 class="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {{ t('landing.privacy.title') }}
        </h2>
        <p class="mt-2.5 text-sm leading-relaxed text-slate-300">
          {{ t('landing.privacy.subtitle') }}
        </p>

        <!-- Direct Browser <-> Google Drive Visual Flow -->
        <div class="mt-6 flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-center text-xs">
          <div class="flex flex-1 flex-col items-center gap-1.5">
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
              <Laptop class="h-5 w-5" />
            </span>
            <span class="font-semibold text-white">{{ t('landing.privacy.flow.browser') }}</span>
          </div>
          <div class="flex flex-col items-center gap-1 text-emerald-400">
            <ArrowLeftRight class="h-4 w-4" />
            <span class="text-[10px] font-bold uppercase tracking-wider">{{ t('landing.privacy.flow.direct') }}</span>
          </div>
          <div class="flex flex-1 flex-col items-center gap-1.5">
            <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <HardDrive class="h-5 w-5" />
            </span>
            <span class="font-semibold text-white">{{ t('landing.privacy.flow.drive') }}</span>
          </div>
        </div>

        <div class="mt-6 flex flex-wrap gap-2.5">
          <NuxtLink
            :to="localePath('/privacy')"
            class="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-emerald-50"
          >
            <ShieldCheck class="h-4 w-4 text-emerald-600" />
            <span>{{ t('landing.privacy.ctaPrivacy') }}</span>
          </NuxtLink>
          <a
            :href="config.public.githubRepoUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex h-10 items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-4 text-xs font-semibold text-white transition-colors hover:bg-white/10"
          >
            <span>{{ t('landing.privacy.ctaGithub') }}</span>
            <ExternalLink class="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <!-- Right Asymmetric Bento Cards (7 cols) -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
        <div
          v-for="card in cards"
          :key="card.key"
          class="flex items-start gap-3.5 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-all hover:border-emerald-300 hover:shadow-sm dark:border-slate-800 dark:bg-gray-900"
          :class="card.span"
        >
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-400">
            <component :is="card.icon" class="h-5 w-5" />
          </span>
          <div>
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">
              {{ card.title }}
            </h3>
            <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
              {{ card.description }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
