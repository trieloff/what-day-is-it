// Numbers as each tradition writes them.

const digits = (set) => (n) => String(n).replace(/\d/g, (c) => set[c]);

export const arabic = digits([...'٠١٢٣٤٥٦٧٨٩']);
export const persian = digits([...'۰۱۲۳۴۵۶۷۸۹']);
export const bengali = digits([...'০১২৩৪৫৬৭৮৯']);
export const devanagari = digits([...'०१२३४५६७८९']);
export const tibetan = digits([...'༠༡༢༣༤༥༦༧༨༩']);
export const balinese = digits([...'᭐᭑᭒᭓᭔᭕᭖᭗᭘᭙']);

export function roman(n) {
  if (n <= 0) return String(n);
  const t = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
    [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let s = '';
  for (const [v, r] of t) while (n >= v) { s += r; n -= v; }
  return s;
}

/** Hebrew letters, thousands omitted, 15 and 16 written טו and טז. */
export function hebrew(n) {
  const t = [[400, 'ת'], [300, 'ש'], [200, 'ר'], [100, 'ק'], [90, 'צ'], [80, 'פ'], [70, 'ע'],
    [60, 'ס'], [50, 'נ'], [40, 'מ'], [30, 'ל'], [20, 'כ'], [10, 'י'], [9, 'ט'], [8, 'ח'],
    [7, 'ז'], [6, 'ו'], [5, 'ה'], [4, 'ד'], [3, 'ג'], [2, 'ב'], [1, 'א']];
  let r = n % 1000;
  let s = '';
  while (r > 0) {
    if (r === 15) { s += 'טו'; break; }
    if (r === 16) { s += 'טז'; break; }
    for (const [v, c] of t) if (r >= v) { s += c; r -= v; break; }
  }
  return s.length > 1 ? `${s.slice(0, -1)}״${s.slice(-1)}` : `${s}׳`;
}

/** Ethiopic: pairs of digits, joined by ፻ (100) and ፼ (10 000). */
export function ethiopic(n) {
  if (n <= 0) return String(n);
  const ones = ['', '፩', '፪', '፫', '፬', '፭', '፮', '፯', '፰', '፱'];
  const tens = ['', '፲', '፳', '፴', '፵', '፶', '፷', '፸', '፹', '፺'];
  const pairs = [];
  for (let r = n; r > 0; r = Math.floor(r / 100)) pairs.unshift(r % 100);
  return pairs.map((p, i) => {
    const pos = pairs.length - 1 - i;
    let s = tens[Math.floor(p / 10)] + ones[p % 10];
    const sep = pos === 0 ? '' : pos % 2 ? '፻' : '፼';
    if (sep === '፻' && p === 1) s = '';
    if (p === 0 && sep === '፻') return '';
    return s + sep;
  }).join('');
}

/** Armenian letters: Ա = 1 … Ք = 9000. */
export function armenian(n) {
  if (n <= 0 || n >= 10000) return String(n);
  const rows = ['ԱԲԳԴԵԶԷԸԹ', 'ԺԻԼԽԾԿՀՁՂ', 'ՃՄՅՆՇՈՉՊՋ', 'ՌՍՎՏՐՑՒՓՔ'].map((r) => [...r]);
  return [...String(n)].map((c, i, a) => (c === '0' ? '' : rows[a.length - 1 - i][c - 1])).join('');
}

/** Coptic uncials with the overline that marks a number. */
export function coptic(n) {
  if (n <= 0) return String(n);
  const rows = [['ⲁ', 'ⲃ', 'ⲅ', 'ⲇ', 'ⲉ', 'ⲋ', 'ⲍ', 'ⲏ', 'ⲑ'],
    ['ⲓ', 'ⲕ', 'ⲗ', 'ⲙ', 'ⲛ', 'ⲝ', 'ⲟ', 'ⲡ', 'ϥ'],
    ['ⲣ', 'ⲥ', 'ⲧ', 'ⲩ', 'ⲫ', 'ⲭ', 'ⲯ', 'ⲱ', 'ⳁ'],
    ['ⲁ', 'ⲃ', 'ⲅ', 'ⲇ', 'ⲉ', 'ⲋ', 'ⲍ', 'ⲏ', 'ⲑ']];
  return [...String(n)].map((c, i, a) => (c === '0' ? '' : `${rows[a.length - 1 - i][c - 1]}\u0305`)).join('');
}

/** Greek letters, smallest first, as the mints of Syria wrote them: 161 is ΑΞΡ. */
export function greek(n) {
  if (n <= 0 || n > 9999) return String(n);
  const rows = ['ΑΒΓΔΕϜΖΗΘ', 'ΙΚΛΜΝΞΟΠϘ', 'ΡΣΤΥΦΧΨΩϠ', 'ΑΒΓΔΕϜΖΗΘ'].map((r) => [...r]);
  return [...String(n)].reverse().map((c, i) => (c === '0' ? '' : `${i === 3 ? '͵' : ''}${rows[i][c - 1]}`)).join('');
}

/** Egyptian: strokes, hobbles, coils and lotuses. */
export function egyptian(n) {
  const sets = [
    [...'𓏺𓏻𓏼𓏽𓏾𓏿𓐀𓐁𓐂'],
    [...'𓎆𓎇𓎈𓎉𓎊𓎋𓎌𓎍𓎎'],
    [...'𓍢𓍣𓍤𓍥𓍦𓍧𓍨𓍩𓍪'],
    [...'𓆼𓆽𓆾𓆿𓇀𓇁𓇂𓇃𓇄'],
  ];
  if (n <= 0 || n > 9999) return '';
  return [...String(n)].map((c, i, a) => (c === '0' ? '' : sets[a.length - 1 - i][c - 1])).join('');
}

/** Cuneiform, base sixty. */
export function cuneiform(n) {
  if (n <= 0) return '';
  const ones = ['', '𒁹', '𒈫', '𒐈', '𒃻', '𒐊', '𒐋', '𒑂', '𒑄', '𒑆'];
  const tens = ['', '𒌋', '𒎙', '𒌍', '𒐏', '𒐐'];
  const places = [];
  for (let r = n; r > 0; r = Math.floor(r / 60)) places.unshift(r % 60);
  return places.map((p) => tens[Math.floor(p / 10)] + ones[p % 10]).join('\u2009');
}

/** Chinese numerals for days and small numbers. */
export function chinese(n) {
  const d = [...'〇一二三四五六七八九'];
  if (n < 10) return d[n];
  if (n > 99) return String(n).replace(/\d/g, (c) => d[c]);
  if (n < 20) return `十${n === 10 ? '' : d[n - 10]}`;
  return `${d[Math.floor(n / 10)]}十${n % 10 ? d[n % 10] : ''}`;
}
/** Days of a Chinese month: 初一 … 三十. */
export function chineseDay(n) {
  const d = [...'〇一二三四五六七八九十'];
  if (n <= 10) return `初${d[n]}`;
  if (n < 20) return `十${d[n - 10]}`;
  if (n === 20) return '二十';
  if (n < 30) return `廿${d[n - 20]}`;
  return '三十';
}
export const chineseDigits = digits([...'〇一二三四五六七八九']);

/** Maya bars and dots (Unicode block U+1D2E0). */
export const maya = (n) => String.fromCodePoint(0x1d2e0 + n);

/** Tamil, the old way: 24 is two tens four, ௨௰௪. */
export function tamil(n) {
  const d = [...'௦௧௨௩௪௫௬௭௮௯'];
  if (n < 10) return d[n];
  const t = Math.floor(n / 10);
  return `${t > 1 ? d[t] : ''}௰${n % 10 ? d[n % 10] : ''}`;
}
export const mongolian = digits([...'᠐᠑᠒᠓᠔᠕᠖᠗᠘᠙']);
