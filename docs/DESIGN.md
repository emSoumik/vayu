# Designing Vayu

This guide is for anyone, person or coding agent, who changes how Vayu looks, moves or speaks. It records each screen, the reasons and what was dropped.

For setup and code rules, read [Working on Vayu](DEVELOPMENT.md). If this guide and the code disagree, the code is right.

## Vayu should feel calm and tell you the truth

Vayu is a soft, quiet, Apple-like app about the air. The air's colour is the background, the words say what to do, and nothing shouts.

## Principles

| Principle                                  | Reason                                                                  |
| :----------------------------------------- | :---------------------------------------------------------------------- |
| Colour comes from the air.                 | You get a feel for the level before you read the number.                |
| Soft gradients with no visible edge.       | An edge reads as an object. The sky is a background.                    |
| No orbs, spheres or glows.                 | A polished ball decorates the screen and says nothing.                  |
| Words over icons on Today.                 | Drawn scenes read as cartoons, and icon rows repeat what the text says. |
| No card containers on Today and Trends.    | The page stays seamless, so the sky and the data read as one thing.     |
| Calm does not mean less data.              | Charts keep their scale, hours and detail.                              |
| Advice says when, not only what.           | "Stay in" is less useful than "Stay in from 4 pm".                      |
| Never invent or upgrade data.              | People decide about their health on it.                                 |
| Keep an approved element when you add one. | Dropping it silently loses work that was already right.                 |

## Screens

### First run

It is one screen (`onboarding/Onboarding.tsx`): the sky, a ribbon of fine threads (`AirThreads.tsx`), one line, and **Use my location**. It also has **Choose a place**, **Skip** and a language button. The ribbon is the loading state: the same threads drift, gather and open. They are never two layers that crossfade.

An approximate location is enough. Theme, alerts and units live only in You. There is no AQI number here, because Today may lead with a station and the two could disagree. Do not add steps back.

### Today

Top to bottom: the place pill, the hour dial, the number with its level pill, the story, a small line saying when the data came, the best time, the Today or 3 days chart, what is in the air, and a link to Trends. A station that does not lead can add one quiet row under the data line.

- **Hour dial** (`HourDial.tsx`). At rest it is a gentle row of hours. A sideways swipe bends it into an analog wheel, and it settles on a whole hour. The same pieces morph. Nothing is swapped.
- **Story** (`day/DayStory.tsx`). A large centred paragraph with one line under it. Both change at the same moment. The sky turns once to each later part of the day, then the story goes on with what is true now. Tap the paragraph for the next beat. Tap the line for the advice sheet.
- **Chart.** Detailed and coloured, scaled to the day, with the best window marked. A single track shows lowest to peak with now and the average (`chart/impl/DayRange.tsx`).

Do not bring back cards, drawn scenes, photos, icon rows, a one-line ink chart, or a stack of lines and arrows under the paragraph. The source stays one tap away.

### Routes

Routes opens on a flat, pale, drawn street map with three ways turning along blocks (`routes/StreetCity.tsx`), and one card with the two ends of the trip (`RouteIntro.tsx`). It never invents a destination. The start is your location when known. The picture shows the idea, never a real place.

With real roads, the map fills the screen under a sheet with three heights: peek, half and full (`RouteSheet.tsx`). Half must show everything needed to choose without scrolling. The map stays the main thing, and route differences show as pictures and colour before text.

Do not reuse the first-run ribbon here, draw smooth waves from A to B, or list routes as rows of text.

### Trends

A sky hero with a face, one headline about what is still to come, and the detailed chart for AQI or one pollutant. Below it: the week, how it was measured, the best time today, and the air this minute.

The week (`trends/Week.tsx`) is seven slim pills from each day's low to high on one scale. Each pill splits at the average: full colour above, pale below, with a gap between. The averages stand in one bold row underneath. A fine outline marks the forecast, because pale already means below average. A tapped day first says its average. A quiet week keeps a minimum span, so a small wobble stays small.

Do not bring back cards, an hour grid, filled curves, white discs for the average, or three loose stats in a row. Judge any chart on a flat week too.

### You

Profile, language, places, home theme, a settings group (units, alerts, sample data), legal, then **How we measure**, **Clear data** and a credit line. A theme is previewed on the real Today tab, with **Cancel**, **Choose** and a six second **Undo**.

**Do not restyle or rearrange this page without an agreed picture first.** List redesigns, a full rebuild and small in-layout changes have all been undone.

### Search

The place search is a card that grows from the foot of the screen (`search/SearchCard.tsx`). The list sits above the field, so the field stays on the keyboard, and the screen behind stays in view. **Use my location** stays pinned above the field. Do not make it full screen.

### Advice sheet

One large AQI scale (`day/PlanSheet.tsx`, `zones.ts`) with four zones: 0 to 50, 51 to 100, 101 to 150, and 151 up. The open zone is big and the others step back. It shows advice for most people and sensitive people together, and when the day is in each zone. It grows out of the line you tapped.

Do not bring back an icon, label and one word list, a ribbon per activity, or a switch between the two groups.

## Sky, level pill and colour

The AQI bands are Good (to 50), Moderate, Unhealthy for sensitive groups, Unhealthy, Very unhealthy and Hazardous (over 300). `bandIndex` in `src/app/mobile/theme.ts` maps them to 0 to 5.

| Token       | Where                  | What it is                                                              |
| :---------- | :--------------------- | :---------------------------------------------------------------------- |
| `AQI_STRIP` | `theme.ts`             | `#5BC98A`, `#E9D45A`, `#F2A14B`, `#E8615A`, `#A35BC4`, `#7A2E45`        |
| `BAND_PILL` | `theme.ts`             | `tint`, `ink` and `light` per band for the pill (`chrome/BandPill.tsx`) |
| `COLORS`    | `theme.ts`             | `ink` `#10162B`. `ink3` is the lightest text allowed.                   |
| `HORIZON`   | `chrome/skyPalette.ts` | `day`, `night`, `glow` and `nglow` per band                             |
| `CALM`      | `chrome/skyPalette.ts` | `top`, `accent`, `mid` and whether text is ink                          |
| `BLOOM`     | `chrome/skyPalette.ts` | `field`, `halo`, `ring` and `core`                                      |
| `skyText`   | `chrome/skyPalette.ts` | Picks large text colour per band, theme and hour                        |

There are three home themes (`chrome/Sky.tsx`). **Horizon** is the default, lit by the place's local hour, with stars on any night. **Calm** is one soft wash. **Bloom** is colour opening behind the number. With no reading the sky is a neutral blue. A dark sky is right for night only. A film grain (`GRAIN_OPACITY`) stops banding.

Small text on the sky needs 4.5:1 contrast and the large numeral 3:1, in every band and theme. The level pill has a face and the level name, and its gradient flows out of the face. Colour never carries the level alone.

## Motion

| Token         | Value                                                            | Use                              |
| :------------ | :--------------------------------------------------------------- | :------------------------------- |
| `EASE`        | `0.23, 1, 0.32, 1`                                               | Every enter and exit. No ease-in |
| `EASE_INOUT`  | `0.77, 0, 0.175, 1`                                              | Things moving on screen          |
| `EASE_DRAWER` | `0.32, 0.72, 0, 1`                                               | Sheets and trays                 |
| `SPRING`      | 0.28 s, no bounce                                                | Indicators                       |
| `PRESS`       | 0.96                                                             | Press scale                      |
| `DUR`         | `press` 0.12 s, `sky` 0.6 s, `morphIn` 0.46 s, `morphOut` 0.26 s | Named durations                  |

Exits run shorter than enters.

**Story words** (`day/SettleWords.tsx`, `marked.ts`). A word found in both lines glides to its new place. Old words dissolve with a light blur, and new ones settle once their spot is clear. Words that swap order arc around each other. Small joining words stay only beside the same neighbour. The paragraph is the only thing that moves. The line under it only fades.

**Morphs.** A sheet grows out of the thing you tapped and folds back into it. Pass the tapped box as `origin` to `Tray` (`chrome/Tray.tsx`). A sheet dragged down leaves downwards instead.

**Reduced motion.** Follow `useReducedMotion` in every new animation. The story does not advance by itself, and tapping still works.

**Touch.** Test drags, swipes and scrubs with real touch events. Pointer capture bugs do not show with a mouse.

## Writing voice

In-app words are short, plain, dry and true. All visible text needs English and Hindi.

The story lines live in `today/day/storyCopy.ts`, and `story.test.ts` enforces most of these rules.

- Each line picks up words of the line before and turns them: "right where it was at 6 am", then "right where it was this time yesterday, too". Add the pair to `TURNS`.
- No main word appears twice in one sentence.
- Say the real time, not "then".
- A line stays at least 6.5 seconds, longer for long lines (`readMs`).
- One idea per line. A little wit is welcome.
- No jokes when AQI is above 200, and none about sick people. Health lines from AQI 151 stay plain.
- Never offer a mask against ozone.
- If the station and the forecast disagree, say nothing modelled.

The code does not yet drop the playful `ySame` and `sleepShut` lines above AQI 200.

Check every new line for truth against the data that feeds it.

## Tried and dropped

| Idea                                                | Reason                                              |
| :-------------------------------------------------- | :-------------------------------------------------- |
| Orbs and polished spheres                           | Too polished, and they say nothing                  |
| Drawn people and street scenes                      | Cartoonish                                          |
| Icon rows and advice grids under the number         | Basic, and repeated the words                       |
| Harsh dark bands by day                             | Lost the calm finish                                |
| Gauges, leaves, masks, weather-style icon art       | Generic, or reads as a weather app                  |
| Five-step first run                                 | Slower to the answer than one screen                |
| Photographs blended into the sky                    | Wrong for this app, though the calm motion was kept |
| Hour bars, gradient day pill and ink line           | Hard to see on the coloured sky, or lost detail     |
| Three fixed lines of the day instead of a paragraph | The paragraph now turns the sky itself              |
| Story lines with nothing in common                  | Words had nowhere to travel                         |
| The same sentence frame in every line               | Dull                                                |
| Full-screen place search                            | Lost the screen it belonged to                      |
| Charts from zero with a wide scale gutter           | Flat and dull                                       |

## How a screen gets designed

1. Cut first. Decide what the screen does not need.
2. Find the one picture that has a job, and cut the rest.
3. Build on real data and the real sky, so the air colours the result.
4. Look at real screenshots across several air levels, day and night, 320, 390 and 1440 px, and Hindi. Fix what looks cheap, such as banding, pale text or repeated wording.
5. Show a picture before you build anything large. Show a few takes only if each holds up. Ask for a reference early if you are stuck.
6. For motion, record a short film.

The You page always needs an agreed picture first.

## App icon

A white wave of air curls under a sky that falls from blue into a warm dawn. `design/icon/render.mjs` paints it, and `build.mjs` exports the sizes in `public/icons` and `public/favicon.ico`. `vayu-icon-1024.png` is the master export. Avoid flat marks and weather or AQI clichés.

## Before you call it done

- Repeat the screenshot pass in step 4 of the method, with `?aqi=` for air levels and `?hour=` for night.
- Read text on the palest and darkest sky in all three themes. Turn on reduced motion.
- Test touch drags on a touch device or with touch events.
- Check that nothing jumps when words change length.
- Check that no number contradicts another on screen.
- Run the checks in [Working on Vayu](DEVELOPMENT.md#check-your-work).
