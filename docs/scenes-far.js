// Scenes for four stops that happened far outside the map, for scene.js: Cumberland, Chicago, Washington, and Sheridan's camp west of Berryville.
// The rooms, the hall, the church and the cemetery are sets in a dark space of their own (rooms in scene.js); a caption names the town and says what is a guess. Nobody left a description of any of these rooms that we have read.
window.SCENES ||= {};
{
const RAD = Math.PI / 180, from = (p, b) => (d, w = 0) => [p[0] + Math.sin(b * RAD) * d + Math.cos(b * RAD) * w, p[1] - Math.cos(b * RAD) * d + Math.sin(b * RAD) * w];
const TOP = 1, EYE = 1.85, floor = (p, r = 19) => ({x: p[0], z: p[1], a: 0, top: TOP, near: r, far: r + .01, wide: r}), cam = (at, d, yaw, p, cut, up = EYE) => ({at, d, yaw, p, up, ...(cut != null ? {cut} : {})}), SNAP = .02;
// ======== Lay me down and save the flag: Marian in Cumberland ========
// The marker at Kernstown and the 1908 account put her in Cumberland when the battle was fought. What she did that day is not recorded.
{ const A = [-3150, 4250], R = from(A, 0);
SCENES.waiting = {
  hour: 15, place: [[0, 'Cumberland, Maryland. What the room looked like, and what she did that day, are guesses.']], rise: [floor(A)],
  rooms: [{at: A, dark: 38, w: 7, d: 5.4, h: 3.2, wall: '#a9a58c', floor: '#71553b', rug: [3.4, 2.4, '#6a3430'], windows: [1.1], curtain: '#d8d0bb', curtain2: '#c5bca5',
    things: [['cloth', .9, -1.5, 0, 1.2, .8, '#5c3a38'], ['papers', .9, -1.45], ['lamp', 1.1, -1.95], ['chair', .1, -1.6, 180], ['chair', 1.9, 2.5, 320], ['trunk', 2.2, -2.7], ['frame', 2.6, -1.5, 180]]}],
  people: [{id: 'mar', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, track: [[0, R(1.75, .55), 'easy', 52], [13, null, 'walk'], [15.6, R(1.25, -.7), 'easy', 270], [18.5, null, 'give', 268, {gear: 'paper'}], [28.5, null, 'walk', null, {gear: 'paper'}], [31, R(1.7, .6), 'give', 62, {gear: 'paper'}], [37, null, 'hold', 48, {gear: 'none'}]]}],
  cams: {main: [[0, cam(R(.9, .3), 6.4, 352, 5)], [15, cam(R(1.1, -.6), 4.6, 22, 6, 7)], [32, cam(R(1.5, .6), 4.1, 342, 7, 7, 1.55)]]}
}; }
// ======== Home to Chicago ========
// Eddy, 1865: he lay in state in Bryan Hall, "visited by thousands"; the high mass at St. Mary's. The New York Times, Aug. 7, 1864: Mrs. Mulligan fainted in church and was long unconscious (she is shown being helped, not falling). The monument, about twenty-five feet high, a shaft with a Celtic cross, was dedicated on Decoration Day 1885 with her and her daughters on the platform.
{ const A = [-3150, 4250], B = [-2950, 4200], C = [-3300, 4200], H = from(A, 0), M = from(B, 0), L = from(C, 0), kinds = 'vwvuwrvwuvwvlwvu';
  const file = [...Array(20)].map((_, i) => { const k = kinds[i % 16], t = -19 + i * 1.7, man = !/[wb]/.test(k), y = .1 + (i % 3) * .08; return {k, folk: /[uc]/.test(k) ? 0 : 1, plain: /[uc]/.test(k) ? 1 : 0, bare: man ? 1 : 0, seed: (.13 + i * .237) % .97, track: [[t, H(y - .5, 6.6), 'walk'], [t + 7.6, H(y, .5), 'hold', 350], [t + 9, null, 'walk'], [t + 17, H(y - .5, -6.6), 'walk', 270, {hide: 1}]]}; });
  const pews = [[.3, 2.6], [.3, -2.6], [-1.1, 2.6], [-1.1, -2.6], [-2.5, 2.6], [-2.5, -2.6]], sat = pews.flatMap(([f, r], j) => [-1.2, -.4, .4, 1.2].map((q, i) => ({f: f + .04, r: r + q, j, i})).filter(s => !(s.j === 0) && (s.j * 5 + s.i * 3) % 7 !== 2)).map((s, n) => { const k = 'vwvwrvwv'[n % 8]; return {k, folk: 1, bare: k === 'w' ? 0 : 1, seed: (.21 + n * .173) % .97, track: [[0, M(s.f, s.r), 'ride', 0]]}; });
  const seat = r => M(.34, r), yard = [[-.5, -3.4], [-.9, -2.3], [-.4, -1.1], [-1.9, -3], [-2, -1.7], [-1.6, -.4], [-3.1, -2.4], [-3, -1], [-2.8, .5], [-1.2, .9], [-4.2, -1.8], [-4.1, -.2], [-3.9, 1.4], [-2.4, 2]];
SCENES.chicago = {
  hour: 11, place: [[0, 'Bryan Hall, Chicago. How the hall was arranged is a guess.'], [13, 'St. Mary’s Church, Chicago, August 2, 1864. The inside of the church is a guess.'], [20, 'Calvary Cemetery, Evanston, Decoration Day 1885. The monument follows its description; the rest is a guess.']], rise: [floor(A), floor(B), floor(C)],
  rooms: [
    {at: A, dark: 38, w: 14, d: 11, h: 5.6, wall: '#9c8f7c', floor: '#6a4e36', rail: 0, windows: [[-4.6, 2.6, 1.2], [4.6, 2.6, 1.2]], pane: '#cfd6d4', curtain: '#1d1a1f', curtain2: '#29252b', things: [['bier', 2.4, 0], ['candle', 3.7, -2.1], ['candle', 3.7, 2.1], ['candle', 1.2, -2.1], ['candle', 1.2, 2.1], ['drape', 5.3, 0, 0, 3.6], ['drape', 5.3, -3.0, 0, 2.2], ['drape', 5.3, 3.0, 0, 2.2]]},
    {at: B, dark: 38, w: 12, d: 15, h: 7.6, wall: '#b8ae98', floor: '#64503c', rail: 0, windows: [[-4.3, 3.6, 1.8], [4.3, 3.6, 1.8]], pane: '#c9b98e', things: [['altar', 5.4, 0, 180], ['coffin', 2.5, 0], ['candle', 3.4, -.9], ['candle', 3.4, .9], ...pews.map(([f, r]) => ['pew', f - .02, r, 0, 3.6])]},
    {at: C, dark: 38, tint: '#9db3c4', w: 37.8, d: 37.8, floor: '#5c7340', plain: 1, things: [['monument', 5.5, 0], ['stand', 2.6, 5.4, 318, 5.2, 2.4]]}],
  flags: [{kind: 'union', to: 13, by: [[0, null, H(4.3, -3.1), 20, 1]]}, {kind: 'green', to: 13, by: [[0, null, H(4.3, 3.1), 20, 1]]}, {kind: 'union', from: 20, stars: 38, by: [[0, null, L(3.6, -3.4), 20, 1]]}, {kind: 'green', from: 20, by: [[0, null, L(3.6, -5.4), 20, 1]]}],
  people: [
    ...[[3.3, -1.95], [3.3, 1.95], [1.55, -1.95], [1.55, 1.95]].map(([f, r], i) => ({k: 'u', seed: [.28, .74, .52, .9][i], to: 13, track: [[0, H(f, r), 'guard', r < 0 ? 200 : 160]]})), ...file.map(q => ({...q, to: 13})),
    {id: 'pri', k: 'r', folk: 1, bare: 1, seed: .44, name: 'Dr. Butler, his old chaplain', from: 13, to: 20, track: [[0, M(4.25, 0), 'give', 180]]},
    {id: 'mar', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, from: 13, to: 20, track: [[0, seat(1.7), 'ride', 0]]},
    {k: 'w', folk: 1, seed: .33, from: 13, to: 20, track: [[0, seat(2.5), 'ride', 0], [15.4, M(.85, 2.5), 'give', 290]]}, {k: 'w', folk: 1, seed: .62, from: 13, to: 20, track: [[0, seat(.9), 'ride', 0], [16, M(.5, 1.02), 'tend', 88]]}, {k: 'v', folk: 1, bare: 1, seed: .5, from: 13, to: 20, track: [[0, seat(3.3), 'ride', 0]]},
    ...sat.map(q => ({...q, from: 13, to: 20})),
    {id: 'mar2', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, from: 20, lift: .5, track: [[0, L(2.7, 4.5), 'hold', 312]]}, {id: 'dau', k: 'w', folk: 1, name: 'Her daughters', seed: .41, from: 20, lift: .5, track: [[0, L(3.5, 5.1), 'hold', 312]]}, {k: 'w', folk: 1, seed: .77, from: 20, lift: .5, track: [[0, L(2.2, 5.5), 'hold', 318]]},
    {k: 'r', folk: 1, bare: 1, seed: .44, from: 20, lift: .5, track: [[0, L(3.2, 6.3), 'easy', 300]]}, {k: 'v', folk: 1, bare: 1, seed: .68, from: 20, lift: .5, track: [[0, L(1.9, 4.2), 'plead', 290]]},
    ...yard.map(([f, r], i) => ({k: 'vvwvvwvwvvwvvw'[i], folk: 1, bare: 'w' === 'vvwvvwvwvvwvvw'[i] ? 0 : 1, seed: (.07 + i * .213) % .97, from: 20, track: [[0, L(f, r), i % 3 ? 'hold' : 'easy', 5 + (i * 7) % 20]]}))],
  cams: {main: [[0, cam(H(1.6, 0), 9.5, 344, 7)], [12, cam(H(1.9, 0), 7.6, 6, 7, 9)], [13, cam(M(1.6, .6), 9, 14, 10, SNAP)], [15.1, cam(M(1.6, .7), 8.4, 16, 10, 2)], [15.2, cam(M(.45, 1.75), 5, 148, 27, SNAP, 1.1)], [19.9, cam(M(.45, 1.75), 4.4, 142, 25, 4.6, 1)], [20, cam(L(3.4, .8), 15, 350, 3, SNAP, 4.1)], [34, cam(L(3, 3.6), 9, 28, 5, 9, 2.6)]]}
}; }
// ======== Fifteen miles of night: the court, and the President's answer ========
// Official Records, vol. 27, pt. 2, p. 89: Maj. Gen. E. A. Hitchcock, Brig. Gens. W. F. Barry and J. J. Abercrombie, Capt. R. N. Scott judge-advocate; it met in Washington at noon on August 7, 1863, and Milroy came before it the next day at 12:30. Page 197: Lincoln's words of October 27. Rooms, seats and gestures are ours.
{ const A = [-500, -1250], B = [-400, -1350], J = from(A, 0), P = from(B, 0), who = (id, name, seed, r) => ({id, k: 'u', officer: 1, bare: 1, side: 'u', name, seed, to: 18, track: [[0, J(1.95, r), 'ride', 180]]});
SCENES.inquiry = {
  hour: 12.5, place: [[0, 'Washington, August 1863. The room, and who sat where, are guesses.'], [18, 'Washington, October 27, 1863. The President’s room and his visitor are guesses.']], rise: [floor(A), floor(B)],
  rooms: [
    {at: A, dark: 38, w: 9, d: 6.6, h: 3.7, wall: '#a79d84', floor: '#6b5039', windows: [-2.6, 2.6], curtain: '#5b3430', curtain2: '#6a3d38', things: [['cloth', 1.25, 0, 0, 3.9, .95], ['papers', 1.25, -1.1], ['papers', 1.25, 1.2], ['chair', 1.95, -1.25, 180], ['chair', 1.95, 0, 180], ['chair', 1.95, 1.25, 180], ['table', .2, -3.1, 90, 1.2, .7], ['papers', .2, -3.1, 90], ['chair', .2, -3.75, 90], ['chair', -.5, 2.3, 300], ['frame', 3.2, 0, 180, 1.3, .9, '#8b8a6c']]},
    {at: B, dark: 38, w: 8, d: 6, h: 3.9, wall: '#8f9a80', floor: '#5f4631', rug: [5.4, 4, '#4f5a3c'], windows: [-2.2, 1.9], curtain: '#7a3a34', curtain2: '#8a4640', things: [['cloth', .8, 0, 0, 2.3, 1.0, '#3a4a3c'], ['papers', .75, -.1], ['lamp', .9, .95], ['chair', 1.5, 0, 180], ['shelf', 2.75, -.15, 180, 1.5], ['chair', .5, 2.4, 290], ['chair', .6, -2.5, 70]]}],
  people: [
    who('bar', 'Gen. W. F. Barry', .33, -1.25), who('hit', 'Gen. E. A. Hitchcock', .18, 0), who('abe', 'Gen. J. J. Abercrombie', .302, 1.25),
    {k: 'u', officer: 1, bare: 1, side: 'u', name: 'Capt. R. N. Scott', seed: .026, to: 18, track: [[0, J(.2, -3.72), 'ride', 90]]},
    {id: 'mil', k: 'u', officer: 1, bare: 1, side: 'u', name: 'Gen. Milroy', seed: .101, to: 18, track: [[0, J(-2.6, 2.7), 'offwalk'], [3.4, J(-.1, 2.3), 'officer', 318], [6.5, null, 'give', 318], [10.5, null, 'easy', 312], [13.5, null, 'give', 312], [17, null, 'easy', 316]]},
    {id: 'lin', k: 'r', folk: 1, bare: 1, s: 1.09, name: 'President Lincoln', seed: 0.176, from: 18, track: [[0, P(1.5, 0), 'ride', 180], [30, P(1.35, -1.55), 'hold', 120], [33, null, 'walk'], [35.2, P(.0, -1.45), 'easy', 95], [41, null, 'give', 92, {gear: 'paper'}], [52, null, 'hold', 92, {gear: 'none'}]]},
    {id: 'off', k: 'u', officer: 1, bare: 1, seed: .65, from: 18, track: [[0, P(.2, 1.9), 'easy', 300], [33, null, 'offwalk'], [35.4, P(-.1, -.1), 'easy', 275], [44, null, 'give', 275], [52, null, 'hold', 275]]}],
  cams: {main: [[0, cam(J(.7, 0), 7.5, 350, 8)], [12, cam(J(.8, .5), 5.0, 12, 7, 8)], [18, cam(P(.9, .1), 5.4, 8, 7, SNAP)], [29.9, cam(P(1, 0), 4.2, 352, 7, 9)], [30, cam(P(.7, -.9), 5.4, 340, 6, SNAP)], [44, cam(P(.1, -.8), 4.3, 352, 5, 8)]]}
}; }
// ======== The Quaker schoolteacher: Sheridan's question ========
// Sheridan, Personal Memoirs, vol. 2, pp. 1-3: "While occupying the ground between Clifton and Berryville" he asked Crook, who "was acquainted with many of the Union people of Winchester", for somebody reliable there. Where they talked, and when in the day, is not told. The camp stands at the edge of the detailed map, about two miles west of Berryville.
{ const A = [11000, 1650], K = from(A, 20), tent = (f, r, a, w, d) => ({at: K(f, r), a, things: [['tent', 0, 0, 180, w, d]]});
SCENES.question = {
  hour: 18.1, place: [[0, 'Sheridan’s camp west of Berryville. The spot, the hour and the camp are guesses.']], clear: [[A[0], A[1], 60]], fires: [{at: K(-2.2, -3)}],
  rooms: [tent(4.6, 0, 0, 3.4, 4), tent(5.2, -5.4, 12, 2.9, 3.4), tent(5.2, 5.6, 348, 2.9, 3.4), tent(10.5, -3, 0, 2.9, 3.4), tent(10.8, 3.4, 0, 2.9, 3.4), {at: K(.6, 0), a: 20, things: [['table', 0, 0, 0, 1.5, .8], ['map', 0, 0]]}, {at: K(.9, 1.5), a: 0, things: [['chair', 0, 0, 300]]}].map(q => q.things[0][0] === 'tent' ? {...q, a: q.a + 20} : q), flags: [{kind: 'union', by: [[0, null, K(3.1, 2.7), 20, 1]]}], stars: 35,
  people: [
    {id: 'she', k: 'u', officer: 1, side: 'u', name: 'Gen. Sheridan', seed: .078, s: .93, track: [[0, K(1.25, -.35), 'point', 195], [8, null, 'officer', 120], [12, null, 'easy', 110], [15.5, null, 'give', 110], [21, null, 'easy', 110], [33, null, 'hold', 110], [39, null, 'plead', 110], [46, null, 'easy', 112]]},
    {id: 'crm', k: 'uc', side: 'u', name: 'Gen. George Crook', seed: .082, to: 6, track: [[-8, K(-25, 9), 'walk'], [5, K(-3.4, 5.2), 'stand', 330]]}, {k: 'uc', seed: .082, from: 6, track: [[6, K(-3.4, 5.2), 'empty', 330]]},
    {id: 'cro', k: 'u', officer: 1, side: 'u', name: 'Gen. George Crook', seed: .082, from: 6, track: [[6, K(-3.7, 4.3), 'hold', 260, {lift: 1, rise: 0}], [7.2, K(-3.5, 3.7), 'offwalk'], [11, K(.55, 1.25), 'officer', 290], [14, null, 'easy', 290], [19, null, 'give', 290], [25, null, 'urge', 290], [30.5, null, 'hold', 290], [36, null, 'easy', 290]]},
    {k: 'u', seed: .52, track: [[0, K(2.5, -2.4), 'guard', 200]]}, {k: 'u', plain: 1, seed: .28, track: [[0, K(-2.2, -4.5), 'sit', 90]]}, {k: 'u', plain: 1, seed: .9, track: [[0, K(-3.6, -3.3), 'sit', 10]]}, {k: 'u', plain: 1, seed: .33, track: [[0, K(-1, -4.1), 'easy', 130]]},
    {k: 'u', plain: 1, seed: .71, track: [[0, K(8.4, -5), 'walk'], [30, K(8.4, 9), 'easy', 200]]}],
  cams: {main: [[0, {at: K(0, .6), d: 15, yaw: 2, p: 9}], [13, {at: K(.9, .4), d: 7.2, yaw: 36, p: 7, up: .5, cut: 8}], [29, {at: K(.9, .1), d: 6, yaw: 22, p: 6, up: .8, cut: 8}]]}
}; }
}
