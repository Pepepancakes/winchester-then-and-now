// The acted scenes of Mulligan's story, for scene.js. Places are metres east and south of 39.18 N, 78.16 W, the same as the 3D view's; times are seconds of each scene's own clock; facings are compass bearings.
// On record: the stone wall by Pritchard's lane; that he rode up behind the 23rd Illinois, his hat off, was hit in the thigh, and twice more as he was helped down; that his staff and men gathered with their colors and some were shot trying to carry him;
// his words; that Nugent was killed close by; that the men fell back and the Confederates carried him to the Pritchard house. Ours: every exact spot and minute, how many men, their faces, horses and gestures, and who took up the flag.
window.SCENES ||= {};
// ---- before the fight: the colonel in front of his men ----
SCENES.ranks = {
  hide: ['mul'],
  bodies: [{k: 'u', n: 150, ranks: 2, gap: .8, seed: 3, track: [[0, [-2893, 3952], 'stand', 180]]}, {k: 'u', n: 110, ranks: 2, gap: .8, seed: 9, track: [[0, [-2968, 3950], 'stand', 176]]}],
  people: [
    {id: 'mul', k: 'uc', name: 'Col. Mulligan', side: 'u', as: 'Qc', seed: 0.08, track: [[0, [-2860, 3962], 'walk'], [16, [-2889, 3963.5], 'stand', 200], [27, [-2889, 3963.5], 'walk'], [46, [-2916, 3964], 'stand', 190]]},
    {id: 'nug', k: 'uc', name: 'Lt. James Nugent', side: 'u', seed: .149, track: [[0, [-2856.5, 3961], 'walk'], [16, [-2885.6, 3962], 'stand', 205], [28, [-2885.6, 3962], 'walk'], [47, [-2912.5, 3962], 'stand', 195]]},
    {k: 'uc', seed: .72, track: [[0, [-2852, 3963], 'walk'], [17, [-2881, 3964.5], 'stand', 190]]},
    {id: 'ens', k: 'u', seed: .3, track: [[0, [-2894, 3955.5], 'carry', 180]]}, {id: 'en2', k: 'u', seed: .52, track: [[0, [-2891.6, 3955.3], 'carry', 180]]}],
  flags: [{kind: 'green', by: [[0, 'ens']]}, {kind: 'union', by: [[0, 'en2']]}],
  cams: {main: [[0, {on: 'mul', d: 22, yaw: 330, p: 9}], [18, {on: 'mul', d: 11, yaw: 322, p: 7, cut: 9}], [30, {at: [-2890, 3957], d: 24, yaw: 338, p: 9, cut: 6}]]}
};
// ---- "My orders are to go forward": he sends Nugent to Crook, Nugent comes back, and the line goes ----
SCENES.orders = {
  hide: ['mul', 'gor'],
  bodies: [
    {k: 'u', n: 130, ranks: 2, gap: .85, seed: 4, lag: .9, track: [[0, [-2990, 4400], 'stand', 184], [41, [-2990, 4400], 'march', 184], [90, [-2994, 4470], 'stand', 184]]},
    {k: 'u', n: 90, ranks: 2, gap: .85, seed: 8, lag: .9, track: [[0, [-3062, 4395], 'stand', 184], [41.5, [-3062, 4395], 'march', 184], [90, [-3066, 4464], 'stand', 184]]}],
  people: [
    {id: 'mul', k: 'uc', name: 'Col. Mulligan', side: 'u', as: 'qc', seed: 0.08, track: [[0, [-2994, 4385], 'stand', 160], [26, [-2994, 4385], 'stand', 30], [34, [-2994, 4385], 'urge', 184], [41.5, [-2994, 4385], 'walk'], [90, [-2999, 4458], 'stand', 184]]},
    {id: 'nug', k: 'uc', name: 'Lt. James Nugent', side: 'u', seed: .149, track: [[0, [-2990.6, 4384], 'stand', 220], [7, [-2990.6, 4384], 'trot'], [9.5, [-2984, 4375], 'gallop'], [19, [-2948, 4303], 'stand', 20], [19.2, [-2948, 4303], 'stand', 200], [20, [-2944, 4303], 'gallop'], [29.5, [-2984, 4374], 'trot'], [32, [-2990.6, 4381.5], 'stand', 235], [42, [-2990.6, 4381.5], 'walk'], [90, [-2995, 4454], 'stand', 184]]},
    {k: 'uc', seed: .72, track: [[0, [-2998.5, 4381], 'stand', 170], [42.5, [-2998.5, 4381], 'walk'], [90, [-3003, 4452], 'stand', 184]]},
    {id: 'ens', k: 'u', seed: .3, track: [[0, [-2990.4, 4402.5], 'carry', 184], [41, [-2990.4, 4402.5], 'carrywalk', 184], [90, [-2994.6, 4472.5], 'carry', 184]]}],
  flags: [{kind: 'green', by: [[0, 'ens']]}],
  cams: {main: [[0, {on: 'mul', d: 12, yaw: 150, p: 8}], [14, {on: 'mul', d: 15, yaw: 120, p: 9, cut: 8}], [44, {on: 'mul', d: 26, yaw: 172, p: 11, cut: 7}]],
    nugent: [[0, {on: 'nug', d: 10, yaw: 60, p: 8}], [20, {on: 'nug', d: 13, yaw: 120, p: 8, cut: 12}], [34, {on: 'nug', d: 11, yaw: 150, p: 7, cut: 6}]]}
};
// ---- between the orders and the wall ---- The fight by the old church, Hayes's line breaking east of the pike, and the way back over Hoge Run to the lane. Three pictures of one hour, with a cut at 32 and at 44.
// On record: Mulligan reached the church, met Gordon and held behind a stone wall and the church; Breckinridge's men struck Hayes's left and his brigade broke for Pritchard's Hill; Mulligan's left brigade gave way; Harris took his regiments back to the wall along the lane; Gordon's men followed into the dry bed of Hoge Run. Ours: who stood where, how many, and every minute.
SCENES.church = {
  live: {hold: 21.5, to: 40, look: 9, shift: [0, -50]}, /* inside the battle they stay at the church: the units show Hayes breaking and the way back */
  clear: [[-3130, 4062, 105], [-3060, 4046, 60], [-3195, 4090, 60]],
  hide: ['mul', 'gor'],
  bodies: [
    // by the church: west of it, along two sides of the graveyard wall, and the left brigade in the open
    {k: 'u', n: 100, ranks: 2, gap: .9, seed: 4, lag: 1.4, to: 31.9, fall: [[3, 30, .09]], track: [[-30, [-3104, 4506], 'fire', 188], [28, [-3104, 4506], 'run', 345, {line: 348, mix: ['run', 'low', 'run']}], [60, [-3130, 4405], 'stand', 345]]},
    {k: 'u', n: 44, ranks: 2, gap: .95, seed: 7, lag: 1.6, to: 31.9, fall: [[5, 30, .08]], track: [[-30, [-2969.1, 4507.7], 'fire', 144], [29, [-2969.1, 4507.7], 'run', 335, {line: 324, mix: ['run', 'low', 'bolt']}], [60, [-3012, 4415], 'stand', 335]]},
    {k: 'u', n: 30, ranks: 2, gap: .95, seed: 10, lag: 1.6, to: 31.9, fall: [[8, 30, .08]], track: [[-30, [-2998.8, 4508.2], 'fire', 234], [28.5, [-2998.8, 4508.2], 'run', 345, {line: 54, mix: ['run', 'low', 'bolt']}], [60, [-3025, 4412], 'stand', 345]]},
    {k: 'u', n: 110, ranks: 2, gap: .85, seed: 13, lag: 2.6, to: 31.9, fall: [[4, 22, .1], [23, 32, .05]], track: [[-30, [-2886, 4478], 'fire', 176], [22.5, [-2886, 4478], 'run', 345, {line: 356, fan: 16, mix: ['run', 'bolt', 'run', 'low']}], [70, [-2926, 4325], 'stand', 345]]},
    // Gordon's division comes on and fires
    {k: 'c', n: 110, ranks: 2, gap: .95, seed: 5, lag: 1.4, to: 31.9, fall: [[4, 30, .07]], track: [[0, [-3120, 4634], 'march', 5], [9, [-3119, 4621], 'fire', 6], [29.5, [-3119, 4621], 'charge', 6], [60, [-3110, 4520], 'stand', 6]]},
    {k: 'c', n: 90, ranks: 2, gap: .95, seed: 15, lag: 1.4, to: 31.9, fall: [[4, 30, .07]], track: [[0, [-2931, 4620], 'march', 334], [9, [-2937, 4608], 'fire', 334], [30, [-2937, 4608], 'charge', 334], [60, [-2975, 4530], 'stand', 334]]},
    {k: 'c', n: 90, ranks: 2, gap: .95, seed: 25, lag: 1.5, to: 31.9, fall: [[4, 30, .06]], track: [[0, [-2862, 4618], 'march', 352], [8, [-2864, 4606], 'fire', 352], [24, [-2864, 4606], 'charge', 352], [60, [-2885, 4490], 'stand', 352]]},
    // beyond the pike: Hayes, and Breckinridge's men on the end of his line
    {k: 'u', only: 1, n: 150, ranks: 2, gap: .95, seed: 33, lag: 2.4, to: 43.9, fall: [[11, 20, .16]], track: [[-30, [-2452, 4395], 'fire', 174], [17.5, [-2452, 4395], 'run', 322, {line: 354, fan: 22, mix: ['run', 'bolt', 'run', 'low']}], [80, [-2580, 4230], 'stand', 322]]},
    {k: 'c', only: 1, n: 130, ranks: 2, gap: .95, seed: 35, lag: 1.4, to: 43.9, track: [[0, [-2358, 4394], 'march', 276], [10.5, [-2373, 4392], 'fire', 276], [20, [-2373, 4392], 'charge', 276], [70, [-2490, 4360], 'stand', 290]]},
    // over the run
    {k: 'u', n: 74, ranks: 3, gap: 1.15, seed: 4, lag: 2, open: .8, from: 32, to: 43.9, track: [[30, [-3108, 4216], 'run', 345, {line: 345, mix: ['run', 'low', 'run']}], [48, [-3121, 4158], 'stand', 345]]},
    {k: 'u', n: 60, ranks: 4, gap: 1.9, deep: 2.2, seed: 13, lag: 3, open: 1.6, from: 32, to: 43.9, track: [[29, [-3052, 4232], 'run', 340, {line: 340, mix: ['run', 'bolt', 'run', 'low', 'hurt']}], [52, [-3078, 4160], 'stand', 340]]},
    {k: 'u', n: 14, ranks: 1, gap: 2.6, seed: 31, lag: 1.5, from: 32, to: 43.9, track: [[20, [-3092, 4240], 'fire', 184], [39, [-3092, 4240], 'bolt', 345], [60, [-3112, 4166], 'stand', 345]]},
    {k: 'c', n: 120, ranks: 2, gap: 1, seed: 5, lag: 1.6, open: .4, from: 32, to: 43.9, track: [[28, [-3072, 4362], 'charge', 348], [50, [-3088, 4290], 'stand', 348]]},
    // at the wall: the first are in place and hold their fire until the others are over it
    {k: 'u', n: 92, ranks: 2, gap: 1.05, seed: 3, lag: 1.6, from: 44, track: [[40, [-3149.6, 4088.6], 'stand', 158], [57, [-3149.6, 4088.6], 'fire', 158]]},
    {k: 'u', n: 44, ranks: 2, gap: 1.05, seed: 12, lag: 1.8, over: [[-3172, 4100.5], [-3150, 4094], [-3125, 4081.5], [-3072, 4055], [-3061, 4051]], from: 44, track: [[40, [-3095, 4103], 'run', 333.5, {line: 333.5, mix: ['run', 'low', 'run']}], [52.5, [-3112.5, 4070.5], 'stand', 153.5, {line: 333.5}], [58, [-3112.5, 4070.5], 'fire', 153.5, {line: 333.5}]]},
    {k: 'u', n: 40, ranks: 2, gap: 1.05, seed: 16, lag: 2.2, over: [[-3172, 4100.5], [-3150, 4094], [-3125, 4081.5], [-3072, 4055], [-3061, 4051]], from: 44, track: [[42, [-3066, 4098], 'run', 333.5, {line: 333.5, mix: ['run', 'bolt', 'low']}], [56, [-3086, 4059.5], 'stand', 153.5, {line: 333.5}], [60, [-3086, 4059.5], 'fire', 153.5, {line: 333.5}]]},
    {k: 'c', n: 110, ranks: 2, gap: .95, seed: 5, lag: 1.4, from: 44, track: [[40, [-3050, 4238], 'march', 338], [64, [-3062, 4206], 'stand', 336]]},
    {k: 'c', n: 70, ranks: 2, gap: .95, seed: 15, lag: 1.4, from: 44, track: [[40, [-3173, 4274], 'march', 352], [64, [-3176, 4240], 'stand', 352]]}],
  people: [
    {id: 'mul', k: 'uc', name: 'Col. Mulligan', side: 'u', as: 'qc', seed: 0.08, track: [[0, [-3012, 4472], 'urge', 176], [9, [-3012, 4472], 'walk'], [16, [-2990, 4466], 'stand', 110], [23, [-2990, 4466], 'urge', 150], [31.9, [-2990, 4466], 'urge', 150], [32, [-3084, 4206], 'urge', 190], [37, [-3084, 4206], 'trot'], [43.9, [-3094, 4176], 'trot'], [44, [-3045, 4076], 'trot'], [51, [-3046, 4045], 'trot'], [54, [-3056, 4036], 'urge', 190], [62, [-3056, 4036], 'trot'], [76, [-3042, 3986], 'stand', 200]]},
    {id: 'nug', k: 'uc', name: 'Lt. James Nugent', side: 'u', seed: .149, track: [[0, [-3008.4, 4470.5], 'stand', 180], [9.5, [-3008.4, 4470.5], 'walk'], [16.5, [-2986.5, 4463.5], 'stand', 120], [31.9, [-2986.5, 4463.5], 'stand', 160], [32, [-3080, 4202], 'stand', 200], [37.3, [-3080, 4202], 'trot'], [43.9, [-3090, 4173], 'trot'], [44, [-3041.5, 4070], 'trot'], [50, [-3043, 4043], 'trot'], [54, [-3052, 4033], 'stand', 190]]},
    {id: 'ens', k: 'u', seed: .31, track: [[0, [-2984.6, 4503], 'carry', 180], [28, [-2984.6, 4503], 'carrywalk'], [31.9, [-2992, 4489], 'carrywalk'], [32, [-3106, 4212], 'carrywalk'], [43.9, [-3114, 4176], 'carrywalk'], [44, [-3107, 4084], 'carrywalk'], [50.5, [-3115, 4070.5], 'carry', 156]]},
    {id: 'cb', only: 1, k: 'c', name: 'Gordon’s men', side: 'c', seen: 260, seed: .3, track: [[0, [-2931, 4618.5], 'carrywalk', 334], [9, [-2937, 4606.5], 'carry', 334], [30, [-2937, 4606.5], 'carrywalk', 334], [31.9, [-2939, 4602], 'carrywalk', 334], [32, [-3074, 4347], 'carrywalk', 348], [43.9, [-3082.5, 4308], 'carrywalk', 348], [44, [-3052, 4231], 'carrywalk', 338], [64, [-3062.8, 4204], 'carry', 336]]},
    {id: 'hay', only: 1, k: 'uc', name: 'Hayes’s brigade', side: 'u', seen: 260, seed: .62, from: 9, to: 31.9, track: [[0, [-2448, 4382], 'urge', 174], [18, [-2448, 4382], 'trot'], [50, [-2530, 4290], 'stand', 322]]},
    {id: 'hen', only: 1, k: 'u', seed: .36, to: 31.9, track: [[0, [-2452, 4397], 'carry', 174], [18, [-2452, 4397], 'carrywalk'], [60, [-2540, 4280], 'carry', 322]]},
    {id: 'web', only: 1, k: 'c', name: 'Breckinridge’s men', side: 'c', seen: 260, seed: .44, from: 9, to: 31.9, track: [[0, [-2360, 4394], 'carrywalk', 276], [10.5, [-2375, 4392], 'carry', 276], [20, [-2375, 4392], 'carrywalk', 276], [70, [-2492, 4360], 'carry', 290]]}],
  flags: [{kind: 'green', by: [[0, 'ens']]}, {kind: 'union', only: 1, by: [[0, 'hen']]}, {kind: 'battle', only: 1, by: [[0, 'web']]}, {kind: 'battle', by: [[0, 'cb']]}],
  cams: {main: [[0, {on: 'mul', d: 15, yaw: 172, p: 9}], [8, {at: [-2990, 4500], d: 42, yaw: 178, p: 11, cut: 5}], [10.5, {at: [-2425, 4394], d: 78, yaw: 102, p: 9, cut: .05}], [22, {at: [-2892, 4466], d: 34, yaw: 168, p: 9, cut: .05}], [28, {on: 'mul', d: 24, yaw: 196, p: 10, cut: 3}], [32, {at: [-3090, 4196], d: 30, yaw: 176, p: 10, cut: .05}], [44, {at: [-3104, 4072], d: 21, yaw: 172, p: 11, cut: .05}], [64, {at: [-3104, 4074], d: 24, yaw: 166, p: 10, cut: 18}]]}
};
// ---- the stone wall ---- One scene for three stops: 0 he rides up, 31.5 he is hit, 38 to 46 helped down and hit again, 48 they try to carry him, 64 his last command, 71 to 81 the colors and Nugent, 84 the men go, 97 the Confederates are over the wall.
SCENES.wall = {
  live: {hold: 82, to: 90}, /* inside the battle the line stays at the wall until the next step takes it away */
  clear: [[-3130, 4062, 105], [-3060, 4046, 60], [-3195, 4090, 60]],
  hide: ['mul', 'gor'],
  bodies: [
    // the 23rd Illinois and the others behind the wall
    {k: 'u', n: 92, ranks: 2, gap: 1.05, seed: 3, lag: 1.6, fall: [[10, 84, .17], [85, 100, .1]], track: [[-30, [-3149.6, 4088.6], 'fire', 158], [84, [-3149.6, 4088.6], 'run', 330, {fan: 26, mix: ['run', 'run', 'bolt', 'low', 'bolt']}], [118, [-3205, 3995], 'stand', 330, {hide: 1}]]},
    {k: 'u', n: 96, ranks: 2, gap: 1.05, seed: 12, lag: 1.8, fall: [[6, 84, .2], [85, 100, .1]], track: [[-30, [-3097.8, 4066.0], 'fire', 153.5], [83, [-3097.8, 4066.0], 'run', 335, {fan: 24, mix: ['run', 'bolt', 'run', 'low', 'bolt']}], [117, [-3142, 3968], 'stand', 335, {hide: 1}]]},
    // Gordon's men in front, and others round the left of the line
    {k: 'c', n: 110, ranks: 2, gap: .95, seed: 5, lag: 1.4, fall: [[10, 92, .1]], track: [[0, [-3062, 4206], 'march', 336], [18, [-3072, 4182], 'fire', 336], [62, [-3072, 4182], 'march', 336], [78, [-3080, 4164], 'fire', 336], [87, [-3080, 4164], 'charge', 336, {fan: 3}], [113, [-3120, 4093], 'stand', 336]]},
    {k: 'c', n: 70, ranks: 2, gap: .95, seed: 15, lag: 1.4, fall: [[10, 90, .08]], track: [[0, [-3176, 4240], 'march', 352], [20, [-3180, 4212], 'fire', 352], [84, [-3180, 4212], 'charge', 352], [106, [-3189, 4148], 'fire', 352]]},
    {k: 'c', n: 66, ranks: 2, gap: .95, seed: 25, lag: 1.5, fall: [[10, 90, .08]], track: [[0, [-2955, 4128], 'march', 292], [22, [-2984, 4116], 'fire', 292], [82, [-2984, 4116], 'charge', 292], [110, [-3060, 4074], 'fire', 300]]}],
  people: [
    {id: 'mul', k: 'uc', name: 'Col. Mulligan', side: 'u', as: 'qc', seed: 0.08, to: 40, track: [[0, [-3042, 3986], 'gallop', null, {bare: 0}], [11.5, [-3106, 4050], 'trot', null, {bare: 1}], [14, [-3110.5, 4054], 'urge', 190, {bare: 1}], [20, [-3110.5, 4054], 'walk', null, {bare: 1}], [29, [-3123.5, 4060], 'urge', 170, {bare: 1}], [31.6, [-3123.5, 4060], 'rear', 170, {bare: 1}], [33.3, [-3123.5, 4060], 'slump', 170, {bare: 1}]]},
    {k: 'uc', as: 'qc', seed: 0.08, from: 40, track: [[40, [-3123.5, 4060], 'empty', 170], [51, [-3123.5, 4060], 'bolt'], [64, [-3160, 3985], 'empty', 330]]},
    {id: 'mfoot', k: 'u', officer: 1, bare: 1, name: 'Col. Mulligan', side: 'u', as: 'q', seed: 0.08, from: 40, track: [[40, [-3123.3, 4060.1], 'hold', 60, {lift: 1, rise: 0}], [41.3, [-3122.5, 4060.3], 'hurt', 60, {lean: .1}], [45, [-3119.6, 4059.2], 'knees', 70], [47.4, [-3119.6, 4059.2], 'lain', 70], [52, [-3119.6, 4059.2], 'lain', 70, {rise: .55}], [53, [-3119.6, 4059.2], 'lain', 70, {lift: .55}], [57.5, [-3121.2, 4055.2], 'lain', 70, {lift: .55, rise: 0}], [59, [-3121.2, 4055.2], 'lain', 70], [63, [-3121.2, 4055.2], 'sit', 110], [72, [-3121.2, 4055.2], 'lain', 110], [130, null, 'lain', 110]]},
    // his staff: two on foot beside him from the first, two who run in
    {k: 'u', officer: 1, seed: .18, track: [[0, [-3110, 4058], 'easy', 180], [20, [-3110, 4058], 'walk'], [31, [-3121, 4062], 'easy', 200], [33.6, [-3121, 4062], 'plead', 300], [39, [-3121.3, 4061], 'hold', 290], [41, [-3121.6, 4061.1], 'hold', 60], [45, [-3119, 4060.3], 'tend', 340], [52, [-3119, 4060.3], 'hold', 345], [53, [-3119, 4060.3], 'bear', 345], [57, [-3120, 4056.6], 'spin', 330], [140, null, 'spin', 330]]},
    {k: 'u', seed: .47, track: [[0, [-3118, 4074], 'fire', 156], [33, [-3118, 4074], 'run'], [37, [-3123.4, 4062], 'hold', 20], [41, [-3123.6, 4060.9], 'hold', 60], [45, [-3120.9, 4060.9], 'tend', 20], [52, [-3120.9, 4060.9], 'hold', 350], [53, [-3120.9, 4060.9], 'bear', 345], [58, [-3122.6, 4057], 'hold', 30], [60, [-3122.6, 4056.6], 'tend', 30], [86, [-3122.6, 4056.6], 'bolt'], [104, [-3150, 4004], 'stand', 330, {hide: 1}]]},
    {k: 'u', seed: .77, track: [[0, [-3130, 4079.5], 'fire', 156], [46, [-3130, 4079.5], 'run'], [51, [-3121, 4057.6], 'tend', 150], [52, [-3121, 4057.6], 'hold', 150], [53, [-3121, 4057.6], 'bear', 345], [55, [-3121.7, 4055.9], 'sink', 345], [140, null, 'sink', 345]]},
    {k: 'u', seed: .91, track: [[0, [-3104, 4068.5], 'fire', 156], [46.5, [-3104, 4068.5], 'run'], [51.5, [-3118.4, 4056.7], 'tend', 200], [52, [-3118.4, 4056.7], 'hold', 200], [53, [-3118.4, 4056.7], 'bear', 345], [58, [-3119.7, 4052.8], 'hold', 200], [60, [-3119.9, 4053.2], 'tend', 200], [87, [-3119.9, 4053.2], 'bolt'], [104, [-3144, 3998], 'stand', 330, {hide: 1}]]},
    {k: 'u', seed: .23, track: [[0, [-3141, 4083.5], 'fire', 156], [48, [-3141, 4083.5], 'run'], [55.5, [-3125.5, 4058.5], 'guard', 156], [84, [-3125.5, 4058.5], 'run'], [102, [-3152, 4005], 'stand', 330, {hide: 1}]]},
    // the colors, and Lieutenant Nugent
    {id: 'ens', k: 'u', seed: .31, track: [[0, [-3115, 4070.5], 'carry', 156], [48, [-3115, 4070.5], 'carrywalk'], [56, [-3117.4, 4061.6], 'carry', 200], [71, [-3117.4, 4061.6], 'fall2', 200], [140, null, 'fall2', 200]]},
    {id: 'en2', k: 'u', seed: .52, track: [[0, [-3113, 4069.6], 'carry', 156], [84, [-3113, 4069.6], 'carrywalk'], [112, [-3138, 4010], 'carrywalk'], [125, [-3150, 3985], 'stand', 330]]},
    {id: 'nug', k: 'u', officer: 1, name: 'Lt. James Nugent', side: 'u', seed: .149, track: [[0, [-3107, 4059.5], 'officer', 156], [14, [-3107, 4059.5], 'officer', 260], [32, [-3107, 4059.5], 'run'], [37, [-3119.8, 4064], 'plead', 320], [47, [-3119.8, 4064], 'offwalk'], [50, [-3116.6, 4058], 'tend', 290], [64, [-3116.6, 4058], 'hold', 290], [70, [-3116.6, 4058], 'easy', 200], [72, [-3116.6, 4058], 'run'], [73.3, [-3117, 4062], 'hold', 190], [74.6, [-3117, 4062], 'carry', 170], [76, [-3117, 4062], 'carrywalk', 170], [80.5, [-3115.9, 4067.2], 'spin', 170], [140, null, 'spin', 170]]},
    {id: 'res', k: 'u', seed: .83, track: [[0, [-3108, 4070.4], 'fire', 156], [82, [-3108, 4070.4], 'run'], [84.3, [-3114.8, 4067], 'hold', 300], [86, [-3114.8, 4067], 'carrywalk'], [125, [-3150, 4001], 'carry', 330]]},
    // Confederates who come to him
    {k: 'c', seed: .44, from: 86, track: [[86, [-3090, 4150], 'charge'], [110, [-3119.8, 4060], 'easy', 320], [113, [-3120.3, 4057.4], 'tend', 330], [140, null, 'tend', 330]]},
    {k: 'c', seed: .68, from: 86, track: [[86, [-3094, 4152], 'charge'], [112, [-3123.5, 4058.5], 'stand', 20]]}],
  flags: [
    {kind: 'green', by: [[0, 'ens'], [72.6, null, [-3117.2, 4063], 170], [74, 'nug'], [82, null, [-3115.6, 4068], 190], [85, 'res']]},
    {kind: 'union', by: [[0, 'en2']]},
    {kind: 'battle', by: [[0, 'cb']]}],
  cams: {
    main: [[0, {on: 'mul', d: 19, yaw: 212, p: 9}], [14, {on: 'mul', d: 12, yaw: 200, p: 8, cut: 7}], [33, {on: 'mul', d: 8.5, yaw: 205, p: 8, cut: 6}], [42, {on: 'mfoot', d: 8, yaw: 215, p: 13, cut: 4}], [54, {on: 'mfoot', d: 10, yaw: 185, p: 14, cut: 6}], [63, {on: 'mfoot', d: 6.5, yaw: 205, p: 13, cut: 6}], [72, {on: 'nug', d: 8.5, yaw: 200, p: 9, cut: 5}], [84, {at: [-3117, 4063], d: 17, yaw: 200, p: 13, cut: 5}], [96, {at: [-3121, 4058], d: 15, yaw: 185, p: 13, cut: 9}]],
    cellar: [[0, {at: [-3168, 4064], d: 34, yaw: 285, p: 10}], [40, {at: [-3166, 4066], d: 26, yaw: 298, p: 8, cut: 30}], [84, {at: [-3160, 4066], d: 40, yaw: 312, p: 12, cut: 12}]]}
};
SCENES.wall.people.push({id: 'cb', only: 1, k: 'c', name: 'Gordon’s men', side: 'c', seen: 260, hush: 86, seed: .3, track: [[0, [-3062.8, 4204], 'carrywalk', 336], [18, [-3073, 4180], 'carry', 336], [62, [-3073, 4180], 'carrywalk', 336], [78, [-3081, 4162], 'carry', 336], [87, [-3081, 4162], 'carrywalk', 336], [113, [-3121, 4088], 'carry', 336]]});
// ---- the same hour from the other side ---- Sgt. John Worsham, 21st Virginia, One of Jackson's Foot Cavalry (1912), pp. 245-247. He names the old church and its burial ground; which fence, and where each man stood, is ours.
SCENES.worsham = {
  hide: ['mul', 'gor'],
  fences: [{line: [[-3110, 4438], [-3072, 4431], [-3034, 4426], [-2990, 4424], [-2950, 4421]]}, {line: [[-3160, 4330], [-3090, 4318], [-3000, 4309], [-2920, 4305]]}],
  bodies: [
    {k: 'c', n: 46, ranks: 1, gap: 2.1, seed: 6, lag: 1.3, open: .5, track: [[0, [-3004, 4588], 'prone', 352], [14, [-3004, 4588], 'charge', 352], [32, [-3012, 4530], 'fire', 352], [47, [-3012, 4530], 'charge', 352], [76, [-3026, 4430], 'fire', 352], [92, [-3026, 4430], 'charge', 352], [125, [-3038, 4322], 'fire', 352]]},
    {k: 'u', n: 40, ranks: 2, gap: 2.2, seed: 14, lag: 2.6, open: 1, fall: [[14, 30, .12]], track: [[0, [-3012, 4526], 'fire', 172], [20, [-3012, 4526], 'run', 352, {mix: ['run', 'bolt', 'low']}], [58, [-3028, 4410], 'run', 352, {mix: ['run', 'bolt', 'low']}], [92, [-3040, 4300], 'stand', 352, {hide: 1}]]},
    {k: 'u', n: 130, ranks: 6, gap: 2.4, deep: 5, seed: 19, lag: 4, open: 2, fall: [[50, 95, .12]], track: [[26, [-2940, 4470], 'run', 318, {line: 352, mix: ['run', 'bolt', 'run', 'low', 'hurt']}], [60, [-3016, 4384], 'run', 345, {line: 352, mix: ['run', 'bolt', 'run', 'low']}], [96, [-3046, 4268], 'stand', 350, {hide: 1}]], from: 26},
    {k: 'u', n: 12, ranks: 1, gap: 3.4, seed: 31, lag: 1.5, track: [[0, [-3030, 4423], 'kneelfire', 172], [73, [-3030, 4423], 'bolt', 352], [108, [-3040, 4305], 'stand', 352, {hide: 1}]]}],
  people: [
    {id: 'wor', k: 'c', name: 'Sgt. John Worsham', side: 'c', seed: .55, track: [[0, [-3001.5, 4588], 'prone', 352], [14, [-3001.5, 4588], 'charge'], [32, [-3009.5, 4531], 'fire', 352], [47, [-3009.5, 4531], 'charge'], [57, [-3023, 4502], 'charge'], [68, [-3022, 4466], 'charge'], [78, [-3027, 4431], 'fire', 352], [93, [-3027, 4431], 'charge'], [125, [-3037, 4324], 'fire', 352]]},
    {id: 'gri', k: 'c', name: 'Sgt. Griever', side: 'c', seed: .31, to: 120, track: [[0, [-2999, 4589], 'carry', 352], [14, [-2999, 4589], 'carrywalk'], [32, [-3007.3, 4532.3], 'carry', 352], [47, [-3007.3, 4532.3], 'carrywalk'], [57, [-3020.6, 4503], 'carrywalk'], [68, [-3019.6, 4467.5], 'fall1', 352], [140, null, 'fall1', 352]]},
    {id: 'nxt', k: 'c', seed: .87, track: [[0, [-2995, 4590], 'prone', 352], [14, [-2995, 4590], 'charge'], [32, [-3004, 4532], 'fire', 352], [47, [-3004, 4532], 'charge'], [57, [-3017.4, 4505], 'charge'], [70, [-3018.6, 4469], 'hold', 352], [72, [-3018.6, 4469], 'carrywalk'], [86, [-3022, 4432], 'carry', 352], [93, [-3022, 4432], 'carrywalk'], [128, [-3034, 4326], 'carry', 352]]},
    {id: 'off', k: 'uc', name: 'The officer on the white horse', side: 'u', seed: .9412, from: 60, to: 112, track: [[60, [-3046, 4318], 'urge', 180], [92, [-3046, 4318], 'gallop'], [112, [-3075, 4225], 'stand', 340]]}],
  flags: [{kind: 'battle', by: [[0, 'gri'], [69.3, null, [-3019.8, 4466], 350], [71, 'nxt']]}],
  cams: {main: [[0, {on: 'wor', d: 9, yaw: 10, p: 9}], [33, {on: 'wor', d: 8, yaw: 28, p: 8, cut: 8}], [58, {on: 'wor', d: 12, yaw: 12, p: 9, cut: 8}], [70, {on: 'gri', d: 8, yaw: 350, p: 12, cut: 3}], [79, {on: 'wor', d: 9, yaw: 348, p: 8, cut: 5}], [88, {at: [-3038, 4370], d: 62, yaw: 348, p: 10, cut: 6}]]}
};
// A man on a stretcher and the four who carry it, one at each corner: legs: [when, [x, z] of its middle, which way they walk].
const STEP = {x: -3175.4, z: 4062.7, a: 23, top: .5, near: 1.9, far: 2.5, wide: 1.6}; // the floor of the Pritchards' porch and the step up to it
const corners = [[-.56, .86, .44], [.56, .86, .68], [-.56, -.86, .21], [.56, -.86, .86]], corner = ([x, z], d, r, f) => { const a = d * Math.PI / 180; return [x + Math.sin(a) * f + Math.cos(a) * r, z - Math.cos(a) * f + Math.sin(a) * r]; };
// ---- the brick house ---- Confederate soldiers carry him in; Helen Pritchard, Samuel, the surgeon and the priest. That they met him at the basement door is ours.
SCENES.house = {
  rise: [STEP],
  clear: [[-3150, 4070, 45]],
  hide: ['mul', 'gor'],
  people: [
    {id: 'mul', k: 'u', officer: 1, bare: 1, litter: 1, name: 'Col. Mulligan', side: 'u', as: 'q', seed: 0.08, lift: .79, track: [[0, [-3144, 4076.5], 'lain', 293], [26, [-3171.6, 4064.6], 'lain', 293], [31, [-3176.8, 4062.4], 'lain', 293, {hide: 1}]]},
    ...corners.map(([r, f, seed]) => { const at = p => corner(p, 293, r, f); return {k: 'c', plain: 1, seed, track: [[0, at([-3144, 4076.5]), 'bearwalk', 293], [26, at([-3171.6, 4064.6]), 'bearwalk', 293], [31, at([-3176.8, 4062.4]), 'bear', 293, {hide: 1}]]}; }),
    {id: 'hel', k: 'w', folk: 1, name: 'Helen Pritchard', seed: .094, track: [[0, [-3173.2, 4065.2], 'easy', 100], [6, [-3173.2, 4065.2], 'walk'], [11, [-3166.6, 4068.4], 'plead', 110], [15, [-3166.6, 4068.4], 'walk'], [26, [-3171.9, 4066.6], 'easy', 20], [30.5, [-3171.9, 4066.6], 'walk'], [33, [-3173.6, 4063.6], 'walk'], [35, [-3176.4, 4062.3], 'easy', 290, {hide: 1}]]},
    {id: 'sam', k: 'v', folk: 1, name: 'Samuel Pritchard', seed: .66, track: [[0, [-3172.2, 4061], 'easy', 110], [12, [-3172.2, 4061], 'walk'], [15, [-3170.4, 4061.4], 'give', 110], [29, [-3170.4, 4061.4], 'walk'], [32, [-3173, 4063.3], 'walk'], [34.5, [-3176.4, 4061.9], 'easy', 290, {hide: 1}]]},
    {id: 'sur', k: 's', folk: 1, name: 'A Confederate surgeon', side: 'c', seed: .37, from: 30, track: [[30, [-3141, 4060], 'walk'], [51, [-3169.5, 4063.6], 'walk'], [54, [-3173.4, 4063.4], 'walk'], [56.3, [-3176.4, 4062.2], 'easy', 290, {hide: 1}]]},
    {id: 'pri', k: 'r', folk: 1, name: 'A priest from the Louisiana troops', side: 'c', seed: .58, from: 36, track: [[36, [-3139, 4064.5], 'walk'], [59, [-3169.5, 4064.4], 'walk'], [62, [-3173.4, 4063.5], 'walk'], [64.3, [-3176.4, 4062.3], 'easy', 290, {hide: 1}]]},
    {k: 'c', seed: .52, track: [[0, [-3165.5, 4058], 'stand', 110]]}, {k: 'c', seed: .15, track: [[0, [-3163, 4073], 'sit', 60]]}, {k: 'u', seed: .74, track: [[0, [-3160.6, 4075.2], 'lain', 20]]}, {k: 'u', seed: .28, bare: 1, track: [[0, [-3158.6, 4073.4], 'sit', 330]]}],
  cams: {main: [[0, {on: 'mul', d: 12, yaw: 262, p: 9}], [18, {on: 'mul', d: 11, yaw: 276, p: 8, cut: 10}], [34, {at: [-3168, 4064.4], d: 15, yaw: 285, p: 7, cut: 7}], [62, {at: [-3172, 4063.5], d: 27, yaw: 288, p: 8, cut: 14}]]}
};
// ---- Early's pass ---- Marian Mulligan and Lt. Martin Russell stopped at the Confederate lines and let through. The order is on record; where and when it was shown, and to whom, is not. It is drawn on the Martinsburg Pike before sunrise.
SCENES.pass = {
  clear: [[1560, -4013, 14]],
  wagons: [{id: 'amb', track: [[0, [1590, -4021], 'walk'], [17, [1569.6, -4006.7], 'stand', 235], [51, [1569.6, -4006.7], 'walk'], [90, [1523, -3974], 'stand', 235]]}],
  people: [
    {id: 'mar', k: 'm', folk: 1, name: 'Marian Mulligan', seed: .15, track: [[0, [1568.36, -4006.24], 'ride', 235, {on: 'amb', f: 1.28, r: .34, lift: 1.06}], [18.4, [1568.09, -4006.07], 'walk', 300, {lift: 1.05}], [19.3, [1567.75, -4006.38], 'walk', 325, {lift: 1.05, rise: .5}], [20.1, [1567.48, -4006.68], 'walk', 325, {lift: .5, rise: 0}], [20.9, [1567.18, -4007.02], 'walk'], [24.5, [1566.9, -4007.9], 'give', 240], [32, [1566.9, -4007.9], 'plead', 240], [45, [1566.9, -4007.9], 'walk'], [47.6, [1567.18, -4007.02], 'walk', 145, {rise: .5}], [48.4, [1567.48, -4006.68], 'walk', 145, {lift: .5, rise: 1.05}], [49.2, [1567.75, -4006.38], 'walk', 200, {lift: 1.05}], [50, [1568.36, -4006.24], 'ride', 235, {on: 'amb', f: 1.28, r: .34, lift: 1.06}]]},
    {id: 'rus', k: 'u', officer: 1, s: .96, name: 'Lt. Martin Russell', side: 'u', seed: .149, track: [[0, [1568.36, -4006.24], 'ride', 235, {on: 'amb', f: 1.28, r: -.32, lift: 1.06}]]},
    {id: 'pic', k: 'c', officer: 1, name: 'A Confederate officer', side: 'c', seed: .46, track: [[0, [1560, -3999], 'officer', 55], [18, [1560, -3999], 'offwalk'], [24, [1565.2, -4006.6], 'easy', 60], [26, [1565.2, -4006.6], 'give', 60], [43, [1565.2, -4006.6], 'easy', 60], [46, [1565.2, -4006.6], 'offwalk'], [50, [1562.4, -4003.8], 'point', 235], [60, [1562.4, -4003.8], 'officer', 120]]},
    {k: 'c', seed: .72, track: [[0, [1561.5, -4003.6], 'guard', 55], [13, [1561.5, -4003.6], 'guard', 55], [26, [1561.5, -4003.6], 'stand', 60], [46, [1561.5, -4003.6], 'march'], [49, [1559.4, -4006.4], 'stand', 140]]},
    {k: 'c', seed: .21, track: [[0, [1564.6, -3998.4], 'stand', 50], [46, [1564.6, -3998.4], 'march'], [48, [1566.4, -3996.5], 'stand', 320]]},
    {k: 'c', seed: .55, track: [[0, [1557, -3994], 'sit', 20]]}, {k: 'c', seed: .9, track: [[0, [1554.6, -3995.5], 'stand', 60]]}],
  cams: {main: [[0, {on: 'amb', d: 15, yaw: 20, p: 8}], [22, {at: [1566.4, -4007], d: 9, yaw: 140, p: 8, cut: 7}], [44, {at: [1566.6, -4007], d: 8, yaw: 165, p: 7, cut: 9}], [56, {on: 'amb', d: 22, yaw: 222, p: 9, cut: 7}]]}
};
// ---- the errand ---- His body brought out of the Pritchard house for her to see in town. She isn't shown, since no source puts her at this door.
SCENES.errand = {
  rise: [STEP],
  clear: [[-3140, 4062, 40]],
  wagons: [{id: 'amb', track: [[0, [-3159, 4069.5], 'stand', 62], [43, [-3159, 4069.5], 'walk'], [93, [-3096, 4036], 'stand', 62]]}],
  people: [
    {id: 'bod', k: 'u', plain: 1, bare: 1, litter: 1, as: 'q', seed: 0.08, lift: .79, track: [[0, [-3176.9, 4062], 'dead', 113, {hide: 1}], [.1, [-3176.9, 4062], 'dead', 113], [13.5, [-3166.2, 4066.6], 'dead', 113], [19, [-3161.74, 4070.96], 'dead', 62], [20, [-3161.74, 4070.96], 'dead', 62, {rise: .63}], [21.6, [-3161.74, 4070.96], 'dead', 62, {lift: .63}], [25, [-3159.09, 4069.55], 'dead', 62, {on: 'amb', f: -.1, r: 0, lift: .63}]]},
    ...corners.map(([r, f, seed], i) => { const C = (p, d) => corner(p, d, r, f); return {k: i % 3 ? 'h' : 'v', folk: 1, seed, track: [[0, C([-3176.9, 4062], 113), 'bearwalk', 113, {hide: 1}], [.1, C([-3176.9, 4062], 113), 'bearwalk', 113], [13.5, C([-3166.2, 4066.6], 113), 'bearwalk', 113], [19, C([-3161.74, 4070.96], 62), 'bear', 62], [20, null, 'hold', 62],
      ...(f < 0 ? [[21.8, null, 'walk', 62], [23.6, C([-3161.03, 4070.58], 62), 'hold', 62], [25.4, null, 'easy', 62], [28 + r, null, 'walk'], [32 + r, [-3167.5 + r, 4070.5 + r * 2.4], 'easy', 70]] : [[25, null, 'easy', 62], [27 + r, null, 'walk'], [32 + r, [-3165.6 + r, 4074 + r * 1.5], 'easy', 60]])]}; }),
    {id: 'hel', k: 'w', folk: 1, name: 'Helen Pritchard', seed: .094, track: [[0, [-3171.9, 4066.8], 'easy', 60], [16, [-3171.9, 4066.8], 'walk'], [22, [-3167.2, 4071.4], 'easy', 60]]},
    {id: 'sam', k: 'v', folk: 1, name: 'Samuel Pritchard', seed: .66, track: [[0, [-3171.2, 4060.6], 'easy', 110]]},
    {id: 'rus', k: 'u', officer: 1, s: .96, name: 'Lt. Martin Russell', side: 'u', seed: .149, track: [[0, [-3154, 4062], 'easy', 250, {bare: 1}], [34, [-3154, 4062], 'walk'], [39.2, [-3158.50, 4067.71], 'walk', 152, {rise: .5}], [40, [-3158.34, 4068.02], 'walk', 152, {lift: .5, rise: 1.05}], [40.8, [-3158.17, 4068.33], 'walk', 100, {lift: 1.05}], [41.6, [-3158.02, 4068.62], 'ride', 62, {on: 'amb', f: 1.28, r: -.32, lift: 1.06}]]}],
  cams: {main: [[0, {at: [-3168, 4066], d: 17, yaw: 290, p: 9}], [24, {at: [-3163, 4068.5], d: 14, yaw: 300, p: 8, cut: 10}], [44, {on: 'amb', d: 26, yaw: 62, p: 10, cut: 8}]]}
};
