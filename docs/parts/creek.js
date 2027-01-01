// Town Run through the town, and the water everything else keeps out of.
// On record (the October 1885 insurance map, sheets 5 and 6): where the run lay open, where it was a "Covered Creek", that it went under
// Cameron and Kent Streets, and that it was 8 to 11 feet wide. The Army's 1873 survey draws the same course as a thin line.
// Reconstruction: the stone walls and copings, the depth of the bed, the look of the culvert mouths and parapets, and the course above
// Washington Street and below Kent Street, which follows today's stream line. The line itself comes from parts/zyx_creek.py (era.json, run).
(() => {
const KX = 86291.37, KZ = 111132, CELL = 40, DEEP = .85;
let W = null;
// Every stream as short straight pieces in a grid of squares: how far a spot is from the nearest water's edge (less than 0: in the water).
function water(D, rows) {
  const R = D.run; if (!R) return null;
  const G = new Map(), segs = [], [x0, z0, x1, z1] = D.box;
  const add = (l, half, kind) => { for (let i = 1; i < l.length; i++) { const s = [l[i - 1][0], l[i - 1][1], l[i][0], l[i][1], half, kind], m = half + 9; segs.push(s);
    for (let a = Math.floor((Math.min(s[0], s[2]) - m) / CELL); a <= Math.floor((Math.max(s[0], s[2]) + m) / CELL); a++) for (let b = Math.floor((Math.min(s[1], s[3]) - m) / CELL); b <= Math.floor((Math.max(s[1], s[3]) + m) / CELL); b++) { const k = a * 10007 + b; G.get(k)?.push(s) || G.set(k, [s]); } } };
  // the open channel stops square at its end walls: its ends are drawn in by its own half width, so that the round ends of the pieces stop there
  const trim = (l, h) => { const q = l.map(p => [...p]); for (const [i, j] of [[0, 1], [q.length - 1, q.length - 2]]) { const d = Math.hypot(q[j][0] - q[i][0], q[j][1] - q[i][1]), t = Math.min(.9, h / d); q[i] = [q[i][0] + (q[j][0] - q[i][0]) * t, q[i][1] + (q[j][1] - q[i][1]) * t]; } return q; };
  for (const o of R.open) add(trim(o.l, o.w / 2 + R.side), o.w / 2 + R.side, 2);
  for (const o of R.nat) add(o.l, o.w / 2, 1);
  for (const r of rows) if (r.k === 'w' && r.n !== 'Town Run') for (const l of r.l) { if (l.length < 2) continue; const p = l.map(q => [(q[1] + 78.16) * KX, (39.18 - q[0]) * KZ]); if (p.some(q => q[0] > x0 && q[0] < x1 && q[1] > z0 && q[1] < z1)) add(p, R.wide / 2, 0); }
  const gap = (x, z) => { let best = 1e9; const l = G.get(Math.floor(x / CELL) * 10007 + Math.floor(z / CELL)); if (l) for (const s of l) { const u = s[2] - s[0], v = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * u + (z - s[1]) * v) / (u * u + v * v || 1))), d = Math.hypot(s[0] + u * t - x, s[1] + v * t - z) - s[4]; if (d < best) best = d; } return best; };
  const wet = (x, z, pad = 0) => gap(x, z) < pad;
  W = window.CREEK = {segs, gap, wet, run: R, box: null, n: {}};
  return wet;
}
const STONE = '#7d796b', CAP = '#8e8a7a', DARK = '#191b1a', RING = '#9c9786', WATER = '#2f4d52';
(window.ERA_PARTS ||= []).push({
  water,
  big: ['crun', 'chead', 'cface', 'cpar'],
  shapes: (shape, lin) => {
    // a culvert mouth: a wall across the end of the channel with a dark half-round opening; it looks toward +x. top: how far it stands above the ground
    const mouth = top => shape(s => { s.box(-.5, 0, -1.1, top, -.7, .7, STONE, 0); s.box(-.56, .06, top, top + .1, -.74, .74, CAP, 0);
      for (const [x, r, h, c] of [[.012, .5, .9, RING], [.024, .42, .76, DARK]]) for (let i = 0; i < 8; i++) { const p = j => [x, -DEEP + Math.sin(j / 8 * Math.PI) * h, Math.cos(j / 8 * Math.PI) * r]; s.tri([x, -DEEP, 0], p(i + 1), p(i), lin(c), 0); } });
    return {
      // one length of the walled run: water below, a wall and its coping on each side. Along x, one unit long and one unit wide; heights in metres.
      crun: shape(s => { s.quad([-.5, -DEEP, .5], [.5, -DEEP, .5], [.5, -DEEP, -.5], [-.5, -DEEP, -.5], WATER);
        for (const k of [1, -1]) { s.box(-.5, .5, -1.1, .2, Math.min(k * .5, k * .64), Math.max(k * .5, k * .64), STONE, 0); s.box(-.5, .5, .2, .27, Math.min(k * .48, k * .67), Math.max(k * .48, k * .67), CAP, 0); } }),
      chead: mouth(.72), cface: mouth(.3),
      // a low parapet where a street goes over the unwalled run
      cpar: shape(s => { s.box(-.5, .5, -.4, .62, -.22, .22, STONE, 0); s.box(-.51, .51, .62, .71, -.26, .26, CAP, 0); }),
    };
  },
  build(kit, D) {
    const R = D.run; if (!R || !W) return; const {T, H, put} = kit; let pieces = 0, heads = 0;
    // The ground is cut away over the open channel: a small picture that holds, for each spot, how far inside the channel it is.
    let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const o of R.open) for (const [x, z] of o.l) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); }
    const ST = .4, RANGE = 1.6, bx = a - 4, bz = c - 4, nx = Math.ceil((b - a + 8) / ST), nz = Math.ceil((d - c + 8) / ST), px = new Uint8Array(nx * nz);
    for (const o of R.open) { const half = o.w / 2 + .1, l = o.l, m = half + RANGE + ST;
      for (let i = 1; i < l.length; i++) { const [p, q, r, s] = [l[i - 1][0], l[i - 1][1], l[i][0], l[i][1]], u = r - p, v = s - q, L2 = u * u + v * v || 1, L = Math.sqrt(L2), first = i === 1, last = i === l.length - 1;
        for (let j = Math.max(0, Math.floor((Math.min(q, s) - m - bz) / ST)); j <= Math.min(nz - 1, Math.ceil((Math.max(q, s) + m - bz) / ST)); j++) for (let k = Math.max(0, Math.floor((Math.min(p, r) - m - bx) / ST)); k <= Math.min(nx - 1, Math.ceil((Math.max(p, r) + m - bx) / ST)); k++) {
          const x = bx + (k + .5) * ST, z = bz + (j + .5) * ST, t0 = ((x - p) * u + (z - q) * v) / L2, t = Math.max(0, Math.min(1, t0)); let e = Math.hypot(p + u * t - x, q + v * t - z) - half;
          // square ends: the channel stops at its end walls
          if (first && t0 < 0) e = Math.max(Math.abs((x - p) * v - (z - q) * u) / L - half, -t0 * L); if (last && t0 > 1) e = Math.max(Math.abs((x - p) * v - (z - q) * u) / L - half, (t0 - 1) * L);
          const val = Math.max(0, Math.min(255, Math.round(128 - e / RANGE * 127))); if (val > px[j * nx + k]) px[j * nx + k] = val; } } }
    const tex = new T.DataTexture(px, nx, nz, T.RedFormat); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true;
    if (kit.U.cut) kit.U.cut.value = tex; W.box = [bx, bz, nx * ST, nz * ST];
    // The channel itself, in short lengths that follow the ground. Where the run comes in from open country the bed climbs to the ground over a few yards.
    for (const o of R.open) { const l = o.l, cum = [0]; for (let i = 1; i < l.length; i++) cum.push(cum[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const total = cum.at(-1);
      for (let i = 1; i < l.length; i++) { const L = cum[i] - cum[i - 1], n = Math.max(1, Math.round(L / 2.4)), yaw = Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]);
        for (let j = 0; j < n; j++) { const at = f => [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * f, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * f], [x0, z0] = at(j / n), [x1, z1] = at((j + 1) / n), s = cum[i - 1] + L * (j + .5) / n, h0 = H(x0, z0), h1 = H(x1, z1);
          const deep = Math.min(1, o.a === 'ramp' ? Math.max(.06, s / 12) : 1, o.b === 'ramp' ? Math.max(.06, (total - s) / 12) : 1);
          put('crun', 1500, (x0 + x1) / 2, (z0 + z1) / 2, yaw, L / n + .35, deep, o.w, [1, 1, 1], h1 - h0, (h0 + h1) / 2); pieces++; } }
      const end = (p, q, kind, flip) => { if (kind === 'ramp') return; const yaw = Math.atan2(q[1] - p[1], q[0] - p[0]) + (flip ? Math.PI : 0); put(kind === 'street' ? 'chead' : 'cface', 1500, p[0], p[1], yaw, 1, 1, o.w, [1, 1, 1], 0, H(p[0], p[1])); heads++; };
      end(l[0], l[1], o.a, false); end(l.at(-1), l.at(-2), o.b, false); }
    // Where a street goes over the unwalled run: a parapet on each side of the roadway, the street carried across between them.
    for (const [x, z, road, flow] of R.cross) for (const k of [1, -1]) put('cpar', 1500, x + Math.cos(flow) * 6 * k, z + Math.sin(flow) * 6 * k, road, 5.5, 1, 1, [1, 1, 1], 0, H(x, z));
    W.n = {pieces, heads, parapets: R.cross.length * 2, tris: pieces * 26 + heads * 40 + R.cross.length * 2 * 20};
  },
});
})();
