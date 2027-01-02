// Second Kernstown, July 24, 1864: Col. Mulligan’s men carrying him in a blanket north of the stone wall, with the colors of the 23rd Illinois beside them.
// July 26 and 27: an ambulance at the Pritchard House, for the errand of bringing his body away. Eddy (1865) says Marian Mulligan was taken to Henry M. Brent’s house in Winchester
// and the body was brought to her there, so she is not drawn at this door. The days are not recorded: he died on the 25th (Eddy) or the 26th (monument, markers), and she came after.
// In the battle itself the acted scene of the stone wall (scenes-mulligan.js) tells how he was hit and carried, so the party stands here only when that day is opened without its battle.
// The carrying party and the colors are recorded. How many, their dress, where they stood, and the whole ambulance scene are guesses.
(window.LAND_PARTS ||= []).push(({T, scene, cam, X, Z, Y, RAD, clamp, figure, man, cloth, wake, place1, EX, plain, look}) => {
  const NAVY = '#2b4f94', SKY = '#7391bd', HAT = '#203a70', SKIN = '#c99b78', HAIR = '#3a2a1e', BAY = '#5b3b26';
  const shift = (l, dx, dz, dy = 0) => l.map(q => { const p = [...q]; p[3] += dx; p[4] += dy; p[5] += dz; return p; });
  const bare = (coat, legs, hat) => man(coat, legs, hat).slice(0, 5); // no musket
  const arm = (x, y, z, tint, rx, len = .62) => [.12, len, .14, x, y, z, tint, rx];
  // Front is -z, as for the soldiers. Two men on each side of the blanket, walking.
  const bearer = (sx, z) => shift([...bare(NAVY, SKY, HAT), arm(-sx * .3, 1.06, -.12, NAVY, .3), arm(sx * .24, 1.12, -.02, NAVY, .1)], sx * .74, z);
  const lying = [[.95, .05, 1.95, 0, .78, 0, '#6d6a5e'], [.05, .16, 1.95, -.48, .85, 0, '#6d6a5e'], [.05, .16, 1.95, .48, .85, 0, '#6d6a5e'],
    [.46, .22, .68, 0, .91, -.32, '#27457f'], [.17, .17, .86, -.11, .89, .44, SKY], [.17, .17, .86, .11, .89, .44, SKY], [.22, .22, .25, 0, .95, -.8, SKIN], [.24, .1, .26, 0, 1.03, -.86, HAIR]];
  const carry = [...lying, ...bearer(-1, -.62), ...bearer(1, -.56), ...bearer(-1, .66), ...bearer(1, .6), ...shift(man(NAVY, SKY, HAT), 1.9, 1.9), ...shift(man(NAVY, SKY, HAT), -1.7, 2.3)];
  const ensign = [...bare(NAVY, SKY, HAT), arm(.27, 1.2, -.24, NAVY, 1.0), arm(-.18, 1.08, -.27, NAVY, .95), [.05, 3.1, .05, .16, 1.98, -.42, '#3f3022'], [.09, .16, .09, .16, 3.58, -.42, '#b79a4a']];

  const wheel = (x, z, r) => { const rim = new T.TorusGeometry(r, .05, 5, 16).rotateY(Math.PI / 2); return [[rim, 0, 0, x, r, z, '#2f2c28'], ...[0, .785, 1.571, 2.356].map(a => [.05, r * 1.9, .06, x, r, z, '#6b5a3c', a])]; };
  const horse = x => [[.55, .62, 1.75, x, 1.2, -3.1, BAY], [.24, .8, .3, x, 1.72, -4.05, BAY, .5], [.22, .26, .6, x, 2.08, -4.38, BAY], ...[[-.18, -.7], [.18, -.7], [-.18, .7], [.18, .7]].map(q => [.13, .95, .15, x + q[0], .47, -3.1 + q[1], BAY]), [.1, .7, .12, x, 1.15, -2.17, '#2a1d15'], [.62, .12, .14, x, 1.38, -3.65, '#2a211a']];
  const hood = new T.CylinderGeometry(.86, .86, 2.5, 12, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
  const ambulance = [[1.5, .5, 2.7, 0, 1.08, .1, '#4d5a4a'], [1.62, .1, 2.8, 0, 1.36, .1, '#3f4a3d'], [1.66, .5, 2.4, 0, 1.62, .2, '#ddd6c0'], [hood, 0, 0, 0, 1.84, .2, '#ddd6c0'], [1.2, .12, .4, 0, 1.45, -1.2, '#6b5a3c'], [.1, .1, 3.0, 0, .85, -2.6, '#6b5a3c'], [1.7, .08, .08, 0, .85, -1.65, '#6b5a3c'],
    ...[-.86, .86].flatMap(x => [...wheel(x, -.95, .5), ...wheel(x, 1.0, .64)]), ...horse(-.5), ...horse(.5)];
  const cone = (r0, r1, h) => new T.CylinderGeometry(r0, r1, h, 10);
  const woman = (dress, bonnet, apron) => [[cone(.2, .68, 1.0), 0, 0, 0, .5, 0, dress], [.4, .5, .26, 0, 1.2, 0, dress], [.22, .24, .22, 0, 1.56, 0, SKIN], [.28, .26, .24, 0, 1.62, .06, bonnet], arm(-.24, 1.16, -.12, dress, .5, .5), arm(.24, 1.16, -.12, dress, .5, .5), ...(apron ? [[.36, .72, .04, 0, .62, -.45, apron, .42]] : [])];
  const civilian = bare('#4a4238', '#5d564a', '#2f2a25');

  const flagG = new T.PlaneGeometry(1.35, 1.1, 10, 1); flagG.translate(.675, 0, 0);
  const wave = {value: 0}, green = new T.MeshLambertMaterial({color: '#2f5f3a', side: T.DoubleSide});
  green.onBeforeCompile = q => { q.uniforms.wave = wave; q.vertexShader = 'uniform float wave;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z+=sin(position.x*5.-wave*4.)*.1*position.x;transformed.y-=.12*position.x*position.x;'); };

  const group = (x, z, list) => { const g = new T.Group(); g.visible = false; for (const [parts, dx, dz, yaw] of list) { const m = new T.Mesh(figure(parts), cloth); m.position.set(dx, 0, dz); m.rotation.y = -yaw * RAD; g.add(m); } g.at = [x, z]; scene.add(g); return g; };
  // yaw here is a compass bearing: the way the front faces.
  const field = group(-3118, 4052, [[carry, 0, 0, 300], [ensign, 4.6, 2.6, 190]]);
  const flag = new T.Mesh(flagG, green); flag.position.set(4.6 - .23, 2.98, 2.6 + .38); flag.rotation.y = -.5; field.add(flag);
  const door = group(-3158, 4066, [[ambulance, 0, 0, 20], [civilian, -3.2, .5, 285], [woman('#6b6a78', '#d8d2c4', '#d8d2c4'), -7.6, -2.4, 105]]);

  // With the newer graphics the people and horses are the same ones as in the battles: [kind, east, south, bearing, pose, number, more]; 46 carrying a stretcher, 50 lying hurt, 9 with the colors, 15 a horse in harness.
  field.children[0].people = field.children[1].people = door.children[0].people = door.children[1].people = door.children[2].people = true;
  { const wagon = new T.Mesh(figure(ambulance.slice(0, -2 * horse(0).length)), cloth); wagon.rotation.y = -20 * RAD; wagon.team = true; door.add(wagon); }
  const turned = (a, f, r) => [Math.sin(a * RAD) * f + Math.cos(a * RAD) * r, -Math.cos(a * RAD) * f + Math.sin(a * RAD) * r], q4 = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  const CARRY = [...[[.86, -.56, .44], [.86, .56, .68], [-.86, -.56, .21], [-.86, .56, .86]].map(([f, r, n]) => ['u', ...turned(300, f, r), 300, 46, n]), ['q', 0, 0, 300, 50, .08, {up: .79, bare: true, litter: true}], ['u', ...turned(300, -2, 1.9), 300, 0, .33], ['u', ...turned(300, -2.3, -1.7), 300, 0, .59], ['u', 4.6, 2.6, 190, 9, .52]];
  const DOOR = [...[-.55, .55].map((r, i) => ['uc', ...turned(20, 3.75, r), 20, 15, i ? .23 : .84]), ['v', -3.2, .5, 285, 60, .66], ['w', -7.6, -2.4, 105, 60, .094]];
  function people(l, x0, z0, k, t) { for (const [kind, dx, dz, a, pose, n, o] of l) { const x = x0 + dx * k, z = z0 + dz * k, y = Y(x, z) + (o?.up || 0) * k; q4.setFromAxisAngle(UP, -a * RAD); if (o?.bare) { EX.on = EX.bare = true; } place1(kind, x, y, z, q4, k, pose, pose ? (t / 5 + n) % 1 : 0, n, 1); if (EX.on) plain(); if (o?.litter) look().thing(6, x, y - .05 * k, z, q4, k, .5); } }

  return {groups: {field, door}, tick(dt, now, s) {
    const late = s.acted ? false : !s.bt && s.date === '1864-07-24';
    field.visible = s.then && late; door.visible = s.then && !s.bt && !s.acted && (s.date === '1864-07-26' || s.date === '1864-07-27');
    for (const g of [field, door]) {
      if (!g.visible) continue; const [x, z] = g.at, d = Math.hypot(x - cam.position.x, z - cam.position.z, cam.position.y - Y(x, z));
      if (d > 2500) { g.visible = false; continue; }
      const k = s.mode === 'ground' ? 1 : 1 + (s.ve - 1) * .5; g.scale.setScalar(k); g.position.set(x, Y(x, z), z);
      for (const c of g.children) if (c !== flag) c.position.y = (Y(x + c.position.x * k, z + c.position.z * k) - g.position.y) / k;
      const now_ = !!look(); for (const c of g.children) if (c.people) c.visible = !now_; for (const c of g.children) if (c.team) c.visible = now_;
      if (now_) people(g === field ? CARRY : DOOR, x, z, k, now / 1000);
      if (g === field) { flag.position.y = field.children[1].position.y + 2.98; wave.value = s.calm ? 0 : now / 1000; if (!s.calm && d < 400) wake(); }
    }
  }};
});
