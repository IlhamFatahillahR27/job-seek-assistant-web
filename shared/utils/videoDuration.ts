const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/

export function extractYoutubeIdFromUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null

    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    let candidate: string | null = null

    if (host === 'youtu.be') {
      candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null
    }
    else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      const segments = parsed.pathname.split('/').filter(Boolean)
      if (segments[0] === 'embed' || segments[0] === 'shorts' || segments[0] === 'v') {
        candidate = segments[1] ?? null
      }
      else if (parsed.pathname === '/watch') {
        candidate = parsed.searchParams.get('v')
      }
    }

    return candidate && YOUTUBE_ID_REGEX.test(candidate) ? candidate : null
  }
  catch {
    return null
  }
}

export function parseIso8601DurationSeconds(iso?: string | null): number | null {
  if (!iso) return null
  const match = iso.trim().match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i)
  if (!match) return null

  const hours = match[1] ? Number.parseInt(match[1], 10) : 0
  const minutes = match[2] ? Number.parseInt(match[2], 10) : 0
  const seconds = match[3] ? Number.parseInt(match[3], 10) : 0
  const total = hours * 3600 + minutes * 60 + seconds
  return total > 0 ? total : null
}

export function extractYoutubeDurationSeconds(html: string): number | null {
  if (!html) return null

  const lengthMatch = html.match(/"lengthSeconds":"(\d+)"/)
  if (lengthMatch?.[1]) {
    const secs = Number.parseInt(lengthMatch[1], 10)
    if (Number.isFinite(secs) && secs > 0) return secs
  }

  const metaMatch = html.match(/itemprop="duration"\s+content="([^"]+)"/i)
    ?? html.match(/content="([^"]+)"\s+itemprop="duration"/i)
  if (metaMatch?.[1]) {
    const secs = parseIso8601DurationSeconds(metaMatch[1])
    if (secs) return secs
  }

  const approxMatch = html.match(/"approxDurationMs":"(\d+)"/)
  if (approxMatch?.[1]) {
    const ms = Number.parseInt(approxMatch[1], 10)
    const secs = Math.round(ms / 1000)
    if (Number.isFinite(secs) && secs > 0) return secs
  }

  return null
}

export function formatVideoDuration(totalSeconds?: number | null): string | null {
  if (typeof totalSeconds !== 'number' || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return null
  }

  const rounded = Math.round(totalSeconds)
  const hours = Math.floor(rounded / 3600)
  const minutes = Math.floor((rounded % 3600) / 60)
  const seconds = rounded % 60

  const secStr = String(seconds).padStart(2, '0')
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${secStr}`
  }
  return `${minutes}:${secStr}`
}
