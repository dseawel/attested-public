// The one piece of Attested that runs on a server: Cloudflare serves the built site itself (wrangler.jsonc), and this
// Worker answers /api/count, Attested's own counts: how many times Read was opened, a word was tapped,
// Parallels was opened and feedback was clicked. It adds one to a daily total and keeps nothing else: no address, no
// browser, no page, no time of day, no cookie. src/lib/count.js sends them; DEPLOYMENT.md says how to set up and read them.
// Everything else goes back to the built files, as if this weren't here.
const SITES = ['attested.study', 'attestedbible.com'];
const EVENTS = ['read', 'word', 'parallels', 'feedback'];

const TABLE = `CREATE TABLE IF NOT EXISTS counts (
  day TEXT NOT NULL, site TEXT NOT NULL, event TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, site, event)) WITHOUT ROWID`;
const ADD = `INSERT INTO counts (day, site, event, n) VALUES (?, ?, ?, 1)
  ON CONFLICT (day, site, event) DO UPDATE SET n = n + 1`;

const siteOf = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; } };

async function count(request, env) {
  const done = new Response(null, { status: 204 });
  const site = siteOf(request.url);
  // Only the real sites, only from their own pages, and only once the database is connected.
  if (!env.COUNTS || !SITES.includes(site) || siteOf(request.headers.get('Origin')) !== site) return done;
  const event = (await request.text()).slice(0, 20);
  if (!EVENTS.includes(event)) return done;
  const day = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Chicago' });
  const add = () => env.COUNTS.prepare(ADD).bind(day, site, event).run();
  try {
    await add();
  } catch {
    // The very first count makes the table. Anything else that goes wrong only loses a count.
    try { await env.COUNTS.prepare(TABLE).run(); await add(); } catch { /* not counted */ }
  }
  return done;
}

export default {
  fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/count') return env.ASSETS.fetch(request);
    return request.method === 'POST' ? count(request, env) : new Response(null, { status: 405 });
  },
};
