# Backend guide

Vayu has no accounts or analytics. A small D1 database holds the owner's
settings, usage counts and the station list, and the app works without it. The "backend" is a few
[Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/)
that hold the provider key, validate input, and normalise upstream data, plus
a set of typed browser clients in `src/app/lib` that call them.

```
functions/api/routes.ts         POST /api/routes         road routes + air rating
functions/api/places.ts         GET  /api/places         any place (station, café, street, area)
functions/api/reverse.ts        GET  /api/reverse        popular area name for a point
functions/api/stations.ts       GET  /api/stations       nearest fresh CPCB station
functions/api/config.ts         GET  /api/config         public settings: map, routes, stations
functions/api/admin/            /api/admin/*             the owner's controls, signed in only
src/server/control/             settings, limits, sessions, usage counts
src/app/lib/routes/             client loader, sampling, scoring, classification
src/app/lib/map-data/           platform-neutral route overlay contract (v1)
src/app/lib/air/                Open-Meteo client, history, connectivity
src/app/lib/storage.ts          fail-safe localStorage helpers
```

The Functions import shared pure code from `src/app/lib`, so scoring and
sampling are tested once (Vitest) and run identically in the browser and on the
edge.

## How a route is produced

```mermaid
sequenceDiagram
  participant UI as Browser (Routes screen)
  participant FN as POST /api/routes
  participant ORS as OpenRouteService
  participant OM as Open-Meteo
  UI->>FN: origin, destination, mode, maxAlternatives
  FN->>FN: validate (coords, distinct, mode, body ≤ 8 KB)
  FN->>ORS: directions (GeoJSON) per profile
  ORS-->>FN: up to 3 road routes
  FN->>FN: sample ≤ 12 equal-distance points per route
  FN->>OM: PM2.5 for each sample coordinate
  FN->>FN: score route, classify cleanest / fastest / direct, derive mapData v1
  FN-->>UI: routes[], fetchedAt, attribution (no-store)
```

1. **Validate.** Coordinates must be finite and distinct; `mode` is `walk`
   or `cycle` (ORS profiles `foot-walking`, `cycling-regular`; the API host is
   `api.heigit.org/openrouteservice`, as `api.openrouteservice.org` was retired on 2026-11-24); `maxAlternatives` is 1–3. Oversized bodies return `413`,
   malformed JSON `400`.
2. **Geometry.** ORS returns real road geometry. Features without a usable
   `LineString` or summary are discarded; if none remain the response is `502`.
3. **Sampling.** Up to 12 samples at equal intervals of cumulative distance
   (`sampling.ts`).
4. **Evidence per sample.** Open-Meteo modelled PM2.5 for the sample's
   coordinates. Without a value the sample is _unrated_.
5. **Score** (`scoring.ts`). Every sample carries equal weight (a constant-speed
   approximation of the ORS duration). The route PM2.5 is the weighted mean of
   rated samples. At least **60 %** weighted coverage is required, otherwise the
   route is `unrated`. Source mix is `modelled` or `unrated`; confidence is
   `low` for every rated route, because no street-level reading backs it.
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
        "sourceMix": "modelled",               // modelled | unrated
        "confidence": "low",                   // low | unrated
        "sampleCount": 12,
        "modelledSampleCount": 11, "unratedSampleCount": 1,
        "timestamps": { "modelledAt": "…" }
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

## Places and locality names

```http
GET /api/places?q=indiranagar%20metro&lat=12.97&lng=77.59&lang=en
GET /api/reverse?lat=12.97841&lng=77.64082&lang=en
```

Both proxy [Photon](https://photon.komoot.io/) (OpenStreetMap), need no key, and
normalise the answer with `src/app/lib/geo/photon.ts`.

- `/api/places` (query 2–100 chars) returns `{ results }` of at most 8 rows:
  `id, name, area, latitude, longitude, category` (station, bus stop, airport,
  food, shop, health, school, park, hotel, worship, street, area, place).
  Land-use polygons, parking, map notes and transit lines are dropped, repeats
  merged (also the same kind of place within 150 m: a station node and its
  building). Cached 5 min (1 min when one of the two lookups failed).
- Ranking (`geo/placeIntent.ts`, `geo/placeRank.ts`, pure). The query is parsed for
  a category word (en/hi: metro, train/railway station, bus stop, bus stand,
  airport, cafe, restaurant, hospital, pharmacy, ATM, petrol, park, mall, hotel;
  "near me" words dropped). At most two Photon requests, in parallel:
  - bare category + `lat`/`lng` ("metro"): Photon `/reverse` with `osm_tag` filters
    (nearest of that kind, per-category radius), plus, for metro, the stations of
    the next metro city (`METRO_CITIES`, > 40 km away), else a text search for
    the category's own words (3 s budget). Ranked nearest first: your own city
    (25 km, or the category's reach), then far rows grouped into cities by
    distance; the next city keeps 2 of the 8 rows, no far city fills more than 4.
    Mainline stations ("Railway", "Junction", "Cantonment") go last for "metro";
    in a town without a metro (Mysuru) the next metro city comes first.
  - category + name ("metro indiranagar"): the text search plus the name alone
    filtered to the category's tags. Ranked by text match (whole word > start of
    word > inside; name > area; category words match rows of that kind) in coarse
    buckets, then nearby (75 km) before far, nearest first; a short far tail.
  - anything else: one text search, ranked the same way.
  - Live (2026-11-28): "metro" at 12.97,77.59 gives Central College, Vidhana
    Soudha, Cubbon Park, Chickpete, MG Road, KR Market, then Chennai's Egmore and
    Chennai Park; `/reverse` takes 1-3 s (text search ~1 s).
- Personal affinity happens only in the browser (`applyAffinity`, `geo/pickHistory.ts`):
  past Routes picks, a decayed pick count (half-life 30 days) x query relevance
  (typed words start a word of the name or of a query used before picking it;
  category word 0.7; area 0.6) x a distance guard (full within 75 km, 0 by 300 km
  unless the query names the place in whole words). Three recent picks put a place
  first for its own words; one pick lifts it about three rows. Up to two picked
  places Photon did not return are added. Nothing about picks is sent anywhere.
- `/api/reverse` returns `{ locality: { name, area, street? } | null }`: the
  popular area a local would name ("Indiranagar", "Koramangala", "Bandra West"),
  else the city. It asks Photon for 10 features within 3 km and lets each vote for
  the areas in its `district`/`locality` fields (`geo/localityName.ts`, nearer
  features weigh more). "Indiranagar 1st Stage" / "Koramangala 4th Block" vote for
  their parent; wards, numbered or plot names (Ward, Badavane, Cross, Main, Layout,
  digits) and long names score low; a plain sub-locality only counts when no
  district is mapped. Too weak a winner falls back to the city, then to the town a
  taluk is named after ("Yelahanka taluku" -> "Yelahanka"). `area` is "City,
  State". `null` over open water. Cached 24 h (the client adds `v=2` so old
  cached names are not reused). The app shows this instead of coordinates for
  "My location", pinned points and Profile > Add place > Use current location.
- `400` invalid input, `502` upstream failure. The client falls back to Open-Meteo
  city search when `/api/places` fails, and to "My location" when naming times out.
- Photon's public instance is fair-use (no heavy or bulk traffic). Self-host it or
  use a paid geocoder before a real launch.

## Browser-side data (no key needed)

| Client                                                 | Source                        | Used for                                                                       |
| ------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------------ |
| `loadAirQuality` (`air/airQuality.ts`)                 | Open-Meteo current            | Summary AQI, pollutants; 8 s timeout, last-known cache, explicit demo fallback |
| `loadAirHistory` (`air/history.ts`)                    | Open-Meteo hourly             | Trends (24 h + 7 day), highlights, derived air score; cached on failure        |
| `loadRoutes` (`routes/loader.ts`)                      | `/api/routes`                 | Routes screen and watch hand-off                                               |
| `searchPlaceHits`, `reverseLocality` (`geo/places.ts`) | `/api/places`, `/api/reverse` | Routes place search; "My location" name                                        |
| `useOnlineStatus` (`air/connectivity.ts`)              | `navigator.onLine`            | Offline banner, refresh on reconnect                                           |

Fallback order for current air is **live → cached (marked stale) → demo (marked
demo)**. History falls back to its cache and then to an error state; it never
invents samples.

## Local storage keys

| Key                     | Content                                  |
| ----------------------- | ---------------------------------------- |
| `vayu.language`         | language code, `en` or `hi` by default   |
| `vayu.savedPlaces`      | Saved places with coordinates            |
| `vayu.activePlace`      | Selected place id                        |
| `vayu.prefs`            | Display preferences                      |
| `vayu.watchHandoff`     | Last route sent to the watch             |
| `vayu.air.last-known.*` | Cached current air per location          |
| `vayu.air.history.*`    | Cached 7-day history per location        |
| `vayu.placePicks`       | Routes search picks (max 60) for ranking |
| `vayu.lastFix`          | Last GPS fix, 2 decimals, with time      |

No key contains credentials. See [DATA_AND_PRIVACY.md](../DATA_AND_PRIVACY.md).

## Secrets and deployment

| Secret                            | Used by         | Without it                     |
| --------------------------------- | --------------- | ------------------------------ |
| `OPENROUTESERVICE_API_KEY`        | `/api/routes`   | Routes come from Valhalla only |
| `DATA_GOV_IN_API_KEY`             | `/api/stations` | Today shows the model estimate |
| `ADMIN_PASSWORD` (16+ characters) | `/api/admin/*`  | The control page stays shut    |
| `ADMIN_PATH` (16+ characters)     | `/admin/<path>` | The control page stays shut    |

Secrets are server-side only. Never prefix one with `VITE_`.

The database is bound as `DB` in `wrangler.toml`. Create its tables once:

```bash
npx wrangler d1 migrations apply vayu-control --remote
```

- **Local, frontend only:** `npm run dev` (Functions are not emulated).
- **Local, full stack:** copy `.dev.vars.example` to `.dev.vars`, then
  `npm run dev:api` (Wrangler serves Functions on `:8788` and proxies Vite).
- **Production:** connect the repo to Cloudflare Pages (build `npm run verify`,
  output `dist`, Node 24), add the secrets and create the database tables.

## Testing the backend

`npm run test:run` covers: route function request/response contract, ORS
failure handling, sampling, scoring and confidence rules, map-data derivation
and validation, Open-Meteo normalisation,
history summarisation, caching, and storage failure paths.
