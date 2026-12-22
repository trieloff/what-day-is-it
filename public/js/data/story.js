// The guided explanation.

import { ORDER } from '../cal/index.js';
import { ABOUT } from './about.js';
import { dayFor } from './week.js';
import { words, upper } from '../ui.js';

const ALL = words(ORDER.length).replace('-', '\u2011'); // no break at the hyphen
const following = (...kinds) => ORDER.map((c) => c.id).filter((id) => kinds.includes(ABOUT[id].follows));

/** Each step sets the dial: which rings are lit, how fast time runs, what to look at. */
export const STORY = [
  {
    id: 'ask',
    title: 'What day is\u00a0it?',
    text: `It depends on whom you ask. Here are ${ALL} calendars, every one of them certain.`,
    show: 'all', speed: 0, focus: 'gregorian',
  },
  {
    id: 'dial',
    title: `One day, ${ALL} rings`,
    text: 'Every ring is a calendar, and all of them describe the same day. The Earth is the hand. As it goes round the Sun, it crosses the month each calendar believes in. A ring swells where the hand meets it if somebody is using that calendar at the time. The thin ones are resting.',
    hint: 'Drag the Earth to move through time.',
    show: 'all', speed: 0, focus: 'gregorian',
  },
  {
    id: 'sun',
    title: 'Gold keeps the Sun',
    text: 'In a solar calendar the rings stand still. One lap is one year, so January always lies in the same stretch of the orbit and harvest feasts meet a harvest. Twelve months were never necessary, by the way. Kodak had thirteen, and the Icelanders count weeks.',
    show: ['egyptian', 'coptic', 'french', 'persian', 'tamil', 'julian', 'gregorian', 'cherokee', 'fixed', 'pataphysical', 'iso', 'icelandic'], speed: 30, focus: 'gregorian',
  },
  {
    id: 'quarter',
    title: 'The quarter day',
    text: 'A lap takes 365.2422 days, and calendars can only count whole ones. Egypt and Armenia left the quarter out, and at forty years a second you can see their rings slide round. The Julian leap day overdoes it by eleven minutes a year, the Gregorian one by half a minute.',
    show: ['egyptian', 'armenian', 'julian', 'gregorian'], speed: 14610, focus: 'egyptian',
  },
  {
    id: 'moon',
    title: 'Silver keeps the Moon',
    text: 'Twelve Moons take 354 days, eleven fewer than the year. The Islamic calendar accepts this as it is. Its ring turns against the seasons and comes round once in about thirty-three years, so Ramadan visits every kind of weather.',
    show: ['islamic', 'gregorian'], speed: 1096, focus: 'islamic',
  },
  {
    id: 'both',
    title: 'Gold and silver try to keep both',
    text: `${upper(words(following('both').length))} calendars want months from the Moon and years from the Sun. They run behind for two or three years, then insert a whole extra month and jump ahead. Nineteen years hold 235 Moons almost exactly. Babylon worked by it, <span class="sc">Meton</span> of Athens got the credit, and everyone else eventually heard about it.`,
    show: following('both'), speed: 365, focus: 'hebrew',
  },
  {
    id: 'count',
    title: 'Green keeps neither',
    text: 'Some calendars count and do not look up. The market days of Rome, the weeks of Bali, the Akan forty-two, the Maya 260, and the Julian day would run just the same under permanent cloud. They have also never needed a correction.',
    show: following('count'), speed: 60, focus: 'maya',
  },
  {
    id: 'week',
    title: 'One day in seven belongs to Mars',
    text: 'Here is every Tuesday of the year, on every ring that names the day for Mars. The beads line up from Stockholm to Bali, because all of them were handed the same week and nobody has dropped a day since. Three rings are out of step. Kodak, the ’Pataphysicians, and Mars itself keep weeks of their own.',
    show: ORDER.map((c) => c.id).filter((id) => dayFor(id, 'mars')), body: 'mars', speed: 0, focus: 'balinese',
    link: ['#week', 'Why Tuesday?'],
  },
  {
    id: 'reform',
    title: 'The improvers',
    text: 'Now and then somebody designs a better calendar, and one can tell from what is missing whom it was meant to annoy. The Republic took out the saints, Kodak the unequal months, the Soviets Sunday, ISO the months altogether, and Usenet took out October.',
    show: ['french', 'swedish', 'fixed', 'pataphysical', 'soviet', 'iso', 'september'], speed: 0, focus: 'fixed',
    link: ['#oddities', 'What came of it'],
  },
  {
    id: 'greeks',
    title: 'By way of the Greeks',
    text: 'Three of these rings have the same seams, give or take a day, because Athens, Macedon, and Babylon all waited for the crescent. When Alexander’s successors settled in Babylon, they kept its months and only changed the names. What they learned there traveled on in both directions. Rome says it had its leap month from the Greeks, and India took the zodiac from them, with the names still on it.',
    show: ['attic', 'macedonian', 'babylonian', 'roman', 'hindu'], speed: 0, focus: 'macedonian',
    link: ['#oddities', 'The evidence'],
  },
  {
    id: 'kin',
    title: 'Relatives share their seams',
    text: 'Look where the months change. Coptic and Ethiopian change together, to the day, all the way round. So do Chinese, Korean, and Japanese, except when a new Moon falls near midnight. Where the seams line up, somebody copied.',
    show: ['coptic', 'ethiopian', 'tibetan', 'mongolian', 'chinese', 'korean', 'japanese'], speed: 0, focus: 'coptic',
    link: ['#family', 'See the family'],
  },
];
