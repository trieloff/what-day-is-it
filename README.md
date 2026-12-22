# What day is it?

It depends on whom you ask. Here are thirty-eight calendars, every one of them certain, on one dial with the Earth as
its hand. Flat, in space, and in WebXR.

**https://what-day-is-it.minivelos.workers.dev**

![A dial of calendar rings around the solar system, beside the question «What day is it?»](public/og.jpg)

Move through time and all thirty-eight dates move along. Ask which of them look up at the Sun, the Moon, or Mars. Find
out who had it from whom, how many birthdays you have, and why Tuesday follows Monday from Stockholm to Bali.

## Running it

There is no framework, no build step, and nothing to install: plain ES modules in `public/`, served as they are.

    npm start    # http://localhost:8765, with the production headers
    npm test     # a few seconds, needs Node 22 or later

Any host for static files will do. On Cloudflare:

    CLOUDFLARE_ACCOUNT_ID=… npx cf@latest deploy ./public

Two more addresses on the same domain lead here, `calendars` and `twenty-six-dates`, which is how many there were at
first. Each is a Worker with a single file in it, `_redirects`, and a single line in that:

    /* https://what-day-is-it.minivelos.workers.dev/:splat 301

## Where things are

| Path | What |
| --- | --- |
| `public/js/cal/` | The calendars. Each has `fields`, `seg` (its month or week), `show`, and `feasts`. The Greeks are in `greek.js`; the reformers, the rebels, and Mars in `odd.js`. `crescent.js` looks for the new Moon from Babylon and from the Acropolis |
| `public/js/astro.js` | New Moons, solar terms, planets; precise and fast versions |
| `public/js/data/` | All the prose: calendars, weekdays, family, story, oddities. `emblems.js` holds the coins |
| `public/js/rings.js` | What is on the rings, for the flat dial and the one in space alike |
| `public/js/view/dial.js` | The flat dial (canvas) |
| `public/js/view/space.js`, `console.js` | The space view, and what a headset needs instead of a page |
| `public/js/view/stage.js`, `ask.js` | The columns beside the dial; the question that goes round the world |
| `public/js/view/` | One file for each section further down: `sections`, `you`, `vote`, `family`, `newyears`, `weeks` |
| `public/js/store.js` | One clock for everything; deep links such as `#1582-10-15/gregorian` |
| `test/` | Checks against independent sources, see below |
| `tools/` | One-off scripts for the star list, the globe texture, and the two Greek fonts; the local server |

## How the dates are checked

* `today.test.mjs`: what all thirty-eight calendars say on 22 December 2026, the list that started it included.
* `oracle-*.test.mjs`: 404 days between 4714 BC and 3501 against Reingold and Dershowitz's own Lisp program.
* `icu.test.mjs`: every day of the last and the present century against ICU. Where ICU and this engine disagree
  about a Chinese month, the new Moon is within minutes of midnight and the Hong Kong Observatory's tables decide.
* `greek.test.mjs`: Athenian and Macedonian dates that somebody wrote down at the time, from Meton's solstice in
  432 BC to the death of Proclus. The day is never more than three away from theirs. The month is the same one, except
  where a leap month had been put elsewhere. Also the Olympic Games, from 776 BC.
* `odd.test.mjs`: the Tamil months against the same Lisp program on 517 days, Mongolian and Tibetan New Years, leap
  months, and skipped days against Svante Janson's tables, Mars against NASA's worked example, and the rest against
  almanacs, inscriptions, and the statutes of the Collège de 'Pataphysique.
* `feasts.test.mjs`: published feast days, and invariants such as months joining up without gaps.
* `page.test.mjs`: that every calendar has everything the page asks of it, and that week, vote, and birthdays add up.

## Adding a calendar

Export an object with the four members above from a file in `cal/` and add it to `ORDER` in `cal/index.js`. Describe it
in `data/about.js`, give it an emblem in `data/emblems.js`, a lane in `data/lineage.js`, a week in `data/week.js` if it
has one, a place in `ROUND` in `view/ask.js`, and a tile in `WALL` in `view/sections.js`; `WIDE` and `TALL` in the same
file keep the mosaic from fraying at the bottom. If it has a script of its own, subset a font into `fonts/native/`.
`page.test.mjs` complains about whatever was forgotten. Fonts are cached for a year, so a font that changes needs a new
file name.

## Whose work this is

The arithmetic follows Edward Reingold and Nachum Dershowitz, *Calendrical Calculations*. The planets come from Don
Cross's Astronomy Engine, the third dimension from three.js, the letters from Ysabeau and Noto. The sources for the
stories stand under each of them on the page.

## License

[Apache License 2.0](LICENSE) for what was made here. Libraries, fonts, and pictures keep the terms they came with, and
those are listed in [public/vendor/LICENSES.txt](public/vendor/LICENSES.txt).
