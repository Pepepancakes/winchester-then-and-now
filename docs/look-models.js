// Models and movements for the new look (trial): soldiers, horses, guns, trees, fences. All of it is made here in code: no model, texture or animation file is loaded.
// A figure is one mesh of rounded parts, each hung on a bone. Every movement is worked out once, as where each bone is at each moment, and kept in a small table of numbers (a texture);
// the graphics card then poses thousands of men from that table, each by his own movement and moment. Which movement and which moment still come from land.js.
// These are generic figures of the 1860s: how such men, horses and guns looked in general, not a record of any one regiment.
window.LookModels = function (T, hash) {
const PI = Math.PI, TAU = 2 * PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mixf = (a, b, k) => a + (b - a) * k, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(a[0], a[1], a[2]), norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, lerp3 = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
// A value read off a list of [moment, value] with soft steps between; values are numbers or lists of numbers.
function key(f, pts) { if (f <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) { const a = pts[i - 1], b = pts[i], k = sm(a[0], b[0], f); return typeof a[1] === 'number' ? mixf(a[1], b[1], k) : a[1].map((v, j) => mixf(v, b[1][j], k)); } return pts[pts.length - 1][1]; }

// ---------- building a mesh out of tubes, boxes and bands ----------
// A ring is [x, y, z, half width, half depth, share of the second bone, shade, second bone, coarsest detail that keeps it].
function Build(detail) {
  const pos = [], col = [], skin = [], tag = [], idx = [], c_ = new T.Color(), lin = h => { c_.set(h); return [c_.r, c_.g, c_.b]; };
  const vert = (p, rgb, k, o, w2 = 0, b2) => { pos.push(p[0], p[1], p[2]); col.push(rgb[0] * k, rgb[1] * k, rgb[2] * k); skin.push(o.bone || 0, b2 ?? o.b2 ?? o.bone ?? 0, w2); tag.push(o.dye || 0, o.vary || 0, o.role || 0, o.gloss || 0); return pos.length / 3 - 1; };
  const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  const tri = (a, b, c, out) => { const n = cross(sub(P(b), P(a)), sub(P(c), P(a))); dot(n, out) < 0 ? idx.push(a, c, b) : idx.push(a, b, c); };
  function pipe(rings, sides, o = {}) {
    if (o.d != null && detail > o.d) return; const n = Array.isArray(sides) ? sides[detail] : sides, R = rings.filter(r => r[8] == null || detail <= r[8]), m = R.length; if (!n || m < 2) return;
    const rgb = lin(o.c || '#888888'), base = pos.length / 3, C = [];
    for (let i = 0; i < m; i++) { const p = R[i], t = norm(sub(R[Math.min(m - 1, i + 1)], R[Math.max(0, i - 1)])), rf = o.ref || (Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0]), u = norm(sub(rf, mul(t, dot(rf, t)))), v = cross(t, u); C.push([p, t]);
      for (let j = 0; j < n; j++) { const an = (j + (o.turn || 0)) / n * TAU, ca = Math.cos(an) * p[3], sa = Math.sin(an) * (p[4] ?? p[3]); vert([p[0] + u[0] * ca + v[0] * sa, p[1] + u[1] * ca + v[1] * sa, p[2] + u[2] * ca + v[2] * sa], rgb, (p[6] ?? 1) * (o.k || 1), o, p[5] || 0, p[7]); } }
    for (let i = 0; i < m - 1; i++) { const mid = mul(add(R[i], R[i + 1]), .5); for (let j = 0; j < n; j++) { const a = base + i * n + j, b = base + i * n + (j + 1) % n, c = base + (i + 1) * n + j, d = base + (i + 1) * n + (j + 1) % n, out = sub(mul(add(add(P(a), P(b)), add(P(c), P(d))), .25), mid); tri(a, b, d, out); tri(a, d, c, out); } }
    for (const [bit, i, s] of [[1, 0, -1], [2, m - 1, 1]]) if ((o.ends || 0) & bit) { const p = C[i][0], c = vert([p[0], p[1], p[2]], rgb, (p[6] ?? 1) * (o.k || 1), o, p[5] || 0, p[7]), out = mul(C[i][1], s); for (let j = 0; j < n; j++) tri(c, base + i * n + j, base + i * n + (j + 1) % n, out); }
  }
  // A box with flat faces, turned by yaw (about y) and tilt (about x).
  function box(c, s, o = {}) {
    if (o.d != null && detail > o.d) return; const rgb = lin(o.c || '#888888'), cy = Math.cos(o.yaw || 0), sy = Math.sin(o.yaw || 0), cx = Math.cos(o.tilt || 0), sx = Math.sin(o.tilt || 0);
    const tf = p => { let [x, y, z] = p; [y, z] = [y * cx - z * sx, y * sx + z * cx]; [x, z] = [x * cy + z * sy, -x * sy + z * cy]; return [x + c[0], y + c[1], z + c[2]]; }, h = mul(s, .5);
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const u = (ax + 1) % 3, v = (ax + 2) % 3, q = [];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const p = [0, 0, 0]; p[ax] = sg * h[ax]; p[u] = a * h[u]; p[v] = b * h[v]; q.push(vert(tf(p), rgb, (o.k || 1) * (ax === 1 && sg < 0 ? .7 : 1), o)); }
      const nrm = [0, 0, 0]; nrm[ax] = sg; const out = sub(tf(nrm), tf([0, 0, 0])); tri(q[0], q[1], q[2], out); tri(q[0], q[2], q[3], out); }
  }
  // A flat band through points that carry their own outward direction: [x, y, z, nx, ny, nz].
  function band(pts, w, o = {}) {
    if (o.d != null && detail > o.d) return; const rgb = lin(o.c || '#888888'), ids = [];
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = norm(sub(b, a)), n = norm(p.slice(3)), s = norm(cross(t, n)), q = add(p, mul(n, o.lift ?? .008)); ids.push(vert(add(q, mul(s, w / 2)), rgb, o.k || 1, o), vert(sub(q, mul(s, w / 2)), rgb, o.k || 1, o)); });
    for (let i = 0; i < pts.length - 1; i++) { const a = ids[i * 2], b = ids[i * 2 + 1], c = ids[i * 2 + 2], d = ids[i * 2 + 3], out = pts[i].slice(3); tri(a, b, d, out); tri(a, d, c, out); }
  }
  function done() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('skin', new T.Float32BufferAttribute(skin, 3)); g.setAttribute('tag', new T.Float32BufferAttribute(tag, 4)); g.setIndex(idx); g.computeVertexNormals(); g.userData.tris = idx.length / 3; return g; }
  return {pipe, box, band, done, detail};
}

// ---------- bones ----------
// rot: lean forward (pitch), turn left (yaw), lean left (roll). Forward is -z, right is +x, up is +y.
const Q = () => new T.Quaternion(), E_ = new T.Euler(), M4 = new T.Matrix4(), VX = new T.Vector3(), VY = new T.Vector3(), VZ = new T.Vector3();
const rot = (r, q = Q()) => q.setFromEuler(E_.set(-(r[0] || 0), r[1] || 0, r[2] || 0, 'YXZ'));
const turn = (q, v) => { const p = VX.set(v[0], v[1], v[2]).applyQuaternion(q); return [p.x, p.y, p.z]; };
// A bone that hung straight down at rest, pointed along d with its front toward f.
function aimDown(d, f, q = Q()) { const y = norm(mul(d, -1)); let z = sub(f, mul(y, dot(f, y))); if (len(z) < 1e-4) z = [0, 0, 1]; z = norm(mul(z, -1)); const x = cross(y, z); return q.setFromRotationMatrix(M4.makeBasis(VX.set(...x), VY.set(...y), VZ.set(...z))); }
// A thing that stood upright at rest, pointed along d with its face (-z) toward f.
function aimUp(d, f, q = Q()) { const y = norm(d); let z = sub(f, mul(y, dot(f, y))); if (len(z) < 1e-4) z = [1, 0, 0]; z = norm(mul(z, -1)); const x = cross(y, z); return q.setFromRotationMatrix(M4.makeBasis(VX.set(...x), VY.set(...y), VZ.set(...z))); }
// Two bones from a to t, bending toward the pole: where the joint between them is.
function reach(a, t, l1, l2, pole) { let d = sub(t, a), L = len(d); const mx = l1 + l2 - .002, mn = Math.abs(l1 - l2) + .01; if (L > mx) { d = mul(d, mx / L); L = mx; } if (L < mn) { d = mul(norm(L ? d : [0, -1, 0]), mn); L = mn; }
  const dir = mul(d, 1 / L), c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = Math.sqrt(Math.max(0, 1 - c * c)); let p = sub(pole, mul(dir, dot(pole, dir))); if (len(p) < 1e-4) p = [0, 0, -1]; p = norm(p); return [add(a, add(mul(dir, l1 * c), mul(p, l1 * s))), add(a, d)]; }
// A rig: bones with their resting joints, and movements baked into a table: for each moment and bone a turn (4 numbers) and a place with a size (4 numbers).
function Rig(names, joints) {
  const NB = names.length, B = Object.fromEntries(names.map((n, i) => [n, i])), clips = {}, rows = []; let tex = null;
  const frame = () => names.map(() => ({q: Q(), p: [0, 0, 0], s: 1}));
  function clip(name, frames, loop, fn) { const start = rows.length, n = loop ? frames : Math.max(1, frames), list = []; for (let i = 0; i < n; i++) list.push(fn(loop ? i / n : n > 1 ? i / (n - 1) : 0)); list.push(loop ? list[0].map(b => ({...b, q: b.q.clone()})) : list[n - 1].map(b => ({...b, q: b.q.clone()})));
    let prev = null; for (const fr of list) { const row = new Float32Array(NB * 8), qs = []; fr.forEach((b, i) => { const j = joints[i], q = b.q.clone(); if (prev && prev[i].dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); qs.push(q); const t = turn(q, j); row.set([q.x, q.y, q.z, q.w, b.p[0] - t[0] * b.s, b.p[1] - t[1] * b.s, b.p[2] - t[2] * b.s, b.s], i * 8); }); prev = qs; rows.push(row); }
    clips[name] = {start, n, loop}; }
  const texture = () => { if (!tex) { const d = new Float32Array(rows.length * NB * 8); rows.forEach((r, i) => d.set(r, i * NB * 8)); tex = new T.DataTexture(d, NB * 2, rows.length, T.RGBAFormat, T.FloatType); tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true; } return tex; };
  const row = (name, ph) => { const c = clips[name]; return c.start + (c.loop ? (ph - Math.floor(ph)) * c.n : clamp(ph, 0, 1) * (c.n - 1)); };
  return {NB, B, joints, clips, clip, frame, texture, row};
}

// ---------- the foot soldier ----------
const SB = ['pel', 'tor', 'head', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'gun', 'prop'];
const SJ = {pel: [0, .93, 0], tor: [0, 1.03, 0], head: [0, 1.5, 0], thL: [-.095, .9, 0], shL: [-.095, .49, 0], ftL: [-.095, .08, 0], thR: [.095, .9, 0], shR: [.095, .49, 0], ftR: [.095, .08, 0], uaL: [-.215, 1.42, 0], faL: [-.232, 1.14, 0], haL: [-.242, .9, 0], uaR: [.215, 1.42, 0], faR: [.232, 1.14, 0], haR: [.242, .9, 0], gun: [0, 0, 0], prop: [0, 0, 0]};
const man = Rig(SB, SB.map(n => SJ[n])); man.base = 'stand'; const LT = .41, LS = .41, LU_ = len(sub(SJ.uaL, SJ.faL)), LF = len(sub(SJ.faL, SJ.haL));
const stance = () => ({hip: [0, -.012, 0], hipR: [0, 0, 0], spine: [0, 0, 0], head: [0, 0, 0], footL: [-.1, .08, .01], footR: [.1, .08, .01], pitchL: 0, pitchR: 0, toeL: .14, toeR: -.14, handL: null, handR: null, gun: null, prop: null, rootR: [0, 0, 0], rootP: [0, 0, 0]});
// From a pose (where the hips, feet, hands and musket are) to every bone.
function pose(P) {
  const F = man.frame(), B = man.B, set = (n, q, p, s = 1) => { F[B[n]].q.copy(q); F[B[n]].p = p; F[B[n]].s = s; }, rel = (a, b) => sub(SJ[a], SJ[b]);
  const pq = rot(P.hipR), pp = add(SJ.pel, P.hip); set('pel', pq, pp);
  const tq = pq.clone().multiply(rot(P.spine)), tp = add(pp, turn(pq, rel('tor', 'pel'))); set('tor', tq, tp);
  const hq = tq.clone().multiply(rot(P.head)), hp = add(tp, turn(tq, rel('head', 'tor'))); set('head', hq, hp);
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) {
    const hipJ = add(pp, turn(pq, rel('th' + k, 'pel'))), fwd = turn(pq, [s * .1, 0, -1]), pole = P['knee' + k] || fwd, [knee, ank] = reach(hipJ, P['foot' + k], LT, LS, pole);
    set('th' + k, aimDown(sub(knee, hipJ), pole), hipJ); set('sh' + k, aimDown(sub(ank, knee), pole), knee); set('ft' + k, rot([P['pitch' + k], P.hipR[1] + P['toe' + k], 0]), ank);
    const sh = add(tp, turn(tq, rel('ua' + k, 'tor'))); let tg = P['hand' + k]; if (!tg) tg = add(sh, turn(tq, [s * .035, -.525, -.04]));
    const ep = P['elbow' + k] || turn(tq, [s * .55, -.45, .8]), [el, wr] = reach(sh, tg, LU_, LF, ep), front = mul(ep, -1); set('ua' + k, aimDown(sub(el, sh), front), sh); const fq = aimDown(sub(wr, el), front); set('fa' + k, fq, el); set('ha' + k, fq, wr);
  }
  const g = P.gun; if (g) set('gun', aimUp(g.d, g.f || (Math.abs(norm(g.d)[1]) > .8 ? [0, 0, -1] : [0, 1, 0])), g.p, g.s ?? 1); else set('gun', Q(), [0, .9, 0], 0);
  const r = P.prop; if (r) set('prop', aimUp(r.d, r.f || [0, 0, -1]), r.p, r.s ?? 1); else set('prop', Q(), [0, .9, 0], 0);
  if (P.rootR[0] || P.rootR[1] || P.rootR[2] || P.rootP[0] || P.rootP[1] || P.rootP[2]) { const rq = rot(P.rootR); for (const b of F) { b.q.premultiply(rq); b.p = add(turn(rq, b.p), P.rootP); } }
  return F;
}
const along = (g, t) => add(g.p, mul(norm(g.d), t));
// Shoulder arms: the piece upright at the right side, its butt in the right hand.
const shoulder = P => { P.gun = {p: [.225, .8, -.02], d: [0, 1, .03]}; P.handR = [.245, .9, -.03]; return P; };
// Walking and running: each foot is set down ahead, carried back under the body and swung forward again; the hips sink and sway with it.
function gait(P, f, o) {
  for (const [s, k, ph0] of [[-1, 'L', f], [1, 'R', f + .5]]) { const ph = ph0 - Math.floor(ph0), st = o.st; let z, y, pt;
    if (ph < st) { const q = ph / st; z = -o.A + 2 * o.A * q; const off = sm(.68, 1, q); y = .08 + .07 * off * off; pt = (q < .14 ? -.3 * (1 - q / .14) : 0) + .65 * off; }
    else { const q = (ph - st) / (1 - st), e = q * q * (3 - 2 * q); z = o.A - 2 * o.A * e; y = .08 + o.lift * Math.sin(PI * Math.min(1, q * 1.15)) + .07 * (1 - q) ** 2; pt = .65 * (1 - q) ** 3 - .3 * q * q; }
    P['foot' + k] = [s * (o.wide || .09), y, z + (o.z || 0)]; P['pitch' + k] = pt; }
  const c2 = Math.cos(TAU * f), c4 = Math.cos(2 * TAU * f), tw = o.twist ?? 1; P.hip = [(o.sway || .012) * Math.sin(TAU * f), -.025 - o.bob * (.5 + .5 * c4) + (o.up || 0) * (.5 - .5 * c4) - (o.sink || 0), 0]; P.hipR = [o.lean * .35, -.09 * c2 * tw, 0]; P.spine = [o.lean * .65, .17 * c2 * tw, 0]; P.head = [-o.lean * .5, -.08 * c2 * tw, 0];
  return P;
}
// An arm that swings against its own leg; bend lifts the hand as a runner does.
const swing = (P, f, s, amt, bend) => { const c = Math.cos(TAU * f) * (s < 0 ? 1 : -1); P[s < 0 ? 'handL' : 'handR'] = [s * .25, .9 + P.hip[1] + bend * .3 - c * bend * .08, c * amt - bend * .18 - .02]; };

// The nine motions of loading, then ready, aim and fire, as one round. c says where things are for a man standing, kneeling or lying.
function round(P, f, c) {
  const aim = {p: c.aimP, d: c.aimD}, rdy = {p: c.rdyP, d: c.rdyD}, lod = {p: c.lodP, d: c.lodD}, kick = Math.exp(-f * 130);
  const gp = key(f, [[0, aim.p], [.035, aim.p], [.1, lod.p], [.64, lod.p], [.72, rdy.p], [.85, rdy.p], [.93, aim.p], [1, aim.p]]), gd = key(f, [[0, aim.d], [.035, aim.d], [.1, lod.d], [.64, lod.d], [.72, rdy.d], [.85, rdy.d], [.93, aim.d], [1, aim.d]]);
  const g = P.gun = {p: add(gp, mul(c.back, .055 * kick)), d: norm(add(gd, mul(c.up, .09 * kick))), f: c.gf};
  const loadK = sm(.04, .1, f) * (1 - sm(.64, .72, f)), aimK = 1 - sm(.035, .09, f) + sm(.86, .93, f);
  const muz = along(lod, 1.42), top = add(muz, mul(lod.d, .5)), lock = along(g, .36), box = c.box, mouth = c.mouth, cap = c.cap;
  // the right hand: lock, cartridge box, mouth, muzzle, rammer drawn, two strokes, rammer back, cap pouch, lock
  P.handR = key(f, [[0, along(aim, .32)], [.035, along(aim, .32)], [.13, box], [.16, box], [.215, mouth], [.24, mouth], [.29, add(muz, mul(lod.d, .04))], [.315, add(muz, mul(lod.d, .04))], [.35, along(lod, 1.2)], [.42, top], [.465, add(muz, mul(lod.d, .06))], [.5, add(muz, mul(lod.d, .34))], [.54, add(muz, mul(lod.d, .05))], [.6, top], [.655, along(lod, 1.15)], [.715, cap], [.74, cap], [.78, lock], [1, lock]]);
  if (f > .78 || f < .035) P.handR = along(g, f > .9 || f < .035 ? .32 : .36);
  P.handL = along(g, key(f, [[0, c.grip], [.035, c.grip], [.1, c.hold], [.64, c.hold], [.72, c.grip2], [.86, c.grip2], [.93, c.grip], [1, c.grip]]));
  if (f > .35 && f < .64) P.prop = {p: P.handR, d: mul(lod.d, -1), s: .95 * (1 - sm(.6, .64, f)) * sm(.35, .37, f) + .001};
  return {loadK, aimK};
}
const STAND = {aimP: [.13, 1.435, .1], aimD: norm([-.03, 0, -1]), rdyP: [.24, 1.02, .22], rdyD: norm([-.3, .45, -.84]), lodP: [-.13, .02, -.3], lodD: norm([.1, 1, .075]), back: [0, 0, 1], up: [0, 1, 0], box: [.2, .98, .17], mouth: [.03, 1.57, -.11], cap: [.13, 1.0, -.14], grip: .66, grip2: .7, hold: 1.08};
const lookDown = f => 1 - sm(.19, .215, f) * (1 - sm(.24, .27, f));
function fireStand(f) { const P = stance(), k = round(P, f, STAND); P.hipR = [0, -.7 + .25 * k.loadK, 0]; P.footL = [-.07, .08, -.19]; P.footR = [.15, .08, .17]; P.toeL = .7; P.toeR = -.35; P.hip = [.01, -.03 - .02 * k.loadK, -.01];
  P.spine = [.05 + .12 * k.loadK - .04 * Math.exp(-f * 60), .1 * k.loadK, 0]; P.head = [.02 + .38 * k.loadK * lookDown(f), .62 * k.aimK + .3 * (1 - k.aimK) - .2 * k.loadK, -.17 * k.aimK]; if (k.aimK > .5) P.elbowR = [1, .25, .35]; return P; }
const KNEEL = {aimP: [.13, 1.04, .08], aimD: norm([-.03, .01, -1]), rdyP: [.24, .7, .2], rdyD: norm([-.3, .5, -.8]), lodP: [-.2, .02, -.86], lodD: norm([.16, .8, .52]), back: [0, 0, 1], up: [0, 1, 0], box: [.22, .62, .2], mouth: [.03, 1.17, -.13], cap: [.14, .64, -.12], grip: .6, grip2: .66, hold: 1.02};
function kneel(P, k = 0) { P.hip = [.02, -.4, 0]; P.hipR = [0, -.55, 0]; P.footL = [-.13, .08, -.3]; P.toeL = .55; P.footR = [.2, .1, .43]; P.pitchR = 1.2; P.toeR = 0; P.kneeR = [.25, -1, -.25]; P.kneeL = [-.3, .3, -1]; P.spine = [.1 + .1 * k, 0, 0]; return P; }
function fireKneel(f) { const P = stance(), k = round(P, f, KNEEL); kneel(P, k.loadK); P.hipR[1] = -.6 + .2 * k.loadK; P.head = [.02 + .3 * k.loadK * lookDown(f), .55 * k.aimK + .25 * (1 - k.aimK) - .15 * k.loadK, -.15 * k.aimK]; if (k.aimK > .5) P.elbowR = [1, .1, .4]; return P; }
// Lying down. land.js lays the figure flat by itself (it tips him forward about his feet), so this is posed as if he stood: "up" here is forward on the ground and "forward" is down into it.
const PRONE = {aimP: [.14, 1.36, -.12], aimD: norm([-.03, 1, -.04]), rdyP: [.2, 1.1, -.14], rdyD: norm([-.1, 1, -.04]), lodP: [.3, .75, -.13], lodD: norm([-.2, 1, 0]), back: [0, -1, 0], up: [0, 0, -1], gf: [0, 0, -1], box: [.25, .98, -.05], mouth: [.03, 1.58, -.16], cap: [.2, 1.0, -.14], grip: .5, grip2: .5, hold: .55};
function fireProne(f) { const P = stance(), k = round(P, f, PRONE); P.head = [-.95 + .5 * k.loadK, .25 * k.aimK, 0]; P.spine = [-.22 + .08 * k.loadK, .12 * k.loadK, 0]; P.footL = [-.2, .1, .02]; P.footR = [.16, .09, .0]; P.pitchL = P.pitchR = 1.1; P.toeL = .5; P.toeR = -.5; P.elbowL = [-.5, -.3, -1]; P.elbowR = [.6, -.3, -1]; P.prop = null; return P; }

// Falling. k runs from the hit to lying still. The body goes over about its feet, but the knees give first and the arms and the musket go their own way. 0 and 1 fall on the back, 2 and 3 on the face.
function fall(kind) { return k => { const P = stance(), e = k * k, back = kind < 2, sgn = back ? -1 : 1, buckle = Math.sin(PI * Math.min(1, k * 1.25)) * (kind === 3 ? .42 : .2), fl = sm(0, .3, k), rest = sm(.55, 1, k);
  P.rootR = [sgn * 1.5 * (kind === 3 ? sm(.25, 1, k) ** 1.5 : e), kind === 1 ? 1.1 * sm(0, .8, k) : 0, kind === 1 ? .5 * rest : 0]; P.hip = [0, -.012 - buckle, back ? .06 * fl : -.04 * fl];
  P.spine = [back ? -.45 * fl + .35 * rest : .3 * fl - .1 * rest + (kind === 3 ? .5 * Math.sin(PI * k) : 0), kind === 1 ? -.5 * fl : .1 * rest, kind === 2 ? .12 * rest : 0]; P.head = [back ? -.4 * fl + .2 * rest : -.3 * rest, .5 * rest * (kind % 2 ? -1 : 1), .2 * rest];
  if (back) { P.handL = lerp3([-.3, 1.0, -.1], kind ? [-.2, 1.2, -.18] : [-.62, 1.5, .1], fl); P.handR = lerp3([.3, 1.0, -.1], kind ? [.6, 1.05, .08] : [.55, 1.72, .08], fl); P.footL = [-.14 - .1 * rest, .08, -.02 * rest + .04]; P.footR = kind ? [.12, .08 + .25 * rest, .02] : [.2, .08, .04]; if (kind) P.kneeR = [.9, 0, -1]; P.pitchL = P.pitchR = -.3 * rest; P.toeL = .7 * rest; P.toeR = -.7 * rest; }
  else { P.handL = lerp3([-.3, 1.0, -.1], kind === 3 ? [-.1, 1.15, -.1] : [-.3, 1.8, -.1], fl); P.handR = lerp3([.3, 1.0, -.1], kind === 3 ? [.42, 1.3, -.12] : [.2, 1.62, -.12], fl); P.footL = [-.2 * rest - .1, .08 + .02 * rest, -.02]; P.footR = [.13, .08 + (kind === 3 ? .22 : .0) * rest, -.02]; if (kind === 3) P.kneeR = [1, 0, -.6]; P.pitchL = P.pitchR = 1.1 * rest; P.elbowL = [-1, 0, -.3]; P.elbowR = [1, 0, -.3]; }
  // the musket leaves his hands and comes to rest on the ground beside him
  const g0 = [.225, .8, -.02], g1 = back ? [.55, .3, .1] : [.5, .4, -.1]; P.gun = {p: lerp3(g0, g1, sm(.05, .6, k)), d: norm(lerp3([0, 1, .03], back ? [.3, 1, .08] : [-.35, 1, -.06], sm(.05, .6, k))), f: [0, 0, back ? 1 : -1]};
  return P; }; }

function soldierClips() {
  const R = man, c = (n, fr, loop, fn) => R.clip(n, fr, loop, f => pose(fn(f)));
  c('stand', 1, false, () => shoulder(stance()));
  c('march', 24, true, f => { const P = shoulder(gait(stance(), f, {A: .33, st: .62, lift: .1, bob: .028, lean: .04})); swing(P, f, -1, .2, .08); P.gun.p = add(P.gun.p, P.hip); P.handR = add(P.handR, P.hip); return P; });
  // the double-quick: a jog with the piece at the trail, held at the balance in the right hand, muzzle forward
  c('quick', 24, true, f => { const P = gait(stance(), f, {A: .43, st: .5, lift: .2, bob: .04, lean: .16, up: .03}); swing(P, f, -1, .26, .55); const h = [.27, .93 + P.hip[1], -.06 + .05 * Math.cos(TAU * f)], d = norm([0, .22, -.975]); P.handR = h; P.gun = {p: sub(h, mul(d, .62)), d}; return P; });
  // the charge: running, the bayonet levelled
  c('charge', 24, true, f => { const P = gait(stance(), f, {A: .52, st: .42, lift: .3, bob: .05, lean: .3, up: .05, twist: .6}), b = .03 * Math.sin(2 * TAU * f), g = P.gun = {p: [.2, 1.0 + P.hip[1] + b, .26], d: norm([-.2, .1, -.97])}; P.handR = along(g, .3); P.handL = along(g, .74); P.head = [-.22, 0, 0]; return P; });
  c('fire', 80, true, fireStand); c('kneel', 80, true, fireKneel); c('prone', 48, true, fireProne);
  // serving a gun: standing clear, ramming, bent over the trail, carrying
  c('crew', 1, false, () => { const P = stance(); P.footL = [-.14, .08, .01]; P.footR = [.14, .08, .01]; P.handL = [-.12, .92, .17]; P.handR = [.12, .93, .17]; return P; });
  c('ram', 24, true, f => { const P = stance(), r = .5 - .5 * Math.cos(TAU * f), hx = -.63 - 1.4 * r; P.footL = [-.38, .08, -.02]; P.footR = [.3, .08, .06]; P.toeL = .5; P.toeR = -.3; P.hip = [-.1 - .2 * r, -.1 - .05 * r, -.05]; P.hipR = [.1, .25, 0]; P.spine = [.22, .3, .18 * r]; P.head = [0, .5, 0];
    P.prop = {p: [hx + 2.62, 1.1, -.6], d: [-1, 0, 0], s: 2.62, f: [0, 1, 0]}; P.handL = [clamp(hx + .75, -.62, -.1), 1.1, -.6]; P.handR = [clamp(hx + 1.5, -.05, .5), 1.1, -.6]; return P; });
  c('trail', 1, false, () => { const P = stance(); P.footL = [-.12, .08, -.2]; P.footR = [.14, .08, .22]; P.hip = [0, -.14, .02]; P.hipR = [.3, 0, 0]; P.spine = [.5, 0, 0]; P.head = [-.55, 0, 0]; P.handL = [-.09, .72, -.5]; P.handR = [.09, .74, -.5]; return P; });
  const carry = P => { P.handL = [-.05, 1.08 + P.hip[1], -.3]; P.handR = [.05, 1.24 + P.hip[1], -.31]; return P; };
  c('carry', 1, false, () => carry(stance())); c('carrywalk', 24, true, f => carry(gait(stance(), f, {A: .31, st: .62, lift: .09, bob: .026, lean: .05, twist: .5})));
  // falling four ways, throwing himself flat, ducking, a hurt man walking, getting over a fence
  for (let i = 0; i < 4; i++) c('fall' + i, 20, false, fall(i));
  c('flat', 12, false, k => { const P = stance(); P.head = [-.7 * k, 0, 0]; P.spine = [-.15 * k, 0, 0]; P.handL = lerp3([-.25, .95, -.05], [-.22, 1.7, -.12], k); P.elbowL = [-1, -.2, -.5]; const g = P.gun = {p: lerp3([.225, .8, -.02], [.3, 1.05, -.1], k), d: [0, 1, 0], f: [0, 0, -1]}; P.handR = along(g, .5); P.footL = [-.2 * k - .1, .08, 0]; P.footR = [.1 + .1 * k, .08, 0]; P.pitchL = P.pitchR = 1.1 * k; return P; });
  c('duck', 1, false, () => { const P = stance(); P.hip = [0, -.36, .05]; P.hipR = [.35, 0, 0]; P.spine = [.5, 0, 0]; P.head = [-.5, 0, 0]; P.footL = [-.16, .08, -.14]; P.footR = [.16, .08, .16]; P.pitchR = .5; const g = P.gun = {p: [.3, .6, .12], d: norm([-.5, .3, -.8])}; P.handR = along(g, .3); P.handL = along(g, .72); return P; });
  c('hurt', 24, true, f => { const P = gait(stance(), f, {A: .2, st: .68, lift: .05, bob: .03, lean: .42, twist: .4, sink: .04}); P.handL = [.12, 1.02 + P.hip[1], -.2]; P.head = [.25, 0, .1]; P.spine[2] = .08; return P; });
  c('climb', 24, true, f => { const P = stance(), a = Math.max(0, Math.sin(TAU * f)), b = Math.max(0, Math.sin(TAU * f + PI)), d = norm([0, .5, -.87]); P.footL = [-.12, .08 + .5 * a, -.22 * a + .05]; P.footR = [.12, .08 + .5 * b, -.22 * b + .05]; P.kneeL = [-.5, .2, -1]; P.kneeR = [.5, .2, -1]; P.hip = [0, -.08, -.05]; P.hipR = [.3, 0, 0]; P.spine = [.3, 0, 0]; P.head = [-.4, 0, 0]; P.handL = [-.2, .98, -.42]; const h = [.3, .95, -.1]; P.handR = h; P.gun = {p: sub(h, mul(d, .62)), d}; return P; });
  // an officer with his sword at the carry and pointing the way, a drummer, a man with nothing in his hands
  const sword = (P, up) => { P.handR = up ? [.3, 1.5 + P.hip[1], -.32] : [.24, .93 + P.hip[1], -.1]; P.prop = {p: P.handR, d: up ? norm([-.1, .75, -.65]) : norm([0, 1, .16]), f: [1, 0, 0]}; P.handL = [-.22, .96 + P.hip[1], -.06]; return P; };
  c('officer', 1, false, () => sword(stance())); c('lead', 24, true, f => sword(gait(stance(), f, {A: .33, st: .62, lift: .1, bob: .028, lean: .06, twist: .5}), true));
  const drum = (P, f) => { const a = Math.sin(TAU * f * 4), b = Math.sin(TAU * f * 4 + 2.1); P.handL = [-.2, 1.0 + P.hip[1] + .05 * Math.max(0, a), -.3]; P.handR = [.02, .99 + P.hip[1] + .05 * Math.max(0, b), -.34]; P.elbowL = [-1, -.3, .4]; P.elbowR = [1, -.3, .4]; return P; };
  c('drum', 24, true, f => drum(stance(), f)); c('drumwalk', 24, true, f => drum(gait(stance(), f, {A: .31, st: .62, lift: .09, bob: .026, lean: .03, twist: .3}), f));
  c('idle', 1, false, () => { const P = stance(); P.spine = [.1, 0, 0]; P.head = [.16, .1, 0]; return P; });
}

// The mesh of a soldier at one of three details. u: Union (dark blue sack coat, sky-blue trousers, forage cap) or Confederate (short gray or butternut jacket, slouch hat).
function soldier(u, d) {
  const b = Build(d), B = man.B, sd = (a, c, e) => [a, c, e], coat = u ? '#1c2742' : '#74736f', legs = u ? '#6c86a9' : '#756c60', cap = u ? '#19223b' : '#72706b', felt = u ? '#27231f' : '#5e5040', leather = '#1e1b18', skinC = '#c59c7d', hair = '#3d2c1e', wood = '#5b3d26', steel = '#a3a39d';
  const cl = u ? 3 : 1, kepi = u ? .82 : .3, pack = u ? .3 : .1, hem = u ? .77 : .9;
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const x = s * .095;
    b.pipe([[x, .95, 0, .1, .108, .55, .9, B.pel], [x, .84, 0, .097, .102, 0, .95, B.pel, 1], [x, .66, 0, .084, .09, 0, 1, 0, 0], [x, .49, 0, .07, .076, .5, 1, B['sh' + k]]], sd(8, 5, 3), {c: legs, bone: B['th' + k], dye: cl});
    b.pipe([[x, .49, 0, .07, .076, .5, 1, B['th' + k]], [x, .34, .012, .068, .074, 0, 1, 0, 0], [x, d > 1 ? .02 : .13, 0, .058, .062, 0, d > 1 ? .45 : .92], [x, .09, 0, .062, .066, 0, .8, 0, 0]], sd(8, 5, 3), {c: legs, bone: B['sh' + k], dye: cl});
    b.pipe([[x, .05, .085, .034, .042], [x, .052, .03, .043, .048, 0, 1, 0, 0], [x, .04, -.09, .046, .036, 0, 1, 0, 0], [x, .03, -.165, .034, .022]], sd(6, 3, 3), {c: leather, bone: B['ft' + k], ends: 3, ref: [1, 0, 0], d: 1});
    b.pipe([[s * .215, 1.455, 0, .03, .036, .3, 1, B.tor, 0], [s * .225, 1.415, 0, .06, .066, .2, 1, B.tor], [s * .229, 1.28, 0, .056, .06, 0, .96, 0, 0], [s * .232, 1.14, 0, .049, .053, .5, .96, B['fa' + k]]], sd(8, 5, 3), {c: coat, bone: B['ua' + k], dye: cl, ends: 1});
    b.pipe([[s * .232, 1.14, 0, .049, .053, .5, .96, B['ua' + k]], [s * .237, 1.0, 0, .046, .049, 0, 1, 0, 0], [s * .241, .915, 0, .042, .046, 0, .9]], sd(8, 5, 3), {c: coat, bone: B['fa' + k], dye: cl, ends: d > 1 ? 2 : 0});
    b.pipe([[s * .242, .92, 0, .03, .038], [s * .244, .84, -.005, .036, .03, 0, 1, 0, 0], [s * .244, .775, -.012, .022, .02]], sd(6, 3, 0), {c: skinC, bone: B['ha' + k], dye: 4, ends: 2, d: 1});
  }
  // the coat: a loose sack coat to the thigh, or a jacket that stops at the belt
  b.pipe([[0, hem, 0, u ? .205 : .19, u ? .155 : .14, 0, .82, B.pel], [0, .9, 0, .192, .145, 0, .9, B.pel, u ? 1 : -1], [0, 1.03, 0, .176, .128, .5, .95, B.pel], [0, 1.18, -.005, .19, .132, 0, 1, 0, 0], [0, 1.33, -.008, .205, .138], [0, 1.43, 0, .2, .118, 0, 1, 0, 1], [0, 1.475, .004, .085, .08]], sd(10, 6, 4), {c: coat, bone: B.tor, dye: cl, ends: d > 1 ? 2 : 0});
  b.pipe([[0, 1.0, 0, .183, .134, .5, 1, B.pel], [0, 1.05, 0, .182, .133, .5, 1, B.pel]], sd(10, 5, 0), {c: leather, bone: B.tor, d: 1}); b.box([0, 1.025, -.136], [.055, .04, .012], {c: '#b3903f', bone: B.tor, d: 0, gloss: .6});
  // head, hair, some beards, and the cap or the hat
  b.pipe([[0, 1.455, .002, .05, .054, .5, .9, B.tor], [0, 1.53, .002, .047, .052, 0, .85]], 7, {c: skinC, bone: B.head, dye: 4, d: 0});
  b.pipe([[0, 1.5, -.012, .04, .046, 0, .85], [0, 1.545, -.016, .061, .07, 0, .95], [0, 1.6, -.013, .072, .087, 0, 1, 0, 1], [0, 1.665, -.006, .076, .09], [0, 1.725, 0, .066, .08, 0, 1, 0, 1], [0, 1.756, 0, .03, .036, 0, 1, 0, 0]], sd(8, 5, 4), {c: skinC, bone: B.head, dye: 4, ends: 3});
  b.pipe([[0, 1.565, .026, .068, .08], [0, 1.655, .022, .08, .09, 0, 1, 0, 0], [0, 1.735, .012, .068, .08]], 8, {c: hair, bone: B.head, dye: 5, ends: 2, d: 0});
  b.pipe([[0, 1.495, -.03, .042, .05], [0, 1.555, -.03, .066, .074, 0, 1, 0, 0], [0, 1.6, -.02, .0745, .085]], 8, {c: hair, bone: B.head, dye: 5, vary: 1.45, ends: 1, d: 0});
  b.box([0, 1.625, -.098], [.026, .05, .03], {c: skinC, bone: B.head, dye: 4, d: 0, tilt: -.25});
  b.pipe([[0, 1.69, -.004, .088, .101], [0, 1.72, -.008, .087, .098, 0, 1, 0, 1], [0, 1.795, -.045, .07, .074]], sd(8, 5, 4), {c: cap, bone: B.head, dye: cl, vary: kepi, ends: 2});
  b.pipe([[0, 1.698, -.085, .078, .007], [0, 1.688, -.15, .062, .006, 0, 1, 0, 0], [0, 1.684, -.178, .03, .005]], sd(6, 4, 0), {c: leather, bone: B.head, vary: kepi, ends: 2, ref: [1, 0, 0], d: 1, gloss: .3});
  b.pipe([[0, 1.705, 0, .1, .115], [0, 1.69, 0, .19, .2, 0, .9], [0, 1.682, 0, .192, .202, 0, .7, 0, 0], [0, 1.69, 0, .1, .115, 0, .6, 0, 0]], sd(10, 6, 4), {c: felt, bone: B.head, dye: 6, vary: -kepi});
  b.pipe([[0, 1.7, 0, .094, .108], [0, 1.775, 0, .086, .1, 0, 1, 0, 1], [0, 1.815, .005, .062, .078]], sd(8, 5, 4), {c: felt, bone: B.head, dye: 6, vary: -kepi, ends: 2});
  // what he carries: cartridge box and its sling, cap pouch, haversack and canteen, a knapsack with a rolled blanket or a blanket roll worn across the body
  b.box([.13, .93, .15], [.17, .14, .065], {c: leather, bone: B.pel, role: 1, d: 1, yaw: -.3}); b.box([.11, 1.0, -.14], [.07, .06, .03], {c: leather, bone: B.pel, role: 1, d: 0});
  const sling = (pts, w, o) => b.band(pts.map(p => [...p, p[0] * 1.2, .15, p[2] * 2.2]), w, o);
  sling([[.16, .98, .13], [.19, 1.06, .02], [.15, 1.18, -.11], [.02, 1.3, -.145], [-.1, 1.4, -.1], [-.14, 1.455, 0], [-.09, 1.4, .11], [.03, 1.25, .145], [.14, 1.05, .14]], .05, {c: u ? leather : '#cfc8b4', bone: B.tor, role: 1, d: 0});
  b.box([-.215, .84, .03], [.05, .24, .22], {c: u ? '#24211f' : '#b8b09a', bone: B.pel, role: 5, d: 1}); sling([[-.2, .95, .05], [-.2, 1.06, 0], [-.15, 1.2, -.11], [-.02, 1.33, -.143], [.1, 1.42, -.09], [.14, 1.458, 0], [.09, 1.4, .11], [-.04, 1.25, .145], [-.17, 1.05, .12]], .035, {c: u ? '#24211f' : '#b8b09a', bone: B.tor, role: 5, d: 0});
  b.pipe([[-.2, .93, .1, .02, .02], [-.225, .93, .1, .085, .085], [-.255, .93, .1, .085, .085], [-.28, .93, .1, .02, .02]], sd(8, 0, 0), {c: u ? '#5f6875' : '#7b6b55', bone: B.pel, role: 5, d: 0, ends: 3, ref: [0, 1, 0]});
  b.box([0, 1.2, .205], [.31, .33, .11], {c: leather, bone: B.tor, role: 1, vary: pack, d: 1}); b.pipe([[-.17, 1.4, .2, .055, .055], [.17, 1.4, .2, .055, .055]], sd(7, 4, 0), {c: '#7f7d78', bone: B.tor, role: 1, vary: pack, d: 1, ends: 3, ref: [0, 1, 0], dye: 3});
  { const pts = []; for (let i = 0; i <= 12; i++) { const a = i / 12 * TAU, x0 = Math.cos(a) * .2, t = Math.sin(a); pts.push([x0 * .92 - .01, 1.19 - x0 * 1.25, t * .168, .058, .058, 0, 1, 0, i % 2 ? 0 : 2]); } b.pipe(pts, sd(6, 3, 0), {c: u ? '#6b6a66' : '#74695a', bone: B.tor, role: 1, vary: -(pack + .25), d: 1, dye: 3, ref: [.6, .8, 0]}); }
  // the musket: a rifle-musket of 56 inches with its bayonet
  const G = {bone: B.gun, role: 1};
  b.pipe([[0, 0, .022, .019, .058], [0, .07, .016, .02, .054, 0, 1, 0, 0], [0, .3, 0, .018, .026], [0, .42, -.004, .022, .03, 0, 1, 0, 0], [0, .62, -.004, .017, .021, 0, 1, 0, 0], [0, 1.06, -.003, .014, .017]], sd(6, 4, 3), {...G, c: wood, ends: 3});
  b.pipe([[0, .4, -.024, .012, .012], [0, 1.42, -.015, .009, .009]], sd(6, 3, 3), {...G, c: steel, gloss: 1, ends: 2}); b.box([.022, .42, -.012], [.012, .12, .03], {...G, c: steel, gloss: 1, d: 0}); for (const y of [.66, .9, 1.05]) b.pipe([[0, y, -.01, .019, .024], [0, y + .025, -.01, .019, .024]], 6, {...G, c: steel, gloss: 1, d: 0});
  b.pipe([[0, 1.39, -.034, .008, .008], [0, 1.45, -.04, .009, .004, 0, 1, 0, 0], [0, 1.87, -.034, .0025, .002]], sd(5, 3, 3), {...G, c: '#b9b9b4', gloss: 1, vary: 1.7, ends: 2});
  // the rod in his hand while he rams (a gunner's rammer is the same rod made longer), an officer's sword and sash, a drum and its sticks
  b.pipe([[0, 0, 0, .0075, .0075], [0, .93, 0, .0075, .0075, 0, 1, 0, 1], [0, .94, 0, .012, .012, 0, 1, 0, 1], [0, 1, 0, .012, .012]], sd(5, 3, 3), {bone: B.prop, c: '#8f8c84', role: 6, ends: 3});
  b.pipe([[0, -.13, 0, .014, .017], [0, -.02, 0, .014, .017]], 5, {bone: B.prop, c: '#2a2420', role: 2, ends: 3, d: 1}); b.pipe([[0, -.02, 0, .05, .014], [0, 0, 0, .05, .014]], 5, {bone: B.prop, c: '#b3903f', role: 2, ends: 3, d: 1, gloss: .6});
  b.pipe([[0, 0, 0, .013, .004], [0, .5, .01, .011, .003, 0, 1, 0, 0], [0, .86, .04, .003, .002]], sd(4, 3, 3), {bone: B.prop, c: '#c4c4be', role: 2, gloss: 1, ends: 2});
  b.pipe([[0, 1.045, 0, .187, .138, .5, 1, B.pel], [0, 1.1, 0, .186, .136, .5, 1, B.pel]], sd(10, 6, 0), {c: '#8e1f2a', bone: B.tor, role: 2, d: 1}); b.pipe([[-.2, .98, .03, .016, .02], [-.26, .5, .12, .012, .014]], sd(5, 3, 0), {c: '#3a3833', bone: B.pel, role: 2, d: 1, gloss: .5, ends: 3});
  { const a = [-.2, .76, -.15], c = [-.07, 1.0, -.27], t = norm(sub(c, a)), o = {bone: B.pel, role: 3, ref: [1, 0, 0]}; if (d) b.pipe([[...a, .19, .19], [...c, .19, .19]], sd(0, 6, 0), {...o, c: '#a5743a', ends: 3, d: 1}); else { b.pipe([[...a, .19, .19], [...add(a, mul(t, .03)), .19, .19]], 12, {...o, c: '#8e1f2a', ends: 1}); b.pipe([[...add(a, mul(t, .03)), .185, .185], [...sub(c, mul(t, .03)), .185, .185]], 12, {...o, c: '#b3903f', gloss: .4}); b.pipe([[...sub(c, mul(t, .03)), .19, .19], [...c, .19, .19]], 12, {...o, c: '#8e1f2a'}); b.pipe([[...c, .18, .18], [...add(c, mul(t, .002)), .001, .001]], 12, {...o, c: '#d8d0bc'}); }
    for (const [s, k] of [[-1, 'L'], [1, 'R']]) b.pipe([[s * .244, .82, -.01, .006, .006], [s * .2, .76, -.2, .005, .005]], 3, {bone: B['ha' + k], c: '#7a5a38', role: 3, ends: 3, d: 1}); }
  return b.done();
}

// ---------- drawing them: one shader for every figure, reading each bone's turn and place from the table ----------
const VERT = `uniform sampler2D vat;
attribute vec3 skin;attribute vec4 tag,anim;attribute vec3 color;
varying vec3 vN,vW,vC;varying float vG,vFar;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void bone(float b,float row,out vec4 q,out vec4 p){int x=int(b+.5)*2,r=int(row);float f=fract(row);q=normalize(mix(texelFetch(vat,ivec2(x,r),0),texelFetch(vat,ivec2(x,r+1),0),f));p=mix(texelFetch(vat,ivec2(x+1,r),0),texelFetch(vat,ivec2(x+1,r+1),0),f);}
void posed(float b,out vec4 q,out vec4 p){bone(b,anim.x,q,p);if(anim.z<.999){vec4 q2,p2;bone(b,anim.y,q2,p2);if(dot(q,q2)<0.)q2=-q2;q=normalize(mix(q2,q,anim.z));p=mix(p2,p,anim.z);}}
void main(){float seed=fract(anim.w),role=floor(anim.w+.001),s2=fract(seed*7.31),vy=tag.y,rc=tag.z;
 bool show=true;if(vy>1.)show=s2<vy-1.;else if(vy>0.)show=seed<vy;else if(vy<-1.)show=s2>=-vy-1.;else if(vy<0.)show=seed>=-vy;
 if(rc>.5){if(rc<1.5)show=show&&role<.5;else if(rc<2.5)show=show&&role>.5&&role<1.5;else if(rc<3.5)show=show&&role>1.5&&role<2.5;else if(rc<5.5)show=show&&(role<.5||role>1.5&&role<2.5);else show=show&&role<.5;}
 if(!show){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec4 q,p;posed(skin.x,q,p);vec3 P=qr(q,position)*p.w+p.xyz,N=qr(q,normal);
 if(skin.z>.01){vec4 q2,p2;posed(skin.y,q2,p2);P=mix(P,qr(q2,position)*p2.w+p2.xyz,skin.z);N=mix(N,qr(q2,normal),skin.z);}
 vec4 w=instanceMatrix*vec4(P,1.);vW=w.xyz;vN=normalize(mat3(instanceMatrix)*N);
 #ifndef LKDEPTH
 vec3 c=color;float dv=fract(seed*17.31),dw=fract(seed*41.7),dx=fract(seed*91.3),dye=tag.x;
 if(dye>.5&&dye<1.5){c*=dv<.42?vec3(1.):dv<.8?vec3(1.02,.84,.6):vec3(.72,.66,.58);c*=.82+.36*dw;}
 else if(dye<2.5&&dye>1.5){c=(dv<.5?vec3(.115,.05,.024):dv<.74?vec3(.2,.075,.03):dv<.9?vec3(.03,.024,.021):vec3(.34,.33,.31))*(.8+.4*dw)*(color.r+.5);}
 else if(dye>2.5&&dye<3.5)c*=.84+.32*dv;
 else if(dye>3.5&&dye<4.5)c*=mix(vec3(.82,.74,.68),vec3(1.08,1.04,1.),dx);
 else if(dye>4.5&&dye<5.5)c*=dx<.35?vec3(.45,.4,.36):dx<.7?vec3(1.,.9,.8):dx<.88?vec3(1.9,1.5,1.1):vec3(2.6,2.5,2.4);
 else if(dye>5.5)c*=dw<.4?vec3(1.):dw<.7?vec3(.55,.52,.5):vec3(1.25,1.2,1.1);
 vC=c;vG=tag.w;
 #endif
 vec4 m=viewMatrix*w;vFar=-m.z;gl_Position=projectionMatrix*m;}`;
const FRAG = `uniform vec3 sun,sunC,amb,fogC;uniform float fogD;uniform vec4 lkFl[4];varying vec3 vN,vW,vC;varying float vG,vFar;
#include <mist_pars>
#include <lk_pars>
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vW);float d=dot(n,sun),sh=lkShade(vW,n),l=max(0.,d)*sh;
 vec3 c=vC*(amb*(.7+.3*n.y)+sunC*(l+.06*max(0.,-d)));
 float rim=pow(1.-max(0.,dot(n,v)),3.)*.22;c+=vC*amb*rim;
 if(vG>0.){vec3 h=normalize(v+sun);c+=sunC*pow(max(0.,dot(n,h)),40.)*vG*sh*.9+amb*vG*.25*pow(1.-max(0.,dot(n,v)),2.);}
 for(int i=0;i<4;i++){if(lkFl[i].w<=0.)continue;vec3 e=lkFl[i].xyz-vW;float dd=dot(e,e);c+=vC*vec3(1.,.6,.25)*lkFl[i].w*max(0.,dot(n,e)*inversesqrt(dd+.01)+.3)/(1.+dd*.03);}
 gl_FragColor=vec4(mix(c,fogC,1.-exp(-vFar*vFar*fogD*fogD-mistT(vW))),1.);
 #include <colorspace_fragment>
}`;

function figures({K, LU, share, casters, twin, getQ}) {
  const U = K.U, cam = K.cam, HT = K.HT;
  soldierClips();
  const mk = rig => share(new T.ShaderMaterial({uniforms: {vat: {value: rig.texture()}, sun: U.sun, sunC: U.sunC, amb: U.amb, fogC: U.fogC, fogD: U.fogD, mist: U.mist}, vertexShader: VERT, fragmentShader: FRAG, side: T.DoubleSide}));
  const manM = mk(man), sets = {}, counts = {}, all = [];
  const crowd = (key, g, mat, cap, cast) => { const m = new T.InstancedMesh(g, mat, cap), a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('anim', a); m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.frustumCulled = false; m.count = 0; m.userData = {deep: twin(mat), cast, key, anim: a, cap, tris: g.userData.tris}; casters.add(m); all.push(m); counts[key] = 0; return m; };
  for (const u of [1, 0]) { const k = u ? 'u' : 'c'; sets[k] = [crowd(k + 0, soldier(u, 0), manM, 420, true), crowd(k + 1, soldier(u, 1), manM, 3200, true), crowd(k + 2, soldier(u, 2), manM, 7000, false)]; }
  const mat4 = new T.Matrix4(), v3 = new T.Vector3(), s3 = new T.Vector3(), qy = new T.Quaternion(), vx = new T.Vector3(), vy = new T.Vector3(), UP = new T.Vector3(0, 1, 0), fw = new T.Vector3();
  const R = man, row = (n, ph) => R.row(n, ph), standRow = R.clips.stand.start;
  let fine2 = 0, mid2 = 0, midS = 2.6, debug = null;
  function put(m, x, y, z, q, s, r, base, how, seed, role) { const c = counts[m.userData.key]; if (c >= m.userData.cap) return; counts[m.userData.key] = c + 1; m.setMatrixAt(c, mat4.compose(v3.set(x, y, z), q, s3.set(s, s, s))); const a = m.userData.anim.array, j = c * 4; a[j] = r; a[j + 1] = base; a[j + 2] = how; a[j + 3] = role + Math.min(.999, Math.max(0, seed)); }
  const lodOf = (set, x, y, z, s) => { const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z, d2 = dx * dx + dy * dy + dz * dz; return set[d2 < fine2 && s < 1.6 ? 0 : s < midS && (s > 1.02 || d2 < mid2) ? 1 : 2]; };
  const mounts = M_.mounts ? M_.mounts({K, LU, share, twin, crowd, sets, mk, put, lodOf}) : null;
  // A shadow does not need the finest shape: each crowd throws the shadow of the next simpler one.
  for (const k in sets) for (let i = 0; i < 2; i++) { const m = sets[k][i], nx = sets[k][i + 1]; if (!nx || nx === m) continue; const g = new T.BufferGeometry(); for (const q in nx.geometry.attributes) if (q !== 'anim') g.setAttribute(q, nx.geometry.attributes[q]); g.setIndex(nx.geometry.index); g.setAttribute('anim', m.userData.anim); m.userData.shadowGeo = g; }
  // One man from land.js: [pose, moment, his own number, how far into the pose]. Which movement that is here:
  const FOOT = ['stand', 'march', 'fire', 'kneel', 'charge', 'crew', 'ram', 'trail', 'carrywalk', 'carry', 'quick', 'prone', null, 'duck', 'hurt', 'climb'];
  function foot(k, x, y, z, q, s, ps, ph, seed, how) {
    let key = k, role = 0; if (k === 'p') { key = 'c'; role = 3; } const set = sets[key], m = lodOf(set, x, y, z, s); let r, base = standRow, h = how;
    if (ps === 12) { // fallen or thrown flat: how far over land.js has tipped him tells which
      vx.set(1, 0, 0).applyQuaternion(q); vy.set(0, 1, 0).applyQuaternion(q); const yaw = Math.atan2(-vx.z, vx.x), ang = Math.atan2(-vy.x * vx.z + vy.z * vx.x, vy.y);
      if (how < .999 || Math.abs(ang) > 1.45) { const kind = (ang > 0 ? 0 : 2) + (HT[(seed * 977 | 0) % 2000] < .5 ? 0 : 1); r = row('fall' + kind, how); q = qy.setFromAxisAngle(UP, yaw); h = 1; }
      else { r = row('flat', Math.min(1, Math.abs(ang) / 1.4)); h = 1; }
    } else if (role === 3) { r = row('idle', 0); h = 1; }
    else { const n = FOOT[ps] || 'stand'; r = row(n, ph); if (ps === 0) h = 1; if (ps >= 5 && ps <= 9) base = R.clips.crew.start; }
    put(m, x, y, z, q, s, r, base, h, seed, role);
    // beside each colour: an officer with his sword and a drummer. land.js places the colour-bearer; these two stand by him.
    if ((ps === 8 || ps === 9) && seed === .3 && role === 0) { vx.set(1, 0, 0).applyQuaternion(q); fw.set(0, 0, -1).applyQuaternion(q); const go = ps === 8;
      let ox = x - vx.x * 1.5 * s + fw.x * .4 * s, oz = z - vx.z * 1.5 * s + fw.z * .4 * s; put(lodOf(set, ox, y, oz, s), ox, K.Y(ox, oz), oz, q, s, row(go ? 'lead' : 'officer', ph), standRow, 1, .37, 1);
      ox = x + vx.x * 1.6 * s - fw.x * 1.7 * s; oz = z + vx.z * 1.6 * s - fw.z * 1.7 * s; put(lodOf(set, ox, y, oz, s), ox, K.Y(ox, oz), oz, q, s, row(go ? 'drumwalk' : 'drum', ph), standRow, 1, .61, 2); }
    return true;
  }
  function manAt(k, x, y, z, q, s, ps, ph, seed, how) {
    if (k === 'u' || k === 'c' || k === 'p') return foot(k, x, y, z, q, s, ps, ph, seed, how);
    return mounts ? mounts.place(k, x, y, z, q, s, ps, ph, seed, how) : false;
  }
  return {man: manAt, begin() { for (const k in counts) counts[k] = 0; const Qy = getQ(), zoom = clamp((K.mode === 'ground' ? 58 : 45) / cam.fov, 1, 3), f = 58 * Qy.fine * zoom; fine2 = f * f; mid2 = (140 * zoom) ** 2; midS = Qy.mid; },
    end() { if (debug) debug(put, sets, row); for (const m of all) { m.count = counts[m.userData.key]; m.visible = m.count > 0; if (m.count) { m.instanceMatrix.needsUpdate = true; m.userData.anim.needsUpdate = true; } } },
    count: () => all.reduce((s, m) => s + m.count, 0), quality() {}, sets, all, rig: man, rigOf: k => mounts && mounts.rigOf(k) || man, row, set debug(f) { debug = f; }, tris: () => Object.fromEntries(all.map(m => [m.userData.key, m.userData.tris]))};
}

// ---------- horse and rider ----------
const HB = ['body', 'neck', 'head', 'tail', 'FLu', 'FLl', 'FLh', 'FRu', 'FRl', 'FRh', 'HLu', 'HLl', 'HLh', 'HRu', 'HRl', 'HRh', 'seat', 'rtor', 'rhead', 'ruaL', 'rfaL', 'ruaR', 'rfaR', 'sabre', 'carb'];
const HJ = {body: [0, 1.2, 0], neck: [0, 1.36, -.6], head: [0, 1.9, -1.0], tail: [0, 1.32, .84], FLu: [-.17, 1.06, -.56], FLl: [-.17, .62, -.56], FLh: [-.17, .2, -.56], FRu: [.17, 1.06, -.56], FRl: [.17, .62, -.56], FRh: [.17, .2, -.56],
  HLu: [-.18, 1.12, .6], HLl: [-.18, .68, .78], HLh: [-.18, .2, .73], HRu: [.18, 1.12, .6], HRl: [.18, .68, .78], HRh: [.18, .2, .73], seat: [0, 1.58, .06], rtor: [0, 1.62, .08], rhead: [0, 2.17, .07], ruaL: [-.21, 2.08, .07], rfaL: [-.23, 1.81, .07], ruaR: [.21, 2.08, .07], rfaR: [.23, 1.81, .07], sabre: [0, 0, 0], carb: [0, 0, 0]};
const horse = Rig(HB, HB.map(n => HJ[n])); horse.base = 'stand';
const HREST = {FL: [-.17, .2, -.56], FR: [.17, .2, -.56], HL: [-.18, .2, .73], HR: [.18, .2, .73]};
function hpose(P) {
  const F = horse.frame(), B = horse.B, set = (n, q, p, s = 1) => { F[B[n]].q.copy(q); F[B[n]].p = p; F[B[n]].s = s; }, rel = (a, b) => sub(HJ[a], HJ[b]);
  const bq = rot(P.bodyR || [0, 0, 0]), bp = add(HJ.body, P.body || [0, 0, 0]), at = n => add(bp, turn(bq, rel(n, 'body'))); set('body', bq, bp);
  const nq = bq.clone().multiply(rot(P.neck || [0, 0, 0])), np = at('neck'); set('neck', nq, np); const hq = nq.clone().multiply(rot(P.head || [0, 0, 0])), hp = add(np, turn(nq, rel('head', 'neck'))); set('head', hq, hp);
  set('tail', bq.clone().multiply(rot(P.tail || [0, 0, 0])), at('tail'));
  for (const k of ['FL', 'FR', 'HL', 'HR']) { const hind = k[0] === 'H', top = at(k + 'u'), tg = P[k], pole = hind ? [0, 0, 1] : [0, 0, -1], l1 = len(rel(k + 'l', k + 'u')), l2 = len(rel(k + 'h', k + 'l')), [mid, end] = reach(top, tg, l1, l2, pole);
    const q0 = aimDown(rel(k + 'l', k + 'u'), [0, 0, -1]).invert(), q1 = aimDown(rel(k + 'h', k + 'l'), [0, 0, -1]).invert();
    set(k + 'u', aimDown(sub(mid, top), [0, 0, -1]).multiply(q0), top); set(k + 'l', aimDown(sub(end, mid), [0, 0, -1]).multiply(q1), mid); set(k + 'h', rot([P[k + 'p'] || 0, 0, 0]), end); }
  const r = P.rider;
  if (!r) for (const n of ['seat', 'rtor', 'rhead', 'ruaL', 'rfaL', 'ruaR', 'rfaR', 'sabre', 'carb']) set(n, Q(), at('seat'), 0);
  else { const sq = rot([(P.bodyR?.[0] || 0) * .4, 0, 0]), sp = add(at('seat'), [0, r.rise || 0, 0]); set('seat', sq, sp); const tq = sq.clone().multiply(rot(r.spine || [0, 0, 0])), tp = add(sp, turn(sq, rel('rtor', 'seat'))); set('rtor', tq, tp);
    set('rhead', tq.clone().multiply(rot(r.head || [0, 0, 0])), add(tp, turn(tq, rel('rhead', 'rtor'))));
    for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const sh = add(tp, turn(tq, rel('rua' + k, 'rtor'))), tg = add(sp, r['hand' + k]), ep = turn(tq, [s * .6, -.5, .7]), [el, wr] = reach(sh, tg, .27, .25, ep), fr = mul(ep, -1); set('rua' + k, aimDown(sub(el, sh), fr), sh); set('rfa' + k, aimDown(sub(wr, el), fr), el); }
    for (const [n, w] of [['sabre', r.sabre], ['carb', r.carb]]) w ? set(n, aimUp(w.d, w.f || [1, 0, 0]), add(sp, w.p), 1) : set(n, Q(), sp, 0); }
  return F;
}
// A gait: when each hoof comes down (as a share of the stride), how long it stays, how far it reaches and lifts.
function hgait(P, f, g) {
  ['FL', 'FR', 'HL', 'HR'].forEach((k, i) => { const r = HREST[k], ph0 = f - g.off[i], ph = ph0 - Math.floor(ph0); let z, y = 0, pt = 0; if (ph < g.st) z = -g.A + 2 * g.A * ph / g.st; else { const q = (ph - g.st) / (1 - g.st), e = q * q * (3 - 2 * q); z = g.A - 2 * g.A * e; y = g.lift * Math.sin(PI * q) * (k[0] === 'F' ? 1.15 : .85); pt = -1.0 * Math.sin(PI * q); }
    P[k] = [r[0], r[1] + y, r[2] + z + (g.z || 0)]; P[k + 'p'] = pt; });
  return P;
}
const WALK = {off: [.25, .75, 0, .5], st: .62, A: .3, lift: .16}, TROT = {off: [.5, 0, 0, .5], st: .42, A: .34, lift: .24}, GALLOP = {off: [.5, .62, 0, .12], st: .26, A: .55, lift: .36};
const hstand = () => ({FL: HREST.FL, FR: HREST.FR, HL: HREST.HL, HR: HREST.HR, body: [0, 0, 0], bodyR: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], tail: [0, 0, 0]});
const seated = (o = {}) => ({spine: [.03, 0, 0], head: [0, 0, 0], handL: [-.04, .2, -.36], handR: [.2, .08, -.12], ...o});
function horseClips() {
  const c = (n, fr, loop, fn) => horse.clip(n, fr, loop, f => hpose(fn(f)));
  for (const bare of [0, 1]) { const sfx = bare ? '_n' : '', rd = (o) => bare ? null : seated(o);
    c('stand' + sfx, 1, false, () => ({...hstand(), rider: rd()}));
    c('walk' + sfx, 24, true, f => { const P = hgait(hstand(), f, WALK), n = Math.sin(2 * TAU * f); P.body = [0, .012 * Math.cos(2 * TAU * f), 0]; P.bodyR = [0, 0, .012 * Math.sin(TAU * f)]; P.neck = [.07 * n + .05, 0, 0]; P.head = [-.05 * n, 0, 0]; P.tail = [0, 0, .12 * Math.sin(TAU * f)]; P.rider = rd({spine: [.03 + .02 * n, 0, 0], rise: .008 * n}); return P; });
    c('trot' + sfx, 20, true, f => { const P = hgait(hstand(), f, TROT), n = Math.cos(2 * TAU * f); P.body = [0, .03 - .035 * n, 0]; P.neck = [.02, 0, 0]; P.head = [.05 * n, 0, 0]; P.tail = [-.2, 0, .1 * Math.sin(TAU * f)]; P.rider = rd({spine: [.08, 0, 0], rise: .03 * (.5 - .5 * n), handL: [-.04, .22, -.38]}); return P; }); }
  // the gallop: the hind feet come down one after the other, then the fore feet, then all four are in the air; the body rocks and the neck reaches out. The rider carries his sabre at the point.
  const run = (f, armed) => { const P = hgait(hstand(), f, GALLOP), a = TAU * f, rock = .1 * Math.sin(a + .5); P.body = [0, .05 + .07 * Math.sin(a - 1.2), 0]; P.bodyR = [-rock, 0, 0]; P.neck = [.42 + .1 * Math.sin(a + 2), 0, 0]; P.head = [-.3, 0, 0]; P.tail = [-.9 + .1 * Math.sin(a), 0, 0];
    P.rider = seated({spine: [.3 + .05 * Math.sin(a), 0, 0], head: [-.25, 0, 0], rise: .04 * (.5 + .5 * Math.sin(a - 1)), handL: [-.04, .2, -.42], handR: armed ? [.3, .62, -.42] : [.1, .2, -.38], sabre: armed ? {p: [.3, .62, -.42], d: norm([.05, .45, -.9]), f: [1, 0, 0]} : null}); return P; };
  c('gallop', 20, true, f => run(f, true)); c('flee', 20, true, f => run(f, false));
  // standing and firing now and then from the saddle
  c('fire', 48, true, f => { const P = hstand(), up = sm(.78, .86, f) + 1 - sm(.03, .1, f), k = Math.exp(-f * 90); P.neck = [-.04 * k, 0, 0]; const h = lerp3([.2, .1, -.14], [.16, .52, -.3], up), d = norm(lerp3([.1, .5, -.86], [-.02, .03 + .1 * k, -1], up));
    P.rider = seated({spine: [.03 + .05 * up, .12 * up, 0], head: [0, -.1 * up, 0], handR: h, handL: lerp3([-.04, .2, -.36], add(h, mul(d, .3)), up), carb: {p: sub(h, mul(d, .22)), d, f: [0, 1, 0]}}); return P; });
}
function horseMesh(u, d) {
  const b = Build(d), B = horse.B, sd = (a, c, e) => [a, c, e], H = {dye: 2}, body = '#bcbcbc', dark = '#5a5a5a', leather = '#2a211a', coat = u ? '#1c2742' : '#74736f', legs = u ? '#6c86a9' : '#756c60', hat = u ? '#19223b' : '#5e5040', skinC = '#c59c7d', cl = u ? 3 : 1;
  b.pipe([[0, 1.24, -.8, .17, .12, 0, .9], [0, 1.21, -.62, .31, .21], [0, 1.2, -.36, .355, .25, 0, 1, 0, 1], [0, 1.17, .05, .365, .28], [0, 1.2, .4, .33, .26, 0, 1, 0, 0], [0, 1.24, .62, .3, .25], [0, 1.2, .84, .19, .16, 0, .85]], sd(10, 6, 4), {...H, c: body, bone: B.body, ends: 3});
  b.pipe([[0, 1.25, -.6, .27, .15, .5, 1, B.body], [0, 1.6, -.84, .17, .1, 0, 1, 0, 1], [0, 1.9, -1.0, .115, .085, .4, 1, B.head]], sd(8, 5, 4), {...H, c: body, bone: B.neck});
  b.pipe([[0, 1.95, -.96, .09, .085], [0, 1.83, -1.17, .115, .095], [0, 1.6, -1.4, .075, .065, 0, 1, 0, 1], [0, 1.48, -1.5, .058, .055, 0, .7]], sd(8, 5, 4), {...H, c: body, bone: B.head, ends: 3});
  for (const s of [-1, 1]) b.pipe([[s * .06, 1.97, -.98, .03, .02], [s * .075, 2.09, -.97, .008, .008]], 4, {...H, c: body, bone: B.head, d: 1, ends: 2});
  b.pipe([[0, 1.99, -1.01, .05, .02], [0, 1.72, -.84, .09, .025, 0, 1, 0, 0], [0, 1.45, -.62, .07, .02]], sd(4, 3, 0), {...H, c: dark, bone: B.neck, d: 1, ends: 3});
  b.pipe([[0, 1.32, .84, .045, .045], [0, 1.02, 1.0, .07, .07, 0, 1, 0, 1], [0, .55, 1.04, .03, .03]], sd(6, 4, 3), {...H, c: dark, bone: B.tail, ends: 2});
  for (const [s, k] of [[-1, 'L'], [1, 'R']]) { const x = s * .17, hx = s * .18;
    b.pipe([[x, 1.2, -.56, .1, .12, .6, 1, B.body], [x, .9, -.56, .068, .075, 0, 1, 0, 0], [x, .62, -.56, .048, .05, .5, 1, B['F' + k + 'l']]], sd(7, 5, 3), {...H, c: body, bone: B['F' + k + 'u']});
    b.pipe([[x, .62, -.56, .048, .05, .5, .8, B['F' + k + 'u']], [x, .26, -.56, .034, .036, 0, .62], [x, .2, -.56, .045, .046, 0, .6, 0, 0]], sd(6, 4, 3), {...H, c: dark, bone: B['F' + k + 'l']});
    b.pipe([[x, .2, -.56, .042, .044], [x, .02, -.6, .058, .062]], sd(6, 4, 3), {c: '#1b1714', bone: B['F' + k + 'h'], ends: 2});
    b.pipe([[hx, 1.3, .5, .13, .2, .7, 1, B.body], [hx, .96, .66, .075, .11, 0, 1, 0, 0], [hx, .68, .78, .048, .055, .5, 1, B['H' + k + 'l']]], sd(7, 5, 3), {...H, c: body, bone: B['H' + k + 'u']});
    b.pipe([[hx, .68, .78, .048, .055, .5, .8, B['H' + k + 'u']], [hx, .26, .735, .034, .038, 0, .62], [hx, .2, .73, .045, .048, 0, .6, 0, 0]], sd(6, 4, 3), {...H, c: dark, bone: B['H' + k + 'l']});
    b.pipe([[hx, .2, .73, .042, .044], [hx, .02, .7, .058, .062]], sd(6, 4, 3), {c: '#1b1714', bone: B['H' + k + 'h'], ends: 2});
    // the rider's leg, boot in the stirrup
    b.pipe([[s * .12, 1.64, .1, .095, .1], [s * .34, 1.3, -.2, .07, .075]], sd(7, 5, 3), {c: legs, bone: B.seat, dye: cl, ends: 1}); b.pipe([[s * .34, 1.3, -.2, .068, .072], [s * .37, .86, -.1, .05, .055]], sd(7, 5, 3), {c: leather, bone: B.seat}); b.pipe([[s * .37, .84, -.02, .04, .045], [s * .37, .8, -.25, .04, .03]], sd(5, 4, 0), {c: leather, bone: B.seat, ends: 3, ref: [1, 0, 0], d: 1});
    b.pipe([[s * .21, 2.11, .07, .03, .035], [s * .22, 2.07, .07, .058, .064], [s * .23, 1.81, .07, .048, .052, .5, 1, B['rfa' + k]]], sd(7, 5, 3), {c: coat, bone: B['rua' + k], dye: cl, ends: 1});
    b.pipe([[s * .23, 1.81, .07, .048, .052, .5, 1, B['rua' + k]], [s * .24, 1.6, .07, .042, .045], [s * .24, 1.52, .07, .03, .034, 0, 1.6]], sd(7, 5, 3), {c: coat, bone: B['rfa' + k], dye: cl, ends: 2});
  }
  // saddle and blanket, girth, bridle; a draught horse's collar and traces
  b.pipe([[0, 1.49, -.36, .09, .27], [0, 1.5, 0, .1, .3], [0, 1.52, .36, .09, .27]], sd(8, 5, 4), {c: u ? '#1c2742' : '#5d574c', bone: B.body, ends: 3}); b.pipe([[0, 1.56, -.26, .07, .18], [0, 1.555, 0, .06, .2, 0, 1, 0, 0], [0, 1.6, .28, .09, .19]], sd(8, 5, 0), {c: leather, bone: B.body, ends: 3, d: 1});
  b.pipe([[0, 1.18, -.22, .375, .268], [0, 1.18, -.14, .375, .272]], sd(10, 6, 0), {c: leather, bone: B.body, d: 1}); b.pipe([[0, 1.62, -1.37, .085, .075], [0, 1.585, -1.4, .083, .073]], sd(8, 5, 0), {c: leather, bone: B.head, d: 1}); b.pipe([[0, 1.9, -1.08, .12, .1], [0, 1.87, -1.11, .12, .1]], sd(8, 5, 0), {c: leather, bone: B.head, d: 1});
  { const pts = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * TAU; pts.push([Math.sin(a) * .2, 1.3 + Math.cos(a) * .3, -.64 - Math.cos(a) * .14, .05, .05]); } b.pipe(pts, sd(5, 3, 0), {c: '#211a15', bone: B.body, role: 2, d: 1, ref: [0, 0, 1]}); for (const s of [-1, 1]) b.pipe([[s * .25, 1.2, -.6, .012, .03], [s * .3, 1.05, .2, .012, .03], [s * .27, 1.0, 1.0, .012, .03]], 3, {c: '#211a15', bone: B.body, role: 2, d: 1}); }
  // the rider: jacket, head, cap or hat, his sabre and carbine
  b.pipe([[0, 1.56, .08, .2, .15, 0, .85, B.seat], [0, 1.72, .07, .172, .127], [0, 1.98, .06, .2, .136, 0, 1, 0, 1], [0, 2.09, .07, .195, .115], [0, 2.145, .07, .085, .08]], sd(9, 6, 4), {c: coat, bone: B.rtor, dye: cl, ends: 2});
  const hy = .67, hz = .07, hd = {bone: B.rhead};
  b.pipe([[0, 1.5 + hy, hz - .012, .04, .046, 0, .85], [0, 1.545 + hy, hz - .016, .061, .07, 0, .95], [0, 1.665 + hy, hz - .006, .076, .09], [0, 1.725 + hy, hz, .066, .08, 0, 1, 0, 1], [0, 1.756 + hy, hz, .03, .036, 0, 1, 0, 0]], sd(8, 5, 4), {...hd, c: skinC, dye: 4, ends: 3});
  if (u) { b.pipe([[0, 1.69 + hy, hz - .004, .088, .101], [0, 1.795 + hy, hz - .045, .07, .074]], sd(8, 5, 4), {...hd, c: hat, dye: cl, ends: 2}); b.pipe([[0, 1.698 + hy, hz - .085, .078, .007], [0, 1.684 + hy, hz - .178, .03, .005]], sd(6, 4, 0), {...hd, c: leather, ends: 2, ref: [1, 0, 0], d: 1}); }
  else { b.pipe([[0, 1.705 + hy, hz, .1, .115], [0, 1.69 + hy, hz, .19, .2, 0, .9], [0, 1.69 + hy, hz, .1, .115, 0, .6, 0, 0]], sd(10, 6, 4), {...hd, c: hat, dye: 6}); b.pipe([[0, 1.7 + hy, hz, .094, .108], [0, 1.815 + hy, hz + .005, .062, .078]], sd(8, 5, 4), {...hd, c: hat, dye: 6, ends: 2}); }
  b.pipe([[0, -.12, 0, .014, .017], [0, 0, 0, .014, .017]], 4, {bone: B.sabre, c: '#b3903f', ends: 3, d: 1, gloss: .6}); b.pipe([[0, 0, 0, .014, .004], [0, .5, .015, .012, .003, 0, 1, 0, 0], [0, .9, .06, .003, .002]], sd(4, 3, 3), {bone: B.sabre, c: '#c4c4be', gloss: 1, ends: 2});
  b.pipe([[0, 0, .02, .018, .05], [0, .3, 0, .018, .026, 0, 1, 0, 0], [0, .6, -.004, .016, .02]], sd(5, 3, 3), {bone: B.carb, c: '#5b3d26', ends: 3}); b.pipe([[0, .3, -.022, .012, .012], [0, .95, -.016, .01, .01]], sd(5, 3, 3), {bone: B.carb, c: '#8f8f8a', gloss: 1, ends: 2});
  return b.done();
}

// ---------- field guns and limbers: things with no joints, drawn by the same shader ----------
const still = Rig(['all'], [[0, 0, 0]]); still.base = 'rest';
function wheel(b, x, o, d) { // 57 inches across, fourteen spokes, an iron tyre
  const R = .725, n = [28, 14, 8][d], pts = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU; pts.push([x, .725 + Math.cos(a) * (R - .04), Math.sin(a) * (R - .04), .04, .035]); }
  b.pipe(pts, [6, 4, 3], {...o, c: '#575a3a', ref: [1, 0, 0]}); if (d < 2) { const t = pts.map(p => [p[0], .725 + (p[1] - .725) * (R / (R - .04)) * .995, p[2] * (R / (R - .04)) * .995, .012, .04]); b.pipe(t, [6, 4, 0], {...o, c: '#26241f', ref: [1, 0, 0], gloss: .3}); }
  const sp = [14, 7, 4][d]; for (let i = 0; i < sp; i++) { const a = (i + .5) / sp * TAU; b.pipe([[x - Math.sign(x) * .03, .725 + Math.cos(a) * .1, Math.sin(a) * .1, .022, .03], [x, .725 + Math.cos(a) * (R - .07), Math.sin(a) * (R - .07), .018, .026]], [4, 3, 3], {...o, c: '#5e6140', ref: [1, 0, 0]}); }
  b.pipe([[x - .13, .725, 0, .07, .07], [x - .06, .725, 0, .12, .12], [x + .06, .725, 0, .12, .12], [x + .14, .725, 0, .06, .06]], [10, 6, 4], {...o, c: '#4c4f33', ends: 3, ref: [0, 1, 0]});
}
function gunMesh(bronze, d) {
  const b = Build(d), o = {bone: 0}, wood = '#5a5d3c', iron = '#24221f', sd = (a, c, e) => [a, c, e];
  for (const x of [-.76, .76]) wheel(b, x, o, d);
  b.pipe([[-.8, .725, 0, .05, .05], [.8, .725, 0, .05, .05]], sd(6, 4, 3), {...o, c: iron, ref: [0, 1, 0]}); b.box([0, .78, 0], [1.1, .13, .16], {...o, c: wood, d: 1});
  // the two cheeks that hold the trunnions, running back into the trail that rests on the ground
  for (const s of [-1, 1]) b.pipe([[s * .17, 1.02, -.42, .1, .035], [s * .17, 1.0, -.1, .14, .035], [s * .15, .86, .45, .1, .035, 0, 1, 0, 1], [s * .1, .7, .9, .09, .04]], sd(4, 4, 0), {...o, c: wood, ends: 3, turn: .5, d: 1});
  b.pipe([[0, .74, .75, .1, .13], [0, .5, 1.6, .085, .1, 0, 1, 0, 1], [0, .2, 2.5, .07, .08], [0, .07, 2.78, .05, .06]], sd(4, 4, 3), {...o, c: wood, ends: 3, turn: .5});
  b.pipe([[0, .1, 2.78, .05, .05], [0, .06, 2.9, .05, .05]], 5, {...o, c: iron, d: 0, ends: 3}); b.pipe([[-.02, .55, .85, .02, .02], [-.1, .98, 2.2, .02, .02]], 4, {...o, c: '#6b5a3c', d: 0, ends: 3}); b.pipe([[0, .86, .3, .03, .03], [0, 1.0, .25, .03, .03]], 5, {...o, c: iron, d: 0});
  b.pipe([[.3, .62, .1, .11, .11], [.3, .4, .1, .1, .1]], 7, {...o, c: '#4a3b2a', d: 0, ends: 3});
  // the tube: a bronze smoothbore with its swell at the muzzle, or a slim iron rifle with a band at the breech
  const T0 = {...o, c: bronze ? '#a8843f' : '#2b2b2d', gloss: bronze ? .9 : .5, ends: 3, ref: [0, 1, 0]}, y = 1.1, z = -.16;
  if (bronze) b.pipe([[0, y, z + .78, .03, .03], [0, y, z + .72, .055, .055, 0, 1, 0, 1], [0, y, z + .66, .03, .03, 0, 1, 0, 1], [0, y - .005, z + .62, .145, .145], [0, y - .005, z + .5, .15, .15, 0, 1, 0, 0], [0, y, z, .135, .135], [0, y + .01, z - .95, .105, .105], [0, y + .012, z - 1.06, .125, .125, 0, 1, 0, 1], [0, y + .012, z - 1.12, .12, .12], [0, y + .012, z - 1.11, .06, .06, 0, .15]], sd(12, 7, 5), T0);
  else b.pipe([[0, y, z + .8, .03, .03], [0, y, z + .74, .05, .05, 0, 1, 0, 1], [0, y, z + .68, .03, .03, 0, 1, 0, 1], [0, y - .004, z + .63, .13, .13], [0, y - .004, z + .3, .135, .135, 0, 1, 0, 0], [0, y, z + .1, .11, .11], [0, y + .012, z - 1.14, .075, .075], [0, y + .012, z - 1.13, .038, .038, 0, .15]], sd(12, 7, 5), T0);
  b.pipe([[-.24, y, z, .045, .045], [.24, y, z, .045, .045]], sd(7, 4, 0), {...T0, d: 1});
  return b.done();
}
function limberMesh(d) {
  const b = Build(d), o = {bone: 0}, wood = '#5a5d3c', iron = '#24221f'; for (const x of [-.76, .76]) wheel(b, x, o, d);
  b.pipe([[-.8, .725, 0, .05, .05], [.8, .725, 0, .05, .05]], [6, 4, 3], {...o, c: iron, ref: [0, 1, 0]}); b.box([0, .8, 0], [1.1, .12, .5], {...o, c: wood, d: 1});
  b.box([0, 1.08, 0], [1.1, .44, .5], {...o, c: wood}); b.box([0, 1.315, 0], [1.14, .035, .54], {...o, c: '#7a5a3a', gloss: .5}); for (const x of [-.56, .56]) b.box([x, 1.1, 0], [.02, .12, .3], {...o, c: iron, d: 0});
  b.pipe([[0, .8, -.25, .05, .05], [0, .82, -3.1, .04, .04]], [4, 4, 3], {...o, c: wood, ends: 3, turn: .5}); b.box([0, .8, -.5], [1.5, .06, .08], {...o, c: wood, d: 1}); b.pipe([[0, .72, .3, .03, .03], [0, .7, .45, .03, .03]], 4, {...o, c: iron, d: 0, ends: 3});
  return b.done();
}

function mounts({K, crowd, sets, mk, put, lodOf}) {
  horseClips(); still.clip('rest', 1, false, () => { const F = still.frame(); return F; });
  const hm = mk(horse), sm_ = mk(still), HT = K.HT;
  for (const u of [1, 0]) { const k = u ? 'uc' : 'cc'; sets[k] = [crowd(k + 0, horseMesh(u, 0), hm, 140, true), crowd(k + 1, horseMesh(u, 1), hm, 900, true), crowd(k + 2, horseMesh(u, 2), hm, 1600, false)]; }
  sets.ug = [0, 1, 2].map(d => crowd('ug' + d, gunMesh(false, d), sm_, d ? 200 : 60, d < 2)); sets.cg = [0, 1, 2].map(d => crowd('cg' + d, gunMesh(true, d), sm_, d ? 200 : 60, d < 2)); sets.limber = [0, 1].map(d => crowd('lim' + d, limberMesh(d), sm_, 80, true)); sets.limber.push(sets.limber[1]);
  const R = horse, st = R.clips.stand.start, stN = R.clips.stand_n.start;
  function place(k, x, y, z, q, s, ps = 0, ph = 0, seed = 0, how = 1) {
    const set = sets[k]; if (!set) return false; const m = lodOf(set, x, y, z, s);
    if (k === 'ug' || k === 'cg' || k === 'limber') { put(m, x, y, z, q, s, 0, 0, 1, seed, 0); return true; }
    // mounted: 1 walk, 2 standing and firing now and then, 4 gallop with the sabre, 5 an officer or a driver, 6 a team horse without a rider
    const team = (ps === 5 || ps === 6) && seed !== .62 && seed !== .3, bare = ps === 6; let r, base = bare ? stN : st, h = how;
    if (ps === 4) r = R.row('gallop', ph); else if (ps === 2) r = R.row('fire', ph); else if (ps === 1) r = R.row('walk', ph); else if (ps === 5 || ps === 6) r = R.row((team ? 'trot' : 'walk') + (bare ? '_n' : ''), ph); else { r = st; h = 1; }
    put(m, x, y, z, q, s, r, base, h, seed, team ? 1 : 0); return true;
  }
  return {place, rigOf: k => k === 'uc' || k === 'cc' ? horse : k === 'u' || k === 'c' ? null : still};
}

// ---------- trees, grass and dust ----------
// A tree for the old shader of era.js: trunk and limbs are real, the fine twigs (and in season the leaves) are drawn on crossed cards.
function treeGeo(kind, seed) {
  const pos = [], nor = [], rgb = [], mat = [], rnd = i => hash(seed * 17.3 + i * 3.71), lin = c => { const k = new T.Color(c); return [k.r, k.g, k.b]; };
  const bark = lin(['#6b6259', '#5d554c', '#77705f'][kind]), dark = bark.map(v => v * .7);
  const perp = d => { const a = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = norm(cross(a, d)); return [x, cross(d, x)]; };
  function tube(a, b, ra, rb, n) { const d = norm(sub(b, a)), [x, y] = perp(d), ring = (c, r) => Array.from({length: n}, (_, i) => { const t = i / n * TAU, e = add(mul(x, Math.cos(t)), mul(y, Math.sin(t))); return [add(c, mul(e, r)), e]; }), A = ring(a, ra), B = ring(b, rb);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const [v, c] of [[A[i], dark], [A[j], dark], [B[j], bark], [A[i], dark], [B[j], bark], [B[i], bark]]) { pos.push(...v[0]); nor.push(...v[1]); rgb.push(...c); mat.push(0); } } }
  function card(a, d, size, i) { const [x0, y0] = perp(d), t = rnd(i) * PI, x = add(mul(x0, Math.cos(t)), mul(y0, Math.sin(t))), y = cross(d, x), up = norm(add(d, [0, .8, 0])), q = Math.floor(rnd(i + .5) * 2) * .5;
    for (const w of [x, y]) { const p = [add(a, mul(w, -size * .5)), add(a, mul(w, size * .5)), add(add(a, mul(w, size * .5)), mul(d, size)), add(add(a, mul(w, -size * .5)), mul(d, size))], uv = [[q, 0], [q + .5, 0], [q + .5, 1], [q, 1]];
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...p[k]); nor.push(...up); rgb.push(uv[k][0], uv[k][1], rnd(i + k)); mat.push(4); } } }
  const F = [{h: .34, r: .03, limbs: 5, open: .95, len: .34, lift: .25}, {h: .46, r: .024, limbs: 6, open: .6, len: .26, lift: .5}, {h: .28, r: .034, limbs: 4, open: 1.15, len: .4, lift: .1}][kind];
  let n = 0; const lean = [(rnd(1) - .5) * .06, 0, (rnd(2) - .5) * .06], top = [lean[0], F.h, lean[2]], tip = [lean[0] * 2.4, F.h + (kind === 1 ? .34 : .2), lean[2] * 2.4];
  tube([0, -.05, 0], top, F.r, F.r * .72, 6); tube(top, tip, F.r * .7, F.r * .28, 5); card(tip, norm(sub(tip, top)), .3, 900);
  for (let i = 0; i < F.limbs; i++) { const az = i / F.limbs * TAU + rnd(10 + i) * 1.1, el = F.open * (.75 + rnd(20 + i) * .5), d = norm([Math.sin(az) * Math.sin(el), Math.cos(el) + F.lift, Math.cos(az) * Math.sin(el)]), L = F.len * (.8 + rnd(30 + i) * .45), y0 = F.h * (kind === 1 ? .55 + .45 * i / F.limbs : .82 + rnd(40 + i) * .2);
    const a = [lean[0], y0, lean[2]], m = add(a, mul(d, L * .55)), d2 = norm(add(d, [0, .45, 0])), b = add(m, mul(d2, L * .5)); tube(a, m, F.r * .5, F.r * .32, 4); tube(m, b, F.r * .32, F.r * .14, 4);
    for (let j = 0; j < 3; j++) { const q = j === 2 ? b : add(a, mul(d, L * (.3 + j * .28))), t = rnd(50 + n) * TAU, side = norm(add(add(mul(d, .6), [Math.sin(t) * .8, .5 + rnd(60 + n) * .5, Math.cos(t) * .8]), [0, 0, 0])), e = add(q, mul(side, L * .45)); n++;
      if (j < 2) tube(q, e, F.r * .2, F.r * .08, 3); card(j < 2 ? e : q, j < 2 ? side : d2, L * (j < 2 ? .85 : 1.05), 100 + n); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3)); g.setAttribute('mat', new T.Float32BufferAttribute(mat, 1)); g.userData.tris = pos.length / 9; return g;
}
// Twigs fanning up from the foot of a card (red) and the leaves that hide them in summer (green); two different fans side by side.
function twigTex() {
  const N = 256, mk = () => { const c = document.createElement('canvas'); c.width = N * 2; c.height = N; return c; }, tw = mk(), lf = mk(), a = tw.getContext('2d'), b = lf.getContext('2d'); let k = 0; const r = () => hash(k++ * 7.13 + 2.2);
  a.strokeStyle = '#fff'; a.lineCap = 'round'; b.fillStyle = '#fff';
  for (let half = 0; half < 2; half++) { const ox = half * N; a.save(); a.beginPath(); a.rect(ox, 0, N, N); a.clip(); b.save(); b.beginPath(); b.rect(ox, 0, N, N); b.clip();
    const grow = (x, y, ang, len, w, lv) => { const x2 = x + Math.sin(ang) * len, y2 = y - Math.cos(ang) * len, mx = (x + x2) / 2 + (r() - .5) * len * .2, my = (y + y2) / 2; a.lineWidth = w; a.beginPath(); a.moveTo(x, y); a.quadraticCurveTo(mx, my, x2, y2); a.stroke();
      if (lv > 1) for (let i = 0; i < 4; i++) { const t = .25 + r() * .75, px = x + (x2 - x) * t, py = y + (y2 - y) * t; b.globalAlpha = .9; b.beginPath(); b.ellipse(px + (r() - .5) * 26, py + (r() - .5) * 26, 9 + r() * 9, 6 + r() * 6, r() * 3, 0, TAU); b.fill(); }
      if (lv < 5) { const n = lv < 2 ? 3 : 2; for (let i = 0; i < n; i++) { const t = lv ? .35 + r() * .65 : .2 + i * .3; grow(x + (x2 - x) * t, y + (y2 - y) * t, ang + (r() - .5) * 1.5, len * (.55 + r() * .25), Math.max(1.5, w * .62), lv + 1); } } };
    for (let i = 0; i < 3; i++) grow(ox + N / 2 + (i - 1) * 8, N, (i - 1) * .55 + (r() - .5) * .3, N * .36, 5, 0); a.restore(); b.restore(); }
  const A = a.getImageData(0, 0, N * 2, N).data, B = b.getImageData(0, 0, N * 2, N).data, d = new Uint8Array(N * 2 * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N * 2; x++) { const i = (y * N * 2 + x) * 4, o = ((N - 1 - y) * N * 2 + x) * 4; d[o] = A[i + 3]; d[o + 1] = B[i + 3]; d[o + 2] = 255 * hash(Math.floor(x / 9) * 3.1 + Math.floor(y / 9) * 7.7); d[o + 3] = 255; }
  const t = new T.DataTexture(d, N * 2, N, T.RGBAFormat); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
function grassGeo(blades) {
  const pos = [], tip = []; for (let i = 0; i < blades; i++) { const a = hash(i * 5.1) * TAU, r = .04 + hash(i * 3.3 + 1) * .2, h = .28 + hash(i * 2.2 + 2) * .34, w = .006 + hash(i + 7) * .007, bx = Math.cos(a) * r, bz = Math.sin(a) * r, ox = Math.cos(a), oz = Math.sin(a), px = -oz * w, pz = ox * w, lean = .1 + hash(i + 9) * .22;
    const P = (k, y, f) => [bx + ox * lean * f * f + px * k, y, bz + oz * lean * f * f + pz * k], v = [P(-1, 0, 0), P(1, 0, 0), P(.7, h * .55, .55), P(-.7, h * .55, .55), P(0, h, 1)];
    for (const k of [0, 1, 2, 0, 2, 3, 3, 2, 4]) { pos.push(...v[k]); tip.push(v[k][1] / h, hash(i * 1.7)); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('tip', new T.Float32BufferAttribute(tip, 2)); return g;
}
function scenery({K, LU, share, getQ}) {
  const U = K.U, trees = []; let built = null, twig = null, grass = null, last = new Map(), isOn = false;
  function build(era) {
    if (built === era || !era.sets || !era.sets.tree) return; built = era; twig ||= twigTex(); LU.lkTwig.value = twig;
    const shapes = [0, 1, 2].map(k => treeGeo(k, k + 1));
    for (const o of era.sets.tree.list) { if (o.near !== 0) continue; const g0 = o.m.geometry, A = g0.attributes.iA.array, B = g0.attributes.iB.array, C = g0.attributes.iC.array, n = g0.instanceCount, part = [[], [], []];
      for (let i = 0; i < n; i++) part[Math.floor(hash(A[i * 4] * .731 + A[i * 4 + 1] * .377) * 2.999)].push(i);
      const kids = part.map((list, k) => { if (!list.length) return null; const a = new Float32Array(list.length * 4), b = new Float32Array(list.length * 4), c = new Float32Array(list.length * 3);
        list.forEach((i, j) => { a.set(A.subarray(i * 4, i * 4 + 4), j * 4); b.set(B.subarray(i * 4, i * 4 + 4), j * 4); c.set(C.subarray(i * 3, i * 3 + 3), j * 3); const w = k === 1 ? .8 : 1.25; b[j * 4] *= w; b[j * 4 + 2] *= w; b[j * 4 + 1] *= k === 1 ? 1.12 : 1; });
        const g = new T.InstancedBufferGeometry(), s = shapes[k]; for (const q in s.attributes) g.setAttribute(q, s.attributes[q]); g.setAttribute('iA', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('iB', new T.InstancedBufferAttribute(b, 4)); g.setAttribute('iC', new T.InstancedBufferAttribute(c, 3)); g.instanceCount = list.length; g.boundingSphere = g0.boundingSphere;
        const m = new T.Mesh(g, o.m.material); m.visible = false; m.userData.tris = s.userData.tris * list.length; return m; }).filter(Boolean);
      trees.push({o, n, kids}); }
    if (isOn) on();
  }
  const GV = `attribute vec2 tip;uniform float lkT;uniform vec4 lkWind;varying vec3 vW;varying vec2 vT;varying float vFar;
void main(){vec4 w=instanceMatrix*vec4(position,1.);vec3 o=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float ph=dot(o.xz,vec2(.21,.17))+lkT*1.6,g=sin(ph)+.5*sin(ph*2.7+o.x)+.25*sin(lkT*5.+o.z*3.);w.xz+=lkWind.xy*g*.07*tip.x*tip.x*lkWind.z;vW=vec3(o.x,w.y,o.z);vT=vec2(tip.x,tip.y+fract(o.x*.37+o.z*.61));vec4 m=viewMatrix*w;vFar=-m.z;gl_Position=projectionMatrix*m;}`;
  const GF = `uniform vec3 sun,sunC,amb,fogC,grass,dry;uniform float fogD;uniform vec4 lkFl[4];varying vec3 vW;varying vec2 vT;varying float vFar;
#include <mist_pars>
#include <lk_pars>
void main(){float k=fract(vT.y);vec3 c=mix(grass,dry,.35+.5*k)*mix(.55,1.18,vT.x)*(.85+.3*fract(k*7.3));float sh=lkShade(vW,vec3(0.,1.,0.));c*=amb*mix(.6,1.,vT.x)+sunC*(max(.25,sun.y)+.25)*sh;
 for(int i=0;i<4;i++){if(lkFl[i].w<=0.)continue;vec3 e=lkFl[i].xyz-vW;c+=vec3(1.,.6,.25)*lkFl[i].w*.5/(1.+dot(e,e)*.03);}
 gl_FragColor=vec4(mix(c,fogC,1.-exp(-vFar*vFar*fogD*fogD-mistT(vW))),1.);
 #include <colorspace_fragment>
}`;
  function on() { isOn = true; const era = K.era; if (!era || built !== era) return; for (const t of trees) { t.o.m.geometry.instanceCount = 0; for (const m of t.kids) era.group.add(m); }
    if (!grass && K.tufts) { grass = new T.InstancedMesh(grassGeo(7), share(new T.ShaderMaterial({uniforms: {sun: U.sun, sunC: U.sunC, amb: U.amb, fogC: U.fogC, fogD: U.fogD, mist: U.mist, grass: U.grass, dry: U.dry}, vertexShader: GV, fragmentShader: GF, side: T.DoubleSide})), 1); grass.instanceMatrix = K.tufts.instanceMatrix; grass.frustumCulled = false; }
    if (grass) K.scene.add(grass); }
  function off() { isOn = false; for (const t of trees) { t.o.m.geometry.instanceCount = t.n; for (const m of t.kids) m.parent && m.parent.remove(m); } if (grass) K.scene.remove(grass); last.clear(); }
  function frame() {
    const mo = K.month; LU.lkSeason.value.x = mo >= 5 && mo <= 9 ? 1 : mo === 10 ? .85 : mo === 4 ? .38 : mo === 11 ? .15 : 0;
    for (const t of trees) for (const m of t.kids) m.visible = t.o.m.visible;
    if (grass) { grass.visible = K.tufts.visible && getQ().fine > 0; grass.count = K.tufts.count; if (grass.visible) K.tufts.visible = false; }
  }
  // Dust or thrown-up wet earth low behind men, horses and wheels on the move. It is worked out from how far each body has gone on the battle clock, so it stops when the clock stops.
  function effects(puff) {
    const k = K.light, damp = 1 - Math.max(k.rain, 0) * .9, T0 = K.clock || 0;
    for (const id in K.units) { const u = K.units[id]; if (u.x == null || !u.len) continue; const p = last.get(id), sp = p ? Math.hypot(u.x - p[0], u.z - p[1]) : 0; last.set(id, [u.x, u.z]); if (!(sp > .02) || sp > 60 || (u.s || 1) > 4) continue;
      const amt = clamp(sp * 2.5, 0, 1) * (u.cav || u.guns ? .2 : .11) * damp, n = Math.min(10, 2 + (u.len / 12 | 0)), s = u.s || 1;
      for (let i = 0; i < n; i++) { const h = hash(u.seed * 3.3 + i * 9.1), t = (T0 * .21 + h) % 1, w = (hash(i * 5.7 + u.seed) - .5) * u.len, x = u.x + u.ax * w - u.fx * s * (1 + t * 5), z = u.z + u.az * w - u.fz * s * (1 + t * 5); puff(x, K.Y(x, z) + s * (.5 + t * 1.6), z, s * (2.2 + t * 3.5), amt * Math.sin(PI * t), 1, h, 2); } }
  }
  return {build, frame, effects, quality() {}, on, off, get trees() { return trees; }, tris: () => trees.reduce((s, t) => s + (t.o.m.visible ? t.kids.reduce((a, m) => a + m.userData.tris, 0) : 0), 0)};
}
const M_ = {figures, mounts, scenery};
return M_;
};
