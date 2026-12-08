# Job Seek Assistant — Web (Landing Page & Application Dashboard)

Bilingual (**Indonesian** & **English**) public landing page and privacy-first job application tracking dashboard for the **Job Seek Assistant** ecosystem.

Built with **Nuxt 4**, **Vue 3**, **TypeScript**, **Tailwind CSS v4**, and **Pinia**, it operates on a **Zero-External-Database** architecture—syncing job application history directly with your own Google Drive (`appDataFolder`) alongside the [Job Seek Assistant Browser Extension](https://github.com/IlhamFatahillahR27/job-seek-assistant) (`>= v1.3.0`).

---

## Key Features

### Public Landing Page (Prerendered SSG)
- **Bilingual (`id` / `en`) & Theme Support:** Powered by `@nuxtjs/i18n` (`prefix_except_default`: `/` for Indonesian, `/en` for English) with persistent Light & Dark mode.
- **Product Showcase:** Interactive Hero mockup, supported job portals strip (LinkedIn, Glints, Jobstreet/SEEK, Indeed, Instagram Vision AI, custom career sites), feature overview, 4-step workflow, interactive screenshot gallery with lightbox, privacy & open-source transparency section, and FAQ accordion.
- **Embedded Extension Guide Video (`<ExtensionGuideVideo />`):** Privacy-enhanced YouTube (`youtube-nocookie.com`) and direct MP4/WebM support with click-to-play lazy facade, bilingual URL fallback, interactive chapter timestamps, and a graceful visual step-card fallback when video URLs are not yet configured.
- **SEO & Legal Pages:** Prerendered `/privacy` (`/en/privacy`) and `/terms` (`/en/terms`) pages, automatic `sitemap.xml` and `robots.txt` via `@nuxtjs/seo` (excluding private `/dashboard/**`, `/login`, and `/auth/**` routes).

### Web Dashboard (Client-Side SPA)
- **Least-Privilege Google OAuth 2.0:** Client-side sign-in via Google Identity Services (GIS) requesting only non-sensitive scopes (`userinfo.email`, `userinfo.profile`, `drive.appdata`).
- **Local-First Sync Engine:** Instant render from browser IndexedDB (`idb-keyval`) with background Google Drive `appDataFolder` sync, `modifiedTime` optimistic concurrency checks, per-record Last-Write-Wins (`updatedAt`) conflict merging, soft deletes, offline banner support, and graceful HTTP `401` re-authentication without wiping local data.
- **KPI Cards & Streak Tracking:** Daily, monthly, and yearly timeframe views showing total applications, current & longest application streaks, average AI match score, and active pipeline / response rate.
- **1-Year Activity Heatmap:** GitHub-style contribution grid supporting rolling 12-month or calendar-year views, local-timezone (`appliedDateLocal`) bucketing, 5 intensity levels (Light & Dark), hover tooltips, and click-to-filter navigation.
- **Application History & AI Analysis Details:** Real-time search, multi-facet filtering (status, platform, AI analysis availability, date), sorting, inline pipeline status updates (`applied`, `screening`, `interview`, `technical_test`, `offer`, `rejected`, `no_response`), slide-over detail drawer & dedicated detail page displaying full AI Match Analysis (score, matched skills with CV evidence, missing skills with mitigation advice, interview tips), Gmail dispatch metadata, personal notes, and manual application entry with deduplication checks.
- **Interactive Onboarding Tour & Settings:** Spotlight user guide tour (`DashboardTour`) and account/sync settings page (`/dashboard/settings`) with manual sync trigger, theme/locale controls, and clean token revocation on logout.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | [Nuxt 4](https://nuxt.com/) (Vue 3 + TypeScript strict) |
| Styling & Icons | [Tailwind CSS v4](https://tailwindcss.com/) (`@tailwindcss/vite`) + [`lucide-vue-next`](https://lucide.dev/) |
| State Management | [Pinia](https://pinia.vuejs.org/) (`@pinia/nuxt`) |
| Internationalization | [`@nuxtjs/i18n`](https://i18n.nuxtjs.org/) (`id` default, `en` at `/en`) |
| SEO | [`@nuxtjs/seo`](https://nuxtseo.com/) (sitemap, robots, meta) |
| Client Cache | [`idb-keyval`](https://github.com/jakearchibald/idb-keyval) (IndexedDB) |
| Testing | [Vitest](https://vitest.dev/) + `happy-dom` |
| Hosting | Cloudflare Pages (`cloudflare_pages` Nitro preset, primary) / Vercel (`vercel` fallback) |

---

## Architecture & Rendering Strategy

This app uses Nuxt **Hybrid Rendering** (`routeRules` in [`nuxt.config.ts`](./nuxt.config.ts)) to combine zero-cost CDN performance for SEO pages with fully client-side Drive API communication for the dashboard:

| Route (ID Default) | Route (EN) | Render Mode | Access |
| :--- | :--- | :--- | :--- |
| `/` | `/en` | **SSG (`prerender: true`)** | Public |
| `/privacy` | `/en/privacy` | **SSG (`prerender: true`)** | Public |
| `/terms` | `/en/terms` | **SSG (`prerender: true`)** | Public |
| `/login` | `/en/login` | **CSR (`ssr: false`)** | Public |
| `/auth/callback` | `/en/auth/callback` | **CSR (`ssr: false`)** | Public |
| `/dashboard` | `/en/dashboard` | **CSR (`ssr: false`)** | Authenticated |
| `/dashboard/applications` | `/en/dashboard/applications` | **CSR (`ssr: false`)** | Authenticated |
| `/dashboard/applications/:id` | `/en/dashboard/applications/:id` | **CSR (`ssr: false`)** | Authenticated |
| `/dashboard/guide` | `/en/dashboard/guide` | **CSR (`ssr: false`)** | Authenticated |
| `/dashboard/settings` | `/en/dashboard/settings` | **CSR (`ssr: false`)** | Authenticated |

### Shared `appDataFolder` Data Contract (`schemaVersion: 1`)

Both this Web App and the Browser Extension (`>= v1.3.0`) read and write identical JSON files inside the user's hidden Google Drive `appDataFolder` (see [`shared/types/application.ts`](./shared/types/application.ts)):

- `jsa-summary-index.v1.json` — Lightweight summary index for Heatmap daily counts, KPI metrics, active years, and anti-duplication (`dedupeMap`).
- `jsa-applications-YYYY.v1.json` — Yearly archive containing full `JobApplicationRecord` entries, optional AI analysis snapshots, Gmail dispatch metadata, and personal notes.

> **Important:** Google isolates `appDataFolder` per OAuth Client ID. You **must** configure `NUXT_PUBLIC_GOOGLE_CLIENT_ID` with the **exact same Web Application OAuth Client ID** used as `VITE_GOOGLE_CLIENT_ID` in the Browser Extension; otherwise, records logged from the Extension will not appear in the Web Dashboard.

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20` and **npm**
- A **Google Cloud** project with **Google Drive API** enabled and a **Web Application OAuth 2.0 Client ID** (shared with the Browser Extension)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| :--- | :---: | :--- |
| `NUXT_PUBLIC_GOOGLE_CLIENT_ID` | Yes | Shared Google OAuth 2.0 Web Client ID (must match Extension's `VITE_GOOGLE_CLIENT_ID`). |
| `NUXT_PUBLIC_SITE_URL` | Yes | Public site origin used for SEO canonical URLs, OpenGraph, and sitemap (e.g. `https://jobseekassistant.pages.dev`). |
| `NUXT_PUBLIC_EXTENSION_VERSION` | No | Minimum/current Extension version badge displayed in UI (default: `1.3.0`). |
| `NUXT_PUBLIC_EDGE_STORE_URL` | No | Microsoft Edge Add-ons Store listing URL (include the 32-char Extension ID before go-live). |
| `NUXT_PUBLIC_GITHUB_REPO_URL` | No | Link to the Browser Extension GitHub repository. |
| `NUXT_PUBLIC_SUPPORT_EMAIL` | No | Maintainer/support contact email displayed on the Privacy Policy page (required for Google OAuth verification). |
| `NUXT_PUBLIC_GUIDE_VIDEO_ID_URL` | No | Indonesian tutorial video URL (YouTube watch/embed/youtu.be or direct HTTPS `.mp4`/`.webm`). |
| `NUXT_PUBLIC_GUIDE_VIDEO_EN_URL` | No | English tutorial video URL (falls back to Indonesian URL if empty). |
| `NITRO_PRESET` | No | Deployment target preset (default: `cloudflare_pages`; set `vercel` for Vercel fallback). |

### 3. Google Cloud OAuth Setup

In [Google Cloud Console](https://console.cloud.google.com/) (**Google Auth Platform → Clients**), configure your shared **Web Application** OAuth Client ID with:

- **Authorized JavaScript origins:**
  - `http://localhost:3000` (local development)
  - `https://<your-production-domain>` (production)
- **Authorized redirect URIs:**
  - `http://localhost:3000/auth/callback` (local development)
  - `https://<your-production-domain>/auth/callback` (production)
  - `https://<EXTENSION_ID>.chromiumapp.org/` (Browser Extension)

### 4. Run Locally

```bash
npm run dev
```

The app will be available at `http://localhost:3000` (Indonesian) and `http://localhost:3000/en` (English).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Nuxt development server |
| `npm run build` | Build the application for production |
| `npm run generate` | Pre-render static site output |
| `npm run preview` | Preview the production build locally |
| `npm run typecheck` | Run TypeScript type checking (`nuxt typecheck`) |
| `npm run test` | Run all Vitest unit tests once |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Project Structure

```text
job-seek-assistant-web/
├── app/
│   ├── assets/css/              # Tailwind CSS v4 entry stylesheet
│   ├── components/
│   │   ├── dashboard/           # Heatmap, KPI cards, history list, detail drawer, form modal, tour
│   │   ├── landing/             # Hero, portals, features, workflow, screenshots, privacy, FAQ, CTA
│   │   ├── layout/              # Sticky Navbar & Footer
│   │   └── ExtensionGuideVideo.vue
│   ├── composables/             # Theme composable (useTheme)
│   ├── layouts/                 # default.vue (public) & dashboard.vue (authenticated)
│   ├── middleware/              # Client-side auth guard (auth.ts)
│   ├── pages/                   # index, privacy, terms, login, auth/callback, dashboard/**
│   ├── services/                # Google OAuth GIS, Drive appDataFolder API, sync engine, IndexedDB cache
│   ├── stores/                  # Pinia stores (auth.ts, applications.ts)
│   └── utils/                   # Heatmap, metrics, filtering, conflict merge, video URL parser
├── docs/
│   ├── audit/                   # Pre-launch security & quality audit reports
│   ├── plans/dashboard-integration/
│   │   ├── roadmap-dependencies.md  # Cross-project roadmap & sync gates (Extension <-> Web)
│   │   └── web-landing-dashboard-spec.md
│   └── releases/                # Versioned release notes (e.g. v1.1.0.md)
├── i18n/locales/                # Bilingual translations (id.json, en.json)
├── public/                      # Static assets (favicon.svg, og-image.png, theme-init.js, _headers, WebP screenshots)
├── shared/types/                # Shared TypeScript data contract (application.ts)
├── test/unit/                   # Vitest unit test suites (13 suites, 63 tests)
├── wrangler.jsonc               # Cloudflare Pages compatibility config (`nodejs_compat`)
└── nuxt.config.ts
```

---

## Media Assets (Screenshots & Guide Video)

- **Screenshots:** Place final compressed HD screenshots (`.webp` / `.png`) under `public/images/screenshots/` (referenced via `/images/screenshots/...`) and wire them into [`app/components/landing/LandingScreenshots.vue`](./app/components/landing/LandingScreenshots.vue).
- **Guide Video:** Do **not** commit large video binaries into the repository. Host the tutorial video on **YouTube** (Public or Unlisted with ID/EN captions) or external object storage (e.g., Cloudflare R2) and pass the HTTPS URL via `NUXT_PUBLIC_GUIDE_VIDEO_ID_URL` and `NUXT_PUBLIC_GUIDE_VIDEO_EN_URL`. Chapter timestamps can be tuned in [`app/utils/videoGuide.ts`](./app/utils/videoGuide.ts).

---

## Deployment

### Cloudflare Pages (Primary)
1. Connect this repository to **Cloudflare Pages** (repository includes [`wrangler.jsonc`](./wrangler.jsonc) enabling `nodejs_compat`).
2. Set the build command to `npm run build` and output directory to `dist` (using the default `cloudflare_pages` Nitro preset).
3. Configure all `NUXT_PUBLIC_*` environment variables in Cloudflare Pages project settings (ensure `NUXT_PUBLIC_SITE_URL` uses your production HTTPS domain).
4. Add the production domain to your shared Google OAuth Client ID's **Authorized JavaScript origins** and **Authorized redirect URIs**.

### Vercel (Fallback)
Set `NITRO_PRESET=vercel` in your Vercel project environment variables along with the `NUXT_PUBLIC_*` variables above—no application code changes required.

---

## Related Links & Documentation

- **Browser Extension Repository:** [IlhamFatahillahR27/job-seek-assistant](https://github.com/IlhamFatahillahR27/job-seek-assistant)
- **Latest Release Notes (`v1.1.0`):** [`docs/releases/v1.1.0.md`](./docs/releases/v1.1.0.md)
- **Pre-Launch Audit Report:** [`docs/audit/pre-launch-audit-v1.0.0.md`](./docs/audit/pre-launch-audit-v1.0.0.md)
- **Web Specification:** [`docs/plans/dashboard-integration/web-landing-dashboard-spec.md`](./docs/plans/dashboard-integration/web-landing-dashboard-spec.md)
- **Cross-Project Roadmap & Dependencies:** [`docs/plans/dashboard-integration/roadmap-dependencies.md`](./docs/plans/dashboard-integration/roadmap-dependencies.md)
