// Small DOM helpers and the house typography.

const NB = '\u00a0';
const THIN = '\u202f';

/** Dashes get no-break spaces, thousands get thin ones, guillemets are left alone. */
export const typo = (s) => s
  .replace(/ – /g, `${NB}–${NB}`)
  .replace(/(\d) (?=\d{3}(?!\d))/g, `$1${THIN}`)
  .replace(/(\d) (days|day|years|year|hours|months|weeks|BC|AD)\b/g, `$1${NB}$2`);

/** Chinese and Japanese dates break after the year, or not at all. */
export const loose = (s) => s.replace(/年(?=.)/, '年\u200b');

export const strip = (s) => s.replace(/<[^>]*>/g, '');

/** el('p.note', { title: 'x' }, child, 'text') */
export function el(spec, props = {}, ...kids) {
  const [tag, ...cls] = spec.split('.');
  const n = document.createElement(tag || 'div');
  if (cls.length) n.className = cls.join(' ');
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'html') n.innerHTML = typo(v); // only ever our own copy
    else if (k === 'on') for (const [e, f] of Object.entries(v)) n.addEventListener(e, f);
    else if (k === 'style') for (const [p, val] of Object.entries(v)) n.style.setProperty(p, val);
    else if (k === 'data') Object.assign(n.dataset, v);
    else if (k in n && k !== 'list' && k !== 'translate') n[k] = v; // translate="no" would read as true
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return n;
}
const SVG = 'http://www.w3.org/2000/svg';
export function svg(tag, attrs = {}, ...kids) {
  const n = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) n.setAttribute(k, v);
  n.append(...kids.flat().filter(Boolean));
  return n;
}
export const $ = (q, root = document) => root.querySelector(q);

export const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function debounce(fn, ms) {
  let t;
  return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const dayName = (jdn) => DAYS[((jdn % 7) + 7) % 7];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** "in 12 days", "today", "3 days ago". */
export function away(n) {
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
}

const SMALL = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
/** Numbers in words, as far as the calendars on this page require. */
export const words = (n) => (n < 20 ? SMALL[n] : `${['twenty', 'thirty', 'forty'][Math.floor(n / 10) - 2]}${n % 10 ? `-${SMALL[n % 10]}` : ''}`);
export const upper = (s) => s[0].toUpperCase() + s.slice(1);
export const nth = (n) => `${n}${[, 'st', 'nd', 'rd'][(n % 100 >> 3 ^ 1) && n % 10] || 'th'}`;
