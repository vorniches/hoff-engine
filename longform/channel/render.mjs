#!/usr/bin/env node
// npm run longform:channel <intro|outro> <episode> [-- --keep-picture]
//
// Render the channel intro or outro for an episode:
//   1. export the boulevard pass (shorts/stories/channel-<which>) through the story player, picture only;
//   2. fill the empty sky with a gradient and stars that scroll with the camera's tilt, so the move
//      up into the sky reads as sky (the scene itself renders black overhead);
//   3. set the title layer (the episode title from the first heading of its script.md for the intro,
//      the sign-off for the outro) in the channel's Bedstead face;
//   4. write channel/<which>/picture.mp4 (clean picture), title.ass and <which>.mp4 (picture + title).
// The shorts dev server (npm run shorts, port 5181) is started if it is not running.
import { execFile } from 'node:child_process';
import { copyFile, readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { promisify, parseArgs } from 'node:util';
import { createServer } from 'vite';
import { openStory, exportStory, isServing, SHORTS_URL } from '../../shorts/scripts/lib/player.js';

const run = promisify(execFile);
const ff = (args) => run('ffmpeg', ['-hide_banner', '-nostdin', '-y', '-loglevel', 'error', ...args], { maxBuffer: 64 << 20 });
const ROOT = resolve(import.meta.dirname, '../..');
const HERE = import.meta.dirname;
const W = 1920, H = 1080, FPS = 30;

const { values: opts, positionals } = parseArgs({ allowPositionals: true, options: { 'keep-picture': { type: 'boolean' } } });
const [which, episode] = positionals;
if (!['intro', 'outro'].includes(which) || !episode) { console.error('Usage: npm run longform:channel <intro|outro> <episode>'); process.exit(2); }
const DIR = join(HERE, which);
const story = `channel-${which}`;
await mkdir(DIR, { recursive: true });

let vite = null, session = null;
try {
  if (!(await isServing())) {
    console.log(`Starting the shorts dev server (${SHORTS_URL})`);
    vite = await createServer({ root: join(ROOT, 'shorts'), configFile: join(ROOT, 'shorts/vite.config.js'), server: { port: Number(new URL(SHORTS_URL).port) || 5181, strictPort: true }, logLevel: 'warn' });
    await vite.listen();
  }
  session = await openStory(story);
  const duration = await session.page.evaluate(() => window.story.duration);
  // Camera tilt and field of view per frame, for the sky layer.
  const cams = await session.page.evaluate(({ n, fps }) => Array.from({ length: n }, (_, i) => window.story.camera(i / fps)), { n: Math.round(duration * FPS), fps: FPS });
  if (!opts['keep-picture']) {
    console.log(`Exporting ${story} (${duration} s)`);
    await exportStory(session.page, { fps: FPS, sound: false });
    await copyFile(join(ROOT, 'shorts/out', story, 'video.mp4'), join(DIR, 'picture.mp4'));
  }
  await session.close(); session = null;

  let picture = join(DIR, 'picture.mp4');
  picture = await skyPass(picture, cams);
  const title = which === 'intro' ? await episodeTitle(episode) : 'THANKS FOR\\NWATCHING';
  await writeFile(join(DIR, 'title.ass'), titleLayer(which, title, duration));
  await ff(['-i', picture, '-vf', `ass=${join(DIR, 'title.ass')}:fontsdir=${join(HERE, 'fonts')}`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '15', '-pix_fmt', 'yuv420p', '-an', join(DIR, `${which}.mp4`)]);
  console.log(`Ready: ${join(DIR, `${which}.mp4`)}`);
} finally {
  await session?.close();
  await vite?.close();
}

/** The episode title: the first heading of its script, in capitals, broken into two balanced lines. */
async function episodeTitle(id) {
  const md = await readFile(join(ROOT, 'longform', id, 'script.md'), 'utf8');
  const text = md.match(/^#\s+(.+)$/m)?.[1].trim().toUpperCase() ?? id.toUpperCase();
  const words = text.split(/\s+/);
  let best = text, score = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' '), s = Math.abs(a.length - b.length);
    if (s < score) { score = s; best = `${a}\\N${b}`; }
  }
  return best;
}

function titleLayer(which, text, duration) {
  const stamp = (s) => `0:${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(2).padStart(5, '0')}`;
  // Intro: the title settles into the sky once the camera has tipped up. Outro: fixed top left, clear of
  // the end-screen area.
  const line = which === 'intro'
    ? `Dialogue: 0,${stamp(6.5)},${stamp(duration)},Title,,0,0,0,,{\\an5\\pos(960,520)\\fad(500,350)\\blur10\\fscx112\\fscy112\\t(0,700,\\blur0\\fscx100\\fscy100)}${text}`
    : `Dialogue: 0,${stamp(0)},${stamp(duration)},Title,,0,0,0,,{\\an7\\pos(112,153)\\fad(420,420)}${text}`;
  return `[Script Info]
ScriptType: v4.00+
PlayResX: ${W}
PlayResY: ${H}
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Bedstead,${which === 'intro' ? 112 : 101},&H00B8EBFF,&H00FFFFFF,&H00201113,&H70201113,-1,0,0,0,100,100,0,0,1,2,3,7,0,0,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${line}
`;
}

/**
 * Fill the black sky with a gradient and stars that scroll with the camera: the horizon of the sky image
 * stays where the camera's horizon is, and the layer shows only where the rendered frame is empty sky.
 */
async function skyPass(picture, cams) {
  const work = join(DIR, 'build'); await mkdir(work, { recursive: true });
  const sky = join(work, 'sky.png'), HS = 3600, HORIZON = 3300;
  await makeSky(sky, HS, HORIZON);
  // Screen row of the horizon per frame: the centre row moves down by H / vfov pixels per degree of tilt.
  const rows = cams.map(({ p, l, fov }) => {
    const d = [l[0] - p[0], l[1] - p[1], l[2] - p[2]];
    const pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])) * 180 / Math.PI;
    return H / 2 + pitch * H / fov - HORIZON;
  });
  // One overlay position per frame, sent as filter commands.
  const cmds = join(work, 'sky.cmd');
  await writeFile(cmds, rows.map((y, i) => `${(i / FPS).toFixed(4)} overlay@sky y ${y.toFixed(1)};`).join('\n'));
  const script = join(work, 'sky.ffgraph');
  // The sky layer is transparent below its horizon; the rendered frame must also be (near) black there.
  await writeFile(script, `color=c=black@0:s=${W}x${H}:r=${FPS},format=rgba,sendcmd=f='${cmds}'[bg];[1:v]format=rgba[sk];[bg][sk]overlay@sky=x=0:y=${rows[0].toFixed(1)}:eval=frame:shortest=0:format=rgb,split[skyc][skya];
[skya]alphaextract[geo];[0:v]split[pic][lum];[lum]format=gray,lutyuv=y='if(lt(val,4),255,if(lt(val,10),255*(10-val)/6,0))',gblur=sigma=2[dark];
[geo][dark]blend=all_mode=multiply[mask];[skyc][mask]alphamerge[skym];[pic][skym]overlay=shortest=1:format=auto,format=yuv420p[out]`);
  const out = join(work, 'picture-sky.mp4');
  await ff(['-i', picture, '-loop', '1', '-framerate', String(FPS), '-i', sky, '-/filter_complex', script, '-map', '[out]', '-frames:v', String(cams.length), '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out]);
  return out;
}

/** Evening sky: deep violet at the horizon to night blue overhead, stars thickening towards the zenith. */
async function makeSky(file, hs, horizon) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 400, height: 300 } });
  const url = await page.evaluate(({ W, hs, horizon }) => {
    const c = document.createElement('canvas'); c.width = W; c.height = hs;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, horizon, 0, 0);
    grad.addColorStop(0, '#3a1748'); grad.addColorStop(.18, '#24113e'); grad.addColorStop(.5, '#120c2c'); grad.addColorStop(1, '#070616');
    g.fillStyle = grad; g.fillRect(0, 0, W, horizon);
    let s = 7; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 2600; i++) {
      const y = horizon * Math.pow(rnd(), .8), height = 1 - y / horizon;
      if (rnd() > .25 + height) continue;
      const x = rnd() * W, r = rnd() < .04 ? 1.8 + rnd() * 1.2 : .6 + rnd() * .9, a = .35 + rnd() * .65;
      const tint = rnd() < .2 ? '255,214,190' : rnd() < .3 ? '200,214,255' : '255,250,240';
      if (r > 1.6) { const glow = g.createRadialGradient(x, y, 0, x, y, r * 5); glow.addColorStop(0, `rgba(${tint},${a * .5})`); glow.addColorStop(1, `rgba(${tint},0)`); g.fillStyle = glow; g.fillRect(x - r * 5, y - r * 5, r * 10, r * 10); }
      g.fillStyle = `rgba(${tint},${a})`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    // Fade the layer out towards the horizon, where the scene draws its own glow and skyline.
    g.globalCompositeOperation = 'destination-out';
    const fade = g.createLinearGradient(0, horizon - 260, 0, horizon);
    fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = fade; g.fillRect(0, horizon - 260, W, 260);
    return c.toDataURL('image/png');
  }, { W, hs, horizon });
  await writeFile(file, Buffer.from(url.split(',')[1], 'base64'));
  await browser.close();
}
