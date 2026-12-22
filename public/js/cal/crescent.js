// Months that begin when somebody sees the new crescent.
//
// Babylon looked west from the temple roof, Athens from the Acropolis, and the two
// need not agree. What is seen depends on where one stands.

import { memo } from './math.js';
import { lunationAt, newMoon, sunsetAfter, moonsetAfter, moonPhase } from '../astro.js';

/** The months of a place: `start(k)` is the first day of the month that follows new
 *  moon number k, `monthOf(jdn)` the number of the month a day belongs to. */
export function crescentMonths({ lat, lon, h }) {
  /** Was the crescent visible on the evening before day `jdn`? */
  const seen = memo((jdn) => {
    const noon = jdn - 1 - lon / 360; // local mean noon of the previous day
    const set = sunsetAfter(noon, lat, lon, h);
    if (set === null) return false;
    const phase = moonPhase(set);
    if (phase <= 0 || phase >= 90) return false;
    if (newMoon(lunationAt(set)) > set - 1) return false; // at least a day old
    const moonset = moonsetAfter(set, lat, lon, h);
    return moonset !== null && moonset - set > 48 / 1440 && moonset - set < 0.5;
  });
  const start = memo((k) => {
    let d = Math.floor(newMoon(k) + 0.5);
    while (!seen(d)) d += 1;
    return d;
  });
  const monthOf = (jdn) => {
    let k = lunationAt(jdn + 1);
    while (start(k) > jdn) k -= 1;
    while (start(k + 1) <= jdn) k += 1;
    return k;
  };
  return { start, monthOf };
}
