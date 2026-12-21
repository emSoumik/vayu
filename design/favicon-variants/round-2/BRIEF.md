# Vayu icon, round 2: air quality, Apple-level

Vayu ("air", "wind") is a calm mobile app for live air quality (AQI), hourly forecast and cleaner walking/cycling routes. Its signature screen is a soft, edgeless sky gradient that takes the colour of the air: clear blue when the air is good, warming through mint, butter yellow, peach and rose as AQI gets worse.

## Feedback on round 1 (from the owner)

- He liked "Horizon" (sun on layers of air) and "Gust" (one curling wind stroke on a sky tile) for their calm, but they read as a WEATHER app icon, not air quality.
- He does NOT want generic AQI imagery: no gauges/speedometers/dials, no leaves, no masks, no factories/smoke, no lungs, no cloud with "AQI" text.
- He wants it much more polished: modern, Apple-design level (think the craft of Apple's own Weather, Fitness, Home, Freeform icons): confident simple form, beautiful light, considered colour, perfect curves.

## The idea to carry: colour IS the air quality

Don't draw an AQI symbol. Make the icon feel like Vayu's sky: an edgeless, softly blended gradient where clean blue meets a band-hue haze, plus ONE confident, simple mark. Air quality should be felt through colour and clarity (crisp vs. hazy, clear vs. veiled), not labelled.

## Palette

- Clear sky: #2D7BE5 → #78B2F1 (deeper #2F6FDB accent, ink #10162B)
- Soft AQI washes (good → bad): good #9FE3C9/#E6F6B8, moderate #FFE29A/#FFD6B8, sensitive #FFC9A8/#F7B6CF, unhealthy #FF9F9A
- Band hues (stronger, use sparingly): #5BC98A #E9D45A #F2A14B #E8615A
- White #FFFFFF for marks.

## Hard rules

- NO orbs, glowing spheres, "Siri orb" circles, soap bubbles or polished balls (owner rejected these for Vayu). A flat sun disk is fine only if it isn't glossy.
- No purple/indigo brand colour, no purple-blue gradients, no neon glow, no drop shadows on the mark, no gradient text, no letters/text, no emoji/clip-art, no 3D render look.
- Gradients must blend softly and edgelessly (many stops, eased), never banded or muddy. Avoid grey dead zones when blending blue into warm (go through a pale near-white instead of mixing into grey).
- Tile shape: use the Apple continuous-corner squircle path in /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/squircle.txt (512x512) as the tile shape (fill it, or use it as a clipPath), NOT rect rx.
- Must read at 16px in a browser tab and at 32px: one bold silhouette, details ≥ ~1/16 of the tile, strokes ≥ ~40/512. The mark fills ~60-75% of the tile.
- Works on light and dark tab bars.
- Hand-written clean SVG, viewBox 0 0 512 512, `<title>Vayu</title>`, gradients allowed, NO filters (no blur), no external refs, no <text>. Use unique gradient ids prefixed with your variant number (e.g. `v11-sky`).

## Deliverables per variant

In /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/v2/variants/:

1. `NN-slug.svg` squircle tile + mark.
2. `NN-slug-square.svg` full-bleed square version (no squircle), mark inside the central 80% safe zone.

Render and LOOK: `cd /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/v2 && node render.cjs variants/NN-slug.svg` writes renders/NN-slug-sheet.png (16/32/64/180 on white and dark, plus 16/32 upscaled). Read the sheet with the Read tool. Critique like an Apple icon designer: curve quality (no kinks, continuous curvature), optical balance and centring, colour blend quality, 16px legibility. Iterate at least three times; push polish, not decoration.

Return per variant: file names, a 1-2 sentence concept, honest self-critique. Keep tool output short; don't re-read files you already read.
