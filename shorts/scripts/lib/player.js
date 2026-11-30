// Drive the story player in a headless browser: the same page the owner reviews, through `window.story`.
import { chromium } from '@playwright/test';

// The dev server (npm run shorts). The recording server on :5180 (npm run shorts:record) never reloads and may run stale code.
export const SHORTS_URL = process.env.SHORTS_URL ?? 'http://localhost:5181';

export async function isServing(base = SHORTS_URL) {
  try { return (await fetch(`${base}/__out/probe/`)).ok; } catch { return false; }
}

/** Open a story in headless Chromium and wait until `window.story` is ready. */
export async function openStory(id, { base = SHORTS_URL, log = () => {}, headless = true } = {}) {
  const browser = await chromium.launch({ headless, args: process.platform === 'darwin' ? ['--use-angle=metal', '--autoplay-policy=no-user-gesture-required'] : ['--autoplay-policy=no-user-gesture-required'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e));
  page.on('console', (m) => { if (m.type() === 'error') log(`page: ${m.text()}`); });
  await page.goto(`${base}/?story=${id}`);
  await page.waitForFunction(() => window.story?.ready || document.querySelector('#error:not([hidden])'), null, { timeout: 180_000 });
  const failure = await page.evaluate(() => (window.story?.ready ? null : document.querySelector('#error').textContent));
  if (failure) { await browser.close(); throw new Error(`Story "${id}" failed to load:\n${failure}`); }
  return { page, browser, errors, close: () => browser.close() };
}

/** Export through the player; progress is printed as it goes. Returns the export report. */
export async function exportStory(page, { fps = 30, video = true, sound = true, log = console.log } = {}) {
  await page.exposeFunction('__exportProgress', (p) => { if (p.i === p.n || p.i % 150 === 0) log(`  ${p.stage} ${p.i}/${p.n}`); }).catch(() => {});
  return page.evaluate((opts) => window.story.export({ ...opts, onProgress: (p) => window.__exportProgress(p) }), { fps, video, sound });
}
