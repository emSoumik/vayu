# How Vayu works

This page is for someone who wants to understand the system and why it is shaped this way. For request and response details, read the [backend guide](BACKEND.md). It describes the code as it is. Local checks do not show that the live deployment or its providers behave the same.

## What runs where

Vayu is a React PWA that renders in the browser. The browser owns the screens, your preferences and the labels that say where a number came from. Cloudflare Pages Functions own the calls that need a key or that should be shared between visitors. A small D1 database holds the owner's live controls.

```text
Browser (Today, Routes, Trends, You)
  |-- Open-Meteo: current air, forecast, past week, city search
  |-- CARTO or OpenFreeMap: the map
  |-- same-origin /api/*  (Cloudflare Pages Functions)
          |-- routes    -> OpenRouteService, Valhalla, Open-Meteo, OpenFreeMap tiles
          |-- places,
          |   reverse   -> Photon
          |-- stations  -> data.gov.in (CPCB), one shared copy in D1
          |-- translate -> a translation service
          |-- admin     -> settings, limits and counts in D1
```

Server calls exist for three reasons. A key must never reach the browser. One cached answer can serve many people. One place can enforce a provider's limits.

The browser never asks for routes across origins, and it never draws a route the server did not return.

## The client app

`src/main.tsx` mounts `src/app/App.tsx`, which mounts `PhoneStage` and the app shell (`src/app/mobile/AppShell.tsx`). The shell runs the tabs, the first run and the theme preview. There are no accounts or analytics.

Screens use hooks in `src/app/hooks`, and hooks use typed clients in `src/app/lib`. A screen never calls a provider, so the labels and the caching live in one place.

The map is a vendored MapCN component (`src/components/ui/map.tsx`) on MapLibre GL JS. `src/app/lib/basemap.ts` picks CARTO first, then OpenFreeMap when CARTO refuses, times out or keeps failing, and remembers that on the device for a while. The map credits the provider that is showing. Tiles, labels, pins and lines give context only. They do not prove that a road is passable or that an air value applies at every point.

## Why air data is labelled

Every number carries its origin, because a model estimate and a measurement are not the same thing. Open-Meteo's model is a grid estimate for a coordinate. A CPCB station is a 24 hour average from one place. Cached data keeps its original time. Demo data is never passed off as provider data. Unavailable means that a provider, credential, network, parsing or rate limit failure stopped a usable result. The terms are defined in [data sources](DATA_SOURCES.md).

CPCB publishes an index, not a concentration, so `src/app/lib/air/cpcb.ts` converts it. The server keeps one shared copy of CPCB's station list so that a crowd costs one upstream call. Today shows the nearest station when it is close enough and fresh. A station can disagree with the model, and then Today does not describe the change between them.

## How routes are rated

A route is only as good as the evidence along it. The server gets real road geometry, mainly from OpenRouteService. It also asks Valhalla, which fills in extra routes and takes over when OpenRouteService cannot answer. It samples up to 12 points along each route and reads modelled PM2.5 at each. A route with values for less than 60% of its weight stays unrated, so one good point cannot make a route look clean.

Two routes can cross the same part of the city while one follows a highway. So the server also looks at the street: parks, trees, water, main roads, unpaved stretches and climbs move a route's number by a bounded factor. The adjusted number picks the cleanest route. A rating stays an estimate with low confidence, because no reading on the street backs it. "Cleanest" means the lowest rated route among those returned. It is not a medical, safety, exposure or navigation claim.

The steps, shapes and status codes are in the [backend guide](BACKEND.md#how-a-route-is-produced).

## Why place search runs on the server

The server proxies Photon (OpenStreetMap), so the server can cache answers and ranking can follow the query. Your pick history stays on your device and only reorders what comes back. If `/api/places` fails, the app falls back to Open-Meteo city search. If `/api/reverse` is unreachable, the app asks Photon directly.

## Limits and live controls

`src/shared/control.ts` defines every setting, its default and its allowed range. The owner changes them at `/admin/<ADMIN_PATH>`, which loads apart from the app. They live in D1 (`env.DB`).

- **Visitors fail open.** Without the database, or if it is down, the app uses the defaults and in-memory counters.
- **The routing budget fails closed.** With a failing database, or one without its tables, the OpenRouteService budget refuses, so no call is made. With no database bound at all, each server instance counts on its own, so a daily budget is not shared. Valhalla keeps an in-memory count when the database fails.
- **The panel is hidden.** `functions/admin` serves it only at the private address, which leaves a cookie. Without that cookie, `/admin` is the ordinary app and `/api/admin/*` is a plain 404. The password is still what protects it.
- **The panel fails closed.** Without the database or an `ADMIN_PASSWORD` of at least 16 characters, nobody can sign in.
- **A trip costs as little as possible.** The shared cache answers first. Then come the per-person limits, then one slot from the day and minute budget.
- **Open house** lifts the per-person limits for an event. Provider budgets stay, so a crowd moves to the backup instead of breaking the key.

The app's own checks cover abuse: a per-network request budget in `functions/api/_middleware.ts`, per-person trip limits and provider budgets. A Cloudflare WAF rate limiting rule on `/api/routes` is an optional extra layer. It does not replace validation, provider quotas or honest unavailable states.

## Themes and the sky

Today sits on a sky that takes the colour of the air, drawn by `src/app/mobile/chrome/Sky.tsx`. There are three looks, named in You > Home theme: **Calm**, **Bloom** and **Horizon**, the default. The saved choice is `homeTheme` in `vayu.prefs`. An unknown or missing value reads as Horizon, and server rendering and tests see Horizon.

Choosing is a preview first, so you judge the theme on the real screen. A tap calls `useThemePicker.start` (`themes/picker.ts`), which switches to Today, resets its scroll, makes Today and the dock `inert`, and sets a preview in `themes/store.ts`. `useHomeTheme()` returns the preview while one is set, so the sky, the numeral colour and the onboarding tone follow it. A bar (`themes/PreviewBar.tsx`) switches between the three. **Cancel** or Escape returns to You with nothing saved. **Choose** saves, lands on Today and raises a toast (`chrome/Toast.tsx`) with **Undo** and a six second countdown. Undo restores the theme that was saved before and stays on Today. The toast is one live region, shows one at a time and pauses while pressed, hovered or focused. The countdown keeps running under reduced motion, and only the slide is dropped.

Text on the sky was measured per theme and AQI band, small text at 4.5:1 and the large numeral at 3:1. That is why a few bands switch the numeral or dial text to white (`skyText` and `arcText` in `chrome/skyPalette.ts`). More on design is in [Designing Vayu](DESIGN.md).

## Where the code lives

```text
functions/api/          Pages Functions: routes, places, reverse, stations, config, geo, translate, admin
functions/admin/        serves the private control page
src/server/             provider calls, caching, limits and route rating
src/shared/             settings shared by server, app and control page
src/admin/              the control page
src/app/
  mobile/               PhoneStage, AppShell, theme.ts
    chrome/             Dock, Sky, skyPalette, Tray, Toast and other shared parts
    today/              Today: dial, number, day/ (story and advice sheet), sections/
    routes/             Routes: opening picture, map, sheet, route picks
    trends/             Trends and the week
    you/                You and its sheets
    onboarding/         first run
    search/             place search card
    themes/             home theme store, picker, preview bar
    chart/              the shared air chart
    lib/                pure view helpers
  hooks/  context/      data loading, language and places
  lib/                  air/, geo/, routes/, map-data/, storage: typed clients and pure logic
  i18n/                 languages
  components/  data/  utils/
src/components/ui/      the vendored map component
migrations/             D1 tables
tests/                  browser tests and test settings
```

## What stays on the device

The service worker caches the app's static files, and keeps the map library once it has loaded. `localStorage` holds onboarding state, language, preferences, saved places, search history and last known air results. Nothing syncs to a Vayu server. The full list of keys is in the [backend guide](BACKEND.md#local-storage-keys), and the privacy view is in [data and privacy](DATA_AND_PRIVACY.md).

## Deployment and what a local check proves

Cloudflare Pages builds with Node.js 24 (`.nvmrc`), serves `dist` and hosts the Functions. Configure the secrets listed in the [backend guide](BACKEND.md#secrets-and-deployment) as Pages secrets, for every environment that needs them.

A Vite session and the automated tests exercise the frontend and simulated flows only. They do not show that Functions run, secrets are set, providers answer, or that attribution and terms are current. Check a configured Pages preview by hand before making live claims: missing secrets, valid and invalid routes, provider failure, unavailable states, offline and cache behaviour, map attribution and denied location.

## What Vayu does not do

Vayu does not give turn-by-turn navigation, traffic, street-level air, personal exposure, medical assessment, sensor calibration, account sync, long-term air history or a promise about provider quality. It compares routes, and it makes no stronger claim than that.
