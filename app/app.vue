<script setup lang="ts">
const { initTheme } = useTheme()
const authStore = useAuthStore()

onMounted(() => {
  initTheme()
  authStore.restoreSession()
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
