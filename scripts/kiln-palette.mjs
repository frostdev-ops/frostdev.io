// The command palette's bundle (src/palette): built after the site into dist/kiln/palette/ as palette.js (a fixed name:
// Kiln's API reference loads /kiln/palette/palette.js from its own pages) and content-hashed chunks next to it
// (c-<name>.<hash>.js, cached for a year by ops/public-site.nginx.conf). In `astro dev`, /kiln/palette/palette.js is
// the source module through Vite.
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const entry = fileURLToPath(new URL('../src/palette/boot.ts', import.meta.url));

export default function kilnPalette() {
  return {
    name: 'kiln-palette',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((req, res, next) => {
          if (req.url?.split('?')[0] !== '/kiln/palette/palette.js') return next();
          res.statusCode = 307;
          res.setHeader('Location', '/src/palette/boot.ts');
          res.end();
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const outDir = fileURLToPath(new URL('kiln/palette/', dir));
        const result = await build({
          configFile: false, root, base: '/kiln/palette/', publicDir: false, logLevel: 'warn', clearScreen: false,
          build: {
            outDir, emptyOutDir: false, target: 'es2022', minify: true, sourcemap: false, modulePreload: false,
            copyPublicDir: false, reportCompressedSize: false,
            rollupOptions: {
              input: { palette: entry },
              preserveEntrySignatures: 'strict',
              output: { format: 'es', entryFileNames: 'palette.js', chunkFileNames: 'c-[name].[hash].js' },
            },
          },
        });
        const files = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output ?? []).map((o) => o.fileName);
        logger.info(`kiln palette: ${files.join(', ')}`);
      },
    },
  };
}
