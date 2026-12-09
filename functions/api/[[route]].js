// What's on your App Dock? API. One router on D1 (binding DB).
// Anyone can rate, react and vote in battles (an anonymous voter cookie, one vote per dock).
// Posting a dock or a review needs Google sign-in.

const json = (status, data, headers = {}) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });
const rid = (n = 12) => { const a = crypto.getRandomValues(new Uint8Array(n)); return [...a].map(b => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join(''); };
const now = () => Date.now();
const clean = (s, max) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const cookies = req => Object.fromEntries((req.headers.get('cookie') || '').split(';').map(c => c.trim().split('=')).filter(x => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
const ICON = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const PHONES = ['iphone', 'android'];
const REACTIONS = ['mid', 'roast', 'love'];

function cookie(name, value, maxAge, secure) {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`;
}

// Public shape of a dock (never the owner's Google id)
function shape(d, extra = {}) {
  return { id: d.id, title: d.title, phone: d.phone, apps: JSON.parse(d.apps), icons: JSON.parse(d.icons), handle: d.handle, created: d.created,
    score: d.score_n ? Math.round(d.score_sum / d.score_n * 10) / 10 : null, ratings: d.score_n, pin: d.pin || null, ...extra };
}
const DOCK_SELECT = `SELECT d.*, u.handle, (SELECT text FROM comments c WHERE c.dock_id = d.id AND c.hidden = 0 ORDER BY c.votes DESC, c.created ASC LIMIT 1) AS pin,
  (SELECT MAX(votes) FROM comments c WHERE c.dock_id = d.id AND c.hidden = 0) AS top_votes FROM docks d JOIN users u ON u.id = d.uid WHERE d.hidden = 0`;

export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method;
  const secure = url.protocol === 'https:';
  const db = env.DB;
  if (!db) return json(503, { error: 'The database isn’t connected yet.' });

  // Writes must come from this site (simple CSRF guard), except the share-sheet upload, which the phone posts as a form
  if (method !== 'GET' && path !== '/api/share') {
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return json(403, { error: 'Not allowed from another site.' });
    if (!(request.headers.get('content-type') || '').includes('application/json') && method !== 'DELETE') return json(415, { error: 'Send JSON.' });
  }
  const body = async () => { try { return await request.json(); } catch { return {}; } };

  // Who is this? A signed-in user (session cookie) and/or an anonymous voter id
  const ck = cookies(request);
  const setCookies = [];
  let user = null;
  if (ck.s) user = await db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.uid WHERE s.token = ?').bind(ck.s).first();
  // ponytail: anonymous votes are one per browser cookie; add a per-IP daily cap if brigading shows up
  let voter = user ? 'u:' + user.id : (/^[a-z0-9]{16}$/.test(ck.v || '') ? ck.v : null);
  if (!voter) { voter = rid(16); setCookies.push(cookie('v', voter, 60 * 60 * 24 * 400, secure)); }
  const reply = (status, data) => { const r = json(status, data); setCookies.forEach(c => r.headers.append('set-cookie', c)); return r; };
  const needUser = () => user ? null : reply(401, { error: 'Sign in to do that. Rating stays open to everyone.' });

  let m;
  try {
    // ----- config and session -----
    if (path === '/api/config' && method === 'GET') return reply(200, { googleClientId: env.GOOGLE_CLIENT_ID || null });
    if (path === '/api/me' && method === 'GET') return reply(200, { user: user ? { id: user.id, handle: user.handle } : null });

    if (path === '/api/auth/google' && method === 'POST') {
      const cid = env.GOOGLE_CLIENT_ID; if (!cid) return reply(501, { error: 'Google sign-in isn’t set up yet.' });
      const b = await body(); if (!/^[\w-]+\.[\w-]+\.[\w-]+$/.test(b.credential || '')) return reply(400, { error: 'Google didn’t send a sign-in.' });
      let t; try { const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(b.credential)); t = await r.json(); if (!r.ok) throw 0; } catch { return reply(401, { error: 'Google couldn’t confirm that sign-in. Try again.' }); }
      if (t.aud !== cid || !['accounts.google.com', 'https://accounts.google.com'].includes(t.iss) || +t.exp * 1000 < now()) return reply(401, { error: 'Google couldn’t confirm that sign-in. Try again.' });
      let u = await db.prepare('SELECT * FROM users WHERE google_sub = ?').bind(t.sub).first();
      if (!u) {
        // Handle from the first name, made unique; the email is never stored
        const base = (clean(t.given_name, 20).toLowerCase().replace(/[^a-z0-9]/g, '') || 'docker').slice(0, 15);
        let handle = base; for (let i = 0; await db.prepare('SELECT 1 FROM users WHERE handle = ?').bind(handle).first(); i++) handle = base + (i < 5 ? Math.floor(Math.random() * 90 + 10) : rid(4));
        u = { id: rid(10), google_sub: t.sub, handle, created: now() };
        await db.prepare('INSERT INTO users (id, google_sub, handle, created) VALUES (?, ?, ?, ?)').bind(u.id, u.google_sub, u.handle, u.created).run();
      }
      const s = rid(24);
      await db.prepare('INSERT INTO sessions (token, uid, created) VALUES (?, ?, ?)').bind(s, u.id, now()).run();
      setCookies.push(cookie('s', s, 60 * 60 * 24 * 90, secure));
      // carry anonymous votes over isn't needed: a signed-in voter is a new voter id, so no double counting through sign-in either
      return reply(200, { user: { id: u.id, handle: u.handle } });
    }
    if (path === '/api/auth/logout' && method === 'POST') {
      if (ck.s) await db.prepare('DELETE FROM sessions WHERE token = ?').bind(ck.s).run();
      setCookies.push(cookie('s', '', 0, secure));
      return reply(200, { ok: true });
    }

    // ----- app names: App Store search, names only (icons come from the user's own screenshot) -----
    if (path === '/api/apps' && method === 'GET') {
      const q = clean(url.searchParams.get('q'), 40); if (q.length < 2) return reply(200, { apps: [] });
      const r = await fetch(`https://itunes.apple.com/search?entity=software&limit=6&term=${encodeURIComponent(q)}`, { cf: { cacheTtl: 86400 } });
      const d = r.ok ? await r.json() : { results: [] };
      return reply(200, { apps: [...new Set(d.results.map(x => clean(x.trackName, 40).replace(/\s*[-:–—|].*$/, '')))].slice(0, 6) });
    }

    // ----- share sheet / iPhone Shortcut: a screenshot arrives as a form post, the page picks it up -----
    if (path === '/api/share' && method === 'POST') {
      const form = await request.formData(); const f = form.get('screenshot') || form.get('file') || form.get('image');
      if (!f || typeof f === 'string' || !/^image\/(png|jpeg|webp|heic|heif)$/.test(f.type) || f.size > 8e6) return Response.redirect(url.origin + '/?share=bad#post', 303);
      // Held in the edge cache for 10 minutes, read once by the page, never in the database (the page keeps only the dock)
      const id = rid(16);
      await caches.default.put(new Request(`${url.origin}/__share/${id}`), new Response(f.stream(), { headers: { 'content-type': f.type, 'cache-control': 'max-age=600' } }));
      return Response.redirect(`${url.origin}/?share=${id}#post`, 303);
    }
    if ((m = path.match(/^\/api\/share\/([a-z0-9]{16})$/)) && method === 'GET') {
      const key = new Request(`${url.origin}/__share/${m[1]}`);
      const hit = await caches.default.match(key);
      if (!hit) return reply(404, { error: 'That screenshot has expired. Share it again.' });
      await caches.default.delete(key);
      return new Response(hit.body, { headers: { 'content-type': hit.headers.get('content-type'), 'cache-control': 'no-store' } });
    }

    // ----- feed -----
    if (path === '/api/feed' && method === 'GET') {
      const sort = url.searchParams.get('sort'); const phone = url.searchParams.get('phone');
      const before = +url.searchParams.get('before') || 0;
      let sql = DOCK_SELECT; const args = [];
      if (PHONES.includes(phone)) { sql += ' AND d.phone = ?'; args.push(phone); }
      if (sort === 'top') sql += ' AND d.score_n >= 3 ORDER BY (d.score_sum * 1.0 / d.score_n) DESC';
      else if (sort === 'roast') sql += ' ORDER BY top_votes IS NULL, top_votes DESC, d.created DESC';
      else { if (before) { sql += ' AND d.created < ?'; args.push(before); } sql += ' ORDER BY d.created DESC'; }
      sql += ' LIMIT 24';
      const { results } = await db.prepare(sql).bind(...args).all();
      return reply(200, { docks: results.map(d => shape(d)) });
    }

    // ----- one dock: page data, reviews, your own rating -----
    if ((m = path.match(/^\/api\/dock\/([a-z0-9]{12})$/)) && method === 'GET') {
      const d = await db.prepare(DOCK_SELECT + ' AND d.id = ?').bind(m[1]).first();
      if (!d) return reply(404, { error: 'That dock isn’t on the wall.' });
      const { results: reviews } = await db.prepare('SELECT c.id, c.text, c.votes, c.created, u.handle FROM comments c JOIN users u ON u.id = c.uid WHERE c.dock_id = ? AND c.hidden = 0 ORDER BY ' + (url.searchParams.get('sort') === 'new' ? 'c.created DESC' : 'c.votes DESC, c.created ASC') + ' LIMIT 100').bind(d.id).all();
      const mine = await db.prepare('SELECT score, reaction FROM ratings WHERE dock_id = ? AND voter = ?').bind(d.id, voter).first();
      const better = d.score_n ? await db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN score_sum * 1.0 / score_n < ? THEN 1 ELSE 0 END) AS below FROM docks WHERE hidden = 0 AND score_n > 0').bind(d.score_sum / d.score_n).first() : null;
      const reacts = await db.prepare('SELECT reaction, COUNT(*) AS n FROM ratings WHERE dock_id = ? AND reaction IS NOT NULL GROUP BY reaction ORDER BY n DESC').bind(d.id).all();
      return reply(200, { dock: shape(d, { betterThan: better && better.n > 1 ? Math.round(better.below / (better.n - 1) * 100) : null, reactions: reacts.results, mine: user && user.id === d.uid }), reviews, yours: mine || null });
    }

    // ----- post a dock -----
    if (path === '/api/dock' && method === 'POST') {
      const no = needUser(); if (no) return no;
      const b = await body();
      const apps = Array.isArray(b.apps) ? b.apps.map(a => clean(a, 40)) : [];
      const icons = Array.isArray(b.icons) ? b.icons : [];
      if (apps.length < 3 || apps.length > 6 || apps.some(a => !a)) return reply(400, { error: 'A dock needs 3 to 6 named apps.' });
      if (icons.length !== apps.length || icons.some(i => typeof i !== 'string' || !ICON.test(i) || i.length > 80000)) return reply(400, { error: 'Those icon pictures didn’t come through. Try the screenshot again.' });
      if (!PHONES.includes(b.phone)) return reply(400, { error: 'Pick iPhone or Android.' });
      const recent = await db.prepare('SELECT COUNT(*) AS n FROM docks WHERE uid = ? AND created > ?').bind(user.id, now() - 864e5).first();
      if (recent.n >= 5) return reply(429, { error: 'Five docks a day is the limit. Come back tomorrow.' });
      const id = rid(12);
      const title = clean(b.title, 60) || 'Untitled';
      await db.prepare('INSERT INTO docks (id, uid, title, phone, apps, icons, created) VALUES (?, ?, ?, ?, ?, ?, ?)').bind(id, user.id, title, b.phone, JSON.stringify(apps), JSON.stringify(icons), now()).run();
      return reply(201, { id, url: `/?dock=${id}` });
    }
    if ((m = path.match(/^\/api\/dock\/([a-z0-9]{12})$/)) && method === 'DELETE') {
      const no = needUser(); if (no) return no;
      const r = await db.prepare('DELETE FROM docks WHERE id = ? AND uid = ?').bind(m[1], user.id).run();
      if (!r.meta.changes) return reply(404, { error: 'Only the owner can take a dock down.' });
      await db.batch([db.prepare('DELETE FROM ratings WHERE dock_id = ?').bind(m[1]), db.prepare('DELETE FROM comments WHERE dock_id = ?').bind(m[1])]);
      return reply(200, { ok: true });
    }

    // ----- rate and react: anyone, once per dock (changing your mind replaces it) -----
    if ((m = path.match(/^\/api\/dock\/([a-z0-9]{12})\/rate$/)) && method === 'POST') {
      const b = await body();
      const score = b.score == null ? null : Math.round(+b.score);
      const reaction = b.reaction == null ? null : String(b.reaction);
      if (score !== null && !(score >= 1 && score <= 10)) return reply(400, { error: 'Scores go from 1 to 10.' });
      if (reaction !== null && !REACTIONS.includes(reaction)) return reply(400, { error: 'Unknown reaction.' });
      const d = await db.prepare('SELECT id, uid FROM docks WHERE id = ? AND hidden = 0').bind(m[1]).first();
      if (!d) return reply(404, { error: 'That dock isn’t on the wall.' });
      if (user && d.uid === user.id) return reply(400, { error: 'You can’t rate your own dock.' });
      const old = await db.prepare('SELECT score, reaction FROM ratings WHERE dock_id = ? AND voter = ?').bind(d.id, voter).first();
      const nextScore = score ?? old?.score ?? null, nextReact = b.reaction === undefined ? old?.reaction ?? null : reaction;
      const ops = [db.prepare('INSERT INTO ratings (dock_id, voter, score, reaction, created) VALUES (?, ?, ?, ?, ?) ON CONFLICT(dock_id, voter) DO UPDATE SET score = excluded.score, reaction = excluded.reaction').bind(d.id, voter, nextScore, nextReact, now())];
      if (old?.score != null && nextScore != null) ops.push(db.prepare('UPDATE docks SET score_sum = score_sum + ? WHERE id = ?').bind(nextScore - old.score, d.id));
      else if (old?.score == null && nextScore != null) ops.push(db.prepare('UPDATE docks SET score_sum = score_sum + ?, score_n = score_n + 1 WHERE id = ?').bind(nextScore, d.id));
      await db.batch(ops);
      const t = await db.prepare('SELECT score_sum, score_n FROM docks WHERE id = ?').bind(d.id).first();
      return reply(200, { score: t.score_n ? Math.round(t.score_sum / t.score_n * 10) / 10 : null, ratings: t.score_n });
    }

    // ----- reviews (roasts): signed in -----
    if ((m = path.match(/^\/api\/dock\/([a-z0-9]{12})\/comment$/)) && method === 'POST') {
      const no = needUser(); if (no) return no;
      const text = clean((await body()).text, 280);
      if (text.length < 2) return reply(400, { error: 'Write a review first.' });
      if (!(await db.prepare('SELECT 1 FROM docks WHERE id = ? AND hidden = 0').bind(m[1]).first())) return reply(404, { error: 'That dock isn’t on the wall.' });
      const recent = await db.prepare('SELECT COUNT(*) AS n FROM comments WHERE uid = ? AND created > ?').bind(user.id, now() - 6e4).first();
      if (recent.n >= 5) return reply(429, { error: 'Slow down a little.' });
      const id = rid(12);
      await db.prepare('INSERT INTO comments (id, dock_id, uid, text, created) VALUES (?, ?, ?, ?, ?)').bind(id, m[1], user.id, text, now()).run();
      return reply(201, { review: { id, text, votes: 0, handle: user.handle, created: now() } });
    }
    if ((m = path.match(/^\/api\/comment\/([a-z0-9]{12})\/vote$/)) && method === 'POST') {
      const r = await db.prepare('INSERT OR IGNORE INTO comment_votes (comment_id, voter) VALUES (?, ?)').bind(m[1], voter).run();
      if (r.meta.changes) await db.prepare('UPDATE comments SET votes = votes + 1 WHERE id = ?').bind(m[1]).run();
      const c = await db.prepare('SELECT votes FROM comments WHERE id = ?').bind(m[1]).first();
      return c ? reply(200, { votes: c.votes }) : reply(404, { error: 'That review is gone.' });
    }

    // ----- battles: two docks you haven't judged together, Elo on the result -----
    if (path === '/api/battle' && method === 'GET') {
      const { results } = await db.prepare(DOCK_SELECT + ' ORDER BY RANDOM() LIMIT 12').all();
      const own = user ? user.id : null;
      const pool = results.filter(d => d.uid !== own);
      for (let i = 0; i < pool.length; i++) for (let j = i + 1; j < pool.length; j++) {
        const [a, b] = [pool[i].id, pool[j].id].sort();
        if (!(await db.prepare('SELECT 1 FROM battle_votes WHERE voter = ? AND a = ? AND b = ?').bind(voter, a, b).first())) return reply(200, { pair: [shape(pool[i]), shape(pool[j])] });
      }
      return reply(200, { pair: null });
    }
    if (path === '/api/battle' && method === 'POST') {
      const b = await body();
      const [a, c] = [String(b.a), String(b.b)].sort(); const w = String(b.winner);
      if (a === c || ![a, c].includes(w) || ![a, c].every(x => /^[a-z0-9]{12}$/.test(x))) return reply(400, { error: 'Pick one of the two docks.' });
      const ds = await db.prepare('SELECT id, elo FROM docks WHERE id IN (?, ?) AND hidden = 0').bind(a, c).all();
      if (ds.results.length !== 2) return reply(404, { error: 'One of those docks left the wall.' });
      const r = await db.prepare('INSERT OR IGNORE INTO battle_votes (voter, a, b, winner, created) VALUES (?, ?, ?, ?, ?)').bind(voter, a, c, w, now()).run();
      if (r.meta.changes) {
        const W = ds.results.find(d => d.id === w), L = ds.results.find(d => d.id !== w);
        const e = 1 / (1 + 10 ** ((L.elo - W.elo) / 400)), k = 24;
        await db.batch([db.prepare('UPDATE docks SET elo = elo + ?, wins = wins + 1, games = games + 1 WHERE id = ?').bind(k * (1 - e), W.id),
          db.prepare('UPDATE docks SET elo = elo - ?, games = games + 1 WHERE id = ?').bind(k * (1 - e), L.id)]);
      }
      const tally = await db.prepare('SELECT COUNT(*) AS n, SUM(winner = ?) AS won FROM battle_votes WHERE a = ? AND b = ?').bind(w, a, c).first();
      return reply(200, { agree: Math.round(tally.won / tally.n * 100), votes: tally.n });
    }

    // ----- rankings: this week by Elo (at least 3 battles), plus most roasted -----
    if (path === '/api/rankings' && method === 'GET') {
      const week = now() - 7 * 864e5;
      const { results: top } = await db.prepare(DOCK_SELECT + ' AND d.created > ? AND d.games >= 3 ORDER BY d.elo DESC LIMIT 10').bind(week).all();
      const roasted = await db.prepare(DOCK_SELECT + ' AND d.created > ? AND top_votes IS NOT NULL ORDER BY (SELECT COUNT(*) FROM ratings r WHERE r.dock_id = d.id AND r.reaction = \'roast\') DESC LIMIT 1').bind(week).first();
      return reply(200, { top: top.map(d => shape(d)), mostRoasted: roasted ? shape(roasted) : null });
    }

    // ----- reports and moderation -----
    if (path === '/api/report' && method === 'POST') {
      const b = await body(); const reason = clean(b.reason, 200) || 'No reason given';
      const dock = /^[a-z0-9]{12}$/.test(b.dock || '') ? b.dock : null, comment = /^[a-z0-9]{12}$/.test(b.comment || '') ? b.comment : null;
      if (!dock && !comment) return reply(400, { error: 'Report a dock or a review.' });
      await db.prepare('INSERT INTO reports (id, dock_id, comment_id, voter, reason, created) VALUES (?, ?, ?, ?, ?, ?)').bind(rid(12), dock, comment, voter, reason, now()).run();
      // three separate reports hide it until a moderator looks
      const n = await db.prepare('SELECT COUNT(DISTINCT voter) AS n FROM reports WHERE ' + (dock ? 'dock_id = ?' : 'comment_id = ?')).bind(dock || comment).first();
      if (n.n >= 3) await db.prepare(dock ? 'UPDATE docks SET hidden = 1 WHERE id = ?' : 'UPDATE comments SET hidden = 1 WHERE id = ?').bind(dock || comment).run();
      return reply(200, { ok: true });
    }
    if (path === '/api/mod') {
      if (!env.MOD_KEY || url.searchParams.get('key') !== env.MOD_KEY) return reply(404, { error: 'Not found.' });
      if (method === 'POST') {
        const b = await body(); const hide = b.hide ? 1 : 0;
        if (b.dock) await db.prepare('UPDATE docks SET hidden = ? WHERE id = ?').bind(hide, b.dock).run();
        if (b.comment) await db.prepare('UPDATE comments SET hidden = ? WHERE id = ?').bind(hide, b.comment).run();
        return reply(200, { ok: true });
      }
      const { results } = await db.prepare('SELECT dock_id, comment_id, COUNT(*) AS n, GROUP_CONCAT(reason, \' | \') AS reasons, MAX(created) AS last FROM reports GROUP BY dock_id, comment_id ORDER BY last DESC LIMIT 100').all();
      return reply(200, { reports: results });
    }

    return reply(404, { error: 'Not found.' });
  } catch (e) {
    return reply(500, { error: 'Something went wrong on our side. Try again.' });
  }
}
