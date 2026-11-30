#!/usr/bin/env node
// npm run short <story> [-- --fps 60 --keep-plan --no-project]
//
// From recorded voice takes to an open Cut/Storm project:
//   1. transcribe the latest takes and align them to the beats (picture follows the voice),
//   2. export video and sound stems through the story player,
//   3. mix: voice clean-up, ducking, -14 LUFS / -1 dBTP,
//   4. create a Cut/Storm project (video, voice/fx/ambience tracks, subtitles: the script timed by the voice), replace the
//      story's previous project, print its URL.
// Files land in shorts/out/<story>/.
import { createServer } from 'vite';
import { join, resolve } from 'node:path';
import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { OUT_DIR } from './lib/out-server.js';
import { openStory, exportStory, isServing, SHORTS_URL } from './lib/player.js';
import { mixShort, muxVideo, TARGET } from './lib/mix.js';
import { CUTSTORM_URL, createProject, deleteProject, ensureCutStorm } from './lib/cutstorm.js';

const { values: opts, positionals } = parseArgs({
  allowPositionals: true,
  options: { fps: { type: 'string', default: '30' }, 'keep-plan': { type: 'boolean' }, 'no-project': { type: 'boolean' } },
});
const id = positionals[0];
if (!id) { console.error('Usage: npm run short <story> [-- --fps 60 --keep-plan --no-project]'); process.exit(2); }
const fps = Number(opts.fps);
const dir = join(OUT_DIR, id);
const log = (...a) => console.log(...a);
const step = (n, text) => log(`\n[${n}/4] ${text}`);

let vite = null, session = null;
try {
  // The player page and its file endpoints come from the shorts dev server; start one if none is running.
  if (!(await isServing())) {
    log(`Starting the shorts dev server (${SHORTS_URL})`);
    vite = await createServer({ root: resolve(import.meta.dirname, '..'), configFile: resolve(import.meta.dirname, '../vite.config.js'), server: { port: Number(new URL(SHORTS_URL).port) || 5181, strictPort: true }, logLevel: 'warn' });
    await vite.listen();
  }
  await ensureCutStorm({ log });
  session = await openStory(id, { log });
  const { page } = session;

  step(1, 'Voice: transcribe and align');
  const takes = await page.evaluate(() => window.story.takes());
  if (!takes.length) throw new Error(`No voice takes in ${join(dir, 'vo')}. Record them in the player: ${SHORTS_URL}/?story=${id}.`);
  let aligned;
  const existing = await page.evaluate(() => window.story.voicePlan());
  if (opts['keep-plan'] && existing && !existing.unaligned) aligned = { mode: existing.mode, coverage: existing.coverage, missing: existing.missing, report: (await page.evaluate(() => window.story.warp())).report };
  else aligned = await page.evaluate(() => window.story.align());
  const modes = { full: 'whole-script take', beat: 'beat takes', mixed: 'beat takes and a whole-script take' };
  log(`  ${modes[aligned.mode] ?? aligned.mode}; ${Math.round(aligned.coverage * 100)}% of the script words heard`);
  if (aligned.missing?.length) log(`  no take for: ${aligned.missing.join(', ')} (these beats stay silent)`);
  const selection = await page.evaluate(() => window.story.selection());
  for (const r of aligned.report ?? []) {
    const note = r.fast ? 'voice shorter than the picture allows: re-author this beat' : r.hold ? `held ${r.hold.toFixed(2)} s after stretching ${Math.round((r.stretch - 1) * 100)}%` : `stretch ${Math.round((r.ratio - 1) * 100)}%`;
    log(`  ${r.id.padEnd(10)} ${r.output[0].toFixed(2)}–${r.output[1].toFixed(2)} s  ${(selection[r.id] ?? 'silent').replace(/^vo\//, '').padEnd(14)} ${note}`);
  }
  const issues = await page.evaluate(() => window.story.check());
  log(`  contact check: ${issues.length ? `${issues.length} issue(s)` : 'no issues'}`);

  step(2, `Export ${fps} fps`);
  const report = await exportStory(page, { fps, log });
  log(`  ${report.frames} frames (${report.encoder}, ${report.codec ?? 'h264'}), stems ${report.stems.join(', ')}, events live/offline match: ${report.events.match}`);
  if (!report.stems.includes('voice')) throw new Error('The export has no voice stem');

  step(3, 'Mix');
  const mix = await mixShort(dir, { log });
  log(`  peak reduction up to ${mix.peakReductionDb.toFixed(1)} dB`);
  const okLoud = Math.abs(mix.loudness.lufs - TARGET.lufs) <= 1 && mix.loudness.truePeak <= TARGET.truePeak + .05;
  log(`  ${mix.loudness.lufs.toFixed(1)} LUFS, true peak ${mix.loudness.truePeak.toFixed(1)} dBTP (${okLoud ? 'on target' : 'OFF TARGET'})`);
  const preview = await muxVideo(join(dir, 'video.mp4'), mix.files.mix, join(dir, 'short.mp4'));
  log(`  preview with sound: ${preview}`);

  let project = null;
  if (!opts['no-project']) {
    step(4, 'Cut/Storm project');
    // Subtitles are the script as written, timed by the voice; Cut/Storm transcribes only as a fallback.
    const segments = await page.evaluate(() => window.story.subtitles());
    log(`  subtitles: ${segments ? `${segments.length} beats from the script` : 'transcribed by Cut/Storm'}`);
    project = await createProject({
      name: id, preset: 'shorts', language: 'en', subtitles: 'voice', segments: segments ?? undefined, video: join(dir, 'video.mp4'),
      tracks: [{ path: mix.files.voice, role: 'voice' }, { path: mix.files.fx, role: 'fx' }, { path: mix.files.ambience, role: 'ambience' }],
    });
    log(`  ${project.segments} subtitle segments, ${project.words} words from the voice track`);
    // One project per story: the project of the previous run is replaced, not kept next to the new one.
    const previous = await readFile(join(dir, 'short.json'), 'utf8').then(t => JSON.parse(t).project?.video_id, () => null);
    if (previous && previous !== project.video_id) {
      await deleteProject(previous);
      log(`  replaced the previous project ${previous}`);
    }
  }
  await writeFile(join(dir, 'short.json'), JSON.stringify({ story: id, createdAt: new Date().toISOString(), voice: aligned, export: report, mix, project, contactIssues: issues.length }, null, 1));
  log(project ? `\nOpen: ${CUTSTORM_URL}${project.url}` : `\nDone: ${dir}`);
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
} finally {
  await session?.close();
  await vite?.close();
}
