// The acted scenes of the other four stories, for scene.js. Places are metres east and south of 39.18 N, 78.16 W; times are seconds of each scene's own clock; facings are compass bearings.
// What the sources tell is named at each scene. Ours everywhere: the exact spots and minutes, how many people stand for a crowd or a regiment, their faces, clothes, horses and gestures. Talk that took place indoors is shown at the door or in the yard.
window.SCENES ||= {};
{
const litter = (t0, a, t1, b, face, seed, who = 'p', k = 'u') => { const r = face * Math.PI / 180, sx = Math.sin(r), sz = -Math.cos(r), at = (p, d) => [p[0] + sx * d, p[1] + sz * d]; return [
  {k, bare: 1, litter: 1, seed, lift: .79, track: [[t0, a, 'dead', face, {hide: 1}], [t0 + .1, a, 'dead', face], [t1, b, 'dead', face, {rise: -.64}], [t1 + 1.6, b, 'dead', face, {lift: -.64}]]},
  ...[1.24, -1.24].map((d, i) => ({k: who, plain: 1, folk: who === 'v' ? 1 : 0, seed: seed + .17 + i * .21, track: [[t0, at(a, d), 'bearwalk', face, {hide: 1}], [t0 + .1, at(a, d), 'bearwalk', face], [t1, at(b, d), 'kneel', face], [t1 + 3, at(b, d), 'walk'], [t1 + 24, a, 'walk', face + 180, {hide: 1}]]}))]; };
// ======== Our war home ========
// Mary Anna Jackson, Memoirs, 1895, pp. 210-211: midnight, Taylor's Hotel, her escort an old clergyman, soldiers silent on the sidewalk, a man in an overcoat with his cap down who follows her up the stairs and catches her from behind.
SCENES.stage = {
  wagons: [{id: 'coach', driver: 'h', track: [[0, [-464, -528], 'walk'], [13, [-446.5, -566], 'stand', 25], [42, [-446.5, -566], 'walk'], [70, [-436.5, -622], 'stand', 16]]}],
  people: [
    {id: 'anna', k: 'w', folk: 1, name: 'Mary Anna Jackson', seed: .15, track: [[0, [-446.06, -566.13], 'ride', 25, {on: 'coach', f: .3, r: .35, lift: .95}], [15.2, [-446.99, -564.69], 'walk', 205, {lift: .95, rise: .45}], [16.2, [-447.31, -564.23], 'walk', 205, {lift: .45, rise: 0}], [17, [-447.59, -563.86], 'walk'], [18.6, [-449, -563.6], 'walk'], [26, [-454.4, -569.5], 'easy', 300, {look: -60}], [28, [-454.4, -569.5], 'easy', 300], [31.5, [-454.4, -569.5], 'hold', 300], [34, [-454.4, -569.5], 'hold', 120], [60, null, 'hold', 120]]},
    {k: 'r', folk: 1, seed: .31, name: 'Her escort, an old clergyman', hush: 30, track: [[0, [-446.69, -566.42], 'ride', 25, {on: 'coach', f: .3, r: -.35, lift: .95}], [13.2, [-447.18, -564.77], 'walk', 205, {lift: .95, rise: .45}], [14, [-447.50, -564.31], 'walk', 205, {lift: .45, rise: 0}], [14.7, [-447.87, -563.99], 'walk'], [15.8, [-450.4, -562.2], 'give', 110], [18, [-450.6, -562], 'walk'], [26.5, [-456, -571], 'easy', 120]]},
    {id: 'jack', k: 'c', officer: 1, seed: .022, name: 'A man in an overcoat', to: 31, track: [[0, [-453.4, -559.6], 'easy', 90], [21, [-453.4, -559.6], 'offwalk'], [30.5, [-453.6, -568.7], 'hold', 310]]},
    {id: 'jack2', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', from: 31, track: [[31, [-453.6, -568.7], 'hold', 310], [60, null, 'hold', 310]]},
    ...[[-454.8, -558.4, 70, .46], [-453.6, -557.4, 20, .63], [-455.6, -560, 90, .28], [-454.6, -556.4, 340, .81]].map(([x, z, f, seed], i) => ({k: 'c', plain: 1, seed, track: [[0, [x, z], i % 2 ? 'guard' : 'easy', f]]}))],
  cams: {main: [[0, {on: 'coach', d: 12, yaw: 22, p: 11}], [14, {at: [-450.5, -563], d: 8, yaw: 4, p: 9, cut: 6}], [27, {at: [-453.6, -568.6], d: 6.5, yaw: 318, p: 9, cut: 6}]],
    jackson: [[0, {at: [-452.4, -560], d: 7.5, yaw: 18, p: 8}], [20, {at: [-452.5, -562.5], d: 7, yaw: 8, p: 9, cut: 6}], [29, {at: [-453.8, -568.5], d: 5.8, yaw: 305, p: 9, cut: 6}]]}
};
// Allan, Dabney, and the Memoirs, p. 229: the telegram of January 31, 1862, and the letter he wrote the same day. That a rider brought it from the telegraph office, and that he stood in the yard, is a guess.
SCENES.order = {
  people: [
    {id: 'rid', k: 'cc', seed: .47, name: 'A messenger', track: [[0, [-486, -962], 'trot'], [15, [-503.5, -1015], 'walk'], [18, [-506, -1019.5], 'stand', 330], [46, [-506, -1019.5], 'walk'], [49, [-503, -1012], 'trot'], [66, [-484, -955], 'stand', 160, {hide: 1}]]},
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', track: [[0, [-512.4, -1027.5], 'officer', 160], [15, [-512.4, -1027.5], 'offwalk'], [20.5, [-507.7, -1020.6], 'give', 100], [24, [-507.7, -1020.6], 'easy', 150], [34, [-507.7, -1020.6], 'offwalk'], [41, [-512.6, -1023.4], 'officer', 205], [60, null, 'officer', 205]]},
    {id: 'aid', k: 'c', officer: 1, seed: .65, track: [[0, [-510.2, -1028.3], 'easy', 190], [22, [-510.2, -1028.3], 'offwalk'], [27, [-509.3, -1022.3], 'easy', 120], [42, [-509.3, -1022.3], 'offwalk'], [45.5, [-507.4, -1020.8], 'give', 90], [52, null, 'easy', 90]]},
    {k: 'c', seed: .33, track: [[0, [-517, -1023], 'guard', 180]]}, {k: 'c', seed: .74, track: [[0, [-502.5, -1027], 'stand', 170]]}],
  cams: {main: [[0, {at: [-509.5, -1023.5], d: 17, yaw: 338, p: 10}], [20, {at: [-508, -1021.5], d: 9, yaw: 322, p: 9, cut: 8}], [40, {at: [-510.5, -1022.5], d: 10, yaw: 345, p: 8, cut: 8}]]}
};
// Dabney, p. 310, Allan and the Memoirs, pp. 241-242: Garnett and the colonels of the Stonewall Brigade called in on March 11, 1862; they were against a night attack; he sent for Mr. Graham, then walked down to the manse to say goodbye.
{ const men = [[-504.6, -1022.6, 285, .18, 'Gen. Garnett'], [-505.4, -1025, 260, .29], [-510.9, -1019.4, 20, .35], [-508, -1018.6, 350, .71], [-512.9, -1021, 70, .57]];
SCENES.council = {
  fires: [{at: [-508.6, -1021.8]}],
  people: [
    {id: 'jac', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', to: 52, track: [[0, [-509.6, -1025.2], 'officer', 165], [6, [-509.6, -1025.2], 'point', 15], [14, [-509.6, -1025.2], 'officer', 165], [28, [-509.6, -1025.2], 'easy', 165], [40, null, 'give', 165], [52, null, 'easy', 165]]},
    ...men.map(([x, z, f, seed, name], i) => ({k: 'c', officer: 1, seed, name, to: 52, track: [[0, [x, z], 'easy', f], [13 + i * 2, [x, z], i % 2 ? 'plead' : 'give', f], [25 + i, [x, z], 'easy', f], [30 + i, [x, z], 'offwalk'], [45 + i, [x + 16 + i, z + 24 + i * 2], 'offwalk'], [60 + i, [x + 24 + i, z + 42 + i * 2], 'easy', 150]]})),
    {id: 'gra', k: 'r', folk: 1, seed: .125, name: 'Rev. James Graham', to: 52, track: [[0, [-494, -970], 'easy', 195], [7.5, null, 'walk'], [24, [-500, -992], 'walk'], [39, [-508.6, -1023.2], 'plead', 340], [44, null, 'easy', 335]]},
    // the walk down to the manse
    {id: 'jac2', k: 'c', officer: 1, seed: .022, name: 'Gen. Jackson', from: 52, track: [[52, [-500.5, -915], 'offwalk'], [64.5, [-499.6, -896.5], 'offwalk'], [72, [-508.5, -888.4], 'officer', 250], [76, [-508.5, -888.4], 'hold', 262], [84, [-508.5, -888.4], 'offwalk'], [98, [-504, -868], 'officer', 180]]},
    {id: 'gra2', k: 'r', folk: 1, seed: .125, name: 'Rev. James Graham', from: 52, track: [[52, [-501.9, -916.4], 'walk'], [65.5, [-500.6, -896], 'walk'], [72.5, [-510.4, -890], 'easy', 200], [85, null, 'plead', 170]]},
    {id: 'mgr', k: 'w', folk: 1, seed: .125, name: 'Mrs. Graham', from: 52, track: [[52, [-512.4, -886.6], 'easy', 60], [75, [-510.3, -887.7], 'hold', 80], [85, null, 'easy', 170]]},
    {k: 'v', folk: 1, s: .66, seed: .4, from: 52, track: [[52, [-511.8, -885], 'easy', 60], [76, null, 'urge', 70]]}, {k: 'v', folk: 1, s: .55, seed: .68, from: 52, track: [[52, [-512.6, -884.2], 'easy', 60], [77, null, 'urge', 70]]}],
  cams: {main: [[0, {at: [-508.6, -1022], d: 12.5, yaw: 330, p: 11}], [30, {at: [-509, -1023.5], d: 9, yaw: 320, p: 9, cut: 9}], [56, {at: [-506.5, -894], d: 19, yaw: 290, p: 11, cut: 9}], [75, {at: [-509.5, -888], d: 9.5, yaw: 282, p: 9, cut: 8}]],
    graham: [[0, {at: [-508.9, -1023.5], d: 11, yaw: 345, p: 10}], [26, {on: 'gra', d: 10, yaw: 335, p: 9, cut: 6}], [52, {on: 'gra2', d: 11, yaw: 300, p: 9, cut: 7}]]}
}; }
// ======== You can trust the bearer ========
// Rebecca Wright Bonsal in Burr and Hinton, 1888, pp. 198-199, and Maj. Moore's letter: about noon, a stranger at the door, tinfoil from his mouth, "she would need it for her answer", back at three. Their talk was indoors with the door shut.
SCENES.knock = {
  people: [
    {id: 'laws', k: 'l', folk: 1, seed: .125, name: 'Thomas Laws', track: [[-26, [-392, -740], 'walk'], [0, [-388.5, -772], 'walk'], [12.5, [-386, -789], 'walk'], [17.5, [-380.7, -795.4], 'give', 111], [22, null, 'easy', 111], [26, null, 'give', 111], [33, null, 'easy', 111], [37, null, 'plead', 111], [45, null, 'easy', 111], [50, null, 'walk'], [55, [-384, -801], 'walk'], [75, [-374, -827], 'easy', 25]]},
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-377.3, -794.1], 'easy', 291, {hide: 1}], [18.4, null, 'walk', 291], [20, [-379, -794.8], 'easy', 291], [27, null, 'give', 291], [33, null, 'hold', 291], [38, null, 'easy', 291], [44, null, 'plead', 291], [50, null, 'easy', 320], [66, null, 'easy', 335]]},
    {k: 'c', seed: .46, track: [[0, [-390, -780], 'march'], [30, [-378, -818], 'stand', 30], [60, null, 'stand', 30]]}, {k: 'c', seed: .83, track: [[0, [-391, -780.6], 'march'], [30, [-379.2, -819], 'stand', 30], [60, null, 'stand', 30]]},
    {k: 'w', folk: 1, seed: .5, track: [[0, [-372, -829], 'walk'], [45, [-389, -786], 'easy', 200]]}],
  cams: {main: [[0, {on: 'laws', d: 9, yaw: 12, p: 9}], [19, {at: [-379.8, -795.1], d: 7.2, yaw: 150, p: 8, cut: 6}], [50, {at: [-381, -796.5], d: 8, yaw: 168, p: 9, cut: 7}]],
    laws: [[0, {on: 'laws', d: 7.5, yaw: 340, p: 8}], [19, {at: [-379.8, -795.1], d: 6, yaw: 62, p: 9, cut: 6}], [51, {on: 'laws', d: 9, yaw: 18, p: 9, cut: 5}]]}
};
// Burr and Hinton, pp. 199-200: "Hearing sabres clattering against the steps, I started to the front door, and met two Union officers"; she begged him not to speak of it. Sheridan's memoirs: Crook took him there. They met inside.
SCENES.evening = {
  bodies: [{k: 'u', n: 44, ranks: 11, gap: .8, deep: 1.2, seed: 6, track: [[0, [-391, -742], 'march'], [34, [-389.5, -788], 'march'], [70, [-375, -832], 'stand', 20]]}],
  people: [
    {id: 'ens', k: 'u', seed: .31, track: [[0, [-390.8, -749], 'carrywalk'], [29, [-389.4, -789], 'carrywalk'], [65, [-374, -833], 'carry', 20]]},
    {id: 'she', k: 'uc', seed: .044, name: 'Gen. Sheridan', to: 17, track: [[0, [-390.4, -769], 'walk'], [14, [-383.2, -790.5], 'stand', 25]]}, {k: 'uc', seed: .156, name: 'Gen. Crook', to: 17, track: [[0, [-388.4, -767], 'walk'], [14.5, [-381.9, -787.4], 'stand', 25]]},
    {k: 'uc', seed: .044, from: 17, track: [[17, [-383.2, -790.5], 'empty', 25]]}, {k: 'uc', seed: .156, from: 17, track: [[17, [-381.9, -787.4], 'empty', 25]]},
    {id: 'she2', k: 'u', officer: 1, seed: .078, name: 'Gen. Sheridan', from: 17, track: [[17, [-383.1, -790.6], 'hold', 115, {lift: 1, rise: 0}], [18.3, [-382.3, -791.4], 'offwalk'], [24, [-379.4, -797.3], 'officer', 185], [30, null, 'give', 185], [40, null, 'easy', 185], [46, null, 'plead', 185], [54, null, 'officer', 185]]},
    {id: 'cro', k: 'u', officer: 1, seed: .082, name: 'Gen. Crook', from: 17, track: [[17, [-381.8, -787.5], 'hold', 115, {lift: 1, rise: 0}], [18.3, [-381, -788.6], 'offwalk'], [25, [-381.2, -793.6], 'officer', 120], [31, null, 'easy', 120]]},
    {k: 'u', seed: .36, from: 15, track: [[15, [-386, -786], 'march'], [19, [-384.4, -788.6], 'hold', 60]]},
    {id: 'reb', k: 'w', folk: 1, seed: .094, name: 'Rebecca Wright', track: [[0, [-377.3, -794.4], 'easy', 291, {hide: 1}], [18.4, null, 'walk', 291], [20, [-379, -795.1], 'easy', 280], [27, null, 'easy', 345], [34, null, 'plead', 345], [47, null, 'easy', 345], [60, null, 'hold', 345]]},
    {k: 'm', folk: 1, seed: .5, name: 'Her mother, Rachel', track: [[0, [-377.2, -793.6], 'easy', 300, {hide: 1}], [25.4, null, 'walk', 291], [27, [-378.9, -793.6], 'easy', 320]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {at: [-384.5, -786], d: 15, yaw: 10, p: 11}], [22, {at: [-380, -795], d: 7.4, yaw: 128, p: 8, cut: 7}], [40, {at: [-379.8, -795.3], d: 6.2, yaw: 112, p: 8, cut: 9}]]}
};
// ======== Winchester's war: in the town ========
// Cornelia McDonald's diary, March 1862; soldiers and townspeople carried the wounded in from Kernstown. The dead she saw on the porch are not all shown.
SCENES.courthouse = {
  stars: 34,
  people: [
    ...litter(0, [-462, -496], 24, [-433, -490], 102, .22), ...litter(14, [-463, -497], 38, [-436.5, -487], 102, .55, 'v', 'c'), ...litter(34, [-462, -496], 58, [-437.5, -492.5], 102, .74),
    {id: 'cor', k: 'w', folk: 1, seed: .106, name: 'Cornelia McDonald', track: [[0, [-470, -500], 'walk'], [30, [-437.8, -491], 'easy', 60], [36, null, 'easy', 120, {look: 30}], [40, null, 'walk'], [43, [-434.2, -491.4], 'tend', 20], [70, null, 'tend', 20]]},
    ...[[-431.2, -493.6, .33, 190, 'u'], [-430.4, -485.6, .61, 200, 'u'], [-431.4, -487.6, .87, 170, 'c']].map(([x, z, seed, f, k]) => ({k, bare: 1, plain: 1, seed, track: [[0, [x, z], 'lain', f]]})),
    {k: 's', folk: 1, seed: .18, name: 'A surgeon', track: [[0, [-431.8, -489], 'tend', 130], [26, [-431.8, -489], 'walk'], [30, [-433.4, -488.6], 'tend', 250]]},
    {k: 'u', seed: .42, track: [[0, [-441, -495.5], 'guard', 285]]}, {k: 'u', seed: .8, track: [[0, [-441.6, -485.4], 'guard', 285]]},
    {k: 'u', plain: 1, seed: .26, track: [[0, [-444, -483.6], 'sit', 250]]}, {k: 'u', plain: 1, seed: .69, track: [[0, [-446.4, -485.4], 'sit', 210]]}],
  cams: {main: [[0, {at: [-448, -493], d: 15, yaw: 84, p: 11}], [22, {on: 'cor', d: 11, yaw: 92, p: 10, cut: 9}], [42, {at: [-434.5, -490], d: 9, yaw: 82, p: 11, cut: 8}]]}
};
// Mrs. Graham to Mrs. Jackson, April 3, 1862: the Union army coming in "marching to the music of their brass bands". Drums stand for the bands.
SCENES.bands = {
  stars: 34,
  bodies: [{k: 'u', n: 132, ranks: 33, gap: .85, deep: 1.25, seed: 9, track: [[0, [-473, -937], 'march', 200], [110, [-526, -791], 'march', 200]]}],
  people: [
    ...[0, 1, 2, 3, 4, 5].map(i => ({k: 'u', plain: 1, seed: .13 + i * .15, track: [[0, [-475.5 + (i % 3) * .95 - (i > 2 ? .6 : 0) , -932.5 + (i % 3) * .5 - (i > 2 ? 1.5 : 0)], 'drumwalk', 200], [110, [-528.5 + (i % 3) * .95 - (i > 2 ? .6 : 0), -786.5 + (i % 3) * .5 - (i > 2 ? 1.5 : 0)], 'drum', 200]]})),
    {id: 'off', k: 'uc', seed: .099, track: [[0, [-478, -926], 'walk'], [110, [-531, -780], 'stand', 200]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, [-476.8, -929.6], 'carrywalk'], [110, [-529.8, -783.6], 'carry', 200]]},
    {id: 'mgr', k: 'w', folk: 1, seed: .125, name: 'Mrs. Graham', track: [[0, [-512.2, -886.4], 'easy', 70], [30, null, 'easy', 100]]}, {k: 'v', folk: 1, s: .6, seed: .4, track: [[0, [-511, -885], 'easy', 60]]}, {k: 'r', folk: 1, seed: .125, track: [[0, [-513, -887.8], 'easy', 70]]}],
  flags: [{kind: 'union', by: [[0, 'ens']]}],
  cams: {main: [[0, {at: [-500, -893], d: 26, yaw: 322, p: 12}], [28, {at: [-510.5, -886.5], d: 10, yaw: 116, p: 8, cut: 9}]]}
};
// Randolph McKim, A Soldier's Recollections, pp. 101-104: that Sunday morning at Mrs. Lee's. The meeting at the door is ours.
SCENES.breakfast = {
  people: [
    {id: 'lee', k: 'm', folk: 1, seed: .15, name: 'Mary Greenhow Lee', track: [[0, [-297.6, -597.2], 'easy', 285], [12, null, 'urge', 285], [22, null, 'hold', 285], [32, null, 'easy', 285], [46, null, 'walk'], [49, [-294.4, -597], 'easy', 90, {hide: 1}]]},
    {k: 'w', folk: 1, seed: .094, name: 'Laura Lee', track: [[0, [-298, -595.4], 'easy', 285], [13, null, 'urge', 285], [30, null, 'give', 285], [44, null, 'walk'], [47.5, [-294.4, -597], 'easy', 90, {hide: 1}]]},
    {id: 'mck', k: 'c', seed: .038, name: 'Randolph McKim', track: [[0, [-306, -626], 'march'], [19, [-299.6, -598], 'easy', 105], [22, null, 'hold', 105], [32, null, 'easy', 105], [40, null, 'march'], [44.4, [-294.4, -596.8], 'stand', 105, {hide: 1}]]},
    {k: 'c', seed: .46, track: [[0, [-307.2, -627], 'march'], [20, [-300.8, -596.4], 'easy', 95], [41, null, 'march'], [46, [-294.4, -597], 'stand', 95, {hide: 1}]]}, {k: 'c', seed: .72, track: [[0, [-305, -630.5], 'march'], [21, [-301.4, -599.2], 'easy', 110], [43, null, 'march'], [48.8, [-294.4, -597], 'stand', 95, {hide: 1}]]},
    {k: 'w', folk: 1, seed: .3, track: [[0, [-307, -607], 'urge', 340]]}, {k: 'v', folk: 1, seed: .61, track: [[0, [-308.4, -606], 'urge', 350]]}],
  bodies: [{k: 'c', n: 30, ranks: 10, gap: .9, deep: 1.4, open: .8, seed: 5, lag: 2, track: [[0, [-309, -650], 'march'], [60, [-322, -572], 'march', 190]]}],
  cams: {main: [[0, {at: [-300.5, -601], d: 15, yaw: 62, p: 10}], [20, {at: [-299, -597.5], d: 8, yaw: 72, p: 9, cut: 9}]]}
};
// Worsham, pp. 87-88: "men, women, and children ran into the streets to welcome us ... The bullets from the enemy were flying through the streets". The street is Loudoun; he names none.
SCENES.welcome = {
  bodies: [{k: 'c', n: 60, ranks: 15, gap: 1.2, deep: 1.9, open: 1.6, seed: 8, lag: 2.5, track: [[0, [-474, -506], 'run', null, {mix: ['run', 'run', 'low', 'march']}], [46, [-418, -622], 'run', 25]]},
    {k: 'u', n: 26, ranks: 9, gap: 1.6, deep: 2.6, open: 2.4, seed: 14, lag: 2, track: [[0, [-442, -572], 'run', null, {mix: ['run', 'bolt', 'run']}], [30, [-404, -652], 'run', 25, {hide: 1}]]}],
  people: [
    {id: 'wor', k: 'c', seed: .46, name: 'Sgt. John Worsham', track: [[0, [-472, -512], 'run'], [21, [-449.6, -558], 'march'], [24, [-448, -561], 'hold', 300], [34, null, 'easy', 300], [38, null, 'run'], [42.6, [-448.8, -574.5], 'run'], [56, [-438.5, -612], 'run', 16]]},
    {k: 'w', folk: 1, seed: .38, track: [[0, [-456, -566], 'urge', 120], [18, null, 'walk'], [24, [-449.3, -561.6], 'hold', 105], [36, null, 'urge', 60]]}, {k: 'v', folk: 1, seed: .82, track: [[0, [-456.4, -563], 'urge', 110], [20, null, 'walk'], [26, [-449.8, -559.8], 'hold', 120], [37, null, 'urge', 40]]},
    {k: 'w', folk: 1, seed: .6, track: [[0, [-455, -570], 'urge', 130]]}, {k: 'v', folk: 1, s: .6, seed: .2, track: [[0, [-453.5, -566.4], 'urge', 130], [23, null, 'walk'], [28, [-450, -563], 'urge', 130]]}, {k: 'w', folk: 1, s: .55, seed: .9, track: [[0, [-454.4, -565], 'urge', 120]]},
    {k: 'm', folk: 1, seed: .5, track: [[0, [-456.6, -559], 'plead', 100]]}],
  cams: {main: [[0, {on: 'wor', d: 9, yaw: 22, p: 17}], [22, {at: [-450.5, -560.5], d: 7, yaw: 12, p: 9, cut: 6}], [42, {at: [-444, -574], d: 11, yaw: 25, p: 10, cut: 8}]]}
};
}
