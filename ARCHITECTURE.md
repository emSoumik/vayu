# Vayu architecture

Vayu is a client-rendered React PWA with explicit security and provenance
boundaries around routes and air data. This document describes the implemented
system, not a future proposal. Local checks do not establish live deployment or
provider behavior.

## System overview

The browser owns presentation, local preferences, and provenance display.
Cloudflare Pages Functions own credentialed provider calls. Open-Meteo
model estimates and ORS road geometry remain distinct in the data model and in
the UI.

```text
┌──────────────────────────── Browser ────────────────────────────┐
│ React PWA: Today, Routes, Trends, You; Watch page                │
│ Vendored MapCN registry component → MapLibre GL JS               │
│ CARTO streets, moving to OpenFreeMap if CARTO fails              │
│ localStorage: preferences, saved places, cached client results   │
└───────────────┬───────────────────────┬──────────────────────────┘
                │ same-origin POST      │ modeled point samples
                ▼                       ▼
┌──────────────────────────┐  ┌──────────────────────────────────┐
│ /api/routes              │  │ Open-Meteo Air Quality API        │
│ Cloudflare Pages Function│  │ Modeled PM2.5, never a monitor    │
│ OPENROUTESERVICE_API_KEY │  └──────────────────────────────────┘
└───────┬──────────────────┘
        ▼
 OpenRouteService road geometry
```

## Client application and map

The Vite entry point mounts `src/app/App.tsx`, which mounts `PhoneStage` and, in
it, the app shell (`src/app/mobile/AppShell.tsx`). The shell coordinates the
Today, Routes, Trends and You tabs, first-run onboarding, the watch companion
page and the home-theme preview. It has no accounts or analytics. A small
database holds the live controls (see below).

`src/components/ui/map.tsx` is a vendored MapCN registry component. It renders
with MapLibre GL JS. `src/app/lib/basemap.ts` picks the provider: CARTO first,
then OpenFreeMap when CARTO refuses, times out or keeps failing, remembered on
that device for a while. The map credits whichever provider is showing. The basemap,
labels, markers, and route line provide geographic context only; they do not
prove a route is navigable or that air measurements apply to every point.

## Limits and live controls

`src/shared/control.ts` defines every setting, its default and its allowed range.
The owner changes them at `/admin/<ADMIN_PATH>`, which loads apart from the app. They live in
Cloudflare D1 (`env.DB`).

- **Visitors fail open.** Without the database, or if it is down, the app uses
  the defaults and an in-memory limiter.
- **The panel is hidden.** `functions/admin` serves it only at the private
  address, which leaves a cookie. Without that cookie `/admin` is the ordinary
  app and `/api/admin/*` is a plain 404. The password is still what protects it.
- **The panel fails closed.** Without the database or an `ADMIN_PASSWORD` of at
  least 16 characters, nobody can sign in.
- **A trip costs as little as possible.** The shared cache answers first. Then
  come the per-person limits, then one slot from the day and minute budget. With
  no slot left, or if OpenRouteService fails, Valhalla answers.
- **Open house** lifts the per-person limits for an event. The provider budgets
  stay, so a crowd moves to the backup instead of breaking the key.

## Home themes

Today sits on a sky that takes the colour of the air. There are three looks, all
drawn by `src/app/mobile/chrome/Sky.tsx` and shown by name in You > Home theme: **Calm** (one soft
wash easing into the page), **Bloom** (the colour opens from behind
the number) and **Horizon** (the default: a sky lit by the local hour, with stars at
night). The saved choice is `homeTheme` in `usePrefs` (`vayu.prefs`); an unknown
or missing value reads as Horizon, and server rendering and tests see Horizon.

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
functions/api/          Cloudflare Pages Functions (routes, places, reverse, translate, geo)
src/app/
  App.tsx, route.ts     providers and hash routing (#/ phone, #/watch)
  components/           now/airReading.ts (shared air reading models)
  data/                 navigation presets and profile metadata
  mobile/               PhoneStage, AppShell, theme.ts, pigments.ts, helpers
    chrome/             Dock, EdgeChrome, Sky, skyPalette, Tray, Ui, Glass, Toast, Safe
    today/              Today screen, PlacePill, HourDial, Freshness, day/ (the day told as a story, plan sheet), sections/
    routes/             Routes screen, AirMap/AirMapGL, StreetCity (opening), RouteSheet, RoutePicks, StreetScene, Along, colors
    trends/             Trends screen, Week (each day's high and low), heroKey
    you/                You/Settings screen, Profile, Language, Places, HomeTheme, Legal
    onboarding/         First run: one screen (sky, AirThreads ribbon, use my location or choose a place)
    search/             PlaceChooser, PlaceSearch, SearchCard, SearchRows
    themes/             Home themes (Calm, Bloom, Horizon): store, picker, preview bar
    chart/              Shared air series chart (calm on Today, detailed on Trends; 24-hour / 3-day scrubbable curve)
    lib/                pure view helpers (summary, routes-view, newPlace; fixtures for tests)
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
a modeled PM2.5 rating, display flags, and the ORS attribution. Responses
are `no-store`. Invalid input returns `400`; missing routing configuration
returns `503`; ORS failures or unusable geometry return `502`. The client never
uses a cross-origin route endpoint or creates synthetic route geometry.

`OPENROUTESERVICE_API_KEY` belongs only in the Cloudflare Pages server
environment. It must never use a `VITE_` prefix, appear in browser bundles, be
committed, or enter browser storage.

## Route air rating

For each returned ORS route, the Function takes up to 12 samples at equal
intervals along cumulative route distance. It requests Open-Meteo
modeled PM2.5 for the sample coordinates. Samples without a value remain unrated,
and a route needs values for at least 60% of its weight to be rated.

The score applies trapezoidal endpoint weighting to equal-distance samples
(endpoints cover one-half segment; interior samples cover a full segment) over
the route's aggregate ORS duration. Calling the result time-weighted therefore
means a constant-speed approximation over equal-distance samples, not
provider-supplied or measured segment travel times. It returns modeled and unrated sample counts,
the latest model timestamp, the source (`modelled` or `unrated`), and a confidence
label, which is always `low` for a rated route. “Cleanest” means the lowest
rated returned alternative only; it is not a medical, safety, exposure, or
navigation recommendation. An unrated route is never called clean.

`RouteOption.mapData` is an optional, platform-neutral contract for PWA and
future native renderers. It uses GeoJSON `[longitude, latitude]`, schema version
1, an algorithm version, generation and expiry times, immutable
modelled or unrated sample evidence, and contiguous scored route segments. The
server derives segments by slicing the supplied ORS polyline at sample progress;
it does not reconnect samples with invented straight lines. MapCN consumes this
contract through data-driven MapLibre line layers. Provider fetches, scoring,
and provenance remain outside the reusable MapCN component.

## Evidence states and persistence

Modeled data is Open-Meteo coordinate context. Cached results keep their original
model time, and demo fixtures are never provider data. Unavailable means a provider,
credential, network, parsing, or rate-limit failure prevented a usable result.

The service worker caches static application assets. Browser `localStorage`
persists onboarding completion, language preference, preferences (including the
home theme, `vayu.prefs`), saved places, active place, and last-known client air
results. Storage is local to the browser profile and
is not synced to a Vayu server.

## Deployment and verification boundary

Cloudflare Pages builds the frontend with Node.js 20, serves `dist/`, and hosts
the same-origin Functions. Configure `OPENROUTESERVICE_API_KEY` as a Pages secret
for every environment that needs routes. Before exposing the secret-backed `/api/routes`
endpoint to public traffic, configure a Cloudflare WAF rate-limiting rule scoped
to that path. Bound requests per client at a threshold that fits the ORS
allowance. This control complements, rather than replaces, validation, provider
quotas, monitoring, and correct unavailable-state handling.

A Vite dev session and local automated tests exercise frontend and simulated
flows only. They do not prove that Pages Functions run, secrets are configured,
ORS returns roads, Open-Meteo is available, or provider
attribution and terms are current. Validate a configured Pages preview manually
for missing secrets, valid routes, invalid routes, ORS failure,
unavailable states, cache/offline handling, map attribution, and
geolocation denial before making live claims.

## Explicit non-goals

Vayu does not provide turn-by-turn navigation, traffic, street-level air,
personal exposure calculation, medical assessment, sensor calibration, account
sync, historical air analytics, or a provider-quality guarantee. It must not
make a route recommendation beyond the transparent relative comparison described
above.
