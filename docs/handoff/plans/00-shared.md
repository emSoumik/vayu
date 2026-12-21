# Shared brief (read fully before starting)

Project: /Users/soumik/code/vayu, React 18 + Vite + TypeScript + motion/react (+ Cloudflare Pages Functions in /functions). Branch prototype/vayu-variants, everything uncommitted.
HARD RULES: never commit/stash/reset/checkout/revert; never touch files you don't own (other workers edit the same tree in parallel); never use rm (use `trash <path>`); never print or read .dev.vars; keep tool output short (head/tail/rg); don't re-read a file you already read.

## Running app (already running, don't start/stop servers)

- Vite http://localhost:5173 (HMR). API (wrangler) :8788 is proxied at /api. The app is the V3 "Sky" UI (the only UI): http://localhost:5173/
- Dev URL params: ?aqi=N (override hero AQI), ?onboard=1 (replay first-run), ?tab=today|routes|trends|you. The home theme (Calm, Bloom, Horizon) is a setting: You > Home theme.
- Other workers' half-finished files may transiently break their own screen. Prototype screens are wrapped in an error boundary (V3/Safe.tsx); if a screen that isn't yours is broken, wait 30 s and retry, don't fix it.

## Design system (V3 = "Sky refined"), all under src/app/mobile/prototype/V3/

theme.ts (tokens: V3 colours, SP spacing 4/8/12/16/20/24/32/40, RADIUS, TYPE, PAGE_X=20, DOCK_INSET=112, EASE_V3, DUR, PRESS=0.96, SPRING_V3, GLASS, SKY_GLASS, INNER_FILL, displayStyle/bodyStyle(lang,size)), Ui.tsx (ScreenHeader, ScreenScroll, SectionLabel, Chip, SwapText, Card, SkyTile, Segmented, RollingNumber, AqiScale), Glass.tsx (Glass, GlassPill, GlassButton, GlassStyles/.v3-focus), Sky.tsx (calm sky tinted by the AQI band), Tray.tsx (bottom sheets + Overlay portal), Dock.tsx, Today.tsx (THE visual reference: look at screenshots of it before designing anything), copy.ts (useCopy for new text), Safe.tsx.
USE these primitives. Do NOT edit shared files (theme.ts, Ui.tsx, Glass.tsx, Sky.tsx, Tray.tsx, Dock.tsx, Today.tsx, copy.ts, Safe.tsx, i18n/strings.ts). Need something new? Build it inside your own folder.

## Owner's taste (non-negotiable)

All-sans (Geist), calm, soft, Apple-like frosted light UI, every spacing choice intentional. NO orbs, spheres, polished circles, glow blobs. Gradients edgeless and soft. AQI band hues (green, yellow, orange, red, purple, maroon) are welcome as DATA colour. No emoji, no gradient text, no neon, no nested cards, no dense card walls, no harsh borders (hairline = V3.hairline). Prefer removal over addition. Quality bar = the top half of the Today screen (hour arc, big number, sentence). A previous round of workers produced designs the owner called "less modern than the existing app": do not repeat that; look at Today screenshots often and match its polish.

## Apple design (the owner asked for these; read BOTH skill files in full first)

- /Users/soumik/.claude/skills/apple-ui-designer/SKILL.md
- /Users/soumik/.claude/skills/emil-apple-design/SKILL.md
- also skim: /Users/soumik/.claude/skills/synced/20cea52d-7430-44f8-b79f-5231b47f18bd_08f59c7c-2bb7-4aa6-8eaa-529ebd410af5/design-with-taste/SKILL.md ; /Users/soumik/.claude/skills/emil-ui-polish/SKILL.md ; /Users/soumik/.claude/skills/emil-surfaces/SKILL.md ; /Users/soumik/.claude/skills/emil-typography/SKILL.md ; /Users/soumik/.claude/skills/emil-touch-and-accessibility/SKILL.md
  Digest: native over custom; calm, confident, "feels obvious"; hierarchy through size/weight not colour; neutral palette, accent sparingly; translucency/depth only where it explains hierarchy; no harsh borders (spacing + grouping; separators OR spacing, not both); iOS grouped-list rhythm; large titles; bottom sheets that drag to dismiss; thumb-reachable primary actions; respond on pointer-down; animations interruptible and spring-based (UI springs bounce 0, damping 1) ; enter and exit along the same path; reduced motion = opacity cross-fade; type: tight tracking on large text, system-like; if unnecessary, remove it; show the common path first, advanced one level deeper; every screen answers where am I / what can I do / how do I get out; feedback for status, completion, warning, error.

## Motion + a11y rules for this code base

EASE_V3 ease-out only (no ease-in), DUR tokens, PRESS 0.96 on every pressable, SPRING_V3 for indicators, animate transform/opacity only, honour useReducedMotion (opacity only). 44px min targets, real roles/aria, focus ring class "v3-focus", don't encode meaning in colour alone, text >= 11px, inputs >= 16px font (iOS zoom).

## i18n

English is the default; Hindi (hi) and Kannada (kn) also exist. Reuse existing keys via useI18n().s('key'). For NEW text use useCopy (V3/copy.ts) with en + hi + kn ALL filled with natural translations (never leave one blank). Layout must hold in hi/kn (longer words, taller line height: use bodyStyle/displayStyle(lang)). Never edit src/app/i18n/strings.ts.

## Verification (do this, with your own eyes)

Screenshot helpers: /private/tmp/claude-501/-Users-soumik-code-vayu/3bcb4dcd-9e43-4094-a21b-87070437b7cc/scratchpad/shot/lib.mjs (openApp({path,lang,onboarded,scale,framed}), snap, scrollTo) and the one-shot CLI /private/tmp/claude-501/-Users-soumik-code-vayu/3bcb4dcd-9e43-4094-a21b-87070437b7cc/scratchpad/shot/shot.mjs (node shot.mjs out=/abs.png path='/?aqi=55' lang=hi scroll=end framed=1 onboard=1). Chromium is preconfigured. Save shots ONLY under /private/tmp/claude-501/-Users-soumik-code-vayu/3bcb4dcd-9e43-4094-a21b-87070437b7cc/scratchpad/shots/<your-name>/ and LOOK at them with the Read tool (it shows images). Check phone 390x844 and framed=1 desktop (1280x1000, what the owner sees), en + hi + kn, a small phone (set viewport via your own script: 360x640), AQI bands via ?aqi=40|90|130|170|250|350. Also: `cd /Users/soumik/code/vayu && npx tsc --noEmit 2>&1 | rg '<your paths>'` (ignore other workers' errors), `npx eslint <your files>`, and `npx vitest run <related tests>` when you touch logic.
Final report (max 25 lines): files created/edited, key decisions, any new copy keys, screenshot paths, what you could not verify, open issues. Do not paste code in the report.
