# Thirty-six dates

One day on thirty-six calendars, with the Earth as the hand of the dial. Flat, in space, and in WebXR.
Live at https://twenty-six-dates.minivelos.workers.dev, an address from the time when there were twenty-six.

No framework and no build step: plain ES modules in `public/`, served as they are.

    npm test                     # a few seconds
    npm start                    # http://localhost:8765, with the production headers
    npx cf@latest deploy ./public

`cloudflare.config.ts` takes the account from `CLOUDFLARE_ACCOUNT_ID`. Directory deploys need `cf` 1.0 or later.

## Where things are

| Path | What |
| --- | --- |
| `public/js/cal/` | The calendars. Each has `fields`, `seg` (its month or week), `show`, and `feasts`. The reformers, the rebels, and Mars are in `odd.js` |
| `public/js/astro.js` | New Moons, solar terms, planets; precise and fast versions |
| `public/js/data/` | All the prose: calendars, weekdays, family, story, oddities. `emblems.js` holds the coins |
| `public/js/rings.js` | What is on the rings, for the flat dial and the one in space alike |
| `public/js/view/dial.js` | The flat dial (canvas) |
| `public/js/view/space.js`, `console.js` | The space view, and what a headset needs instead of a page |
| `public/js/view/stage.js`, `ask.js` | The columns beside the dial; the question that goes round the world |
| `public/js/view/` | One file for each section further down: `sections`, `you`, `vote`, `family`, `newyears`, `weeks` |
| `public/js/store.js` | One clock for everything; deep links such as `#1582-10-15/gregorian` |
| `test/` | Checks against independent sources, see below |
| `tools/` | One-off scripts for the star list and the globe texture, and the local server |

## How the dates are checked

* `today.test.mjs`: the list for 22 December 2026 that this started from, and the ten that came later.
* `oracle-*.test.mjs`: 404 days between 4714 BC and 3501 against Reingold and Dershowitz's own Lisp program.
* `icu.test.mjs`: every day of the last and the present century against ICU. Where ICU and this engine disagree
  about a Chinese month, the new Moon is within minutes of midnight and the Hong Kong Observatory's tables decide.
* `odd.test.mjs`: the Tamil months against the same Lisp program on 517 days, Mongolian and Tibetan New Years, leap
  months, and skipped days against Svante Janson's tables, Mars against NASA's worked example, and the rest against
  dates that somebody wrote down at the time.
* `feasts.test.mjs`: published feast days, and invariants such as months joining up without gaps.
* `page.test.mjs`: that every calendar has everything the page asks of it, and that week, vote, and birthdays add up.

## Adding a calendar

Export an object with the four members above from a file in `cal/` and add it to `ORDER` in `cal/index.js`. Describe it
in `data/about.js`, give it an emblem in `data/emblems.js`, a lane in `data/lineage.js`, a week in `data/week.js` if it
has one, a place in `ROUND` in `view/ask.js`, and a tile in `WALL` in `view/sections.js`. If it has a script of its own,
subset a font into `fonts/native/`. `page.test.mjs` complains about whatever was forgotten. Fonts are cached for a year,
so a font that changes needs a new file name.
