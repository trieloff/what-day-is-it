// The week, as each calendar has it: whose day it is, and what the day is called.
//
// Seven bodies move against the stars, and most of the world names its days for
// them. Others only count, or have a week of their own, or none at all.

import { mod, weekday } from '../cal/math.js';
import { fixed, pataphysical, mars } from '../cal/odd.js';

/** Whose day it is: Monday the Moon … Sunday the Sun. */
export const RULERS = ['moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'sun'];

const own = (cal) => (jdn) => {
  const f = cal.fields(jdn);
  return f.extra ? null : mod(f.d - 2, 7); // every month begins on a Sunday
};
const NO_SATURN = [1, 1, 1, 1, 1, 0, 1];
const ENGLISH = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const LATIN = ['dies Lunæ', 'dies Martis', 'dies Mercurii', 'dies Iovis', 'dies Veneris', 'dies Saturni', 'dies Solis'];

/**
 * lang    the language the names are in
 * names   Monday to Sunday
 * for     which of the seven are really named for their body (left out: all of them)
 * day     where the week is the calendar's own: day number → 0 … 6, or null for a day in no week
 */
export const WEEK_OF = {
  roman: { lang: 'Latin', names: LATIN },
  julian: { lang: 'Latin', names: LATIN },
  gregorian: { lang: 'English', names: ENGLISH },
  ce: { lang: 'English', names: ENGLISH },
  september: { lang: 'English', names: ENGLISH },
  fixed: { lang: 'English', names: ENGLISH, day: own(fixed) },
  swedish: { lang: 'Swedish', names: ['måndag', 'tisdag', 'onsdag', 'torsdag', 'fredag', 'lördag', 'söndag'], for: NO_SATURN },
  icelandic: { lang: 'Icelandic', names: ['mánudagur', 'þriðjudagur', 'miðvikudagur', 'fimmtudagur', 'föstudagur', 'laugardagur', 'sunnudagur'], for: [1, 0, 0, 0, 0, 0, 1] },
  pataphysical: { lang: 'French', names: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'], for: [1, 1, 1, 1, 1, 0, 0], day: own(pataphysical) },
  hindu: { lang: 'Sanskrit', names: ['Somavāra', 'Maṅgalavāra', 'Budhavāra', 'Guruvāra', 'Śukravāra', 'Śanivāra', 'Ravivāra'] },
  tamil: { lang: 'Tamil', names: ['Tiṅkaḷ', 'Cevvāy', 'Putaṉ', 'Viyāḻaṉ', 'Veḷḷi', 'Caṉi', 'Ñāyiṟu'] },
  bengali: { lang: 'Bengali', names: ['Shombar', 'Mongolbar', 'Budhbar', 'Brihoshpotibar', 'Shukrobar', 'Shonibar', 'Robibar'] },
  tibetan: { lang: 'Tibetan', names: ['gzaʼ zla ba', 'gzaʼ mig dmar', 'gzaʼ lhag pa', 'gzaʼ phur bu', 'gzaʼ pa sangs', 'gzaʼ spen pa', 'gzaʼ nyi ma'] },
  mongolian: { lang: 'Mongolian', names: ['Davaa', 'Myagmar', 'Lkhagva', 'Pürev', 'Baasan', 'Byamba', 'Nyam'] },
  balinese: { lang: 'Balinese', names: ['Soma', 'Anggara', 'Buda', 'Wraspati', 'Sukra', 'Saniscara', 'Redite'] },
  eightday: { lang: 'Burmese', names: ['Taninla', 'Inga', 'Boddahu', 'Kyathabade', 'Thaukkya', 'Sanay', 'Taninganwe'] },
  korean: { lang: 'Korean', names: ['woryoil', 'hwayoil', 'suyoil', 'mogyoil', 'geumyoil', 'toyoil', 'iryoil'] },
  japanese: { lang: 'Japanese', names: ['getsuyōbi', 'kayōbi', 'suiyōbi', 'mokuyōbi', 'kin’yōbi', 'doyōbi', 'nichiyōbi'] },
  mars: { lang: 'Latin', names: ['Sol Lunæ', 'Sol Martis', 'Sol Mercurii', 'Sol Jovis', 'Sol Veneris', 'Sol Saturni', 'Sol Solis'], day: own(mars) },
};

/** What a calendar calls the day of a body, or null if it names no day for it. */
export function dayFor(id, body) {
  const w = WEEK_OF[id];
  const i = RULERS.indexOf(body);
  return w && i >= 0 && (!w.for || w.for[i]) ? w.names[i] : null;
}
/** Is this the day of the body in that calendar? Kodak, the ’Pataphysicians, and Mars keep weeks of their own. */
export function rules(id, body, jdn) {
  const w = WEEK_OF[id];
  const i = RULERS.indexOf(body);
  return (w.day ? w.day(jdn) : weekday(jdn)) === i;
}
export const ownWeek = (id) => !!WEEK_OF[id]?.day;

/** The planets and their days, for the section on the week. Monday to Sunday, like the ISO week. */
export const PLANETS = [
  { id: 'moon', name: 'Moon', metal: 'silver' },
  { id: 'mars', name: 'Mars', metal: 'iron' },
  { id: 'mercury', name: 'Mercury', metal: 'quicksilver' },
  { id: 'jupiter', name: 'Jupiter', metal: 'tin' },
  { id: 'venus', name: 'Venus', metal: 'copper' },
  { id: 'saturn', name: 'Saturn', metal: 'lead' },
  { id: 'sun', name: 'Sun', metal: 'gold' },
];
/** Slowest to fastest, as the sky was thought to be stacked. */
export const BY_SPEED = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];

/** Those who number the days instead, Monday to Sunday. */
export const COUNTED = [
  ['Hebrew', ['second', 'third', 'fourth', 'fifth', 'sixth', 'Sabbath', 'first'], ['hebrew']],
  ['Arabic', ['second', 'third', 'fourth', 'fifth', 'gathering', 'Sabbath', 'first'], ['islamic']],
  ['Persian', ['two-Sabbath', 'three-Sabbath', 'four-Sabbath', 'five-Sabbath', 'gathering', 'Sabbath', 'one-Sabbath'], ['persian']],
  ['Icelandic', ['Moon’s', 'third', 'midweek', 'fifth', 'fast', 'washing', 'Sun’s'], ['icelandic']],
  ['Chinese', ['one', 'two', 'three', 'four', 'five', 'six', 'day'], ['chinese']],
  ['Mongolian, in speech', ['first', 'second', 'third', 'fourth', 'fifth', 'half good', 'full good'], ['mongolian']],
];
