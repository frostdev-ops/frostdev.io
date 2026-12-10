import type { APIRoute } from 'astro';
import { wikiCorpus } from '../../../lib/kilnPalette';

// /kiln/palette/wiki-corpus.json: the wiki's text in sections, which Kiln AI answers from (server/docs-chat.mjs reads it
// from the site; the palette in the browser never loads it).
export const GET: APIRoute = () => new Response(JSON.stringify(wikiCorpus()), { headers: { 'Content-Type': 'application/json' } });
