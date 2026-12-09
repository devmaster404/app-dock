// Live data and posting. Without the API (opened as a file, or the API is down) the page keeps its labelled examples.
(function () {
  const api = async (path, opts = {}) => {
    const r = await fetch('/api' + path, { credentials: 'same-origin', ...opts, headers: opts.body ? { 'content-type': 'application/json' } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(d.error || 'Something went wrong. Try again.'), { status: r.status });
    return d;
  };
  const el = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) { if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (v !== false && v != null) e.setAttribute(k, v); } kids.flat().forEach(c => c != null && e.append(c)); return e; };
  const PHONE = { iphone: 'iPhone', android: 'Android' };
  const REACT = [['mid', 'Mid 😐'], ['roast', 'Roast 💀'], ['love', 'Love 🔥']];
  const params = new URLSearchParams(location.search);
  let me = null, cfg = {}, live = false;

  // ---------- shared pieces ----------
  const iconList = d => el('ul', { class: 'icons', 'aria-label': 'Apps in this dock' }, d.apps.map((name, i) =>
    el('li', {}, el('a', { class: 'app', href: `https://apps.apple.com/search?term=${encodeURIComponent(name)}`, target: '_blank', rel: 'noopener' },
      el('i', {}, el('img', { src: d.icons[i], alt: '', width: 72, height: 72 })), name))));
  const meta = d => el('span', {}, `@${d.handle} · ${PHONE[d.phone]} · `, d.score != null ? [el('b', { class: 'dot' }), `${d.score.toFixed(1)}`] : 'not rated yet');
  const dockUrl = d => `${location.origin}/?dock=${d.id}`;
  async function share(url, text) {
    try { if (navigator.share) { await navigator.share({ title: 'What’s on your App Dock?', text, url }); return; } await navigator.clipboard.writeText(url); toast('Link copied'); }
    catch (e) { if (e.name !== 'AbortError') toast('Copy this link: ' + url); }
  }
  async function rate(d, body, card) {
    try { const r = await api(`/dock/${d.id}/rate`, { method: 'POST', body }); d.score = r.score; card.querySelector('.wl span')?.replaceWith(meta(d)); }
    catch (e) { toast(e.message); }
  }
  function reactRow(d, card, mine) {
    return el('div', { class: 'react' }, REACT.map(([k, label]) => el('button', {
      class: 'chip', 'aria-pressed': String(mine?.reaction === k), 'data-love': k === 'love' ? '' : false, onclick: e => {
        const b = e.currentTarget, on = b.getAttribute('aria-pressed') !== 'true';
        b.parentNode.querySelectorAll('.chip').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', on);
        card.classList.toggle('loved', on && k === 'love');
        if (k === 'roast' && on) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); }
        rate(d, { reaction: on ? k : null }, card);
      }
    }, label)));
  }
  function slider(d, card, mine) {
    const out = el('output', { text: mine?.score ?? '–' });
    const input = el('input', { type: 'range', min: 1, max: 10, step: 1, value: mine?.score ?? 5, 'aria-label': 'Your score out of 10' });
    input.addEventListener('input', () => out.textContent = input.value);
    input.addEventListener('change', () => rate(d, { score: +input.value }, card));
    return el('label', { class: 'rate' }, el('span', { text: 'Your score' }), input, out);
  }

  // ---------- feed ----------
  function dockCard(d) {
    const card = el('article', { class: 'frame lift in', 'data-phone': d.phone, 'data-id': d.id });
    card.append(...[
      el('b', { class: 'sold', 'aria-hidden': 'true' }),
      d.pin ? el('p', { class: 'pull', text: `“${d.pin}”` }) : null,
      iconList(d),
      el('div', { class: 'wl' }, el('em', {}, el('a', { href: `?dock=${d.id}`, onclick: e => { e.preventDefault(); openDock(d.id); }, text: d.title })), meta(d)),
      reactRow(d, card), slider(d, card),
      el('button', { class: 'chip share', type: 'button', onclick: () => share(dockUrl(d), `“${d.title}” on What’s on your App Dock?`) }, 'Share ↗')].filter(Boolean));
    return card;
  }
  async function loadFeed() {
    const q = new URLSearchParams(); if (roast) q.set('sort', 'roast'); if (filt !== 'all') q.set('phone', filt);
    const { docks } = await api('/feed?' + q);
    const feed = document.querySelector('.feed');
    if (!docks.length && !feed.querySelector('[data-id]')) { // nothing posted yet: keep the examples
      document.querySelector('#feedmsg').textContent = 'The wall is empty. Be the first exhibit. These are examples.'; return;
    }
    feed.replaceChildren(...docks.map(dockCard));
    feed.classList.toggle('roast', roast);
    document.querySelector('#roastmode').setAttribute('aria-pressed', roast);
    document.querySelector('#feedmsg').textContent = docks.length ? (roast ? 'Roast mode: best roasts first.' : '') : 'No docks here yet.';
  }

  // ---------- battle ----------
  let pair = null;
  async function loadBattle() {
    const r = await api('/battle'); pair = r.pair;
    const picks = [...document.querySelectorAll('.vs-pick')];
    document.querySelector('#battle').classList.remove('voted'); document.querySelector('#vbar').style.width = '0';
    document.querySelector('#vnext').hidden = true;
    if (!pair) { if (live && document.querySelector('.vs-pick[data-id]')) document.querySelector('#vres').textContent = 'You’ve judged every pair for now. Come back later.'; return; }
    pair.forEach((d, i) => {
      const b = picks[i]; b.dataset.id = d.id; b.classList.remove('won', 'lost'); b.setAttribute('aria-label', `Vote for ${d.title}`);
      b.replaceChildren(el('div', { class: 'frame' }, iconList(d), el('div', { class: 'wl' }, el('em', { text: d.title }), el('span', { text: '@' + d.handle })), el('span', { class: 'pick', text: 'Pick this dock' })));
      b.querySelectorAll('a').forEach(a => a.replaceWith(el('span', { class: 'app' }, ...a.childNodes))); // the whole frame is the vote button
      b.onclick = () => vote(d, b);
    });
    document.querySelector('#vres').textContent = 'Tap the better dock.';
  }
  let voting = false;
  async function vote(d, b) {
    if (voting || b.classList.contains('won')) return; voting = true;
    try {
      const r = await api('/battle', { method: 'POST', body: { a: pair[0].id, b: pair[1].id, winner: d.id } });
      document.querySelectorAll('.vs-pick').forEach(x => x.classList.add(x === b ? 'won' : 'lost'));
      document.querySelector('#battle').classList.add('voted'); document.querySelector('#vbar').style.width = r.agree + '%';
      document.querySelector('#vres').textContent = r.votes > 1 ? `You sided with ${r.agree}% of the gallery.` : 'First vote on this pair.';
      document.querySelector('#vnext').hidden = false; confetti(b);
    } catch (e) { toast(e.message); } finally { voting = false; }
  }

  // ---------- rankings ----------
  async function loadRankings() {
    const { top, mostRoasted } = await api('/rankings');
    if (!top.length) return;
    const no1 = document.querySelector('.no1');
    no1.replaceChildren(el('span', { class: 'rank1', text: '● NO. 1 THIS WEEK' }), iconList(top[0]), el('div', { class: 'wl' }, el('em', { text: top[0].title }), meta(top[0])));
    document.querySelector('.rank').replaceChildren(...top.slice(0, 5).map((d, i) => el('li', {}, el('span', { class: 'n', text: String(i + 1).padStart(2, '0') }),
      el('span', {}, el('em', {}, el('a', { href: `?dock=${d.id}`, onclick: e => { e.preventDefault(); openDock(d.id); }, text: d.title })), el('small', { text: '@' + d.handle })),
      el('span', { class: 'sc', text: d.score != null ? d.score.toFixed(1) : '–' }))));
    const r = document.querySelector('.roasted');
    if (mostRoasted) r.replaceChildren(el('span', { class: 'label', text: 'MOST ROASTED' }), ' ', el('em', { text: mostRoasted.title }), ' ', el('small', { class: 'label', text: '@' + mostRoasted.handle }));
    else r.hidden = true;
  }

  // ---------- one dock: verdict, reviews, report ----------
  const dv = document.querySelector('#dockview');
  dv.querySelector('[data-close]').onclick = () => dv.close();
  dv.addEventListener('click', e => { if (e.target === dv) dv.close(); });
  dv.addEventListener('close', () => { if (params.has('dock')) history.replaceState(null, '', location.pathname); });
  async function openDock(id) {
    const body = dv.querySelector('#dvbody'); body.replaceChildren(el('p', { class: 'sub', text: 'Loading…' }));
    if (!dv.open) dv.showModal();
    let r; try { r = await api('/dock/' + id); } catch (e) { body.replaceChildren(el('p', { class: 'sub', text: e.message })); return; }
    const d = r.dock, card = el('div', { class: 'frame' });
    card.append(iconList(d), el('div', { class: 'wl' }, el('em', { id: 'dv-title', text: d.title }), meta(d)));
    const top = d.reactions[0] ? REACT.find(x => x[0] === d.reactions[0].reaction)?.[1] : null;
    const verdict = el('div', { class: 'verdict' },
      el('span', { class: 'big', text: d.score != null ? d.score.toFixed(1) : '–' }),
      el('p', {}, d.ratings ? `${d.ratings} rating${d.ratings === 1 ? '' : 's'}` : 'Not rated yet', d.betterThan != null ? ` · better than ${d.betterThan}% of docks` : '', top ? ` · top reaction ${top}` : ''));
    const list = el('ol', { class: 'reviews' }, r.reviews.map(review));
    const form = el('form', { class: 'review-form', onsubmit: async e => {
      e.preventDefault(); const t = form.querySelector('textarea');
      if (!me) { const g = el('div', { style: 'margin-top:12px' }); form.querySelector('div')?.remove(); form.append(g); signIn(g, () => { g.remove(); form.requestSubmit(); }); return; }
      try { const { review: rv } = await api(`/dock/${d.id}/comment`, { method: 'POST', body: { text: t.value } }); list.prepend(review(rv)); t.value = ''; } catch (err) { toast(err.message); }
    } }, el('label', { class: 'label', for: 'rvtext', text: 'Your review (the funniest gets pinned to the frame)' }), el('textarea', { id: 'rvtext', maxlength: 280, rows: 2, required: '' }), el('button', { class: 'btn', type: 'submit', text: 'Post review' }));
    const tools = el('div', { class: 'cta-row' },
      el('button', { class: 'btn ghost', type: 'button', onclick: () => share(dockUrl(d), `“${d.title}” on What’s on your App Dock?`) }, 'Share ↗'),
      d.mine ? el('button', { class: 'btn ghost', type: 'button', onclick: async () => { if (!confirm('Take this dock down? Its ratings and reviews go too.')) return; try { await api('/dock/' + d.id, { method: 'DELETE' }); dv.close(); toast('Taken down.'); loadFeed(); } catch (e) { toast(e.message); } } }, 'Take it down')
        : el('button', { class: 'btn ghost', type: 'button', onclick: async () => { const why = prompt('What’s wrong with this dock?'); if (why == null) return; try { await api('/report', { method: 'POST', body: { dock: d.id, reason: why } }); toast('Reported. Thanks.'); } catch (e) { toast(e.message); } } }, 'Report'));
    body.replaceChildren(card, verdict, ...(d.mine ? [el('p', { class: 'label', text: 'Your work. You can’t rate your own dock.' })] : [reactRow(d, card, r.yours), slider(d, card, r.yours)]), el('h4', { text: 'Reviews' }), list, form, tools);
  }
  function review(c) {
    const votes = el('button', { class: 'chip', type: 'button', 'aria-label': 'Funny', onclick: async () => { try { const r = await api(`/comment/${c.id}/vote`, { method: 'POST', body: {} }); votes.textContent = `😂 ${r.votes}`; } catch (e) { toast(e.message); } } }, `😂 ${c.votes}`);
    return el('li', {}, el('p', { class: 'rv', text: c.text }), el('span', { class: 'label', text: '@' + c.handle }), votes);
  }

  // ---------- sign in ----------
  let gsiReady = null;
  function signIn(target, after) {
    if (!cfg.googleClientId) { target.replaceChildren(el('p', { class: 'label', text: 'Sign-in isn’t switched on yet.' })); return; }
    gsiReady ??= new Promise((ok, no) => document.head.append(el('script', { src: 'https://accounts.google.com/gsi/client', async: '', onload: ok, onerror: no })));
    gsiReady.then(() => {
      google.accounts.id.initialize({ client_id: cfg.googleClientId, callback: async ({ credential }) => {
        try { me = (await api('/auth/google', { method: 'POST', body: { credential } })).user; showMe(); after?.(); } catch (e) { toast(e.message); }
      } });
      google.accounts.id.renderButton(target, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with' });
    }).catch(() => target.replaceChildren(el('p', { class: 'label', text: 'Google sign-in didn’t load. Check your connection.' })));
  }
  function showMe() {
    let b = document.querySelector('#mebtn');
    if (!me) { b?.remove(); return; }
    if (!b) { b = el('button', { id: 'mebtn', class: 'chip', type: 'button', onclick: async () => { if (confirm(`Signed in as @${me.handle}. Sign out?`)) { await api('/auth/logout', { method: 'POST', body: {} }); me = null; showMe(); } } }); document.querySelector('header.hd [data-post]').before(b); }
    b.textContent = '@' + me.handle;
  }

  // ---------- post flow ----------
  const dlg = document.querySelector('#post');
  let step = 1, got = null;
  const $p = s => dlg.querySelector(s);
  function show() {
    dlg.querySelectorAll('[data-step]').forEach(s => s.hidden = +s.dataset.step !== step);
    dlg.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < step));
    $p('#stepn').textContent = `Step ${step} of 5`;
    $p('#pnext').textContent = step === 3 ? 'Looks right' : step === 4 ? 'Hang it' : step === 5 ? 'Start judging' : 'Next';
    $p('#pnext').hidden = step === 1 || step === 2;
    $p('#pback').hidden = step === 1 || step === 2 || step === 5;
    $p('#perr').textContent = '';
    if (step === 4) { $p('#psignin').hidden = !!me; if (!me) signIn($p('#gbtn'), () => { $p('#psignin').hidden = true; }); }
  }
  function openPost(at = 1) { if (!got && at > 1) at = 1; step = at; show(); if (!dlg.open) dlg.showModal(); }
  document.querySelectorAll('[data-post]').forEach(b => b.onclick = () => openPost(1));
  $p('#px').onclick = () => dlg.close();
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.querySelectorAll('.opt').forEach(o => o.onclick = () => {
    dlg.querySelectorAll('.opt').forEach(x => x.setAttribute('aria-pressed', x === o));
    dlg.querySelectorAll('.how').forEach(h => h.hidden = h.dataset.for !== o.dataset.how);
  });
  $p('#pfile').addEventListener('change', e => e.target.files[0] && read(e.target.files[0]));

  async function read(file) {
    step = 2; show(); if (!dlg.open) dlg.showModal();
    try { got = await DockCapture.readDock(file); }
    catch { step = 1; show(); $p('#perr').textContent = 'That picture didn’t open. Try a PNG or JPEG screenshot.'; return; }
    got.names = got.icons.map(() => '');
    $p('#punsure').hidden = got.confident;
    const ul = $p('#pconfirm'); ul.replaceChildren(...got.icons.map((src, i) => el('li', {},
      el('img', { src, alt: '', width: 64, height: 64 }),
      el('input', { list: 'appnames', placeholder: `App ${i + 1}`, 'aria-label': `Name of app ${i + 1}`, maxlength: 40, autocomplete: 'off',
        oninput: e => { got.names[i] = e.target.value.trim(); suggest(e.target.value); } }),
      el('button', { class: 'x small', type: 'button', 'aria-label': `Remove app ${i + 1}`, onclick: e => { const li = e.currentTarget.parentNode, k = [...ul.children].indexOf(li); got.icons.splice(k, 1); got.names.splice(k, 1); li.remove(); } }, '×'))));
    dlg.querySelector(`input[name=pphone][value=${got.phone}]`).checked = true;
    step = 3; show(); ul.querySelector('input')?.focus();
  }
  let sugT;
  function suggest(q) {
    clearTimeout(sugT); if (q.trim().length < 2 || !live) return;
    sugT = setTimeout(async () => { try { const { apps } = await api('/apps?q=' + encodeURIComponent(q)); $p('#appnames').replaceChildren(...apps.map(a => el('option', { value: a }))); } catch { } }, 250);
  }
  function suggestTitle() {
    const kinds = Object.fromEntries([...document.querySelectorAll('.pickapp')].map(b => [b.textContent.toLowerCase(), b.dataset.k]));
    return title(got.names.map(n => kinds[n.toLowerCase()] || 'other'));
  }
  $p('#pback').onclick = () => { if (step > 1) { step = step === 3 ? 1 : step - 1; show(); } };
  $p('#pnext').onclick = async () => {
    const err = $p('#perr');
    if (step === 3) {
      if (got.icons.length < 3) { err.textContent = 'A dock needs at least 3 apps.'; return; }
      const blank = got.names.findIndex(n => !n); if (blank >= 0) { err.textContent = `Name app ${blank + 1} first.`; $p('#pconfirm').querySelectorAll('input')[blank].focus(); return; }
      const t = $p('#ttl'); t.placeholder = suggestTitle(); step = 4; show(); return;
    }
    if (step === 4) {
      if (!me) { err.textContent = 'Sign in first, just above.'; return; }
      if (!live) { err.textContent = 'Posting opens at launch.'; return; }
      const btn = $p('#pnext'); btn.disabled = true; btn.textContent = 'Hanging…';
      try {
        const r = await api('/dock', { method: 'POST', body: { apps: got.names, icons: got.icons, phone: dlg.querySelector('input[name=pphone]:checked').value, title: $p('#ttl').value.trim() || $p('#ttl').placeholder } });
        $p('#pview').href = r.url; $p('#pview').onclick = e => { e.preventDefault(); dlg.close(); openDock(r.id); };
        $p('#pshare').onclick = () => share(location.origin + r.url, 'Judge my app dock');
        step = 5; show(); loadFeed().catch(() => { });
      } catch (e) { err.textContent = e.message; if (e.status === 401) { me = null; show(); } }
      finally { btn.disabled = false; if (step === 4) btn.textContent = 'Hang it'; }
      return;
    }
    if (step === 5) { dlg.close(); got = null; location.hash = 'battle'; }
  };

  // ---------- start ----------
  (async () => {
    if (location.protocol === 'file:') return; // opened as a file: examples only
    try { [cfg, { user: me }] = await Promise.all([api('/config'), api('/me')]); live = true; } catch { return; } // no API: examples stay
    document.querySelector('.concept').textContent = 'Preview before launch';
    document.querySelector('footer .label').textContent = 'What’s on your App Dock?';
    showMe();
    window.paint = () => loadFeed().catch(e => toast(e.message)); // filter and roast mode now ask the server
    document.querySelector('#vnext').onclick = () => loadBattle().catch(e => toast(e.message));
    await Promise.allSettled([loadFeed(), loadBattle(), loadRankings()]);
    if (params.get('share')) { // arrived from the share sheet or the Shortcut
      try { const r = await fetch('/api/share/' + params.get('share')); if (!r.ok) throw 0; history.replaceState(null, '', location.pathname); read(await r.blob()); }
      catch { openPost(1); $p('#perr').textContent = 'That screenshot has expired. Share it again, or choose it here.'; }
    } else if (params.get('dock') && /^[a-z0-9]{12}$/.test(params.get('dock'))) openDock(params.get('dock'));
  })();
})();
