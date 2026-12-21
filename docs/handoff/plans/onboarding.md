# ONBOARDING redesign (owner: you; effort max). Read 00-shared.md first.

## Problem (diagnosed)

The first-run flow (src/app/mobile/prototype/V3/Onboarding.tsx) was built for the OLD V3: it mounts an Orb (owner rejected orbs), the shell paints an Aurora behind it (index.tsx), the welcome title is a 72px blur-reveal, padding is 22 not PAGE_X 20, cards are generic glass. It does not look like the refined home screen (Today) the user sees right after. Redesign it COMPLETELY so it feels like the first screen of the same product.

## You own

V3/Onboarding.tsx, V3/onboarding/* (new), V3/index.tsx (shell: keep Onboarding lazy behind <Safe> as it is; remove the Aurora block and step/onStep plumbing if unused; keep the 'landing' handoff so Today fades in after finish). ONBOARDED_KEY lives in V3/onboardingKey.ts (import it; don't edit).

## Design brief (decide details yourself, within these constraints)

- Same skeleton as Today: the calm Sky (V3/Sky.tsx, component <Sky aqi tab/>) behind everything, content at PAGE_X 20, top at var(--vw-top), big tight sans numerals/type, white Cards on the paper below the sky, dark ink pill CTA where the dock sits (look at Dock.tsx for its bottom offset and the dark "Today" capsule; the CTA is a 56px ink-filled pill, white 17/600 text; secondary actions are plain text buttons).
- Steps stay: 1 Welcome, 2 Language, 3 Place, 4 Alerts. Back chevron (GlassButton) from step 2, "Skip" text button on steps 2-4 (skip = sensible defaults). Progress = 4 thin segments, not blobs.
- Welcome: NO orb. Use the product's own language: a wordmark at hero scale in sky ink, the six-band AqiScale from Ui.tsx as the quiet hero object, one line of value ("Know your air before you step out" style: reuse existing i18n keys v3Hello/v3Brand/v3WelcomeSub if they fit), optionally three one-line benefits as an iOS "what's new" list (small icon in an INNER_FILL rounded square + title + subtitle) if it fits 390x844 AND 360x640 without scrolling. Calm staggered fade-up entrance once; no letter-by-letter blur.
- Language: one grouped Card, hairline rows: native name 20/600 + English name caption + check. English FIRST and default. List is driven by LANGS (must still look right with 8+ entries; scroll inside the card if needed). Switching language re-renders the whole step instantly (title via SwapText).
- Place: embed <PlaceSearch mode="inline" onPick=... /> from ./search/PlaceSearch (src/app/mobile/prototype/V3/search/PlaceSearch.tsx). It is a STUB right now; another worker is building the real one (GPS, world-wide search, saved places) in parallel against the contract in that file. Do NOT call useGeolocation/useCitySearch yourself. Build this step LAST and re-check the stub has been replaced before final screenshots. When a place is picked, the Sky takes the live AQI band hue of that place (use useAirQuality on the active place and report aqi to the shell via a callback so <Sky aqi> updates); show a compact "AQI 55 · Moderate" chip only when a real live reading exists; never fake a reading.
- Alerts: iOS-style grouped Card: "Air alerts" switch row (switch 52x32, 44 target), then a Segmented (AQI 100 / 150) with a one-line explanation, band colour dot beside each threshold. Reuse Segmented from Ui.tsx. usePrefs for state.
- Transitions: shared-axis between steps (x 24 + fade, DUR.tabIn/tabOut) like the tab slides; title/subtitle SwapText; sky hue change cross-fades. Interruptible (user taps Next fast). Reduced motion = opacity.
- Finish: store ONBOARDED_KEY, call onDone (shell handles the fade to Today).
- Respect safe areas (shell sets --vw-top; bottom: max(26px, env(safe-area-inset-bottom))). Keyboard open on the Place step must not hide the field (use visualViewport like PlaceChooser did, or dvh).

## Done when

All 4 steps look like they belong to the Today screen in en/hi/kn at 390x844, 360x640 and framed desktop; ?onboard=1 replays; Next/Back/Skip/finish work; tsc+eslint clean for your files; the owner would say "yes, that is the same app".
