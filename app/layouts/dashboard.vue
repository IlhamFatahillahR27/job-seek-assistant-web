<script setup lang="ts">
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ClipboardList,
  CloudOff,
  Globe,
  Info,
  LayoutDashboard,
  LogOut,
  Moon,
  RefreshCw,
  Settings,
  Sun,
  X,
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

const isGuideActive = computed(() => route.path === localePath('/dashboard/guide'))
const isSettingsActive = computed(() => route.path === localePath('/dashboard/settings'))

const isLogoutConfirmOpen = ref(false)
const isSyncingBeforeLogout = ref(false)
const logoutModalRef = ref<HTMLElement | null>(null)

useDialogA11y(isLogoutConfirmOpen, logoutModalRef)

const reauthErrorText = computed(() => {
  if (!authStore.needsReauth || !authStore.errorCode) return null
  switch (authStore.errorCode) {
    case 'popup_closed':
      return t('auth.errors.popupClosed')
    case 'access_denied':
      return t('auth.errors.accessDenied')
    case 'script_failed':
      return t('auth.errors.scriptFailed')
    case 'missing_client_id':
      return t('auth.errors.missingClientId')
    default:
      return t('auth.errors.generic')
  }
})

const visibleSyncError = computed(() => {
  const msg = applicationsStore.errorMessage
  if (!msg || msg === 'AUTH_EXPIRED') return null
  if (msg === 'DRIVE_QUOTA_EXCEEDED') {
    return t('dashboard.errors.quotaExceeded')
  }
  return msg
})

const visibleNoticeText = computed(() => {
  const n = applicationsStore.notice
  if (!n) return null
  if (n.key === 'savedLocallyPendingSync') {
    return t('dashboard.notices.savedLocallyPendingSync')
  }
  return t('dashboard.notices.localStorageUnavailable')
})

const handleSync = async () => {
  await applicationsStore.syncNow()
}

const handleReauth = async () => {
  const ok = await authStore.signInWithGoogle({ prompt: 'consent' })
  if (ok) {
    await applicationsStore.syncNow()
  }
}

const executeLogout = async () => {
  isLogoutConfirmOpen.value = false
  await authStore.logout()
  applicationsStore.resetState()
  await router.push(localePath('/'))
}

const requestLogout = () => {
  if (applicationsStore.hasPendingChanges) {
    isLogoutConfirmOpen.value = true
    return
  }
  void executeLogout()
}

const handleSyncThenLogout = async () => {
  isSyncingBeforeLogout.value = true
  try {
    await applicationsStore.syncNow()
    if (!applicationsStore.hasPendingChanges) {
      await executeLogout()
    }
  }
  finally {
    isSyncingBeforeLogout.value = false
  }
}

provide('jsaRequestLogout', requestLogout)

const handleOnline = async () => {
  applicationsStore.updateOnlineState()
  if (authStore.checkTokenExpiry() && authStore.isAuthenticated) {
    await applicationsStore.syncNow()
  }
}

const handleOffline = () => {
  applicationsStore.updateOnlineState()
}

const handleVisibilityChange = () => {
  if (document.visibilityState === 'visible') {
    authStore.checkTokenExpiry()
    applicationsStore.updateOnlineState()
  }
}

const handleLogoutModalKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isLogoutConfirmOpen.value) {
    isLogoutConfirmOpen.value = false
  }
}

onMounted(() => {
  applicationsStore.updateOnlineState()
  authStore.checkTokenExpiry()
  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)
  window.addEventListener('keydown', handleLogoutModalKeydown)
  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  window.removeEventListener('online', handleOnline)
  window.removeEventListener('offline', handleOffline)
  window.removeEventListener('keydown', handleLogoutModalKeydown)
  document.removeEventListener('visibilitychange', handleVisibilityChange)
})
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
              :to="localePath('/dashboard/guide')"
              class="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium leading-none transition-colors sm:px-3"
              :class="isGuideActive
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'"
            >
              <BookOpen class="h-4 w-4 shrink-0" />
              <span class="hidden sm:inline">{{ t('dashboard.nav.guide') }}</span>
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
            @click="requestLogout"
          >
            <LogOut class="h-3.5 w-3.5 shrink-0" />
            <span class="hidden sm:inline">{{ t('common.logout') }}</span>
          </button>
        </div>
      </div>
    </header>

    <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 lg:px-8">
      <!-- Centralized Status, Error & Re-auth Banners (Consistent Across All Dashboard Routes) -->
      <div
        v-if="applicationsStore.isOffline || authStore.needsReauth || visibleSyncError || visibleNoticeText"
        class="mb-5 space-y-3"
      >
        <!-- Offline Banner -->
        <div
          v-if="applicationsStore.isOffline"
          role="status"
          class="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <CloudOff class="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p class="font-bold">{{ t('dashboard.offline.title') }}</p>
            <p class="mt-0.5 text-xs leading-relaxed">{{ t('dashboard.offline.description') }}</p>
          </div>
        </div>

        <!-- Re-auth Banner -->
        <div
          v-if="authStore.needsReauth"
          role="alert"
          class="flex flex-col justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center"
        >
          <div class="flex items-start gap-3">
            <AlertTriangle class="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p class="font-bold">{{ t('dashboard.reauth.title') }}</p>
              <p class="mt-0.5 text-xs leading-relaxed">{{ t('dashboard.reauth.description') }}</p>
              <p v-if="reauthErrorText" class="mt-1.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                {{ reauthErrorText }}
              </p>
            </div>
          </div>
          <button
            type="button"
            :disabled="authStore.isLoading"
            class="inline-flex shrink-0 items-center justify-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            @click="handleReauth"
          >
            {{ authStore.isLoading ? t('auth.login.signingIn') : t('dashboard.reauth.action') }}
          </button>
        </div>

        <!-- Sync / Save Error Banner -->
        <div
          v-if="visibleSyncError"
          role="alert"
          class="flex flex-col justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-900 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 sm:flex-row sm:items-center"
        >
          <div class="flex items-start gap-3">
            <AlertCircle class="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p class="font-bold">{{ t('dashboard.errors.syncTitle') }}</p>
              <p class="mt-0.5 break-words text-xs leading-relaxed">{{ visibleSyncError }}</p>
            </div>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              :disabled="isSyncing"
              class="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
              @click="handleSync"
            >
              <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': isSyncing }" />
              <span>{{ t('dashboard.errors.retry') }}</span>
            </button>
            <button
              type="button"
              class="inline-flex h-7 w-7 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-950"
              :aria-label="t('common.close')"
              @click="applicationsStore.dismissError()"
            >
              <X class="h-4 w-4" />
            </button>
          </div>
        </div>

        <!-- Local-First Notice Banner -->
        <div
          v-if="visibleNoticeText"
          role="status"
          class="flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs leading-relaxed"
          :class="applicationsStore.notice?.type === 'warning'
            ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200'
            : 'border-indigo-200 bg-indigo-50 text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200'"
        >
          <div class="flex items-start gap-2.5">
            <Info class="mt-0.5 h-4 w-4 shrink-0" />
            <p class="font-medium">{{ visibleNoticeText }}</p>
          </div>
          <button
            type="button"
            class="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md opacity-70 hover:opacity-100"
            :aria-label="t('common.close')"
            @click="applicationsStore.dismissNotice()"
          >
            <X class="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <slot />
    </main>

    <!-- Logout Confirmation Modal when Pending Offline Changes Exist -->
    <Teleport to="body">
      <div
        v-if="isLogoutConfirmOpen"
        class="fixed inset-0 z-70 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        role="alertdialog"
        aria-modal="true"
        :aria-label="t('dashboard.logoutConfirm.title')"
        @click.self="isLogoutConfirmOpen = false"
      >
        <div
          ref="logoutModalRef"
          tabindex="-1"
          class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl focus:outline-none dark:border-slate-800 dark:bg-gray-900"
        >
          <div class="flex items-start gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300">
              <AlertTriangle class="h-5 w-5" />
            </span>
            <div>
              <h2 class="text-base font-extrabold text-slate-900 dark:text-white">
                {{ t('dashboard.logoutConfirm.title') }}
              </h2>
              <p class="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {{ t('dashboard.logoutConfirm.description', { count: applicationsStore.pendingYears.length }) }}
              </p>
            </div>
          </div>

          <div class="mt-6 flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              class="inline-flex h-9 items-center rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              @click="isLogoutConfirmOpen = false"
            >
              {{ t('dashboard.actions.cancel') }}
            </button>
            <button
              type="button"
              :disabled="isSyncingBeforeLogout || applicationsStore.isOffline"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              @click="handleSyncThenLogout"
            >
              <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': isSyncingBeforeLogout }" />
              <span>{{ t('dashboard.logoutConfirm.syncFirst') }}</span>
            </button>
            <button
              type="button"
              class="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white hover:bg-rose-700"
              @click="executeLogout"
            >
              <LogOut class="h-3.5 w-3.5" />
              <span>{{ t('dashboard.logoutConfirm.forceLogout') }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
