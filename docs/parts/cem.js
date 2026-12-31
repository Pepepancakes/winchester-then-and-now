// The graveyards on the hill east of town as they were in the war: the German Reformed and Lutheran churchyards, Mount Hebron Cemetery of 1844,
// the Presbyterian burying ground at the Old Stone Church, and the ground north of Woodstock Lane where the Army buried soldiers from 1862.
// On record: the two churchyards of about an acre and a quarter each, at Woodstock and East Lanes, the Lutheran one around the ruin (Mount Hebron Cemetery's history);
// five acres bought east of them in 1844 and five more in 1848 (register file); the whole tract as the Army's 1873 survey draws it, about 300 by 172 metres, with curving drives and a circle;
// a gate at the end of Boscawen Street; a plank fence put up during the war (register file); burials on the later National Cemetery ground from 1862 (National Cemetery Administration).
// Made up: every stone, lot, walk and tree, the line of each drive, the fence's height, how many soldiers' headboards stood at any date and where their rows were.
// Positions are in metres east (u) along Woodstock Lane and south (v) along East Lane from their corner.
(() => {
const O = [-51.2, -485.3], U = [.9527, .3037], V = [-.2856, .9584], P = (u, v) => [O[0] + u * U[0] + v * V[0], O[1] + u * U[1] + v * V[1]], uv = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * V[0] + (z - O[1]) * V[1]];
const TRACT = [0, 298, 0, 174], OLD = 70, RUIN = [28.5, 115.6], CIRCLE = [128, 98, 26], ARMY = [290, 350, -62, -22], PRES = [38, 76, -150, -110], SOLD = [246, 282, 20, 46];
// Drives, after the 1873 survey in outline only, and footpaths through the old yards.
const DRIVES = [[[-8, 166], [40, 166], [72, 163], [128, 160], [200, 160], [294, 160]], [[72, 163], [72, 5]], [[128, 160], [128, 124]], [[128, 72], [128, 5]], [[72, 98], [102, 98]], [[154, 98], [294, 98]], [[200, 160], [200, 5]]];
const PATHS = [[[40, 166], [37, 132], [35, 104], [37, 74], [36, 6]], [[4, 73], [68, 73]]];
const dseg = (u, v, [a, b], [c, d]) => { const x = c - a, y = d - b, t = Math.max(0, Math.min(1, ((u - a) * x + (v - b) * y) / (x * x + y * y))); return Math.hypot(a + x * t - u, b + y * t - v); };
const dline = (u, v, l) => { let m = 1e9; for (let i = 1; i < l.length; i++) m = Math.min(m, dseg(u, v, l[i - 1], l[i])); return m; };
const onWay = (u, v) => DRIVES.some(l => dline(u, v, l) < 3.6) || PATHS.some(l => dline(u, v, l) < 1.7) || Math.abs(Math.hypot(u - CIRCLE[0], v - CIRCLE[1]) - CIRCLE[2]) < 3.6;
const inBox = (u, v, [a, b, c, d], m = 0) => u > a - m && u < b + m && v > c - m && v < d + m;
// Soldiers' headboards come by date. The dates follow the events on the timeline; the numbers are for illustration only. [date, in Mount Hebron, on the Army's ground]
const WHEN = (id, days, or) => { const e = typeof EVENTS !== 'undefined' && EVENTS.find(e => e.id === id); return e ? new Date(Date.parse(e.d) + days * 864e5).toISOString().slice(0, 10) : or; };
const STAGES = [['1861-08-15', 6, 0], ['1862-01-15', 12, 0], [WHEN('k1', 2, '1862-03-25'), 16, 28], [WHEN('w1', 2, '1862-05-27'), 24, 46], [WHEN('ant62', 8, '1862-09-28'), 40, 46], [WHEN('dep63', 2, '1863-06-17'), 46, 86],
  [WHEN('rf', 2, '1864-07-22'), 48, 98], [WHEN('k2', 2, '1864-07-26'), 50, 124], [WHEN('w3', 3, '1864-09-22'), 60, 250], [WHEN('ride64', 4, '1864-10-23'), 64, 320]];
const STONES = ['cemR', 'cemRL', 'cemS', 'cemG', 'cemGL', 'cemP', 'cemQ', 'cemTable', 'cemBox', 'cemObel'], BOARDS = STAGES.map((s, i) => 'cemBoard' + i);
window.CEM = {O, U, V, P, uv, TRACT, OLD, STAGES, BOARDS, STONES, ARMY, PRES, SOLD};

(window.ERA_PARTS ||= []).push({
  small: [...STONES, 'cemFence'], big: BOARDS,
  // No yard tree or orchard tree of the general scatter stands on this ground. The graveyards plant their own.
  bare(x, z) { const [u, v] = uv(x, z); return inBox(u, v, TRACT, 3) || inBox(u, v, ARMY, 4) || inBox(u, v, PRES, 3); },
  shapes(shape, lin) {
    const W = '#ffffff';
    // An upright slab from its outline (x across, y up, counter-clockwise from the front), with a lean built in. Thickness and lean are in metres; width and height stretch with the stone.
    const slab = (out, t, lean = 0) => shape(s => { const c = lin(W), k = Math.tan(lean), at = ([x, y], z) => [x, y, z + y * k], mid = [0, -.3];
      out.forEach((p, i) => { const q = out[(i + 1) % out.length]; s.tri(at(mid, t), at(p, t), at(q, t), c, 1); s.tri(at(mid, -t), at(q, -t), at(p, -t), c, 1); if (i) s.quad(at(p, t), at(p, -t), at(q, -t), at(q, t), W, 1); }); });
    const arc = (r, ry, y, n, a0 = 0, a1 = Math.PI, cx = 0) => Array.from({length: n + 1}, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [cx + Math.cos(a) * r, y + Math.sin(a) * ry]; });
    const round = [[-.5, -.3], [.5, -.3], ...arc(.5, .24, .76, 5)], shouldered = [[-.5, -.3], [.5, -.3], [.5, .74], [.31, .74], ...arc(.31, .22, .78, 4), [-.31, .74], [-.5, .74]];
    const lobed = [[-.5, -.3], [.5, -.3], [.5, .7], ...arc(.12, .1, .74, 2, 0, Math.PI, .38), ...arc(.26, .22, .78, 4), ...arc(.12, .1, .74, 2, 0, Math.PI, -.38), [-.5, .7]];
    const pointed = [[-.5, -.3], [.5, -.3], [.5, .72], [0, 1], [-.5, .72]], square = [[-.5, -.3], [.5, -.3], [.5, 1], [-.5, 1]];
    const board = shape(s => {const c = lin(W), t = .02, o = [[-.14, -.25], [.14, -.25], [.14, .56], [.07, .68], [-.07, .68], [-.14, .56]];
        o.forEach((p, i) => { const q = o[(i + 1) % o.length]; s.tri([0, -.25, t], [...p, t], [...q, t], c, 1); s.tri([0, -.25, -t], [...q, -t], [...p, -t], c, 1); if (i) s.quad([...p, t], [...p, -t], [...q, -t], [...q, t], W, 1); });
        const E = '#7b6a52', a = [[-.38, -.06, .22], [.38, -.06, .22], [.38, -.06, 1.95], [-.38, -.06, 1.95]], b = [[-.16, .11, .45], [.16, .11, .45], [.16, .11, 1.72], [-.16, .11, 1.72]];
        s.quad(b[3], b[2], b[1], b[0], '#85735a'); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(a[j], a[i], b[i], b[j], i % 2 ? E : '#726149'); } });
    return {
      cemR: slab(round, .035), cemRL: slab(round, .035, .2), cemS: slab(shouldered, .04), cemG: slab(lobed, .06), cemGL: slab(lobed, .06, -.17), cemP: slab(pointed, .035), cemQ: slab(square, .065, .07),
      // A table tomb: a ledger stone on six legs. A box tomb: a stone chest with a lid. Both lie east and west along z.
      cemTable: shape(s => { for (const x of [-.4, .4]) for (const z of [-.85, 0, .85]) s.box(x - .07, x + .07, -.2, .62, z - .07, z + .07, W, 1); s.box(-.52, .52, .62, .73, -1.02, 1.02, W, 1); s.box(-.56, .56, -.2, .04, -1.06, 1.06, W, 1); }),
      cemBox: shape(s => { s.box(-.45, .45, -.2, .6, -.95, .95, W, 1, false); s.box(-.52, .52, .6, .7, -1.02, 1.02, W, 1); }),
      cemObel: shape(s => { s.box(-.46, .46, -.2, .3, -.46, .46, W, 1); s.box(-.33, .33, .3, .95, -.33, .33, W, 1); s.box(-.37, .37, .95, 1.03, -.37, .37, W, 1); s.taper(4, 1.03, 2.75, .33, .23, W, 1); s.taper(4, 2.75, 3.05, .23, 0, W, 1); }),
      // A wooden headboard at the head of a fresh mound of earth.
      ...Object.fromEntries(BOARDS.map(n => [n, board])),
      // One panel of a plank fence, a metre long before it is stretched.
      cemFence: shape(s => { const c = '#8c8371'; s.box(-.5, .5, .12, 1.32, -.015, .015, c, 0); s.box(-.5, .5, 1.02, 1.12, -.04, .04, '#7d7566', 0); s.box(-.5, .5, .3, .4, -.04, .04, '#7d7566', 0); s.box(-.53, -.47, -.5, 1.42, -.07, .07, '#746c5e', 0); }),
    };
  },
  paint(g, path, line) {
    const box = ([a, b, c, d]) => [P(a, c), P(b, c), P(b, d), P(a, d)];
    g.fillStyle = 'rgba(110,128,72,.94)'; path(box(TRACT), true); g.fill(); g.fillStyle = 'rgba(118,126,74,.94)'; path(box([0, OLD, 0, 148]), true); g.fill(); path(box(PRES), true); g.fill();
    line([P(-8, -4), P(430, -4)], '#a8926c', 5); // Woodstock Lane, which the 1873 survey draws along the north side
    for (const l of DRIVES) line(l.map(q => P(...q)), '#b8a682', 3.4); line(Array.from({length: 25}, (_, i) => P(CIRCLE[0] + Math.cos(i / 24 * 6.2832) * CIRCLE[2], CIRCLE[1] + Math.sin(i / 24 * 6.2832) * CIRCLE[2])), '#b8a682', 3.4);
    for (const l of PATHS) line(l.map(q => P(...q)), '#a79a78', 1.5);
  },
  build(kit) {
    const {put, hash, shade, clearOf, tree, fence, H} = kit, east = Math.atan2(-U[0], U[1]), trees = [];
    Object.assign(window.CEM, {n: {stones: 0, boards: 0, trees: 0}, at: []});
    const OLDC = ['#9a8468', '#8f8a7c', '#a6a294', '#7c7b76', '#b3ad9c', '#8c7b63'], NEWC = ['#dedbd0', '#d4d1c6', '#cbc7ba', '#bab6a8', '#a6a294'];
    const plant = (u, v, h, i) => { const [x, z] = P(u, v); if (onWay(u, v) || clearOf(x, z)[0] !== x) return; trees.push([u, v]); tree(x, z, h, 7000 + i, true); window.CEM.n.trees++; };
    const stone = (set, u, v, w, h, d, col, i, turn = 0, tip = 0) => { const [x, z] = P(u, v); if (clearOf(x, z)[0] !== x) return; put(set, 1500, x, z, east + turn, w, h, d, shade(col, i, .2), tip); window.CEM.n.stones++; window.CEM.at.push([x, z]); };
    const free = (u, v, r = 1.8) => !onWay(u, v) && !(Math.abs(u - RUIN[0]) < 3.2 && Math.abs(v - RUIN[1]) < 10.5) && !trees.some(t => Math.hypot(t[0] - u, t[1] - v) < r);
    // Old trees in the churchyards, younger ones along the drives of the new cemetery.
    [[12, 14, 15], [44, 22, 13], [58, 52, 16], [18, 58, 14], [50, 88, 15], [10, 96, 13], [22, 136, 16], [56, 128, 14], [62, 10, 12], [30, 40, 12]].forEach(([u, v, h], i) => plant(u, v, h, i));
    let n = 40; for (const l of DRIVES) for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], L = Math.hypot(c - a, d - b), k = Math.floor(L / 21); for (let j = 0; j <= k; j++) for (const s of [-1, 1]) { n++; if (hash(n) < .3) continue; const t = (j + .3 + hash(n + .4) * .4) / (k + 1), u = a + (c - a) * t - (d - b) / L * s * 5.6, v = b + (d - b) * t + (c - a) / L * s * 5.6; if (u > OLD + 2 && inBox(u, v, TRACT, -4)) plant(u, v, 6 + hash(n + .7) * 3.5, n); } }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; plant(CIRCLE[0] + Math.cos(a) * (CIRCLE[2] - 6), CIRCLE[1] + Math.sin(a) * (CIRCLE[2] - 6), 6.5 + hash(i + 300) * 2, 300 + i); }
    plant(CIRCLE[0], CIRCLE[1], 9, 330); [[52, -116, 13], [70, -144, 14], [42, -148, 12]].forEach(([u, v, h], i) => plant(u, v, h, 340 + i));
    // The churchyards: rows running north and south, the stones facing east, older and more broken up toward the Reformed corner.
    const yard = ([u0, u1, v0, v1], fill, age, id) => { for (let u = u0 + 2 + hash(id) * 1.5, r = 0; u < u1 - 1; u += 3 + hash(id + r * 7.3) * .9, r++) for (let v = v0 + 1.5 + hash(id + r) * 2, k = 0; v < v1 - 1; v += 1.15 + hash(id + r * 31 + k * 1.7) * 1.5, k++) {
      const i = id + r * 131 + k * 17, q = hash(i + .1), a = u + (hash(i + .2) - .5) * 1.1, b = v + (hash(i + .3) - .5) * .3; if (hash(i) > fill || !free(a, b)) continue;
      const col = OLDC[Math.floor(hash(i + .4) * (q < age ? 4 : 6))], turn = (hash(i + .5) - .5) * .5, tip = (hash(i + .6) - .5) * (hash(i + .65) < .35 ? .34 : .08), w = .42 + hash(i + .7) * .22, h = .5 + hash(i + .8) * .5;
      if (q > .972) stone('cemTable', a, b, 1, 1, 1, '#a39f90', i, turn * .3); else if (q > .95) stone('cemBox', a, b, 1, .9 + hash(i) * .2, 1, '#a39f90', i, turn * .3);
      else if (q < age * .45) stone(hash(i + .9) < .4 ? 'cemGL' : 'cemG', a, b, w, h * .92, 1 + hash(i + .95) * .5, col, i, turn, tip); else if (q < age * .62) stone('cemQ', a, b, w * .9, h * .7, 1.2, col, i, turn, tip);
      else if (q < age + .25) stone(hash(i + .9) < .3 ? 'cemRL' : 'cemR', a, b, w, h + .1, 1, col, i, turn, tip); else stone('cemS', a, b, w + .08, h + .25, 1, hash(i) < .5 ? NEWC[3] : col, i, turn * .5, tip * .5); } };
    yard([5, OLD - 3, 3, 71], .36, .62, 1000); yard([5, OLD - 3, 76, 146], .47, .45, 5000); yard(PRES, .3, .5, 9000);
    // Mount Hebron: family lots between the drives, with marble tablets, a few obelisks and tombs brought from the old churchyards. Thinner toward the east end, which was bought in 1848.
    for (let u = OLD + 7, c = 0; u < TRACT[1] - 6; u += 7.5, c++) for (let v = 6, r = 0; v < 156; v += 6.6, r++) { const i = 20000 + c * 211 + r * 13, full = u < 196 ? .62 : inBox(u, v, SOLD, 6) ? 0 : .2; if (hash(i) > full) continue;
      const m = 1 + Math.floor(hash(i + .1) ** 1.6 * 4.5), big = hash(i + .2); if (big > .9 && free(u + 2.6, v + 2.8, 2.6)) stone('cemObel', u + 2.6, v + 2.8, 1, .7 + hash(i + .3) * .6, 1, NEWC[Math.floor(hash(i + .35) * 3)], i);
      for (let k = 0; k < m; k++) { const j = i + k * .013, a = u + .6 + (hash(j + .4) - .5) * .5, b = v + .8 + k * 1.15, q = hash(j + .5); if (!free(a, b)) continue; const w = .46 + hash(j + .6) * .16, h = .8 + hash(j + .7) * .5, col = NEWC[Math.floor(hash(j + .8) ** 1.5 * 5)], turn = (hash(j + .9) - .5) * .14;
        if (q > .97) stone('cemBox', a + .5, b, 1, 1, 1, NEWC[3], j, turn); else if (q > .955) stone('cemTable', a + .5, b, 1, 1, 1, OLDC[2], j, turn); else stone(q < .4 ? 'cemR' : q < .68 ? 'cemS' : q < .86 ? 'cemP' : q < .93 ? 'cemRL' : 'cemQ', a, b, w, q >= .93 ? h * .6 : h, 1, col, j, turn, (hash(j + .95) - .5) * .06); } }
    // Soldiers' headboards: each stage of the list above adds the next ones along the rows.
    const rows = (k, [u0, , v0, v1], per) => { let was = 0; STAGES.forEach((s, st) => { for (let i = was; i < s[k]; i++) { const r = Math.floor(i / per), j = i % per, u = u0 + r * 2.75 + (hash(i + k * 977 + .1) - .5) * .25, v = (k === 2 ? v1 - 1 - j * 1.22 : v0 + j * 1.22) + (hash(i + k * 977 + .2) - .5) * .2, [x, z] = P(u, v);
      put(BOARDS[st], 1500, x, z, east + (hash(i + k * 977 + .3) - .5) * .16, 1, .85 + hash(i + k * 977 + .4) * .3, 1, shade(hash(i + .5) < .3 ? '#d6d0bd' : '#b7a684', i, .2), (hash(i + .6) - .5) * .12); window.CEM.n.boards++; } was = s[k]; }); };
    rows(1, SOLD, 16); rows(2, ARMY, 30);
    // The plank fence of the war years around Mount Hebron and the churchyards, with the gate open at the end of Boscawen Street.
    const ring = [[4.5, 160], [4.5, 2], [296, 2], [296, 172.5], [4.5, 172.5], [4.5, 171]].map(q => P(...q)); fence(ring, 'cemFence', 2);
  },
});

// The headboards of each stage show from its date on, and only from near enough to be seen.
(window.LAND_PARTS ||= []).push(({era, cam, wake}) => { const mid = P(190, 20), was = []; return {tick(dt, now, st) { if (!era?.sets[BOARDS[0]]) return;
  const near = Math.hypot(cam.position.x - mid[0], cam.position.z - mid[1], cam.position.y) < 2200; STAGES.forEach((s, i) => { const v = near && st.date >= s[0]; if (v === was[i]) return; was[i] = v; for (const o of era.sets[BOARDS[i]]?.list || []) o.m.visible = v; wake(); }); }}; });
})();
