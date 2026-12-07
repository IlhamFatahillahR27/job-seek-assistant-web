<script setup lang="ts">
import { Briefcase, Building2, Camera, Globe2, Search, Sparkles } from 'lucide-vue-next'

const { t } = useI18n()

const portals = computed(() => [
  {
    key: 'linkedin',
    label: t('landing.portals.items.linkedin'),
    tag: t('landing.portals.tags.scraper'),
    icon: Briefcase,
    iconWrap: 'bg-[#0A66C2] text-white shadow-[#0A66C2]/25',
    ringHover: 'hover:border-[#0A66C2]/50 dark:hover:border-[#0A66C2]/60',
  },
  {
    key: 'glints',
    label: t('landing.portals.items.glints'),
    tag: t('landing.portals.tags.scraper'),
    icon: Sparkles,
    iconWrap: 'bg-sky-500 text-white shadow-sky-500/25',
    ringHover: 'hover:border-sky-400/60',
  },
  {
    key: 'jobstreet',
    label: t('landing.portals.items.jobstreet'),
    tag: t('landing.portals.tags.scraper'),
    icon: Search,
    iconWrap: 'bg-rose-600 text-white shadow-rose-600/25',
    ringHover: 'hover:border-rose-400/60',
  },
  {
    key: 'indeed',
    label: t('landing.portals.items.indeed'),
    tag: t('landing.portals.tags.scraper'),
    icon: Building2,
    iconWrap: 'bg-blue-700 text-white shadow-blue-700/25',
    ringHover: 'hover:border-blue-400/60',
  },
  {
    key: 'instagram',
    label: t('landing.portals.items.instagram'),
    tag: t('landing.portals.tags.vision'),
    icon: Camera,
    iconWrap: 'bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white shadow-pink-500/25',
    ringHover: 'hover:border-pink-400/60',
  },
  {
    key: 'careerSites',
    label: t('landing.portals.items.careerSites'),
    tag: t('landing.portals.tags.universal'),
    icon: Globe2,
    iconWrap: 'bg-gradient-to-tr from-indigo-600 to-emerald-500 text-white shadow-indigo-500/25',
    ringHover: 'hover:border-emerald-400/60',
  },
])

// Duplicate once for seamless infinite marquee loop
const marqueePortals = computed(() => [...portals.value, ...portals.value])
</script>

<template>
  <section id="portals" class="relative overflow-hidden border-b border-slate-200/70 bg-gradient-to-b from-slate-50/90 to-white py-12 dark:border-slate-800/80 dark:from-gray-900/60 dark:to-gray-950">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="flex flex-col items-center justify-between gap-3 sm:flex-row">
        <div class="text-center sm:text-left">
          <p class="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            {{ t('landing.portals.eyebrow') }}
          </p>
          <p class="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-200">
            {{ t('landing.portals.label') }}
          </p>
        </div>
        <span class="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:border-indigo-900/70 dark:bg-indigo-950/60 dark:text-indigo-300">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          {{ t('landing.portals.badgeCount') }}
        </span>
      </div>
    </div>

    <!-- Edge-Faded Marquee Strip (pauses on hover) -->
    <div class="relative mt-7 overflow-hidden">
      <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-slate-50 to-transparent dark:from-gray-950 sm:w-28" />
      <div aria-hidden="true" class="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent dark:from-gray-950 sm:w-28" />

      <div class="jsa-marquee-track gap-4 px-4 py-1">
        <div
          v-for="(portal, idx) in marqueePortals"
          :key="`${portal.key}-${idx}`"
          class="group flex shrink-0 items-center gap-3.5 rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-gray-900/90"
          :class="portal.ringHover"
        >
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-md transition-transform duration-200 group-hover:scale-105"
            :class="portal.iconWrap"
          >
            <component :is="portal.icon" class="h-5 w-5" />
          </span>
          <div class="pr-2">
            <p class="text-sm font-bold text-slate-900 dark:text-white">
              {{ portal.label }}
            </p>
            <span class="mt-0.5 inline-block rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {{ portal.tag }}
            </span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
