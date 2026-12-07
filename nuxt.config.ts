import tailwindcss from '@tailwindcss/vite'

const siteUrl = process.env.NUXT_PUBLIC_SITE_URL || 'https://jobseekassistant.pages.dev'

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
    disallow: ['/dashboard', '/en/dashboard', '/auth', '/login', '/en/login'],
  },

  sitemap: {
    zeroRuntime: true,
    exclude: ['/dashboard/**', '/en/dashboard/**', '/auth/**', '/login', '/en/login'],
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
    '/': { prerender: true },
    '/en': { prerender: true },
    '/privacy': { prerender: true },
    '/en/privacy': { prerender: true },
    '/terms': { prerender: true },
    '/en/terms': { prerender: true },
    '/login': { ssr: false, robots: false },
    '/en/login': { ssr: false, robots: false },
    '/auth/callback': { ssr: false, robots: false },
    '/dashboard': { ssr: false, robots: false },
    '/dashboard/**': { ssr: false, robots: false },
    '/en/dashboard': { ssr: false, robots: false },
    '/en/dashboard/**': { ssr: false, robots: false },
  },

  nitro: {
    preset: process.env.NITRO_PRESET || 'cloudflare_pages',
    prerender: {
      autoSubfolderIndex: false,
      routes: ['/', '/en', '/privacy', '/en/privacy', '/terms', '/en/terms'],
    },
  },

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
      ],
      script: [
        {
          innerHTML: `(function(){try{var t=localStorage.getItem('jsa_theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`,
          tagPosition: 'head',
        },
      ],
    },
  },
})
