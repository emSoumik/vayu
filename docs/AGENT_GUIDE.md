# Guide for coding agents

Read this first if you are a coding agent and have just cloned the repository. Follow it from top to bottom. The human version is [Working on Vayu](DEVELOPMENT.md).

## What Vayu is

Vayu is an air quality web app (Today, Routes, Trends, You) that runs on Cloudflare Pages with Pages Functions. The live app is at https://vayu.soumik.design.

## Install

Run each command from the repository root.

1. `node -v` should show version 24 or newer. The checks on GitHub use 24, the version in `.nvmrc`. If yours is older, ask the person to install 24.
2. `npm ci` installs the dependencies and ends without errors.
3. `cp .dev.vars.example .dev.vars` is optional. Skip it if `.dev.vars` exists. Ask the person for their own keys. Never invent, print or commit a key.
4. `npx wrangler d1 migrations apply vayu-control --local` creates the local database tables and reports success. Without the tables, the app won't call OpenRouteService, and routes come from the backup router.
5. `npx playwright install chromium` downloads the browser for the browser tests.
6. `npm run dev` starts the app at http://localhost:5173 and the Functions on port 8788. It keeps running, so start it in the background and stop it when you finish.

Without any keys, Today, Trends and place search work with network access. Routes use the backup router (Valhalla), and Today shows model estimates in place of station readings. `npm run dev:web` starts the app alone, with no `/api`.

## Prove the install works

```bash
npm run verify
npm run format:check
npm run test:e2e
```

- `verify` runs the type check, lint, unit tests and build. It passes when it ends with a finished build and no errors.
- `format:check` passes when Prettier reports that all files match.
- `test:e2e` builds the app, serves it on port 4173 and runs the tests with no `/api`. It passes when Playwright lists no failures.

## When something fails

| Symptom                                 | Fix                                                                                                              |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| `/api` returns 503 in development       | Read the body. `API server not running` means use `npm run dev`. `busy` or `off` come from `/api/routes` itself. |
| The app opens on another port than 5173 | Something else holds 5173. Use the address Vite prints, or stop your own earlier server.                         |
| The Functions don't start on 8788       | Check what holds the port. Stop only a process you started. Ask before stopping another.                         |
| Functions refuse to start over a date   | `compatibility_date` in `wrangler.toml` is newer than the installed Wrangler supports.                           |
| `test:e2e` may test an old build        | A server already on port 4173 is reused. Stop your own preview server, or run `CI=1 npm run test:e2e`.           |
| The first run screen covers the app     | Set the `localStorage` key `vayu.onboarded` to `1`.                                                              |
| Routes are refused                      | Routes cover trips inside India, up to 150 km.                                                                   |

Useful addresses in development: `?tab=today|routes|trends|you`, `?aqi=165` for any air level, `?hour=19.5` for any hour and `?onboard=1` to replay the first run.

## Read next

1. [Designing Vayu](DESIGN.md), before any change you can see or any in-app words.
2. [Working on Vayu](DEVELOPMENT.md), before you change code or open a pull request.
3. [How Vayu works](ARCHITECTURE.md), before you move logic between the browser and the server.
4. [Backend guide](BACKEND.md), before you touch `/api`, limits or storage keys.
5. [Data sources](DATA_SOURCES.md) and [data and privacy](DATA_AND_PRIVACY.md), before you add a provider or store anything.

## Rules that must never break

The full rules are in [Working on Vayu](DEVELOPMENT.md#data-rules).

- Never invent data or upgrade it. Keep the source labels.
- Keep secrets on the server. Never write the control page's real address.
- Keep the app working without the database.
- Show all visible text in English and Hindi.
- Keep one version of the app, with no version numbers in names, keys or copy.

## Ask the person first

- Pushing or merging to `main`. It deploys the live site.
- Opening a pull request.
- Changing the You page without a picture they have agreed to.
- Bringing back anything [Designing Vayu](DESIGN.md) says not to, in a screen section or under [Tried and dropped](DESIGN.md#tried-and-dropped).
- Anything that touches secrets, the live database (`--remote`) or the live settings.

## Hand off

- Update [Designing Vayu](DESIGN.md) when a design decision settles.
- Update this guide when the setup changes.
- Say what you did not check.
