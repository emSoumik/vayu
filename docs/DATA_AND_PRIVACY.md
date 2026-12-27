# Data and privacy

This page is for anyone who wants to know what Vayu stores and who receives
requests. Vayu is a local-first PWA with no accounts, profiles or analytics in
the current scope. The page explains browser storage, request recipients, and
the limits of the local-first claim.

## What stays in the browser

Vayu stores interface state in browser `localStorage`. Depending on use, this
can include onboarding completion, language preference and downloaded language
packs, display preferences, a profile name, saved-place labels, areas and
coordinates, the active saved place, search history, recent routes, and
last-known client air results. `sessionStorage` holds the approximate city for
one browser session. The service worker caches static application files so the
app can load offline. The full list of keys is in the
[backend guide](BACKEND.md#local-storage-keys).

This storage is scoped to the browser profile and Vayu origin. It isn't synced
through a Vayu account or database. You can remove it through browser site-data
controls. **Clear data** at the foot of the You tab also removes Vayu's
`localStorage` keys, and you can remove single places under Places.

## Location and saved places

Vayu asks for geolocation only after you choose a location action. Once you
have allowed it, the Routes place search reads your position quietly to rank
nearby places. It never shows a prompt of its own. Your browser controls permission. If you deny it, it times out, or it isn't
supported, Vayu uses its configured area and doesn't claim to know your location.

Coordinates can be sent to providers for coordinate-specific air context and
road routing. Before you share a location, Vayu can use the approximate city
that Cloudflare derives from your connection (`/api/geo`). Saved places are
local labels and areas entered into the app. They aren't verified addresses,
accounts, or monitor locations. Avoid entering
information you wouldn't want retained in this browser profile.

The Routes place search keeps two more keys on the device:

- `vayu.lastFix`: the last GPS fix the app got (from "Use my location", or read
  silently when location permission is already granted), rounded to two decimals
  (about 1 km), with its time. It ranks "nearest" results and is ignored after
  24 hours. Vayu never shows a location prompt to fill it.
- `vayu.placePicks`: up to 60 places picked in the Routes search (name, area,
  coordinates, kind, a decayed pick count, the last pick time and up to 12 words
  typed before picking). It ranks your usual places first.

The picks never leave the device. The ranking point (the fix, else the active
place) goes with each search to `/api/places` rounded to three decimals (about
100 m, so "nearest first" is in true order). The Function passes only two
decimals (about 1 km) on to Photon. To name an area (for example for "My
location"), the app sends the point with four decimals (about 10 m) to
`/api/reverse`, which passes it to Photon. If `/api/reverse` can't be reached,
the browser asks Photon directly. `vayu.lastFix` and `vayu.placePicks` start with `vayu`, so **Clear data**
(`clearVayuStorage`) and clearing the site's storage remove them.

## Network recipients

The following recipients can receive request data when the related feature is
used:

| Recipient                              | Purpose                                                                               | Data relevant to the request                                                                                                                                         |
| -------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cloudflare Pages                       | Serves the app and runs same-origin API adapters.                                     | Standard web-request metadata, route endpoints, mode, alternatives, place search queries, coordinates for place names and stations, and interface text to translate. |
| OpenRouteService                       | Supplies road route geometry, distance, and duration through the server-side adapter. | Origin, destination, travel profile, and requested alternatives sent server-to-server.                                                                               |
| Valhalla (FOSSGIS)                     | Supplies backup and extra routes.                                                     | Origin, destination, any park waypoint and travel profile, sent server-to-server.                                                                                    |
| Open-Meteo                             | Supplies modelled PM2.5 point context, route sample context, and city search.         | Requested coordinates and air-quality query parameters, and the typed place name for city search.                                                                    |
| Photon (komoot)                        | Supplies place search and area names.                                                 | The search text and rounded ranking point, or the point to name. Sent by the server, or by the browser if the server can't be reached for naming.                    |
| CARTO or OpenFreeMap                   | Serves the basemap styles and tiles.                                                  | Standard style and tile requests based on the viewed map area.                                                                                                       |
| OpenFreeMap                            | Supplies map tiles that the server reads to rate routes.                              | Tile requests for the area of the trip, sent server-to-server.                                                                                                       |
| data.gov.in                            | Supplies one list of CPCB station readings for everyone.                              | Nothing about the visitor.                                                                                                                                           |
| Google Fonts                           | Serves the app's fonts and the fonts some languages need.                             | Standard web requests from your browser, including the font asked for.                                                                                               |
| Workers AI, LibreTranslate or MyMemory | Translates the interface for extra languages.                                         | The app's own interface text and the target language, sent server-to-server.                                                                                         |

A browser with a built-in translator may translate on the device instead.

These providers have their own terms, privacy practices, logging, rate limits,
availability, and retention rules. Read their current policies before a
production deployment or sensitive use. Local browser storage doesn't remove the
network metadata a third-party request can expose.

## What the server keeps

Vayu has a small Cloudflare D1 database for its live controls. It holds:

- the owner's settings and a log of changes to them;
- daily totals per provider, kept for about 60 days;
- request counts for the abuse limits. The key is an HMAC of the date and the IP
  address (for IPv6, its /64 network), so it changes daily. The raw IP address
  is never stored. Rows are deleted after about two days. A separate short-lived
  counter holds the address in server memory only, for about a minute;
- one shared copy of CPCB's station list.

Cloudflare's cache also holds finished routes, air estimates and place search
answers for up to a day, and translated interface text for a month, all under
hashed keys. It holds area names for up to a day under the requested
coordinates. Nothing in either place is linked to a person.

## Credentials and secrets

`OPENROUTESERVICE_API_KEY`, `DATA_GOV_IN_API_KEY`, `ADMIN_PASSWORD` and `ADMIN_PATH` are
server-side Cloudflare Pages secrets. The CARTO key is different: browsers must
send it, so it is public, and CARTO limits it by website. A server-side secret
must never be placed in `VITE_*`, committed to
source control, stored in `localStorage`, embedded in a client bundle, or copied
into support screenshots. A missing or invalid secret must return an unavailable
state, never a demo or fabricated road route, rating, or
recommendation.

## Retention and deletion

There is no Vayu account to delete. **Clear data** in the You tab removes
Vayu's `localStorage` keys and reloads the app. To clear everything from a
device, clear the site's storage in browser settings. That removes local
preferences, saved places, and cached client data for that origin. It can also
remove offline app assets and require an app reload or reinstall.

Third-party providers control any records they retain for requests made to their
services. Vayu can't delete those provider-side logs. Deployment operators must
set and disclose added analytics, error reporting, proxy logging, or server
storage before enabling them.

## Health and safety limits

Air data can be delayed, incomplete, geographically distant, modelled, cached, or
unavailable. ORS roads and route ratings are comparative context only. They do
not measure personal exposure or establish that a route is healthy or safe.
Don't use Vayu as a diagnostic, emergency, treatment, navigation, or personal
exposure tool.

For source provenance, read [Data sources and provenance](DATA_SOURCES.md). For
service boundaries, read [Architecture](ARCHITECTURE.md).
