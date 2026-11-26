// Dev-server middleware that gives the story player a place to keep files: shorts/out/<story>/...
// Exports, voice takes and voice plans live there (git-ignored). /__script/<story> reads and writes the
// story's voice-over text, stories/<story>/script.json, which is part of the repository. The engine knows nothing about it;
// the player only sees the `output` interface built in src/main.js.
import { createReadStream } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { dirname, join, normalize, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { transcribeAudio } from './cutstorm.js';

export const OUT_DIR = resolve(import.meta.dirname, '../../out');
export const STORIES_DIR = resolve(import.meta.dirname, '../../stories');
const STORY = /^[a-z0-9][a-z0-9-]*$/;

/** Absolute path for a story file; rejects anything that leaves the story's folder. */
export function storyPath(story, rel = '') {
  if (!STORY.test(story)) throw Object.assign(new Error(`bad story id "${story}"`), { status: 400 });
  const base = join(OUT_DIR, story), full = normalize(join(base, rel));
  if (full !== base && !full.startsWith(base + '/')) throw Object.assign(new Error('path leaves the story folder'), { status: 400 });
  return full;
}

const TYPES = { '.mp4': 'video/mp4', '.wav': 'audio/wav', '.json': 'application/json', '.png': 'image/png' };
const body = (req) => new Promise((ok, fail) => { const parts = []; req.on('data', (c) => parts.push(c)); req.on('end', () => ok(Buffer.concat(parts))); req.on('error', fail); });
const json = (res, value, status = 200) => { res.statusCode = status; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(value)); };

/**
 * The voice-over text of a story, edited in the player: stories/<id>/script.json, {story, beats: [{id, vo}]}.
 * Only stories that exist can be written.
 */
export async function readScript(story) {
  if (!STORY.test(story)) throw Object.assign(new Error(`bad story id "${story}"`), { status: 400 });
  try { return JSON.parse(await readFile(join(STORIES_DIR, story, 'script.json'), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw e; }
}
async function writeScript(story, data) {
  if (!STORY.test(story)) throw Object.assign(new Error(`bad story id "${story}"`), { status: 400 });
  const dir = join(STORIES_DIR, story);
  if (!(await stat(dir).catch(() => null))?.isDirectory()) throw Object.assign(new Error(`no story "${story}"`), { status: 404 });
  const beats = data?.beats;
  if (!Array.isArray(beats) || !beats.every((b) => typeof b?.id === 'string' && typeof b?.vo === 'string')) throw Object.assign(new Error('expected {beats: [{id, vo}]}'), { status: 400 });
  await put(join(dir, 'script.json'), JSON.stringify({ story, beats: beats.map(({ id, vo }) => ({ id, vo })) }, null, 1) + '\n');
}

/** Write atomically: a reader never sees half a file. */
async function put(path, data) {
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.part`; await writeFile(tmp, data); await rename(tmp, path);
}

/** Words of a take, transcribed once by Cut/Storm and cached next to it. */
export async function wordsFor(story, rel, { force = false } = {}) {
  const audio = storyPath(story, rel), cache = audio.replace(/\.wav$/, '.words.json');
  if (!force) { try { return JSON.parse(await readFile(cache, 'utf8')).words; } catch {} }
  const { words, segments } = await transcribeAudio(audio);
  await put(cache, JSON.stringify({ file: rel, words, segments }, null, 1));
  return words;
}

// One ffmpeg encode per story at a time, fed with PNG frames (fallback when WebCodecs is missing).
const encodes = new Map();

export function outServer() {
  return {
    name: 'shorts-out',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://x');
        try {
          let m = url.pathname.match(/^\/__out\/([^/]+)\/(.*)$/);
          if (m) {
            const [, story, rel] = m, path = storyPath(story, decodeURIComponent(rel));
            if (req.method === 'PUT') { const data = await body(req); await put(path, data); return json(res, { ok: true, bytes: data.length }); }
            if (req.method === 'DELETE') { await rm(path, { force: true }); return json(res, { ok: true }); }
            if (req.method === 'GET' && (rel === '' || rel.endsWith('/'))) {
              const names = await readdir(path).catch(() => []);
              return json(res, names.filter((n) => !n.endsWith('.part')).sort());
            }
            if (req.method === 'GET') {
              const info = await stat(path).catch(() => null);
              if (!info?.isFile()) return json(res, { error: 'not found' }, 404);
              res.setHeader('content-type', TYPES[path.slice(path.lastIndexOf('.'))] ?? 'application/octet-stream');
              res.setHeader('content-length', info.size); res.setHeader('cache-control', 'no-store');
              return createReadStream(path).pipe(res);
            }
          }
          m = url.pathname.match(/^\/__script\/([^/]+)$/);
          if (m && req.method === 'GET') return json(res, (await readScript(m[1])) ?? { story: m[1], beats: [] });
          if (m && req.method === 'PUT') { await writeScript(m[1], JSON.parse(await body(req))); return json(res, { ok: true }); }
          m = url.pathname.match(/^\/__transcribe\/([^/]+)\/(.+)$/);
          if (m && req.method === 'POST') return json(res, { words: await wordsFor(m[1], decodeURIComponent(m[2]), { force: url.searchParams.has('force') }) });
          m = url.pathname.match(/^\/__frames\/([^/]+)\/(begin|frame|end)$/);
          if (m && req.method === 'POST') {
            const [, story, step] = m;
            if (step === 'begin') {
              const { fps, width, height, count } = JSON.parse(await body(req));
              const file = storyPath(story, 'video.mp4');await mkdir(dirname(file), { recursive: true });
              const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(fps), '-movflags', '+faststart', `${file}.part.mp4`]);
              const done = new Promise((ok, fail) => { let err = ''; ff.stderr.on('data', (d) => { err += d; }); ff.on('close', (code) => code ? fail(new Error(`ffmpeg ${code}: ${err}`)) : ok()); });
              encodes.set(story, { ff, done, file, count, frames: 0, width, height, fps });
              return json(res, { ok: true });
            }
            const enc = encodes.get(story);if (!enc) return json(res, { error: 'no encode running' }, 409);
            if (step === 'frame') { const png = await body(req); if (!enc.ff.stdin.write(png)) await new Promise((r) => enc.ff.stdin.once('drain', r)); enc.frames++; return json(res, { ok: true }); }
            enc.ff.stdin.end(); await enc.done; await rename(`${enc.file}.part.mp4`, enc.file); encodes.delete(story);
            return json(res, { ok: true, frames: enc.frames, file: 'video.mp4' });
          }
        } catch (error) { return json(res, { error: error.message }, error.status ?? 500); }
        next();
      });
    },
  };
}
