import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { defineConfig } from 'vite';

// In a workspace, npm may hoist dependencies above this package. Browser tooling and
// tests import `/node_modules/three/...` by URL, so map that prefix to wherever three resolves.
const require = createRequire(import.meta.url);
const threeRoot = resolve(dirname(require.resolve('three')), '..');

export default defineConfig({
  resolve: {
    alias: [{ find: /^\/node_modules\/three\//, replacement: `${threeRoot}/` }],
  },
  server: {
    fs: { allow: [import.meta.dirname, threeRoot] },
  },
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        dispatch: resolve(import.meta.dirname, 'dispatch.html'),
        story: resolve(import.meta.dirname, 'story.html'),
      },
    },
  },
});
