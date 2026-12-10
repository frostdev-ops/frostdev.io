// @ts-check
import { defineConfig } from 'astro/config';
import kilnPalette from './scripts/kiln-palette.mjs';

export default defineConfig({
  site: 'https://frostdev.io',
  output: 'static',
  compressHTML: true,
  build: { assets: '_site' },
  // The launcher's Community tab linked /kiln/docs (0.2.0-dev.30 and older); the docs are the wiki.
  redirects: { '/kiln/docs': '/kiln/wiki' },
  // the Kiln wiki's and API reference's search and command palette, /kiln/palette/palette.js (src/palette)
  integrations: [kilnPalette()],
  vite: {
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.endsWith('/three/build/three.core.js')) return 'three-core';
            if (id.endsWith('/three/build/three.module.js')) return 'three-renderer';
          },
        },
      },
    },
  },
});
