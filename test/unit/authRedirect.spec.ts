import { describe, expect, it } from 'vitest'
import { sanitizeRedirectPath } from '../../app/utils/authRedirect'

describe('sanitizeRedirectPath', () => {
  const fallback = '/dashboard'
  const origin = 'https://jobseekassistant.pages.dev'

  it('allows valid internal dashboard routes including query strings and hashes', () => {
    expect(sanitizeRedirectPath('/dashboard/applications?date=2026-12-08', fallback, origin))
      .toBe('/dashboard/applications?date=2026-12-08')
    expect(sanitizeRedirectPath('/en/dashboard/settings#sync', fallback, origin))
      .toBe('/en/dashboard/settings#sync')
  })

  it('rejects protocol-relative, external URLs, and backslash open-redirect vectors', () => {
    expect(sanitizeRedirectPath('//evil.com/phish', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/\\evil.com', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/%5cevil.com', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/%2fevil.com', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('https://evil.com/dashboard', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('javascript:alert(1)', fallback, origin)).toBe(fallback)
  })

  it('rejects redirect loops back to login or auth callback routes', () => {
    expect(sanitizeRedirectPath('/login', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/en/login?redirect=/dashboard', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/auth/callback', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/en/auth/callback', fallback, origin)).toBe(fallback)
  })

  it('returns fallback for non-string, empty, or control-character inputs', () => {
    expect(sanitizeRedirectPath(undefined, fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('', fallback, origin)).toBe(fallback)
    expect(sanitizeRedirectPath('/dashboard\r\nSet-Cookie:x=1', fallback, origin)).toBe(fallback)
  })
})
