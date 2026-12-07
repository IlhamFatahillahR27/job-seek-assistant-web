<script setup lang="ts">
import type { NuxtError } from '#app'
import { ArrowLeft, FileQuestion } from 'lucide-vue-next'

const props = defineProps<{
  error: NuxtError
}>()

const { t } = useI18n()
const localePath = useLocalePath()

const isNotFound = computed(() => props.error?.statusCode === 404)

const handleReturnHome = () => {
  clearError({ redirect: localePath('/') })
}
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-white px-4 text-center text-slate-900 dark:bg-gray-950 dark:text-slate-100">
    <div class="max-w-md rounded-2xl border border-slate-200 bg-slate-50/70 p-8 shadow-sm dark:border-slate-800 dark:bg-gray-900/60">
      <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/70 dark:text-indigo-400">
        <FileQuestion class="h-7 w-7" />
      </div>
      <p class="mt-4 text-sm font-semibold text-indigo-600 dark:text-indigo-400">
        {{ error?.statusCode || 500 }}
      </p>
      <h1 class="mt-2 text-2xl font-bold tracking-tight">
        {{ isNotFound ? t('errors.notFoundTitle') : t('errors.genericTitle') }}
      </h1>
      <p class="mt-2 text-sm text-slate-600 dark:text-slate-400">
        {{ isNotFound ? t('errors.notFoundDescription') : t('errors.genericDescription') }}
      </p>
      <button
        type="button"
        class="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
        @click="handleReturnHome"
      >
        <ArrowLeft class="h-4 w-4" />
        <span>{{ t('common.backHome') }}</span>
      </button>
    </div>
  </div>
</template>
