// Walls and fences that a line of battle held, where the map's own fences have to give way to them. Metres, x east, z south.
//
// The stone wall on Pritchard's Lane (Second Kernstown, July 24, 1864). The wall itself is in era.json (era_build.py): about 400 feet along the south side of the lane, from
// just south-east of the house toward the pike, 2.5 to 4 feet high, as the 2024 state register file for the farm has what stands there now (restacked). Its line is repeated
// here only so that the fences can be kept off it; t30.js checks that the two agree.
//   On record: a stone wall on the lane that Harris's brigade fell back to ("a position behind a stone fence, the left extending along a board fence", Col. Thomas M. Harris,
//   Official Records vol. 37 part 1, p. 316; Withers, p. 307; Fitzgerald, p. 304); that it was low, with a rail laid along its top (James E. Taylor's sketches of 1864).
//   Not on record: how far the wall ran in 1864. Jedediah Hotchkiss's map of the 1862 battle draws a dotted line (a fence of some kind) along the north side of the lane from
//   the house to the Valley Pike and heavier dashes south and west of the house; it is too small to settle the side. So the wall is drawn no longer than what still stands.
//   Ours: the board fence on the left of the wall is put along the same side of the lane, from the end of the wall to the pike, where the map had a rail fence as its guess
//   for every lane. Harris gives neither its length nor its place beyond "the left".
// The rail fences the map puts along every road are left out beside the wall, on both sides of the lane: none is on record there, and one ran through the wall itself.
(() => {
  const wall = [[[-3172, 4100.5], [-3167, 4100], [-3150, 4094], [-3125, 4081.5]], [[-3121.5, 4079.7], [-3072, 4055], [-3061, 4051]]];
  const board = [[-3061, 4051], [-3051.9, 4048.4], [-2934.1, 4032.4], [-2841, 4019.4], [-2754.3, 4004.3], [-2545, 3937.8]];
  const near = (l, x, z) => { let best = 1e9; for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], u = c - a, v = d - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); best = Math.min(best, Math.hypot(a + u * t - x, b + v * t - z)); } return best; };
  const line = wall.flat();
  window.HOLD = {
    walls: {pritchard: wall},
    // board fences: drawn by era.js (shape "board" below), and a line of battle dresses on them as on any fence of the field maps (land.js)
    boards: [board],
    // no roadside rail fence here: within 16 m of the wall (both sides of the lane), and where the board fence stands
    bare: (x, z) => x > -3200 && x < -2500 && z > 3900 && z < 4130 && (near(line, x, z) < 16 || near(board, x, z) < 2.5),
  };
  // A post-and-board fence: two posts and four boards to a panel one unit long (era.js stretches it to the panel's length, about 3 m).
  (window.ERA_PARTS ||= []).push({small: ['board'], shapes: shape => ({board: shape(s => {
    for (const x of [-.5, 0]) s.box(x, x + .04, -.4, 1.38, -.055, .055, '#a39c8c', 0);
    for (let i = 0; i < 4; i++) s.box(-.5, .5, .24 + i * .3, .39 + i * .3, .055, .085, i % 2 ? '#b4ad9c' : '#a9a291', 0);
  })})});
})();
