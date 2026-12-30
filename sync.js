/* Konto und Abgleich über Firebase (REST, ohne Zusatzbibliothek).
   Jeder Eintrag trägt den Zeitpunkt der letzten Änderung (u). Beim Abgleich gewinnt pro Eintrag
   die neueste Fassung, Gelöschtes bleibt als Markierung (gone) erhalten. So darf jedes Gerät
   offline ändern. Gespeichert wird ein Dokument pro Monat und eins für Ziel und eigene Übungen. */
(function () {
  'use strict';
  const KEY = 'training.konto', C = window.FB || {};
  const AUTH = C.auth || 'https://identitytoolkit.googleapis.com/v1/accounts';
  const TOKEN = C.token || 'https://securetoken.googleapis.com/v1/token';
  const STORE = (C.store || 'https://firestore.googleapis.com/v1') + '/';
  const ROOT = `projects/${C.project}/databases/(default)/documents`;

  /* ---------- Zusammenführen ---------- */
  const order = o => Object.keys(o).sort().reduce((r, k) => (r[k] = o[k], r), {});
  const text = o => JSON.stringify(order(Object.fromEntries(Object.entries(o).map(([k, v]) => [k, order(v)]))));
  const strip = ({ id, ...rest }) => ({ ...rest, u: rest.u || 0 });
  function toDocs(db) {
    const out = {}, put = (doc, id, v) => { (out[doc] = out[doc] || {})[id] = v; };
    db.sets.forEach(s => put(s.d.slice(0, 7), s.id, strip(s)));
    db.custom.forEach(c => put('meta', c.id, strip(c)));
    if (db.goalU) put('meta', 'goal', { v: db.goal, u: db.goalU });
    Object.entries(db.gone || {}).forEach(([id, g]) => put(g.d, id, { x: 1, u: g.u }));
    return out;
  }
  function newer(a, b) {
    if (!a || !b) return a || b;
    if (a.u !== b.u) return a.u > b.u ? a : b;
    if (!a.x !== !b.x) return a.x ? a : b;
    return JSON.stringify(order(a)) >= JSON.stringify(order(b)) ? a : b;
  }
  function merge(db, remote) {
    const all = toDocs(db);
    Object.entries(remote).forEach(([doc, items]) => {
      const mine = all[doc] = all[doc] || {};
      Object.entries(items).forEach(([id, v]) => { mine[id] = newer(mine[id], v); });
    });
    db.sets = []; db.custom = []; db.gone = {};
    Object.entries(all).forEach(([doc, items]) => Object.entries(items).forEach(([id, v]) => {
      if (v.x) db.gone[id] = { d: doc, u: v.u };
      else if (doc !== 'meta') db.sets.push({ id, ...v });
      else if (id === 'goal') { db.goal = v.v; db.goalU = v.u; }
      else db.custom.push({ id, ...v });
    }));
    // Kennungen beginnen mit der Uhrzeit, so bleibt die Reihenfolge der Sätze erhalten
    const by = (a, b) => a.id < b.id ? -1 : 1;
    db.sets.sort(by); db.custom.sort(by);
  }

  /* ---------- Netz ---------- */
  let me = null, token = null, until = 0, app = null, running = null, again = false, timer;
  try { me = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  const S = { on: !!(C.key && C.project), state: 'ok', get user() { return me; } };
  const keep = () => me ? localStorage.setItem(KEY, JSON.stringify(me)) : localStorage.removeItem(KEY);
  const show = s => { S.state = s; if (app) app.status(); };
  class Fail extends Error { constructor(code) { super(code); this.code = code; } }

  async function call(url, opt = {}) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    let r, body;
    try { r = await fetch(url, { ...opt, signal: ctl.signal, cache: 'no-store' }); body = await r.json().catch(() => ({})); }
    catch (e) { throw new Fail('OFFLINE'); }
    finally { clearTimeout(t); }
    if (r.ok) return body;
    const e = body.error || {};
    throw new Fail(r.status === 401 ? 'UNAUTHENTICATED' : String(e.message && /^[A-Z_]+( |$)/.test(e.message) ? e.message.split(' ')[0] : e.status || r.status));
  }
  const post = (url, data) => call(`${url}?key=${C.key}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Firebase-Locale': 'de' }, body: JSON.stringify(data) });
  const DEAD = ['TOKEN_EXPIRED', 'INVALID_REFRESH_TOKEN', 'USER_NOT_FOUND', 'USER_DISABLED', 'MISSING_REFRESH_TOKEN', 'INVALID_GRANT'];

  async function bearer(who) {
    if (token && Date.now() < until) return token;
    let r;
    try { r = await call(`${TOKEN}?key=${C.key}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(who.refresh) }); }
    catch (e) { if (DEAD.includes(e.code) && me === who) { me.expired = true; keep(); } throw e; }
    if (me !== who) throw new Fail('STOPPED');
    token = r.id_token; until = Date.now() + (r.expires_in - 120) * 1000; me.refresh = r.refresh_token; keep();
    return token;
  }
  async function store(who, path, opt = {}) {
    for (let n = 0; ; n++) {
      const t = await bearer(who);
      try { return await call(STORE + path, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + t } }); }
      catch (e) { if (e.code !== 'UNAUTHENTICATED' || n) throw e; token = null; }
    }
  }
  const commit = (who, writes) => store(who, `${ROOT}:commit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ writes }) });
  async function load(who) {
    const out = []; let page = '';
    do {
      const r = await store(who, `${ROOT}/users/${who.uid}/data?pageSize=300${page && '&pageToken=' + encodeURIComponent(page)}`);
      out.push(...(r.documents || [])); page = r.nextPageToken || '';
    } while (page);
    return out;
  }

  async function round(who) {
    for (let n = 0; n < 4; n++) {
      const docs = await load(who), have = {}, items = {};
      if (me !== who) throw new Fail('STOPPED');
      docs.forEach(d => {
        const id = d.name.split('/').pop(), raw = d.fields.j.stringValue;
        have[id] = { raw, time: d.updateTime }; items[id] = app.clean(id, JSON.parse(raw));
      });
      const db = app.db(), before = JSON.stringify(toDocs(db));
      merge(db, items);
      const now = toDocs(db);
      if (JSON.stringify(now) !== before && !app.changed()) throw new Fail('LOCAL_FULL');
      const writes = Object.keys(now).map(id => ({ id, raw: text(now[id]) })).filter(w => !have[w.id] || have[w.id].raw !== w.raw).map(w => ({
        update: { name: `${ROOT}/users/${who.uid}/data/${w.id}`, fields: { j: { stringValue: w.raw } } },
        currentDocument: have[w.id] ? { updateTime: have[w.id].time } : { exists: false }
      }));
      if (!writes.length) return;
      try { await commit(who, writes); return; }
      // Ein anderes Gerät war schneller: neu laden und noch einmal zusammenführen
      catch (e) { if (!['FAILED_PRECONDITION', 'ALREADY_EXISTS', 'ABORTED', '409', '412'].includes(e.code)) throw e; }
    }
    throw new Fail('BUSY');
  }

  // Liefert true, wenn alles abgeglichen ist
  S.now = function () {
    if (!S.on || !me || me.expired) return Promise.resolve(false);
    if (running) { again = true; return running; }
    clearTimeout(timer); show('busy');
    running = (async () => {
      const who = me;
      try {
        if (app.db().owner !== who.uid) app.owner(who.uid);
        do { again = false; await round(who); } while (again && me === who);
        if (me === who) { me.last = Date.now(); keep(); }
        running = null; show('ok'); return true;
      } catch (e) {
        running = null; again = false; console.warn('Abgleich:', e.code || e);
        show(e.code === 'OFFLINE' ? 'offline' : e.code === 'STOPPED' ? 'ok' : 'error'); return false;
      }
    })();
    return running;
  };
  S.later = () => { if (!me) return; if (running) { again = true; return; } clearTimeout(timer); timer = setTimeout(S.now, 1500); };

  async function enter(url, email, password) {
    const r = await post(url, { email, password, returnSecureToken: true });
    app.owner(r.localId);
    me = { uid: r.localId, email: r.email || email, refresh: r.refreshToken }; keep();
    token = r.idToken; until = Date.now() + (r.expiresIn - 120) * 1000;
    if (running) await running;
    return S.now();
  }
  S.login = (e, p) => enter(AUTH + ':signInWithPassword', e, p);
  S.signup = (e, p) => enter(AUTH + ':signUp', e, p);
  S.reset = email => post(AUTH + ':sendOobCode', { requestType: 'PASSWORD_RESET', email });
  // Abmelden erst, wenn wirklich alles hochgeladen ist
  S.logout = async () => { if (!await S.now()) return false; me = token = null; keep(); app.empty(); show('ok'); return true; };
  S.remove = async password => {
    if (running) await running;
    const r = await post(AUTH + ':signInWithPassword', { email: me.email, password, returnSecureToken: true });
    if (r.localId !== me.uid) throw new Fail('INVALID_LOGIN_CREDENTIALS');
    const who = me; token = r.idToken; until = Date.now() + (r.expiresIn - 120) * 1000;
    if (running) await running;
    const docs = await load(who);
    if (docs.length) await commit(who, docs.map(d => ({ delete: d.name })));
    await post(AUTH + ':delete', { idToken: r.idToken });
    me = token = null; keep(); app.owner(null); show('ok');
  };
  S.start = a => {
    app = a; if (!S.on) return;
    addEventListener('online', () => S.now());
    document.addEventListener('visibilitychange', () => { S.now(); });
    S.now();
  };
  S.join = (db, old) => merge(db, toDocs(old));
  S.test = { merge, toDocs, text };
  window.SYNC = S;
})();
