# SETTINGS worker design plan (v1, pre-build)

## Findings that shape the plan

- Old You.tsx: accordion Sections; Add place onPick only closed the chooser (never saved: latent bug) -> I will mirror Today's onPick (fromSaved => setActivePlaceId, else addAndActivate).
- YouParts.tsx exports are imported by OTHER files: ActionButton (V3/PlaceLayers.tsx, V3/Trends.tsx). Keep ActionButton API stable; keep Toggle/DANGER exports; drop Section/Row.
- Tray API: <Overlay><Tray open onClose title height level depth footer>. Needs px height. Tab wrapper [data-v3-content] fills the phone => measure its clientHeight for sheet height.
- Existing keys cover: setLanguage, yoPlaces, setAlerts, yoAlertsLabel, yoAlertAt, yoAlertWhen, yoAqiN, setUnits, setWatch, watchConnected/yoWatchRecent/Idle/Never, watchLastSeen, yoWatch*, watchOpenPreview, watchSendTest, yoTestSent, yoAboutTitle, yoAb*, yoClear*, setClearData, locAdd, locRemove, yoRemovePlace, yoActive, cancel, done, yoNameLabel, yoNameHint, yoLangFooter, yoPlacesFooter, yoWatchFooter, yoClearFooter, yoTagline, tabYou.
- New copy (useCopy en+hi+kn): edit, defaultTag, dataTitle, sampleUse, sampleOn, sampleFooter, alertsFooter (split from yoPrefsFooter 1st sentence), removeQ ("Remove {name}?"), langSearch, langNone.

## Structure (iOS inset grouped, V3 language)

ScreenHeader "You" -> groups (each: 13/600 ink2 label, frosted Card padding 0 overflow hidden, hairline separators inset 16, 13px ink2 footer). Group gap 24.
1 Profile card (no label): flat INNER_FILL initials avatar (live from draft) + label caption "Your name" + borderless 20/600 input, faint pencil; footer yoNameHint.
2 Places: header + "Edit/Done" (only if >1 place). Rows: name 17/500 + area 13 ink2, accent check on active; tap = activate (radiogroup). Edit mode: check -> red trash 44px, taps open ConfirmSheet (Tray, "Remove X?" + Remove/Cancel stacked). Last row "Add place" accent text -> <PlaceChooser> w/ Today's onPick logic. Footer yoPlacesFooter.
3 Language: header setLanguage; radiogroup rows: native 17/500 (lang attr) + English name caption (English row caption = "Default"), accent check; LANGS-driven, en forced first; >6 languages => search field above list (16px). Footer yoLangFooter.
4 Alerts: switch row (yoAlertsLabel), "Alert at" row + Segmented (disabled when off). Footer alertsFooter.
5 Watch: status row (dot + status text; caption = last seen/delivery, dot not sole signal), "Open watch preview" row (link, chevron), "Send test alert" action row (accent; swaps to check + "Test alert sent" 2.4s, aria-live). Footer yoWatchFooter.
6 Units: one row (no header) Units + Segmented km|mi.
7 Data: header "Data" + trailing Chip "Sample data is on" (accent tone) when on (header so no layout shift); rows: "Use sample data" switch, "Where the numbers come from" chevron -> Tray sheet with 4 run-in paragraphs (yoAb*) + disclaimer. Footer sampleFooter.
8 Clear data: single centered danger row in own Card; footer yoClearFooter; confirm = Tray ConfirmSheet (yoClearTitle/yoClearBody, setClearData/cancel).
9 Footer: "Vayu <version> · Air-aware routes".

## Primitives (V3/YouParts.tsx), scoped <style> for separators/hover/inset focus ring:

Group, Cell (button/a/div; press = full-bleed INNER_FILL highlight + content scale PRESS via variants), SwitchCell (whole row is role=switch, 52x32 accent track, white thumb spring), RowText, Check, Chevron, ActionButton (unchanged), Toggle (restyled, same API), DANGER.
Files: You.tsx (compose), YouParts.tsx, you/{Profile,Places,Language,Alerts,Data,ConfirmSheet,copy}.tsx.

## Motion

Groups fade-up stagger like Today Block (DUR.section, DUR.stagger, once), EASE_V3 only, PRESS 0.96, SPRING_V3 for thumb/check, row removal = height+opacity collapse (instant under reduced motion), tab/sheet transitions via Tray.

## Open questions for advisor

1. One "Alerts & watch" card vs my split into Alerts + Watch (two groups, existing labels).
2. Edit/Done mode for place removal + ConfirmSheet vs always-visible trash.
3. Header-chip for sample status (no layout shift) vs banner row inside card.
4. 17px row labels (iOS) vs old 15px.
