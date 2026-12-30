// Runs the browser test suite and checks the offline and security basics in real Chromium.
//   uv run --with playwright node is not needed: CI and local both use `node tools/run-tests.mjs`
//   (needs the `playwright` package and its Chromium).
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import { playThrough } from './smoke.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const root = fileURLToPath(new URL('..', import.meta.url));
const external = process.env.BASE_URL;
const port = Number(process.env.PORT || 3457);
const base = external || `http://127.0.0.1:${port}/`;

const server = external ? null : spawn('python3', ['server.py', String(port), '.'], { cwd: root, stdio: 'ignore' });
const failures = [];
const dropped = [];
const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures.push(what); };

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`nothing is answering on ${base}`);
}

// Every enemy needs a portrait on disk.
const { ENEMY_TYPES, SPECIAL_ENEMIES } = await import('../public/js/constants.js');
const noArt = [...ENEMY_TYPES, ...Object.values(SPECIAL_ENEMIES)].map((e) => e.id)
  .filter((id) => !['jpg', 'png'].some((ext) => existsSync(`${root}public/assets/${id}.${ext}`)));
check(noArt.length === 0, `every enemy has art${noArt.length ? ` (missing: ${noArt.join(', ')})` : ''}`);

let browser;
try {
  await waitForServer();
  browser = await chromium.launch();
  const page = await browser.newPage();
  const problems = [];
  page.context().on('requestfailed', (r) => dropped.push(`${r.failure()?.errorText} ${r.url().replace(base, '')}`));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy|Uncaught/i.test(m.text())) problems.push(m.text()); });

  await page.goto(new URL('tests/index.html', base).href);
  await page.waitForFunction(() => /Tests: \d+\/\d+ passed/.test(document.body.innerText), null, { timeout: 30000 });
  const summary = (await page.innerText('body')).match(/Tests: (\d+)\/(\d+) passed/);
  const failed = await page.$$eval('.test.fail', (els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 140)));
  failed.forEach((f) => console.log('      ' + f));
  check(summary && summary[1] === summary[2], `unit tests: ${summary ? summary[0].slice(7) : 'no summary'}`);

  problems.length = 0;
  // Served from a sub-folder locally (like GitHub Pages) and from / in the container.
  const game = external ? base : new URL('public/', base).href;
  await page.goto(game);
  await page.getByText('Start Run').waitFor({ timeout: 15000 });
  const offlineReady = await page.evaluate(() => Promise.race([
    navigator.serviceWorker.ready.then(() => true),
    new Promise((r) => setTimeout(() => r(false), 15000)),
  ]));
  check(offlineReady, 'service worker installs (offline support)');
  if (offlineReady) {
    await page.context().setOffline(true);
    await page.reload().catch(() => {});
    check(await page.getByText('Start Run').isVisible(), 'the game loads with the network off');
    await page.context().setOffline(false);
  } else {
    check(false, 'the game loads with the network off');
  }
  await playThrough(page, check);
  check(problems.length === 0, `no page or CSP errors${problems.length ? ': ' + problems[0].slice(0, 160) : ''}`);
} catch (e) {
  check(false, e.message.split('\n')[0]);
} finally {
  await browser?.close();
  server?.kill();
}
if (failures.length && dropped.length) console.log(`failed requests: ${dropped.slice(0, 5).join(' | ')}`);
process.exit(failures.length ? 1 : 0);
