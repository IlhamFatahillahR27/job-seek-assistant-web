<script setup lang="ts">
import {
  Briefcase,
  CheckCircle2,
  ClipboardList,
  Globe,
  LayoutDashboard,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
} from 'lucide-vue-next'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const route = useRoute()
const router = useRouter()
const { isDark, toggleTheme } = useTheme()
const authStore = useAuthStore()
const applicationsStore = useApplicationsStore()

const otherLocale = computed(() => (locale.value === 'id' ? 'en' : 'id'))
const isSyncing = computed(() => applicationsStore.syncStatus === 'syncing')

const isOverviewActive = computed(() => route.path === localePath('/dashboard'))

const isApplicationsActive = computed(() => {
  const base = localePath('/dashboard/applications')
  return route.path === base || route.path.startsWith(`${base}/`)
})

const isSettingsActive = computed(() => route.path === localePath('/dashboard/settings'))

const handleSync = async () => {
  await applicationsStore.syncNow()
}

const handleLogout = async () => {
  await authStore.logout()
  applicationsStore.resetState()
  await router.push(localePath('/'))
}
</script>

<template>
  <div class="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-gray-950 dark:text-slate-100">
    <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-gray-900/90">
      <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div class="flex items-center gap-6">
          <NuxtLink :to="localePath('/')" class="flex items-center gap-2.5">
            <span class="relative flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Briefcase class="h-4 w-4" />
              <CheckCircle2 class="absolute -right-1 -top-1 h-3.5 w-3.5 rounded-full bg-white text-emerald-500 dark:bg-gray-900" />
            </span>
            <span class="hidden text-sm font-bold text-slate-900 dark:text-white sm:inline">
              {{ t('brand.name') }}
            </span>
          </NuxtLink>

          <nav aria-label="Dashboard" data-tour="nav-menu" class="flex items-center gap-1">
            <NuxtLink
              :to="localePath('/dashboard')"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium leading-none transition-colors sm:px-3"
              :class="isOverviewActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
            >
              <LayoutDashboard class="h-4 w-4 shrink-0" />
              <span class="hidden sm:inline">{{ t('dashboard.nav.overview') }}</span>
            </NuxtLink>
            <NuxtLink
              :to="localePath('/dashboard/applications')"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium leading-none transition-colors sm:px-3"
              :class="isApplicationsActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
            >
              <ClipboardList class="h-4 w-4 shrink-0" />
              <span class="hidden sm:inline">{{ t('dashboard.nav.applications') }}</span>
            </NuxtLink>
            <NuxtLink
              :to="localePath('/dashboard/settings')"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium leading-none transition-colors sm:px-3"
              :class="isSettingsActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
            >
              <Settings class="h-4 w-4 shrink-0" />
              <span class="hidden sm:inline">{{ t('dashboard.nav.settings') }}</span>
            </NuxtLink>
          </nav>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            data-tour="sync-action"
            :disabled="isSyncing"
            class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold leading-none text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-600 dark:hover:text-indigo-300"
            @click="handleSync"
          >
            <RefreshCw class="h-3.5 w-3.5 shrink-0" :class="{ 'animate-spin': isSyncing }" />
            <span class="hidden sm:inline">{{ isSyncing ? t('common.syncing') : t('common.syncNow') }}</span>
          </button>

          <NuxtLink
            :to="switchLocalePath(otherLocale)"
            class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold leading-none text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-200"
            :aria-label="t('nav.language')"
          >
            <Globe class="h-3.5 w-3.5 shrink-0" />
            <span>{{ locale.toUpperCase() }}</span>
          </NuxtLink>

          <button
            type="button"
            class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:text-slate-300"
            :aria-label="t('theme.toggle')"
            @click="toggleTheme"
          >
            <Sun v-if="isDark" class="h-4 w-4" />
            <Moon v-else class="h-4 w-4" />
          </button>

          <div v-if="authStore.user" class="hidden items-center gap-2 border-l border-slate-200 pl-3 dark:border-slate-800 md:flex">
            <img
              v-if="authStore.user.picture"
              :src="authStore.user.picture"
              :alt="authStore.user.name"
              class="h-7 w-7 rounded-full ring-1 ring-slate-200 dark:ring-slate-700"
              referrerpolicy="no-referrer"
            >
            <div class="max-w-36 truncate text-xs">
              <p class="truncate font-semibold text-slate-900 dark:text-white">{{ authStore.user.name }}</p>
              <p class="truncate text-slate-500 dark:text-slate-400">{{ authStore.user.email }}</p>
            </div>
          </div>

          <button
            type="button"
            class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold leading-none text-rose-700 transition-colors hover:bg-rose-50 dark:border-rose-900/60 dark:text-rose-300 dark:hover:bg-rose-950/50"
            :title="t('common.logout')"
            @click="handleLogout"
          >
            <LogOut class="h-3.5 w-3.5 shrink-0" />
            <span class="hidden sm:inline">{{ t('common.logout') }}</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8">
      <slot />
    </main>
  </div>
</template>
