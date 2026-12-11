// Full-screen animated inserts written as HTML pages. A page draws itself as a pure function of time:
// it exposes `window.seek(seconds, steps)`, where `steps` is [{step, at}] (the spoken cues of the insert in
// seconds from its start). Frames are captured in headless Chromium at W×H and cached per page and timing.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { W, H } from './camera.mjs';

export async function renderPage(browser, file, dir, { steps, count, fps, log = () => {} }) {
  const key = createHash('sha1').update(await readFile(file)).update(JSON.stringify([steps, count, fps, W, H])).digest('hex');
  const meta = join(dir, 'page.json');
  try { if (JSON.parse(await readFile(meta, 'utf8')).key === key) return dir; } catch {}
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  log(`  page ${file.split('/').pop()}: ${count} frames`);
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.goto(`${pathToFileURL(file).href}?render`);
  await page.waitForFunction(() => typeof window.seek === 'function');
  await page.evaluate(() => document.fonts.ready);
  for (let i = 0; i < count; i++) {
    await page.evaluate(([t, steps]) => window.seek(t, steps), [i / fps, steps]);
    await page.screenshot({ path: join(dir, `${String(i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92 });
  }
  await page.close();
  await writeFile(meta, JSON.stringify({ key, file, steps }));
  return dir;
}
