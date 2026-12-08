<script setup lang="ts">
import { ArrowRight, ExternalLink } from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const config = useRuntimeConfig()
const authStore = useAuthStore()
</script>

<template>
  <section class="pb-20 sm:pb-24">
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-14 text-center text-white shadow-xl sm:px-12 sm:py-16">
        <div aria-hidden="true" class="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
        <div aria-hidden="true" class="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-indigo-400/25 blur-3xl" />

        <div class="relative mx-auto max-w-2xl">
          <h2 class="text-3xl font-extrabold tracking-tight sm:text-4xl">
            {{ t('landing.finalCta.title') }}
          </h2>
          <p class="mt-4 text-base text-indigo-100 sm:text-lg">
            {{ t('landing.finalCta.subtitle') }}
          </p>

          <div class="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              :href="config.public.edgeStoreUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition-transform hover:-translate-y-0.5 hover:bg-indigo-50 sm:w-auto"
            >
              <span>{{ t('landing.finalCta.primary') }}</span>
              <ExternalLink class="h-4 w-4" />
            </a>
            <ClientOnly>
              <NuxtLink
                :to="authStore.isAuthenticated ? localePath('/dashboard') : localePath('/login')"
                class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 sm:w-auto"
              >
                <span>{{ authStore.isAuthenticated ? t('common.openDashboard') : t('landing.finalCta.secondary') }}</span>
                <ArrowRight class="h-4 w-4" />
              </NuxtLink>
              <template #fallback>
                <NuxtLink
                  :to="localePath('/login')"
                  class="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-xs transition-colors hover:bg-white/20 sm:w-auto"
                >
                  <span>{{ t('landing.finalCta.secondary') }}</span>
                  <ArrowRight class="h-4 w-4" />
                </NuxtLink>
              </template>
            </ClientOnly>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
