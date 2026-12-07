<script setup lang="ts">
import {
  ExternalLink,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-vue-next'

definePageMeta({
  layout: 'dashboard',
  middleware: ['auth'],
})

const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const router = useRouter()
const { isDark, setTheme } = useTheme()
const authStore = useAuthStore()
const applicationsStore = useApplicationsStore()

useSeoMeta({
  title: () => t('dashboard.settings.metaTitle'),
  robots: 'noindex, nofollow',
})

const handleLogout = async () => {
  await authStore.logout()
  applicationsStore.resetState()
  await router.push(localePath('/'))
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <div>
      <h1 class="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
        {{ t('dashboard.settings.title') }}
      </h1>
      <p class="mt-1 text-sm text-slate-600 dark:text-slate-400">
        {{ t('dashboard.settings.subtitle') }}
      </p>
    </div>

    <!-- Account Card -->
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <h2 class="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {{ t('dashboard.settings.accountTitle') }}
      </h2>
      <div v-if="authStore.user" class="mt-4 flex items-center gap-4">
        <img
          v-if="authStore.user.picture"
          :src="authStore.user.picture"
          :alt="authStore.user.name"
          class="h-14 w-14 rounded-full ring-2 ring-indigo-100 dark:ring-indigo-900"
          referrerpolicy="no-referrer"
        >
        <div>
          <p class="text-base font-bold text-slate-900 dark:text-white">{{ authStore.user.name }}</p>
          <p class="text-sm text-slate-500 dark:text-slate-400">{{ authStore.user.email }}</p>
        </div>
      </div>
    </section>

    <!-- Sync Card -->
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            {{ t('dashboard.settings.syncTitle') }}
          </h2>
          <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {{ t('dashboard.settings.syncDesc') }}
          </p>
        </div>
        <button
          type="button"
          :disabled="applicationsStore.syncStatus === 'syncing'"
          class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
          @click="applicationsStore.syncNow()"
        >
          <RefreshCw class="h-4 w-4" :class="{ 'animate-spin': applicationsStore.syncStatus === 'syncing' }" />
          <span>{{ applicationsStore.syncStatus === 'syncing' ? t('common.syncing') : t('common.syncNow') }}</span>
        </button>
      </div>
    </section>

    <!-- Preferences -->
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <h2 class="text-base font-bold text-slate-900 dark:text-white">
        {{ t('dashboard.settings.preferencesTitle') }}
      </h2>

      <div class="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {{ t('dashboard.settings.languageLabel') }}
          </p>
          <div class="mt-2 flex gap-2">
            <NuxtLink
              :to="switchLocalePath('id')"
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
              :class="locale === 'id'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'"
            >
              <Globe class="h-3.5 w-3.5" />
              <span>Bahasa Indonesia</span>
            </NuxtLink>
            <NuxtLink
              :to="switchLocalePath('en')"
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
              :class="locale === 'en'
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'"
            >
              <Globe class="h-3.5 w-3.5" />
              <span>English</span>
            </NuxtLink>
          </div>
        </div>

        <div>
          <p class="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {{ t('dashboard.settings.themeLabel') }}
          </p>
          <div class="mt-2 flex gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
              :class="!isDark
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'"
              @click="setTheme('light')"
            >
              <Sun class="h-3.5 w-3.5" />
              <span>{{ t('theme.light') }}</span>
            </button>
            <button
              type="button"
              class="inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors"
              :class="isDark
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'"
              @click="setTheme('dark')"
            >
              <Moon class="h-3.5 w-3.5" />
              <span>{{ t('theme.dark') }}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Security & Logout -->
    <section class="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <h2 class="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
        <ShieldCheck class="h-5 w-5 text-emerald-500" />
        <span>{{ t('dashboard.settings.securityTitle') }}</span>
      </h2>
      <p class="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {{ t('dashboard.settings.logoutDesc') }}
      </p>
      <div class="mt-4 flex flex-wrap items-center gap-3">
        <a
          href="https://myaccount.google.com/permissions"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
        >
          <span>{{ t('dashboard.settings.revokeLink') }}</span>
          <ExternalLink class="h-3.5 w-3.5" />
        </a>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700"
          @click="handleLogout"
        >
          <LogOut class="h-3.5 w-3.5" />
          <span>{{ t('common.logout') }}</span>
        </button>
      </div>
    </section>
  </div>
</template>
