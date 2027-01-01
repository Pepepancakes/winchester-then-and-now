// ---- who fires, and at whom ----
// One rule for the flat map (what is heard), the 3D view (smoke, flashes, volleys, shot, the fallen) and build/firecheck.js (the check).
// A unit fires only at a real target. To fire as a line or a battery it must be halted and in order: not on the march, not in column, not limbered, not broken.
// The target is an enemy unit that is
//   within reach of its arm, measured between the nearest points of the two lines and not between their middles:
//     a line of foot 320 m (about 350 yards: rifle-muskets carried farther, but lines seldom opened fire beyond this),
//     cavalry with carbines 275 m (300 yards), a battery 2,000 m (rifled guns bombarded at that distance; smoothbores reached less, heavy rifles more),
//     the skirmishers of a line of foot 500 m from that line (they go some 100 m out in front and fire at longer range than a line does);
//   in front of it: within 50 degrees of square to its line, on either face (a line can face about; a battery turns freely);
//   not behind a friendly unit: the shortest line of fire must not cross one of its own side that is more than 60 m off
//     (closer than that the two stand in the same line). A battery fires over the heads of its own side except at canister reach;
//   not guns that have been taken: a battery left on the field (f: 'lost') is nobody's target any more;
//   in sight: no hill standing in the way. The heights come from elevation.png, about 55 m to the dot, and the units' places are good to some tens of metres,
//     so only a real hill counts: ground more than 4 m above the straight line between the two for muskets and carbines, more than 10 m for a battery,
//     which was sited to see over the swells in front of it and whose shell came down from above.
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
  const RANGE = {foot: 320, cav: 275, guns: 2000, skirm: 500, can: 330, arc: 50, same: 60, rise: 4, riseGuns: 10};
  const COS = Math.cos(RANGE.arc * Math.PI / 180), RAD = Math.PI / 180, X = lng => (lng + 78.16) * 86291.37, Z = lat => (39.18 - lat) * 111132;
  let height = null, gen = 0;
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
  const able = u => !u.moving && !u.limber && !(u.rout > .5) && !(u.form > .5);
  // on the move but in line and in order: may keep skirmishers firing. onto: it is advancing on that enemy (cavalry then charges and does not fire).
  const roving = u => u.moving && u.kind !== 2 && !(u.rout > .3) && !(u.form > .3), onto = (u, o) => ((u.hx || 0) * (o.qx - o.px) + (u.hz || 0) * (o.qz - o.pz)) / (o.d || 1) > .3;
  const reach = u => u.kind === 2 ? RANGE.guns : u.kind === 1 ? RANGE.cav : RANGE.foot;
  // What u could fire at within the distance R: every enemy with why it passes or fails. ok: 0 passes, 1 out of reach, 2 not in front, 3 behind a friend, 4 out of sight.
  function look(u, list, R) {
    const out = [], nx = Math.sin(u.a), nz = Math.cos(u.a);
    for (const e of list) { if (e.side === u.side || e.lost) continue; const c = near(u, e), d = c[0], dx = c[3] - c[1], dz = c[4] - c[2], dot = (dx * nx + dz * nz) / (d || 1), o = {id: e.id, d, sg: dot < 0 ? -1 : 1, px: c[1], pz: c[2], qx: c[3], qz: c[4], ok: 0, by: null};
      if (d > R) o.ok = 1; else if (u.kind !== 2 && d > 25 && Math.abs(dot) < COS) o.ok = 2; else if ((u.kind !== 2 || d < RANGE.can) && (o.by = masked(u, list, c[1], c[2], c[3], c[4]))) o.ok = 3; else if (d > 25 && !sees(c[1], c[2], c[3], c[4], u.kind === 2 ? RANGE.riseGuns : RANGE.rise)) o.ok = 4;
      out.push(o); }
    return out.sort((a, b) => a.d - b.d);
  }
  // list: [{id, side, kind (0 foot, 1 cavalry, 2 guns), x, z, a (the line's angle in radians), len, moving, limber, rout, form, skirm, hx, hz (its heading when moving)}]
  // Gives for every unit: fire (the line or battery fires), sk (only skirmishers fire), tg (the unit it faces and aims at), d (metres to it),
  // on (every unit its fire falls on), sg (which face of the line is its front: 1 the side sin, cos of its angle points to), ax, az (the way the men aim), and the nearest points (px, pz, qx, qz).
  function solve(list) {
    const out = {}; for (const u of list) u.e = null;
    for (const u of list) { const r = out[u.id] = {fire: false, sk: false, tg: null, d: 0, on: [], sg: 0, ax: 0, az: 0, px: u.x, pz: u.z, qx: 0, qz: 0}; if (!(able(u) || roving(u))) continue;
      let hit = look(u, list, u.moving && !u.kind ? RANGE.skirm : reach(u)).filter(o => !o.ok);
      if (u.moving) { if (u.kind === 1) hit = hit.filter(o => !onto(u, o)); r.sk = hit.length > 0; }
      else if (!hit.length && !u.kind) { hit = look(u, list, RANGE.skirm).filter(o => !o.ok); r.sk = hit.length > 0; } else r.fire = hit.length > 0;
      if (!hit.length) continue; const t = hit[0]; r.tg = t.id; r.d = t.d; r.sg = t.sg; r.on = hit.filter(o => o.sg === t.sg || u.kind === 2).map(o => o.id); if (u.kind === 2) r.on = [t.id];
      r.px = t.px; r.pz = t.pz; r.qx = t.qx; r.qz = t.qz; const l = t.d || 1; r.ax = (t.qx - t.px) / l; r.az = (t.qz - t.pz) / l; if (t.d < 1) { r.ax = Math.sin(u.a) * t.sg; r.az = Math.cos(u.a) * t.sg; } }
    return out;
  }
  // The list for solve from what the page keeps: now[id] = [lat, lng, angle, length], st[id] = the movement engine's state, units = the battle's unit table.
  const from = (now, st, units) => Object.keys(now).map(id => { const p = now[id], s = st?.[id] || {}, U = units[id]; return {id, side: U[0], kind: U[2] || 0, guns: U[2] === 2 ? U[3] || 0 : 0, x: X(p[1]), z: Z(p[0]), a: p[2] * RAD, len: p[3], moving: !!s.moving, limber: !!s.limber || !!s.lost, lost: !!s.lost, rout: s.rout || 0, form: s.form || 0, skirm: s.skirm || 0, hx: s.moving ? s.hx : 0, hz: s.moving ? s.hz : 0}; });
  return {RANGE, solve, look, near, masked, sees, able, roving, onto, reach, from, set height(f) { height = f; gen++; }, get height() { return height; }, get gen() { return gen; }};
})();
