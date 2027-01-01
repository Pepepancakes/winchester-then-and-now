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
// Routes ("road": 0 keeps a move off the roads altogether): "road": 1, or by default a long move that begins and ends near a road, or one that crosses the town, takes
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
// Wheels: a line that has to change its front by more than eight degrees swings on one flank, as the drill had it: the pivot marks time, the other flank steps out,
// and then it goes straight on (or it advances first and wheels last, whichever leaves less sideways walking). See wheel().
// One schedule, seen two ways: see "real marching" below. at(plan, k) is the running view for the ordinary speeds; at(plan, k, true) is the march as it goes in life.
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
    // a turn from one street into another counts as 30 m more, so that a march through the town keeps to one street as long as it can and does not go up it like a staircase
    const link = (a, b) => { const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]) + (nodes[a][2] !== nodes[b][2] ? 30 : 0); adj[a].push([b, d]); adj[b].push([a, d]); };
    // The roads of the survey are drawn with few points, and in the town such a line runs straight over the houses that the street maps place. A stretch of road that meets a building is left out of the graph:
    // the way through the town is then by its streets, which are clear, and the road's two ends there look for the nearest street like any loose end.
    const nRoads = D.roads.filter(r => r[1] && r[1].length > 1).length;
    const lines = [...D.roads.map(r => r[1]), ...D.streets, D.lane].filter(l => l && l.length > 1), ends = [];
    lines.forEach((l, li) => {
      let prev = -1;
      for (let i = 0; i < l.length; i++) {
        const n = i ? Math.max(1, Math.ceil(Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]) / 30)) : 1;
        for (let j = 1; j <= n; j++) {
          const t = j / n, x = i ? l[i - 1][0] + (l[i][0] - l[i - 1][0]) * t : l[0][0], z = i ? l[i - 1][1] + (l[i][1] - l[i - 1][1]) * t : l[0][1], id = nodes.length;
          nodes.push([x, z, li]); adj.push([]); if (prev < 0) ends.push(id); else if (li < nRoads && !clearWay(nodes[prev], nodes[id], 1.5)) ends.push(prev, id); else link(prev, id); prev = id;
        }
      }
      ends.push(prev);
    });
    nodes.forEach((p, i) => { const c = cell(p[0], p[1]); grid.get(c)?.push(i) || grid.set(c, [i]); });
    const around = (x, z, r, f) => { const n = Math.ceil(r / 60), cx = Math.floor(x / 60), cz = Math.floor(z / 60); for (let a = cx - n; a <= cx + n; a++) for (let b = cz - n; b <= cz + n; b++) for (const i of grid.get(a * 8192 + b) || []) { const d = Math.hypot(nodes[i][0] - x, nodes[i][1] - z); if (d <= r) f(i, d); } };
    // Lines that cross or touch are joined where their points come close; a loose end reaches a little further for its road.
    nodes.forEach((p, i) => around(p[0], p[1], 20, (j, d) => { if (j > i && nodes[j][2] !== p[2]) link(i, j); }));
    // Two lines that truly cross are joined there as well, whatever the distance between their nearest points: with a point every 30 m, two streets crossing square could miss each other by a metre and leave the town in pieces.
    { const next = new Int32Array(nodes.length).fill(-1); for (let i = 0; i + 1 < nodes.length; i++) if (nodes[i + 1][2] === nodes[i][2] && adj[i].some(e => e[0] === i + 1)) next[i] = i + 1;
      const X = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) <= 0 && o(c, d, a) * o(c, d, b) <= 0; };
      nodes.forEach((p, i) => { if (next[i] < 0) return; const q = nodes[next[i]]; around(p[0], p[1], 62, j => { if (j <= i || nodes[j][2] === p[2] || next[j] < 0 || !X(p, q, nodes[j], nodes[next[j]])) return; let bi = i, bj = j, bd = 1e9; for (const a of [i, next[i]]) for (const b of [j, next[j]]) { const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); if (d < bd) { bd = d; bi = a; bj = b; } } if (!adj[bi].some(e => e[0] === bj)) link(bi, bj); }); }); }
    for (const i of ends) { let best = -1, bd = 90; around(nodes[i][0], nodes[i][1], 90, (j, d) => { if (nodes[j][2] !== nodes[i][2] && d < bd && clearWay(nodes[i], nodes[j], 1)) { bd = d; best = j; } }); /* not across a row of houses: an alley that stops behind them stops there */ if (best >= 0 && bd > 20) link(i, best); }
    // The survey's roads stop at the edge of the town and of the sheet, some hundreds of metres short of the streets and of each other, which left the roads in eight separate parts: no march could go
    // through the town by road, and so it went straight across the blocks. A road did not end in a field. Each loose end is carried straight on to the nearest point of another part that lies ahead of it
    // (within 60 degrees of the way the road was going, and no farther than 2,200 m), the shortest such joins first, until no part is left that can be joined. These joins are our own; no map draws them.
    for (let round = 0; round < 40; round++) { const comp = new Int32Array(nodes.length).fill(-1); let nc = 0; for (let i = 0; i < nodes.length; i++) { if (comp[i] >= 0) continue; const st = [i]; comp[i] = nc; while (st.length) { const k = st.pop(); for (const [j] of adj[k]) if (comp[j] < 0) { comp[j] = nc; st.push(j); } } nc++; } if (nc < 2) break;
      let best = null; for (let i = 0; i < nodes.length; i++) { if (adj[i].length !== 1) continue; const p = nodes[i], q = nodes[adj[i][0][0]], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, ux = (p[0] - q[0]) / l, uz = (p[1] - q[1]) / l;
        for (let j = 0; j < nodes.length; j++) { if (comp[j] === comp[i]) continue; const dx = nodes[j][0] - p[0], dz = nodes[j][1] - p[1], d = Math.hypot(dx, dz); if (d > 2200 || best && d >= best[0] || dx * ux + dz * uz < .5 * d) continue; best = [d, i, j]; } }
      if (!best) break; link(best[1], best[2]); }
    return {nodes, adj, around};
  }
  // On along the road from p in the direction dir for l metres: the points of the road, taking the straighter way where it forks. Nothing if no road runs there.
  function onward(p, dir, l) {
    if (!G) return []; let i = -1, m = 40; G.around(p[0], p[1], 60, (k, d) => { if (d < m) { m = d; i = k; } }); if (i < 0) return []; const o = [], seen = new Set(); let [ux, uz] = dir, at = p, got = 0;
    for (let n = 0; n < 200 && got < l; n++) { seen.add(i); let bj = -1, bc = .55; const list = n ? G.adj[i] : [[i], ...G.adj[i]]; for (const [j] of list) { if (n && seen.has(j)) continue; const q = G.nodes[j], d = Math.hypot(q[0] - at[0], q[1] - at[1]); if (d < 5) continue; const c = ((q[0] - at[0]) * ux + (q[1] - at[1]) * uz) / d; if (c > bc) { bc = c; bj = j; } }
      if (bj < 0) break; const q = G.nodes[bj], d = Math.hypot(q[0] - at[0], q[1] - at[1]); if (n || bj !== i) { ux = (q[0] - at[0]) / d; uz = (q[1] - at[1]) / d; } o.push([q[0], q[1]]); got += d; at = q; i = bj; }
    return o;
  }
  // The shortest way from a to b that uses the roads: leave the start for any road point within reach, off-road yards counting half again.
  function route(a, b, reach) {
    if (!G) return null;
    const {nodes, adj, around} = G, dist = new Map(), from = new Map(), heap = [], OFF = 1.5, goal = new Map();
    const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    // the way to the road and from it is across country; where that would be through a house it counts five times, so that in the town the nearest street that can be walked to is taken
    const inA = !!town && inPoly(town, a[0], a[1]), inB = !!town && inPoly(town, b[0], b[1]), off = (p, i, d) => d * OFF * (d > 3 && houses() && (d < 300 ? !clearWay(p, nodes[i], 1) : p === a ? inA : inB) ? 5 : 1); /* a long way across the town is through houses for certain */
    around(a[0], a[1], reach, (i, d) => { const c = off(a, i, d); dist.set(i, c); push(c, i); });
    around(b[0], b[1], reach, (i, d) => goal.set(i, off(b, i, d)));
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
  const load = () => loading ||= Promise.all([fetch('era.json?v=31451a8704').then(r => r.json()), fetch('map.json?v=31451a8704').then(r => r.json()).catch(() => null)]).then(([D, rows]) => setup(D, rows)).catch(() => {});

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
  // ---- buildings ----
  // A column keeps to the streets and goes round a house, a barn or a block of houses; it does not march through them. The buildings are the ones the 3D view draws (site/ground.js), in squares of 24 m.
  let BG;
  function houses() {
    if (BG !== undefined) return BG; const g = typeof window !== 'undefined' && window.GROUND; if (!g || !g.b) return BG = null; const m = new Map(), b = g.b;
    for (let i = 0; i < b.length; i += 5) { const w = b[i + 3] / 2, d = b[i + 4] / 2; if (Math.max(w, d) < 1.5) continue; const a = b[i + 2] * RAD, c = Math.cos(a), sn = Math.sin(a), o = {x: b[i], z: b[i + 1], c, s: sn, w, d}, rx = Math.abs(c) * w + Math.abs(sn) * d + 4, rz = Math.abs(sn) * w + Math.abs(c) * d + 4;
      for (let u = Math.floor((o.x - rx) / 24); u <= Math.floor((o.x + rx) / 24); u++) for (let v = Math.floor((o.z - rz) / 24); v <= Math.floor((o.z + rz) / 24); v++) { const k = u * 100003 + v, l = m.get(k); l ? l.push(o) : m.set(k, [o]); } }
    return BG = m;
  }
  // Is the spot within pad metres (4 at most) of a building?
  function built(x, z, pad = 0) { const m = houses(); if (!m) return false; const l = m.get(Math.floor(x / 24) * 100003 + Math.floor(z / 24)); if (l) for (let i = 0; i < l.length; i++) { const b = l[i]; if (Math.abs((x - b.x) * b.c + (z - b.z) * b.s) < b.w + pad && Math.abs(-(x - b.x) * b.s + (z - b.z) * b.c) < b.d + pad) return true; } return false; }
  const clearWay = (a, b, pad) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / 1.5)); for (let i = 0; i <= n; i++) if (built(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, pad)) return false; return true; };
  // The shortest way from a to b on a 3 m lattice that keeps 2.4 m clear of every building (a column of fours is about 3 m wide). Where there is no such way, as when a recorded place itself lies in a house, it goes through: a step inside a building counts forty times its length.
  function around(a, b) {
    const h = 3, M = 75, x0 = Math.min(a[0], b[0]) - M, z0 = Math.min(a[1], b[1]) - M, W = Math.ceil((Math.abs(a[0] - b[0]) + 2 * M) / h) + 1, H = Math.ceil((Math.abs(a[1] - b[1]) + 2 * M) / h) + 1; if (W * H > 250000) return null;
    const g = new Float32Array(W * H).fill(Infinity), from = new Int32Array(W * H).fill(-1), shut = new Int8Array(W * H), done = new Uint8Array(W * H), heap = [], cell = p => Math.round((p[1] - z0) / h) * W + Math.round((p[0] - x0) / h), A = cell(a), B = cell(b), bx = B % W, bz = (B - bx) / W;
    const isShut = i => shut[i] || (shut[i] = built(x0 + (i % W) * h, z0 + Math.floor(i / W) * h, 2.4) ? 2 : 1), est = i => Math.hypot(i % W - bx, Math.floor(i / W) - bz) * h;
    const push = (f, i) => { heap.push([f, i]); let k = heap.length - 1; while (k) { const q = (k - 1) >> 1; if (heap[q][0] <= heap[k][0]) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let m = k; const l = 2 * k + 1, r = l + 1; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
    g[A] = 0; push(est(A), A);
    while (heap.length) { const i = pop()[1]; if (done[i]) continue; done[i] = 1; if (i === B) break; const x = i % W, z = (i - x) / W;
      for (let dz = -1; dz < 2; dz++) for (let dx = -1; dx < 2; dx++) { if (!dx && !dz) continue; const u = x + dx, v = z + dz; if (u < 0 || v < 0 || u >= W || v >= H) continue; const j = v * W + u; if (done[j]) continue; const c = g[i] + (dx && dz ? 1.4142 : 1) * h * (isShut(j) === 2 ? 40 : 1); if (c < g[j]) { g[j] = c; from[j] = i; push(c + est(j), j); } } }
    if (!done[B]) return null; const way = []; for (let i = B; i >= 0; i = from[i]) way.push([x0 + (i % W) * h, z0 + Math.floor(i / W) * h]); way.reverse(); way[0] = a; way[way.length - 1] = b;
    // pulled straight: from each point on to the farthest one that can be walked to in a straight line
    const out = [a]; for (let i = 0; i < way.length - 1;) { let j = i + 1; for (let k = Math.min(way.length - 1, i + 60); k > i + 1; k--) if (clearWay(way[i], way[k], 2.1)) { j = k; break; } out.push(way[j]); i = j; }
    return out;
  }
  // A marching path led round the buildings it would pass through. Looked at every 2 m; each stretch that lies in or hard against a building is replaced by the way round (around()).
  function skirt(pts) {
    if (!houses() || pts.length < 2) return pts; const P = poly(pts); if (P.S < 12) return pts; const n = Math.ceil(P.S / 2), q = [], bad = []; let any = false;
    for (let i = 0; i <= n; i++) { const p = ptAt(P, P.S * i / n); q.push([p[0], p[1]]); const b = built(p[0], p[1], 1.8); bad.push(b); any ||= b; } if (!any) return pts;
    const out = []; let i = 0, prev = -1, kept = 0; /* prev: where the last way round ended; kept: the points in out before anything of this stretch */
    while (i <= n) { if (!bad[i]) { out.push(q[i++]); continue; }
      // the stretch: from the last clear point some metres before it to the first clear point after it that is followed by 14 m in the clear
      let e = i; for (let k = i, free = 0; k <= n; k++) { if (bad[k]) { e = k; free = 0; } else if (++free > 7) break; }
      let s0 = Math.max(0, i - 3), e0 = Math.min(n, e + 3); while (s0 > 0 && built(q[s0][0], q[s0][1], 2.4) && i - s0 < 12) s0--; while (e0 < n && built(q[e0][0], q[e0][1], 2.4) && e0 - e < 12) e0++;
      if (s0 <= prev) s0 = Math.max(prev, 0); for (let k = i - 1; k >= s0 && k > prev; k--) out.pop(); if (s0 === prev) out.pop();
      const w = around(q[s0], q[e0]); if (w) out.push(...w); else for (let k = s0; k <= e0; k++) out.push(q[k]); prev = e0; i = e0 + 1; }
    // the points that lie on one straight line are dropped again
    const lean = [out[0]]; for (let k = 1; k < out.length - 1; k++) { const a = lean.at(-1), b = out[k], c = out[k + 1], l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < .3) continue; if (Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / l > .05 || Math.hypot(b[0] - a[0], b[1] - a[1]) > 60) lean.push(b); } lean.push(out.at(-1));
    return lean;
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
    } else if (D > 150 && mode !== 'rout' && o.road !== 0) { // "road": 0 on a move: across country, whatever roads there are
      const through = town && D > 250 && (inPoly(town, a[0], a[1]) || inPoly(town, b[0], b[1]) || hits(a, b, town)), r = D > 500 || through ? route(a, b, through ? 350 : march ? clamp(D * .3, 250, 600) : 250) : null;
      if (r && r.len < D * (through ? 1.9 : 1.4) + (through ? 150 : 0) && r.len - r.off > D * .4) { pts = r.pts; onRoad = true; }
    }
    // A road met a little beyond the place it was wanted for, or a point of the way that lies on a side road: nobody walks out there and back again. The spur is cut off.
    if (onRoad) { const back = (p, q, r) => (q[0] - p[0]) * (r[0] - q[0]) + (q[1] - p[1]) * (r[1] - q[1]) < -.5 * Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.hypot(r[0] - q[0], r[1] - q[1]); pts = pts.filter((q, i) => !i || i === pts.length - 1 || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > .5);
      for (let n = 0, i = 1; n < 400 && i < pts.length - 1;) if (back(pts[i - 1], pts[i], pts[i + 1])) { pts = [...pts.slice(0, i), ...pts.slice(i + 1)]; i = Math.max(1, i - 1); n++; } else i++; }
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
    // A line that changes its front does it as a wheel on one flank, before or after it goes forward.
    let W = null; if (mode === 'line' && !guns) { W = wheel(A, B, a, b, D); if (W) { const p = W.first ? W.to : a, q = W.first ? b : W.to; pts = stops.length > 2 && !o.road ? curve([p, ...stops.slice(1, -1), q]) : onRoad ? [p, ...pts.slice(1, -1), q] : sidestep(p, q, (o.blocks || []).filter(q => q.open)); } }
    // A column, and a crowd streaming back, keeps to the streets and goes round buildings.
    if (mode !== 'line') pts = skirt(pts);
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
      // The front half of a column that has halted stands on along the road it came by. Off the road it stands the way it marched, unless its recorded angle says nearly the same.
      let on = []; if (isCol(f1) && P.ed && S > 30) { const w = ptAt(P, S - Math.min(45, S * .6)), wd = Math.hypot(b[0] - w[0], b[1] - w[1]) || 1, way = [(b[0] - w[0]) / wd, (b[1] - w[1]) / wd]; on = onRoad ? onward(b, way, len * .55 + 20) : []; if (on.length || ed[0] * way[0] + ed[1] * way[1] < .9) ed = on.length ? null : way; if (on.length) { const p = on.length > 1 ? on.at(-2) : b, q = on.at(-1), d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; ed = [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; } }
      if (pre) { const Q = poly(pre); s0 = Q.S; E = poly([...pre, ...fine.slice(1), ...on], null, ed || P.ed || sd); } else E = poly([...fine, ...on], sd, ed || P.ed || sd);
    }
    const Lc = mode !== 'col' ? Math.max(120, len * 1.3) : guns ? Math.max(60, (o.guns || 4) * 26) : Math.max(60, isCol(f0) || isCol(f1) ? len * (cav ? 1.1 : 1) : Math.min(len * (cav ? 1.1 : 1), Math.max(S * .9, 120)));
    if (mode === 'rally' && isCol(f1)) { const bx = axis(B[2]), e = P.ed || P.sd, k = bx[0] * e[0] + bx[1] * e[1] >= 0 ? 1 : -1; E = poly(fine, P.sd, [bx[0] * k, bx[1] * k]); }
    // The body as it stood before this leg (a column at rest, or one that comes to a new stretch of road): its points and its length. Over its own first length the unit passes from that shape into the new one, so that nothing jumps when a step begins.
    const pre0 = isCol(f0) && o.pre ? o.pre : null;
    const e = P.ed || P.sd, bx = axis(B[2]), flip = (bx[0] * e[0] + bx[1] * e[1]) * (head ? 1 : -1) >= 0 ? 1 : -1;
    // attack: a line of foot or horse that comes up to the enemy in this leg: when time allows it halts, fires and charges the last stretch (real marching, below)
    const closes = !guns && f1 === 'line' && (mode === 'line' || mode === 'col') && o.touch < (cav ? 270 : 240) && (o.foe0 ?? 1e9) - o.foe > 40, Wc = W ? W.arc / 1.25 : 0, C = cst.at(-1);
    return {u0: o.u0, u1: o.u1, A, B, f0, f1, mode, kind: o.kind || 0, wet: wets, fx, P, E, s0, S: S + (W ? W.mid : 0), PS: S, W, Wc, Ct: C + Wc, closes, touch: o.touch, clo: (o.foe0 ?? 1e9) - o.foe, near, seed: o.seed || 0, cst, C, Lc, Sd, win, wout, head, flip, pre0, h0: o.h0 || null, onRoad: !!onRoad,
      turn: ((B[2] - A[2]) % 180 + 270) % 180 - 90, full: [...(W && W.first ? swept(W, 1) : []), ...pts, ...(W && !W.first ? swept(W, 1) : [])].map(q => LL(q[0], q[1]))};
  }
  // The wheel that turns a line from A's front to B's: about which flank (e: 1 the end its axis points to, -1 the other), before the advance (first) or after it, where the
  // middle of the line then stands (to), how far the outer flank walks (arc) and how far the middle does (mid). Null when the turn is slight, or when so short a move is better made about the centre.
  function wheel(A, B, a, b, D) {
    const turn = ((B[2] - A[2]) % 180 + 270) % 180 - 90; if (Math.abs(turn) < 8) return null; const th = Math.abs(turn) * RAD; let best = null;
    for (const first of [true, false]) for (const e of [1, -1]) {
      const h = (first ? A[3] : B[3]) / 2, c = first ? a : b, a0 = A[2], u = axis(a0), w = axis(a0 + turn), own = first ? u : w, piv = [c[0] + own[0] * e * h, c[1] + own[1] * e * h], oth = first ? w : u, to = [piv[0] - oth[0] * e * h, piv[1] - oth[1] * e * h];
      const p = first ? to : a, q = first ? b : to, dx = q[0] - p[0], dz = q[1] - p[1], d = Math.hypot(dx, dz), side = Math.abs(dx * oth[0] + dz * oth[1]), back = first ? (to[0] - a[0]) * (b[0] - a[0]) + (to[1] - a[1]) * (b[1] - a[1]) : (b[0] - to[0]) * (b[0] - a[0]) + (b[1] - to[1]) * (b[1] - a[1]);
      const cost = d + side * .6 + h * th + (back < 0 ? h : 0); if (!best || cost < best.cost) best = {cost, d, first, e, h, piv, to, a0, turn, arc: 2 * h * th, mid: h * th};
    }
    return best.d + best.mid > D * 1.7 + 25 ? null : best;
  }
  const swing = (W, f) => { const u = axis(W.a0 + W.turn * f); return [W.piv[0] - u[0] * W.e * W.h, W.piv[1] - u[1] * W.e * W.h]; };
  const swept = (W, f) => { const n = Math.max(1, Math.round(Math.abs(W.turn) / 12)), o = []; for (let i = 0; i <= n; i++) o.push(swing(W, f * i / n)); return o; };
  const ease = v => { const a = .14; v = clamp(v, 0, 1); return v < a ? v * v / (2 * a * (1 - a)) : v > 1 - a ? 1 - (1 - v) * (1 - v) / (2 * a * (1 - a)) : (v - a / 2) / (1 - a); };
  // v: how much of the leg's time is gone. The slow view (slowAt) gives instead how much of the way is done, as cost c, and whether the unit is walking just then (go).
  function legAt(L, v, cc, go) {
    v = clamp(v, 0, 1);
    let s = 0, wh = 0; const W = L.W, ct = cc ?? ease(v) * L.Ct; let cp = ct; if (W) { if (W.first) { wh = clamp(ct / L.Wc, 0, 1); cp = Math.max(0, ct - L.Wc); } else { cp = Math.min(L.C, ct); wh = clamp((ct - L.C) / L.Wc, 0, 1); } }
    const S = L.PS, e = L.C > 0 ? cp / L.C : ease(v);
    if (S > 0) { const c = cp; let lo = 0, hi = L.cst.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L.cst[m] <= c) lo = m; else hi = m; } s = L.P.cum[lo] + (L.P.cum[hi] - L.P.cum[lo]) * (c - L.cst[lo]) / (L.cst[hi] - L.cst[lo] || 1); }
    const g = S > 0 ? s / S : e, ang = L.A[2] + L.turn * (W ? wh : g); let c = ptAt(L.E, L.s0 + s); const wheeling = W && (W.first ? wh < 1 : wh > 0); if (wheeling) { const q = swing(W, wh), u = axis(ang), k = -W.e * Math.sign(L.turn); c = [q[0], q[1], u[1] * k, -u[0] * k]; }
    const len = L.A[3] + (L.B[3] - L.A[3]) * g, guns = L.kind === 2, going = go ?? (v > 0 && v < 1 && (L.S > 2 || Math.abs(L.turn) > 1));
    let form = 0, rout = 0, out = false;
    if (L.mode === 'col') { const fi = isCol(L.f0) ? 1 : smooth(s / L.win), fo = isCol(L.f1) ? 1 : 1 - smooth((s - (L.Sd - L.wout)) / L.wout); form = Math.min(fi, fo); out = fo < fi; }
    if (L.mode === 'col' && L.S < 40 && isCol(L.f0) !== isCol(L.f1)) form = isCol(L.f0) ? 1 - smooth(v) : smooth(v); // it changes formation where it stands
    if (L.mode === 'rout' || L.mode === 'rally') { rout = Math.min(L.f0 === 'rout' ? 1 : smooth(v / .12), L.f1 === 'rout' ? 1 : 1 - smooth((v - .7) / .3)); if (L.onRoad) form = Math.min(smooth(v / .15), 1 - smooth((v - .85) / .15)); if (isCol(L.f0)) form = Math.max(form, 1 - smooth(v / .15)); if (isCol(L.f1)) form = Math.max(form, smooth((v - .7) / .3)); } // a broken crowd on a road strings out along it, and gathers again where it stops
    const sk = (L.f0 === 'skirm' ? 1 : 0) + ((L.f1 === 'skirm' ? 1 : 0) - (L.f0 === 'skirm' ? 1 : 0)) * smooth((v - .55) / .45);
    let spine = null, wade = 0, Lc = L.Lc;
    for (const f of L.fx) { const d = Math.abs(s - f.s); if (d < f.r && (going || !f.wade)) { const w = smooth(1 - d / f.r) * (f.wade ? smooth(Math.min(s, S - s) / 25) : 1); if (!f.wade) Lc = Math.min(Lc, L.Lc * (1 - .35 * w)); else if (w > wade && form < .5 && !rout) { wade = w; spine = f; } } }
    if (wade > 0 && form === 0) { // wading in line: the men in the water fall behind, and the rest of the line is ragged
      const a = axis(ang), f = spine, k1 = Math.min(1, wade * 3); spine = []; form = .02;
      for (let k = 0; k < N; k++) { const t = k / (N - 1) - .5, lx = c[0] + a[0] * t * len, lz = c[1] + a[1] * t * len, dk = ((lx - f.x) * f.nx + (lz - f.z) * f.nz) / 30, lag = wade * RAG[k] * 10 + k1 * 18 * Math.exp(-dk * dk); spine.push([lx - c[2] * lag, lz - c[3] * lag]); }
    } else if (form > 0) {
      const a = axis(ang), sg = out || rout > 0 && v > .5 ? L.flip : 1; spine = [];
      for (let k = 0; k < N; k++) { const t = k / (N - 1) - .5, q = ptAt(L.E, L.s0 + s + t * Lc * (L.head ? 1 : -1)), lx = c[0] + a[0] * t * len * sg, lz = c[1] + a[1] * t * len * sg; spine.push([lx + (q[0] - lx) * form, lz + (q[1] - lz) * form]); }
      if (L.pre0) { const w = 1 - smooth(s / Math.max(60, Math.min(Lc, S) * .8)); if (w > 0) for (let k = 0; k < N; k++) { spine[k][0] += (L.pre0[k][0] - spine[k][0]) * w; spine[k][1] += (L.pre0[k][1] - spine[k][1]) * w; } }
    }
    // a broken crowd at rest keeps the way it came; when it goes off again it turns into the new way over the first yards
    if (rout > 0 && L.h0 && s < 90) { const w = 1 - smooth(s / 90), a0 = Math.atan2(c[3], c[2]), d = Math.atan2(L.h0[1], L.h0[0]) - a0, a = a0 + Math.atan2(Math.sin(d), Math.cos(d)) * w; c = [c[0], c[1], Math.cos(a), Math.sin(a)]; }
    const ll = LL(c[0], c[1]);
    return {p: [ll[0], ll[1], ang, len], f: v >= 1 ? L.f1 : L.mode === 'col' ? 'col' : L.mode === 'line' ? 'line' : 'rout', rout, skirm: sk * (1 - form) * (1 - rout), limber: guns && (going && L.S > 30 || form > .5), lost: L.f1 === 'lost' && v > .97 || L.f0 === 'lost', form: v >= 1 && !isCol(L.f1) ? 0 : form, wade,
      moving: going, run: L.mode === 'rout' && going, hx: c[2], hz: c[3], spine, head: L.head, leg: L, s: s + (W ? W.mid * wh : 0), ps: s, wh: W ? wh : 0, wheeling: !!wheeling, c: ct};
  }
  // A unit standing where the data puts it, in the formation the data gives.
  function still(p, f, kind) {
    f ||= 'line'; const c = xz(p), a = axis(p[2]), col = isCol(f);
    return {p, f, form: col ? 1 : 0, rout: f === 'rout' ? 1 : 0, skirm: f === 'skirm' ? 1 : 0, limber: col && kind === 2, lost: f === 'lost', moving: false, run: false, hx: a[0], hz: a[1], head: 1,
      spine: col ? Array.from({length: N}, (_, k) => [c[0] + a[0] * (k / (N - 1) - .5) * p[3], c[1] + a[1] * (k / (N - 1) - .5) * p[3]]) : null};
  }
  // The path gone over so far, for the dotted trail on the flat map.
  function trail(st) {
    const L = st.leg; if (!L) return []; const o = [], P = L.P, W = L.W; if (W && W.first) for (const q of swept(W, st.wh)) o.push(LL(q[0], q[1]));
    if (!W || !W.first || st.wh >= 1) for (let i = 0; i < P.pts.length && P.cum[i] < st.ps; i++) o.push(LL(P.pts[i][0], P.pts[i][1]));
    if (W && !W.first && st.wh > 0) for (const q of swept(W, st.wh)) o.push(LL(q[0], q[1]));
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
  // Not every unit comes to its place at the last instant of the step. Units that end the step side by side come up together, within some moments of each other; the groups come in one after another, and the last stands before the step is over.
  // late: the share of the step that is left when a unit halts. Drawn by lot; no record gives it.
  function arrivals(b, i) {
    const ids = Object.keys(b.ph[i].m).filter(id => b.at[i][id]), to = b.at[i], grp = {}, c = {}; for (const id of ids) c[id] = [...xz(to[id]), to[id][3] / 2];
    for (const id of ids) { if (grp[id]) continue; const q = [id]; grp[id] = id; while (q.length) { const a = q.pop(); for (const e of ids) if (!grp[e] && b.units[e][0] === b.units[a][0] && Math.hypot(c[e][0] - c[a][0], c[e][1] - c[a][1]) < c[e][2] + c[a][2] + 120) { grp[e] = id; q.push(e); } } }
    const o = {}; for (const id of ids) o[id] = .03 + .09 * rnd(idHash(grp[id]) + i * 17.3) + .025 * rnd(idHash(id) + i * 5.1); return o;
  }
  function plan(b, i) {
    if (b._plan?.gen !== gen) b._plan = {gen, v: []};
    if (b._plan.v[i]) return b._plan.v[i];
    const ph = b.ph[i], was = rest(b, i - 1), to = b.at[i], clock = clockOf(b, i), mids = ph.mid || [];
    // When each mid moment falls within the step: by its hour if the step has a clock, else evenly.
    const us = mids.map((q, j) => { const T = clock && clock[1] > clock[0] && (typeof q.h === 'number' ? {a: q.h} : hours(q.t || '')); return T ? (T.a - clock[0]) / (clock[1] - clock[0]) : (j + 1) / (mids.length + 1); });
    for (let j = 0; j < us.length; j++) us[j] = clamp(us[j], (j ? us[j - 1] : 0) + .04, 1 - .04 * (us.length - j));
    const ids = new Set(Object.keys(ph.m)); mids.forEach(q => Object.keys(q.m || {}).forEach(id => ids.add(id)));
    const tracks = {}, end = {}, first = {}, late = arrivals(b, i); let far = 0;
    for (const id of ids) {
      if (!to[id]) continue;
      const side = b.units[id][0], kind = kindOf(b, id), keys = [];
      mids.forEach((q, j) => { if (q.m?.[id]) keys.push({u: us[j], m: q.m[id]}); });
      if (ph.m[id]) keys.push({u: 1, m: ph.m[id]});
      if (!was[id]) { end[id] = still(to[id], keys.at(-1).m.f, kind); continue; }
      const foe = p => { let d = 1e9; for (const e in to) if (b.units[e][0] !== side) d = Math.min(d, Math.hypot(X(to[e][1]) - X(p[1]), Z(to[e][0]) - Z(p[0]))); return d; };
      // how near this line comes to a line of the enemy: from five points of it to the nearest part of his
      const touch = p => { const c = xz(p), a = axis(p[2]); let d = 1e9; for (const e in to) if (b.units[e][0] !== side && kindOf(b, e) !== 2) { const q = xz(to[e]), w = axis(to[e][2]), h = to[e][3] / 2; for (let j = -2; j <= 2; j++) { const x = c[0] + a[0] * p[3] * j / 4 - q[0], z = c[1] + a[1] * p[3] * j / 4 - q[1], l = clamp(x * w[0] + z * w[1], -h, h); d = Math.min(d, Math.hypot(x - w[0] * l, z - w[1] * l)); } } return d; };
      const blocks = [...Object.keys(to).filter(e => e !== id && !ids.has(e) && b.units[e][0] === side && kindOf(b, e) !== 2).map(e => { const c = xz(to[e]), a = axis(to[e][2]), h = to[e][3] / 2; return {open: true, pad: 45, p: [[c[0] - a[0] * h, c[1] - a[1] * h], [c[0] + a[0] * h, c[1] + a[1] * h]]}; }),
        ...woods.filter(w => Math.hypot(w.x1 - w.x0, w.z1 - w.z0) < 700).map(w => ({p: w.p, pad: 25}))];
      if (ph.m[id]) keys.at(-1).u = Math.max(1 - late[id], keys.length > 1 ? (keys.at(-2).u + 1) / 2 : .5);
      let u = 0, st = was[id]; const legs = [];
      for (const k of keys) {
        const L = leg(st.p, k.m.p, {u0: u, u1: k.u, f0: st.f, f1: k.m.f, v: k.m.v, road: k.m.road, kind, guns: b.units[id][3], foe: foe(k.m.p), touch: touch(k.m.p), foe0: foe(st.p), blocks, pre: st.spine, h0: st.hx != null ? [st.hx, st.hz] : null, seed: idHash(id) + legs.length * 7 + i * 13});
        legs.push(L); st = legAt(L, 1); st.p = k.m.p; st.leg = null; st.moving = false; u = k.u; far = Math.max(far, L.PS);
      }
      tracks[id] = legs; end[id] = st; first[id] = legAt(legs[0], 0);
    }
    let dur = clock ? clamp(3500 + 3000 * (clock[1] - clock[0]), 4000, 14000) : clamp(3000 + far * 2.5, 4000, 11000);
    if (far < 40) dur = Math.min(dur, clock ? 4000 : 1500);
    // life: how many seconds of real time this step stands for. From the hours on record; where there are none (guess), a stated assumption: a third more time than its longest move takes at an ordinary marching pace.
    let life = clock ? (clock[1] - clock[0]) * 3600 : 0, guess = false; if (!(life > 0)) { guess = true; let t = 1200; for (const id in tracks) for (const L of tracks[id]) t = Math.max(t, L.Ct / PACES[L.mode === 'rout' ? 'rout' : L.kind][L.kind ? 1 : 0] / (L.u1 - L.u0 || 1) * 1.33); life = Math.min(5 * 3600, Math.ceil(t / 300) * 300); }
    for (const id in tracks) for (const L of tracks[id]) L.sch = march(L, (L.u1 - L.u0) * life);
    return b._plan.v[i] = {tracks, end, first, clock, dur, life, guess, caps: mids.map((q, j) => ({u: us[j], n: q.n || '', t: q.t || ''})).filter(q => q.n || q.t)};
  }
  // ---- real marching ----
  // A record often leaves two hours for a move of 400 metres. Drawn evenly that is a crawl no body of men ever made. In life they marched at a man's pace, halted, dressed the line, waited and went on.
  // march() lays that out once for every leg: bounds at a real pace with halts between them. Every bound ends on the even line of the move, so the unit is never far from where the ordinary speeds show it,
  // and it stands at the recorded place at the recorded time. at(plan, k, true) reads it as it is; at(plan, k), the ordinary speeds at some hundreds of times life, runs over the bounds as one even move,
  // since there a bound and its halt go by in a small part of a second. How the time was divided between marching and waiting is our estimate; no record says.
  // Paces in metres a second: common time 90 steps a minute and quick time 110 at 28 inches, double-quick 165 at 33 inches; a horse's walk, trot and gallop; a broken unit half running.
  const PACES = {0: [1.065, 1.3, 2.31], 1: [1.8, 3.6, 6], 2: [1.8, 3.6, 6], rout: [1.9, 2.6]}, CHARGE = {0: 2.31, 1: 6}, FIRE_HALT = 60;
  const idHash = id => { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973; return h; }, rnd = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
  // Bounds [{t0, t1 seconds from the start of the leg, c0, c1 the part of the way (cost), chg: the charge at the end}].
  function march(L, tl) {
    const C = L.Ct, out = []; if (!(C > .5) || !(tl > 0)) return {tl, b: out};
    const V = L.mode === 'rout' ? PACES.rout : L.kind ? PACES[L.kind] : L.mode === 'col' && !L.near ? PACES[0] : PACES[0].slice(1), v0 = V.find(v => C / v <= tl * .8) || (C / V.at(-1) <= tl * .97 ? V.at(-1) : C / (tl * .97));
    const lay = (c0, c1, t0, t1, v, last) => { if (c1 - c0 < .5) return; const spare = (t1 - t0) - (c1 - c0) / v, Lb = L.mode === 'col' ? (L.kind ? 500 : 300) : L.mode === 'rout' ? 400 : L.kind ? 200 : 90, n = L.kind === 2 && L.mode !== 'col' ? 1 : clamp(Math.round((c1 - c0) / Lb), 1, Math.max(1, Math.floor(spare / 40) + 1)), w = (t1 - t0) / n; let c = c0;
      for (let j = 0; j < n; j++) { let to = j === n - 1 ? c1 : clamp(C * ease((t0 + (j + 1) * w) / tl), c, last === 2 ? Math.max(c, c1 - (c1 - c0) / n * .5) : c1); if (L.W && to < c1) { const e = L.W.first ? L.Wc : C - L.Wc, x = L.W.first ? c1 : e; if (c < e && to > (L.W.first ? 0 : e) && to < (L.W.first ? e : C) && x <= c1 && e - c > 1 && (e - c) / v < w * .98) to = e; } /* a wheel is gone through in one bound, not halted in the middle */ const m = Math.min((to - c) / v, w * .98), idle = w - m, a = last && j === n - 1 ? (last === 2 ? 1 : Math.max(.5, 1 - 30 / (idle || 1))) : .2 + .6 * rnd(L.seed + j * 3.7); if (to - c > .5) out.push({t0: t0 + j * w + idle * a, t1: t0 + j * w + idle * a + m, c0: c, c1: to, chg: false}); c = to; } };
    if (L.closes && C > 40) { const v2 = CHARGE[L.kind], dc = L.kind ? Math.min(250, C * .6) : clamp(C * .4, 30, 110), tc = dc / v2, gap = clamp(tl * .02, 3, 15), hold = L.kind ? 0 : FIRE_HALT, left = tl - gap - tc - hold, v = V.find(v => (C - dc) / v <= left * .9) || (C - dc) / V.at(-1) <= left && V.at(-1);
      if (v) { lay(0, C - dc, 0, left, v, 2); out.push({t0: tl - gap - tc, t1: tl - gap, c0: C - dc, c1: C, chg: true}); return {tl, b: out, halt: L.kind ? null : Math.max(0, ...out.slice(0, -1).map(q => q.t1))}; } }
    lay(0, C, 0, tl, v0, true); return {tl, b: out};
  }
  // Weight: nothing starts or stops at once. Seconds to reach the pace and seconds to lose it: foot, foot going in at the charge, cavalry, guns and their teams.
  const GATHER = [[2.2, 1.6], [3, 1.2], [6, 5], [8, 7]];
  // Up a slope the pace drops and down a gentle one it quickens (Tobler's walking rule). The bound still takes the time it takes: hill and flat share it out differently. A table of 25 points for each bound: metres gone against the metres it would have gone on level ground.
  const hill = (L, q) => { if (q.hill && q.hill.g === gen) return q.hill; const J = 24, D = q.c1 - q.c0, h = [], cum = [0], f = []; for (let j = 0; j <= J; j++) { const p = xz(legAt(L, (q.c0 + D * j / J) / L.Ct, q.c0 + D * j / J, true).p); h.push(height ? height(p[0], p[1]) : 0); }
    for (let j = 0; j < J; j++) { const g = clamp((h[j + 1] - h[j]) / (D / J || 1), -.4, .4), v = clamp(Math.exp(-3.5 * Math.abs(g + .05) + .175), .55, 1.18); f.push(v); cum.push(cum[j] + 1 / v); } const T = cum[J]; return q.hill = {g: gen, cum: cum.map(v => v / T * D), f: f.map(v => v * T / J), J, D}; };
  const run = (L, q, x) => { const T = q.t1 - q.t0, G = GATHER[L.kind ? L.kind + 1 : q.chg ? 1 : 0] || GATHER[0], a = Math.min(G[0], T / 4), b = Math.min(G[1], T / 4), D = q.c1 - q.c0, v = D / (T - (a + b) / 2); x = clamp(x, 0, T); const [d, w] = x < a ? [v * x * x / (2 * a), v * x / a] : x > T - b ? [D - v * (T - x) * (T - x) / (2 * b), v * (T - x) / b] : [v * (x - a / 2), v];
    const H = hill(L, q); let j = 0; while (j < H.J - 1 && H.cum[j + 1] < d) j++; const e = clamp((d - H.cum[j]) / (H.cum[j + 1] - H.cum[j] || 1), 0, 1); return [(j + e) / H.J * D, w * H.f[j]]; };
  // How many metres a man is behind who does everything late seconds after the body of the unit: he sets off after it and comes in after it. 0 when the unit has long stood.
  const behind = (st, late) => st.bd ? run(st.leg, st.bd, st.bx)[0] - run(st.leg, st.bd, st.bx - late)[0] : 0;
  const DRILL = 27;
  function slowAt(L, t) {
    const B = L.sch.b; let c = 0, q = null, was = null; for (const b of B) { if (t < b.t0) break; if (t < b.t1) { q = b; break; } was = b; c = b.c1; }
    let sp = 0; if (q) { const r = run(L, q, t - q.t0); c = q.c0 + r[0]; sp = r[1]; }
    const st = L.Ct > .5 ? legAt(L, c / L.Ct, c, !!q) : legAt(L, clamp(t / Math.min(90, L.sch.tl || 1), 0, 1), L.Ct, false); if (st.form > 0 && L.Ct > .5 && c >= L.Ct && !isCol(L.f1)) st.form = 0;
    // for the drawing: seconds and metres since it set off (tm, bs) and till it halts (tr, be), its pace, whether this is the charge; or seconds since it halted (ts) and till it goes on (tn)
    const bd = q || (was && t - was.t1 < 14 ? was : null); st.bd = bd; st.bx = bd ? t - bd.t0 : 0;
    if (q) Object.assign(st, {tm: t - q.t0, tr: q.t1 - t, bs: c - q.c0, be: q.c1 - c, sp, chg: q.chg, ts: 0, tn: 0, hold: false}); else { const nx = B.find(b => b.t0 > t); Object.assign(st, {tm: 0, tr: 0, bs: 0, be: 0, sp: 0, chg: false, ts: was ? t - was.t1 : L.sch.halt === 0 ? t : 1e9, tn: nx ? nx.t0 - t : 1e9, hold: !!(nx && nx.chg && L.sch.halt != null)});
      // a battery that comes into action or goes out of it: DRILL seconds in which the teams wheel, the pieces are unhooked or hooked on and the limbers drive off or come up. It cannot fire while that goes on. drill: [1 coming in, -1 going out, seconds into it, seconds it takes]
      if (L.kind === 2 && L.S > 30 && !(st.form > .5)) { const T = nx ? Math.min(DRILL, was ? nx.t0 - was.t1 : nx.t0) : 0; if (nx && st.tn < T && T > 8) { st.drill = [-1, T - st.tn, T]; st.limber = true; } else if (was && st.ts < DRILL && L.sch.tl - was.t1 > DRILL * .7) { st.drill = [1, st.ts, Math.min(DRILL, L.sch.tl - was.t1)]; st.limber = true; } } }
    return st;
  }
  // How far each part of the body has walked since the leg began: 11 points along the line or column, sampled every few metres of the way, so that every man's legs can go by his own ground.
  function walked(L) {
    if (L.walk) return L.walk; const J = clamp(Math.ceil(L.Ct / 5), 2, 600), d = new Float32Array((J + 1) * N), px = new Float32Array((J + 1) * N * 2);
    for (let j = 0; j <= J; j++) { const st = legAt(L, j / J, L.Ct * j / J, true), c = xz(st.p), a = axis(st.p[2]); for (let k = 0; k < N; k++) { const t = (k / (N - 1) - .5) * st.p[3], x = st.spine ? st.spine[k][0] : c[0] + a[0] * t, z = st.spine ? st.spine[k][1] : c[1] + a[1] * t, o = j * N + k; px[o * 2] = x; px[o * 2 + 1] = z; if (j) d[o] = d[o - N] + Math.hypot(x - px[(o - N) * 2], z - px[(o - N) * 2 + 1]); } }
    return L.walk = {J, d, px};
  }
  // At a state from at(plan, k, true): D metres walked by each of the 11 points, vx, vz the way each is going, per metre of the unit's own way.
  function feet(st, o) {
    const L = st.leg, W = walked(L), f = clamp(st.c / (L.Ct || 1), 0, 1) * W.J, j = Math.min(W.J - 1, Math.floor(f)), e = f - j, per = W.J / (L.Ct || 1);
    for (let k = 0; k < N; k++) { const a = j * N + k, b = a + N; o.D[k] = W.d[a] + (W.d[b] - W.d[a]) * e; o.vx[k] = (W.px[b * 2] - W.px[a * 2]) * per; o.vz[k] = (W.px[b * 2 + 1] - W.px[a * 2 + 1]) * per; }
    return o;
  }
  // Where everything that moves in this step is at k of the way through it. slow: as it goes in life (the slow-motion speeds), else the running view.
  function at(pl, k, slow) {
    const o = {};
    for (const id in pl.tracks) {
      const legs = pl.tracks[id]; let L = legs[0]; for (const q of legs) if (k >= q.u0) L = q;
      if (slow) { o[id] = k >= 1 ? pl.end[id] : slowAt(L, Math.min(L.sch.tl, (k - L.u0) * pl.life)); continue; }
      o[id] = k >= L.u1 ? (L === legs.at(-1) ? pl.end[id] : legAt(L, 1)) : legAt(L, (k - L.u0) / (L.u1 - L.u0 || 1));
    }
    return o;
  }
  return {plan, at, feet, behind, place: (L, c) => legAt(L, L.Ct ? c / L.Ct : 1, c, true), PACES, rest, trail, load, setup, hours, clockOf, say, LL, N, X, Z, fords: () => fords().map(f => [f.x, f.z, f.road, f.s.n]), streams: (a, b) => SG ? SG.hit(a, b) : 0, road: (x, z, r) => { let m = Infinity; G?.around(x, z, r, (i, d) => { if (d < m) m = d; }); return m; }, set height(f) { if (!height) { height = f; gen++; } }, get ready() { return !!G; }, get gen() { return gen; }};
})();
