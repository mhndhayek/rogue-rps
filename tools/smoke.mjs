// Plays one round: menu, character creator, a throw. Used by the tests and,
// with BASE_URL set, against a running container.
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export async function playThrough(page, check) {
  await page.evaluate(() => localStorage.setItem('tutorialSeen', '1'));
  await page.reload();
  await page.click('#btn-start');
  await page.click('.cc-begin-btn');
  const result = page.locator('#battle-result');
  await page.locator('#btn-rock').waitFor({ timeout: 10000 });
  const before = await result.innerText();
  await page.click('#btn-rock');
  const played = await page.waitForFunction((text) => document.querySelector('#battle-result').innerText !== text, before, { timeout: 10000 })
    .then(() => true, () => false);
  check(played, 'play-through: menu, character creator, one round of battle resolves');
  await page.waitForTimeout(500);
  const broken = await page.$$eval('img', (imgs) => imgs.filter((i) => i.offsetParent && i.complete && !i.naturalWidth).map((i) => i.src));
  check(broken.length === 0, `no broken images in battle${broken.length ? ': ' + broken[0].split('/').pop() : ''}`);
  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { chromium } = createRequire(import.meta.url)('playwright');
  const failures = [];
  const check = (ok, what) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${what}`); if (!ok) failures.push(what); };
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const problems = [];
  page.on('pageerror', (e) => problems.push(e.message));
  page.on('console', (m) => { if (/Content Security Policy|Uncaught/i.test(m.text())) problems.push(m.text()); });
  try {
    await page.goto(process.env.BASE_URL || 'http://127.0.0.1:8080/');
    await playThrough(page, check);
    check(problems.length === 0, `no page or CSP errors${problems.length ? ': ' + problems[0].slice(0, 160) : ''}`);
  } finally {
    await browser.close();
  }
  process.exit(failures.length ? 1 : 0);
}
