// Draws the small globe texture from Natural Earth's 1:110m land polygons (public domain):
// node tools/earth.mjs ne_110m_land.geojson public/img/earth.png
import fs from 'node:fs';
import zlib from 'node:zlib';

const W = 1024;
const H = 512;
const SS = 3; // samples per pixel each way
const cover = new Float32Array(W * H);
const rings = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).features.flatMap((f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)).flat();
for (let sy = 0; sy < H * SS; sy += 1) {
  const lat = 90 - ((sy + 0.5) / (H * SS)) * 180;
  const xs = [];
  for (const r of rings) {
    for (let i = 0; i < r.length - 1; i += 1) {
      const [x0, y0] = r[i];
      const [x1, y1] = r[i + 1];
      if ((y0 > lat) !== (y1 > lat)) xs.push(x0 + ((lat - y0) / (y1 - y0)) * (x1 - x0));
    }
  }
  xs.sort((a, b) => a - b);
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const a = ((xs[i] + 180) / 360) * W * SS;
    const b = ((xs[i + 1] + 180) / 360) * W * SS;
    for (let sx = Math.max(0, Math.ceil(a - 0.5)); sx < Math.min(W * SS, b - 0.5); sx += 1) cover[Math.floor(sy / SS) * W + Math.floor(sx / SS)] += 1 / (SS * SS);
  }
}
// sixteen steps from sea to land are plenty; ice stays pale
const sea = [70, 150, 232];
const land = [150, 205, 120];
const steps = 16;
const palette = Buffer.concat(Array.from({ length: steps }, (_, i) => Buffer.from(sea.map((v, k) => Math.round(v + ((land[k] - v) * i) / (steps - 1))))));
const raw = Buffer.alloc((W / 2 + 1) * H);
for (let y = 0; y < H; y += 1) {
  for (let x = 0; x < W; x += 1) {
    const v = Math.round(Math.min(1, cover[y * W + x]) * (steps - 1));
    raw[y * (W / 2 + 1) + 1 + (x >> 1)] |= x % 2 ? v : v << 4;
  }
}
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]); const l = Buffer.alloc(4); l.writeUInt32BE(data.length); const e = Buffer.alloc(4); e.writeUInt32BE(crc(t)); return Buffer.concat([l, t, e]); };
const head = Buffer.alloc(13);
head.writeUInt32BE(W, 0); head.writeUInt32BE(H, 4); head.set([4, 3, 0, 0, 0], 8);
fs.writeFileSync(process.argv[3], Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('PLTE', palette), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
