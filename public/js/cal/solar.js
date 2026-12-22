// Calendars that keep the Sun (or a fixed count standing in for it).
//
// Every calendar exports the same small shape:
//   fields(jdn)  raw numbers, for tests and cross-checks
//   seg(jdn)     the month, week or block that contains the day:
//                { start, end, m, y, name, short, first, leap, stub }
//   show(jdn)    { main, sub, native } ready to print
//   feasts       [{ name, note, rank, at(seg) → jdn | null }]

import {
  mod, amod, div, weekday, adbc, cebce, memo,
  gregorianToJdn, jdnToGregorian, gregorianLeap, julianToJdn, jdnToJulian, julianLeap,
} from './math.js';
import { marchEquinox, septemberEquinox, equationOfTime } from '../astro.js';
import * as num from './numerals.js';

const GREG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
  'September', 'October', 'November', 'December'];
const SHORT = (s) => s.slice(0, 3);

/** Feast on a fixed month and day of the calendar's own year. */
export const on = (m, d, name, note, rank = 2) => ({
  name,
  note,
  rank,
  at: (s) => (s.m === m && !s.leap && s.start + d - 1 < s.end ? s.start + d - 1 : null),
});
/** Feast given by any rule that maps a segment to a day. */
export const rule = (name, note, rank, at) => ({ name, note, rank, at });

// ------------------------------------------------------------- Gregorian

export function gregorianEaster(y) {
  const a = mod(y, 19);
  const b = div(y, 100);
  const c = mod(y, 100);
  const h = mod(19 * a + b - div(b, 4) - div(b - div(b + 8, 25) + 1, 3) + 15, 30);
  const l = mod(32 + 2 * mod(b, 4) + 2 * div(c, 4) - h - mod(c, 4), 7);
  const m = div(a + 11 * h + 22 * l, 451);
  const n = h + l - 7 * m + 114;
  return gregorianToJdn(y, div(n, 31), mod(n, 31) + 1);
}

/** Orthodox Easter, by the Julian tables. */
export function julianEaster(y) {
  const d = mod(19 * mod(y, 19) + 15, 30);
  const e = mod(2 * mod(y, 4) + 4 * mod(y, 7) - d + 34, 7);
  const n = d + e + 114;
  return julianToJdn(y, div(n, 31), mod(n, 31) + 1);
}

const gregSeg = memo((k) => {
  const y = div(k, 12);
  const m = mod(k, 12) + 1;
  return {
    start: gregorianToJdn(y, m, 1),
    end: m === 12 ? gregorianToJdn(y + 1, 1, 1) : gregorianToJdn(y, m + 1, 1),
    y, m, name: GREG[m - 1], short: SHORT(GREG[m - 1]), first: m === 1, year: adbc(y),
  };
});

const inMonth = (m, fn) => (s) => {
  if (s.m !== m) return null;
  const d = fn(s);
  return d !== null && d >= s.start && d < s.end ? d : null;
};
const anyMonth = (fn) => (s) => {
  const d = fn(s);
  return d !== null && d >= s.start && d < s.end ? d : null;
};

export const gregorian = {
  id: 'gregorian',
  name: 'Gregorian',
  fields: jdnToGregorian,
  seg(jdn) {
    const g = jdnToGregorian(jdn);
    return gregSeg(12 * g.y + g.m - 1);
  },
  show(jdn) {
    const g = jdnToGregorian(jdn);
    return { main: `${g.d} ${GREG[g.m - 1]}, ${adbc(g.y)}` };
  },
  feasts: [
    on(1, 1, 'New Year’s Day', 'Not always the first of anything: England began its year on 25 March until 1752.', 1),
    rule('Leap day', 'February is the month that gets the spare day because it was once the last month of the Roman year.', 2, inMonth(2, (s) => (gregorianLeap(s.y) ? s.start + 28 : null))),
    rule('Easter Sunday', 'The first Sunday after the first full moon of spring: a solar calendar still consulting the Moon.', 1, anyMonth((s) => gregorianEaster(s.y))),
    on(10, 15, 'Reform day', 'On this date in 1582 the new calendar began. The day before had been 4 October.', 3),
    on(12, 25, 'Christmas', 'Set near the winter solstice of the old Julian calendar.', 1),
  ],
};

export const commonEra = {
  id: 'ce',
  name: 'Common Era',
  fields: jdnToGregorian,
  seg: ((cache) => (jdn) => cache(jdnToGregorian(jdn).y))(memo((y) => ({
    start: gregorianToJdn(y, 1, 1),
    end: gregorianToJdn(y + 1, 1, 1),
    y, m: 1, name: cebce(y), short: String(y > 0 ? y : 1 - y), first: true, year: cebce(y),
  }))),
  show(jdn) {
    const g = jdnToGregorian(jdn);
    return { main: `${g.d} ${GREG[g.m - 1]} ${cebce(g.y)}` };
  },
  feasts: [
    on(1, 1, 'Year number changes', 'Common Era is a way of counting years, not a calendar: it borrows every month from the Gregorian.', 2),
  ],
};

// -------------------------------------------------------------- ISO week

export function isoWeek(jdn) {
  const thursday = jdn - weekday(jdn) + 3;
  const { y } = jdnToGregorian(thursday);
  const w1 = isoYearStart(y);
  return { y, w: div(jdn - w1, 7) + 1, d: weekday(jdn) + 1 };
}
export function isoYearStart(y) {
  const jan4 = gregorianToJdn(y, 1, 4);
  return jan4 - weekday(jan4);
}
const pad = (n, w = 2) => String(n).padStart(w, '0');
const isoY = (y) => (y < 0 ? `−${pad(-y, 4)}` : pad(y, 4));

export const iso = {
  id: 'iso',
  name: 'ISO week date',
  fields: isoWeek,
  seg(jdn) {
    const { y, w } = isoWeek(jdn);
    const start = jdn - weekday(jdn);
    return {
      start, end: start + 7, y, m: w, name: `W${pad(w)}`, short: `W${pad(w)}`, first: w === 1, leap: false, stub: w === 53, year: isoY(y),
    };
  },
  show(jdn) {
    const { y, w, d } = isoWeek(jdn);
    return { main: `${isoY(y)}-W${pad(w)}-${d}` };
  },
  feasts: [
    on(1, 1, 'Week 1', 'The ISO year starts on the Monday of the week that holds the year’s first Thursday.', 1),
    on(53, 1, 'Week 53', 'A leap week, due 71 times in 400 years.', 1),
  ],
};

// ---------------------------------------------------------------- Julian

const julSeg = memo((k) => {
  const y = div(k, 12);
  const m = mod(k, 12) + 1;
  return {
    start: julianToJdn(y, m, 1),
    end: m === 12 ? julianToJdn(y + 1, 1, 1) : julianToJdn(y, m + 1, 1),
    y, m, name: GREG[m - 1], short: SHORT(GREG[m - 1]), first: m === 1, year: adbc(y),
  };
});
const julianSeg = (jdn) => {
  const j = jdnToJulian(jdn);
  return julSeg(12 * j.y + j.m - 1);
};

export const julian = {
  id: 'julian',
  name: 'Julian',
  fields: jdnToJulian,
  seg: julianSeg,
  show(jdn) {
    const j = jdnToJulian(jdn);
    const am = j.y + 5508 + (j.m >= 9 ? 1 : 0);
    return { main: `${j.d} ${GREG[j.m - 1]}, ${adbc(j.y)}`, sub: [`Byzantine year ${am} since Creation`], am };
  },
  feasts: [
    on(1, 1, 'Old New Year', 'Still toasted in Serbia, Russia and Georgia, a fortnight after everyone else has recovered.', 1),
    rule('Orthodox Easter', 'Reckoned with the Julian equinox and a 19-year Moon table that now runs days behind the sky.', 1, anyMonth((s) => julianEaster(s.y))),
    on(9, 1, 'Byzantine New Year', 'Year 1 of this count is 5509 BC, when the world was held to have begun.', 3),
    on(12, 25, 'Orthodox Christmas', 'The same 25 December, on a calendar thirteen days behind. After February 2100 it slips to 8 January.', 1),
  ],
};

// ----------------------------------------------------------------- Roman

const ROMAN_ACC = ['Ianuarias', 'Februarias', 'Martias', 'Apriles', 'Maias', 'Iunias', 'Iulias',
  'Augustas', 'Septembres', 'Octobres', 'Novembres', 'Decembres'];
const ROMAN_ABL = ['Ianuariis', 'Februariis', 'Martiis', 'Aprilibus', 'Maiis', 'Iuniis', 'Iuliis',
  'Augustis', 'Septembribus', 'Octobribus', 'Novembribus', 'Decembribus'];
const ROMAN_NOM = ['Ianuarius', 'Februarius', 'Martius', 'Aprilis', 'Maius', 'Iunius', 'Iulius',
  'Augustus', 'September', 'October', 'November', 'December'];

export const romanIdes = (m) => ([3, 5, 7, 10].includes(m) ? 15 : 13);

/** Roman name of a Julian day: event 1 Kalends, 2 Nones, 3 Ides; inclusive countdown. */
export function romanFields(jdn) {
  const { y, m, d } = jdnToJulian(jdn);
  const ides = romanIdes(m);
  const nones = ides - 8;
  if (d === 1) return { y, m, event: 1, count: 1, bis: false };
  if (d <= nones) return { y, m, event: 2, count: nones - d + 1, bis: false };
  if (d <= ides) return { y, m, event: 3, count: ides - d + 1, bis: false };
  const next = amod(m + 1, 12);
  const ny = m === 12 ? y + 1 : y;
  const len = julSeg(12 * y + m - 1).end - julSeg(12 * y + m - 1).start;
  if (m === 2 && julianLeap(y)) {
    return d < 25
      ? { y: ny, m: next, event: 1, count: 30 - d, bis: false }
      : { y: ny, m: next, event: 1, count: 31 - d, bis: d === 25 };
  }
  return { y: ny, m: next, event: 1, count: len - d + 2, bis: false };
}

export const roman = {
  id: 'roman',
  name: 'Roman',
  fields: romanFields,
  seg(jdn) {
    const s = julianSeg(jdn);
    return { ...s, name: ROMAN_NOM[s.m - 1], short: ROMAN_NOM[s.m - 1].slice(0, 3), year: `${s.y + 753} AUC` };
  },
  show(jdn) {
    const r = romanFields(jdn);
    const acc = ['', 'Kalendas', 'Nonas', 'Idus'][r.event];
    const abl = ['', 'Kalendis', 'Nonis', 'Idibus'][r.event];
    const { y } = jdnToJulian(jdn);
    let s;
    if (r.count === 1) s = `${abl} ${ROMAN_ABL[r.m - 1]}`;
    else if (r.count === 2) s = `pridie ${acc} ${ROMAN_ACC[r.m - 1]}`;
    else s = `ante diem ${r.bis ? 'bis ' : ''}${num.roman(r.count)} ${acc} ${ROMAN_ACC[r.m - 1]}`;
    const auc = y + 753;
    return {
      main: `${s}, ${auc > 0 ? `${auc} AUC` : `${1 - auc} before Rome`}`,
      native: `${r.count === 1 ? ['', 'KAL', 'NON', 'EID'][r.event] : `${r.count === 2 ? 'PR' : `A·D·${r.bis ? 'BIS·' : ''}${num.roman(r.count)}`}·${['', 'KAL', 'NON', 'EID'][r.event]}`}·${ROMAN_NOM[r.m - 1].slice(0, 3).toUpperCase()}`,
      brief: `${r.count === 1 ? abl : r.count === 2 ? `pridie ${acc}` : `a. d. ${r.bis ? 'bis ' : ''}${num.roman(r.count)} ${['', 'Kal', 'Non', 'Id'][r.event]}.`} ${ROMAN_NOM[r.m - 1].slice(0, 3)}. ${auc > 0 ? auc : `−${1 - auc}`}`,
    };
  },
  feasts: [
    on(1, 1, 'Kalendae Ianuariae', 'Consuls took office on this day from 153 BC, which is how the year came to start in January.', 1),
    on(2, 15, 'Lupercalia', 'Young men in goatskins ran through the city and struck bystanders with thongs, for fertility.'),
    on(2, 23, 'Terminalia', 'The feast of boundary stones marks the boundary of the old year. Leap months were inserted right after it.'),
    on(3, 15, 'Idus Martiae', 'A day for settling debts. In 44 BC several senators settled one with Cæsar.', 1),
    on(4, 21, 'Parilia', 'Rome’s birthday, traditionally 753 BC; years AUC are counted from it.', 1),
    on(8, 23, 'Volcanalia', 'Live fish were thrown into bonfires, so that Vulcan would leave the granaries alone.', 3),
    on(12, 17, 'Saturnalia', 'Gambling was permitted and masters waited on their slaves at table.', 1),
  ],
};

// ------------------------------------------------------------ Julian day

export const julianDay = {
  id: 'jd',
  name: 'Julian day',
  fields: (jdn) => ({ jdn }),
  seg(jdn) {
    const b = div(jdn, 100);
    return {
      start: b * 100, end: b * 100 + 100, y: div(jdn, 1000), m: mod(b, 10), name: `${group(b * 100)}`, short: `${b}··`, first: mod(b, 10) === 0, year: `${group(jdn)}`,
    };
  },
  show: (jdn) => ({ main: group(jdn) }),
  feasts: [
    rule('A round hundred', 'No equinox, no saint, no harvest: the only feast this calendar knows is a pair of zeros.', 3, (s) => (s.m !== 0 ? s.start : null)),
    rule('A round thousand', 'Three zeros, once in about two years and nine months.', 1, (s) => (s.m === 0 ? s.start : null)),
  ],
};
/** 2461397 → 2 461 397 with narrow no-break spaces. */
export function group(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}

// ------------------------------------- twelve thirties and a remainder

/** Builder for the Egyptian family: 12 × 30 days plus 5 (or 6) left over. */
function thirties({ yearOf, startOf, months, shorts, label }) {
  const seg = memo((k) => {
    const y = div(k, 13);
    const m = mod(k, 13) + 1;
    const s = startOf(y) + 30 * (m - 1);
    return {
      start: s,
      end: m === 13 ? startOf(y + 1) : s + 30,
      y, m, name: months[m - 1], short: (shorts || months.map(SHORT))[m - 1], first: m === 1, stub: m === 13, year: label(y),
    };
  });
  const fields = (jdn) => {
    const y = yearOf(jdn);
    const n = jdn - startOf(y);
    return { y, m: div(n, 30) + 1, d: mod(n, 30) + 1 };
  };
  return {
    fields,
    seg: (jdn) => {
      const f = fields(jdn);
      return seg(13 * f.y + f.m - 1);
    },
  };
}

const COPTIC_EPOCH = 1825030; // 29 August AD 284, Julian
const ETHIOPIC_EPOCH = 1724221; // 29 August AD 8, Julian
const alexandrian = (epoch) => ({
  yearOf: (jdn) => div(4 * (jdn - epoch) + 1463, 1461),
  startOf: (y) => epoch + 365 * (y - 1) + div(y, 4),
});

const COPTIC = ['Thout', 'Paopi', 'Hathor', 'Koiak', 'Tobi', 'Meshir', 'Paremhat', 'Parmouti',
  'Pashons', 'Paoni', 'Epip', 'Mesori', 'Pi Kogi Enavot'];
const COPTIC_N = ['Ⲑⲱⲟⲩⲧ', 'Ⲡⲁⲟⲡⲓ', 'Ϩⲁⲑⲱⲣ', 'Ⲕⲟⲓⲁϩⲕ', 'Ⲧⲱⲃⲓ', 'Ⲙⲉϣⲓⲣ', 'Ⲡⲁⲣⲉⲙϩⲁⲧ', 'Ⲫⲁⲣⲙⲟⲩⲑⲓ', 'Ⲡⲁϣⲟⲛⲥ', 'Ⲡⲁⲱⲛⲓ', 'Ⲉⲡⲓⲡ', 'Ⲙⲉⲥⲱⲣⲓ', 'Ⲡⲓⲕⲟⲩϫⲓ ⲛ̀ⲁⲃⲟⲧ'];
const era = (y, tag, before) => (y > 0 ? tag(y) : `${1 - y} before ${before}`);

const copticCore = thirties({
  ...alexandrian(COPTIC_EPOCH), months: COPTIC, shorts: ['Tho', 'Pao', 'Hat', 'Koi', 'Tob', 'Mes', 'Prh', 'Prm', 'Pas', 'Pni', 'Epi', 'Msr', '+'], label: (y) => era(y, (n) => `AM ${n}`, 'the Martyrs'),
});
export const coptic = {
  id: 'coptic',
  name: 'Coptic',
  ...copticCore,
  show(jdn) {
    const { y, m, d } = copticCore.fields(jdn);
    return {
      main: `${d} ${COPTIC[m - 1]}, ${era(y, (n) => `AM ${n}`, 'the Martyrs')}`,
      native: `${num.coptic(d)} ${COPTIC_N[m - 1]}${y > 0 ? ` ${num.coptic(y)}` : ''}`,
    };
  },
  feasts: [
    on(1, 1, 'Nayrouz', 'New Year, counted from Diocletian. Copts eat red dates: the skin for the martyrs’ blood, the white flesh for their hearts, the stone for their faith.', 1),
    on(1, 17, 'Feast of the Cross', 'Three days in autumn for the finding of the True Cross.', 3),
    rule('Nativity', 'Christmas on 29 Koiak, or 28 in the year after a leap year, so that it always meets 25 December Julian.', 1, (s) => (s.m === 4 ? s.start + (mod(s.y, 4) === 0 ? 27 : 28) : null)),
    on(5, 11, 'Epiphany', 'The baptism in the Jordan; water is blessed at midnight.'),
    rule('Pascha', 'Easter by the old Alexandrian tables that the rest of Christendom borrowed.', 1, anyMonth((s) => julianEaster(jdnToJulian(s.start + 15).y))),
  ],
};

const ETHIOPIC = ['Mäskäräm', 'Ṭəqəmt', 'Ḫədar', 'Tākḫśāś', 'Ṭərr', 'Yäkatit', 'Mägabit', 'Miyazya',
  'Gənbot', 'Säne', 'Ḥamle', 'Nähase', 'Pagume'];
const ETHIOPIC_N = ['መስከረም', 'ጥቅምት', 'ኅዳር', 'ታኅሣሥ', 'ጥር', 'የካቲት', 'መጋቢት', 'ሚያዝያ', 'ግንቦት', 'ሰኔ', 'ሐምሌ', 'ነሐሴ', 'ጳጉሜ'];
const ethCore = thirties({
  ...alexandrian(ETHIOPIC_EPOCH), months: ETHIOPIC, shorts: ['Mäs', 'Ṭəq', 'Ḫəd', 'Tāk', 'Ṭər', 'Yäk', 'Mäg', 'Miy', 'Gən', 'Sän', 'Ḥam', 'Näh', '+'], label: (y) => (y > 0 ? `${y} AM` : `${1 - y} before`),
});
export const ethiopian = {
  id: 'ethiopian',
  name: 'Ethiopian',
  ...ethCore,
  show(jdn) {
    const { y, m, d } = ethCore.fields(jdn);
    return {
      main: `${d} ${ETHIOPIC[m - 1]}, ${y > 0 ? `${y} Amätä Məhrät` : `${1 - y} before the Incarnation`}`,
      brief: `${d} ${ETHIOPIC[m - 1]}, ${y > 0 ? y : `${1 - y} before`}`,
      native: `${num.ethiopic(d)} ${ETHIOPIC_N[m - 1]}${y > 0 ? ` ${num.ethiopic(y)}` : ''}`,
    };
  },
  feasts: [
    on(1, 1, 'Enkutatash', '«Gift of jewels.» New Year at the end of the rains, when the yellow adey abeba flowers open.', 1),
    on(1, 17, 'Mäsqäl', 'Bonfires called Demera for the finding of the True Cross.', 1),
    rule('Gännä', 'Christmas. It shares its name with a game like hockey, which the shepherds are said to have played on hearing the news.', 1, (s) => (s.m === 4 ? s.start + (mod(s.y, 4) === 0 ? 27 : 28) : null)),
    on(5, 11, 'Ṭəmqät', 'Epiphany: the tabots, copies of the Ark of the Covenant, are carried to the water wrapped in cloth.', 1),
    on(6, 23, 'Adwa', 'The victory of 1896 over an Italian army, dated by a calendar Italy did not use.', 3),
    rule('Fasika', 'Easter, after fifty-five days without meat, eggs, or milk.', 1, anyMonth((s) => julianEaster(jdnToJulian(s.start + 15).y))),
  ],
};

const NABONASSAR = 1448638; // 26 February 747 BC, Julian
const wandering = (epoch) => ({
  yearOf: (jdn) => div(jdn - epoch, 365) + 1,
  startOf: (y) => epoch + 365 * (y - 1),
});
const EGYPT = ['Thoth', 'Phaophi', 'Athyr', 'Choiak', 'Tybi', 'Mechir', 'Phamenoth', 'Pharmuthi',
  'Pachon', 'Payni', 'Epiphi', 'Mesore', 'Epagomenai'];
const egyptCore = thirties({
  ...wandering(NABONASSAR), months: EGYPT, shorts: ['Tho', 'Pha', 'Ath', 'Cho', 'Tyb', 'Mec', 'Phn', 'Phr', 'Pac', 'Pay', 'Epi', 'Mes', '+'], label: (y) => era(y, (n) => `${n} NE`, 'Nabonassar'),
});
const SEASONS = ['Akhet', 'Peret', 'Shemu'];
export const egyptian = {
  id: 'egyptian',
  name: 'Egyptian',
  ...egyptCore,
  show(jdn) {
    const { y, m, d } = egyptCore.fields(jdn);
    const season = m <= 12 ? `${['I', 'II', 'III', 'IV'][mod(m - 1, 4)]} ${SEASONS[div(m - 1, 4)]} ${d}` : `day ${d} upon the year`;
    const glyph = m <= 12
      ? `𓇹${['𓏺', '𓏻', '𓏼', '𓏽'][mod(m - 1, 4)]} ${['𓆷𓏏𓇳', '𓉐𓂋𓏏𓇳', '𓈙𓈗𓇳'][div(m - 1, 4)]} ${num.egyptian(d)}`
      : `${num.egyptian(d)} 𓁷𓏤𓆳𓏏𓊗`;
    return {
      main: `${d} ${EGYPT[m - 1]}, ${era(y, (n) => `${n} NE`, 'Nabonassar')}`,
      sub: [season],
      native: glyph,
    };
  },
  feasts: [
    on(1, 1, 'Wepet Renpet', '«Opener of the year.» Meant for the morning Sirius reappears at dawn, and right about it once in 1 460 years.', 1),
    on(1, 20, 'Feast of Drunkenness', 'For Hathor, who was once kept from destroying mankind by a lake of beer dyed red.'),
    on(2, 15, 'Opet begins', 'Amun leaves Karnak to visit Luxor. The visit took eleven days under Thutmose III and twenty-four under Ramesses III.'),
    on(4, 26, 'Festival of Sokar', 'The god of the necropolis, long since merged with Osiris, is drawn round the walls in his boat.'),
    on(13, 1, 'Birthday of Osiris', 'First of the five days «upon the year.» Horus, Seth, Isis and Nephthys follow, one a day.', 1),
  ],
};

const ARMENIAN_EPOCH = 1922868; // 11 July 552, Julian
const ARMENIAN = ['Nawasardi', 'Hori', 'Sahmi', 'Trē', 'Kʿaloch', 'Arach', 'Mehekani', 'Areg',
  'Ahekani', 'Mareri', 'Margach', 'Hrotich', 'Aweleach'];
const ARMENIAN_N = ['Նաւասարդի', 'Հոռի', 'Սահմի', 'Տրէ', 'Քաղոց', 'Արաց', 'Մեհեկանի', 'Արեգ',
  'Ահեկանի', 'Մարերի', 'Մարգաց', 'Հրոտից', 'Աւելեաց'];
const armCore = thirties({
  ...wandering(ARMENIAN_EPOCH), months: ARMENIAN, shorts: ['Naw', 'Hor', 'Sah', 'Trē', 'Kʿal', 'Ara', 'Meh', 'Arg', 'Ahe', 'Mar', 'Mrg', 'Hro', '+'], label: (y) => era(y, String, 'the era'),
});
export const armenian = {
  id: 'armenian',
  name: 'Armenian',
  ...armCore,
  show(jdn) {
    const { y, m, d } = armCore.fields(jdn);
    return {
      main: `${d} ${ARMENIAN[m - 1]} ${era(y, String, 'the era')}`,
      native: `${ARMENIAN_N[m - 1]} ${num.armenian(d)}${y > 0 ? `, ԹՎ ${num.armenian(y)}` : ''}`,
    };
  },
  feasts: [
    on(1, 1, 'Navasard', 'New Year. The word is Old Iranian for «new year»: the calendar’s pedigree is in its first month.', 1),
    on(7, 1, 'Mehekani begins', 'The month of Mithra, whose temple at Garni still stands.', 3),
    on(13, 1, 'Aweleach', '«The superfluous.» Five days that belong to no month.', 2),
  ],
};

// ------------------------------------------------------ French Republican

const PARIS_LON = 2 + 20 / 60 + 15 / 3600;
const REPUBLIC = ['Vendémiaire', 'Brumaire', 'Frimaire', 'Nivôse', 'Pluviôse', 'Ventôse',
  'Germinal', 'Floréal', 'Prairial', 'Messidor', 'Thermidor', 'Fructidor', 'Jours complémentaires'];
const DECADE = ['Primidi', 'Duodi', 'Tridi', 'Quartidi', 'Quintidi', 'Sextidi', 'Septidi', 'Octidi', 'Nonidi', 'Décadi'];
const SANSCULOTTIDES = ['Vertu', 'Génie', 'Travail', 'Opinion', 'Récompenses', 'Révolution'];

/** 1 Vendémiaire: the civil day, true solar time at the Paris Observatory, of the autumn equinox. */
const frenchStart = memo((y) => {
  const eq = septemberEquinox(y + 1791);
  return Math.floor(eq + PARIS_LON / 360 + equationOfTime(eq) + 0.5);
});
const frCore = thirties({
  yearOf(jdn) {
    let y = Math.round((jdn - 2375840) / 365.2422) + 1;
    while (frenchStart(y) > jdn) y -= 1;
    while (frenchStart(y + 1) <= jdn) y += 1;
    return y;
  },
  startOf: frenchStart,
  months: REPUBLIC,
  shorts: ['Vend', 'Brum', 'Frim', 'Niv', 'Pluv', 'Vent', 'Germ', 'Flor', 'Prair', 'Mess', 'Therm', 'Fruct', '+'],
  label: (y) => (y > 0 ? `an ${num.roman(y)}` : `${1 - y} avant la République`),
});
export const french = {
  id: 'french',
  name: 'French Republican',
  ...frCore,
  show(jdn) {
    const { y, m, d } = frCore.fields(jdn);
    const year = y > 0 ? `l’Année ${y} de la République` : `l’an ${1 - y} avant la République`;
    if (m === 13) return { brief: `Fête: ${SANSCULOTTIDES[d - 1]}, ${y > 0 ? `an ${num.roman(y)}` : `${1 - y} avant`}`, main: `Fête de la ${SANSCULOTTIDES[d - 1]}, ${year}`.replace('de la Génie', 'du Génie').replace('de la Travail', 'du Travail').replace('de la Opinion', 'de l’Opinion').replace('de la Récompenses', 'des Récompenses') };
    return {
      main: `Décade ${num.roman(div(d - 1, 10) + 1)}, ${DECADE[mod(d - 1, 10)]} de ${REPUBLIC[m - 1]} de ${year}`,
      brief: `${d} ${REPUBLIC[m - 1]}, ${y > 0 ? `an ${num.roman(y)}` : `${1 - y} avant`}`,
    };
  },
  feasts: [
    on(1, 1, 'Jour de l’An', 'The year opens at the autumn equinox, which in 1792 had the tact to fall on the first day of the Republic.', 1),
    on(2, 18, '18 Brumaire', 'The coup of 1799 that ended the Republic is still known by the Republic’s own date.'),
    on(9, 20, 'Feast of the Supreme Being', 'Robespierre came down from an artificial mountain on the Champ de Mars. He had seven weeks left.'),
    on(11, 9, '9 Thermidor', 'The day in 1794 Robespierre fell.'),
    on(13, 1, 'Fête de la Vertu', 'The five days outside every month belong to Virtue, Genius, Labor, Opinion, and Rewards. A leap year adds Revolution.', 1),
  ],
};

// ----------------------------------------------------------- Solar Hijri

const PERSIAN = ['Farvardin', 'Ordibehesht', 'Khordad', 'Tir', 'Mordad', 'Shahrivar', 'Mehr', 'Aban',
  'Azar', 'Dey', 'Bahman', 'Esfand'];
const PERSIAN_N = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'];

/** Nowruz: the day of the March equinox if it comes before noon on the 52.5° E meridian, else the next. */
const persianStart = memo((y) => {
  const eq = marchEquinox(y + 621) + 52.5 / 360;
  const day = Math.floor(eq + 0.5);
  return eq < day ? day : day + 1; // JD n.0 is noon of day n
});
const persianSeg = memo((k) => {
  const y = div(k, 12);
  const m = mod(k, 12) + 1;
  const s = persianStart(y) + (m <= 7 ? 31 * (m - 1) : 30 * (m - 1) + 6);
  return {
    start: s,
    end: m === 12 ? persianStart(y + 1) : s + (m <= 6 ? 31 : 30),
    y, m, name: PERSIAN[m - 1], short: ['Far', 'Ord', 'Kho', 'Tir', 'Mor', 'Sha', 'Meh', 'Aba', 'Aza', 'Dey', 'Bah', 'Esf'][m - 1], first: m === 1, year: y > 0 ? `SH ${y}` : `${1 - y} before Hijra`,
  };
});
const persianFields = (jdn) => {
  let y = Math.round((jdn - 1948321) / 365.2422) + 1;
  while (persianStart(y) > jdn) y -= 1;
  while (persianStart(y + 1) <= jdn) y += 1;
  const n = jdn - persianStart(y);
  const m = n < 186 ? div(n, 31) + 1 : div(n - 6, 30) + 1;
  return { y, m, d: n - (m <= 7 ? 31 * (m - 1) : 30 * (m - 1) + 6) + 1 };
};
export const persian = {
  id: 'persian',
  name: 'Solar Hijri',
  fields: persianFields,
  seg(jdn) {
    const f = persianFields(jdn);
    return persianSeg(12 * f.y + f.m - 1);
  },
  show(jdn) {
    const { y, m, d } = persianFields(jdn);
    return {
      main: `${d} ${PERSIAN[m - 1]}, ${y > 0 ? `SH ${y}` : `${1 - y} before Hijra`}`,
      native: y > 0 ? `${num.persian(d)} ${PERSIAN_N[m - 1]} ${num.persian(y)}` : undefined,
      rtl: true,
    };
  },
  feasts: [
    on(1, 1, 'Nowruz', 'New Year at the instant of the spring equinox, which families await round the haft-sin table whatever the hour.', 1),
    on(1, 13, 'Sizdah Bedar', 'The thirteenth day is spent outdoors, because staying in would be asking for it.'),
    on(4, 13, 'Tirgan', 'The month and the day share a name, so there is a feast, with water thrown at strangers.', 3),
    on(7, 16, 'Mehregan', 'The autumn feast of Mithra, once the equal of Nowruz.'),
    on(9, 30, 'Yalda', 'The longest night, sat out with pomegranates and Hafez. The month that follows opens at the solstice.', 1),
    on(11, 10, 'Sadeh', 'Fifty days before Nowruz: a bonfire against the cold.', 3),
  ],
};

// --------------------------------------------------------------- Bengali

const BENGALI = ['Boishakh', 'Joishtho', 'Asharh', 'Srabon', 'Bhadro', 'Ashwin', 'Kartik',
  'Ogrohayon', 'Poush', 'Magh', 'Falgun', 'Choitro'];
const BENGALI_N = ['বৈশাখ', 'জ্যৈষ্ঠ', 'আষাঢ়', 'শ্রাবণ', 'ভাদ্র', 'আশ্বিন', 'কার্তিক', 'অগ্রহায়ণ', 'পৌষ', 'মাঘ', 'ফাল্গুন', 'চৈত্র'];

/** The Bangladesh reform of 2019: six months of 31, the rest 30, Falgun 29 or 30. */
const bengaliSeg = memo((k) => {
  const y = div(k, 12);
  const m = mod(k, 12) + 1;
  const gy = y + 593;
  const leap = gregorianLeap(gy + 1) ? 1 : 0;
  const off = m <= 7 ? 31 * (m - 1) : 186 + 30 * (m - 7) - (m === 12 ? 1 - leap : 0);
  const s = gregorianToJdn(gy, 4, 14) + off;
  const len = m <= 6 ? 31 : m === 11 ? 29 + leap : 30;
  return { start: s, end: s + len, y, m, name: BENGALI[m - 1], short: BENGALI[m - 1].slice(0, 3), first: m === 1, year: y > 0 ? `BS ${y}` : `${1 - y} before BS` };
});
const bengaliFields = (jdn) => {
  const g = jdnToGregorian(jdn);
  const y = g.y - 593 - (jdn < gregorianToJdn(g.y, 4, 14) ? 1 : 0);
  let m = 12;
  while (bengaliSeg(12 * y + m - 1).start > jdn) m -= 1;
  return { y, m, d: jdn - bengaliSeg(12 * y + m - 1).start + 1 };
};
export const bengaliCal = {
  id: 'bengali',
  name: 'Bengali',
  fields: bengaliFields,
  seg(jdn) {
    const f = bengaliFields(jdn);
    return bengaliSeg(12 * f.y + f.m - 1);
  },
  show(jdn) {
    const { y, m, d } = bengaliFields(jdn);
    return {
      main: `${d} ${BENGALI[m - 1]}, ${y > 0 ? `BS ${y}` : `${1 - y} before BS`}`,
      native: y > 0 ? `${num.bengali(d)} ${BENGALI_N[m - 1]} ${num.bengali(y)}` : undefined,
    };
  },
  feasts: [
    on(1, 1, 'Pohela Boishakh', 'New Year, and the day shopkeepers close the old ledger and open a new one, the halkhata.', 1),
    on(1, 25, 'Rabindra Jayanti', 'Tagore’s birthday, always kept by the Bengali date.', 3),
    on(8, 1, 'Nabanna', 'First rice of the new harvest.'),
    on(9, 1, 'Victory Day, 1971', 'The reform of 2019 moved a day so that 16 December is once again 1 Poush, as it was in 1971.'),
    on(9, 30, 'Poush Sankranti', 'Kites over Old Dhaka, on the last day of Poush.'),
    on(11, 1, 'Pohela Falgun', 'First day of spring, in yellow.', 2),
  ],
};

// ------------------------------------------------------------- Icelandic

const VIKA = ['Mánudagur', 'Þriðjudagur', 'Miðvikudagur', 'Fimmtudagur', 'Föstudagur', 'Laugardagur', 'Sunnudagur'];
/** First day of summer: the Thursday that falls between 19 and 25 April. */
export const icelandicSummer = memo((y) => {
  const apr19 = gregorianToJdn(y, 4, 19);
  return apr19 + mod(3 - weekday(apr19), 7);
});
export const icelandicWinter = (y) => icelandicSummer(y + 1) - 180;
const ICE = ['Harpa', 'Skerpla', 'Sólmánuður', 'Aukanætur', 'Heyannir', 'Tvímánuður', 'Haustmánuður',
  'Gormánuður', 'Ýlir', 'Mörsugur', 'Þorri', 'Góa', 'Einmánuður'];
const iceSeg = memo((k) => {
  const y = div(k, 13);
  const m = mod(k, 13) + 1;
  const su = icelandicSummer(y);
  const wi = icelandicWinter(y);
  let s; let e;
  if (m <= 3) { s = su + 30 * (m - 1); e = s + 30; } else if (m === 4) { s = su + 90; e = wi - 90; } else if (m <= 7) { s = wi - 90 + 30 * (m - 5); e = s + 30; } else { s = wi + 30 * (m - 8); e = s + 30; }
  return { start: s, end: e, y, m, name: ICE[m - 1], short: ['Har', 'Ske', 'Sól', '+', 'Hey', 'Tví', 'Hau', 'Gor', 'Ýli', 'Mör', 'Þor', 'Góa', 'Ein'][m - 1], first: m === 1, stub: m === 4, year: adbc(y).replace('AD ', '') };
});
const iceFields = (jdn) => {
  let { y } = jdnToGregorian(jdn);
  if (icelandicSummer(y) > jdn) y -= 1;
  const winter = jdn >= icelandicWinter(y);
  let m = 13;
  while (iceSeg(13 * y + m - 1).start > jdn) m -= 1;
  const start = winter ? icelandicWinter(y) : icelandicSummer(y);
  return { y, m, d: jdn - iceSeg(13 * y + m - 1).start + 1, winter, week: div(jdn - start, 7) + 1 };
};
export const icelandic = {
  id: 'icelandic',
  name: 'Icelandic',
  fields: iceFields,
  seg(jdn) {
    const f = iceFields(jdn);
    return iceSeg(13 * f.y + f.m - 1);
  },
  show(jdn) {
    const f = iceFields(jdn);
    return {
      main: `${VIKA[weekday(jdn)]}, ${f.d} ${ICE[f.m - 1]} ${adbc(f.y).replace('AD ', '')}`,
      sub: [`Week ${f.week} of ${f.winter ? 'winter' : 'summer'}`],
    };
  },
  feasts: [
    on(1, 1, 'Sumardagurinn fyrsti', 'First day of summer: a public holiday in April, frequently observed in snow.', 1),
    rule('Sumarauki', '«Summer’s extension»: a whole leap week, slipped into the warm half of the year.', 1, (s) => (s.m === 4 && s.end - s.start > 4 ? s.start + 4 : null)),
    on(8, 1, 'Fyrsti vetrardagur', 'First day of winter, always a Saturday. The old Icelanders gave the year two seasons and counted age in winters.', 1),
    on(11, 1, 'Bóndadagur', 'Husband’s Day, always a Friday, opens the month of Þorri and the season of fermented shark.'),
    on(12, 1, 'Konudagur', 'Woman’s Day, always a Sunday, opens Góa. Florists do well.'),
  ],
};
