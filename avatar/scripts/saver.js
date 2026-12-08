// Open the screensaver full screen in a Chrome kiosk window (no tabs, no bars). The whole screensaver
// lives on its own host, port 5183 (scripts/saver-server.js): the avatar page with the bouncing monitor at
// /saver/ and the channel banner scene from the shorts player at /, with no file watching, so edits
// elsewhere in the repository never reload it. The host is started when it is not answering. Cmd+Q quits.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const HOST = 'http://localhost:5183';
const up = async (url) => { try { return (await fetch(url)).ok; } catch { return false; } };

if (!(await up(`${HOST}/saver/`))) {
  console.log(`Starting the screensaver host at ${HOST}…`);
  spawn('node', [path.join(root, 'avatar', 'scripts', 'saver-server.js')], { cwd: root, detached: true, stdio: 'ignore' }).unref();
  for (let i = 0; i < 120 && !(await up(`${HOST}/saver/`)); i++) await new Promise((r) => setTimeout(r, 500));
  if (!(await up(`${HOST}/saver/`))) throw new Error(`The screensaver host did not come up at ${HOST}`);
}

const size = process.argv[2] ? `&size=${process.argv[2]}` : '';
const profile = path.join(os.tmpdir(), 'codebites-saver-chrome');
spawn('open', ['-na', 'Google Chrome', '--args', '--kiosk', `--user-data-dir=${profile}`, '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', `${HOST}/saver/?saver=1${size}`], { stdio: 'ignore' });
console.log(`Screensaver opened full screen: ${HOST}/saver/?saver=1. Cmd+Q closes it.`);
