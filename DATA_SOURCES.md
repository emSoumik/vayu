# Data sources and provenance

Vayu treats origin and freshness as part of every value. This page defines the
terms used in the app and each source's limits. It does not certify real-time
availability, completeness, data quality, routing suitability, or health safety.

## Evidence taxonomy

Every air-related display uses one of these states. Don't use “live” alone when
it can pass a model estimate off as a measurement.

| State           | Meaning                                                                          | Must not imply                                                    |
| --------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Modeled**     | Open-Meteo grid-point estimate for a coordinate.                                 | A physical station, instrument observation, or named monitor.     |
| **Cached**      | A prior modeled result from browser or HTTP cache.                               | A newly obtained model result.                                    |
| **Demo**        | Intentionally static product fixture.                                            | Provider data, an environmental reading, or a health measurement. |
| **Unavailable** | Configuration, authorization, network, parsing, rate-limit, or upstream failure. | A zero value or clean air.                                        |

Cached data keeps its original lineage. Use the supplied model and
retrieval timestamps to establish age; transport caching does not make an old
estimate new.

## Modeled point and route context

[Open-Meteo's Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
provides modeled atmospheric PM2.5 for requested coordinates. It is Vayu's
only air source, for single places and for route samples. It is never a monitor,
sensor, station, or official observation.

A route rating is modeled or unrated. Vayu samples ORS
road geometry at up to 12 equal-distance points and assigns each point an equal
share of the aggregate ORS duration. The resulting PM2.5 average approximates
constant speed; it does not use measured or provider-supplied segment travel
times. Vayu discloses modeled and unrated counts and timestamps. This
is a comparative indicator, not a street-level measurement, exposure estimate,
or health recommendation.

The route response can also carry an optional versioned `mapData` overlay.
Version 1 keeps immutable evidence at each sample, source identifiers
and timestamps, weighted coverage, uncertainty, expiry, and contiguous road
segments cut only from the ORS polyline. Segment colors compare sections of the
selected route: green is its lowest estimated band, orange its higher band,
purple its middle band, and slate means insufficient data. They are interpolated
route estimates, not street-level observations. `algorithmVersion` prevents a
later scoring change from silently changing the meaning of stored results.

## Routing and map context

[OpenRouteService](https://openrouteservice.org/) supplies route geometry,
distance, and duration through Vayu's same-origin `POST /api/routes` adapter.
The returned GeoJSON lines are ORS road geometry, not generated fixture lines or
turn-by-turn instructions. ORS availability, coverage, restrictions, and timing
remain provider-dependent.

The interactive map uses the vendored
[MapCN](https://mapcn.dev/) registry component with
[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/). CARTO provides the
basemap style and OpenStreetMap provides underlying map data; the map displays
both required attributions. Basemap tiles, labels, pins, and road lines provide
context only. They don't prove that a road is currently usable or that an air
value applies at every mapped point.

## Provider failures and limits

When ORS, Open-Meteo, or an adapter fails, Vayu reports the relevant
unavailable state rather than inventing a route, measurement, score, or
recommendation. A model or cached result may appear only with its own lineage.

No current source supports individual exposure, medical risk, treatment,
clinical monitoring, indoor-air conclusions, traffic-aware directions, or a
guarantee that one route is healthier. Any future derived metric needs a
documented method, inputs, uncertainty, validation, and source disclosure.
