import { defineConfig } from 'vite';
import { outServer } from './scripts/lib/out-server.js';

// The dev server also keeps each story's files (exports, voice takes) in shorts/out/<story>/ and saves
// voice-over texts edited in the player to stories/<story>/script.json (no reload on save).
export default defineConfig({
  plugins: [outServer()],
  server: { port: 5180, watch: { ignored: ['**/out/**', '**/stories/*/script.json'] } },
});
