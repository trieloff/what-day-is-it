// Who got what from whom.
//
// Lanes run top to bottom in the family chart. `ghost` lanes are ancestors that
// are not among the thirty-eight but without which the arrows make no sense.
// Dates are astronomical years; `fuzzy` marks a beginning nobody can date.

import { ABOUT } from './about.js';

export const LANES = [
  { id: 'mars', group: 'Mars' },
  { id: 'september', group: 'Improvers' },
  { id: 'iso', group: 'Improvers' },
  { id: 'pataphysical', group: 'Improvers' },
  { id: 'soviet', group: 'Improvers' },
  { id: 'fixed', group: 'Improvers' },
  { id: 'cherokee', group: 'North America', fuzzy: true },
  { id: 'icelandic', group: 'North' },
  { id: 'swedish', group: 'North' },
  { id: 'ce', group: 'Rome' },
  { id: 'gregorian', group: 'Rome' },
  { id: 'jd', group: 'Rome' },
  { id: 'julian', group: 'Rome' },
  { id: 'roman', group: 'Rome', fuzzy: true },
  { id: 'eightday', group: 'Rome', fuzzy: true },
  { id: 'french', group: 'Nile' },
  { id: 'egyptian', group: 'Nile', fuzzy: true },
  { id: 'coptic', group: 'Nile' },
  { id: 'ethiopian', group: 'Nile', fuzzy: true },
  { id: 'attic', group: 'Greece', fuzzy: true },
  { id: 'greek', ghost: 'Greek astronomy', group: 'Greece', span: [-431, 641], follows: 'both', note: 'From <span class="sc">Meton,</span> in Athens, to the Arab conquest of Alexandria. The astronomers borrowed their months from Athens, their year from Egypt, and the records of old eclipses from Babylon. Everybody else then borrowed from the astronomers.' },
  { id: 'macedonian', group: 'Greece', fuzzy: true },
  { id: 'babylonian', group: 'Babylon', fuzzy: true },
  { id: 'nippur', ghost: 'Nippur', group: 'Babylon', span: [-2600, -1750], fuzzy: true, follows: 'both', note: 'The Sumerian calendar of the city of Nippur, attested from about 2600 BC.' },
  { id: 'hebrew', group: 'Babylon' },
  { id: 'hindu', group: 'India', fuzzy: true },
  { id: 'tamil', group: 'India', fuzzy: true },
  { id: 'bengali', group: 'India' },
  { id: 'tibetan', group: 'India' },
  { id: 'mongolian', group: 'India' },
  { id: 'chinese', group: 'China', fuzzy: true },
  { id: 'korean', group: 'China' },
  { id: 'japanese', group: 'China' },
  { id: 'balinese', group: 'Java', fuzzy: true },
  { id: 'zoroastrian', ghost: 'Zoroastrian', group: 'Persia', span: [-450, null], fuzzy: true, follows: 'sun', note: 'The Persians met the Egyptian year when they ruled Egypt, and named its months and days for their own divinities.' },
  { id: 'armenian', group: 'Persia' },
  { id: 'jalali', ghost: 'Jalali', group: 'Persia', span: [1079, 1925], follows: 'sun', note: 'Drawn up at Isfahan for Sultan Malik-Shah by a committee that included <span class="sc">Omar Khayyam.</span>' },
  { id: 'persian', group: 'Persia' },
  { id: 'islamic', group: 'Arabia' },
  { id: 'arabian', ghost: 'Old Arabian', group: 'Arabia', span: [400, 632], fuzzy: true, follows: 'both', note: 'Probably lunar with a leap month now and then. How it worked is disputed, because it was abolished before anyone wrote it down.' },
  { id: 'akan', group: 'West Africa', fuzzy: true },
  { id: 'olmec', ghost: '260-day count', group: 'Mesoamerica', span: [-1000, -300], fuzzy: true, follows: 'count', note: 'Buildings along the Gulf coast were lined up with sunrises 260 days apart by about 1000 BC. The oldest written date, 7 Deer, is some seven centuries younger.' },
  { id: 'maya', group: 'Mesoamerica' },
  { id: 'aztec', group: 'Mesoamerica' },
];

/** kind 'line' = direct descent, 'loan' = something borrowed. `at` = when it happened. */
export const LINKS = [
  { from: 'nippur', to: 'babylonian', at: -1750, kind: 'line', what: 'Months from crescent to crescent, and a thirteenth when needed' },
  { from: 'babylonian', to: 'hebrew', at: -540, kind: 'line', what: 'The month names, learned in exile; later the leap-month cycle' },
  { from: 'babylonian', to: 'macedonian', at: -311, kind: 'line', what: 'The months themselves. Only the names were changed' },
  { from: 'macedonian', to: 'babylonian', at: -280, kind: 'loan', what: 'Years that go on counting when the king dies' },
  { from: 'babylonian', to: 'greek', at: -330, kind: 'loan', what: 'Four centuries of eclipses, the zodiac, and sixty minutes to the degree' },
  { from: 'egyptian', to: 'greek', at: -280, kind: 'loan', what: 'A year of 365 days that never varies, for long subtractions' },
  { from: 'attic', to: 'greek', at: -431, kind: 'line', what: 'Meton’s nineteen years, and the names of the months, which astronomers used far from Athens' },
  { from: 'attic', to: 'roman', at: -450, kind: 'loan', what: 'The leap month, and the habit of counting days backward: the tenth, then the ninth, «as the Athenians used to say,» explains Macrobius' },
  { from: 'greek', to: 'julian', at: 270, kind: 'loan', what: 'The nineteen-year cycle, for finding Easter' },
  { from: 'greek', to: 'hebrew', at: 359, kind: 'loan', what: 'The length of the average month, which Ptolemy had from Hipparchus, and he from Babylon' },
  { from: 'greek', to: 'hindu', at: 150, kind: 'loan', what: 'The zodiac with its Greek names, the planets’ week, and a textbook known in India as the Roman one' },
  { from: 'macedonian', to: 'hindu', at: 50, kind: 'loan', what: 'Month names, for a while: a hall for feeding Brahmins at Mathura was endowed on the first of Gorpiaios' },
  { from: 'egyptian', to: 'zoroastrian', at: -450, kind: 'line', what: 'Twelve months of thirty days and five over' },
  { from: 'egyptian', to: 'coptic', at: -25, kind: 'line', what: 'Everything, plus a leap day' },
  { from: 'egyptian', to: 'julian', at: -44, kind: 'loan', what: 'A solar year of 365¼ days, carried to Rome by Sosigenes of Alexandria' },
  { from: 'egyptian', to: 'french', at: -25, land: 1793, kind: 'loan', what: 'Twelve thirties and five again, eighteen centuries later and on purpose' },
  { from: 'coptic', to: 'ethiopian', at: 340, kind: 'line', what: 'The whole calendar, brought with the church from Alexandria' },
  { from: 'zoroastrian', to: 'armenian', at: 552, kind: 'line', what: 'The year without leap days, and month names: Mehekani is Mithra’s' },
  { from: 'zoroastrian', to: 'jalali', at: 1079, kind: 'line', what: 'Nowruz, now nailed to the equinox' },
  { from: 'jalali', to: 'persian', at: 1925, kind: 'line', what: 'The year that starts with spring, with simpler months' },
  { from: 'islamic', to: 'persian', at: 1925, kind: 'loan', what: 'Year one: the emigration to Medina in 622' },
  { from: 'arabian', to: 'islamic', at: 632, kind: 'line', what: 'The twelve month names. The leap month was abolished' },
  { from: 'islamic', to: 'bengali', at: 1584, kind: 'loan', what: 'The year number, when Akbar’s tax collectors needed harvest and Hijra to agree' },
  { from: 'islamic', to: 'akan', at: 1500, kind: 'loan', what: 'The seven-day week, which seems to have come down from the north' },
  { from: 'roman', to: 'julian', at: -44, kind: 'line', what: 'The twelve months and their names' },
  { from: 'julian', to: 'gregorian', at: 1582, kind: 'line', what: 'Everything except ten days and three leap years in four hundred' },
  { from: 'julian', to: 'jd', at: 1583, kind: 'line', what: 'Three cycles multiplied: 28 × 19 × 15 = 7 980 years' },
  { from: 'julian', to: 'icelandic', at: 930, kind: 'loan', what: 'The length of the solar year, as a problem to be solved in weeks' },
  { from: 'gregorian', to: 'ce', at: 1615, kind: 'line', what: 'All of it, under another name' },
  { from: 'eightday', to: 'roman', at: -500, kind: 'loan', what: 'Market days, lettered A to H in the margin' },
  { from: 'julian', to: 'swedish', at: 1700, kind: 'line', what: 'All of it but one leap day' },
  { from: 'gregorian', to: 'cherokee', at: 1750, kind: 'loan', what: 'Twelve months, to which twelve of the thirteen Moons were fitted' },
  { from: 'gregorian', to: 'fixed', at: 1928, kind: 'line', what: 'The first of January and the leap years; everything in between was rearranged' },
  { from: 'gregorian', to: 'soviet', at: 1929, kind: 'line', what: 'The months. The week was nationalized' },
  { from: 'gregorian', to: 'pataphysical', at: 1949, kind: 'line', what: 'The leap years. The rest is imaginary' },
  { from: 'gregorian', to: 'september', at: 1993, kind: 'line', what: 'One month, which it kept' },
  { from: 'gregorian', to: 'mars', at: 1985, kind: 'loan', what: 'The idea of a leap year, which on Mars is most of them' },
  { from: 'hindu', to: 'mars', at: 1985, kind: 'loan', what: 'Every other month name: the zodiac in Sanskrit' },
  { from: 'hindu', to: 'tamil', at: 250, kind: 'line', what: 'The twelve signs, and later the sixty named years' },
  { from: 'tibetan', to: 'mongolian', at: 1747, kind: 'line', what: 'The Phugpa arithmetic, wound up at a different hour' },
  { from: 'gregorian', to: 'iso', at: 1971, kind: 'line', what: 'The leap-year rule; the months were left behind' },
  { from: 'gregorian', to: 'french', at: 1793, kind: 'loan', what: 'A cause for complaint' },
  { from: 'hindu', to: 'bengali', at: 594, kind: 'line', what: 'Solar months and their names' },
  { from: 'hindu', to: 'tibetan', at: 1027, kind: 'line', what: 'The Kālacakra tables and the sixty-year cycle' },
  { from: 'hindu', to: 'balinese', at: 900, kind: 'loan', what: 'The names of the seven-day week, to run beside the local weeks' },
  { from: 'chinese', to: 'tibetan', at: 1027, kind: 'loan', what: 'Twelve animals and five elements' },
  { from: 'chinese', to: 'korean', at: 270, kind: 'line', what: 'The rules and the tables' },
  { from: 'chinese', to: 'japanese', at: 604, kind: 'line', what: 'The rules and the tables, delivered by a Korean priest' },
  { from: 'olmec', to: 'maya', at: -300, kind: 'line', what: 'The 260-day count and the calendar round' },
  { from: 'olmec', to: 'aztec', at: -300, land: 1325, kind: 'line', what: 'The same round, by way of Oaxaca and the Toltecs' },
];

export const LANE_BY_ID = Object.fromEntries(LANES.map((l, i) => [l.id, { ...l, row: i, span: l.span || ABOUT[l.id].span, follows: l.follows || ABOUT[l.id].follows }]));

/** Everything upstream and downstream of one calendar. */
export function kin(id) {
  const up = new Set();
  const down = new Set();
  const walk = (x, set, a, b) => LINKS.forEach((l) => { if (l[a] === x && !set.has(l[b])) { set.add(l[b]); walk(l[b], set, a, b); } });
  walk(id, up, 'to', 'from');
  walk(id, down, 'from', 'to');
  up.delete(id); // Babylon and Macedon taught each other
  down.delete(id);
  return { up, down };
}
