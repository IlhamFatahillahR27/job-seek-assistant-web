import { defineStore } from 'pinia'
import type { GoogleUserProfile } from '../../shared/types/application'
import {
  GoogleAuthError,
  fetchGoogleUserProfile,
  parseImplicitCallbackHash,
  requestGoogleAccessToken,
  revokeGoogleToken,
  type GoogleAuthErrorCode,
} from '~/services/googleAuth'
import { clearUserCache } from '~/services/localCache'

const SESSION_STORAGE_KEY = 'jsa_auth_session_v1'

interface PersistedSession {
  accessToken: string
  expiresAt: number
  user: GoogleUserProfile
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<GoogleUserProfile | null>(null)
  const accessToken = ref<string | null>(null)
  const expiresAt = ref<number>(0)
  const isLoading = ref(false)
  const isHydrated = ref(false)
  const needsReauth = ref(false)
  const errorCode = ref<GoogleAuthErrorCode | null>(null)

  const isAuthenticated = computed(() => {
    return Boolean(user.value && accessToken.value && Date.now() < expiresAt.value)
  })

  const hasValidClientId = computed(() => {
    const config = useRuntimeConfig()
    const id = config.public.googleClientId
    return Boolean(id && !id.includes('your-shared-web-client-id'))
  })

  function persistSession(session: PersistedSession) {
    if (!import.meta.client) return
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
    }
    catch {
      // Ignore storage errors
    }
  }

  function clearPersistedSession() {
    if (!import.meta.client) return
    try {
      sessionStorage.removeItem(SESSION_STORAGE_KEY)
    }
    catch {
      // Ignore storage errors
    }
  }

  function restoreSession() {
    if (!import.meta.client || isHydrated.value) return
    isHydrated.value = true

    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw) as Partial<PersistedSession>
      if (!parsed.accessToken || !parsed.expiresAt || !parsed.user?.sub) {
        clearPersistedSession()
        return
      }

      if (Date.now() >= parsed.expiresAt) {
        // Keep user profile visible for graceful re-auth prompt without wiping IndexedDB cache
        user.value = parsed.user
        accessToken.value = null
        expiresAt.value = 0
        needsReauth.value = true
        clearPersistedSession()
        return
      }

      accessToken.value = parsed.accessToken
      expiresAt.value = parsed.expiresAt
      user.value = parsed.user
      needsReauth.value = false
    }
    catch {
      clearPersistedSession()
    }
  }

  async function signInWithGoogle(options?: { prompt?: '' | 'consent' | 'select_account' }): Promise<boolean> {
    const config = useRuntimeConfig()
    isLoading.value = true
    errorCode.value = null

    try {
      const tokenResult = await requestGoogleAccessToken(config.public.googleClientId, {
        prompt: options?.prompt ?? 'select_account',
        hint: user.value?.email,
      })

      const profile = await fetchGoogleUserProfile(tokenResult.accessToken)

      accessToken.value = tokenResult.accessToken
      expiresAt.value = tokenResult.expiresAt
      user.value = profile
      needsReauth.value = false
      isHydrated.value = true

      persistSession({
        accessToken: tokenResult.accessToken,
        expiresAt: tokenResult.expiresAt,
        user: profile,
      })

      return true
    }
    catch (err) {
      if (err instanceof GoogleAuthError) {
        errorCode.value = err.code
      }
      else {
        errorCode.value = 'generic'
      }
      return false
    }
    finally {
      isLoading.value = false
    }
  }

  async function handleImplicitCallback(hash: string): Promise<boolean> {
    isLoading.value = true
    errorCode.value = null

    try {
      const tokenResult = parseImplicitCallbackHash(hash)
      if (!tokenResult) {
        errorCode.value = 'generic'
        return false
      }

      const profile = await fetchGoogleUserProfile(tokenResult.accessToken)
      accessToken.value = tokenResult.accessToken
      expiresAt.value = tokenResult.expiresAt
      user.value = profile
      needsReauth.value = false
      isHydrated.value = true

      persistSession({
        accessToken: tokenResult.accessToken,
        expiresAt: tokenResult.expiresAt,
        user: profile,
      })

      return true
    }
    catch (err) {
      errorCode.value = err instanceof GoogleAuthError ? err.code : 'generic'
      return false
    }
    finally {
      isLoading.value = false
    }
  }

  function markSessionExpired() {
    accessToken.value = null
    expiresAt.value = 0
    needsReauth.value = true
    clearPersistedSession()
  }

  async function logout() {
    const currentToken = accessToken.value
    const currentSub = user.value?.sub

    accessToken.value = null
    expiresAt.value = 0
    user.value = null
    needsReauth.value = false
    errorCode.value = null
    clearPersistedSession()

    if (currentSub) {
      await clearUserCache(currentSub)
    }
    if (currentToken) {
      await revokeGoogleToken(currentToken)
    }
  }

  return {
    user,
    accessToken,
    expiresAt,
    isLoading,
    isHydrated,
    needsReauth,
    errorCode,
    isAuthenticated,
    hasValidClientId,
    restoreSession,
    signInWithGoogle,
    handleImplicitCallback,
    markSessionExpired,
    logout,
  }
})
