// Packs the Yale Bright Star Catalogue (public domain) for the space view:
// node tools/stars.mjs bsc5.dat > public/js/data/stars.json
// Each star is ecliptic longitude and latitude (J2000, 1/100 degree), magnitude × 10, B−V × 10.
import fs from 'node:fs';

const RAD = Math.PI / 180;
const EPS = 23.4392911 * RAD;
const out = [];
for (const line of fs.readFileSync(process.argv[2], 'latin1').split('\n')) {
  const n = (a, b) => parseFloat(line.slice(a - 1, b));
  const mag = n(103, 107);
  if (!(mag <= 5.1) || Number.isNaN(n(76, 77))) continue;
  const ra = (n(76, 77) + n(78, 79) / 60 + n(80, 83) / 3600) * 15 * RAD;
  const de = (line[83] === '-' ? -1 : 1) * (n(85, 86) + n(87, 88) / 60 + n(89, 90) / 3600) * RAD;
  const lat = Math.asin(Math.sin(de) * Math.cos(EPS) - Math.cos(de) * Math.sin(EPS) * Math.sin(ra));
  const lon = Math.atan2(Math.sin(ra) * Math.cos(EPS) + Math.tan(de) * Math.sin(EPS), Math.cos(ra));
  out.push([Math.round(((lon / RAD + 360) % 360) * 100), Math.round((lat / RAD) * 100), Math.round(mag * 10), Math.round((n(110, 114) || 0) * 10)]);
}
out.sort((a, b) => a[2] - b[2]);
process.stdout.write(JSON.stringify(out.flat()));
