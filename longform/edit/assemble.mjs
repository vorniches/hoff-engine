#!/usr/bin/env node
// npm run longform:cut <episode> [-- --only <block,block> --keep]
// --only renders just those camera blocks into review/build/ for a quick look (no sound, no full cut).
//
// Assemble a long-form episode from its cut list (<episode>/review/rough-cut-edl.json):
//   1. camera blocks: graded camera original, alternating framings, punch-ins beside evidence cards,
//      centred close-ups and zoom-throughs into full-screen inserts, with motion blur on fast moves;
//   2. evidence cards rendered in headless Chromium (3D flight, overshoot, light sweep);
//   3. full-screen inserts: animated HTML pages, footage or stills, each arriving and leaving in motion;
//   4. sound: the shorts voice chain plus de-essing, transition sounds on every move, the episode score
//      ducked under the voice, the channel intro and outro cues, -14 LUFS and -1 dBTP;
//   5. review/rough-cut.mp4 at 1920×1080, and the timeline written back into the cut list.
// Work files land in <episode>/review/build/ and are reused when their inputs have not changed.
import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile, rm, symlink, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, dirname, basename } from 'node:path';
import { promisify } from 'node:util';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { chromium } from '@playwright/test';
import { STYLE, styleFor } from './style.mjs';
import { perspective, rect, zoomed, W, H } from './camera.mjs';
import { renderCard } from './cards.mjs';
import { renderPage } from './pages.mjs';
import { mixShort, VOICE_CHAIN, measure } from '../../shorts/scripts/lib/mix.js';

const run = promisify(execFile);
const ff = (args) => run('ffmpeg', ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error', ...args], { maxBuffer: 256 << 20 });
const ROOT = resolve(import.meta.dirname, '../..');
const LONGFORM = resolve(import.meta.dirname, '..');
const SOUNDS = join(LONGFORM, 'channel/sounds');

const { values: opts, positionals } = parseArgs({ allowPositionals: true, options: { only: { type: 'string' }, keep: { type: 'boolean' } } });
const episode = positionals[0];
if (!episode) { console.error('Usage: npm run longform:cut <episode> [-- --only <block,block>]'); process.exit(2); }
const EP = join(LONGFORM, episode);
const edlPath = join(EP, 'review/rough-cut-edl.json');
const edl = JSON.parse(await readFile(edlPath, 'utf8'));
const plan = JSON.parse(await readFile(join(EP, 'edit-plan.json'), 'utf8'));
const style = styleFor(edl.style);
const fps = style.fps;
const BUILD = join(EP, 'review/build');
await mkdir(BUILD, { recursive: true });
const log = (...a) => console.log(...a);
const frames = (s) => Math.round(s * fps);
const sec = (n) => n / fps;
const fromEp = (p) => resolve(EP, p);
const fromRoot = (p) => resolve(ROOT, p);
const hash = (...v) => createHash('sha1').update(JSON.stringify(v)).digest('hex').slice(0, 12);

// ---------------------------------------------------------------- timeline
// Each entry gets a whole number of frames and starts where the previous one ends, so picture and sound
// cannot drift apart.
let cursor = 0, hostIndex = 0;
const entries = edl.cuts.map((cut, i) => {
  const n = frames(cut.duration), e = { i, cut, n, start: cursor, kind: cut.block ? 'block' : 'asset' };
  if (cut.block) e.base = hostIndex++ % style.framing.base.length;
  cursor += n;
  return e;
});
const totalFrames = cursor;
log(`${episode}: ${entries.length} entries, ${(sec(totalFrames) / 60).toFixed(2)} min`);

// Shots in timeline seconds.
const shots = [];
for (const e of entries) for (const s of e.cut.shots ?? []) {
  const off = sec(e.start) - e.cut.micIn, end = sec(e.start + e.n);
  const a = Math.max(sec(e.start), s.from + off), b = Math.min(end, s.to + off);
  if (b - a > .2) shots.push({ ...s, a, b, entry: e });
}
// Full-screen inserts of the same source that follow each other (also across a block boundary) play as one.
const full = [];
for (const s of shots.filter((s) => s.as === 'full')) {
  const src = s.page ?? s.video ?? s.image, prev = full.at(-1);
  if (prev && prev.src === src && s.a - prev.b < style.timing.mergeGap) { prev.b = s.b; prev.parts.push(s); continue; }
  full.push({ src, a: s.a, b: s.b, parts: [s], kind: s.page ? 'page' : s.video ? 'video' : 'image', shot: s });
}
const cards = shots.filter((s) => s.as === 'card');
const closes = shots.filter((s) => s.as === 'close');

// ---------------------------------------------------------------- inserts
const browser = await chromium.launch(process.platform === 'darwin' ? { args: ['--use-angle=metal'] } : {});
try {
  for (const c of cards) {
    const image = fromEp(c.image ?? `inserts/review/${c.show}.png`);
    c.frames = await renderCard(browser, image, join(BUILD, 'cards', basename(image, '.png')), style, fps);
  }
  for (const [i, f] of full.entries()) {
    if (f.kind !== 'page') continue;
    const steps = f.parts.map((p) => ({ step: p.step ?? 0, at: +(p.a - f.a).toFixed(3) }));
    f.dir = join(BUILD, 'pages', `${String(i).padStart(2, '0')}-${basename(f.src, '.html')}`);
    f.count = frames(f.b - f.a) + 1;
    await renderPage(browser, fromEp(f.src), f.dir, { steps, count: f.count, fps, log });
  }
} finally { await browser.close(); }

// ---------------------------------------------------------------- camera moves and sound cues
const cues = [];
const cue = (name, t) => { const s = style.sounds[name]; if (s) cues.push({ ...s, t }); };
const F = style.framing, T = style.timing;
const framing = (f) => rect({ z: f.z, fx: F.host.x, fy: F.host.y, ax: f.ax ?? .5, ay: f.ay ?? .5 });
const drifted = (r, held) => zoomed(r, 1 + (F.drift - 1) * Math.min(1, held / 8));

/** Camera keys (block seconds), motion-blur windows and overlays for one camera block. */
function blockPlan(e) {
  const t0 = sec(e.start), dur = sec(e.n);
  const B = framing(F.base[e.base]), C = framing(F.card), K = framing(F.close);
  const inBlock = (s) => s.entry === e || (s.a < t0 + dur && s.b > t0);
  const events = [
    ...cards.filter((s) => s.entry === e).map((s) => ({ kind: 'card', a: s.a - t0, b: s.b - t0, s })),
    ...closes.filter((s) => s.entry === e).map((s) => ({ kind: 'close', a: s.a - t0, b: s.b - t0, s })),
    ...full.filter(inBlock).map((f) => ({ kind: 'full', a: f.a - t0, b: f.b - t0, f })),
  ].sort((x, y) => x.a - y.a);
  const keys = [{ t: 0, rect: B }], blur = [], heavy = [];
  let R = B, since = 0;
  const hold = (t) => { if (t - since > .8) { R = drifted(R, t - since); keys.push({ t, rect: R, ease: 'linear' }); } };
  const move = (t, to, d = T.punch, ease = 'inOut', blurIt = true) => {
    t = Math.max(t, keys.at(-1).t + .001);
    hold(t); keys.push({ t: t + d, rect: to, ease }); R = to; since = t + d;
    if (blurIt && d <= .55) blur.push([t, t + d]);
    if (blurIt === 'heavy') heavy.push([t + d * .2, t + d * .65]);
  };
  const cut = (t, to) => { hold(t); keys.push({ t: t + .0004, rect: to, ease: 'inOut' }); R = to; since = t; };
  events.forEach((ev, i) => {
    const prev = events[i - 1], next = events[i + 1];
    const near = (x, y) => x && y && y.a - x.b < T.mergeGap;
    if (ev.kind === 'card') {
      if (!(near(prev, ev) && (prev.kind === 'card' || prev.kind === 'full'))) {
        move(ev.a - T.cardLead - T.punch + .12, C);
        cue('punch', t0 + ev.a - T.cardLead + .12);
      }
      cue('cardIn', t0 + ev.a - T.cardLead + T.cardIn * .45);
      cue('cardOut', t0 + ev.b - T.cardOut * .5);
      if (!near(ev, next)) { move(ev.b - .08, B); cue('punch', t0 + ev.b - .08 + T.punch); }
    } else if (ev.kind === 'close') {
      move(ev.a - T.close * .5, K, T.close, 'out');
      cue('close', t0 + ev.a);
      if (ev.b < dur - .05) cut(ev.b, B);
    } else {
      const starts = ev.a > .05, ends = ev.b < dur - .05;
      if (starts) { move(ev.a - T.through, zoomed(R, 1.9), T.through, 'in', 'heavy'); heavy.push([ev.a - T.through * .35, ev.a]); cue('through', t0 + ev.a); }
      if (ends) {
        const to = near(ev, next) && next.kind === 'card' ? C : B;
        cut(ev.b, zoomed(to, 1.9)); move(ev.b, to, T.settle, 'out'); heavy.push([ev.b, ev.b + T.settle * .3]); cue('punch', t0 + ev.b + .05);
      }
    }
  });
  hold(dur);
  return { keys, blur, heavy, events };
}

/** Keys of a full-screen insert in its own seconds: zoomed arrival, slow push, zoomed departure. */
function insertKeys(f) {
  const d = f.b - f.a, home = rect({ z: 1 }), push = zoomed(home, F.drift + .02);
  const keys = [{ t: 0, rect: zoomed(home, 1.35) }, { t: T.settle, rect: home, ease: 'out' }];
  keys.push({ t: Math.max(T.settle + .1, d - T.through), rect: push, ease: 'linear' });
  keys.push({ t: d, rect: zoomed(push, 1.5), ease: 'in' });
  return { keys, blur: [[0, T.settle], [d - T.through, d]], heavy: [[0, T.settle * .3], [d - T.through * .4, d]] };
}

const shift = (keys, by) => keys.map((k) => ({ ...k, t: k.t - by }));
// Fast moves: a two-frame smear, plus a short defocus at the fastest part of the big moves.
// tmix runs on every frame in its own branch (a disabled tmix keeps stale frames and ghosts them in later);
// the smeared branch replaces the picture only during the moves.
const smear = (p, id, offset = 0) => `split[${id}a][${id}b];[${id}b]tmix=frames=2:weights='1 1'[${id}m];[${id}a][${id}m]overlay=enable='${between(p.blur, offset)}',gblur=sigma=5:steps=2:enable='${between(p.heavy, offset)}'`;
const between = (wins, offset = 0) => wins.map(([a, b]) => `between(t,${(a + offset).toFixed(3)},${(b + offset).toFixed(3)})`).join('+') || '0';

// ---------------------------------------------------------------- render
const VENC = ['-c:v', 'h264_videotoolbox', '-b:v', '18M', '-maxrate', '30M', '-pix_fmt', 'yuv420p', '-r', String(fps), '-video_track_timescale', '15360', '-an'];
const only = opts.only ? new Set(opts.only.split(',')) : null;
const plans = new Map(entries.filter((e) => e.kind === 'block').map((e) => [e, blockPlan(e)]));
const parts = [];
for (const e of entries) {
  const out = join(BUILD, `part-${String(e.i).padStart(2, '0')}.mp4`);
  parts.push(out);
  if (e.kind === 'asset') {
    if (only) continue;
    const src = fromRoot(e.cut.asset);
    const key = hash(src, (await stat(src)).mtimeMs, e.n, VENC);
    if (await fresh(out, key)) continue;
    log(`  render ${basename(src)} (${sec(e.n).toFixed(1)} s)`);
    await ff(['-i', src, '-vf', `fps=${fps},scale=${W}:${H}:flags=lanczos,setsar=1,format=yuv420p`, '-frames:v', String(e.n), ...VENC, out]);
    await stamp(out, key);
    continue;
  }
  if (only && !only.has(e.cut.block)) continue;
  const p = plans.get(e), dur = sec(e.n);
  const inputs = ['-ss', String(e.cut.cameraIn), '-t', String(dur + .5), '-i', fromRoot(e.cut.camera ?? edl.camera)];
  const graph = [`[0:v]fps=${fps},scale=${W}:${H},setsar=1,${style.grade},${perspective(p.keys, fps)},${smear(p, 'c')},format=yuv420p[v0]`];
  let last = 'v0', n = 1;
  const keyParts = [p.keys, style.grade];
  for (const ev of p.events.filter((x) => x.kind === 'full')) {
    const f = ev.f, ik = insertKeys(f);
    const from = Math.max(0, ev.a), to = Math.min(dur, ev.b), skip = from - ev.a; // seconds into the insert
    if (to - from < .05) continue;
    if (f.kind === 'page') inputs.push('-framerate', String(fps), '-start_number', String(frames(skip)), '-i', join(f.dir, '%05d.jpg'));
    else if (f.kind === 'video') inputs.push('-ss', String((f.shot.in ?? 0) + skip), '-t', String(to - from + .2), '-i', fromEp(f.src));
    else inputs.push('-loop', '1', '-framerate', String(fps), '-t', String(to - from + .2), '-i', fromEp(f.src));
    const crop = f.shot.crop ? `crop=iw*${f.shot.crop[2]}:ih*${f.shot.crop[3]}:iw*${f.shot.crop[0]}:ih*${f.shot.crop[1]},` : '';
    const fit = `${crop}scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H},setsar=1`;
    graph.push(`[${n}:v]fps=${fps},${fit},${perspective(shift(ik.keys, skip), fps)},${smear(ik, `s${n}`, -skip)},format=yuv420p,trim=duration=${(to - from).toFixed(3)},setpts=PTS-STARTPTS+${from.toFixed(3)}/TB[i${n}]`);
    graph.push(`[${last}][i${n}]overlay=eof_action=pass:repeatlast=0[v${n}]`);
    keyParts.push(f.src, f.count, skip);
    last = `v${n}`; n++;
  }
  for (const ev of p.events.filter((x) => x.kind === 'card')) {
    const c = ev.s, start = Math.max(0, ev.a - T.cardLead), end = ev.b;
    const seq = join(BUILD, 'seq', `${e.cut.block}-${String(c.a.toFixed(2))}`);
    const count = await cardSequence(c.frames, seq, frames(end - start));
    inputs.push('-framerate', String(fps), '-i', join(seq, '%05d.png'));
    graph.push(`[${n}:v]setpts=PTS-STARTPTS+${start.toFixed(3)}/TB[k${n}]`, `[${last}][k${n}]overlay=eof_action=pass:repeatlast=0:format=auto[v${n}]`);
    keyParts.push(c.frames.dir, await readFile(join(c.frames.dir, 'card.json'), 'utf8'), count, start); // card.json changes with the card's look
    last = `v${n}`; n++;
  }
  const { timeline: _, ...cut } = e.cut; // the timeline is written back after every run
  const key = hash(cut, keyParts, VENC, graph);
  if (await fresh(out, key)) continue;
  log(`  render ${e.cut.block} (${dur.toFixed(1)} s, ${p.events.length} moves)`);
  const script = join(BUILD, `part-${String(e.i).padStart(2, '0')}.ffgraph`);
  await writeFile(script, graph.join(';\n') + `;\n[${last}]null[out]`);
  await ff(['-hwaccel', 'videotoolbox', ...inputs, '-/filter_complex', script, '-map', '[out]', '-frames:v', String(e.n), ...VENC, out]);
  await stamp(out, key);
}

if (only) { log(`Rendered blocks only: ${[...only].join(', ')} (in ${BUILD})`); process.exit(0); }
const list = join(BUILD, 'parts.txt');
await writeFile(list, parts.map((p) => `file '${p}'`).join('\n'));
const picture = join(BUILD, 'picture.mp4');
await ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', picture]);

// ---------------------------------------------------------------- sound
log('  sound');
const SR = 48000, totalSec = sec(totalFrames), samples = Math.round(totalSec * SR);
const fit = `aformat=sample_rates=${SR}:channel_layouts=stereo,apad,atrim=end_sample=${samples}`;
const stems = join(BUILD, 'stems');
await mkdir(stems, { recursive: true });

// Voice: each block's microphone take at its place in the timeline.
{
  const ins = [], fx = [];
  for (const e of entries.filter((x) => x.kind === 'block')) {
    ins.push('-i', fromRoot(e.cut.mic));
    const k = ins.length / 2 - 1;
    fx.push(`[${k}:a]atrim=start=${e.cut.micIn}:duration=${sec(e.n).toFixed(4)},asetpts=PTS-STARTPTS,afade=t=in:d=0.02,afade=t=out:st=${(sec(e.n) - .03).toFixed(3)}:d=0.03,adelay=${Math.round(sec(e.start) * 1000)}:all=1[a${k}]`);
  }
  const k = fx.length;
  await ff([...ins, '-filter_complex', fx.join(';') + ';' + Array.from({ length: k }, (_, i) => `[a${i}]`).join('') + `amix=inputs=${k}:normalize=0:duration=longest,${fit}[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', join(stems, 'voice.raw.wav')]);
  // Bring the takes to a common working level before the chain (the microphone ran hot).
  const m = await measure(join(stems, 'voice.raw.wav'));
  await ff(['-i', join(stems, 'voice.raw.wav'), '-af', `volume=${(-18 - m.lufs).toFixed(2)}dB,${fit}`, '-c:a', 'pcm_f32le', join(stems, 'voice.wav')]);
}

// Transition sounds.
{
  const index = JSON.parse(await readFile(join(SOUNDS, 'index.json'), 'utf8'));
  for (const e of entries.filter((x) => x.kind === 'asset')) {
    if (e.cut.asset.includes('/intro/')) { cue('intro', sec(e.start)); cues.push({ file: 'riser-sky', gain: -16, t: sec(e.start) + (edl.introSkyAt ?? 6.5) }); }
    else cue('punch', sec(e.start));
  }
  const ins = [], fx = [];
  cues.sort((a, b) => a.t - b.t).forEach((c, k) => {
    ins.push('-i', join(SOUNDS, `${c.file}.mp3`));
    const at = Math.max(0, c.t - index[c.file].peak);
    const peak = Math.min(index[c.file].peak, c.t), tail = c.tail == null ? '' : `atrim=start=${index[c.file].peak - peak}:end=${index[c.file].peak + c.tail},asetpts=PTS-STARTPTS,afade=t=out:st=${peak}:d=${c.tail},`;
    fx.push(`[${k}:a]${tail}volume=${c.gain}dB,adelay=${Math.round(at * 1000)}:all=1[c${k}]`);
  });
  await ff([...ins, '-filter_complex', fx.join(';') + ';' + cues.map((_, k) => `[c${k}]`).join('') + `amix=inputs=${cues.length}:normalize=0:duration=longest,${fit}[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', join(stems, 'fx.wav')]);
}

// Music: the channel cues over the intro and outro, the episode score under the story.
{
  const ins = [], fx = [], labels = [];
  const add = async (src, { start = 0, duration, at, fadeIn = 0, fadeOut = 0, lufs, loop = false }) => {
    // Level the part that plays (a track's opening can be much quieter than the whole), looped beds by the whole.
    let m = await measure(src);
    if (!loop) { const part = join(stems, 'cue.wav'); await ff(['-ss', String(start), '-t', String(duration), '-i', src, '-c:a', 'pcm_f32le', part]); m = await measure(part); }
    ins.push(...(loop ? ['-stream_loop', '-1'] : []), '-i', src);
    const k = ins.filter((x) => x === '-i').length - 1;
    fx.push(`[${k}:a]atrim=start=${start}:duration=${duration},asetpts=PTS-STARTPTS,volume=${(lufs - m.lufs).toFixed(2)}dB` +
      (fadeIn ? `,afade=t=in:d=${fadeIn}` : '') + (fadeOut ? `,afade=t=out:st=${(duration - fadeOut).toFixed(3)}:d=${fadeOut}` : '') +
      `,adelay=${Math.round(at * 1000)}:all=1[m${k}]`);
    labels.push(`[m${k}]`);
  };
  for (const e of entries.filter((x) => x.kind === 'asset')) {
    const which = e.cut.asset.includes('/intro/') ? 'channel_intro' : 'channel_outro', m = plan.assets?.[which]?.music;
    if (m) await add(fromEp(m.source), { start: m.start, duration: Math.min(m.duration, sec(e.n) + (which === 'channel_outro' ? 0 : .6)), at: sec(e.start), fadeOut: m.fadeOut, fadeIn: .05, lufs: style.music.cueLufs });
  }
  // A bed spans blocks by id (from the start of `from` to the end of `to`) or timeline seconds. `fadeIn` and
  // `fadeOut` override the style's fades, e.g. a build that should stop dead on the cut it leads into.
  const blockAt = (id, end) => { const e = entries.find((x) => x.cut.block === id); if (!e) throw new Error(`music: no block ${id}`); return sec(e.start + (end ? e.n : 0)); };
  for (const bed of edl.music ?? []) {
    const a = typeof bed.from === 'string' ? blockAt(bed.from, false) : bed.from ?? 0;
    const b = typeof bed.to === 'string' ? blockAt(bed.to, true) : bed.to ?? totalSec;
    await add(fromRoot(bed.source), { start: bed.start ?? 0, duration: b - a, at: a, fadeIn: bed.fadeIn ?? style.music.fade, fadeOut: bed.fadeOut ?? style.music.fade, lufs: bed.lufs ?? style.music.bedLufs, loop: true });
  }
  if (labels.length) await ff([...ins, '-filter_complex', fx.join(';') + ';' + labels.join('') + `amix=inputs=${labels.length}:normalize=0:duration=longest,${fit}[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', join(stems, 'ambience.wav')]);
  else await ff(['-f', 'lavfi', '-i', `anullsrc=r=${SR}:cl=stereo`, '-af', fit, '-c:a', 'pcm_f32le', join(stems, 'ambience.wav')]);
}

const mixed = await mixShort(stems, {
  target: style.loudness, log,
  voiceChain: `${VOICE_CHAIN},${style.voiceExtra}`,
  // Transition sounds stay audible over speech; the score steps back under it.
  duck: { fx: 'threshold=0.02:ratio=2:attack=20:release=400:knee=4:makeup=1', ambience: 'threshold=0.01:ratio=6:attack=40:release=900:knee=6:makeup=1' },
});
log(`  loudness ${mixed.loudness.lufs.toFixed(1)} LUFS, true peak ${mixed.loudness.truePeak.toFixed(1)} dBTP`);

const movie = join(EP, 'review/rough-cut.mp4');
await ff(['-i', picture, '-i', mixed.files.mix, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', movie]);

// The review page reads chapter times from the cut list.
for (const e of entries) e.cut.timeline = +sec(e.start).toFixed(3);
await writeFile(edlPath, JSON.stringify(edl, null, 2) + '\n');
if (!opts.keep) await rm(join(BUILD, 'seq'), { recursive: true, force: true });
log(`Ready: ${movie}`);

// ---------------------------------------------------------------- helpers
async function fresh(file, key) {
  try { return existsSync(file) && (await readFile(`${file}.key`, 'utf8')) === key; } catch { return false; }
}
async function stamp(file, key) { await writeFile(`${file}.key`, key); }

/** A numbered run of card frames: flight in, the rest pose held, flight out; `count` frames in total. */
async function cardSequence(c, dir, count) {
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const names = [];
  for (let i = 0; i < c.inFrames; i++) names.push(`in_${String(i).padStart(3, '0')}.png`);
  const outs = Array.from({ length: c.outFrames }, (_, i) => `out_${String(i).padStart(3, '0')}.png`);
  while (names.length + outs.length < count) names.push('hold.png');
  names.length = Math.max(0, count - outs.length);
  names.push(...outs);
  await Promise.all(names.map((n, i) => symlink(join(c.dir, n), join(dir, `${String(i).padStart(5, '0')}.png`))));
  return names.length;
}
