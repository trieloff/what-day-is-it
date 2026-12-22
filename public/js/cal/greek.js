// Two Greek calendars out of some hundreds: the one Athens kept, and the one
// Alexander's successors carried to the Indus.
//
// The Attic months are computed, as Greek astronomers computed them. The city's own
// magistrates were less particular, and what they did to the months cannot be computed.

import { mod, div, memo, jdnToGregorian } from './math.js';
import { crescentMonths } from './crescent.js';
import { juneSolstice, lunationAt, fullMoon } from '../astro.js';
import { babylonianSeg } from './lunar.js';
import { on, rule } from './solar.js';
import * as num from './numerals.js';

// ----------------------------------------------------------------- Attic

const athens = crescentMonths({ lat: 37.9715, lon: 23.7257, h: 150 }); // the Acropolis
const OLYMPIAD = -775; // the first Olympic year began in the summer of 776 BC

const ATT = ['Hekatombaion', 'Metageitnion', 'Boedromion', 'Pyanepsion', 'Maimakterion', 'Poseideon',
  'Gamelion', 'Anthesterion', 'Elaphebolion', 'Mounichion', 'Thargelion', 'Skirophorion'];
const ATT_SHORT = ['Hek', 'Met', 'Boe', 'Pya', 'Mai', 'Pos', 'Gam', 'Ant', 'Ela', 'Mou', 'Tha', 'Ski'];
/** In the genitive, and in the spelling of the stones rather than of the books. */
const ATT_N = ['ΕΚΑΤΟΜΒΑΙΩΝΟΣ', 'ΜΕΤΑΓΕΙΤΝΙΩΝΟΣ', 'ΒΟΗΔΡΟΜΙΩΝΟΣ', 'ΠΥΑΝΟΨΙΩΝΟΣ', 'ΜΑΙΜΑΚΤΗΡΙΩΝΟΣ', 'ΠΟΣΙΔΕΩΝΟΣ',
  'ΓΑΜΗΛΙΩΝΟΣ', 'ΑΝΘΕΣΤΗΡΙΩΝΟΣ', 'ΕΛΑΦΗΒΟΛΙΩΝΟΣ', 'ΜΟΥΝΙΧΙΩΝΟΣ', 'ΘΑΡΓΗΛΙΩΝΟΣ', 'ΣΚΙΡΟΦΟΡΙΩΝΟΣ'];

/** Number of the month Hekatombaion of the year that begins in the summer of `y`:
 *  the first one whose crescent shows after the solstice. */
const hekatombaion = memo((y) => {
  const solstice = juneSolstice(y);
  let k = lunationAt(solstice);
  while (athens.start(k) - 0.8 <= solstice) k += 1; // the evening before day one
  return k;
});
const atticYearOf = (k, jdn) => {
  let y = jdnToGregorian(jdn).y;
  while (hekatombaion(y) > k) y -= 1;
  while (hekatombaion(y + 1) <= k) y += 1;
  return y;
};
/** «Ol. 701.2»: the second year of the seven hundred and first Olympiad. */
const olympiad = (y) => (y > 0 ? `Ol. ${div(y - 1, 4) + 1}.${mod(y - 1, 4) + 1}` : `${1 - y} before Ol.`);

const atticSegOf = memo((k) => {
  const start = athens.start(k);
  const summer = atticYearOf(k, start);
  const y = summer - OLYMPIAD + 1;
  const hek = hekatombaion(summer);
  const long = hekatombaion(summer + 1) - hek === 13;
  const pos = k - hek + 1;
  const leap = long && pos === 7;
  const m = long && pos > 6 ? pos - 1 : pos;
  return {
    start, end: athens.start(k + 1), y, m, leap, name: `${ATT[m - 1]}${leap ? ' II' : ''}`, short: `${ATT_SHORT[m - 1]}${leap ? ' II' : ''}`, first: pos === 1, year: olympiad(y),
  };
});
const atticSeg = (jdn) => atticSegOf(athens.monthOf(jdn));

// The month waxes, stands, and wanes, and the last third of it is counted down.
const RANK = ['', '', 'deutera', 'trite', 'tetras', 'pempte', 'hekte', 'hebdome', 'ogdoe', 'enate', 'dekate'];
const NTH = ['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const RANK_N = ['', '', 'ΔΕΥΤΕΡΑΙ', 'ΤΡΙΤΗΙ', 'ΤΕΤΡΑΔΙ', 'ΠΕΜΠΤΗΙ', 'ΕΚΤΗΙ', 'ΕΒΔΟΜΗΙ', 'ΟΓΔΟΗΙ', 'ΕΝΑΤΗΙ', 'ΔΕΚΑΤΗΙ'];
/** What an Athenian called day d of a month of `len` days: [Greek, translation, inscription]. */
export function atticDay(d, len = 30) {
  if (d === 1) return ['noumenia', 'the new Moon', 'ΝΟΥΜΗΝΙΑΙ'];
  if (d === len) return ['hene kai nea', 'the old and the new', 'ΕΝΗΙ ΚΑΙ ΝΕΑΙ'];
  if (d <= 10) return [`${RANK[d]} histamenou`, `the ${NTH[d]} of the waxing Moon`, `${RANK_N[d]} ΙΣΤΑΜΕΝΟΥ`];
  if (d === 11) return ['hendekate', 'the eleventh', 'ΕΝΔΕΚΑΤΗΙ'];
  if (d === 12) return ['dodekate', 'the twelfth', 'ΔΩΔΕΚΑΤΗΙ'];
  if (d < 20) return [`${RANK[d - 10]} epi deka`, `the ${NTH[d - 10]} after ten`, `${RANK_N[d - 10]} ΕΠΙ ΔΕΚΑ`];
  if (d === 20) return ['dekate protera', 'the earlier tenth', 'ΔΕΚΑΤΗΙ ΠΡΟΤΕΡΑΙ'];
  if (d === 21) return ['dekate hystera', 'the later tenth', 'ΔΕΚΑΤΗΙ ΥΣΤΕΡΑΙ'];
  const n = 31 - d; // in a month of 29 days it is the second that falls out
  return [`${RANK[n]} phthinontos`, `the ${NTH[n]} of the waning Moon`, `${RANK_N[n]} ΦΘΙΝΟΝΤΟΣ`];
}
/** The Olympic Games stood at the second full Moon after the solstice, every fourth year. */
const games = memo((summer) => {
  const solstice = juneSolstice(summer);
  const k = lunationAt(solstice);
  return Math.floor(fullMoon(fullMoon(k) > solstice ? k + 1 : k + 2) + 0.5);
});
/** What Hesiod advises, Works and Days 765 to 821. The days he leaves out bring nothing. */
export const HESIOD = {
  1: 'a holy day',
  4: 'bring home a bride, open a jar, begin a ship',
  5: 'stay out of trouble; the Furies are about',
  6: 'geld kids and fence the sheepfold; boys born today will be fond of lies',
  7: 'a holy day; Leto bore Apollo on it',
  8: 'geld the boar and the bull',
  9: 'never a wholly evil day',
  10: 'a good day for a boy to be born',
  11: 'shear the sheep',
  12: 'shear the sheep and set up the loom; it is better than the eleventh',
  13: 'do not sow; plant',
  14: 'holy above all, and good for taming the dog',
  16: 'bad for plants, and for weddings',
  17: 'thresh, and cut timber for ships',
  19: 'it improves towards evening',
  20: 'a wise man should be born today, preferably at noon',
  24: 'best while it is morning',
  27: 'open the wine, harness the mules, launch the ship; few people know this',
  30: 'look over the work and give out the rations',
};

export const attic = {
  id: 'attic',
  name: 'Attic',
  fields(jdn) {
    const s = atticSeg(jdn);
    return { y: s.y, m: s.m, leap: s.leap, d: jdn - s.start + 1 };
  },
  seg: atticSeg,
  show(jdn) {
    const s = atticSeg(jdn);
    const d = jdn - s.start + 1;
    const len = s.end - s.start;
    const [greek, english, stone] = atticDay(d, len);
    const advice = HESIOD[d === len ? 30 : d];
    return {
      main: `${d} ${s.name}, ${s.year}`,
      native: `${ATT_N[s.m - 1]}${s.leap ? '⁝ΥΣΤΕΡΟΥ' : ''}⁝${stone.replace(/ /g, '⁝')}`,
      sub: [`${greek}, ${english}`, advice ? `Hesiod: ${advice}` : 'Hesiod has nothing to say about it'],
    };
  },
  feasts: [
    on(1, 1, 'New Year in Athens', 'First Moon after the solstice. A new archon takes office, and the year takes his name.', 1),
    on(1, 12, 'Kronia', 'Masters dine with their slaves. The Romans held theirs in December and called it Saturnalia.'),
    on(1, 28, 'Panathenaia', 'Athena’s birthday. The city walks up to the Acropolis and brings her a dress.', 1),
    rule('Olympic Games', 'At the second full Moon after the solstice, every fourth year, by turns after 49 months and after 50.', 1, (s) => {
      if (s.y < 1 || mod(s.y, 4) !== 1 || s.m > 2) return null;
      const day = games(s.y + OLYMPIAD - 1);
      return day >= s.start && day < s.end ? day : null;
    }),
    on(3, 6, 'Thanks for Marathon', 'Before the battle the Athenians promised Artemis a goat for every dead Persian. There were not enough goats. They paid in installments, five hundred a year.', 1),
    on(3, 20, 'Procession to Eleusis', 'The Great Mysteries. What was shown at the end of the road is still a secret.', 1),
    on(4, 11, 'Thesmophoria begin', 'Three days for women only. No man has left a reliable account.'),
    on(8, 11, 'Anthesteria', 'The new wine is opened. On the third day the ghosts, who have been in town, are told to leave.', 1),
    on(9, 10, 'City Dionysia', 'Tragedies, in competition. In 271 BC four days were slipped in before this one, apparently for want of rehearsal.', 1),
    on(11, 6, 'Thargelia', 'Two men are fed at public expense and then driven out of the city, together with everything that is wrong with it.'),
    on(12, 14, 'Bouphonia', 'An ox is killed at the altar of Zeus, and the ax is put on trial for it.', 2),
    rule('Leap month', 'A second Poseideon, in the dead of winter, whenever the Moon has fallen a month behind.', 3, (s) => (s.leap ? s.start : null)),
  ],
};

// ------------------------------------------------------------ Macedonian

const MAC = ['Dios', 'Apellaios', 'Audynaios', 'Peritios', 'Dystros', 'Xandikos', 'Artemisios', 'Daisios',
  'Panemos', 'Loios', 'Gorpiaios', 'Hyperberetaios'];
const MAC_SHORT = ['Dios', 'Ape', 'Aud', 'Per', 'Dys', 'Xan', 'Art', 'Dai', 'Pan', 'Loi', 'Gor', 'Hyp'];
const MAC_N = ['ΔΙΟΥ', 'ΑΠΕΛΛΑΙΟΥ', 'ΑΥΔΥΝΑΙΟΥ', 'ΠΕΡΙΤΙΟΥ', 'ΔΥΣΤΡΟΥ', 'ΞΑΝΔΙΚΟΥ', 'ΑΡΤΕΜΙΣΙΟΥ', 'ΔΑΙΣΙΟΥ',
  'ΠΑΝΗΜΟΥ', 'ΛΩΙΟΥ', 'ΓΟΡΠΙΑΙΟΥ', 'ΥΠΕΡΒΕΡΕΤΑΙΟΥ'];

/** The Seleucids laid their own names over the months of Babylon and began the year in autumn. */
const macedonianOf = memo((start) => {
  const b = babylonianSeg(start);
  const m = mod(b.m + 5, 12) + 1; // Tashritu, the seventh month, is Dios
  const y = b.y + (b.m > 6 ? 1 : 0);
  const two = b.leap ? ' II' : '';
  return {
    start: b.start, end: b.end, y, m, leap: b.leap, name: `${MAC[m - 1]}${two}`, short: `${MAC_SHORT[m - 1]}${two}`, first: m === 1, year: y > 0 ? `${y} SE` : `${1 - y} before SE`, bab: b,
  };
});
const macedonianSeg = (jdn) => macedonianOf(babylonianSeg(jdn).start);

export const macedonian = {
  id: 'macedonian',
  name: 'Macedonian',
  fields(jdn) {
    const s = macedonianSeg(jdn);
    return { y: s.y, m: s.m, leap: s.leap, d: jdn - s.start + 1 };
  },
  seg: macedonianSeg,
  show(jdn) {
    const s = macedonianSeg(jdn);
    const d = jdn - s.start + 1;
    const month = `ΜΗΝΟΣ ${MAC_N[s.m - 1]}${s.leap ? ' ΕΜΒΟΛΙΜΟΥ' : ''} ${num.greek(d)}`;
    const ahead = s.y > 0 && s.bab.y > 0 && s.y !== s.bab.y;
    return {
      main: `${d} ${s.name}, ${s.year}`,
      native: s.y > 0 ? `ΕΤΟΥΣ ${num.greek(s.y)} ${month}` : month,
      sub: [`${s.bab.name} in Babylon${ahead ? `, where it is still ${s.bab.y}` : ''}`, `Parthia and Gandhara, a month behind, say ${MAC[mod(s.m - 2, 12)]}${s.leap ? ' II' : ''}`],
    };
  },
  feasts: [
    on(1, 1, 'New Year at court', 'The kings count from the autumn of 312 BC. Their astronomers in Babylon count from the following spring, and both are obeyed.', 1),
    on(3, 16, 'Birthday of Antiochus of Commagene', 'He had it carved on top of a mountain, behind the statue of himself among the gods, with instructions to celebrate it every month.'),
    on(6, 1, 'Xandika', 'Some time in this month the army is marched between the two halves of a dog.', 3),
    on(8, 28, 'Alexander dies', 'So the royal diary, according to Plutarch. In Babylon it was the 29th of Ayyaru.', 1),
    on(10, 6, 'Alexander’s birthday', 'The night the temple of Artemis at Ephesus burned down. She was away, it was said, helping with the birth.', 1),
    rule('Leap month', 'It goes in where Babylon puts it, and is called embolimos. The word is on a reliquary from Gandhara.', 2, (s) => (s.leap ? s.start : null)),
  ],
};
