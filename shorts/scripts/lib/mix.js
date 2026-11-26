// Mix and loudness for a short (ffmpeg): clean the voice, duck effects and ambience under it, and bring the
// result to -14 LUFS integrated with true peak at or below -1 dBTP.
//
// Output: processed stems mix/voice.wav, mix/fx.wav, mix/ambience.wav whose plain sum is the final mix,
// and mix/mix.wav (that sum). Cut/Storm sums extra tracks without normalising, so handing it the three
// processed stems at volume 1 reproduces mix.wav while keeping each part adjustable.
import { execFile } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ff = (args) => run('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], { maxBuffer: 64 << 20 });

export const TARGET = Object.freeze({ lufs: -14, truePeak: -1 });

// Voice: rumble out, light broadband noise reduction, gentle compression.
export const VOICE_CHAIN = 'highpass=f=80,afftdn=nr=10:nf=-45:tn=1,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160:makeup=2dB';
// Ducking keyed from the processed voice: effects dip a little, beds dip more.
const DUCK = { fx: 'threshold=0.008:ratio=8:attack=20:release=500:knee=4:makeup=1', ambience: 'threshold=0.008:ratio=12:attack=30:release=700:knee=4:makeup=1' };

/** Integrated loudness (LUFS), loudness range and true peak (dBTP) of a file, measured with ebur128. */
export async function measure(file) {
  const { stderr } = await ff(['-i', file, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-']);
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  const num = (re) => Number(summary.match(re)?.[1]);
  return { lufs: num(/I:\s+(-?[\d.]+) LUFS/), range: num(/LRA:\s+(-?[\d.]+) LU/), truePeak: num(/Peak:\s+(-?[\d.]+) dBFS/) };
}

/**
 * Mix `dir` (an export folder with voice.wav, fx.wav, ambience.wav) into `dir/mix/`.
 * Returns {loudness, before, gainDb, ceilingDb, peakReductionDb, files}.
 */
export async function mixShort(dir, { target = TARGET, log = () => {} } = {}) {
  const out = join(dir, 'mix'); await mkdir(out, { recursive: true });
  const src = (n) => join(dir, `${n}.wav`), tmp = (n) => join(out, `${n}.pre.wav`);
  // 1. Processed, ducked stems at unity gain.
  log('  voice chain and ducking');
  // Every stem keeps the exact length of the export (filters may drop or add a partial block at the end).
  const { frames } = await readWav(src('fx')), fit = `apad,atrim=end_sample=${frames}`;
  await ff(['-i', src('voice'), '-i', src('fx'), '-i', src('ambience'), '-filter_complex',
    `[0:a]aformat=sample_rates=48000:channel_layouts=stereo,${VOICE_CHAIN},${fit},asplit=3[v][k1][k2];` +
    `[1:a][k1]sidechaincompress=${DUCK.fx},${fit}[f];[2:a][k2]sidechaincompress=${DUCK.ambience},${fit}[a]`,
    '-map', '[v]', '-c:a', 'pcm_f32le', tmp('voice'), '-map', '[f]', '-c:a', 'pcm_f32le', tmp('fx'), '-map', '[a]', '-c:a', 'pcm_f32le', tmp('ambience')]);
  const sum = async (files, file, extra = []) => ff([...files.flatMap((f) => ['-i', f]), '-filter_complex', `${files.map((_, i) => `[${i}:a]`).join('')}amix=inputs=${files.length}:normalize=0:duration=longest${extra.length ? ',' + extra.join(',') : ''}[m]`, '-map', '[m]', '-c:a', 'pcm_f32le', file]);
  const pre = ['voice', 'fx', 'ambience'].map(tmp);
  await sum(pre, join(out, 'sum.pre.wav'));
  const before = await measure(join(out, 'sum.pre.wav'));
  // 2. One gain for every stem brings the sum to the target loudness; a limiter linked across the stems
  //    (one gain curve computed from their sum) keeps the true peak under the ceiling. Limiting lowers the
  //    loudness a little, so gain and ceiling are refined until both hold.
  const stems = await Promise.all(pre.map(readWav));
  let gainDb = target.lufs - before.lufs, ceilingDb = target.truePeak - .5, loudness = null, reduction = 0;
  for (let pass = 0; pass < 4; pass++) {
    const g = 10 ** (gainDb / 20);
    const env = limiterEnvelope(stems, g, 10 ** (ceilingDb / 20), stems[0].sampleRate);
    reduction = env.maxReductionDb;
    await Promise.all(stems.map((st, i) => writeWav(join(out, `${['voice', 'fx', 'ambience'][i]}.wav`), st, g, env.gain)));
    await sum(['voice', 'fx', 'ambience'].map((n) => join(out, `${n}.wav`)), join(out, 'mix.wav'));
    loudness = await measure(join(out, 'mix.wav'));
    log(`  pass ${pass + 1}: gain ${gainDb.toFixed(2)} dB, ceiling ${ceilingDb.toFixed(2)} dBFS, peak reduction ${reduction.toFixed(1)} dB -> ${loudness.lufs.toFixed(2)} LUFS, ${loudness.truePeak.toFixed(2)} dBTP`);
    const loudOk = Math.abs(loudness.lufs - target.lufs) <= .3, peakOk = loudness.truePeak <= target.truePeak;
    if (loudOk && peakOk) break;
    if (!peakOk) ceilingDb -= loudness.truePeak - target.truePeak + .1;
    gainDb += target.lufs - loudness.lufs;
  }
  for (const f of [...pre, join(out, 'sum.pre.wav')]) await rm(f, { force: true });
  return { loudness, before, gainDb, ceilingDb, peakReductionDb: reduction, files: { mix: join(out, 'mix.wav'), voice: join(out, 'voice.wav'), fx: join(out, 'fx.wav'), ambience: join(out, 'ambience.wav') } };
}

/** Float WAV reader for the files this module writes (pcm_f32le, interleaved). */
async function readWav(file) {
  const buf = await readFile(file), v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let o = 12, fmt = null, data = null;
  while (o + 8 <= v.byteLength) {
    const id = buf.toString('ascii', o, o + 4), size = v.getUint32(o + 4, true);
    if (id === 'fmt ') fmt = { format: v.getUint16(o + 8, true), channels: v.getUint16(o + 10, true), sampleRate: v.getUint32(o + 12, true), bits: v.getUint16(o + 22, true) };
    if (id === 'data') data = { offset: o + 8, size: Math.min(size, v.byteLength - o - 8) };
    o += 8 + size + (size & 1);
  }
  if (!fmt || !data || fmt.format !== 3 || fmt.bits !== 32) throw new Error(`${file}: expected 32-bit float WAV`);
  const samples = new Float32Array(buf.buffer.slice(buf.byteOffset + data.offset, buf.byteOffset + data.offset + data.size));
  return { channels: fmt.channels, sampleRate: fmt.sampleRate, frames: samples.length / fmt.channels, samples };
}

async function writeWav(file, wav, gain, env) {
  const { channels, sampleRate, frames, samples } = wav, bytes = frames * channels * 4;
  const out = Buffer.alloc(44 + bytes), v = new DataView(out.buffer);
  out.write('RIFF', 0, 'ascii'); v.setUint32(4, 36 + bytes, true); out.write('WAVEfmt ', 8, 'ascii'); v.setUint32(16, 16, true);
  v.setUint16(20, 3, true); v.setUint16(22, channels, true); v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * channels * 4, true);
  v.setUint16(32, channels * 4, true); v.setUint16(34, 32, true); out.write('data', 36, 'ascii'); v.setUint32(40, bytes, true);
  for (let n = 0, o = 44; n < frames; n++) { const g = gain * (env[n] ?? 1); for (let c = 0; c < channels; c++, o += 4) v.setFloat32(o, samples[n * channels + c] * g, true); }
  await writeFile(file, out);
}

/**
 * Look-ahead peak limiter gain curve for the sum of `stems` after `gain`: never above `ceiling` at any sample
 * or between samples (4x interpolated estimate), 5 ms look-ahead, 80 ms release. Returns {gain, maxReductionDb}.
 */
export function limiterEnvelope(stems, gain, ceiling, sampleRate) {
  const frames = Math.min(...stems.map((s) => s.frames)), ch = stems[0].channels;
  const peak = new Float32Array(frames);
  const at = (n, c) => { let x = 0; for (const s of stems) x += s.samples[n * ch + c]; return x * gain; };
  for (let c = 0; c < ch; c++) {
    let p0 = at(0, c), p1 = p0, p2 = at(Math.min(1, frames - 1), c);
    for (let n = 0; n < frames; n++) {
      const p3 = n + 2 < frames ? at(n + 2, c) : p2;
      // Catmull-Rom between p1 and p2 approximates the inter-sample (true) peak.
      let m = Math.abs(p1);
      for (const t of [.25, .5, .75]) {
        const t2 = t * t, t3 = t2 * t;
        m = Math.max(m, Math.abs(.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)));
      }
      peak[n] = Math.max(peak[n], m); p0 = p1; p1 = p2; p2 = p3;
    }
  }
  const L = Math.round(.005 * sampleRate), need = new Float32Array(frames);
  for (let n = 0; n < frames; n++) need[n] = peak[n] > ceiling ? ceiling / peak[n] : 1;
  // Minimum over the look-ahead window (monotonic deque), then a moving average over the same window:
  // at every peak the averaged gain is at or below what that peak needs.
  const win = new Float32Array(frames), dq = new Int32Array(frames); let h = 0, t = 0;
  for (let n = frames - 1; n >= 0; n--) {
    while (t > h && need[dq[t - 1]] >= need[n]) t--;
    dq[t++] = n; while (dq[h] > n + L) h++;
    win[n] = need[dq[h]];
  }
  const env = new Float32Array(frames), release = 1 - Math.exp(-1 / (.08 * sampleRate));
  let acc = 0, y = 1, minGain = 1;
  for (let n = 0; n < frames; n++) {
    acc += win[n] - (n >= L ? win[n - L] : 0);
    const avg = acc / L + (n < L ? (L - n - 1) / L : 0);
    y = Math.min(avg, y + (1 - y) * release);
    env[n] = y; minGain = Math.min(minGain, y);
  }
  return { gain: env, maxReductionDb: -20 * Math.log10(minGain) };
}
/** Put the final mix under the picture (AAC 256k), for a file that plays anywhere. */
export async function muxVideo(video, audio, file) {
  await ff(['-i', video, '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', file]);
  return file;
}
