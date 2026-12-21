# WORLD-WIDE PLACE SEARCH + redesign (owner: you; effort max). Read 00-shared.md first.

## Owner asks

Search cities across the WORLD (not just India) and redesign the search with proper UX/UI design (Apple skills; the lead consulted the advisor, brief below).

## You own

V3/search/* (new; PlaceSearch.tsx replaces the stub, keep its exported props contract), V3/PlaceChooser.tsx, V3/PlaceLayers.tsx, src/app/lib/geo/* , src/app/hooks/useCitySearch.ts, India guards in src/app/context/PlacesContext.tsx, src/app/mobile/lib/newPlace.ts, src/app/mobile/lib/routes-view.ts, src/app/data/profile.ts (SavedPlace additive fields), functions/api/geo.ts, and the tests that encode the India guards (PlacesContext.test, newPlace.test, routes-view.test, geo*.test, useCitySearch tests). Don't touch Today.tsx, Onboarding, You (they embed what you build).

## Data/behaviour changes

- search.ts: drop countryCode=IN; request language=<active lang> (hi/kn get localised names), count ~10; keep MIN_QUERY_LENGTH 2. Extend GeoPlace additively: country, countryCode, timeZone (Open-Meteo geocoding returns timezone, country, country_code, population: verify with a real request to https://geocoding-api.open-meteo.com/v1/search?name=London&count=3), population. Rank: stable by API order but put results in the visitor's country (from /api/geo, which already returns country) first without hiding others. Dedupe near-identical rows.
- SavedPlace gets optional timeZone/country/countryCode so the rest of the app can show "local time" and the series can use the place's zone. PlaceChooser/PlaceSearch meta already carries timeZone/country: pass them through addAndActivate.
- Lift India-only guards for places and air: useGeolocation 'outside' is never set any more (keep it in the type union so other code compiles), PlacesContext add/activate, newPlace.ts. Open-Meteo air is global.
- ROUTES stay India-guarded (CPCB monitors are India-only): routes-view/RoutesScreen must show a clear calm message ("Routes cover Indian cities for now") when the active place is outside India instead of failing. Don't delete INDIA_BOUNDS in data/navigation.ts.
- Optional but wanted: trailing AQI number + band dot on each result and each saved place, from ONE batched Open-Meteo air-quality request (latitude/longitude accept comma-separated lists; verify) with in-memory caching and graceful absence on failure. Mark results within ~1 km of a saved place as "Saved" instead of listing twice. Recent searches (last 5) in localStorage.

## UX / design brief (full-height iOS Weather-style search)

- PlaceSearch mode "sheet": full-height modal body. Search field at the top (16px font, autofocus, enterKeyHint="search", spellcheck off, autoCapitalize words, inline clear x), Cancel text button right. Inline mode: same behaviour embedded in a page/card without Cancel (used by onboarding, with maxHeight).
- Empty state, in order: 1 "Current location" row (GPS, handled INSIDE this component; states: locating, denied -> explain and say where to re-enable, unavailable); 2 Saved places with live AQI dot+number; 3 Recent searches (max 5).
- Results: matched substring emphasised in the name (weight, not colour), second line "Region, Country"; trailing AQI + band dot; "Saved" marker; one tap picks (existing 5 s undo in Today stays). No preview step.
- States: loading = 2-3 skeleton rows (no spinner); no results = "No places match '{q}'. Check the spelling or try a nearby city."; offline = "You're offline. Saved places still work."; error = calm retry.
- Keyboard: Up/Down move through results, Enter picks the highlighted (top result by default), Esc closes. Screen readers: role=combobox + listbox + aria-activedescendant, polite live region announcing result count.
- Visual: same V3 language (Card, hairline rows, INNER_FILL field, ink2 secondary text, Chip for AQI), calm result entrance (opacity + 6px, stagger 30ms, interruptible), sheet drags down to dismiss (reuse Tray.tsx for the sheet container; PlaceChooser keeps its exported props: open,title,onPick,onClose,tint,chip). Handle the software keyboard with visualViewport.
- Strings: existing keys where they fit (locSearch, locSaved, locUseMine, locDenied, searchEmpty, searchError, loading ...), new text via useCopy en+hi+kn.

## Done when

Searching "London", "New York", "Tokyo", "बेंगलुरु"/"Bengaluru", "Zurich" returns sensible rows in en and hi; picking a foreign city makes Today load air for it; GPS outside India works; Routes shows the India-only message for a foreign place; all affected tests updated and green (`npx vitest run`), tsc+eslint clean for your files; screenshots of: empty state, typing, results, loading, no-results, offline (page.context().setOffline), denied GPS (deny geolocation permission), inline mode, in en/hi at 390x844 and framed.
