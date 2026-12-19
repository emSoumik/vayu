# Vayu architecture

Vayu is a client-rendered React PWA with explicit security and provenance
boundaries around routes and air data. This document describes the implemented
system, not a future proposal. Local checks do not establish live deployment or
provider behavior.

## System overview

The browser owns presentation, local preferences, and provenance display.
Cloudflare Pages Functions own credentialed provider calls. Observed CPCB data,
Open-Meteo modeling, and ORS road geometry remain distinct in the data model and
in the UI.

```text
┌──────────────────────────── Browser ────────────────────────────┐
│ React PWA: Today, Routes, Trends, You; Watch page                │
│ Vendored MapCN registry component → MapLibre GL JS               │
│ CARTO streets with OpenStreetMap and CARTO attribution           │
│ localStorage: preferences, saved places, cached client results   │
└───────────────┬───────────────────────┬──────────────────────────┘
                │ same-origin POST      │ modeled point samples
                ▼                       ▼
┌──────────────────────────┐  ┌──────────────────────────────────┐
│ /api/routes              │  │ Open-Meteo Air Quality API        │
│ Cloudflare Pages Function│  │ Modeled PM2.5, never a monitor    │
│ OPENROUTESERVICE_API_KEY │  └──────────────────────────────────┘
└───────┬──────────────┬───┘
        │              └─────────────> /api/air-monitors
        ▼                                  DATA_GOV_IN_API_KEY only
 OpenRouteService road geometry                     │
                                                    ▼
                                     CPCB/data.gov.in monitor records
```

## Client application and map

The Vite entry point mounts `src/app/App.tsx`, which mounts `PhoneStage` and, in
it, the app shell (`src/app/mobile/AppShell.tsx`). The shell coordinates the
Today, Routes, Trends and You tabs, first-run onboarding, the watch companion
page and the home-theme preview. It has no backend database, accounts, or
analytics service.

`src/components/ui/map.tsx` is a vendored MapCN registry component. It renders
with MapLibre GL JS and uses CARTO's Positron or Dark Matter style endpoints.
The route map supplies visible OpenStreetMap and CARTO attribution. The basemap,
labels, markers, and route line provide geographic context only; they do not
prove a route is navigable or that air measurements apply to every point.

## Home themes

Today sits on a sky that takes the colour of the air. There are three looks, all
drawn by `src/app/mobile/chrome/Sky.tsx` and shown by name in You > Home theme: **Calm** (one soft
wash easing into the page, the default), **Bloom** (the colour opens from behind
the number) and **Horizon** (soft bands with a haze that rises as the air gets
worse). The saved choice is `homeTheme` in `usePrefs` (`vayu.prefs`); an unknown
or missing value reads as Calm, and server rendering and tests see Calm.

Choosing is a preview first. Tapping a theme card calls `useThemePicker.start`
(`src/app/mobile/themes/picker.ts`), which switches to the real Today tab, resets its scroll,
makes Today and the dock `inert`, and sets a module-level preview
(`themes/store.ts`). `useHomeTheme()` returns the preview while one is set and the
saved theme otherwise, so Sky, the numeral colour and the onboarding tone all
follow it. A bar (`themes/PreviewBar.tsx`) replaces the dock: it switches between
the three themes, **Cancel** (or Escape) returns to You with nothing saved, and
**Choose** saves the pref, ends the preview, lands on Today and raises a toast
(`src/app/mobile/chrome/Toast.tsx`): "<Name> theme selected" with **Undo** and a six-second
countdown. Undo restores the theme that was saved when the picker opened and stays
on Today. The toast is one live region (`aria-live="polite"`), one at a time, and
pauses while pressed, hovered or focused. The countdown keeps running under
reduced motion; only the slide is dropped.

Text on the sky was measured per theme and AQI band (small text 4.5:1, the large
numeral 3:1), which is why a few bands switch the numeral or the dial text to
white (`skyText`, `arcText` in `src/app/mobile/chrome/skyPalette.ts`).

## Source layout

```text
functions/api/          Cloudflare Pages Functions (routes, air-monitors, places, reverse, translate, geo)
src/app/
  App.tsx, route.ts     providers and hash routing (#/ phone, #/watch)
  components/           now/airReading.ts (shared air reading models)
  data/                 navigation presets and profile metadata
  mobile/               PhoneStage, AppShell, theme.ts, pigments.ts, helpers
    chrome/             Dock, EdgeChrome, Sky, skyPalette, Tray, Ui, Glass, Toast, Safe
    today/              Today screen, PlacePill, HourDial, HeadlineBlock, Freshness, sections/
    routes/             Routes screen, AirMap/AirMapGL, RouteSheet, TimeStrip, Along, colors
    trends/             Trends screen, TrendParts, heroKey
    you/                You/Settings screen, Profile, Language, Places, HomeTheme, Legal
    onboarding/         First-run onboarding flow (Welcome, Language, Place, Theme, Alerts)
    search/             PlaceChooser, PlaceSearch, SearchSheet, SearchRows
    themes/             Home themes (Calm, Bloom, Horizon): store, picker, preview bar
    chart/              Shared air series chart (24-hour / 3-day scrubbable curve)
    lib/                pure view helpers (summary, routes-view, fixtures, newPlace)
  watch/                Watch companion UI + useWatchData adapter
  hooks/                useAirQuality, useAirHistory, useRoutes, useProfileName, usePrefs
  context/              LanguageContext, PlacesContext
  lib/                  air/, geo/, routes/, map-data/, storage: typed clients and pure logic
  utils/                routes formatting and distance/duration utilities
src/components/ui/map.tsx  vendored MapCN component
```

Screens never call providers directly. They use hooks, which call the typed
clients in `src/app/lib`. The Routes screen writes a route summary to
`localStorage` (`vayu.watchHandoff`) and dispatches `vayu:watch-handoff`; the
watch page reads it through `useWatchData`. Breath rate, lung load, SpO₂ and
HRV have no data source and are always tagged **Sample** in the UI.

## Route endpoint contract

`POST /api/routes` is a same-origin Cloudflare Pages Function. The browser sends
JSON with `origin`, `destination`, `mode`, and optional `maxAlternatives`:

```json
{
  "origin": { "latitude": 12.9716, "longitude": 77.5946 },
  "destination": { "latitude": 12.9352, "longitude": 77.6245 },
  "mode": "walk",
  "maxAlternatives": 3
}
```

Coordinates must be valid and distinct. `mode` is `walk` or `cycle`;
`maxAlternatives` is an integer from 1 through 3. The Function maps modes to ORS
profiles, requests GeoJSON road routes, validates line geometry and route
summaries, then returns up to the requested count.

A successful response has `routes`, `fetchedAt`, and provider `attribution`.
Each route contains `[longitude, latitude]` GeoJSON geometry, distance, duration,
a source-mixed PM2.5 rating, display flags, and the ORS attribution. Responses
are `no-store`. Invalid input returns `400`; missing routing configuration
returns `503`; ORS failures or unusable geometry return `502`. The client never
uses a cross-origin route endpoint or creates synthetic route geometry.

`OPENROUTESERVICE_API_KEY` belongs only in the Cloudflare Pages server
environment. It must never use a `VITE_` prefix, appear in browser bundles, be
committed, or enter browser storage.

## Route air rating

For each returned ORS route, the Function takes up to 12 samples at equal
intervals along cumulative route distance. It requests nearby official monitors
around the trip center and modeled PM2.5 for the sample coordinates. A fresh
CPCB/data.gov.in PM2.5 observation within 15 km of a sample takes priority;
Open-Meteo PM2.5 fills only an observed gap. Samples without either source remain
unrated.

The score applies trapezoidal endpoint weighting to equal-distance samples
(endpoints cover one-half segment; interior samples cover a full segment) over
the route's aggregate ORS duration. Calling the result time-weighted therefore
means a constant-speed approximation over equal-distance samples, not
provider-supplied or measured segment travel times. It returns observed, modeled, and unrated sample counts,
latest contributing timestamps, source mix (`observed`, `modelled`, `mixed`, or
`unrated`), and a coverage-based confidence label. “Cleanest” means the lowest
rated returned alternative only; it is not a medical, safety, exposure, or
navigation recommendation. An unrated route is never called clean.

`RouteOption.mapData` is an optional, platform-neutral contract for PWA and
future native renderers. It uses GeoJSON `[longitude, latitude]`, schema version
1, an algorithm version, generation and expiry times, immutable observed,
modelled, or unrated sample evidence, and contiguous scored route segments. The
server derives segments by slicing the supplied ORS polyline at sample progress;
it does not reconnect samples with invented straight lines. MapCN consumes this
contract through data-driven MapLibre line layers. Provider fetches, scoring,
and provenance remain outside the reusable MapCN component.

## Observed-monitor adapter

`GET /api/air-monitors` is a same-origin Cloudflare Pages Function. The browser
uses it rather than calling data.gov.in with a credential. It accepts
`latitude`, `longitude`, and `radiusKm` (greater than zero and at most 100 km),
normalizes usable CPCB/data.gov.in records, and returns `fetchedAt` plus a
`monitors` array. A usable monitor includes its provider, name, coordinates,
pollutants and units, optional `measuredAt`, `fetchedAt`, `stale`, and
`dataKind: "observed"`.

`DATA_GOV_IN_API_KEY` is server-side only. The monitor response uses a five
minute shared cache with a further ten-minute stale-while-revalidate window.
`measuredAt` remains the source record time; cache delivery does not create a
new observation.

## Evidence states and persistence

Observed data is official CPCB/data.gov.in monitor output. Modeled data is
Open-Meteo coordinate context. Cached results keep their original observed or
modeled lineage, and demo fixtures are never provider data. Empty means a
successful monitor request found no usable record; unavailable means a provider,
credential, network, parsing, or rate-limit failure prevented a usable result.

The service worker caches static application assets. Browser `localStorage`
persists onboarding completion, language preference, preferences (including the
home theme, `vayu.prefs`), saved places, active place, and last-known client air
results. Storage is local to the browser profile and
is not synced to a Vayu server.

## Deployment and verification boundary

Cloudflare Pages builds the frontend with Node.js 20, serves `dist/`, and hosts
both same-origin Functions. Configure `DATA_GOV_IN_API_KEY` and
`OPENROUTESERVICE_API_KEY` as Pages secrets for every environment that needs the
corresponding provider. Before exposing the secret-backed `/api/routes`
endpoint to public traffic, configure a Cloudflare WAF rate-limiting rule scoped
to that path. Bound requests per client at a threshold that fits the ORS
allowance. This control complements, rather than replaces, validation, provider
quotas, monitoring, and correct unavailable-state handling.

A Vite dev session and local automated tests exercise frontend and simulated
flows only. They do not prove that Pages Functions run, secrets are configured,
ORS returns roads, CPCB/data.gov.in or Open-Meteo is available, or provider
attribution and terms are current. Validate a configured Pages preview manually
for missing secrets, valid routes, invalid routes, ORS failure, monitor empty and
unavailable states, source mixes, cache/offline handling, map attribution, and
geolocation denial before making live claims.

## Explicit non-goals

Vayu does not provide turn-by-turn navigation, traffic, street-level air,
personal exposure calculation, medical assessment, sensor calibration, account
sync, historical air analytics, or a provider-quality guarantee. It must not
make a route recommendation beyond the transparent relative comparison described
above.
