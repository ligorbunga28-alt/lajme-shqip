'use strict';
// npm test — no dependencies and no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const path = require('node:path');

delete process.env.UPDATE_HOUR;
delete process.env.FORCE;
const { shouldRunNow } = require('./index');
const run = (now, last) => shouldRunNow(new Date(now), last);

test('a scheduled run that GitHub starts late still updates the news', () => {
  assert.equal(run('2026-12-31T12:50:00Z', '2026-12-03T06:09:58Z'), true);
  assert.equal(run('2026-12-31T06:10:00Z', '2026-12-30T12:50:00Z'), true);
  assert.equal(run('2026-12-31T12:50:00Z', undefined), true);
});

test('the news is updated once a day, not before 06:00 in London', () => {
  assert.equal(run('2026-12-31T13:51:00Z', '2026-12-31T12:50:30Z'), false);
  assert.equal(run('2026-12-31T05:10:00Z', '2026-12-30T06:10:00Z'), false);
  assert.equal(run('2026-07-01T05:10:00Z', '2026-06-30T05:10:00Z'), true); // 06:10 in summer time
  assert.equal(run('2026-07-01T06:10:00Z', '2026-07-01T05:10:30Z'), false);
  assert.equal(run('2026-12-31T06:10:00Z', '2026-12-31T03:00:00Z'), true); // an early manual update does not count
});

test('on phones the sections menu has its own row and the search box can shrink', () => {
  const css = fs.readFileSync(path.join(__dirname, '..', 'docs', 'styles.css'), 'utf8');
  const phone = (/@media \(max-width: 699px\) \{[^\n]*\n([\s\S]*?)\n\}/.exec(css) || [])[1] || '';
  assert.match(phone, /\.masthead \.wrap \{[^}]*flex-wrap: wrap/);
  assert.match(phone, /\.masthead \.nav \{[^}]*flex: 0 0 100%/);
  assert.match(phone, /\.masthead \.search \{[^}]*width: auto/);
});

test('the privacy page header uses a layout that exists in the stylesheet', () => {
  const docs = (name) => fs.readFileSync(path.join(__dirname, '..', 'docs', name), 'utf8');
  const inner = /class="masthead"><div class="([^"]+)"/.exec(docs('privacy.html'))[1];
  assert.ok(docs('styles.css').includes(`.masthead .${inner} {`), inner);
});

test('npm run serve shows the website', async () => {
  const child = spawn(process.execPath, [path.join(__dirname, '..', 'scripts', 'serve.js')], { env: { ...process.env, PORT: '0' } });
  try {
    const url = await new Promise((resolve, reject) => {
      child.stdout.on('data', (d) => { const m = /http:\S+/.exec(d); if (m) resolve(m[0]); });
      child.on('exit', (code) => reject(new Error(`stopped with code ${code}`)));
    });
    const home = await fetch(url);
    assert.match(home.headers.get('content-type'), /text\/html/);
    assert.match(await home.text(), /Lajme/);
    assert.equal((await fetch(`${url}data/news.json`)).status, 200);
    assert.equal((await fetch(`${url}missing.js`)).status, 404);
    assert.equal((await fetch(`${url}..%2fpackage.json`)).status, 404);
    assert.equal((await fetch(`${url}%E0`)).status, 404);
  } finally {
    child.kill();
  }
});
