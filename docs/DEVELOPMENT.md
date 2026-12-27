# Working on Vayu

This guide is for people who change Vayu. It covers where things live, the rules the code can't tell you, and how to check and ship your work.

To install and run it, see [Run it yourself](../README.md#run-it-yourself). Coding agents start with the [agent guide](AGENT_GUIDE.md), which has the install steps and fixes for common failures. For look, motion and words, read [Designing Vayu](DESIGN.md).

## Where to look

| You want to change                           | Start in                                                                                             |
| :------------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| A tab                                        | `src/app/mobile/today`, `routes`, `trends` or `you`                                                  |
| The first run                                | `src/app/mobile/onboarding`                                                                          |
| The sky, dock, sheets and other shared parts | `src/app/mobile/chrome`                                                                              |
| Colours, easing and press styles             | `src/app/mobile/theme.ts`                                                                            |
| What a screen loads                          | `src/app/hooks`                                                                                      |
| Air, place and route logic                   | `src/app/lib`                                                                                        |
| Words shared between screens, and languages  | `src/app/i18n`                                                                                       |
| An `/api` endpoint                           | `functions/api`, with its logic in `src/server`                                                      |
| The control page and its settings            | `functions/admin`, `src/admin`, `functions/api/admin`, `src/server/control`, `src/shared/control.ts` |
| README, cover, icon or install pictures      | `design`                                                                                             |

[How Vayu works](ARCHITECTURE.md) explains how these fit together. [The backend guide](BACKEND.md) has the API contracts and the route scoring.

## Data rules

People decide whether to go outside based on what Vayu says, so these come first.

- **Never invent data or make it look better than it is.** Modelled, cached, demo and unrated data keep those labels. An unrated route is never called clean.
- **CPCB's `avg_value` isn't µg/m³.** It's a sub-index from 0 to 500, averaged over 24 hours. Convert it with `src/app/lib/air/cpcb.ts`.
- **A station leads Today only when it reports PM2.5.** Never draw a trend between a station reading and the model, because they measure different things.
- **Route PM2.5 is in µg/m³, not AQI.** Colour it with `pm25Tone`. Never pass it to a function that expects AQI.
- **Work out times from the epoch and the place's timezone.** Never use the device's timezone, because people look up other cities.

## Code rules

- **Screens call hooks, and hooks call the clients in `src/app/lib`.** A screen never calls a provider itself.
- **Vayu must work without its database.** If the database fails, visitors still get the app, but a provider's budget refuses new calls.
- **Control settings, limits and counters live in D1 (`DB`).** Their shapes and defaults are in `src/shared/control.ts`.
- **Secrets stay on the server.** Keep them in `.dev.vars`, never print or commit them, and never start a name with `VITE_`, which would publish it.
- **The control page's address is private.** Never write the real one in code, docs or `public/`.
- **Keep `compatibility_date` in `wrangler.toml` at or below what the installed Wrangler supports.** Otherwise the local Functions won't start.
- **There is one version of the app.** Don't put version numbers in names, storage keys or copy.

## Interface rules

[Designing Vayu](DESIGN.md) has the reasons. Before you change a screen:

- Use the tokens in `src/app/mobile/theme.ts` for easing, press and colour.
- Show all visible text in English and Hindi, with `useCopy` and a copy table beside the screen, or `src/app/i18n/strings.ts` for shared words.
- After changing any English text, run `npm run locales`. It lists what each downloadable language in `public/locales` now misses, and the unit tests fail until those are filled in. `npm run locales -- ta --todo` prints them for one language, and `npm run locales -- ta filled.json` adds your translations.
- Keep text on the sky readable in every AQI band and theme.
- Test dragging with real touch events.

## Check your work

```bash
npm run verify
npm run format:check
npm run test:e2e
```

`verify` runs the type check, lint, unit tests and build. It doesn't check formatting, so run `format:check` too. GitHub CI runs formatting, types, lint, unit tests, the build and the browser tests (Chromium) on every pull request.

- **Unit tests** sit beside the file they test, as `name.test.ts`. The settings are in `tests/vitest.config.ts`.
- **Browser tests** are in `tests/e2e`. They run the production build without `/api`, so they see demo data.

For a visual change, look at it on a phone screen and a desktop one, in English and Hindi. Use `?aqi=` to see other air levels.

## Releasing

Pushing to `main` updates the live site: Cloudflare Pages runs `npm run verify` and publishes the build if it passes. GitHub's checks run separately and don't hold it back, so wait for them before you merge.

## Write a commit

The commit holds the full detail, so nothing depends on the pull request to be remembered.

1. Read `git diff --cached` in full. Write from the diff, not from memory.
2. Subject: the area, a colon, then what's different now. 72 characters at most.
3. Say why in one to three sentences: what was wrong, and what it's like now.
4. List every real change, one bullet each, grouped by area once there are more than five. Include removals, new defaults and side effects.
5. End with "Checked:" and, if something matters, "Not checked:".

A one-line message is fine for a one-line change. Keep one idea per commit.

## Write a pull request

1. Go through every commit since `main` and list its changes. Each one gets a section, a line in "Also in this PR", or stays in its commit message.
2. Title it with what changed for a person. Lead with one or two useful sentences.
3. Put the Cloudflare preview link right under the lead, and refresh it after each push. Find it with `npx wrangler pages deployment list --project-name vayu --json`. If the build failed, say so.
4. Add one overview picture of all changed screens, before above after.
5. Give each main change a heading, up to three sentences and its own before and after picture.
6. Add "Design decisions" for the choices someone might question: what, why and what it costs.
7. List every smaller change under "Also in this PR", one line each, grouped by area.
8. Explain technical parts in GitHub Markdown, with tables of at most three columns and one line per file.
9. End with the checks. Leave unticked what you didn't do.

Rules for pictures:

- "Before" is the app as it was live and "after" is the finished app, with the same recorded API data, city and size.
- Mark quietly: fade unchanged parts lightly (about 72%), with one thin line in the margin. No boxes, red or green. A new screen stays in full colour.
- Keep phones the same size, about 150 px wide, and make light and dark versions with `<picture>`.
- For motion, embed a small 16:9 animated WebP that links to the mp4.
- Attach pictures with `gh pr edit NUMBER --body-file body.md --attach picture.jpg` (GitHub CLI 2.99 or newer). Don't make a branch for them. `gh` only fills in Markdown links such as `![](picture.jpg)`, so copy the uploaded address into any `<picture>` yourself.
- Pull requests 1 to 6 load their pictures from the `pr-assets` tag. Never delete it.
- In stacked pull requests, the last one tours the whole release.

The README links only the live app, never a preview.

## Regenerate the pictures

The scripts need `npm ci`. All but `diagrams.mjs` and the icon also need a running app (`npm run dev:web`) and `npx playwright install chromium`. They load live data from the production `/api`. Set `VAYU_URL` if the app isn't on port 5173.

| Command                           | Writes                                                                    |
| :-------------------------------- | :------------------------------------------------------------------------ |
| `node design/readme/build.mjs`    | `docs/images/skies.webp` and `screens.webp`                               |
| `node design/readme/diagrams.mjs` | `docs/images/flow-*.svg` and `rating-*.svg`                               |
| `node design/cover/build.mjs`     | `public/cover.png`                                                        |
| `node design/install/build.mjs`   | `public/screenshots/*.webp`                                               |
| `node design/icon/build.mjs`      | `design/icon/vayu-icon-1024.png`, `public/icons` and `public/favicon.ico` |

No script in `design` makes `docs/images/tour.webp`.

## Older work

Nothing here is current. Read it for history, and don't design from it.

- **The watch app** was removed in commit `ce1392e`. Read it from the parent commit.
- **Old design notes and Figma exports** were removed in commit `eefb017`. Read them from `62bd1b4`.

```bash
git ls-tree -r --name-only 'ce1392e^' src/app/watch
git show 'ce1392e^:src/app/watch/WatchApp.tsx'
git show 62bd1b4:docs/design/design-system-guide.md
git show 62bd1b4:docs/design/health-tool-redesign.md
git show 62bd1b4:design/figma-source/vayu-mobile-figma-make.zip > vayu-mobile-figma-make.zip
```

To bring a folder back into your tree, use `git checkout 'ce1392e^' -- src/app/watch`. It writes and stages the files. A shallow clone needs its full history first (`git fetch --unshallow`).
