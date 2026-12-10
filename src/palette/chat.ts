// Kiln AI's browser side: the request (POST /kiln/ai/chat, server/docs-chat.mjs) and its server-sent event stream.
//   event: meta      {left, perDay}                 questions left today, once the question is accepted
//   event: sources   {sources:[{n,title,page,url,kind}]}   the docs the answer may cite as [n]
//   event: delta     {text}                         the next piece of the answer
//   event: done      {finish:'stop'|'length', left}
//   event: error     {error, message}               the answer stopped (upstream, timeout, refused, provider…)
// A refused question is a JSON error instead ({error, message, resets?, left?}) with a 4xx/5xx status.

export interface Source { n: number; title: string; page: string; url: string; kind: string }
export interface Status { enabled: boolean; left: number; perDay: number; resets: string; maxChars: number; maxTurns: number }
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
  meta?: (d: { left: number; perDay: number }) => void;
  sources?: (s: Source[]) => void;
  delta?: (text: string) => void;
  done?: (d: { finish: string; left: number }) => void;
}

const MESSAGES: Record<string, string> = {
  network: "Kiln AI couldn't be reached. Check your connection and try again.",
  broken: 'The answer was cut off. Try again in a moment.',
  upstream: "Kiln AI couldn't answer just now. Try again in a moment.",
};

/** Ask: resolves once the answer is complete, throws ChatError when refused or stopped, AbortError when aborted. */
export async function ask(endpoint: string, body: { messages: Message[]; page?: string }, on: Handlers, signal?: AbortSignal): Promise<void> {
  let r: Response;
  try {
    r = await fetch(endpoint, {
      method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
      body: JSON.stringify(body), signal, credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer',
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new ChatError('network', MESSAGES.network);
  }
  if (!r.ok || !(r.headers.get('content-type') ?? '').includes('text/event-stream')) {
    let j: { error?: string; message?: string; resets?: string } = {};
    try { j = await r.json(); } catch { /* not JSON */ }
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
        if (ev.event === 'meta') on.meta?.({ left: Number(d.left) || 0, perDay: Number(d.perDay) || 0 });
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
    return typeof j?.enabled === 'boolean' ? j as Status : null;
  } catch { return null; }
}
