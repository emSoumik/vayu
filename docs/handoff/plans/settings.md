# SETTINGS (You tab) revamp + language section + sample-data toggle (owner: you; effort max). Read 00-shared.md first.

## Owner asks

- "Settings UI needs a good revamp."
- "Multilingual: only Hindi and Kannada show, that doesn't make it multilingual. English is the default; put language in its own section to change it."
- "Ability to use just sample data: keep it as a settings toggle."

## You own

V3/You.tsx, V3/YouParts.tsx, V3/you/* (new). Don't touch other V3 files. Prefs: usePrefs() now has sampleData:boolean (default false); toggle with update({sampleData}). Another worker (DATA) makes the air hooks honour it; you only build the UI.

## Design brief

- Model it on iOS Settings (inset grouped lists), not accordions: large title "You" (ScreenHeader), then flat grouped Cards with hairline-separated 52px rows, a small section label above each group (13/600 ink2) and a 13px ink2 footer under groups that need explanation. Nothing important hidden behind collapsed panels. Destructive action last, separated, with confirm.
- Order: Profile (initials avatar + name field, compact) -> Places (saved list, active check, tap to switch, delete with confirm, "Add place" row opening <PlaceChooser/> which is being rebuilt by the SEARCH worker; keep using it exactly as today, props are stable) -> Language (OWN section, inline grouped list: native name + English name + check, English first and tagged default; LANGS-driven so it scales to 10+ languages; if more than 6, add a search field above the list) -> Alerts & watch (alerts switch, threshold Segmented, watch link status, send test alert, open preview; keep all existing behaviour and strings) -> Units -> Data (Use sample data switch with a footer: shows illustrative readings instead of live data, handy for demos and offline, nothing is sent anywhere; plus "About the data" drill-in rows reusing the existing yoAb* strings in a Tray sheet or inline disclosure) -> Clear data (danger, confirm) -> version/tagline footer.
- When sample data is ON show a clear but calm status chip at the top of the Data group ("Sample data is on") so nobody mistakes it for live.
- Use existing i18n keys wherever they exist (setLanguage, setUnits, setAlerts, yo*, watch*); new text via useCopy with en+hi+kn.
- Rows: label left, value/control right, chevron only for drill-ins, 44px+ targets, press feedback PRESS, focus ring. Toggle component may be restyled (52x32, white thumb, accent when on, spring thumb).
- Keep keyboard/screen-reader semantics (radiogroup for language, switch role for toggles).

## Done when

Every setting that existed still works (places, watch test alert, units, alert level, clear data); Language section is obvious and English-default; sample toggle persists (usePrefs) and is visible; looks native in en/hi/kn at 390x844, 360x640, framed; ?tab=you; tsc+eslint clean for your files.
