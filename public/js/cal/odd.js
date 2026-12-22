// The reformers, the rebels, and one planet: Swedish, Eastman Kodak, Soviet,
// ’Pataphysical, Cherokee, Eternal September, the eight-day week, and Mars.
//
// Same shape as every other calendar: fields, seg, show, feasts.

import {
  mod, div, weekday, memo, adbc,
  gregorianToJdn, jdnToGregorian, gregorianLeap, julianToJdn, jdnToJulian,
} from './math.js';
import { on, rule, group } from './solar.js';
import { newMoonBefore, newMoonAfter } from '../astro.js';

const MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
/** A feast that happened, or happens, on exactly one day. */
const once = (jdn, name, note, rank = 1) => rule(name, note, rank, (s) => (jdn >= s.start && jdn < s.end ? jdn : null));

/** The Gregorian month that holds a day, for calendars that borrow it whole. */
function gregMonth(jdn) {
  const { y, m } = jdnToGregorian(jdn);
  return { y, m, start: gregorianToJdn(y, m, 1), end: m === 12 ? gregorianToJdn(y + 1, 1, 1) : gregorianToJdn(y, m + 1, 1) };
}

// --------------------------------------------------------------- Swedish

const SWE_OUT = julianToJdn(1700, 2, 29); // Sweden called this day 1 March
const SWE_LONG = julianToJdn(1712, 2, 29); // … and this one 30 February
const SWE_NEW = gregorianToJdn(1753, 3, 1); // the day after 17 February
const SWE = ['januari', 'februari', 'mars', 'april', 'maj', 'juni', 'juli', 'augusti', 'september', 'oktober', 'november', 'december'];

const swedishFields = (jdn) => {
  if (jdn >= SWE_NEW) return jdnToGregorian(jdn);
  if (jdn === SWE_LONG) return { y: 1712, m: 2, d: 30 };
  if (jdn >= SWE_OUT && jdn < SWE_LONG) return jdnToJulian(jdn + 1);
  return jdnToJulian(jdn);
};
const sweKey = (jdn) => { const f = swedishFields(jdn); return f.y * 12 + f.m - 1; };
const sweSeg = memo((start) => {
  const { y, m } = swedishFields(start);
  let end = start + 17;
  while (sweKey(end) === y * 12 + m - 1) end += 1;
  return { start, end, y, m, name: SWE[m - 1], short: SWE[m - 1].slice(0, 3), first: m === 1, year: adbc(y) };
});
export const swedish = {
  id: 'swedish',
  name: 'Swedish',
  fields: swedishFields,
  seg: (jdn) => sweSeg(jdn - swedishFields(jdn).d + 1),
  show(jdn) {
    const { y, m, d } = swedishFields(jdn);
    const style = jdn >= SWE_NEW ? 'New style, since 1 March 1753' : jdn >= SWE_OUT && jdn <= SWE_LONG ? 'Swedish style: a day ahead of the Russians, ten behind the French' : 'Old style, in step with the Julian';
    return { main: `${d} ${SWE[m - 1]} ${y > 0 ? y : adbc(y)}`, sub: [style] };
  },
  feasts: [
    on(1, 13, 'Tjugondag Knut', 'The twentieth day of Christmas. The tree is plundered of its sweets and thrown out of the window.', 2),
    on(12, 13, 'Lucia', 'Candles in the hair at breakfast. In the Julian Middle Ages this was the longest night of the year, and the date has not heard that it moved.', 1),
    once(SWE_OUT, 'The leap day goes missing', 'Sweden drops 29 February 1700, the first of eleven leap days it means to skip on the way to the Gregorian calendar.'),
    once(SWE_LONG, '30 February', 'The only one there has ever been. It put the lost day back.'),
    once(SWE_NEW, 'Eleven days at once', 'The day after 17 February 1753 is 1 March. The gradual method is not mentioned again.'),
  ],
};

// --------------------------------------------- Eastman Kodak (the Fixed)

const FIX = ['January', 'February', 'March', 'April', 'May', 'June', 'Sol', 'July', 'August', 'September', 'October', 'November', 'December'];
const FIXDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const fixedFields = (jdn) => {
  const { y } = jdnToGregorian(jdn);
  let n = jdn - gregorianToJdn(y, 1, 1);
  if (gregorianLeap(y)) {
    if (n === 168) return { y, m: 6, d: 29, extra: 'Leap Day' };
    if (n > 168) n -= 1;
  }
  if (n === 364) return { y, m: 13, d: 29, extra: 'Year Day' };
  return { y, m: div(n, 28) + 1, d: mod(n, 28) + 1, extra: null };
};
const fixedStart = (y, m) => gregorianToJdn(y, 1, 1) + 28 * (m - 1) + (m > 6 && gregorianLeap(y) ? 1 : 0);
const fixedSeg = memo((k) => {
  const y = div(k, 13);
  const m = mod(k, 13) + 1;
  return {
    start: fixedStart(y, m), end: m === 13 ? gregorianToJdn(y + 1, 1, 1) : fixedStart(y, m + 1), y, m, name: FIX[m - 1], short: FIX[m - 1].slice(0, 3), first: m === 1, year: adbc(y),
  };
});
export const fixed = {
  id: 'fixed',
  name: 'Eastman Kodak',
  fields: fixedFields,
  seg(jdn) { const f = fixedFields(jdn); return fixedSeg(13 * f.y + f.m - 1); },
  show(jdn) {
    const { y, m, d, extra } = fixedFields(jdn);
    const theirs = extra ? null : FIXDAY[mod(d - 1, 7)];
    return {
      main: extra ? `${extra}, ${adbc(y).replace('AD ', '')}` : `${theirs}, ${d} ${FIX[m - 1]} ${adbc(y).replace('AD ', '')}`,
      brief: extra ? `${extra}, ${adbc(y).replace('AD ', '')}` : `${theirs.slice(0, 3)}, ${d} ${FIX[m - 1]} ${adbc(y).replace('AD ', '')}`,
      sub: extra ? ['In no week and no month'] : [`Period ${m} of 13. ${theirs === DAY[weekday(jdn)] ? 'For once the weekday agrees with everybody else’s' : `Elsewhere it is ${DAY[weekday(jdn)]}`}`],
    };
  },
  feasts: [
    on(1, 1, 'Period 1', 'New Year is a Sunday. So is every other first of the month.', 2),
    rule('Leap Day', 'The day after Saturday, 28 June, and the day before Sunday, 1 Sol. It is neither.', 1, (s) => (s.m === 6 && gregorianLeap(s.y) ? s.start + 28 : null)),
    on(7, 1, '1 Sol', 'The month between June and July, named for the solstice inside it.', 1),
    rule('Friday the thirteenth', 'There is one in every month. George Eastman is not known to have minded.', 3, (s) => s.start + 12),
    rule('Year Day', 'The 365th day, outside every week and every month, so that next year can be this year again.', 1, (s) => (s.m === 13 ? s.end - 1 : null)),
  ],
};

// ---------------------------------------------------------------- Soviet

const RU = ['ЯНВАРЯ', 'ФЕВРАЛЯ', 'МАРТА', 'АПРЕЛЯ', 'МАЯ', 'ИЮНЯ', 'ИЮЛЯ', 'АВГУСТА', 'СЕНТЯБРЯ', 'ОКТЯБРЯ', 'НОЯБРЯ', 'ДЕКАБРЯ'];
const RU_N = ['ПЕРВЫЙ', 'ВТОРОЙ', 'ТРЕТИЙ', 'ЧЕТВЁРТЫЙ', 'ПЯТЫЙ', 'ШЕСТОЙ'];
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
export const FIVE = ['yellow', 'pink', 'red', 'purple', 'green'];
const redDays = (y) => [[1, 22], [5, 1], [5, 2], [11, 7], [11, 8]].map(([m, d]) => gregorianToJdn(y, m, d));
const leapsBefore = (y) => div(y - 1, 4) - div(y - 1, 100) + div(y - 1, 400);
/** Color of the continuous five-day week: the five holidays stand outside the count. */
function fiveDay(jdn) {
  const { y } = jdnToGregorian(jdn);
  const red = redDays(y);
  if (red.includes(jdn)) return null;
  const worked = jdn - gregorianToJdn(y, 1, 1) - red.filter((r) => r < jdn).length;
  return mod(leapsBefore(y) - leapsBefore(1929) + worked, 5);
}
const sovietFields = (jdn) => {
  const { y, m, d } = jdnToGregorian(jdn);
  const week = Math.min(5, div(d - 1, 6) + 1);
  return { y, m, d, week, day: d - 6 * (week - 1), five: fiveDay(jdn), red: redDays(y).includes(jdn) };
};
export const soviet = {
  id: 'soviet',
  name: 'Soviet',
  fields: sovietFields,
  seg(jdn) {
    const f = sovietFields(jdn);
    const g = gregMonth(jdn);
    const start = g.start + 6 * (f.week - 1);
    return {
      start, end: f.week === 5 ? g.end : start + 6, y: f.y, m: 5 * (f.m - 1) + f.week, name: `${MONTH[f.m - 1]}, week ${f.week}`, short: `${6 * f.week}.${f.m}`, first: f.m === 1 && f.week === 1, year: adbc(f.y),
    };
  },
  show(jdn) {
    const f = sovietFields(jdn);
    const nth = f.day <= 6 ? `${NTH[f.day - 1]} day of the six-day week` : 'a day in no week';
    const rest = f.red ? 'A day of rest' : f.day === 6 ? 'Everybody’s day off' : f.m === 3 && f.d === 1 ? 'A day off, in place of the one February was too short for' : 'A working day';
    return {
      main: `${f.d} ${MONTH[f.m - 1]}, ${nth}`,
      brief: `${f.d} ${MONTH[f.m - 1].slice(0, 3)}, day ${f.day <= 6 ? `${f.day} of 6` : '31'}`,
      sub: [`${rest}. In the five-day week before 1931: ${f.five === null ? 'a holiday, outside the count' : FIVE[f.five]}`],
      native: `${f.d} ${RU[f.m - 1]}${f.day <= 6 ? ` ${RU_N[f.day - 1]} ДЕНЬ ШЕСТИДНЕВКИ` : ''}`,
    };
  },
  feasts: [
    rule('Day of 9 January and of Lenin', 'Bloody Sunday, 1905, and the death of Lenin, on one day of rest. The ninth is Julian and the day off is Gregorian.', 2, (s) => dayIn(s, 1, 22)),
    rule('Day of the International', 'Two days off. In the five-day week they were not counted, and the colors waited.', 1, (s) => dayIn(s, 5, 1)),
    rule('The October Revolution', 'Kept in November, because the calendar was reformed as well.', 1, (s) => dayIn(s, 11, 7)),
    rule('The day February owed', 'February has no thirtieth to rest on, so everybody rested on 1 March.', 3, (s) => dayIn(s, 3, 1)),
    once(gregorianToJdn(1929, 10, 1), 'The five-day week begins', 'Every worker is given a color, and rests when it comes up. Machines never rest. Neither do families, together.'),
    once(gregorianToJdn(1940, 6, 27), 'Sunday returns', 'By a decree of the day before. In Russian the word is still «Resurrection.»'),
  ],
};
function dayIn(s, m, d) {
  const j = gregorianToJdn(s.y, m, d);
  return j >= s.start && j < s.end ? j : null;
}

// --------------------------------------------------------- ’Pataphysical

const PATA = ['Absolu', 'Haha', 'As', 'Sable', 'Décervelage', 'Gueules', 'Pédale', 'Clinamen', 'Palotin', 'Merdre', 'Gidouille', 'Tatane', 'Phalle'];
export const PATA_EN = ['the Absolute', 'Ha Ha', 'the Skiff', 'Sand, or heraldic black', 'Debraining', 'heraldic red, or the Gob', 'the Pedal', 'the Swerve', 'Ubu’s henchmen', 'a word with one letter too many', 'the Spiral', 'the Shoe', 'the Phallus'];
const DIMANCHE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const pataStart = (y, m) => {
  const gy = y + 1872;
  return gregorianToJdn(gy, 9, 8) + 28 * (m - 1) + (m > 6 && gregorianLeap(gy + 1) ? 1 : 0) + (m > 11 ? 1 : 0);
};
const pataFields = (jdn) => {
  const g = jdnToGregorian(jdn);
  const y = g.y - 1872 - (jdn < gregorianToJdn(g.y, 9, 8) ? 1 : 0);
  let m = 13;
  while (pataStart(y, m) > jdn) m -= 1;
  return { y, m, d: jdn - pataStart(y, m) + 1 };
};
const pataSeg = memo((k) => {
  const y = div(k, 13);
  const m = mod(k, 13) + 1;
  return { start: pataStart(y, m), end: m === 13 ? pataStart(y + 1, 1) : pataStart(y, m + 1), y, m, name: PATA[m - 1], short: PATA[m - 1].slice(0, 4), first: m === 1, year: y > 0 ? `${y} E.P.` : `${1 - y} before Jarry` };
});
export const pataphysical = {
  id: 'pataphysical',
  name: '’Pataphysical',
  fields: pataFields,
  seg(jdn) { const f = pataFields(jdn); return pataSeg(13 * f.y + f.m - 1); },
  show(jdn) {
    const { y, m, d } = pataFields(jdn);
    const era = y > 0 ? `${y} E.P.` : `${1 - y} before Jarry`;
    return { main: `${DIMANCHE[mod(d - 1, 7)]} ${d} ${PATA[m - 1]} ${era}`, brief: `${d} ${PATA[m - 1]} ${era}`, sub: [`The month of ${PATA_EN[m - 1]}`] };
  },
  feasts: [
    on(1, 1, 'Jarry is born', 'The year opens on 8 September, birthday of the author of <i>Ubu roi,</i> and the count opens with him in 1873.', 1),
    on(2, 27, 'Occultation of Alfred Jarry', 'He died on All Saints’ Day, 1907. The College prefers to say that he has been eclipsed.', 1),
    on(4, 14, 'Don Quixote, champion of the world', 'Every day has its saint. This is one of the more respectable ones.', 2),
    on(6, 13, 'Friday the thirteenth', 'Every thirteenth of every month is a Friday. The College would not have it otherwise.', 3),
    on(11, 29, '29 Gidouille', 'Every month has a twenty-ninth, and they are imaginary. This one is not.', 1),
  ],
};

// -------------------------------------------------------------- Cherokee

const CHR = ['Unolvtani', 'Kagali', 'Anayilisv', 'Guwoni', 'Anasgvti', 'Dehaluyi', 'Guyequoni', 'Galoni', 'Dulisdi', 'Duninodi', 'Nvdadequa', 'Vsgiyi'];
const CHR_N = ['ᎤᏃᎸᏔᏂ', 'ᎧᎦᎵ', 'ᎠᎾᏱᎵᏒ', 'ᎫᏬᏂ', 'ᎠᎾᏍᎬᏘ', 'ᏕᎭᎷᏱ', 'ᎫᏰᏉᏂ', 'ᎦᎶᏂ', 'ᏚᎵᏍᏗ', 'ᏚᏂᏃᏗ', 'ᏅᏓᏕᏆ', 'ᎥᏍᎩᏱ'];
/** Days since the new Moon, the first one being 1. */
const moonDay = memo((jdn) => jdn - Math.floor(newMoonBefore(jdn + 0.5) + 0.5) + 1);
export const cherokee = {
  id: 'cherokee',
  name: 'Cherokee',
  fields: jdnToGregorian,
  seg(jdn) {
    const g = gregMonth(jdn);
    return { ...g, name: CHR[g.m - 1], short: CHR[g.m - 1].slice(0, 4), first: g.m === 1, year: adbc(g.y) };
  },
  show(jdn) {
    const { y, m, d } = jdnToGregorian(jdn);
    const a = Math.max(1, moonDay(jdn));
    return {
      main: `${d} ${CHR[m - 1]}${y > 0 ? ` ${y}` : `, ${adbc(y)}`}`,
      native: `${CHR_N[m - 1]} ${d}`,
      sub: [a <= 28 ? `On the turtle’s shell: scute ${a} of the 28 round the rim` : 'The turtle has run out of scutes, and the Moon has not run out of days'],
    };
  },
  feasts: [
    on(6, 21, 'Green Corn', 'The ceremony of Dehaluyi, when the first corn is ripe. Old fires are put out and one new one is lit; the day itself was never fixed.', 1),
    on(9, 6, 'Constitution Day', 'Signed at Tahlequah on 6 September 1839, at the far end of the Trail of Tears.', 2),
    rule('Great New Moon', 'The first new Moon of Duninodi. The world was made in autumn, when the fruit was ripe, and so the year began then.', 1, (s) => {
      if (s.m !== 10) return null;
      const first = Math.floor(newMoonAfter(s.start - 0.5) + 0.5);
      return first < s.end ? first : null;
    }),
  ],
};

// ----------------------------------------------------- Eternal September

const SEPT0 = gregorianToJdn(1993, 8, 31);
const FOREVER = 4000000;
const septSeg = {
  start: SEPT0 + 1, end: FOREVER, y: 1993, m: 9, name: 'September', short: 'Sept', first: false, year: 'AD 1993',
};
export const september = {
  id: 'september',
  name: 'Eternal September',
  fields: (jdn) => (jdn > SEPT0 ? { y: 1993, m: 9, d: jdn - SEPT0 } : jdnToGregorian(jdn)),
  seg(jdn) {
    if (jdn > SEPT0) return septSeg;
    const g = gregMonth(jdn);
    return { ...g, name: MONTH[g.m - 1], short: MONTH[g.m - 1].slice(0, 3), first: g.m === 1, year: adbc(g.y) };
  },
  show(jdn) {
    const { y, m, d } = this.fields(jdn);
    if (jdn <= SEPT0) return { main: `${d} ${MONTH[m - 1]} ${adbc(y).replace('AD ', '')}`, sub: ['Before the month that does not end'] };
    return {
      main: `September ${group(d)}, 1993`,
      native: `${DAY[weekday(jdn)].slice(0, 3)} Sep ${d} 1993`,
      sub: [`Day ${group(d)} of thirty`],
    };
  },
  feasts: [
    once(SEPT0 + 1, 'The last first of the month', 'Every September new students found the Internet, and by October they had learned its manners. In 1993 everybody else began to arrive.'),
  ],
  /** A feast is looked up once a month, which is no use in a month without end. */
  between(from, to) {
    const out = [];
    for (let n = Math.max(1000, Math.ceil((from - SEPT0) / 1000) * 1000); SEPT0 + n < to; n += 1000) out.push({ day: SEPT0 + n, name: `September ${group(n)}`, note: 'Another thousand days, and still no October.', rank: 2 });
    return out;
  },
};

// ------------------------------------------------------- Eight-day week

/** Written on a wall in Pompeii: market at Cumae on 6 February AD 60, at Pompeii on the 9th. */
export const POMPEII = julianToJdn(60, 2, 9);
const BURMA = [ // Monday first; Wednesday turns into Rāhu at noon
  ['Taninla', 'တနင်္လာ', 'tiger', 'the Moon', 'ကျား'], ['Inga', 'အင်္ဂါ', 'lion', 'Mars', 'ခြင်္သေ့'],
  ['Boddahu', 'ဗုဒ္ဓဟူး', 'elephant with tusks', 'Mercury', 'ဆင်'], ['Kyathabade', 'ကြာသပတေး', 'rat', 'Jupiter', 'ကြွက်'],
  ['Thaukkya', 'သောကြာ', 'guinea pig', 'Venus', 'ပူး'], ['Sanay', 'စနေ', 'nāga', 'Saturn', 'နဂါး'],
  ['Taninganwe', 'တနင်္ဂနွေ', 'garuḍa', 'the Sun', 'ဂဠုန်'],
];
export const burmese = (jdn) => BURMA[weekday(jdn)];
const nundinal = (jdn) => {
  const { y } = jdnToJulian(jdn);
  const wait = mod(POMPEII - jdn, 8);
  return { letter: mod(jdn - julianToJdn(y, 1, 1), 8), wait, y };
};
export const eightday = {
  id: 'eightday',
  name: 'Eight-day week',
  fields: nundinal,
  seg(jdn) {
    const start = jdn - mod(jdn - POMPEII, 8);
    const { y } = jdnToJulian(start);
    return { start, end: start + 8, m: div(start - julianToJdn(y, 1, 1), 8) + 1, y, name: 'nundinum', short: 'VIII', first: false, year: '' };
  },
  show(jdn) {
    const { letter, wait } = nundinal(jdn);
    const [name, native, beast, planet, beastN] = burmese(jdn);
    return {
      main: wait === 0 ? `${'ABCDEFGH'[letter]}, market day at Pompeii` : `${'ABCDEFGH'[letter]}, ${wait} ${wait === 1 ? 'day' : 'days'} to market at Pompeii`,
      brief: wait === 0 ? `${'ABCDEFGH'[letter]}, market day` : `${'ABCDEFGH'[letter]}, market in ${wait} ${wait === 1 ? 'day' : 'days'}`,
      native: `${native} · ${beastN}`,
      sub: [`In Burma: ${name}, day of ${planet} and the ${beast}${weekday(jdn) === 2 ? ', until noon. The afternoon is Rāhu’s, and his elephant has no tusks' : ''}`],
    };
  },
  feasts: [
    rule('Market day', 'Farmers came to town, schools closed, and one did not cut one’s nails aloud. The Romans counted both ends, so they called the eighth day the ninth: <i>nundinae.</i>', 3, (s) => s.start),
    rule('Market on New Year’s Day', 'An ill omen. In 40 BC the priests slipped an extra day into the calendar to prevent it, and took it out again later.', 1, (s) => {
      const j = jdnToJulian(s.start);
      return j.m === 1 && j.d === 1 ? s.start : null;
    }),
    once(julianToJdn(321, 3, 7), 'The day of the Sun', 'Constantine makes Sunday a day of rest. Judges must close; farmers may carry on. Rome now has a week of seven days, and no room for one of eight.'),
  ],
};

// ------------------------------------------------------------------ Mars

const SOL = 1.0274912517; // days
/** Mars Sol Date at Airy, from a Julian date (Allison and McEwen, 2000). */
export const marsSolDate = (jd) => (jd - 2451549.5) / SOL + 44796.0 - 0.0009626;
export const jdOfSolDate = (msd) => (msd - 44796.0 + 0.0009626) * SOL + 2451549.5;
const DARIAN0 = 94129; // sols between 1 Sagittarius 0 and the zero of the sol date
const DARIAN = ['Sagittarius', 'Dhanus', 'Capricornus', 'Makara', 'Aquarius', 'Kumbha', 'Pisces', 'Mina', 'Aries', 'Mesha', 'Taurus', 'Rishabha',
  'Gemini', 'Mithuna', 'Cancer', 'Karka', 'Leo', 'Simha', 'Virgo', 'Kanya', 'Libra', 'Tula', 'Scorpius', 'Vrishika'];
export const SOLS = ['Sol Solis', 'Sol Lunae', 'Sol Martis', 'Sol Mercurii', 'Sol Jovis', 'Sol Veneris', 'Sol Saturni'];
const darianLeaps = (y) => Math.floor(y / 2) + Math.ceil(y / 10) - Math.ceil(y / 100) + Math.ceil(y / 1000);
const darianStart = (y) => 668 * y + darianLeaps(y); // sol number of 1 Sagittarius
const darianMonth = (y, m) => darianStart(y) + 28 * (m - 1) - div(m - 1, 6);
/** Darian date of a whole number of sols since 1 Sagittarius 0. */
export function darianFromSol(n) {
  let y = Math.floor(n / 668.591);
  while (darianStart(y + 1) <= n) y += 1;
  while (darianStart(y) > n) y -= 1;
  let m = 24;
  while (darianMonth(y, m) > n) m -= 1;
  return { y, m, d: n - darianMonth(y, m) + 1 };
}
/** A terrestrial day is given the sol that is under way at its noon, Universal Time. */
const darianSol = (jdn) => Math.floor(marsSolDate(jdn)) + DARIAN0;
const dayOfSol = (n) => Math.ceil(jdOfSolDate(n - DARIAN0));
const darianSeg = memo((k) => {
  const y = div(k, 24);
  const m = mod(k, 24) + 1;
  return {
    start: dayOfSol(darianMonth(y, m)), end: dayOfSol(m === 24 ? darianStart(y + 1) : darianMonth(y, m + 1)), y, m, name: DARIAN[m - 1], short: DARIAN[m - 1].slice(0, 3), first: m === 1, year: `${y}`,
  };
});
const DEG = Math.PI / 180;
/** Where Mars is in its year: the areocentric longitude of the Sun, in degrees. */
export function marsSeason(jd) {
  const t = jd - 2451545;
  const m = (19.3871 + 0.52402073 * t) * DEG;
  const centre = (10.691 + 3e-7 * t) * Math.sin(m) + 0.623 * Math.sin(2 * m) + 0.05 * Math.sin(3 * m) + 0.005 * Math.sin(4 * m);
  return mod(270.3871 + 0.524038496 * t + centre, 360);
}
const marsFeast = (m, d, name, note, rank = 2) => rule(name, note, rank, (s) => {
  if (s.m !== m) return null;
  const j = dayOfSol(darianMonth(s.y, m) + d - 1);
  return j < s.end ? j : null;
});
const SEASON = ['spring', 'summer', 'autumn', 'winter'];
export const mars = {
  id: 'mars',
  name: 'Martian',
  fields: (jdn) => darianFromSol(darianSol(jdn)),
  seg(jdn) { const f = this.fields(jdn); return darianSeg(24 * f.y + f.m - 1); },
  show(jdn) {
    const { y, m, d } = this.fields(jdn);
    const ls = marsSeason(jdn);
    const landed = Math.floor(marsSolDate(jdn)) - 52304;
    const date = `${d} ${DARIAN[m - 1]} ${y < 0 ? `−${-y}` : y}`;
    return {
      main: `${SOLS[mod(d - 1, 7)]}, ${date}`,
      brief: date,
      sub: [`Northern ${SEASON[div(ls, 90)]} on Mars, ${Math.round(ls)}° into its year${landed >= 0 ? `, and sol ${group(landed)} since Perseverance landed` : ''}`],
    };
  },
  feasts: [
    marsFeast(1, 1, 'Martian New Year', 'Spring begins in the north of Mars. The next one is 687 days away, so nobody need hurry home.', 1),
    marsFeast(1, 13, 'Perseverance landed', '13 Sagittarius 219, or 18 February 2021.', 2),
    marsFeast(8, 14, 'Viking landed', '14 Mina 195, or 20 July 1976. The calendar was first counted from here.', 2),
    marsFeast(12, 13, 'Curiosity landed', '13 Rishabha 214, or 6 August 2012.', 3),
    marsFeast(13, 28, 'Dust season', 'About now Mars swings near the Sun, and in some years the whole planet disappears in its own dust.', 2),
    marsFeast(22, 26, 'Spirit landed', '26 Tula 209, or 4 January 2004, for a visit of ninety sols. It stayed 2\u202f208.', 3),
  ],
};
