/* Vorschlag fürs nächste Mal ("doppelte Progression"):
   erst mehr Wiederholungen, dann mehr Gewicht.
   Grundlage: ACSM empfiehlt +2–10 % Gewicht, sobald man über dem Wiederholungsziel liegt. */
(function () {
  const GOALS = {
    muscle: { name: 'Muskelaufbau', lo: 8, hi: 12 },
    strength: { name: 'Kraft', lo: 4, hi: 6 }
  };
  const PAUSE = 21; // Tage, ab denen leichter eingestiegen wird
  const down = (v, s) => Math.floor(v / s + 1e-9) * s;
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  // Schätzung nach Epley: Maximalgewicht für eine Wiederholung
  const max1 = (kg, n) => kg * (1 + n / 30);

  // history: [{d, sets:[{kg,n}]}], neueste zuerst, nur Tage vor "today"
  function suggest(ex, history, goalId, today) {
    if (!history.length) return null;
    const g = GOALS[goalId] || GOALS.muscle, step = ex.step || 2.5, body = ex.type === 'b';
    const last = history[0].sets, before = history[1] && history[1].sets;
    const pause = days(history[0].d, today), top = Math.max(...last.map(s => s.kg));
    const each = (fn, why) => ({ sets: last.map(fn), why });
    // Nur die schwersten Sätze werden gesteigert, Aufwärmsätze bleiben gleich
    const work = last.filter(s => s.kg === top), min = Math.min(...work.map(s => s.n));
    const heavy = (fn, why) => each(s => s.kg === top ? fn(s) : { ...s }, why);
    const less = kg => { const v = Math.min(kg - step, down(kg * .9, step)); return v > 0 ? v : body ? 0 : kg; };

    if (pause > PAUSE)
      return top > 0
        ? each(s => ({ kg: s.kg ? less(s.kg) : 0, n: s.n }), `Du hast ${pause} Tage pausiert. Steig etwas leichter wieder ein.`)
        : each(s => ({ ...s }), `Du hast ${pause} Tage pausiert. Mach erst mal so viel wie letztes Mal.`);

    if (ex.type === 's')
      return last.every(s => s.n >= 120) ? each(s => ({ ...s }), 'Zwei Minuten sind stark. Halte das Niveau.')
        : each(s => ({ kg: 0, n: Math.max(s.n, Math.min(120, s.n + 5)) }), '5 Sekunden länger als letztes Mal.');
    if (ex.type === 'm')
      return last.every(s => s.n >= 45) ? each(s => ({ ...s }), 'Gute Dauer. Mach lieber das Tempo etwas höher.')
        : each(s => ({ kg: 0, n: Math.max(s.n, Math.min(45, s.n + Math.max(1, Math.round(s.n * .1)))) }), 'Etwas länger als letztes Mal.');

    // Ein Satz ist wenig: erst einen zweiten dazu (außer du machst bewusst immer nur einen)
    if (last.length === 1 && !(before && before.length === 1))
      return { sets: [{ ...last[0] }, { ...last[0] }], why: 'Wie letztes Mal, aber ein Satz mehr.' };

    const hi = body && top === 0 ? 15 : g.hi;
    if (min >= hi) {
      if (body)
        return top > 0 || ex.weighted
          ? heavy(() => ({ kg: top + step, n: g.lo }), 'Alles geschafft! Zeit für mehr Zusatzgewicht.')
          : heavy(s => ({ kg: 0, n: s.n + 1 }), 'Alles geschafft! Eine Wiederholung mehr pro Satz.');
      let next = top + Math.max(step, down(top * .025, step));
      // Deutlich über dem Ziel: größerer Schritt, aber höchstens 10 %
      if (min >= hi + 2) next = Math.max(next, Math.min(down(top * 1.1, step), down(max1(top, min) / (1 + hi / 30), step)));
      const est = 30 * (max1(top, min) / next - 1);
      if (est >= g.lo - 1 || min >= 20)
        return heavy(() => ({ kg: next, n: Math.max(g.lo, Math.min(g.hi, Math.floor(est))) }), 'Alles geschafft! Mehr Gewicht, dafür weniger Wiederholungen.');
      return heavy(s => ({ kg: top, n: s.n + 1 }), 'Der nächste Gewichtsschritt wäre noch zu groß. Erst eine Wiederholung mehr.');
    }

    if (min < g.lo && top > 0) {
      const prev = before ? before.filter(s => s.kg === top) : [];
      const again = prev.length && Math.min(...prev.map(s => s.n)) < g.lo;
      if (min < g.lo - 3 || again) {
        const fit = down(max1(top, min) / (1 + g.lo / 30), step), kg = body ? less(top) : Math.max(step, Math.min(less(top), fit));
        if (kg < top) return heavy(() => ({ kg, n: g.lo }), `Für ${g.lo} bis ${g.hi} Wiederholungen war das noch zu schwer. Etwas leichter, dafür sauber.`);
      }
    }
    return heavy(s => ({ kg: s.kg, n: s.n >= hi ? s.n : s.n + 1 }),
      top > 0 ? `Gleiches Gewicht, eine Wiederholung mehr. Ab ${hi} in jedem Satz kommt mehr Gewicht.` : 'Eine Wiederholung mehr pro Satz.');
  }
  window.PROG = { GOALS, suggest };
})();
