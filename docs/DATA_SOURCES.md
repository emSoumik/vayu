# Data sources and provenance

This page is for anyone who needs to know where Vayu's numbers come from. Vayu
treats origin and freshness as part of every value. The page defines the terms
used in the app and each source's limits. It does not certify real-time
availability, completeness, data quality, routing suitability, or health safety.

## Evidence taxonomy

Every air-related display uses one of these states. Don't use “live” alone when
it can pass a model estimate off as a measurement.

| State           | Meaning                                                                          | Must not imply                                                    |
| --------------- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| **Station**     | A CPCB station's 24-hour average, with its name, distance and time.              | A reading for this street or this minute.                         |
| **Modelled**    | Open-Meteo grid-point estimate for a coordinate.                                 | A physical station, instrument observation, or named monitor.     |
| **Cached**      | A prior modelled result from browser or HTTP cache.                              | A newly obtained model result.                                    |
| **Demo**        | Intentionally static product fixture.                                            | Provider data, an environmental reading, or a health measurement. |
| **Unavailable** | Configuration, authorization, network, parsing, rate-limit, or upstream failure. | A zero value or clean air.                                        |

Cached data keeps its original lineage. Use the supplied model and
retrieval timestamps to establish age. Transport caching does not make an old
estimate new.

## Modelled point and route context

[Open-Meteo's Air Quality API](https://open-meteo.com/en/docs/air-quality-api)
provides modelled atmospheric PM2.5 for requested coordinates. Vayu uses it for
every forecast, every route sample, and any place without a fresh station nearby.
It is never a monitor, sensor, station, or official observation.

A route rating is modelled or unrated. Vayu samples road geometry at up to 12
equal-distance points. The two end points carry half the weight of the others.
The resulting PM2.5 average approximates constant speed. It does not use
measured or provider-supplied segment travel times. A bounded street factor
(from 0.78 to 1.28), based on roads, parks, water, surface and climbs, adjusts
the number that picks the cleanest route. Vayu discloses modelled and unrated counts and timestamps. This
is a comparative indicator, not a street-level measurement, exposure estimate,
or health recommendation.

The route response can also carry an optional versioned `mapData` overlay.
Version 1 keeps immutable evidence at each sample, source identifiers
and timestamps, weighted coverage, uncertainty, expiry, and contiguous road
segments cut only from the returned route polyline. The map colours
each segment by its estimated PM2.5: green up to 30 µg/m³, yellow up to 60,
orange up to 90, red above that, and slate for insufficient data. The colours
show interpolated route estimates, not street-level observations.
`algorithmVersion` prevents a
later scoring change from silently changing the meaning of stored results.

## Station readings in India

The Central Pollution Control Board (CPCB) publishes its stations' readings on
[data.gov.in](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations).
Vayu keeps one shared copy, refreshed about every 30 minutes, and Today shows the
nearest station when it is close enough and its reading is under three hours old.

- CPCB publishes an index from 0 to 500 for each pollutant, averaged over 24
  hours. It is not µg/m³. The India AQI is the highest of them.
- The US AQI on screen is worked out from that index, through µg/m³, for PM2.5
  and PM10. Vayu never averages the India and US scales or a station with the
  model.
- A station can disagree with the model by a lot. When it does, Today doesn't
  describe the change between the station now and the model's next hours.
- CPCB publishes readings before checking them.

## Routing and map context

[OpenRouteService](https://openrouteservice.org/) supplies route geometry,
distance, and duration through Vayu's same-origin `POST /api/routes` adapter.
The returned GeoJSON lines are provider road geometry, not generated fixture lines or
turn-by-turn instructions. ORS availability, coverage, restrictions, and timing
remain provider-dependent. Valhalla, on a public server hosted by FOSSGIS, can
add routes beside the ORS ones. When ORS fails or its budget is used up,
Valhalla supplies the routes instead.

The interactive map uses the vendored
[MapCN](https://mapcn.dev/) registry component with
[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/). CARTO provides the
basemap, and the map moves to OpenFreeMap by itself when CARTO fails or runs out
of quota. OpenStreetMap provides the underlying data, and the map credits
whichever provider is showing. Basemap tiles, labels, pins, and road lines provide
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
