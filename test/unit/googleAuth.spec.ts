import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DRIVE_APPDATA_SCOPE,
  GOOGLE_WEB_SCOPES,
  GoogleAuthError,
  hasRequiredDriveScope,
  loadGisScript,
  parseExpiresInSeconds,
  requestGoogleAccessToken,
  resetGisScriptLoaderForTests,
  revokeGoogleToken,
} from '../../app/services/googleAuth'

describe('googleAuth service', () => {
  beforeEach(() => {
    resetGisScriptLoaderForTests()
    document.head.innerHTML = ''
    delete window.google
    vi.restoreAllMocks()
  })

  afterEach(() => {
    resetGisScriptLoaderForTests()
    document.head.innerHTML = ''
    delete window.google
    vi.useRealTimers()
  })

  it('validates mandatory drive.appdata scope on granular OAuth consent', () => {
    expect(hasRequiredDriveScope(GOOGLE_WEB_SCOPES)).toBe(true)
    expect(hasRequiredDriveScope(`openid email profile ${DRIVE_APPDATA_SCOPE}`)).toBe(true)
    expect(hasRequiredDriveScope('https://www.googleapis.com/auth/userinfo.email')).toBe(false)
    expect(hasRequiredDriveScope('')).toBe(false)
    expect(hasRequiredDriveScope(undefined)).toBe(false)
  })

  it('parses expires_in safely with fallback for NaN or invalid values', () => {
    expect(parseExpiresInSeconds(3599)).toBe(3599)
    expect(parseExpiresInSeconds('1800')).toBe(1800)
    expect(parseExpiresInSeconds('not-a-number')).toBe(3600)
    expect(parseExpiresInSeconds(-10)).toBe(3600)
    expect(parseExpiresInSeconds(undefined)).toBe(3600)
  })

  it('removes failed GIS script tag on error so subsequent retries do not deadlock', async () => {
    const insertedScripts: HTMLScriptElement[] = []
    vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLScriptElement) {
        insertedScripts.push(node)
      }
      return node
    })

    const firstAttempt = loadGisScript(5000)
    const firstScript = insertedScripts[0]
    expect(firstScript).toBeTruthy()
    expect(firstScript?.dataset.gisState).toBe('loading')
    const removeSpy = vi.spyOn(firstScript!, 'remove')

    firstScript!.dispatchEvent(new Event('error'))
    await expect(firstAttempt).rejects.toMatchObject({
      name: 'GoogleAuthError',
      code: 'script_failed',
    })
    expect(removeSpy).toHaveBeenCalledTimes(1)

    // Second attempt inserts a fresh script and succeeds when oauth2 namespace appears
    const secondAttempt = loadGisScript(5000)
    const secondScript = insertedScripts[1]
    expect(secondScript).toBeTruthy()
    expect(secondScript).not.toBe(firstScript)

    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn(),
          revoke: vi.fn(),
        },
      },
    }
    secondScript!.dispatchEvent(new Event('load'))
    await expect(secondAttempt).resolves.toBeUndefined()
  })

  it('times out loadGisScript and cleans up hanging script element', async () => {
    vi.useFakeTimers()
    const insertedScripts: HTMLScriptElement[] = []
    vi.spyOn(document.head, 'appendChild').mockImplementation(<T extends Node>(node: T): T => {
      if (node instanceof HTMLScriptElement) {
        insertedScripts.push(node)
      }
      return node
    })

    const attempt = loadGisScript(200)
    const script = insertedScripts[0]!
    const removeSpy = vi.spyOn(script, 'remove')

    const rejection = expect(attempt).rejects.toMatchObject({
      name: 'GoogleAuthError',
      code: 'script_failed',
    })
    await vi.advanceTimersByTimeAsync(250)
    await rejection
    expect(removeSpy).toHaveBeenCalledTimes(1)
  })

  it('rejects token response with access_denied when drive.appdata scope was unchecked', async () => {
    const revokeMock = vi.fn((_tok: string, done?: () => void) => done?.())
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn(config => ({
            requestAccessToken: () => {
              config.callback({
                access_token: 'partial-token',
                expires_in: 3600,
                scope: 'https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile',
              })
            },
          })),
          revoke: revokeMock,
        },
      },
    }

    await expect(requestGoogleAccessToken('valid-client-id.apps.googleusercontent.com')).rejects.toEqual(
      expect.objectContaining({
        name: 'GoogleAuthError',
        code: 'access_denied',
      }),
    )
    expect(revokeMock).toHaveBeenCalledWith('partial-token', expect.any(Function))
  })

  it('resolves token when drive.appdata scope is granted', async () => {
    window.google = {
      accounts: {
        oauth2: {
          initTokenClient: vi.fn(config => ({
            requestAccessToken: () => {
              config.callback({
                access_token: 'good-token',
                expires_in: '3600',
                scope: GOOGLE_WEB_SCOPES,
              })
            },
          })),
          revoke: vi.fn(),
        },
      },
    }

    const result = await requestGoogleAccessToken('valid-client-id.apps.googleusercontent.com')
    expect(result.accessToken).toBe('good-token')
    expect(result.expiresAt).toBeGreaterThan(Date.now())
    expect(result.scope).toContain(DRIVE_APPDATA_SCOPE)
  })

  it('sends fallback token revocation via POST form body (never URL query string)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('', { status: 200 }))

    await revokeGoogleToken('secret-access-token')

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0]!
    expect(String(url)).toBe('https://oauth2.googleapis.com/revoke')
    expect(String(url)).not.toContain('secret-access-token')
    expect(init?.method).toBe('POST')
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/x-www-form-urlencoded')
    expect(String(init?.body)).toBe('token=secret-access-token')
  })

  it('throws missing_client_id for placeholder client IDs', async () => {
    await expect(
      requestGoogleAccessToken('your-shared-web-client-id.apps.googleusercontent.com'),
    ).rejects.toBeInstanceOf(GoogleAuthError)
  })
})
