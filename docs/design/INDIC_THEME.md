# Indic colour and theme direction

Vāyu keeps the Figma layout (Apple Health structure) and replaces its neutral iOS
palette with a saturated Indic one. The direction comes from the research below,
translated into named tokens.

## What the research says

- Indian visual culture is **saturated colour held in deliberate hot/cool
  contrast** (magenta against turquoise, saffron against blue), **unified with
  gold rather than softened by it** (Aka Noodles, _Indian Design Systems_).
- Post-independence Indian design used bold Devanagari-influenced type, folk
  illustration, and "colour palettes that refused to apologize for their
  intensity" (Branding in Asia). The risk is a "cultural souvenir shop"; pick
  _specific_ traditions, and let identity come through details, not clutter.
- Motifs carry meaning: lotus (padma), peacock (mayura), paisley (kalka/boteh),
  kolam, jali. A kolam grid, Warli-style icons, or a jali surface accent can sit
  on a clean modern layout (Nagpal). Research a motif's meaning before using it.
- Natural pigments are the root of the palette: turmeric (haldi) yellow, indigo
  (neel) blue, hematite/hingula red, plant greens, charcoal black, shell white
  (Madhubani, Pattachitra, Warli traditions; Rooftop).
- Indic script should run at full weight, not caption size (Aka Noodles).
- Sarvam's brand uses a continuous blue-to-orange spectrum rather than flat
  blocks. Vāyu borrows that idea for the AQI scale and the page wash.

## Tokens

Names are Hindi/regional pigment names. Hex values are Vāyu's own design
choices inspired by those pigments; there is no canonical standard hex for
these names.

| Token       | Pigment / source    | Fill      | Text-safe (≥4.5:1 on white) | Role                                     |
| ----------- | ------------------- | --------- | --------------------------- | ---------------------------------------- |
| `mor`       | Peacock teal        | `#00A39A` | `#00716C`                   | Primary cool, "good" air, brand accent   |
| `rani`      | Rani pink / magenta | `#E3197E` | `#B80F62`                   | Primary hot, profile, highlights         |
| `kesar`     | Saffron             | `#FF8A00` | `#B85A00`                   | Moderate air, warm accent                |
| `haldi`     | Turmeric            | `#F5B700` | `#8A6100`                   | Caution, gold-adjacent highlight         |
| `neel`      | Indigo dye          | `#2F3FBF` | `#2431A0`                   | Links, routes, selected state            |
| `neem`      | Neem leaf green     | `#22A04B` | `#1B7A3A`                   | Good / lowest PM2.5                      |
| `sindoor`   | Vermilion           | `#E0301E` | `#B8210F`                   | Unhealthy air, destructive               |
| `jamun`     | Jamun purple        | `#7A2F9A` | `#66247F`                   | Very unhealthy, park/exercise routes     |
| `manjistha` | Madder maroon       | `#7A1F3D` | `#7A1F3D`                   | Hazardous                                |
| `sona`      | Gold zari           | `#C9971C` | `#7A5A00`                   | Unifier: hairlines, rings, ornament only |
| `raat`      | Night indigo        | `#14123A` | n/a                         | Dark surfaces, watch night face          |
| `chuna`     | Lime-wash ground    | `#F6F3FA` | n/a                         | App background (cool lilac-tinted)       |

Pairings that must sit adjacent: **rani + mor**, **kesar + neel**, tied by
**sona** hairlines.

## AQI spectrum

0–50 `neem` · 51–100 `haldi` · 101–150 `kesar` · 151–200 `sindoor` ·
201–300 `jamun` · 301+ `manjistha`. The scale renders as a continuous gradient
across those stops, not as five flat blocks.

## Motifs (small, purposeful)

- **Kolam dot grid** as the faint header wash and loading shimmer (already in the
  watch `motifs.tsx`).
- **Kamal (lotus)** for breathing and calm states; **Phool** for the watch
  navigate screen; **Chakra gauge** on watch vitals.
- **Jali** hairline pattern on large hero cards only.
- Never place sacred or ritual forms (Om, deity imagery) in functional UI.

## Typography

Latin: system SF / Geist. Indic: Noto Sans Devanagari/Kannada at the same weight
as Latin (secondary labels are 85–100 % size, not caption size). Display
headings may use Tiro Devanagari / Instrument Serif sparingly on the watch.

## Rules

1. Colour encodes status first, decoration second. Never use pigment colours
   for air status that contradict the AQI spectrum above.
2. Small text uses the text-safe column. Fills never carry small text.
3. Pattern stays under 6 % opacity behind text.
4. Motion is reduced to opacity under `prefers-reduced-motion`.

## Sources

- [Indian Design Systems: Colour, Symbolism and Pattern, Aka Noodles](https://akanoodles.com/thinking/reference/indian-design-systems)
- [Tradition, Today & Tomorrow: More is More, Branding in Asia](https://www.brandinginasia.com/tradition-today-tomorrow-more-is-more-exploring-the-essence-of-indian-design/)
- [Natural Colours of Indian Art, Rooftop](https://rooftopapp.com/blogs/natural-colours-of-indian-art)
- [Jaipur's Color Palette: Indian Color Theory for UI/UX, Neha Thakur](https://medium.com/@NehaThakurUXResearcher/jaipurs-color-palette-indian-color-theory-for-ui-ux-design-48b0e2c5c516)
- [Hot take on designing products to look Indian, Dhairya Nagpal](https://www.linkedin.com/posts/dhairyanagpal_design-productdesign-indiandesign-activity-7448051055893999616-iZeD)
- [Sarvam brand system](https://www.sarvam.ai/brand)
- [Indian Color Palettes, Octet Design](https://octet.design/colors/cultural/indian)
