// The 1860s landscape for the 3D view: woods, farms, fences, forts and the town.
// era.json holds what the Army’s survey marks, plus the generic houses that fill in the town’s old streets.
function Era(k, D, fields) {
const {T, U, H, RAD, clamp, hash} = k, group = new T.Group(); group.visible = false;
const COLS = {brick: '#94553f', frame: '#e2dccb', log: '#8f8069', stone: '#a39f90', barn: '#7d6a55'};
const lin = c => { const q = new T.Color(c); return [q.r, q.g, q.b]; };

// ---- shapes, built from flat faces. m: 0 plain color, 1 takes the object’s own color, 2 the same with windows, 3 leaves ----
function shape(f) {
  const pos = [], nor = [], rgb = [], mat = [], a = new T.Vector3(), b = new T.Vector3(), n = new T.Vector3();
  const tri = (p, q, r, c, m) => { a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); n.crossVectors(a, b).normalize(); for (const v of [p, q, r]) { pos.push(...v); nor.push(n.x, n.y, n.z); rgb.push(...c); mat.push(m); } };
  const quad = (p, q, r, s, c = '#ffffff', m = 0) => { c = lin(c); tri(p, q, r, c, m); tri(p, r, s, c, m); };
  const box = (x0, x1, y0, y1, z0, z1, c, m, top = true) => {
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, m); quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], c, m);
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, m); quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, m);
    if (top) quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], c, m === 2 ? 1 : m);
  };
  // A ridge along x. The walls run a little into the ground so nothing floats on a slope.
  const gable = (peak, eave, c) => {
    box(-.5, .5, -.6, 1, -.5, .5, '#ffffff', 2, false);
    for (const s of [1, -1]) tri([s * .5, 1, s * .5], [s * .5, 1, -s * .5], [s * .5, peak, 0], [1, 1, 1], 1);
    const e = .5 + eave, y = 1 - (peak - 1) * eave * 2, r = lin(c);
    for (const s of [1, -1]) { const p = [-s * .53, y, s * e], q = [s * .53, y, s * e], u = [s * .53, peak + .02, 0], v = [-s * .53, peak + .02, 0]; tri(p, q, u, r, 0); tri(p, u, v, r, 0); tri(q, p, v, r, 0); tri(q, v, u, r, 0); }
  };
  const taper = (n, y0, y1, r0, r1, c, m = 0, cx = 0, cz = 0) => { const p = (i, r, y) => [cx + Math.cos(i / n * 6.2832 + Math.PI / n) * r, y, cz + Math.sin(i / n * 6.2832 + Math.PI / n) * r]; for (let i = 0; i < n; i++) r1 ? quad(p(i + 1, r0, y0), p(i, r0, y0), p(i, r1, y1), p(i + 1, r1, y1), c, m) : tri(p(i + 1, r0, y0), p(i, r0, y0), [cx, y1, cz], lin(c), m); };
  const ball = (x, y, z, r, h, detail, c = '#ffffff', wob = .22) => { const g = new T.IcosahedronGeometry(1, detail), q = g.attributes.position, s = pos.length / 3; for (let i = 0; i < q.count; i++) { const X = q.getX(i), Y = q.getY(i), Z = q.getZ(i), w = 1 + (hash(Math.round(X * 9) * 7 + Math.round(Y * 9) * 31 + Math.round(Z * 9) * 131 + x) - .5) * wob; pos.push(x + X * r * w, y + Y * h * w, z + Z * r * w); nor.push(X, Y, Z); rgb.push(...lin(c)); mat.push(3); } };
  f({tri, quad, box, gable, taper, ball});
  const g = new T.BufferGeometry(); for (const [name, d, n] of [['position', pos, 3], ['normal', nor, 3], ['color', rgb, 3], ['mat', mat, 1]]) g.setAttribute(name, new T.Float32BufferAttribute(d, n)); return g;
}
const SHAPES = {
  house: shape(s => { s.gable(1.42, .06, '#5d544a'); for (const x of [-.44, .44]) s.box(x - .045, x + .045, 1, 1.62, -.06, .06, '#7c4636', 0); }),
  // Traced buildings: the same house at three roof pitches, with its chimneys added separately.
  low: shape(s => s.gable(1.17, .05, '#57524c')), mid: shape(s => s.gable(1.3, .05, '#5d544a')), high: shape(s => s.gable(1.48, .05, '#625648')),
  chim: shape(s => { s.box(-.5, .5, .4, 1, -.5, .5, '#ffffff', 1); s.box(-.58, .58, 1, 1.016, -.58, .58, '#5b443b', 0); }),
  barn: shape(s => { s.box(-.5, .5, -.6, 1, -.5, .5, '#ffffff', 1, false); const r = lin('#6a6156'); for (const q of [1, -1]) { s.tri([q * .5, 1, q * .5], [q * .5, 1, -q * .5], [q * .5, 1.75, 0], [1, 1, 1], 1); s.tri([-q * .53, .93, q * .55], [q * .53, .93, q * .55], [q * .53, 1.77, 0], r, 0); s.tri([-q * .53, .93, q * .55], [q * .53, 1.77, 0], [-q * .53, 1.77, 0], r, 0); s.quad([-q * .13, 0, q * .505], [q * .13, 0, q * .505], [q * .13, .8, q * .505], [-q * .13, .8, q * .505], '#3a3028'); } }),
  church: shape(s => s.gable(1.6, .05, '#56524e')),
  steeple: shape(s => { s.box(-2.3, 2.3, -3, 13, -2.3, 2.3, '#ffffff', 1); s.box(-2.6, 2.6, 13, 13.5, -2.6, 2.6, '#e8e4d8', 0); s.box(-1.7, 1.7, 13.5, 17.5, -1.7, 1.7, '#e8e4d8', 0); for (const q of [1, -1]) { s.quad([-q * .7, 14.2, q * 1.72], [q * .7, 14.2, q * 1.72], [q * .7, 16.8, q * 1.72], [-q * .7, 16.8, q * 1.72], '#4a4640'); s.quad([q * 1.72, 14.2, q * .7], [q * 1.72, 14.2, -q * .7], [q * 1.72, 16.8, -q * .7], [q * 1.72, 16.8, q * .7], '#4a4640'); } s.taper(8, 17.5, 32, 1.9, 0, '#6c6a68'); }),
  // The courthouse, after James E. Taylor’s sketch of 1864: a low roof, four round columns, a fan in the gable, and a clock stage on the cupola.
  hall: shape(s => s.gable(1.36, .04, '#56524e')),
  court: shape(s => { const W = '#ece7da', D = '#d8d2c4';
    s.box(0, 4.5, -1.5, .5, -8.2, 8.2, '#b3ad9f', 0); s.box(4.5, 5.2, -1.5, .25, -3, 3, '#b3ad9f', 0); s.box(0, .12, .5, 4.4, -1.5, 1.5, W, 0); s.box(.1, .18, .5, 3.9, -1, 1, '#33302b', 0);
    for (const z of [-7.2, -2.5, 2.5, 7.2]) { s.box(3, 4.3, .5, 1.1, z - .65, z + .65, D, 0); s.taper(12, 1.1, 6.9, .62, .5, W, 0, 3.65, z); s.box(3.05, 4.25, 6.9, 7.3, z - .6, z + .6, W, 0); }
    s.box(0, 4.35, 7.3, 8.5, -8.3, 8.3, W, 0); s.box(0, 4.6, 8.5, 8.75, -8.6, 8.6, D, 0); for (let i = 0; i < 9; i++) s.box(4.3, 4.4, 7.75, 8.35, -8 + i * 2 - .22, -8 + i * 2 + .22, '#c4beb0', 0);
    s.tri([4.35, 8.75, 8.4], [4.35, 8.75, -8.4], [4.35, 11.35, 0], lin(W), 0); for (const q of [1, -1]) s.quad([q > 0 ? 0 : 4.6, 8.7, q * 8.7], [q > 0 ? 4.6 : 0, 8.7, q * 8.7], [q > 0 ? 4.6 : 0, 11.45, 0], [q > 0 ? 0 : 4.6, 11.45, 0], '#56524e');
    const fan = (x, r, c, k = 8) => { for (let i = 0; i < k; i++) { const p = j => [x, 9 + Math.sin(j / k * Math.PI) * r, Math.cos(j / k * Math.PI) * r * 1.5]; s.tri(p(i), [x, 9, 0], p(i + 1), lin(c), 0); } }; fan(4.37, 1.45, D); fan(4.39, 1.3, '#6f7577'); fan(4.41, .4, D, 5);
    for (let i = 1; i < 6; i++) { const a = i / 6 * Math.PI, c = Math.cos(a) * 1.5, y = Math.sin(a), l = Math.hypot(c, y), u = -y / l * .04, v = c / l * .04; s.quad([4.4, 9 - v, -u], [4.4, 9 + v, u], [4.4, 9 + y * 1.3 + v, c * 1.3 + u], [4.4, 9 + y * 1.3 - v, c * 1.3 - u], W); s.quad([4.4, 9 + y * 1.3 - v, c * 1.3 - u], [4.4, 9 + y * 1.3 + v, c * 1.3 + u], [4.4, 9 + v, u], [4.4, 9 - v, -u], W); } }),
  cupola: shape(s => { const W = '#ece7da', D = '#d8d2c4', turn = (n, [x, y, z]) => n === 0 ? [x, y, z] : n === 1 ? [-z, y, x] : n === 2 ? [-x, y, -z] : [z, y, -x];
    s.box(-1.7, 1.7, 9, 14.4, -1.7, 1.7, W, 0); s.box(-2.15, 2.15, 14.4, 14.8, -2.15, 2.15, D, 0); s.box(-1.3, 1.3, 14.8, 17.1, -1.3, 1.3, W, 0); s.box(-1.7, 1.7, 17.1, 17.4, -1.7, 1.7, D, 0); s.taper(4, 17.4, 18.6, 2.3, .35, '#6c6a68');
    s.taper(6, 18.6, 18.9, .12, .3, D); s.taper(6, 18.9, 19.3, .3, .06, D); s.box(-.04, .04, 19.2, 20.6, -.04, .04, '#4a4640', 0); s.box(-.6, .5, 20.1, 20.45, -.04, .04, '#b99b4a', 0); s.box(.5, .75, 19.98, 20.57, -.03, .03, '#b99b4a', 0);
    for (let n = 0; n < 4; n++) { const q = (x, y0, y1, w, c, tilt = 0) => s.quad(...[[x, y0, w], [x, y0, -w], [x, y1, -w + tilt], [x, y1, w + tilt]].map(p => turn(n, p)), c); q(1.71, 11.6, 13.9, .62, D); q(1.73, 11.8, 13.7, .42, '#6f7577'); q(1.74, 12.7, 12.8, .42, D);
      for (let i = 0; i < 16; i++) { const p = j => turn(n, [1.32, 15.95 + Math.sin(j / 8 * Math.PI) * .85, Math.cos(j / 8 * Math.PI) * .85]); s.tri(p(i), turn(n, [1.32, 15.95, 0]), p(i + 1), lin('#2b2d2e'), 0); } q(1.34, 15.95, 16.62, .05, '#f4f1e6'); q(1.34, 15.95, 16.4, .06, '#f4f1e6', -.34); } }),
  // The long building across the lane, with a gallery upstairs. Its front is at z = 0.
  row: shape(s => { const C = '#ddd2b7', W = '#eee5cd', K = '#3c3a36', n = 11, b = 34 / n; s.box(-17, 17, -1.5, 3.8, -9, 0, C, 0); s.box(-17.1, 17.1, 3.8, 4.2, -9, .2, W, 0); s.box(-17, 17, 4.2, 6.8, -9, -1.9, '#aaa18c', 0); s.box(-17.1, 17.1, 6.7, 7.1, -9, .2, W, 0);
    for (let i = 0; i <= n; i++) { const x = -17 + i * b; s.box(Math.max(-17, x - .22), Math.min(17, x + .22), 0, 3.8, 0, .12, W, 0); s.taper(8, 4.2, 6.7, .17, .14, W, 0, clamp(x, -16.8, 16.8), -.1); if (i === n) break; const m = x + b / 2, d = i % 2;
      s.box(m - .72, m + .72, d ? 0 : .75, 3.3, 0, .06, W, 0); s.box(m - .55, m + .55, d ? .15 : .9, 3.1, .05, .09, d ? K : '#57594f', 0); if (d) s.box(m - .8, m + .8, -.6, .2, 0, .8, '#b9b3a4', 0); s.box(m - .5, m + .5, d ? 4.2 : 4.9, 6.3, -1.9, -1.84, K, 0); for (let j = 1; j < 9; j++) s.box(x + j * b / 9 - .035, x + j * b / 9 + .035, 4.3, 5.1, -.14, -.08, W, 0); }
    s.box(-17, 17, 5.1, 5.2, -.18, -.02, W, 0); s.box(-17, 17, 4.3, 4.38, -.16, -.04, W, 0); s.quad([-17.3, 7.05, .5], [17.3, 7.05, .5], [17.3, 8.9, -4.4], [-17.3, 8.9, -4.4], '#5d544a'); s.quad([17.3, 7.05, -9.4], [-17.3, 7.05, -9.4], [-17.3, 8.9, -4.4], [17.3, 8.9, -4.4], '#5d544a');
    s.tri([17, 7, 0], [17, 7, -9], [17, 8.8, -4.4], lin(C), 0); s.tri([-17, 7, -9], [-17, 7, 0], [-17, 8.8, -4.4], lin(C), 0); }),
  // The Pritchard house, from a photograph of it today and an older one that shows the back wing. Front toward +x, south toward +z, in metres.
  manor: shape(s => { const B = '#9a5340', W = '#efebe0', D = '#d9d4c6', S = '#39443f', G = '#23292c', R = '#4f4c49', M = .3;
    const on = (X, Z) => (f, o0, o1, a0, a1, y0, y1, c, m = 0) => f === 0 ? s.box(X + o0, X + o1, y0, y1, a0, a1, c, m) : f === 1 ? s.box(X - o1, X - o0, y0, y1, a0, a1, c, m) : f === 2 ? s.box(a0, a1, y0, y1, Z + o0, Z + o1, c, m) : s.box(a0, a1, y0, y1, Z - o1, Z - o0, c, m);
    const win = (p, f, a, y, h, w = .95, sh = true) => { const v = w / 2, L = w * .74; p(f, 0, .09, a - L, a + L, y + h, y + h + .22, W); p(f, 0, .12, a - v - .06, a + v + .06, y - .1, y, W); p(f, 0, .05, a - v, a + v, y, y + h, W); p(f, .04, .08, a - v + .07, a + v - .07, y + .06, y + h - .06, G);
      for (const k of [-1, 1]) p(f, .07, .11, a + k * w * .15 - .015, a + k * w * .15 + .015, y, y + h, W); for (const [k, t] of [[.27, .015], [.5, .03], [.74, .015]]) p(f, .07, .115, a - v, a + v, y + h * k - t, y + h * k + t, W); if (sh) for (const k of [-1, 1]) p(f, 0, .07, a + k * (v + .26) - .23, a + k * (v + .26) + .23, y - .02, y + h + .02, S); };
    // The main block: five bays, two floors over a full-height basement, a low roof.
    const E = 8.75, P = 10.25, r = lin(R), b = on(3.9, 7.6), back = on(-3.9, 7.6); s.box(-3.9, 3.9, -1.6, E, -7.6, 7.6, B, M);
    for (const k of [1, -1]) { s.tri([k * 3.9, E, k * 7.6], [k * 3.9, E, -k * 7.6], [k * 3.9, E, k * 7.6], r, 0); s.quad([k * 4.2, E - .02, k * 7.75], [k * 4.2, E - .02, -k * 7.75], [0, P, -k * 7.75], [0, P, k * 7.75], R); s.box(k > 0 ? 3.9 : -4.05, k > 0 ? 4.05 : -3.9, 8.38, E, -7.6, 7.6, D, 0); s.box(k > 0 ? 3.9 : -4.2, k > 0 ? 4.2 : -3.9, 8.6, E, -7.7, 7.7, W, 0); }
    s.tri([3.9, E, -7.6], [-3.9, E, -7.6], [0, P - .1, -7.6], lin(B), M); s.tri([-3.9, E, 7.6], [3.9, E, 7.6], [0, P - .1, 7.6], lin(B), M);
    for (const [x, z, h] of [[.6, 7, 11.7], [1.7, -7, 11.5], [-1.7, -7, 11.5]]) { s.box(x - .72, x + .72, 8.6, h, z - .42, z + .42, B, M); s.box(x - .8, x + .8, h, h + .16, z - .5, z + .5, '#6d4438', 0); }
    for (const a of [-5.75, -3.15, 3.15, 5.75]) { win(b, 0, a, .95, 1.65); win(b, 0, a, 3.75, 1.7); win(back, 1, a, 3.75, 1.7); if (a < 0) win(back, 1, a, .95, 1.65); } for (const a of [-5.75, -3.15, 0, 3.15, 5.75]) { win(b, 0, a, 6.65, 1.4); win(back, 1, a, 6.65, 1.4); }
    for (const f of [2, 3]) for (const a of [-2.3, 2.3]) { win(b, f, a, 3.75, 1.7, .9, false); win(b, f, a, 6.65, 1.3, .9, false); if (f === 2 && a > 0) win(b, f, a, .95, 1.6, .9, false); }
    // Doors on both floors, with sidelights and a light above.
    for (const y of [.1, 3.05]) { b(0, 0, .08, -1.02, 1.02, y, y + 2.75, W); b(0, .07, .11, -.42, .42, y + .05, y + 2.1, '#4b4137'); b(0, .07, .11, -.88, .88, y + 2.25, y + 2.6, G); for (const k of [-1, 1]) b(0, .07, .11, k * .7 - .15, k * .7 + .15, y + .7, y + 2.1, G); }
    // The two-story porch: paired round columns, a flat hip roof, and stairs down to the right.
    const z0 = 2.3; s.box(3.9, 7, 2.6, 3, -z0, z0, W, 0); s.box(3.9, 7.15, 2.88, 3.02, -z0 - .12, z0 + .12, D, 0); s.box(3.9, 6.95, -1.6, .08, -z0, z0, '#9d9484', 0); s.box(3.9, 6.95, 5.72, 6.35, -z0, z0, W, 0); s.box(3.9, 7.2, 6.35, 6.5, -z0 - .22, z0 + .22, D, 0);
    s.quad([7.25, 6.5, z0 + .25], [7.25, 6.5, -z0 - .25], [4.4, 6.95, -1], [4.4, 6.95, 1], R); s.quad([3.9, 6.5, z0 + .25], [7.25, 6.5, z0 + .25], [4.4, 6.95, 1], [3.9, 6.95, 1], R); s.quad([7.25, 6.5, -z0 - .25], [3.9, 6.5, -z0 - .25], [3.9, 6.95, -1], [4.4, 6.95, -1], R); s.quad([3.9, 6.95, 1], [4.4, 6.95, 1], [4.4, 6.95, -1], [3.9, 6.95, -1], R);
    for (const [x, z] of [[6.75, -2.08], [6.75, -1.3], [6.75, 1.3], [6.75, 2.08], [4.05, -2.08], [4.05, 2.08]]) { s.box(x - .24, x + .24, -1.6, .42, z - .24, z + .24, B, M); for (const [y0, y1] of [[.42, 2.6], [3.02, 5.72]]) { s.box(x - .22, x + .22, y0, y0 + .09, z - .22, z + .22, W, 0); s.taper(10, y0 + .09, y1 - .1, .17, .14, W, 0, x, z); s.box(x - .2, x + .2, y1 - .1, y1, z - .2, z + .2, W, 0); } }
    const rail = (x0, z0_, x1, z1_, y0, y1) => { const n = Math.round(Math.hypot(x1 - x0, z1_ - z0_, y1 - y0) / .17); for (const [h, t] of [[.12, .03], [.86, .045]]) for (const k of [1, -1]) { const u = Math.abs(x1 - x0) > Math.abs(z1_ - z0_) ? [0, k * .035] : [k * .035, 0], p = [x0 + u[0], y0 + h - t, z0_ + u[1]], q = [x1 + u[0], y1 + h - t, z1_ + u[1]], P2 = [q[0], q[1] + t * 2, q[2]], Q2 = [p[0], p[1] + t * 2, p[2]]; s.quad(p, q, P2, Q2, W); s.quad(q, p, Q2, P2, W); } for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t, z = z0_ + (z1_ - z0_) * t; s.box(x - .02, x + .02, y + .1, y + .86, z - .02, z + .02, W, 0); } };
    rail(6.8, -2.1, 6.8, 2.1, 3.02, 3.02); rail(4.1, 2.15, 6.75, 2.15, 3.02, 3.02); s.box(6.7, 6.9, 3.02, 4, -2.2, -2, W, 0);
    const n = 14, zA = -2.42, zB = -6.3; for (let i = 0; i < n; i++) { const t = (i + .5) / n, z = zA + (zB - zA) * t, y = 2.95 - i * .172; s.box(5.45, 6.8, y - .05, y, z - .17, z + .17, '#b9b4a6', 0); } for (const x of [5.45, 6.8]) { for (const k of [1, -1]) { const p = [x + k * .03, 2.6, zA], q = [x + k * .03, .2, zB]; const P2 = [q[0], q[1] + .4, q[2]], Q2 = [p[0], p[1] + .4, p[2]]; s.quad(p, q, P2, Q2, W); s.quad(q, p, Q2, P2, W); } rail(x, zA, x, zB, 3, .6); s.box(x - .07, x + .07, -.8, 1.6, zB - .1, zB + .04, W, 0); } s.box(5.2, 7.1, -1.6, .45, zB - 1.5, zB, '#a39c8c', 0);
    // The back wing, lower than the house, with its chimney on the outer wall.
    const F = 5.75, Q = 7.6, x0 = -14.6, za = -1.6, zc = (za + 7.4) / 2, w = on(-3.9, 7.4); s.box(x0, -3.9, -1.6, F, za, 7.4, B, M); for (const k of [1, -1]) s.quad([k > 0 ? x0 - .15 : -3.9, F - .03, k > 0 ? 7.7 : za - .3], [k > 0 ? -3.9 : x0 - .15, F - .03, k > 0 ? 7.7 : za - .3], [k > 0 ? -3.9 : x0 - .15, Q, zc], [k > 0 ? x0 - .15 : -3.9, Q, zc], R); s.tri([x0, F, za], [x0, F, 7.4], [x0, Q - .08, zc], lin(B), M);
    s.box(-7.3, -6, 5, 9.4, 6.6, 7.4, B, M); s.box(-7.4, -5.9, 9.4, 9.56, 6.5, 7.5, '#6d4438', 0); for (const a of [-13, -11, -9, -5]) { win(w, 2, a, 3.7, 1.4, .85, false); if (a !== -9) win(w, 2, a, 1, 1.4, .85, false); } w(2, 0, .07, -9.5, -8.5, .1, 2.3, W); w(2, .06, .1, -9.36, -8.64, .15, 2.15, '#4b4137'); for (const a of [.6, 5.2]) { const g = on(x0 + 0, 0); win(g, 1, a, 3.7, 1.4, .85, false); win(g, 1, a, 1, 1.4, .85, false); } }),
  // The log cabin beside it, with a plank room on the north end.
  // Opequon Church as built in 1790: 60 by 40 feet of limestone, the door in the middle of the long east side. Windows and roof are guesses.
  meeting: shape(s => { const M = '#ffffff', W = '#d9d4c6', G = '#23292c', R = '#5b534a', E = 6.1, P = 9.6; s.box(-6.1, 6.1, -1.6, E, -9.15, 9.15, '#aaa594', 0); for (let i = 0; i < 90; i++) { const a = hash(i + .3) * 18 - 9, y = .1 + Math.floor(hash(i + .7) * 14) * .42, w = .4 + hash(i) * .7, k = i % 2 ? 1 : -1, c = ['#9b9686', '#b5b09f', '#a29b88'][i % 3], x = k * 6.11; const z0 = Math.max(-9.1, a - w / 2), z1 = Math.min(9.1, a + w / 2); k > 0 ? s.quad([x, y, z1], [x, y, z0], [x, y + .36, z0], [x, y + .36, z1], c) : s.quad([x, y, z0], [x, y, z1], [x, y + .36, z1], [x, y + .36, z0], c); }
    for (const k of [1, -1]) { s.quad([k * 6.55, E - .22, k * 9.5], [k * 6.55, E - .22, -k * 9.5], [0, P, -k * 9.5], [0, P, k * 9.5], R); s.quad([k * 6.55, E - .24, -k * 9.5], [k * 6.55, E - .24, k * 9.5], [0, P - .04, k * 9.5], [0, P - .04, -k * 9.5], R); s.tri([k * 6.1, E, k * 9.15], [k * -6.1, E, k * 9.15], [0, P - .1, k * 9.15], lin('#aaa594'), 0); s.tri([k * -6.1, E, k * 9.15], [k * 6.1, E, k * 9.15], [0, P - .1, k * 9.15], lin('#aaa594'), 0); }
    const win = (k, a, y, h) => { const x = k * 6.1; s.box(x - .07, x + .07, y - .1, y + h + .12, a - .62, a + .62, W, 0); s.box(x - .1, x + .1, y, y + h, a - .5, a + .5, G, 0); for (const u of [-.17, .17]) s.box(x - .12, x + .12, y, y + h, a + u - .02, a + u + .02, W, 0); for (let i = 1; i < 4; i++) s.box(x - .12, x + .12, y + h * i / 4 - .02, y + h * i / 4 + .02, a - .5, a + .5, W, 0); };
    for (const a of [-6.3, -3.2, 3.2, 6.3]) { win(1, a, 1, 1.6); win(1, a, 3.8, 1.4); win(-1, a, 1, 1.6); win(-1, a, 3.8, 1.4); } win(1, 0, 3.8, 1.4); s.box(6, 6.2, 0, 2.7, -1.05, 1.05, W, 0); s.box(6.05, 6.25, .02, 2.45, -.85, .85, '#4b4137', 0); for (let i = 0; i < 4; i++) s.box(6.1, 7.6 - i * .35, -1.6, -.45 + i * .15, -1.6, 1.6, '#b5b0a0', 0); }),
  stone: shape(s => { s.box(-.26, .26, -.3, .75, -.05, .05, '#b9b4a4', 0); s.box(-.18, .18, .75, .87, -.05, .05, '#b9b4a4', 0); }),
  plank: shape(s => { for (let i = 0; i < 9; i++) s.box(-2, 2, -.3, .1, -1.8 + i * .4, -1.8 + i * .4 + .36, i % 2 ? '#8d7a5e' : '#9a876a', 0); }),
  cabin: shape(s => { const R = '#5d544a'; for (let i = 0; i < 13; i++) { const y = -.2 + i * .28; s.box(-2.6, 2.6, y, y + .2, -2.85, 2.85, i % 3 ? '#8a7a62' : '#94846b', 0); s.box(-2.55, 2.55, y + .2, y + .28, -2.8, 2.8, '#c9c0ab', 0); } s.box(-2.65, 2.65, -1.6, -.2, -2.9, 2.9, '#a39f90', 0); s.box(-2.2, 2.2, -1.6, 2.5, -6.7, -2.85, '#a2937a', 0);
    for (const [w, y, p, a, b, c] of [[2.95, 3.4, 5.7, -3, 3.05, '#8a7a62'], [2.5, 2.45, 4.1, -6.9, -2.9, '#a2937a']]) { for (const k of [1, -1]) s.quad([k * w, y, k > 0 ? b : a], [k * w, y, k > 0 ? a : b], [0, p, k > 0 ? a : b], [0, p, k > 0 ? b : a], R); s.tri([w - .35, y + .1, a + .15], [-w + .35, y + .1, a + .15], [0, p - .08, a + .15], lin(c), 0); s.tri([-w + .35, y + .1, b - .15], [w - .35, y + .1, b - .15], [0, p - .08, b - .15], lin(c), 0); }
    s.box(-.7, .7, -.5, 6.7, -3.4, -2.6, '#9c978a', 0); s.box(2.6, 2.68, 0, 2, -.5, .5, '#3f362c', 0); s.box(2.6, 3.7, -1.6, -.05, -.8, .8, '#9c978a', 0); for (const z of [-1.75, 1.75]) s.box(2.6, 2.68, 1, 1.9, z - .4, z + .4, '#23292c', 0); s.box(2.2, 2.28, 0, 1.9, -5.2, -4.3, '#3f362c', 0); }),
  lamp: shape(s => { s.taper(6, -.3, 3, .08, .05, '#2c2b28'); s.taper(6, 3, 3.5, .1, .22, '#e8d9a0'); s.taper(6, 3.5, 3.75, .3, 0, '#6d5b34'); }),
  post: shape(s => { s.box(-.17, .17, -.5, .45, -.17, .17, '#9c988a', 0); s.box(-.09, .09, .4, 1.85, -.09, .09, '#1d2021', 0); s.box(-.14, .14, 1.85, 1.92, -.14, .14, '#1d2021', 0); s.taper(8, 1.92, 2.08, .06, .17, '#1d2021'); s.taper(8, 2.08, 2.3, .17, 0, '#1d2021'); }),
  slab: shape(s => s.box(-.51, .51, -.6, .13, -.5, .5, '#96705d', 0)),
  porch: shape(s => { for (let i = 0; i < 6; i++) { const x = -.48 + i * .192; s.box(x - .014, x + .014, 0, 1, .42, .5, '#ece7da', 0); } s.box(-.5, .5, .98, 1.06, -.5, .54, '#d8d2c4', 0); s.box(-.5, .5, .34, .37, -.5, .5, '#cfc8b8', 0); s.box(-.5, .5, .66, .69, -.5, .5, '#cfc8b8', 0); }),
  ruin: shape(s => { for (const [a, b] of [[-8, -5.4], [-3.6, -1.3], [1.3, 3.6], [5.4, 8]]) s.box(a, b, -2, 6, -.4, .4, '#a39f90', 0); s.box(-8, 8, 4.2, 7, -.41, .41, '#a39f90', 0); s.box(-5.4, -3.6, -2, 1.4, -.4, .4, '#a39f90', 0); s.box(3.6, 5.4, -2, 1.4, -.4, .4, '#a39f90', 0); s.box(-3.5, 2.5, 7, 8.4, -.4, .4, '#99958a', 0); }),
  rail: shape(s => { for (let i = 0; i < 5; i++) { const y = .16 + i * .27, z = i % 2 ? .2 : -.2, c = i % 2 ? '#857b6c' : '#978c7b'; s.quad([-.53, y - .06, -z], [.53, y - .06, z], [.53, y + .06, z], [-.53, y + .06, -z], c); s.quad([.53, y - .06, z], [-.53, y - .06, -z], [-.53, y + .06, -z], [.53, y + .06, z], c); s.quad([-.53, y + .06, .06 - z], [.53, y + .06, .06 + z], [.53, y + .06, z - .06], [-.53, y + .06, -.06 - z], c); } }),
  iron: shape(s => { const c = '#1d2021'; s.box(-.5, .5, -.4, .22, -.14, .14, '#9c988a', 0); for (const y of [.4, 1.42]) s.box(-.5, .5, y, y + .05, -.02, .02, c, 0); for (let i = 0; i < 15; i++) { const x = -.5 + (i + .5) / 15, w = i % 7 ? .005 : .014; s.box(x - w, x + w, .2, 1.6, -.018, .018, c, 0); } }),
  wall: shape(s => s.box(-.51, .51, -.5, 1.15, -.3, .3, '#a5a192', 0)),
  tree: shape(s => { s.taper(5, -.05, .5, .035, .022, '#5a4a3a'); s.ball(0, .7, 0, .3, .3, 1); s.ball(.2, .52, .1, .22, .19, 0); s.ball(-.18, .55, -.12, .23, .2, 0); s.ball(-.05, .48, .21, .2, .17, 0); }),
  // A soft-edged stand-in for trees farther off: six corners and eight faces.
  blob: (() => { const p = [0, 1.02, 0], n = [0, 1, 0], ix = []; for (const [y, r, up, o] of [[.78, .33, .5, 0], [.36, .4, -.15, .6]]) for (let i = 0; i < 5; i++) { const a = i * 1.2566 + o, w = 1 + (hash(i + y * 50) - .5) * .3; p.push(Math.cos(a) * r * w, y, Math.sin(a) * r * w); n.push(Math.cos(a), up, Math.sin(a)); } p.push(0, .16, 0); n.push(0, -.6, 0);
    for (let i = 0; i < 5; i++) { const a = 1 + i, b = 1 + (i + 1) % 5, c = 6 + i, d = 6 + (i + 1) % 5; ix.push(0, b, a, a, b, c, b, d, c, c, d, 11); } const q = new T.BufferGeometry(), v = p.length / 3; q.setAttribute('position', new T.Float32BufferAttribute(p, 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); q.setAttribute('color', new T.Float32BufferAttribute(Array(v * 3).fill(1), 3)); q.setAttribute('mat', new T.Float32BufferAttribute(Array(v).fill(3), 1)); q.setIndex(ix); return q; })(),
  tuft: (() => { const p = [[.44, .5, 0], [-.44, .5, 0], [0, 1.02, 0], [0, .1, 0], [0, .5, .44], [0, .5, -.44]], n = [[.9, .4, 0], [-.9, .4, 0], [0, 1, 0], [0, -.6, 0], [0, .4, .9], [0, .4, -.9]], q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); q.setAttribute('normal', new T.Float32BufferAttribute(n.flat(), 3)); q.setAttribute('color', new T.Float32BufferAttribute(Array(18).fill(1), 3)); q.setAttribute('mat', new T.Float32BufferAttribute(Array(6).fill(3), 1)); q.setIndex([0, 2, 4, 4, 2, 1, 1, 2, 5, 5, 2, 0, 0, 4, 3, 4, 1, 3, 1, 5, 3, 5, 0, 3]); return q; })(),
};

// ---- one shader for all of it ----
const E = {leaf: {value: new T.Color('#fff')}, night: {value: 0}, clear: {value: 0}, fat: {value: 1}, n: {value: 0}, lines: {value: Array.from({length: 24}, () => new T.Vector4())}, wide: {value: new Float32Array(24)}};
const VERT = `uniform float ve,clear,fat;uniform int n;uniform vec4 lines[24];uniform float wide[24];
#ifdef INST
attribute vec4 iA,iB;attribute vec3 iC;attribute vec3 color;attribute float mat;
#else
attribute float up;attribute vec3 color;
#endif
varying vec3 nn,tint,vw;varying vec4 wl;varying float far,kind,seed;
void main(){float vs=1.+(ve-1.)*.5;vec3 p,o;kind=0.;seed=0.;wl=vec4(0.);
#ifdef INST
 p=position*iB.xyz;float c=cos(iA.z),s=sin(iA.z);seed=fract(iA.x*.137+iA.y*.071);kind=mat;
 if(mat>.2&&mat<.4||mat>1.5&&mat<2.5)wl=abs(normal.x)>.5?vec4(p.z,p.y,iB.z,iB.y):vec4(p.x,p.y,iB.x,iB.y);
 #ifdef TREE
 float g=fat;if(clear>0.&&distance(iA.xy,cameraPosition.xz)<clear)g=0.;
 for(int i=0;i<24;i++){if(i>=n)break;vec2 a=lines[i].xy,d=lines[i].zw-a;float t=clamp(dot(iA.xy-a,d)/max(1.,dot(d,d)),0.,1.);g*=mix(.12,1.,smoothstep(wide[i]*.7,wide[i],distance(iA.xy,a+d*t)));}
 p*=g;
 #endif
 o=vec3(iA.x+c*p.x-s*p.z,(iA.w+iB.w*position.x)*ve+p.y*vs,iA.y+s*p.x+c*p.z);
 vec3 q=normalize(normal/iB.xyz);nn=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z);tint=mat>.5?iC*color:color;
#else
 o=vec3(position.x,position.y*ve+up*vs,position.z);nn=normal;tint=color;
#endif
 vec2 d2=o.xz-cameraPosition.xz;o.y-=dot(d2,d2)*6.8e-8;vw=o;vec4 m=viewMatrix*vec4(o,1.);far=-m.z;gl_Position=projectionMatrix*m;}`;
const FRAG = `uniform vec3 sun,sunC,amb,fogC,leaf;uniform float fogD,night;varying vec3 nn,tint,vw;varying vec4 wl;varying float far,kind,seed;
#include <mist_pars>
float st1(float e,float x,float q){return smoothstep(e-q,e+q,x);}
float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 n=normalize(nn),c=tint,glow=vec3(0.);
 if(kind>1.5&&kind<2.5){float bays=max(1.,floor(wl.z/2.7)),u=(wl.x/wl.z+.5)*bays,st=wl.w>7.5&&wl.w<8.?wl.w:wl.w>8.1&&wl.w<8.3?4.1:max(2.6,wl.w/max(1.,floor(wl.w/2.8+.2))),y=wl.y/st;
  vec2 f=vec2(fract(u),fract(y));float a=fwidth(u)*.7+.001,b=fwidth(y)*.7+.001;bool door=y<1.&&y>0.&&floor(u)==floor(bays*.5)&&bays>2.;
  float x0=.32,y0=door?-.1:.3;float w=smoothstep(x0-a,x0+a,f.x)*(1.-smoothstep(1.-x0-a,1.-x0+a,f.x))*smoothstep(y0-b,y0+b,f.y)*(1.-smoothstep(.76-b,.76+b,f.y))*step(0.,wl.y);
  float near=1.-smoothstep(.02,.055,max(a,b));bool red=tint.r>tint.g*1.8;
  if(red){vec2 q=vec2(wl.x/.22,wl.y/.076);float r=floor(q.y);q.x+=mod(r,2.)*.5;float k=1.-smoothstep(.1,.4,fwidth(q.y)),j=(1.-smoothstep(.1,.4,fwidth(q.x)))*k;vec2 e=fract(q);c*=mix(1.,.86+.28*h1(vec2(floor(q.x),r)),j);c=mix(c,vec3(.42,.33,.27),.34*max(k*step(e.y,.16),j*step(e.x,.06)));}
  else if(tint.g>.44){float q=wl.y/.15,k=1.-smoothstep(.12,.45,fwidth(q));c*=1.-.24*k*step(fract(q),.16);}
  if(near>0.){vec2 m=vec2(.055*bays/wl.z*2.,.045);float t=st1(x0-m.x,f.x,a)*(1.-st1(1.-x0+m.x,f.x,a))*st1(y0-m.y,f.y,b)*(1.-st1(.76+m.y,f.y,b))*step(0.,wl.y);c=mix(c,vec3(.62,.6,.53),t*near);}
  vec3 g=door?vec3(.09,.06,.04):vec3(.07,.085,.1);
  if(near>0.&&!door){vec2 p=vec2((f.x-x0)/(1.-2.*x0)*3.,(f.y-y0)/(.76-y0)*4.),d=abs(fract(p+.5)-.5);float l=max(1.-smoothstep(.05,.05+a*9.,d.x),1.-smoothstep(.06,.06+b*9.,d.y));g=mix(g,vec3(.5,.48,.43),l*near*.8);}
  c=mix(c,g,w*.85);c*=.96+.08*h1(floor(vec2(u,y)*3.));
  if(!door&&h1(floor(vec2(u,y))+floor(seed*97.))<.3)glow=vec3(1.,.55,.18)*w*night*.8;}
 if(kind>.2&&kind<.4){vec2 b=vec2(wl.x/.22,wl.y/.076);float r=floor(b.y);b.x+=mod(r,2.)*.5;float k=1.-smoothstep(.1,.4,fwidth(b.y)),j=(1.-smoothstep(.1,.4,fwidth(b.x)))*k;vec2 f=fract(b);c*=mix(1.,.86+.28*h1(vec2(floor(b.x),r)),j);c=mix(c,vec3(.42,.33,.27),.38*max(k*step(f.y,.16),j*step(f.x,.06)));}
 float d=dot(n,sun),l=max(0.,d);
#ifndef INST
 vec2 e=vw.xz*1.3;c*=.8+.25*h1(floor(e*2.))+.2*h1(floor(e*.7+vw.y*2.));
#endif
 if(kind>2.5){c*=leaf*(.82+.36*seed);l=max(0.,d*.65+.35);c*=.72+.28*n.y;}
 c*=amb*(.75+.25*n.y)+sunC*l;c+=glow;
 gl_FragColor=vec4(mix(c,fogC,1.-exp(-far*far*fogD*fogD-mistT(vw))),1.);
 #include <colorspace_fragment>
}`;
const uni = {...U, ...E}, mats = {obj: new T.ShaderMaterial({uniforms: uni, defines: {INST: 1}, vertexShader: VERT, fragmentShader: FRAG}), tree: new T.ShaderMaterial({uniforms: uni, defines: {INST: 1, TREE: 1}, vertexShader: VERT, fragmentShader: FRAG}), berm: new T.ShaderMaterial({uniforms: uni, side: T.DoubleSide, vertexShader: VERT, fragmentShader: FRAG})};

// ---- things are kept in squares of ground, so only the squares in view are drawn ----
const sets = {};
function put(set, size, x, z, yaw, sx, sy, sz, color, rise = 0, h = H(x, z)) {
  const s = sets[set] ||= {size, cells: new Map()}, i = Math.floor(x / size), j = Math.floor(z / size), key = i * 10007 + j;
  let c = s.cells.get(key); if (!c) s.cells.set(key, c = {x: (i + .5) * size, z: (j + .5) * size, a: [], b: [], c: []});
  c.a.push(x, z, yaw, h); c.b.push(sx, sy, sz, rise); c.c.push(...color);
}
// Extra buildings and scenery live in parts/*.js. Each part may give shapes(shape, lin), marks {kind: fn(m, kit)}, build(kit, D), big and small (names of its shapes, drawn at any distance or only up close).
const PARTS = window.ERA_PARTS || []; for (const p of PARTS) if (p.shapes) Object.assign(SHAPES, p.shapes(shape, lin));
const PLANKS = [...new Set(D.platforms.map(p => 'plank_' + p[3]))]; for (const s of PLANKS) SHAPES[s] = SHAPES.plank; // gun platforms, one set for each fort
const BIG = PARTS.flatMap(p => p.big || []), SMALL = ['rail', 'wall', 'iron', 'slab', 'post', 'lamp', 'stone', ...PLANKS, ...PARTS.flatMap(p => p.small || [])];
function bake(set, variants) { // variants: [shape, material, keep one in, size factor, from metres, to metres]
  const s = sets[set]; if (!s) return; s.list = [];
  for (const c of s.cells.values()) {
    const n = c.a.length / 4, at = [new T.InstancedBufferAttribute(new Float32Array(c.a), 4), new T.InstancedBufferAttribute(new Float32Array(c.b), 4), new T.InstancedBufferAttribute(new Float32Array(c.c), 3)];
    const sphere = new T.Sphere(new T.Vector3(c.x, c.a[3] * 1.4, c.z), s.size * .72 + 220);
    for (const [name, mat, near, far] of variants) {
      const b = SHAPES[name], g = new T.InstancedBufferGeometry(); for (const q in b.attributes) g.setAttribute(q, b.attributes[q]); g.index = b.index;
      g.setAttribute('iA', at[0]); g.setAttribute('iB', at[1]); g.setAttribute('iC', at[2]); g.instanceCount = n; g.boundingSphere = sphere;
      const m = new T.Mesh(g, mats[mat]); m.visible = false; group.add(m); s.list.push({m, x: c.x, z: c.z, r: s.size / 2, near, far});
    }
  }
  s.cells = null;
}

// ---- where things stand ----
const inPoly = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if (b > z !== e > z && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
// Water: nothing is planted, fenced or built in a stream (parts/creek.js works out where the water is).
const wet = PARTS.map(p => p.water?.(D, k.rows || [])).find(Boolean) || (() => false);
const segs = []; for (const l of [...D.roads.map(r => r[1]), ...D.streets, D.lane, D.rail]) for (let i = 1; i < l.length; i++) segs.push([...l[i - 1], ...l[i]]);
function nearest(x, z, list = segs) { let best = [1e9, 0]; for (const [a, b, c, d] of list) { const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1), q = Math.hypot(a + u * t - x, b + v * t - z); if (q < best[0]) best = [q, Math.atan2(v, u), a + u * t, b + v * t]; } return best; }
const roadGrid = new Map(), SQ = 60; for (const s of segs) { const n = Math.ceil(Math.hypot(s[2] - s[0], s[3] - s[1]) / 30) + 1; for (let i = 0; i <= n; i++) { const a = Math.floor((s[0] + (s[2] - s[0]) * i / n) / SQ), b = Math.floor((s[1] + (s[3] - s[1]) * i / n) / SQ); for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const key = (a + p) * 10007 + b + q, l = roadGrid.get(key); l ? l.includes(s) || l.push(s) : roadGrid.set(key, [s]); } } }
const offRoad = (x, z) => { const l = roadGrid.get(Math.floor(x / SQ) * 10007 + Math.floor(z / SQ)); return l ? nearest(x, z, l)[0] : 1e9; };

// h: the height of its walls where the caller knows it (land.js hides a name behind it); the rest is as before
const solid = new Map(), block = (x, z, yaw, w, d, h = 0) => { const b = {x, z, c: Math.cos(yaw), s: Math.sin(yaw), w: w / 2 + .9, d: d / 2 + .9, h}, r = Math.hypot(w, d) / 2 + 1; for (let i = Math.floor((x - r) / 20); i <= Math.floor((x + r) / 20); i++) for (let j = Math.floor((z - r) / 20); j <= Math.floor((z + r) / 20); j++) { const key = i * 10007 + j; solid.get(key)?.push(b) || solid.set(key, [b]); } };
// Moves a point out of any building it falls in.
function clearOf(x, z) {
  for (let n = 0; n < 6; n++) { let hit = false; for (const b of solid.get(Math.floor(x / 20) * 10007 + Math.floor(z / 20)) || []) { const u = (x - b.x) * b.c + (z - b.z) * b.s, v = -(x - b.x) * b.s + (z - b.z) * b.c; if (Math.abs(u) >= b.w || Math.abs(v) >= b.d) continue; hit = true; let p = u, q = v; if (b.w - Math.abs(u) < b.d - Math.abs(v)) p = (u < 0 ? -1 : 1) * (b.w + .05); else q = (v < 0 ? -1 : 1) * (b.d + .05); x = b.x + p * b.c - q * b.s; z = b.z + p * b.s + q * b.c; } if (!hit) break; } return [x, z];
}
// The middle of the nearest street, for someone whose spot has a house on it.
const street = (x, z) => { const q = nearest(x, z); return q[0] < 70 ? [q[2], q[3]] : clearOf(x, z); };
const low = (x, z, yaw, w, d) => { const c = Math.cos(yaw), s = Math.sin(yaw); let h = H(x, z); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) h = Math.min(h, H(x + (c * a * w - s * b * d) / 2, z + (s * a * w + c * b * d) / 2) + .5); return h; };
const shade = (c, i, k = .16) => { const v = 1 + (hash(i) - .5) * k; return lin(c).map(q => q * v); };
const build = (set, x, z, yaw, w, h, d, c, i = x * 3 + z) => { put(set, 1500, x, z, yaw, w, h, d, shade(c, i), 0, low(x, z, yaw, w, d)); block(x, z, yaw, w, d, h); };
const FRAME = ['#e2dccb', '#d9d4c6', '#c9b995', '#b9b3a4'];
// The first D.traced of them are traced from the 1885 insurance map or stand today with a prewar date. The rest are made up. Kinds: 0 brick, 1 frame, 2 log, 3 light frame, 4 stone, 5 shed or stable, 6 brick shed.
const BRICK = ['#94553f', '#8a4d3b', '#9d5e47', '#86503f', '#a0664c', '#7e4738', '#b9a58e'];
D.town.forEach(([x, z, a, w, d, st, m, front], i) => {
  if (i < D.traced && m < 5) {
    const yaw = a * RAD, h = .4 + st * 2.95, rise = Math.min(w, d) * (front ? .3 : .27) / h, col = m === 0 ? BRICK[Math.floor(hash(i + .6) ** 1.15 * 7)] : m === 1 ? FRAME[i % 4] : m === 4 ? COLS.stone : COLS.log, up = low(x, z, yaw, w, d);
    build(rise < .23 ? 'low' : rise < .39 ? 'mid' : 'high', x, z, yaw, w, h, d, col, i); const top = h * (rise < .23 ? 1.17 : rise < .39 ? 1.3 : 1.48);
    for (const e of w * d < 32 ? [] : front && w > 7 ? [-1, 1] : [hash(i) < .5 ? -1 : 1]) { const u = e * (w / 2 - .55); put('chim', 1500, x + Math.cos(yaw) * u, z + Math.sin(yaw) * u, yaw, .75, top + .9, 1.1, shade(m === 4 ? COLS.stone : COLS.brick, i + 2), 0, up); }
    return;
  }
  build(m > 4 ? 'barn' : 'house', x, z, a * RAD, w, m > 4 ? 1.1 + st * 1.8 : .4 + st * 2.8, d, m === 0 || m === 6 ? COLS.brick : m === 1 ? FRAME[i % 4] : m === 3 ? '#dcc58e' : m === 5 ? COLS.barn : m === 4 || i % 3 === 0 ? COLS.stone : COLS.log, i); });
// Behind each town house, now and then, a kitchen, shed or stable, and a rail fence between the lots.
const yard = (x, z, r = 0) => inPoly(D.yard, x, z) || r && [[r, 0], [-r, 0], [0, r], [0, -r]].some(o => inPoly(D.yard, x + o[0], z + o[1]));
const at = (f, s) => { const [x, z, u, v] = D.block; return [x + u * f - v * s, z + v * f + u * s]; }, yawF = Math.atan2(D.block[3], D.block[2]);
const lots = []; D.town.forEach(([x, z, a, w, d, , m], i) => { const real = i < D.traced; if (real && (m > 4 || w * d < 45)) return; const q = nearest(x, z, D.streets.flatMap(l => l.slice(1).map((p, j) => [...l[j], ...p]).filter(p => Math.abs(p[0] - x) < 90 && Math.abs(p[1] - z) < 90))), L = Math.hypot(x - q[2], z - q[3]) || 1, u = (x - q[2]) / L, v = (z - q[3]) / L; if (L > 60) return; const at = 17 + hash(i + .1) * 12, tx = x + u * at, tz = z + v * at; if (real && L > 15) return; if (!real && hash(i) < .5 && offRoad(tx, tz) > 14 && !yard(tx, tz, 4) && !wet(tx, tz, 4.5)) build('barn', tx, tz, a * RAD, 4 + hash(i + .2) * 3, 2.6, 3.6 + hash(i + .3) * 2, i % 5 ? COLS.barn : COLS.brick, i); if (i % 2) lots.push([[x + u * 7 + v * w * .5, z + v * 7 - u * w * .5], [x + u * 38 + v * w * .5, z + v * 38 - u * w * .5]]); });
const TREE = ['#4d6b34', '#56733a', '#466330', '#5f773b', '#6b7a3c'], trunks = [], BARE = PARTS.map(p => p.bare).filter(Boolean), tree = (x, z, h, i, own) => { if (!own && BARE.some(f => f(x, z)) || wet(x, z, .8)) return; trunks.push(x, z); return put('tree', 500, x, z, hash(i) * 6.28, h * (.85 + hash(i + 1) * .35), h, h * (.85 + hash(i + 2) * .35), shade(TREE[Math.floor(hash(i + 3) * 5)], i + 4)); };
const LARGE = {h: [11, 5.8, 7], l: [16, 6.2, 11], b: [15, 5, 9.5], c: [14, 4.6, 8.5]}, farms = [];
const kit = {T, U, H, RAD, clamp, hash, lin, shade, COLS, FRAME, BRICK, put, build, block, low, clearOf, offRoad, nearest, inPoly, tree, at, yawF, wet};
D.farms.forEach(([n, kind, x, z], i) => {
  if (kind === 'n') return farms.push({n, x, z, v: 1});
  if (PARTS.some(p => p.farm?.([n, kind, x, z], i, kit, D))) return n && farms.push({n, x, z});
  const [w, h, d] = LARGE[kind], a = nearest(x, z)[1];
  build(kind === 'b' ? 'barn' : kind === 'c' ? 'church' : 'house', x, z, a, w, h, d, kind === 'b' ? COLS.barn : [COLS.brick, FRAME[0], COLS.stone, FRAME[1]][Math.floor(hash(i * 7) * 4)], i);
  for (let t = 0; t < (kind === 'b' ? 1 : 4); t++) { const q = hash(i * 9 + t) * 6.28, r = 13 + hash(i * 5 + t) * 14, tx = x + Math.cos(q) * r, tz = z + Math.sin(q) * r; if (offRoad(tx, tz) > 6) tree(tx, tz, 9 + hash(i + t * 3) * 6, i * 13 + t); }
  if (n) farms.push({n, x, z});
});
const marks = D.marks.map(([kind, n, x, z, a, w, d, st, c, note], i) => {
  let yaw = a * RAD; const col = c ? c === 1 ? FRAME[0] : COLS.stone : COLS.brick, H0 = st * 3.4, flip = (u, v) => { const e = (q) => nearest(x + (Math.cos(yaw) * u - Math.sin(yaw) * v) * q, z + (Math.sin(yaw) * u + Math.cos(yaw) * v) * q)[0]; if (e(1) > e(-1)) yaw += Math.PI; };
  const on = (set, u, v, up, sx, sy, sz, c = '#fff') => { const X = x + Math.cos(yaw) * u - Math.sin(yaw) * v, Z = z + Math.sin(yaw) * u + Math.cos(yaw) * v; put(set, 1500, X, Z, yaw, sx, sy, sz, lin(c), 0, low(x, z, yaw, w, d) + up); };
  const own = PARTS.map(p => p.marks?.[kind]).find(Boolean); if (own) return {n, note, x, z, h: own({kind, n, x, z, yaw, w, d, st, col, i, note}, kit) || 12};
  if (kind === 'court') { yaw = yawF; [w, d] = [d, w]; build('hall', x, z, yaw, w, 8.2, d, col, i); on('court', w / 2, 0, 0, 1, 1, 1); on('cupola', w / 2 - 3.8, 0, 0, 1, 1, 1); }
  else if (kind === 'ruin') { on('ruin', 0, 0, 0, 1, 1, 1); block(x, z, yaw, 16, 1); }
  else if (kind === 'hotel') { flip(0, d / 2); build('house', x, z, yaw, w, 9.6, d, col, i); on('porch', 0, d / 2 + 1.4, 0, w, 9.2, 2.8); }
  else if (kind === 'manor') { put('manor', 1500, x, z, yaw, 1, 1, 1, [1, 1, 1], 0, low(x, z, yaw, w, d)); block(x, z, yaw, w, d); block(x - Math.cos(yaw) * 9.2 - Math.sin(yaw) * 2.9, z - Math.sin(yaw) * 9.2 + Math.cos(yaw) * 2.9, yaw, 10.8, 9); block(x + Math.cos(yaw) * 5.5 + Math.sin(yaw) * 2, z + Math.sin(yaw) * 5.5 - Math.cos(yaw) * 2, yaw, 3, 9); for (const [f, s, h] of [[17, 11, 13], [13, 15.5, 12], [9, -20, 13], [-6, -15, 12], [-22, 9, 13]]) tree(x + Math.cos(yaw) * f - Math.sin(yaw) * s, z + Math.sin(yaw) * f + Math.cos(yaw) * s, h, f * 7 + s); }
  else if (kind === 'meeting') { for (const [i, u, v] of [[0, 17, 15], [1, 22, -13], [2, -15, 11], [3, -14, -8], [4, 9, 31], [5, 30, 4], [6, -4, 33]]) { const c = Math.cos(yaw), n = Math.sin(yaw); tree(x + u * c - v * n, z + u * n + v * c, 13 + i % 3 * 2, i + 90); } put('meeting', 1500, x, z, yaw, 1, 1, 1, [1, 1, 1], 0, low(x, z, yaw, w, d) + .5); block(x, z, yaw, w, d); D.graves.forEach(([a, b], i) => { if (clearOf(a, b)[0] === a) put('stone', 500, a, b, yaw + (hash(i) - .5) * .25, .85 + hash(i + 2) * .4, .7 + hash(i + 1) * .6, 1, [1, 1, 1]); }); }
  else if (kind === 'cabin') { put('cabin', 1500, x, z, yaw, 1, 1, 1, [1, 1, 1], 0, low(x, z, yaw, w, d)); block(x, z, yaw, w, d); }
  else if (kind === 'barn') build('barn', x, z, yaw, w, 5.6, d, COLS.barn, i);
  else if (kind === 'house') build('house', x, z, yaw, w, H0, d, col, i);
  else { flip(w / 2, 0); build('church', x, z, yaw, w, 7.8, d, col, i); if (kind === 'steeple') on('steeple', w / 2 + 1.2, 0, 0, 1, [.72, .86, 1][i % 3], 1, col); }
  return {n, note, x, z, h: kind === 'steeple' ? 26 : kind === 'court' ? 21 : 12};
});

// The courthouse block, laid out from Taylor’s sketch: the gallery building, brick walks, fence posts, trees and a street lamp.
const held = {prisoners: [], guards: []};
{ const [gx, gz] = at(22, 19.5), [px, pz] = at(22, 15), yaw = yawF + Math.PI; block(gx, gz, yaw, 34, 9); put('row', 1500, px, pz, yaw, 1, 1, 1, [1, 1, 1], 0, Math.max(...[[39, 15], [5, 15]].map(q => H(...at(...q)))) + .05);
  const walk = (f0, s0, f1, s1, w) => { const n = Math.ceil(Math.hypot(f1 - f0, s1 - s0) / 3), L = Math.hypot(f1 - f0, s1 - s0) / n; for (let i = 0; i < n; i++) { const t = (i + .5) / n, [x, z] = at(f0 + (f1 - f0) * t, s0 + (s1 - s0) * t), a = yawF + Math.atan2(s1 - s0, f1 - f0), h0 = H(x - Math.cos(a) * L / 2, z - Math.sin(a) * L / 2), h1 = H(x + Math.cos(a) * L / 2, z + Math.sin(a) * L / 2); put('slab', 500, x, z, a, L, 1, w, [1, 1, 1], h1 - h0, (h0 + h1) / 2); } };
  walk(48.9, 5.2, -40, 4.2, 2.2); walk(48.9, 13.6, -8, 13.4, 2.5); walk(47.5, 4.1, 47.5, -17.8, 2.8); walk(46, -7, 17.5, -7, 2.4);
  for (const q of [[46, 4], [46, -17.6], [-12, -17.6], [-12, 4], [46, -5], [46, -9], [30, 4], [15, 4], [0, 4]]) put('post', 500, ...at(...q), yawF, 1, 1, 1, [1, 1, 1]);
  put('lamp', 500, ...at(47.6, 13.5), 0, 1, 1, 1, [1, 1, 1]);
  [[34, 1.6, 5.8], [31, -2.8, 5.6], [31, -11.3, 5.9], [33, -15.6, 6.2], [21, 1.9, 6.4], [-18, -4, 8], [-24, -12, 9], [-34, -2, 9]].forEach(([f, s, h], i) => tree(...at(f, s), h, 900 + i));
  // After Third Winchester the yard was full of Confederate prisoners. How many, and where each one stands, is made up.
  for (let i = 0; i < 420; i++) { const f = -14 + hash(i + .11) * 58.5, s = -16.8 + hash(i + .37) * 20, [x, z] = at(f, s); if (f < 18.5 && s > -16.5 && s < 2.5 || Math.abs(s + 7) < .5) continue; held.prisoners.push([x, z, hash(i + .5) * 6.28]); }
  for (const [f, s, a] of [[44, 5.4, 0], [37, 5.1, 3], [31, 5.6, .2], [25, 5.2, 3.1], [17, 5.3, 0], [8, 5.2, 0], [-3, 5.1, 0], [-14, 4.9, 0], [47.3, 4, 1.4], [47.5, -2, 1.7], [47.2, -5.6, 1.6], [47.4, -8.8, 1.5], [47.3, -15, 1.6], [47.4, -17, 1.5], [36, 12.9, 2.4], [33.5, 13.3, 3.6], [-22, 7, .1], [-22, 8.5, .1], [-22, 10, .1], [-23.5, 7.7, .1], [-23.5, 9.2, .1]]) held.guards.push([...at(f, s), a]); }

// Woods: rows a little out of line, thinner near the edge of a road.
let id = 0;
function fill(poly, gap, tall, skip) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of poly) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } for (let z = c; z < d; z += gap * .87) for (let x = a; x < b; x += gap) { id++; const px = x + (hash(id) - .5) * gap * .9, pz = z + (hash(id + .5) - .5) * gap * .9; if (hash(id + .3) < skip || !inPoly(poly, px, pz) || offRoad(px, pz) < 8 || clearOf(px, pz)[0] !== px) continue; tree(px, pz, tall * (.75 + hash(id + .7) * .5), id); } }
for (const w of D.woods) fill(w, 12, 17, .08);
for (const w of D.open) fill(w, 34, 14, .3);
D.orchards.forEach(([p, q, r, s]) => { const u = Math.hypot(q[0] - p[0], q[1] - p[1]), v = Math.hypot(s[0] - p[0], s[1] - p[1]), m = Math.round(u / 9), n = Math.round(v / 9); for (let i = 1; i < m; i++) for (let j = 1; j < n; j++) { const x = p[0] + (q[0] - p[0]) * i / m + (s[0] - p[0]) * j / n, z = p[1] + (q[1] - p[1]) * i / m + (s[1] - p[1]) * j / n; if (offRoad(x, z) > 6 && clearOf(x, z)[0] === x) tree(x, z, 5 + hash(x) * 1.2, id++); } });
// Yard trees between the town’s houses.
{ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of D.edge) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let z = z0; z < z1; z += 22) for (let x = x0; x < x1; x += 22) { id++; const a = x + hash(id) * 24, b = z + hash(id + .5) * 24; if (hash(id + .2) > .8 || !inPoly(D.edge, a, b) || offRoad(a, b) < 9 || yard(a, b, 2) || [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].some(o => clearOf(a + o[0], b + o[1])[0] !== a + o[0])) continue; tree(a, b, 7 + hash(id + .9) * 6, id); } }

for (const [x, z, a, f] of D.platforms) put('plank_' + f, 500, x, z, a * RAD, 1, 1, 1, [1, 1, 1], 0, H(x, z) + .02);
// Fences: panels of zigzag rails, or a low stone wall. They leave a gap at every road and house.
// rails: every piece of fence and wall that is drawn, [x0, z0, x1, z1, 1 fence or 2 stone wall or 5 board fence, plus 10 between town lots, 20 along a road, 30 round a farmyard, garden or graveyard], for the men (land.js) and the checks (build/ground.js)
const rails = []; let railOf = 0;
const fence = (l, kind, min) => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 3)), yaw = Math.atan2(d - b, c - a), L = Math.hypot(c - a, d - b) / n; for (let j = 0; j < n; j++) { const t = (j + .5) / n, x = a + (c - a) * t, z = b + (d - b) * t; if (offRoad(x, z) < min || clearOf(x, z)[0] !== x || wet(x, z, L / 2 + .2) || railOf === 2 && window.HOLD?.bare(x, z)) continue; const e = L / 2, p = Math.cos(yaw) * e, q = Math.sin(yaw) * e, h0 = H(x - p, z - q), h1 = H(x + p, z + q); if (kind !== 'iron' && yard(x, z, 1)) continue; put(kind === true ? 'wall' : kind || 'rail', 500, x, z, yaw, L, 1, 1, [1, 1, 1], h1 - h0, (h0 + h1) / 2); rails.push(x - p, z - q, x + p, z + q, (kind === true ? 2 : kind === 'board' ? 5 : 1) + railOf * 10); } } };
D.fences.forEach((f, i) => fence(f, i % 4 === 1, 7)); for (const f of D.stone) fence(f, true, 3); for (const f of D.iron) fence(f, 'iron', 4);
// Board fences that a report names (site/parts/wall.js), and no roadside rail fence where a wall or one of these stands (HOLD.bare, in fence above). In rails they are kind 5.
for (const f of window.HOLD?.boards || []) fence(f, 'board', 5.5);
railOf = 1; for (const l of lots) fence(l, false, 12); railOf = 2;
const beside = (l, o) => l.map(([x, z], i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], n = Math.hypot(u, v) || 1; return [x - v / n * o, z + u / n * o]; });
for (const [kind, l] of D.roads) for (const s of [1, -1]) fence(beside(l, s * (kind === 'p' ? 9.5 : 6.5)), false, kind === 'p' ? 8 : 5.5);

// Forts and trenches: a bank of earth along the line the map draws, with a step inside to stand on and a ditch-side slope outside.
function berm(line, closed, tall, ditch) { // ditch: lay the wall out in metres, with a ditch in front.
  const pts = [], P = [], N = [], C = [], Q = [], ix = []; let area = 0; const l = closed ? [...line, line[0]] : line;
  for (let i = 1; i < l.length; i++) { area += l[i - 1][0] * l[i][1] - l[i][0] * l[i - 1][1]; const n = Math.max(1, Math.round(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 5)); for (let j = 0; j < n; j++) pts.push([l[i - 1][0] + (l[i][0] - l[i - 1][0]) * j / n, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * j / n]); }
  if (!closed) pts.push(l.at(-1)); const out = closed && area < 0 ? -1 : 1, m = pts.length;
  const wide = ditch ? 1 : tall / 2.4, cut = ditch ? [[13, -.3, '#75784c'], [10.2, .24, '#7d7c4e'], [8.6, .05, '#5f5138'], [6, .05, '#5a4c35'], [1.7, 1, '#7d7750'], [-.9, .97, '#8a7657'], [-1.4, .5, '#8f7a5a'], [-3.6, .47, '#877554'], [-6, -.3, '#75784c']] : [[5.4, -.6, '#6d7a45'], [1.6, 1, '#7d7750'], [-.9, .97, '#8a7657'], [-1.5, .5, '#8f7a5a'], [-3.4, .48, '#877554'], [-5, -.6, '#75784c']], S = cut.length;
  pts.forEach(([x, z], i) => { const a = closed ? pts[(i - 1 + m) % m] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % m] : pts[Math.min(m - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], n = Math.hypot(u, v) || 1, ox = v / n * out, oz = -u / n * out;
    cut.forEach(([o, h, c], j) => { const px = x + ox * o * wide, pz = z + oz * o * wide; P.push(px, H(px, pz), pz); Q.push(h * tall); C.push(...lin(c)); const p = cut[Math.max(0, j - 1)], q = cut[Math.min(S - 1, j + 1)], du = p[0] - q[0], dh = (p[1] - q[1]) * 2.4, w = Math.hypot(du, dh) || 1; N.push(-ox * dh / w, du / w, -oz * dh / w); }); });
  for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < S - 1; j++) { const a = i * S + j, b = (i + 1) % m * S + j; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); for (const [n, d, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['up', Q, 1]]) g.setAttribute(n, new T.Float32BufferAttribute(d, s)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.center.y *= 1.4; g.boundingSphere.radius += 200; const q = new T.Mesh(g, mats.berm); group.add(q); return q;
}
// The forts are laid out on a fine grid by distance from the wall, so the ditch stays clean at the sharp corners.
// gate: leave a way in between the last point and the first. open: a work with no back, its line running so that the ditch is on the left.
function star(line, gate, tall, open) {
  const cut = [[-6, -.3, '#75784c'], [-3.6, .47, '#877554'], [-1.6, .5, '#8f7a5a'], [-.9, .97, '#8a7657'], [.9, 1, '#84745a'], [1.7, .98, '#7d7750'], [6, .17, '#5a4c35'], [8.6, .17, '#5f5138'], [10.2, .38, '#7d7c4e'], [13, -.3, '#75784c']].map(([o, h, c]) => [o, h, lin(c)]);
  const n = line.length, segs = line.map((p, i) => [p, line[(i + 1) % n]]).slice(0, gate || open ? n - 1 : n), mid = gate && [(line[0][0] + line[n - 1][0]) / 2, (line[0][1] + line[n - 1][1]) / 2], dir = gate && Math.atan2(line[0][1] - line[n - 1][1], line[0][0] - line[n - 1][0]);
  const xs = line.map(p => p[0]), zs = line.map(p => p[1]), st = .8, x0 = Math.min(...xs) - 14, z0 = Math.min(...zs) - 14, nx = Math.ceil((Math.max(...xs) + 14 - x0) / st), nz = Math.ceil((Math.max(...zs) + 14 - z0) / st), h = new Float32Array(nx * nz).fill(-9), col = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + i * st, z = z0 + j * st; let d = 1e9, inside = false, past = 0;
    for (const [p, q] of segs) { const u = q[0] - p[0], v = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(p[0] + u * t - x, p[1] + v * t - z)); }
    if (open) { const near = (p, q) => { const u = q[0] - p[0], v = q[1] - p[1], L = Math.hypot(u, v); return [-((x - p[0]) * u + (z - p[1]) * v) / L, Math.hypot(x - p[0], z - p[1])]; }; for (const [a, b] of [near(line[0], line[1]), near(line[n - 1], line[n - 2])]) if (a > 0 && b - d < .001) past = a; }
    for (let k = 0; k < n; k++) { const p = line[k], q = line[(k + 1) % n]; if (p[1] > z !== q[1] > z && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) inside = !inside; }
    if (open) { let best = 1e9, s = 0; for (const [p, q] of segs) { const u = q[0] - p[0], v = q[1] - p[1], L2 = u * u + v * v, t = Math.max(0, Math.min(1, ((x - p[0]) * u + (z - p[1]) * v) / L2)), e = Math.hypot(p[0] + u * t - x, p[1] + v * t - z), side = (u * (z - p[1]) - v * (x - p[0])) / Math.sqrt(L2); if (e < best - .001 || e < best + .001 && Math.abs(side) > Math.abs(s)) { best = Math.min(best, e); s = side; } } inside = s < 0; }
    if (inside) d = -d; let k = 1; while (k < cut.length - 1 && d > cut[k][0]) k++; const a = cut[k - 1], b = cut[k], t = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); let y = a[1] + (b[1] - a[1]) * t;
    if (gate) { const u = x - mid[0], v = z - mid[1], along = Math.abs(u * Math.cos(dir) + v * Math.sin(dir)), off = Math.abs(v * Math.cos(dir) - u * Math.sin(dir)); if (off < 15 && y > .17) y = Math.max(.17, Math.min(y, .17 + Math.max(0, along - 1.8) * .75)); }
    if (past) y += (-.3 - y) * Math.min(1, past / 3);
    h[j * nx + i] = d < -6.5 || d > 13.5 || past > 3.5 ? -9 : y; col[j * nx + i] = a[2].map((c, m) => c + (b[2][m] - c) * t);
  }
  const P = [], N = [], C = [], Q = [], ix = [], id = new Int32Array(nx * nz).fill(-1);
  const at = (i, j, y) => { const v = h[Math.max(0, Math.min(nz - 1, j)) * nx + Math.max(0, Math.min(nx - 1, i))]; return v < -1 ? y : v; };
  const vert = (i, j) => { const k = j * nx + i; if (id[k] >= 0) return id[k]; const x = x0 + i * st, z = z0 + j * st, y = h[k], a = (at(i - 1, j, y) - at(i + 1, j, y)) * tall / st / 2, b = (at(i, j - 1, y) - at(i, j + 1, y)) * tall / st / 2, w = Math.hypot(a, 1, b); P.push(x, H(x, z), z); N.push(a / w, 1 / w, b / w); C.push(...col[k]); Q.push(y * tall); return id[k] = Q.length - 1; };
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; if (Math.min(h[k], h[k + 1], h[k + nx], h[k + nx + 1]) < -1) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); Math.abs(h[k] - h[k + nx + 1]) < Math.abs(h[k + 1] - h[k + nx]) ? ix.push(a, c, d, a, d, b) : ix.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); for (const [m, d, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['up', Q, 1]]) g.setAttribute(m, new T.Float32BufferAttribute(d, s)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.center.y *= 1.4; g.boundingSphere.radius += 200; const q = new T.Mesh(g, mats.berm); group.add(q); return q;
}
// Each work appears once it had been dug. Fort Collier dates from 1861, the rest from the Union occupations that followed.
const DUG = {collier: '1861-07', milroy: '1862-07', star: '1863-01', west: '1863-01'}, works = [...Object.keys(D.forts).filter(f => f !== 'west').map(f => ({f, from: DUG[f], m: star(D.forts[f], f !== 'collier', 2.7)})), ...D.opened.map((o, i) => ({from: DUG[o.f], m: star(o.l, false, 2.7, true)})), {from: '1861-07', m: berm(D.spur, false, 2, true)}, ...D.trench.map(t => ({from: '1863-01', m: berm(t, false, 1.6)}))];
let today = ''; // gun platforms come with their fort
function date(d) { let changed = false; today = d; for (const w of works) { const v = d >= w.from; if (v !== w.m.visible) { w.m.visible = v; changed = true; } } return changed; }

railOf = 3; for (const p of PARTS) p.build?.({...kit, fence}, D);
const FAR = 1e9; for (const s of [...BIG, 'house', 'low', 'mid', 'high', 'chim', 'church', 'barn', 'steeple', 'court', 'cupola', 'porch', 'ruin', 'hall', 'row', 'manor', 'cabin', 'meeting']) bake(s, [[s, 'obj', 0, FAR]]);
for (const s of SMALL) bake(s, [[s, 'obj', 0, 1300]]);
const trees = sets.tree.cells.size; {
  // Far off, every third tree stands in for its neighbors.
  const thin = {size: 2000, cells: new Map()}; let i = 0;
  for (const c of sets.tree.cells.values()) for (let j = 0; j < c.a.length / 4; j++) { if (i++ % 3) continue; const x = c.a[j * 4], z = c.a[j * 4 + 1], a = Math.floor(x / 2000), b = Math.floor(z / 2000), key = a * 10007 + b; let q = thin.cells.get(key); if (!q) thin.cells.set(key, q = {x: (a + .5) * 2000, z: (b + .5) * 2000, a: [], b: [], c: []}); q.a.push(...c.a.slice(j * 4, j * 4 + 4)); const f = c.b[j * 4 + 1] > 8 ? 1.65 : 1.2; q.b.push(c.b[j * 4] * f, c.b[j * 4 + 1] * 1.05, c.b[j * 4 + 2] * f, 0); q.c.push(...c.c.slice(j * 3, j * 3 + 3)); }
  sets.thin = thin; bake('tree', [['tree', 'tree', 0, 260], ['blob', 'tree', 260, 1100], ['tuft', 'tree', 1100, 2600]]); bake('thin', [['tuft', 'tree', 2600, FAR]]);
}
// Squares of the full woods and of the thinned woods have different sizes, so each big square hands over as a whole.
for (const t of sets.thin.list) t.kids = sets.tree.list.filter(q => Math.abs(q.x - t.x) < 1000 && Math.abs(q.z - t.z) < 1000);

const gap = (o, c, up) => Math.hypot(Math.max(0, Math.abs(c.x - o.x) - o.r), Math.max(0, Math.abs(c.z - o.z) - o.r), up);
const LEAF = {3: '#b59b86', 5: '#f2ffd0', 6: '#ffffff', 7: '#fbf6dc', 9: '#efe0a8'};
function update(cam, mode, units, month, night, height) {
  const c = cam.position, up = Math.max(0, height), g = mode === 'ground';
  for (const s of SMALL) for (const o of sets[s]?.list || []) o.m.visible = (!PLANKS.includes(s) || today >= DUG[s.slice(6)]) && gap(o, c, up) < o.far;
  for (const t of sets.thin.list) { const thin = gap(t, c, up) > 1500; t.m.visible = thin; for (const o of t.kids) { const d = gap(o, c, up); o.m.visible = !thin && (d >= o.near && d < o.far); } }
  E.clear.value = g ? 7 : 0; E.leaf.value.set(LEAF[month] || (month > 9 || month < 3 ? '#b59b86' : '#f6ecc4')); E.night.value = night;
  let n = 0; for (const u of units) { if (n >= 24 || g) break; const r = u.len / 2; E.lines.value[n].set(u.x - u.ax * r, u.z - u.az * r, u.x + u.ax * r, u.z + u.az * r); E.wide.value[n++] = 12 + u.s * 5; } E.n.value = n;
}
for (const s in sets) if (![...SMALL, 'tree', 'thin'].includes(s)) for (const o of sets[s].list) o.m.visible = true;

// ---- the colors of the ground: fields, woodland floor, dirt streets and roads ----
function paint(g, b, sx, sz, pikes, boost) {
  const path = (l, shut) => { g.beginPath(); l.forEach((q, i) => g[i ? 'lineTo' : 'moveTo']((q[0] - b.x) * sx, (q[1] - b.z) * sz)); if (shut) g.closePath(); }, [x0, z0, x1, z1] = D.box;
  g.save(); g.globalCompositeOperation = 'destination-over'; g.drawImage(fields, (x0 - b.x) * sx, (z0 - b.z) * sz, (x1 - x0) * sx, (z1 - z0) * sz); g.restore();
  g.fillStyle = 'rgba(70,76,42,.85)'; for (const w of D.woods) { path(w, true); g.fill(); }
  g.fillStyle = 'rgba(122,120,80,.85)'; path(D.edge, true); g.fill(); for (const w of works) if (w.f && w.m.visible) { g.fillStyle = 'rgba(128,120,82,.8)'; path(D.forts[w.f], true); g.fill(); }
  g.fillStyle = 'rgba(112,130,70,.9)'; path(D.lawn, true); g.fill();
  g.fillStyle = '#4f7f8e'; for (const p of [...D.ponds, ...D.creek.slice(0, D.run ? D.run.nat.length : D.creek.length)]) { path(p, true); g.fill(); }
  const line = (l, c, w) => { path(l); g.strokeStyle = c; g.lineWidth = Math.max(w * sx, .8); g.stroke(); };
  // Beyond the survey’s edge the old pikes follow today’s roads.
  g.save(); g.beginPath(); g.rect(0, 0, g.canvas.width, g.canvas.height); for (const e of D.ext) { e.forEach((q, i) => g[i ? 'lineTo' : 'moveTo']((q[0] - b.x) * sx, (q[1] - b.z) * sz)); g.closePath(); } g.clip('evenodd'); pikes(); g.restore();
  for (const r of D.roads) line(r[1], r[0] === 'p' ? '#b9a27c' : '#a8926c', (r[0] === 'p' ? 10 : 6) * boost);
  for (const s of D.walks) line(s, '#94806b', 18); for (const s of D.alleys) line(s, '#a3906f', 5);
  for (const s of D.streets) line(s, '#b09a76', 11 * boost);
  line(D.lane, '#b09a76', 7.4 * boost);
  for (const p of PARTS) p.paint?.(g, path, line, boost);
  line(D.rail, '#8d8578', 5 * boost); line(D.rail, '#4b4139', 2 * boost);
}
return {group, sets, held, date, street, update, paint, clearOf, farms, marks, trees, mats, solid, offRoad, trunks, wet, rails};
}
