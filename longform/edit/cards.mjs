// Evidence cards: a source excerpt (an image, cropped to its visible pixels) that flies in on a slight
// turn, lands with a small overshoot and later flies out (an optional light sweep follows `timing.glint`). Frames are
// rendered in headless Chromium with CSS 3D transforms on a transparent W×H canvas and cached per card.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { W, H } from './camera.mjs';

const PAGE = `<!doctype html><html><head><style>
html,body{margin:0;background:transparent;overflow:hidden;width:${W}px;height:${H}px}
#stage{position:absolute;inset:0;perspective:1700px;perspective-origin:62% 45%}
#card{position:absolute;transform-style:preserve-3d;will-change:transform}
#card img{display:block;width:100%;height:100%}
#glint{position:absolute;inset:0;-webkit-mask-size:100% 100%;mask-size:100% 100%;overflow:hidden}
#glint i{position:absolute;top:-20%;bottom:-20%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55) 50%,transparent);mix-blend-mode:screen}
</style></head><body><div id="stage"><div id="card"><img id="img"><div id="glint"><i></i></div></div></div></body></html>`;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, p) => a + (b - a) * p;
const outBack = (p, s = 1.25) => 1 + (s + 1) * (p - 1) ** 3 + s * (p - 1) ** 2;
const inCubic = (p) => p ** 3;

/** Pose of the card at `phase` ('in' | 'glint' | 'hold' | 'out') and progress p. */
function pose(phase, p, rest) {
  const still = { tx: 0, ty: 0, tz: 0, ry: rest.ry, rx: rest.rx, rz: rest.rz, s: 1, o: 1, blur: 0, glint: -1 };
  if (phase === 'in') {
    const e = outBack(p), lin = clamp(p / .35);
    return { tx: lerp(820, 0, e), ty: lerp(60, 0, e), tz: lerp(-520, 0, e), ry: lerp(-50, rest.ry, e), rx: lerp(10, rest.rx, e), rz: lerp(7, rest.rz, e),
      s: 1, o: lin, blur: 9 * (1 - clamp(p / .55)) ** 2, glint: -1 };
  }
  if (phase === 'glint') return { ...still, glint: p };
  if (phase === 'out') {
    const e = inCubic(p);
    return { tx: lerp(0, 1150, e), ty: lerp(0, -40, e), tz: lerp(0, -260, e), ry: lerp(rest.ry, -40, e), rx: rest.rx, rz: lerp(rest.rz, 5, e),
      s: 1, o: 1 - clamp((p - .55) / .45), blur: 10 * e * e, glint: -1 };
  }
  return still;
}

/**
 * Render the frames of one card into `dir` (cached by image and style): in_000.png…, hold.png, out_000.png….
 * Returns {dir, inFrames, outFrames}; frames for `glint` follow `in` in the same numbered run.
 */
export async function renderCard(browser, image, dir, style, fps) {
  const { card, timing } = style;
  const nIn = Math.round((timing.cardIn + timing.glint) * fps), nOut = Math.round(timing.cardOut * fps);
  const bytes = await readFile(image);
  const key = createHash('sha1').update(bytes).update(JSON.stringify([card, timing.cardIn, timing.glint, timing.cardOut, fps, 3])).digest('hex');
  const meta = join(dir, 'card.json');
  try {
    const saved = JSON.parse(await readFile(meta, 'utf8'));
    if (saved.key === key) return { dir, inFrames: nIn, outFrames: nOut };
  } catch {}
  await mkdir(dir, { recursive: true });
  for (const f of await readdir(dir)) if (f.endsWith('.png')) await import('node:fs/promises').then((m) => m.rm(join(dir, f)));

  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(PAGE);
  const url = `data:image/png;base64,${bytes.toString('base64')}`;
  // Crop the excerpt to its visible pixels and fit it into the card box.
  await page.evaluate(async ({ url, box, shadow, W, H }) => {
    const img = new Image(); img.src = url; await img.decode();
    const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const { data } = g.getImageData(0, 0, c.width, c.height);
    let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (data[(y * c.width + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    }
    if (x1 <= x0) { x0 = 0; y0 = 0; x1 = c.width - 1; y1 = c.height - 1; }
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, crop = document.createElement('canvas');
    crop.width = cw; crop.height = ch; crop.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, cw, ch);
    const src = crop.toDataURL('image/png');
    const [bx, by, bw, bh] = [box[0] * W, box[1] * H, box[2] * W, box[3] * H];
    // Small excerpts grow to a readable size, large ones shrink to fit.
    const k = Math.min(bw / cw, bh / ch, Math.max(1.5, 620 / ch));
    const w = cw * k, h = ch * k;
    const el = document.getElementById('card');
    Object.assign(el.style, { left: `${bx + (bw - w) / 2}px`, top: `${by + (bh - h) / 2}px`, width: `${w}px`, height: `${h}px`, filter: shadow });
    document.getElementById('img').src = src;
    const glint = document.getElementById('glint');
    glint.style.webkitMaskImage = glint.style.maskImage = `url(${src})`;
    await document.getElementById('img').decode();
  }, { url, box: card.box, shadow: card.shadow, W, H });

  const shot = async (p, file) => {
    await page.evaluate(({ p, shadow }) => {
      const el = document.getElementById('card');
      el.style.transform = `translate3d(${p.tx}px,${p.ty}px,${p.tz}px) rotateY(${p.ry}deg) rotateX(${p.rx}deg) rotateZ(${p.rz}deg) scale(${p.s})`;
      el.style.opacity = p.o;
      el.style.filter = (p.blur > .05 ? `blur(${p.blur.toFixed(2)}px) ` : '') + shadow;
      const i = document.querySelector('#glint i');
      i.style.display = p.glint < 0 ? 'none' : 'block';
      i.style.left = `${-45 + p.glint * 150}%`;
    }, { p, shadow: card.shadow });
    await page.screenshot({ path: join(dir, file), omitBackground: true });
  };
  const nCardIn = Math.round(timing.cardIn * fps);
  for (let i = 0; i < nIn; i++) {
    const name = `in_${String(i).padStart(3, '0')}.png`;
    if (i < nCardIn) await shot(pose('in', (i + 1) / nCardIn, card.rest), name);
    else await shot(pose('glint', (i - nCardIn + 1) / (nIn - nCardIn), card.rest), name);
  }
  await shot(pose('hold', 0, card.rest), 'hold.png');
  for (let i = 0; i < nOut; i++) await shot(pose('out', (i + 1) / nOut, card.rest), `out_${String(i).padStart(3, '0')}.png`);
  await page.close();
  await writeFile(meta, JSON.stringify({ key, image }));
  return { dir, inFrames: nIn, outFrames: nOut };
}
