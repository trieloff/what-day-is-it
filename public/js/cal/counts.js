// Calendars that count and do not look up: Maya, Aztec, Akan.

import { mod, amod, div, memo } from './math.js';
import { on, rule } from './solar.js';
import * as num from './numerals.js';

// ------------------------------------------------------------------ Maya

export const MAYA_EPOCH = 584283; // 11 August 3114 BC, Gregorian (GMT correlation)
const HAAB = ['Pop', 'Uo', 'Zip', 'Zotz', 'Tzec', 'Xul', 'Yaxkin', 'Mol', 'Chen', 'Yax', 'Zac', 'Ceh', 'Mac', 'Kankin', 'Muan', 'Pax', 'Kayab', 'Cumku', 'Uayeb'];
const TZOLKIN = ['Imix', 'Ik', 'Akbal', 'Kan', 'Chicchan', 'Cimi', 'Manik', 'Lamat', 'Muluc', 'Oc', 'Chuen', 'Eb', 'Ben', 'Ix', 'Men', 'Cib', 'Caban', 'Etznab', 'Cauac', 'Ahau'];

export const longCount = (jdn) => {
  const n = jdn - MAYA_EPOCH;
  return [div(n, 144000), mod(div(n, 7200), 20), mod(div(n, 360), 20), mod(div(n, 20), 18), mod(n, 20)];
};
const haabDay = (jdn) => mod(jdn - MAYA_EPOCH + 348, 365);
export const tzolkin = (jdn) => ({ n: amod(jdn - MAYA_EPOCH + 4, 13), s: mod(jdn - MAYA_EPOCH + 19, 20) });

const haabSeg = memo((start) => {
  const m = div(haabDay(start), 20) + 1;
  return {
    start, end: start + (m === 19 ? 5 : 20), m, y: div(start - MAYA_EPOCH + 348, 365), name: HAAB[m - 1], short: HAAB[m - 1].slice(0, 4), first: m === 1, stub: m === 19, year: longCount(start).slice(0, 3).join('.'),
  };
});
export const maya = {
  id: 'maya',
  name: 'Maya',
  fields: (jdn) => ({ long: longCount(jdn), haab: [div(haabDay(jdn), 20) + 1, mod(haabDay(jdn), 20)], tzolkin: [tzolkin(jdn).n, tzolkin(jdn).s + 1] }),
  seg: (jdn) => haabSeg(jdn - mod(haabDay(jdn), 20)),
  show(jdn) {
    const lc = longCount(jdn);
    const h = haabDay(jdn);
    const t = tzolkin(jdn);
    const before = jdn < MAYA_EPOCH;
    return {
      main: before ? `${MAYA_EPOCH - jdn} days before 13.0.0.0.0` : (lc[0] === 0 ? [13, ...lc.slice(1)] : lc).join('.'),
      sub: [`${mod(h, 20)} ${HAAB[div(h, 20)]}, ${t.n} ${TZOLKIN[t.s]}`],
      native: before ? undefined : lc.map((x) => num.maya(x)).join(' '),
    };
  },
  feasts: [
    on(1, 1, 'Seating of Pop', 'The 365-day year begins with day zero: 0 Pop, the month being «seated.»', 1),
    on(19, 1, 'Uayeb', 'Five days without a name, and without luck.', 1),
    rule('8 Chuen', 'Wajxaqib’ B’atz’, New Year of the 260-day count, which has never stopped in the highlands of Guatemala.', 1, (s) => {
      const d = s.start + mod(tzolkinIndex(8, 10) - mod(s.start - MAYA_EPOCH + 159, 260), 260);
      return d < s.end ? d : null;
    }),
    rule('End of a tun', 'A round 360 days.', 3, (s) => {
      const d = s.start + mod(-(s.start - MAYA_EPOCH), 360);
      return d < s.end && mod(d - MAYA_EPOCH, 7200) !== 0 ? d : null;
    }),
    rule('End of a katun', 'Twenty tuns, or 7 200 days: a stone would be raised for it.', 1, (s) => {
      const d = s.start + mod(-(s.start - MAYA_EPOCH), 7200);
      return d < s.end ? d : null;
    }),
  ],
};
/** Index 0 … 259 of the day n·sign (sign 0-based) counted from 1 Imix. */
function tzolkinIndex(n, sign) {
  return mod(n - 1 + 39 * (n - 1 - sign), 260);
}

// ----------------------------------------------------------------- Aztec

const TONAL_EPOCH = 2276828; // 13 August 1521, Julian: 1 Coatl, the fall of Tenochtitlan
const XIHUITL_EPOCH = TONAL_EPOCH - 201;
const VEINTENA = ['Izcalli', 'Atlcahualo', 'Tlacaxipehualiztli', 'Tozoztontli', 'Huei Tozoztli', 'Toxcatl', 'Etzalcualiztli', 'Tecuilhuitontli', 'Huei Tecuilhuitl', 'Tlaxochimaco', 'Xocotlhuetzi', 'Ochpaniztli', 'Teotleco', 'Tepeilhuitl', 'Quecholli', 'Panquetzaliztli', 'Atemoztli', 'Tititl', 'Nemontemi'];
const TONALLI = ['Cipactli', 'Ehēcatl', 'Calli', 'Cuetzpalin', 'Cōātl', 'Miquiztli', 'Mazātl', 'Tōchtli', 'Ātl', 'Itzcuīntli', 'Ozomahtli', 'Malīnalli', 'Ācatl', 'Ocēlōtl', 'Cuāuhtli', 'Cōzcacuāuhtli', 'Ōllin', 'Tecpatl', 'Quiyahuitl', 'Xōchitl'];
const TONAL_EN = ['Crocodile', 'Wind', 'House', 'Lizard', 'Serpent', 'Death', 'Deer', 'Rabbit', 'Water', 'Dog', 'Monkey', 'Grass', 'Reed', 'Jaguar', 'Eagle', 'Vulture', 'Movement', 'Flint', 'Rain', 'Flower'];

const xihuitl = (jdn) => mod(jdn - XIHUITL_EPOCH, 365);
export const tonalli = (jdn) => ({ n: amod(jdn - TONAL_EPOCH + 1, 13), s: mod(jdn - TONAL_EPOCH + 4, 20) });
/** The year is named for the day-sign of the last day of its eighteenth month. */
export const aztecYear = (jdn) => tonalli(jdn - xihuitl(jdn) + 359);

const xihSeg = memo((start) => {
  const m = div(xihuitl(start), 20) + 1;
  const y = aztecYear(start);
  return {
    start, end: start + (m === 19 ? 5 : 20), m, y: div(start - XIHUITL_EPOCH, 365), name: VEINTENA[m - 1], short: ['Izc', 'Atlc', 'Tlac', 'Tozo', 'H Toz', 'Toxc', 'Etza', 'Tecu', 'H Tec', 'Tlax', 'Xoco', 'Ochp', 'Teot', 'Tepe', 'Quec', 'Panq', 'Atem', 'Titi', '+'][m - 1], first: m === 1, stub: m === 19, year: `${y.n} ${TONALLI[y.s]}`,
  };
});
const veintena = (m, name, note, rank = 2) => on(m, 1, name, note, rank);
export const aztec = {
  id: 'aztec',
  name: 'Aztec',
  fields: (jdn) => ({ xihuitl: [div(xihuitl(jdn), 20) + 1, mod(xihuitl(jdn), 20) + 1], tonalli: [tonalli(jdn).n, tonalli(jdn).s + 1], year: [aztecYear(jdn).n, aztecYear(jdn).s + 1] }),
  seg: (jdn) => xihSeg(jdn - mod(xihuitl(jdn), 20)),
  show(jdn) {
    const x = xihuitl(jdn);
    const t = tonalli(jdn);
    const y = aztecYear(jdn);
    return {
      main: `${VEINTENA[div(x, 20)]} ${mod(x, 20) + 1}, ${t.n} ${TONALLI[t.s]}`,
      sub: [`${t.n} ${TONAL_EN[t.s]}, in the year ${y.n} ${TONAL_EN[y.s]}`],
    };
  },
  feasts: [
    veintena(1, 'Izcalli', '«Growth.» Every fourth year the children had their ears pierced and were stretched to make them tall.', 1),
    veintena(3, 'Tlacaxipehualiztli', '«The flaying of men,» for Xipe Totec. The name is a fair summary.'),
    veintena(6, 'Toxcatl', 'A young man who had lived a year as the god Tezcatlipoca climbed the temple steps, breaking a flute on each.', 1),
    veintena(12, 'Ochpaniztli', '«Sweeping of the roads»: houses, streets and temples, all of it.'),
    veintena(16, 'Panquetzaliztli', '«Raising of banners,» the great feast of Huitzilopochtli.', 1),
    veintena(19, 'Nemontemi', 'Five surplus days on which nothing useful was attempted.', 1),
    rule('Binding of the years', 'After 52 years all fires are put out, and everyone waits to see whether the world goes on.', 1, (s) => (s.m === 19 && aztecYear(s.start - 1).n === 2 && aztecYear(s.start - 1).s === 12 ? s.end - 1 : null)),
  ],
};

// ------------------------------------------------------------------ Akan

const PREFIX = ['Nwona', 'Nkyi', 'Kuru', 'Kwa', 'Mono', 'Fo'];
const STEM = ['Wukuo', 'Yaw', 'Fie', 'Memene', 'Kwasi', 'Dwo', 'Bene'];
const AKAN_EPOCH = 1721425 + 37;
export const akanDay = (jdn) => ({ p: amod(jdn - AKAN_EPOCH, 6), s: amod(jdn - AKAN_EPOCH, 7) });
/** Position in the forty-two days, 0 = Fodwo, the day on which the cycle is said to open. */
export const adaduanan = (jdn) => mod(jdn - AKAN_EPOCH - 6, 42);
const BORN = { 1: ['Kwaku', 'Akua'], 2: ['Yaw', 'Yaa'], 3: ['Kofi', 'Afua'], 4: ['Kwame', 'Ama'], 5: ['Kwasi', 'Akosua'], 6: ['Kwadwo', 'Adwoa'], 7: ['Kwabena', 'Abena'] };

const at42 = (n, name, note, rank = 2) => rule(name, note, rank, (s) => s.start + n);
export const akan = {
  id: 'akan',
  name: 'Akan',
  fields: (jdn) => akanDay(jdn),
  seg(jdn) {
    const a = adaduanan(jdn);
    const start = jdn - a;
    return { start, end: start + 42, m: 1, y: div(jdn - AKAN_EPOCH - 6, 42), name: 'Adaduanan', short: '42', first: false, year: '' };
  },
  show(jdn) {
    const d = akanDay(jdn);
    const [he, she] = BORN[d.s];
    return {
      main: `${PREFIX[d.p - 1]}${STEM[d.s - 1].toLowerCase()}`,
      sub: [`Day ${adaduanan(jdn) + 1} of 42; a child born today is ${he} or ${she}`],
    };
  },
  feasts: [
    at42(0, 'Fodwo', 'Opens the forty-two days, and is one of four on which nobody farms.', 3),
    at42(9, 'Awukudae', 'The Wednesday Adae: libations on the blackened stools of dead chiefs.'),
    at42(18, 'Fofie', 'A Friday for the spirits of rivers and caves.', 3),
    at42(27, 'Akwasidae', 'The Sunday Adae, for the ancestors. No funeral is held, and no news of a death may reach a chief.', 1),
  ],
};
