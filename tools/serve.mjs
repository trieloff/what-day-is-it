// Local preview: node tools/serve.mjs [port]. Applies public/_headers the way Cloudflare does.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const port = +process.argv[2] || 8765;
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
};
const rules = [];
for (const line of fs.readFileSync(path.join(root, '_headers'), 'utf8').split('\n')) {
  if (/^\S/.test(line)) rules.push({ match: new RegExp(`^${line.trim().replace(/[.]/g, '\\.').replace(/\*/g, '.*')}$`), set: [] });
  else if (line.trim()) { const [, k, v] = /^\s*([^:]+):\s*(.*)$/.exec(line); rules[rules.length - 1].set.push([k, v]); }
}
http.createServer((req, res) => {
  const url = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(path.join(root, url.endsWith('/') ? `${url}index.html` : url));
  if (!file.startsWith(root) || path.basename(file) === '_headers') { res.writeHead(404).end(); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404, { 'Content-Type': types['.html'] }).end(fs.readFileSync(path.join(root, '404.html'))); return; }
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-cache');
    for (const r of rules) if (r.match.test(url)) r.set.filter(([k]) => k !== 'Cache-Control').forEach(([k, v]) => res.setHeader(k, v));
    res.end(body);
  });
}).listen(port, () => console.log(`http://localhost:${port}/`));
