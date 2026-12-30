(function () {
  'use strict';
  /* ---------- Übungen ----------
     type: w = kg + Wdh, b = Körpergewicht (Zusatz-kg + Wdh), s = Sekunden, m = Minuten */
  const CATS = [['frei', 'Hanteln'], ['geraet', 'Maschinen'], ['koerper', 'Körpergewicht'], ['cardio', 'Cardio']];
  const mk = (cat, type, list) => list.map(([id, name, step, extra]) => ({ id, name, cat, type, fig: id, step: step || 2.5, ...extra }));
  const BASE = [
    ...mk('frei', 'w', [['bench', 'Bankdrücken Langhantel'], ['benchDB', 'Bankdrücken Kurzhantel', 1], ['incline', 'Schräg\u00ADbankdrücken'], ['inclineDB', 'Schräg\u00ADbankdrücken Kurzhantel', 1], ['squat', 'Kniebeugen Langhantel'], ['deadlift', 'Kreuzheben'], ['row', 'Rudern Langhantel'], ['rowDB', 'Rudern Kurzhantel', 1], ['ohp', 'Schulter\u00ADdrücken Langhantel'], ['ohpDB', 'Schulter\u00ADdrücken Kurzhantel', 1], ['lateral', 'Seitheben', 1], ['curlDB', 'Bizepscurls Kurzhantel', 1], ['curl', 'Bizepscurls Langhantel'], ['skull', 'Stirn\u00ADdrücken'], ['lunge', 'Ausfall\u00ADschritte', 1], ['hipthrust', 'Hip Thrust']]),
    ...mk('geraet', 'w', [['latpull', 'Latzug'], ['cablerow', 'Rudern Kabelzug'], ['chestpress', 'Brustpresse'], ['butterfly', 'Butterfly'], ['crossover', 'Kabelzug über Kreuz'], ['triceps', 'Trizeps\u00ADdrücken Kabel'], ['facepull', 'Face Pulls'], ['legpress', 'Beinpresse', 5], ['legext', 'Beinstrecker'], ['legcurl', 'Beinbeuger'], ['calf', 'Wadenheben']]),
    ...mk('koerper', 'b', [['pullup', 'Klimmzüge', 2.5, { weighted: 1 }], ['pushup', 'Liegestütze'], ['dips', 'Dips', 2.5, { weighted: 1 }], ['plank', 'Plank', 5, { type: 's' }], ['crunch', 'Crunches'], ['legraise', 'Beinheben hängend'], ['backext', 'Rückenstrecker']]),
    ...mk('cardio', 'm', [['treadmill', 'Laufband'], ['bike', 'Fahrrad'], ['rower', 'Rudergerät'], ['elliptical', 'Crosstrainer'], ['rope', 'Seilspringen'], ['stairs', 'Treppen\u00ADsteiger']])
  ];

  /* ---------- Speicher ---------- */
  const KEY = 'training.v1';
  const fresh = () => ({ sets: [], custom: [], goal: 'muscle', goalU: 0, gone: {} });
  let db = fresh(), broken = false;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) try { db = Object.assign(db, JSON.parse(raw)); } catch (e) { broken = true; localStorage.setItem(KEY + '.defekt', raw); }
  } catch (e) { broken = true; }
  if (!Array.isArray(db.sets)) db.sets = [];
  if (!Array.isArray(db.custom)) db.custom = [];
  if (!PROG.GOALS[db.goal]) db.goal = 'muscle';
  if (!db.gone) db.gone = {};
  // Zeitpunkt der letzten Änderung, auch wenn die Uhr eines Geräts falsch geht
  const stamp = (o, k = 'u') => { o[k] = Math.max(Date.now(), (o[k] || 0) + 1); return o; };
  const bury = (o, doc) => { db.gone[o.id] = { d: doc, u: Math.max(Date.now(), (o.u || 0) + 1) }; };
  const revive = o => { o.u = Math.max(Date.now(), (db.gone[o.id] ? db.gone[o.id].u : 0) + 1); delete db.gone[o.id]; return o; };
  const byId = (a, b) => a.id < b.id ? -1 : 1;
  const write = () => {
    try { localStorage.setItem(KEY, JSON.stringify(db)); return true; }
    catch (e) { toast('Speichern hat nicht geklappt. Ist der Speicher voll?'); return false; }
  };
  const save = () => { const ok = write(); if (ok) SYNC.later(); return ok; };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Hilfen ---------- */
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const key = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const date = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => key(new Date());
  const fmt = (k, o) => date(k).toLocaleDateString('de-DE', o || { weekday: 'long', day: 'numeric', month: 'long' });
  const num = v => String(Math.round(v * 100) / 100).replace('.', ',');
  const many = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`;
  const all = () => [...BASE, ...db.custom];
  const exo = id => all().find(e => e.id === id) || { id, name: 'Gelöschte Übung', cat: 'frei', type: 'w', fig: 'curlDB', step: 2.5 };
  const like = fig => { const b = BASE.find(e => e.fig === fig); return b.weighted ? { step: b.step, weighted: 1 } : { step: b.step }; };
  const setsOn = (d, e) => db.sets.filter(s => s.d === d && (!e || s.e === e));
  const art = (fig, tag = 'span') => `<${tag} class="art" style="display:block">${FIG.svg(fig)}</${tag}>`;

  function setText(ex, s) {
    if (ex.type === 's') return `${num(s.n)} Sek.`;
    if (ex.type === 'm') return `${num(s.n)} Min.`;
    if (ex.type === 'b' && !s.kg) return `${s.n} Wdh.`;
    return `${ex.type === 'b' ? '+' : ''}${num(s.kg)} kg × ${s.n}`;
  }
  // 60 kg: 3 × 10, pro Gewicht eine Zeile (liefert HTML)
  function sumText(ex, sets) {
    if (ex.type === 's' || ex.type === 'm') {
      const u = ex.type === 's' ? 'Sek.' : 'Min.';
      if (sets.length === 1) return `${num(sets[0].n)} ${u}`;
      return sets.every(s => s.n === sets[0].n) ? `${sets.length} × ${num(sets[0].n)} ${u}` : sets.map(s => num(s.n)).join(' · ') + ' ' + u;
    }
    const groups = [];
    sets.forEach(s => { const g = groups[groups.length - 1]; if (g && g[0].kg === s.kg) g.push(s); else groups.push([s]); });
    return groups.map(g => {
      if (g.length === 1) return setText(ex, g[0]);
      const reps = g.every(s => s.n === g[0].n) ? `${g.length} × ${g[0].n}` : g.map(s => s.n).join(' · ');
      return ex.type === 'b' && !g[0].kg ? reps + ' Wdh.' : `${ex.type === 'b' ? '+' : ''}${num(g[0].kg)} kg: ${reps}`;
    }).join('<br>');
  }
  function history(id, before) {
    const by = {};
    db.sets.forEach(s => { if (s.e === id && s.d < before) (by[s.d] = by[s.d] || []).push({ kg: s.kg, n: s.n }); });
    return Object.keys(by).sort().reverse().map(d => ({ d, sets: by[d] }));
  }
  const suggest = (ex, d) => PROG.suggest(ex, history(ex.id, d), db.goal, d);
  const plus = (d, n) => { const x = date(d); x.setDate(x.getDate() + n); return key(x); };
  const nextDay = d => plus(d, 1);
  // Welche Übungen sind am Tag d dran? Der eigene Rhythmus ergibt sich aus den letzten Abständen
  // (in Trainingstagen), egal ob immer dasselbe oder im Wechsel wie Brust, Rücken, Beine.
  function due(sets, d) {
    const old = sets.filter(s => s.d < d), days = [...new Set(old.map(s => s.d))].sort(), nr = {}, seen = {};
    days.forEach((x, i) => { nr[x] = i; });
    old.forEach((s, i) => { const e = seen[s.e] = seen[s.e] || {}; if (!(nr[s.d] in e)) e[nr[s.d]] = i; });
    const mid = l => l.sort((a, b) => a - b)[(l.length - 1) >> 1];
    const list = Object.entries(seen).map(([id, at]) => {
      const k = Object.keys(at).map(Number).sort((a, b) => a - b), last = k[k.length - 1];
      return { id, last, pos: at[last], missed: days.length - 1 - last, gap: mid(k.slice(1).map((x, i) => x - k[i]).slice(-3)) };
    });
    const usual = mid(list.map(e => e.gap).filter(Boolean)), now = new Set(sets.filter(s => s.d === d).map(s => s.e));
    // Zweimal hintereinander ausgelassen heißt: macht man wohl nicht mehr
    return list.filter(e => !now.has(e.id) && e.missed <= (e.gap || usual || Infinity) + 1)
      .map(e => ({ ...e, wait: Math.max(0, (e.gap || usual || 1) - 1 - e.missed) }))
      .sort((a, b) => a.wait - b.wait || a.last - b.last || a.pos - b.pos).map(e => e.id);
  }

  // Rekord je Übung: höchstes Gewicht, bei Gleichstand die meisten Wiederholungen, sonst das erste Mal.
  // Ohne Gewicht zählen Wiederholungen, Sekunden oder Minuten. Immer frisch aus den Einträgen gerechnet.
  const beats = (a, b) => a.kg > b.kg || (a.kg === b.kg && a.n > b.n);
  function records() {
    const top = {};
    db.sets.forEach(s => { const r = top[s.e]; if (!r || beats(s, r) || (!beats(r, s) && s.d < r.d)) top[s.e] = s; });
    return top;
  }

  let toastTimer;
  function toast(msg, label, fn) {
    const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>`;
    if (label) { const b = document.createElement('button'); b.textContent = label; b.onclick = () => { t.classList.remove('show'); fn(); }; t.append(b); }
    t.classList.add('show'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), label ? 5000 : 2200);
  }

  /* ---------- Zustand ---------- */
  const st = { tab: 'train', cat: 'alle', past: null, month: null, sel: null, ex: null, kg: 0, n: 0, edit: null, form: null, auth: null };
  const day = () => st.past || today();

  /* ---------- Ansichten ---------- */
  const tile = (e, cnt) => `<button class="ex" data-a="open" data-id="${esc(e.id)}">${art(e.fig)}${cnt ? `<span class="badge" aria-label="${many(cnt, 'Satz', 'Sätze')}">${cnt}</span>` : ''}<span class="name" lang="de">${esc(e.name)}</span></button>`;

  // Oben auf der Startseite: deine Woche und was als Nächstes dran ist
  function overview() {
    const t = today(), mo = plus(t, -((date(t).getDay() + 6) % 7)), list = all();
    const sets = db.sets.filter(s => s.d >= mo && s.d <= plus(mo, 6)), has = new Set(sets.map(s => s.d));
    const cardio = sets.filter(s => exo(s.e).type === 'm'), n = sets.length - cardio.length;
    const sum = has.size ? [many(has.size, 'Tag', 'Tage'), n && many(n, 'Satz', 'Sätze'), cardio.length && num(cardio.reduce((a, s) => a + s.n, 0)) + ' Min. Cardio'].filter(Boolean).join(' · ') : 'Noch kein Training';
    const dots = [...'MDMDFSS'].map((w, i) => { const k = plus(mo, i); return `<i class="${has.has(k) ? 'has' : ''} ${k === t ? 'now' : ''}">${w}</i>`; }).join('');
    const top = l => { const kg = Math.max(...l.map(s => s.kg)); return l.filter(s => s.kg === kg); };
    const rows = d => due(db.sets, d).map(id => list.find(e => e.id === id)).filter(Boolean).slice(0, 3).map(e =>
      `<button data-a="open" data-id="${esc(e.id)}">${art(e.fig)}<span><strong lang="de">${esc(e.name)}</strong><b>${sumText(e, top(suggest(e, d).sets))}</b><small>Zuletzt ${sumText(e, top(history(e.id, d)[0].sets))}</small></span></button>`).join('');
    const now = rows(t), later = now ? '' : rows(nextDay(t));
    return `<button class="panel week" data-a="tab" data-id="cal" aria-label="Diese Woche: ${sum}. Zum Kalender"><span><strong>Diese Woche</strong><span class="mute">${sum}</span></span><span class="dots" aria-hidden="true">${dots}</span></button>` +
      (now || later ? `<h2>${now ? 'Als Nächstes' : 'Nächstes Mal'}</h2><div class="plan">${now || later}</div>` : '');
  }

  function viewTrain() {
    const d = day(), cnt = {}, freq = {};
    db.sets.forEach(s => { if (s.d === d) cnt[s.e] = (cnt[s.e] || 0) + 1; (freq[s.e] = freq[s.e] || new Set()).add(s.d); });
    const list = all(), tiles = l => `<div class="grid">${l.map(e => tile(e, cnt[e.id])).join('')}</div>`;
    let html = `<h1>${st.past ? fmt(d) : 'Heute'}</h1>` + (st.past
      ? `<div class="pastbar"><span>Du trägst nach</span><button data-a="now">Zurück zu heute</button></div>`
      : `<p class="mute">${fmt(d)}</p>${db.sets.length ? overview() : ''}`);
    html += `<div class="chips">${[['alle', 'Alle'], ...CATS].map(([id, n]) => `<button class="chip ${st.cat === id ? 'on' : ''}" aria-pressed="${st.cat === id}" data-a="cat" data-id="${id}">${n}</button>`).join('')}</div>`;
    if (st.cat === 'alle') {
      const fav = list.filter(e => freq[e.id]).sort((a, b) => freq[b.id].size - freq[a.id].size).slice(0, 6);
      if (fav.length) html += `<h2>Machst du oft</h2>${tiles(fav)}`;
    }
    CATS.forEach(([id, n]) => { if (st.cat === 'alle' || st.cat === id) html += `<h2>${n}</h2>${tiles(list.filter(e => e.cat === id))}`; });
    return html + `<h2>Fehlt etwas?</h2><div class="grid"><button class="ex plus" data-a="new"><span class="art">+</span><span class="name">Eigene Übung</span></button></div>`;
  }

  function viewCal() {
    const t = today(), sel = st.sel || (st.sel = t), m = st.month || (st.month = t.slice(0, 7));
    const first = date(m + '-01'), lead = (first.getDay() + 6) % 7, len = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const has = new Set(db.sets.map(s => s.d)), count = [...has].filter(d => d.startsWith(m)).length;
    let cells = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(w => `<div class="wd">${w}</div>`).join('') + '<div></div>'.repeat(lead);
    for (let i = 1; i <= len; i++) {
      const k = `${m}-${String(i).padStart(2, '0')}`;
      cells += `<button class="day ${has.has(k) ? 'has' : ''} ${k === t ? 'today' : ''} ${k === sel ? 'sel' : ''}" data-a="day" data-id="${k}" ${k > t ? 'disabled' : ''} aria-label="${fmt(k)}${has.has(k) ? ', trainiert' : ''}">${i}</button>`;
    }
    const sets = setsOn(sel), ids = [...new Set(sets.map(s => s.e))];
    return `<div class="calhead"><button data-a="month" data-id="-1" aria-label="Vorheriger Monat">‹</button><h1>${fmt(m + '-01', { month: 'long', year: 'numeric' })}</h1><button data-a="month" data-id="1" aria-label="Nächster Monat">›</button></div>
      <div class="cal">${cells}</div>
      <p class="mute small" style="margin-top:12px">${count === 1 ? '1 Trainingstag' : count + ' Trainingstage'} in diesem Monat</p>
      <h2>${sel === t ? 'Heute' : fmt(sel)}</h2>` +
      (ids.map(id => { const e = exo(id); return `<button class="done" data-a="openday" data-id="${esc(id)}">${art(e.fig)}<span><strong>${esc(e.name)}</strong><span class="mute">${sumText(e, sets.filter(s => s.e === id))}</span></span></button>`; }).join('') || '<p class="empty">Kein Training eingetragen.</p>') +
      `<button class="sec" data-a="addday">${sel === t ? 'Übung eintragen' : 'Übung nachtragen'}</button>`;
  }

  function viewRec() {
    const top = records(), list = all().filter(e => top[e.id]);
    return '<h1>Rekorde</h1>' + (list.length
      ? '<p class="mute">Dein höchstes Gewicht pro Übung, automatisch aus deinen Einträgen. Ohne Gewicht zählen Wiederholungen oder Zeit.</p>'
      : '<p class="empty" style="margin-top:16px">Noch keine Rekorde. Sobald du einen Satz einträgst, steht er hier.</p>') +
      CATS.map(([id, n]) => {
        const rows = list.filter(e => e.cat === id).map(e => { const r = top[e.id]; return `<button data-a="open" data-id="${esc(e.id)}">${art(e.fig)}<span><strong lang="de">${esc(e.name)}</strong><b>${setText(e, r)}</b><small>${r.d === today() ? 'Heute' : fmt(r.d, { day: 'numeric', month: 'long', year: 'numeric' })}</small></span></button>`; }).join('');
        return rows && `<h2>${n}</h2><div class="plan">${rows}</div>`;
      }).join('');
  }

  function viewMore() {
    const g = PROG.GOALS, x = g[db.goal];
    return `<h1>Mehr</h1><h2>Dein Ziel</h2><div class="panel"><div class="seg">${Object.keys(g).map(k => `<button class="${db.goal === k ? 'on' : ''}" aria-pressed="${db.goal === k}" data-a="goal" data-id="${k}">${g[k].name}<small>${g[k].lo}–${g[k].hi} Wdh.</small></button>`).join('')}</div>
      <p>So rechnet der Vorschlag: Du bleibst bei einem Gewicht, bis du in jedem Satz ${x.hi} Wiederholungen schaffst. Dann kommt der nächste kleine Gewichtsschritt und du fängst wieder bei etwa ${x.lo} an.</p>
      <p>War es zweimal zu schwer oder hast du länger als 3 Wochen pausiert, wird es etwas leichter.</p>
      <p class="mute small">Grundlage: <a href="https://pubmed.ncbi.nlm.nih.gov/19204579/" target="_blank" rel="noopener">ACSM-Empfehlung</a> (2–10 % mehr Gewicht, sobald du über dem Ziel liegst) und eine <a href="https://peerj.com/articles/14142" target="_blank" rel="noopener">Studie von 2022</a>, in der mehr Wiederholungen und mehr Gewicht ähnlich gut wirkten. Es bleibt ein Vorschlag: Bei Schmerzen aufhören, bei schlechter Technik weniger Gewicht.</p></div>
      ${accountView()}<h2>${SYNC.on ? 'Sicherung' : 'Deine Daten'}</h2><div class="panel"><p>${SYNC.user ? 'Deine Trainings liegen in deinem Konto. Zusätzlich kannst du sie als Datei sichern.' : 'Alles liegt nur auf diesem Gerät. Wenn du die App löschst, sind auch die Einträge weg. Sichere sie deshalb ab und zu.'}</p>
      <button class="sec" data-a="export">Sicherung speichern</button><button class="sec" data-a="import">Sicherung laden</button><input id="file" type="file" accept="application/json,.json" hidden></div>` +
      (db.custom.length ? `<h2>Eigene Übungen</h2><ul class="sets">${db.custom.map(e => `<li><span class="val" style="display:flex;align-items:center">${esc(e.name)}</span><button class="del" data-a="delex" data-id="${esc(e.id)}" aria-label="${esc(e.name)} löschen">×</button></li>`).join('')}</ul>` : '');
  }

  /* ---------- Konto ---------- */
  function statusText() {
    const u = SYNC.user;
    if (u.expired) return 'Du bist auf diesem Gerät nicht mehr angemeldet. Melde dich neu an, dann geht der Abgleich weiter.';
    if (SYNC.state === 'busy') return 'Wird abgeglichen …';
    if (SYNC.state === 'offline') return 'Kein Internet. Sobald du wieder online bist, wird alles abgeglichen.';
    if (SYNC.state === 'error') return 'Der Abgleich hat nicht geklappt. Auf diesem Gerät ist alles gespeichert.';
    if (!u.last) return 'Noch nicht abgeglichen.';
    const t = new Date(u.last);
    return `Abgeglichen: ${key(t) === today() ? 'heute' : fmt(key(t), { day: 'numeric', month: 'long' })}, ${t.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
  }
  function accountView() {
    if (!SYNC.on) return '';
    const u = SYNC.user, b = (a, t, id = '') => `<button class="sec" data-a="${a}" data-id="${id}">${t}</button>`;
    return '<h2>Konto</h2><div class="panel">' + (u
      ? `<p><strong style="overflow-wrap:anywhere">${esc(u.email)}</strong></p><p class="mute" id="sync" role="status">${statusText()}</p>` + (u.expired ? b('auth', 'Neu anmelden', 'login') : b('sync', 'Jetzt abgleichen') + b('logout', 'Abmelden')) + (u.expired ? '' : '<button class="link danger" data-a="auth" data-id="remove">Konto löschen</button>')
      : `<p>Mit einem Konto siehst du deine Trainings auf allen Geräten, zum Beispiel iPhone und iPad. Ohne Konto geht es auch.</p>${b('auth', 'Konto erstellen', 'signup')}${b('auth', 'Anmelden', 'login')}`) + '</div>';
  }
  const AUTHTEXT = { signup: ['Konto erstellen', 'Konto erstellen'], login: ['Anmelden', 'Anmelden'], remove: ['Konto löschen', 'Konto endgültig löschen'] };
  function authView() {
    const a = st.auth, m = a.mode;
    return `<div class="inner"><div class="bar"><button class="back" data-a="close">‹ Abbrechen</button></div><h1>${AUTHTEXT[m][0]}</h1><form id="auth" novalidate>` +
      (m === 'remove' ? `<p style="margin-top:12px">Dein Konto und alle Trainings im Online-Speicher werden gelöscht. Das lässt sich nicht rückgängig machen. Auf diesem Gerät bleiben deine Einträge erhalten.</p>` : '') +
      `<label class="field">E-Mail<input id="a-mail" type="email" inputmode="email" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="${esc(a.email)}" ${m === 'remove' ? 'readonly' : ''}></label>
      <label class="field">Passwort<input id="a-pass" type="password" autocomplete="${m === 'signup' ? 'new-password' : 'current-password'}"></label>` +
      (m === 'signup' ? '<p class="mute small" style="margin-top:8px">Mindestens 8 Zeichen. Nimm keins, das du schon woanders benutzt.</p>' : '') +
      `<p class="err" id="a-err" role="alert"></p><button class="big ${m === 'remove' ? 'bad' : ''}" id="a-go">${AUTHTEXT[m][1]}</button></form>` +
      (m === 'login' ? '<button class="link" data-a="forgot">Passwort vergessen?</button><br><button class="link" data-a="auth" data-id="signup">Noch kein Konto? Konto erstellen</button>' : '') +
      (m === 'signup' ? '<p class="mute small" style="margin-top:16px">Gespeichert werden deine E-Mail-Adresse und deine Trainings, und zwar bei Google Firebase. Wer diese App betreibt, kann sie dort sehen. Du kannst dein Konto jederzeit löschen.</p><button class="link" data-a="auth" data-id="login">Schon ein Konto? Anmelden</button>' : '') + '</div>';
  }
  const AUTHERR = {
    OFFLINE: 'Keine Verbindung. Prüf dein Internet und versuch es noch mal.', EMAIL_EXISTS: 'Für diese E-Mail gibt es schon ein Konto. Melde dich an.',
    INVALID_LOGIN_CREDENTIALS: 'E-Mail oder Passwort stimmt nicht.', INVALID_PASSWORD: 'E-Mail oder Passwort stimmt nicht.', EMAIL_NOT_FOUND: 'E-Mail oder Passwort stimmt nicht.',
    INVALID_EMAIL: 'Diese E-Mail-Adresse ist nicht gültig.', MISSING_EMAIL: 'Gib deine E-Mail-Adresse ein.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Zu viele Versuche. Warte ein paar Minuten.', USER_DISABLED: 'Dieses Konto ist gesperrt.'
  };
  const authErr = t => { const e = $('#a-err'); if (e) e.textContent = t; };
  async function submitAuth() {
    const a = st.auth, mail = $('#a-mail').value.trim(), pass = $('#a-pass').value, go = $('#a-go');
    a.email = mail; authErr('');
    if (!/^\S+@\S+\.\S+$/.test(mail)) return authErr('Gib deine E-Mail-Adresse ein.');
    if (!pass) return authErr('Gib dein Passwort ein.');
    if (a.mode === 'signup' && pass.length < 8) return authErr('Das Passwort braucht mindestens 8 Zeichen.');
    go.disabled = true; go.textContent = 'Einen Moment …';
    try {
      let ok = true;
      if (a.mode === 'remove') await SYNC.remove(pass); else ok = await SYNC[a.mode](mail, pass);
      if (st.auth === a) closeSheet();
      toast(a.mode === 'remove' ? 'Konto gelöscht' : ok ? 'Angemeldet und abgeglichen' : 'Angemeldet. Der Abgleich folgt noch.');
    } catch (e) {
      if (st.auth !== a) return;
      go.disabled = false; go.textContent = AUTHTEXT[a.mode][1];
      authErr(AUTHERR[e.code] || (/^WEAK_PASSWORD|PASSWORD_DOES/.test(e.code) ? 'Das Passwort ist zu einfach.' : 'Das hat nicht geklappt. Versuch es später noch mal.'));
    }
  }

  const ICON = {
    train: '<path d="M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 2.8V6M16 2.8V6"/>',
    rec: '<path d="M8 4h8v5.5a4 4 0 0 1-8 0zM8 5.5H4.5V7A3.5 3.5 0 0 0 8 10.5M16 5.5h3.5V7a3.5 3.5 0 0 1-3.5 3.5M12 13.5V17M8 20h8M9.5 20a2.5 3 0 0 1 5 0"/>',
    more: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
  };
  function render() {
    $('#view').innerHTML = { train: viewTrain, cal: viewCal, rec: viewRec, more: viewMore }[st.tab]();
    $('#tabs').innerHTML = [['train', 'Training'], ['cal', 'Kalender'], ['rec', 'Rekorde'], ['more', 'Mehr']].map(([id, n]) => `<button class="${st.tab === id ? 'on' : ''}" ${st.tab === id ? 'aria-current="page"' : ''} data-a="tab" data-id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[id]}</svg>${n}</button>`).join('');
  }

  /* ---------- Übung eintragen ---------- */
  function prefill() {
    const ex = exo(st.ex), now = setsOn(day(), ex.id), sug = suggest(ex, day()), last = now[now.length - 1];
    let v = { w: { kg: 20, n: 10 }, b: { kg: 0, n: 8 }, s: { kg: 0, n: 30 }, m: { kg: 0, n: 20 } }[ex.type];
    if (ex.type === 'w' && ex.step === 1) v = { kg: 8, n: 10 };
    const plan = sug ? sug.sets : [], next = plan[now.length], prev = plan[now.length - 1];
    if (next) v = next;
    // Hast du heute etwas anderes gemacht als vorgeschlagen, geht es mit deinen Werten weiter
    if (last && (!next || last.kg !== prev.kg || (next.kg === prev.kg && last.n !== prev.n))) v = last;
    st.kg = v.kg; st.n = v.n; st.edit = null;
  }
  const field = (f, val, label) => `<div class="step"><button data-step="${f}" data-dir="-1" aria-label="${label} weniger">−</button><label><input id="in-${f}" data-f="${f}" inputmode="${f === 'kg' ? 'decimal' : 'numeric'}" enterkeyhint="done" autocomplete="off" value="${num(val)}">${label}</label><button data-step="${f}" data-dir="1" aria-label="${label} mehr">+</button></div>`;

  const kiloLabel = ex => ex.cat !== 'frei' || db.custom.includes(ex) ? 'Kilo' : ex.step === 1 ? 'Kilo pro Hantel' : 'Kilo mit Stange';

  function renderSheet() {
    const sh = $('#sheet'), act = document.activeElement, was = sh.contains(act) && act.dataset.a;
    if (st.form) { sh.innerHTML = formView(); return; }
    if (st.auth) { sh.innerHTML = authView(); return; }
    const ex = exo(st.ex), d = day(), now = setsOn(d, ex.id), hist = history(ex.id, d), sug = suggest(ex, d);
    const newest = !db.sets.some(s => s.e === ex.id && s.d > d);
    const later = newest && now.length >= (ex.type === 'm' ? 1 : 2) ? suggest(ex, nextDay(d)) : null;
    const g = PROG.GOALS[db.goal], label = { w: 'Wiederholungen', b: 'Wiederholungen', s: 'Sekunden', m: 'Minuten' }[ex.type];
    // Der Kasten oben bleibt beim Speichern stehen, damit der Knopf nicht springt
    let tip = '';
    if (sug && !st.past) tip = `<div class="tip"><span>Vorschlag für heute</span><b>${sumText(ex, sug.sets)}</b><span>${sug.why}</span></div>`;
    else if (!hist.length && !st.past && ex.type === 'w') tip = `<div class="tip"><span>Erstes Mal? Nimm ein Gewicht, mit dem du ${g.lo} bis ${g.hi} saubere Wiederholungen schaffst. Beim nächsten Mal bekommst du hier einen Vorschlag.</span></div>`;
    const next = later && (!sug || now.length >= sug.sets.length) ? `<div class="tip next"><span>Nächstes Mal</span><b>${sumText(ex, later.sets)}</b><span>${later.why}</span></div>` : '';
    sh.innerHTML = `<div class="inner"><div class="bar"><button class="back" data-a="close">‹ Fertig</button></div>
      <div class="hero"><div class="art" id="anim">${FIG.svg(ex.fig)}</div><div style="min-width:0"><h1 lang="de">${esc(ex.name)}</h1>${st.past ? `<p class="mute">${fmt(d)}</p>` : ''}</div></div>
      ${tip}<div class="steps">${ex.type === 'w' ? field('kg', st.kg, kiloLabel(ex)) : ex.type === 'b' ? field('kg', st.kg, 'Kilo Zusatzgewicht') : ''}${field('n', st.n, label)}</div>
      <button class="big" data-a="save">${st.edit ? 'Änderung speichern' : ex.type === 'm' ? 'Speichern' : `Satz ${now.length + 1} speichern`}</button>
      ${now.length ? `<h2>${st.past ? 'Eingetragen' : 'Heute geschafft'}</h2><ul class="sets">${now.map((s, i) => `<li class="${st.edit === s.id ? 'edit' : ''}"><button class="val" data-a="edit" data-id="${s.id}" aria-label="Satz ${i + 1} ändern: ${setText(ex, s)}"><i>${ex.type === 'm' ? 'Eintrag' : 'Satz'} ${i + 1}</i>${setText(ex, s)}</button><button class="del" data-a="del" data-id="${s.id}" aria-label="Satz ${i + 1} löschen">×</button></li>`).join('')}</ul><p class="mute small" style="margin-top:8px">Tippe auf einen Eintrag, um ihn zu ändern.</p>` : ''}${next}
      ${hist.length ? `<h2>Letzte Male</h2><ul class="sets">${hist.slice(0, 5).map(h => `<li style="padding:12px 16px;gap:12px;justify-content:space-between"><span class="mute">${fmt(h.d, { weekday: 'short', day: 'numeric', month: 'short' })}</span><strong style="text-align:right">${sumText(ex, h.sets)}</strong></li>`).join('')}</ul>` : ''}</div>`;
    if (was) { const b = sh.querySelector(`[data-a="${was}"]`); if (b) b.focus({ preventScroll: true }); }
    animate(ex.fig);
  }

  let raf, anim = {};
  function animate(fig) {
    cancelAnimationFrame(raf);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const loop = FIG.loop(fig), len = loop ? 1300 : 2600, s = FIG.still(fig);
    if (anim.fig !== fig) anim = { fig, t0: performance.now() - len * (loop ? s : Math.acos(1 - 2 * s) / (2 * Math.PI)) };
    const t0 = anim.t0; let prev = 0;
    (function tick(now) {
      const svg = $('#anim svg'); if (!svg || $('#sheet').hidden) return;
      if (now - prev > 32) { prev = now; const p = Math.max(0, now - t0) / len; svg.innerHTML = FIG.inner(fig, loop ? p % 1 : (1 - Math.cos(p * 2 * Math.PI)) / 2); }
      raf = requestAnimationFrame(tick);
    })(performance.now());
  }

  function formView() {
    const f = st.form, types = { w: 'Kilo und Wiederholungen', b: 'Körpergewicht', s: 'Sekunden', m: 'Minuten' };
    return `<div class="inner"><div class="bar"><button class="back" data-a="close">‹ Abbrechen</button></div><h1>Eigene Übung</h1>
      <label class="field">Name<input id="f-name" maxlength="40" autocomplete="off" value="${esc(f.name)}" placeholder="z. B. Hammercurls"></label>
      <label class="field">Was willst du eintragen?<select id="f-type">${Object.keys(types).map(k => `<option value="${k}" ${f.type === k ? 'selected' : ''}>${types[k]}</option>`).join('')}</select></label>
      <p class="field">Welches Bild passt am besten?</p><div class="pick">${BASE.map(e => `<button class="${f.fig === e.fig ? 'on' : ''}" aria-pressed="${f.fig === e.fig}" data-a="fig" data-id="${e.fig}" aria-label="${esc(e.name)}">${art(e.fig)}</button>`).join('')}</div>
      <button class="big" data-a="saveex" style="position:sticky;bottom:calc(env(safe-area-inset-bottom) + 12px)">Übung anlegen</button></div>`;
  }

  function openSheet() {
    renderSheet(); const sh = $('#sheet');
    if (sh.hidden) { scrollLock = scrollY; window.history.pushState({ sheet: 1 }, ''); }
    sh.hidden = false; sh.scrollTop = 0; $('#view').inert = $('#tabs').inert = true; document.body.style.overflow = 'hidden';
    if (st.ex) animate(exo(st.ex).fig);
  }
  let scrollLock = 0, closing = false;
  const closeSheet = () => { if (!closing && !$('#sheet').hidden) { closing = true; window.history.back(); } };
  // Auch die Zurück-Wischgeste schließt die Übung
  addEventListener('popstate', () => {
    $('#sheet').hidden = true; $('#view').inert = $('#tabs').inert = false; document.body.style.overflow = '';
    st.form = st.auth = st.ex = st.edit = null; anim = {}; closing = false; if (st.tab !== 'train') st.past = null;
    render(); scrollTo(0, scrollLock);
  });

  /* ---------- Eingaben ---------- */
  const LIMIT = { kg: 999, n: 999 };
  function setVal(f, v, write = true) {
    v = Math.min(LIMIT[f], Math.max(f === 'n' ? 1 : 0, Math.round(v * 100) / 100)); if (f === 'n') v = Math.round(v);
    st[f] = v; const i = $('#in-' + f); if (write && i) i.value = num(v);
  }
  function step(f, dir) {
    const ex = exo(st.ex), s = f === 'kg' ? ex.step : ex.type === 's' ? 5 : 1;
    // auf das nächste Vielfache springen
    setVal(f, dir > 0 ? (Math.floor(st[f] / s + 1e-9) + 1) * s : (Math.ceil(st[f] / s - 1e-9) - 1) * s);
  }
  let hold;
  const stop = () => { clearTimeout(hold); clearInterval(hold); };
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-step]'); if (!b) return; stop();
    step(b.dataset.step, +b.dataset.dir);
    hold = setTimeout(() => { hold = setInterval(() => step(b.dataset.step, +b.dataset.dir), 90); }, 420);
  });
  ['pointerup', 'pointercancel', 'blur'].forEach(n => addEventListener(n, stop));
  document.addEventListener('contextmenu', e => { if (e.target.closest('button')) e.preventDefault(); });
  document.addEventListener('focusin', e => { if (e.target.dataset.f) setTimeout(() => e.target.select(), 0); });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.f) { const v = parseFloat(t.value.replace(',', '.')); if (!isNaN(v)) setVal(t.dataset.f, v, false); }
    if (t.id === 'f-name') st.form.name = t.value;
    if (t.id === 'f-type') st.form.type = t.value;
  });
  document.addEventListener('focusout', e => { if (e.target.dataset.f) setVal(e.target.dataset.f, st[e.target.dataset.f]); });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.form) e.target.blur(); if (e.key === 'Escape') closeSheet(); });

  const A = {
    tab(id) { if (st.tab === id && id === 'train') st.cat = 'alle'; if (st.tab !== id) st.past = null; st.tab = id; render(); scrollTo(0, 0); },
    cat(id) { st.cat = id; const x = $('.chips').scrollLeft; render(); $('.chips').scrollLeft = x; },
    now() { st.past = null; render(); },
    open(id) { st.ex = id; prefill(); openSheet(); },
    close: closeSheet,
    save() {
      if (st.edit) { const s = db.sets.find(x => x.id === st.edit); if (s) { s.kg = st.kg; s.n = st.n; stamp(s); if (save()) toast('Geändert'); } }
      else {
        const s = { id: uid(), d: day(), e: st.ex, kg: st.kg, n: st.n, u: Date.now() }, old = records()[st.ex];
        db.sets.push(s); if (!save()) { db.sets.pop(); return; }
        toast(old && beats(s, old) ? `Neuer Rekord: ${setText(exo(st.ex), s)}` : 'Gespeichert'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      }
      prefill(); renderSheet();
    },
    edit(id) { if (st.edit === id) prefill(); else { const s = db.sets.find(x => x.id === id); st.edit = id; st.kg = s.kg; st.n = s.n; } renderSheet(); },
    del(id) {
      const s = db.sets.find(x => x.id === id); if (!s) { renderSheet(); return; } db.sets = db.sets.filter(x => x !== s); bury(s, s.d.slice(0, 7)); save(); prefill(); renderSheet();
      toast('Gelöscht', 'Rückgängig', () => { if (db.sets.some(x => x.id === id)) return; db.sets.push(revive(s)); db.sets.sort(byId); save(); if (st.ex) { prefill(); renderSheet(); } else render(); });
    },
    day(id) { st.sel = id; render(); },
    month(n) { const d = date(st.month + '-01'); d.setMonth(d.getMonth() + +n); st.month = key(d).slice(0, 7); render(); },
    openday(id) { st.past = st.sel === today() ? null : st.sel; A.open(id); },
    addday() { st.past = st.sel === today() ? null : st.sel; st.tab = 'train'; st.cat = 'alle'; render(); scrollTo(0, 0); },
    goal(id) { db.goal = id; stamp(db, 'goalU'); save(); render(); },
    new() { st.form = { name: '', type: 'w', fig: 'curlDB' }; openSheet(); },
    fig(id) { st.form.fig = id; const y = $('#sheet').scrollTop; renderSheet(); $('#sheet').scrollTop = y; },
    saveex() {
      const f = st.form, name = f.name.trim(); if (!name) { toast('Gib der Übung noch einen Namen.'); $('#sheet').scrollTop = 0; return; }
      db.custom.push({ id: 'c' + uid(), name, type: f.type, fig: f.fig, ...like(f.fig), cat: { w: 'frei', b: 'koerper', s: 'koerper', m: 'cardio' }[f.type], u: Date.now() });
      if (!save()) { db.custom.pop(); return; } toast('Übung angelegt'); closeSheet();
    },
    delex(id) {
      if (db.sets.some(s => s.e === id)) { toast('Diese Übung steht noch in deinem Kalender.'); return; }
      const e = db.custom.find(x => x.id === id); if (!e) { render(); return; } db.custom = db.custom.filter(x => x !== e); bury(e, 'meta'); save(); render();
      toast('Übung gelöscht', 'Rückgängig', () => { if (db.custom.some(x => x.id === id)) return; db.custom.push(revive(e)); db.custom.sort(byId); save(); render(); });
    },
    async export() {
      const f = new File([JSON.stringify({ sets: db.sets, custom: db.custom, goal: db.goal })], `training-${today()}.json`, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) {} return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e4);
    },
    import() { $('#file').click(); },
    auth(mode) { const old = $('#a-mail'); st.auth = { mode, email: old ? old.value.trim() : SYNC.user ? SYNC.user.email : '' }; if ($('#sheet').hidden) openSheet(); else renderSheet(); },
    async forgot() {
      const mail = $('#a-mail').value.trim(); if (!/^\S+@\S+\.\S+$/.test(mail)) return authErr('Gib oben zuerst deine E-Mail-Adresse ein.');
      try { await SYNC.reset(mail); authErr(''); toast('Wenn es das Konto gibt, kommt gleich eine E-Mail'); } catch (e) { if (e.code === 'EMAIL_NOT_FOUND') toast('Wenn es das Konto gibt, kommt gleich eine E-Mail'); else authErr(AUTHERR[e.code] || 'Das hat nicht geklappt. Versuch es später noch mal.'); }
    },
    async sync() { if (await SYNC.now()) toast('Alles abgeglichen'); },
    async logout() {
      if (!confirm('Abmelden? Deine Trainings bleiben im Konto und werden von diesem Gerät entfernt.')) return;
      if (await SYNC.logout()) { render(); toast('Abgemeldet'); } else toast('Erst abgleichen, dann abmelden. Dafür brauchst du Internet.');
    }
  };
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) A[b.dataset.a](b.dataset.id); });
  // Tastatur und VoiceOver lösen kein pointerdown aus
  document.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b && e.detail === 0) step(b.dataset.step, +b.dataset.dir); });

  document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'auth') submitAuth(); });

  // Fremde Daten (Sicherung, Online-Speicher) nur in bekannter Form übernehmen
  const str = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), at = v => Number.isFinite(v) && v > 0 ? v : 0;
  const cleanSet = s => s && str(s.id) && str(s.e) && /^\d{4}-\d\d-\d\d$/.test(s.d) && s.kg >= 0 && s.n > 0 ? { id: s.id, d: s.d, e: s.e, kg: +s.kg, n: +s.n, u: at(s.u) } : null;
  const cleanEx = c => c && str(c.id) && c.name && ['w', 'b', 's', 'm'].includes(c.type) && FIG.ids.includes(c.fig) && CATS.some(k => k[0] === c.cat) ? { id: c.id, name: String(c.name).slice(0, 40), type: c.type, fig: c.fig, cat: c.cat, ...like(c.fig), u: at(c.u) } : null;

  document.addEventListener('change', async e => {
    if (e.target.id !== 'file' || !e.target.files[0]) return;
    try {
      const x = JSON.parse(await e.target.files[0].text()), sets = x.sets.map(cleanSet).filter(Boolean).map(revive), cust = (x.custom || []).map(cleanEx).filter(Boolean);
      const a = new Set(db.sets.map(s => s.id)), b = new Set(db.custom.map(c => c.id)), add = sets.filter(s => !a.has(s.id));
      if (!db.sets.length && PROG.GOALS[x.goal]) { db.goal = x.goal; stamp(db, 'goalU'); }
      db.sets.push(...add); db.custom.push(...cust.filter(c => !b.has(c.id)).map(revive)); db.sets.sort(byId); save(); render(); toast(add.length === 1 ? '1 Satz geladen' : `${add.length} Sätze geladen`);
    } catch (err) { e.target.value = ''; toast('Diese Datei ist keine gültige Sicherung.'); }
  });

  // Nach Mitternacht oder nach dem Aufwecken stimmt "Heute" wieder
  let seen = today();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && seen !== today()) { seen = today(); st.sel = st.month = null; if ($('#sheet').hidden) { st.past = null; render(); } else if (st.ex) { prefill(); renderSheet(); } } });

  render();
  SYNC.start({
    db: () => db,
    clean(doc, items) {
      const out = {};
      Object.entries(items).forEach(([id, v]) => {
        if (!v || !str(id)) return;
        if (v.x) { out[id] = { x: 1, u: at(v.u) }; return; }
        if (doc === 'meta' && id === 'goal') { if (PROG.GOALS[v.v]) out.goal = { v: v.v, u: at(v.u) }; return; }
        const o = doc === 'meta' ? cleanEx({ ...v, id }) : cleanSet({ ...v, id });
        if (o && (doc === 'meta' || o.d.slice(0, 7) === doc)) { delete o.id; out[id] = o; }
      });
      return out;
    },
    // Neues von einem anderen Gerät ist da
    changed() {
      const ok = write(), act = document.activeElement;
      if ($('#sheet').hidden) render();
      else if (st.ex && !(act && act.dataset.f)) { if (st.edit && !db.sets.some(s => s.id === st.edit)) prefill(); renderSheet(); }
      return ok;
    },
    status() { const e = $('#sync'); if (e && SYNC.user) { if (SYNC.user.expired) render(); else e.textContent = statusText(); } },
    // Liegen hier noch Daten eines anderen Kontos, werden sie beiseitegelegt und nie vermischt.
    // Kommt ein Konto zurück, sind auch seine Einträge wieder da, die noch nicht online waren.
    owner(id) {
      if (!id) { delete db.owner; write(); return; }
      if (db.owner && db.owner !== id) { localStorage.setItem(KEY + '.' + db.owner, JSON.stringify(db)); db = fresh(); }
      const box = KEY + '.' + id;
      let old = null; try { old = JSON.parse(localStorage.getItem(box)); } catch (e) {}
      if (old) SYNC.join(db, Object.assign(fresh(), old));
      db.owner = id;
      if (write()) localStorage.removeItem(box);
    },
    empty() { db = fresh(); write(); }
  });
  if (broken) toast('Die gespeicherten Daten konnten nicht gelesen werden.');
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
