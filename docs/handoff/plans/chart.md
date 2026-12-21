# CHART: the Today air line (past 3 days + forecast, hold to read) (owner: you; effort max). Read 00-shared.md first.

## Owner asks (verbatim intent)

"The line chart is good, but it's like an equity chart: hourly, it changes. Add the option of the past three days AND future expectation as projected lines. Hold to get detail on why. Make the line better at showing what time was low, what was high, green, red: be creative. I gave a bar-chart screenshot only for the idea of hold-to-read; do NOT copy its design (dark theme, bar chart, average/peak/lowest header)." Also: "better UX, and mention when the data was fetched" (the lead handles the fetch-time UI elsewhere).

## You own

V3/chart/SeriesChart.tsx (default export; props in V3/chart/types.ts = the contract; don't edit types.ts or chart/index.tsx, the lead owns them), V3/chart/impl/* (anything else you need, plus unit tests for pure helpers). Do not edit other files.

## Data

Props.view: SeriesView from src/app/lib/air/airSeries.ts (read the file: points hourly with epoch t, kind past/now/forecast, driver, runs per AQI band, peak/low/average, bestWindow, timeZone). The real builder is being implemented by the DATA worker; the hook currently returns "loading" so view is null. Therefore: add a DEV-ONLY fixture inside your files: when import.meta.env.DEV and the URL has ?chartfx=1 and props.view is null, render from a built-in fixture view for the requested range (day: one local day with morning + evening rush peaks; 3d: 72 h past + 36 h forecast, a worsening evening and a clean afternoon, include 1-2 missing hours as null, include a red stretch and a green stretch). This lets everyone (including the variant workers) verify layouts now via ?chartfx=1. Format all times with Intl.DateTimeFormat in view.timeZone and the UI language (en-IN/hi-IN/kn-IN); hi/kn use 24 h clock labels like V3/helpers.hourLabel does for mixed-script safety.

## Design brief (creative, but calm and Apple-native)

- ONE continuous hourly line, smooth (monotone cubic; no overshoot), stroke 2.5px, round caps. Its colour changes ALONG time with the AQI band (SVG linearGradient with stops from AQI_STRIP in theme.ts, blended over ~1-2 h so there are no hard seams): you read green stretches and red stretches by eye. Under it a soft area fill using the same gradient at ~12% opacity fading to transparent.
- Past = solid. Forecast (after the Now marker) = dashed (2 5) line at ~75% opacity over a faint frosted "projection" panel with a small eyebrow label (Forecast) at the boundary; the now marker = hairline + dot (white fill, ink ring) + "Now" label. The forecast must read as uncertain, not as fact.
- Beneath the plot, a 6px rounded "band ribbon" built from view.runs (the whole timeline as coloured segments, so low/high periods can be read at a glance without touching), with the best window (view.bestWindow) marked as a white bracket/outline + label (e.g. "Best 7-9 pm").
- Low and Peak markers: small dots on the line with direct labels ("Low 20 . 1:30 am", "Peak 72 . 10:30 pm"), label collision-safe and clamped inside the plot (flip above/below). Faint threshold hairlines at 50/100/150 (only those in range) with 11px ink3 numbers at the left edge; y max = max(100, next 50 above peak).
- X axis: day range = 12 am / 6 am / 12 pm / 6 pm (+ 11 pm optional); 3d range = day separators at local midnights with weekday names (localised) centred in each day column, "Today" for today.
- Range control: Segmented from ../Ui.tsx with two options Today | 3 days (copy via useCopy en+hi+kn). Switching ranges: crossfade the plot + redraw the line with pathLength (500 ms, EASE_V3); reduced motion = opacity only. Optional prop showRange=false lets variants place their own switch (export a small RangeSwitch component from impl too, named export RangeSwitch in SeriesChart.tsx).
- Stats (optional prop showStats, default true): average, peak, lowest each as a value 22/600 with a band dot and a one-line caption with the time in the place's zone. Not uppercase labels, not three boxes; your own calm layout (hairline separators OK).
- HOLD TO READ (the "why"): touch-and-hold (about 180 ms; mouse: immediate drag) activates a scrubber: vertical hairline + dot snapping to the nearest hour + a floating readout (white glass, 16 radius) that follows the finger and stays inside the chart: weekday + time, big AQI number with band label and dot, a "Forecast" tag for forecast hours, and the WHY: "Mainly PM2.5 . 38 ug/m3, 2.5x the guide" built from point.driver and the pollutant values (all four pollutants listed small beneath it as a mini row is fine). touch-action pan-y until the hold activates so normal page scroll still works; after activation capture the pointer and block scroll. Fire props.onScrub(point) while holding, and onScrub(null) on release. Keyboard: the plot is focusable role="slider" (arrows move one hour, Home/End, PageUp/PageDown by 6 h), aria-valuetext "10 pm, AQI 72, Unhealthy for sensitive groups, forecast". Also an sr-only text summary of the view (average/peak/low/best window).
- States: loading = skeleton of the plot (no spinner); error = one calm line (existing string dayUnavailable); null AQI hours = a break in the line; fewer than 3 valid points = say so calmly.
- Transparent background (the Today bottom section supplies the card/paper). Respect density 'compact'. Width fluid (ResizeObserver), height prop (default 200). <= 130 points; keep pointer-move work off React render (refs/motion values, rAF), memoise the path.
- Palette: only V3 tokens + AQI_STRIP; ink text; no emoji; no glow; no gradient text.

## How to see your chart

Open /?chartlab=1&chartfx=1 (the lead's lab: the chart alone in a Card on Today, with the dev fixture). The real data (without &chartfx=1) appears once the DATA worker's hook lands; re-check then. Variants A/B/C embed your chart too.

## Done when

Screenshots (390x844 + framed, en/hi/kn) of: day range, 3d range, a hold-to-read state (page.mouse.move + down + 250 ms hold + move on the plot), loading, error, a high-AQI fixture (?aqi doesn't affect the chart; make your fixture param ?chartfx=1&fxaqi=170 scale values), keyboard focus state. Unit tests for the pure maths (path, collision avoidance, nearest-hour). tsc + eslint clean for your files. The line must look good enough that the owner says "that's a proper air chart".
