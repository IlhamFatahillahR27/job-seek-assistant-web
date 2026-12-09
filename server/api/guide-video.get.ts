import {
  extractYoutubeDurationSeconds,
  extractYoutubeIdFromUrl,
} from '../../shared/utils/videoDuration'

interface CachedDuration {
  seconds: number | null
  expiresAt: number
}

const SUCCESS_TTL_MS = 60 * 60 * 1000 // 1 hour
const FAILURE_TTL_MS = 5 * 60 * 1000 // 5 minutes
const durationCache = new Map<string, CachedDuration>()

async function fetchYoutubeDurationSeconds(videoId: string): Promise<number | null> {
  const now = Date.now()
  const cached = durationCache.get(videoId)
  if (cached && cached.expiresAt > now) {
    return cached.seconds
  }

  try {
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 4500)

    const response = await fetch(`https://www.youtube.com/watch?v=${videoId}&hl=en`, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
        'Cookie': 'CONSENT=YES+cb.20210328-17-p0.en+FX+667',
      },
    })

    clearTimeout(timeoutId)

    if (!response.ok) {
      durationCache.set(videoId, { seconds: null, expiresAt: now + FAILURE_TTL_MS })
      return null
    }

    const html = await response.text()
    const seconds = extractYoutubeDurationSeconds(html)
    durationCache.set(videoId, {
      seconds,
      expiresAt: now + (seconds ? SUCCESS_TTL_MS : FAILURE_TTL_MS),
    })
    return seconds
  }
  catch {
    durationCache.set(videoId, { seconds: null, expiresAt: now + FAILURE_TTL_MS })
    return null
  }
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const cfEnv = (event.context.cloudflare?.env ?? {}) as Record<string, unknown>

  const readEnv = (key: string): string => {
    const fromCloudflare = cfEnv[key]
    if (typeof fromCloudflare === 'string' && fromCloudflare.trim()) {
      return fromCloudflare.trim()
    }
    const fromProcess = process.env[key]
    if (typeof fromProcess === 'string' && fromProcess.trim()) {
      return fromProcess.trim()
    }
    return ''
  }

  const idUrl = (config.public.guideVideoIdUrl || '').trim() || readEnv('NUXT_PUBLIC_GUIDE_VIDEO_ID_URL')
  const enUrl = (config.public.guideVideoEnUrl || '').trim() || readEnv('NUXT_PUBLIC_GUIDE_VIDEO_EN_URL')

  const idVideoId = extractYoutubeIdFromUrl(idUrl)
  const enVideoId = extractYoutubeIdFromUrl(enUrl)

  let idDurationSeconds: number | null = null
  let enDurationSeconds: number | null = null

  if (idVideoId && enVideoId && idVideoId === enVideoId) {
    const sharedDuration = await fetchYoutubeDurationSeconds(idVideoId)
    idDurationSeconds = sharedDuration
    enDurationSeconds = sharedDuration
  }
  else {
    const [idDur, enDur] = await Promise.all([
      idVideoId ? fetchYoutubeDurationSeconds(idVideoId) : Promise.resolve(null),
      enVideoId ? fetchYoutubeDurationSeconds(enVideoId) : Promise.resolve(null),
    ])
    idDurationSeconds = idDur
    enDurationSeconds = enDur
  }

  const hasResolvedDuration = idDurationSeconds !== null || enDurationSeconds !== null
  const maxAge = hasResolvedDuration ? 3600 : 300
  setHeader(event, 'Cache-Control', `public, max-age=${maxAge}, s-maxage=${maxAge}`)

  return {
    idUrl,
    enUrl,
    idDurationSeconds,
    enDurationSeconds,
  }
})
