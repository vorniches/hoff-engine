// The screensaver's own host on port 5183: one server for the whole screensaver, with no file watching
// and no hot reload, so edits anywhere in the repository never reload it and flash it black.
// - /saver/ is the avatar app (the bouncing monitor), built once at start into a temporary folder.
// - / opens the screensaver; /?story=… is the shorts story player (the banner scene), run with the recording config on its own port.
// New code arrives only when this server is restarted.
import { build, createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const PORT = 5183;
const out = fs.mkdtempSync(path.join(os.tmpdir(), 'codebites-saver-'));

await build({ root: path.join(root, 'avatar'), base: '/saver/', logLevel: 'warn', build: { outDir: out, emptyOutDir: true } });

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const saverPage = {
  name: 'saver-page',
  configureServer(server) {
    // Any page request to the host opens the screensaver (?saver=1, ?size=… and so on are kept); only the
    // scene the screensaver embeds asks for the player, with ?story=…
    server.middlewares.use((req, res, next) => {
      const url = new URL(req.url, 'http://x');
      if ((url.pathname === '/' || url.pathname === '/index.html') && !url.searchParams.has('story')) {
        url.searchParams.set('saver', '1');
        res.statusCode = 302; res.setHeader('location', `/saver/?${url.searchParams}`); return res.end();
      }
      next();
    });
    server.middlewares.use('/saver', (req, res, next) => {
      const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/+/, '') || 'index.html';
      const file = path.join(out, rel);
      if (!file.startsWith(out) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        if (rel !== 'index.html') return next();
      }
      const target = fs.existsSync(file) && !fs.statSync(file).isDirectory() ? file : path.join(out, 'index.html');
      res.setHeader('content-type', types[path.extname(target)] ?? 'application/octet-stream');
      fs.createReadStream(target).pipe(res);
    });
  },
};

const server = await createServer({
  root: path.join(root, 'shorts'),
  configFile: path.join(root, 'shorts', 'vite.record.config.js'),
  // Its own dependency cache: the shared one belongs to the dev and recording servers.
  cacheDir: path.join(root, 'shorts', 'node_modules', '.vite-saver'),
  plugins: [saverPage],
  server: { port: PORT, strictPort: true, watch: null, hmr: false },
});
await server.listen();
console.log(`Screensaver: http://localhost:${PORT}/`);
