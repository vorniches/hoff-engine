// Open the screensaver full screen: the channel banner scene with the bouncing monitor, in a Chrome
// kiosk window (no tabs, no bars). Starts the avatar dev server (5182) and the shorts dev server (5181)
// when they are not answering; servers that already run are left alone. Quit with Cmd+Q.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const AVATAR = 'http://localhost:5182', SHORTS = 'http://localhost:5181';
const up = async (url) => { try { return (await fetch(url)).ok; } catch { return false; } };

async function ensure(url, workspace) {
  if (await up(url)) return;
  console.log(`Starting ${workspace} dev server…`);
  spawn('npm', ['run', 'dev', '--workspace', workspace], { cwd: root, detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 60 && !(await up(url)); i++) await new Promise((r) => setTimeout(r, 500));
  if (!(await up(url))) throw new Error(`${workspace} did not come up at ${url}`);
}

await ensure(SHORTS, 'shorts');
await ensure(AVATAR, 'crt-avatar');
const size = process.argv[2] ? `&size=${process.argv[2]}` : '';
const profile = path.join(os.tmpdir(), 'codebites-saver-chrome');
spawn('open', ['-na', 'Google Chrome', '--args', '--kiosk', `--user-data-dir=${profile}`, '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', `${AVATAR}/?saver=1${size}`], { stdio: 'ignore' });
console.log('Screensaver opened full screen. Cmd+Q closes it.');
