<script setup lang="ts">
import { ChevronDown, HelpCircle } from 'lucide-vue-next'

const { t } = useI18n()

const openIndex = ref<number | null>(0)

const faqItems = computed(() => [
  { id: 'q1', q: t('landing.faq.items.q1.question'), a: t('landing.faq.items.q1.answer') },
  { id: 'q2', q: t('landing.faq.items.q2.question'), a: t('landing.faq.items.q2.answer') },
  { id: 'q3', q: t('landing.faq.items.q3.question'), a: t('landing.faq.items.q3.answer') },
  { id: 'q4', q: t('landing.faq.items.q4.question'), a: t('landing.faq.items.q4.answer') },
  { id: 'q5', q: t('landing.faq.items.q5.question'), a: t('landing.faq.items.q5.answer') },
  { id: 'q6', q: t('landing.faq.items.q6.question'), a: t('landing.faq.items.q6.answer') },
])

const toggleItem = (idx: number) => {
  openIndex.value = openIndex.value === idx ? null : idx
}
</script>

<template>
  <section id="faq" class="py-18 sm:py-22">
    <div class="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
      <!-- Sticky Left Intro (4 cols) -->
      <div class="lg:col-span-4">
        <div class="lg:sticky lg:top-24">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            <HelpCircle class="h-3.5 w-3.5" />
            <span>{{ t('landing.faq.eyebrow') }}</span>
          </span>
          <h2 class="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            {{ t('landing.faq.title') }}
          </h2>
          <p class="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {{ t('landing.faq.subtitle') }}
          </p>
        </div>
      </div>

      <!-- Compact Accordion List (8 cols) -->
      <div class="space-y-2.5 lg:col-span-8">
        <div
          v-for="(item, idx) in faqItems"
          :key="item.id"
          class="overflow-hidden rounded-2xl border border-slate-200/90 bg-white transition-colors dark:border-slate-800 dark:bg-gray-900"
          :class="{ 'border-indigo-300 dark:border-indigo-700/80': openIndex === idx }"
        >
          <button
            type="button"
            class="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:text-white dark:hover:bg-slate-800/60"
            :aria-expanded="openIndex === idx"
            :aria-controls="`faq-panel-${item.id}`"
            @click="toggleItem(idx)"
          >
            <span>{{ item.q }}</span>
            <ChevronDown
              class="h-4.5 w-4.5 shrink-0 text-slate-400 transition-transform duration-200"
              :class="{ 'rotate-180 text-indigo-600 dark:text-indigo-400': openIndex === idx }"
            />
          </button>
          <div
            v-show="openIndex === idx"
            :id="`faq-panel-${item.id}`"
            class="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:text-slate-300"
          >
            {{ item.a }}
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
