// The acted battlefield scenes of the other stories, for scene.js. The same rules as in scenes-town.js: what the sources tell is named at each scene; the exact spots and minutes, numbers, faces and gestures are ours.
window.SCENES ||= {};
// A stretch of a scene from second a to b is played between a and c instead, and all that follows comes sooner.
const closer = (id, a, b, c) => { const S = SCENES[id], f = t => t <= a ? t : t >= b ? t - b + c : a + (t - a) * (c - a) / (b - a); for (const o of [...S.people || [], ...S.bodies || [], ...S.wagons || []]) { for (const k of o.track) k[0] = f(k[0]); for (const k of o.fall || []) { k[0] = f(k[0]); k[1] = f(k[1]); } for (const q of ['from', 'to', 'hush']) if (o[q] != null) o[q] = f(o[q]); } for (const o of S.flags || []) o.by.forEach(k => { k[0] = f(k[0]); }); for (const l of Object.values(S.cams)) l.forEach(k => { k[0] = f(k[0]); }); };
// ======== Out of the forts by night ========
// Milroy's report and the 12th West Virginia's history: about 9 p.m. Milroy, Elliott, Ely and McReynolds; guns spiked, harness cut, axles and wheels sawed. Where in the fort they talked isn't recorded.
SCENES.council63 = {
  stars: 34,
  hide: ['mil', 'o122'], fires: [{at: [-962, -2013]}],
  people: [
    {id: 'mil', k: 'u', officer: 1, seed: .101, name: 'Gen. Milroy', track: [[0, [-962.4, -2015.2], 'officer', 170], [5, null, 'give', 170], [12, null, 'officer', 170], [22, null, 'point', 60], [30, null, 'officer', 170]]},
    {k: 'u', officer: 1, seed: .18, name: 'Gen. Elliott', track: [[0, [-959.8, -2013.9], 'easy', 250], [13, null, 'plead', 250], [20, null, 'easy', 250], [34, null, 'offwalk'], [60, [-940, -1990], 'easy', 120]]},
    {k: 'u', officer: 1, seed: .302, name: 'Col. Ely', track: [[0, [-960, -2011.4], 'easy', 320], [16, null, 'give', 320], [24, null, 'easy', 320], [36, null, 'offwalk'], [62, [-945, -1984], 'easy', 120]]},
    {k: 'u', officer: 1, seed: .026, name: 'Col. McReynolds', track: [[0, [-963.8, -2011.2], 'easy', 30], [18, null, 'plead', 30], [26, null, 'easy', 30], [38, null, 'offwalk'], [64, [-985, -1990], 'easy', 220]]},
    ...[[-972, -2020, 300, .2], [-974.4, -2018.6, 120, .5], [-976, -2024, 200, .8], [-969, -2023, 260, .35], [-978, -2016, 60, .66]].map(([x, z, f, seed], i) => ({k: 'u', plain: 1, seed, track: [[0, [x + 9, z + 7], 'walk'], [10 + i, [x, z], i % 2 ? 'tend' : 'hold', f], [30, null, i % 2 ? 'hold' : 'tend', f]]})),
    {k: 'u', seed: .44, track: [[0, [-955, -2019], 'guard', 30]]}],
  cams: {main: [[0, {at: [-961.8, -2013.2], d: 12, yaw: 320, p: 11}], [18, {at: [-961.8, -2013.4], d: 8.5, yaw: 345, p: 9, cut: 12}], [36, {at: [-972, -2019], d: 13, yaw: 318, p: 11, cut: 8}]]}
};
// Walker, p. 113, and the 12th West Virginia's history: out in the dark without wagons or guns, not a loud word, teamsters riding their cut-loose horses, Milroy along the column telling the men to push on.
SCENES.leave = {
  clear: [[1556, -4010, 45]],
  stars: 34,
  hide: ['ely', 'mcr', 'p87', 'mp', 'o122'],
  bodies: [{k: 'u', n: 168, ranks: 42, gap: .8, deep: 1.15, seed: 7, loose: .3, track: [[0, [1543, -3990.6], 'march', 55], [100, [1658, -4070.6], 'march', 55]]}],
  people: [
    {id: 'mil', k: 'uc', seed: .101, name: 'Gen. Milroy', track: [[0, [1507, -3975], 'trot'], [14, [1541, -3999], 'walk'], [24, [1555, -4008.6], 'urge', 110], [34, null, 'walk'], [70, [1598, -4039], 'urge', 120]]},
    {k: 'uc', seed: .36, track: [[0, [1502, -3972], 'trot'], [15, [1536, -3996], 'walk'], [26, [1550, -4005.6], 'stand', 100], [35, null, 'walk'], [72, [1593, -4036], 'stand', 100]]},
    ...[0, 1, 2, 3].map(i => ({k: 'uc', bare: i === 2 ? 1 : 0, seed: [.22, .41, .63, .07][i], track: [[0, [1476 - i * 4.4, -3942 + i * 3 - (i % 2) * 1.4], 'walk'], [110, [1596 - i * 4.4, -4026 + i * 3 - (i % 2) * 1.4], 'walk', 55]]})),
    {id: 'wal', k: 'r', folk: 1, seed: .26, name: 'Chaplain William Walker', track: [[0, [1531, -3978.6], 'walk'], [100, [1645, -4058.5], 'walk', 55]]}],
  cams: {main: [[0, {at: [1533, -3984], d: 20, yaw: 350, p: 10}], [20, {at: [1553, -4004], d: 12, yaw: 335, p: 9, cut: 9}], [40, {on: 'wal', d: 11, yaw: 338, p: 8, cut: 9}]]}
};
// The gun on the bridge. Johnson's and Steuart's reports, McKim pp. 149-152, Walker pp. 114-116: a piece on the bridge, bayonets in the railroad cut below it, four attempts; Johnson on horseback "waving the big cane which he carried instead of a sword"; McKim rides up, leaves his horse,
// takes canister from the caisson and serves the gun with Morgan and the last gunner; the 18th Connecticut comes up the crossroad and through the woods, in the gray dawn, and says it silenced the battery. The gun itself is the battle's own.
{ const P = (d, w) => [4212.2 + .96 * d - .279 * w, -5643.5 + .279 * d + .96 * w]; // d metres east along the crossroad from the middle of the bridge, w metres south of it
SCENES.bridge = {
  stars: 34, hour: 4.45, hide: ['ely', 'p87', 'o123', 'mil', 'joh', 'v10', 'o122', 'bg'],
  clear: [[4150, -5670, 90], [4240, -5632, 40]], rise: [{x: 4212.2, z: -5643.5, a: 16.2, top: 4, near: 5, far: 32, wide: 3.3}],
  guns: [{k: 'cg', at: P(-.6, 0), face: 286, shots: [6, 15, 20, 25.5, 31, 61, 66.5, 72, 77.5]}, {k: 'cg', at: P(40, 24), face: 290, shots: [9, 18, 29, 40, 63, 70, 79]}],
  bodies: [
    {k: 'c', n: 84, ranks: 2, gap: 1, seed: 4, lag: 1.5, fall: [[14, 90, .07]], track: [[-30, P(3, 44), 'kneelfire', 286]]},
    {k: 'c', n: 84, ranks: 2, gap: 1, seed: 14, lag: 1.5, fall: [[14, 90, .07]], track: [[-30, P(3, -44), 'kneelfire', 286]]},
    {id: 'ct', k: 'u', n: 110, ranks: 3, gap: .95, seed: 9, lag: 1.6, fall: [[17, 30, .14], [60, 76, .2]], track: [[0, P(-142, 0), 'march', 106], [9, P(-131, 0), 'charge', 106, {fan: 4}], [24, P(-68, 0), 'fire', 106], [32, null, 'run', 286, {fan: 16, mix: ['run', 'low', 'bolt']}], [46, P(-124, 0), 'march', 106], [55, P(-114, 0), 'charge', 106, {fan: 4}], [70, P(-49, 0), 'fire', 106], [78, null, 'run', 286, {fan: 24, mix: ['run', 'bolt', 'low']}], [98, P(-130, 0), 'stand', 286]]}],
  people: [
    {id: 'ens', k: 'u', seed: .31, track: [[0, P(-139, -1), 'carrywalk', 106], [9, P(-128, -1), 'carrywalk'], [24.5, P(-65, -1), 'carry', 106], [32.5, null, 'carrywalk'], [47, P(-121, -1), 'carrywalk'], [55.5, P(-111, -1), 'carrywalk'], [71, P(-46, -1), 'carry', 106], [78.5, null, 'carrywalk'], [98, P(-128, -1), 'carry', 286]]},
    {id: 'ely', k: 'u', officer: 1, seed: .302, name: 'Col. Ely', track: [[0, P(-137, 3), 'offwalk'], [9, P(-126, 3), 'run'], [24.5, P(-64, 4), 'point', 106], [32.5, null, 'run'], [46, P(-119, 3), 'officer', 106], [54.5, null, 'run'], [70.5, P(-45, 4), 'point', 106], [78.5, null, 'run'], [98, P(-126, 3), 'officer', 106]]},
    {id: 'joh', k: 'cc', seed: .082, name: 'Gen. Edward Johnson', track: [[0, P(22, 40), 'urge', 290], [10, null, 'trot'], [24, P(38, 2), 'urge', 290], [34, null, 'trot'], [50, P(24, -44), 'urge', 286], [60, null, 'gallop'], [70, P(40, -6), 'urge', 286]]},
    {id: 'mck', k: 'cc', seed: .038, name: 'Lt. Randolph McKim', to: 47, track: [[0, P(96, 14), 'walk'], [30, P(88, 12), 'stand', 286], [37, null, 'gallop'], [46, P(34, 7), 'stand', 286]]},
    {k: 'cc', seed: .038, from: 47, track: [[47, P(34, 7), 'empty', 286]]},
    {id: 'mck2', k: 'c', officer: 1, seed: .038, name: 'Lt. Randolph McKim', from: 47, track: [[47, P(33.8, 6.6), 'urge', 286, {lift: 1, rise: 0}], [48, P(33, 5.4), 'run'], [49.6, P(33.4, 2), 'tend', 90], [52.5, null, 'run'], [59.5, P(2.2, 1.5), 'give', 286], [63, null, 'urge', 286], [68, null, 'give', 286], [74, null, 'urge', 286], [86, null, 'easy', 286]]},
    {k: 'c', officer: 1, seed: .157, name: 'Lt. John Morgan', from: 40, track: [[40, P(40, -3), 'run'], [51, P(1.6, -1.6), 'hold', 300], [62, null, 'give', 300], [72, null, 'hold', 300]]},
    {id: 'con', k: 'c', officer: 1, seed: .33, name: 'Lt. C. S. Contee', track: [[0, P(5.4, 1.9), 'point', 286], [30, null, 'officer', 286], [40, null, 'knees', 286], [43, null, 'sit', 286]]},
    {k: 'c', plain: 1, seed: .61, name: 'The last gunner', hush: 999, track: [[0, P(-1.9, -1.4), 'hold', 16], [50, null, 'hold', 30]]},
    {k: 'c', plain: 1, seed: .7, track: [[0, P(-1.8, 1.4), 'give', 196], [20, null, 'fall1', 196]]}, {k: 'c', plain: 1, seed: .2, track: [[0, P(3, -1.9), 'hold', 286], [27, null, 'sink', 286]]}, {k: 'c', plain: 1, seed: .8, track: [[0, P(4, .2), 'give', 286], [34, null, 'fall0', 286]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {at: P(1, 0), d: 15, yaw: 318, p: 9, up: 3.6}], [16, {at: P(-6, 0), d: 21, yaw: 294, p: 9, up: 4, cut: 9}], [36, {on: 'mck', d: 14, yaw: 290, p: 9, cut: 5}], [48, {on: 'mck2', d: 11, yaw: 305, p: 9, up: 1.5, cut: 5}], [60, {at: P(0, 0), d: 11, yaw: 312, p: 9, up: 3.8, cut: 5}], [69, {at: P(-6, 0), d: 18, yaw: 290, p: 9, up: 4, cut: 6}]],
    union: [[0, {on: 'ely', d: 17, yaw: 96, p: 10}], [30, {on: 'ely', d: 20, yaw: 92, p: 11, cut: 8}], [44, {on: 'ely', d: 13, yaw: 124, p: 10, cut: 8}], [58, {on: 'ely', d: 15, yaw: 104, p: 9, cut: 6}]],
    johnson: [[0, {on: 'joh', d: 12, yaw: 275, p: 9}], [34, {on: 'joh', d: 15, yaw: 265, p: 10, cut: 9}], [66, {on: 'joh', d: 13, yaw: 290, p: 10, cut: 8}]]}
}; }
// Walker p. 117, and Johnson's report: a rubber blanket, its white side to the enemy; not seen at first, or not heeded, and the fire went on for a little while.
SCENES.blanket = {
  stars: 34,
  hide: ['ely', 'o123', 'wal'],
  bodies: [
    {k: 'u', n: 84, ranks: 4, gap: 1.2, open: 1.2, seed: 6, lag: 2.4, fall: [[2, 24, .1]], track: [[0, [3426, -5890], 'kneelfire', 70], [20, null, 'duck', 70], [34, null, 'yield', 70], [90, null, 'yield', 70]]},
    {k: 'c', n: 110, ranks: 2, gap: 1, seed: 8, lag: 1.5, track: [[0, [3520, -5932], 'fire', 246], [27, null, 'march', 246], [60, [3454, -5902], 'stand', 246]]},
    {k: 'c', n: 60, ranks: 2, gap: 1, seed: 18, lag: 1.5, track: [[0, [3462, -5806], 'fire', 335], [29, null, 'march', 335], [55, [3444, -5858], 'stand', 335]]}],
  people: [
    {id: 'ely', k: 'u', officer: 1, seed: .302, name: 'Col. Ely', track: [[0, [3428, -5884], 'officer', 70], [7, null, 'tend', 70], [11, null, 'urge', 70], [34, null, 'carry', 70], [50, null, 'easy', 70]]},
    {id: 'bl', k: 'u', seed: .5, track: [[0, [3431, -5886.5], 'duck', 70], [9, null, 'carry', 70]]},
    {k: 'c', officer: 1, seed: .47, name: 'A Confederate officer', track: [[0, [3512, -5922], 'point', 246], [26, null, 'urge', 246], [32, null, 'offwalk'], [62, [3434, -5889], 'give', 260], [75, null, 'officer', 260]]}],
  flags: [{kind: 'white', from: 10, by: [[0, 'bl']]}],
  cams: {main: [[0, {at: [3432, -5889], d: 18, yaw: 40, p: 11}], [14, {at: [3431, -5887], d: 11, yaw: 20, p: 9, cut: 8}], [34, {at: [3438, -5889], d: 21, yaw: 52, p: 11, cut: 10}]]}
};
// ======== Winchester's war ========
// First Kernstown. Hotchkiss's map and the reports: Tyler's regiments packed one behind another, the Virginians first at the wall. Worsham pp. 67-68: his company at a fence on the right, kneeling, then standing, then sitting on the top rail, until every cartridge was gone; Jackson: "Then go back and give them the bayonet."
SCENES.ridge = {
  stars: 34,
  hide: ['v2', 'v27', 'v4', 'v33', 'v21', 'tyl', 'ir'],
  walls: [{line: [[-4900, 3128], [-4838, 3142], [-4746, 3163], [-4702, 3173]]}], fences: [{line: [[-4690, 3177], [-4655, 3216], [-4632, 3246]]}],
  bodies: [
    {k: 'c', n: 110, ranks: 2, gap: 1, seed: 4, lag: 2, fall: [[20, 90, .08]], track: [[0, [-4818, 3184], 'run', 13], [9, [-4811, 3150.6], 'kneelfire', 13], [70, null, 'run', 193, {fan: 14, mix: ['run', 'march', 'low']}], [95, [-4825, 3215], 'march', 193]]},
    {k: 'c', n: 60, ranks: 2, gap: 1, seed: 11, lag: 2, fall: [[20, 90, .08]], track: [[0, [-4740, 3200], 'run', 13], [10, [-4733, 3169], 'kneelfire', 13], [74, null, 'run', 193, {fan: 14, mix: ['run', 'march', 'low']}], [98, [-4750, 3235], 'march', 193]]},
    {k: 'c', n: 46, ranks: 1, gap: 1.2, seed: 17, lag: 2, fall: [[20, 90, .08]], track: [[0, [-4664, 3211], 'kneelfire', 48], [26, null, 'fire', 48], [72, null, 'march', 230], [100, [-4690, 3233], 'march', 230]]},
    ...[0, 1, 2].map(i => ({k: 'u', n: 120, ranks: 5, gap: .9, seed: 21 + i, lag: 1.6, fall: [[16, 70, .16 - i * .05]], track: [[0, [-4838 + i * 42, 3018 - i * 16], 'march', 190], [13, [-4843 + i * 42, 3046 - i * 14], 'run', 190], [22, [-4850 + i * 42, 3088 - i * 12], 'fire', 190], [42, null, 'march', 10], [52, [-4848 + i * 42, 3074 - i * 12], 'fire', 190]]})),
    {k: 'u', n: 70, ranks: 3, gap: .95, seed: 31, lag: 2, fall: [[18, 80, .3]], track: [[0, [-4588, 3152], 'march', 228], [18, [-4606, 3168], 'fire', 228]]}],
  people: [
    {id: 'ens', k: 'u', seed: .3, track: [[0, [-4806, 3014], 'carrywalk'], [22, [-4818, 3088], 'carry', 190]]}, {id: 'en2', k: 'u', seed: .62, track: [[0, [-4584, 3149], 'carrywalk'], [18, [-4603, 3165.5], 'carry', 228]]},
    {id: 'ec', k: 'c', seed: .44, track: [[0, [-4792, 3186], 'carrywalk'], [9.5, [-4784, 3157], 'carry', 13], [71, null, 'carrywalk'], [96, [-4795, 3225], 'carry', 193]]},
    {id: 'wor', k: 'c', seed: .46, name: 'John Worsham', track: [[0, [-4661, 3213.4], 'kneelfire', 48], [20, null, 'fire', 48], [72, null, 'march'], [84, [-4674, 3226], 'stand', 200], [93, null, 'march'], [110, [-4690, 3240], 'march', 230]]},
    {id: 'jac', k: 'cc', seed: .022, name: 'Gen. Jackson', from: 70, track: [[70, [-4712, 3262], 'gallop'], [80, [-4677, 3231], 'urge', 45], [90, null, 'gallop'], [99, [-4662, 3204], 'urge', 20]]},
    {k: 'c', seed: .71, track: [[0, [-4667, 3206.6], 'kneelfire', 48], [24, null, 'fire', 48], [72, null, 'run'], [79, [-4675.6, 3227.6], 'plead', 200], [91, null, 'run'], [100, [-4666, 3212], 'stand', 48]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}, {kind: 'union', by: [[0, 'en2']]}, {kind: 'bars', by: [[0, 'ec']]}],
  cams: {main: [[0, {at: [-4812, 3140], d: 34, yaw: 340, p: 12}], [16, {at: [-4811, 3144], d: 20, yaw: 350, p: 10, cut: 10}], [38, {at: [-4800, 3148], d: 24, yaw: 58, p: 9, cut: 12}], [68, {at: [-4812, 3165], d: 30, yaw: 20, p: 12, cut: 10}]],
    worsham: [[0, {on: 'wor', d: 9, yaw: 30, p: 9}], [26, {on: 'wor', d: 13, yaw: 70, p: 9, cut: 10}], [50, {on: 'wor', d: 9, yaw: 22, p: 9, cut: 10}], [76, {at: [-4675.5, 3228], d: 11, yaw: 350, p: 9, cut: 6}]]}
};
// First Winchester. Worsham pp. 86-87: Taylor in front on horseback, sword in hand, turning in his saddle to see that the line was up; up the hill in perfect order, not firing a shot; halfway, the order to charge, and over the stone wall.
SCENES.bowers = {
  stars: 34,
  hide: ['tay', 'gr', 'cam', 'v23', 'v10', 'win', 'v5'],
  walls: [{line: [[-1672, 330], [-1610, 378], [-1560, 424]]}],
  bodies: [
    {k: 'c', n: 200, ranks: 2, gap: .85, seed: 5, lag: .8, fall: [[12, 60, .09]], track: [[0, [-1712, 502], 'march', 38], [44, [-1671, 449.5], 'charge', 38, {fan: 3}], [64, [-1617, 380.5], 'charge', 38], [78, [-1578, 331], 'charge', 38]]},
    {k: 'u', n: 120, ranks: 2, gap: 1, seed: 9, lag: 1.6, fall: [[20, 60, .06]], track: [[-20, [-1612, 373], 'fire', 218], [56, null, 'run', 40, {fan: 26, mix: ['run', 'bolt', 'run', 'low']}], [92, [-1510, 245], 'run', 40]]}],
  people: [
    {id: 'tay', k: 'cc', seed: .156, name: 'Gen. Richard Taylor', track: [[0, [-1702, 489], 'walk'], [18, [-1685.5, 467.6], 'walk', 38, {look: 130}], [42, [-1663, 438.6], 'urge', 38], [45, null, 'trot'], [64, [-1611, 372], 'gallop'], [78, [-1562, 310], 'urge', 38]]},
    {id: 'e1', k: 'c', seed: .44, track: [[0, [-1711, 498.5], 'carrywalk'], [44, [-1670, 446], 'carrywalk'], [64, [-1615.5, 377], 'carrywalk'], [78, [-1577, 327.6], 'carry', 38]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, [-1609, 370.5], 'carry', 218], [56, null, 'carrywalk'], [92, [-1507, 242], 'carry', 40]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}, {kind: 'battle', by: [[0, 'e1']]}],
  cams: {main: [[0, {on: 'tay', d: 24, yaw: 300, p: 9}], [20, {on: 'tay', d: 13, yaw: 330, p: 7, cut: 10}], [44, {on: 'tay', d: 27, yaw: 345, p: 11, cut: 8}], [62, {at: [-1614, 378], d: 30, yaw: 320, p: 12, cut: 9}]],
    wall: [[0, {at: [-1636, 358], d: 14, yaw: 200, p: 9}], [40, {at: [-1632, 362], d: 18, yaw: 214, p: 9, cut: 12}], [60, {at: [-1612, 372], d: 32, yaw: 228, p: 12, cut: 8}]]}
};
// West Fort, June 14, 1863: Early's report and the histories: Hays's men out of the woods after 45 minutes of guns, across the open ground and over the walls, the gunners fighting for their guns.
SCENES.westfort = {
  stars: 34,
  hide: ['hay', 'l58', 'wes', 'smi'],
  bodies: [
    {k: 'c', n: 200, ranks: 2, gap: .8, seed: 5, lag: 1.6, fall: [[10, 50, .08]], track: [[0, [-2262, -2818], 'march', 88], [14, [-2243, -2817], 'charge', 88, {fan: 5}], [44, [-2136, -2815], 'charge', 88], [60, [-2092, -2812], 'fire', 80]]},
    {k: 'u', n: 70, ranks: 1, gap: 1.05, seed: 9, lag: 1.6, fall: [[16, 50, .14]], track: [[-20, [-2124, -2812], 'fire', 268], [42, null, 'run', 90, {fan: 34, mix: ['run', 'bolt', 'low', 'run']}], [78, [-2010, -2800], 'run', 90]]}],
  people: [
    {id: 'hay', k: 'c', officer: 1, seed: .078, name: 'Gen. Harry Hays', track: [[0, [-2254, -2822], 'offwalk'], [14, [-2236, -2821], 'run'], [44, [-2131, -2818], 'run'], [56, [-2094, -2815], 'urge', 80]]},
    {id: 'e1', k: 'c', seed: .44, track: [[0, [-2259, -2812], 'carrywalk'], [14, [-2240, -2811], 'carrywalk'], [44, [-2133, -2809], 'carrywalk'], [57, [-2097, -2806], 'carry', 80]]}],
  flags: [{kind: 'battle', by: [[0, 'e1']]}],
  cams: {main: [[0, {on: 'hay', d: 20, yaw: 60, p: 10}], [30, {on: 'hay', d: 24, yaw: 78, p: 12, cut: 12}], [54, {at: [-2100, -2812], d: 30, yaw: 62, p: 15, cut: 9}]]}
};
// Star Fort, June 1863. The Park Service and others: Black residents, free and enslaved, fled to the forts for protection. Who they were, and how many came together, no source read here tells.
SCENES.refuge = {
  stars: 34,
  people: [
    ...[[0, 0, 'l', .15, 1], [1.5, .8, 'b', .3, 1], [.6, 2.1, 'l', .5, .62], [2.3, 2.3, 'b', .62, .55], [-3.6, 3.4, 'b', .12, 1], [-2.4, 4.3, 'l', .32, .7], [-5.6, 7.2, 'l', .02, 1], [-4.2, 8, 'b', .22, .98], [-8.5, 10, 'l', .25, 1], [-7, 11.2, 'b', .74, .6], [-10.4, 14, 'b', .05, 1]].map(([dx, dz, k, seed, s], i) => ({id: 'f' + i, k, folk: 1, seed, s, track: [[0, [-303 + dx, -2806 + dz], 'walk'], [62 + i * .9, [-322 + dx * .6, -2880 + dz * .6], i % 3 ? 'easy' : 'hold', 345]]})),
    {k: 'u', seed: .42, track: [[0, [-315, -2884], 'guard', 170], [50, null, 'point', 345]]}, {k: 'u', seed: .8, track: [[0, [-327, -2882], 'stand', 165]]},
    {k: 'u', officer: 1, seed: .2, name: 'A Union officer', track: [[0, [-321, -2889], 'officer', 170], [52, null, 'give', 165]]}],
  cams: {main: [[0, {on: 'f0', d: 14, yaw: 335, p: 10}], [28, {on: 'f0', d: 11, yaw: 20, p: 9, cut: 14}], [52, {at: [-320, -2882], d: 18, yaw: 345, p: 12, cut: 10}]]}
};
// Hayes's letter of September 21, 1864: a deep creek with high banks and a muddy bottom; his horse plunged in and stuck fast; he got over on foot, one of the first. Worsham and Gordon's men were on the far side.
SCENES.creek = {
  hide: ['duv', 'gor', 'bz'], clear: [[2628, -2684, 75]],
  bodies: [
    {k: 'u', n: 150, ranks: 3, gap: 1.2, open: 1.4, seed: 7, lag: 3.5, fall: [[12, 60, .1]], track: [[0, [2728, -2744], 'run', 240], [19, [2659, -2704], 'low', 240, {mix: ['low', 'crawl', 'low', 'duck']}], [44, [2634, -2690], 'run', 240, {mix: ['run', 'low', 'run']}], [68, [2602, -2671], 'fire', 240]]},
    {k: 'c', n: 90, ranks: 2, gap: 1, seed: 12, lag: 2, fall: [[10, 60, .1]], track: [[-20, [2530, -2630], 'fire', 60], [58, null, 'run', 240, {fan: 20, mix: ['run', 'low', 'bolt']}], [90, [2450, -2585], 'run', 240]]}],
  people: [
    {id: 'hay', k: 'uc', seed: .024, name: 'Col. Rutherford B. Hayes', to: 27, track: [[0, [2720, -2739], 'trot'], [5, [2707, -2731], 'gallop'], [14, [2650, -2697.5], 'rear', 240, {lift: -.35}], [16.5, null, 'urge', 240, {lift: -.75}]]},
    {k: 'uc', seed: .024, from: 27, track: [[27, [2650, -2697.5], 'empty', 240, {lift: -.75}], [70, null, 'empty', 220, {lift: -.75}]]},
    {id: 'hay2', k: 'u', officer: 1, seed: .082, name: 'Col. Rutherford B. Hayes', from: 27, track: [[27, [2648, -2696.6], 'crawl', null, {lift: -.2}], [43, [2636, -2689.6], 'getup', 240], [46, null, 'urge', 60], [54, null, 'run'], [68, [2606, -2672], 'point', 240]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, [2730, -2749], 'carrywalk'], [22, [2660, -2709], 'carrywalk', 240], [48, [2638, -2695], 'carrywalk'], [70, [2608, -2677], 'carry', 240]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {on: 'hay', d: 18, yaw: 262, p: 10}], [13, {at: [2650, -2696.5], d: 12, yaw: 300, p: 12, cut: 6}], [44, {on: 'hay2', d: 13, yaw: 290, p: 10, cut: 7}], [60, {at: [2604, -2674], d: 28, yaw: 262, p: 13, cut: 8}]]}
};
// The charge at 5 o'clock, September 19, 1864: sabers, several brigades abreast, over Fort Collier's ground and into the end of the line. Worsham pp. 259-261: Gordon, "Right here"; "Men, form on the colors of the 21st"; he is hit in the knee, and two comrades carry him off.
SCENES.charge = {
  hide: ['low', 'dev', 'cus', 'bre'],
  bodies: [
    {k: 'uc', n: 84, ranks: 3, gap: 1.9, deep: 4.5, seed: 4, lag: 1.1, fall: [[14, 30, .06]], track: [[0, [748, -2560], 'trot', 192], [8, [743, -2528], 'gallop', 192], [34, [690, -2268], 'gallop', 200], [46, [652, -2160], 'gallop', 200]]},
    {k: 'uc', n: 60, ranks: 3, gap: 1.9, deep: 4.5, seed: 14, lag: 1.2, fall: [[16, 32, .06]], track: [[0, [822, -2585], 'trot', 195], [9, [815, -2550], 'gallop', 195], [38, [748, -2270], 'gallop', 202], [50, [704, -2165], 'gallop', 202]]},
    {k: 'c', n: 100, ranks: 2, gap: 1, seed: 8, lag: 1.4, fall: [[20, 40, .16]], track: [[-20, [694, -2262], 'fire', 15], [31, null, 'run', 200, {fan: 30, mix: ['run', 'bolt', 'yieldwalk', 'run']}], [75, [640, -2110], 'run', 200]]}],
  people: [
    {id: 'off', k: 'uc', seed: .099, track: [[0, [744, -2538], 'trot', 192], [7, [739, -2510], 'gallop'], [33, [685, -2252], 'gallop'], [46, [646, -2140], 'urge', 200]]},
    {id: 'gui', k: 'uc', seed: .2, track: [[0, [748, -2541], 'trot', 192], [7.2, [743, -2513], 'gallop'], [33.4, [689, -2254], 'gallop'], [46.5, [650, -2143], 'stand', 200]]}],
  flags: [{kind: 'guidon', by: [[0, 'gui']]}],
  cams: {main: [[0, {on: 'off', d: 24, yaw: 336, p: 7}], [18, {on: 'off', d: 30, yaw: 318, p: 8, cut: 9}], [31, {at: [692, -2242], d: 56, yaw: 288, p: 9, cut: 5}]]}
};
SCENES.colors = {
  hide: ['gor', 'tho'],
  bodies: [
    {k: 'c', n: 90, ranks: 2, gap: .85, seed: 4, lag: 5, fall: [[40, 90, .12]], track: [[0, [590, -1742], 'run', null, {mix: ['run', 'march', 'run']}], [14, [620, -1782], 'stand', 52], [36, null, 'fire', 52]]},
    {k: 'u', n: 150, ranks: 2, gap: .9, seed: 9, lag: .9, fall: [[38, 90, .14]], track: [[0, [850, -1962], 'march', 232], [60, [778, -1905], 'march', 232], [70, [766, -1896], 'fire', 232]]}],
  people: [
    {id: 'gor', k: 'cc', seed: .024, name: 'Gen. John B. Gordon', track: [[0, [586, -1802], 'trot'], [9, [612, -1783], 'urge', 60], [22, null, 'walk'], [30, [604, -1764], 'stand', 60]]},
    {id: 'cum', k: 'c', seed: .44, name: 'Color-bearer Cumbia', track: [[0, [592, -1752], 'carrywalk'], [13, [621, -1786], 'carrywalk'], [18, [624.6, -1788.8], 'carry', 52]]},
    {id: 'wor', k: 'c', seed: .46, name: 'Sgt. John Worsham', track: [[0, [598, -1744], 'run'], [13, [617.6, -1781], 'stand', 52], [36, null, 'point', 52], [41, null, 'hurt', 52], [42, null, 'tend', 52], [47, null, 'sink', 52], [56, null, 'hurt', 225], [57, null, 'hurt'], [84, [596, -1763], 'hurt', 225]]},
    ...[[-.75, .5, .27], [.75, -.5, .71]].map(([x, z, seed]) => ({k: 'c', plain: 1, seed, track: [[0, [600 + x * 4, -1742 + z * 4], 'run'], [14, [615 + x * 3, -1779 + z * 3], 'easy', 52], [48, null, 'walk'], [50, [617.6 + x, -1781 + z], 'tend', 52], [56, null, 'bear', 225], [57, null, 'bear'], [84, [596 + x, -1763 + z], 'bear', 225]]}))],
  flags: [{kind: 'battle', by: [[0, 'cum']]}],
  cams: {main: [[0, {at: [608, -1772], d: 22, yaw: 30, p: 11}], [18, {at: [620, -1784], d: 12, yaw: 20, p: 9, cut: 10}], [40, {on: 'wor', d: 9, yaw: 70, p: 10, cut: 6}]]}
};
// The long stand at the wall, two hours in life, is short here.
closer('ridge', 28, 70, 40);
