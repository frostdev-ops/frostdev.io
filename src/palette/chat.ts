// Kiln AI's browser side: the request (POST /kiln/ai/chat, server/docs-chat.mjs) and its server-sent event stream.
//   event: meta      {left, perDay, model}          questions left today, once the question is accepted, and the model
//                                                   answering ({name, maker, via}: the footer names it)
//   event: sources   {sources:[{n,title,page,url,kind}]}   the docs the answer may cite as [n]
//   event: delta     {text}                         the next piece of the answer
//   event: done      {finish:'stop'|'length', left}
//   event: error     {error, message}               the answer stopped (upstream, timeout, refused, provider…)
// A refused question is a JSON error instead ({error, message, resets?, left?}) with a 4xx/5xx status.

export interface Source { n: number; title: string; page: string; url: string; kind: string }
/** The model that answers, as the server names it: "<name> from <maker> via <via>". */
export interface ModelInfo { name: string; maker: string; via: string }
export interface Status { enabled: boolean; left: number; perDay: number; resets: string; maxChars: number; maxTurns: number; model?: ModelInfo }
export interface Message { role: 'user' | 'assistant'; content: string }

export class ChatError extends Error {
  code: string;
  status: number;
  /** when a daily limit resets (ISO time), for limit and busy */
  resets: string;
  constructor(code: string, message: string, status = 0, resets = '') {
    super(message);
    this.code = code;
    this.status = status;
    this.resets = resets;
  }
}

export interface SseEvent { event: string; data: string }

/** An incremental text/event-stream parser: feed it text as it arrives, get whole events back. */
export class SseParser {
  private buf = '';
  private event = '';
  private data: string[] = [];
  feed(chunk: string): SseEvent[] {
    this.buf += chunk;
    const out: SseEvent[] = [];
    for (;;) {
      const m = /\r\n|\r|\n/.exec(this.buf);
      if (!m) break;
      // a lone \r at the very end may be half of \r\n: wait for the next chunk
      if (m[0] === '\r' && m.index === this.buf.length - 1) break;
      const line = this.buf.slice(0, m.index);
      this.buf = this.buf.slice(m.index + m[0].length);
      if (line === '') {
        if (this.data.length) out.push({ event: this.event || 'message', data: this.data.join('\n') });
        this.event = '';
        this.data = [];
        continue;
      }
      if (line.startsWith(':')) continue;
      const at = line.indexOf(':');
      const field = at < 0 ? line : line.slice(0, at);
      let value = at < 0 ? '' : line.slice(at + 1);
      if (value.startsWith(' ')) value = value.slice(1);
      if (field === 'event') this.event = value;
      else if (field === 'data') this.data.push(value);
    }
    return out;
  }
}

export interface Handlers {
  meta?: (d: { left: number; perDay: number; model?: ModelInfo }) => void;
  sources?: (s: Source[]) => void;
  delta?: (text: string) => void;
  done?: (d: { finish: string; left: number }) => void;
}

const MESSAGES: Record<string, string> = {
  network: "Kiln AI couldn't be reached. Check your connection and try again.",
  broken: 'The answer was cut off. Try again in a moment.',
  upstream: "Kiln AI couldn't answer just now. Try again in a moment.",
  owner: 'Your HQ sign-in has ended, so the model picker is gone. Sign in to HQ again to test models; until then the public model answers.',
};

/** Text the server sent for a model, kept short and plain (it is only ever set as text). */
const plain = (v: unknown, max = 80): string => (typeof v === 'string' ? [...v.replace(/[\u0000-\u001f\u007f]/g, '')].slice(0, max).join('').trim() : '');
export const modelInfo = (v: unknown): ModelInfo | undefined => {
  if (!v || typeof v !== 'object') return undefined;
  const m = v as Record<string, unknown>;
  const info = { name: plain(m.name), maker: plain(m.maker), via: plain(m.via) };
  return info.name && info.via ? info : undefined;
};
/** "Kiln AI uses <model> from <maker> via <provider>." */
export const modelLine = (m: ModelInfo | undefined): string => (m ? `Kiln AI uses ${m.name}${m.maker ? ` from ${m.maker}` : ''} via ${m.via}.` : 'Kiln AI answers with an AI model.');

/** The owner's test settings (an HQ session for HQ_OWNER_EMAILS only: anyone else gets a 401, 403 or 404 and no picker). */
export interface OwnerModels { csrf: string; current: string; models: { id: string; label: string }[] }

/** Ask: resolves once the answer is complete, throws ChatError when refused or stopped, AbortError when aborted. */
// owner: { csrf } for the owner's test questions through HQ (/hq/api/kiln-ai/chat), which need HQ's cookie and token;
// every other question goes without credentials.
export async function ask(endpoint: string, body: { messages: Message[]; page?: string; model?: string }, on: Handlers, signal?: AbortSignal, owner?: { csrf: string }): Promise<void> {
  let r: Response;
  try {
    r = await fetch(endpoint, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/event-stream', ...(owner && { 'x-csrf-token': owner.csrf }) },
      body: JSON.stringify(body), signal, credentials: owner ? 'same-origin' : 'omit', cache: 'no-store', referrerPolicy: owner ? 'same-origin' : 'no-referrer',
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new ChatError('network', MESSAGES.network);
  }
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('text/event-stream')) {
    let j: { error?: string; message?: string; resets?: string } = {};
    try { j = await r.json(); } catch { /* not JSON */ }
    // HQ's own refusals (signed out, or no longer the owner): not Kiln AI's words
    if (owner && [401, 403, 404].includes(r.status) && !j.message) throw new ChatError('owner', MESSAGES.owner, r.status);
    throw new ChatError(j.error || (r.status === 429 ? 'limit' : 'upstream'), j.message || MESSAGES.upstream, r.status, j.resets || '');
  }
  const reader = r.body!.pipeThrough(new TextDecoderStream()).getReader();
  const parser = new SseParser();
  let finished = false;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      for (const ev of parser.feed(value)) {
        let d: Record<string, unknown>;
        try { d = JSON.parse(ev.data); } catch { continue; }
        if (ev.event === 'meta') on.meta?.({ left: Number(d.left) || 0, perDay: Number(d.perDay) || 0, ...(modelInfo(d.model) && { model: modelInfo(d.model) }) });
        else if (ev.event === 'sources' && Array.isArray(d.sources)) on.sources?.(d.sources.filter(isSource));
        else if (ev.event === 'delta' && typeof d.text === 'string') on.delta?.(d.text);
        else if (ev.event === 'done') { finished = true; on.done?.({ finish: String(d.finish || 'stop'), left: Number(d.left) || 0 }); }
        else if (ev.event === 'error') throw new ChatError(String(d.error || 'upstream'), String(d.message || MESSAGES.upstream));
      }
    }
  } catch (e) {
    if ((e as Error)?.name === 'AbortError' || e instanceof ChatError) throw e;
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    throw new ChatError('broken', MESSAGES.broken);
  } finally {
    reader.releaseLock();
  }
  if (!finished) throw new ChatError('broken', MESSAGES.broken);
}

const isSource = (s: unknown): s is Source => !!s && typeof s === 'object'
  && typeof (s as Source).n === 'number' && typeof (s as Source).title === 'string' && typeof (s as Source).url === 'string';

export async function status(endpoint: string, signal?: AbortSignal): Promise<Status | null> {
  try {
    const r = await fetch(endpoint, { headers: { accept: 'application/json' }, credentials: 'omit', cache: 'no-store', signal });
    if (!r.ok) return null;
    const j = await r.json();
    if (typeof j?.enabled !== 'boolean') return null;
    const model = modelInfo(j.model);
    return { ...(j as Status), model };
  } catch { return null; }
}

/** Set by HQ's owner-only page (server/admin/kiln-ai.js) in this browser; without it the picker is never asked for. */
export const OWNER_HINT = 'kiln-palette:owner';
const hinted = (): boolean => { try { return globalThis.localStorage?.getItem(OWNER_HINT) === '1'; } catch { return false; } };
const unhint = (): void => { try { globalThis.localStorage?.removeItem(OWNER_HINT); } catch { /* nothing to forget */ } };

/**
 * The owner's model list, from HQ (GET /hq/api/kiln-ai with HQ's cookie): null for everyone else, whom HQ refuses. Asked
 * only when the chat opens in a browser where the owner has opened HQ (OWNER_HINT); a refusal forgets the hint. Nothing is
 * logged for it (nginx keeps no HQ access log).
 */
export async function ownerModels(endpoint: string, signal?: AbortSignal): Promise<OwnerModels | null> {
  if (!hinted()) return null;
  const list = await ownerList(endpoint, signal);
  if (!list) unhint();
  return list;
}

async function ownerList(endpoint: string, signal?: AbortSignal): Promise<OwnerModels | null> {
  try {
    const r = await fetch(endpoint, { headers: { accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store', redirect: 'error', signal });
    if (r.status !== 200 || !(r.headers.get('content-type') ?? '').startsWith('application/json')) return null;
    const j = await r.json();
    if (typeof j?.csrf !== 'string' || !j.csrf || !j.current || typeof j.current.id !== 'string') return null;
    const seen = new Set<string>();
    const models: { id: string; label: string }[] = [];
    for (const m of [j.current, j.envDefault, ...(Array.isArray(j.pinned) ? j.pinned : [])]) {
      if (!m || typeof m.id !== 'string' || seen.has(m.id) || m.id.length > 200) continue;
      seen.add(m.id);
      const info = modelInfo(m);
      models.push({ id: m.id, label: `${info?.name || m.id} · ${m.provider === 'cloudflare' ? 'Cloudflare' : 'OpenRouter'}${m.id === j.current.id ? ' (public)' : ''}` });
    }
    return { csrf: j.csrf, current: j.current.id, models };
  } catch { return null; }
}
