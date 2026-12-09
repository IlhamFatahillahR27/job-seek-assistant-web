import tailwindcss from '@tailwindcss/vite'

const siteUrl = (process.env.NUXT_PUBLIC_SITE_URL || 'https://jobseekassistant.pages.dev').replace(/\/+$/, '')

const baseSecurityHeaders: Record<string, string> = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/client",
    "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
    "img-src 'self' data: https://*.googleusercontent.com https://i.ytimg.com https://img.youtube.com",
    "font-src 'self' data:",
    "connect-src 'self' https://www.googleapis.com https://oauth2.googleapis.com https://accounts.google.com",
    'frame-src https://accounts.google.com https://www.youtube-nocookie.com https://www.youtube.com',
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
  ].join('; '),
}

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/i18n',
    '@pinia/nuxt',
    '@nuxtjs/seo',
  ],

  css: ['~/assets/css/main.css'],

  vite: {
    plugins: [tailwindcss()],
  },

  typescript: {
    strict: true,
    typeCheck: false,
  },

  runtimeConfig: {
    public: {
      googleClientId: process.env.NUXT_PUBLIC_GOOGLE_CLIENT_ID || '',
      siteUrl,
      extensionVersion: process.env.NUXT_PUBLIC_EXTENSION_VERSION || '1.3.0',
      edgeStoreUrl: process.env.NUXT_PUBLIC_EDGE_STORE_URL || 'https://microsoftedge.microsoft.com/addons/',
      githubRepoUrl: process.env.NUXT_PUBLIC_GITHUB_REPO_URL || 'https://github.com/IlhamFatahillahR27/job-seek-assistant',
      supportEmail: process.env.NUXT_PUBLIC_SUPPORT_EMAIL || 'ilhamfatahillahr@gmail.com',
      guideVideoIdUrl: process.env.NUXT_PUBLIC_GUIDE_VIDEO_ID_URL || '',
      guideVideoEnUrl: process.env.NUXT_PUBLIC_GUIDE_VIDEO_EN_URL || '',
    },
  },

  site: {
    url: siteUrl,
    name: 'Job Seek Assistant',
    defaultLocale: 'id',
  },

  ogImage: {
    enabled: false,
  },

  robots: {
    disallow: ['/dashboard', '/en/dashboard', '/auth', '/en/auth', '/login', '/en/login'],
  },

  sitemap: {
    zeroRuntime: true,
    exclude: ['/dashboard/**', '/en/dashboard/**', '/auth/**', '/en/auth/**', '/login', '/en/login'],
  },

  i18n: {
    baseUrl: siteUrl,
    langDir: 'locales',
    defaultLocale: 'id',
    strategy: 'prefix_except_default',
    detectBrowserLanguage: {
      useCookie: true,
      cookieKey: 'jsa_locale',
      redirectOn: 'root',
      fallbackLocale: 'id',
    },
    locales: [
      { code: 'id', language: 'id-ID', name: 'Bahasa Indonesia', file: 'id.json' },
      { code: 'en', language: 'en-US', name: 'English', file: 'en.json' },
    ],
  },

  routeRules: {
    '/**': { headers: baseSecurityHeaders },
    '/': { prerender: true },
    '/en': { prerender: true },
    '/privacy': { prerender: true },
    '/en/privacy': { prerender: true },
    '/terms': { prerender: true },
    '/en/terms': { prerender: true },
    '/login': { ssr: false, robots: false },
    '/en/login': { ssr: false, robots: false },
    '/auth/**': { ssr: false, robots: false },
    '/en/auth/**': { ssr: false, robots: false },
    '/dashboard': { ssr: false, robots: false },
    '/dashboard/**': { ssr: false, robots: false },
    '/en/dashboard': { ssr: false, robots: false },
    '/en/dashboard/**': { ssr: false, robots: false },
  },

  nitro: {
    preset: process.env.NITRO_PRESET || 'cloudflare_module',
    prerender: {
      autoSubfolderIndex: false,
      routes: ['/', '/en', '/privacy', '/en/privacy', '/terms', '/en/terms', '/robots.txt'],
    },
  },

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
      script: [
        {
          src: '/theme-init.js',
          tagPosition: 'head',
        },
      ],
    },
  },
})
