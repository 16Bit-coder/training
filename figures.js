/* Übungsbilder: gelbe Emoji-Männchen, aus Gelenkpunkten gezeichnet.
   Jede Übung ist eine Funktion f(t), t = 0..1 ist die Bewegung. */
(function () {
  const SKIN = '#FFCB2E', SKIN_D = '#E8A90F', SHIRT = '#2F5BEA', SHIRT_D = '#2347BD',
    PANTS = 'var(--pants,#27304A)', PANTS_D = 'var(--pants2,#1A2136)', SHOE = '#F2503B', SHOE_D = '#C93A27', HAIR = '#6B3F1D';
  const IRON = 'var(--iron,#343B4A)', IRON2 = 'var(--iron2,#59627A)', STEEL = 'var(--steel,#8E98AD)', PAD = 'var(--pad,#4A5268)';
  const UA = 13, FA = 12, TH = 17, SH = 17;

  const n = v => Math.round(v * 10) / 10;
  const mix = (a, b, t) => a + (b - a) * t;
  const P = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const add = (a, x, y) => [a[0] + x, a[1] + y];
  const pol = (a, deg, r) => [a[0] + Math.cos(deg * Math.PI / 180) * r, a[1] + Math.sin(deg * Math.PI / 180) * r];

  function ik(a, b, l1, l2, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 0.01;
    if (d >= l1 + l2) return P(a, b, l1 / (l1 + l2));
    const m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
    return [a[0] + dx / d * m - dy / d * h * bend, a[1] + dy / d * m + dx / d * h * bend];
  }

  const line = (pts, w, c, extra = '') =>
    `<path d="M${pts.map(p => n(p[0]) + ' ' + n(p[1])).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const circ = (p, r, c, extra = '') => `<circle cx="${n(p[0])}" cy="${n(p[1])}" r="${r}" fill="${c}" ${extra}/>`;
  const rect = (x, y, w, h, c, r = 2) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${c}"/>`;
  const floor = (y = 94) => `<path d="M6 ${y}H94" stroke="${STEEL}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>`;

  function arm(s, e, h, far) {
    const sk = far ? SKIN_D : SKIN, sh = far ? SHIRT_D : SHIRT;
    return line([s, e, h], 5.6, sk) + line([s, P(s, e, .55)], 7.6, sh) + circ(h, 3.5, sk);
  }
  function leg(h, k, f, toe, far) {
    const sk = far ? SKIN_D : SKIN, pa = far ? PANTS_D : PANTS;
    return line([h, k, f], 6.8, sk) + line([h, P(h, k, .72)], 9.4, pa) + line([f, toe], 5.8, far ? SHOE_D : SHOE);
  }
  function head(c, rot, look) {
    const o = look * 2.6;
    return `<g transform="translate(${n(c[0])} ${n(c[1])}) rotate(${n(rot)})">` +
      `<circle r="9" fill="${SKIN}"/>` +
      `<path d="M-9 -1.2A9 9 0 0 1 9 -1.2Q7.5 -4.4 ${2 + o} -4.6Q-4 -4.8 -9 -1.2Z" fill="${HAIR}"/>` +
      `<ellipse cx="${-2.9 + o}" cy="0.6" rx="1.15" ry="1.6" fill="#3A2408"/><ellipse cx="${2.9 + o}" cy="0.6" rx="1.15" ry="1.6" fill="#3A2408"/>` +
      `<path d="M${-2.5 + o} 4.2Q${o} 6.4 ${2.5 + o} 4.2" fill="none" stroke="#3A2408" stroke-width="1.3" stroke-linecap="round"/></g>`;
  }

  // Seitenansicht
  function side(o) {
    const dir = o.dir || 1, kb = o.kb || -dir, eb = o.eb || dir;
    const { hip, sh, hand, foot } = o;
    const hand2 = o.hand2 || add(hand, 3, -1.5), foot2 = o.foot2 || add(foot, 4, -1);
    const sh2 = add(sh, 1.5, -.5), hip2 = add(hip, 1, 0);
    const el = o.elbow || ik(sh, hand, UA, FA, eb), el2 = o.elbow2 || ik(sh2, hand2, UA, FA, o.eb2 || eb);
    const kn = o.knee || ik(hip, foot, TH, SH, kb), kn2 = o.knee2 || ik(hip2, foot2, TH, SH, o.kb2 || kb);
    const toe = o.toe || pol(foot, o.ta ?? (dir > 0 ? 0 : 180), 6), toe2 = o.toe2 || pol(foot2, o.ta2 ?? o.ta ?? (dir > 0 ? 0 : 180), 6);
    const dx = sh[0] - hip[0], dy = sh[1] - hip[1], L = Math.hypot(dx, dy), u = [dx / L, dy / L];
    const rot = Math.atan2(u[0], -u[1]) * 180 / Math.PI;
    const hc = o.head || add(sh, u[0] * 13, u[1] * 13);
    return (o.behind || '') + arm(sh2, el2, hand2, true) + (o.farItem || '') + leg(hip2, kn2, foot2, toe2, true) + (o.mid || '') +
      line([add(sh, u[0] * 1, u[1] * 1), hc], 5.5, SKIN_D) +
      line([hip, P(hip, sh, .3)], 11, PANTS) + line([P(hip, sh, .24), P(hip, sh, .94)], 13, SHIRT) +
      leg(hip, kn, foot, toe) + head(hc, o.hr ?? rot, dir) + (o.over || '') + arm(sh, el, hand) + (o.front || '');
  }

  // Vorderansicht; Arme/Beine: [links, rechts]
  function front(o) {
    const { sh, hip } = o, c = o.c || 50;
    const S = [[c - 8.5, sh + 1], [c + 8.5, sh + 1]], H = [[c - 4.5, hip], [c + 4.5, hip]];
    const mir = p => [2 * c - p[0], p[1]], two = (l, r) => l && [l, r || mir(l)];
    const ha = two(o.hand, o.hand2), fo = two(o.foot, o.foot2), eo = two(o.elbow, o.elbow2), ko = two(o.knee, o.knee2);
    const E = [0, 1].map(i => eo ? eo[i] : ik(S[i], ha[i], UA, FA, (i ? -1 : 1) * (o.eb || 1)));
    const K = [0, 1].map(i => ko ? ko[i] : ik(H[i], fo[i], TH, SH, i ? -1 : 1));
    const legs = [0, 1].map(i => leg(H[i], K[i], fo[i], add(fo[i], i ? 3 : -3, 1))).join('');
    const arms = [0, 1].map(i => arm(S[i], E[i], ha[i])).join('');
    return (o.behind || '') + (o.armsBack ? arms : '') + legs + line([[c, sh + 2], [c, sh - 6]], 6, SKIN_D) +
      `<path d="M${c - 8} ${n(sh + 1)}H${c + 8}L${c + 5} ${n(hip - 3)}H${c - 5}Z" fill="${SHIRT}" stroke="${SHIRT}" stroke-width="7" stroke-linejoin="round"/>` +
      `<path d="M${c - 5} ${n(hip - 1)}H${c + 5}" stroke="${PANTS}" stroke-width="8.5" stroke-linecap="round"/>` +
      head([c, sh - 13], 0, 0) + (o.mid || '') + (o.armsBack ? '' : arms) + (o.front || '');
  }

  // Geräte
  const plate = (p, rx = 6, ry = 11.5) =>
    `<ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${rx}" ry="${ry}" fill="${IRON}"/><ellipse cx="${n(p[0])}" cy="${n(p[1])}" rx="${rx * .62}" ry="${ry * .62}" fill="${IRON2}"/><circle cx="${n(p[0])}" cy="${n(p[1])}" r="1.8" fill="${STEEL}"/>`;
  // Langhantel schräg von der Seite: hintere Hälfte / vordere Hälfte
  function bar(p, s = 1, ry = 11.5) {
    const a = add(p, -13 * s, -6), b = add(p, 13 * s, 6);
    return { far: line([p, add(a, -3 * s, -1.4)], 2.4, STEEL) + plate(a, 5.4, ry), near: line([p, add(b, 3 * s, 1.4)], 2.4, STEEL) + plate(b, 6, ry) };
  }
  function longbar(y, big = 13, x0 = 5) {
    const x1 = 100 - x0;
    return line([[x0, y], [x1, y]], 2.6, STEEL) + [x0 + 3, x1 - 8].map(x => rect(x, y - big, 5, big * 2, IRON, 2)).join('') +
      [x0 + 8.5, x1 - 12.5].map(x => rect(x, y - big * .68, 4, big * 1.36, IRON2, 1.6)).join('');
  }
  const dumb = (p, a = 0, s = 1) => `<g transform="translate(${n(p[0])} ${n(p[1])}) rotate(${n(a)}) scale(${s})">` +
    `<path d="M-7 0H7" stroke="${STEEL}" stroke-width="2.6"/>` +
    `<rect x="-10.5" y="-5.5" width="5.6" height="11" rx="1.8" fill="${IRON}"/><rect x="4.9" y="-5.5" width="5.6" height="11" rx="1.8" fill="${IRON}"/></g>`;
  const fist = p => circ(p, 3.3, SKIN);
  const cable = (a, b) => line([a, b], 1.2, STEEL);
  const pulley = p => circ(p, 3.6, IRON) + circ(p, 1.5, STEEL);
  const stack = (x, y = 10, w = 12) => rect(x, y, w, 94 - y, IRON2, 2) + [0, 1, 2, 3, 4].map(i => rect(x + 2, 58 + i * 6.6, w - 4, 5, IRON, 1)).join('');
  const bench = (x, w, y) => rect(x, y, w, 6, PAD, 3) + line([[x + 8, y + 5], [x + 8, 93]], 3, STEEL) + line([[x + w - 8, y + 5], [x + w - 8, 93]], 3, STEEL);
  const lying = { sh: [32, 65], hip: [57, 67], foot: [73, 91], foot2: [77, 90], hr: -90 };
  const leaning = { sh: [35, 51], hip: [52, 70], foot: [73, 91], foot2: [77, 90] };
  const slope = line([[20, 46], [45, 75]], 6.5, PAD) + line([[46, 78], [62, 78]], 6.5, PAD) + line([[34, 64], [34, 93]], 3, STEEL) + line([[56, 80], [56, 93]], 3, STEEL);
  const seatLegs = { foot: [40, 92], knee: [38, 76] };

  const F = {
    /* ---- Freie Gewichte ---- */
    bench: t => { const h = P([38, 53], [36, 40], t), b = bar(h); return floor() + side({ ...lying, hand: h, hand2: add(h, -5, -2.3), behind: bench(10, 56, 72) + b.far, front: b.near + fist(h) }); },
    incline: t => { const h = P([44, 42], [42, 27], t), b = bar(h); return floor() + side({ ...leaning, hand: h, hand2: add(h, -5, -2.3), behind: slope + b.far, front: b.near + fist(h) }); },
    benchDB: t => { const h = P([42, 53], [38, 40], t), g = P([31, 49], [31, 37], t); return floor() + side({ ...lying, hand: h, hand2: g, behind: bench(10, 56, 72), farItem: dumb(g, 25, .9), front: dumb(h, 25) + fist(h) }); },
    inclineDB: t => { const h = P([51.5, 46.5], [48.5, 34], t), g = P([31, 35.5], [28.5, 24], t); return floor() + side({ ...leaning, hand: h, hand2: g, behind: slope, farItem: dumb(g, 0, .88), front: dumb(h) + fist(h) }); },
    squat: t => { const hip = mix(59, 72, t), s = hip - 25; return floor() + front({ sh: s, hip, hand: [27, s - 1], foot: [mix(39, 35, t), 91], armsBack: false, behind: longbar(s - 1), front: '' }); },
    deadlift: t => { const h = P([59, 76], [53, 57], t), b = bar(h); return floor() + side({ hip: P([35, 66], [46, 59], t), sh: P([54, 50], [48, 34], t), foot: [47, 91], foot2: [50, 90], hand: h, hand2: add(h, -4, -2), hr: mix(25, 0, t), behind: b.far, front: b.near + fist(h) }); },
    hipthrust: t => { const hip = P([50, 80], [55, 65], t), h = add(hip, -1, -8), b = bar(h, 1, 10.5); return floor() + side({ sh: P([31, 66], [30, 61], t), hip, foot: [74, 91], foot2: [78, 90], hand: add(h, -5, 0), hand2: add(h, -7, -2), hr: mix(-45, -70, t), eb: -1, behind: rect(12, 67, 24, 27, PAD, 4) + b.far, front: b.near + fist(add(h, -5, 0)) }); },
    ohp: t => { const y = mix(32, 12, t); return floor() + front({ sh: 39, hip: 62, hand: [mix(31, 33, t), y], foot: [42, 91], knee: [43, 77], behind: '', mid: longbar(y, 11) }); },
    ohpDB: t => { const h = P([27, 31], [31, 13], t); return floor() + front({ sh: 39, hip: 62, hand: h, foot: [42, 91], knee: [43, 77], mid: dumb(h) + dumb([100 - h[0], h[1]]) }); },
    lateral: t => { const a = mix(105, 183, t), h = pol([41.5, 40], a, 24.5); return floor() + front({ sh: 39, hip: 62, hand: h, eb: -1, foot: [42, 91], knee: [43, 77], mid: dumb(h, a - 90, .95) + dumb([100 - h[0], h[1]], 90 - a, .95) }); },
    curlDB: t => { const e = [47, 48], a = mix(75, -50, t), h = pol(e, a, 13), g = [55, 59]; return floor() + side({ hip: [48, 60], sh: [48, 35], foot: [46, 91], foot2: [53, 90], elbow: e, hand: h, hand2: g, farItem: dumb(g, 0, .9), over: dumb(h, a + 90) }); },
    curl: t => { const y = mix(62, 42, t), e = [36.5, 51]; return floor() + front({ sh: 39, hip: 62, elbow: e, hand: [37, y], foot: [42, 91], knee: [43, 77], mid: '', front: longbar(y, 10, 9) + fist([37, y]) + fist([63, y]) }); },
    row: t => { const h = P([59, 73], [50, 61], t), b = bar(h, 1, 10); return floor() + side({ hip: [33, 61], sh: [55, 48], foot: [40, 91], foot2: [45, 90], hand: h, hand2: add(h, -4, -2), hr: 35, behind: b.far, front: b.near + fist(h) }); },
    rowDB: t => { const h = P([59, 78], [49, 63], t); return floor() + side({ hip: [35, 59], sh: [59, 52], foot: [36, 91], foot2: [20, 73], knee2: [38, 73], ta2: 180, hand: h, hand2: [66, 75], elbow2: [65, 64], hr: 45, behind: bench(12, 66, 76), front: dumb(h) + fist(h) }); },
    lunge: t => { const hy = mix(60, 68, t), h = [47, hy + 1]; return floor() + side({ hip: [46, hy], sh: [47, hy - 25], foot: [63, 91], foot2: [mix(32, 24, t), 88], ta2: 55, hand: h, hand2: add(h, 7, -1), farItem: '', front: dumb(add(h, 0, 1)) + fist(h) }); },
    skull: t => { const e = [35, 51], h = pol(e, mix(215, 275, t), 13), b = bar(h, .8, 8); return floor() + side({ ...lying, elbow: e, hand: h, elbow2: add(e, -3, -1), hand2: add(h, -3, -1.5), behind: bench(10, 56, 72) + b.far, front: b.near + fist(h) }); },

    /* ---- Maschinen & Kabel ---- */
    latpull: t => { const y = mix(16, 36, t), h = [mix(25, 24, t), y]; return floor() + front({ sh: 46, hip: 71, hand: h, ...seatLegs, behind: rect(46, 2, 8, 91, IRON2, 2) + rect(36, 1, 28, 5, IRON, 2) + rect(34, 76, 32, 6, PAD, 3), mid: cable([50, 6], [50, y - 4]) + line([[15, y + 6], [22, y], [50, y - 4], [78, y], [85, y + 6]], 3.2, IRON), front: rect(29, 70, 42, 6.5, PAD, 3.2) }); },
    cablerow: t => { const h = P([64, 58], [46, 62], t); return floor() + side({ hip: [34, 73], sh: P([41, 49], [31, 48], t), foot: [66, 74], foot2: [67, 72], ta: -70, hand: h, hr: 0, behind: stack(84, 24) + pulley([84, 62]) + cable(h, [84, 62]) + rect(18, 80, 42, 6, PAD, 3) + line([[26, 85], [26, 93]], 3, STEEL) + line([[56, 85], [84, 90]], 3, STEEL) + line([[69, 62], [75, 84]], 4, IRON), front: line([add(h, 2, -5), add(h, 2, 5)], 3, IRON) + fist(h) }); },
    legpress: t => { const f = P([51, 57], [59, 48], t), c = pol(f, -45, 5); return floor() + side({ hip: [37, 73], sh: [20, 55], foot: f, foot2: add(f, 2, 2), ta: 225, hand: [38, 82], hand2: [40, 81], hr: -15, eb: 1, behind: line([[8, 49], [32, 80]], 7, PAD) + line([[32, 81], [47, 83]], 7, PAD) + line([[24, 74], [24, 93]], 3.5, STEEL) + line([[44, 84], [44, 93]], 3.5, STEEL) + line([[56, 88], [93, 48]], 4, STEEL) + line([[86, 56], [86, 93]], 3.5, STEEL) + line([c, pol(c, -45, 13)], 4, STEEL) + plate(pol(c, -45, 11), 8.5, 10), front: line([pol(c, 225, 13), pol(c, 45, 13)], 5, IRON) }); },
    legext: t => { const k = [57, 66], a = mix(85, 2, t), f = pol(k, a, 17), g = pol(k, a, 14); return floor() + side({ hip: [39, 65], sh: [34, 41], knee: k, foot: f, knee2: add(k, 2, -1), foot2: add(f, 2, -1), ta: a - 80, hand: [44, 70], hand2: [47, 70], behind: line([[24, 38], [30, 68]], 7, PAD) + rect(28, 71, 30, 7, PAD, 3) + rect(32, 77, 5, 16, STEEL, 1) + rect(24, 90, 36, 4, IRON2, 2) + line([k, [54, 90]], 3.5, STEEL) + line([k, g], 4, STEEL), front: circ(pol(g, a - 90, 6.5), 4.4, PAD) + circ(pol(g, a - 90, 6.5), 1.6, STEEL) }); },
    legcurl: t => { const k = [70, 64], a = mix(5, -95, t), f = pol(k, a, 17), g = pol(k, a, 14); return floor() + side({ dir: -1, sh: [29, 61], hip: [54, 63], knee: k, foot: f, knee2: add(k, 1, -1), foot2: add(f, 1, -1), ta: a + 80, hand: [24, 79], hand2: [27, 79], hr: -60, behind: bench(18, 50, 70) + line([k, g], 4, STEEL) + line([[24, 74], [24, 84]], 3, IRON), front: circ(pol(g, a - 90, 6.5), 4.4, PAD) + circ(pol(g, a - 90, 6.5), 1.6, STEEL) }); },
    butterfly: t => { const e = P([22, 47], [38, 49], t), h = P([21, 34], [42, 36], t), r = p => [100 - p[0], p[1]]; const pad = (a, b) => line([a, b], 7, PAD); return floor() + front({ sh: 45, hip: 71, elbow: e, hand: h, ...seatLegs, behind: rect(41, 8, 18, 68, PAD, 5) + rect(34, 76, 32, 6, PAD, 3) + rect(47, 80, 6, 13, STEEL, 1) + line([[16, 10], [84, 10]], 5, IRON2) + line([[e[0] - 3, 10], add(h, -3, -2)], 3, STEEL) + line([[103 - e[0], 10], add(r(h), 3, -2)], 3, STEEL) + pad(add(e, -3, 1), add(h, -3, -1)) + pad(add(r(e), 3, 1), add(r(h), 3, -1)) }); },
    chestpress: t => { const h = P([46, 51], [58, 49], t); return floor() + side({ hip: [36, 71], sh: [33, 46], foot: [57, 91], foot2: [61, 90], hand: h, eb: 1, behind: line([[21, 34], [25, 74]], 7, PAD) + rect(24, 77, 30, 6, PAD, 3) + rect(34, 82, 5, 11, STEEL, 1) + line([[22, 74], [22, 93]], 4, IRON2) + line([[22, 14], [70, 14]], 4.5, IRON2) + line([[22, 14], [22, 74]], 4, IRON2) + stack(6, 20, 12) + line([[66, 14], add(h, 9, -6), add(h, 6, 5)], 3.6, STEEL), front: line([add(h, 6, 4), h], 3.4, IRON) + fist(h) }); },
    triceps: t => { const e = [43, 49], h = pol(e, mix(-15, 68, t), 13); return floor() + side({ hip: [38, 60], sh: [43, 36], foot: [36, 91], foot2: [44, 90], elbow: e, hand: h, elbow2: add(e, 3, -1), hand2: add(h, 4, -1), behind: stack(78, 6) + line([[84, 8], [62, 8]], 4.5, IRON2) + pulley([62, 10]) + cable([62, 12], add(h, 3, -2)), over: line([add(h, -4, 1), add(h, 9, -3)], 3.4, IRON) }); },
    facepull: t => { const h = P([63, 32], [52, 27], t); return floor() + side({ hip: [36, 60], sh: P([37, 36], [35, 36], t), foot: [31, 91], foot2: [44, 90], hand: h, elbow: t > .5 ? P([49, 35], [40, 31], (t - .5) * 2) : [49, 35], behind: stack(82, 8) + pulley([82, 26]), over: cable([82, 26], add(h, 8, -1)) + line([add(h, -1, -4), add(h, 8, -1), add(h, -1, 4)], 2.6, IRON) }); },
    calf: t => { const d = mix(0, -6, t), toe = [55, 84]; return floor() + side({ hip: [46, 55 + d], sh: [46, 30 + d], foot: [48, 84 + d * .9], toe, foot2: [51, 83 + d * .9], toe2: add(toe, 3, -1), hand: [58, 28 + d], hand2: [61, 27 + d], behind: rect(74, 6, 7, 87, IRON2, 2) + rect(48, 87, 32, 7, IRON, 2), mid: '', front: line([[74, 28 + d], [60, 28 + d], [44, 30 + d]], 3.6, STEEL) + rect(37, 27 + d, 13, 6, PAD, 3) + fist([58, 28 + d]) }); },
    crossover: t => { const h = P([20, 36], [44, 61], t), r = [100 - h[0], h[1]]; return floor() + front({ sh: 39, hip: 62, hand: h, elbow: P([30, 42], [32, 51], t), foot: [41, 91], knee: [42.5, 77], behind: rect(2, 5, 6, 89, IRON2, 2) + rect(92, 5, 6, 89, IRON2, 2) + line([[5, 6], [95, 6]], 3.5, IRON2) + pulley([9, 13]) + pulley([91, 13]), mid: cable([9, 13], h) + cable([91, 13], r), front: line([add(h, -3, 3), add(h, 3, -3)], 3, IRON) + line([add(r, -3, -3), add(r, 3, 3)], 3, IRON) + fist(h) + fist(r) }); },

    /* ---- Körpergewicht ---- */
    pullup: t => { const s = mix(37, 25, t); return front({ sh: s, hip: s + 24, hand: [31, 12], foot: [45, s + 55], knee: [43, s + 40], behind: line([[8, 12], [92, 12]], 4, IRON) + line([[10, 12], [10, 94]], 4, IRON2) + line([[90, 12], [90, 94]], 4, IRON2) }) + floor(); },
    pushup: t => { const s = P([72, 78], [70, 65], t), f = [13, 86]; return floor() + side({ sh: s, hip: P(f, s, .575), foot: f, foot2: add(f, 3, -1), knee: P(f, s, .29), knee2: add(P(f, s, .29), 2, -1), ta: 75, hand: [73, 90], hand2: [78, 89], hr: 45 }); },
    dips: t => { const s = mix(34, 45, t); return floor() + front({ sh: s, hip: s + 24, hand: [28, 57], foot: [45, s + 48], behind: line([[28, 60], [28, 93]], 4, IRON2) + line([[72, 60], [72, 93]], 4, IRON2), mid: line([[20, 60], [35, 60]], 4.6, IRON) + line([[65, 60], [80, 60]], 4.6, IRON) }); },
    plank: t => { const s = [67, 72 + t], f = [12, 87], hip = add(P(f, s, .575), 0, 1 - t * 2); return rect(4, 91, 92, 4, SHIRT, 2) + side({ sh: s, hip, foot: f, foot2: add(f, 3, -1), knee: P(f, hip, .5), knee2: add(P(f, hip, .5), 2, -1), ta: 75, elbow: [68, 87], hand: [80, 88], elbow2: [72, 86], hand2: [84, 87], hr: 50 }); },
    crunch: t => { const s = P([28, 81], [34, 67], t), hip = [54, 82], hc = P([15, 79], [28, 54], t); return rect(4, 90, 92, 4, SHIRT, 2) + side({ sh: s, hip, head: hc, foot: [75, 86], foot2: [79, 85], hand: P([48, 73], [57, 62], t), hand2: P([51, 71], [61, 60], t), eb: -1, hr: mix(-85, -35, t) }); },
    legraise: t => { const hip = [45, 59], a = mix(88, 0, t), f = pol(hip, a, 33), k = pol(hip, a, 17); return floor() + line([[14, 8], [14, 94]], 4, IRON2) + side({ hip, sh: [44, 34], head: [47, 21], foot: f, foot2: add(f, 1, -2), knee: k, knee2: add(k, 1, -2), ta: a - 80, hand: [42, 9], hand2: [50, 9], elbow: [41, 22], elbow2: [50, 21], hr: 0, behind: line([[14, 9], [72, 9]], 4, IRON) }); },
    backext: t => { const hip = [46, 57], a = mix(48, -45, t), s = pol(hip, a, 25), c = pol(s, a + 95, 8); return floor() + side({ hip, sh: s, foot: [23, 81], foot2: [26, 82], knee: [34.5, 69], ta: 40, hand: c, elbow: pol(pol(hip, a, 14), a + 80, 9), hr: a + 70, behind: line([[20, 90], [70, 90]], 4, IRON2) + line([[30, 90], [58, 66]], 4, STEEL) + line([[58, 66], [62, 90]], 4, STEEL) + circ([19, 76], 4, PAD), mid: line([[46, 68], [57, 60]], 8, PAD) }); },

    /* ---- Cardio (Kreisbewegung) ---- */
    treadmill: t => { const s = (1 - Math.cos(t * 2 * Math.PI)) / 2, up = Math.sin(t * 2 * Math.PI); const A = [mix(61, 27, s), 82 - Math.max(0, -up) * 9 - s * 7], B = [mix(27, 61, s), 82 - Math.max(0, up) * 9 - (1 - s) * 7]; return line([[10, 93], [88, 90]], 6.5, IRON) + line([[14, 90], [74, 87.6]], 2, STEEL) + side({ hip: [43, 56], sh: [48, 32], foot: A, foot2: B, ta: mix(-8, 50, s), ta2: mix(50, -8, s), elbow: P([38, 42], [54, 44], s), hand: P([46, 51], [63, 36], s), elbow2: P([55, 43], [42, 42], s), hand2: P([65, 36], [50, 51], s), hr: 5, behind: line([[84, 90], [78, 42]], 4.6, IRON2) + line([[68, 48], [79, 46]], 3.6, IRON) + line([[74, 39], [83, 45]], 6, IRON) }); },
    bike: t => { const c = [47, 78], a = t * 360 - 30, A = pol(c, a, 8), B = pol(c, a + 180, 8); return floor() + side({ hip: [34, 50], sh: [49, 30], foot: add(A, -2, -3), foot2: add(B, -2, -3), hand: [69, 45], hand2: [72, 44], hr: 14, behind: line([[20, 92], [84, 92]], 4.5, IRON2) + circ([70, 76], 14, IRON) + circ([70, 76], 9.5, IRON2) + circ([70, 76], 2.5, STEEL) + line([[34, 60], [38, 91]], 4.5, STEEL) + line([[70, 76], [66, 46]], 4.5, STEEL) + line([[64, 47], [75, 45]], 4, IRON) + line([[38, 76], [70, 76]], 4, STEEL) + line([c, B], 3, STEEL) + line([[25, 57], [41, 57]], 6, PAD), mid: circ(c, 4.5, IRON) + line([c, A], 3, STEEL) }); },
    rower: t => { const s = (1 - Math.cos(t * 2 * Math.PI)) / 2, hip = P([50, 75], [32, 75], s), h = P([75, 60], [38, 58], s); return floor() + side({ hip, sh: P([58, 52], [25, 51], s), foot: [68, 78], foot2: [70, 77], ta: -60, hand: h, hr: mix(15, -8, s), behind: line([[8, 85], [84, 85]], 4, STEEL) + line([[12, 85], [12, 93]], 4, IRON2) + line([[74, 85], [74, 93]], 4, IRON2) + circ([85, 70], 12.5, IRON) + circ([85, 70], 8, IRON2) + circ([85, 70], 2.4, STEEL) + cable(h, [82, 62]) + rect(hip[0] - 9, 80, 18, 5, PAD, 2.5) + line([[69, 70], [75, 85]], 4, IRON), front: line([add(h, 2, -5), add(h, 2, 5)], 3, IRON) + fist(h) }); },
    elliptical: t => { const s = (1 - Math.cos(t * 2 * Math.PI)) / 2, u = Math.sin(t * 2 * Math.PI) * 4, A = [mix(60, 34, s), 82 + u], B = [mix(34, 60, s), 82 - u], h = [mix(58, 68, s), 41], g = [mix(68, 58, s), 41]; const pole = (p, c) => line([add(p, 0, -5), [p[0] + 2, 52], [76, 66]], 3.6, c); return floor() + side({ hip: [44, 55], sh: [46, 30], foot: A, foot2: B, hand: h, hand2: g, behind: line([[10, 92], [90, 92]], 4.5, IRON2) + circ([18, 78], 12, IRON) + circ([18, 78], 7.5, IRON2) + line([[78, 92], [76, 34]], 4.5, IRON2) + rect(71, 28, 12, 8, IRON, 2) + pole(g, STEEL) + line([[18, 78], add(B, 4, 5), [77, 72]], 3.4, STEEL), front: line([[18, 78], add(A, 2, 5), [77, 72]], 3.4, STEEL) + line([add(A, -4, 4.4), add(A, 9, 4.4)], 4, IRON) + pole(h, IRON) + fist(h) }); },
    rope: t => { const c = Math.cos(t * 2 * Math.PI), y = -Math.max(0, c) * 7, h = [27, 60 + y], r = [73, 60 + y], k = 62 + c * 62; const rope = `<path d="M${n(h[0] - 3)} ${n(h[1])}C${c > 0 ? 8 : 4} ${n(k)} ${c > 0 ? 92 : 96} ${n(k)} ${n(r[0] + 3)} ${n(r[1])}" fill="none" stroke="${SHOE}" stroke-width="2.4" stroke-linecap="round"/>`; return floor(98) + (c <= 0 ? rope : '') + front({ sh: 38 + y, hip: 61 + y, hand: h, elbow: [33, 51 + y], foot: [44, 90 + y], knee: [42.5, 76 + y], front: line([add(h, -5, 0), add(h, 2, 0)], 3.6, IRON) + line([add(r, 5, 0), add(r, -2, 0)], 3.6, IRON) + fist(h) + fist(r) + (c > 0 ? rope : '') }); },
    stairs: t => { const s = (1 - Math.cos(t * 2 * Math.PI)) / 2, A = P([59, 69], [42, 82], s), B = P([42, 82], [59, 69], s); return side({ hip: [42, 50], sh: [47, 26], foot: A, foot2: B, hand: [67, 42], hand2: [70, 41], hr: 5, behind: `<path d="M20 95V86H50V73H67V60H84V95Z" fill="${IRON2}" stroke="${IRON}" stroke-width="3" stroke-linejoin="round"/>` + line([[84, 62], [82, 26]], 4.4, IRON) + line([[56, 49], [83, 36]], 4, STEEL) + rect(75, 20, 13, 9, IRON, 2) }) + floor(96); }
  };

  // [Bild-Ausschnitt x, y, Größe], bester Moment für das Standbild
  const VIEW = {
    bench: [4, 17, 84], incline: [4, 8, 92], benchDB: [4, 17, 84], inclineDB: [4, 8, 92], skull: [4, 17, 84], hipthrust: [6, 17, 82], deadlift: [6, 8, 92], row: [6, 12, 88], rowDB: [6, 16, 82],
    pushup: [3, 12, 98], plank: [0, 14, 96], crunch: [0, 14, 96], legcurl: [6, 14, 88], cablerow: [8, 12, 88], legpress: [0, 10, 96], rower: [0, 14, 98], stairs: [2, 0, 98], rope: [0, 2, 100], pullup: [0, -2, 100]
  };
  const STILL = { bench: .85, incline: .85, benchDB: .85, inclineDB: .9, squat: .85, deadlift: .2, ohp: .9, ohpDB: .85, lateral: 1, curlDB: .72, curl: .65, row: .7, rowDB: .7, lunge: 1, skull: .3, hipthrust: 1, latpull: .35, cablerow: .8, legpress: .45, legext: .85, legcurl: .7, butterfly: .3, chestpress: .8, triceps: .85, facepull: 1, calf: 1, crossover: .45, pullup: .5, pushup: .75, dips: .5, plank: 0, crunch: 1, legraise: .95, backext: .9, treadmill: 0, bike: .1, rower: .42, elliptical: .02, rope: 0, stairs: 0 };
  const LOOP = new Set(['treadmill', 'bike', 'rower', 'elliptical', 'rope', 'stairs']);

  const inner = (id, t) => (F[id] || F.curlDB)(t);
  window.FIG = {
    ids: Object.keys(F), loop: id => LOOP.has(id), still: id => STILL[id] ?? .5, inner,
    svg(id, t) {
      const v = VIEW[id] || [0, 0, 100];
      return `<svg class="fig" viewBox="${v[0]} ${v[1]} ${v[2]} ${v[2]}" aria-hidden="true">${inner(id, t ?? STILL[id] ?? .5)}</svg>`;
    }
  };
})();
