# Backend guide

Vāyu has no database, accounts, or analytics service. The "backend" is two
[Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
that hold provider credentials, validate input, and normalise upstream data, plus
a set of typed browser clients in `src/app/lib` that call them.

```
functions/api/routes.ts         POST /api/routes         road routes + air rating
functions/api/air-monitors.ts   GET  /api/air-monitors   CPCB monitors near a point
src/app/lib/routes/             client loader, sampling, scoring, classification
src/app/lib/map-data/           platform-neutral route overlay contract (v1)
src/app/lib/air/                Open-Meteo client, history, CPCB client, connectivity
src/app/lib/storage.ts          fail-safe localStorage helpers
```

Both Functions import shared pure code from `src/app/lib`, so scoring and
sampling are tested once (Vitest) and run identically in the browser and on the
edge.

## How a route is produced

```mermaid
sequenceDiagram
  participant UI as Browser (Routes screen)
  participant FN as POST /api/routes
  participant ORS as OpenRouteService
  participant CPCB as data.gov.in (CPCB)
  participant OM as Open-Meteo
  UI->>FN: origin, destination, mode, maxAlternatives
  FN->>FN: validate (coords, distinct, mode, body ≤ 8 KB)
  FN->>ORS: directions (GeoJSON) per profile
  ORS-->>FN: up to 3 road routes
  FN->>FN: sample ≤ 12 equal-distance points per route
  par observed
    FN->>CPCB: monitors near trip centre (15 km)
  and modelled
    FN->>OM: PM2.5 for each sample coordinate
  end
  FN->>FN: score route, classify cleanest / fastest / direct, derive mapData v1
  FN-->>UI: routes[], fetchedAt, attribution (no-store)
```

1. **Validate.** Coordinates must be finite and distinct; `mode` is `walk`,
   `cycle`, or `drive` (ORS profiles `foot-walking`, `cycling-regular`,
   `driving-car`); `maxAlternatives` is 1–3. Oversized bodies return `413`,
   malformed JSON `400`.
2. **Geometry.** ORS returns real road geometry. Features without a usable
   `LineString` or summary are discarded; if none remain the response is `502`.
3. **Sampling.** Up to 12 samples at equal intervals of cumulative distance
   (`sampling.ts`).
4. **Evidence per sample.** A CPCB PM2.5 observation within **15 km** and no
   older than **90 minutes** wins. Otherwise Open-Meteo modelled PM2.5 fills the
   gap. Otherwise the sample is _unrated_.
5. **Score** (`scoring.ts`). Every sample carries equal weight (a constant-speed
   approximation of the ORS duration). The route PM2.5 is the weighted mean of
   rated samples. At least **60 %** weighted coverage is required, otherwise the
   route is `unrated`. Source mix is `observed`, `modelled`, `mixed`, or
   `unrated`; confidence is `high` only when fresh observations cover nearly
   all journey time and stays `low` for fully modelled routes.
6. **Classify.** Flags `cleanest`, `fastest`, `direct` are relative to the
   returned alternatives only. An unrated route is never `cleanest`.
7. **Map overlay.** `mapData` (schema v1, algorithm `route-samples-v1`) slices
   the ORS polyline into contiguous segments, bands them (lowest, moderate,
   higher, unrated), and carries sample evidence, coverage, uncertainty and a
   15-minute expiry. The client ignores expired overlays.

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
      "id": "route-1",
      "name": "…",
      "geometry": [[77.64, 12.97], …],        // GeoJSON [lng, lat]
      "durationMinutes": 38, "distanceKm": 4.2,
      "pollution": {
        "pm25": 41.3,                          // µg/m³, null when unrated
        "sourceMix": "mixed",                  // observed | modelled | mixed | unrated
        "confidence": "medium",
        "sampleCount": 12, "observedSampleCount": 5,
        "modelledSampleCount": 6, "unratedSampleCount": 1,
        "monitorCount": 2,
        "timestamps": { "observedAt": "…", "modelledAt": "…" }
      },
      "flags": { "cleanest": true, "fastest": false, "direct": false },
      "visualRole": "cleanest",
      "attribution": "© openrouteservice.org by HeiGIT | Map data © OpenStreetMap contributors",
      "mapData": { "schemaVersion": 1, "algorithmVersion": "route-samples-v1", … }
    }
  ],
  "fetchedAt": "2026-11-13T06:30:00.000Z",
  "attribution": "…"
}
```

| Status | Meaning                                              |
| ------ | ---------------------------------------------------- |
| `200`  | Routes returned (possibly fewer than requested)      |
| `400`  | Invalid coordinates, mode, alternatives, or JSON     |
| `413`  | Body larger than 8 KB                                |
| `502`  | ORS unreachable, rejected, or returned unusable data |
| `503`  | `OPENROUTESERVICE_API_KEY` is not configured         |

Responses are `Cache-Control: no-store`. The client (`loadRoutes`) re-validates
every field and returns `{ status: 'error' }` rather than throwing.

## Observed monitors

```http
GET /api/air-monitors?latitude=12.97&longitude=77.59&radiusKm=15
```

The Function queries the data.gov.in "Real Time Air Quality Index at various
locations" resource (8 s timeout), keeps stations inside `radiusKm` (max 100),
groups pollutant rows per station, and returns `{ monitors, fetchedAt }`. Each
monitor has an id, name, coordinates, an observation timestamp and per-pollutant
averages. `400` invalid query, `503` missing `DATA_GOV_IN_API_KEY`, `502`
upstream failure. An empty list is a successful response and never means "clean
air".

## Browser-side data (no key needed)

| Client                                    | Source              | Used for                                                                       |
| ----------------------------------------- | ------------------- | ------------------------------------------------------------------------------ |
| `loadAirQuality` (`air/airQuality.ts`)    | Open-Meteo current  | Summary AQI, pollutants; 8 s timeout, last-known cache, explicit demo fallback |
| `loadAirHistory` (`air/history.ts`)       | Open-Meteo hourly   | Trends (24 h + 7 day), highlights, derived air score; cached on failure        |
| `loadAirMonitors` (`air/monitors.ts`)     | `/api/air-monitors` | Observed monitor markers on the route map                                      |
| `loadRoutes` (`routes/loader.ts`)         | `/api/routes`       | Routes screen and watch hand-off                                               |
| `useOnlineStatus` (`air/connectivity.ts`) | `navigator.onLine`  | Offline banner, refresh on reconnect                                           |

Fallback order for current air is **live → cached (marked stale) → demo (marked
demo)**. History falls back to its cache and then to an error state; it never
invents samples.

## Local storage keys

| Key                     | Content                                 |
| ----------------------- | --------------------------------------- |
| `vayu.language`         | `hindi` or `kannada` secondary language |
| `vayu.savedPlaces`      | Saved places with coordinates           |
| `vayu.activePlace`      | Selected place id                       |
| `vayu.prefs`            | Display preferences                     |
| `vayu.watchHandoff`     | Last route sent to the watch            |
| `vayu.air.last-known.*` | Cached current air per location         |
| `vayu.air.history.*`    | Cached 7-day history per location       |

No key contains credentials. See [DATA_AND_PRIVACY.md](../DATA_AND_PRIVACY.md).

## Secrets and deployment

| Secret                     | Used by             | Without it                       |
| -------------------------- | ------------------- | -------------------------------- |
| `OPENROUTESERVICE_API_KEY` | `/api/routes`       | `503`; Routes screen explains it |
| `DATA_GOV_IN_API_KEY`      | `/api/air-monitors` | `503`; no observed markers       |

Both are server-side only. Never prefix them with `VITE_`.

- **Local, frontend only:** `npm run dev` (Functions are not emulated).
- **Local, full stack:** copy `.dev.vars.example` to `.dev.vars`, then
  `npm run dev:api` (Wrangler serves Functions on `:8788` and proxies Vite).
- **Production:** connect the repo to Cloudflare Pages (build `npm run build`,
  output `dist`, Node 20), add both secrets, and add a WAF rate-limit rule on
  `/api/routes`.

## Testing the backend

`npm run test:run` covers: route function request/response contract, ORS
failure handling, sampling, scoring and confidence rules, map-data derivation
and validation, the monitor function and client, Open-Meteo normalisation,
history summarisation, caching, and storage failure paths.
