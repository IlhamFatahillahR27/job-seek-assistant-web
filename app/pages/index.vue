<script setup lang="ts">
const { t } = useI18n()
const config = useRuntimeConfig()

useSeoMeta({
  title: () => t('landing.meta.title'),
  ogTitle: () => t('landing.meta.title'),
  description: () => t('landing.meta.description'),
  ogDescription: () => t('landing.meta.description'),
  ogImage: () => `${config.public.siteUrl}/og-image.png`,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/png',
  ogType: 'website',
  twitterCard: 'summary_large_image',
})
</script>

<template>
  <div>
    <LandingHero />
    <LandingPortals />
    <LandingFeatures />
    <LandingHowItWorks />
    <LandingScreenshots />
    <LandingPrivacy />
    <LandingFaq />
    <LandingFinalCta />
  </div>
</template>
