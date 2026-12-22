// One set of rules, three meridians: the Chinese calendar and its Japanese and
// Korean versions. Months begin on the day of the new moon; the month that holds
// the winter solstice is always the eleventh; a month with no major solar term
// is a repeat of the one before it. The modern (1645) rules are projected back.

import {
  mod, amod, div, memo, jdnToGregorian, gregorianToJdn,
} from './math.js';
import { lunationAt, newMoon, solarTerm } from '../astro.js';
import { rule } from './solar.js';
import * as num from './numerals.js';

export const STEMS = ['jiǎ', 'yǐ', 'bǐng', 'dīng', 'wù', 'jǐ', 'gēng', 'xīn', 'rén', 'guǐ'];
export const STEMS_N = [...'甲乙丙丁戊己庚辛壬癸'];
export const BRANCHES = ['zǐ', 'chǒu', 'yín', 'mǎo', 'chén', 'sì', 'wǔ', 'wèi', 'shēn', 'yǒu', 'xū', 'hài'];
export const BRANCHES_N = [...'子丑寅卯辰巳午未申酉戌亥'];
export const ANIMALS = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
const ELEMENTS = ['Wood', 'Fire', 'Earth', 'Metal', 'Water'];
/** 0 = 甲子. */
export const sexagenary = (n) => ({
  stem: mod(n, 10),
  branch: mod(n, 12),
  pinyin: STEMS[mod(n, 10)] + BRANCHES[mod(n, 12)],
  hanzi: STEMS_N[mod(n, 10)] + BRANCHES_N[mod(n, 12)],
  english: `${mod(n, 2) ? 'Yin' : 'Yang'} ${ELEMENTS[div(mod(n, 10), 2)]} ${ANIMALS[mod(n, 12)]}`,
});
export const dayPillar = (jdn) => sexagenary(jdn + 49);

const MANSIONS = ['Horn', 'Neck', 'Root', 'Room', 'Heart', 'Tail', 'Winnowing Basket', 'Dipper', 'Ox',
  'Girl', 'Emptiness', 'Rooftop', 'Encampment', 'Wall', 'Legs', 'Bond', 'Stomach', 'Hairy Head', 'Net',
  'Turtle Beak', 'Three Stars', 'Well', 'Ghost', 'Willow', 'Star', 'Extended Net', 'Wings', 'Chariot'];
const MANSIONS_N = [...'角亢氐房心尾箕斗牛女虛危室壁奎婁胃昴畢觜參井鬼柳星張翼軫'];
export const mansion = (jdn) => ({ name: MANSIONS[mod(jdn + 11, 28)], hanzi: MANSIONS_N[mod(jdn + 11, 28)] });

/** The 24 solar terms, starting at the March equinox: n × 15° of solar longitude. */
export const TERMS = [
  ['Chūnfēn', 'Shunbun', 'Chunbun', '春分', 'Spring equinox'],
  ['Qīngmíng', 'Seimei', 'Cheongmyeong', '清明', 'Clear and bright'],
  ['Gǔyǔ', 'Kokuu', 'Gogu', '穀雨', 'Grain rain'],
  ['Lìxià', 'Rikka', 'Ipha', '立夏', 'Start of summer'],
  ['Xiǎomǎn', 'Shōman', 'Soman', '小滿', 'Grain fills'],
  ['Mángzhòng', 'Bōshu', 'Mangjong', '芒種', 'Grain in ear'],
  ['Xiàzhì', 'Geshi', 'Haji', '夏至', 'Summer solstice'],
  ['Xiǎoshǔ', 'Shōsho', 'Soseo', '小暑', 'Lesser heat'],
  ['Dàshǔ', 'Taisho', 'Daeseo', '大暑', 'Greater heat'],
  ['Lìqiū', 'Risshū', 'Ipchu', '立秋', 'Start of autumn'],
  ['Chǔshǔ', 'Shosho', 'Cheoseo', '處暑', 'End of heat'],
  ['Báilù', 'Hakuro', 'Baengno', '白露', 'White dew'],
  ['Qiūfēn', 'Shūbun', 'Chubun', '秋分', 'Autumn equinox'],
  ['Hánlù', 'Kanro', 'Hallo', '寒露', 'Cold dew'],
  ['Shuāngjiàng', 'Sōkō', 'Sanggang', '霜降', 'Frost descends'],
  ['Lìdōng', 'Rittō', 'Ipdong', '立冬', 'Start of winter'],
  ['Xiǎoxuě', 'Shōsetsu', 'Soseol', '小雪', 'Lesser snow'],
  ['Dàxuě', 'Taisetsu', 'Daeseol', '大雪', 'Greater snow'],
  ['Dōngzhì', 'Tōji', 'Dongji', '冬至', 'Winter solstice'],
  ['Xiǎohán', 'Shōkan', 'Sohan', '小寒', 'Lesser cold'],
  ['Dàhán', 'Daikan', 'Daehan', '大寒', 'Greater cold'],
  ['Lìchūn', 'Risshun', 'Ipchun', '立春', 'Start of spring'],
  ['Yǔshuǐ', 'Usui', 'Usu', '雨水', 'Rain water'],
  ['Jīngzhé', 'Keichitsu', 'Gyeongchip', '驚蟄', 'Insects awaken'],
];

const gy = (jd) => jdnToGregorian(Math.floor(jd + 0.5)).y;
const day = (y, m, d) => gregorianToJdn(y, m, d) - 0.5;
/** Hours ahead of UT at a moment, as each capital has kept them. */
const ZONES = {
  beijing: (jd) => (gy(jd) < 1929 ? 1397 / 180 : 8),
  tokyo: (jd) => (gy(jd) < 1888 ? 9 + 143 / 450 : 9),
  seoul: (jd) => {
    if (jd < day(1908, 4, 1)) return 3809 / 450;
    if (jd < day(1912, 1, 1)) return 8.5;
    if (jd < day(1954, 3, 21)) return 9;
    if (jd < day(1961, 8, 10)) return 8.5;
    return 9;
  },
};

/** Builds the month machinery for one meridian. */
function lunisolar(zone) {
  const dayOf = (jd) => Math.floor(jd + zone(jd) / 24 + 0.5);
  const moonDay = memo((k) => dayOf(newMoon(k)));
  const termDay = memo((key) => dayOf(solarTerm(div(key, 24), mod(key, 24))));
  /** Civil day of the December solstice of Gregorian year y. */
  const solstice = (y) => termDay(24 * y + 18);
  /** Lunation whose month contains civil day jdn. */
  const monthAt = (jdn) => {
    let k = lunationAt(jdn + 1);
    while (moonDay(k) > jdn) k -= 1;
    while (moonDay(k + 1) <= jdn) k += 1;
    return k;
  };
  /** Does the month of lunation k contain a major term (an even multiple of 15°)? */
  const hasMajor = memo((k) => {
    const a = moonDay(k);
    const b = moonDay(k + 1);
    // Major terms are about 30.4 days apart: look at the two or three nearest.
    const y = jdnToGregorian(a).y;
    const approx = div(24 * y + Math.round((a - gregorianToJdn(y, 3, 21)) / 15.2184), 2) * 2;
    for (let t = approx - 2; t <= approx + 4; t += 2) {
      const d = termDay(t);
      if (d >= a && d < b) return 1;
    }
    return 0;
  });
  /** All months from one eleventh month up to the next, for the solstice of year y. */
  const sui = memo((y) => {
    const a = monthAt(solstice(y));
    const b = monthAt(solstice(y + 1));
    const leapSui = b - a === 13;
    let used = false;
    let n = 11;
    const list = [];
    for (let k = a; k < b; k += 1) {
      const leap = leapSui && !used && k > a && !hasMajor(k);
      if (leap) used = true;
      else if (k > a) n += 1;
      const m = amod(n, 12);
      list.push({ k, start: moonDay(k), end: moonDay(k + 1), m, leap, y: n > 12 ? y + 1 : y });
    }
    return list;
  });
  /** Month record { start, end, m, leap, y } where y is the Gregorian year of its New Year. */
  const month = (jdn) => {
    let { y } = jdnToGregorian(jdn);
    while (sui(y)[0].start > jdn) y -= 1;
    while (sui(y + 1)[0].start <= jdn) y += 1;
    return sui(y).find((s) => jdn < s.end);
  };
  /** Solar term in force on a day, and days until the next. */
  const term = (jdn) => {
    const { y } = jdnToGregorian(jdn);
    let key = 24 * y + Math.floor((jdn - gregorianToJdn(y, 3, 21)) / 15.2184);
    while (termDay(key) > jdn) key -= 1;
    while (termDay(key + 1) <= jdn) key += 1;
    return { n: mod(key, 24), start: termDay(key), next: termDay(key + 1), key };
  };
  return { month, term, termDay, solstice };
}

const china = lunisolar(ZONES.beijing);
const japan = lunisolar(ZONES.tokyo);
const korea = lunisolar(ZONES.seoul);

const segmenter = (core, names, shorts, yearLabel, leapTag) => {
  const cache = new Map();
  return (jdn) => {
    const r = core.month(jdn);
    let s = cache.get(r.start);
    if (!s) {
      s = { ...r, name: (r.leap ? leapTag : '') + names[r.m - 1], short: (r.leap ? '+' : '') + shorts[r.m - 1], first: r.m === 1 && !r.leap, year: yearLabel(r.y) };
      if (cache.size > 4000) cache.clear();
      cache.set(r.start, s);
    }
    return s;
  };
};
/** Feast on a month and day, never in a leap month. */
const lunarFeast = (m, d, name, note, rank = 2) => rule(name, note, rank, (s) => (s.m === m && !s.leap && s.start + d - 1 < s.end ? s.start + d - 1 : null));
/** Feast on the day a solar term begins (plus an offset). */
const termFeast = (core, n, name, note, rank = 2, offset = 0) => rule(name, note, rank, (s) => {
  const { key } = core.term(s.start - offset);
  for (let k = key; k <= key + 3; k += 1) {
    if (mod(k, 24) === n) {
      const d = core.termDay(k) + offset;
      if (d >= s.start && d < s.end) return d;
    }
  }
  return null;
});

// --------------------------------------------------------------- Chinese

const CN = ['Zhēngyuè', 'Èryuè', 'Sānyuè', 'Sìyuè', 'Wǔyuè', 'Liùyuè', 'Qīyuè', 'Bāyuè', 'Jiǔyuè', 'Shíyuè', 'Shíyīyuè', 'Shí’èryuè'];
const CN_N = ['正月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'];
const cap = (s) => s[0].toUpperCase() + s.slice(1);
export const chineseYear = (y) => sexagenary(y - 4);

export const chinese = {
  id: 'chinese',
  name: 'Chinese',
  fields(jdn) {
    const r = china.month(jdn);
    const n = r.y + 2636; // years since the traditional epoch, 1-based
    return { cycle: div(n, 60) + 1, y: amod(n + 1, 60), m: r.m, leap: r.leap, d: jdn - r.start + 1, gy: r.y };
  },
  seg: segmenter(china, CN, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'], (y) => `${cap(chineseYear(y).pinyin)}nián`, 'Rùn '),
  term: china.term,
  show(jdn) {
    const r = china.month(jdn);
    const d = jdn - r.start + 1;
    const year = chineseYear(r.y);
    const t = china.term(jdn);
    const left = t.next - jdn;
    return {
      main: `${d} ${r.leap ? 'Rùn ' : ''}${CN[r.m - 1]}, ${cap(year.pinyin)}nián`,
      sub: [`${dayPillar(jdn).english} · ${mansion(jdn).name} Mansion`,
        `${TERMS[t.n][0]}, ${left} day${left === 1 ? '' : 's'} until ${TERMS[mod(t.n + 1, 24)][0]}`],
      native: `${year.hanzi}年${r.leap ? '閏' : ''}${CN_N[r.m - 1]}${num.chineseDay(d)}`,
    };
  },
  feasts: [
    lunarFeast(1, 1, 'Spring Festival', 'New Year: normally the second new moon after the winter solstice.', 1),
    lunarFeast(1, 15, 'Lantern Festival', 'The first full moon of the year.'),
    termFeast(china, 1, 'Qīngmíng', 'Tomb-sweeping day, one of the few feasts that follow the Sun rather than the Moon.', 1),
    lunarFeast(5, 5, 'Dragon Boat Festival', 'Double fifth: sticky rice and rowing for a drowned poet.', 1),
    lunarFeast(7, 7, 'Qīxī', 'Vega and Altair are allowed to meet, on a bridge of magpies.'),
    lunarFeast(7, 15, 'Ghost Festival', 'The gates of the underworld stand open.', 3),
    lunarFeast(8, 15, 'Mid-Autumn', 'Harvest moon and mooncakes.', 1),
    lunarFeast(9, 9, 'Double Ninth', 'Nine is the most yang of numbers; one climbs a hill to be safe.', 3),
    termFeast(china, 18, 'Dōngzhì', 'The winter solstice anchors the whole year: whichever month contains it is the eleventh.', 1),
    lunarFeast(12, 8, 'Làbā', 'Congee of eight ingredients.', 3),
  ],
};

// -------------------------------------------------------------- Japanese

const JP = ['Mutsuki', 'Kisaragi', 'Yayoi', 'Uzuki', 'Satsuki', 'Minazuki', 'Fumizuki', 'Hazuki', 'Nagatsuki', 'Kannazuki', 'Shimotsuki', 'Shiwasu'];
const JP_N = ['睦月', '如月', '弥生', '卯月', '皐月', '水無月', '文月', '葉月', '長月', '神無月', '霜月', '師走'];
const ERAS = [[2019, 'Reiwa', '令和'], [1989, 'Heisei', '平成'], [1926, 'Shōwa', '昭和'], [1912, 'Taishō', '大正'], [1868, 'Meiji', '明治']];
/** Era year for the lunisolar year beginning in Gregorian year y; before Meiji, the imperial count. */
export function japaneseEra(y) {
  const e = ERAS.find(([from]) => y >= from);
  if (e) return { name: `${e[1]} ${y - e[0] + 1}`, native: `${e[2]}${y === e[0] ? '元' : num.chinese(y - e[0] + 1)}年` };
  const k = y + 660;
  return { name: k > 0 ? `Kōki ${k}` : `${1 - k} before Kōki`, native: k > 0 ? `皇紀${num.chineseDigits(k)}年` : '' };
}
export const japanese = {
  id: 'japanese',
  name: 'Japanese',
  fields(jdn) {
    const r = japan.month(jdn);
    return { y: r.y, m: r.m, leap: r.leap, d: jdn - r.start + 1 };
  },
  seg: segmenter(japan, JP, ['Mut', 'Kis', 'Yay', 'Uzu', 'Sat', 'Min', 'Fum', 'Haz', 'Nag', 'Kan', 'Shi', 'Shiw'], (y) => japaneseEra(y).name, 'Urū-'),
  term: japan.term,
  show(jdn) {
    const r = japan.month(jdn);
    const d = jdn - r.start + 1;
    const e = japaneseEra(r.y);
    const t = japan.term(jdn);
    const left = t.next - jdn;
    return {
      main: `${d} ${r.leap ? 'Urū-' : ''}${JP[r.m - 1]}, ${e.name}`,
      sub: [`${TERMS[t.n][1]}, ${left} day${left === 1 ? '' : 's'} until ${TERMS[mod(t.n + 1, 24)][1]}`],
      native: `${e.native}${r.leap ? '閏' : ''}${JP_N[r.m - 1]}${num.chinese(d)}日`,
    };
  },
  feasts: [
    lunarFeast(1, 1, 'Kyū-shōgatsu', 'The old New Year. Japan moved its celebrations to 1 January in 1873.', 1),
    termFeast(japan, 21, 'Setsubun', 'The eve of spring: roasted beans are thrown at demons, indoors.', 1, -1),
    lunarFeast(3, 3, 'Hinamatsuri', 'The Doll Festival, once timed for real peach blossom.'),
    lunarFeast(5, 5, 'Tango no sekku', 'Carp streamers and iris baths.', 3),
    lunarFeast(7, 7, 'Tanabata', 'The weaver and the herdsman, Vega and Altair, meet across the Milky Way. On the modern 7 July it is still the rainy season; on the old date they stand a better chance.', 1),
    lunarFeast(8, 15, 'Tsukimi', 'Moon-viewing, with dumplings stacked for the rabbit up there.'),
    lunarFeast(10, 1, 'Kannazuki begins', 'The month without gods. They are all away at a meeting in Izumo, where it is accordingly called the month with gods.', 2),
    termFeast(japan, 18, 'Tōji', 'Winter solstice: a hot bath with yuzu floating in it.', 1),
  ],
};

// ---------------------------------------------------------------- Korean

const KR = ['Horangidal', 'Tokkidal', 'Yongdal', 'Baemdal', 'Maldal', 'Yangdal', 'Wonsungidal', 'Dakdal', 'Gaedal', 'Dwaejidal', 'Jwidal', 'Sodal'];
const KR_N = ['호랑이달', '토끼달', '용달', '뱀달', '말달', '양달', '원숭이달', '닭달', '개달', '돼지달', '쥐달', '소달'];
const DE = (y) => (y + 2333 > 0 ? `${y + 2333} DE` : `${1 - y - 2333} before Dangun`);
export const korean = {
  id: 'korean',
  name: 'Korean',
  fields(jdn) {
    const r = korea.month(jdn);
    return { y: r.y, m: r.m, leap: r.leap, d: jdn - r.start + 1 };
  },
  seg: segmenter(korea, KR, ['Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Sheep', 'Monkey', 'Hen', 'Dog', 'Pig', 'Rat', 'Ox'], DE, 'Yun-'),
  term: korea.term,
  show(jdn) {
    const r = korea.month(jdn);
    const d = jdn - r.start + 1;
    return {
      main: `${d} ${r.leap ? 'Yun-' : ''}${KR[r.m - 1]}, ${DE(r.y)}`,
      sub: [`Month of the ${['Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Sheep', 'Monkey', 'Rooster', 'Dog', 'Pig', 'Rat', 'Ox'][r.m - 1]}`],
      native: `${r.y + 2333 > 0 ? `단기 ${r.y + 2333}년 ` : ''}${r.leap ? '윤' : ''}${KR_N[r.m - 1]} ${d}일`,
    };
  },
  feasts: [
    lunarFeast(1, 1, 'Seollal', 'New Year: a bowl of rice-cake soup, and by the old reckoning everyone is a year older.', 1),
    lunarFeast(1, 15, 'Daeboreum', 'The great full moon: nuts cracked in the teeth at dawn against boils.'),
    termFeast(korea, 18, 'Hansik', 'Cold Food Day, 105 days after the winter solstice. In principle no fire is lit.', 3, 105),
    lunarFeast(4, 8, 'Buddha’s Birthday', 'Lotus lanterns.', 1),
    lunarFeast(5, 5, 'Dano', 'Hair is washed with irises; women swing, men wrestle.'),
    lunarFeast(8, 15, 'Chuseok', 'Harvest full moon, and the largest traffic jam of the year.', 1),
    termFeast(korea, 18, 'Dongji', 'Winter solstice: red-bean porridge, some of it for the door-posts, to keep ghosts out.', 1),
  ],
};
