// What single men and loose things do in the 3D battles, beyond keeping their place in the line: they flinch and duck, close up, are thrown off their feet and get up, skirmish in pairs, fight hand to hand;
// officers, sergeants and stretcher-bearers go about behind the line; hats and muskets lie where they fell; smoke drifts on a light breeze. land.js asks this file while it draws a unit.
// Everything here is worked out afresh from the battle clock, the units' states and a number of each man's own (HT), never from the frame before, so the same moment of a battle always looks the same.
// None of it is on record for any one man. That men did such things is in many accounts; who, where and when is drawn by lot. The breeze is ours too: no source gives the wind on these days.
window.Acts = K => {
  const {T, HT, hash, RAD, clamp, mix, sm01, short, Y, H, X, Z, dot, place1, EX, plain, cam, REC, UPV, clear, units} = K, TAU = 2 * Math.PI, G = 9.8;
  const q1 = new T.Quaternion(), q2 = new T.Quaternion(), e1 = new T.Euler(), bump = (a, b, c, d, x) => sm01(a, b, x) * (1 - sm01(c, d, x)), wrap = v => v - Math.floor(v);

  // ---- the breeze ----
  // Metres a second, east and south. A light air, about what stirs a flag. Ours, one for each battle and steady all through it.
  const AIR = {w1: [1.0, .55], k1: [1.15, .3], w2: [.75, .8], k2: [.95, -.6], rf: [.7, .9], w3: [1.1, .5]}, wind = [1, .5, 1.1];
  function breeze(id) { const a = AIR[id] || AIR.w3; wind[0] = a[0]; wind[1] = a[1]; wind[2] = Math.hypot(a[0], a[1]); return wind; }
  // How long smoke hangs at a place: longer in a hollow and among trees. 1 on open ground, up to about 1.7.
  const hangs = new Map();
  function still(x, z) { const k = Math.round(x / 15) * 100003 + Math.round(z / 15); let v = hangs.get(k); if (v == null) { let m = 0; for (let a = 0; a < 6; a++) m += H(x + 70 * Math.cos(a * TAU / 6), z + 70 * Math.sin(a * TAU / 6)) / 6; v = 1 + .4 * clamp((m - H(x, z)) / 3, 0, 1) + .35 * (K.terr ? K.terr.wood(x, z) : 0); if (hangs.size > 4000) hangs.clear(); hangs.set(k, v); } return v; }

  // ---- the battle a little while ago ----
  // Units and firing rule at t (seconds from the start of the step on the drawing clock; before it the step before). Worked out for every second or so that is asked for, and kept.
  function past(bt, t) {
    const pl = bt.plan, b = bt.b, i = bt.i, LX = K.LX, g = LX ? 1.5 : .5, M = window.Moves, key = LX ? '_pastL' : '_past'; if (!pl[key] || pl[key].g !== Fire.gen || pl[key].m.size > 900) pl[key] = {g: Fire.gen, m: new Map()};
    const n = Math.round(t / g), dur = K.dur; let r = pl[key].m.get(n); if (r) return r; const u = n * g;
    const st = {...M.rest(b, i), ...(u < 0 ? M.rest(b, i - 1) : u < dur ? M.at(pl, u / dur, !!LX) : pl.end)}, now = {}; for (const id in st) if (id in b.at[i]) now[id] = st[id].p; else delete st[id];
    r = {t: u, st, sol: Fire.solve(Fire.from(now, st, b.units))}; pl[key].m.set(n, r); return r;
  }
  const frontOf = (r, p) => { const a = p[2] * RAD, ax = Math.cos(a), az = -Math.sin(a); let fx = r.ax, fz = r.az; const l = Math.hypot(fx, fz) || 1; return {x: X(p[1]), z: Z(p[0]), ax, az, fx: fx / l, fz: fz / l, len: p[3]}; };

  // ---- smoke ----
  // Close by, every musket makes its own jet (land.js). What a company's volley leaves behind is this bank: it rolls out before the line, spreads, thins and goes off down the breeze, and is still there when the line has ceased or marched on.
  const LIFE = 30;
  // The halts in the last minute at which this unit waited for the word to fire before it charged: [halted at, went on at]. Its volleys go by the word, not by the companies' own count.
  const holds = []; function held(bt, id, tnow) { holds.length = 0; if (!K.LX) return holds; for (let a = 0; a <= 52; a += 4) { const m = past(bt, tnow - a), st = m.st[id]; if (st && st.hold && st.ts < 1e8 && m.sol[id]) { const th = m.t - st.ts; if (!holds.some(h => Math.abs(h[0] - th) < 3)) holds.push([th, th + st.ts + st.tn]); } } return holds; }
  function bank(bt, o, u, tnow, T0, s, cav, seed) {
    const near = s < 1.5, rf = cav ? .4 : 1, P = K.RL / rf, len0 = o.p[3], dC = u.dist ?? 0; if (dC > 1500) return; const ws = near ? 1 : 1 + .4 * (s - 1);
    const lo = K.gq || 0, way = {i: bt.i, legs: bt.plan.tracks[o.id], dur: K.dur, lull: bt.b.ph[bt.i].lull, slow: !!K.LX}; held(bt, o.id, tnow); const CL = clashes(bt); const nC = Math.max(1, Math.ceil(Life.files(len0, cav) / 40)), step = near ? 1 : Math.max(1, Math.round(nC / (dC > 700 ? 5 : 9)));
    for (let c = 0; c < nC; c += step) { const cm = HT[c * 7 + 13 + seed % 50], h = HT[c * 7 + 11] + (cm < .3 ? .015 : cm < .6 ? .22 : .25), v = T0 / P + h, n0 = Math.floor(v);
      for (let n = n0, hq = 0; ; ) { let age; if (hq < holds.length * 3) { const H_ = holds[hq / 3 | 0], tv = H_[0] + Life.WORD + hq % 3 * P; hq++; if (tv > H_[1] || tv > tnow) continue; age = tnow - tv; if (age > LIFE * 1.7) continue; } else { age = (v - n) * P; n--; if (Life.quiet(way, seed, c, n + 1, rf)) { if (age >= LIFE * 1.7) break; continue; } if (age >= LIFE * 1.7) break; const w = tnow - age; if (holds.some(h => w > h[0] - 1 && w < h[1] + 1)) continue; }
        const nn = Math.round((T0 - age) / P * 8), m = past(bt, tnow - age), r = m.sol[o.id], st = m.st[o.id]; if (!r || !r.fire || !st) continue;
        const f = frontOf(r, st.p), per = Life.files(f.len, cav), w = (Math.min(per - 1, c * 40 + 20) / Math.max(1, per - 1) - .5) * f.len, half = Math.min(f.len / 2, 16 * step), dumb = CL.length && facing(CL, o.id, w, tnow - age), sq = f.az * f.fx - f.ax * f.fz < 0 ? -1 : 1, nx = f.az * sq * -1, nz = f.ax * sq, side = nx * f.fx + nz * f.fz < 0 ? -1 : 1, hs = hash(nn * 3.17 + c * 7.3 + seed), thick = (.35 + .65 * hs) * (cm < .3 ? 1.15 : cm < .6 ? .95 : .75), q = near ? [5, 4, 3][lo] : [3, 3, 2][lo], fat = near ? [1, 1.1, 1.3][lo] : 1;
        /* a stretch of the line that a building hides from its target fires no volley (site/fire.js) and leaves no bank */ if (!dumb && (!r.open || Fire.opens(r, w / f.len + .5))) for (let k = 0; k < q; k++) { const h1 = hash(nn * 5.1 + c * 3.7 + k * 1.93 + seed), h2 = hash(nn * 2.3 + c * 9.1 + k * 4.7 + seed), x0 = f.x + f.ax * (w + ((k + h1) / q - .5) * 2 * half), z0 = f.z + f.az * (w + ((k + h1) / q - .5) * 2 * half), hang = still(x0, z0), L = LIFE * (.65 + .45 * h2) * hang * (near ? 1 : .8), a = age - (cm < .3 ? .1 : 3 * h1); if (a < 0 || a > L) continue;
          const g = a / L, go = (3.2 + 2.4 * h2) * (1 - Math.exp(-a * .8)) * ws, dr = a * ws / hang ** 1.5 * (.75 + .5 * h1), x = x0 + nx * side * go + wind[0] * dr, z = z0 + nz * side * go + wind[1] * dr, d = Math.hypot(x - cam.position.x, z - cam.position.z);
          dot(x, Y(x, z) + s * (1.25 + .5 * h1 + (2.2 * g + .9 * h2 * g) / hang), z, s * (2.6 + 7.4 * g ** .6) * fat, thick * (near ? .34 : .45) * Math.min(1, a * .9) * (1 - g) ** 1.25 * clamp((d - 2.5) / 9, 0, 1), 0, h2); } } }
  }
  // The same for a gun: what hangs about after its last shot or two. since: seconds since its last, P: its beat.
  function gunBank(bt, id, tnow, x, z, fx, fz, s, since, P, seed, can) {
    for (let k = 0; k < 2; k++) { const age = since + k * P; if (age > 46) break; if (!can && !past(bt, tnow - age).sol[id]?.fire || k && !past(bt, tnow - age).sol[id]?.fire) continue;
      for (let j = 0; j < 5 - (K.gq || 0); j++) { const h1 = hash(seed + j * 3.3 - k * 7.7), hang = still(x, z), L = (24 + 14 * h1) * hang; if (age > L) continue; const g = age / L, go = s * (2 + j * 1.5) * (1 - Math.exp(-age * 1.2)) + s * 1.5, px = x + fx * go + wind[0] * age / hang ** 1.5 * (s < 1.5 ? 1 : 1 + .4 * (s - 1)), pz = z + fz * go + wind[1] * age / hang ** 1.5 * (s < 1.5 ? 1 : 1 + .4 * (s - 1)), d = Math.hypot(px - cam.position.x, pz - cam.position.z);
        dot(px, Y(px, pz) + s * (1.3 + h1 * .6 + 2.6 * g), pz, s * (3 + 8 * g ** .6), .6 * Math.min(1, age * 1.5) * (1 - g) ** 1.2 * clamp((d - 2.5) / 9, 0, 1), 0, h1); } }
  }

  // ---- earth thrown up ----
  // Clods go up and come down as thrown things do, each on its own path, and lie a moment where they land; the dust they shake out drifts off.
  function earth(x, z, s, t, big, seed, dx = 0, dz = 0) {
    if (t < 0 || t > 3.4) return; const y0 = Y(x, z), n = s < 1.6 ? 16 - 5 * (K.gq || 0) : 5, d = Math.hypot(x - cam.position.x, z - cam.position.z); if (d > 1400) return;
    for (let q = 0; q < n; q++) { const h1 = hash(seed + q * 3.31), h2 = hash(seed * 1.7 + q * 5.9), an = h1 * TAU, vy = (2.6 + 5.4 * h2) * Math.sqrt(big), vh = (.5 + 2.3 * hash(seed + q * 9.7)) * Math.sqrt(big), tl = 2 * vy / G, a = Math.min(t, tl), px = x + (Math.cos(an) * vh + dx * 2.2) * a * s, pz = z + (Math.sin(an) * vh + dz * 2.2) * a * s, up = (vy * a - G / 2 * a * a) * s; dot(px, t < tl ? y0 + up + .05 * s : Y(px, pz) + .04 * s, pz, s * (.1 + .16 * h2), t < tl ? .86 : .86 * clamp((3.4 - t) / 1.2, 0, 1), 2); }
    if (t < 1.6) for (let q = 0; q < 4; q++) { const k = t / 1.6, vy = (2.5 + q * 1.5) * Math.sqrt(big), a = Math.min(t, vy / G * 1.5); dot(x + (q - 1.5) * .35 * s + (dx * 1.6 + wind[0]) * t * s, y0 + (vy * a - G / 2 * a * a * .8) * s + .4 * s, z + (dz * 1.6 + wind[1]) * t * s, s * (.9 + 2.6 * k) * Math.sqrt(big), .72 * (1 - k), 1); }
  }

  // ---- a line under fire ----
  // What is coming in on this unit now: for each company of each line that fires at it [place along this line, half width, seconds since it struck, how heavy]. The same volleys that make the smoke and fell the men.
  const IN = []; let nIn = 0;
  function incoming(o, list, T0) {
    nIn = 0; const a = o.p[2] * RAD, ax = Math.cos(a), az = -Math.sin(a), len = o.p[3];
    for (const e of list) { if (e.guns || e.side === o.side || !e.r || !(e.r.fire || e.r.sk) || !e.r.on.includes(o.id)) continue; const sd = Life.seedOf(e.id), rf = e.cav ? .4 : 1, P = K.RL / rf, ea = e.p[2] * RAD, bx = Math.cos(ea), bz = -Math.sin(ea), per = Life.files(e.p[3], e.cav), nC = Math.max(1, Math.ceil(per / 40)), st = K.st(e.id), word = K.LX && st && st.hold && st.ts < 1e8 ? st.ts - Life.WORD : null;
      for (let c = 0; c < nC; c++) { const cm = HT[c * 7 + 13 + sd % 50], v = word != null ? word / P : T0 / P + HT[c * 7 + 11] + (cm < .3 ? .015 : cm < .6 ? 0 : .0), w = (Math.min(per - 1, c * 40 + 20) / Math.max(1, per - 1) - .5) * e.p[3], x = e.x + bx * w - o.x, z = e.z + bz * w - o.z, along = clamp(x * ax + z * az, -len / 2, len / 2), d = Math.hypot(x - ax * along, z - az * along), age = v < 0 ? 99 : wrap(v) * P - d / 400, loose = e.r.sk || cm >= .6 && word == null;
        if (loose) { // every man at his own pace: a ball now here, now there
          const b = 1.7 + HT[c + 40], q = T0 / b + HT[c + 90], n = Math.floor(q); put_(along + (hash(n * 3.3 + c + sd) - .5) * 34, 3.4, (q - n) * b, e.r.sk ? .45 : .6, n + c * 17, d); }
        else if (age < 5) put_(along, word != null || cm < .3 ? 17 : 14, age, word != null || cm < .3 ? 1 : .75, Math.floor(v) + c * 17, d); } }
    return nIn;
  }
  function put_(u, hw, age, k, n, d) { const o = IN[nIn] ||= [0, 0, 0, 0, 0, 0]; nIn++; o[0] = u; o[1] = hw; o[2] = age; o[3] = k * clamp(1.25 - d / 500, .35, 1); o[4] = n; o[5] = d; }
  // Balls that fall short kick up dust before the line, a few pass over and strike behind it.
  function shorts(o, u, fx, fz, ax, az, s) { if (s > 1.5 || K.wet) return; for (let c = 0; c < nIn; c++) { const v = IN[c]; if (v[2] < 0 || v[2] > 1.3) continue; const n = v[1] > 5 ? 9 : 1; for (let q = 0; q < n; q++) { const h1 = hash(v[4] * 1.3 + q * 7.1 + u.seed), h2 = hash(v[4] * 2.9 + q * 3.7 + u.seed), a = v[2] - h1 * .3; if (a < 0 || a > 1) continue; const w = v[0] + (h2 - .5) * 2 * v[1], f = hash(q * 9.1 + v[4]) < .8 ? 1.2 + 15 * h1 * h1 : -4 - 9 * h1, x = o.x + ax * w + fx * f, z = o.z + az * w + fz * f; if (Math.hypot(x - cam.position.x, z - cam.position.z) > 160) continue; const y = Y(x, z);
    dot(x + wind[0] * a, y + .12 + Math.min(.75, 2.4 * a - 2.2 * a * a), z + wind[1] * a, .28 + 1.25 * a, .72 * (1 - a), 4); if (a < .5) for (let g = 0; g < 2; g++) dot(x + (g ? .25 : -.2) * a * 3 + fx * -.5 * a, y + 2.6 * a - 4.9 * a * a + .03, z + (h1 - .5) * a * 2, .06, .8, 2); } } }

  // What each man of the unit does about it. unit() is asked once for each unit, react() for each man; react() sets EX and answers in OUT.
  const OUT = {x: 0, z: 0, pose: -1, ph: 0, how: 1, yaw: null, down: false, walk: 0}, NB = new Int16Array(1500), NA = new Float32Array(1500); let FF = null, strain = 0, calmMen = true, hasN = false, cur = null;
  let shC = -1, shI = -1, shT = 0; // the man of this squad who hangs back, asked once for each squad
  function unit(o, u, F, per, tnow, going, s, T0 = 0, hot = false, fx = 0, fz = 0) {
    shC = -1; cur = {o, u, per, going, s, T0, hot, fx, fz}; FF = F; strain = 0; hasN = false; let down = 0; if (F) { NB.fill(-1, 0, per * 2); for (let q = 0; q < F.length; q += REC) { const age = tnow - F[q]; if (age < 0) continue; down++; if (age > 4.6 || F[q + 4] > 1.5) continue; hasN = true; const f = Math.round(F[q + 3] * (per - 1)), r = F[q + 4]; for (let g = -3; g <= 3; g++) for (let rr = 0; rr < 2; rr++) if (f + g >= 0 && f + g < per && (g || rr !== r)) { NB[f + g + rr * per] = q; NA[f + g + rr * per] = age; } } strain = clamp(.25 + (nIn ? .2 : 0) + down / Math.max(8, F.length / REC) * .7, 0, 1); }
    calmMen = !nIn && !hasN && !K.nh;
  }
  function react(i, r, j, w, px, pz, yw, tall, pose, moving) {
    const far2 = (px - cam.position.x) ** 2 + (pz - cam.position.z) ** 2 > 22500, back_ = r && !moving && cur.hot && cur.s < 1.5 && !far2; if (!back_ && (calmMen || far2 && !K.nh)) return false;
    OUT.pose = -1; OUT.x = OUT.z = OUT.walk = 0; OUT.yaw = null; OUT.down = false; if (back_) { const c = i / SQ | 0; if (c !== shC) { const sd = cur.u.seed * 1.3 + c * 11.7, v = cur.T0 / RND + hash(sd), n = Math.floor(v); shC = c; shT = (v - n) * RND; shI = hash(sd + n * 3.9) < .5 ? shirker(c, n, cur.per, cur.u.seed) : -1; } if (shI === i) { const t = shT, L = lags(t, true); if (L > .004) { OUT.x = -cur.fx * L; OUT.z = -cur.fz * L; EX.on = true; EX.lean = .12; if (t < 4.6 || t > 9.1 && t < 11.5) { EX.to = 'marchL'; EX.w = -1; EX.tp = wrap(-L / 1.42); } return true; } } } if (calmMen) return false; if (far2 && !K.nh) return false; const h1 = HT[j], h2 = HT[j + 51], h3 = HT[j + 57], h4 = HT[j + 63]; let duck = 0, lean = 0, yaw = 0, hit = false;
    // a volley comes in: a start that runs through the men it passes, each a little after the other
    if (!far2) for (let c = 0; c < nIn; c++) { const v = IN[c]; if (w - v[0] > v[1] || v[0] - w > v[1] || v[2] < 0) continue; const a = v[2] - .04 - .34 * h2 - (v[1] === 14 ? (i % 40) * .011 : 0); if (a < 0 || a > 3) continue; const k = v[3] * (.4 + .6 * strain) * (h4 < .2 ? .25 : .6 + .55 * h3) * sm01(0, .1, a) * (1 - sm01(.25 + .5 * h2, .9 + 1.6 * h3 * (.5 + strain), a)); duck = Math.max(duck, .62 * k); lean = Math.max(lean, .3 * k); yaw += (h3 - .5) * 1.1 * k; hit = true; }
    // shells
    const MN = K.MINE, B = K.HITS, reach2 = (far2 ? 9 : 62) ** 2 * Math.max(1, cur.s) ** 2; for (let h = 0, nh = K.nh; h < nh; h++) { const b = MN[h] * 5, t = B[b + 2], kind = B[b + 4]; if (!moving && (B[b] - px) ** 2 + (B[b + 1] - pz) ** 2 > reach2) continue; const gone_ = moving && K.steady ? K.pace * t : 0, bx = B[b] - px + K.hx * gone_, bz = B[b + 1] - pz + K.hz * gone_, d = Math.hypot(bx, bz) / Math.max(1, cur.s); if (d > (far2 ? 8 : 60)) continue;
      // thrown off his feet, a few seconds on his back, up again, and back to his place, shaken
      if (d < (kind >= 2 ? 4.8 : 1.1) && kind && kind < 4 && h1 < 1.12 - d / (kind >= 2 ? 5.5 : 1.4) && t < 13 && (!moving || K.steady)) { const lie = 1.1 + (h3 < .15 ? 4 : 2.4) * h3, a = t - .03 - d * .012, up = lie + 2.3, back = up + 1.36 / 1.05; if (a > 0 && a < back) { const yb = Math.atan2(-bx, -bz), sx = Math.sin(yb), sz = Math.cos(yb); OUT.down = true; OUT.yaw = yb;
          if (a < lie) { OUT.pose = 52; OUT.ph = Math.min(1, a / 1.05); } else if (a < up) { OUT.pose = 53; OUT.ph = (a - lie) / 2.3; } else { const g = 1.36 * tall - (a - up) * 1.05; OUT.pose = 57; OUT.x = sx * g; OUT.z = sz * g; OUT.ph = wrap(-g / (1.42 * tall)); }
          if (moving) { const lost = Math.min(a, up) * K.pace; OUT.walk = -lost; } return true; }
        if (a >= back) { if (moving) { OUT.walk = -up * K.pace * (1 - sm01(back, 13.4, a)); } const g = 1 - sm01(back, back + 3.5, a); duck = Math.max(duck, .5 * g); lean = Math.max(lean, .2 * g); hit = true; } }
      const a = t - .05 - .4 * h2 - d * .01; if (a < 0) continue;
      if (d < 17 && kind) { const near = 1 - d / 17, end = .7 + 2.6 * h3 * (.4 + near), k = Math.min(1, .35 + 1.1 * near) * sm01(0, .16, a) * (1 - sm01(end, end + .7 + .8 * h2, a)); duck = Math.max(duck, k); lean = Math.max(lean, .4 * k); hit = true; }
      if (d > 5 && h4 < .62) { const k = sm01(.25, .6, a) * (1 - sm01(1.3 + 1.4 * h3, 2 + 1.8 * h3, a)); if (k > 0) { yaw = mix(yaw, clamp(short(Math.atan2(-bx, -bz) - yw), -1.15, 1.15), k); hit = true; } } }
    // a man goes down beside him: he looks, and gives him room to fall
    const n = i + r * cur.per; if (hasN && !far2 && NB[n] >= 0) { const q = NB[n], a = NA[n] - .12 - .5 * h2, fx = FF[q + 1] - px, fz = FF[q + 2] - pz, d = Math.hypot(fx, fz); if (a > 0 && d < 5) { const k = sm01(0, .3, a) * (1 - sm01(1.4 + 1.3 * h3, 2.4 + 1.4 * h3, a)), near = clamp(1.7 - d, 0, 1); yaw = mix(yaw, clamp(short(Math.atan2(-fx, -fz) - yw), -1.2, 1.2), k * .95); lean = Math.max(lean, .16 * k); hit = true;
        if (near > 0 && !moving && d > .05) { const g = .5 * near * bump(0, .5, 2.3, 3.4, NA[n]); OUT.x -= fx / d * g; OUT.z -= fz / d * g; } } }
    if (!hit) return false; if (pose === 3 || pose === 15) { duck *= .4; } EX.on = true; EX.yaw = clamp(yaw, -1.25, 1.25); EX.lean = lean; if (!moving && pose !== 3 && pose !== 15 && duck > .01) { EX.to = 'crouch'; EX.w = -Math.min(1, duck); EX.lean = Math.max(lean, .3 * duck); } else if (moving) EX.lean = Math.max(lean, .55 * duck); return true;
  }

  // ---- hand to hand ----
  // Where two lines of foot stand within some 30 m of each other in slow motion, the last minute and a half before one of them gives way is fought at close quarters: from both front ranks a man in every other file or so runs out and meets his opposite half-way. Which man does what is drawn by lot.
  // One entry for each such meeting: {a: who holds, b: who gives way, t0, t1, the ground between them}.
  function clashes(bt) {
    const pl = bt.plan, b = bt.b, i = bt.i; if (!K.LX) return []; if (pl._clash?.g === Fire.gen) return pl._clash.l; const out = [], U = b.units, foot = id => !U[id][2], fights = id => U[id][2] !== 2, ids = Object.keys(b.at[i]), life = pl.life, N = Math.ceil(life / 9), ST = window.Moves, seen = {};
    const on = []; for (let q = 0; q <= N; q++) { const t = Math.min(life, q * 9), st = {...ST.rest(b, i), ...(t < life ? ST.at(pl, t / life, true) : pl.end)}; on.push([t, st]); }
    for (const a of ids) for (const e of ids) if (U[a][0] === 'u' && U[e][0] === 'c' && fights(a) && fights(e)) { let run = null; for (const [t, st] of on) { const A = st[a], E = st[e]; if (!A || !E) continue; const still_ = !A.moving && !E.moving && !A.rout && !E.rout && apart(A.p, E.p) < 31; if (still_) { run ||= {c0: t, st}; run.c1 = t; run.last = st; } else if (run) { end(run, a, e, st, t); run = null; } } }
    function end(run, a, e, st, t) { if (run.c1 - run.c0 < 15) return; const later = {...ST.rest(b, i), ...ST.at(pl, Math.min(1, (t + 200) / life), true)}, w = run.last, flees = (id, o) => { const p = w[id].p, q = later[id] ? later[id].p : p, r = w[o].p, dx = X(q[1]) - X(p[1]), dz = Z(q[0]) - Z(p[0]); return Math.hypot(dx, dz) < 6 ? 0 : later[id].rout ? 2 : apart(q, r) > apart(p, r) + 12 ? 1 : 0; }, fa = flees(a, e), fe = flees(e, a); if (fa === fe) return; const lose = fa > fe ? a : e, win = lose === a ? e : a; const t1 = run.c1 - 2, t0 = Math.max(run.c0 + 2, t1 - 88); if (t1 > life - 8) return; if (Math.abs(Math.cos((run.last[a].p[2] - run.last[e].p[2]) * RAD)) < .7) return; /* lines that only touch at a corner do not close */
      const line = p => { const an = p[2] * RAD; return {x: X(p[1]), z: Z(p[0]), ax: Math.cos(an), az: -Math.sin(an), len: p[3]}; }; out.push({a: win, b: lose, t0, t1, ca: !foot(win), cb: !foot(lose), A: line(run.last[win].p), B: line(run.last[lose].p), sd: out.length * 131 + i * 17}); }
    pl._clash = {g: Fire.gen, l: out}; return out;
  }
  function apart(p, q) { let m = 1e9; const x = X(p[1]), z = Z(p[0]), a = p[2] * RAD, u = X(q[1]), v = Z(q[0]), b = q[2] * RAD; for (let k = -4; k <= 4; k++) { const px = x + Math.cos(a) * p[3] * k / 8, pz = z - Math.sin(a) * p[3] * k / 8, w = clamp((px - u) * Math.cos(b) - (pz - v) * Math.sin(b), -q[3] / 2, q[3] / 2); m = Math.min(m, Math.hypot(px - u - Math.cos(b) * w, pz - v + Math.sin(b) * w)); } return m; }
  const D = {x: 0, z: 0, yaw: 0, pose: 0, ph: 0, walk: false};
  // Is the place w along unit id's line opposite the other line in one of these meetings, at t? The men there have ceased firing: their own comrades are in front of them.
  function facing(L, id, w, t) { for (const c of L) { const me = c.a === id ? 0 : c.b === id ? 1 : -1; if (me < 0 || t < c.t0 - 3 || t > c.t1) continue; const M = me ? c.B : c.A, O = me ? c.A : c.B, x = M.x + M.ax * w, z = M.z + M.az * w, u = (x - O.x) * O.ax + (z - O.z) * O.az; if (Math.abs(u) < O.len / 2 + 4 && Math.hypot(x - O.x - O.ax * u, z - O.z - O.az * u) < 42) return true; } return false; }
  // File i (front rank) of unit id at t seconds: is he out in the fight, and doing what? px, pz: his place in the line at this moment.
  function duel(L, id, i, per, w, px, pz, t, tall) {
    for (const c of L) { const me = c.a === id ? 0 : c.b === id ? 1 : -1; if (me < 0 || t < c.t0 || t > c.t1 + 150) continue; const M = me ? c.B : c.A, B = c.B, A = c.A, cav = me ? c.cb : c.ca, vs = me ? c.ca : c.cb, SLOT = c.ca || c.cb ? 3.6 : 1.9, trot = cav ? 4.2 : 3;
      // his slot is counted along the line that gives way
      let u = w; if (!me) { const c1 = B.ax * A.ax + B.az * A.az; if (Math.abs(c1) < .5) continue; u = (w - (B.x - A.x) * A.ax - (B.z - A.z) * A.az) / c1; } const n = Math.round(u / SLOT), un = n * SLOT; if (Math.abs(un) > B.len / 2 - 1) continue; const bx = B.x + B.ax * un, bz = B.z + B.az * un, ua = (bx - A.x) * A.ax + (bz - A.z) * A.az; if (Math.abs(ua) > A.len / 2 - 1) continue; const ax = A.x + A.ax * ua, az = A.z + A.az * ua, pitch = M.len / Math.max(1, per - 1); if (i !== clamp(Math.round((me ? un : ua) / pitch + (per - 1) / 2), 0, per - 1)) continue;
      const S0 = c.sd + n * 3.7, h = hash(S0), h2 = hash(S0 + 1.3), knot = hash(c.sd + Math.floor(n / 5) * 7.1), dl = Math.hypot(ax - bx, az - bz) || 1; if (dl > 40) continue; let nx = (ax - bx) / dl, nz = (az - bz) / dl; if (dl < 1.5) { const g = (A.x - B.x) * -B.az + (A.z - B.z) * B.ax < 0 ? -1 : 1; nx = -B.az * g; nz = B.ax * g; } // from the losing side to the other
      const mid = .5 + (h2 - .5) * .22, cx = bx + (ax - bx) * mid, cz = bz + (az - bz) * mid, begin = c.t0 + 9 * knot + 2.5 * h, arrive = begin + dl * .56 / trot + .8, over = c.t1 - 11 * hash(c.sd + Math.floor(n / 5) * 3.3) - 2 * h2; if (t < begin || over < arrive + 4) continue;
      const EX_ = 2.7, kind = e => { if (cav || vs) return hash(S0 + e * 9.3) < .5 ? 1 : 2; const r = hash(S0 + Math.floor(e / 2) * 5.1); return r < .2 ? 3 : hash(S0 + e * 9.3) < .55 ? 1 : 2; }, e = Math.max(0, Math.floor((Math.min(t, over) - arrive) / EX_)), k = clamp((Math.min(t, over) - arrive) / EX_ - e, 0, 1), sepOf = e => cav && vs ? .9 + .9 * hash(S0 + e) : cav || vs ? 2.05 : kind(e) === 3 ? .72 : 1.62, sep = mix(e ? sepOf(e - 1) : 1.9, sepOf(e), sm01(0, .28, k)), drift = 1.1 * Math.sin(t * .23 + h * 9) * sm01(arrive, arrive + 6, t), sg = me ? -1 : 1, lat_ = cav && vs ? .62 * sg : 0, fx = cx + nx * (sg * sep / 2 + drift) - nz * lat_, fz = cz + nz * (sg * sep / 2 + drift) + nx * lat_, face = Math.atan2(sg * nx, sg * nz), away = Math.atan2(-sg * nx, -sg * nz);
      const sx = me ? bx : ax, sz = me ? bz : az, run = Math.hypot(fx - px, fz - pz) || 1; D.walk = false;
      if (t < arrive) { const q = clamp((t - begin) / (arrive - begin), 0, 1), g = q * q * (3 - 2 * q); D.x = px + (fx - px) * g; D.z = pz + (fz - pz) * g; D.yaw = Math.atan2(-(fx - px), -(fz - pz)); D.pose = 4; D.ph = wrap(run * g / ((cav ? 4.2 : 1.68) * tall) + h); if (g > .9) { D.yaw = face; } return D; }
      if (t < over) { if (cav) { D.x = fx; D.z = fz; D.yaw = face + .25 * Math.sin(t * .4 + h * 9); D.pose = 12; D.ph = wrap(t / 2.7 + h2); return D; } const lead = hash(S0 + e * 4.7) < .5 ? 0 : 1, kd = kind(e); D.x = fx; D.z = fz; D.yaw = face; D.ph = k; D.pose = kd === 3 ? 37 : lead === me ? (kd === 1 ? 34 : 36) : 35; if (kd === 3) D.ph = wrap((e % 2 + k) / 2); return D; }
      const s = t - over;
      // of the side that gives way one in four puts up his hands and is led off through the other line, a man with a levelled bayonet behind him
      const taken = hash(S0 + 6.1) < .27, walkT = 3.5 + 3 * h, far = Math.min(70 + 25 * h2, Math.max(0, s - walkT) * 1.15), tx = nx, tz = nz;
      if (taken && !c.cb && t < c.t1 + 150) { const lat = me ? 0 : .5, back = me ? 0 : cav ? -3.4 : -1.5, gx = fx + (cx + nx * back - fx) * sm01(0, walkT, s), gz = fz + (cz + nz * back - fz) * sm01(0, walkT, s); D.x = gx + nx * far - nz * lat; D.z = gz + nz * far + nx * lat; const going = s > walkT && far < 70 + 25 * h2, turn = sm01(walkT - .9, walkT + .2, s); D.yaw = me ? face + Math.PI * 0 : face + short(away + Math.PI * 0 - face) * 0; D.yaw = me ? face : face + Math.PI * turn; if (me) { D.pose = going ? 39 : 38; D.ph = going ? wrap(far / (1.42 * tall) + h) : wrap(t * .11 + h); } else { D.pose = cav ? going ? 1 : 0 : going ? 57 : 33; D.ph = going ? wrap(far / ((cav ? 1.448 : 1.42) * tall) + h2) : wrap(t * .2); } return D; }
      const v = cav ? me ? 5 : 1.4 : me ? 2.9 : 1.3, wait = me ? 0 : 5 + 9 * h, rd = Math.max(0, s - wait) * v; if (rd >= run) continue; const g = rd / run; D.x = fx + (px - fx) * g; D.z = fz + (pz - fz) * g; const home = Math.atan2(-(px - fx), -(pz - fz)); D.yaw = s < wait ? face : face + short(home - face) * sm01(0, .7, s - wait); D.pose = s < wait ? cav ? 0 : 33 : cav ? me ? 10 : 1 : me ? 58 : 57; D.ph = s < wait ? wrap(t * (cav ? .14 : .2) + h) : wrap(rd / ((cav ? me ? 4.2 : 1.448 : me ? 1.68 : 1.42) * tall) + h); return D; }
    return null;
  }

  // ---- behind the line ----
  // Sergeants, one to every ten files or so, keep the rear rank closed up, a lieutenant to every company walks behind it with drawn sword, bearers fetch some of the wounded, an orderly rides between brigades. The places are the drill book's (file closers two paces behind the rear rank); the men are ours.
  // One sergeant's round is 15 seconds: now and then a man of the rear rank hangs back a step or two, and he is pushed up into his place.
  const RND = 15, SQ = 10; let nSg = 0, sgK = 0, sgN = 0, SGT = null;
  const shirker = (c, n, per, seed) => { const i = c * SQ + Math.floor(hash(seed + c * 3.1 + n * 7.7) * SQ); return i < per ? i : -1; }, lags = (t, busy) => !busy ? 0 : 1.15 * sm01(1.5, 4.5, t) * (1 - sm01(9.2, 11.4, t));
  // where a man who walks from place to place along the line is: P seconds a turn, reach metres either way; [place, walked, way he goes (0 stands), seconds he has stood]
  const ST = [0, 0, 0, 0]; function stroll(t, P, reach, sd, v) { const n = Math.floor(t / P + hash(sd)), a = (t / P + hash(sd) - n) * P, p0 = (hash(sd + (n - 1) * 5.3) - .5) * 2 * reach, p1 = (hash(sd + n * 5.3) - .5) * 2 * reach, d = Math.abs(p1 - p0), g = Math.min(d, a * v); ST[0] = p0 + Math.sign(p1 - p0) * g; ST[1] = g; ST[2] = g < d ? Math.sign(p1 - p0) : 0; ST[3] = a - d / v; return ST; }
  function rear(o, u, m) { // m: {x, z, ax, az, fx, fz, per, pitch, len, T0, s, going, gone: metres walked, fast, F, tnow, wOf, form, rt, look}
    if (m.form > .25 || m.rt > .15 || m.s > 1.5) return; const {x, z, ax, az, fx, fz, per, T0, s} = m, kind = o.side, back = Math.atan2(fx, fz), front = Math.atan2(-fx, -fz), at = (w, b, yaw, pose, ph, seed, role) => { const h = m.shift(w), p = K.clear(x + ax * w - fx * b + h[0], z + az * w - fz * b + h[1]); if (role != null) { EX.on = true; EX.role = role; } place1(kind, p[0], Y(p[0], p[1]), p[1], q1.setFromAxisAngle(UPV, yaw), .95 + .1 * hash(seed * 77), pose, ph, seed, 1); plain(); };
    const R = 130, cu = (cam.position.x - x) * ax + (cam.position.z - z) * az, n20 = Math.ceil(per / SQ), march = m.gone / (m.fast ? 1.68 : 1.42), alongY = d => Math.atan2(-ax * d, -az * d);
    for (let c = 0; c < n20; c++) { const mid = m.wOf(Math.min(per - 1, c * SQ + SQ / 2)); if (Math.abs(mid - cu) > R) continue; const sd = u.seed * 1.3 + c * 11.7, seed = hash(sd + 2);
      if (m.going) { at(mid + (seed - .5) * 3, 3.1, front, m.fast ? 58 : 57, wrap(march + seed), seed); continue; }
      const n = Math.floor(T0 / RND + hash(sd)), t = (T0 / RND + hash(sd) - n) * RND, f = shirker(c, n, per, u.seed), busy = f >= 0 && m.hot && hash(sd + n * 3.9) < .5, f0 = shirker(c, n - 1, per, u.seed), w1 = f >= 0 ? m.wOf(f) : mid, w0 = f0 >= 0 ? m.wOf(f0) : mid, d = w1 - w0, v = Math.max(1.3, Math.abs(d) / 5), g = Math.min(Math.abs(d), Math.max(0, t - .3) * v), w = w0 + Math.sign(d) * g, wk = g < Math.abs(d) && t > .3, L = lags(t, busy);
      const press = busy ? sm01(6.6, 8.4, t) * (1 - sm01(11.4, 13, t)) : 0, b = 3.2 - .1 * press + (press ? -(3.1 - (1.25 + L + .62)) * press : 0);
      wk ? at(w, b, alongY(Math.sign(d)), 57, wrap(g / 1.42 + seed), seed) : at(w, b, front, press > .05 ? press < .98 || t > 11 ? 43 : 42 : 0, press > .05 && (press < .98 || t > 11) ? wrap(b / -1.42) : wrap(T0 / 3 + seed), seed); }
    for (let c = 0; c * 40 < per; c++) { const mid = m.wOf(Math.min(per - 1, c * 40 + 20)); if (Math.abs(mid - cu) > R || (c * 40 + 20 > per / 2 - 8 && c * 40 + 20 < per / 2 + 4)) continue; const sd = u.seed * 2.1 + c * 5.9, seed = hash(sd);
      if (m.going) { at(mid + 4, 4.7, front, m.fast ? 58 : 45, wrap(march + seed), seed, 1); continue; } const S_ = stroll(T0, 23, 7.5, sd, 1.25), w = mid + S_[0]; S_[2] ? at(w, 4.9, alongY(S_[2]), 45, wrap(S_[1] / 1.42), seed, 1) : at(w, 4.9, front + .3 * Math.sin(T0 * .3 + seed * 9), S_[3] > .4 && hash(sd + Math.floor(T0 / 23 + hash(sd)) * 1.7) < .7 && m.hot ? 44 : 54, wrap(T0 / 3.1 + seed), seed, 1); }
  }
  // Which of a list's wounded are fetched: up to three of a unit who sit up. Kept with the list.
  const taken = E => E.taken ||= (() => { const s = new Set(); if (K.LX && !E.cav) for (let q = 0; q < E.F.length && s.size < 3; q += REC) if (E.F[q + 5] === 2 && hash(E.F[q + 14] * 31) < .7) s.add(q); return s; })();
  const COME = 55, UP_ = 1.5, LOAD = 8, HOME = 95, DOWN_ = 1.05;
  // The bearers of one of them, age seconds after he was hit. True once he is on the stretcher: land.js then no longer draws him where he sat.
  function bearers(side, F, q, age, tall, bald) {
    const hurt = (...a) => { EX.on = EX.bare = bald; place1(...a); plain(); };
    const seed = F[q + 14], px = F[q + 1], pz = F[q + 2], rx = F[q + 6], rz = F[q + 7], t = age - 13 - 14 * seed, k = side, lx = -rz, lz = rx; if (t < 0) return false; const t1 = COME / UP_, t2 = t1 + LOAD, t3 = t2 + HOME / DOWN_, hs = i => hash(seed * 90 + i);
    const pair = (cx, cz, yaw, pose, ph, h, load) => { const sx = -Math.sin(yaw), sz = -Math.cos(yaw), y = Y(cx, cz); for (const e of [1, -1]) { const x = cx + sx * 1.22 * e, z = cz + sz * 1.22 * e; place1(k, x, Y(x, z), z, q1.setFromAxisAngle(UPV, yaw), .97 + .06 * hs(e + 3), pose, wrap(ph + (e > 0 ? 0 : .5)), hs(e + 5), 1); }
      const pit = Math.atan2(Y(cx + sx, cz + sz) - Y(cx - sx, cz - sz), 2); q2.setFromAxisAngle(UPV, yaw).multiply(q1.setFromAxisAngle(XA, pit)); K.look && K.look.thing(6, cx, y + h, cz, q2, 1, .5); if (load) hurt(k, cx, y + h + .05, cz, q2, tall, 50, wrap(age / 4), seed, 1); };
    // the stretcher is set down beside him, away from the line
    const gx = px + rx * .1 + lx * .95, gz = pz + rz * .1 + lz * .95, out = Math.atan2(rx, rz), home = Math.atan2(-rx, -rz);
    if (t < t1) { const g = COME - t * UP_; pair(gx + rx * g, gz + rz * g, out, 47, t * UP_ / 1.42, LIFT, false); return false; }
    if (t < t2) { const a = t - t1; if (a < 1) { pair(gx, gz, out, 46, 0, LIFT * (1 - sm01(.2, 1, a)) + .1, false); return false; }
      if (a < 5.6) { const y = Y(gx, gz); K.look && K.look.thing(6, gx, y + .1, gz, q2.setFromAxisAngle(UPV, home), 1, .5); for (const e of [1, -1]) { const x = px + rx * .45 * e - lx * .72 , z = pz + rz * .45 * e - lz * .72; const g = sm01(3, 4.4, a), X_ = x + lx * .95 * g * 0, Z_ = z + lz * .95 * g * 0; place1(k, X_, Y(X_, Z_), Z_, q1.setFromAxisAngle(UPV, Math.atan2(-lx, -lz)), .97, 49, wrap(a / 2 + e * .2), hs(e + 5), 1); }
        if (a < 3) return false; const g = sm01(3, 4.4, a), x = px + (gx - px) * g, z = pz + (gz - pz) * g; hurt(k, x, Y(x, z) + .16 * g + .2 * Math.sin(Math.PI * g), z, q2.setFromAxisAngle(UPV, home), tall, 50, wrap(age / 4), seed, 1); return true; }
      if (a < 7) { pair(gx, gz, home, 48, 0, .1, true); return true; } pair(gx, gz, home, 46, 0, .1 + (LIFT - .1) * sm01(7, 8, a), true); return true; }
    const g = Math.min(HOME, (t - t2) * DOWN_); if (g < HOME) { const p = K.clear(gx + rx * g, gz + rz * g); pair(p[0], p[1], home, 47, g / 1.42, LIFT, true); } else { const p = K.clear(gx + rx * HOME, gz + rz * HOME), y = Y(p[0], p[1]) + .1; K.look && K.look.thing(6, p[0], y, p[1], q2.setFromAxisAngle(UPV, home), 1, .5); hurt(k, p[0], y + .05, p[1], q2, tall, 50, wrap(age / 4), seed, 1); } return true;
  }
  const LIFT = .74, XA = new T.Vector3(1, 0, 0);
  // An orderly to each pair of neighbouring bodies of foot: he rides over with a message, waits, and rides back.
  const riders = []; function orderlies(bt, list, tnow, T0) {
    riders.length = 0; if (!K.look || !K.LX) return; const P = 330, V = 5.4; for (const o of list) { if (o.cav || o.guns || o.dist > 900) continue; let b = null, bd = 780; for (const e of list) if (e !== o && e.side === o.side && !e.cav && !e.guns) { const d = Math.hypot(e.x - o.x, e.z - o.z); if (d < bd && e.id > o.id) { bd = d; b = e; } } if (!b) continue; const sd = Life.seedOf(o.id + b.id), h = hash(sd), n = Math.floor(T0 / P + h), a = (T0 / P + h - n) * P, m = past(bt, tnow - a), A = m.st[o.id], B = m.st[b.id]; if (!A || !B) continue; const d = Math.hypot(X(A.p[1]) - X(B.p[1]), Z(A.p[0]) - Z(B.p[0])), run = d / V; if (run > 145 || run < 8) continue; const ua = units[o.id], ub = units[b.id]; if (!ua || !ub || ua.fx == null || ub.fx == null) continue;
      const ax = o.x - ua.fx * 17 + ua.ax * 5, az = o.z - ua.fz * 17 + ua.az * 5, bx = b.x - ub.fx * 17 + ub.ax * 5, bz = b.z - ub.fz * 17 + ub.az * 5, out = a < run + 14, tt = out ? a : a - run - 14, g = clamp(tt / run, 0, 1), f = out ? g : 1 - g, on = tt < run, bow = 14 * Math.sin(Math.PI * f), dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz) || 1, side = -(dz * ua.fx - dx * ua.fz) > 0 ? 1 : -1, p = K.clear(ax + dx * f + dz / l * bow * side, az + dz * f - dx / l * bow * side), way = Math.atan2(-(out ? dx : -dx), -(out ? dz : -dz)), turn = Math.cos(Math.PI * f) * 14 * Math.PI / l * (out ? 1 : -1) * side;
      riders.push([o.id, b.id, p[0], p[1], on]); place1(o.side + 'c', p[0], Y(p[0], p[1]), p[1], q1.setFromAxisAngle(UPV, way + Math.atan(turn) * (out ? 1 : 1)), 1, on ? 10 : 0, on ? wrap(tt * V / 4.2) : wrap(T0 / 9), .4 + .15 * h, 1); }
  }

  // ---- a battery comes into action, and goes out of it ----
  // The shortest way for a team from one place and heading to another when it cannot turn shorter than r metres: an arc, a straight, an arc. Horses, limber and gun each stand on this one track a fixed distance apart, so that the team bends as a real one does. It starts and ends on a straight so that all of it is in line.
  function track(x0, z0, a0, x1, z1, a1, r, lead, tail) {
    const m = v => (v % TAU + TAU) % TAU, sx = x0 + Math.cos(a0) * lead, sz = z0 + Math.sin(a0) * lead, ex = x1 - Math.cos(a1) * tail, ez = z1 - Math.sin(a1) * tail; let b = null;
    for (const p of [1, -1]) for (const q of [1, -1]) { const ux = sx - p * r * Math.sin(a0), uz = sz + p * r * Math.cos(a0), vx = ex - q * r * Math.sin(a1), vz = ez + q * r * Math.cos(a1), D = Math.hypot(vx - ux, vz - uz); let S = D, f = Math.atan2(vz - uz, vx - ux); if (p !== q) { if (D < 2 * r) continue; S = Math.sqrt(D * D - 4 * r * r); f += p * Math.atan2(2 * r, S); } const A = m(p * (f - a0)) , B = m(q * (a1 - f)), Aa = A > TAU - 1e-3 ? 0 : A, Bb = B > TAU - 1e-3 ? 0 : B, L = (Aa + Bb) * r + S; if (!b || L < b.L) b = {L, p, q, A: Aa * r, S, B: Bb * r, f, ux, uz, vx, vz}; }
    return {L: lead + b.L + tail, at(s) { let a, x, z; const w = s - lead; if (w <= 0) return [x0 + Math.cos(a0) * s, z0 + Math.sin(a0) * s, a0]; if (w >= b.L) { const d = s - (lead + b.L + tail); return [x1 + Math.cos(a1) * d, z1 + Math.sin(a1) * d, a1]; }
      if (w < b.A) { a = a0 + b.p * w / r; return [b.ux + b.p * r * Math.sin(a), b.uz - b.p * r * Math.cos(a), a]; } if (w < b.A + b.S) { a = b.f; x = b.ux + b.p * r * Math.sin(a) + Math.cos(a) * (w - b.A); z = b.uz - b.p * r * Math.cos(a) + Math.sin(a) * (w - b.A); return [x, z, a]; }
      a = b.f + b.q * (w - b.A - b.S) / r; return [b.vx + b.q * r * Math.sin(a), b.vz - b.q * r * Math.cos(a), a]; }};
  }
  // One gun of the battery. drill: from move.js. (gx, gz): its place in action, facing (fx, fz). (tx, tz), (hx, hz): the limber's place and heading when the battery is on the road. crew: the places in action [side, back, turn].
  // Coming in: the team wheels about so that the muzzle looks at the enemy, halts, the trail is lifted off and lowered, the limber drives on to the rear and wheels to face the front again. Going out: the same the other way round.
  function drill(D, i, side, gun, gx, gz, fx, fz, tx, tz, hx, hz, crew, seed0) {
    const T = D[2], late = Math.min(1.6, .35 * i), t = clamp((D[1] - late) / (T - 1.8), 0, 1) * 25.2, af = Math.atan2(fz, fx), ar = af + Math.PI, ah = Math.atan2(hz, hx), GAP = 3.6, R = 3.6, hook = [gx - fx * GAP, gz - fz * GAP], park = [gx - fx * 19.2, gz - fz * 19.2], horse = side + 'c', out = D[0] < 0;
    let tr, s, on, gunOn, k; const go = (a, b) => { const q = clamp((t - a) / (b - a), 0, 1), e = .16, v = 1 / (1 - e); k = q < e ? v * q * q / (2 * e) : q > 1 - e ? 1 - v * (1 - q) * (1 - q) / (2 * e) : v * (q - e / 2); on = q > 0 && q < 1; return k; };
    const inA = () => track(tx, tz, ah, hook[0], hook[1], ar, R, 8.5, 4), inB = () => track(hook[0], hook[1], ar, park[0], park[1], af, R, 8.5, 1), outA = () => track(park[0], park[1], af, hook[0], hook[1], ar, R, 8.5, 1), outB = () => track(hook[0], hook[1], ar, tx, tz, ah, R, 8.5, 4);
    if (!out) { if (t < 12.6) { tr = inA(); s = tr.L * go(0, 11.6); gunOn = true; } else { tr = inB(); s = tr.L * go(14.6, 25); gunOn = false; } } else if (t < 13) { tr = outA(); s = tr.L * go(.6, 10.4); gunOn = false; } else { tr = outB(); s = tr.L * go(13.6, 25.2); gunOn = true; }
    const put = (kind, p, turn, pose, ph, seed, how) => place1(kind, p[0], Y(p[0], p[1]), p[1], q1.setFromAxisAngle(UPV, Math.atan2(-Math.cos(p[2]), -Math.sin(p[2])) + turn), 1, pose, wrap(ph), seed, how), step = s / 2.5, L_ = tr.at(s);
    put('limber', L_, 0, 0, 0, .5, 1); if (gunOn) { const g = tr.at(s - GAP); put(gun, g, Math.PI, 0, 0, .5, 1); } else put(gun, [gx, gz, af], 0, 0, 0, .5, 1);
    for (let p = 0; p < 3; p++) for (const e of [-1, 1]) { const h = tr.at(s + 2.2 + p * 2.9), x = h[0] - Math.sin(h[2]) * .55 * e, z = h[1] + Math.cos(h[2]) * .55 * e, sd = HT[i * 6 + p * 2 + e + 3]; put(horse, [x, z, h[2]], 0, e < 0 ? 5 : 6, step + HT[i * 6 + p * 2 + (e > 0)], sd, on ? 1 : .01); }
    // the men: beside the team while it drives, at their posts when the piece is off; between the two each walks over, and two of them have the trail in hand
    crew.forEach(([a, b, d], c) => { const lat = c % 2 ? 1.9 : -1.9, bk = GAP * .3 + (c >> 1) * 1.35, pr = p => [p[0] - Math.sin(p[2]) * lat - Math.cos(p[2]) * bk * 0, p[1] + Math.cos(p[2]) * lat], route = out ? outB() : inA(), sr = out ? t < 13 ? 0 : s : t < 12.6 ? s : route.L, pt = pr(route.at(sr - bk)), rx = -fz, rz = fx, post = [gx + rx * a - fx * b, gz + rz * a - fz * b], w = out ? 1 - sm01(8.4 + .3 * c, 12.6, t) : sm01(12.4 + .3 * c, 17 + .5 * c, t), trail = c === 2 || c === 3, tk = trail ? out ? bump(6.6, 8.2, 11, 12.8, t) : bump(11.4, 12.2, 13.8, 15.5, t) : 0;
      let x = pt[0] + (post[0] - pt[0]) * w, z = pt[1] + (post[1] - pt[1]) * w; if (tk) { const hx_ = gx - fx * 2.95 + rx * (c === 2 ? .55 : -.55), hz_ = gz - fz * 2.95 + rz * (c === 2 ? .55 : -.55); x += (hx_ - x) * tk; z += (hz_ - z) * tk; }
      const run = (out ? t >= 13.6 : t < 11.6) && on, hd = route.at(sr - bk)[2], walk = w > .02 && w < .98, way = walk ? Math.atan2((post[1] - pt[1]) * (out ? -1 : 1), (post[0] - pt[0]) * (out ? -1 : 1)) : 0, sd = HT[seed0 + i * 5 + c + 40], pf = Math.atan2(-fx, -fz) + d * RAD * w;
      if (tk > .7) place1(side, x, Y(x, z), z, q1.setFromAxisAngle(UPV, Math.atan2(-fx, -fz)), 1, 7, 0, sd, 1);
      else if (run) place1(side, x, Y(x, z), z, q1.setFromAxisAngle(UPV, Math.atan2(-Math.cos(hd), -Math.sin(hd))), 1, 10, wrap(sr / 1.68 + sd), sd, clamp(k * 12, 0, 1) * clamp((1 - k) * 12, 0, 1));
      else if (walk) place1(side, x, Y(x, z), z, q1.setFromAxisAngle(UPV, Math.atan2(-Math.cos(way), -Math.sin(way))), 1, 57, wrap(w * Math.hypot(post[0] - pt[0], post[1] - pt[1]) / 1.42 + sd), sd, 1);
      else place1(side, x, Y(x, z), z, q1.setFromAxisAngle(UPV, w > .5 ? pf : Math.atan2(-Math.cos(hd), -Math.sin(hd))), 1, 5, 0, sd, 1); });
  }

  // ---- things that lie about ----
  // [moment, x, z, height it starts from, sideways speed x, z, upward speed, what (looseMesh), turn, moment it lies still]. A hat knocked off a man who falls, the musket of a man who goes to the rear, what a broken unit throws away as it runs, rails knocked out of a fence.
  const arc = (y0, vy) => (vy + Math.sqrt(vy * vy + 2 * G * y0)) / G;
  function things(bt, j, D) {
    const b = bt.b, pl = j === bt.i ? bt.plan : window.Moves.plan(b, j), LX = K.LX, key = LX ? '_loL' : '_lo'; if (pl[key] && pl[key].D === D && pl[key].t === !!K.terr) return pl[key]; const L = []; let n = 0;
    const add = (t, x, z, y0, vx, vz, vy, what, turn) => L.push([t, x, z, y0, vx, vz, vy, what, turn, arc(y0, vy)]);
    for (const E of D._list) { const F = E.F, conf = E.side !== 'u'; for (let q = 0; q < F.length; q += REC) { const s0 = F[q + 14] * 977 + q * 1.3 + j * 7.7, h = k => hash(s0 + k * 3.7), cause = F[q + 10], v = F[q + 11], bang = cause >= 1 && cause <= 4, kind = F[q + 5], tx = F[q + 8] || -F[q + 6], tz = F[q + 9] || -F[q + 7]; n++;
      if (h(1) < (bang ? .85 : .5)) { const sp = bang ? 1.6 + 3.2 * h(2) : .5 + 1.2 * h(2), a = (h(3) - .5) * (bang ? 1.4 : 3), c = Math.cos(a), sn = Math.sin(a); add(F[q] + (bang ? .03 : .16), F[q + 1], F[q + 2], 1.62 + (E.cav ? .7 : 0), (tx * c - tz * sn) * sp, (tz * c + tx * sn) * sp, bang ? 2 + 2.4 * h(4) : .5 + h(4), conf ? 2 : 1, h(5) * TAU); L[L.length - 1].q = q; L[L.length - 1].id = E.id; }
      if ((kind === 1 || kind === 4) && !E.cav) add(F[q] + .35, F[q + 1], F[q + 2], .9, (h(6) - .5) * 1.6, (h(7) - .5) * 1.6, .3, 3, h(8) * TAU);
      if (bang && h(9) < .5) add(F[q] + .05, F[q + 1], F[q + 2], 1, tx * (1 + 3 * h(10)) + (h(11) - .5) * 2, tz * (1 + 3 * h(10)) + (h(11) - .5) * 2, 1.5 + 2.5 * h(12), h(13) < .6 ? 4 : 7, h(14) * TAU); } }
    // along the way of a unit that broke
    for (const id in pl.tracks || {}) for (const leg of pl.tracks[id]) { if (leg.mode !== 'rout' || !(leg.Ct > 30) || !b.at[j][id]) continue; const m = Math.min(70, Math.round(leg.Ct * .09 + 14)), sd = Life.seedOf(id), len = b.at[j][id][3]; for (let k = 0; k < m; k++) { const c = leg.Ct * hash(sd + k * 2.9 + j) ** 1.3 * .96, st = window.Moves.place(leg, c), w = (hash(sd + k * 5.3) - .5) * len * .5, x = X(st.p[1]) - st.hz * w, z = Z(st.p[0]) + st.hx * w, ty = hash(sd + k * 7.1); L.push([{leg, c}, x, z, .9, 0, 0, .2, ty < .42 ? 3 : ty < .62 ? (b.units[id][0] === 'u' ? 1 : 2) : ty < .8 ? 7 : 4, hash(sd + k) * TAU, .45, id]); } }
    for (const s of strikes(bt, j, D)) for (let k = 0; k < 7; k++) { const h1 = hash(s[0] * 7 + k * 3.1), h2 = hash(s[0] * 3 + k * 5.7), sp = 1.5 + 6 * h1; add(s[0], s[1] + (h2 - .5) * 1.6 * s[5], s[2] + (h2 - .5) * 1.6 * s[6], .4 + .8 * h2, s[3] * sp + (h2 - .5) * 2.4, s[4] * sp + (h1 - .5) * 2.4, 1.5 + 4 * h2, k < 2 ? 8 : 5, h1 * TAU); }
    L.D = D; L.t = !!K.terr; return pl[key] = L;
  }
  // Every solid shot and ground burst of a step that meets a fence: [moment, x, z, the way it was going, the way the fence runs].
  function strikes(bt, j, D) {
    const b = bt.b, pl = j === bt.i ? bt.plan : window.Moves.plan(b, j), LX = K.LX, key = LX ? '_stL' : '_st'; if (!K.terr || !K.shotAt) return []; if (pl[key]) return pl[key]; const out = [], dur = LX ? pl.life : pl.dur / 1000, F = K.terr, t0 = LX ? Life.T0(j, 0) : j * 97, SL = 40, M = window.Moves;
    const looks = []; for (let q = 0; q < SL; q++) { const k = (q + .5) / SL, st = {...M.rest(b, j), ...M.at(pl, k, !!LX)}, now = {}; for (const id in st) if (id in b.at[j]) now[id] = st[id].p; else delete st[id]; looks.push({st, sol: Fire.solve(Fire.from(now, st, b.units))}); }
    for (const id in b.at[j]) { const U = b.units[id]; if (U[2] !== 2 || !U[3]) continue; const sd = Life.seedOf(id); for (let g = 0; g < U[3]; g++) { const P = LX ? Life.GUN0 + Life.GUN1 * HT[g * 3 + sd] : 11 + 7 * HT[g * 3 + sd], h = HT[g * 3 + sd + 1]; for (let k = Math.ceil(t0 / P + h); (k - h) * P - t0 < dur; k++) { const t = (k - h) * P - t0, m = looks[Math.min(SL - 1, Math.floor(t / dur * SL))], r = m.sol[id]; if (!r?.fire || out.length > 90) continue; const e = m.st[r.tg], w = K.shotAt(id, sd, U[3], m.st[id].p, e.p, g, k, LX, D._shots); if (!w) continue;
      for (const [x, z, dt] of w.at) { const cell = F.cells.get(Math.floor(x / 16) * 100003 + Math.floor(z / 16)); if (!cell) continue; for (const c of cell) { const o = c * 6, Q = F.P; if (Q[o + 5] !== 1) continue; const ex = x - Q[o], ez = z - Q[o + 1], al = ex * Q[o + 2] + ez * Q[o + 3], cr = ez * Q[o + 2] - ex * Q[o + 3]; if (Math.abs(al) < Q[o + 4] + .5 && Math.abs(cr) < 2.2) { out.push([t + dt, x + Q[o + 3] * cr, z - Q[o + 2] * cr, w.dx, w.dz, Q[o + 2], Q[o + 3]]); break; } } } } } }
    return pl[key] = out;
  }
  let laid = 0;
  // Those of this step from the moment they fell, those of earlier steps where they came to rest.
  function litter(bt, lists, tnow) {
    laid = 0; if (!K.look) return; const cx = cam.position.x, cz = cam.position.z, cy = cam.position.y, R0 = 190;
    // as many as can be drawn, the nearest first: where the ground is strewn with them, the circle draws in
    BINS.fill(0); for (const [j, D] of lists) { const old = j < bt.i, L = things(bt, j, D); for (const o of L) { const dx = o[1] - cx, dz = o[2] - cz, d = Math.sqrt(dx * dx + dz * dz); if (d < R0 && (old || typeof o[0] !== 'number' || tnow >= o[0])) BINS[d / 5 | 0]++; } } let R = 0; for (let n = 0; R < R0; R += 5) { n += BINS[R / 5]; if (n > 780) break; } R = Math.max(R, 10);
    for (const [j, D] of lists) { const old = j < bt.i, L = things(bt, j, D); for (let k = 0; k < L.length && laid < 850; k++) { const o = L[k]; const RR = o[7] === 5 ? Math.min(R, 60) : o[7] === 8 || o[7] === 4 ? Math.min(R, 110) : R; if (Math.abs(o[1] - cx) > RR || Math.abs(o[2] - cz) > RR) continue; let a; if (typeof o[0] === 'number') a = old ? 1e4 : tnow - o[0]; else { if (old) a = 1e4; else { const st = K.st(o[10]); if (!st) continue; if (!st.moving) a = tnow >= K.dur || st.leg !== o[0].leg && legNo(bt, o[10], st.leg) > legNo(bt, o[10], o[0].leg) ? 1e4 : st.leg === o[0].leg && (st.c ?? 0) > o[0].c ? 1e4 : -1; else if (st.leg !== o[0].leg) a = legNo(bt, o[10], st.leg) > legNo(bt, o[10], o[0].leg) ? 1e4 : -1; else a = K.LX ? (st.c - o[0].c) / Math.max(.5, st.sp || 1) : st.c > o[0].c ? 1e4 : -1; } }
        if (a < 0) continue; const t = Math.min(a, o[9]), x = o[1] + o[4] * t, z = o[2] + o[5] * t; if (Math.hypot(x - cx, z - cz) > RR) continue; laid++; const f = t / o[9], fly = a < o[9], y = Y(x, z) + (fly ? Math.max(0, o[3] + o[6] * t - G / 2 * t * t) : 0);
        q1.setFromAxisAngle(UPV, o[8]); if (fly) { const sp = 1 - f; q1.multiply(q2.setFromEuler(e1.set(sp * 7 * (o[7] < 3 ? .5 : 1.4), 0, sp * 4.2))); } else { const sx = (H(x + .5, z) - H(x - .5, z)), sz = (H(x, z + .5) - H(x, z - .5)); q1.premultiply(q2.setFromUnitVectors(UPV, K.v.set(-sx, 1, -sz).normalize())); if (o[7] === 1 || o[7] === 2) q1.multiply(q2.setFromEuler(e1.set(0, 0, hash(k * 1.7) < .3 ? 2.9 : .12))); }
        K.look.thing(o[7], x, y + (o[7] < 3 && !fly ? .02 : 0), z, q1, 1, hash(k * 3.1)); } }
  }
  const BINS = new Int32Array(40), legNo = (bt, id, leg) => (bt.plan.tracks[id] || []).indexOf(leg);
  // Has this fallen man lost his hat?
  const bare = (bt, j, D, id, q) => { const L = things(bt, j, D); L.hat ||= new Set(L.filter(o => o.id).map(o => o.id + o.q)); return L.hat.has(id + q); };

  return {K, EX, get strain() { return strain; }, track, drill, riders, rear, taken, bearers, orderlies, facing, clashes, duel, breeze, wind, past, bank, gunBank, earth, incoming, shorts, unit, react, OUT, litter, bare, things, strikes, still, get laid() { return laid; }, get strain() { return strain; }, get IN() { return IN.slice(0, nIn); }};
};
