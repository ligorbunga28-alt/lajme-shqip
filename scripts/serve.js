'use strict';
// npm run serve — shows the website in docs/ on this computer (PORT, default 8080).
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const DOCS = path.resolve(__dirname, '..', 'docs');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml',
  '.svg': 'image/svg+xml', '.png': 'image/png',
};

const server = http.createServer((req, res) => {
  let file = '';
  try { file = path.join(DOCS, decodeURIComponent(req.url.split('?')[0])); } catch { /* bad address: 404 below */ }
  if (file.endsWith(path.sep)) file += 'index.html';
  if (!file.startsWith(DOCS + path.sep)) { res.writeHead(404).end('Not found'); return; }
  fs.readFile(file, (error, body) => {
    if (error) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(body);
  });
});
server.listen(Number(process.env.PORT ?? 8080), '127.0.0.1', () => console.log(`http://127.0.0.1:${server.address().port}/`));
