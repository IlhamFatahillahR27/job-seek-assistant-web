const BLOCKED_REDIRECT_PREFIXES = [
  '/login',
  '/en/login',
  '/auth',
  '/en/auth',
]

/**
 * Validates an internal post-login redirect target against Open Redirect vectors
 * (protocol-relative `//`, backslash `/\`, control characters, external origins, and auth loop routes).
 */
export function sanitizeRedirectPath(
  raw: unknown,
  fallback: string,
  origin: string = 'https://app.local',
): string {
  if (typeof raw !== 'string') return fallback

  const trimmed = raw.trim()
  if (!trimmed) return fallback

  // Must start with a single slash, never `//`, `/\`, or contain backslashes / control chars
  if (!/^\/(?![/\\])/.test(trimmed)) return fallback
  if (trimmed.includes('\\') || /[\u0000-\u001F\u007F]/.test(trimmed)) return fallback

  // Reject percent-encoded backslashes or double slashes
  const lowered = trimmed.toLowerCase()
  if (lowered.includes('%5c') || lowered.startsWith('/%2f') || lowered.startsWith('/%5c')) {
    return fallback
  }

  try {
    const base = new URL(origin)
    const resolved = new URL(trimmed, base)
    if (resolved.origin !== base.origin) {
      return fallback
    }

    const normalizedPath = resolved.pathname
    if (
      BLOCKED_REDIRECT_PREFIXES.some(
        prefix => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`),
      )
    ) {
      return fallback
    }

    return `${resolved.pathname}${resolved.search}${resolved.hash}`
  }
  catch {
    return fallback
  }
}
