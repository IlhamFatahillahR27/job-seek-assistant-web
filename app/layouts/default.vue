<template>
  <div class="flex min-h-screen flex-col bg-white text-slate-900 dark:bg-gray-950 dark:text-slate-100">
    <LayoutAppNavbar />
    <main class="flex-1">
      <slot />
    </main>
    <LayoutAppFooter />
  </div>
</template>
