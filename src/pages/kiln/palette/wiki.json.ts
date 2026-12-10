import type { APIRoute } from 'astro';
import { wikiIndex } from '../../../lib/kilnPalette';

// /kiln/palette/wiki.json: the wiki's pages and sections for the command palette (src/palette, src/lib/kilnPalette.ts).
export const GET: APIRoute = () => new Response(JSON.stringify(wikiIndex()), { headers: { 'Content-Type': 'application/json' } });
