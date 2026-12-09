import { describe, expect, it } from 'vitest'
import {
  buildYoutubeEmbedUrl,
  buildYoutubePlayerCommand,
  buildYoutubeWatchUrl,
  extractYoutubeVideoId,
  formatVideoDuration,
  parseVideoSource,
  resolveGuideVideoUrl,
} from '../../app/utils/videoGuide'
import {
  extractYoutubeDurationSeconds,
  parseIso8601DurationSeconds,
} from '../../shared/utils/videoDuration'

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

    expect(buildYoutubeEmbedUrl('M7lc1UVf-VE', 35, true, { enableJsApi: true, origin: 'https://example.com' })).toBe(
      'https://www.youtube-nocookie.com/embed/M7lc1UVf-VE?rel=0&modestbranding=1&autoplay=1&start=35&enablejsapi=1&origin=https%3A%2F%2Fexample.com',
    )

    expect(buildYoutubeWatchUrl('M7lc1UVf-VE')).toBe('https://www.youtube.com/watch?v=M7lc1UVf-VE')
    expect(buildYoutubePlayerCommand('seekTo', [75, true])).toBe(
      JSON.stringify({ event: 'command', func: 'seekTo', args: [75, true] }),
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

  it('extracts and formats real YouTube video durations cleanly', () => {
    expect(parseIso8601DurationSeconds('PT0M31S')).toBe(31)
    expect(parseIso8601DurationSeconds('PT2M5S')).toBe(125)
    expect(parseIso8601DurationSeconds('PT1H2M3S')).toBe(3723)
    expect(parseIso8601DurationSeconds('invalid')).toBeNull()

    expect(extractYoutubeDurationSeconds('{"lengthSeconds":"31"}')).toBe(31)
    expect(extractYoutubeDurationSeconds('<meta itemprop="duration" content="PT1M42S">')).toBe(102)
    expect(extractYoutubeDurationSeconds('{"approxDurationMs":"30999"}')).toBe(31)
    expect(extractYoutubeDurationSeconds('<html>no duration</html>')).toBeNull()

    expect(formatVideoDuration(31)).toBe('0:31')
    expect(formatVideoDuration(125)).toBe('2:05')
    expect(formatVideoDuration(3665)).toBe('1:01:05')
    expect(formatVideoDuration(0)).toBeNull()
    expect(formatVideoDuration(null)).toBeNull()
  })
})
