import { defineConfig, mergeConfig } from 'vite';
import base from './vite.config.js';

// Recording server: the voice is recorded here while other shorts are built on the dev server.
// No file watching and no hot reload, so edits to the engine or to other stories never reload this
// page; new code arrives only when the page is reloaded by hand or the server is restarted.
export default mergeConfig(base, defineConfig({
  server: { port: 5180, strictPort: true, watch: null, hmr: false },
}));
