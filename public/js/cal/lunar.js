// Calendars of the crescent: Islamic (Moon only), Hebrew and Babylonian (Moon and Sun).

import { mod, div, memo, julianToJdn } from './math.js';
import {
  lunationAt, newMoon, sunsetAfter, moonsetAfter, moonPhase, SYNODIC_MONTH,
} from '../astro.js';
import { on, rule } from './solar.js';
import * as num from './numerals.js';

// --------------------------------------------------------------- Islamic

const ISLAMIC_EPOCH = 1948440; // 16 July 622, Julian
const ISLAMIC = ['Muharram', 'Safar', 'Rabiʿ I', 'Rabiʿ II', 'Jumada I', 'Jumada II', 'Rajab',
  'Shaʿban', 'Ramadan', 'Shawwal', 'Dhu al-Qaʿda', 'Dhu al-Hijja'];
const ISLAMIC_N = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];

const islamicStart = (y, m) => ISLAMIC_EPOCH + 354 * (y - 1) + div(11 * y + 3, 30) + 29 * (m - 1) + div(m, 2);
export const islamicFields = (jdn) => {
  const y = div(30 * (jdn - ISLAMIC_EPOCH) + 10646, 10631);
  let m = 12;
  while (islamicStart(y, m) > jdn) m -= 1;
  return { y, m, d: jdn - islamicStart(y, m) + 1 };
};
const islamicSeg = memo((k) => {
  const y = div(k, 12);
  const m = mod(k, 12) + 1;
  return {
    start: islamicStart(y, m),
    end: m === 12 ? islamicStart(y + 1, 1) : islamicStart(y, m + 1),
    y, m, name: ISLAMIC[m - 1], short: ['Muh', 'Saf', 'Rab I', 'Rab II', 'Jum I', 'Jum II', 'Raj', 'Sha', 'Ram', 'Shaw', 'Qaʿda', 'Hijja'][m - 1], first: m === 1, year: y > 0 ? `AH ${y}` : `${1 - y} BH`,
  };
});
export const islamic = {
  id: 'islamic',
  name: 'Islamic',
  fields: islamicFields,
  seg(jdn) {
    const f = islamicFields(jdn);
    return islamicSeg(12 * f.y + f.m - 1);
  },
  show(jdn) {
    const { y, m, d } = islamicFields(jdn);
    return {
      main: `${d} ${ISLAMIC[m - 1]}, ${y > 0 ? `AH ${y}` : `${1 - y} BH`}`,
      native: y > 0 ? `${num.arabic(d)} ${ISLAMIC_N[m - 1]} ${num.arabic(y)}` : undefined,
      rtl: true,
    };
  },
  feasts: [
    on(1, 1, 'Islamic New Year', 'Counted from the emigration to Medina in 622, not from a birth, a death or a creation.', 1),
    on(1, 10, 'ʿAshura', 'A day of fasting for Sunnis and of mourning for Shiʿis, who remember Karbala.'),
    on(3, 12, 'Mawlid', 'The birthday of the Prophet.'),
    on(7, 27, 'Isra and Miʿraj', 'The night journey to Jerusalem and the ascent through the heavens.', 3),
    on(9, 1, 'Ramadan begins', 'Eleven days earlier each solar year: by the age of 33 a believer has fasted in every season.', 1),
    on(9, 27, 'Laylat al-Qadr', 'The Night of Power, most often sought on the eve of this day.'),
    on(10, 1, 'ʿId al-Fitr', 'The fast ends when the crescent is seen, which is why the date is announced the night before.', 1),
    on(12, 9, 'Day of ʿArafa', 'The high point of the Hajj.'),
    on(12, 10, 'ʿId al-Adha', 'The Feast of Sacrifice.', 1),
  ],
};

// ---------------------------------------------------------------- Hebrew

const HEBREW_EPOCH = 347998; // 7 October 3761 BC, Julian
const hebrewElapsed = memo((y) => {
  const months = div(235 * y - 234, 19);
  const parts = 12084 + 13753 * months;
  const day = 29 * months + div(parts, 25920);
  return mod(3 * (day + 1), 7) < 3 ? day + 1 : day;
});
const hebrewNewYear = memo((y) => {
  const a = hebrewElapsed(y - 1);
  const b = hebrewElapsed(y);
  const c = hebrewElapsed(y + 1);
  return HEBREW_EPOCH + b + (c - b === 356 ? 2 : b - a === 382 ? 1 : 0);
});
export const hebrewLeap = (y) => mod(7 * y + 1, 19) < 7;

const HEB = ['Nisan', 'Iyyar', 'Sivan', 'Tammuz', 'Av', 'Elul', 'Tishri', 'Marheshvan', 'Kislev',
  'Tevet', 'Shevat', 'Adar', 'Adar II'];
const HEB_N = ['ניסן', 'אייר', 'סיוון', 'תמוז', 'אב', 'אלול', 'תשרי', 'חשוון', 'כסלו', 'טבת', 'שבט', 'אדר', 'אדר ב׳'];

/** Months of Hebrew year y in the order they pass: Tishri first, Elul last. */
const hebrewMonths = memo((y) => {
  const leap = hebrewLeap(y);
  const len = hebrewNewYear(y + 1) - hebrewNewYear(y);
  const lengths = {
    7: 30, 8: len % 10 === 5 ? 30 : 29, 9: len % 10 === 3 ? 29 : 30, 10: 29, 11: 30,
    12: leap ? 30 : 29, 13: 29, 1: 30, 2: 29, 3: 30, 4: 29, 5: 30, 6: 29,
  };
  const order = leap ? [7, 8, 9, 10, 11, 12, 13, 1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12, 1, 2, 3, 4, 5, 6];
  let s = hebrewNewYear(y);
  return order.map((m) => {
    const isLeapAdar = leap && m === 12;
    const seg = {
      start: s,
      end: s + lengths[m],
      y, m,
      name: isLeapAdar ? 'Adar I' : HEB[m - 1],
      native: isLeapAdar ? 'אדר א׳' : HEB_N[m - 1],
      short: isLeapAdar ? 'Ad I' : ['Nis', 'Iyy', 'Siv', 'Tam', 'Av', 'Elu', 'Tish', 'Mar', 'Kis', 'Tev', 'She', 'Ada', 'Ad II'][m - 1],
      first: m === 7,
      leap: isLeapAdar,
      year: `AM ${y}`,
      feastMonth: leap ? (m === 13 ? 12 : m === 12 ? 0 : m) : m,
    };
    s += lengths[m];
    return seg;
  });
});
const hebrewYearOf = (jdn) => {
  let y = Math.floor((jdn - HEBREW_EPOCH) / 365.24682) + 1;
  while (hebrewNewYear(y) > jdn) y -= 1;
  while (hebrewNewYear(y + 1) <= jdn) y += 1;
  return y;
};
const hebrewSeg = (jdn) => hebrewMonths(hebrewYearOf(jdn)).find((s) => jdn < s.end);
const hebOn = (m, d, name, note, rank = 2) => rule(name, note, rank, (s) => (s.feastMonth === m ? s.start + d - 1 : null));

export const hebrew = {
  id: 'hebrew',
  name: 'Hebrew',
  fields(jdn) {
    const s = hebrewSeg(jdn);
    return { y: s.y, m: s.m, d: jdn - s.start + 1 };
  },
  seg: hebrewSeg,
  show(jdn) {
    const s = hebrewSeg(jdn);
    const d = jdn - s.start + 1;
    return {
      main: `${d} ${s.name}, ${s.y > 0 ? `AM ${s.y}` : `${1 - s.y} before Creation`}`,
      native: s.y > 0 ? `${num.hebrew(d)} ב${s.native} ${num.hebrew(s.y)}` : undefined,
      rtl: true,
    };
  },
  feasts: [
    hebOn(7, 1, 'Rosh Hashanah', 'The year changes on the first day of the seventh month. It can never fall on a Sunday, Wednesday or Friday.', 1),
    hebOn(7, 10, 'Yom Kippur', 'The Day of Atonement.', 1),
    hebOn(7, 15, 'Sukkot', 'A week in a hut with a view of the stars, which is part of the building code.'),
    hebOn(9, 25, 'Hanukkah', 'Eight nights of lights, placed so that the Moon goes dark in the middle of them.', 1),
    hebOn(11, 15, 'Tu BiShvat', 'New Year for trees. Hebrew has four new years, one of them for tithing cattle.', 3),
    hebOn(12, 14, 'Purim', 'In a leap year it waits for the second Adar.'),
    hebOn(1, 15, 'Passover', 'Full Moon of spring. The leap months exist to keep it there.', 1),
    hebOn(3, 6, 'Shavuot', 'Seven weeks of days counted aloud from Passover.'),
    hebOn(5, 9, 'Tishʿa b’Av', 'The fast for both Temples; it moves a day if it meets the Sabbath.'),
  ],
};

// ------------------------------------------------------------ Babylonian

const BABYLON = { lat: 32.4794, lon: 44.4328, h: 26 };
const BAB_EPOCH = julianToJdn(-310, 4, 3); // 1 Nisanu, year 1 of the Seleucid era: 3 April 311 BC
const BAB = ['Nisanu', 'Ayyaru', 'Simanu', 'Dumuzu', 'Abu', 'Ululu', 'Tashritu', 'Arahsamna',
  'Kislimu', 'Tebetu', 'Shabatu', 'Addaru'];
const BAB_SIGN = ['𒌗𒁈', '𒌗𒄞', '𒌗𒋞', '𒌗𒋗', '𒌗𒉈', '𒌗𒆥', '𒌗𒇯', '𒌗𒀳', '𒌗𒃶', '𒌗𒀊', '𒌗𒍪', '𒌗𒊺'];

/** Was the crescent visible from Babylon on the evening before day `jdn`? */
const crescent = memo((jdn) => {
  const noon = jdn - 1 - BABYLON.lon / 360; // local mean noon of the previous day
  const set = sunsetAfter(noon, BABYLON.lat, BABYLON.lon, BABYLON.h);
  if (set === null) return false;
  const phase = moonPhase(set);
  if (phase <= 0 || phase >= 90) return false;
  if (newMoon(lunationAt(set)) > set - 1) return false; // at least a day old
  const moonset = moonsetAfter(set, BABYLON.lat, BABYLON.lon, BABYLON.h);
  return moonset !== null && moonset - set > 48 / 1440 && moonset - set < 0.5;
});
/** First day of the Babylonian month that follows new moon number k. */
const babStart = memo((k) => {
  let d = Math.floor(newMoon(k) + 0.5);
  while (!crescent(d)) d += 1;
  return d;
});
const babMonthOf = (jdn) => {
  let k = lunationAt(jdn + 1);
  while (babStart(k) > jdn) k -= 1;
  while (babStart(k + 1) <= jdn) k += 1;
  return k;
};
/** Months elapsed at the start of Seleucid year y, on the fixed 19-year pattern. */
const babElapsed = (y) => div(235 * (y - 1) + 13, 19);

const babSeg = memo((k) => {
  const start = babStart(k);
  const n = Math.round((start - BAB_EPOCH) / SYNODIC_MONTH);
  const y = div(19 * n + 5, 235) + 1;
  const pos = n - babElapsed(y) + 1; // 1 … 12 or 13
  const ulul = mod(y, 19) === 18; // the one year that repeats Ululu instead of Addaru
  const leap = ulul ? pos === 7 : pos === 13;
  const m = leap || (ulul && pos > 6) ? pos - 1 : pos;
  const name = `${BAB[m - 1]}${leap ? ' II' : ''}`;
  return {
    start, end: babStart(k + 1), y, m, leap, name, short: `${['Nis', 'Ayy', 'Sim', 'Dum', 'Abu', 'Ulu', 'Tash', 'Ara', 'Kis', 'Teb', 'Sha', 'Add'][m - 1]}${leap ? ' II' : ''}`, first: pos === 1, year: y > 0 ? `${y} SE` : `${1 - y} before SE`,
  };
});
const babylonianSeg = (jdn) => babSeg(babMonthOf(jdn));

export const babylonian = {
  id: 'babylonian',
  name: 'Babylonian',
  fields(jdn) {
    const s = babylonianSeg(jdn);
    return { y: s.y, m: s.m, leap: s.leap, d: jdn - s.start + 1 };
  },
  seg: babylonianSeg,
  show(jdn) {
    const s = babylonianSeg(jdn);
    const d = jdn - s.start + 1;
    return {
      main: `${d} ${s.name}, ${s.y > 0 ? `${s.y} SE` : `${1 - s.y} before SE`}`,
      native: s.y > 0 ? `${BAB_SIGN[s.m - 1]} 𒌓 ${num.cuneiform(d)} 𒈬 ${num.cuneiform(s.y)}` : `${BAB_SIGN[s.m - 1]} 𒌓 ${num.cuneiform(d)}`,
    };
  },
  feasts: [
    on(1, 1, 'Akitu begins', 'New Year, eleven or twelve days long.', 1),
    on(1, 4, 'Enūma eliš recited', 'In the evening the high priest reads the whole creation epic to the statue of Marduk.', 2),
    on(1, 5, 'The king is slapped', 'Stripped of his regalia and struck by the priest. Tears were a good omen for the year.', 1),
    rule('Šapattu', 'The fifteenth, day of the full Moon. The word may be a cousin of «Sabbath.»', 3, (s) => s.start + 14),
    on(7, 1, 'Autumn Akitu', 'Tašrītu means «beginning»: the year once had two.', 3),
    rule('Leap month', 'Seven of these in nineteen years, a pattern in regular use from about 500 BC.', 1, (s) => (s.leap ? s.start : null)),
  ],
};
