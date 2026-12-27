# Backend guide

This is the reference for developers who work on Vayu's server endpoints and browser clients. [How Vayu works](ARCHITECTURE.md) explains why.

Vayu has no accounts or analytics. A small D1 database holds the owner's settings, usage counts and the station list, and the app works without it. The backend is a few [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) that hold keys, validate input and normalise upstream data, plus typed browser clients in `src/app/lib`.

## Files

```text
functions/api/routes.ts         POST /api/routes         road routes and air rating
functions/api/places.ts         GET  /api/places         any place (station, café, street, area)
functions/api/reverse.ts        GET  /api/reverse        popular area name for a point
functions/api/stations.ts       GET  /api/stations       nearest fresh CPCB station
functions/api/config.ts         GET  /api/config         public settings: map, routes, stations
functions/api/geo.ts            GET  /api/geo            approximate city from the Cloudflare edge
functions/api/translate.ts      POST /api/translate      interface text for extra languages
functions/api/admin/            /api/admin/*             the owner's controls, signed in only
functions/api/_middleware.ts    guards every /api route
functions/api/[[path]].ts       404 for any other /api path
src/server/                     provider calls, caching, route rating
src/server/control/             settings, limits, sessions, usage counts
src/app/lib/routes/             client loader, sampling, scoring, environment, classification
src/app/lib/map-data/           platform-neutral route overlay contract (v1)
src/app/lib/air/                Open-Meteo client, history, connectivity
src/app/lib/storage.ts          fail-safe localStorage helpers
```

The Functions import pure code from `src/app/lib`, so sampling and scoring run identically in the browser and on the edge and are tested once.

## Rules for every `/api` call

`_middleware.ts` applies these:

| Rule                                                                    | Response |
| :---------------------------------------------------------------------- | :------- |
| Request from another site, or a write without an `Origin`               | `403`    |
| Method other than `GET`, `POST` or `HEAD` (`PUT` for a signed-in admin) | `405`    |
| Body over 16 KB                                                         | `413`    |
| Too many requests from one network in a minute                          | `429`    |

The budgets are per network and server instance: 20 a minute for `/api/routes`, 40 for `/api/translate`, 120 for others, 10 for admin sign-in and 60 for other admin calls. Open house raises them ten times, except for admin.

## How a route is produced

```mermaid
sequenceDiagram
  participant UI as Browser (Routes screen)
  participant FN as POST /api/routes
  participant R as OpenRouteService and Valhalla
  participant OM as Open-Meteo
  UI->>FN: origin, destination, mode, maxAlternatives
  FN->>FN: validate, then check switch, cache, limits
  FN->>R: road geometry
  R-->>FN: routes
  FN->>FN: sample up to 12 points per route
  FN->>OM: PM2.5 for the sample points
  FN->>FN: score, adjust, classify, derive mapData v1
  FN-->>UI: routes[], fetchedAt, attribution, alternatives
```

1. **Validate.** Coordinates are finite and distinct. `mode` is `walk` or `cycle`. `maxAlternatives` is 1 to 3 (default 3). Both ends are inside India and at most 150 km apart (`src/server/routeGuards.ts`).
2. **Check the switch, the cache and the limits.** A cached answer is free. Otherwise the per-person limits apply, then the provider budgets.
3. **Geometry.** OpenRouteService (profiles `foot-walking` and `cycling-regular` on `api.heigit.org/openrouteservice`, since `api.openrouteservice.org` was retired on 2026-11-24) gives the main routes. Valhalla (FOSSGIS) is also asked for an extra route when more than one is wanted. It carries the whole answer when OpenRouteService cannot, and can add a route through a park. Features without a usable `LineString` or summary are dropped. Distinct routes are kept, preferring the greenest and the fastest.
4. **Sampling.** Up to 12 samples at equal distances along the route (`sampling.ts`). The two end samples have half the weight of the others.
5. **Evidence.** Open-Meteo modelled PM2.5 for each sample, read on a grid of 0.08 degrees. A sample without a value is unrated.
6. **Score** (`scoring.ts`). The route PM2.5 is the weighted mean of rated samples, a constant-speed approximation over equal distances, not measured segment times. At least 60% of the weight must be rated, or the route is `unrated`. `sourceMix` is `modelled` or `unrated`. Confidence is `low` for every rated route, because no street-level reading backs it.
7. **Environment** (`environment.ts`). OpenStreetMap tiles from OpenFreeMap, OpenRouteService road types and Open-Meteo context give an `exposureFactor` from 0.78 to 1.28. `adjustedPm25` is PM2.5 times that factor.
8. **Classify.** `cleanest` uses `adjustedPm25`, falling back to `pm25`, with ties broken by green score. `fastest` is by duration and `direct` by distance. All are relative to the returned routes. An unrated route is never `cleanest`.
9. **Map overlay.** `mapData` (schema v1, algorithm `route-samples-v1`) slices the returned polyline into contiguous segments, bands them (lowest, moderate, higher, unrated) and carries sample evidence, coverage, uncertainty and a 15 minute expiry. It does not join samples with invented lines. The client ignores expired overlays.

### Request

```http
POST /api/routes
content-type: application/json

{
  "origin":      { "latitude": 12.9784, "longitude": 77.6408 },
  "destination": { "latitude": 12.9352, "longitude": 77.6245 },
  "mode": "walk",
  "maxAlternatives": 3
}
```

### Response

```jsonc
{
  "routes": [
    {
      "id": "ors-1",
      "name": "Road route 1",
      "geometry": [[77.64, 12.97], …],        // GeoJSON [lng, lat]
      "durationSeconds": 2280, "distanceMeters": 4200,
      "durationMinutes": 38, "distanceKm": 4.2,
      "pollution": {
        "pm25": 41.3,                          // µg/m³, null when unrated
        "sourceMix": "modelled",               // modelled | unrated
        "confidence": "low",                   // low | unrated
        "sampleCount": 12,
        "modelledSampleCount": 11, "unratedSampleCount": 1,
        "timestamps": { "modelledAt": "…" }
      },
      "flags": { "cleanest": true, "fastest": false, "direct": false },
      "visualRole": "cleanest",
      "attribution": "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors",
      "mapData": { "schemaVersion": 1, "algorithmVersion": "route-samples-v1", … },
      "environment": { "exposureFactor": 0.94, "adjustedPm25": 38.8, "highlights": ["parks"], … }
    }
  ],
  "fetchedAt": "2026-11-13T06:30:00.000Z",
  "attribution": "…",
  "alternatives": { "requested": 3, "returned": 1, "warning": "…" }
}
```

`attribution` names only the providers whose routes are in the answer.

### Status codes

| Status | `code`    | Meaning                                                                |
| :----- | :-------- | :--------------------------------------------------------------------- |
| `200`  |           | Routes returned, possibly fewer than requested                         |
| `400`  |           | Bad JSON, coordinates, mode or alternatives, outside India, or too far |
| `413`  |           | Body over 8 KB                                                         |
| `429`  | `limited` | Per-person trip limit, with `retry-after`                              |
| `503`  | `off`     | Routes are switched off in the controls                                |
| `503`  | `busy`    | No provider returned a route, with `retry-after: 30`                   |

A missing `OPENROUTESERVICE_API_KEY` or an OpenRouteService failure does not produce an error by itself, because Valhalla answers. The middleware's `403`, `405`, `413` and `429` also apply.

### Caching

Responses carry `Cache-Control: no-store`. The server caches finished answers for 3 minutes in memory and 5 minutes in a shared edge cache, only when every route is rated. It caches road geometry for 10 minutes in memory and 24 hours in the shared cache, and Open-Meteo grid cells for 30 minutes. Keys are hashed. The client (`loadRoutes`) re-validates every field and returns `{ status: 'error' }` instead of throwing.

## Places and locality names

```http
GET /api/places?q=indiranagar%20metro&lat=12.97&lng=77.59&lang=en
GET /api/reverse?lat=12.97841&lng=77.64082&lang=en
```

Both proxy [Photon](https://photon.komoot.io/) (OpenStreetMap), need no key and normalise the answer with `src/app/lib/geo/photon.ts`. Photon's public instance is run by volunteers and is fair-use. Answers are shared at the edge for a day, each server instance stays under 200 calls a minute, and a `429` or `403` pauses calls for a minute. Self-host it if search becomes busy every day.

### `/api/places`

- The query is 2 to 100 characters. The answer is `{ results }` with at most 8 rows: `id, name, area, latitude, longitude, category`. Categories are station, bus stop, airport, food, shop, health, school, park, hotel, worship, street, area and place.
- Land-use polygons, parking, map notes and transit lines are dropped.
- Repeats are merged, including the same kind of place within 150 m (a station node and its building).
- Answers are cached 5 minutes, or 1 minute when one of two lookups failed.
- `502` only when every Photon request failed.

### Ranking

`geo/placeIntent.ts` and `geo/placeRank.ts` are pure. The query is parsed for a category word, in English or Hindi: metro, train or railway station, bus stop, bus stand, airport, cafe, restaurant, hospital, pharmacy, ATM, petrol, park, mall or hotel. "Near me" words are dropped. There are at most two Photon requests, in parallel.

**A bare category with `lat` and `lng`** ("metro"):

- Photon `/reverse` with `osm_tag` filters finds the nearest of that kind, with a radius per category.
- For metro, the second request gets the stations of the next metro city (`METRO_CITIES`, more than 40 km away). Otherwise it is a text search for the category's own words (3 s budget).
- Ranking is nearest first: your own city (25 km, or the category's reach), then far rows grouped into cities by distance. The next city keeps 2 of the 8 rows, and no far city fills more than 4.
- Mainline stations ("Railway", "Junction", "Cantonment") go last for "metro".
- In a town without a metro (Mysuru), the next metro city comes first.

**A category and a name** ("metro indiranagar"):

- The text search runs beside the name alone, filtered to the category's tags.
- Ranking is by text match in coarse buckets: whole word, then start of word, then inside. A name beats an area, and category words match rows of that kind.
- Nearby places (75 km) come before far ones, nearest first, with a short far tail.

**Anything else** is one text search, ranked the same way.

Observed on 2026-11-28: "metro" at 12.97,77.59 gave Central College, Vidhana Soudha, Cubbon Park, Chickpete, MG Road and KR Market, then Chennai's Egmore and Chennai Park. `/reverse` took 1 to 3 s and a text search about 1 s.

### Personal affinity

Affinity happens only in the browser (`applyAffinity`, `geo/pickHistory.ts`). A past Routes pick scores as a decayed pick count (half-life 30 days) times query relevance times a distance guard.

- Relevance: typed words start a word of the name or of a query used before picking it. A category word counts 0.7 and an area match 0.6.
- Distance: full within 75 km, zero by 300 km, unless the query names the place in whole words.
- Three recent picks put a place first for its own words. One pick lifts it about three rows.
- Up to two picked places that Photon did not return are added.

Nothing about picks is sent anywhere.

### `/api/reverse`

It returns `{ locality: { name, area, street? } | null }`: the popular area a local would name ("Indiranagar", "Koramangala", "Bandra West"), else the city.

- Photon gives 10 features within 3 km, and each votes for the areas in its `district` and `locality` fields (`geo/localityName.ts`). Nearer features weigh more. A second request for suburbs, towns and stations within 5 km adds context.
- "Indiranagar 1st Stage" and "Koramangala 4th Block" vote for their parent. Wards and numbered or plot names (Ward, Badavane, Cross, Main, Layout, digits) and long names score low. A plain sub-locality only counts when no district is mapped.
- A weak winner falls back to the city, then to the town a taluk is named after ("Yelahanka taluku" becomes "Yelahanka").
- `area` is "City, State". The answer is `null` over open water.
- It is cached 24 hours, or 5 minutes without the context. The client adds `v=3` so that old cached names are not reused.
- `400` for bad coordinates, `502` for upstream failure.

The app shows the name instead of coordinates for "My location", pinned points and saved current locations. The client falls back to Open-Meteo city search when `/api/places` fails, calls Photon directly when `/api/reverse` is unreachable, and shows "My location" when naming times out.

## Other endpoints

| Endpoint              | Answer                                                                                                                                                                                                                         | Cache                                         |
| :-------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------- |
| `GET /api/stations`   | `{ station }`, `null` when there is nothing honest to show. The point is rounded to 2 decimals. `400` on bad input.                                                                                                            | 15 min, or 5 min for null                     |
| `GET /api/config`     | Routes on or off, station settings, map provider and the public CARTO key                                                                                                                                                      | 60 s                                          |
| `GET /api/geo`        | Approximate city, country, timezone and position from the Cloudflare edge, or `null`                                                                                                                                           | Private, 1 hour                               |
| `POST /api/translate` | Up to 40 strings of up to 320 characters. Only Vayu's own interface text is translated, anything else comes back unchanged. Uses Workers AI, else LibreTranslate, else MyMemory. `429` on a translation quota, `503` otherwise | In memory, then 30 days per batch at the edge |

The station list is one shared copy in D1, refreshed about every 30 minutes.

## Browser-side data (no key needed)

| Client                                                 | Source                        | Used for                                                                          |
| ------------------------------------------------------ | ----------------------------- | --------------------------------------------------------------------------------- |
| `loadAirQuality` (`air/airQuality.ts`)                 | Open-Meteo current            | Summary AQI and pollutants. 8 s timeout, last-known cache, explicit demo fallback |
| `loadAirHistory` (`air/history.ts`)                    | Open-Meteo hourly             | Trends (24 hours and 7 days), highlights, derived air score. Cached on failure    |
| `loadRoutes` (`routes/loader.ts`)                      | `/api/routes`                 | Routes screen                                                                     |
| `searchPlaceHits`, `reverseLocality` (`geo/places.ts`) | `/api/places`, `/api/reverse` | Routes place search and the "My location" name                                    |
| `useOnlineStatus` (`air/connectivity.ts`)              | `navigator.onLine`            | Offline banner, refresh on reconnect                                              |

The fallback order for current air is live, then cached (marked stale), then demo (marked demo). History falls back to its cache and then to an error state. It never invents samples.

## Local storage keys

| Key                                       | Content                                            |
| :---------------------------------------- | :------------------------------------------------- |
| `vayu.language`                           | Language code, `en` by default                     |
| `vayu.onboarded`                          | First run done                                     |
| `vayu.prefs`                              | Display preferences, including `homeTheme`         |
| `vayu.profileName`                        | Profile name                                       |
| `vayu.savedPlaces`, `vayu.activePlace`    | Saved places with coordinates, and the current one |
| `vayu.air.last-known.*`                   | Cached current air per location                    |
| `vayu.air.history.*`                      | Cached 7-day history per location                  |
| `vayu.station.*`                          | Cached station reading per area                    |
| `vayu.config`                             | Last public settings                               |
| `vayu.basemap`                            | Which map provider to use for now                  |
| `vayu.routes.last`                        | Last routes per trip, up to 7 days                 |
| `vayu.recent.*`                           | Recent searches                                    |
| `vayu.placePicks`                         | Routes search picks (max 60) for ranking           |
| `vayu.lastFix`                            | Last GPS fix, 2 decimals, with time                |
| `vayu.langPacks.index`, `vayu.langPack.*` | Downloaded language packs                          |
| `vayu.dialHint`, `vayu.chartHold`         | Hints already shown                                |

`sessionStorage` also holds `vayu.geo.ip`, the approximate city from `/api/geo`. `src/app/lib/migrateStorage.ts` moves older numbered keys to plain names. No key contains credentials. See [data and privacy](DATA_AND_PRIVACY.md).

## Secrets and deployment

| Secret                            | Used by         | Without it                     |
| --------------------------------- | --------------- | ------------------------------ |
| `OPENROUTESERVICE_API_KEY`        | `/api/routes`   | Routes come from Valhalla only |
| `DATA_GOV_IN_API_KEY`             | `/api/stations` | Today shows the model estimate |
| `ADMIN_PASSWORD` (16+ characters) | `/api/admin/*`  | The control page stays shut    |
| `ADMIN_PATH` (16+ characters)     | `/admin/<path>` | The control page stays shut    |

Secrets are server-side only. Never prefix one with `VITE_`.

The database is bound as `DB` in `wrangler.toml`. Create its tables once on the live database:

```bash
npx wrangler d1 migrations apply vayu-control --remote
```

Use `--local` instead for development.

- **Local, frontend only:** `npm run dev:web` (no `/api`, so the app falls back to modelled data).
- **Local, full stack:** copy `.dev.vars.example` to `.dev.vars`, then `npm run dev` (Vite on `:5173`, passing `/api` to the Functions on `:8788`).
- **Production:** connect the repo to Cloudflare Pages (build `npm run verify`, output `dist`, Node 24), add the secrets and create the database tables.

## When a lot of people arrive

On Cloudflare's free plan nothing is billed. When a daily allowance runs out, that part stops until midnight UTC.

| Allowance                              | A day          | When it runs out                                                |
| :------------------------------------- | :------------- | :-------------------------------------------------------------- |
| Pages, scripts, fonts, pictures        | No limit       |                                                                 |
| Calls to `/api`                        | 100,000        | Today and Trends still work. Routes, search and stations stop   |
| D1 rows written, rows read             | 100,000 and 5M | Per-person limits move to memory, Routes uses the backup router |
| OpenRouteService (`dailyCap`)          | 1,800          | Routes uses Valhalla                                            |
| Open-Meteo, from each visitor's own IP | 10,000 each    | That visitor sees their last saved reading                      |

A first visit makes about four `/api` calls and a return visit two at most, so the free plan carries roughly 25,000 new visitors a day.

Set these once in the Cloudflare dashboard. They can't live in this repo:

1. **Fail open.** Pages project, **Settings**, **Runtime**: choose **Fail open**, so the app still loads when the `/api` allowance is gone.
2. **One rate limiting rule** on the domain: path starts with `/api/`, 60 requests in 10 seconds, block. Blocked calls never reach the Functions, so they don't use the allowance. Keep it loose, because many phones can share one address.
3. **Redirect `<project>.pages.dev`** to the domain with a bulk redirect. The rule in step 2 only covers the domain.
4. **Delete old deployments.** Each keeps its own address, its own code and the secrets it was built with. After deleting them, or if in doubt, replace the keys.

Turnstile isn't used. The caps already protect the paid key, and a check before every trip would slow down real people. If scripts keep spending the daily routes, add it to `/api/routes` only.

Open-Meteo, CARTO and Photon are free for non-commercial use. Ads or subscriptions need their paid plans.

## Testing the backend

`npm run test:run` covers the route function contract, OpenRouteService failure handling, sampling, scoring and confidence rules, map-data derivation and validation, Open-Meteo normalisation, history summaries, caching and storage failure paths.
