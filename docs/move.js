// ---- how the armies move between recorded positions ----
// battles.js records where a unit stood at each step (and, where a source gives it, at "mid" moments between steps).
// Everything in between is worked out here, the same way for the flat map and the 3D view. It is reconstruction, not record.
//   plan(b, i)   the movement into step i: for each unit that moves, a chain of legs (start, mid moments, end), each
//                with a path in metres, a formation to travel in and a share of the step's time; plus the clock and the
//                playing time in milliseconds.
//   at(plan, k)  every moving unit's state at k (0 to 1) of the step: centre, angle and length of its line as before
//                (p), how far it has folded into a marching column (form 0 to 1), how broken it is (rout), skirmishers
//                out (skirm), guns limbered (limber), and a "spine" of 11 points that both views draw the body along.
//   rest(b, i)   every unit's state once step i is over, so jumping to a step shows the same picture as playing to it.
// Formations: "f" on a move is how the unit arrives: line (default), col, skirm, rout, limber. Without a hint a unit
// advances in line if the move is short, and otherwise faces its line of march, folds into a column about as long as
// its line (fours, two ranks deep, come to the same length), marches, and deploys on arriving, or about 300 yards short
// if the enemy is close. Cavalry does the same and so charges in line. Guns limber up for anything but a few yards.
// Routes: "road": 1, or by default a long move that begins and ends near a road, or one that crosses the town, takes
// the shortest way along the roads and streets of the Army's survey (era.json: roads, streets, lane). A move with "v"
// points goes through them as drawn. Off the roads a column goes around a small wood and around the end of a friendly
// line when that costs little. Woods and climbs slow a unit down.
// Roads again: a long march that is not an attack (it does not both start and end close to the enemy) looks further
// for a road, and a move with "v" points takes the road between two of its points where one runs along the drawn line.
// Streams (map.json, kind w: today's creeks and runs, so only roughly the beds of the 1860s): a marching unit crosses
// only at a crossing place. Those are fords(): where a road of the survey crosses the water (a bridge or ford), and
// between them one place the engine picks in every 350 metre square of a stream: its straightest reach with the lowest
// banks. That pick is a guess at a ford, not a record. The column slows and closes up there. A line of battle near
// the enemy wades where it is, slowly and out of order; a broken unit runs straight through.
// Clock: "clock": [start, end] on a step, else the hours in the steps' own labels when both can be read; the playing
// time follows the hours that pass, between about 4 and 14 seconds.
window.Moves = (() => {
  const X = lng => (lng + 78.16) * 86291.37, Z = lat => (39.18 - lat) * 111132, LL = (x, z) => [39.18 - z / 111132, x / 86291.37 - 78.16];
  const RAD = Math.PI / 180, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const N = 11, isCol = f => f === 'col' || f === 'limber', RAG = [.6, .1, .9, .3, .7, 0, .8, .2, 1, .4, .5];
  let G = null, SG = null, FD = null, fdGen = -1, woods = [], town = null, height = null, gen = 0, loading = null;

  // ---- the roads as a graph ----
  function graph(D) {
    const nodes = [], adj = [], grid = new Map(), cell = (x, z) => Math.floor(x / 60) * 8192 + Math.floor(z / 60);
    const link = (a, b) => { const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); adj[a].push([b, d]); adj[b].push([a, d]); };
    const lines = [...D.roads.map(r => r[1]), ...D.streets, D.lane].filter(l => l && l.length > 1), ends = [];
    lines.forEach((l, li) => {
      let prev = -1;
      for (let i = 0; i < l.length; i++) {
        const n = i ? Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 30)) : 1;
        for (let j = 1; j <= n; j++) {
          const t = j / n, x = i ? l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t : l[0][0], z = i ? l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t : l[0][1], id = nodes.length;
          nodes.push([x, z, li]); adj.push([]); if (prev >= 0) link(prev, id); else ends.push(id); prev = id;
        }
      }
      ends.push(prev);
    });
    nodes.forEach((p, i) => { const c = cell(p[0], p[1]); grid.get(c)?.push(i) || grid.set(c, [i]); });
    const around = (x, z, r, f) => { const n = Math.ceil(r / 60), cx = Math.floor(x / 60), cz = Math.floor(z / 60); for (let a = cx - n; a <= cx + n; a++) for (let b = cz - n; b <= cz + n; b++) for (const i of grid.get(a * 8192 + b) || []) { const d = Math.hypot(nodes[i][0] - x, nodes[i][1] - z); if (d <= r) f(i, d); } };
    // Lines that cross or touch are joined where their points come close; a loose end reaches a little further for its road.
    nodes.forEach((p, i) => around(p[0], p[1], 20, (j, d) => { if (j > i && nodes[j][2] !== p[2]) link(i, j); }));
    for (const i of ends) { let best = -1, bd = 90; around(nodes[i][0], nodes[i][1], 90, (j, d) => { if (nodes[j][2] !== nodes[i][2] && d < bd) { bd = d; best = j; } }); if (best >= 0 && bd > 20) link(i, best); }
    return {nodes, adj, around};
  }
  // The shortest way from a to b that uses the roads: leave the start for any road point within reach, off-road yards counting half again.
  function route(a, b, reach) {
    if (!G) return null;
    const {nodes, adj, around} = G, dist = new Map(), from = new Map(), heap = [], OFF = 1.5, goal = new Map();
    const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    around(a[0], a[1], reach, (i, d) => { dist.set(i, d * OFF); push(d * OFF, i); });
    around(b[0], b[1], reach, (i, d) => goal.set(i, d * OFF));
    if (!heap.length || !goal.size) return null;
    let best = Infinity, end = -1;
    while (heap.length) {
      const [d, i] = pop(); if (d > dist.get(i)) continue; if (d >= best) break;
      const g = goal.get(i); if (g != null && d + g < best) { best = d + g; end = i; }
      for (const [j, w] of adj[i]) { const nd = d + w; if (nd < (dist.get(j) ?? Infinity)) { dist.set(j, nd); from.set(j, i); push(nd, j); } }
    }
    if (end < 0) return null;
    const mid = []; for (let i = end; i != null; i = from.get(i)) mid.push(nodes[i]); mid.reverse();
    const pts = [a]; for (const p of mid) if (Math.hypot(p[0] - pts.at(-1)[0], p[1] - pts.at(-1)[1]) > 6) pts.push([p[0], p[1]]);
    if (Math.hypot(b[0] - pts.at(-1)[0], b[1] - pts.at(-1)[1]) > 6) pts.push(b); else pts[pts.length - 1] = b;
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const s0 = Math.hypot(mid[0][0] - a[0], mid[0][1] - a[1]), s1 = Math.hypot(mid.at(-1)[0] - b[0], mid.at(-1)[1] - b[1]);
    return {pts, len, stub: Math.max(s0, s1), off: s0 + s1, on: [s0 > 8 ? 1 : 0, pts.length - (s1 > 8 ? 1 : 0)]};
  }
  const inPoly = (poly, x, z) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const cross = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
  const hits = (a, b, poly, open) => { for (let i = open ? 1 : 0; i < poly.length; i++) if (cross(a, b, poly[i], poly[(i || poly.length) - 1])) return true; return false; };
  const inWoods = (x, z) => woods.some(w => x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1 && inPoly(w.p, x, z));
  const setup = (D, rows) => { G = graph(D); SG = rows ? water(rows) : null; FD = null; town = D.edge; woods = D.woods.map(p => ({p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), z0: Math.min(...p.map(q => q[1])), z1: Math.max(...p.map(q => q[1]))})); gen++; };
  const load = () => loading ||= Promise.all([fetch('era.json?v=cf84298714').then(r => r.json()), fetch('map.json?v=cf84298714').then(r => r.json()).catch(() => null)]).then(([D, rows]) => setup(D, rows)).catch(() => {});

  // ---- streams ----
  // Every piece of every creek and run, in a grid of 120 m squares. hit() lists where the straight line a-b crosses water.
  function water(rows) {
    const segs = [], grid = new Map(), C = 120, key = (i, j) => i * 8192 + j;
    for (const r of rows) if (r.k === 'w') for (const l of r.l) for (let i = 1; i < l.length; i++) {
      const a = [X(l[i - 1][1]), Z(l[i - 1][0])], b = [X(l[i][1]), Z(l[i][0])]; if (Math.abs(a[0]) > 14000 || Math.abs(a[1]) > 14000) continue;
      const id = segs.length; segs.push({a, b, n: r.n || '', big: /Opequon|Back Creek|Hogue|Cacapon/.test(r.n) ? 1 : 0, prev: i > 1 ? id - 1 : -1, next: -1}); if (i > 1) segs[id - 1].next = id;
      for (let u = Math.floor(Math.min(a[0], b[0]) / C); u <= Math.floor(Math.max(a[0], b[0]) / C); u++) for (let v = Math.floor(Math.min(a[1], b[1]) / C); v <= Math.floor(Math.max(a[1], b[1]) / C); v++) grid.get(key(u, v))?.push(id) || grid.set(key(u, v), [id]);
    }
    const seen = new Int32Array(segs.length); let tick = 0;
    const hit = (a, b, out) => {
      tick++; let n = 0; const rx = b[0] - a[0], rz = b[1] - a[1];
      for (let u = Math.floor(Math.min(a[0], b[0]) / C); u <= Math.floor(Math.max(a[0], b[0]) / C); u++) for (let v = Math.floor(Math.min(a[1], b[1]) / C); v <= Math.floor(Math.max(a[1], b[1]) / C); v++) {
        const l = grid.get(key(u, v)); if (!l) continue;
        for (const id of l) {
          if (seen[id] === tick) continue; seen[id] = tick;
          const s = segs[id], qx = s.b[0] - s.a[0], qz = s.b[1] - s.a[1], den = rx * qz - rz * qx; if (Math.abs(den) < 1e-9) continue;
          const cx = s.a[0] - a[0], cz = s.a[1] - a[1], t = (cx * qz - cz * qx) / den, w = (cx * rz - cz * rx) / den;
          if (t >= 0 && t < 1 && w >= 0 && w < 1) { n++; if (out) out.push({t, x: a[0] + rx * t, z: a[1] + rz * t, seg: s}); }
        }
      }
      return n;
    };
    return {segs, hit};
  }
  // The crossing places: [x, z, 1 for a road crossing or 0 for a ford the engine picked, stream name]. Worked out once the heights are in.
  function fords() {
    if (FD && fdGen === gen) return FD; if (!SG) return FD = [];
    const out = [], h = [], add = (x, z, road, s, dx, dz) => {
      for (const f of out) if (f.s.n === s.n && Math.hypot(f.x - x, f.z - z) < 15) return;
      // the two banks: a few yards either side, with the water crossed once between them
      for (const r of [22, 12]) { const p = [x + dx * r, z + dz * r], q = [x - dx * r, z - dz * r]; if (SG.hit(p, q) === 1) { out.push({x, z, road, s, p, q}); return; } }
      if (road) out.push({x, z, road, s, p: null, q: null});
    };
    G.nodes.forEach((p, i) => { for (const [j] of G.adj[i]) if (j > i) { h.length = 0; if (SG.hit(p, G.nodes[j], h)) { const q = G.nodes[j], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; for (const c of h) add(c.x, c.z, 1, c.seg, (q[0] - p[0]) / d, (q[1] - p[1]) / d); } } });
    const roads = out.length, best = new Map(), turn = (s, o) => { if (!o) return .3; const a = Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) - Math.atan2(o.b[1] - o.a[1], o.b[0] - o.a[0]); return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    for (const s of SG.segs) {
      const x = (s.a[0] + s.b[0]) / 2, z = (s.a[1] + s.b[1]) / 2, d = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]); if (d < 4) continue;
      const nx = -(s.b[1] - s.a[1]) / d, nz = (s.b[0] - s.a[0]) / d; let sc = turn(s, SG.segs[s.prev]) + turn(s, SG.segs[s.next]) + (d < 12 ? .4 : 0);
      if (height) { const y = height(x, z); sc += (Math.abs(height(x + nx * 35, z + nz * 35) - y) + Math.abs(height(x - nx * 35, z - nz * 35) - y)) / 35 * 6; }
      const k = s.n + '|' + Math.floor(x / 350) + '|' + Math.floor(z / 350), b = best.get(k); if (!b || sc < b.sc) best.set(k, {sc, x, z, s, nx, nz});
    }
    for (const b of best.values()) { let near = false; for (let i = 0; i < roads && !near; i++) near = Math.hypot(out[i].x - b.x, out[i].z - b.z) < 220; if (!near) add(b.x, b.z, 0, b.s, b.nx, b.nz); }
    fdGen = gen; return FD = out;
  }
  const fordAt = (x, z, r) => { for (const f of fords()) if (Math.abs(f.x - x) < r && Math.abs(f.z - z) < r && Math.hypot(f.x - x, f.z - z) < r) return f; return null; };
  // Where a path meets water: [{s: metres along, x, z, seg}], in order.
  function wet(pts) {
    const out = [], h = []; let s = 0;
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); h.length = 0; if (SG.hit(pts[i - 1], pts[i], h)) { h.sort((p, q) => p.t - q.t); for (const c of h) out.push({s: s + c.t * d, x: c.x, z: c.z, seg: c.seg}); } s += d; }
    return out;
  }
  // The shortest way from a to b that meets water only at crossing places: over a 25 m lattice around the two, then pulled straight.
  function dry(a, b) {
    const st = 25, m = 420, x0 = Math.min(a[0], b[0]) - m, z0 = Math.min(a[1], b[1]) - m, W = Math.ceil((Math.max(a[0], b[0]) + m - x0) / st) + 1, H = Math.ceil((Math.max(a[1], b[1]) + m - z0) / st) + 1, NL = W * H;
    if (NL > 20000) return null;
    const ext = [a, b], pair = [-1, -1], fcost = [0, 0], isF = [null, null];
    for (const f of fords()) if (f.p && f.x > x0 && f.z > z0 && f.x < x0 + (W - 1) * st && f.z < z0 + (H - 1) * st) { const k = ext.length; ext.push(f.p, f.q); pair.push(k + 1, k); const c = Math.hypot(f.p[0] - f.q[0], f.p[1] - f.q[1]) + (f.road ? 0 : 90); fcost.push(c, c); isF.push(f, f); }
    const N = NL + ext.length, pos = i => i < NL ? [x0 + (i % W) * st, z0 + Math.floor(i / W) * st] : ext[i - NL], links = new Map(), elinks = ext.map(() => []);
    const join = (e, j, d) => { elinks[e].push([j, d]); if (j < NL) links.get(j)?.push([NL + e, d]) || links.set(j, [[NL + e, d]]); else elinks[j - NL].push([NL + e, d]); };
    ext.forEach((p, e) => { const ci = Math.round((p[0] - x0) / st), cj = Math.round((p[1] - z0) / st); for (let i = ci - 2; i <= ci + 2; i++) for (let j = cj - 2; j <= cj + 2; j++) if (i >= 0 && j >= 0 && i < W && j < H) { const q = [x0 + i * st, z0 + j * st]; if (!SG.hit(p, q)) join(e, j * W + i, Math.hypot(p[0] - q[0], p[1] - q[1])); } });
    for (let e = 0; e < ext.length; e++) for (let f = e + 1; f < ext.length; f++) if ((e < 2 || f !== pair[e] && e !== pair[f]) && (e < 2 || Math.hypot(ext[e][0] - ext[f][0], ext[e][1] - ext[f][1]) < 500) && !SG.hit(ext[e], ext[f])) join(e, NL + f, Math.hypot(ext[e][0] - ext[f][0], ext[e][1] - ext[f][1]));
    const dist = new Float64Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), heap = [], hx = b[0], hz = b[1];
    const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    const go = (i, j, w) => { const nd = dist[i] + w; if (nd < dist[j]) { dist[j] = nd; from[j] = i; const p = pos(j); push(nd + Math.hypot(p[0] - hx, p[1] - hz), j); } };
    dist[NL] = 0; push(0, NL); let done = false;
    while (heap.length) {
      const [f, i] = pop(), p = pos(i); if (f > dist[i] + Math.hypot(p[0] - hx, p[1] - hz) + 1e-6) continue; if (i === NL + 1) { done = true; break; }
      if (i >= NL) { const e = i - NL; for (const [j, w] of elinks[e]) go(i, j, w); if (pair[e] >= 0) go(i, NL + pair[e], fcost[e]); continue; }
      const ci = i % W, cj = (i - ci) / W;
      for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { if (!u && !v) continue; const ni = ci + u, nj = cj + v; if (ni < 0 || nj < 0 || ni >= W || nj >= H) continue; const j = nj * W + ni, w = u && v ? st * 1.4142 : st; if (dist[i] + w < dist[j] && !SG.hit(p, [x0 + ni * st, z0 + nj * st])) go(i, j, w); }
      for (const [j, w] of links.get(i) || []) go(i, j, w);
    }
    if (!done) return null;
    const ids = []; for (let i = NL + 1; i >= 0; i = from[i]) ids.push(i); ids.reverse();
    // pull each dry stretch straight, keeping both banks of every crossing
    const out = []; let run = [];
    const flush = () => { let i = 0; out.push(run[0]); while (i < run.length - 1) { let j = run.length - 1; while (j > i + 1 && SG.hit(run[i], run[j])) j--; out.push(run[j]); i = j; } run = []; };
    for (let k = 0; k < ids.length; k++) { run.push(pos(ids[k])); const e = ids[k] - NL; if (e >= 2 && k + 1 < ids.length && ids[k + 1] - NL === pair[e]) { flush(); out.push([isF[e].x, isF[e].z]); } }
    flush(); return out;
  }
  // A marching path made to cross water only at crossing places. Crossings in the first `head` or last `tail` metres are left alone (the unit is in line there).
  function ford(pts, head, tail) {
    let cr = wet(pts); if (!cr.length) return pts;
    const S = cr.length && (() => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; })();
    cr = cr.filter(c => c.s >= head && c.s <= S - tail); if (!cr.length) return pts;
    const groups = []; for (const c of cr) { const g = groups.at(-1); if (g && c.s - g.at(-1).s < 350) g.push(c); else groups.push([c]); }
    for (let gi = groups.length - 1; gi >= 0; gi--) {
      const g = groups[gi]; if (g.every(c => fordAt(c.x, c.z, 15))) { if (g.length === 1 || g.at(-1).s - g[0].s < 60 && g.length % 2) continue; }
      const before = gi ? (g[0].s - groups[gi - 1].at(-1).s) / 2 - 5 : g[0].s, after = gi < groups.length - 1 ? (groups[gi + 1][0].s - g.at(-1).s) / 2 - 5 : S - g.at(-1).s;
      const s1 = g[0].s - Math.min(300, before), s2 = g.at(-1).s + Math.min(300, after), P = poly(pts), a = ptAt(P, s1).slice(0, 2), b = ptAt(P, s2).slice(0, 2), way = dry(a, b); if (!way) continue;
      const pre = [], post = []; for (let i = 0; i < pts.length; i++) { if (P.cum[i] < s1 - 1) pre.push(pts[i]); else if (P.cum[i] > s2 + 1) post.push(pts[i]); }
      pts = [...pre, ...way, ...post];
    }
    return pts;
  }
  // A smooth line through points, in metres.
  function curve(pts) {
    if (pts.length < 3) return pts; const o = [];
    for (let i = 0; i < pts.length - 1; i++) { const p = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]]; for (let j = 0; j < 8; j++) { const t = j / 8; o.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3))); } }
    o.push(pts.at(-1)); return o;
  }
  // Around what stands in the way of a straight off-road move: small woods (for a column) and friendly lines at rest. One sidestep each, only when it is cheap.
  function sidestep(a, b, blocks) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 120) return [a, b];
    const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, way = [];
    for (const {p, open, pad} of blocks) {
      if (!hits(a, b, p, open) || !open && (inPoly(p, a[0], a[1]) || inPoly(p, b[0], b[1]))) continue;
      let lo = 0, hi = 0, pl = null, ph = null;
      for (const q of p) { const along = (q[0] - a[0]) * ux + (q[1] - a[1]) * uz, off = -(q[0] - a[0]) * uz + (q[1] - a[1]) * ux; if (along < 20 || along > L - 20) continue; if (off < lo) { lo = off; pl = [along, off - pad]; } if (off > hi) { hi = off; ph = [along, off + pad]; } }
      const w = -lo < hi ? pl || ph : ph || pl; if (!w || Math.abs(w[1]) > Math.max(60, L * .3)) continue;
      way.push(w);
    }
    if (!way.length) return [a, b];
    way.sort((p, q) => p[0] - q[0]);
    return curve([a, ...way.map(([t, o]) => [a[0] + ux * t - uz * o, a[1] + uz * t + ux * o]), b]);
  }
  // A polyline with running lengths; ptAt gives the point and heading at a distance along it, going straight on past either end.
  function poly(pts, sd, ed) {
    const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const S = cum.at(-1), dir = (i, j) => { const d = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]) || 1; return [(pts[j][0] - pts[i][0]) / d, (pts[j][1] - pts[i][1]) / d]; };
    let i0 = 0, i1 = pts.length - 1; while (i0 < pts.length - 2 && cum[i0 + 1] < 1) i0++; while (i1 > 1 && S - cum[i1 - 1] < 1) i1--;
    return {pts, cum, S, sd: sd || (S > .5 ? dir(0, Math.min(pts.length - 1, i0 + 1)) : [1, 0]), ed: ed || (S > .5 ? dir(Math.max(0, i1 - 1), pts.length - 1) : null)};
  }
  function ptAt(P, d) {
    if (d <= 0) return [P.pts[0][0] + P.sd[0] * d, P.pts[0][1] + P.sd[1] * d, P.sd[0], P.sd[1]];
    const e = P.ed || P.sd; if (d >= P.S) { const q = P.pts.at(-1); return [q[0] + e[0] * (d - P.S), q[1] + e[1] * (d - P.S), e[0], e[1]]; }
    let lo = 0, hi = P.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.cum[m] <= d) lo = m; else hi = m; }
    const a = P.pts[lo], b = P.pts[hi], w = P.cum[hi] - P.cum[lo] || 1, t = (d - P.cum[lo]) / w;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / w, (b[1] - a[1]) / w];
  }
  // How far a path strays from the straight line p-q.
  const aside = (pts, p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / d, nz = (q[0] - p[0]) / d; let m = 0; for (const c of pts) m = Math.max(m, Math.abs((c[0] - p[0]) * nx + (c[1] - p[1]) * nz)); return m; };
  const xz = p => [X(p[1]), Z(p[0])], axis = a => [Math.cos(a * RAD), -Math.sin(a * RAD)];

  // ---- one leg of a move ----
  // A, B: [lat, lng, angle, length]; o: {u0, u1, f0, f1, v, road, kind, guns, foe (metres from B to the nearest enemy), blocks, pre (the column's body before it sets off)}
  function leg(A, B, o) {
    const a = xz(A), b = xz(B), D = Math.hypot(b[0] - a[0], b[1] - a[1]), len = (A[3] + B[3]) / 2, cav = o.kind === 1, guns = o.kind === 2;
    const f1 = o.f1 || 'line', f0 = o.f0 || 'line', ax = axis(A[2]);
    let pts = null, onRoad = null, mode = f1 === 'rout' ? 'rout' : f0 === 'rout' ? 'rally' : 'line';
    // An attack, or a shift in the face of the enemy, starts and ends close to him and goes straight. Anything else that is long is a march.
    const near = o.foe < (cav ? 800 : 600), march = !(near && o.foe0 < 1000);
    const stops = [a, ...(o.v || []).map(q => [X(q[1]), Z(q[0])]), b];
    if (o.road) { // by road between each pair of points given
      pts = [a]; let any = false;
      for (let i = 1; i < stops.length; i++) { const r = route(stops[i - 1], stops[i], 1200); if (r) { pts.push(...r.pts.slice(1)); any = true; } else pts.push(stops[i]); }
      onRoad = any;
    } else if (stops.length > 2) {
      // A drawn path: on a march, each stretch takes the road where one runs along it.
      let any = 0, tot = 0; const parts = [];
      for (let i = 1; i < stops.length; i++) {
        const p = stops[i - 1], q = stops[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]), r = march && d > 300 ? route(p, q, clamp(d * .3, 150, 450)) : null; tot += d;
        if (r && r.len < d * 1.3 + 60 && r.len - r.off > d * .5 && aside(r.pts, p, q) < Math.max(180, d * .3)) { parts.push(r.pts); any += d; } else parts.push(null);
      }
      if (any > tot * .3) { pts = [a]; parts.forEach((r, i) => { if (r) pts.push(...r.slice(1)); else pts.push(stops[i + 1]); }); onRoad = any > tot * .6; } else pts = curve(stops);
    } else if (D > 150 && mode !== 'rout') {
      const through = town && D > 250 && (inPoly(town, a[0], a[1]) || inPoly(town, b[0], b[1]) || hits(a, b, town)), r = D > 500 || through ? route(a, b, through ? 350 : march ? clamp(D * .3, 250, 600) : 250) : null;
      if (r && r.len < D * (through ? 1.9 : 1.4) + (through ? 150 : 0) && r.len - r.off > D * .4) { pts = r.pts; onRoad = true; }
    }
    const lateral = D > 1 ? Math.abs(((b[0] - a[0]) * ax[0] + (b[1] - a[1]) * ax[1]) / D) : 0;
    const far = guns ? D > 150 : onRoad || D > Math.max(cav ? 400 : 700, len * 1.5) || lateral > .8 && D > Math.max(150, len * .5);
    if (mode === 'line' && (isCol(f1) || isCol(f0) || far)) mode = 'col';
    if (!pts) pts = sidestep(a, b, (o.blocks || []).filter(q => q.open || mode === 'col'));
    // Water. A line near the enemy wades; anything else goes to a crossing place in column.
    let S0 = 0; for (let i = 1; i < pts.length; i++) S0 += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const tailS = isCol(f1) ? 0 : (near ? Math.min(cav ? 380 : 280, S0 * .45) : 0) + clamp(S0 * .15, 30, 140) * .5, headS = isCol(f0) ? 0 : clamp(S0 * .12, 20, 90) * .5;
    if (SG && S0 > 80 && (mode === 'line' || mode === 'col') && SG.segs.length) {
      const fight = Math.min(o.foe, o.foe0 ?? 1e9) < 700;
      if (mode === 'line' && !fight && !isCol(f1) && wet(pts).some(c => c.s > headS)) mode = 'col';
      if (mode === 'col') pts = ford(pts, headS, tailS);
    }
    // Finer pieces, so that woods and slopes can slow the right stretch.
    const fine = [pts[0]]; for (let i = 1; i < pts.length; i++) { const n = Math.ceil(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / 60); for (let j = 1; j <= n; j++) fine.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * j / n, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * j / n]); }
    const P = poly(fine), S = P.S, cst = [0];
    const Sd = !isCol(f1) && near ? S - Math.min(cav ? 380 : 280, S * .45) : S, win = clamp(S * .12, 20, 90), wout = Math.min(clamp(S * .15, 30, 140), Math.max(10, Sd - win));
    // Where the finished path meets water (wet), and what happens there (fx): the column closes up at a crossing place, a line wades out of order.
    const wets = [], fx = [];
    if (SG && S > 80 && mode !== 'rally') for (const c of wet(fine)) {
      const inCol = mode === 'col' && (isCol(f0) || c.s >= win * .5) && (isCol(f1) || c.s <= Sd - wout * .5), at = !!fordAt(c.x, c.z, 20), d = Math.hypot(c.seg.b[0] - c.seg.a[0], c.seg.b[1] - c.seg.a[1]) || 1;
      wets.push({s: c.s, x: c.x, z: c.z, col: inCol, ford: at, n: c.seg.n}); if (mode === 'rout') continue;
      const g = fx.at(-1); if (g && c.s - g.s < 150 && g.wade === !inCol) continue;
      fx.push({s: c.s, x: c.x, z: c.z, nx: -(c.seg.b[1] - c.seg.a[1]) / d, nz: (c.seg.b[0] - c.seg.a[0]) / d, wade: !inCol, r: inCol ? len * .5 + 50 : 90, big: c.seg.big});
    }
    for (let i = 1; i < fine.length; i++) {
      const d = P.cum[i] - P.cum[i - 1], mx = (fine[i][0] + fine[i - 1][0]) / 2, mz = (fine[i][1] + fine[i - 1][1]) / 2; let w = 1;
      for (const f of fx) if (Math.abs((P.cum[i] + P.cum[i - 1]) / 2 - f.s) < (f.wade ? 60 : f.r)) { w *= f.big ? 2.6 : f.wade ? 2.2 : 1.8; break; }
      if (!onRoad && woods.length && inWoods(mx, mz)) w *= 1.6;
      if (height && d > 1) { const up = (height(fine[i][0], fine[i][1]) - height(fine[i - 1][0], fine[i - 1][1])) / d; if (up > 0) w *= 1 + Math.min(1.2, up * 6); }
      cst.push(cst[i - 1] + d * w);
    }
    // The column: about as long as the line. It lies back along the road it came by, and straight on past the end.
    let head = 1, s0 = 0, E = P;
    if (mode === 'col') {
      const sd = P.sd; head = ax[0] * sd[0] + ax[1] * sd[1] >= 0 ? 1 : 0;
      let pre = null;
      if (isCol(f0) && o.pre) { const sp = o.pre, fwd = (sp[N - 1][0] - sp[0][0]) * sd[0] + (sp[N - 1][1] - sp[0][1]) * sd[1] >= 0; head = fwd ? 1 : 0; pre = fwd ? sp.slice(0, 6) : sp.slice(5).reverse(); pre[pre.length - 1] = fine[0]; }
      let ed = null; if (isCol(f1)) { const bx = axis(B[2]), e = P.ed || sd, k = bx[0] * e[0] + bx[1] * e[1] >= 0 ? 1 : -1; ed = [bx[0] * k, bx[1] * k]; }
      if (pre) { const Q = poly(pre); s0 = Q.S; E = poly([...pre, ...fine.slice(1)], null, ed || P.ed || sd); } else E = poly(fine, sd, ed || P.ed || sd);
    }
    const Lc = mode !== 'col' ? Math.max(120, len * 1.3) : guns ? Math.max(60, (o.guns || 4) * 26) : Math.max(60, isCol(f0) || isCol(f1) ? len * (cav ? 1.1 : 1) : Math.min(len * (cav ? 1.1 : 1), Math.max(S * .9, 120)));
    const e = P.ed || P.sd, bx = axis(B[2]), flip = (bx[0] * e[0] + bx[1] * e[1]) * (head ? 1 : -1) >= 0 ? 1 : -1;
    return {u0: o.u0, u1: o.u1, A, B, f0, f1, mode, kind: o.kind || 0, wet: wets, fx, P, E, s0, S, cst, C: cst.at(-1), Lc, Sd, win, wout, head, flip, onRoad: !!onRoad,
      turn: ((B[2] - A[2]) % 180 + 270) % 180 - 90, full: pts.map(q => LL(q[0], q[1]))};
  }
  const ease = v => { const a = .14; v = clamp(v, 0, 1); return v < a ? v * v / (2 * a * (1 - a)) : v > 1 - a ? 1 - (1 - v) * (1 - v) / (2 * a * (1 - a)) : (v - a / 2) / (1 - a); };
  function legAt(L, v) {
    v = clamp(v, 0, 1);
    let s = 0; const e = ease(v);
    if (L.S > 0) { const c = e * L.C; let lo = 0, hi = L.cst.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.cst[m] <= c) lo = m; else hi = m; } s = L.P.cum[lo] + (L.P.cum[hi] - L.P.cum[lo]) * (c - L.cst[lo]) / (L.cst[hi] - L.cst[lo] || 1); }
    const g = L.S > 0 ? s / L.S : e, c = ptAt(L.E, L.s0 + s), ang = L.A[2] + L.turn * g, len = L.A[3] + (L.B[3] - L.A[3]) * g, guns = L.kind === 2, going = v > 0 && v < 1 && (L.S > 2 || Math.abs(L.turn) > 1);
    let form = 0, rout = 0, out = false;
    if (L.mode === 'col') { const fi = isCol(L.f0) ? 1 : smooth(s / L.win), fo = isCol(L.f1) ? 1 : 1 - smooth((s - (L.Sd - L.wout)) / L.wout); form = Math.min(fi, fo); out = fo < fi; }
    else if (L.mode === 'rout' || L.mode === 'rally') { rout = Math.min(L.f0 === 'rout' ? 1 : smooth(v / .12), L.f1 === 'rout' ? 1 : 1 - smooth((v - .7) / .3)); if (L.onRoad) form = Math.min(smooth(v / .15), 1 - smooth((v - .85) / .15)); } // a broken crowd on a road strings out along it, and gathers again where it stops
    const sk = (L.f0 === 'skirm' ? 1 : 0) + ((L.f1 === 'skirm' ? 1 : 0) - (L.f0 === 'skirm' ? 1 : 0)) * smooth((v - .55) / .45);
    let spine = null, wade = 0, Lc = L.Lc;
    for (const f of L.fx) { const d = Math.abs(s - f.s); if (d < f.r && going) { const w = smooth(1 - d / f.r); if (!f.wade) Lc = Math.min(Lc, L.Lc * (1 - .35 * w)); else if (w > wade && form < .5 && !rout) { wade = w; spine = f; } } }
    if (wade > 0 && form === 0) { // wading in line: the men in the water fall behind, and the rest of the line is ragged
      const a = axis(ang), f = spine, k1 = Math.min(1, wade * 3); spine = []; form = .02;
      for (let k = 0; k < N; k++) { const t = k / (N - 1) - .5, lx = c[0] + a[0] * t * len, lz = c[1] + a[1] * t * len, dk = ((lx - f.x) * f.nx + (lz - f.z) * f.nz) / 30, lag = wade * RAG[k] * 10 + k1 * 18 * Math.exp(-dk * dk); spine.push([lx - c[2] * lag, lz - c[3] * lag]); }
    } else if (form > 0) {
      const a = axis(ang), sg = out || rout > 0 && v > .5 ? L.flip : 1; spine = [];
      for (let k = 0; k < N; k++) { const t = k / (N - 1) - .5, q = ptAt(L.E, L.s0 + s + t * Lc * (L.head ? 1 : -1)), lx = c[0] + a[0] * t * len * sg, lz = c[1] + a[1] * t * len * sg; spine.push([lx + (q[0] - lx) * form, lz + (q[1] - lz) * form]); }
    }
    const ll = LL(c[0], c[1]);
    return {p: [ll[0], ll[1], ang, len], f: v >= 1 ? L.f1 : L.mode === 'col' ? 'col' : L.mode === 'line' ? 'line' : 'rout', rout, skirm: sk * (1 - form) * (1 - rout), limber: guns && (going && L.S > 30 || form > .5), form: v >= 1 && !isCol(L.f1) ? 0 : form, wade,
      moving: going, run: L.mode === 'rout' && going, hx: c[2], hz: c[3], spine, head: L.head, leg: L, s};
  }
  // A unit standing where the data puts it, in the formation the data gives.
  function still(p, f, kind) {
    f ||= 'line'; const c = xz(p), a = axis(p[2]), col = isCol(f);
    return {p, f, form: col ? 1 : 0, rout: f === 'rout' ? 1 : 0, skirm: f === 'skirm' ? 1 : 0, limber: col && kind === 2, moving: false, run: false, hx: a[0], hz: a[1], head: 1,
      spine: col ? Array.from({length: N}, (_, k) => [c[0] + a[0] * (k / (N - 1) - .5) * p[3], c[1] + a[1] * (k / (N - 1) - .5) * p[3]]) : null};
  }
  // The path gone over so far, for the dotted trail on the flat map.
  function trail(st) {
    const L = st.leg; if (!L) return []; const o = [], P = L.P;
    for (let i = 0; i < P.pts.length && P.cum[i] < st.s; i++) o.push(LL(P.pts[i][0], P.pts[i][1]));
    o.push([st.p[0], st.p[1]]); return o;
  }

  // ---- hours ----
  // "11:40 a.m.", "1 to 3 p.m.", "About 12:30", "June 14, 6:45 p.m." give {day, a, b}; words such as "Dusk" give nothing.
  function hours(t) {
    const day = (t.match(/^((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]* \d+)\b/) || [])[1] || '', s = day ? t.slice(day.length) : t;
    const m = [...s.matchAll(/(\d{1,2})(?::(\d\d))?\s*(a\.m\.|p\.m\.)?/g)].map(q => ({h: +q[1] + (q[2] || 0) / 60, ap: q[3], c: !!q[2]})).filter(q => q.ap || q.c || /\d\s*(to|or)\s/.test(s));
    if (!m.length) return null;
    let ap = null; for (let k = m.length - 1; k >= 0; k--) { if (m[k].ap) ap = m[k].ap; else m[k].ap = ap; }
    const h = m.map(q => q.ap ? q.h % 12 + (q.ap === 'p.m.' ? 12 : 0) : q.h); let a = h[0], b = h.at(-1); if (a > b) a -= 12; if (a < 0 || b > 24) return null;
    return {day, a, b};
  }
  function clockOf(b, i) {
    const ph = b.ph[i]; if (Array.isArray(ph.clock) && ph.clock[1] >= ph.clock[0]) return ph.clock.slice(0, 2);
    const T = hours(ph.t); if (!T) return null; if (T.b > T.a) return [T.a, T.b];
    const prev = i && (Array.isArray(b.ph[i - 1].clock) ? {day: T.day, b: b.ph[i - 1].clock[1]} : hours(b.ph[i - 1].t));
    return prev && prev.day === T.day && prev.b < T.a ? [prev.b, T.a] : null;
  }
  const say = h => { const m = Math.round(h * 60), H = Math.floor(m / 60) % 24, M = m % 60; return H === 12 && !M ? 'Noon' : `${H % 12 || 12}:${String(M).padStart(2, '0')} ${H < 12 ? 'a.m.' : 'p.m.'}`; };

  // ---- a step ----
  const kindOf = (b, id) => b.units[id]?.[2] || 0;
  const start = b => b._start?.gen === gen ? b._start.v : (b._start = {gen, v: Object.fromEntries(Object.entries(b.from || {}).map(([id, m]) => [id, still(m.p, m.f, kindOf(b, id))]))}).v;
  function rest(b, i) {
    if (i < 0) return start(b);
    if (b._rest?.gen !== gen) b._rest = {gen, v: []};
    if (b._rest.v[i]) return b._rest.v[i];
    const was = rest(b, i - 1), pl = plan(b, i), o = {};
    for (const id in b.at[i]) o[id] = pl.end[id] || was[id] || still(b.at[i][id], null, kindOf(b, id));
    return b._rest.v[i] = o;
  }
  function plan(b, i) {
    if (b._plan?.gen !== gen) b._plan = {gen, v: []};
    if (b._plan.v[i]) return b._plan.v[i];
    const ph = b.ph[i], was = rest(b, i - 1), to = b.at[i], clock = clockOf(b, i), mids = ph.mid || [];
    // When each mid moment falls within the step: by its hour if the step has a clock, else evenly.
    const us = mids.map((q, j) => { const T = clock && clock[1] > clock[0] && (typeof q.h === 'number' ? {a: q.h} : hours(q.t || '')); return T ? (T.a - clock[0]) / (clock[1] - clock[0]) : (j + 1) / (mids.length + 1); });
    for (let j = 0; j < us.length; j++) us[j] = clamp(us[j], (j ? us[j - 1] : 0) + .04, 1 - .04 * (us.length - j));
    const ids = new Set(Object.keys(ph.m)); mids.forEach(q => Object.keys(q.m || {}).forEach(id => ids.add(id)));
    const tracks = {}, end = {}, first = {}; let far = 0;
    for (const id of ids) {
      if (!to[id]) continue;
      const side = b.units[id][0], kind = kindOf(b, id), keys = [];
      mids.forEach((q, j) => { if (q.m?.[id]) keys.push({u: us[j], m: q.m[id]}); });
      if (ph.m[id]) keys.push({u: 1, m: ph.m[id]});
      if (!was[id]) { end[id] = still(to[id], keys.at(-1).m.f, kind); continue; }
      const foe = p => { let d = 1e9; for (const e in to) if (b.units[e][0] !== side) d = Math.min(d, Math.hypot(X(to[e][1]) - X(p[1]), Z(to[e][0]) - Z(p[0]))); return d; };
      const blocks = [...Object.keys(to).filter(e => e !== id && !ids.has(e) && b.units[e][0] === side && kindOf(b, e) !== 2).map(e => { const c = xz(to[e]), a = axis(to[e][2]), h = to[e][3] / 2; return {open: true, pad: 45, p: [[c[0] - a[0] * h, c[1] - a[1] * h], [c[0] + a[0] * h, c[1] + a[1] * h]]}; }),
        ...woods.filter(w => Math.hypot(w.x1 - w.x0, w.z1 - w.z0) < 700).map(w => ({p: w.p, pad: 25}))];
      let u = 0, st = was[id]; const legs = [];
      for (const k of keys) {
        const L = leg(st.p, k.m.p, {u0: u, u1: k.u, f0: st.f, f1: k.m.f, v: k.m.v, road: k.m.road, kind, guns: b.units[id][3], foe: foe(k.m.p), foe0: foe(st.p), blocks, pre: st.spine});
        legs.push(L); st = legAt(L, 1); st.p = k.m.p; st.leg = null; st.moving = false; u = k.u; far = Math.max(far, L.S);
      }
      tracks[id] = legs; end[id] = st; first[id] = legAt(legs[0], 0);
    }
    let dur = clock ? clamp(3500 + 3000 * (clock[1] - clock[0]), 4000, 14000) : clamp(3000 + far * 2.5, 4000, 11000);
    if (far < 40) dur = Math.min(dur, clock ? 4000 : 1500);
    return b._plan.v[i] = {tracks, end, first, clock, dur, caps: mids.map((q, j) => ({u: us[j], n: q.n || '', t: q.t || ''})).filter(q => q.n || q.t)};
  }
  // Where everything that moves in this step is at k of the way through it.
  function at(pl, k) {
    const o = {};
    for (const id in pl.tracks) {
      const legs = pl.tracks[id]; let L = legs[0]; for (const q of legs) if (k >= q.u0) L = q;
      o[id] = k >= L.u1 ? (L === legs.at(-1) ? pl.end[id] : legAt(L, 1)) : legAt(L, (k - L.u0) / (L.u1 - L.u0 || 1));
    }
    return o;
  }
  return {plan, at, rest, trail, load, setup, hours, clockOf, say, LL, N, X, Z, fords: () => fords().map(f => [f.x, f.z, f.road, f.s.n]), streams: (a, b) => SG ? SG.hit(a, b) : 0, road: (x, z, r) => { let m = Infinity; G?.around(x, z, r, (i, d) => { if (d < m) m = d; }); return m; }, set height(f) { if (!height) { height = f; gen++; } }, get ready() { return !!G; }, get gen() { return gen; }};
})();
