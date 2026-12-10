// Who may see what in frostdev HQ (docs/hq.md, Members): two roles, read from the environment.
//
//   ADMIN_EMAILS  a comma-separated list of Google accounts; an admin sees and does everything.
//   HQ_MEMBERS    `email=section,section;github:<numeric-id>=section`: a member sees only the listed sections.
//   HQ_OWNER_EMAILS  a comma-separated list of Google accounts, each also in ADMIN_EMAILS: the owner's own section
//                 (`owner`: Kiln AI's model settings). Being an admin is not enough; unset, the section is nobody's. Its
//                 routes answer another admin with the ordinary 404 of a route that doesn't exist.
//
// An email in both lists is an admin. Emails and section names compare case-insensitively and trimmed. A section name
// that isn't in SECTIONS is a startup warning and grants nothing (`admin` is not a section a member can be given).
// The role is looked up on every request, never kept in the session, so taking an email out of the config ends its
// access at the next request (the sessions in the database stay, but belong to nobody).
//
// Every route HQ serves has a place in ROUTES: the first entry whose pattern matches the path (after /hq) names the
// section it belongs to. A path no entry matches is `admin`: a route nobody mapped is closed to members, and the test
// (server/hq-members.test.mjs) lists this table, so a new route that isn't in it fails closed and loudly.

/** The sections a member can be given, with what each one opens. */
export const SECTIONS = Object.freeze({
  'kiln-stats': 'Kiln · Downloads and Active users (with the Kiln against ShroudForge/EMF charts), and the Kiln numbers on the Overview',
  runner: 'Kiln · Runner: your disposable lab/build VM, SSH key and runner-only API tokens',
  requests: 'Kiln · Requests: the list and its decisions',
  crucible: 'Kiln · Crucible: reports, takedowns, the file blocklist and account bans (not deleting a person\'s data)',
});
/** Everything else: Glaze, Looks, Mods, Glaze reports, Security, Activity, the audit log, page views, settings. Admins only. */
export const ADMIN = 'admin';
/** Open to any signed-in account (the page itself, sign-out, who am I, the shared scripts). */
export const ANY = 'any';
/** The owner's alone (HQ_OWNER_EMAILS): not even another admin may use it, or learn that it exists. */
export const OWNER = 'owner';

// path: matched against the request path with /hq cut off. sample: paths that match it (the test hits each one).
export const ROUTES = Object.freeze([
  { section: ANY, path: /^\/?$/, sample: ['', '/'], what: 'the HQ page, cut down to the account\'s sections' },
  { section: ANY, path: /^\/logout$/, sample: ['/logout'], what: 'sign out' },
  { section: ANY, path: /^\/api\/me$/, sample: ['/api/me'], what: 'who is signed in, the role and its sections' },
  { section: ANY, path: /^\/(?:app|charts)\.js$/, sample: ['/app.js', '/charts.js'], what: 'the shell and the chart library (code, no data)' },
  { section: 'kiln-stats', path: /^\/versus\.js$/, sample: ['/versus.js'], what: 'the Kiln against ShroudForge charts' },
  { section: 'crucible', path: /^\/crucible\.js$/, sample: ['/crucible.js'], what: 'the Crucible view' },
  { section: 'runner', path: /^\/runner\.js$/, sample: ['/runner.js'], what: 'the runner view' },
  { section: 'runner', path: /^\/api\/runner\/(?:status|server|key|tokens(?:\/[a-f0-9]{24})?)$/, sample: ['/api/runner/status', '/api/runner/server', '/api/runner/key', '/api/runner/tokens', '/api/runner/tokens/' + 'a'.repeat(24)], what: 'member-scoped runner operations' },
  { section: 'requests', path: /^\/requests\.js$/, sample: ['/requests.js'], what: 'the Requests view' },
  { section: ADMIN, path: /^\/(?:gallery|viewer|security|reports|notices)\.js$/, sample: ['/gallery.js', '/viewer.js', '/security.js', '/reports.js', '/notices.js'], what: 'the Glaze review, file viewer, security, Glaze reports and Kiln notices views' },
  { section: 'kiln-stats', path: /^\/api\/stats\/(?:kiln|active|public|status)$/, sample: ['/api/stats/kiln', '/api/stats/active', '/api/stats/public', '/api/stats/status'],
    what: 'Kiln downloads, Active users, and the public numbers and collection status (a member gets the Kiln parts only)' },
  { section: ADMIN, path: /^\/api\/stats\//, sample: ['/api/stats/site', '/api/stats/other'], what: 'every other statistics file: the site\'s page views' },
  { section: ADMIN, path: /^\/api\/crucible\/users(?:\/|$)/, sample: ['/api/crucible/users/123456789012345678'], what: 'Crucible: delete a person\'s data' },
  { section: 'crucible', path: /^\/api\/crucible(?:\/|$)/, sample: ['/api/crucible', '/api/crucible/stats', '/api/crucible/reports', '/api/crucible/packs', '/api/crucible/blocklist', '/api/crucible/bans'],
    what: 'Crucible\'s admin routes, through the allowlist' },
  { section: 'requests', path: /^\/api\/requests(?:\/decision)?$/, sample: ['/api/requests', '/api/requests/decision'], what: 'Kiln\'s request list and a decision on a card' },
  { section: ADMIN, path: /^\/api\/kiln-status(?:\/|$)/, sample: ['/api/kiln-status', '/api/kiln-status/announcement', '/api/kiln-status/announcement/delete', '/api/kiln-status/poll'], what: 'Kiln static status feed and notices' },
  { section: ADMIN, path: /^\/api\/glaze$/, sample: ['/api/glaze'], what: 'Glaze\'s numbers and the gallery\'s records' },
  { section: ADMIN, path: /^\/api\/glaze-reports(?:\/|$)/, sample: ['/api/glaze-reports', '/api/glaze-reports/gr_aaaaaaaaaaaa', '/api/glaze-reports/gr_aaaaaaaaaaaa/download', '/api/glaze-reports/gr_aaaaaaaaaaaa/delete'], what: 'Glaze reports' },
  { section: ADMIN, path: /^\/api\/security(?:\/|$)/, sample: ['/api/security', '/api/security/sr_aaaaaaaaaaaa', '/api/security/sr_aaaaaaaaaaaa/delete'], what: 'security requests' },
  { section: ADMIN, path: /^\/api\/data$/, sample: ['/api/data'], what: 'the gallery, the limits, the blocklist and the audit log' },
  { section: ADMIN, path: /^\/api\/live$/, sample: ['/api/live'], what: 'the running review agents' },
  { section: ADMIN, path: /^\/api\/audit$/, sample: ['/api/audit?before=20'], what: 'older audit log pages' },
  { section: ADMIN, path: /^\/api\/(?:looks|mods)\//, sample: ['/api/looks/c-0000000001', '/api/looks/c-0000000001/approve', `/api/mods/${'a'.repeat(16)}/${'b'.repeat(43)}`, `/api/mods/${'a'.repeat(16)}/${'b'.repeat(43)}/decline`], what: 'Looks and mods: records and decisions' },
  { section: OWNER, path: /^\/(?:kiln-ai\.js|api\/kiln-ai(?:\/(?:catalog|model|reset|chat))?)$/, sample: ['/kiln-ai.js', '/api/kiln-ai', '/api/kiln-ai/catalog?provider=openrouter', '/api/kiln-ai/model', '/api/kiln-ai/reset', '/api/kiln-ai/chat'],
    what: 'Kiln AI: the public model (provider, model, the catalogs) and test questions to any listed model' },
  { section: ADMIN, path: /^\/(?:files|bundles)\//, sample: ['/files/looks/c-0000000001', `/files/mods/${'a'.repeat(16)}/${'b'.repeat(43)}`, `/bundles/mods/${'a'.repeat(16)}/${'b'.repeat(43)}`], what: 'submitted files and bundles' },
]);

/** The section a path (after /hq, no query) belongs to. A path nobody mapped is `admin`. */
export const sectionFor = (p) => ROUTES.find((r) => r.path.test(p))?.section ?? ADMIN;

const normal = (v) => String(v ?? '').trim().toLowerCase();
const ALL = Object.freeze(new Set([...Object.keys(SECTIONS), ADMIN]));
const NONE = Object.freeze(new Set());

// Legacy Google keys stay emails. GitHub keys have a reserved namespace and canonical positive, safe integer id.
// Never interpret a malformed provider key as an email, even if it contains @.
export const githubIdentity = (id) => Number.isSafeInteger(id) && id > 0 ? `github:${id}` : '';
const identity = (value) => {
  const key = normal(value);
  if (key.startsWith('github:')) {
    const id = key.slice(7);
    return /^[1-9][0-9]*$/.test(id) && githubIdentity(Number(id)) === key ? key : '';
  }
  return key.includes('@') && !/[:\s]/.test(key) ? key : '';
};
/** ADMIN_EMAILS → Google emails only; provider keys here never grant admin access. */
export const parseAdmins = (text) => new Set(String(text || '').split(',').map(identity).filter((key) => key && !key.startsWith('github:')));

/**
 * HQ_MEMBERS → Map(account key → Set(section)). `email=section,section;email=section`, split at an entry's last `=`. An entry
 * that isn't that, a section that doesn't exist and a member left with no section are each warned about and grant
 * nothing; an email listed twice gets both lists.
 */
export function parseMembers(text, warn = () => {}) {
  const members = new Map();
  for (const raw of String(text || '').split(';')) {
    const entry = raw.trim();
    if (!entry) continue;
    const at = entry.lastIndexOf('=');
    const email = identity(at < 0 ? '' : entry.slice(0, at));
    if (!email) { warn(`HQ_MEMBERS: skipped "${entry}", which isn't email=section,section or github:<numeric-id>=section,section.`); continue; }
    const wanted = entry.slice(at + 1).split(',').map(normal).filter(Boolean);
    const given = new Set();
    for (const name of wanted) {
      if (Object.hasOwn(SECTIONS, name)) given.add(name);
      else warn(`HQ_MEMBERS: ${email}: "${name}" is not a section${name === ADMIN ? ' a member can be given (admin is ADMIN_EMAILS)' : ` (they are ${Object.keys(SECTIONS).join(', ')})`}; nothing was granted for it.`);
    }
    if (!given.size) { warn(`HQ_MEMBERS: ${email} has no valid section, so can't sign in.`); continue; }
    members.set(email, new Set([...(members.get(email) || []), ...given]));
  }
  return members;
}

// One deliberate alternate sign-in, never a grant on the GitHub identity itself. No normalization of this setting:
// accept exactly github:<canonical numeric id>=<canonical lowercase admin email>, with no whitespace or list syntax.
const parseAdminGithubAlias = (text, admins, members, warn) => {
  if (!text) return null;
  const match = /^github:([1-9][0-9]*)=([^\s:;,=@]+@[^\s:;,=@]+)$/.exec(text);
  if (!match || match[0] !== text || githubIdentity(Number(match[1])) !== `github:${match[1]}`
    || identity(match[2]) !== match[2] || !admins.has(match[2])) {
    warn('HQ_ADMIN_GITHUB_ALIAS: disabled; expected one canonical github:<numeric-id>=<lowercase-admin-email> mapping to ADMIN_EMAILS.');
    return null;
  }
  const actor = `github:${match[1]}`;
  // Even an empty/invalid/duplicate member declaration conflicts. Do not let parseMembers dropping invalid sections
  // turn a mistaken member grant into an admin link. The destination's own member grants (e.g. runner) are unchanged.
  if (members.split(';').some((entry) => identity(entry.split('=')[0]) === actor)) {
    warn('HQ_ADMIN_GITHUB_ALIAS: disabled; the GitHub identity is also declared in HQ_MEMBERS.');
    return null;
  }
  return { actor, email: match[2] };
};

/**
 * The roles, read from the current configuration on every call. `admins` and `members` are the two lists' text, or
 * functions that return it (a test changes the config under a running server this way). Warnings are given to `warn` when
 * the text first shows up, and again only if it changes.
 * lookup(account key: Google email or github:<id>) → { role: 'admin', sections } | { role: 'member', sections } | null.
 */
export function hqAccess({ admins = '', members = '', adminGithubAlias = '', owners = '', warn = (m) => console.warn(`gallery: ${m}`) } = {}) {
  const read = (v) => (typeof v === 'function' ? v() : v);
  let seen = null, adminSet = new Set(), memberMap = new Map(), alias = null, ownerSet = new Set();
  const current = () => {
    const a = String(read(admins) ?? ''), m = String(read(members) ?? ''), g = String(read(adminGithubAlias) ?? ''), o = String(read(owners) ?? '');
    if (seen?.a !== a || seen?.m !== m || seen?.g !== g || seen?.o !== o) {
      seen = { a, m, g, o };
      adminSet = parseAdmins(a);
      memberMap = parseMembers(m, warn);
      alias = parseAdminGithubAlias(g, adminSet, m, warn);
      for (const email of memberMap.keys()) if (adminSet.has(email)) warn(`HQ_MEMBERS: ${email} is also in ADMIN_EMAILS, so counts as an admin; its member entry changes nothing.`);
      // an owner is an admin too; an entry that isn't one grants nothing (not named here: the owner's address stays out of logs)
      const listed = parseAdmins(o);
      ownerSet = new Set([...listed].filter((e) => adminSet.has(e)));
      if (ownerSet.size < listed.size) warn('HQ_OWNER_EMAILS: an entry is not in ADMIN_EMAILS, so it grants nothing.');
    }
    return { adminSet, memberMap, alias, ownerSet };
  };
  current();
  return {
    /** Whether any admin is configured (HQ is off without one). */
    hasAdmins: () => current().adminSet.size > 0,
    /** Only fresh OAuth may choose this account; existing linked credentials must also match their stored destination. */
    githubAlias(actor) {
      const { alias } = current();
      return alias?.actor === actor ? alias.email : null;
    },
    lookup(email) {
      const { adminSet: a, memberMap: m, ownerSet: o } = current();
      const e = identity(email);
      if (!e) return null;
      if (a.has(e)) return { role: 'admin', sections: ALL, owner: o.has(e) };
      return m.has(e) ? { role: 'member', sections: m.get(e) } : null;
    },
  };
}

/** Whether `who` (a lookup result) may use something in `section`. Admins may use everything but `owner`, which is the
 * owner's alone (HQ_OWNER_EMAILS); `admin` is the admins'. */
export const allows = (who, section) => !!who && (section === OWNER ? who.role === 'admin' && who.owner === true
  : who.role === 'admin' || section === ANY || (section !== ADMIN && who.sections.has(section)));

/** The sections of a lookup result, as /api/me tells the page (`owner` only to the owner). */
export const sectionsOf = (who) => [...(who?.sections ?? NONE), ...(who?.role === 'admin' && who.owner === true ? [OWNER] : [])];

/**
 * The HQ page for an account. In index.html a line that ends with `<!--hq:NAME-->` belongs to section NAME, and so do the
 * lines between a line that is only `<!--hq:NAME-->` and one that is only `<!--/hq-->`. What the account may not use is
 * left out, so a member's page never names Glaze, never loads its scripts and never has its views. The markers go too.
 */
export function shellFor(html, who) {
  const out = [];
  let block = null;
  for (const line of String(html).split('\n')) {
    const open = /^\s*<!--hq:([\w-]+)-->\s*$/.exec(line);
    if (open) { block = allows(who, open[1]); continue; }
    if (/^\s*<!--\/hq-->\s*$/.test(line)) { block = null; continue; }
    const one = /^(.*?)<!--hq:([\w-]+)-->\s*$/.exec(line);
    if (one) { if (block !== false && allows(who, one[2])) out.push(one[1]); continue; }
    if (block !== false) out.push(line);
  }
  return out.join('\n');
}

// Kiln's own sources in public.json: `nexus:kiln`, `github:kiln`. Anything else there is Glaze's or unknown.
const KILN_SOURCE = /^[a-z]+:kiln$/;
const onlyKiln = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([id]) => KILN_SOURCE.test(id)));
// status.json's parts that are Kiln's (the others name the site's page views and Glaze's stores in their notes).
const KILN_PARTS = ['kiln', 'updates'];

/**
 * A statistics file as a member may read it: kiln.json and active.json are Kiln's whole; public.json keeps only Kiln's
 * sources (Nexus and GitHub, in the latest answers, the daily history and the errors) and status.json only Kiln's parts.
 * Returns the JSON text, or null when the file isn't JSON or isn't one a member may read.
 */
export function memberStats(name, text) {
  if (name === 'kiln' || name === 'active') return text;
  let data;
  try { data = JSON.parse(text); } catch { return null; }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  if (name === 'public') {
    return JSON.stringify({ generated: data.generated, sources: onlyKiln(data.sources),
      history: (Array.isArray(data.history) ? data.history : []).map((point) => ({ day: point?.day, ...onlyKiln(point) })), errors: onlyKiln(data.errors) });
  }
  if (name === 'status') {
    return JSON.stringify({ at: data.at, parts: Object.fromEntries(KILN_PARTS.filter((part) => data.parts && Object.hasOwn(data.parts, part)).map((part) => [part, data.parts[part]])) });
  }
  return null;
}
