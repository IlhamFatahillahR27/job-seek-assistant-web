<script setup lang="ts">
import { AlertCircle, Loader2 } from 'lucide-vue-next'

definePageMeta({
  layout: false,
})

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

useSeoMeta({
  title: () => t('auth.callback.title'),
  robots: 'noindex, nofollow',
})

const failedMessage = ref<string | null>(null)

onMounted(async () => {
  // Capture and immediately strip any URL fragment before executing async work
  // to avoid leaving sensitive tokens in the browser address bar or history.
  const rawHash = window.location.hash
  if (rawHash) {
    window.history.replaceState(null, '', window.location.pathname)
  }

  const oauthError = typeof route.query.error === 'string' ? route.query.error : null
  if (oauthError) {
    failedMessage.value = oauthError === 'access_denied'
      ? t('auth.errors.accessDenied')
      : t('auth.errors.generic')
    return
  }

  // Reject unverified implicit hash token injection (sign-in exclusively uses GIS Token Client popup)
  if (rawHash && /(?:^#|&)access_token=/.test(rawHash)) {
    failedMessage.value = t('auth.errors.generic')
    return
  }

  authStore.restoreSession()
  authStore.checkTokenExpiry()
  if (authStore.isAuthenticated) {
    await router.replace(localePath('/dashboard'))
  }
  else {
    await router.replace(localePath('/login'))
  }
})
</script>

<template>
  <section class="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 text-center dark:bg-gray-950">
    <div class="w-full max-w-md">
      <div v-if="failedMessage" class="w-full rounded-2xl border border-rose-200 bg-white p-8 shadow-sm dark:border-rose-900/60 dark:bg-gray-900">
        <AlertCircle class="mx-auto h-10 w-10 text-rose-500" />
        <h1 class="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          {{ t('auth.callback.errorTitle') }}
        </h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {{ failedMessage }}
        </p>
        <NuxtLink
          :to="localePath('/login')"
          class="mt-6 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {{ t('auth.callback.backToLogin') }}
        </NuxtLink>
      </div>

      <div v-else class="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-gray-900">
        <Loader2 class="mx-auto h-9 w-9 animate-spin text-indigo-600 dark:text-indigo-400" />
        <h1 class="mt-4 text-lg font-bold text-slate-900 dark:text-white">
          {{ t('auth.callback.title') }}
        </h1>
        <p class="mt-2 text-sm text-slate-600 dark:text-slate-300">
          {{ t('auth.callback.subtitle') }}
        </p>
      </div>
    </div>
  </section>
</template>
