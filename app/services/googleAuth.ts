import type { GoogleUserProfile } from '../../shared/types/application'

export const DRIVE_APPDATA_SCOPE = 'https://www.googleapis.com/auth/drive.appdata'

export const GOOGLE_WEB_SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
  DRIVE_APPDATA_SCOPE,
].join(' ')

const GIS_SCRIPT_URL = 'https://accounts.google.com/gsi/client'
const USERINFO_ENDPOINT = 'https://www.googleapis.com/oauth2/v3/userinfo'
const REVOKE_ENDPOINT = 'https://oauth2.googleapis.com/revoke'
const DEFAULT_GIS_LOAD_TIMEOUT_MS = 15000

export type GoogleAuthErrorCode =
  | 'missing_client_id'
  | 'script_failed'
  | 'popup_closed'
  | 'access_denied'
  | 'generic'

export class GoogleAuthError extends Error {
  readonly code: GoogleAuthErrorCode

  constructor(code: GoogleAuthErrorCode, message: string) {
    super(message)
    this.name = 'GoogleAuthError'
    this.code = code
  }
}

export interface GoogleTokenResult {
  accessToken: string
  expiresAt: number
  scope: string
}

interface GisTokenResponse {
  access_token?: string
  expires_in?: number | string
  scope?: string
  error?: string
  error_description?: string
}

interface GisErrorResponse {
  type?: string
  message?: string
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string
    scope: string
    callback: (response: GisTokenResponse) => void
    error_callback?: (error: GisErrorResponse) => void
  }) => GisTokenClient
  revoke: (token: string, done?: () => void) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2
      }
    }
  }
}

let gisScriptPromise: Promise<void> | null = null

export function resetGisScriptLoaderForTests(): void {
  gisScriptPromise = null
}

/**
 * Checks whether Google's granted OAuth scope list includes the mandatory `drive.appdata` permission.
 * Protects against Google Granular OAuth Consent where users uncheck Drive access.
 */
export function hasRequiredDriveScope(scope?: string): boolean {
  if (!scope) return false
  const grantedScopes = scope.trim().split(/\s+/)
  return grantedScopes.includes(DRIVE_APPDATA_SCOPE)
}

export function parseExpiresInSeconds(raw: number | string | undefined): number {
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 3600
}

export function loadGisScript(timeoutMs: number = DEFAULT_GIS_LOAD_TIMEOUT_MS): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new GoogleAuthError('script_failed', 'GIS is only available in browser'))
  }

  if (window.google?.accounts?.oauth2) {
    return Promise.resolve()
  }

  if (gisScriptPromise) {
    return gisScriptPromise
  }

  gisScriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_URL}"]`)
    let script: HTMLScriptElement

    if (existing && existing.dataset.gisState === 'loading') {
      script = existing
    }
    else {
      if (existing) {
        // Remove failed or stale <script> tag so retries never deadlock
        existing.remove()
      }
      script = document.createElement('script')
      script.src = GIS_SCRIPT_URL
      script.async = true
      script.defer = true
      script.dataset.gisState = 'loading'
    }

    let settled = false
    const timer = window.setTimeout(() => {
      if (settled) return
      settled = true
      script.dataset.gisState = 'error'
      script.remove()
      gisScriptPromise = null
      reject(new GoogleAuthError('script_failed', 'Timed out loading Google Identity Services'))
    }, timeoutMs)

    const cleanup = () => {
      window.clearTimeout(timer)
      script.removeEventListener('load', onLoad)
      script.removeEventListener('error', onError)
    }

    const onLoad = () => {
      if (settled) return
      settled = true
      cleanup()
      if (window.google?.accounts?.oauth2) {
        script.dataset.gisState = 'loaded'
        resolve()
      }
      else {
        script.dataset.gisState = 'error'
        script.remove()
        gisScriptPromise = null
        reject(new GoogleAuthError('script_failed', 'GIS loaded without oauth2 namespace'))
      }
    }

    const onError = () => {
      if (settled) return
      settled = true
      cleanup()
      script.dataset.gisState = 'error'
      script.remove()
      gisScriptPromise = null
      reject(new GoogleAuthError('script_failed', 'Failed to load Google Identity Services'))
    }

    script.addEventListener('load', onLoad, { once: true })
    script.addEventListener('error', onError, { once: true })

    if (!script.isConnected) {
      document.head.appendChild(script)
    }
  })

  return gisScriptPromise
}

export async function requestGoogleAccessToken(
  clientId: string,
  options?: { prompt?: '' | 'consent' | 'select_account'; hint?: string },
): Promise<GoogleTokenResult> {
  if (!clientId || clientId.includes('your-shared-web-client-id')) {
    throw new GoogleAuthError('missing_client_id', 'Google OAuth Client ID is not configured')
  }

  await loadGisScript()

  const oauth2 = window.google?.accounts?.oauth2
  if (!oauth2) {
    throw new GoogleAuthError('script_failed', 'Google OAuth2 client unavailable')
  }

  return new Promise<GoogleTokenResult>((resolve, reject) => {
    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: GOOGLE_WEB_SCOPES,
      callback: (response) => {
        if (response.error) {
          const code: GoogleAuthErrorCode = response.error === 'access_denied' ? 'access_denied' : 'generic'
          reject(new GoogleAuthError(code, response.error_description || response.error))
          return
        }

        if (!response.access_token) {
          reject(new GoogleAuthError('generic', 'No access token returned by Google'))
          return
        }

        // Explicitly enforce granular OAuth consent for drive.appdata
        if (!hasRequiredDriveScope(response.scope)) {
          void revokeGoogleToken(response.access_token)
          reject(new GoogleAuthError('access_denied', 'Required drive.appdata scope was not granted'))
          return
        }

        const expiresInSec = parseExpiresInSeconds(response.expires_in)
        resolve({
          accessToken: response.access_token,
          // Subtract 60s safety margin
          expiresAt: Date.now() + Math.max(expiresInSec - 60, 60) * 1000,
          scope: response.scope!,
        })
      },
      error_callback: (err) => {
        if (err.type === 'popup_closed') {
          reject(new GoogleAuthError('popup_closed', 'Google sign-in popup closed by user'))
          return
        }
        reject(new GoogleAuthError('generic', err.message || err.type || 'Google OAuth error'))
      },
    })

    tokenClient.requestAccessToken({
      prompt: options?.prompt ?? 'select_account',
      hint: options?.hint,
    })
  })
}

export async function fetchGoogleUserProfile(accessToken: string): Promise<GoogleUserProfile> {
  const response = await fetch(USERINFO_ENDPOINT, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  })

  if (!response.ok) {
    throw new GoogleAuthError('generic', `Failed to fetch Google user profile (${response.status})`)
  }

  const data = await response.json() as Partial<GoogleUserProfile>
  if (!data.sub || !data.email) {
    throw new GoogleAuthError('generic', 'Incomplete Google user profile payload')
  }

  return {
    sub: data.sub,
    email: data.email,
    name: data.name || data.email,
    picture: data.picture,
  }
}

export async function revokeGoogleToken(accessToken: string): Promise<void> {
  if (!accessToken || typeof window === 'undefined') return

  const oauth2 = window.google?.accounts?.oauth2
  if (oauth2) {
    await new Promise<void>((resolve) => {
      oauth2.revoke(accessToken, () => resolve())
    })
    return
  }

  try {
    await fetch(REVOKE_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ token: accessToken }),
    })
  }
  catch {
    // Best-effort revoke
  }
}
