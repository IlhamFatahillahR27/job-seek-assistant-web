export default defineNuxtRouteMiddleware((to) => {
  if (!import.meta.client) return

  const authStore = useAuthStore()
  authStore.restoreSession()
  authStore.checkTokenExpiry()

  // Allow access if authenticated OR if user has an expired session with cached data so re-auth banner can show cleanly
  if (authStore.isAuthenticated || (authStore.needsReauth && authStore.user)) {
    return
  }

  const localePath = useLocalePath()
  return navigateTo({
    path: localePath('/login'),
    query: {
      redirect: to.fullPath,
    },
  })
})
