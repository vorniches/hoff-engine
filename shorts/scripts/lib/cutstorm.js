// Client for a local Cut/Storm server (https://github.com/vorniches/cutstorm, checkout in ~/localsub).
import http from 'node:http';
import { createWriteStream } from 'node:fs';
import { link, mkdir, mkdtemp, readFile, rm } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { existsSync, openSync } from 'node:fs';
import { execFile, spawn } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { promisify } from 'node:util';

const run = promisify(execFile);
export const CUTSTORM_URL = process.env.CUTSTORM_URL ?? 'http://localhost:8000';
export const CUTSTORM_DIR = process.env.CUTSTORM_DIR ?? `${process.env.HOME}/localsub`;

// Transcription and project creation can run for many minutes; fetch would give up on the response
// headers after five, so requests go through node:http without a timeout.
async function call(path, { method = 'GET', body } = {}) {
  let payload = null, type = null;
  if (body) { const r = new Response(body); payload = Buffer.from(await r.arrayBuffer()); type = r.headers.get('content-type'); }
  const url = new URL(path, CUTSTORM_URL);
  const { status, text } = await new Promise((ok, fail) => {
    const req = http.request(url, { method, headers: payload ? { 'content-type': type, 'content-length': payload.length } : {} }, (res) => {
      const parts = []; res.on('data', (c) => parts.push(c)); res.on('end', () => ok({ status: res.statusCode, text: Buffer.concat(parts).toString() }));
    });
    req.on('error', fail); if (payload) req.write(payload); req.end();
  });
  if (status >= 300) throw new Error(`Cut/Storm ${method} ${path}: ${status} ${text}`);
  return JSON.parse(text);
}

const json = (value) => new Blob([JSON.stringify(value)], { type: 'application/json' });

export async function isUp() {
  try { return (await fetch(`${CUTSTORM_URL}/health`)).ok; } catch { return false; }
}

/**
 * Make sure Cut/Storm answers at CUTSTORM_URL. If it does not: start it natively when the checkout has its
 * virtualenv (scripts/run-native.sh, fonts and data like the container), otherwise with Docker Compose.
 */
export async function ensureCutStorm({ log = console.log, timeout = 600 } = {}) {
  if (await isUp()) return;
  const native = join(CUTSTORM_DIR, 'scripts', 'run-native.sh');
  if (existsSync(native) && existsSync(join(CUTSTORM_DIR, '.venv'))) {
    const logFile = join(CUTSTORM_DIR, 'data', 'cutstorm-native.log');
    log(`Starting Cut/Storm natively (${native}, log ${logFile})`);
    const out = openSync(logFile, 'a');
    spawn('bash', [native], { cwd: CUTSTORM_DIR, detached: true, stdio: ['ignore', out, out] }).unref();
  } else {
    try { await run('docker', ['info'], { timeout: 20000 }); }
    catch { throw new Error(`Cut/Storm is not running, ${CUTSTORM_DIR} has no .venv for a native start and Docker is unavailable.`); }
    log(`Starting Cut/Storm (docker compose up -d in ${CUTSTORM_DIR})`);
    await run('docker', ['compose', 'up', '-d', '--build', 'app'], { cwd: CUTSTORM_DIR, maxBuffer: 64 << 20, timeout: 3600_000 });
  }
  for (let i = 0; i < timeout; i++) { if (await isUp()) return; await new Promise((r) => setTimeout(r, 1000)); }
  throw new Error(`Cut/Storm did not answer at ${CUTSTORM_URL} after ${timeout} s`);
}

async function upload(path, endpoint, field = 'file', extra = {}) {
  const form = new FormData();
  form.append(field, new Blob([await readFile(path)]), basename(path));
  for (const [k, v] of Object.entries(extra)) form.append(k, String(v));
  return call(endpoint, { method: 'POST', body: form });
}

/** Upload an audio file as a Cut/Storm extra track. Returns its id. */
export async function uploadAudio(path) {
  return (await upload(path, '/api/extra-audio')).extra_audio_id;
}

/** Words with timestamps for an audio file: [{text, start, end}] (WhisperX alignment inside Cut/Storm). */
export async function transcribeAudio(path, { language = 'en', model = process.env.WHISPER_MODEL } = {}) {
  const id = await uploadAudio(path);
  const form = new FormData();
  form.append('extra_audio_id', id);
  if (language) form.append('language', language);
  if (model) form.append('model', model);
  const result = await call('/api/transcribe-extra', { method: 'POST', body: form });
  return { id, segments: result.segments, words: result.segments.flatMap((s) => s.words.length ? s.words : [{ text: s.text, start: s.start, end: s.end }]) };
}

/**
 * Create a server-side project from a video and audio tracks (Cut/Storm `/api/projects`).
 * `tracks`: [{path, role: 'voice'|'fx'|'ambience'|'music', volume}]; `subtitles`: the role to transcribe.
 */
/**
 * Create a Cut/Storm project. `segments` ([{start, end, text, words}]) are ready subtitles for the `subtitles`
 * track; without them Cut/Storm transcribes that track.
 */
/** Remove a project (its video, transcript and extra tracks). A project that is already gone is fine. */
export async function deleteProject(videoId) {
  const r = await fetch(`${CUTSTORM_URL}/api/transcripts/${encodeURIComponent(videoId)}`, { method: 'DELETE' });
  if (!r.ok && r.status !== 404) throw new Error(`Cut/Storm: deleting project ${videoId} failed (${r.status})`);
}

export async function createProject({ video, tracks = [], subtitles = 'voice', segments, preset = 'shorts', language = 'en', name, sourceVolume = 1 }) {
  const form = new FormData();
  form.append('video', new Blob([await readFile(video)]), basename(video));
  for (const t of tracks) form.append('tracks', new Blob([await readFile(t.path)]), basename(t.path));
  form.append('manifest', JSON.stringify({ name, preset, language, subtitles, source_volume: sourceVolume, tracks: tracks.map(({ role, volume }) => ({ role, volume: volume ?? 1 })), ...(segments ? { segments } : {}) }));
  return call('/api/projects', { method: 'POST', body: form });
}

/** Render the saved editor state and deliver the complete MP4 to Downloads. */
export async function exportProject(videoId, name) {
  const id = encodeURIComponent(videoId);
  const saved = await call(`/api/transcripts/${id}`);
  if (saved.status !== 'done' || !saved.project) {
    throw new Error(`Cut/Storm project ${videoId} is not ready for export (${saved.error ?? saved.status})`);
  }
  const { project } = saved;
  const subtitleTrack = project.subtitle_track ?? 'source';
  const extraSegments = project.extra_segments;
  const segments = subtitleTrack === 'source'
    ? saved.segments
    : Array.isArray(extraSegments) ? extraSegments : extraSegments?.[subtitleTrack];
  const useSubtitles = project.use_subs ?? true;
  if (useSubtitles && !segments?.length) {
    throw new Error(`Cut/Storm project ${videoId} has no subtitles for its selected track`);
  }

  await call('/api/export', { method: 'POST', body: json({
    video_id: videoId,
    segments: useSubtitles ? segments : [],
    subtitle_track: subtitleTrack,
    style: project.style,
    position: project.position,
    size: project.size,
    canvas: project.canvas ?? undefined,
    trim: project.trim_range ?? undefined,
    audio: project.audio ?? undefined,
    watermark: project.watermark ?? true,
    format: 'mp4',
  }) });

  const downloads = join(homedir(), 'Downloads');
  await mkdir(downloads, { recursive: true });
  const temporary = await mkdtemp(join(downloads, '.cutstorm-'));
  try {
    const file = join(temporary, 'export.mp4');
    const response = await fetch(new URL(`/api/download/${id}?format=mp4`, CUTSTORM_URL));
    if (!response.ok || !response.body) throw new Error(`Cut/Storm MP4 download failed (${response.status})`);
    await pipeline(response.body, createWriteStream(file));
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type', '-of', 'json', file]);
    const streams = JSON.parse(stdout).streams;
    if (!streams.some((stream) => stream.codec_type === 'video') || !streams.some((stream) => stream.codec_type === 'audio')) {
      throw new Error('Cut/Storm MP4 must contain video and audio');
    }

    // Publish only the validated download and preserve any earlier exports.
    for (let copy = 1; ; copy += 1) {
      const target = join(downloads, `${basename(name)}${copy === 1 ? '' : ` (${copy})`}.mp4`);
      try {
        await link(file, target);
        return target;
      } catch (error) {
        if (error.code !== 'EEXIST') throw error;
      }
    }
  } finally {
    await rm(temporary, { recursive: true, force: true });
  }
}
