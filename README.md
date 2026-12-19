<div align="center">

# Vayu · वायु

**Air-aware routes and a calm daily air summary for Bengaluru, with an Apple Watch and Galaxy Watch companion.**

[![CI](https://github.com/emSoumik/vayu/actions/workflows/ci.yml/badge.svg)](https://github.com/emSoumik/vayu/actions/workflows/ci.yml)
![React](https://img.shields.io/badge/React-18-20232a?logo=react)
![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages%20Functions-f38020?logo=cloudflare&logoColor=white)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8)

</div>

Vayu helps you decide **when** and **where** to move through the city. It shows
current air, a 7-day trend, and road routes ranked by the air along them. Every
number says where it came from: observed by an official monitor, modelled,
cached, or a demo fixture. It is decision support, not a medical device or a
navigation service.

## Highlights

|                      |                                                                                                                                                                                                                                                |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Today**            | Current US AQI as one large number on a sky that takes the colour of the air, an hour dial, a plain sentence on what comes next, what to do now, the day's air curve and the pollutants against guide values.                                  |
| **Home theme**       | Three skies for Today (Calm, Bloom, Horizon), chosen in You > Home theme. Tap one to try it on the real Today screen, then Choose or Cancel. A toast offers Undo for six seconds. Saved on the device.                                         |
| **Routes**           | Up to three real road routes (walk or cycle) from OpenRouteService, each rated by PM2.5 from official CPCB monitors where fresh, filled by Open-Meteo modelling where not. Coloured route segments and monitor markers on a MapLibre map. |
| **Trends**           | 24-hour curve and 7-day bars from hourly modelled data, with the same provenance labels.                                                                                                                                                       |
| **Watch**            | An Apple Watch and Galaxy Watch companion (`#/watch`) driven by the same live data and the route you send from your phone.                                                                                                                     |
| **Honest by design** | Observed, modelled, cached, offline, demo and unrated states are all visible. Health-sensor tiles have no data source and are tagged _Sample_.                                                                                                 |
| **Bilingual**        | English with Hindi or Kannada secondary labels, persisted per device.                                                                                                                                                                          |
| **Installable PWA**  | Offline shell, cached last-known air, install prompt.                                                                                                                                                                                          |

## Design

The Figma Make designs (Apple Health structure for mobile, Indic-modern watch)
are rebuilt as production code. The colour system is a saturated **Indic pigment
palette**: peacock teal (mor), rani pink, saffron (kesar), turmeric (haldi),
indigo (neel), neem green, vermilion (sindoor), jamun and madder, held in
hot/cool contrast and tied by gold (sona). The AQI scale is one continuous
gradient across those pigments. Research, tokens and rules:
[docs/design/INDIC_THEME.md](docs/design/INDIC_THEME.md). Original Figma exports
are archived in [design/figma-source](design/figma-source).

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    UI[React PWA<br/>Today · Routes · Trends · You · Watch]
    LS[(localStorage<br/>places, prefs, cache)]
  end
  subgraph Cloudflare Pages
    R[POST /api/routes]
    M[GET /api/air-monitors]
  end
  UI -->|current + history| OM[Open-Meteo<br/>modelled AQI/PM2.5]
  UI --> R --> ORS[OpenRouteService<br/>road geometry]
  R --> OM
  R --> CPCB[CPCB via data.gov.in<br/>observed monitors]
  UI --> M --> CPCB
  UI --- LS
  UI -->|tiles| CARTO[CARTO + OpenStreetMap]
```

Provider keys live only in Cloudflare Functions. Details, request/response
contracts, scoring rules and error codes: **[docs/BACKEND.md](docs/BACKEND.md)**
and [ARCHITECTURE.md](ARCHITECTURE.md).

## Quick start

Requires **Node.js 20+**.

```bash
git clone https://github.com/emSoumik/vayu.git
cd vayu
npm ci
npm run dev          # app on http://localhost:5173, Functions on :8788
```

`npm run dev` starts the Pages Functions (Wrangler, :8788) and Vite (:5173); Vite
proxies `/api` to Wrangler. Current air and trends work immediately (no key
needed). Routes and observed monitors need the provider keys, below.

### Provider keys (routes + monitors)

1. Get free keys:
   - [OpenRouteService](https://openrouteservice.org/dev/#/signup) for routes
   - [data.gov.in](https://www.data.gov.in/) for CPCB monitors
2. Create your secrets file:
   ```bash
   cp .dev.vars.example .dev.vars   # then paste your two keys
   ```
3. Restart `npm run dev`. Use `npm run dev:web` for the frontend alone (no `/api`).

Without keys the app still works: the Routes screen shows a clear "routing is
not configured" state and the map omits observed monitors. Nothing is faked.

### Dev URL parameters

The app has one UI. `?tab=today|routes|trends|you` opens a tab, `?onboard=1`
replays first-run, and in dev `?aqi=N` overrides the Today number (to see every
AQI colour). There is no variant switcher: the home theme is a setting (You >
Home theme).

## Scripts

| Command                           | What it does                                     |
| --------------------------------- | ------------------------------------------------ |
| `npm run dev`                     | Wrangler Functions (:8788) plus Vite (:5173)     |
| `npm run dev:web`                 | Vite only (no `/api`)                            |
| `npm run dev:api`                 | Functions (:8788) plus a second Vite on :5199    |
| `npm run build` / `preview`       | Production build to `dist/` and static preview   |
| `npm run typecheck`               | `tsc --noEmit` (strict)                          |
| `npm run lint` / `lint:fix`       | ESLint                                           |
| `npm run format` / `format:check` | Prettier                                         |
| `npm run test:run`                | Vitest (jsdom), ~230 tests                       |
| `npm run test:e2e`                | Playwright (run `npx playwright install` once)   |
| `npm run verify`                  | typecheck, lint, tests and build in one go       |

## Project structure

```text
functions/api/            Cloudflare Pages Functions: routes.ts, air-monitors.ts
src/app/
  mobile/                 PhoneStage (phone frame on desktop, full screen on phones)
    prototype/V3/         The app UI ("Sky"): Today, Routes, Trends, You, onboarding
      themes/             Home themes: Calm, Bloom, Horizon (store, picker, preview bar)
    screens/, components/ Earlier Summary/Routes/Trends screens: not mounted, kept for reference
  watch/                  Watch companion UI and data adapter
  hooks/                  useAirQuality, useAirHistory, useAirMonitors, useRoutes, usePrefs
  context/                Language and saved-places providers
  lib/                    air/, routes/, map-data/, storage: typed clients and pure logic
src/components/ui/map.tsx Vendored MapCN (MapLibre) component
docs/                     BACKEND.md, design/INDIC_THEME.md
design/figma-source/      Original Figma Make exports (mobile, watch)
tests/e2e/                Playwright smoke tests
```

## Deploy (Cloudflare Pages)

| Setting          | Value                                             |
| ---------------- | ------------------------------------------------- |
| Build command    | `npm run build`                                   |
| Output directory | `dist`                                            |
| Node.js          | `20` (see `.nvmrc`)                               |
| Secrets          | `OPENROUTESERVICE_API_KEY`, `DATA_GOV_IN_API_KEY` |

Or from the CLI: `npm run build && npx wrangler pages deploy dist`. Add a
Cloudflare WAF rate-limit rule on `/api/routes` before public traffic. Never
expose either key as a `VITE_` variable.

## Honest data, in one table

| Label in the UI      | Meaning                                                                  |
| -------------------- | ------------------------------------------------------------------------ |
| **Observed**         | An official CPCB monitor record, with its station and timestamp          |
| **Modelled**         | Open-Meteo atmospheric model at a grid point, never a monitor            |
| **Cached / Offline** | Last known result, with its original timestamp                           |
| **Demo**             | Illustrative fixture used only when nothing else exists                  |
| **Derived**          | Computed in-app from real values (air comfort, air score)                |
| **Sample**           | No data source exists (breath rate, lung load, SpO₂); design placeholder |
| **Unrated**          | Not enough coverage to rate a route; never called "clean"                |

"Cleanest" means the lowest-rated route among those returned, nothing more. See
[DATA_SOURCES.md](DATA_SOURCES.md) and [DATA_AND_PRIVACY.md](DATA_AND_PRIVACY.md).

## Limitations

Route ratings sample up to 12 points per route and assume constant speed. They
compare alternatives; they do not measure personal exposure or give health
advice. A monitor reading describes its station and time, not your exact
location. Coverage is Bengaluru-scoped. Local tests do not prove live provider
behaviour; verify on a deployed preview.

## Acknowledgements

OpenRouteService, Open-Meteo, CPCB and data.gov.in, MapLibre GL JS and MapCN,
CARTO, OpenStreetMap contributors. Full list in
[ATTRIBUTIONS.md](ATTRIBUTIONS.md).

## License

Private, all rights reserved.
