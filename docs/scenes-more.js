// More acted scenes of the five stories, for scene.js. Places are metres east and south of 39.18 N, 78.16 W; times are seconds of each scene's own clock; facings are compass bearings.
// What the sources tell is named at each scene. Ours everywhere: the exact spots and minutes, how many people stand for a crowd or a regiment, their faces, clothes, horses and gestures. Talk that took place indoors is shown at the door or in the yard.
window.SCENES ||= {};
{
const sin = a => Math.sin(a * Math.PI / 180), cos = a => Math.cos(a * Math.PI / 180);
// A place d metres on from p along bearing b, and w metres to the right of that line.
const from = (p, b) => (d, w = 0) => [p[0] + sin(b) * d + cos(b) * w, p[1] - cos(b) * d + sin(b) * w];
// Loudoun Street below Piccadilly: d metres north of the courthouse lane, w metres right of the middle as one looks north (bearing 16).
const ST = from([-465, -528], 16.2);
// Onlookers who stand where they are: [d, w, kind, size, seed, act, facing]
const crowd = (F, l) => l.map(([d, w, k, s, seed, act, face]) => ({k, folk: /[uc]/.test(k) ? 0 : 1, plain: /[uc]/.test(k) ? 1 : 0, s, seed, track: [[0, F(d, w), act, face]]}));

// The men about a gun at p that points along bearing b.
const gunners = (p, b, k, seed) => { const F = from(p, b); return [[.5, -1.5, 'stand', 90], [.4, 1.5, 'give', -90], [-1.5, 1.35, 'hold', -60], [-2.9, -1.9, 'easy', 0], [-3.4, .5, 'point', 0]].map(([d, w, act, turn], i) => ({k, plain: 1, seed: (seed + i * .17) % 1, track: [[0, F(d, w), act, (b + turn + 360) % 360]]})); };

// ======== Our war home ========
// Dabney, 1866, pp. 255-256: by railroad the same day, with his staff; "some militia" and a few companies of poorly armed cavalry. The Taylor Hotel: the state's history of the hotel. His arrival at the door is ours.
SCENES.arrive = {
  wagons: [{id: 'coach', driver: 'h', track: [[0, [-464, -528], 'walk'], [13, [-446.5, -566], 'stand', 25], [34, [-446.5, -566], 'walk'], [62, [-436.5, -622], 'stand', 16]]}],
  people: [
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-446.06, -566.13], 'ride', 25, {on: 'coach', f: .3, r: .35, lift: .95}], [15.2, [-446.99, -564.69], 'offwalk', 205, {lift: .95, rise: .45}], [16.2, [-447.31, -564.23], 'offwalk', 205, {lift: .45, rise: 0}], [17, [-447.59, -563.86], 'offwalk'], [21, [-451.4, -563.4], 'easy', 250], [34, null, 'offwalk'], [41, [-454.2, -569.3], 'officer', 110], [46, null, 'easy', 110]]},
    {k: 'c', officer: 1, seed: .65, track: [[0, [-446.69, -566.42], 'ride', 25, {on: 'coach', f: .3, r: -.35, lift: .95}], [17.4, [-447.18, -564.77], 'offwalk', 205, {lift: .95, rise: .45}], [18.2, [-447.50, -564.31], 'offwalk', 205, {lift: .45, rise: 0}], [19, [-447.87, -563.99], 'offwalk'], [22, [-449.2, -561.6], 'easy', 250]]},
    {k: 'v', folk: 1, seed: .44, gear: 'none', track: [[0, [-453.8, -567.4], 'easy', 110], [18, null, 'walk'], [22, [-448.2, -565.6], 'tend', 110], [25, null, 'walk', null, {gear: 'trunk'}], [30, [-454.6, -570.4], 'easy', 300, {gear: 'trunk'}]]},
    {k: 'c', officer: 1, seed: .33, name: 'A militia officer', track: [[0, [-454.6, -560], 'easy', 90], [19, null, 'offwalk'], [21.6, [-453.1, -562], 'officer', 120], [33, null, 'point', 196], [37, null, 'easy', 200]]},
    ...[[-463.4, -549.5, .18], [-463.9, -547.9, .46], [-464.3, -546.3, .63], [-464.8, -544.7, .81], [-465.2, -543.1, .29], [-465.7, -541.5, .57]].map(([x, z, seed], i) => ({k: i % 3 ? 'c' : 'v', folk: i % 3 ? 0 : 1, seed, track: [[0, [x, z], i % 2 ? 'stand' : 'easy', 106]]})),
    {k: 'cc', seed: .47, track: [[0, [-456.6, -541], 'stand', 250]]}, {k: 'cc', bare: 1, seed: .23, track: [[0, [-455, -545.5], 'stand', 262]]}, {k: 'cc', seed: .84, track: [[0, [-458.4, -536], 'stand', 240]]},
    {k: 'w', folk: 1, seed: .3, track: [[0, [-453, -590], 'easy', 190]]}, {k: 'v', folk: 1, seed: .61, track: [[0, [-452.2, -592.4], 'easy', 190]]}],
  cams: {main: [[0, {on: 'coach', d: 14, yaw: 18, p: 11}], [14, {at: [-450.2, -563.4], d: 8, yaw: 4, p: 9, cut: 6}], [26, {at: [-460.5, -547], d: 15, yaw: 200, p: 10, cut: .02}], [37, {at: [-453.4, -567.6], d: 6.8, yaw: 320, p: 9, cut: 8}]]}
};
// The Moore house: Lt. Col. Lewis T. Moore, shot in the knee at First Manassas, offered it; its front then faced south over the open hillside. That the two stood there together in November 1861 is ours.
SCENES.moore = {
  people: [
    {id: 'moo', k: 'c', officer: 1, seed: .33, name: 'Lt. Col. Lewis Moore', gear: 'cane', track: [[0, [-511.6, -1026.6], 'offwalk'], [12, [-508.2, -1018.4], 'easy', 200], [18, null, 'give', 250], [26, null, 'point', 176], [33, null, 'easy', 210], [42, null, 'point', 340], [48, null, 'easy', 290]]},
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-513, -1025.8], 'offwalk'], [10.5, [-510.2, -1017.4], 'easy', 120], [26, null, 'easy', 180], [40, null, 'officer', 345], [52, null, 'easy', 350]]},
    ...[[.18, 0], [.71, 3.2]].map(([seed, d]) => ({k: 'c', plain: 1, seed, gear: 'trunk', track: [[0, [-497 + d, -1003 + d], 'walk'], [34 + d, [-497 + d, -1003 + d], 'walk'], [52 + d, [-510.8, -1026.2], 'easy', 340, {hide: 1}]]})).map(p => (p.track = [[0, [-495, -996], 'stand', 330, {hide: 1}], ...p.track.slice(1)], p)),
    {k: 'c', seed: .74, track: [[0, [-518, -1023], 'stand', 180]]}],
  cams: {main: [[0, {at: [-509.6, -1019.5], d: 11, yaw: 335, p: 9}], [23, {at: [-509, -1017], d: 13, yaw: 186, p: 6, cut: 9}], [42, {at: [-510, -1020], d: 15, yaw: 350, p: 9, cut: 9}]]}
};
// Mary Anna Jackson, Memoirs, pp. 211-212, and the state's register survey: the Presbyterian manse, a short walk down the hill. The family at the door is ours.
const HOME = [[-510.3, -887.7], [-511.2, -886.2]];
SCENES.manse = {
  people: [
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-499.8, -917], 'offwalk'], [14.5, [-499.8, -896.6], 'offwalk'], [22, [-508, -889.4], 'officer', 255], [26, null, 'give', 255], [34, null, 'hold', 340], [41, null, 'offwalk'], [48.5, [-500, -896.8], 'offwalk'], [64, [-499.6, -918], 'officer', 20]]},
    {id: 'ann', k: 'w', folk: 1, seed: .15, name: 'Mary Anna Jackson', track: [[0, [-500.9, -917.6], 'walk'], [15, [-500.8, -896], 'walk'], [22.6, [-509, -890.6], 'easy', 235], [27, null, 'give', 215], [33, null, 'hold', 150], [41, null, 'easy', 25], [46, null, 'urge', 25], [52, null, 'easy', 25]]},
    {k: 'r', folk: 1, seed: .125, name: 'Rev. James Graham', track: [[0, [-511.9, -889.4], 'easy', 40], [21, null, 'give', 60], [30, null, 'easy', 60]]},
    {k: 'w', folk: 1, seed: .125, name: 'Mrs. Graham', track: [[0, HOME[0], 'easy', 50], [24, null, 'hold', 40], [34, null, 'easy', 50]]},
    {k: 'v', folk: 1, s: .6, seed: .4, track: [[0, HOME[1], 'easy', 60], [18, null, 'urge', 60], [26, null, 'easy', 60]]}, {k: 'v', folk: 1, s: .5, seed: .68, track: [[0, [-512.2, -885.4], 'easy', 60]]}],
  cams: {main: [[0, {at: [-500, -903], d: 14, yaw: 200, p: 9}], [20, {at: [-510, -889], d: 8, yaw: 268, p: 9, cut: 9}], [44, {at: [-500.6, -897], d: 14, yaw: 350, p: 9, cut: 9}]]}
};
// Jackson's report and Allan, pp. 16-18; Memoirs, p. 224: New Year's Day dawned with "all the glory and mildness of a spring day", and about 8,500 men started out in fine spirits; then snow, sleet, and nights without tents.
// The road is the old one northwest toward Pughtown, where Allan puts the first camp; the men at the fires are drawn beside the same road.
{ const R = from([-900, -3302], 294), B = R(66, 30);
SCENES.newyear = {
  clear: [[...R(10), 90]], hour: 8.2,
  fires: [{at: B}, {at: R(74, 34)}],
  bodies: [{k: 'c', n: 200, ranks: 50, gap: .85, deep: 1.25, seed: 7, loose: .22, track: [[0, R(14), 'march', 294], [84, R(132), 'march', 294]]}],
  people: [
    {id: 'jac', k: 'cc', seed: .022, name: 'Gen. Jackson', track: [[0, R(-22, -6), 'trot'], [14, R(16, -7), 'walk'], [22, R(28, -7), 'stand', 330], [46, null, 'walk'], [84, R(90, -7), 'walk', 294]]},
    {k: 'cc', seed: .65, track: [[0, R(-27, -7.4), 'trot'], [15, R(12, -8.4), 'walk'], [23, R(24, -8.6), 'stand', 320], [47, null, 'walk'], [84, R(86, -8.4), 'walk', 294]]}, {k: 'cc', seed: .31, track: [[0, R(-31, -5.6), 'trot'], [16, R(9, -6.4), 'walk'], [24, R(20, -6.4), 'stand', 320], [48, null, 'walk'], [84, R(82, -6.4), 'walk', 294]]},
    ...crowd(R, [[20, -14, 'v', 1, .4, 'urge', 0], [21.4, -14.6, 'w', 1, .3, 'urge', 350], [22.6, -14.2, 'v', .6, .82, 'urge', 340]]),
    ...[[2.1, .3, 250, 'sit', .2], [-.4, 2, 190, 'sit', .46], [-1.9, -.6, 70, 'kneel', .63], [.6, -2.2, 10, 'stand', .81], [3.4, 2.6, 300, 'lain', .29], [-3, 2.4, 120, 'lain', .57], [-2.8, -2.6, 45, 'stand', .9]].map(([x, z, f, act, seed]) => ({k: 'c', plain: 1, seed, track: [[0, [B[0] + x, B[1] + z], act, f]]})),
    ...[[2, 1, 260, 'sit', .15], [-1.8, 1.2, 120, 'sit', .7], [.4, -2.1, 10, 'kneel', .5], [-2.9, -1.6, 60, 'lain', .36]].map(([x, z, f, act, seed]) => ({k: 'c', plain: 1, seed, track: [[0, [R(74, 34)[0] + x, R(74, 34)[1] + z], act, f]]}))],
  cams: {main: [[0, {at: R(2), d: 24, yaw: 268, p: 10}], [18, {at: R(27, -5), d: 15, yaw: 330, p: 9, cut: 9}], [34, {at: [B[0], B[1]], d: 12, yaw: 345, p: 12, cut: 11}], [60, {at: R(60, 10), d: 26, yaw: 300, p: 11, cut: 10}]]}
}; }
// Mary Anna Jackson, Memoirs, pp. 236-237: "galloping along on his little sorrel with such speed through the mud and slush" that an elder staff officer asked leave to fall back; forty miles in one short winter day. Then Mr. Graham lets him in,
// and he comes "bounding into the sitting-room as joyous and fresh as a schoolboy". The road is the Romney road where it enters the town; the meeting is shown at the door.
{ const R = from([-1055, -741], 120);
SCENES.sorrel = {
  people: [
    {id: 'jac', k: 'cc', seed: .022, name: 'Gen. Jackson on Little Sorrel', to: 84, track: [[0, R(0), 'gallop'], [58, R(325), 'trot'], [64, R(345), 'walk', 120]]},
    ...[[-7, 1.6, .31], [-11, -1.4, .72], [-16, .8, .12]].map(([d, w, seed]) => ({k: 'cc', seed, to: 84, track: [[0, R(d, w), 'gallop'], [59, R(325 + d, w), 'trot'], [66, R(343 + d, w), 'walk', 120]]})),
    {id: 'eld', k: 'cc', seed: .65, name: 'An older staff officer', to: 84, track: [[0, R(-5, -2.4), 'gallop'], [12, R(66, -2.4), 'trot'], [18, R(86, -2), 'walk'], [60, R(140, -1.6), 'walk', 120]]},
    ...crowd(R, [[86, 9, 'v', 1, .4, 'easy', 30], [120, -9, 'w', 1, .3, 'easy', 210], [122, -9.4, 'v', .6, .68, 'urge', 205]]),
    // the door of the manse, that evening
    {id: 'jac2', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', from: 84, track: [[84, [-499.6, -903], 'offwalk'], [88.6, [-499.8, -896.5], 'offwalk'], [97, [-508, -889.4], 'easy', 262], [102, null, 'run'], [102.8, [-509.3, -888.5], 'hold', 250], [116, null, 'easy', 250]]},
    {id: 'ann', k: 'w', folk: 1, seed: .15, name: 'Mary Anna Jackson', from: 84, track: [[84, [-513.6, -885.6], 'easy', 60, {hide: 1}], [99, [-512.6, -886.4], 'walk'], [102.4, [-510, -888.2], 'hold', 70], [116, null, 'easy', 70]]},
    {k: 'r', folk: 1, seed: .125, name: 'Rev. James Graham', from: 84, track: [[84, [-511.4, -886.2], 'easy', 60], [95, null, 'give', 60], [99, null, 'easy', 120]]},
    {k: 'v', folk: 1, s: .6, seed: .4, from: 84, track: [[84, [-512.5, -884.8], 'easy', 60], [101, null, 'urge', 70]]}, {k: 'v', folk: 1, s: .5, seed: .68, from: 84, track: [[84, [-513.2, -884], 'easy', 60], [102, null, 'urge', 70]]}],
  cams: {main: [[0, {on: 'jac', d: 15, yaw: 65, p: 9}], [12, {on: 'eld', d: 14, yaw: 128, p: 10, cut: 5}], [24, {on: 'jac', d: 14, yaw: 72, p: 8, cut: 6}], [44, {on: 'jac', d: 12, yaw: 158, p: 8, cut: 12}]],
    anna: [[0, {at: [-508.6, -889], d: 10, yaw: 285, p: 9}], [100, {at: [-509.8, -888.3], d: 6, yaw: 292, p: 8, cut: 7}]]}
}; }
// Memoirs, p. 237: "the special privilege of one of the little boys to ride down-stairs in the mornings upon the back of the general"; p. 239: early in March she was sent away on the train that carried the sick. Where the train left from isn't said, so she is shown leaving the manse.
SCENES.happy = {
  wagons: [{id: 'amb', driver: 'h', from: 30, track: [[0, [-474, -944], 'walk'], [30, [-474, -944], 'walk'], [50, [-500.8, -890], 'stand', 205], [74, [-500.8, -890], 'walk'], [104, [-518, -847], 'stand', 200]]}],
  people: [
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-510, -888.2], 'easy', 90], [4, null, 'offwalk'], [9, [-505, -889.4], 'offwalk'], [14, [-502.6, -884.4], 'offwalk'], [19, [-506.4, -881.4], 'offwalk'], [26, [-509.6, -887.4], 'easy', 80], [48, null, 'offwalk'], [52.4, [-504.4, -889.2], 'hold', 100], [64, null, 'hold', 100], [72, null, 'officer', 110]]},
    {id: 'boy', k: 'v', folk: 1, s: .55, seed: .4, to: 27, track: [[0, [-510, -888.2], 'ride', 90, {on: 'jac', f: -.3, r: 0, lift: 1.42}]]},
    {k: 'v', folk: 1, s: .55, seed: .4, from: 27, track: [[27, [-509.7, -886.3], 'urge', 90], [33, null, 'easy', 80]]}, {k: 'v', folk: 1, s: .5, seed: .68, track: [[0, [-508.9, -885.4], 'urge', 110], [26, null, 'easy', 90]]},
    {id: 'ann', k: 'w', folk: 1, seed: .15, name: 'Mary Anna Jackson', track: [[0, [-511.2, -887], 'easy', 90], [5, null, 'give', 100], [24, null, 'easy', 90], [46, null, 'walk'], [52, [-503.6, -888.8], 'hold', 280], [64, null, 'walk'], [66.5, [-501.6, -887.4], 'walk', 25, {rise: .5}], [67.3, [-501.3, -888.1], 'walk', 25, {lift: .5, rise: 1.05}], [68.2, [-500.9, -888.9], 'walk', 25, {lift: 1.05}], [69, [-500.6, -889.6], 'ride', 205, {on: 'amb', f: 1.28, r: .34, lift: 1.06}]]},
    {k: 'w', folk: 1, seed: .125, name: 'Mrs. Graham', track: [[0, [-512, -885.8], 'easy', 90], [70, null, 'urge', 130]]}, {k: 'r', folk: 1, seed: .125, track: [[0, [-512.6, -888.6], 'easy', 80]]},
    {k: 'c', bare: 1, plain: 1, seed: .2, from: 30, track: [[30, [-474, -944], 'sit', 205, {on: 'amb', f: -.5, r: .2, lift: 1.4}]]}],
  cams: {main: [[0, {at: [-507.6, -887], d: 9, yaw: 292, p: 9}], [28, {at: [-508.6, -887.4], d: 8, yaw: 278, p: 9, cut: 8}], [48, {at: [-502.6, -889.4], d: 10, yaw: 312, p: 9, cut: 10}], [74, {at: [-505, -884], d: 15, yaw: 222, p: 10, cut: 8}]]}
};
// Jackson's report and Allan: most of his men marched 36 miles in two days, and reached Kernstown early on the afternoon of March 23, 1862; then he swung west for Sandy Ridge. Worsham, p. 67, was in the column.
{ const R = from([-3045, 6283], 17.5), W = from(R(150), 292);
SCENES.weary = {
  clear: [[...R(90), 120], [...W(70), 90]], hide: ['v42', 'v48', 'v5'],
  bodies: [{k: 'c', n: 180, ranks: 45, gap: .95, deep: 1.5, open: .5, seed: 9, lag: 1, loose: .35, track: [[0, R(56), 'march', 17.5], [66, R(140), 'march', 17.5]]}, {k: 'c', n: 90, ranks: 2, gap: .8, seed: 4, line: 292, track: [[0, W(-4), 'march', 292], [66, W(84), 'march', 292]]}],
  people: [
    {id: 'jac', k: 'cc', seed: .022, name: 'Gen. Jackson', track: [[0, R(72, -7), 'walk'], [20, R(98, -7.6), 'stand', 30], [34, null, 'urge', 292], [44, null, 'trot'], [66, W(42, 9), 'walk', 292]]},
    {k: 'cc', seed: .31, track: [[0, R(68, -8.6), 'walk'], [21, R(94, -9), 'stand', 40], [45, null, 'trot'], [66, W(34, 10), 'walk', 292]]}, {k: 'cc', seed: .65, name: 'A rider from Ashby', track: [[0, R(170, -8), 'trot'], [16, R(103, -8), 'stand', 200], [36, null, 'walk'], [56, R(130, -9), 'stand', 20]]},
    ...[[74, 8, .2, 'sit', 285], [76, 9, .46, 'sit', 250], [92, 8.6, .63, 'lain', 200], [61, 8.8, .81, 'sit', 300]].map(([d, w, seed, act, f]) => ({k: 'c', plain: 1, seed, track: [[0, R(d, w), act, f]]})),
    {k: 'c', seed: .57, track: [[0, R(30, 5), 'hurt'], [66, R(84, 6), 'stand', 20]]}],
  cams: {main: [[0, {at: R(72), d: 21, yaw: 330, p: 10}], [18, {at: R(98, -6), d: 11, yaw: 342, p: 8, cut: 8}], [34, {on: 'jac', d: 15, yaw: 318, p: 9, cut: 9}]]}
}; }
// Jackson to his wife, November 20, 1862 (Memoirs, p. 352): his headquarters "in a large white house back of" Mr. Graham's, "in full view of our last winter's quarters". He rides past the Moore house and looks at it; the ride is ours.
SCENES.lastlook = {
  people: [
    {id: 'jac', k: 'cc', seed: .022, name: 'Gen. Jackson', track: [[0, [-471.5, -978], 'walk'], [25, [-483, -1018], 'stand', 318], [56, null, 'walk'], [84, [-469.5, -1062], 'stand', 20]]},
    {k: 'cc', seed: .31, track: [[0, [-468.6, -975], 'walk'], [26, [-479.8, -1015], 'stand', 330], [58, null, 'walk'], [84, [-467, -1056], 'stand', 20]]}, {k: 'cc', seed: .12, track: [[0, [-467.6, -971], 'walk'], [27, [-478.4, -1011.4], 'stand', 345], [59, null, 'walk'], [84, [-466, -1050], 'stand', 20]]},
    {k: 'v', folk: 1, seed: .44, track: [[0, [-512, -1026.4], 'easy', 170], [30, null, 'walk'], [37, [-505.6, -1024.2], 'easy', 110]]}, {k: 'v', folk: 1, s: .6, seed: .82, track: [[0, [-507, -1021], 'easy', 130], [26, null, 'urge', 110], [40, null, 'easy', 110]]}],
  cams: {main: [[0, {on: 'jac', d: 9, yaw: 326, p: 9}], [24, {at: [-484.6, -1019], d: 9, yaw: 345, p: 7, cut: 9}], [46, {at: [-497, -1024], d: 13, yaw: 318, p: 9, cut: 12}]]}
};
// ======== Out of the forts by night ========
// Johnson's and Steuart's reports, Official Records vol. 27 pt. 2: after dark on June 14, 1863, a guide, the road by Jordan Springs, a very dark night. McKim: the cane. How the guide and the general talked is ours.
{ const R = from([4700, -3500], 82);
SCENES.jordan = {
  hour: 21.6, hide: ['bg', 'jd', 'nic', 'la2', 'l14', 'joh', 'v10'], clear: [[...R(60), 110]],
  bodies: [{k: 'c', n: 200, ranks: 50, gap: .85, deep: 1.2, seed: 5, loose: .28, track: [[0, R(14), 'march', 82], [90, R(136), 'march', 82]]}],
  people: [
    {id: 'gui', k: 'v', folk: 1, seed: .44, name: 'The guide', track: [[0, R(40, -6), 'easy', 262], [12, null, 'give', 300], [18, null, 'point', 20], [27, null, 'point', 82], [32, null, 'walk'], [90, R(112, -5), 'easy', 82]]},
    {id: 'joh', k: 'cc', seed: .082, name: 'Gen. Edward Johnson', gear: 'none', track: [[0, R(8, -6), 'walk'], [11, R(36.4, -7), 'stand', 100], [32, null, 'urge', 82], [36, null, 'walk'], [90, R(106, -7), 'walk', 82]]},
    {k: 'cc', seed: .31, track: [[0, R(2, -7), 'walk'], [12, R(32, -8.6), 'stand', 96], [37, null, 'walk'], [90, R(101, -8.4), 'walk', 82]]}, {k: 'cc', seed: .7, track: [[0, R(0, -5), 'walk'], [13, R(31, -5.6), 'stand', 90], [37, null, 'walk'], [90, R(99, -5.6), 'walk', 82]]}],
  cams: {main: [[0, {at: R(20), d: 24, yaw: 40, p: 10}], [13, {at: R(38, -6), d: 9, yaw: 52, p: 8, cut: 9}], [34, {on: 'joh', d: 15, yaw: 60, p: 9, cut: 8}], [56, {at: R(84), d: 28, yaw: 96, p: 11, cut: 12}]]}
}; }
// Johnson's and Steuart's reports: the head of the column is crossing the little bridge just before daybreak when it is fired into; then a line behind the stone fence along the railroad cut, Steuart's regiments at the bridge and the Louisianans to their left.
{ const P = (d, w) => [4212.2 + .96 * d - .279 * w, -5643.5 + .279 * d + .96 * w]; // as in SCENES.bridge: d metres east along the crossroad from the middle of the bridge, w metres south of it
SCENES.cut = {
  stars: 34, hour: 4.2, hide: ['ely', 'p87', 'o123', 'mil', 'joh', 'v10', 'o122', 'bg', 'la2', 'l14', 'nic', 'jd'],
  clear: [[4150, -5670, 90], [4240, -5632, 60]], rise: [{x: 4212.2, z: -5643.5, a: 16.2, top: 4, near: 5, far: 32, wide: 3.3}],
  bodies: [
    {k: 'c', n: 30, ranks: 8, gap: .9, deep: 1.3, seed: 4, lag: .6, fall: [[18, 21, .12]], track: [[0, P(24, 0), 'march', 286], [18, P(-1, 0), 'duck', 286], [20, null, 'run', 106, {mix: ['low', 'run']}], [28, P(20, 0), 'kneelfire', 286]]},
    {k: 'c', n: 76, ranks: 2, gap: 1, seed: 14, lag: 2, line: 286, track: [[0, P(62, -24), 'march', 286], [21, P(36, -26), 'run', 286], [34, P(3, -42), 'kneelfire', 286]]},
    {k: 'c', n: 76, ranks: 2, gap: 1, seed: 24, lag: 2, line: 286, track: [[0, P(70, 26), 'march', 286], [22, P(44, 26), 'run', 286], [37, P(3, 42), 'kneelfire', 286]]},
    {k: 'u', n: 26, ranks: 1, gap: 2.2, seed: 9, lag: 2, track: [[0, P(-92, 4), 'low', 106], [14, P(-72, 4), 'kneelfire', 106], [52, null, 'run', 286], [70, P(-120, 4), 'stand', 106]]}],
  people: [
    {id: 'joh', k: 'cc', seed: .082, name: 'Gen. Edward Johnson', track: [[0, P(40, -4), 'trot'], [9, P(10, -5), 'walk'], [17, P(6, -5.4), 'rear', 286], [19, null, 'urge', 286], [24, null, 'trot'], [34, P(16, -30), 'urge', 290], [44, null, 'trot'], [60, P(16, 26), 'urge', 286]]},
    {k: 'cc', seed: .31, track: [[0, P(46, -5), 'trot'], [10, P(15, -6.4), 'walk'], [18, P(12, -7), 'stand', 286], [25, null, 'trot'], [36, P(24, -32), 'stand', 290], [46, null, 'trot'], [62, P(25, 24), 'stand', 286]]},
    {id: 'ste', k: 'c', officer: 1, seed: .33, track: [[0, P(4, 2), 'offwalk'], [18, P(-4, 2), 'point', 286], [22, null, 'run'], [31, P(9, 8), 'urge', 286], [40, null, 'point', 286]]}],
  cams: {main: [[0, {on: 'joh', d: 15, yaw: 300, p: 9}], [14, {at: P(2, 0), d: 17, yaw: 312, p: 9, up: 3, cut: 7}], [30, {at: P(7, -22), d: 20, yaw: 336, p: 9, cut: 9}], [46, {at: P(8, 0), d: 27, yaw: 316, p: 11, up: 1, cut: 11}]]}
}; }
// Milroy's report, Official Records vol. 27 pt. 2: a signal gun behind, the order to get out, a short way up the pike, then to the right, with the 110th and 122nd Ohio and pieces of other regiments. Keifer's memoirs agree. The turning is not placed; this one is a guess.
{ const R = from([4366, -6570], 14), E = from(R(70), 88);
SCENES.getaway = {
  stars: 34, hour: 5, clear: [[...R(60), 80], [...E(60), 90]],
  bodies: [
    {k: 'uc', n: 22, ranks: 8, gap: 1.8, deep: 4, seed: 6, lag: 2, track: [[0, R(-14), 'gallop'], [14, R(66), 'gallop'], [17, E(12), 'gallop'], [60, E(240), 'trot', 88]]},
    {k: 'u', n: 110, ranks: 22, gap: 1.2, deep: 1.9, open: 1.2, seed: 12, lag: 3, track: [[0, R(6), 'run', null, {mix: ['run', 'run', 'march', 'low']}], [26, R(70), 'run', null, {mix: ['run', 'run', 'march', 'low']}], [72, E(130), 'march', 88]]},
    {k: 'u', n: 40, ranks: 10, gap: 1.2, deep: 1.9, open: 1.4, seed: 22, lag: 3, track: [[0, R(38, -5), 'run', null, {mix: ['run', 'march', 'low']}], [60, [R(38)[0] - 110, R(38)[1] - 90], 'run', 310]]}],
  people: [
    {id: 'mil', k: 'uc', seed: .101, name: 'Gen. Milroy', track: [[0, R(28, 4), 'trot'], [8, R(56, 5), 'urge', 80], [16, null, 'urge', 88], [22, null, 'gallop'], [60, E(200, -4), 'trot', 88]]},
    {k: 'uc', seed: .36, track: [[0, R(23, 5), 'trot'], [8.6, R(50, 6.6), 'stand', 80], [23, null, 'gallop'], [60, E(188, -6), 'trot', 88]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, R(12, 1), 'carrywalk'], [26, R(74, 1), 'carrywalk'], [72, E(136, 1), 'carry', 88]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {at: R(36), d: 22, yaw: 18, p: 10}], [12, {on: 'mil', d: 14, yaw: 60, p: 8, cut: 7}], [28, {at: E(40), d: 26, yaw: 62, p: 11, cut: 9}], [46, {at: E(80), d: 42, yaw: 84, p: 13, cut: 12}]]}
}; }
// Walker, History of the Eighteenth Regiment Conn., pp. 120-121: back in Winchester about noon, "The town was filled with rebel soldiers", "women were out in full force to rejoice over the capture". Milroy's papers and the 1863 diaries: Black families taken on the road with the army.
const ranks = (d0, d1, T, seed, dir = 196.2) => [
  {k: 'u', n: 92, ranks: 23, gap: .95, deep: 1.55, seed, loose: .25, track: [[0, ST(d0), 'walk', dir], [T, ST(d1), 'walk', dir]]},
  ...[-3.2, 3.2].map((w, i) => ({k: 'c', n: 7, ranks: 7, deep: 5.4, seed: seed + 11 + i, loose: .2, track: [[0, ST(d0, w), 'march', dir], [T, ST(d1, w), 'march', dir]]}))];
SCENES.captives = {
  bodies: ranks(50, -22, 74, 6),
  people: [
    {id: 'pri', k: 'u', plain: 1, officer: 0, seed: .46, name: 'A prisoner of the 18th Connecticut', track: [[0, ST(51.6, -1.1), 'walk', 196.2, {look: -20}], [74, ST(-20.4, -1.1), 'walk', 196.2]]},
    ...crowd(ST, [[30, -5.6, 'w', 1, .3, 'urge', 106], [28.4, -5.9, 'w', 1, .5, 'urge', 110], [26.8, -5.4, 'm', 1, .15, 'easy', 106], [25.5, -5.8, 'v', .6, .82, 'urge', 100], [21, -5.7, 'w', 1, .72, 'give', 100], [12, -5.6, 'w', 1, .6, 'urge', 100], [10.6, -5.2, 'v', .58, .2, 'urge', 90], [24, 5.7, 'w', 1, .38, 'urge', 286], [18, 5.5, 'v', 1, .61, 'urge', 286], [33, 5.6, 'w', 1, .88, 'easy', 280], [14, 5.8, 'c', 1, .7, 'urge', 290], [15.5, 5.5, 'c', 1, .18, 'easy', 290], [36, -5.8, 'c', 1, .33, 'urge', 110], [38, -5.4, 'c', 1, .9, 'easy', 110]]),
    // the families who had followed the army
    ...[[0, -.9, 'l', 1, .125], [.4, .2, 'b', 1, .34], [1.6, 1, 'b', .6, .7], [2.4, -.6, 'l', .55, .42], [4, .1, 'l', 1, .6], [4.8, 1.1, 'b', 1, .18], [5.4, -.9, 'b', 1, .52]].map(([d, w, k, s, seed]) => ({k, folk: 1, s, seed, track: [[0, ST(60 + d + 30, w), 'walk', 196.2, {lean: .12}], [84, ST(8 + d, w), 'walk', 196.2, {lean: .12}]]})),
    {k: 'c', seed: .25, track: [[0, ST(91, -3.1), 'march'], [84, ST(8, -3.1), 'march', 196.2]]}, {k: 'c', seed: .55, track: [[0, ST(95, 3.1), 'march'], [84, ST(12, 3.1), 'march', 196.2]]}],
  cams: {main: [[0, {at: ST(38), d: 18, yaw: 8, p: 11}], [14, {at: ST(26, -3), d: 12, yaw: 318, p: 9, cut: .02}], [32, {at: ST(22, 3), d: 13, yaw: 52, p: 9, cut: 11}], [52, {at: ST(38), d: 13, yaw: 348, p: 9, cut: 9}]],
    prisoner: [[0, {on: 'pri', d: 7.5, yaw: 232, p: 8}], [24, {on: 'pri', d: 9, yaw: 188, p: 9, cut: 8}]]}
};
// ======== Winchester's war ========
// Fort Collier's marker: dug in 1861 by Virginia militia under Lt. Collier, with Federal prisoners helping; others give the siting to Whiting. Who stood where is ours.
{ const dig = (x, z, k, seed, face = 84) => ({k, folk: /[uc]/.test(k) ? 0 : 1, plain: 1, seed, track: [[0, [x, z], 'dig', face]]});
SCENES.diggers = {
  clear: [[480, -2370, 60]],
  people: [
    ...[[486.0, -2391, 'v', .18], [485.4, -2387.4, 'c', .46], [485.8, -2383.8, 'v', .63], [485.2, -2380.4, 'c', .29], [485.7, -2362, 'u', .2], [485.3, -2358.6, 'u', .81], [485.9, -2355, 'u', .57], [485.4, -2351.6, 'u', .36]].map(([x, z, k, s]) => dig(x, z, k, s)),
    {id: 'pri', k: 'u', plain: 1, seed: .7, name: 'Federal prisoners', track: [[0, [481, -2359], 'easy', 80], [20, null, 'walk'], [24, [482, -2353.6], 'tend', 80], [34, null, 'easy', 80]]},
    {id: 'col', k: 'c', officer: 1, seed: .33, name: 'Lt. Collier', track: [[0, [478.4, -2386], 'point', 70], [12, null, 'officer', 60], [18, null, 'offwalk'], [27, [479, -2374], 'easy', 120], [34, null, 'give', 200], [46, null, 'officer', 80]]},
    {id: 'whi', k: 'c', officer: 1, seed: .18, name: 'William Whiting', track: [[0, [474.8, -2367], 'easy', 60], [16, null, 'easy', 40], [27.5, null, 'point', 60], [38, null, 'point', 10], [46, null, 'easy', 40]]},
    {k: 'c', seed: .74, track: [[0, [478, -2352.6], 'guard', 70]]}, {k: 'c', seed: .9, track: [[0, [479, -2362.6], 'guard', 80]]},
    {k: 'v', folk: 1, seed: .44, name: 'Isaac Stine', track: [[0, [556, -2350], 'easy', 280], [44, null, 'easy', 280]]}],
  cams: {main: [[0, {at: [483, -2372], d: 26, yaw: 62, p: 12}], [14, {at: [484, -2385.5], d: 10, yaw: 40, p: 10, cut: 8}], [25, {at: [480, -2368], d: 12, yaw: 96, p: 9, cut: 8}], [42, {at: [485, -2368], d: 30, yaw: 28, p: 15, cut: 12}]]}
}; }
// Jackson in the Moore house, November 1861 to March 11, 1862. The everyday comings and goings are ours.
SCENES.hq = {
  people: [
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-511.8, -1026.4], 'offwalk'], [9, [-508.4, -1018.8], 'give', 110], [16, null, 'easy', 110], [22, null, 'hold', 300], [30, null, 'offwalk'], [46, [-499, -1004], 'officer', 170]]},
    {id: 'ann', k: 'w', folk: 1, seed: .15, name: 'Mary Anna Jackson', track: [[0, [-513, -1026], 'walk'], [10.4, [-510, -1018], 'easy', 110], [22, null, 'hold', 110], [30, null, 'easy', 140], [34, null, 'urge', 140], [42, null, 'easy', 150]]},
    {k: 'cc', seed: .47, track: [[0, [-493, -1003], 'trot'], [7, [-504.6, -1017.6], 'stand', 300], [20, null, 'walk'], [25, [-498, -1021], 'trot'], [33, [-483, -1013], 'trot'], [44, [-470, -962], 'stand', 170, {hide: 1}]]},
    {k: 'c', seed: .74, track: [[0, [-518, -1023], 'stand', 180]]}, {k: 'c', seed: .33, track: [[0, [-503.4, -1027], 'stand', 180]]}, {k: 'c', officer: 1, seed: .65, track: [[0, [-506, -1026], 'easy', 190], [28, null, 'offwalk'], [45, [-497.4, -1006], 'easy', 230]]}],
  cams: {main: [[0, {at: [-509.4, -1021], d: 15, yaw: 345, p: 10}], [14, {at: [-508.6, -1018.6], d: 8.5, yaw: 312, p: 8, cut: 7}], [30, {at: [-505, -1014], d: 18, yaw: 322, p: 11, cut: 9}]]}
};
// Reports of Trimble and Donnelly, Official Records vol. 12 pt. 1, and the First Winchester accounts: fog, and the 21st North Carolina fired on from stone fences on two sides at close range. The fences' lines are ours.
{ const R = from([-145, 1230], 2);
SCENES.fog = {
  hide: ['nc21', 'ct5', 'pa46', 'ny28', 'db'], clear: [[-145, 1160, 120]], hour: 5.6,
  walls: [{line: [[-203, 1118], [-147, 1114], [-93, 1117]]}, {line: [[-207, 1121], [-215, 1168]]}],
  guns: [{k: 'ug', at: [-51, 1098], face: 196, shots: [12, 31, 38, 52, 63]}, {k: 'ug', at: [-35, 1096], face: 200, shots: [20, 35, 45, 58]}],
  bodies: [
    {k: 'u', n: 104, ranks: 2, gap: .9, seed: 8, lag: 1.5, track: [[0, [-149, 1111.4], 'kneel', 180], [15, null, 'kneelfire', 180]]}, {k: 'u', n: 44, ranks: 1, gap: .95, seed: 18, lag: 1.5, track: [[0, [-213.6, 1144], 'kneel', 98], [16, null, 'kneelfire', 98]]},
    {k: 'c', n: 190, ranks: 2, gap: .74, seed: 5, lag: 1.6, fall: [[16, 30, .34]], track: [[0, R(8), 'march', 2], [16, R(32), 'fire', 2], [29, null, 'run', 182, {fan: 14, mix: ['run', 'low', 'bolt', 'run']}], [52, R(-40), 'march', 182], [70, R(-62), 'stand', 2]]}],
  people: [
    ...gunners([-51, 1098], 196, 'u', .2), ...gunners([-35, 1096], 200, 'u', .55),
    {id: 'ens', k: 'c', seed: .31, track: [[0, R(10, 0), 'carrywalk'], [16.6, R(35, 0), 'sink', 2]]}, {k: 'c', seed: .72, track: [[0, R(7, 1.5), 'march'], [16, R(31, 1.5), 'fire', 2], [20, null, 'run'], [21.4, R(34, .8), 'carry', 2], [29, null, 'carrywalk'], [52, R(-38, 1), 'carry', 182]]},
    {id: 'off', k: 'c', officer: 1, seed: .33, track: [[0, R(12, 3), 'offwalk'], [16, R(36, 3), 'point', 2], [22, null, 'fall1', 2]]},
    {id: 'uof', k: 'u', officer: 1, seed: .18, track: [[0, [-145, 1107.6], 'officer', 182], [14, null, 'point', 182], [24, null, 'officer', 182]]}],
  flags: [{kind: 'battle', by: [[0, 'ens'], [17.4, null, R(35.4, .4), 30], [21.4, null, R(35.4, .4), 30]]}],
  cams: {main: [[0, {at: R(14), d: 24, yaw: 26, p: 9}], [13, {at: R(38), d: 34, yaw: 128, p: 9, cut: 8}], [26, {at: [-45, 1098], d: 22, yaw: 262, p: 10, cut: 9}], [42, {at: [-149, 1120], d: 30, yaw: 168, p: 12, cut: 10}]]}
}; }
// Milroy's notice of January 5, 1863, "Freedom to Slaves!", from his headquarters. That it was read out from the porch, and who came to hear, is ours.
SCENES.freedom = {
  stars: 34,
  people: [
    {id: 'mil', k: 'u', officer: 1, seed: .101, name: 'Gen. Milroy', track: [[0, [-558.4, -727.6], 'easy', 104], [26, null, 'point', 104], [36, null, 'officer', 104]]},
    {id: 'aid', k: 'u', officer: 1, seed: .302, track: [[0, [-558.6, -725.4], 'give', 104, {gear: 'paper'}], [40, null, 'easy', 104, {gear: 'none'}]]},
    {k: 'u', seed: .44, track: [[0, [-560, -731.6], 'stand', 104]]}, {k: 'u', seed: .74, track: [[0, [-560.4, -721.6], 'stand', 104]]},
    ...[[-552.6, -725, 'l', 1, .125, 'easy', 'plead'], [-551.8, -726.6, 'b', 1, .34, 'easy', 'hold'], [-552.9, -727.4, 'b', .6, .7, 'easy', 'easy'], [-551.2, -723, 'l', 1, .6, 'easy', 'urge'], [-550.2, -724.4, 'b', 1, .18, 'easy', 'give'], [-550.4, -728.6, 'l', 1, .42, 'easy', 'easy'], [-549.4, -726.4, 'b', 1, .52, 'hold', 'hold'], [-552, -721.4, 'l', .62, .9, 'easy', 'urge'], [-549, -729.8, 'b', 1, .81, 'easy', 'plead']].map(([x, z, k, s, seed, a, b], i) => ({k, folk: 1, s, seed, track: [[0, [x, z], a, 284], [15 + i * 1.3, null, b, 284], [32 + i, null, a === 'hold' ? 'hold' : 'easy', 284]]})),
    {k: 'v', folk: 1, seed: .33, track: [[0, [-548.4, -733.6], 'easy', 290], [19, null, 'give', 290], [25, null, 'walk'], [44, [-540.6, -755], 'easy', 20]]}, {k: 'm', folk: 1, seed: .5, track: [[0, [-547.4, -734.8], 'easy', 290], [26, null, 'walk'], [46, [-539.4, -756], 'easy', 20]]}, {k: 'v', folk: 1, seed: .18, track: [[0, [-546.4, -719.6], 'easy', 290]]}],
  cams: {main: [[0, {at: [-554.6, -726.6], d: 14, yaw: 318, p: 11}], [14, {at: [-552, -726], d: 9, yaw: 168, p: 9, cut: 9}], [26, {at: [-556.4, -726.6], d: 9, yaw: 290, p: 8, cut: 9}], [40, {at: [-552, -726], d: 11, yaw: 142, p: 10, cut: 10}]]}
};
// Julia Chase's diary, June 16, 1863. Her family's house was at Loudoun Street and Fairfax Lane; that she watched from the door, and that the men passed there, is ours.
{ const F = from([-386, -796], 196.2);
SCENES.chase = {
  bodies: [{k: 'u', n: 88, ranks: 22, gap: .9, deep: 1.55, seed: 6, loose: .25, track: [[0, F(-16), 'walk', 196.2], [80, F(66), 'walk', 196.2]]}, ...[-3, 3].map((w, i) => ({k: 'c', n: 6, ranks: 6, deep: 6, seed: 17 + i, track: [[0, F(-14, w), 'march', 196.2], [80, F(68, w), 'march', 196.2]]}))],
  people: [
    {id: 'jul', k: 'w', folk: 1, seed: .5, name: 'Julia Chase', track: [[0, [-396.5, -781.8], 'easy', 106], [12, null, 'hold', 90], [36, null, 'hold', 120], [60, null, 'easy', 130]]}, {k: 'v', folk: 1, seed: .33, name: 'Her father', track: [[0, [-397, -779.8], 'easy', 100]]},
    ...[0, 1, 2, 3, 4].map(i => ({k: 'u', officer: 1, plain: 1, seed: [.1, .302, .62, .44, .81][i], track: [[0, F(-8 + (i >> 1) * 1.5, (i % 2) * 1.2 - .6), 'walk', 196.2], [80, F(75 + (i >> 1) * 1.5, (i % 2) * 1.2 - .6), 'walk', 196.2]]}))],
  cams: {main: [[0, {at: [-394, -783], d: 15, yaw: 330, p: 11}], [14, {at: [-396.6, -781], d: 6, yaw: 300, p: 8, cut: 8}], [32, {at: [-393, -781], d: 10, yaw: 38, p: 9, cut: 11}]]}
}; }
// Mary Greenhow Lee's journal and Quarles: July 26, 1863, Union cavalry charged into the town with sabres and pistols drawn, and left again. The street and the people in it are ours.
SCENES.raid = {
  stars: 35,
  bodies: [{k: 'uc', n: 26, ranks: 9, gap: 2.1, deep: 4.6, seed: 6, lag: .5, loose: .5, track: [[0, ST(182), 'gallop', 196.2, {hide: 1}], [25, ST(178), 'gallop', 196.2], [49, ST(-34), 'gallop', 196.2], [64, ST(-130), 'trot', 196.2]]}],
  people: [
    {id: 'cap', k: 'uc', seed: .099, track: [[0, ST(172), 'gallop', 196.2, {hide: 1}], [25, ST(170), 'gallop'], [49, ST(-42), 'gallop'], [64, ST(-138), 'trot', 196.2]]},
    {id: 'wom', k: 'w', folk: 1, seed: .3, track: [[0, ST(30, -3.6), 'easy', 60], [8, null, 'give', 60], [29, null, 'easy', 16], [32, null, 'run'], [34.6, ST(33, -5.7), 'hold', 60], [60, null, 'easy', 190]]}, {k: 'w', folk: 1, seed: .72, track: [[0, ST(31.6, -2.6), 'plead', 240], [30, null, 'easy', 16], [32.6, null, 'run'], [35.4, ST(34.2, -5.4), 'hold', 60], [60, null, 'easy', 190]]},
    {k: 'm', folk: 1, seed: .15, track: [[0, ST(24, 6.2), 'easy', 286], [31, null, 'hold', 340], [58, null, 'easy', 200]]}, {k: 'v', folk: 1, s: .6, seed: .82, track: [[0, ST(22, 2), 'easy', 300], [6, null, 'run'], [9, ST(28, 1), 'easy', 200], [30, null, 'run'], [33.6, ST(23.4, 6.6), 'hold', 30]]}, {k: 'v', folk: 1, seed: .61, track: [[0, ST(44, 1), 'walk'], [22, ST(20, 1.6), 'walk'], [31, ST(11, 1.8), 'run'], [34, ST(9, 6.8), 'easy', 340]]},
    {k: 'c', plain: 1, seed: .46, track: [[0, ST(14, -4.8), 'easy', 60], [30.4, null, 'bolt'], [40, ST(-26, -4), 'bolt'], [64, ST(-118, -4.5), 'easy', 196.2]]}, {k: 'c', plain: 1, seed: .2, track: [[0, ST(15.4, -4), 'easy', 150], [31, null, 'bolt'], [41, ST(-24, -5), 'bolt'], [66, ST(-116, -5), 'easy', 196.2]]}],
  cams: {main: [[0, {at: ST(26), d: 17, yaw: 6, p: 11}], [12, {at: ST(29, -3), d: 9, yaw: 322, p: 9, cut: 8}], [29, {at: ST(30, -1), d: 20, yaw: 12, p: 9, cut: 7}], [43, {at: ST(16), d: 24, yaw: 200, p: 11, cut: .02}]]}
};
// Third Winchester, a little after noon: the reports of Wright and Getty, Official Records vol. 43 pt. 1, and Pond, 1885, pp. 161-164: the line stretches and parts, Rodes's division comes through, Rodes is killed, Russell brings up the reserve and is killed. Both fell from their horses; the rest is ours.
{ const E = from([2740, -1290], 84);
SCENES.gap = {
  hide: ['rod', 'rus', 'ric', 'co'], clear: [[2760, -1290, 160]],
  guns: [{k: 'cg', at: E(-74, 30), face: 84, shots: [5, 14, 27, 41, 55]}, {k: 'cg', at: E(-74, 46), face: 84, shots: [9, 21, 34, 48, 61]}],
  bodies: [
    {k: 'u', n: 150, ranks: 2, gap: .8, seed: 8, lag: 1.5, fall: [[16, 34, .16]], track: [[0, E(66, 58), 'march', 264], [18, E(38, 62), 'fire', 264], [34, null, 'run', 84, {fan: 12, mix: ['run', 'low', 'bolt']}], [54, E(100, 70), 'stand', 264]]}, {k: 'u', n: 130, ranks: 2, gap: .8, seed: 28, lag: 1.5, track: [[0, E(66, -78), 'march', 264], [18, E(40, -96), 'fire', 264]]},
    {k: 'c', n: 220, ranks: 3, gap: .78, seed: 5, lag: 1.8, fall: [[24, 62, .22]], track: [[0, E(-64), 'march', 84], [18, E(-40), 'charge', 84], [37, E(18), 'fire', 84], [56, null, 'march', 84], [60, null, 'run', 264, {fan: 8, mix: ['run', 'low', 'march']}], [80, E(-46), 'fire', 84]]},
    {k: 'u', n: 200, ranks: 2, gap: .76, seed: 15, lag: 1.4, fall: [[44, 70, .16]], track: [[0, E(130), 'stand', 264], [30, E(130), 'march', 264], [42, E(96), 'charge', 264], [54, E(58), 'fire', 264], [64, null, 'charge', 264], [80, E(20), 'fire', 264]]}],
  people: [
    ...gunners(E(-74, 30), 84, 'c', .3), ...gunners(E(-74, 46), 84, 'c', .62),
    {id: 'rod', k: 'cc', seed: .099, name: 'Gen. Robert Rodes', to: 33, track: [[0, E(-78, 6), 'walk'], [18, E(-52, 6), 'urge', 84], [23, null, 'trot'], [31, E(-28, 6), 'slump', 84]]}, {k: 'cc', seed: .099, from: 33, track: [[33, E(-28, 6), 'rear', 84], [34.7, null, 'bolt'], [46, E(-90, 34), 'empty', 264]]},
    {id: 'rod2', k: 'c', officer: 1, seed: .099, name: 'Gen. Robert Rodes', from: 33, track: [[33, E(-28, 7.1), 'fall1', 84]]}, {k: 'c', officer: 1, seed: .65, track: [[0, E(-80, 10), 'offwalk'], [20, E(-54, 11), 'run'], [33, E(-31, 11), 'run'], [36, E(-28.6, 8.2), 'tend', 20]]},
    {id: 'rus', k: 'uc', seed: .156, name: 'Gen. David Russell', to: 57, track: [[0, E(122, 8), 'stand', 264], [28, null, 'urge', 264], [33, null, 'walk'], [44, E(86, 8), 'urge', 264], [48, null, 'trot'], [55, E(66, 8), 'slump', 264]]}, {k: 'uc', seed: .156, from: 57, track: [[57, E(66, 8), 'rear', 264], [58.7, null, 'bolt'], [70, E(128, 30), 'empty', 84]]},
    {id: 'rus2', k: 'u', officer: 1, seed: .18, name: 'Gen. David Russell', from: 57, track: [[57, E(66, 9.1), 'fall1', 264]]}, {k: 'u', officer: 1, seed: .302, track: [[0, E(126, 12), 'stand', 264], [33, null, 'run'], [56, E(70, 13), 'run'], [59, E(67, 10.3), 'tend', 200]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, E(128, 0), 'carry', 264], [30, null, 'carrywalk'], [42, E(94, 0), 'carrywalk'], [54, E(56.5, 0), 'carry', 264], [64, null, 'carrywalk'], [80, E(18.6, 0), 'carry', 264]]}, {id: 'cen', k: 'c', seed: .72, track: [[0, E(-61, 0), 'carrywalk'], [18, E(-37, 0), 'carrywalk'], [37, E(20, 0), 'carry', 84], [60, null, 'carrywalk'], [80, E(-44, 0), 'carry', 84]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}, {kind: 'battle', by: [[0, 'cen']]}],
  cams: {main: [[0, {at: E(56, 30), d: 42, yaw: 292, p: 12}], [18, {on: 'rod', d: 19, yaw: 62, p: 9, cut: 8}], [30, {at: E(-28, 6), d: 13, yaw: 74, p: 9, cut: 6}], [42, {on: 'rus', d: 17, yaw: 286, p: 9, cut: 6}], [54, {at: E(66, 7), d: 14, yaw: 300, p: 9, cut: 6}], [64, {at: E(30), d: 46, yaw: 320, p: 13, cut: 8}]]}
}; }
// Sheridan, Personal Memoirs, vol. 2, pp. 71-82: on the Valley Pike south of Mill Creek he met "hundreds of slightly wounded men, throngs of others unhurt but utterly demoralized, and baggage-wagons by the score"; then he rode on, hat in hand, and the men who saw him turned back and cheered. Rienzi was black.
{ const R = from([-2180, 2112], 193.6), N = 13.6;
const walker = (d, w, act, seed, turn) => ({k: 'u', plain: act !== 'march', seed, track: [[0, R(d, w), act], [turn - .8, R(d - (turn - .8) * (act === 'hurt' ? .7 : 1.25), w), 'easy', 150 + seed * 60], [turn + 1, null, 'urge', 193], ...(act === 'hurt' ? [[turn + 9, null, 'easy', 193]] : [[turn + 7, null, 'run'], [turn + 30, R(d + 34, w * .6), 'march', 193.6]])]});
SCENES.ride = {
  stars: 35, clear: [[...R(60), 150]],
  wagons: [{id: 'w1', driver: 'u', track: [[0, R(56, 3), 'trot'], [22, R(10, 4), 'walk'], [30, R(0, 5), 'stand', N]]}, {driver: 'u', track: [[0, R(76, 3), 'trot'], [26, R(24, 4.4), 'walk'], [34, R(16, 5), 'stand', N]]}],
  bodies: [{k: 'uc', n: 14, ranks: 7, gap: 1.8, deep: 3.8, seed: 9, track: [[0, R(-48, -1), 'walk'], [18, R(-22, -1), 'stand', 193.6], [30, null, 'trot'], [36, R(0, -1), 'gallop'], [64, R(176, -1), 'gallop', 193.6]]}],
  people: [
    {id: 'she', k: 'uc', seed: .044, name: 'Gen. Sheridan', track: [[0, R(-26, -1.4), 'walk'], [7, R(-15, -1.4), 'slump', 193.6], [14, null, 'walk'], [20, R(-4, -1.4), 'stand', 193.6], [29, null, 'urge', 193.6], [32, null, 'trot'], [36, R(12, -1.2), 'gallop'], [44, R(56, -1), 'urge', 193.6], [47, null, 'gallop'], [64, R(168, -1), 'gallop', 193.6]]},
    {k: 'uc', seed: .36, track: [[0, R(-30, .6), 'walk'], [15, R(-20, .8), 'walk'], [21, R(-9, .6), 'stand', 193.6], [33, null, 'trot'], [38, R(8, .8), 'gallop'], [64, R(158, .8), 'gallop', 193.6]]}, {k: 'uc', seed: .6, track: [[0, R(-32, -3), 'walk'], [15, R(-22, -3), 'walk'], [21, R(-10, -3), 'stand', 193.6], [33, null, 'trot'], [38, R(6, -3), 'gallop'], [64, R(155, -2.6), 'gallop', 193.6]]},
    {id: 'fug', k: 'u', plain: 1, seed: .46, track: [[0, R(16, -2), 'walk'], [18, R(.4, -2.6), 'plead', 13], [30, null, 'easy', 60], [36, null, 'urge', 193]]},
    ...[[26, -3.6, 'hurt', .2, 33], [30, -5, 'walk', .81, 34], [34, 1.4, 'hurt', .57, 35], [38, -4, 'march', .36, 35.5], [41, -2.8, 'walk', .29, 36], [46, .6, 'hurt', .63, 38], [50, -4.6, 'walk', .9, 39], [55, -3, 'march', .15, 40], [60, 1.2, 'walk', .74, 42], [66, -4.2, 'hurt', .5, 43], [72, -3.2, 'walk', .05, 45], [78, .4, 'walk', .41, 46], [86, -4, 'march', .68, 48], [93, -3, 'walk', .24, 50]].map(a => walker(...a))],
  cams: {main: [[0, {at: R(10), d: 27, yaw: 222, p: 11}], [14, {at: R(0, -2), d: 12, yaw: 232, p: 8, cut: 8}], [31, {on: 'she', d: 15, yaw: 226, p: 8, cut: 7}], [46, {on: 'she', d: 17, yaw: 176, p: 9, cut: 10}]],
    sheridan: [[0, {on: 'she', d: 10, yaw: 160, p: 8}], [18, {at: R(-1, -2), d: 9.5, yaw: 212, p: 8, cut: 7}], [33, {on: 'she', d: 14, yaw: 250, p: 8, cut: 7}]]}
}; }
// The Stonewall Cemetery and the National Cemetery were laid out after the war on the east side of town; the women of Winchester had the Confederate dead brought in. Who is shown, and the boards, are ours.
SCENES.graves = {
  boards: [{at: [226, -416], n: 14, rows: 4, a: 16, gap: 1.6, deep: 3.1}],
  people: [
    {id: 'wid', k: 'm', folk: 1, seed: .15, track: [[0, [240, -430], 'walk'], [17, [236.4, -410.6], 'hold', 10], [30, null, 'tend', 10], [40, null, 'hold', 10]]}, {k: 'v', folk: 1, s: .6, seed: .4, track: [[0, [241, -430.4], 'walk'], [17.4, [237.6, -410.2], 'easy', 10]]},
    {k: 'm', folk: 1, seed: .5, track: [[0, [231, -406.6], 'tend', 10], [24, null, 'hold', 10]]}, {k: 'w', folk: 1, seed: .72, track: [[0, [243.4, -405.2], 'easy', 10]]},
    {k: 'v', folk: 1, seed: .33, track: [[0, [251.6, -401.6], 'dig', 300]]}, {k: 'l', folk: 1, seed: .6, track: [[0, [249.4, -404.4], 'dig', 120]]},
    {k: 'u', plain: 1, seed: .29, track: [[0, [229, -423.6], 'easy', 160]]}, {k: 'u', plain: 1, seed: .57, track: [[0, [227.6, -422.4], 'easy', 150]]}],
  cams: {main: [[0, {at: [238, -410], d: 30, yaw: 300, p: 15}], [20, {at: [236.6, -411], d: 11, yaw: 318, p: 9, cut: 11}], [36, {at: [242, -407], d: 24, yaw: 345, p: 13, cut: 12}]]}
};
// ======== You can trust the bearer ========
// The marker at her house: she taught a small school in a room there and lived with her mother. The pupils at the door are ours.
SCENES.school = {
  people: [
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-379.2, -794.8], 'easy', 300], [8, null, 'give', 320], [20, null, 'easy', 300], [31, null, 'give', 210], [40, null, 'easy', 280]]}, {k: 'm', folk: 1, seed: .5, name: 'Her mother, Rachel', track: [[0, [-378.9, -792.8], 'easy', 290], [24, null, 'hold', 250]]},
    ...[[-396, -760, .6, .4, 'v'], [-396.4, -757.6, .55, .2, 'w'], [-395, -756, .64, .68, 'w'], [-371.6, -826, .6, .82, 'v'], [-372.6, -828, .52, .34, 'w']].map(([x, z, s, seed, k], i) => ({k, folk: 1, s, seed, track: [[0, [x, z], 'walk'], [(i < 3 ? 24 : 27) + i, [-381.4 - (i % 3) * .5, (i < 3 ? -793.6 : -797) + i * .5], 'easy', 110], [38 + i * 1.6, null, 'walk'], [40.4 + i * 1.6, [-378.6, -794.4], 'walk'], [41.6 + i * 1.6, [-377.2, -794.1], 'easy', 110, {hide: 1}]]})),
    {k: 'c', seed: .46, track: [[0, [-380.6, -832], 'march'], [44, [-395.4, -774], 'stand', 200]]}, {k: 'c', seed: .83, track: [[0, [-381.2, -833.4], 'march'], [44, [-395.9, -775.6], 'stand', 200]]}],
  cams: {main: [[0, {at: [-382, -791], d: 11.5, yaw: 136, p: 10}], [20, {at: [-380, -795], d: 7.6, yaw: 140, p: 8, cut: 9}], [36, {at: [-380.4, -795], d: 8.5, yaw: 82, p: 9, cut: 11}]]}
};
// Sheridan, Personal Memoirs, vol. 2, pp. 2-5: two scouts, a cabin just outside the lines near Millwood, a permit to sell vegetables in town three times a week. The cabin and the garden are ours.
{ const C = from([10560, 12240], 0), garden = [[-9, 4], [-9, 1], [-6, 4.4], [-6, 1.2]];
SCENES.cabin = {
  clear: [[10560, 12250, 50]], cabins: [{at: C(0, 0), a: 0}], fences: [{line: [C(-4, -12), C(-15, -12), C(-15, 3), C(-4, 3)]}],
  people: [
    {id: 'laws', k: 'l', folk: 1, seed: .125, name: 'Thomas Laws', track: [[0, C(-10, -5), 'dig', 20], [13, null, 'easy', 120], [17, null, 'walk'], [21, C(-9, -1), 'easy', 100], [30, null, 'give', 100], [38, null, 'easy', 100], [44, null, 'plead', 100]]},
    {id: 'sc1', k: 'uc', seed: .47, name: 'Two of Sheridan’s scouts', to: 22, track: [[0, C(-10, 40), 'walk'], [17, C(-9, 9), 'stand', 270]]}, {k: 'uc', seed: .23, track: [[0, C(-13, 43), 'walk'], [18, C(-12.4, 11), 'stand', 280]]}, {k: 'uc', seed: .47, from: 22, track: [[22, C(-9, 9), 'empty', 270]]},
    {id: 'sc2', k: 'u', plain: 1, seed: .33, from: 22, track: [[22, C(-7.9, 9), 'hold', 200, {lift: 1, rise: 0}], [23.2, C(-7.8, 8), 'walk'], [30, C(-8.8, .8), 'easy', 280], [33, null, 'give', 280], [46, null, 'hold', 280]]}],
  cams: {main: [[0, {at: C(-6, 2), d: 22, yaw: 330, p: 11}], [14, {at: C(-9, 3), d: 13, yaw: 300, p: 9, cut: 8}], [30, {at: C(-8.8, 0), d: 7.5, yaw: 325, p: 8, cut: 8}]]}
};
// Sheridan to Rebecca Wright, 1867 (Burr and Hinton, p. 201): the man "gave the note rolled up in tinfoil to the scout, who awaited him at Millwood. The colored man had carried it in his mouth to that point".
SCENES.handoff = {
  hour: 17.6, clear: [[10560, 12250, 50]], cabins: [{at: C(0, 0), a: 0}], fences: [{line: [C(-4, -12), C(-15, -12), C(-15, 3), C(-4, 3)]}],
  people: [
    {id: 'laws', k: 'l', folk: 1, seed: .125, name: 'Thomas Laws', gear: 'basket', track: [[0, C(-30, -26), 'walk'], [26, C(-10.6, 6.6), 'easy', 60], [28.6, null, 'easy', 60], [31, null, 'give', 60], [38, null, 'easy', 60], [52, null, 'easy', 90]]},
    {id: 'sco', k: 'u', plain: 1, seed: .33, name: 'Sheridan’s scout', to: 46, track: [[0, C(-9.4, 9.4), 'easy', 250], [31.8, null, 'give', 240], [36, null, 'easy', 240], [40, null, 'walk'], [45, C(-8.1, 12.6), 'hold', 0, {rise: 1}]]},
    {k: 'uc', seed: .47, to: 46, track: [[0, C(-8, 13.6), 'empty', 90]]}, {id: 'sc', k: 'uc', seed: .47, from: 46, track: [[46, C(-8, 13.6), 'stand', 90], [47, null, 'trot'], [52, C(-6, 28), 'gallop'], [70, C(8, 130), 'gallop', 70]]}],
  cams: {main: [[0, {on: 'laws', d: 12, yaw: 30, p: 9}], [24, {at: C(-10, 8), d: 8, yaw: 344, p: 8, cut: 8}], [44, {at: C(-8, 14), d: 17, yaw: 62, p: 10, cut: 8}]]}
}; }
// Sheridan's memoirs, p. 4: he might be searched "when he came to the Confederate picket-line", and then he was to swallow the pellet. Whether he was, nobody wrote; the look into his basket is ours. The place, on the Millwood road east of town, is a guess.
{ const R = from([1700, 1046], 331);
SCENES.picket = {
  clear: [[...R(0), 60]], fires: [{at: R(9, 8)}], fences: [{line: [R(2, -3.4), R(2, -9)]}, {line: [R(2, 3.4), R(2, 7)]}],
  people: [
    {id: 'laws', k: 'l', folk: 1, seed: .125, name: 'Thomas Laws', gear: 'basket', track: [[0, R(-32, .6), 'walk'], [24, R(-1.6, .4), 'easy', 335], [30, null, 'give', 335], [40, null, 'easy', 335], [46, null, 'walk'], [84, R(50, .4), 'walk', 335]]},
    {id: 'pic', k: 'c', seed: .46, name: 'A Confederate picket', track: [[0, R(1.4, -1), 'guard', 155], [22, null, 'easy', 155], [27, null, 'tend', 150], [38, null, 'easy', 150], [42, null, 'point', 335], [48, null, 'guard', 155]]},
    {k: 'c', seed: .72, track: [[0, R(2, 2.4), 'guard', 155]]}, {k: 'c', officer: 1, seed: .33, track: [[0, R(6.4, 3.4), 'easy', 170], [26, null, 'offwalk'], [29, R(2.8, 1.1), 'easy', 165], [47, null, 'easy', 335]]},
    {k: 'c', plain: 1, seed: .2, track: [[0, R(8, 9.6), 'sit', 20]]}, {k: 'c', plain: 1, seed: .57, track: [[0, R(10.8, 7.4), 'sit', 200]]}, {k: 'c', plain: 1, seed: .9, track: [[0, R(9.6, 5.8), 'kneel', 120]]}],
  cams: {main: [[0, {on: 'laws', d: 13, yaw: 10, p: 9}], [24, {at: R(0, 0), d: 8, yaw: 26, p: 8, cut: 9}], [46, {at: R(14, 2), d: 17, yaw: 318, p: 10, cut: 9}]]}
}; }
// Rebecca Wright Bonsal in Burr and Hinton, pp. 198-199: her mother; the wounded Confederate officer who boarded next door and had talked two evenings earlier; at three o'clock the messenger comes back for the answer. Their talk was indoors.
SCENES.answer = {
  people: [
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-379.2, -794.8], 'plead', 10, {gear: 'none'}], [8, null, 'hold', 10], [16, null, 'easy', 285], [34, null, 'easy', 285], [41, null, 'hold', 285], [52, null, 'give', 291], [60, null, 'easy', 291]]}, {id: 'rac', k: 'm', folk: 1, seed: .5, name: 'Her mother, Rachel', track: [[0, [-379, -792.9], 'easy', 190], [5, null, 'plead', 190], [12, null, 'hold', 190], [18, null, 'easy', 275]]},
    {id: 'con', k: 'c', officer: 1, bare: 1, seed: .33, name: 'A wounded Confederate officer', gear: 'cane', track: [[0, [-385.8, -776], 'offwalk'], [16, [-381.4, -792.4], 'easy', 130], [20, null, 'give', 130], [29, null, 'point', 200], [34, null, 'easy', 130], [38, null, 'offwalk'], [60, [-388.6, -770], 'easy', 20]]},
    {id: 'laws', k: 'l', folk: 1, seed: .125, name: 'Thomas Laws', gear: 'basket', track: [[0, [-370, -838], 'walk'], [16, [-370, -838], 'walk'], [48, [-381, -795.6], 'give', 105], [57, null, 'easy', 105], [62, null, 'walk'], [84, [-372, -830], 'easy', 25]]}],
  cams: {main: [[0, {at: [-379.6, -794], d: 7, yaw: 112, p: 8}], [16, {at: [-380.2, -793.6], d: 8, yaw: 148, p: 8, cut: 7}], [44, {at: [-380, -795.2], d: 7, yaw: 66, p: 8, cut: 9}]]}
};
// Sheridan's memoirs, pp. 10-14, and the reports: 3 a.m., Wilson's cavalry in front up the Berryville Pike, the Sixth and Nineteenth Corps behind it. Where Sheridan stood then isn't recorded.
{ const R = from([6098, -697], 270);
SCENES.march3 = {
  stars: 35, hour: 4.9, clear: [[...R(10), 90]], hide: ['get'],
  bodies: [{k: 'uc', n: 48, ranks: 12, gap: 1.5, deep: 3.6, seed: 6, track: [[0, R(-10), 'walk', 270], [34, R(66), 'trot', 270], [60, R(150), 'trot', 270]]}, {k: 'u', n: 200, ranks: 50, gap: .85, deep: 1.25, seed: 9, track: [[0, R(-58), 'march', 270], [90, R(68), 'march', 270]]}],
  people: [
    {id: 'she', k: 'uc', seed: .044, name: 'Gen. Sheridan', track: [[0, R(2, -8), 'stand', 200], [14, null, 'urge', 270], [20, null, 'stand', 180], [48, null, 'walk'], [90, R(58, -7), 'walk', 270]]}, {k: 'uc', seed: .36, track: [[0, R(-1, -9.6), 'stand', 190], [49, null, 'walk'], [90, R(53, -8.6), 'walk', 270]]}, {k: 'uc', seed: .6, track: [[0, R(40, -8), 'trot'], [11, R(5.4, -9.4), 'stand', 120], [18, null, 'trot'], [30, R(54, -8), 'walk', 270, {hide: 1}]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, R(-55, 0), 'carrywalk'], [90, R(71, 0), 'carry', 270]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {at: R(4, -6), d: 14, yaw: 205, p: 8}], [18, {at: R(4, -4), d: 20, yaw: 238, p: 10, cut: 9}], [36, {at: R(-4), d: 30, yaw: 292, p: 11, cut: 12}]]}
}; }
// Burr and Hinton, pp. 200-201: nobody suspected her until the watch came, with Sheridan's letter; "the Union people gathered around me in astonishment", and an old man took both her hands in his. Gen. Forsyth brought it, in January 1867. At the door is ours.
SCENES.watch = {
  people: [
    {id: 'for', k: 'u', officer: 1, seed: .302, name: 'Gen. J. W. Forsyth', track: [[0, [-389, -775], 'offwalk'], [13, [-381.2, -793.4], 'officer', 130], [17, null, 'give', 130], [25, null, 'easy', 130], [32, null, 'offwalk'], [37, [-383.6, -790.6], 'easy', 150]]},
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-379.2, -794.8], 'easy', 310], [18, null, 'give', 310], [25, null, 'hold', 300], [40, null, 'hold', 262], [56, null, 'easy', 270]]}, {k: 'm', folk: 1, seed: .5, name: 'Her mother, Rachel', track: [[0, [-378.9, -792.8], 'easy', 290], [26, null, 'hold', 230]]}, {k: 'w', folk: 1, seed: .34, name: 'Her sister Hannah', track: [[0, [-378.8, -796.6], 'easy', 300], [27, null, 'plead', 320], [36, null, 'easy', 300]]},
    {id: 'old', k: 'v', folk: 1, seed: .18, name: 'An old neighbor', track: [[0, [-376.4, -834], "walk"], [4, [-376.4, -834], "walk"], [38, [-380.3, -795], 'hold', 82], [56, null, 'plead', 82]]},
    ...[[-372, -828, -382.4, -797.6, .6, 'w', 40], [-370, -830, -381.6, -799, .44, 'v', 42], [-393, -770, -383.4, -793.4, .72, 'w', 41], [-394.4, -768, -384.4, -796, .15, 'm', 44]].map(([x, z, a, b, seed, k, t]) => ({k, folk: 1, seed, track: [[0, [x, z], 'walk'], [10, [x, z], 'walk'], [t, [a, b], 'easy', 80], [t + 6, null, 'plead', 80], [t + 15, null, 'easy', 80]]}))],
  cams: {main: [[0, {at: [-382, -791.6], d: 10, yaw: 140, p: 9}], [16, {at: [-380, -794.4], d: 6.6, yaw: 82, p: 8, cut: 7}], [34, {at: [-380.8, -795.4], d: 9, yaw: 122, p: 10, cut: 9}]],
    rebecca: [[0, {at: [-380, -794.4], d: 7, yaw: 84, p: 8}], [34, {at: [-380, -795], d: 6, yaw: 148, p: 8, cut: 9}]]}
};
// Burr and Hinton, p. 200: "they showed their dislike for me in many ways. The boys used to spit at me on the street"; a letter in the same book says she lost her school and had to leave. The coach is ours.
SCENES.shunned = {
  wagons: [{id: 'coach', driver: 'h', track: [[0, [-372.4, -838], 'walk'], [17, [-384.6, -799], 'stand', 196], [46, [-384.6, -799], 'walk'], [86, [-403, -736], 'stand', 196]]}],
  people: [
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-396, -765], 'walk', null, {lean: .1}], [21, [-381, -792.6], 'easy', 200], [27, null, 'hold', 30], [34, null, 'walk'], [37.6, [-383.2, -796.8], 'walk', 196, {rise: .5}], [38.4, [-383.6, -796.2], 'walk', 196, {lift: .5, rise: 1.05}], [39.4, [-384.2, -797.4], 'ride', 196, {on: 'coach', f: 1.28, r: .34, lift: 1.06}]]},
    ...[[-391.6, -770.5, .4, .62, 300], [-391, -772, .82, .58, 296], [-390.4, -768.6, .2, .66, 290], [-389.6, -773.4, .68, .55, 300]].map(([x, z, seed, s, f], i) => ({k: 'v', folk: 1, s, seed, track: [[0, [x, z], 'urge', f], [6 + i * .7, null, 'walk'], [18 + i, [x + 5, z - 15], 'urge', 20], [28 + i, null, 'easy', 40]]})),
    {k: 'w', folk: 1, seed: .6, track: [[0, [-397.2, -773], 'easy', 60], [9, null, 'walk'], [18, [-401.4, -758], 'easy', 200]]}, {k: 'v', folk: 1, seed: .33, track: [[0, [-396.8, -776.6], 'easy', 70], [10, null, 'easy', 250]]},
    {k: 'm', folk: 1, seed: .5, name: 'Her mother, Rachel', track: [[0, [-379, -793.2], 'easy', 300], [25, null, 'hold', 230], [38, null, 'easy', 240], [48, null, 'urge', 220]]}, {k: 'v', folk: 1, seed: .44, gear: 'none', track: [[0, [-378.6, -795.4], 'easy', 300], [19, null, 'walk', null, {gear: 'trunk'}], [24, [-383.2, -800.8], 'tend', 260, {gear: 'none'}], [30, null, 'easy', 330]]}],
  cams: {main: [[0, {at: [-393, -769], d: 11, yaw: 338, p: 9}], [14, {at: [-383, -790], d: 10, yaw: 12, p: 9, cut: 8}], [30, {at: [-382.6, -796], d: 9, yaw: 128, p: 9, cut: 8}], [48, {at: [-390, -782], d: 19, yaw: 212, p: 11, cut: 9}]]}
};
// ======== Lay me down and save the flag ========
// Eddy, 1865, pp. 578-579: she "travelled day and night" with her nephew, more than a hundred miles; the 1908 paper: she bought a wagon and drove all night with Russell. Both name only him with her; who held the reins is not recorded, and a reader of the story says it was him. Her road isn't recorded. This is the Martinsburg Pike in the woods south of Stephenson's Depot; the way home, below, is on the old road by Bath.
{ const R = from([4253.7, -6378.6], 222.8), B = from([-3666, -7013], 351);
SCENES.nightroad = {
  stars: 35, hour: 2.5, clear: [[...R(90), 170]],
  wagons: [{id: 'amb', lamp: 1, track: [[0, R(-60), 'trot'], [34, R(44), 'walk'], [46, R(62), 'trot'], [96, R(214), 'trot', 223]]}],
  people: [
    {id: 'mar', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, track: [[0, R(-60), 'ride', 223, {on: 'amb', f: 1.28, r: .34, lift: 1.06}]]},
    {id: 'rus', k: 'u', officer: 1, s: .96, name: 'Lt. Martin Russell', side: 'u', seed: .149, track: [[0, R(-60), 'ride', 223, {on: 'amb', f: 1.28, r: -.32, lift: 1.06}]]}],
  cams: {main: [[0, {on: 'amb', d: 17, yaw: 192, p: 8}], [20, {on: 'amb', d: 9.5, yaw: 10, p: 7, cut: 10}], [40, {on: 'amb', d: 15, yaw: 158, p: 9, cut: 11}], [60, {on: 'amb', d: 26, yaw: 206, p: 12, cut: 12}]]}
};
// Eddy, p. 579: she got a coffin and took him away in the ambulance she had come in, by Hancock.
SCENES.homeward = {
  stars: 35, hour: 9, clear: [[...R(300), 170]],
  wagons: [{id: 'amb', coffin: 1, track: [[0, B(0), 'walk'], [70, B(112), 'walk', 351]]}],
  people: [
    {id: 'mar', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, track: [[0, B(0), 'ride', 351, {on: 'amb', f: 1.28, r: .34, lift: 1.06}]]},
    {id: 'rus', k: 'u', officer: 1, s: .96, name: 'Lt. Martin Russell', side: 'u', seed: .149, track: [[0, B(0), 'ride', 351, {on: 'amb', f: 1.28, r: -.32, lift: 1.06}]]},
    ...crowd(B, [[44, -7, 'v', 1, .33, 'hold', 80], [45.4, -7.4, 'w', 1, .6, 'hold', 80]])],
  cams: {main: [[0, {on: 'amb', d: 11, yaw: 318, p: 11}], [14, {on: 'amb', d: 11, yaw: 196, p: 8, cut: 9}], [30, {on: 'amb', d: 24, yaw: 340, p: 11, cut: 12}]]}
}; }
}
