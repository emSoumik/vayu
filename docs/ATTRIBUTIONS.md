# Credits and licences

Vayu's own code is under the [MIT licence](../LICENSE). The data, maps and
libraries it uses belong to other people and keep their own terms. If you run
your own copy, those terms apply to you too. None of these providers endorse
Vayu.

## Data

| Source                                                                                                      | Used for                          | Terms                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| [Open-Meteo](https://open-meteo.com/)                                                                       | Air estimates and forecasts       | [CC BY 4.0](https://open-meteo.com/en/licence). The free service is for non-commercial use, so no ads or subscriptions. |
| [CPCB, through data.gov.in](https://www.data.gov.in/resource/real-time-air-quality-index-various-locations) | Station readings in India         | [Government Open Data License - India](https://www.data.gov.in/Godl). Publisher: Central Pollution Control Board.       |
| [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)                                       | Roads, places, parks and land use | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/)                                                                  |

Vayu changes the CPCB figures: it works back from CPCB's index to µg/m³, and
from that to a US AQI. CPCB publishes only the India index.

## Services

| Service                                                                  | Used for                    | Terms                                                                                                      |
| ------------------------------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [OpenRouteService](https://openrouteservice.org/) by HeiGIT              | Walking and cycling routes  | [Terms of service](https://openrouteservice.org/terms-of-service/)                                         |
| [Valhalla](https://valhalla.github.io/valhalla/), hosted by FOSSGIS e.V. | Backup and extra routes     | A volunteer-run public server. Keep use light.                                                             |
| [Photon](https://photon.komoot.io/) by komoot                            | Place search                | Fair use                                                                                                   |
| [CARTO](https://carto.com/attributions)                                  | Main map                    | [Basemap terms](https://carto.com/legal). Free within a monthly limit for non-commercial use.              |
| [OpenFreeMap](https://openfreemap.org/)                                  | Backup map, parks and roads | [Terms](https://openfreemap.org/tos/). Map schema © [OpenMapTiles](https://openmaptiles.org/) (CC BY 4.0). |

The route map always shows the credit for the map it is using.

## Libraries and fonts

- [MapLibre GL JS](https://github.com/maplibre/maplibre-gl-js/blob/main/LICENSE.txt), BSD 3-Clause.
- [Geist](https://github.com/vercel/geist-font) and
  [Noto Sans Devanagari](https://fonts.google.com/noto/specimen/Noto+Sans+Devanagari),
  SIL Open Font License 1.1, loaded from Google Fonts.
- [mapcn](https://mapcn.dev/), MIT. `src/components/ui/map.tsx` and
  `src/components/ui/map-parts/` are adapted from it. Its notice is below.
- Every other dependency keeps its licence in its own package.

### mapcn licence

```text
MIT License

Copyright (c) 2025 Anmoldeep Singh

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
