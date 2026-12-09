import {
  extractYoutubeIdFromUrl,
  formatVideoDuration,
} from '../../shared/utils/videoDuration'

export { formatVideoDuration }

export interface ResolvedGuideVideoUrl {
  url: string | null
  isFallbackLocale: boolean
  resolvedLocale: 'id' | 'en' | null
}

export type ParsedVideoSource =
  | {
    kind: 'youtube'
    videoId: string
    embedUrl: string
    thumbnailUrl: string
  }
  | {
    kind: 'direct'
    src: string
  }

export interface GuideChapter {
  id: string
  seconds: number
  timestampLabel: string
  titleKey: string
  descriptionKey: string
}

export const GUIDE_CHAPTERS: readonly GuideChapter[] = [
  {
    id: 'install',
    seconds: 0,
    timestampLabel: '00:00',
    titleKey: 'guide.chapters.install.title',
    descriptionKey: 'guide.chapters.install.description',
  },
  {
    id: 'cv',
    seconds: 35,
    timestampLabel: '00:35',
    titleKey: 'guide.chapters.cv.title',
    descriptionKey: 'guide.chapters.cv.description',
  },
  {
    id: 'analyze',
    seconds: 75,
    timestampLabel: '01:15',
    titleKey: 'guide.chapters.analyze.title',
    descriptionKey: 'guide.chapters.analyze.description',
  },
  {
    id: 'apply',
    seconds: 125,
    timestampLabel: '02:05',
    titleKey: 'guide.chapters.apply.title',
    descriptionKey: 'guide.chapters.apply.description',
  },
  {
    id: 'dashboard',
    seconds: 170,
    timestampLabel: '02:50',
    titleKey: 'guide.chapters.dashboard.title',
    descriptionKey: 'guide.chapters.dashboard.description',
  },
] as const

function cleanEnvUrl(value?: string): string | null {
  const trimmed = value?.trim()
  if (!trimmed) return null
  // Ignore obvious placeholder values from docs/.env.example
  if (trimmed.includes('YOUR_VIDEO_ID')) return null
  return trimmed
}

export function resolveGuideVideoUrl(
  locale: string,
  idUrl?: string,
  enUrl?: string,
): ResolvedGuideVideoUrl {
  const cleanId = cleanEnvUrl(idUrl)
  const cleanEn = cleanEnvUrl(enUrl)
  const isEn = locale === 'en'

  if (isEn) {
    if (cleanEn) return { url: cleanEn, isFallbackLocale: false, resolvedLocale: 'en' }
    if (cleanId) return { url: cleanId, isFallbackLocale: true, resolvedLocale: 'id' }
    return { url: null, isFallbackLocale: false, resolvedLocale: null }
  }

  if (cleanId) return { url: cleanId, isFallbackLocale: false, resolvedLocale: 'id' }
  if (cleanEn) return { url: cleanEn, isFallbackLocale: true, resolvedLocale: 'en' }
  return { url: null, isFallbackLocale: false, resolvedLocale: null }
}

export function extractYoutubeVideoId(rawUrl: string): string | null {
  return extractYoutubeIdFromUrl(rawUrl)
}

export interface YoutubeEmbedOptions {
  enableJsApi?: boolean
  origin?: string
}

export function buildYoutubeEmbedUrl(
  videoId: string,
  startSeconds = 0,
  autoplay = true,
  options?: YoutubeEmbedOptions,
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
  })
  if (autoplay) {
    params.set('autoplay', '1')
  }
  if (startSeconds > 0) {
    params.set('start', String(Math.floor(startSeconds)))
  }
  if (options?.enableJsApi) {
    params.set('enablejsapi', '1')
    if (options.origin) {
      params.set('origin', options.origin)
    }
  }
  return `https://www.youtube-nocookie.com/embed/${videoId}?${params.toString()}`
}

export function buildYoutubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`
}

export function buildYoutubePlayerCommand(
  func: 'seekTo' | 'playVideo' | 'pauseVideo',
  args: unknown[] = [],
): string {
  return JSON.stringify({
    event: 'command',
    func,
    args,
  })
}

export function parseVideoSource(rawUrl?: string | null): ParsedVideoSource | null {
  if (!rawUrl) return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null

  const youtubeId = extractYoutubeVideoId(trimmed)
  if (youtubeId) {
    return {
      kind: 'youtube',
      videoId: youtubeId,
      embedUrl: buildYoutubeEmbedUrl(youtubeId, 0, true),
      thumbnailUrl: `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`,
    }
  }

  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    if (/\.(mp4|webm|ogg)$/i.test(parsed.pathname)) {
      return {
        kind: 'direct',
        src: parsed.toString(),
      }
    }
    return null
  }
  catch {
    return null
  }
}
