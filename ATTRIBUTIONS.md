# Third-party attributions

Vayu uses the following third-party software, map sources, routing, and air-data
services. This list covers application-level attributions; dependency license
texts remain in their packages and distribution artifacts.

## MapCN and MapLibre GL JS

Interactive maps use Vayu's vendored
[MapCN](https://mapcn.dev/) registry component, built on
[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/). MapLibre GL JS is
distributed under the
[BSD 3-Clause License](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt).

## CARTO and OpenStreetMap

The MapLibre basemap uses CARTO styles and OpenStreetMap data. Vayu shows the
required map attribution for
[OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and
[CARTO](https://carto.com/attributions). Map use remains subject to their
applicable terms and notices.

## Routing and air-data services

Place search in Routes (stations, restaurants, streets, areas) and the nearest-locality
name shown for "My location" come from [Photon](https://photon.komoot.io/) by
komoot, a search over [OpenStreetMap](https://www.openstreetmap.org/copyright)
contributors' data (ODbL), reached through Vayu's same-origin `/api/places` and
`/api/reverse`. The public Photon instance is fair-use only.

Road geometry, distance, and duration are supplied by
[OpenRouteService](https://openrouteservice.org/); Vayu displays provider
attribution returned with its route response. Official monitor records are
accessed from the Government of India
[data.gov.in real-time AQI resource](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations)
within the CPCB data context. Modeled air context uses
[Open-Meteo's Air Quality API](https://open-meteo.com/en/docs/air-quality-api).

These sources don't endorse Vayu, and Vayu doesn't claim ownership of their
data, routes, maps, or outputs.
