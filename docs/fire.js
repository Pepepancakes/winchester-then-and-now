// ---- who fires, and at whom ----
// One rule for the flat map (what is heard), the 3D view (smoke, flashes, volleys, shot, the fallen) and build/firecheck.js (the check).
// A unit fires only at a real target. To fire as a line or a battery it must be halted and in order: not on the march, not in column, not limbered, not broken.
// The target is an enemy unit that is
//   within reach of its arm, measured between the nearest points of the two lines and not between their middles:
//     a line of foot 320 m (about 350 yards: rifle-muskets carried farther, but lines seldom opened fire beyond this),
//     cavalry with carbines 275 m (300 yards), a battery 2,000 m (rifled guns bombarded at that distance; smoothbores reached less, heavy rifles more),
//     the skirmishers of a line of foot 500 m from that line (they go some 100 m out in front and fire at longer range than a line does);
//   in front of it: within 50 degrees of square to its line, on either face (a line can face about). A battery turns its pieces to what it fires at, but only so far:
//     60 degrees from square to its line, measured to the point it lays on. Farther round, one piece would fire past the muzzle of the next, and the battery had to change front, which is a move;
//   not behind a friendly unit: the shortest line of fire must not cross one of its own side that is more than 60 m off
//     (closer than that the two stand in the same line). A battery fires over the heads of its own side except at canister reach;
//   not guns that have been taken: a battery left on the field (f: 'lost') is nobody's target any more;
//   in sight of the guns, for a battery: judged on the finer ground the 3D view draws (hills.png with hills1860.png, 20 m to the dot), from each gun's sight 1.4 m above the ground
//     to a man's head 1.6 m above it at the part of the enemy's line nearest that gun. Ground more than 2 m above that straight line hides it from that gun (the heights are good to
//     about that). If more than half the guns cannot see the nearest part, the battery looks at the ends, the middle and the quarters of the enemy's line and lays on the nearest of
//     those that at least half its guns see; if there is none, that enemy is no target. So a battery behind a crest, or looking at a line behind one, is silent, and a battery on a
//     crest fires over lower ground and over its own side to what it sees beyond. The 2020 laser survey of the ground agrees with these heights wherever the two were compared
//     (build/lidsight.js). Woods are not counted: where the ground is clear but trees stood between, the picture may still show fire that a gunner there could not have aimed.
//     Until the two height pictures are in (a moment after the page opens) the older rule below is used for batteries too.
//   in sight: no hill standing in the way. The heights come from elevation.png, about 55 m to the dot, and the units' places are good to some tens of metres,
//     so only a real hill counts: ground more than 4 m above the straight line between the two for muskets and carbines, more than 10 m for a battery,
//     which was sited to see over the swells in front of it and whose shell came down from above.
//   not hidden by buildings or deep woods (site/ground.js: every house, barn, shed and church as the 3D view places it, and the woods of the old maps): the line is taken in stretches of
//     about 10 m, and each stretch looks straight at the nearest part of the enemy's line. A stretch with a building on that line cannot see and does not fire; nor can one that would have to see
//     right through a belt of woods, in at one side and out at the other, more than 60 m deep. A line in the woods, or firing at one in the woods, is let alone: that is how fights in woods went, at short range,
//     and the edges of the woods and the places of the lines are not known to the few metres it would take to say more.
//     If fewer than half the stretches of a line can see the enemy, that enemy is no target for it at all: no volley from a line that mostly faces walls. Otherwise the line fires,
//     but only from the stretches that see (open, a 1 for each stretch that may fire, from the end of the line that lies toward cos, -sin of its angle to the other; null when all may).
//     A battery is judged as a whole, by what stands within 150 m of its muzzles (its shell goes over roofs farther off), or all the way to the target when that is within canister reach; woods do not stop its fire.
//     The buildings are the drawn ones: the farms and the back streets are placed from the maps of the day, not surveyed house by house, so this says what the picture shows, not what a man there saw.
// Of the enemies that pass, the nearest is the target the men face and the guns point at; the others on the same face are fired on as well
// (a long line fires at whatever is before each part of it), and only those units take losses from it.
// Skirmish fire, thin and causing few losses, is all there is in two cases: a halted line of foot whose nearest proper target is beyond line range but within
// skirmish reach; and a line on the move in good order (not in column, not broken) with a proper target within skirmish reach (foot) or carbine reach (cavalry),
// which keeps skirmishers firing toward it: ahead of it as it advances, behind as it falls back. Cavalry riding at the enemy does not fire: it charges with the sabre.
// The line itself fires only once it has halted. Columns, limbered guns and broken units never fire.
// Slow motion (life.js, move.js): there a line marches in bounds and halts between them, and an attacking line halts before the last stretch, fires on the word and then charges.
// The rule is the same one, asked of the unit as it stands at that second: at the halt it is halted and in order and so may fire, if it has a proper target; as soon as it steps off it is on the move and may not.
// So a unit that at the ordinary speeds is shown moving evenly, with skirmishers only, can in slow motion be seen to fire from a halt in the course of the same move.
// These figures are our own choice of round numbers, not a record of any one fight.
window.Fire = (() => {
  const RANGE = {foot: 320, cav: 275, guns: 2000, skirm: 500, can: 330, arc: 50, same: 60, arcGuns: 60, rise: 4, riseGuns: 10, riseFine: 2, sight: 1.4, mark: 1.6, woods: 60, near: 150, share: .5};
  const COSG = Math.cos(RANGE.arcGuns * Math.PI / 180), COS = Math.cos(RANGE.arc * Math.PI / 180), RAD = Math.PI / 180, X = lng => (lng + 78.16) * 86291.37, Z = lat => (39.18 - lat) * 111132;
  let height = null, gen = 0, fine = null;
  const ends = u => { const c = Math.cos(u.a) * u.len / 2, s = -Math.sin(u.a) * u.len / 2; return [u.x - c, u.z - s, u.x + c, u.z + s]; };
  // nearest points of two line segments: [distance, px, pz (on a), qx, qz (on b)]. Where two lines run side by side the middle of the stretch
  // on which they face each other is given rather than an end, so that the line of fire drawn between them is a fair one.
  function near(a, b) {
    const A = a.e ||= ends(a), B = b.e ||= ends(b), x = cross(A, B); if (x) return [0, x[0], x[1], x[0], x[1]]; let best = null;
    const foot = (px, pz, S) => { const ux = S[2] - S[0], uz = S[3] - S[1], l = ux * ux + uz * uz, t = l ? Math.max(0, Math.min(1, ((px - S[0]) * ux + (pz - S[1]) * uz) / l)) : 0; return [S[0] + ux * t, S[1] + uz * t]; };
    const tryA = (px, pz) => { const q = foot(px, pz, B), d = Math.hypot(px - q[0], pz - q[1]); if (!best || d < best[0]) best = [d, px, pz, q[0], q[1]]; }, tryB = (qx, qz) => { const p = foot(qx, qz, A), d = Math.hypot(qx - p[0], qz - p[1]); if (!best || d < best[0]) best = [d, p[0], p[1], qx, qz]; };
    tryA(A[0], A[1]); tryA(A[2], A[3]); tryB(B[0], B[1]); tryB(B[2], B[3]);
    const ux = A[2] - A[0], uz = A[3] - A[1], l = Math.hypot(ux, uz); if (l > 1) { const t0 = ((B[0] - A[0]) * ux + (B[1] - A[1]) * uz) / l, t1 = ((B[2] - A[0]) * ux + (B[3] - A[1]) * uz) / l, lo = Math.max(0, Math.min(t0, t1)), hi = Math.min(l, Math.max(t0, t1));
      if (hi > lo) { const m = (lo + hi) / 2, px = A[0] + ux / l * m, pz = A[1] + uz / l * m, q = foot(px, pz, B), d = Math.hypot(px - q[0], pz - q[1]); if (d < best[0] + 25) best = [Math.min(d, best[0]), px, pz, q[0], q[1]]; } }
    return best;
  }
  function cross(A, B) { const d = (A[2] - A[0]) * (B[3] - B[1]) - (A[3] - A[1]) * (B[2] - B[0]); if (Math.abs(d) < 1e-9) return null; const t = ((B[0] - A[0]) * (B[3] - B[1]) - (B[1] - A[1]) * (B[2] - B[0])) / d, s = ((B[0] - A[0]) * (A[3] - A[1]) - (B[1] - A[1]) * (A[2] - A[0])) / d; return t >= 0 && t <= 1 && s >= 0 && s <= 1 ? [A[0] + (A[2] - A[0]) * t, A[1] + (A[3] - A[1]) * t] : null; }
  // the friendly unit, if any, that the line of fire from (px, pz) to (qx, qz) passes through
  function masked(u, list, px, pz, qx, qz) {
    for (const w of list) { if (w === u || w.side !== u.side || w.rout > .5) continue; const x = cross([px, pz, qx, qz], w.e ||= ends(w)); if (x && Math.hypot(x[0] - px, x[1] - pz) > RANGE.same && Math.hypot(x[0] - qx, x[1] - qz) > 5) return w.id; }
    return null;
  }
  // false when the ground between stands above the straight line from one to the other
  function sees(px, pz, qx, qz, rise = RANGE.rise) {
    if (!height) return true; const d = Math.hypot(qx - px, qz - pz), n = Math.max(2, Math.ceil(d / 40)), h0 = height(px, pz) + 1.6, h1 = height(qx, qz) + 1.6; if (!(h0 === h0 && h1 === h1)) return true;
    for (let i = 1; i < n; i++) { const t = i / n; if (height(px + (qx - px) * t, pz + (qz - pz) * t) > h0 + (h1 - h0) * t + rise) return false; }
    return true;
  }
  // ---- a battery's view of its target ----
  // The finer ground: the heights the 3D view draws (hills.png with the earthworks and cuts of hills1860.png, 20 m to the dot), read the way site/land.js reads them.
  // The page loads the two pictures here; build/sim.js hands the same heights over (build/terrain.js). Until they are in, a battery is judged by the coarser rule above.
  const NEARBOX = {n: 39.295, s: 39.065, w: -78.30, e: -78.02};
  function grid(a, c) { const w = a.w, h = a.h, v = new Float32Array(w * h); for (let i = 0; i < w * h; i++) v[i] = (a.d[i * 4] * 256 + a.d[i * 4 + 1]) / 10 - 100 + (c ? (c.d[i * 4] * 256 + c.d[i * 4 + 1]) / 10 - 100 : 0);
    const x0 = X(NEARBOX.w), x1 = X(NEARBOX.e), z0 = Z(NEARBOX.n), z1 = Z(NEARBOX.s), dx = (x1 - x0) / w, dz = (z1 - z0) / h, at = (i, j) => v[(j < 0 ? 0 : j >= h ? h - 1 : j) * w + (i < 0 ? 0 : i >= w ? w - 1 : i)];
    return (x, z) => { const p = (x - x0) / dx - .5, q = (z - z0) / dz - .5, i = Math.floor(p), j = Math.floor(q), e = p - i, f = q - j; return (at(i, j) * (1 - e) + at(i + 1, j) * e) * (1 - f) + (at(i, j + 1) * (1 - e) + at(i + 1, j + 1) * e) * f; }; }
  if (typeof Image !== 'undefined' && typeof document !== 'undefined') { const rd = src => new Promise((y, n) => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0); y({w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data}); }; im.onerror = n; im.src = src; });
    Promise.all([rd('hills.png'), rd('hills1860.png').catch(() => null)]).then(([a, c]) => { if (!fine) { fine = grid(a, c && c.w === a.w && c.h === a.h ? c : null); gen++; gunKept.clear(); } }).catch(() => {}); }
  // The guns of a battery as site/land.js places them: in one row at equal intervals along the recorded line.
  function pieces(u) { const n = Math.max(2, Math.min(u.guns || 2, Math.floor(u.len / 4.4) + 1)), pitch = Math.max(u.len, 4.4 * (n - 1)) / Math.max(1, n - 1), ax = Math.cos(u.a), az = -Math.sin(u.a), o = []; for (let i = 0; i < n; i++) { const w = (i - (n - 1) / 2) * pitch; o.push(u.x + ax * w, u.z + az * w); } return o; }
  // How far the ground stands above the straight line from a gun's sight (1.4 m above the ground at p) to a man's head (1.6 m above it at q), looked at every 10 m and leaving out
  // the first and last 15 m; stops as soon as it is more than `rise`. 0 when the line is clear.
  function over(px, pz, qx, qz, rise, all) { const d = Math.hypot(qx - px, qz - pz); if (d < 40) return 0; const h0 = fine(px, pz) + RANGE.sight, h1 = fine(qx, qz) + RANGE.mark; let worst = 0;
    for (let t = 15; t < d - 15; t += 10) { const k = t / d, o = fine(px + (qx - px) * k, pz + (qz - pz) * k) - (h0 + (h1 - h0) * k); if (o > worst) { worst = o; if (o > rise && !all) return o; } } return worst > rise ? worst : 0; }
  // A battery's view of the enemy e: [guns that cannot see it, guns, the most the ground stands above a line of sight, x, z of the point it lays its guns on or null].
  // Each gun looks first at the part of e's line nearest to it. If more than half the guns cannot see that, the battery looks at the two ends, the middle and the quarters of e's
  // line, nearest first, and lays on the first of them that at least half its guns see: a long line shows over a swell in one place and not in another.
  // A gun whose ground falls away in front sees over the swells beyond; one behind a crest, or looking at a line behind one, does not. Kept while neither has moved.
  const gunKept = new Map();
  function gunView(u, e, all) { const key = u.id + '>' + e.id, m = !all && gunKept.get(key); if (m && m[0] === u.x && m[1] === u.z && m[2] === u.a && m[3] === u.len && m[4] === e.x && m[5] === e.z && m[6] === e.a && m[7] === e.len) return m[8];
    const g = pieces(u), B = e.e ||= ends(e), ux = B[2] - B[0], uz = B[3] - B[1], l2 = ux * ux + uz * uz; let n = 0, worst = 0, r;
    for (let i = 0; i < g.length; i += 2) { const t = l2 ? Math.max(0, Math.min(1, ((g[i] - B[0]) * ux + (g[i + 1] - B[1]) * uz) / l2)) : 0, o = over(g[i], g[i + 1], B[0] + ux * t, B[1] + uz * t, RANGE.riseFine, all); if (o) { n++; if (o > worst) worst = o; } }
    r = [n, g.length / 2, worst, null, null];
    if (n * 2 > g.length / 2 && l2 > 900) { const c = [0, .25, .5, .75, 1].map(f => [B[0] + ux * f, B[1] + uz * f]).sort((p, q) => Math.hypot(p[0] - u.x, p[1] - u.z) - Math.hypot(q[0] - u.x, q[1] - u.z));
      for (const [qx, qz] of c) { let k = 0, w = 0; for (let i = 0; i < g.length && k * 2 <= g.length / 2; i += 2) { const o = over(g[i], g[i + 1], qx, qz, RANGE.riseFine, false); if (o) { k++; if (o > w) w = o; } } if (k * 2 <= g.length / 2) { r = [k, g.length / 2, w, qx, qz]; break; } } }
    if (!all && u.id != null && e.id != null) { if (gunKept.size > 4000) gunKept.clear(); gunKept.set(key, [u.x, u.z, u.a, u.len, e.x, e.z, e.a, e.len, r]); } return r; }
  // false when the battery cannot see e (or the part of e it can see is out of reach: then o.ok is set to 1); where it lays on another part of e's line than the nearest, o is aimed there
  function gunLay(u, e, c, o, R) { const v = gunView(u, e); if (v[0] * 2 > v[1]) return false; if (v[3] != null) { o.qx = v[3]; o.qz = v[4]; o.d = Math.hypot(v[3] - c[1], v[4] - c[2]); if (o.d > R) { o.ok = 1; return false; } } return true; }
  // a battery's arc: true when the point it lays on is more than 60 degrees from square to its line; sets the face of the line that point is on
  function offArc(o, nx, nz) { const t = ((o.qx - o.px) * nx + (o.qz - o.pz) * nz) / o.d; o.sg = t < 0 ? -1 : 1; return Math.abs(t) < COSG; }
  // ---- buildings and woods ----
  // The buildings in squares of 24 m, each listed in every square within 12 m of it, so that a look every 12 m along a line of sight meets every building on it. The woods as one bit for each 12 m square.
  let gr;
  function ground() {
    if (gr !== undefined) return gr; const g = typeof window !== 'undefined' && window.GROUND; if (!g) return gr = null; const m = new Map(), b = g.b || [];
    for (let i = 0; i < b.length; i += 5) { const w = b[i + 3] / 2, d = b[i + 4] / 2; if (Math.max(w, d) < 1.5) continue; /* a pump or a lamp post hides nothing */ const a = b[i + 2] * RAD, c = Math.cos(a), sn = Math.sin(a), o = {x: b[i], z: b[i + 1], c, s: sn, w, d}, rx = Math.abs(c) * w + Math.abs(sn) * d + 12, rz = Math.abs(sn) * w + Math.abs(c) * d + 12;
      for (let u = Math.floor((o.x - rx) / 24); u <= Math.floor((o.x + rx) / 24); u++) for (let v = Math.floor((o.z - rz) / 24); v <= Math.floor((o.z + rz) / 24); v++) { const k = u * 100003 + v, l = m.get(k); l ? l.push(o) : m.set(k, [o]); } }
    let wood = null; if (g.w && g.w.length) { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const p of g.w) for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
      const nx = Math.ceil((x1 - x0) / 12) + 1, nz = Math.ceil((z1 - z0) / 12) + 1, W = new Uint8Array(nx * nz), xs = [];
      for (const p of g.w) { let a = 1e9, b_ = -1e9; for (let i = 1; i < p.length; i += 2) { a = Math.min(a, p[i]); b_ = Math.max(b_, p[i]); } for (let j = Math.max(0, Math.floor((a - z0) / 12)); j <= Math.min(nz - 1, Math.floor((b_ - z0) / 12)); j++) { const z = z0 + (j + .5) * 12; xs.length = 0; for (let i = 0, k = p.length - 2; i < p.length; k = i, i += 2) { const c = p[i], d = p[i + 1], e = p[k], f = p[k + 1]; if (d > z !== f > z) xs.push(c + (e - c) * (z - d) / (f - d)); } xs.sort((q, r) => q - r); for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - x0) / 12 - .5)); c <= Math.min(nx - 1, Math.floor((xs[i + 1] - x0) / 12 - .5)); c++) W[j * nx + c] = 1; } }
      wood = (x, z) => { const i = Math.floor((x - x0) / 12), j = Math.floor((z - z0) / 12); return i >= 0 && j >= 0 && i < nx && j < nz && W[j * nx + i] === 1; }; }
    return gr = {m, wood};
  }
  // Does the straight line from p to q meet a building? Only its first `far` metres are looked at if far is given. woods: metres of woods on the line that hide as well (0: woods are not counted).
  function wall(px, pz, qx, qz, far, woods) {
    const G = ground(); if (!G) return false; let dx = qx - px, dz = qz - pz, d = Math.hypot(dx, dz); if (d < 1) return false; if (far && far < d) { dx *= far / d; dz *= far / d; qx = px + dx; qz = pz + dz; d = far; }
    const n = Math.max(1, Math.ceil(d / 12)); let last = null, trees = 0;
    for (let i = 0; i <= n; i++) { const x = px + dx * i / n, z = pz + dz * i / n, l = G.m.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)); if (woods && G.wood && G.wood(x, z) && (trees += d / n) > woods) return true; if (!l || l === last) continue; last = l;
      for (let k = 0; k < l.length; k++) { const b = l[k], u0 = (px - b.x) * b.c + (pz - b.z) * b.s, v0 = -(px - b.x) * b.s + (pz - b.z) * b.c, du = dx * b.c + dz * b.s, dv = -dx * b.s + dz * b.c; let t0 = 0, t1 = 1;
        if (Math.abs(du) < 1e-9) { if (Math.abs(u0) > b.w) continue; } else { let a = (-b.w - u0) / du, c = (b.w - u0) / du; if (a > c) { const e = a; a = c; c = e; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        if (Math.abs(dv) < 1e-9) { if (Math.abs(v0) > b.d) continue; } else { let a = (-b.d - v0) / dv, c = (b.d - v0) / dv; if (a > c) { const e = a; a = c; c = e; } if (a > t0) t0 = a; if (c < t1) t1 = c; if (t0 > t1) continue; }
        return true; } }
    return false;
  }
  // What of the enemy e the unit u can see past the buildings and woods: [the share of its stretches that see, open (null if all do)]. c: near(u, e).
  const ALL = [1, null];
  // The answer for two units that stand as they stood when it was last asked is kept: most of a battle most units are halted, and the sum below is the dear part of the rule.
  const kept = new Map(); let keptFor = null;
  function view(u, e, c) {
    const G = ground(); if (!G || c[0] < 25) return ALL; if (keptFor !== G) { kept.clear(); keptFor = G; }
    const key = u.id + '>' + e.id, m = kept.get(key); if (m && m[0] === u.x && m[1] === u.z && m[2] === u.a && m[3] === u.len && m[4] === e.x && m[5] === e.z && m[6] === e.a && m[7] === e.len && m[8] === u.kind) return m[9];
    const r = view0(G, u, e, c); if (u.id != null && e.id != null) { if (kept.size > 4000) kept.clear(); kept.set(key, [u.x, u.z, u.a, u.len, e.x, e.z, e.a, e.len, u.kind, r]); } return r;
  }
  function view0(G, u, e, c) {
    const A = u.e ||= ends(u), B = e.e ||= ends(e);
    if (u.kind === 2) { const n = Math.max(1, Math.min(8, Math.round(u.len / 15))), l = c[0], tx = -(c[4] - c[2]) / l, tz = (c[3] - c[1]) / l, far = l < RANGE.can ? 0 : RANGE.near; let see = 0; for (let k = 0; k < n; k++) { const w = ((k + .5) / n - .5) * u.len; if (!wall(u.x + tx * w, u.z + tz * w, c[3] + tx * w, c[4] + tz * w, far, 0)) see++; } return see === n ? ALL : [see / n, null]; }
    const n = Math.max(1, Math.min(32, Math.round(u.len / 10))), ux = B[2] - B[0], uz = B[3] - B[1], l2 = ux * ux + uz * uz; let see = 0, open = null;
    for (let k = 0; k < n; k++) { const f = (k + .5) / n, mx = A[0] + (A[2] - A[0]) * f, mz = A[1] + (A[3] - A[1]) * f, t = l2 ? Math.max(0, Math.min(1, ((mx - B[0]) * ux + (mz - B[1]) * uz) / l2)) : 0;
      const tx = B[0] + ux * t, tz = B[1] + uz * t; if (wall(mx, mz, tx, tz, 0, G.wood && !G.wood(mx, mz) && !G.wood(tx, tz) ? RANGE.woods : 0)) { if (!open) { open = new Uint8Array(n); open.fill(1, 0, k); } } else { see++; if (open) open[k] = 1; } }
    return open ? [see / n, open] : ALL;
  }
  const able = u => !u.moving && !u.limber && !(u.rout > .5) && !(u.form > .5);
  // on the move but in line and in order: may keep skirmishers firing. onto: it is advancing on that enemy (cavalry then charges and does not fire).
  const roving = u => u.moving && u.kind !== 2 && !(u.rout > .3) && !(u.form > .3), onto = (u, o) => ((u.hx || 0) * (o.qx - o.px) + (u.hz || 0) * (o.qz - o.pz)) / (o.d || 1) > .3;
  const reach = u => u.kind === 2 ? RANGE.guns : u.kind === 1 ? RANGE.cav : RANGE.foot;
  // What u could fire at within the distance R: every enemy with why it passes or fails. ok: 0 passes, 1 out of reach, 2 not in front, 3 behind a friend, 4 out of sight (a hill), 5 out of sight (buildings or woods hide it from more than half the line). see: the share of the line that sees it; open: which stretches do.
  function look(u, list, R) {
    const out = [], nx = Math.sin(u.a), nz = Math.cos(u.a);
    for (const e of list) { if (e.side === u.side || e.lost) continue; const c = near(u, e), d = c[0], dx = c[3] - c[1], dz = c[4] - c[2], dot = (dx * nx + dz * nz) / (d || 1), o = {id: e.id, d, sg: dot < 0 ? -1 : 1, px: c[1], pz: c[2], qx: c[3], qz: c[4], ok: 0, by: null, see: 1, open: null};
      if (d > R) o.ok = 1; else if (u.kind !== 2 && d > 25 && Math.abs(dot) < COS) o.ok = 2; else if ((u.kind !== 2 || d < RANGE.can) && (o.by = masked(u, list, c[1], c[2], c[3], c[4]))) o.ok = 3; else if (d > 25 && !(u.kind === 2 && fine ? gunLay(u, e, c, o, R) : sees(c[1], c[2], c[3], c[4], u.kind === 2 ? RANGE.riseGuns : RANGE.rise))) o.ok = o.ok || 4; else if (u.kind === 2 && o.d > 25 && offArc(o, nx, nz)) o.ok = 2; else if (d <= R) { const v = view(u, e, u.kind === 2 && (o.qx !== c[3] || o.qz !== c[4]) ? [o.d, o.px, o.pz, o.qx, o.qz] : c); o.see = v[0]; o.open = v[1]; if (v[0] < RANGE.share) o.ok = 5; }
      out.push(o); }
    return out.sort((a, b) => a.d - b.d);
  }
  // list: [{id, side, kind (0 foot, 1 cavalry, 2 guns), x, z, a (the line's angle in radians), len, moving, limber, rout, form, skirm, hx, hz (its heading when moving)}]
  // Gives for every unit: fire (the line or battery fires), sk (only skirmishers fire), tg (the unit it faces and aims at), d (metres to it),
  // open (null: the whole line may fire; else a 1 for each stretch of it that sees the target, see above), see (the share that does), on (every unit its fire falls on), sg (which face of the line is its front: 1 the side sin, cos of its angle points to), ax, az (the way the men aim), and the nearest points (px, pz, qx, qz).
  function solve(list) {
    const out = {}; for (const u of list) u.e = null;
    for (const u of list) { const r = out[u.id] = {fire: false, sk: false, tg: null, d: 0, on: [], sg: 0, ax: 0, az: 0, px: u.x, pz: u.z, qx: 0, qz: 0, open: null, see: 1}; if (!(able(u) || roving(u))) continue;
      let hit = look(u, list, u.moving && !u.kind ? RANGE.skirm : reach(u)).filter(o => !o.ok);
      if (u.moving) { if (u.kind === 1) hit = hit.filter(o => !onto(u, o)); r.sk = hit.length > 0; }
      else if (!hit.length && !u.kind) { hit = look(u, list, RANGE.skirm).filter(o => !o.ok); r.sk = hit.length > 0; } else r.fire = hit.length > 0;
      if (!hit.length) continue; const t = hit[0]; r.tg = t.id; r.d = t.d; r.sg = t.sg; r.open = t.open; r.see = t.see; r.on = hit.filter(o => o.sg === t.sg || u.kind === 2).map(o => o.id); if (u.kind === 2) r.on = [t.id];
      r.px = t.px; r.pz = t.pz; r.qx = t.qx; r.qz = t.qz; const l = t.d || 1; r.ax = (t.qx - t.px) / l; r.az = (t.qz - t.pz) / l; if (t.d < 1) { r.ax = Math.sin(u.a) * t.sg; r.az = Math.cos(u.a) * t.sg; } }
    return out;
  }
  // The list for solve from what the page keeps: now[id] = [lat, lng, angle, length], st[id] = the movement engine's state, units = the battle's unit table.
  const from = (now, st, units) => Object.keys(now).map(id => { const p = now[id], s = st?.[id] || {}, U = units[id]; return {id, side: U[0], kind: U[2] || 0, guns: U[2] === 2 ? U[3] || 0 : 0, x: X(p[1]), z: Z(p[0]), a: p[2] * RAD, len: p[3], moving: !!s.moving, limber: !!s.limber || !!s.lost, lost: !!s.lost, rout: s.rout || 0, form: s.form || 0, skirm: s.skirm || 0, hx: s.moving ? s.hx : 0, hz: s.moving ? s.hz : 0}; });
  return {RANGE, solve, look, near, masked, sees, wall, view, opens: (r, f) => !r.open || r.open[Math.max(0, Math.min(r.open.length - 1, Math.floor(f * r.open.length)))] === 1, set ground(g) { gr = undefined; if (typeof window !== 'undefined') window.GROUND = g; gen++; }, able, roving, onto, reach, from, set height(f) { height = f; gen++; }, get height() { return height; }, set fine(f) { fine = f; gunKept.clear(); gen++; }, get fine() { return fine; }, gunView, pieces, get gen() { return gen; }};
})();
