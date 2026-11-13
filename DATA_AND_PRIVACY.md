# Data and privacy

Vāyu is a local-first PWA with no accounts or Vāyu-managed user database in the
current scope. This page explains browser storage, request recipients, and the
limits of the local-first claim.

## What stays in the browser

Vāyu stores interface state in browser `localStorage`. Depending on use, this
can include onboarding completion, language preference, saved-place labels and
areas, the active saved place, and last-known client air results. The service
worker caches static application files so the app can load offline.

This storage is scoped to the browser profile and Vāyu origin. It isn't synced
through a Vāyu account or database. You can remove it through browser site-data
controls. The Profile sheet also provides a local saved-place clearing action
where available.

## Location and saved places

Vāyu requests geolocation only after you choose the location action in Navigate.
Your browser controls permission. If you deny it, it times out, or it isn't
supported, Vāyu uses its configured area and doesn't claim to know your location.

Coordinates can be sent to providers for coordinate-specific air context and
road routing. Saved places are local labels and areas entered into the app; they
aren't verified addresses, accounts, or monitor locations. Avoid entering
information you wouldn't want retained in this browser profile.

## Network recipients

The following recipients can receive request data when the related feature is
used:

| Recipient                                  | Purpose                                                                               | Data relevant to the request                                                                      |
| ------------------------------------------ | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Cloudflare Pages                           | Serves the app and runs same-origin route and monitor adapters.                       | Standard web-request metadata; route endpoints, mode, alternatives, and monitor query parameters. |
| OpenRouteService                           | Supplies road route geometry, distance, and duration through the server-side adapter. | Origin, destination, travel profile, and requested alternatives sent server-to-server.            |
| data.gov.in / CPCB data pipeline           | Supplies official monitor records through the server-side adapter.                    | Server-to-server monitor-source request; the API key stays server-side.                           |
| Open-Meteo                                 | Supplies modeled PM2.5 point context and route sample context.                        | Requested coordinates and air-quality query parameters.                                           |
| CARTO and OpenStreetMap map infrastructure | Supplies MapLibre basemap styles, tiles, and attribution-linked map data.             | Standard style and tile requests based on the viewed map area.                                    |

These providers have their own terms, privacy practices, logging, rate limits,
availability, and retention rules. Read their current policies before a
production deployment or sensitive use. Local browser storage doesn't remove the
network metadata a third-party request can expose.

## Credentials and secrets

`DATA_GOV_IN_API_KEY` is a server-side Cloudflare Pages secret used only by
`/api/air-monitors`. `OPENROUTESERVICE_API_KEY` is a server-side Pages secret
used only by `/api/routes`. Neither may be placed in `VITE_*`, committed to
source control, stored in `localStorage`, embedded in a client bundle, or copied
into support screenshots. A missing or invalid secret must return an unavailable
state, never a demo or fabricated fresh monitor, road route, rating, or
recommendation.

## Retention and deletion

There is no Vāyu account record to delete in the current architecture. To clear
Vāyu data from a device, clear the site's storage in browser settings; this
removes local preferences, saved places, and cached client data for that origin.
It can also remove offline app assets and require an app reload or reinstall.

Third-party providers control any records they retain for requests made to their
services. Vāyu can't delete those provider-side logs. Deployment operators must
set and disclose added analytics, error reporting, proxy logging, or server
storage before enabling them.

## Health and safety limits

Air data can be delayed, incomplete, geographically distant, modeled, cached, or
unavailable. ORS roads and route ratings are comparative context only. They do
not measure personal exposure or establish that a route is healthy or safe.
Don't use Vāyu as a diagnostic, emergency, treatment, navigation, or personal
exposure tool.

For source provenance, read [Data sources and provenance](DATA_SOURCES.md). For
service boundaries, read [Architecture](ARCHITECTURE.md).
