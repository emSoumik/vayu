<div align="center">

<img src="public/icons/vayu-192.png" width="96" alt="">

# Vayu

**Know the air before you step out.**

See how clean the air is now, when it will be better,<br>
and which way to walk or cycle to breathe less of the bad stuff.

[Open the app](https://vayu.soumik.design) · [Read the case study](https://soumik.design/projects/vayu/) · [Run it yourself](#run-it-yourself)

<br>

<img src="public/cover.png" alt="Vayu on three phones: the next three days, the air right now, and the cleanest hours today">

</div>

## See it move

<img src="docs/images/tour.webp" alt="A short film of the app in a phone: New York's air right now, then Mumbai's three-day chart and past week, then Tokyo, where turning the dial takes the sky from late afternoon to night">

<sub>Recorded on the live app, 27 December 2026. In Tokyo, the later hours are the forecast.</sub>

## The sky changes with the air

The sky takes the colour of the air, so you get a feel for it before you read the number. The colours follow the US AQI scale, from green for good to maroon for hazardous.

The default look, Horizon, mixes them with the local time, so the same air looks different at sunrise and at night. For the plain colours, pick Calm in You.

<img src="docs/images/skies.webp" alt="The top of the Today screen at five air levels, from Good at 32 to Hazardous at 340. The low sky turns green, yellow, coral, purple and rose.">

<sub>These are example levels, not live readings.</sub>

## What you can do

| Tab        | What it answers                                                                                                         |
| :--------- | :---------------------------------------------------------------------------------------------------------------------- |
| **Today**  | Is it fine to go out now, or better later? A few short lines tell you how the day will go. Turn the dial to look ahead. |
| **Routes** | Where are you going? Compare walking or cycling routes side by side and see which has the least PM2.5.                  |
| **Trends** | How do the next three days look, for AQI or one pollutant? What were last week's highs and lows?                        |
| **You**    | Which places, language, sky and distance units do you want?                                                             |

<img src="docs/images/screens.webp" alt="The four tabs: Today with the number and a short line about the day, Routes comparing walking routes on a map, Trends with the next three days, and You with language, places and home theme">

The first time, there's just one screen. Tap **Use my location** (a rough location is enough) or choose a place. On Today, tap the line under the big words to open the AQI scale, with advice for most people and for sensitive people.

Vayu speaks English and Hindi, and you can download more languages. You can install it on your home screen, and it keeps your last reading for when you lose signal. You don't need an account. Air quality works anywhere in the world. Routes only cover India for now.

## Every reading says where it came from

In India, Today shows the nearest official station when one is close and its reading is fresh. Everywhere else, and for every forecast and route, Vayu shows estimates from an atmospheric model. A small line on Today names the station that measured it, or says when the estimate was updated. Tap it to see the source.

| You see                   | What it means                                                                                    |
| :------------------------ | :----------------------------------------------------------------------------------------------- |
| **Measured at** a station | A CPCB station measured it. It is a 24-hour average, with the station's name, distance and time. |
| **Updated**, with a time  | Open-Meteo's atmospheric model estimated it for that spot.                                       |
| **Cached** or **Offline** | It is your last good reading, with its original time.                                            |
| **Demo**                  | It is sample data, shown when nothing real is available or when you turn it on in You.           |
| **No air data**           | There is too little data to judge the route, so Vayu won't call it clean.                        |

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

#### With a coding agent

Paste this into Claude Code, Codex, Cursor or any agent that can run commands:

```text
Set up Vayu on this computer.

1. Clone https://github.com/emSoumik/vayu.git and open the folder. Skip this if you're already in it.
2. Read docs/AGENT_GUIDE.md and follow its install steps in order.
3. Use Node.js 24 or newer.
4. Ask me if I have an OpenRouteService key for steadier routes. If not, carry on without it.
   Never print a key or commit it.
5. Run the checks in the guide, then start the app.
6. Tell me the address to open, what works, and what you couldn't check.
```

The [agent guide](docs/AGENT_GUIDE.md) also has the project's rules, so your agent can go on to change the code.

#### By hand

You need Node.js 24 or newer.

```bash
git clone https://github.com/emSoumik/vayu.git
cd vayu
npm ci
npm run dev
```

Open http://localhost:5173. You don't need any keys to start. Without one, Routes relies on a small public server run by volunteers. For steadier routes, add a free key:

1. Get a key from [OpenRouteService](https://openrouteservice.org/dev/#/signup).
2. Run `cp .dev.vars.example .dev.vars`.
3. Paste the key into `.dev.vars`.
4. Run `npx wrangler d1 migrations apply vayu-control --local`. It creates the local database that counts requests, and the key isn't used without it.
5. Restart `npm run dev`.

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
| `?onboard=1`   | Replays the first run, in development only        |
| `?hour=19.5`   | Shows the sky at any hour, in development only    |

</details>

<details>
<summary><b>Project structure</b></summary>
<br>

```text
functions/api/     Routes, place search and station endpoints
src/server/        Provider calls, limits and route rating behind those endpoints
src/admin/         The private control page
src/app/mobile/    The app: today, routes, trends, you, onboarding
src/app/lib/       Air, route and place logic, shared by app and server
src/app/i18n/      Languages
public/locales/    One translation file per downloadable language
scripts/           Checks and updates those files
design/            Scripts that make the icon, cover, README and install pictures
docs/              Guides for working on Vayu
tests/             Browser tests and test settings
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

- [Agent guide](docs/AGENT_GUIDE.md): setup and handoff for coding agents
- [Working on Vayu](docs/DEVELOPMENT.md): where things live, the rules, and how to check a change
- [Design guide](docs/DESIGN.md): how Vayu should look, move and sound, and why
- [Architecture](docs/ARCHITECTURE.md)
- [Backend guide and API contracts](docs/BACKEND.md)
- [Data sources](docs/DATA_SOURCES.md)
- [Data and privacy](docs/DATA_AND_PRIVACY.md)
- [Credits](docs/ATTRIBUTIONS.md)

## Licence

Vayu's code is open source under the [MIT licence](LICENSE). The data and maps keep [their own terms](docs/ATTRIBUTIONS.md). Open-Meteo's free plan, for one, doesn't allow ads or subscriptions.

Built by [Soumik](https://soumik.design) with open data from Open-Meteo, CPCB, OpenRouteService and OpenStreetMap contributors.
