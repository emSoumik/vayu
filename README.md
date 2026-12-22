<div align="center">

<img src="public/icons/gust-192.png" width="96" alt="">

# Vayu

**Know the air before you step out.**

See how clean the air is now, when it will be better,<br>
and which way to walk or cycle to breathe less of the bad stuff.

[Open the app](https://vayu.soumik.design) · [Read the case study](https://soumik.design/projects/vayu/) · [Run it yourself](#run-it-yourself)

<br>

<img src="public/cover.png" alt="Vayu on three phones: the next three days, the air right now, and the cleanest hours today">

</div>

## The sky changes with the air

You can read the colour before you read the number. Green is good, maroon is hazardous, and the steps between follow the US AQI scale.

<img src="docs/images/skies.webp" alt="The Today screen at five air levels: green at 32, yellow at 78, red at 165, purple at 240 and maroon at 340">

<sub>These are example levels, not live readings.</sub>

## What you can do

| Tab        | What it answers                                                                  |
| :--------- | :------------------------------------------------------------------------------- |
| **Today**  | Is it fine to go out now, or better in a few hours? Turn the dial to look ahead. |
| **Routes** | Which of these walking or cycling routes has the least PM2.5?                    |
| **Trends** | How do the next three days look, and how was last week?                          |
| **You**    | Which places, language and theme do you want, and when should Vayu alert you?    |

<img src="docs/images/screens.webp" alt="Today in Hindi, the day's chart with the main pollutant, and the You screen">

Vayu speaks English and Hindi, and you can download more languages. You can install it on your home screen, and it keeps your last reading for when you lose signal. You don't need an account. Air quality works anywhere in the world. Routes only cover India for now.

## Every reading says where it came from

In India, Today shows the nearest official station when one is close and its reading is fresh. Everywhere else, and for every forecast and route, Vayu shows estimates from an atmospheric model. It always tells you which one you are looking at.

| Label                     | What it means                                                                                    |
| :------------------------ | :----------------------------------------------------------------------------------------------- |
| **Station**               | A CPCB station measured it. It is a 24-hour average, with the station's name, distance and time. |
| **Modelled**              | Open-Meteo's atmospheric model estimated it for that spot.                                       |
| **Cached** or **Offline** | It is your last good reading, with its original time.                                            |
| **Demo**                  | It is sample data, shown when nothing real is available.                                         |
| **Unrated**               | There is too little data to judge the route, so Vayu won't call it clean.                        |

Vayu is not a medical device. A route rating compares routes. It doesn't measure what you breathe in.

## How it started

Vayu began as a watch, a concept designed with Shardul N for FigBuild 2026. The watch would tap your wrist when the air turned bad and guide you along a cleaner route. Today Vayu is the phone app. The [case study](https://soumik.design/projects/vayu/) tells the original idea.

## Technical details

### How a route gets its rating

Vayu checks the air at 12 evenly spaced points on each route, then averages them. Here is one example:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/rating-dark.svg">
  <img src="docs/images/rating-light.svg" width="100%" alt="An example route with 12 points: ten model estimates and two with no data. 82% has data, so the route is rated.">
</picture>

<sub>The values are made up. The points and the result come from Vayu's own <a href="src/app/lib/routes/sampling.ts">sampling</a> and <a href="src/app/lib/routes/scoring.ts">scoring</a> code.</sub>

**Estimates stay estimates.** The PM2.5 at each point comes from Open-Meteo's model. A route rated on estimates alone is always marked low confidence.

**One good point can't make a route look clean.** If less than 60% of the route has data, it stays unrated.

**The street matters too.** Two routes can cross the same part of the city while only one follows a highway. Main roads, traffic hotspots, dust and climbs push a route's number up by as much as 28%. Trees, quiet lanes and water bring it down by as much as 22%. Vayu uses the adjusted number to pick the cleanest route.

### Where the data goes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/flow-dark.svg">
  <img src="docs/images/flow-light.svg" width="100%" alt="The phone reads Open-Meteo directly. Everything else goes through Cloudflare, which holds the API key and rates the routes.">
</picture>

There are no accounts and no analytics. Your places and settings stay on your phone. The API keys stay on Cloudflare, so the browser never sees them.

### Free for everyone, and hard to break

Vayu runs on free plans, and those have limits. This is how it copes with a crowd:

- **Repeat trips are free.** Finished routes are cached and shared, so two people asking for the same trip cost one call.
- **Nobody can use it all up.** Each person has a fair limit, and the whole app stays under the routing provider's daily and per-minute quota.
- **There is always a backup.** If OpenRouteService runs out, Valhalla finds the route. If CARTO's map runs out, the map moves to OpenFreeMap by itself.
- **The limits are live.** A private page, at an address only the owner knows, shows today's usage and changes any limit without a deploy. "Open house" lifts the personal limits for an event and ends by itself.

### Built with

| Part   | Tools                                                      |
| :----- | :--------------------------------------------------------- |
| App    | React 18, TypeScript, Vite, Tailwind CSS, Motion, MapLibre |
| Server | Cloudflare Pages Functions, D1                             |
| Tests  | Vitest, Playwright                                         |

### Run it yourself

You need Node.js 24.

```bash
git clone https://github.com/emSoumik/vayu.git
cd vayu
npm ci
npm run dev
```

Open http://localhost:5173. Today and Trends work without any keys. Routes need one free key:

1. Get a key from [OpenRouteService](https://openrouteservice.org/dev/#/signup).
2. Run `cp .dev.vars.example .dev.vars`.
3. Paste the key into `.dev.vars`.
4. Restart `npm run dev`.

Two more settings are optional, and `.dev.vars.example` explains both: a free data.gov.in key for station readings, and a password and private address for the control page. Please use your own keys, not someone else's.

<details>
<summary><b>Commands</b></summary>
<br>

| Command                | What it does                                                     |
| :--------------------- | :--------------------------------------------------------------- |
| `npm run dev`          | Starts the app on port 5173 and the Functions on port 8788       |
| `npm run dev:web`      | Starts the app without `/api`                                    |
| `npm run verify`       | Runs the type check, lint, tests and build                       |
| `npm run format:check` | Checks formatting, as CI does                                    |
| `npm run test:e2e`     | Runs the browser tests. Run `npx playwright install` once first. |

</details>

<details>
<summary><b>Development links</b></summary>
<br>

| Add to the URL | What it does                                      |
| :------------- | :------------------------------------------------ |
| `?tab=trends`  | Opens a tab: `today`, `routes`, `trends` or `you` |
| `?aqi=165`     | Shows Today at any air level, in development only |
| `?onboard=1`   | Replays the first run                             |
| `#/watch`      | Opens the watch companion                         |

</details>

<details>
<summary><b>Project structure</b></summary>
<br>

```text
functions/api/     Routes, place search and translation endpoints
src/server/        Provider calls, limits and route rating behind those endpoints
src/admin/         The private control page
src/app/mobile/    The app: today, routes, trends, you, onboarding
src/app/watch/     The watch companion
src/app/lib/       Air, route and place logic, shared by app and server
src/app/i18n/      Languages
design/            Scripts that draw the icon, cover and README pictures
tests/e2e/         Browser tests
```

</details>

<details>
<summary><b>Deployment</b></summary>
<br>

Cloudflare Pages is connected to this repository. When you push to `main`, Cloudflare runs `npm run verify` and publishes `dist` if it passes. A failed check leaves the live site as it was.

Set the keys from `.dev.vars.example` as secrets in the Pages project. Never give one a `VITE_` prefix, because Vite would put it in the public bundle.

The controls need a small database. Create it once with `npx wrangler d1 create vayu-control`, put its id in `wrangler.toml`, then run:

```bash
npx wrangler d1 migrations apply vayu-control --remote
```

</details>

### Read more

- [Architecture](ARCHITECTURE.md)
- [Backend guide and API contracts](docs/BACKEND.md)
- [Data sources](DATA_SOURCES.md)
- [Data and privacy](DATA_AND_PRIVACY.md)
- [Credits](ATTRIBUTIONS.md)

## Licence

Vayu's code is open source under the [MIT licence](LICENSE). The data and maps keep [their own terms](ATTRIBUTIONS.md). Open-Meteo's free plan, for one, doesn't allow ads or subscriptions.

Built by [Soumik](https://soumik.design) with open data from Open-Meteo, CPCB, OpenRouteService and OpenStreetMap contributors.
