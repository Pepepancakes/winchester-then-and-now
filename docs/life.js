// ---- slow motion: the battle at 20 times, 5 times and exactly life speed ----
// The ordinary seven speeds run a step in some seconds and draw loading, gunnery and falling on a clock of their own (the step clock: 4 to 14 seconds a step).
// The slow-motion speeds are set against life instead, and there everything goes by one clock, life seconds since the step began: t = k * plan.life.
// Loading, the guns, the flight of shot, the falls and the marching all count on it, so at life speed one second of battle is one second on the wall.
// This file holds what app.js (the player), land.js (the 3D view) and the tests must agree on: the beats of that clock, who is firing when, and the moments worth going to.
// Nothing here is a record of a single shot: which company fired in which second is drawn by lot from fixed seeds.
window.Life = (() => {
  const hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, HT = Float32Array.from({length: 2400}, (_, i) => hash(i)); // the same table as in land.js
  const seedOf = id => { let s = 0; for (let i = 0; i < id.length; i++) s = (s * 31 + id.charCodeAt(i)) % 997; return s; };
  // RELOAD: seconds between one man's shots, 2.5 aimed rounds a minute. A gun: 26 to 34 seconds between rounds, about two aimed rounds a minute.
  // The 12-pounder's shot leaves at 440 metres a second and is slowed by the air: 1,000 m in 2.8 seconds.
  const RELOAD = 24, GUN0 = 26, GUN1 = 8, V0 = 440, DRAG = .0004;
  const flight = d => (Math.exp(DRAG * d) - 1) / (DRAG * V0), flown = t => Math.log(1 + DRAG * V0 * t) / DRAG;
  // The drawing clock of step i: different steps start their beats at different places.
  const T0 = (i, t) => i * 1009 + t;
  // A line that has halted to fire before it charges fires together on the word: 8 seconds after it halts and again a round later, then it goes in.
  const WORD = 8;
  // A line is drawn as companies of 40 files; every company loads and fires on its own count. The files of a line this long, and the companies.
  const files = (len, cav) => Math.min(Math.floor(len / (cav ? 1.5 : .78) / 2) * 2 + 1, cav ? 220 : 700);
  const count = (seed, c) => HT[c * 7 + 11], manner = (seed, c) => HT[c * 7 + 13 + seed % 50];
  // The moments between t1 and t2 (life seconds in step i) at which company c of a unit fires: the middle of its volley.
  function volleys(i, seed, c, rf, t1, t2) { const T = RELOAD / rf, h = count(seed, c) + (manner(seed, c) < .3 ? .015 : manner(seed, c) < .6 ? .22 : .25), o = []; for (let n = Math.ceil(T0(i, t1) / T + h); (n - h) * T <= T0(i, t2); n++) o.push((n - h) * T - T0(i, 0)); return o; }
  // The rounds gun g of a battery fires between t1 and t2: [moment, number of the shot].
  function rounds(i, seed, g, t1, t2) { const P = GUN0 + GUN1 * HT[g * 3 + seed], h = HT[g * 3 + seed + 1], o = []; for (let k = Math.ceil(T0(i, t1) / P + h); (k - h) * P <= T0(i, t2); k++) o.push([(k - h) * P - T0(i, 0), k]); return o; }

  // ---- who is firing when ----
  // The units and the firing rule at t seconds of life into step i.
  function moment(b, i, t) {
    const M = window.Moves, pl = M.plan(b, i), st = {...M.rest(b, i), ...(t < pl.life ? M.at(pl, t / pl.life, true) : pl.end)}, now = {}; for (const id in st) if (id in b.at[i]) now[id] = st[id].p; else delete st[id];
    const list = window.Fire.from(now, st, b.units); return {t, st, sol: window.Fire.solve(list), list};
  }
  // The step looked at in 96 moments. Kept with the plan; worked out the first time slow motion is wanted in the step.
  const SLOTS = 96;
  function scan(b, i) {
    const M = window.Moves, pl = M.plan(b, i), g = window.Fire.gen; if (pl._scan?.g === g) return pl._scan;
    const m = []; for (let q = 0; q < SLOTS; q++) m.push(moment(b, i, (q + .5) / SLOTS * pl.life)); return pl._scan = {g, m, dt: pl.life / SLOTS, end: moment(b, i, pl.life)};
  }
  // ---- the moments worth going to ----
  // [{t: life seconds, kind: charge, rush (a line going in at the double-quick with nobody before it), volley, cannonade or march, id, tg: at whom, c: company or gun, k: number of the shot, score}] in order of time.
  function events(b, i) {
    const M = window.Moves, pl = M.plan(b, i), S = scan(b, i); if (S.ev) return S.ev; const all = [], life = pl.life, U = b.units, busy = S.m.map(q => Object.values(q.sol).filter(r => r.fire).length / 12);
    const real = (id, tg, t) => { const r = moment(b, i, t).sol[id]; return r.fire && (r.tg === tg || r.on.includes(tg)); }; // still firing, and at him, at that very second
    const put = e => { if (e.t > 1 && e.t < life - 1) all.push(e); }, at = t => busy[Math.min(SLOTS - 1, Math.max(0, Math.floor(t / S.dt)))];
    for (const id in pl.tracks) for (const L of pl.tracks[id]) { const c = L.sch.b.at(-1); if (!c?.chg) continue; const u0 = L.u0 * life, th = u0 + (L.sch.halt ?? c.t0), go = u0 + c.t0; let e = {t: go, kind: 'charge', id, tg: null, c: 0, score: 5 + at(go), go};
      if (U[id][2] !== 1 && L.sch.halt != null) { const r = moment(b, i, th + WORD).sol[id]; if (r.fire) e = {...e, t: th + WORD, tg: r.tg, volley: true, score: 7 + at(go)}; else e = {...e, kind: 'rush', score: 1.4}; } put(e); }
    for (const id in U) { const guns = U[id][2] === 2, sd = seedOf(id); if (guns && !U[id][3]) continue; let last = -1e9; S.m.forEach((q, m) => { const r = q.sol[id]; if (!r || !r.fire || q.t - last < (guns ? 900 : 420)) return; const on = S.m[m - 1]?.sol[id]?.fire, a = q.t, z = q.t + 40, p = q.st[id].p;
      if (guns) { const s = rounds(i, sd, 0, a, z)[0]; if (s && real(id, r.tg, s[0])) { put({t: s[0], kind: 'cannonade', id, tg: r.tg, c: 0, k: s[1], score: 1 + (on ? 0 : .6) + at(a) * .5}); last = q.t; } return; }
      const cav = U[id][2] === 1, nC = Math.max(1, Math.ceil(files(p[3], cav) / 40)); let best = null; for (let c = 0; c < nC; c++) { const t = volleys(i, sd, c, cav ? .4 : 1, a, a + (cav ? 70 : 30))[0]; if (t != null && (!best || manner(sd, c) < .3 && best.w >= .3)) best = {t, c, w: manner(sd, c)}; }
      if (best && real(id, r.tg, best.t)) { const back = q.sol[r.tg]?.fire && q.sol[r.tg].tg === id; put({t: best.t, kind: 'volley', id, tg: r.tg, c: best.c, score: 2 + (back ? 1 : 0) + (cav ? -.4 : 0) + (r.d < 200 ? .6 : 0) + (on ? 0 : .3) + at(a)}); last = q.t; } }); }
    // of moments close together the more telling one is kept
    all.sort((x, y) => y.score - x.score); const ev = []; for (const e of all) if (!ev.some(o => Math.abs(o.t - e.t) < (o.volley ? 75 : 40))) ev.push(e);
    if (!ev.length) for (const id in pl.tracks) for (const L of pl.tracks[id]) { const q = L.sch.b[0]; if (q && L.Ct > 20) ev.push({t: Math.max(2, L.u0 * life + q.t0 + 1), kind: 'march', id, tg: null, score: L.Ct / 1e4}); }
    return S.ev = ev.sort((x, y) => x.t - y.t);
  }
  const main = (b, i) => events(b, i).reduce((m, e) => !m || e.score > m.score ? e : m, null);
  // The hour to the second.
  const say = h => { const q = Math.floor(h * 3600 + 1e-6), m = Math.floor(q / 60) % 60, H = Math.floor(q / 3600) % 24; return `${H % 12 || 12}:${String(m).padStart(2, '0')}:${String(q % 60).padStart(2, '0')} ${H < 12 ? 'a.m.' : 'p.m.'}`; };
  return {say, HT, RELOAD, GUN0, GUN1, WORD, V0, DRAG, flight, flown, T0, seedOf, files, count, manner, volleys, rounds, moment, scan, events, main};
})();
