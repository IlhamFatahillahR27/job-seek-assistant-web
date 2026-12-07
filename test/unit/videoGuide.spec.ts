import { describe, expect, it } from 'vitest'
import {
  buildYoutubeEmbedUrl,
  extractYoutubeVideoId,
  parseVideoSource,
  resolveGuideVideoUrl,
} from '../../app/utils/videoGuide'

describe('videoGuide utilities', () => {
  it('resolves bilingual video URLs with automatic single-language fallback and ignores placeholders', () => {
    const idUrl = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'
    const enUrl = 'https://youtu.be/M7lc1UVf-VE'

    expect(resolveGuideVideoUrl('id', idUrl, enUrl)).toEqual({
      url: idUrl,
      isFallbackLocale: false,
      resolvedLocale: 'id',
    })
    expect(resolveGuideVideoUrl('en', idUrl, enUrl)).toEqual({
      url: enUrl,
      isFallbackLocale: false,
      resolvedLocale: 'en',
    })
    // Fallback when EN URL is empty
    expect(resolveGuideVideoUrl('en', idUrl, '')).toEqual({
      url: idUrl,
      isFallbackLocale: true,
      resolvedLocale: 'id',
    })
    // Ignores placeholder string
    expect(resolveGuideVideoUrl('id', 'https://www.youtube-nocookie.com/embed/YOUR_VIDEO_ID_ID', '')).toEqual({
      url: null,
      isFallbackLocale: false,
      resolvedLocale: null,
    })
  })

  it('normalizes YouTube URLs into privacy-enhanced youtube-nocookie embeds with chapter start', () => {
    expect(extractYoutubeVideoId('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10s')).toBe('dQw4w9WgXcQ')
    expect(extractYoutubeVideoId('https://youtu.be/M7lc1UVf-VE')).toBe('M7lc1UVf-VE')
    expect(extractYoutubeVideoId('https://www.youtube-nocookie.com/embed/M7lc1UVf-VE')).toBe('M7lc1UVf-VE')

    const parsed = parseVideoSource('https://youtu.be/M7lc1UVf-VE')
    expect(parsed).toEqual({
      kind: 'youtube',
      videoId: 'M7lc1UVf-VE',
      embedUrl: 'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0&modestbranding=1&autoplay=1',
      thumbnailUrl: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
    })

    expect(buildYoutubeEmbedUrl('M7lc1UVf-VE', 75, true)).toBe(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0&modestbranding=1&autoplay=1&start=75',
    )
  })

  it('supports direct MP4/WebM sources and rejects unsafe or unsupported URLs', () => {
    expect(parseVideoSource('https://cdn.example.com/guide/demo.mp4')).toEqual({
      kind: 'direct',
      src: 'https://cdn.example.com/guide/demo.mp4',
    })
    expect(parseVideoSource('javascript:alert(1)')).toBeNull()
    expect(parseVideoSource('https://example.com/not-a-video')).toBeNull()
  })
})
