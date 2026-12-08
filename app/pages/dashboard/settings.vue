<script setup lang="ts">
import {
  ChevronDown,
  Code2,
  Download,
  ExternalLink,
  Globe,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-vue-next'
import { getLocalDateString } from '~/utils/applicationMerge'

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

const MAX_PREVIEW_CHARS = 20_000

const isInspectorOpen = ref(false)
const showFullJson = ref(false)
const inspectorTab = ref<'summary' | 'years' | 'driveMeta'>('summary')

const injectedRequestLogout = inject<(() => void) | null>('jsaRequestLogout', null)

const yearFilesPlain = computed(() => {
  const out: Record<number, unknown> = {}
  for (const [year, entry] of Object.entries(applicationsStore.yearEntries)) {
    out[Number(year)] = entry.file
  }
  return out
})

const activeJsonPayload = computed<string | null>(() => {
  if (!isInspectorOpen.value) return null
  if (inspectorTab.value === 'summary') {
    return applicationsStore.summary ? JSON.stringify(applicationsStore.summary, null, 2) : null
  }
  if (inspectorTab.value === 'years') {
    return Object.keys(yearFilesPlain.value).length ? JSON.stringify(yearFilesPlain.value, null, 2) : null
  }
  return applicationsStore.remoteFiles.length ? JSON.stringify(applicationsStore.remoteFiles, null, 2) : null
})

const isJsonTruncated = computed(() =>
  Boolean(activeJsonPayload.value && !showFullJson.value && activeJsonPayload.value.length > MAX_PREVIEW_CHARS),
)

const displayedJson = computed(() => {
  if (!activeJsonPayload.value) return t('dashboard.inspector.noData')
  if (isJsonTruncated.value) {
    return `${activeJsonPayload.value.slice(0, MAX_PREVIEW_CHARS)}\n\n...`
  }
  return activeJsonPayload.value
})

watch(inspectorTab, () => {
  showFullJson.value = false
})

const hasBackupData = computed(() =>
  Boolean(applicationsStore.summary) || Object.keys(applicationsStore.yearEntries).length > 0,
)

const handleDownloadBackup = () => {
  if (!import.meta.client || !hasBackupData.value) return
  const payload = {
    exportedAt: new Date().toISOString(),
    schemaVersion: 1,
    summary: applicationsStore.summary,
    yearFiles: yearFilesPlain.value,
  }
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `jsa-backup-${getLocalDateString()}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

const handleLogout = async () => {
  if (injectedRequestLogout) {
    injectedRequestLogout()
    return
  }
  await authStore.logout()
  applicationsStore.resetState()
  await router.push(localePath('/'))
}

onMounted(async () => {
  if (!applicationsStore.hasHydrated) {
    await applicationsStore.hydrateAndSync()
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
      <h1 class="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
        {{ t('dashboard.settings.title') }}
      </h1>
      <p class="mt-1 text-xs text-slate-500 dark:text-slate-400 sm:text-sm">
        {{ t('dashboard.settings.subtitle') }}
      </p>
    </div>

    <!-- Account Card -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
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
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
      <div class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 class="text-base font-bold text-slate-900 dark:text-white">
            {{ t('dashboard.settings.syncTitle') }}
          </h2>
          <p class="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            {{ t('dashboard.settings.syncDesc') }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            :disabled="!hasBackupData"
            class="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-gray-950 dark:text-slate-200"
            @click="handleDownloadBackup"
          >
            <Download class="h-4 w-4" />
            <span>{{ t('dashboard.inspector.downloadBackup') }}</span>
          </button>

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
      </div>
    </section>

    <!-- Preferences -->
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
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
    <section class="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-gray-900 sm:p-6">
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

    <!-- Collapsible AppData JSON Inspector (Lazy & Truncated Preview) -->
    <section class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-gray-900">
      <div class="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <Code2 class="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 class="text-sm font-bold text-slate-900 dark:text-white">
              {{ t('dashboard.inspector.title') }}
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              {{ t('dashboard.inspector.subtitle') }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-indigo-300 dark:border-slate-700 dark:text-slate-200"
          @click="isInspectorOpen = !isInspectorOpen"
        >
          <span>{{ isInspectorOpen ? t('dashboard.inspector.hide') : t('dashboard.inspector.show') }}</span>
          <ChevronDown class="h-4 w-4 transition-transform" :class="{ 'rotate-180': isInspectorOpen }" />
        </button>
      </div>

      <div v-if="isInspectorOpen" class="border-t border-slate-200 p-6 dark:border-slate-800">
        <div class="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="inspectorTab === 'summary'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
              @click="inspectorTab = 'summary'"
            >
              {{ t('dashboard.inspector.summaryTab') }}
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="inspectorTab === 'years'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
              @click="inspectorTab = 'years'"
            >
              {{ t('dashboard.inspector.yearsTab', { count: Object.keys(applicationsStore.yearEntries).length }) }}
            </button>
            <button
              type="button"
              class="rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors"
              :class="inspectorTab === 'driveMeta'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'"
              @click="inspectorTab = 'driveMeta'"
            >
              {{ t('dashboard.inspector.driveMetaTab', { count: applicationsStore.remoteFiles.length }) }}
            </button>
          </div>
        </div>

        <pre
          class="mt-4 max-h-96 overflow-auto rounded-xl bg-slate-950 p-4 text-xs leading-relaxed"
          :class="inspectorTab === 'summary'
            ? 'text-emerald-300'
            : inspectorTab === 'years'
              ? 'text-indigo-200'
              : 'text-sky-200'"
        >{{ displayedJson }}</pre>

        <div v-if="isJsonTruncated" class="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{{ t('dashboard.inspector.truncatedNotice') }}</span>
          <button
            type="button"
            class="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            @click="showFullJson = true"
          >
            {{ t('dashboard.inspector.showFull') }}
          </button>
        </div>
      </div>
    </section>
  </div>
</template>
