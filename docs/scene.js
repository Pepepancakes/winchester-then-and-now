// The acted scenes of the stories in the 3D view: single people and bodies of men who do what the story tells, at life speed, while it is told.
// A scene (scenes-*.js) is a list of tracks over its own clock, in seconds: who is where, doing what, from when. The same moment of a scene always looks the same, whoever's account of it is being read,
// so the view can go from one person to another in the middle of it. The clock runs at the speed of life and waits at each cue until the reading gets there (tour.js tells how far the reading is).
// What the sources say happened is in each scene's notes; faces, exact spots, gestures and how many stood where are ours.
window.Scenes = K => {
const {T, scene, cam, X, Z, H, Y, RAD, clamp, mix, sm01, short, hash, HT, UPV, EX, plain, place1, cloud, heard, bunting, poleG, poleM, squareG, wideG, figure, cloth, tagEl, COL, calm, FALLT} = K;
const DEF = window.SCENES || {}, q0 = new T.Quaternion(), q1 = new T.Quaternion(), vx = new T.Vector3(1, 0, 0);
// The ground a figure stands on: the terrain, or the road over a bridge, which is no part of it. rise: [{x, z, a: which way the road runs, top, near: half the span, far: where the ramps end, wide}]
const G = (x, z) => { let y = Y(x, z); if (S && S.rise) for (const r of S.rise) { const c = Math.cos(r.a * RAD), n = Math.sin(r.a * RAD), dx = x - r.x, dz = z - r.z, l = Math.abs(dx * c + dz * n), w = Math.abs(dz * c - dx * n); if (w < r.wide && l < r.far) y = Math.max(y, Y(r.x, r.z) + r.top * (1 - Math.max(0, l - r.near) / (r.far - r.near))); } return y; };
let S = null, cue = null, key = null, t = 0, clock = 0, was = 0, hand = true, arrive = 0, drawing = false, tags = [], force = null;

// what a man can be doing: [pose number in land.js, how its moment runs: 'go' by the ground covered (metres to a stride), 'once' (seconds it lasts), 'loop' (seconds to a round), 'fire']
const ACT = {stand: [0], march: [57, 'go', 1.42], run: [58, 'go', 1.68], charge: [4, 'go', 1.68], low: [51, 'go', 1.68], hurt: [14, 'go', .95], crawl: [31, 'go', .8], bolt: [64, 'go', 1.68], walk: [59, 'go', 1.42], carrywalk: [8, 'go', 1.42], offwalk: [45, 'go', 1.42], yieldwalk: [39, 'go', 1.42],
  easy: [60, 'loop', 5], urge: [61, 'loop', 2.6], plead: [62, 'loop', 4], hold: [63, 'loop', 4], give: [65, 'loop', 4], ride: [66, 'loop', 6], fire: [2, 'fire'], kneelfire: [3, 'fire'], prone: [11, 'fire'], duck: [13], carry: [9], officer: [54], point: [44, 'loop', 3], guard: [33, 'loop', 3], tend: [49, 'loop', 4], lain: [50, 'loop', 5], dead: [67, 'still', 0], kneel: [48], stretcher: [46], bear: [46, 'loop', 4], bearwalk: [47, 'go', 1.42], yield: [38, 'loop', 4], sit: [30, 'loop', 5],
  situp: [29, 'once', 1.6], getup: [53, 'once', 2.6], drum: [55, 'loop', 1.4], drumwalk: [56, 'go', 1.42], fall0: [20, 'once'], fall1: [21, 'once'], fall2: [22, 'once'], fall3: [23, 'once'], sink: [24, 'once'], spin: [25, 'once'], knees: [26, 'once']};
const RIDE = {stand: [0, 'loop', 9], walk: [1, 'go', 1.448], trot: [16, 'go', 2.5], gallop: [10, 'go', 4.2], urge: [13, 'loop', 2.4], slump: [14, 'loop', 3], empty: [15, 'loop', 6], rear: [9, 'once', 1.7], lead: [1, 'go', 1.448], bolt: [7, 'go', 4.2]};
const SHOT = 20; // seconds between a man's shots, as in the battles

let waits = false; // the scene has run as far as the reading allows: whoever was walking stands until it goes on
// ---- tracks ---- [from when, [x, z] or null for the same place, what, facing as a compass bearing (null: the way he goes), {more}]
function ready(a, mounted) {
  let p = null, yaw = 0, D = 0; a.keys = a.track.map(([at, xz, act, face, more]) => { p = xz || p; return {at, x: p[0], z: p[1], act, face, ...more}; });
  a.keys.forEach((k, i) => { const n = a.keys[i + 1], dx = n ? n.x - k.x : 0, dz = n ? n.z - k.z : 0, d = Math.hypot(dx, dz); k.d = d; k.D = D; D += d; k.moves = d > .05; yaw = k.face != null ? k.face * RAD : k.moves ? Math.atan2(dx, -dz) : yaw; k.yaw = yaw; if (!(mounted ? RIDE : ACT)[k.act]) console.warn('scene: unknown act', k.act); });
  return a;
}
const R = {};
function on(a, at, o = R) {
  const k = a.keys; let i = 0; while (i < k.length - 1 && k[i + 1].at <= at) i++; const c = k[i], n = k[i + 1], f = n && c.moves ? clamp((at - c.at) / (n.at - c.at), 0, 1) : 0; if (n && c.moves) { o.x = c.x + (n.x - c.x) * f; o.z = c.z + (n.z - c.z) * f; } else { o.x = c.x; o.z = c.z; }
  const pr = k[i - 1]; o.yaw = pr ? pr.yaw + short(c.yaw - pr.yaw) * sm01(0, c.turn || .6, at - c.at) : c.yaw; o.k = c; o.i = i; o.age = at - c.at; o.go = c.d * f + c.D; o.sp = c.moves && f < 1 && !waits && at >= k[0].at ? c.d / (n.at - c.at) : 0; o.left = n ? n.at - at : 99; o.f = f; return o;
}
function phase(A, o, seed, tall) { const [, how, n] = A; if (how === 'go') { const v = o.go / (n * tall) + seed; return v - Math.floor(v); } if (how === 'loop') { const v = clock / n + seed; return v - Math.floor(v); } if (how === 'once') return clamp(o.age / (n || FALLT[A[0] - 20] || 1), 0, 1); if (how === 'still') return n; return 0; }
// A man loading and firing: his moment in the twenty seconds from one shot to the next. At a shot, a jet of smoke at his muzzle.
function shooting(x, y, z, yaw, at, since, seed, s, low) {
  const v = at / SHOT + seed * 5.3, n = Math.floor(v), age = (v - n) * SHOT, sx = Math.sin(yaw), sz = -Math.cos(yaw);
  for (const a of [age, age + SHOT]) if (a < 5 && a < since) { const m = 1.35 * s; cloud(x + sx * m, y + (low ? .95 : 1.42) * s, z + sz * m, s * .9, a, 4.2 + 2 * seed, sx * 2.4, sz * 2.4, true, a < .3); }
  if (age < was && age < since) heard('crack', x, z); return since < age ? .8 : v - n;
}
function people(a) {
  if (t < (a.from ?? -1e9) || t > (a.to ?? 1e9)) return; const mounted = a.k === 'uc' || a.k === 'cc', o = on(a, t), c = o.k; if (c.hide) return; const A = (mounted ? RIDE : ACT)[c.act] || [0], seed = a.seed ?? .41, s = a.s || 1, n_ = a.keys[o.i + 1], up = c.rise != null && n_ ? mix(c.lift || 0, c.rise, clamp(o.age / (n_.at - c.at), 0, 1)) : c.lift || 0; if (c.on) aboard(S.who[c.on], c.f, c.r, o);
  const ex = a.litter ? Math.sin(o.yaw) * .86 : 0, ez = a.litter ? -Math.cos(o.yaw) * .86 : 0, g1 = a.litter && G(o.x + ex, o.z + ez), g2 = a.litter && G(o.x - ex, o.z - ez); // a stretcher hangs between the men at its two ends
  const y = (c.on ? DECK.y : a.litter ? (g1 + g2) / 2 : G(o.x, o.z)) + up * s + (a.lift || 0);
  let ph = phase(A, o, A[1] === 'go' ? 0 : seed, s), pose = A[0], how = A[1] !== 'go' ? 1 : o.sp ? clamp(Math.min(o.age, o.left) * 3 + .15, 0, 1) : 0; const bare = c.bare ?? a.bare; if (A[1] === 'fire') ph = shooting(o.x, y, o.z, o.yaw, t, o.age, seed, s, pose === 3);
  if (A[1] === 'go' && !o.sp) { pose = a.folk ? 60 : 0; ph = clock / (mounted ? 9 : 5) + seed; ph -= Math.floor(ph); how = 1; }
  q0.setFromAxisAngle(UPV, -o.yaw); if (a.litter) { if (!c.on) q0.multiply(q1.setFromAxisAngle(vx, Math.atan2(g1 - g2, 1.72))); } else if (c.act === 'lain' || c.act === 'dead' || /^(fall|sink|spin|knees|situp|getup)/.test(c.act)) slope(o.x, o.z);
  if (bare || a.officer || c.look || c.lean) { EX.on = true; EX.bare = !!bare; EX.role = a.officer ? 1 : a.plain ? 3 : null; EX.yaw = (c.look || 0) * RAD; EX.lean = c.lean || 0; }
  if (c.act === 'ride') how = clamp(o.left / .6, .3, 1); if (a.litter && !c.off && K.look?.()) K.look().thing(6, o.x, y - .05, o.z, q0, 1, .5);
  place1(SEAT[a.k] && c.act === 'ride' && K.look?.() ? SEAT[a.k] : a.k, o.x, y, o.z, q0, s, pose, ph, seed, how); if (EX.on) plain(); a.x = o.x; a.z = o.z; a.y = y; a.yaw = o.yaw; a.pose = pose; a.act = c.act;
}
// Aboard a wagon: f metres ahead of its middle and r to the right, going where it goes.
const DECK = {}, SEAT = {w: 'W', m: 'M'}; // a woman sitting has a shape of her own, her skirt over her knees
function deck(w) { const o = on(w, t, DECK), fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw); DECK.y = (G(o.x + fx * 1.2, o.z + fz * 1.2) + G(o.x - fx * 1.2, o.z - fz * 1.2)) / 2; return DECK; }
function aboard(w, f, r, o) { deck(w); const s = Math.sin(DECK.yaw), c = Math.cos(DECK.yaw); o.x = DECK.x + s * f + c * r; o.z = DECK.z - c * f + s * r; o.yaw = DECK.yaw + (o.k.turned || 0) * RAD; }
const slope = (x, z) => { const e = .8, v = new T.Vector3(G(x - e, z) - G(x + e, z), 2 * e, G(x, z - e) - G(x, z + e)).normalize(); q0.premultiply(q1.setFromUnitVectors(UPV, v)); };
// A body of men: n of them in so many ranks about a track of its own, each a little late, a little out of place. fall: [from, to, what share of them go down].
function body(a) {
  if (t < (a.from ?? -1e9) || t > (a.to ?? 1e9)) return; const rides = a.k === 'uc' || a.k === 'cc', DO = rides ? RIDE : ACT, files = Math.ceil(a.n / (a.ranks || 1)), gap = a.gap || (rides ? 1.6 : .75), deep = a.deep || (rides ? 3.4 : .95), loose_ = a.loose ?? .18;
  for (let i = 0; i < a.n; i++) { const h = HT[(i * 7 + a.seed * 31) % 2300], h1 = HT[(i * 13 + a.seed * 17 + 5) % 2300], h2 = HT[(i * 3 + a.seed * 11 + 9) % 2300], r = (i / files | 0), w = ((i % files) - (files - 1) / 2) * gap + (h - .5) * 2 * loose_ * (1 + (a.open || 0)), b = r * deep + (h1 - .5) * (loose_ + (a.open || 0) * 2);
    let at = t - (a.lag || 1) * h2, down = 1e9; for (const F of a.fall || []) { const u = HT[(i * 19 + a.seed * 7 + F[0] * 3 | 0) % 2300]; if (u < F[2]) down = Math.min(down, F[0] + (F[1] - F[0]) * u / F[2]); } const fell = at > down; if (fell) at = down;
    const o = on(a, at), c = o.k; if (c.hide) continue; const list = Array.isArray(c.mix) ? c.mix : null, act = list ? list[Math.floor(h1 * .999 * list.length)] : c.act, A = DO[act] || [0], fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), side = o.yaw + (c.fan ? (h - .5) * c.fan * RAD * 2 : 0), line = (c.line ?? a.line) != null ? (c.line ?? a.line) * RAD : o.yaw, lx = Math.cos(line), lz = Math.sin(line), bx = -Math.sin(line), bz = Math.cos(line);
    let x = o.x + lx * w + bx * b, z = o.z + lz * w + bz * b, yaw = side, ph, how = 1, pose = A[0]; const tall = .94 + h1 * .12; if (c.fan && o.sp) { const far = c.d * o.f; x += Math.sin(side) * far - fx * far; z += -Math.cos(side) * far - fz * far; }
    const dx = x - cam.position.x, dz = z - cam.position.z; if (dx * dx + dz * dz > 4e5) continue; const y = G(x, z);
    if (fell && rides) { q0.setFromAxisAngle(UPV, -yaw); slope(x, z); place1(a.k, x, y, z, q0, tall, 8, clamp((t - (a.lag || 1) * h2 - down) / 1.6, 0, 1), h, 1); continue; } if (fell) { const kind = [20, 21, 22, 23, 24, 25, 26][Math.floor(h * 6.99)], ag = t - (a.lag || 1) * h2 - down; q0.setFromAxisAngle(UPV, -(yaw + (h1 - .5) * .9)); slope(x, z); place1(a.k, x, y, z, q0, tall, kind, clamp(ag / FALLT[kind - 20], 0, 1), h, 1); continue; }
    if (A[1] === 'go') { const v = o.go / (A[2] * tall) + h; ph = v - Math.floor(v); how = o.sp ? clamp(Math.min(o.age, o.left) * 3 + .15, 0, 1) : 0; if (!o.sp) pose = 0; } else if (A[1] === 'fire') { yaw += (h - .5) * .24; ph = shooting(x, y, z, yaw, t, Math.max(0, o.age - 2 * h1), h, tall, pose === 3); } else ph = phase(A, o, h, tall);
    q0.setFromAxisAngle(UPV, -yaw); place1(a.k, x, y, z, q0, tall, pose, ph, h, how); }
}

// ---- colors ---- {kind, by: [[from, who carries them] or [from, null, [x, z], which way they lie]]}
const SIZE = {green: [1.83, 1.98, 3.0], union: [1.83, 1.98, 3.0], battle: [1.22, 1.22, 2.7], bars: [1.1, 1.8, 2.8], white: [1.3, 1.7, 2.4], guidon: [.9, 1.1, 2.7]};
function raise(f) { const g = new T.Group(), sq = f.kind === 'battle', [h, w, p] = SIZE[f.kind], P = new T.Mesh(poleG, poleM), C = new T.Mesh(sq ? squareG : wideG, bunting(f.kind, /^(union|guidon)$/.test(f.kind) ? S.stars || 35 : '')); P.scale.set(1, p / 1.22, 1); C.scale.set(w / (sq ? .74 : 1), h / (sq ? .74 : .62), 1); C.position.y = p - .06; g.add(P, C); P.castShadow = C.castShadow = true; scene.add(g); return g; }
const E1 = {}, E2 = {};
function held(f, i, o) { // where the staff's foot is, how far it leans and which way
  const b = f.by[i]; if (!b[1]) { const [x, z] = b[2]; o.x = x; o.z = z; o.y = .12; o.a = 1.5; o.d = (b[3] || 0) * RAD; return o; }
  const m = S.who[b[1]], p = on(m, t); o.x = p.x + Math.sin(p.yaw) * .3; o.z = p.z - Math.cos(p.yaw) * .3; o.y = .82; o.a = p.sp > 2 ? .22 : .06; o.d = p.yaw; if (/^(fall|sink|spin|knees)/.test(p.k.act)) { const k = sm01(.1, 1, p.age); o.a = mix(o.a, 1.5, k); o.y = mix(.82, .12, k); } return o;
}
function flags() { for (const f of S.flags || []) { let i = 0; while (i < f.by.length - 1 && f.by[i + 1][0] <= t) i++; held(f, i, E1); if (i && t - f.by[i][0] < 1) { held(f, i - 1, E2); const k = sm01(0, 1, t - f.by[i][0]); for (const q of ['x', 'z', 'y', 'a']) E1[q] = mix(E2[q], E1[q], k); E1.d = E2.d + short(E1.d - E2.d) * k; } const g = f.g; g.visible = t >= (f.from ?? -1e9) && t <= (f.to ?? 1e9); g.position.set(E1.x, G(E1.x, E1.z) + E1.y, E1.z);
  const wind = Math.atan2(-.55, .83); g.quaternion.setFromAxisAngle(new T.Vector3(Math.cos(E1.d), 0, Math.sin(E1.d)), -E1.a).multiply(q1.setFromAxisAngle(UPV, E1.a > 1 ? -E1.d : wind)); g.children[1].scale.y = (SIZE[f.kind][0] / (f.kind === 'battle' ? .74 : .62)) * (E1.a > 1 ? .8 : 1); } }

// ---- things ---- an ambulance and its team, fences, a table, lanterns
const box = (w, h, d, x, y, z, c, rx = 0) => [w, h, d, x, y, z, c, rx];
function wheelG(r) { const P = []; for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * Math.PI, g = new T.BoxGeometry(.07, .075, 2 * Math.PI * r / 20 * 1.12); g.rotateX(a); P.push([g, 0, 0, 0, Math.cos(a) * r, Math.sin(a) * r, '#2b2824']); } for (let i = 0; i < 7; i++) P.push([.045, r * 1.94, .055, 0, 0, 0, '#7a6540', i / 7 * Math.PI]); const hub = new T.CylinderGeometry(.1, .1, .22, 10); hub.rotateZ(Math.PI / 2); P.push([hub, 0, 0, 0, 0, 0, '#4b3c26']); return figure(P); }
function ambulance() {
  const g = new T.Group(), hood = new T.CylinderGeometry(.84, .84, 2.5, 18, 1, true, -Math.PI / 2, Math.PI); hood.rotateX(-Math.PI / 2); hood.scale(1, .62, 1); const bow = z => { const b = new T.TorusGeometry(.85, .025, 5, 16, Math.PI); b.scale(1, .62, 1); return [b, 0, 0, 0, 1.92, z, '#8a7a55']; };
  const parts = [box(1.44, .42, 2.7, 0, 1.12, .1, '#4d5a48'), box(1.56, .08, 2.8, 0, 1.36, .1, '#3b4638'), ...[-1, 1].flatMap(s => [box(.05, .56, 2.45, s * .8, 1.64, .2, '#d8d0b8'), box(.03, .34, .03, s * .5, 1.05, -1.5, '#2b2824')]), [hood, 0, 0, 0, 1.9, .2, '#ddd6c0'], bow(-1.05), bow(.2), bow(1.45), box(1.3, .1, .42, 0, 1.44, -1.28, '#6b5a3c'), box(1.3, .42, .06, 0, 1.66, -1.07, '#6b5a3c'), box(1.4, .34, .05, 0, 1.0, -1.72, '#4d5a48', -.25), box(.09, .09, 3.0, 0, .82, -2.8, '#6b5a3c'), box(1.7, .07, .09, 0, .84, -1.85, '#6b5a3c'), box(1.6, .09, .1, 0, .62, 1.0, '#2b2824'), box(1.6, .09, .1, 0, .5, -1.05, '#2b2824')];
  const m = new T.Mesh(figure(parts), cloth); m.castShadow = true; g.add(m); g.wheels = [[-.86, -1.05, .5], [.86, -1.05, .5], [-.86, 1.0, .64], [.86, 1.0, .64]].map(([x, z, r]) => { const w = new T.Mesh(wheelG(r - .03), cloth); w.position.set(x, r, z); w.r = r; w.castShadow = true; g.add(w); return w; }); scene.add(g); return g;
}
function fence(l) { const P = []; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], L = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(L / 2.6)); for (let j = 0; j < n; j++) { const u = (j + .5) / n, x = a + (c - a) * u, z = b + (d - b) * u, y = G(x, z), yaw = Math.atan2(-(d - b), c - a) + (j % 2 ? .2 : -.2); for (let r = 0; r < 5; r++) { const g = new T.BoxGeometry(L / n + .5, .11, .1); g.rotateY(yaw); P.push([g, 0, 0, x, y + .2 + r * .25, z, r % 2 ? '#857b6c' : '#978c7b']); } } } const m = new T.Mesh(figure(P), cloth); m.castShadow = true; scene.add(m); return m; }
// A dry stone wall: two faces of rough stones and a cap, laid by chance but always the same way.
const STONE = ['#8d8a80', '#7c7a72', '#9a958a', '#86806f', '#a19c8f'];
function wall(l, tall = .95) { const P = []; let n = 0; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], L = Math.hypot(c - a, d - b), yaw = Math.atan2(-(d - b), c - a); for (let r = 0; r < 4; r++) for (let at = (r % 2) * .3; at < L;) { const h = HT[(n * 7 + 3) % 2300], w = .45 + h * .5, x = a + (c - a) * at / L, z = b + (d - b) * at / L, g = new T.BoxGeometry(w * .97, tall / 4 * (.9 + h * .25), .62 - r * .07 + h * .1); g.rotateY(yaw + (h - .5) * .12); P.push([g, 0, 0, x - l[0][0], G(x, z) - G(l[0][0], l[0][1]) + tall * (r + .45) / 4, z - l[0][1], STONE[n++ % 5]]); at += w; } } const m = new T.Mesh(figure(P), cloth); m.position.set(l[0][0], G(l[0][0], l[0][1]), l[0][1]); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }
const flameM = [new T.MeshBasicMaterial({color: '#ffb347', transparent: true, opacity: .8}), new T.MeshBasicMaterial({color: '#ff7a1f', transparent: true, opacity: .55})];
function camp([x, z]) { const g = new T.Group(), logs = []; for (let i = 0; i < 5; i++) { const c = new T.CylinderGeometry(.06, .07, .95, 6); c.rotateZ(1.25); c.rotateY(i * 1.26); logs.push([c, 0, 0, 0, .13, 0, '#3a2c20']); } g.add(new T.Mesh(figure(logs), cloth)); for (let i = 0; i < 6; i++) { const f = new T.Mesh(new T.ConeGeometry(.16 - .01 * i, .7, 7), flameM[i % 2]); f.position.set(Math.cos(i * 2.4) * .16, .42, Math.sin(i * 2.4) * .16); g.add(f); } g.position.set(x, G(x, z), z); scene.add(g); return g; }
function burn(f) { for (let i = 1; i < 7; i++) { const c = f.g.children[i], k = .75 + .3 * Math.sin(clock * (7 + i) + i * 2) + .15 * Math.sin(clock * 17 + i); c.scale.set(.9 + .2 * k, k, .9 + .2 * k); c.position.y = .1 + .35 * k; } }
function wagon(w) {
  const o = on(w, t), g = w.g; g.visible = t >= (w.from ?? -1e9) && !o.k.hide; if (!g.visible) return; const fx = Math.sin(o.yaw), fz = -Math.cos(o.yaw), a = G(o.x + fx * 1.2, o.z + fz * 1.2), b = G(o.x - fx * 1.2, o.z - fz * 1.2); g.position.set(o.x, (a + b) / 2, o.z); g.rotation.set(0, -o.yaw, 0); g.rotateX(Math.atan2(a - b, 2.4)); for (const q of g.wheels) q.rotation.x = -o.go / q.r; w.x = o.x; w.z = o.z; w.y = g.position.y; w.yaw = o.yaw;
  q0.setFromAxisAngle(UPV, -o.yaw); for (const e of [-1, 1]) { const x = o.x + fx * 3.75 + Math.cos(o.yaw) * e * .55, z = o.z + fz * 3.75 + Math.sin(o.yaw) * e * .55; let p = o.go / 1.448 + e * .12 + .5; p -= Math.floor(p); let i = clock / 7 + e * .2 + .5; i -= Math.floor(i); place1('uc', x, G(x, z), z, q0, 1, o.sp ? 6 : 15, o.sp ? p : i, e < 0 ? .84 : .23, 1); }
  if (w.driver) { const x = o.x + fx * 1.28 - Math.cos(o.yaw) * .32, z = o.z + fz * 1.28 - Math.sin(o.yaw) * .32; place1(w.driver, x, g.position.y + 1.06, z, q0, .96, 66, clock / 6 % 1, .31, 1); }
}

// A gun served in a scene: shots: when it fires. It runs back at each shot and is rolled up again.
function gun(g) { let back = 0; const yaw = g.face * RAD, sx = Math.sin(yaw), sz = -Math.cos(yaw); for (const at of g.shots || []) { const a = t - at; if (a < 0 || a > 9) continue; back = Math.max(back, a < .35 ? 1.9 * sm01(0, .35, a) : 1.9 * (1 - sm01(1.4, 5, a))); const x = g.at[0] + sx * 1.9, z = g.at[1] + sz * 1.9, y = G(...g.at) + 1.05; cloud(x, y, z, 2.1, a, 8, sx * 7, sz * 7, false, a < .3); if (a < .9) cloud(x + sx, y, z + sz, 1.2, a, 5, sx * 11, sz * 11, false, a < .2); if (a < was) heard('boom', x, z); }
  const x = g.at[0] - sx * back, z = g.at[1] - sz * back; q0.setFromAxisAngle(UPV, -yaw); place1(g.k, x, G(x, z), z, q0, 1); }

// The rail fences along a lane are the map's guess. Where a scene needs the ground, they are taken down while it lasts: clear: [[x, z, how far round], ...].
let taken = [];
function fences(l) { const E = K.era(); for (const [b, i, x, y, z] of taken) { b.setXYZ(i, x, y, z); b.needsUpdate = true; } taken = []; if (E) E.cleared = l || null; /* look-models.js takes down its modelled fences by this */  for (const o of l && K.era()?.sets.rail?.list || []) { const a = o.m.geometry.attributes.iA, b = o.m.geometry.attributes.iB; for (let i = 0; i < a.count; i++) if (l.some(c => Math.hypot(a.getX(i) - c[0], a.getY(i) - c[1]) < c[2])) { taken.push([b, i, b.getX(i), b.getY(i), b.getZ(i)]); ((E.lost ||= new Map()).get(b) || E.lost.set(b, {}).get(b))[i] = [b.getX(i), b.getY(i), b.getZ(i)]; b.setXYZ(i, 0, 0, 0); b.needsUpdate = true; } } }

// Seen from far off the hills are drawn taller than they are. Coming down to a scene they sink to their true height, and what is built on them is laid again.
const MAKE = {fences: f => fence(f.line), walls: f => wall(f.line, f.tall), fires: f => camp(f.at)};
function settle() { const f = MAKE; for (const l in f) for (const o of S[l] || []) { const [x, z] = o.line ? o.line[0] : o.at, y = Y(x, z); if (Math.abs(y - o.y) > .08 && Math.abs(y - o.was_) < .02) { scene.remove(o.g); o.g.traverse(m => m.geometry?.dispose()); o.g = f[l](o); o.y = y; } o.was_ = y; } }

// ---- lifetime ----
function set(id) {
  end(); const d = DEF[id]; if (!d) { console.warn('no scene', id); return; } S = d; S.id = id; S.who = {}; if (S.clear) fences(S.clear);
  for (const a of S.people || []) { if (!a.keys) ready(a, a.k === 'uc' || a.k === 'cc'); if (a.id) S.who[a.id] = a; if (a.name) { a.el = tagEl('unit3', a.name, a.side ? COL[a.side] : '#3d4146'); a.el.style.pointerEvents = 'none'; tags.push(a); } }
  for (const a of S.bodies || []) if (!a.keys) { ready(a, a.k === 'uc' || a.k === 'cc'); a.seed ??= 3; } for (const f of S.flags || []) f.g = raise(f); for (const w of S.wagons || []) { if (!w.keys) ready(w, true); w.g = ambulance(); if (w.id) S.who[w.id] = w; } for (const l in MAKE) for (const f of S[l] || []) { f.g = MAKE[l](f); f.y = Y(...(f.line ? f.line[0] : f.at)); }
  for (const c of Object.values(S.cams || {})) c.forEach(k => { if (k[1].on && !S.who[k[1].on]) console.warn('scene camera: nobody called', k[1].on); });
}
function end() { if (!S) return; for (const l of ['flags', 'wagons', 'fences', 'walls', 'fires']) for (const f of S[l] || []) if (f.g) { scene.remove(f.g); if (l !== 'flags') f.g.traverse(m => m.geometry?.dispose()); f.g = null; } for (const a of tags) a.el.remove(); tags = []; if (S.clear) fences(null); S = null; key = null; }

// ---- the camera ---- Each account has its own: [when, {on: who it looks at, or at: [x, z], d: metres off, yaw: the way it looks, p: degrees down}]. Between two it moves evenly.
const P1 = {}, P2 = {};
function look(c, o) { const v = c[1]; if (v.on) { let x = 0, z = 0; for (const e of [-.6, 0, .6]) { const p = on(S.who[v.on], t + e, E2); x += p.x / 3; z += p.z / 3; } o.x = x; o.z = z; } else { o.x = v.at[0]; o.z = v.at[1]; } if (v.off) { o.x += v.off[0]; o.z += v.off[1]; } o.d = v.d; o.yaw = v.yaw * RAD; o.p = (v.p ?? 12) * RAD; o.up = v.up || 0; return o; }
function shot(name) { const l = S.cams[name] || S.cams.main; let i = 0; while (i < l.length - 1 && l[i + 1][0] <= t) i++; look(l[i], P1); const n = l[i + 1]; if (n) { const ms = n[1].cut ?? 5, k = sm01(Math.max(l[i][0], n[0] - ms), n[0], t); if (k > 0) { look(n, P2); for (const q of ['x', 'z', 'p', 'up']) P1[q] = mix(P1[q], P2[q], k); P1.d = Math.exp(mix(Math.log(P1.d), Math.log(P2.d), k)); P1.yaw += short(P2.yaw - P1.yaw) * k; } } P1.yaw += Math.sin(clock * .11) * .05; return P1; }

// Called before each picture. c, from the story: {id, cam, key: changes when the scene is to begin again or be seen anew, lo, hi: the scene's clock must be between them now, run}
function tick(dt, now, c) {
  // In a battle the scene goes on by itself, whoever is looking: land.js says which second it is. The camera stays in the user's hand.
  if (c && c.live) { if (!S || S.id !== c.id) { set(c.id); if (!S) return null; K.dissolve(); t = c.t; } key = c.key; cue = c; hand = false; const t0 = t; t = force ?? c.t; clock += dt; was = clamp(t - t0, 0, .5); waits = c.done; return null; }
  if (!c) { if (S) end(); was = 0; return null; } if (!S || S.id !== c.id) { set(c.id); if (!S) return null; t = c.lo; key = null; }
  if (key !== c.key) { key = c.key; hand = true; if (c.fresh || Math.abs(t - c.lo) > 4) { if (Math.abs(t - c.lo) > 1) K.dissolve(); t = c.lo; } }
  if (calm) { was = 0; t = c.hi - .1; clock = 0; } else { const dt_ = c.run ? dt : 0; clock += dt_; const t0 = t; if (t < c.lo - 12 || t > c.hi + 12) t = c.lo; else if (c.run) t = Math.max(t, Math.min(c.hi, t + dt_ * (t < c.lo ? 1 + Math.min(1.4, (c.lo - t) / 2.5) : 1))); was = Math.max(0, t - t0); if (was > .5) was = 0; }
  waits = !calm && !!c.run && force == null && was === 0 && t >= c.hi;
  if (force != null) { t = force; clock = force + 7; was = 0; } cue = c; return hand ? shot(c.cam) : null;
}
function draw() { if (!S) return; drawing = true; try { for (const a of S.bodies || []) body(a); for (const a of S.people || []) people(a); for (const w of S.wagons || []) wagon(w); for (const g of S.guns || []) gun(g); for (const f of S.fires || []) burn(f); flags(); settle(); } finally { drawing = false; plain(); } }
function labels(add) { for (const a of tags) { const d = Math.hypot(a.x - cam.position.x, a.z - cam.position.z), low = a.act === 'lain' || a.act === 'dead' || /^(fall|sink|spin|knees)/.test(a.act || ''); add(a.el, a.x || 0, (a.y || 0) + (a.k === 'uc' || a.k === 'cc' ? 3.0 : low ? 1.0 : 2.15), a.z || 0, -2, a.x != null && d < 130 && t >= (a.from ?? -1e9) && t <= (a.to ?? 1e9) && !(t > (a.hush ?? 1e9)), {must: true}); } }
return {tick, draw, labels, end, hides: id => !!S && !!S.hide?.includes(id), letgo() { const h = hand && !!S; hand = false; return h; }, get on() { return !!S; }, get id() { return S?.id; }, get hour() { return S?.hour; }, get held() { return hand && !!S; }, get live() { return !!S && !!cue?.live; }, get t() { return t; }, set force(v) { force = v; }, /* for the tests: holds the scene at one second */ get clock() { return clock; }, get drawing() { return drawing; }, get who() { return S?.who; }};
};
