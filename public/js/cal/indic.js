// Hindu, Tamil, Tibetan, Mongolian and Balinese.
//
// The Hindu calendars follow the Sūrya Siddhānta as set out by Reingold and
// Dershowitz: its own sine table, its own sidereal year, sunrise at Ujjain. The
// Tamil one follows the true Sun, as printed almanacs do, and asks where it stands
// among the stars at sunset in Chennai. The Tibetan is the Phugpa arithmetic, the
// Mongolian that of Ishbaljir; neither of those has ever looked out of the window.

import { mod, amod, div, memo, walkBack } from './math.js';
import { rule } from './solar.js';
import * as num from './numerals.js';
import { sunLongitude, sunLonFast, equationOfTime as trueEquation } from '../astro.js';

const RD = 1721425;
const KALI = -1132959; // rata die of 18 February 3102 BC, Julian

// ----------------------------------------------------- Sūrya Siddhānta

const DEG = Math.PI / 180;
const SID_YEAR = 365 + 279457 / 1080000;
const SID_MONTH = 27 + 4644439 / 14438334;
const SYN_MONTH = 29 + 7087771 / 13358334;
const ANOM_YEAR = 1577917828000 / (4320000000 - 387);
const ANOM_MONTH = 1577917828 / (57753336 - 488199);

/** Mean position is counted from a creation 1 955 880 000 years ago. Only the
 *  leftover fraction of a turn matters, and it is worked out exactly once. */
function creationPhase(numr, den) {
  const days = 1955880000n * 394479457n; // × 1/1080000
  const a = days * den;
  const b = 1080000n * numr;
  return Number(((a % b) * 1000000000000n) / b) / 1e12;
}
const PHASE = {
  sun: 0,
  moon: creationPhase(27n * 14438334n + 4644439n, 14438334n),
  sunAnomaly: creationPhase(1577917828000n, 4320000000n - 387n),
  moonAnomaly: creationPhase(1577917828n, 57753336n - 488199n),
};
const meanPos = (t, period, phase) => 360 * mod((t - KALI) / period + phase, 1);

const sineTable = (e) => {
  const exact = 3438 * Math.sin(e * 3.75 * DEG);
  const err = 0.215 * Math.sign(exact) * Math.sign(Math.abs(exact) - 1716);
  return Math.round(exact + err) / 3438;
};
const SINE = Array.from({ length: 97 }, (_, i) => sineTable(i));
const sineAt = (i) => SINE[mod(i, 96)];
function hSine(theta) {
  const e = theta / 3.75;
  const f = mod(e, 1);
  return f * sineAt(Math.ceil(e)) + (1 - f) * sineAt(Math.floor(e));
}
function hArcsin(a) {
  if (a < 0) return -hArcsin(-a);
  let k = 0;
  while (a > SINE[k]) k += 1;
  if (k === 0) return 0;
  const below = SINE[k - 1];
  return 3.75 * (k - 1 + (a - below) / (SINE[k] - below));
}
function truePos(t, period, phase, size, anomaly, aPhase, change) {
  const offset = hSine(meanPos(t, anomaly, aPhase));
  const contraction = Math.abs(offset) * change * size;
  return mod(meanPos(t, period, phase) - hArcsin(offset * (size - contraction)), 360);
}
export const hinduSun = (t) => truePos(t, SID_YEAR, PHASE.sun, 14 / 360, ANOM_YEAR, PHASE.sunAnomaly, 1 / 42);
export const hinduMoon = (t) => truePos(t, SID_MONTH, PHASE.moon, 32 / 360, ANOM_MONTH, PHASE.moonAnomaly, 1 / 96);
const hinduPhase = (t) => mod(hinduMoon(t) - hinduSun(t), 360);
const zodiac = (t) => div(hinduSun(t), 30) + 1;
const tithiAt = (t) => div(hinduPhase(t), 12) + 1;

function newMoonBefore(t) {
  const tau = t - (hinduPhase(t) / 360) * SYN_MONTH;
  let l = tau - 1;
  let u = Math.min(t, tau + 1);
  for (let i = 0; i < 60 && zodiac(l) !== zodiac(u) && u - l > 1e-9; i += 1) {
    const x = (l + u) / 2;
    if (hinduPhase(x) < 180) u = x; else l = x;
  }
  return (l + u) / 2;
}
const calendarYear = (t) => Math.round((t - KALI) / SID_YEAR - hinduSun(t) / 360);

function tropical(t) {
  const x = mod(((600 / 1577917828) * (t - KALI) - 0.25) + 0.5, 1) - 0.5;
  return mod(hinduSun(t) - (27 - Math.abs(108 * x)), 360);
}
const RISING = [1670 / 1800, 1795 / 1800, 1935 / 1800, 1935 / 1800, 1795 / 1800, 1670 / 1800];
function dailyMotion(t) {
  const mean = 360 / SID_YEAR;
  const anomaly = meanPos(t, ANOM_YEAR, PHASE.sunAnomaly);
  const epicycle = 14 / 360 - Math.abs(hSine(anomaly)) / 1080;
  const entry = div(anomaly, 3.75);
  const step = sineAt(entry + 1) - sineAt(entry);
  return mean * (1 + (-3438 / 225) * step * epicycle);
}
function equationOfTime(t) {
  const offset = hSine(meanPos(t, ANOM_YEAR, PHASE.sunAnomaly));
  const eq = offset * 57.3 * (14 / 360 - Math.abs(offset) / 1080);
  return ((dailyMotion(t) / 360) * (eq / 360)) * SID_YEAR;
}
function ascensional(t) {
  const lat = 23.15;
  const sinDelta = (1397 / 3438) * hSine(tropical(t));
  const diurnal = hSine(90 + hArcsin(sinDelta));
  const tan = hSine(lat) / hSine(90 + lat);
  return hArcsin(-((sinDelta * tan) / diurnal));
}
/** Sunrise at Ujjain, as a rata-die moment. */
const sunrise = memo((d) => d + 0.25 - equationOfTime(d)
  + (1577917828 / 1582237828 / 360) * (ascensional(d) + 0.25 * dailyMotion(d) * RISING[mod(div(tropical(d), 30), 6)]), 20000);

const lunar = memo((d) => {
  const rise = sunrise(d);
  const tithi = tithiAt(rise);
  const leapDay = tithi === tithiAt(sunrise(d - 1));
  const last = newMoonBefore(rise);
  const next = newMoonBefore(Math.floor(last) + 35);
  const sm = zodiac(last);
  const leap = sm === zodiac(next);
  const m = amod(sm + 1, 12);
  return { y: calendarYear(m <= 2 ? d + 180 : d) - 3044, m, leap, d: tithi, leapDay };
}, 20000);
const solar = memo((d) => {
  const critical = sunrise(d + 1);
  const m = zodiac(critical);
  let s = d - 3 - mod(Math.floor(hinduSun(critical)), 30);
  while (zodiac(sunrise(s + 1)) !== m) s += 1;
  return { y: calendarYear(critical) - 3179, m, d: d - s + 1 };
}, 20000);

const TITHI = ['Pratipadā', 'Dvitīyā', 'Tṛtīyā', 'Caturthī', 'Pañcamī', 'Ṣaṣṭhī', 'Saptamī', 'Aṣṭamī', 'Navamī', 'Daśamī', 'Ekādaśī', 'Dvādaśī', 'Trayodaśī', 'Caturdaśī'];
const TITHI_N = ['प्रतिपदा', 'द्वितीया', 'तृतीया', 'चतुर्थी', 'पञ्चमी', 'षष्ठी', 'सप्तमी', 'अष्टमी', 'नवमी', 'दशमी', 'एकादशी', 'द्वादशी', 'त्रयोदशी', 'चतुर्दशी'];
const MASA = ['Caitra', 'Vaiśākha', 'Jyeṣṭha', 'Āṣāḍha', 'Śrāvaṇa', 'Bhādrapada', 'Āśvina', 'Kārttika', 'Mārgaśīrṣa', 'Pauṣa', 'Māgha', 'Phālguna'];
const MASA_N = ['चैत्र', 'वैशाख', 'ज्येष्ठ', 'आषाढ', 'श्रावण', 'भाद्रपद', 'आश्विन', 'कार्तिक', 'मार्गशीर्ष', 'पौष', 'माघ', 'फाल्गुन'];
export const NAKSHATRA = ['Aśvinī', 'Bharaṇī', 'Kṛttikā', 'Rohiṇī', 'Mṛgaśīrṣa', 'Ārdrā', 'Punarvasu', 'Puṣya', 'Āśleṣā', 'Maghā', 'Pūrva Phalgunī', 'Uttara Phalgunī', 'Hasta', 'Citrā', 'Svātī', 'Viśākhā', 'Anurādhā', 'Jyeṣṭhā', 'Mūla', 'Pūrvāṣāḍhā', 'Uttarāṣāḍhā', 'Śravaṇa', 'Dhaniṣṭhā', 'Śatabhiṣā', 'Pūrva Bhādrapadā', 'Uttara Bhādrapadā', 'Revatī'];
const YOGA = ['Viṣkambha', 'Prīti', 'Āyuṣmān', 'Saubhāgya', 'Śobhana', 'Atigaṇḍa', 'Sukarmā', 'Dhṛti', 'Śūla', 'Gaṇḍa', 'Vṛddhi', 'Dhruva', 'Vyāghāta', 'Harṣaṇa', 'Vajra', 'Siddhi', 'Vyatīpāta', 'Varīyān', 'Parigha', 'Śiva', 'Siddha', 'Sādhya', 'Śubha', 'Śukla', 'Brahma', 'Indra', 'Vaidhṛti'];
const SAMVATSARA = ['Prabhava', 'Vibhava', 'Śukla', 'Pramoda', 'Prajāpati', 'Āṅgirasa', 'Śrīmukha', 'Bhāva', 'Yuva', 'Dhātṛ', 'Īśvara', 'Bahudhānya', 'Pramāthin', 'Vikrama', 'Vṛṣa', 'Citrabhānu', 'Svabhānu', 'Tāraṇa', 'Pārthiva', 'Vyaya', 'Sarvajit', 'Sarvadhārin', 'Virodhin', 'Vikṛta', 'Khara', 'Nandana', 'Vijaya', 'Jaya', 'Manmatha', 'Durmukha', 'Hemalamba', 'Vilamba', 'Vikārin', 'Śārvarin', 'Plava', 'Śubhakṛt', 'Śobhana', 'Krodhin', 'Viśvāvasu', 'Parābhava', 'Plavaṅga', 'Kīlaka', 'Saumya', 'Sādhāraṇa', 'Virodhakṛt', 'Paridhāvin', 'Pramādin', 'Ānanda', 'Rākṣasa', 'Anala', 'Piṅgala', 'Kālayukta', 'Siddhārthin', 'Raudra', 'Durmati', 'Dundubhi', 'Rudhirodgārin', 'Raktākṣa', 'Krodhana', 'Akṣaya'];

const JOVIAN = 1577917500 / 364224; // Āryabhaṭa's period of Jupiter, days
const jovian = (d) => amod(27 + div(d - KALI, JOVIAN / 12), 60);
const pakshaDay = (t) => (t === 15 ? 'Pūrṇimā' : t === 30 ? 'Amāvāsyā' : TITHI[mod(t - 1, 15)]);

const keyOf = (d) => {
  const l = lunar(d);
  return l.y * 26 + l.m * 2 + (l.leap ? 0 : 1);
};
const hinduSegCache = new Map();
function hinduSeg(jdn) {
  const d = jdn - RD;
  const l = lunar(d);
  const key = keyOf(d);
  let s = hinduSegCache.get(key);
  if (!s || jdn < s.start || jdn >= s.end) {
    const start = walkBack(d, l.d + 1, keyOf);
    let end = start + 28;
    while (keyOf(end) === key) end += 1;
    while (keyOf(end - 1) !== key) end -= 1;
    s = {
      start: start + RD, end: end + RD, y: l.y, m: l.m, leap: l.leap, name: `${l.leap ? 'Adhika ' : ''}${MASA[l.m - 1]}`, short: `${l.leap ? '+' : ''}${['Cai', 'Vai', 'Jye', 'Āṣā', 'Śrā', 'Bhā', 'Āśv', 'Kār', 'Mār', 'Pau', 'Māgh', 'Phā'][l.m - 1]}`, first: l.m === 1 && (l.leap || !lunar(start - 1).leap || lunar(start - 1).m !== 1), year: l.y > 0 ? `${l.y} VE` : `${1 - l.y} before VE`,
    };
    if (hinduSegCache.size > 4000) hinduSegCache.clear();
    hinduSegCache.set(key, s);
  }
  return s;
}
/** Feast on tithi t of month m, judged at an hour of the day (Ujjain time). Most
 *  look at sunrise; Dīpāvalī is an evening, Śiva's night a midnight. */
const tithiFeast = (m, t, name, note, rank = 2, hour = 6) => rule(name, note, rank, (s) => {
  if (s.m !== m || s.leap) return null;
  const guess = s.start + t - 1;
  let before = null;
  for (let j = guess - 3; j <= guess + 3; j += 1) {
    const now = tithiAt(j - RD + hour / 24);
    if (now === t) return j;
    if (mod(t - now, 30) < 15) before = j;
  }
  return before; // the tithi begins and ends between two such hours
});

export const hindu = {
  id: 'hindu',
  name: 'Hindu',
  fields(jdn) {
    const d = jdn - RD;
    return {
      solar: solar(d),
      lunar: lunar(d),
      station: div(hinduMoon(sunrise(d)), 800 / 60) + 1,
      yoga: div(mod((hinduSun(d) + hinduMoon(d)) / (800 / 60), 27), 1) + 1,
      jovian: jovian(d),
      ahargana: d - KALI,
    };
  },
  seg: hinduSeg,
  show(jdn) {
    const f = this.fields(jdn);
    const l = f.lunar;
    const s = f.solar;
    const half = l.d <= 15 ? 'Śukla' : 'Kṛṣṇa';
    const month = `${l.leap ? 'Adhika ' : ''}${MASA[l.m - 1]}`;
    const ve = l.y > 0 ? `${l.y} VE` : `${1 - l.y} before VE`;
    const ky = s.y + 3179;
    return {
      main: `${pakshaDay(l.d)}, ${half} pakṣa of ${month}, ${ve}`,
      brief: `${half} ${amod(l.d, 15)}, ${month} ${l.y > 0 ? l.y : ve}`,
      sub: [
        `${NAKSHATRA[f.station - 1]} · ${YOGA[f.yoga - 1]}`,
        `Solar: ${s.d} ${MASA[mod(s.m, 12)]}, ${s.y > 0 ? `${s.y} SE` : `${1 - s.y} before SE`}`,
        `${SAMVATSARA[f.jovian - 1]} · ${ky} KY · ${String(f.ahargana).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f')}`,
      ],
      native: `${MASA_N[l.m - 1]} ${half === 'Śukla' ? 'शुक्ल' : 'कृष्ण'} ${l.d === 15 ? 'पूर्णिमा' : l.d === 30 ? 'अमावास्या' : TITHI_N[mod(l.d - 1, 15)]}${l.y > 0 ? `, ${num.devanagari(l.y)}` : ''}`,
    };
  },
  feasts: [
    tithiFeast(1, 1, 'Ugādi · Guḍī Pāḍvā', 'New Year across the Deccan, on the first day of the bright half of Caitra.', 1),
    tithiFeast(1, 9, 'Rāma Navamī', 'Birthday of Rāma, at noon.', 2, 12),
    tithiFeast(4, 15, 'Guru Pūrṇimā', 'The full moon of teachers.', 3),
    tithiFeast(5, 23, 'Kṛṣṇa Janmāṣṭamī', 'Birthday of Kṛṣṇa, at midnight, under a waning half moon.', 1, 24),
    tithiFeast(6, 4, 'Gaṇeśa Caturthī', 'Clay elephants, ten days, then the sea.', 1, 12),
    tithiFeast(7, 10, 'Vijayadaśamī', 'Rāvaṇa burns, for the last time until next year.', 2, 14),
    tithiFeast(7, 30, 'Dīpāvalī', 'Lamps on the darkest night: the new moon of Āśvina.', 1, 19),
    tithiFeast(8, 15, 'Kārttika Pūrṇimā', 'Full moon; the ghats of Vārāṇasī are lit.', 3),
    rule('Makara Saṅkrānti', 'The Sun enters Makara. A solar feast in a lunar crowd, so it keeps almost the same Gregorian date.', 1, (s) => {
      for (let j = s.start; j < s.end; j += 1) { const x = solar(j - RD); if (x.m === 10 && x.d === 1) return j; if (x.m < 9 || x.m > 10) return null; }
      return null;
    }),
    tithiFeast(11, 29, 'Mahā Śivarātri', 'The great night of Śiva, one night before the Moon goes dark.', 2, 24),
    tithiFeast(12, 15, 'Holikā Dahana', 'Bonfires at the full moon; Holī and its colors are the morning after.', 1, 19),
    rule('Adhika māsa', 'A leap month: the Moon got through a whole month before the Sun changed sign.', 1, (s) => (s.leap ? s.start : null)),
  ],
};

// ----------------------------------------------------------------- Tamil

const TAMIL = ['Chittirai', 'Vaikāsi', 'Āṉi', 'Āḍi', 'Āvaṇi', 'Puraṭṭāsi', 'Aippasi', 'Kārttikai', 'Mārgaḻi', 'Tai', 'Māsi', 'Paṅguṉi'];
const TAMIL_N = ['சித்திரை', 'வைகாசி', 'ஆனி', 'ஆடி', 'ஆவணி', 'புரட்டாசி', 'ஐப்பசி', 'கார்த்திகை', 'மார்கழி', 'தை', 'மாசி', 'பங்குனி'];
const TAMIL_YEAR = ['பிரபவ', 'விபவ', 'சுக்ல', 'பிரமோதூத', 'பிரசோற்பத்தி', 'ஆங்கீரச', 'ஸ்ரீமுக', 'பவ', 'யுவ', 'தாது', 'ஈஸ்வர', 'வெகுதானிய', 'பிரமாதி', 'விக்ரம', 'விஷு', 'சித்திரபானு', 'சுபானு', 'தாரண', 'பார்த்திப', 'விய', 'சர்வஜித்', 'சர்வதாரி', 'விரோதி', 'விக்ருதி', 'கர', 'நந்தன', 'விஜய', 'ஜய', 'மன்மத', 'துன்முகி', 'ஹேவிளம்பி', 'விளம்பி', 'விகாரி', 'சார்வரி', 'பிலவ', 'சுபகிருது', 'சோபக்ருத்', 'க்ரோதி', 'விசுவாசுவ', 'பராபவ', 'ப்லவங்க', 'கீலக', 'சௌம்ய', 'சாதாரண', 'விரோதகிருது', 'பரிதாபி', 'பிரமாதீச', 'ஆனந்த', 'ராட்சச', 'நள', 'பிங்கள', 'காளயுக்தி', 'சித்தார்த்தி', 'ரௌத்திரி', 'துன்மதி', 'துந்துபி', 'ருத்ரோத்காரி', 'ரக்தாட்சி', 'க்ரோதன', 'அட்சய'];

const ARC = DEG / 3600;
/** Precession in longitude since J2000, degrees (Meeus, chapter 21). */
function precessed(jd) {
  const c = (jd - 2451545) / 36525;
  const eta = (47.0029 * c - 0.03302 * c * c + 0.00006 * c ** 3) * ARC;
  const P = 174.876384 * DEG + (-869.8089 * c + 0.03536 * c * c) * ARC;
  const p = (5029.0966 * c + 1.11113 * c * c + 0.000006 * c ** 3) * ARC;
  return (p + P - Math.atan2(Math.cos(eta) * Math.sin(P), Math.cos(P))) / DEG;
}
/** The Sun’s place among the stars; zero is where the equinox stood in AD 285. */
function siderealSun(jd) {
  const back = 336.13605103 - precessed(jd);
  const quick = mod(sunLonFast(jd) + back, 360);
  return Math.abs(mod(quick + 15, 30) - 15) > 0.05 ? quick : mod(sunLongitude(jd) + back, 360);
}
/** Sunset at Chennai, as a Julian date. */
function chennaiSunset(jdn) {
  const noon = jdn - 80.2707 / 360 - trueEquation(jdn);
  const tilt = Math.asin(Math.sin(23.44 * DEG) * Math.sin(sunLonFast(noon + 0.25) * DEG));
  return noon + Math.acos(-Math.tan(13.0827 * DEG) * Math.tan(tilt)) / (2 * Math.PI);
}
/** The day belongs to the sign in which its sunset finds the Sun. */
const signAt = memo((jdn) => div(siderealSun(chennaiSunset(jdn)), 30) + 1, 20000);
const tamilFields = memo((jdn) => {
  const jd = chennaiSunset(jdn);
  const lon = siderealSun(jd);
  const m = signAt(jdn);
  let s = jdn - 3 - mod(Math.floor(lon), 30);
  while (signAt(s) !== m) s += 1;
  const y = Math.round((jd - 588465.5) / 365.25636 - lon / 360) - 3179; // Śaka, elapsed
  return { y, m, d: jdn - s + 1, name: amod(y + 12, 60) };
}, 20000);
const tamilSeg = memo((start) => {
  const f = tamilFields(start);
  let end = start + 29;
  while (signAt(end) === f.m) end += 1;
  return { start, end, y: f.y, m: f.m, name: TAMIL[f.m - 1], short: ['Chi', 'Vai', 'Āṉi', 'Āḍi', 'Āva', 'Pur', 'Aip', 'Kār', 'Mār', 'Tai', 'Mās', 'Paṅ'][f.m - 1], first: f.m === 1, year: SAMVATSARA[f.name - 1] };
});
/** The day of a solar month whose evening has the full Moon in it. */
const fullMoonOf = (m, name, note, rank = 2) => rule(name, note, rank, (s) => {
  if (s.m !== m) return null;
  for (let j = s.start; j < s.end; j += 1) if (tithiAt(j - RD + 19 / 24) === 15) return j;
  return null;
});
/** First day of a month that falls on a given weekday (Monday = 0). */
const firstWeekday = (m, w, name, note, rank = 2) => rule(name, note, rank, (s) => (s.m === m ? s.start + mod(w - s.start, 7) : null));
const VAARAM = ['Tiṅkaḷ', 'Cevvāy', 'Putaṉ', 'Viyāḻaṉ', 'Veḷḷi', 'Caṉi', 'Ñāyiṟu'];
const VAARAM_EN = ['the Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'the Sun'];

export const tamil = {
  id: 'tamil',
  name: 'Tamil',
  fields: tamilFields,
  seg: (jdn) => tamilSeg(jdn - tamilFields(jdn).d + 1),
  show(jdn) {
    const f = tamilFields(jdn);
    return {
      main: `${f.d} ${TAMIL[f.m - 1]}, ${SAMVATSARA[f.name - 1]}`,
      sub: [`${VAARAM[mod(jdn, 7)]}, the day of ${VAARAM_EN[mod(jdn, 7)]}, in year ${f.name} of 60`],
      native: `${TAMIL_YEAR[f.name - 1]}௵ ${TAMIL_N[f.m - 1]}௴ ${num.tamil(f.d)}௳`,
    };
  },
  feasts: [
    rule('Puttāṇṭu', 'New Year. The first thing seen in the morning should be a tray of mangoes, gold, and a mirror.', 1, (s) => (s.m === 1 ? s.start : null)),
    rule('Āḍi Perukku', 'The eighteenth of Āḍi, when the Kaveri should be in flood. Rice is taken to the river, in colors.', 2, (s) => (s.m === 4 ? s.start + 17 : null)),
    firstWeekday(4, 1, 'First Mars day of Āḍi', 'Tuesdays and Fridays in Āḍi, the days of Mars and Venus, belong to the goddess Māriyammaṉ.', 2),
    firstWeekday(6, 5, 'First Saturn day of Puraṭṭāsi', 'All the Saturdays of this month belong to Viṣṇu, and many a kitchen turns vegetarian to be on the safe side.', 2),
    firstWeekday(8, 0, 'First Moon day of Kārttikai', 'The Mondays of this month belong to Śiva, who wears the Moon in his hair.', 3),
    fullMoonOf(8, 'Kārttikai Tīpam', 'Lamps along every wall, and a fire on the summit of Tiruvaṇṇāmalai that can be seen from thirty kilometers away.', 1),
    rule('Pongal', '«Boiling over.» New rice is cooked in new milk until it does, in thanks to the Sun, who turns north.', 1, (s) => (s.m === 10 ? s.start : null)),
    rule('Māṭṭu Pongal', 'The day after, thanks go to the cattle, who are washed, painted, and garlanded.', 3, (s) => (s.m === 10 ? s.start + 1 : null)),
    fullMoonOf(10, 'Taippūcam', 'Full Moon for Murugaṉ, carried up the hill at Paḻaṉi and up 272 steps at the Batu Caves.', 2),
    fullMoonOf(12, 'Paṅguṉi Uttiram', 'The full Moon on which the gods are said to have married. Several of them, at any rate.', 2),
  ],
};

// --------------------------------------------------------------- Tibetan

const TIB_EPOCH = -46410; // rata die of 7 December −127, Gregorian
const sunEq = (a) => {
  if (a > 6) return -sunEq(a - 6);
  if (a > 3) return sunEq(6 - a);
  const T = [0, 6 / 60, 10 / 60, 11 / 60];
  const f = Math.floor(a);
  return f === a ? T[a] : (a - f) * T[f + 1] + (f + 1 - a) * T[f];
};
const moonEq = (a) => {
  if (a > 14) return -moonEq(a - 14);
  if (a > 7) return moonEq(14 - a);
  const T = [0, 5, 10, 15, 19, 22, 24, 25].map((x) => x / 60);
  const f = Math.floor(a);
  return f === a ? T[a] : (a - f) * T[f + 1] + (f + 1 - a) * T[f];
};
/** Rata die of a Tibetan date. */
function tibToRd(y, m, leap, d, leapDay) {
  const months = Math.floor((804 * (y - 1) + 67 * m + (leap ? -65 : 0) + 64) / 65);
  const days = 30 * months + d;
  const mean = (days * 11135) / 11312 - 30 + (leapDay ? 0 : -1) + 1071 / 1616;
  const sa = mod((days * 13 + 2117) / 4824, 1);
  const la = mod((days * 3781) / 105840 + 2837 / 15120, 1);
  return Math.floor(TIB_EPOCH + mean - sunEq(12 * sa) + moonEq(28 * la) + 1e-9);
}
const tibFields = memo((d) => {
  let y0 = Math.ceil((d - TIB_EPOCH) / (365 + 4975 / 18382));
  while (d >= tibToRd(y0 + 1, 1, false, 1, false)) y0 += 1;
  while (d < tibToRd(y0, 1, false, 1, false)) y0 -= 1;
  let m0 = 1;
  while (d >= tibToRd(y0, m0 + 1, false, 1, false)) m0 += 1;
  let d0 = d - tibToRd(y0, m0, false, 1, false) - 2;
  while (d >= tibToRd(y0, m0, false, d0 + 1, false)) d0 += 1;
  const leap = d0 > 30;
  const dd = amod(d0, 30);
  const m = amod(dd > d0 ? m0 - 1 : leap ? m0 + 1 : m0, 12);
  const y = dd > d0 && m0 === 1 ? y0 - 1 : leap && m0 === 12 ? y0 + 1 : y0;
  return { y, m, leap, d: dd, leapDay: d === tibToRd(y, m, leap, dd, true) };
}, 20000);

const TIB = ['mchu', 'dbo', 'nag pa', 'sa ga', 'snron', 'chu stod', 'gro bzhin', 'khrums stod', 'dbyug pa', 'smin drug', 'mgo', 'rgyal'];
const TIB_N = ['མཆུ', 'དབོ', 'ནག་པ', 'ས་ག', 'སྣྲོན', 'ཆུ་སྟོད', 'གྲོ་བཞིན', 'ཁྲུམས་སྟོད', 'དབྱུག་པ', 'སྨིན་དྲུག', 'མགོ', 'རྒྱལ'];
const TIB_EL = ['shing', 'me', 'sa', 'lcags', 'chu'];
const TIB_AN = ['byi ba', 'glang', 'stag', 'yos', 'ʼbrug', 'sbrul', 'rta', 'lug', 'sprel', 'bya', 'khyi', 'phag'];
const TIB_EL_N = ['ཤིང', 'མེ', 'ས', 'ལྕགས', 'ཆུ'];
const TIB_AN_N = ['བྱི་བ', 'གླང', 'སྟག', 'ཡོས', 'འབྲུག', 'སྦྲུལ', 'རྟ', 'ལུག', 'སྤྲེལ', 'བྱ', 'ཁྱི', 'ཕག'];
export function tibetanYear(y) {
  const n = y - 127 - 4; // 0 = wood-mouse
  const el = div(mod(n, 10), 2);
  const sex = mod(n, 2) ? 'mo' : 'pho';
  return { wylie: `${TIB_EL[el]} ${sex} ${TIB_AN[mod(n, 12)]}`, native: `${TIB_EL_N[el]}་${sex === 'pho' ? 'ཕོ' : 'མོ'}་${TIB_AN_N[mod(n, 12)]}` };
}
const tibKey = (d) => {
  const t = tibFields(d);
  return t.y * 26 + t.m * 2 + (t.leap ? 0 : 1);
};
const tibSegCache = new Map();
function tibetanSeg(jdn) {
  const d = jdn - RD;
  const t = tibFields(d);
  const key = tibKey(d);
  let s = tibSegCache.get(key);
  if (!s) {
    const start = walkBack(d, t.d + 1, tibKey);
    let end = start + 28;
    while (tibKey(end) === key) end += 1;
    while (tibKey(end - 1) !== key) end -= 1;
    s = { start: start + RD, end: end + RD, y: t.y, m: t.m, leap: t.leap, name: `${t.leap ? 'leap ' : ''}${TIB[t.m - 1]}`, short: `${t.leap ? '+' : ''}${TIB[t.m - 1].split(' ')[0]}`, year: `${t.y}` };
    s.first = t.m === 1 && !(tibFields(start - 1).m === 1);
    if (tibSegCache.size > 4000) tibSegCache.clear();
    tibSegCache.set(key, s);
  }
  return s;
}
/** The year opens with its first month, even in the years when that one is a leap month. */
const newYear = (name, note) => rule(name, note, 1, (s) => (s.first ? s.start : null));
const tibFeast = (m, dd, name, note, rank = 2) => rule(name, note, rank, (s) => {
  if (s.m !== m || s.leap) return null;
  let j = Math.max(s.start, s.start + dd - 4);
  while (j < s.end - 1 && tibFields(j - RD).d < dd) j += 1;
  return j;
});

export const tibetan = {
  id: 'tibetan',
  name: 'Tibetan',
  fields: (jdn) => tibFields(jdn - RD),
  seg: tibetanSeg,
  show(jdn) {
    const t = tibFields(jdn - RD);
    const y = tibetanYear(t.y);
    const g = t.y - 127; // Gregorian year in which this Tibetan year began
    const counts = [t.y, g - 254, g - 1026].filter((n) => n > 0);
    return {
      main: `${t.d}${t.leapDay ? ' (doubled)' : ''} ${t.leap ? 'leap ' : ''}${TIB[t.m - 1]}, ${y.wylie}`,
      sub: counts.length ? [counts.join(' or ')] : [`${1 - t.y} before the first king`],
      native: `${y.native} ལོ ${TIB_N[t.m - 1]} ཟླ ${num.tibetan(t.d)}`,
    };
  },
  feasts: [
    newYear('Losar', 'Lo gsar, «year new.»'),
    tibFeast(1, 15, 'Chötrül Düchen', 'Fifteen days of miracles end in a night of butter lamps.'),
    tibFeast(4, 15, 'Saga Dawa Düchen', 'Birth, enlightenment, and passing of the Buddha, on one full moon. The merit of any deed is multiplied.', 1),
    tibFeast(6, 4, 'Chökhor Düchen', 'The first turning of the wheel of Dharma.'),
    tibFeast(9, 22, 'Lhabab Düchen', 'The Buddha comes back down from heaven.'),
    tibFeast(12, 29, 'Gutor', 'The old year is driven out; whoever finds the coal in his dumpling has the black heart.'),
  ],
};

// ------------------------------------------------------------- Mongolian

// Tögs buyant zurkhai, «the very virtuous reckoning,» worked out by Ishbaljir from
// an epoch of 1747. The formulas are those of Svante Janson, Tibetan Calendar
// Mathematics (arXiv 1401.6285), sections 5 and 7 and appendix A.3.
const M1 = 167025 / 5656; // mean lunar month, days
const S1 = 65 / 804; // the Sun in one of them, turns
const A1 = 253 / 3528; // the Moon’s anomaly in one of them, turns
const M0 = 2359237 + 2603 / 2828;
const S0 = 397 / 402;
const A0 = 1523 / 1764;
/** Day on which lunar day d of month n (counted from 1747) comes to its end. */
const monJdn = (n, d) => Math.floor(n * M1 + (d * M1) / 30 + M0
  + moonEq(28 * mod(n * A1 + d / 28 + A0, 1)) - sunEq(12 * mod(n * S1 + (d * S1) / 30 + S0 - 0.25, 1)) + 1e-9);
const monMonth = (n) => {
  const x = Math.ceil((65 * n + 172) / 67);
  const m = amod(x, 12);
  const r = mod(65 * n + 172, 67);
  return { y: (x - m) / 12 + 1747, m, leap: r === 1 || r === 2 };
};
const monFields = memo((jdn) => {
  let k = Math.floor(((jdn - M0) / M1) * 30) - 2; // lunar days since the epoch
  const end = (i) => monJdn(div(i - 1, 30), amod(i, 30));
  while (end(k) >= jdn) k -= 1;
  while (end(k) < jdn) k += 1;
  const n = div(k - 1, 30);
  return { n, ...monMonth(n), d: amod(k, 30), leapDay: end(k) > jdn };
}, 20000);
const monSeg = memo((n) => {
  const { y, m, leap } = monMonth(n);
  return {
    start: monJdn(n - 1, 30) + 1, end: monJdn(n, 30) + 1, y, m, leap, name: `${leap ? 'leap ' : ''}${MON[m - 1]}`, short: `${leap ? '+' : ''}${['Tsag', 'Kho', 'Gur', 'Dör', 'Tav', 'Zur', 'Dol', 'Nai', 'Yes', 'Arav', 'A neg', 'A kho'][m - 1]}`, first: m === 1 && (leap || !monMonth(n - 1).leap || monMonth(n - 1).m !== 1), year: `${y}`,
  };
});
const MON = ['Tsagaan', 'Khoyordugaar', 'Guravdugaar', 'Dörövdügeer', 'Tavdugaar', 'Zurgaadugaar', 'Doloodugaar', 'Naimdugaar', 'Yesdügeer', 'Aravdugaar', 'Arvannegdügeer', 'Arvankhoyordugaar'];
const MON_N = ['ᠴᠠᠭᠠᠨ', 'ᠬᠣᠶᠠᠳᠤᠭᠠᠷ', 'ᠭᠤᠷᠪᠠᠳᠤᠭᠠᠷ', 'ᠳᠥᠷᠪᠡᠳᠦᠭᠡᠷ', 'ᠲᠠᠪᠤᠳᠤᠭᠠᠷ', 'ᠵᠢᠷᠭᠤᠳᠤᠭᠠᠷ', 'ᠳᠣᠯᠣᠳᠤᠭᠠᠷ', 'ᠨᠠᠢᠮᠠᠳᠤᠭᠠᠷ', 'ᠶᠢᠰᠦᠳᠦᠭᠡᠷ', 'ᠠᠷᠪᠠᠳᠤᠭᠠᠷ', 'ᠠᠷᠪᠠᠨ ᠨᠢᠭᠡᠳᠦᠭᠡᠷ', 'ᠠᠷᠪᠠᠨ ᠬᠣᠶᠠᠳᠤᠭᠠᠷ'];
const MON_COLOR = [['Khökh', 'blue'], ['Khökhögchin', 'bluish'], ['Ulaan', 'red'], ['Ulaagchin', 'reddish'], ['Shar', 'yellow'], ['Sharagchin', 'yellowish'], ['Tsagaan', 'white'], ['Tsagaagchin', 'whitish'], ['Khar', 'black'], ['Kharagchin', 'blackish']];
const MON_BEAST = [['khulgana', 'mouse'], ['ükher', 'ox'], ['bar', 'tiger'], ['tuulai', 'hare'], ['luu', 'dragon'], ['mogoi', 'snake'], ['mori', 'horse'], ['khoni', 'sheep'], ['bich', 'monkey'], ['takhia', 'hen'], ['nokhoi', 'dog'], ['gakhai', 'pig']];
const NTH_M = ['White Month, the first', 'second month', 'third month', 'fourth month', 'fifth month', 'sixth month', 'seventh month', 'eighth month', 'ninth month', 'tenth month', 'eleventh month', 'twelfth month'];
const monFeast = (m, dd, name, note, rank = 2) => rule(name, note, rank, (s) => {
  if (s.m !== m || s.leap) return null;
  let j = Math.max(s.start, s.start + dd - 3);
  while (j < s.end - 1 && monFields(j).d < dd) j += 1;
  return j;
});

export const mongolian = {
  id: 'mongolian',
  name: 'Mongolian',
  fields: monFields,
  seg: (jdn) => monSeg(monFields(jdn).n),
  show(jdn) {
    const f = monFields(jdn);
    const color = MON_COLOR[mod(f.y - 4, 10)];
    const beast = MON_BEAST[mod(f.y - 4, 12)];
    return {
      main: `${f.d}${f.leapDay ? ' (doubled)' : ''} ${f.leap ? 'leap ' : ''}${MON[f.m - 1]} sar, ${color[0]} ${beast[0]}`,
      brief: `${f.d} ${f.leap ? '+' : ''}${MON[f.m - 1]}, ${beast[0]}`,
      sub: [`Day ${f.d} of the ${NTH_M[f.m - 1]}, in the year of the ${color[1]} ${beast[1]}`],
      native: `${MON_N[f.m - 1]} ᠰᠠᠷ᠎ᠠ ${num.mongolian(f.d)}`,
    };
  },
  feasts: [
    newYear('Tsagaan Sar', '«White Month.» Three days of dumplings, by the thousand, and snuff bottles offered with both hands. One first calls on the oldest person one knows.'),
    monFeast(4, 15, 'Buddha’s Day', 'Birth, enlightenment, and passing, at one full Moon.', 2),
    monFeast(10, 1, 'Genghis Khan’s birthday', 'The first day of the first month of winter. A public holiday since 2012, on a date nobody recorded at the time.', 1),
    rule('Bituun', '«Closed.» The last night of the year has no Moon, and everybody eats until they are closed as well.', 2, (s) => (s.m === 12 && !s.leap ? s.end - 1 : null)),
  ],
};

// -------------------------------------------------------------- Balinese

const WUKU = ['Sinta', 'Landep', 'Ukir', 'Kulantir', 'Taulu', 'Gumbreg', 'Wariga', 'Warigadian', 'Jukungwangi', 'Sungsang', 'Dungulan', 'Kuningan', 'Langkir', 'Medangsia', 'Pujut', 'Pahang', 'Krulut', 'Merakih', 'Tambir', 'Medangkungan', 'Matal', 'Uye', 'Menail', 'Parangbakat', 'Bala', 'Ugu', 'Wayang', 'Kelawu', 'Dukut', 'Watugunung'];
const BALI = {
  2: ['Menga', 'Pepet'],
  3: ['Pasah', 'Beteng', 'Kajeng'],
  4: ['Sri', 'Laba', 'Jaya', 'Menala'],
  5: ['Umanis', 'Paing', 'Pon', 'Wage', 'Keliwon'],
  6: ['Tungleh', 'Aryang', 'Urukung', 'Paniron', 'Was', 'Maulu'],
  7: ['Redite', 'Coma', 'Anggara', 'Buda', 'Wraspati', 'Sukra', 'Saniscara'],
  8: ['Sri', 'Indra', 'Guru', 'Yama', 'Ludra', 'Brahma', 'Kala', 'Uma'],
  9: ['Dangu', 'Jangur', 'Gigis', 'Nohan', 'Ogan', 'Erangan', 'Urungan', 'Tulus', 'Dadi'],
  10: ['Pandita', 'Pati', 'Suka', 'Duka', 'Sri', 'Manuh', 'Manusa', 'Raja', 'Dewa', 'Raksasa'],
};
/** Position in the 210-day pawukon, 0 … 209, and the ten simultaneous weeks. */
export function pawukon(jdn) {
  const p = mod(jdn - 146, 210);
  const five = amod(p + 2, 5);
  const seven = mod(p, 7) + 1;
  const ten = mod(1 + [5, 9, 7, 4, 8][five - 1] + [5, 4, 3, 7, 8, 6, 9][seven - 1], 10);
  const eight = mod(Math.max(6, 4 + mod(p - 70, 210)), 8) + 1;
  return {
    day: p, week: div(p, 7) + 1, 1: ten % 2 === 0, 2: amod(ten, 2), 3: mod(p, 3) + 1, 4: amod(eight, 4), 5: five, 6: mod(p, 6) + 1, 7: seven, 8: eight, 9: mod(Math.max(0, p - 3), 9) + 1, 10: ten,
  };
}
const atDay = (p, name, note, rank = 2) => rule(name, note, rank, (s) => (div(p, 7) + 1 === s.m ? s.start + mod(p, 7) : null));
export const balinese = {
  id: 'balinese',
  name: 'Balinese pawukon',
  fields: pawukon,
  seg(jdn) {
    const p = pawukon(jdn);
    const start = jdn - mod(p.day, 7);
    return { start, end: start + 7, m: p.week, y: div(jdn - 146, 210), name: WUKU[p.week - 1], short: WUKU[p.week - 1].slice(0, 4), first: p.week === 1, year: 'pawukon' };
  },
  show(jdn) {
    const p = pawukon(jdn);
    const names = [BALI[2][p[2] - 1], BALI[3][p[3] - 1], BALI[4][p[4] - 1], BALI[5][p[5] - 1], BALI[6][p[6] - 1],
      `${BALI[7][p[7] - 1]} of ${WUKU[p.week - 1]}`, BALI[8][p[8] - 1], BALI[9][p[9] - 1], BALI[10][mod(p[10] - 1, 10)]];
    return {
      main: `${p[1] ? 'Luang, ' : ''}${names.join(', ')}`,
      sub: [`Day ${p.day + 1} of 210`],
      brief: `${BALI[7][p[7] - 1]} ${BALI[5][p[5] - 1]}, ${WUKU[p.week - 1]}`,
    };
  },
  feasts: [
    atDay(209, 'Saraswati', 'Last day of the cycle, given to the goddess of learning. Books are blessed and, by custom, left closed.', 1),
    atDay(0, 'Banyu Pinaruh', 'First day of the cycle, named for water and knowledge: a bath in the sea before sunrise.', 2),
    atDay(3, 'Pagerwesi', '«Iron fence,» to keep in what Saraswati has given.'),
    atDay(13, 'Tumpek Landep', 'Offerings to sharp metal: once the kris, now also the car and the motorbike.', 1),
    atDay(48, 'Tumpek Wariga', 'Offerings to the trees, twenty-five days before Galungan, when the fruit will be needed.', 2),
    atDay(73, 'Galungan', 'The ancestors come to visit, under bamboo poles that arch over every road.', 1),
    atDay(83, 'Kuningan', 'Ten days later the ancestors go home.', 1),
    atDay(153, 'Tumpek Uye', 'A day for animals, who are sprinkled with holy water.', 3),
    atDay(188, 'Tumpek Wayang', 'A day for the shadow puppets.', 3),
  ],
};
