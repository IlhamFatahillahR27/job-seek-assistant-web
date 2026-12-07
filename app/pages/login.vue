<script setup lang="ts">
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-vue-next'

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

useSeoMeta({
  title: () => t('auth.login.metaTitle'),
  robots: 'noindex, nofollow',
})

const redirectTarget = computed(() => {
  const raw = typeof route.query.redirect === 'string' ? route.query.redirect : ''
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }
  return localePath('/dashboard')
})

const errorText = computed(() => {
  switch (authStore.errorCode) {
    case 'popup_closed':
      return t('auth.errors.popupClosed')
    case 'access_denied':
      return t('auth.errors.accessDenied')
    case 'script_failed':
      return t('auth.errors.scriptFailed')
    case 'missing_client_id':
      return t('auth.errors.missingClientId')
    case 'generic':
      return t('auth.errors.generic')
    default:
      return null
  }
})

onMounted(async () => {
  authStore.restoreSession()
  if (authStore.isAuthenticated) {
    await router.replace(redirectTarget.value)
  }
})

const handleGoogleSignIn = async () => {
  const ok = await authStore.signInWithGoogle()
  if (ok) {
    await router.replace(redirectTarget.value)
  }
}
</script>

<template>
  <section class="mx-auto flex min-h-[calc(100vh-12rem)] max-w-lg items-center px-4 py-12 sm:px-6">
    <div class="w-full rounded-2xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-gray-900 sm:p-8">
      <div class="text-center">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
          <ShieldCheck class="h-6 w-6" />
        </div>
        <h1 class="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {{ t('auth.login.title') }}
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {{ t('auth.login.subtitle') }}
        </p>
      </div>

      <!-- Missing Client ID Notice (Development Setup Guidance) -->
      <div
        v-if="!authStore.hasValidClientId"
        class="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
      >
        <p class="font-bold">{{ t('auth.login.missingClientIdTitle') }}</p>
        <p class="mt-1">{{ t('auth.login.missingClientIdBody') }}</p>
      </div>

      <!-- Error Alert -->
      <div
        v-if="errorText"
        role="alert"
        class="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
      >
        <AlertCircle class="mt-0.5 h-4 w-4 shrink-0" />
        <span>{{ errorText }}</span>
      </div>

      <!-- Official Google Sign-In Button Styling -->
      <div class="mt-6">
        <button
          type="button"
          :disabled="authStore.isLoading || !authStore.hasValidClientId"
          class="flex w-full items-center justify-center gap-3 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-semibold text-slate-800 shadow-xs transition-all hover:bg-slate-50 hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          @click="handleGoogleSignIn"
        >
          <Loader2 v-if="authStore.isLoading" class="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
          <svg v-else class="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
            <path fill="#34A853" d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z" />
            <path fill="#FBBC05" d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z" />
            <path fill="#EA4335" d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
          </svg>
          <span>{{ authStore.isLoading ? t('auth.login.signingIn') : t('auth.login.button') }}</span>
        </button>
      </div>

      <!-- Scopes Transparency Card -->
      <div class="mt-6 rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-gray-950/60">
        <p class="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
          <Lock class="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>{{ t('auth.login.scopesTitle') }}</span>
        </p>
        <ul class="mt-2.5 space-y-2 text-xs text-slate-600 dark:text-slate-300">
          <li class="flex items-start gap-2">
            <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>{{ t('auth.login.scopeProfile') }}</span>
          </li>
          <li class="flex items-start gap-2">
            <CheckCircle2 class="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
            <span>{{ t('auth.login.scopeAppData') }}</span>
          </li>
        </ul>
        <p class="mt-3 border-t border-slate-200 pt-2.5 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
          {{ t('auth.login.noSensitiveNote') }}
        </p>
      </div>

      <p class="mt-5 text-center text-xs text-slate-500 dark:text-slate-400">
        {{ t('auth.login.consentPrefix') }}
        <NuxtLink :to="localePath('/privacy')" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          {{ t('footer.links.privacy') }}
        </NuxtLink>
        {{ t('auth.login.and') }}
        <NuxtLink :to="localePath('/terms')" class="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
          {{ t('footer.links.terms') }}
        </NuxtLink>.
      </p>
    </div>
  </section>
</template>
