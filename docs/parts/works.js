// The bridge that carried the Charles Town road over the railroad at Stephenson’s Depot. The survey marks it, but its look is a guess. Road along x, in metres.
(window.ERA_PARTS ||= []).push({
  big: ['railbridge', 'depotplat'],
  // Stephenson’s Depot. The survey draws a building in the corner north of the road and west of the track, and that is where it stands (parts/works.py): beside the track and along it,
  // with a plank platform on the side of the rails. Its size and look, and that this building was the depot, are guesses.
  farm([n, kind, x, z], i, kit, D) {
    if (n !== 'Stephenson’s Depot') return false;
    const q = kit.nearest(x, z, D.rail.slice(1).map((p, j) => [...D.rail[j], ...p])), yaw = q[1], side = (x - q[2]) * -Math.sin(yaw) + (z - q[3]) * Math.cos(yaw) > 0 ? -1 : 1;
    kit.build('barn', x, z, yaw, 15, 5, 9.5, kit.COLS.barn, i);
    const px = x - Math.sin(yaw) * side * 6.25, pz = z + Math.cos(yaw) * side * 6.25; kit.put('depotplat', 1500, px, pz, yaw, 1, 1, 1, [1, 1, 1], 0, kit.low(px, pz, yaw, 15, 3));
    return true;
  },
  shapes: (shape, lin) => ({depotplat: shape(s => { s.box(-7.4, 7.4, -1.5, .9, -1.4, 1.4, '#6f5f49', 0); s.box(-7.5, 7.5, .9, 1.05, -1.5, 1.5, '#8d7a5e', 0); }), railbridge: shape(s => {
    const Y = 4, W = '#8d7a5e', D = '#6f5f49', E = '#7d7750', R = '#a8926c', S = '#a39f90';
    for (const k of [1, -1]) { const q = (a, b, c, d, col) => k > 0 ? s.quad(a, b, c, d, col) : s.quad(b, a, d, c, col), n = k * 5, f = k * 32;
      q([n, Y, 3], [f, 0, 3], [f, 0, -3], [n, Y, -3], R); // the ramp, its two banks and a stone abutment
      q([n, -2, 9], [f, -2, 4], [f, 0, 3], [n, Y, 3], E); q([f, -2, -4], [n, -2, -9], [n, Y, -3], [f, 0, -3], E);
      s.box(Math.min(n, n - k), Math.max(n, n - k), -2, Y - .5, -3.4, 3.4, S, 0);
      q([n, -2, 3], [n, Y - .5, 3], [n, -2, 9], [n, -2, 9], S); q([n, Y - .5, -3], [n, -2, -3], [n, -2, -9], [n, -2, -9], S); }
    for (const z of [-2.4, 0, 2.4]) s.box(-5, 5, Y - .5, Y - .12, z - .16, z + .16, D, 0);
    for (let i = 0; i < 18; i++) s.box(-5 + i * .556, -5 + i * .556 + .5, Y - .12, Y + .02, -3.1, 3.1, i % 2 ? W : '#9a876a', 0);
    for (const z of [-3, 3]) { for (const x of [-5, -2.5, 0, 2.5, 5]) s.box(x - .08, x + .08, Y - .3, Y + 1.15, z - .08, z + .08, D, 0); s.box(-5.1, 5.1, Y + 1.05, Y + 1.17, z - .07, z + .07, W, 0); s.box(-5.1, 5.1, Y + .5, Y + .6, z - .05, z + .05, W, 0); }
  })}),
  marks: {railbridge(m, kit) { kit.put('railbridge', 1500, m.x, m.z, m.yaw, 1, 1, 1, [1, 1, 1], 0, kit.H(m.x, m.z)); return 8; }},
});
