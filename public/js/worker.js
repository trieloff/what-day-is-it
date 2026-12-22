// Works out decades of new years off the main thread; some of them need sunsets in Babylon.
import { BY_ID, yearStart, nextYearStart } from './cal/index.js';
import { MIN_JDN, MAX_JDN } from './cal/math.js';

let current = 0;
self.onmessage = async ({ data: { ticket, ids, from, to } }) => {
  current = ticket;
  for (const id of ids) {
    if (ticket !== current) return;
    const cal = BY_ID[id];
    const days = [];
    let d = yearStart(cal, Math.max(MIN_JDN + 800, from));
    while (d < Math.min(to, MAX_JDN - 800)) {
      days.push(d);
      d = nextYearStart(cal, d);
    }
    self.postMessage({ ticket, id, days });
    await new Promise((r) => { setTimeout(r); });
  }
};
