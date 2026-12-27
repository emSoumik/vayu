# Working on Vayu

Read this before you change anything. It covers where things live, the rules the code can't tell you, and how to check your work. It's written for people and coding agents alike.

For setup, commands and development links, see [Run it yourself](../README.md#run-it-yourself).

## Where to look

| You want to change                           | Start in                                                |
| :------------------------------------------- | :------------------------------------------------------ |
| A tab                                        | `src/app/mobile/today`, `routes`, `trends` or `you`     |
| The first run                                | `src/app/mobile/onboarding`                             |
| The sky, dock, sheets and other shared parts | `src/app/mobile/chrome`                                 |
| Colours, easing and press styles             | `src/app/mobile/theme.ts`                               |
| What a screen loads                          | `src/app/hooks`                                         |
| Air, place and route logic                   | `src/app/lib`                                           |
| Words shared between screens, and languages  | `src/app/i18n`                                          |
| An `/api` endpoint                           | `functions/api`, with its logic in `src/server`         |
| The control page and its settings            | `functions/admin`, `src/admin`, `src/shared/control.ts` |
| README, cover, icon or install pictures      | `design`                                                |

[Architecture](ARCHITECTURE.md) explains how these fit together. [The backend guide](BACKEND.md) has the API contracts and the route scoring.

## Data rules

People decide whether to go outside based on what Vayu says, so these come first.

- **Never invent data or make it look better than it is.** Modelled, cached, demo and unrated data keep those labels. An unrated route is never called clean.
- **CPCB's `avg_value` isn't µg/m³.** It's a sub-index from 0 to 500, averaged over 24 hours. Convert it with `src/app/lib/air/cpcb.ts`.
- **A station leads Today only when it reports PM2.5.** Never draw a trend between a station reading and the model, because they measure different things.
- **Route PM2.5 is in µg/m³, not AQI.** Colour it with `pm25Tone`. Never pass it to a function that expects AQI.
- **Work out times from the epoch and the place's timezone.** Never use the device's timezone, because people look up other cities.

## Code rules

- **Screens call hooks, and hooks call the clients in `src/app/lib`.** A screen never calls a provider itself.
- **Vayu must work without its database.** If the database fails, visitors still get the app, but a provider's budget must refuse new calls so it can't overspend.
- **Secrets stay on the server.** Keep them in `.dev.vars`, never commit them, and never start a name with `VITE_`, which would publish it.
- **The control page's address is private.** Never write the real one in code, docs or `public/`.
- **Keep `compatibility_date` in `wrangler.toml` at or below what the installed Wrangler supports.** Otherwise the local Functions won't start.

## Interface rules

- **Keep it calm.** Soft colour, no glows or orbs, and no visible edge in a gradient. The sky takes the colour of the air.
- **Text on the sky must be readable in every AQI band and theme.** `src/app/mobile/chrome/skyPalette.ts` picks the ink.
- **All visible text needs English and Hindi.** Use `useCopy` with a copy table beside the screen, or `src/app/i18n/strings.ts` for shared words.
- **Test dragging with real touch events.** Pointer capture bugs don't show up with a mouse.

## Check your work

```bash
npm run verify
npm run format:check
npm run test:e2e
```

`verify` runs the type check, lint, unit tests and build. It doesn't check formatting, so run `format:check` too. GitHub runs all of these on every pull request.

- **Unit tests** sit beside the file they test, as `name.test.ts`. The settings are in `tests/vitest.config.ts`.
- **Browser tests** are in `tests/e2e`. They run the production build without `/api`, so they see demo data.

For a visual change, look at it on a phone-sized screen and a desktop one, in English and Hindi. Use `?aqi=` to see other air levels.

## Releasing

Pushing to `main` updates the live site: Cloudflare Pages runs `npm run verify` and publishes the build if it passes. GitHub's checks run separately and don't hold it back, so wait for them on the pull request before you merge.
