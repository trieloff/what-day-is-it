// Gold for the Sun, silver for the Moon, both where a calendar keeps both,
// verdigris where it keeps neither, iron for Mars. Vermilion is for red-letter
// days only.

export const C = {
  lapis: '#17347d',
  deep: '#10275f',
  night: '#0b1c49',
  lift: '#24489c',
  line: '#4365b5',
  text: '#f4f7fd',
  soft: '#bccbea',
  gold: '#f2b632',
  silver: '#e6edf9',
  verdigris: '#35c19a',
  iron: '#e0674b',
  vermilion: '#ff6e4a',
  coral: '#ff8f72',
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const x = rgb(a);
  const y = rgb(b);
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

/** Two alternating tones per metal, so that neighbouring months can be told apart. */
export const METAL = {
  sun: [C.gold, '#d79b22'],
  moon: [C.silver, '#b3c4e4'],
  both: [C.gold, C.silver],
  count: [C.verdigris, '#259c7d'],
  mars: [C.iron, '#bf4f36'],
};
/** The ground of a month that is not now, on a ring that is open: enamel, not metal. */
export const ENAMEL = {
  sun: ['#0b1c49', '#122a63'],
  moon: ['#0b1c49', '#122a63'],
  both: ['#0b1c49', '#122a63'],
  count: ['#0b1c49', '#122a63'],
  mars: ['#0b1c49', '#122a63'],
};
/** Edge lines of an open ring, inner and outer. */
export const EDGE = {
  sun: [C.gold, C.gold], moon: [C.silver, C.silver], both: [C.gold, C.silver], count: [C.verdigris, C.verdigris], mars: [C.iron, C.iron],
};

/** Ink that reads on a filled segment. */
export const inkOn = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255) ** 2.2);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? C.night : C.text;
};

/** Seven bodies, seven metals: an old arrangement. */
export const PLANET_METAL = {
  sun: C.gold,
  moon: C.silver,
  mercury: '#b7c7de', // quicksilver
  venus: '#e8a06a', // copper
  mars: C.iron,
  jupiter: '#ddd0b3', // tin
  saturn: '#93a2c0', // lead
  stars: C.text,
  sirius: '#cfe6ff',
  nothing: C.soft,
};
export const PLANET_COLOR = {
  sun: C.gold,
  mercury: '#cbbfae',
  venus: '#f7e6b8',
  earth: '#7cc4ff',
  moon: C.silver,
  mars: '#ef7a55',
  jupiter: '#ecc695',
  saturn: '#dfcf96',
};
