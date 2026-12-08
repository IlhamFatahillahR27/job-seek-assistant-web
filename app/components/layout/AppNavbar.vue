<script setup lang="ts">
import {
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Globe,
  LayoutDashboard,
  Menu,
  Moon,
  Sun,
  X,
} from 'lucide-vue-next'

const { t, locale } = useI18n()
const localePath = useLocalePath()
const switchLocalePath = useSwitchLocalePath()
const config = useRuntimeConfig()
const { isDark, toggleTheme } = useTheme()
const authStore = useAuthStore()

const isMobileMenuOpen = ref(false)

const navLinks = computed(() => [
  { label: t('nav.features'), to: `${localePath('/')}#features` },
  { label: t('nav.howItWorks'), to: `${localePath('/')}#how-it-works` },
  { label: t('nav.privacy'), to: `${localePath('/')}#privacy` },
  { label: t('nav.faq'), to: `${localePath('/')}#faq` },
])

const otherLocale = computed(() => (locale.value === 'id' ? 'en' : 'id'))
const switchLocaleHref = computed(() => switchLocalePath(otherLocale.value))

const closeMobileMenu = () => {
  isMobileMenuOpen.value = false
}
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-gray-950/85">
    <div class="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
      <!-- Brand -->
      <NuxtLink
        :to="localePath('/')"
        class="group flex items-center gap-2.5 focus:outline-none"
        @click="closeMobileMenu"
      >
        <span class="relative flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 transition-transform group-hover:scale-105">
          <Briefcase class="h-4.5 w-4.5" />
          <CheckCircle2 class="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-white text-emerald-500 dark:bg-gray-950" />
        </span>
        <span class="text-base font-bold tracking-tight text-slate-900 dark:text-white">
          {{ t('brand.name') }}
        </span>
      </NuxtLink>

      <!-- Desktop Anchor Links -->
      <nav aria-label="Primary" class="hidden items-center gap-6 md:flex">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="text-sm font-medium text-slate-600 transition-colors hover:text-indigo-600 dark:text-slate-300 dark:hover:text-indigo-400"
        >
          {{ link.label }}
        </NuxtLink>
      </nav>

      <!-- Desktop Right Controls (Unified h-9 button height standard) -->
      <div class="hidden items-center gap-2 md:flex">
        <!-- Language Switcher -->
        <NuxtLink
          :to="switchLocaleHref"
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold leading-none text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300"
          :aria-label="t('nav.language')"
        >
          <Globe class="h-3.5 w-3.5 shrink-0" />
          <span>{{ locale.toUpperCase() }}</span>
        </NuxtLink>

        <!-- Theme Switcher -->
        <button
          type="button"
          class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-indigo-300 hover:bg-slate-50 hover:text-indigo-600 dark:border-slate-800 dark:text-slate-300 dark:hover:border-indigo-700 dark:hover:bg-slate-900 dark:hover:text-indigo-400"
          :aria-label="t('theme.toggle')"
          @click="toggleTheme"
        >
          <Sun v-if="isDark" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>

        <!-- Edge Store Link -->
        <a
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-sm font-medium leading-none text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-800 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
        >
          <span>{{ t('nav.edgeStore') }}</span>
          <ExternalLink class="h-3.5 w-3.5 shrink-0" />
        </a>

        <!-- Dynamic Account CTA -->
        <ClientOnly>
          <NuxtLink
            v-if="authStore.isAuthenticated && authStore.user"
            :to="localePath('/dashboard')"
            class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-transparent bg-indigo-600 px-3.5 text-sm font-semibold leading-none text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
          >
            <img
              v-if="authStore.user.picture"
              :src="authStore.user.picture"
              :alt="authStore.user.name"
              class="h-5 w-5 rounded-full ring-1 ring-white/50"
              referrerpolicy="no-referrer"
            >
            <LayoutDashboard v-else class="h-4 w-4 shrink-0" />
            <span>{{ t('common.openDashboard') }}</span>
          </NuxtLink>
          <NuxtLink
            v-else
            :to="localePath('/login')"
            class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-transparent bg-indigo-600 px-3.5 text-sm font-semibold leading-none text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
          >
            <span>{{ t('common.signInRegister') }}</span>
          </NuxtLink>
          <template #fallback>
            <NuxtLink
              :to="localePath('/login')"
              class="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-transparent bg-indigo-600 px-3.5 text-sm font-semibold leading-none text-white shadow-sm shadow-indigo-600/20 transition-colors hover:bg-indigo-700"
            >
              <span>{{ t('common.signInRegister') }}</span>
            </NuxtLink>
          </template>
        </ClientOnly>
      </div>

      <!-- Mobile Quick Controls (Unified h-9 button height standard) -->
      <div class="flex items-center gap-2 md:hidden">
        <NuxtLink
          :to="switchLocaleHref"
          class="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold leading-none text-slate-700 dark:border-slate-800 dark:text-slate-200"
          :aria-label="t('nav.language')"
        >
          <Globe class="h-3.5 w-3.5 shrink-0" />
          <span>{{ locale.toUpperCase() }}</span>
        </NuxtLink>
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
          :aria-label="t('theme.toggle')"
          @click="toggleTheme"
        >
          <Sun v-if="isDark" class="h-4 w-4" />
          <Moon v-else class="h-4 w-4" />
        </button>
        <button
          type="button"
          class="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 dark:border-slate-800 dark:text-slate-200"
          :aria-label="t('nav.menu')"
          :aria-expanded="isMobileMenuOpen"
          @click="isMobileMenuOpen = !isMobileMenuOpen"
        >
          <X v-if="isMobileMenuOpen" class="h-5 w-5" />
          <Menu v-else class="h-5 w-5" />
        </button>
      </div>
    </div>

    <!-- Mobile Navigation Panel -->
    <div
      v-if="isMobileMenuOpen"
      class="border-t border-slate-200 bg-white px-4 py-4 shadow-lg dark:border-slate-800 dark:bg-gray-950 md:hidden"
    >
      <nav aria-label="Mobile" class="flex flex-col gap-2">
        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="link.to"
          class="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          @click="closeMobileMenu"
        >
          {{ link.label }}
        </NuxtLink>
        <a
          :href="config.public.edgeStoreUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
          @click="closeMobileMenu"
        >
          <span>{{ t('common.installEdge') }}</span>
          <ExternalLink class="h-4 w-4" />
        </a>
        <div class="mt-2 border-t border-slate-200 pt-3 dark:border-slate-800">
          <ClientOnly>
            <NuxtLink
              :to="authStore.isAuthenticated ? localePath('/dashboard') : localePath('/login')"
              class="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              @click="closeMobileMenu"
            >
              <span>{{ authStore.isAuthenticated ? t('common.openDashboard') : t('common.signInRegister') }}</span>
            </NuxtLink>
            <template #fallback>
              <NuxtLink
                :to="localePath('/login')"
                class="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                @click="closeMobileMenu"
              >
                <span>{{ t('common.signInRegister') }}</span>
              </NuxtLink>
            </template>
          </ClientOnly>
        </div>
      </nav>
    </div>
  </header>
</template>
