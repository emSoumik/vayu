# Vayu icon, round 3: refine to Apple-grade craft

Vayu ("air", "wind") is a calm app for live air quality (AQI), forecasts and cleaner routes. Its main screen is a soft, edgeless sky that takes the colour of the air.

Read round 2's brief for the hard rules: /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/v2/BRIEF.md (squircle tile from /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/squircle.txt, no orbs/glossy balls, no purple/indigo, no text, 16px legibility, light + dark tab bars). Changes from that brief are below and win where they conflict.

## Owner feedback on round 2

He picked the gust family and the veiled sun as the right direction, but: "looks very basic", wants it "more visually attractive", and "not generic slop designs or colours". The flat template blue (#2D7BE5) with lime/mint stripes reads like a stock weather template. The white mark is a flat cut-out with no life.

## What "refined" means here (art direction)

1. Colour with a point of view. Don't use the stock #2D7BE5 → #78B2F1 sky. Build a considered sky: a deep, clean cerulean at the top (around #1E5BC6 to #2A6FD6), easing through a luminous powder blue (#9CC6F2 to #CFE3F8) into a pale near-white horizon glow, then a thin, delicate band of AQI haze at the very bottom. For the haze use a refined tone, not lime: either sea-glass mint (#CDEFDF to #E4F5EA, "good air") or a soft apricot/blush (#FFD9BF to #F8CFCF, "hazy air"). Make both palettes for your variant (`-mint` and `-apricot` suffixes), so we can compare. Ease gradients with 8+ stops (no visible banding, no grey zone, no muddy blue-yellow mix).
2. Light. Add one very soft, broad light source: a large, low-opacity radial highlight (white at 10-18% opacity) in the upper third, so the sky feels lit, not flat. No glows around the mark, no neon.
3. The mark has life, not a sticker. Fill white marks with a subtle vertical gradient (pure white at the top edge to a faint sky tint like #E6F0FC at the bottom), and give them a gentle, wide, low-opacity shadow tinted with the deep sky colour (not black, opacity ≤ 0.18, offset 6-10px down, blur 10-16) so they float a few millimetres above the sky. This replaces the earlier "no shadows" rule.
4. Filters now allowed: feGaussianBlur and feDropShadow (for the soft shadow and for edgeless haze), and optionally a very faint feTurbulence grain (≤ 4% opacity) to kill banding. Keep it to what earns its place.
5. Curve craft. Every curve continuous (no kinks, no lumpy joins), stroke widths swelling and tapering smoothly. Optical centring by eye on the render, not by bounding box.
6. Restraint. One mark, one story. Polish, don't decorate.

Make sure the 16px read survives the extra subtlety: make `NN-slug-small.svg` (bolder, simpler, no shadow, no grain) if needed.

## Deliverables

In /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/v3/variants/: for each palette `NN-slug-mint.svg` / `NN-slug-apricot.svg` (squircle tile), the matching `-square.svg` (full-bleed, mark inside the central 80%), and a `-small.svg` if the 16px render needs it. Unique ids prefixed with your variant number.

Render and LOOK: `cd /Users/soumik/.claude/jobs/6f6c7b53/tmp/favicon/v3 && node render.cjs variants/<file>.svg` writes renders/<name>-sheet.png. Read the sheet with the Read tool. Iterate at least 4 times. Each pass, write down the single weakest thing and fix it. Compare against what Apple ships (Weather, Fitness, Freeform icons) and be honest.

Return: files, what you changed and why, which palette is better, and an honest critique. Keep tool output short; don't re-read files you already read.
