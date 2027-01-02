// The 3D view. It draws the same battle the flat map is playing, over the real shape of the ground.
// Units: metres. x runs east, z runs south, y is height. Loaded only when someone opens the view.
function Land(ctx) {
const {COL, PLACES, PICS} = ctx, calm = ctx.calm, T = THREE;
const LAT = 39.18, LNG = -78.16, MX = 111320 * Math.cos(LAT * Math.PI / 180), MZ = 111132, RAD = Math.PI / 180;
const X = lng => (lng - LNG) * MX, Z = lat => (LAT - lat) * MZ, geo = (x, z) => [LAT - z / MZ, LNG + x / MX];
const NEAR = {n: 39.295, s: 39.065, w: -78.30, e: -78.02}, FAR = {n: 39.60, s: 38.75, w: -78.80, e: -77.60};
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const stage = document.getElementById('stage');
const box = document.createElement('div'); box.id = 'land';
const over = document.createElement('div'); over.id = 'marks3';
const gl = new T.WebGLRenderer({antialias: true, powerPreference: 'high-performance'});
let ratio = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(ratio);
box.append(gl.domElement, over); stage.append(box);
const canvas = gl.domElement; canvas.tabIndex = 0; canvas.setAttribute('aria-label', '3D view of the ground around Winchester. Arrow keys move, plus and minus zoom, Q and E turn.');
const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, 2, 90000);
scene.fog = new T.FogExp2(0xc4d2dc, 3.4e-5);
let look = null, lookObj = null, lookWait = null; // the richer drawing (Graphics: High, Medium, Low): look.js, loaded only when it is wanted. While look is null everything below draws as before.

// ---- the ground ----
function readGrid(img, b) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height).data, n = c.width * c.height, h = new Float32Array(n), o = new Uint8Array(n);
  for (let i = 0; i < n; i++) { h[i] = (d[i * 4] * 256 + d[i * 4 + 1]) / 10 - 100; o[i] = d[i * 4 + 2]; }
  const x0 = X(b.w), x1 = X(b.e), z0 = Z(b.n), z1 = Z(b.s);
  return {w: c.width, h: c.height, v: h, o, x0, x1, z0, z1, dx: (x1 - x0) / c.width, dz: (z1 - z0) / c.height};
}
const at = (g, i, j) => g.v[clamp(j, 0, g.h - 1) * g.w + clamp(i, 0, g.w - 1)];
function sample(g, x, z) {
  const u = (x - g.x0) / g.dx - .5, v = (z - g.z0) / g.dz - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j;
  return (at(g, i, j) * (1 - a) + at(g, i + 1, j) * a) * (1 - b) + (at(g, i, j + 1) * (1 - a) + at(g, i + 1, j + 1) * a) * b;
}
let near, far, today, past = null, era = null;
const inside = (g, x, z) => x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1;
const H = (x, z) => sample(inside(near, x, z) ? near : far, x, z);
// Heights are stretched from the air and true to scale from the ground. The earth’s curve only matters for the mountains.
let ve = 1.8;
const Y = (x, z) => H(x, z) * ve - ((x - cam.position.x) ** 2 + (z - cam.position.z) ** 2) * 6.8e-8;

const slopes = (g, bump) => {
  const d = new Uint16Array(g.w * g.h * 4), hf = T.DataUtils.toHalfFloat;
  for (let j = 0; j < g.h; j++) for (let i = 0; i < g.w; i++) {
    const k = (j * g.w + i) * 4;
    d[k] = hf((at(g, i + 1, j) - at(g, i - 1, j)) / (2 * g.dx)); d[k + 1] = hf((at(g, i, j + 1) - at(g, i, j - 1)) / (2 * g.dz)); d[k + 2] = hf(bump ? g.o[j * g.w + i] / 128 - 1 : 0); d[k + 3] = 15360;
  }
  const t = new T.DataTexture(d, g.w, g.h, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t;
};
// Ground fog, shared by every shader: [density per metre at the base, base height, 1 / depth of the layer, spare]. The built-in materials get it through three's fog chunks.
const MIST = new Float32Array(4); MIST[2] = .02;
T.ShaderChunk.mist_pars = `uniform vec4 mist;
float mistT(vec3 p){if(mist.x<=0.)return 0.;vec3 d=p-cameraPosition;float e0=exp(min(2.5,-mist.z*(cameraPosition.y-mist.y))),e1=exp(min(2.5,-mist.z*(p.y-mist.y))),t=mist.z*d.y;return mist.x*length(d)*(abs(t)>.02?(e0-e1)/t:e0);}`;
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vMistW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vMistW=mvPosition.xyz*mat3(viewMatrix)+cameraPosition;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;varying float vFogDepth;varying vec3 vMistW;\n#include <mist_pars>\n#endif';
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth-mistT(vMistW)));\n#endif';
for (const k of ['basic', 'lambert', 'phong', 'standard', 'points', 'sprite']) T.ShaderLib[k].uniforms.mist = {value: MIST}; // a typed array is handed on as it is, so every material reads the same four numbers
const U = {ve: {value: ve}, mist: {value: MIST}, sun: {value: new T.Vector3(0, 1, 0)}, sunC: {value: new T.Color()}, amb: {value: new T.Color()}, fogC: {value: scene.fog.color}, fogD: {value: scene.fog.density},
  grass: {value: new T.Color()}, dry: {value: new T.Color()}, roads: {value: null}, spot: {value: null}, spotBox: {value: new T.Vector4(0, 0, 1, 1)}, old: {value: null}, oldBox: {value: new T.Vector4(0, 0, 1, 1)}, oldN: {value: null}, oldNBox: {value: new T.Vector4(0, 0, 1, 1)}, crisp: {value: 0}, fade: {value: 0}, relief: {value: 1.7}, nearBox: {value: new T.Vector4()}};
// The walled run in town lies below the ground: the ground is left out over it (cut: how far inside the channel a spot is; parts/creek.js fills it in).
U.cut = {value: new T.DataTexture(new Uint8Array(4), 1, 1)}; U.cut.value.needsUpdate = true; U.cutBox = {value: new T.Vector4(1e9, 1e9, 1, 1)};
const VERT = `uniform float ve;varying vec3 w;varying float far;void main(){vec3 p=position;p.y*=ve;vec2 d=p.xz-cameraPosition.xz;p.y-=dot(d,d)*6.8e-8;w=p;vec4 m=viewMatrix*vec4(p,1.);far=-m.z;gl_Position=projectionMatrix*m;}`;
const FRAG = `uniform float ve,fogD,fade,relief,crisp;uniform vec3 sun,sunC,amb,fogC,grass,dry;uniform sampler2D slope,roads,spot,old,oldN,cut;uniform vec4 slopeBox,nearBox,spotBox,oldBox,oldNBox,cutBox;varying vec3 w;varying float far;
#include <mist_pars>
float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec2 uvIn(vec4 b){return (w.xz-b.xy)/b.zw;}
bool ok(vec2 u){return u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.;}
void main(){
 vec2 cu=uvIn(cutBox);if(ok(cu)&&texture2D(cut,cu).r>.5)discard;
 vec4 s=texture2D(slope,uvIn(slopeBox));vec3 n=normalize(vec3(-s.r*ve,1.,-s.g*ve));
 float big=n2(w.xz/900.)*.6+n2(w.xz/230.)*.4,fine=n2(w.xz/26.);
 vec3 c=mix(grass,dry,smoothstep(.25,.8,big*.8+fine*.2+s.b*.35));
 float close=smoothstep(700.,30.,far);c*=1.+close*((n2(w.xz*1.3)-.5)*.35+(n2(w.xz*7.)-.5)*.35*smoothstep(90.,8.,far))+(fine-.5)*.12+(n2(w.xz/9.)-.5)*.16*smoothstep(3500.,300.,far);
 c*=1.+s.b*.5;
 float isOld=0.;vec3 paper=vec3(0.);
 vec2 u=uvIn(oldBox);if(fade>0.&&ok(u)){vec4 o=texture2D(old,u);isOld=o.a*fade;paper=o.rgb;vec2 v=uvIn(oldNBox);if(crisp>0.&&ok(v)){vec4 e=texture2D(oldN,v);vec2 g=smoothstep(vec2(0.),vec2(.04),min(v,1.-v));if(e.a>.01)paper=mix(paper,e.rgb/e.a,g.x*g.y*e.a);}}
 vec2 q=uvIn(spotBox),r=uvIn(nearBox);
 vec4 m=vec4(0.);if(ok(r))m=texture2D(roads,r);
 if(ok(q)){vec4 e=texture2D(spot,q);vec2 g=smoothstep(vec2(0.),vec2(.12),min(q,1.-q));m=mix(m,e,g.x*g.y);}
 if(m.a>.003)c=mix(c,m.rgb/m.a,m.a);
 if(isOld>0.)c=mix(c,paper*.92,isOld);
 float lit=max(0.,dot(n,sun)),flat_=max(0.,sun.y);c*=amb*(.75+.25*n.y)+sunC*max(0.,flat_+(lit-flat_)*relief);
 float f=1.-exp(-far*far*fogD*fogD-mistT(w)*(.65+.7*n2(w.xz/520.)));
 gl_FragColor=vec4(mix(c,fogC,f),1.);
 #include <colorspace_fragment>
}`;
const ground = (g, extra) => new T.ShaderMaterial({uniforms: {...U, slope: {value: g.slope = slopes(g, extra)}, slopeBox: {value: new T.Vector4(g.x0, g.z0, g.x1 - g.x0, g.z1 - g.z0)}}, vertexShader: VERT, fragmentShader: FRAG});

// Near ground: 240 tiles, each drawn as finely as its distance needs, with a skirt to hide the seams.
const CELL = 80, STEPS = [1, 2, 4, 8, 16], tiles = [], index = {};
function gridIndex(n) {
  if (index[n]) return index[n];
  const a = [], m = n + 3;
  for (let j = 0; j < n + 2; j++) for (let i = 0; i < n + 2; i++) { const k = j * m + i; a.push(k, k + m, k + 1, k + 1, k + m, k + m + 1); }
  return index[n] = new T.BufferAttribute(new Uint32Array(a), 1);
}
function tileGeo(ti, tj, st) {
  const n = CELL / st, m = n + 3, p = new Float32Array(m * m * 3);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const a = clamp(i - 1, 0, n), b = clamp(j - 1, 0, n), gi = Math.min(near.w - 1, ti * CELL + a * st), gj = Math.min(near.h - 1, tj * CELL + b * st), k = (j * m + i) * 3, skirt = a !== i - 1 || b !== j - 1;
    p[k] = near.x0 + (gi + .5) * near.dx; p[k + 1] = at(near, gi, gj) - (skirt ? 25 : 0); p[k + 2] = near.z0 + (gj + .5) * near.dz;
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(gridIndex(n));
  g.boundingSphere = new T.Sphere(new T.Vector3(p[0] + CELL * near.dx / 2, 250, p[2] + CELL * near.dz / 2), CELL * near.dx * .75 + 250); return g;
}
// The far tiles, all at one coarse step, go to the card as one farSheet; only the tiles near the eye are drawn one by one.
const farSheet = {mesh: null, key: '', pos: new Map()};
function lod() {
  const c = cam.position, g = near === past ? 'p' : 'g'; let key = g;
  for (const t of tiles) {
    const d = Math.hypot(Math.max(0, Math.abs(c.x - t.x) - t.r), Math.max(0, Math.abs(c.z - t.z) - t.r), Math.max(0, c.y - 400)), want = d < 1100 ? 0 : d < 3200 ? 1 : d < 7000 ? 2 : 3;
    key += want > 2 ? 1 : 0; t.mesh.visible = want < 3;
    if (want !== t.l) { t.l = want; if (want < 3) t.mesh.geometry = t[g][want] ||= tileGeo(t.i, t.j, STEPS[want]); }
  }
  if (key === farSheet.key) return; farSheet.key = key;
  const V = 169, ix = gridIndex(10).array; let P = farSheet.pos.get(near);
  if (!P) { const p = new Float32Array(tiles.length * V * 3); tiles.forEach((t, k) => p.set((t[g][3] ||= tileGeo(t.i, t.j, 8)).attributes.position.array, k * V * 3)); farSheet.pos.set(near, P = new T.BufferAttribute(p, 3)); }
  if (!farSheet.mesh) { const q = new T.BufferGeometry(); q.setIndex(new T.BufferAttribute(new Uint32Array(tiles.length * ix.length), 1)); farSheet.mesh = new T.Mesh(q, nearMat); farSheet.mesh.frustumCulled = false; scene.add(farSheet.mesh); }
  const q = farSheet.mesh.geometry, a = q.index.array; let n = 0; q.setAttribute('position', P);
  tiles.forEach((t, k) => { if (t.l < 3) return; const o = k * V; for (let i = 0; i < ix.length; i++) a[n++] = ix[i] + o; });
  q.index.needsUpdate = true; q.setDrawRange(0, n); farSheet.mesh.visible = n > 0;
}
let nearMat;
function buildGround() {
  U.nearBox.value.set(near.x0, near.z0, near.x1 - near.x0, near.z1 - near.z0);
  const mat = nearMat = ground(near, true);
  for (let j = 0; j < near.h / CELL; j++) for (let i = 0; i < near.w / CELL; i++) {
    const t = {i, j, x: near.x0 + (i + .5) * CELL * near.dx, z: near.z0 + (j + .5) * CELL * near.dz, r: CELL * near.dx / 2, g: [], p: [], l: 3}; t.g[3] = tileGeo(i, j, 8);
    t.mesh = new T.Mesh(t.g[3], mat); tiles.push(t); scene.add(t.mesh);
  }
  const p = new Float32Array(far.w * far.h * 3), a = [];
  for (let j = 0; j < far.h; j++) for (let i = 0; i < far.w; i++) {
    const k = (j * far.w + i) * 3, x = far.x0 + (i + .5) * far.dx, z = far.z0 + (j + .5) * far.dz, m = 250;
    p[k] = x; p[k + 2] = z; p[k + 1] = at(far, i, j) - (x > near.x0 - m && x < near.x1 + m && z > near.z0 - m && z < near.z1 + m ? 6 : 0);
    if (i < far.w - 1 && j < far.h - 1 && !(x > near.x0 + m && x + far.dx < near.x1 - m && z > near.z0 + m && z + far.dz < near.z1 - m)) { const v = j * far.w + i; a.push(v, v + far.w, v + 1, v + 1, v + far.w, v + far.w + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(a);
  const m = new T.Mesh(g, ground(far, false)); m.frustumCulled = false; scene.add(m);
}

// ---- roads, creeks and the old maps, painted onto the ground ----
const WIDE = {W: 0, w: 5, r: 7, x: 4, s: 9, p: 10, t: 12, m: 14}, PAINT = {W: '#4f7f8e', w: '#4f7f8e', x: '#4a4a46', old: '#8a6a45'};
let rows = [];
// Hoge Run was a dry bed when Gordon's men followed it on July 24, 1864 (Essential Civil War Curriculum), so that day it and the two brooks that join it at Kernstown are drawn as one.
const DRY = '1864-07-24', parched = r => r.k === 'w' && (r.n === 'Hoge Run' || !r.n && r.l.some(l => l.some(q => q[0] > 39.1375 && q[0] < 39.1445 && q[1] > -78.2005 && q[1] < -78.187))); let dried = null;
function paint(c, b, boost) {
  const g = c.getContext('2d', c === tight.c ? {willReadFrequently: true} : undefined), sx = c.width / b.w, sz = c.height / b.h; g.clearRect(0, 0, c.width, c.height); g.lineCap = g.lineJoin = 'round';
  const then = ctx.then(), survey = then && era, line = l => { g.beginPath(); l.forEach((q, i) => g[i ? 'lineTo' : 'moveTo']((X(q[1]) - b.x) * sx, (Z(q[0]) - b.z) * sz)); };
  const pikes = () => { for (const r of rows) if (r.old) for (const l of r.l) { line(l); g.strokeStyle = '#b09a76'; g.lineWidth = Math.max(9 * boost * sx, .8); g.stroke(); } };
  if (survey) era.paint(g, b, sx, sz, pikes, boost);
  for (const k of survey ? ['w'] : then ? ['W', 'w', 'old'] : ['W', 'w', 'r', 'x', 's', 'p', 't', 'm']) for (const r of rows) {
    if (k === 'old' ? !r.old : r.k !== k) continue;
    if (survey && r.n === 'Town Run' && era.wet) continue;
    for (const l of r.l) {
      line(l);
      if (k === 'W') { g.fillStyle = PAINT.W; g.fill(); continue; }
      const w = (k === 'old' ? 9 : WIDE[k]) * boost;
      const bare = dried && parched(r); g.strokeStyle = bare ? '#8c7a58' : PAINT[k] || '#c9c5b8'; g.lineWidth = Math.max(w * sx, .8); g.stroke(); if (bare) { g.strokeStyle = '#a3926e'; g.lineWidth = Math.max(w * .45 * sx, .5); g.stroke(); }
    }
  }
}
const sheet = n => { const c = document.createElement('canvas'); c.width = c.height = n; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.premultiplyAlpha = true; t.anisotropy = 8; return {c, t}; };
const wide = sheet(Math.min(4096, gl.capabilities.maxTextureSize)), tight = sheet(2048); U.roads.value = wide.t; U.spot.value = tight.t;
let spotAt = null;
function paintWide() { paint(wide.c, {x: near.x0, z: near.z0, w: near.x1 - near.x0, h: near.z1 - near.z0}, 1.7); wide.t.needsUpdate = true; spotAt = null; dirty = true; }
function paintSpot() {
  const x = mode === 'ground' ? cam.position.x : aim.x, z = mode === 'ground' ? cam.position.z : aim.z;
  if (spotAt && Math.hypot(spotAt[0] - x, spotAt[1] - z) < 450) return;
  spotAt = [x, z]; const r = 1500; paint(tight.c, {x: x - r, z: z - r, w: 2 * r, h: 2 * r}, 1); tight.t.needsUpdate = true; U.spotBox.value.set(x - r, z - r, 2 * r, 2 * r);
}
// The piece of the old map around the viewer, at the full size of the scan.
let crispAt = null, crispC = null;
function crispen() {
  const k = oldKey; if (!k || !U.fade.value || (mode === 'air' && dist > 9000)) return;
  const D = ctx.DETAIL[k], S = 2048, N = 4096, [[s, w], [n, e]] = ctx.OLD[k].box, x0 = X(w), z0 = Z(n), mx = (X(e) - x0) / D.w, mz = (Z(s) - z0) / D.h, x = Math.round(((mode === 'ground' ? cam.position.x : aim.x) - x0) / mx - N / 2), z = Math.round(((mode === 'ground' ? cam.position.z : aim.z) - z0) / mz - N / 2);
  if (crispAt && crispAt.k === k && Math.abs(x - crispAt.x) < 750 && Math.abs(z - crispAt.z) < 750) return;
  const now_ = crispAt = {k, x, z}; if (!crispC) { crispC = sheet(N); U.oldN.value = crispC.t; }
  Promise.all(D.t.filter(([a, b]) => a * S < x + N && a * S + S > x && b * S < z + N && b * S + S > z).map(([a, b]) => { const i = new Image(); i.src = `old/${k}-${a}-${b}.webp`; return i.decode().then(() => [i, a, b]).catch(() => null); })).then(l => {
    if (crispAt !== now_) return; const g = crispC.c.getContext('2d'); g.clearRect(0, 0, N, N); for (const q of l) if (q) g.drawImage(q[0], q[1] * S - x, q[2] * S - z);
    crispC.t.needsUpdate = true; U.oldNBox.value.set(x0 + x * mx, z0 + z * mz, N * mx, N * mz); U.crisp.value = 1; dirty = true;
  });
}
let oldKey = null;
function old(k, fade) {
  dirty = true; U.fade.value = k ? fade : 0;
  if (!k || k === oldKey) return; oldKey = k; U.crisp.value = 0; crispAt = null;
  const o = ctx.OLD[k], [[s, w], [n, e]] = o.box;
  new T.TextureLoader().load(o.img, t => { if (oldKey !== k) return; t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; U.old.value?.dispose(); U.old.value = t; U.oldBox.value.set(X(w), Z(n), X(e) - X(w), Z(s) - Z(n)); dirty = true; });
}

// Switches the ground, roads and everything on them between today and the 1860s.
function landscape() {
  const on = !!(ctx.then() && era), g = on ? past : today; if (era) era.group.visible = on;
  U.cutBox.value.set(...(on && window.CREEK && CREEK.box || [1e9, 1e9, 1, 1]));
  if (near !== g) { near = g; nearMat.uniforms.slope.value = g.slope; for (const t of tiles) t.l = -1; }
  if (on && mode === 'ground') [me.x, me.z] = era.clearOf(me.x, me.z);
  tuftAt = null; paintWide();
}
async function loadEra() {
  const [d, f, h] = await Promise.all([fetch('era.json?v=aebec8bd7e').then(r => r.json()), pic('fields.png'), pic('hills1860.png')]), c = readGrid(h, NEAR);
  past = {...today, v: today.v.map((v, i) => v + c.v[i])}; past.slope = slopes(past, true);
  const n = near; near = past; era = Era({T, U, H, RAD, clamp, hash, rows}, d, f); near = n; scene.add(era.group); laid0 = [d, era]; grounds = {}; terr = worksOn((ctx.bt()?.e.d || ctx.date()).slice(0, 10));
  for (const m of era.marks) { m.twin = spots.find(s => s.p.n === m.n); m.el = tagEl('place3', m.n); m.el.onclick = () => ctx.mark(m, geo(m.x, m.z)); }
  for (const m of era.farms) m.el = tagEl('farm3', m.n);
  live = (window.LAND_PARTS || []).map(f => f({T, scene, cam, X, Z, H, Y, U, RAD, clamp, hash, era, D: d, figure, man, rider, field, cloth, TROOPS, tagEl, penned, place1, EX, plain, look: () => look, wake: () => { dirty = true; }}) || {});
}

// ---- sky and light ----
const sky = new T.Mesh(new T.SphereGeometry(80000, 32, 16), new T.ShaderMaterial({side: T.BackSide, depthWrite: false, depthTest: false, uniforms: {hor: U.fogC, top: {value: new T.Color()}, sun: {value: new T.Vector3(0, 1, 0)}, glow: {value: new T.Color()}, mist: U.mist},
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}',
  fragmentShader: 'uniform vec3 hor,top,sun,glow;uniform vec4 mist;varying vec3 d;void main(){vec3 v=normalize(d);float s=max(0.,dot(v,sun));vec3 c=mix(hor,top,pow(clamp(v.y,0.,1.),.55));c+=glow*(pow(s,8.)*.35*mix(pow(1.-clamp(v.y,0.,1.),5.)*2.6,1.,clamp(sun.y*5.,0.,1.))+pow(s,900.)*2.);if(mist.x>0.)c=mix(c,hor,1.-exp(-mist.x*exp(min(2.5,-mist.z*(cameraPosition.y-mist.y)))/(mist.z*max(v.y,.003))));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);
const RAIN = {k: {value: 0}, t: {value: 0}, res: {value: new T.Vector2(1, 1)}, tint: {value: new T.Color()}};
const rain = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({transparent: true, depthTest: false, depthWrite: false, uniforms: RAIN, vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'uniform float k,t;uniform vec2 res;uniform vec3 tint;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){vec2 u=gl_FragCoord.xy/res.y;float a=0.;for(int i=0;i<2;i++){float s=1.+float(i)*.8;vec2 q=vec2((u.x+u.y*.1)*110.*s,u.y*2.6*s+t*(2.4+float(i)*1.3));float r=h(vec2(floor(q.x),floor(q.y)+float(i)*7.)),y=fract(q.y);a+=step(.8,r)*smoothstep(.16,0.,abs(fract(q.x)-.5))*smoothstep(0.,.25,y)*smoothstep(1.,.45,y)/s;}gl_FragColor=vec4(tint,a*k*.3);\n#include <colorspace_fragment>\n}'}));
rain.renderOrder = 9; rain.frustumCulled = false; rain.visible = false; scene.add(rain);
const sunL = new T.DirectionalLight(0xffffff, 2), ambL = new T.HemisphereLight(0xffffff, 0x777766, 1); scene.add(sunL, sunL.target, ambL);
// ---- the hour, the sun and the recorded weather ----
// The sun stands where it stood at Winchester (39.18 N) on that date and hour, by local solar time, which is what a watch kept in 1862.
const PHI = 39.18 * RAD, SUN = {el: 0, az: 0, rise: 6, set: 18};
const dayNo = d => { const [y, m, n] = d.split('-').map(Number); return Math.round((Date.UTC(y, m - 1, n) - Date.UTC(y, 0, 0)) / 864e5); };
function sunAt(n, h) {
  const dec = 23.44 * RAD * Math.sin(2 * Math.PI * (284 + n) / 365), ha = (h - 12) * 15 * RAD, w = Math.acos(clamp(-Math.tan(PHI) * Math.tan(dec), -1, 1)) / RAD / 15;
  SUN.el = Math.asin(Math.sin(PHI) * Math.sin(dec) + Math.cos(PHI) * Math.cos(dec) * Math.cos(ha)) / RAD; SUN.az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(PHI) - Math.tan(dec) * Math.cos(PHI)) / RAD + 180;
  SUN.rise = 12 - w; SUN.set = 12 + w; return SUN;
}
// The hour comes from the step’s own label, such as “9 a.m.” or “Dusk”; words like those follow the sun of that date.
const WORDS = [[/first light|before dawn/i, 0, -.35], [/sunrise/i, 0, .1], [/late morning/i, 11], [/morning/i, 9], [/midday|\bnoon/i, 12], [/early afternoon/i, 13.5], [/late afternoon/i, 17], [/afternoon|clash/i, 15], [/dusk/i, 1, .3], [/evening/i, 1, -.9], [/night/i, 22]];
function hourOf(t, n) { const m = [...t.matchAll(/(\d+)(?::(\d+))?(?=[^\d,]*([ap])\.m)/g)].at(-1); if (m) return m[1] % 12 + (m[2] || 0) / 60 + (m[3] === 'p' ? 12 : 0); const w = WORDS.find(w => w[0].test(t)); if (w) return w.length < 3 ? w[1] : (w[1] ? sunAt(n, 12).set : sunAt(n, 12).rise) + w[2]; const q = t.match(/(\d+):(\d+)/); return q ? +q[1] + q[2] / 60 : 13; }
// Weather is shown only where it is recorded, and each entry names what was read for it (December 2026). Days that are not here are shown clear, which is no claim about them.
// key: [hour, fog, cloud, rain] from 0 to 1, read off between the hours given. say: [from, to, words]. est: the part that is our own estimate.
const WX = {
  '1862-05-25': {key: [[3.6, 0, 0, 0], [4.2, 1, 0, 0], [5.7, 1, 0, 0], [6.6, .5, 0, 0], [8, 0, 0, 0]], say: [[4, 5.7, 'Heavy fog'], [5.7, 8, 'The fog is lifting']], est: 'How fast it cleared is our estimate',
    by: 'National Park Service, “First Battle of Winchester”', url: 'https://www.nps.gov/articles/000/first-battle-of-winchester.htm'}, // a man of the 21st North Carolina: “impossible to see twenty steps in any direction”; later “the fog having partially lifted”. The Park Service's battlefield study, quoted on Wikipedia, has Jackson advance “at early dawn in a heavy fog”.
  '1863-06-13': {key: [[17.5, 0, 0, 0], [19.5, 0, .85, 0], [20.4, 0, 1, 1]], say: [[19.5, 24, 'A storm, and heavy rain all night']], est: 'The hour it began is our estimate',
    by: 'Hotchkiss’s journal, as cited by Wikipedia, “Second Battle of Winchester”', url: 'https://en.wikipedia.org/wiki/Second_Battle_of_Winchester'}, // “The night of 13 June a storm arose, and a strong rain drenched Winchester and the lower Valley all night long” (Hotchkiss, Make Me a Map of the Valley, p. 151). D. M. Wells, America's Civil War, March 1997: “a violent thunderstorm”.
  '1863-06-14': {key: [[0, 0, 1, 1], [4, 0, 1, 1], [5, 0, .7, 0], [19.4, 0, .7, 0], [20.6, 0, 0, 0]], say: [[0, 4.5, 'Heavy rain all night'], [4.5, 19.6, 'A hot, cloudy day']],
    by: 'D. M. Wells, “Second Battle of Winchester”, America’s Civil War, March 1997', url: 'https://historynet.com/second-battle-of-winchester-richard-ewell-takes-command/'}, // “June 14, 1863, was a hot, cloudy day in northern Virginia.” Lt. Randolph McKim, who was there, saw that evening “the sun sinking red and angry behind the western clouds” (A Soldier's Recollections). Nothing read says what the night of the 14th was like.
  '1864-07-24': {key: [[20.2, 0, 0, 0], [21, 0, 1, 1]], say: [[20.4, 24, 'Rain after nightfall']], est: 'The hour it began is our estimate',
    by: 'K. Rothemich, “The Battle of Second Kernstown”, Essential Civil War Curriculum', url: 'https://essentialcivilwarcurriculum.com/the-battle-of-second-kernstown.html'}, // Crook's men fell back to Bunker Hill “in a strong rain storm”; Wikipedia: “Most of the Federals spent the night out in the rain”. No account read gives the weather of the battle itself.
  // Read and found silent on the weather: First Kernstown, March 23, 1862 (Wikipedia; P. S. Greenwalt, Essential Civil War Curriculum, who has March 22 “cloudy but not cold or stormy”); Rutherford's Farm, July 20, 1864 (National Park Service);
  // Third Winchester, September 19, 1864 (National Park Service; Wikipedia; K. Dunn, American Battlefield Trust); the night of June 14 to 15, 1863.
};
const sky_ = {fog: 0, cloud: 0, rain: 0};
let wxOff = false; // the Weather button: true draws every day clear, so that the troops can be seen
function wxAt(d, h) { const k = !wxOff && WX[d]?.key; sky_.fog = sky_.cloud = sky_.rain = 0; if (!k) return sky_; let i = 0; while (i < k.length - 1 && k[i + 1][0] <= h) i++; const a = k[i], b = k[Math.min(k.length - 1, i + 1)], f = h <= a[0] || a === b ? 0 : (h - a[0]) / (b[0] - a[0]); sky_.fog = mix(a[1], b[1], f); sky_.cloud = mix(a[2], b[2], f); sky_.rain = mix(a[3], b[3], f); return sky_; }
const light = {h: 13, fog: 0, cloud: 0, rain: 0, up: 60, night: 0}, goal = {h: 13, fog: 0, cloud: 0, rain: 0, m: 6, n: 172, d: '', told: false};
let stopHour = null, stopDay = ''; const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
// Called when the step, the date or the stop changes, and while the clock runs.
function aimLight() {
  const bt = ctx.bt(), named = bt && bt.b.ph[bt.i].t.match(/^(June|July|May|March|September) (\d+),/); // a battle of several days names the day in the step’s label
  const d = named ? bt.e.d.slice(0, 5) + String(MONTHS.indexOf(named[1]) + 1).padStart(2, "0") + "-" + named[2].padStart(2, '0') : (bt ? bt.e.d : ctx.date()).slice(0, 10); if (d !== goal.d) { goal.d = d; goal.m = +d.slice(5, 7); goal.n = dayNo(d); }
  const own = !bt && stopHour != null && stopDay === d; goal.told = !!bt || own; goal.h = bt ? bt.hour ?? hourOf(bt.b.ph[bt.i].t, goal.n) : own ? stopHour : 13;
  if (goal.told) { const w = wxAt(d, goal.h); goal.fog = w.fog; goal.cloud = w.cloud; goal.rain = w.rain; } else goal.fog = goal.cloud = goal.rain = 0;
  tellSky();
}
const clockWord = h => { const m = Math.round(h * 12) * 5, H = Math.floor(m / 60) % 24, M = m % 60; if (!M && H % 12 === 0) return H ? 'Noon' : 'Midnight'; return (H % 12 || 12) + (M ? ':' + String(M).padStart(2, '0') : '') + (H < 12 ? ' a.m.' : ' p.m.'); };
// The line in the corner: the hour, where the sun is, and the weather if someone recorded it.
const sky3 = document.createElement('p'); sky3.id = 'sky3'; sky3.hidden = true; box.append(sky3); let skyKey = '';
function tellSky() {
  if (!goal.told) { if (!sky3.hidden) { sky3.hidden = true; skyKey = ''; } return; }
  const h = goal.h, s = sunAt(goal.n, h), am = h < 12, sun = s.el < -8 ? 0 : s.el < -.5 ? 1 : s.el < 7 ? 2 : 3, w = WX[goal.d], said = w?.say.find(q => h >= q[0] && h < q[1]), run = ctx.bt(), sec = run?.life && run.plan?.clock && run.k < 1, key = (sec ? 's' + Math.floor(h * 3600 + 1e-6) : Math.round(h * 12)) + goal.d + sun + (said?.[2] || '') + (wxOff ? 'x' : '');
  if (key === skyKey) return; skyKey = key; sky3.hidden = false; sky3.textContent = '';
  const b = document.createElement('b'); b.textContent = sec ? window.Life.say(h) : clockWord(h); sky3.append(b, sun === 3 ? ' ' : [', night', am ? ', before sunrise' : ', after sunset', am ? ', the sun just up' : ', the sun low in the west'][sun] + '. ');
  if (said) { const a = document.createElement('a'); a.href = w.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = w.by; sky3.append(said[2] + ', per ', a, '. ' + (!wxOff && w.est ? w.est + '.' : '')); }
  if (wxOff && (said || sun < 2)) sky3.append(' Weather is turned off, so it is drawn clear and light.');
}
const col = a => new T.Color(a), KEY = [ // sun height in degrees: horizon, sky, sunlight (at night a cool light from the south, so the ground keeps its shape), shade, glow
  [-16, '#2c3c58', '#0e172a', '#8498c6', '#7488b0', '#000000'], [-8, '#333f5c', '#121b32', '#10141c', '#8696ba', '#000000'], [-4, '#6f6c80', '#2b3b60', '#3a3f52', '#727c98', '#d0683a'], [0, '#bfa698', '#4a5f86', '#c08052', '#7b829c', '#d8743a'],
  [9, '#e2cdb0', '#6d92bb', '#f2c892', '#9aa6b8', '#c08a4c'], [28, '#cbd8df', '#5e92c8', '#fff0d2', '#a9b7c6', '#8a7a58'], [75, '#c6d6e0', '#4c86c4', '#fffaf0', '#b2bfca', '#6a665c']].map(k => [k[0], ...k.slice(1).map(col)]);
const C = [0, col(0), col(0), col(0), col(0), col(0)], mistC = col(0), grey = col(0); let wasMode = '';
function setLight() {
  const s = sunAt(goal.n, light.h); if (wxOff) s.el = Math.max(s.el, 14); const up = light.up = s.el, v = light.fog, cl = Math.max(light.cloud, light.rain), night = up < -8;
  let i = KEY.findIndex(q => q[0] > up); if (i < 0) i = KEY.length - 1; i = Math.max(1, i); const a = KEY[i - 1], b = KEY[i], f = clamp((up - a[0]) / (b[0] - a[0]), 0, 1); for (let j = 1; j < 6; j++) C[j].copy(a[j]).lerp(b[j], f);
  const dark = clamp((up + 9) / 15, .3, 1); light.night = clamp((-3 - up) / 5, 0, 1);
  // Cloud: a grey lid, the sun dimmed and no warm glow. Fog: everything goes to the colour of the mist.
  grey.set('#b3b9bd').multiplyScalar(dark); C[1].lerp(grey, cl * .8); C[2].lerp(grey.multiplyScalar(.82), cl * .9); C[5].multiplyScalar((1 - cl) * (1 - v * .8)); C[4].lerp(grey, cl * .35).multiplyScalar(1 + cl * .1);
  mistC.set('#cdd1d3').multiplyScalar(dark); U.fogC.value.copy(C[1].lerp(mistC, Math.min(1, v * 1.2))); sky.material.uniforms.top.value.copy(C[2].lerp(mistC, v * .7)); sky.material.uniforms.glow.value.copy(C[5]);
  const az = (night ? 205 : s.az) * RAD, el = (night ? 40 : Math.max(3.5, up)) * RAD; U.sun.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
  { const a = s.az * RAD, e = up * RAD; sky.material.uniforms.sun.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); } // the sky shows the sun where it is, also once it is under the horizon; the ground is then lit from just above it
  const dim = (1 - cl * .62) * (1 - v * .55); U.sunC.value.copy(C[3]).multiplyScalar(1.1 * dim); U.amb.value.copy(C[4]).multiplyScalar(1.05 + v * .12);
  sunL.color.copy(C[3]); sunL.intensity = 3.9 * dim; sunL.position.copy(U.sun.value).multiplyScalar(1000); ambL.color.copy(C[4]); ambL.intensity = 3.2 * (1 + v * .12);
  box.classList.toggle('night', up < -5); scene.fog.density = U.fogD.value = mix(3.2e-5, 5e-5, light.night) + light.cloud * 1.2e-5 + light.rain * 7e-5;
  // Ground fog lies in the low ground: thickest below the height in MIST[1], thinning with height above it. It is far thinner than the twenty steps the soldier wrote of, so that the field can still be read.
  MIST[0] = v * (mode === 'air' ? .0065 : .0042); MIST[2] = 1 / (26 * ve); rain.visible = light.rain > .02; RAIN.k.value = light.rain; RAIN.tint.value.copy(U.amb.value).multiplyScalar(.9); wasMode = mode;
  const S = {3: ['#7d7a4e', '#9a8a60'], 5: ['#587d3b', '#86974f'], 6: ['#5d7f3c', '#939a52'], 7: ['#5c7340', '#8f8b56'], 9: ['#6c7c42', '#a89a5c']}[goal.m] || (goal.m > 9 || goal.m < 3 ? ['#77754f', '#988a64'] : ['#647d40', '#97975a']);
  U.grass.value.set(S[0]); U.dry.value.set(S[1]);
}

// ---- soldiers: small figures built from boxes, with finer ones close by. They are posed in the vertex shader. ----
// A part is [w (or a shape), h, d, x, y, z, colour, tilt, joint, dye, vary]. joint says which limb it belongs to (see DRILL), dye 1 fades the cloth, 2 picks a horse’s coat, 3 fades a little; vary shows it on some men only.
function figure(parts) {
  const pos = [], nor = [], rgb = [], limb = [], c = new T.Color();
  for (const [w, h, d, x, y, z, tint, rx = 0, joint = 0, dye = 0, vary = 0] of parts) {
    let b = w.isBufferGeometry ? w.clone() : new T.BoxGeometry(w, h, d); if (b.index) b = b.toNonIndexed(); b.rotateX(rx); b.translate(x, y, z); c.set(tint);
    pos.push(...b.attributes.position.array); nor.push(...b.attributes.normal.array); for (let i = 0; i < b.attributes.position.count; i++) { rgb.push(c.r, c.g, c.b); limb.push(joint, dye, vary); }
  }
  const g = new T.BufferGeometry(); for (const [n, a] of [['position', pos], ['normal', nor], ['color', rgb], ['limb', limb]]) g.setAttribute(n, new T.Float32BufferAttribute(a, 3)); return g;
}
const man = (coat, legs, hat) => [[.17, .82, .2, -.11, .41, 0, legs], [.17, .82, .2, .11, .41, 0, legs], [.5, .66, .28, 0, 1.13, 0, coat], [.24, .26, .24, 0, 1.59, 0, '#c99b78'], [.3, .14, .34, 0, 1.75, -.02, hat], [.05, 1.35, .05, .3, 1.5, -.12, '#3b2a1c', .28]];
const rider = (coat, legs, hat, horse) => [[.55, .62, 1.75, 0, 1.2, 0, horse], [.24, .8, .3, 0, 1.72, -.95, horse, .5], [.22, .26, .6, 0, 2.08, -1.28, horse], ...[[-.18, -.7], [.18, -.7], [-.18, .7], [.18, .7]].map(q => [.13, .95, .15, q[0], .47, q[1], horse]), [.8, .5, .3, 0, 1.45, .05, legs], [.48, .66, .28, 0, 1.95, .08, coat], [.24, .26, .24, 0, 2.42, .08, '#c99b78'], [.32, .14, .36, 0, 2.58, .06, hat]];
// A field gun, muzzle forward, with four men around it.
const field = (coat, legs, hat, tube) => {
  const barrel = new T.CylinderGeometry(.09, .16, 1.75, 10).rotateX(-Math.PI / 2), rim = new T.TorusGeometry(.68, .05, 5, 16).rotateY(Math.PI / 2), wood = '#6b6a45', iron = '#2f2c28';
  const crew = [[-1.35, -.5], [1.35, -.6], [-1.3, .95], [1.25, 1.5]].flatMap(([x, z]) => man(coat, legs, hat).slice(0, 5).map(q => { const p = [...q]; p[3] += x; p[5] += z; return p; }));
  return [[barrel, 0, 0, 0, 1.12, -.45, tube, .05], [.16, .2, 2.7, 0, .56, 1.25, wood, .3], [1.5, .14, .16, 0, .74, 0, wood], [.34, .3, .8, 0, .92, .05, wood], ...[-.78, .78].flatMap(x => [[rim, 0, 0, x, .73, 0, iron], ...[0, .785, 1.571, 2.356].map(a => [.05, 1.32, .06, x, .73, 0, wood, a])]), ...crew];
};
// A tube through rings [x, y, z, half width, half depth], stacked along y or z. ends: close the first ring (1), the last (2) or both (3).
function loft(rings, sides, ends = 0, axis = 'y') {
  const ring = ([x, y, z, a, b]) => Array.from({length: sides}, (_, i) => { const t = (i + .5) / sides * 2 * Math.PI, p = Math.cos(t) * a, q = Math.sin(t) * b; return axis === 'y' ? [x + p, y, z + q] : [x + p, y + q, z]; }), R = rings.map(ring), out = [];
  const tri = (a, b, c, m) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], k = n.reduce((s, v, i) => s + v * ((a[i] + b[i] + c[i]) / 3 - m[i]), 0); out.push(...a, ...(k < 0 ? c : b), ...(k < 0 ? b : c)); };
  for (let j = 1; j < R.length; j++) { const m = [0, 1, 2].map(i => (rings[j - 1][i] + rings[j][i]) / 2); for (let i = 0; i < sides; i++) { const k = (i + 1) % sides; tri(R[j - 1][i], R[j - 1][k], R[j][k], m); tri(R[j - 1][i], R[j][k], R[j][i], m); } }
  const mid = [0, 1, 2].map(i => (rings[0][i] + rings.at(-1)[i]) / 2); for (const [bit, r] of [[1, R[0]], [2, R.at(-1)]]) if (ends & bit) for (let i = 1; i < sides - 1; i++) tri(r[0], r[i], r[i + 1], mid);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(out, 3)); g.computeVertexNormals(); return g;
}
const skin = '#b98a68', leather = '#231f1b', part = (g, tint, joint = 0, dye = 0, vary = 0) => [g, 0, 0, 0, 0, 0, tint, 0, joint, dye, vary], mirror = f => [-1, 1].flatMap(f);
const musket = [[.05, 1.05, .06, 0, .52, .01, '#4a3020', 0, 5], [.035, 1.02, .035, 0, .92, -.02, '#8b8983', 0, 5]];
// Far off: a leg, a leg, a coat, a head, a hat and a musket, as before.
const lineman = (coat, legs, hat, dye) => [[.17, .82, .2, -.11, .41, 0, legs, 0, 1, dye], [.17, .82, .2, .11, .41, 0, legs, 0, 2, dye], [.5, .66, .28, 0, 1.13, 0, coat, 0, 0, dye], [.24, .26, .24, 0, 1.59, 0, skin], [.3, .14, .34, 0, 1.75, -.02, hat, 0, 0, dye], [.05, 1.42, .05, 0, .71, 0, '#3b2a1c', 0, 5]];
// Close by. Most Union men in the East wore the sack coat and cap, most Confederates a short jacket and a felt hat. kepi: share of men in a cap. pack: share with a knapsack; the others wear a blanket roll or neither.
const soldier = (coat, legs, cap, felt, dye, kepi, pack, short) => [
  ...mirror(s => [part(loft([[s * .1, .86, 0, .105, .115], [s * .1, .45, 0, .08, .09]], 5), legs, s < 0 ? 1 : 2, dye), part(loft([[s * .1, .46, 0, .08, .09], [s * .1, .07, .01, .075, .085]], 5), legs, s < 0 ? 11 : 12, dye), [.1, .08, .27, s * .1, .04, -.05, leather, 0, s < 0 ? 11 : 12],
    part(loft([[s * .26, 1.45, 0, .06, .07], [s * .27, 1.13, 0, .055, .065]], 5, 1), coat, s < 0 ? 3 : 4, dye), part(loft([[s * .27, 1.14, 0, .055, .062], [s * .27, .89, 0, .045, .05]], 5), coat, s < 0 ? 13 : 14, dye), [.07, .1, .08, s * .27, .84, 0, skin, 0, s < 0 ? 13 : 14]]),
  part(loft([[0, short ? .84 : .7, 0, short ? .18 : .22, short ? .13 : .165], [0, .98, 0, .18, .13], [0, 1.34, 0, .23, .145], [0, 1.47, 0, .1, .08]], 6, 2), coat, 0, dye), part(loft([[0, .96, 0, .192, .142], [0, 1.02, 0, .195, .144]], 6), leather),
  [.18, .15, .08, .1, .92, .17, leather], [.08, .22, .2, -.25, .84, .05, short ? '#8d8468' : '#2c2a27'], [.07, .17, .17, -.27, .98, .1, '#6f6a5c', .78],
  part(loft([[0, 1.45, 0, .06, .06], [0, 1.54, 0, .06, .065]], 5), skin), part(loft([[0, 1.51, -.02, .06, .075], [0, 1.6, 0, .085, .1], [0, 1.74, 0, .085, .1]], 6, 3), skin), part(loft([[0, 1.55, .025, .082, .095], [0, 1.72, .02, .092, .1]], 6, 2), '#46301f'),
  part(loft([[0, 1.69, 0, .096, .112], [0, 1.765, -.012, .09, .1], [0, 1.8, -.045, .078, .08]], 6, 2), cap, 0, dye, kepi), [.15, .015, .08, 0, 1.695, -.135, leather, .2, 0, 0, kepi],
  part(loft([[0, 1.685, 0, .19, .2], [0, 1.705, 0, .175, .19]], 7, 3), felt, 0, dye, -kepi), part(loft([[0, 1.7, 0, .1, .12], [0, 1.83, .01, .08, .1]], 6, 2), felt, 0, dye, -kepi),
  [.33, .34, .13, 0, 1.2, .22, leather, 0, 0, 0, pack], [.36, .11, .12, 0, 1.43, .21, '#7b7a78', .4, 0, 0, pack],
  part(new T.TorusGeometry(1, .16, 4, 9).scale(.36, .23, .36).rotateX(Math.PI / 2).rotateZ(-.85).translate(0, 1.2, 0), short ? '#847a66' : '#8b8a86', 0, 0, -pack - .25),
  ...musket, [.016, .45, .016, .02, 1.64, -.02, '#a9a9a4', 0, 5, 0, .7]];
// A horse and rider. Four legs with a knee, a neck that nods and a tail; the coat’s colour is picked for each animal.
const mount = (coat, legs, hat, dye, fine) => { const n = fine ? 7 : 5, H = '#6a4630', P = '#1d1713', q = (g, j, d = 2, c = H) => part(g, c, j, d); return [
  q(loft([[0, 1.2, .98, .1, .16], [0, 1.22, .82, .25, .3], [0, 1.2, .35, .28, .31], [0, 1.18, -.25, .27, .33], [0, 1.2, -.72, .22, .31], [0, 1.22, -.92, .1, .17]].filter((_, i) => fine || i % 5 && i !== 2 || i % 5 === 0), n, 3, 'z'), 20),
  q(loft([[0, 1.18, -.68, .16, .26], [0, 1.62, -1.0, .1, .17], [0, 1.94, -1.2, .08, .12]], fine ? 6 : 4), 25), q(loft([[0, 1.97, -1.08, .07, .1], [0, 1.94, -1.28, .095, .14], [0, 1.78, -1.56, .06, .08], [0, 1.72, -1.68, .055, .065]].filter((_, i) => fine || i !== 2), fine ? 6 : 4, 3, 'z'), 25),
  ...(fine ? [...mirror(s => [[.035, .12, .04, s * .055, 2.1, -1.14, H, 0, 25, 2]]), [.05, .62, .1, 0, 1.76, -.93, P, -.62, 25], [.6, .03, .62, 0, 1.51, .06, coat], [.38, .1, .5, 0, 1.55, .08, '#3a2a1e'], [.42, .12, .16, 0, 1.6, .38, '#77736a']] : []),
  part(loft([[0, 1.36, 1.0, .05, .06], [0, 1.0, 1.14, .08, .08], [0, .62, 1.12, .03, .03]].filter((_, i) => fine || i !== 1), 4), P, 26),
  ...[[-1, -.66, 21], [1, -.66, 22], [-1, .74, 23], [1, .74, 24]].flatMap(([s, z, j]) => { const x = s * .16, hind = z > 0; return [q(loft([[x, 1.16, z, .09, hind ? .19 : .13], [x, .52, z + (hind ? .12 : 0), .05, .065]], fine ? 5 : 3), j), part(loft([[x, .54, z + (hind ? .12 : 0), .046, .06], [x, .1, z + (hind ? .05 : 0), .035, .042], [x, 0, z + (hind ? .02 : -.03), .06, .075]].filter((_, i) => fine || i !== 1), fine ? 5 : 3), P, j + 10)]; }),
  ...(fine ? [...mirror(s => [part(loft([[s * .17, 1.62, .1, .1, .11], [s * .33, 1.3, -.2, .075, .085]], 5), legs, 40, dye), part(loft([[s * .33, 1.32, -.2, .07, .08], [s * .34, .84, -.06, .055, .06]], 5), leather, 40), [.09, .08, .26, s * .34, .82, -.12, leather, 0, 40]]),
    part(loft([[0, 1.55, .1, .2, .15], [0, 1.78, .1, .175, .13], [0, 2.12, .08, .225, .145], [0, 2.25, .08, .1, .08]], 6, 2), coat, 40, dye), part(loft([[0, 1.74, .1, .19, .143], [0, 1.8, .1, .192, .144]], 6), leather, 40), part(loft([[0, 2.23, .08, .06, .06], [0, 2.32, .07, .07, .08], [0, 2.4, .08, .085, .1], [0, 2.53, .08, .085, .1]], 6, 2), skin, 40),
    part(loft([[0, 2.475, .08, .19, .2], [0, 2.495, .08, .175, .19]], 7, 3), hat, 40, dye), part(loft([[0, 2.49, .08, .1, .12], [0, 2.61, .09, .08, .1]], 6, 2), hat, 40, dye), part(loft([[-.26, 2.2, .08, .06, .065], [-.29, 1.92, .0, .05, .055]], 5, 1), coat, 40, dye), part(loft([[-.29, 1.93, .0, .05, .05], [-.1, 1.76, -.24, .04, .045]], 5), coat, 40, dye),
    part(loft([[.26, 2.22, .08, .06, .065], [.28, 1.92, .08, .05, .055], [.28, 1.66, .08, .04, .045]], 5, 1), coat, 27, dye), [.07, .1, .08, .28, 1.62, .08, skin, 0, 27]]
  : [[.74, .46, .28, 0, 1.45, .0, legs, 0, 40, dye], [.46, .62, .28, 0, 1.93, .08, coat, 0, 40, dye], [.22, .24, .22, 0, 2.36, .08, skin, 0, 40], [.32, .13, .34, 0, 2.52, .07, hat, 0, 40, dye]]),
  [.03, .95, .045, .28, 1.12, .08, '#b4b4ae', 0, 28], [.05, .95, .06, .28, 1.4, .02, '#3b2a1c', 0, 29]]; };
// The drill. act = [pose, phase, chance, how far into the pose]. On foot: 0 standing at the shoulder, 1 marching, 2 loading and firing, 3 the same on one knee, 4 charging, 5 standing by a gun, 6 working the rammer, 7 bent at the trail, 8 carrying at a walk, 9 carrying, 10 the double-quick with the musket at the trail, 11 firing lying down (the figure itself is laid flat), 12 fallen, 13 ducking, 14 a hurt man walking bent, 15 getting over a fence.
// Mounted: 1 walk, 2 standing and firing now and then, 4 gallop with the sabre, 5 an officer or driver, 6 a team horse without a rider.
const DRILL = `attribute vec4 act;attribute vec3 limb;vec3 P,N;
vec3 tx(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c);}
vec3 ty(vec3 p,float a){float s=sin(a),c=cos(a);return vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);}
void bend(vec3 o,float a){P=o+tx(P-o,a);N=tx(N,a);}
void swing(vec3 o,float a){P=o+ty(P-o,a);N=ty(N,a);}
void ride(int id,int ps,float f,float m){
 if(ps==6&&(id==40||id>=27&&id<=29)||id==28&&ps!=4||id==29&&(ps>=4)){P=vec3(0.,1.2,0.);return;}
 float w=6.2832*f,run=ps==4?m:0.,go=ps==1||ps>=4?m:0.;
 if(id==27||id==28||id==29){float up=ps==2?m*(smoothstep(.8,.86,f)+1.-smoothstep(.04,.09,f)):0.,a=.35+up*1.2+run*(2.25+.12*sin(w));vec3 o=vec3(.26,2.2,.08);if(id==28)bend(vec3(.28,1.6,.08),.5);if(id==29)bend(vec3(.28,1.5,.02),mix(1.15,-.05,up));bend(o,a);swing(o,.12);}
 if(id>=21&&id<=24||id>=31){if(id<40){int k=id>30?id-31:id-21;bool hind=k>1;float o=ps==4?(k==0?.5:k==1?.62:k==2?0.:.12):(k==0?.25:k==1?.75:k==2?0.:.5),t=w+6.2832*o,amp=ps==4?.72:.36,z=hind?.74:-.66;
  if(id>30)bend(vec3(0.,.53,z+(hind?.12:0.)),go*(hind?.45:-1.)*(ps==4?1.5:.8)*max(0.,cos(t)));
  bend(vec3(0.,1.12,z),go*amp*sin(t));}}
 if(id==25)bend(vec3(0.,1.25,-.62),(ps==4?-.32*m+.1*sin(w):go*.06*sin(2.*w))-(1.-go)*max(0.,act.z*2.6-1.9)*.9);
 if(id==26)bend(vec3(0.,1.36,1.),run*.9+.12*sin(w));
 bend(vec3(0.,1.1,0.),run*.09*sin(w+.6));P.y+=run*.12*(1.+sin(w))*.5+(go-run)*.025*sin(2.*w);
}
void drill(){
 P=position;N=normal;int id=int(limb.x+.5),ps=int(act.x+.5);float f=act.y,m=act.w;
 if(limb.z>0.&&act.z>=limb.z||limb.z<0.&&act.z<-limb.z){P=vec3(0.,1.,0.);return;}
 if(id>=20){ride(id,ps,f,m);return;}
 bool foot=ps==1||ps==4||ps==8||ps==10||ps==14;float s=sin(6.2832*f),c=cos(6.2832*f),big=ps==4?.72:ps==10?.62:ps==14?.22:.42,drop=0.,lean=0.,inw=0.;
 vec4 leg=vec4(0.),arm=vec4(.05,.15,.12,.3),arm0=arm,gun=vec4(.29,.84,-.13,.07),gun0=gun;
 if(foot)leg=vec4(big*s,-big*1.35*max(0.,c),-big*s,-big*1.35*max(0.,-c));
 if(ps==1){arm=vec4(-.4*s,.25,.25,1.8);gun=vec4(.2,1.08,-.24,.5);}
 else if(ps==4){arm=vec4(.75,.75,-.1,1.35);inw=.35;gun=vec4(.2,1.05,-.2,-1.3);lean=-.2;}
 else if(ps==2||ps==3){
  float aim=smoothstep(.86,.9,f)+1.-smoothstep(.02,.05,f),load=smoothstep(.07,.12,f)*(1.-smoothstep(.72,.77,f)),ram=load*smoothstep(.34,.37,f)*(1.-smoothstep(.55,.58,f));
  arm=mix(vec4(.75,.8,.05,1.45),vec4(.55,.95,.75,1.15),load);arm.z+=ram*(.55+.5*sin(f*190.));arm=mix(arm,vec4(1.28,.3,1.15,1.1),aim);inw=mix(.45,.3,aim);
  gun=mix(vec4(.12,1.12,-.28,-.75),vec4(-.02,.42,-.34,-.1),load);gun=mix(gun,vec4(.15,1.46,-.36,-1.55),aim);gun.z+=.07*exp(-f*160.);gun.w+=.12*exp(-f*120.);
  leg=vec4(.2,-.05,-.2,-.05)*(1.-load);if(ps==3){drop=.4;leg=vec4(1.5,-1.5,0.,-1.5);gun.y+=load*.3;}}
 else if(ps==6){arm=vec4(1.05,.35,1.05,.35);lean=-.22-.1*s;leg=vec4(.3,-.1,-.25,0.);}
 else if(ps==7){arm=vec4(1.1,.3,1.1,.3);inw=.2;lean=-.75;leg=vec4(.35,-.5,-.1,-.1);}
 else if(ps==8||ps==9){arm=vec4(.55,1.25,.55,1.25);inw=.5;}
 else if(ps==10){arm=vec4(-.45*s,.8,.18+.12*s,.45);gun=vec4(.3,.9,-.02,-1.38);lean=-.14;}
 else if(ps==11){float aim=smoothstep(.86,.9,f)+1.-smoothstep(.02,.05,f);arm=mix(vec4(2.2,.9,2.,1.2),vec4(2.75,.25,2.6,.5),aim);gun=vec4(.17,1.72,-.1+.05*(1.-aim),0.);gun.y-=.07*exp(-f*160.);leg=vec4(.08,0.,-.1,-.25);}
 else if(ps==12){arm=vec4(.5+act.z,.4,-.5,1.1*act.z);leg=vec4(.3*act.z,-.6*act.z,-.15,-.2);}
 else if(ps==13){arm=vec4(.9,1.35,.95,1.3);inw=.3;gun=vec4(.2,.98,-.3,-.85);lean=-.6;leg=vec4(.7,-1.4,.7,-1.4);drop=.18;}
 else if(ps==14){arm=vec4(.35,1.,.15,.2);lean=-.38;}
 else if(ps==15){arm=vec4(1.15,.5,.5,.7);gun=vec4(.26,1.12,-.22,-.55);lean=-.45;leg=vec4(1.35,-1.25,.25,-.7);}
 leg*=m;arm=mix(arm0,arm,m);gun=mix(gun0,gun,m);drop*=m;lean*=m;inw*=m;
 if(id==1||id==11){if(id==11)bend(vec3(-.1,.45,0.),leg.y);bend(vec3(-.1,.83,0.),leg.x);}
 else if(id==2||id==12){if(id==12)bend(vec3(.1,.45,0.),leg.w);bend(vec3(.1,.83,0.),leg.z);}
 else{
  if(id==3||id==13){vec3 o=vec3(-.27,1.42,0.);if(id==13)bend(vec3(-.27,1.13,0.),arm.y);bend(o,arm.x);swing(o,-inw);}
  if(id==4||id==14){vec3 o=vec3(.27,1.42,0.);if(id==14)bend(vec3(.27,1.13,0.),arm.w);bend(o,arm.z);swing(o,inw);}
  if(id==5){if(ps==5||ps>=7&&ps<=9||ps==12||ps==14){P=vec3(0.,1.,0.);return;}
   if(ps==6){P=vec3((P.y/1.42-.5)*2.7+.45+.45*s,1.12+P.x*.8,-.62+P.z*.8);N=N.yxz;return;}
   P.y-=.4;P=tx(P,gun.w)+gun.xyz;N=tx(N,gun.w);}
  bend(vec3(0.,.85,0.),lean);}
 P.y+=(foot?.035*abs(c)*m:0.)-drop;
}
`;
const drilled = () => { const m = new T.MeshLambertMaterial({vertexColors: true}); m.onBeforeCompile = q => { q.vertexShader = DRILL + q.vertexShader.replace('#include <beginnormal_vertex>', 'drill();vec3 objectNormal=N;').replace('#include <begin_vertex>', 'vec3 transformed=P;').replace('#include <color_vertex>', `#include <color_vertex>
 float dv=fract(act.z*17.31),dw=fract(act.z*41.7);if(limb.y==1.)vColor.rgb*=mix(vec3(.62,.52,.4),vec3(1.12,1.12,1.12),dv)*(.85+.3*dw);else if(limb.y==3.)vColor.rgb*=.8+.4*dv;else if(limb.y==2.)vColor.rgb=(dv<.5?vec3(.115,.05,.024):dv<.74?vec3(.2,.075,.03):dv<.9?vec3(.03,.024,.021):vec3(.34,.33,.31))*(.8+.4*dw);`); }; return m; };
const CAP = 7000, cloth = new T.MeshLambertMaterial({vertexColors: true}), moving = drilled();
const crowd = (parts, cap, m) => { const g = figure(parts), o = new T.InstancedMesh(g, m, cap); if (m === moving) { const a = o.act = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('act', a); } o.frustumCulled = false; o.count = 0; o.instanceMatrix.setUsage(T.DynamicDrawUsage); scene.add(o); return o; };
const BLUE = ['#2b4c8c', '#7391bd', '#203a70'], GRAY = ['#8d8a80', '#8b7355', '#6d6353'], NEAR_U = ['#263b69', '#728bb2'], NEAR_C = ['#94918a', '#8b7760'];
const TROOPS = {u: crowd(lineman(...BLUE, 3), CAP, moving), c: crowd(lineman(...GRAY, 1), CAP, moving), p: crowd(lineman(...GRAY, 1).slice(0, 5), 500, moving), uc: crowd(mount(...BLUE, 3), 1600, moving), cc: crowd(mount(...GRAY, 1), 1600, moving), ug: crowd(field(...BLUE, '#3a3a3a').slice(0, 14), 200, cloth), cg: crowd(field(...GRAY, '#8a6a35').slice(0, 14), 200, cloth)};
// The finer figures stand in for the far ones within about 65 yards. The limber carries the ammunition chest and is drawn by six horses.
const rimL = new T.TorusGeometry(.68, .05, 4, 14).rotateY(Math.PI / 2);
const CLOSE = {u: crowd(soldier(...NEAR_U, '#25365e', '#2b2723', 3, .82, .3), 700, moving), c: crowd(soldier(...NEAR_C, '#86837b', '#6a5a47', 1, .3, .1, true), 700, moving), p: crowd(soldier(...NEAR_C, '#86837b', '#6a5a47', 1, .3, -2, true).filter(q => q[8] !== 5 && !(Math.abs(q[10]) > 1.5)), 500, moving), uc: crowd(mount(...NEAR_U, '#2b2723', 3, true), 260, moving), cc: crowd(mount(...NEAR_C, '#6a5a47', 1, true), 260, moving),
  limber: crowd([[1.2, .42, .55, 0, 1.05, 0, '#5f6144'], [1.24, .04, .6, 0, 1.28, 0, '#2f2c28'], [1.5, .14, .16, 0, .74, 0, '#6b6a45'], [.1, .1, 3, 0, .78, -1.6, '#6b6a45'], ...[-.78, .78].flatMap(x => [[rimL, 0, 0, x, .73, 0, '#2f2c28'], ...[0, .785, 1.571, 2.356].map(a => [.05, 1.32, .06, x, .73, 0, '#6b6a45', a])])], 80, cloth)};
// ---- flags ----
// Union: the national color, with 34 stars until July 4, 1863 and 35 after West Virginia came in, beside the blue regimental color with the arms of the United States; cavalry has the swallowtail guidon of 1862.
// Confederate: the square battle flag of the Army of Northern Virginia. It was first given out near Centreville in November 1861, after Jackson had left for the Valley, so his own old regiments have the first national flag in spring 1862. That last point is a deduction, not a record of each regiment.
const poleG = new T.CylinderGeometry(.018, .02, 1.22, 5), wideG = new T.PlaneGeometry(1, .62, 14, 2), squareG = new T.PlaneGeometry(.74, .74, 12, 2); poleG.translate(0, .61, 0); wideG.translate(.5, -.31, 0); squareG.translate(.37, -.37, 0);
const wave = {value: 0}, FLAG = {}, RED = '#b3202c', NAVY = '#22356b', CREAM = '#efe9da', GOLD = '#d2a544';
const DYE = {
  white(g, w, h) { g.fillStyle = '#e9e5da'; g.fillRect(0, 0, w, h); },
  green(g, w, h) { g.fillStyle = '#2f7d4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a98f45'; g.lineWidth = h * .03; g.strokeRect(0, 0, w, h); },
  star(g, x, y, r, c = CREAM) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .4 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.fill(); },
  stripes(g, w, h) { for (let i = 0; i < 13; i++) { g.fillStyle = i % 2 ? CREAM : RED; g.fillRect(0, i * h / 13, w, h / 13 + 1); } g.fillStyle = NAVY; g.fillRect(0, 0, w * .42, h * 7 / 13); },
  union(g, w, h, n) { this.stripes(g, w, h); const rows = n === 34 ? [7, 7, 6, 7, 7] : [7, 7, 7, 7, 7]; rows.forEach((k, j) => { for (let i = 0; i < k; i++) this.star(g, w * .42 * (i + .5 + (7 - k) / 2) / 7, h * 7 / 13 * (j + .5) / 5, h * .037); }); },
  guidon(g, w, h, n) { this.stripes(g, w, h); const x = w * .21, y = h * 3.5 / 13; for (const [k, r] of [[1, 0], [12, .1], [18, .185]]) for (let i = 0; i < k; i++) { if (k === 1 && n === 34) continue; const a = i / k * 6.283; this.star(g, x + Math.cos(a) * r * h * 1.18, y + Math.sin(a) * r * h * 1.18, h * .027, GOLD); } for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.star(g, x + a * w * .175, y + b * h * .22, h * .027, GOLD); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(w + 1, h * .12); g.lineTo(w * .7, h / 2); g.lineTo(w + 1, h * .88); g.fill(); g.globalCompositeOperation = 'source-over'; },
  regiment(g, w, h, n) { // the eagle with a shield on its breast, olive branch and arrows, under an arc of stars, a scroll below
    g.fillStyle = '#27458f'; g.fillRect(0, 0, w, h); g.strokeStyle = GOLD; g.lineWidth = h * .035; g.strokeRect(0, 0, w, h); const X0 = w / 2, Y0 = h * .52, k = h / 100;
    for (let i = 0; i < n; i++) { const r = i % 2, m = Math.ceil(n / 2) - r * (n % 2), a = Math.PI * (1.08 + .84 * ((i >> 1) + .5) / m); this.star(g, X0 + Math.cos(a) * (r ? 47 : 55) * k * 1.12, Y0 + 6 * k + Math.sin(a) * (r ? 38 : 46) * k, 2.3 * k, CREAM); }
    const poly = (c, l) => { g.fillStyle = c; g.beginPath(); for (const [x, y] of l) g.lineTo(X0 + x * k, Y0 + y * k); g.fill(); };
    for (const s of [-1, 1]) { poly('#8a5a2c', [[s * 4, -6], [s * 16, -22], [s * 34, -27], [s * 44, -20], [s * 40, -15], [s * 41, -9], [s * 34, -6], [s * 33, 1], [s * 25, 2], [s * 20, 8], [s * 6, 9]]); poly('#6f4521', [[s * 4, 12], [s * 13, 20], [s * 11, 23], [s * 3, 16]]); }
    poly('#8a5a2c', [[-7, -8], [7, -8], [8, 10], [6, 26], [-6, 26], [-8, 10]]); poly(CREAM, [[-4, -8], [-5, -18], [-1, -22], [4, -20], [5, -8]]); poly(GOLD, [[-4, -19], [-10, -16], [-4, -15]]);
    poly(CREAM, [[-7, -4], [7, -4], [7, 8], [0, 15], [-7, 8]]); poly(NAVY, [[-7, -4], [7, -4], [7, 0], [-7, 0]]); for (const x of [-6, -2, 2, 6]) poly(RED, [[x - 1, 0], [x + 1, 0], [x + 1, 9], [x - 1, 9]]);
    g.lineWidth = k * 1.6; g.strokeStyle = '#5c8a44'; g.beginPath(); g.moveTo(X0 - 12 * k, Y0 + 20 * k); g.quadraticCurveTo(X0 - 24 * k, Y0 + 20 * k, X0 - 30 * k, Y0 + 10 * k); g.stroke(); g.strokeStyle = CREAM; for (const d of [0, 3, 6]) { g.beginPath(); g.moveTo(X0 + 11 * k, Y0 + 21 * k); g.lineTo(X0 + 29 * k, Y0 + (9 + d) * k); g.stroke(); }
    g.lineWidth = k * 7; g.strokeStyle = '#a9322f'; g.beginPath(); g.moveTo(X0 - 46 * k, Y0 + 30 * k); g.quadraticCurveTo(X0, Y0 + 43 * k, X0 + 46 * k, Y0 + 30 * k); g.stroke(); },
  battle(g, w, h, far) { g.fillStyle = CREAM; g.fillRect(0, 0, w, h); const b = far ? 0 : w * .035; g.fillStyle = RED; g.fillRect(b, b, w - 2 * b, h - 2 * b); g.save(); g.beginPath(); g.rect(b, b, w - 2 * b, h - 2 * b); g.clip(); for (const [c, t] of far ? [[NAVY, .15]] : [[CREAM, .185], [NAVY, .145]]) { g.strokeStyle = c; g.lineWidth = w * t; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); } g.restore(); if (far) return; this.star(g, w / 2, h / 2, w * .05); for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (const r of [.135, .265, .395]) this.star(g, w / 2 + a * r * w, h / 2 + c * r * h, w * .05); },
  bars(g, w, h) { [RED, CREAM, RED].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * h / 3, w, h / 3 + 1); }); g.fillStyle = NAVY; g.fillRect(0, 0, w * .4, h * 2 / 3); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 - 1.571; this.star(g, w * .2 + Math.cos(a) * h * .22, h / 3 + Math.sin(a) * h * .22, h * .05); } }
};
function bunting(kind, n) {
  const k = kind + (n || ''); if (FLAG[k]) return FLAG[k]; const c = document.createElement('canvas'); c.width = 512; c.height = kind === 'battle' ? 512 : 318; DYE[kind](c.getContext('2d'), c.width, c.height, n);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = FLAG[k] = new T.MeshLambertMaterial({map: t, side: T.DoubleSide, alphaTest: kind === 'guidon' ? .5 : 0});
  m.onBeforeCompile = q => { q.uniforms.wave = wave; q.vertexShader = 'uniform float wave;\n' + q.vertexShader.replace('#include <beginnormal_vertex>', 'float fx=position.x,fa=fx*8.-wave*4.6+position.y*1.6,fb=fx*15.-wave*7.3-position.y*2.;vec3 objectNormal=normalize(vec3(-fx*(.62*cos(fa)+.3*cos(fb))*normal.z,0.,normal.z));').replace('#include <begin_vertex>', 'vec3 transformed=position;transformed.z+=fx*(.085*sin(fa)+.022*sin(fb));transformed.y+=fx*.03*sin(fx*5.-wave*4.)-fx*fx*.13;'); };
  return m;
}
// From high up the white edges would wash a flag out to pink, so the battle flag is drawn there without them and the blue color changes places with the national one.
const colors = (o, bt) => { const day = bt.e.d, stars = day < '1863-07-04' ? 34 : 35; if (o.side === 'u') return o.cav ? [['guidon', stars]] : o.guns ? [['union', stars]] : [['union', stars, 'regiment'], ['regiment', stars, 'union']]; return [[bt.e.id === 'k1' || bt.e.id === 'w1' && /^w/.test(o.id) ? 'bars' : 'battle', '', 'battle']]; };
// True sizes in metres: [on the pole, in the fly, the pole, how high the butt is carried in its socket]. United States infantry colors by the regulations: 6 feet by 6 feet 6 inches on a pike of 9 feet 10 inches.
// The square battle flag of the Virginia army's infantry was 4 feet, its national flags of 1861 about 4 by 6; a cavalry guidon 27 by 41 inches on a 9-foot lance. A battery's flag: ours, between the two.
const TRUE = {union: [1.83, 1.98, 3.0, .85], regiment: [1.83, 1.98, 3.0, .85], battle: [1.22, 1.22, 2.7, .85], bars: [1.22, 1.83, 2.7, .85], guidon: [.69, 1.04, 2.74, 1.1], guns: [1.22, 1.5, 2.74, 0]};
const poleM = new T.MeshLambertMaterial({color: '#3f3022'});
const units = {}; // id: {flag, yaw, sgn, last, moving, el}
const drop = id => { const u = units[id]; scene.remove(u.flag); u.el.remove(); delete units[id]; };
const mat4 = new T.Matrix4(), q4 = new T.Quaternion(), v3 = new T.Vector3(), s3 = new T.Vector3(), UPV = new T.Vector3(0, 1, 0);
const hash = i => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); }, HT = Float32Array.from({length: 2400}, (_, i) => hash(i));
let marching = false, fired = [], seenBy = null, seenAll = null, who = null;
const SEG = new Float32Array(30), SEGY = new Float32Array(10), SEGQ = Array.from({length: 10}, () => new T.Quaternion());
// Puts one figure in the scene: the finer one close by, none at all outside the view.
const n = {}, eye = new T.Vector3(), side3 = new T.Vector3(), spin = new T.Quaternion(); let fineIn = 60, wideTan = 1;
// What is laid over a man's movement for this one figure (High, Medium, Low): a second movement (to, its moment tp) by the weight w (below 0: legs only), his head turned by yaw, his body bent forward by lean, his cap gone (bare), his part (role 1 an officer).
const EX = {on: false, to: null, tp: 0, w: 0, yaw: 0, lean: 0, bare: false, role: null}, plain = () => { EX.on = false; EX.to = null; EX.tp = EX.w = EX.yaw = EX.lean = 0; EX.bare = false; EX.role = null; };
// Classic knows none of the movements from 33 up: [the nearest old one, how].
const PLAIN = {33: [4, 0], 34: [4, 0], 35: [4, 0], 36: [4, 0], 37: [4, 0], 38: [5, 1], 39: [8, 1], 42: [9, 1], 43: [8, 1], 44: [5, 1], 45: [8, 1], 46: [5, 1], 47: [8, 1], 48: [13, 1], 49: [13, 1], 50: [13, 1], 51: [10, 1], 52: [13, 1], 53: [13, 1], 54: [5, 1], 55: [5, 1], 56: [8, 1], 57: [1, 1], 58: [10, 1], 66: [13, 1], 67: [13, 1], 68: [13, 1]};
function place1(k, x, y, z, q, s, pose = 0, phase = 0, chance = 0, how = 1) {
  const dx = x - cam.position.x, dy = y - cam.position.y, dz = z - cam.position.z; const deep = dx * eye.x + dy * eye.y + dz * eye.z; if (deep < -5 * s || Math.abs(dx * side3.x + dy * side3.y + dz * side3.z) > Math.max(0, deep) * wideTan + 5 * s) return;
  if (seenBy) seenBy.push(k, x, z, s, pose, phase); if (seenAll) seenAll.push([k, x, z, s, pose, phase, how, 2 * Math.atan2(q.y, q.w), chance, EX.w ? EX.to : null, EX.w, EX.yaw, EX.lean, y, who]);
  if (look && look.man(k, x, y, z, q, s, pose, phase, chance, how, EX)) return; if (!TROOPS[k]) k = 'p'; if (pose >= 33) [pose, how] = PLAIN[pose] || [0, 1];
  // Classic knows fewer movements: a new one is shown by the nearest old one (a fall as the old tipping over, a man sitting as one crouched, a horse down as one laid on its side).
  if (pose === 17) { pose = 1; how = .22; }
  if (pose >= 20) { if (pose <= 28 || pose === 31) { const a = pose === 31 ? 1 : phase; q = tq2.copy(q).multiply(tip.setFromAxisAngle(XV, (pose === 31 || !ONBACK[pose - 20] ? -1 : 1) * 1.5 * a * a)); y += s * .13 * a; how = a; phase = chance; pose = 12; } else if (pose <= 30) { pose = 13; how = 1; } else pose = 10; }
  else if (k === 'uc' || k === 'cc') { if (pose === 16) pose = 1; else if (pose === 7) pose = 6; else if (pose === 8) { q = tq2.copy(q).multiply(tip.setFromAxisAngle(ZV, 1.45 * phase)); y += s * .3 * phase; pose = 6; how = 0; } else if (pose === 9) pose = 5; else if (pose === 10) pose = 4; }
  let m = CLOSE[k], c = 'near ' + k; if (!m || m !== CLOSE.limber && dx * dx + dy * dy + dz * dz > fineIn * fineIn || (n[c] ||= 0) >= m.instanceMatrix.count) { m = TROOPS[k]; c = k; if (!m || (n[c] ||= 0) >= m.instanceMatrix.count) return; }
  const i = n[c]++; m.setMatrixAt(i, mat4.compose(v3.set(x, y, z), q, s3.set(s, s, s))); if (m.act) { const a = m.act.array, j = i * 4; a[j] = pose; a[j + 1] = phase; a[j + 2] = chance; a[j + 3] = how; }
}
const tq2 = new T.Quaternion(), ZV = new T.Vector3(0, 0, 1), ONBACK = [1, 1, 0, 0, 0, 1, 0, 1, 1], FALLT = [.9, 1, .9, 1.1, 1.1, 1.3, 2.1, 1.25, 1.2];
let RL = 20, LX = 0, GAITN = 1; // RL: the reloading time in force. LX: slow motion in force, how many times life (0: the ordinary speeds). See troops().
const RELOAD = 20; // seconds: three rounds a minute was the drill book’s pace for a trained man
// A gun’s crew, each in the place the drill gave him: [side, back, turn, pose]. The first swabs and rams at the muzzle, the second loads, two stand at the wheels, the gunner is at the trail and the last brings rounds from the limber.
const CREW = [[.68, -1.98, 90], [-.95, -1.75, -90], [1.25, .75, 20], [-1.25, 1.05, -25], [.35, 2.75, 0], [-1.6, 4.2, 10]];
const penned = bt => bt ? bt.e.id === 'w3' && bt.i === bt.b.ph.length - 1 : (d => d >= '1864-09-20' && d <= '1864-10-15')(ctx.date().slice(0, 10));
// ---- the ground as the men meet it ----
// Built once when the old landscape loads: every 3 m piece of fence, stone wall and earthwork in a grid of 16 m squares (each square lists the pieces within 15 m of it), the woods as a coarse picture, the tree trunks, and the houses (era.js). Single men close to the viewer look themselves up in it; nothing is searched frame by frame.
let terr = null, laid0 = null, grounds = {};
// The earthworks were dug at different times (the same months as era.js draws them from): the men of 1862 do not take cover behind, or climb, a bank that was not there yet. One table for each state of the works, built when first wanted.
const worksOn = day => { if (!laid0) return null; const k = day < '1861-07' ? '1861-06' : day < '1862-07' ? '1862-06' : day < '1863-01' ? '1862-12' : '1863-01'; return grounds[k] ||= lay(laid0[0], laid0[1], k); };
function lay(D, era, day) {
  const C = 16, K = 100003, R = 15, cells = new Map(), P = [];
  const piece = (a, b, c, d, kind) => { const L = Math.hypot(c - a, d - b) || 1, i = P.length / 6; P.push((a + c) / 2, (b + d) / 2, (c - a) / L, (d - b) / L, L / 2, kind); for (let u = Math.floor((Math.min(a, c) - R) / C); u <= Math.floor((Math.max(a, c) + R) / C); u++) for (let v = Math.floor((Math.min(b, d) - R) / C); v <= Math.floor((Math.max(b, d) + R) / C); v++) { const key = u * K + v, l = cells.get(key); l ? l.push(i) : cells.set(key, [i]); } };
  // The same pieces era.js draws: a fence is left out where a road passes (the gap or gate) and where a house stands on it.
  const run = (l, kind, min) => { for (let i = 1; i < l.length; i++) { const [a, b] = l[i - 1], [c, d] = l[i], n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 3)); for (let j = 0; j < n; j++) { const x = a + (c - a) * (j + .5) / n, z = b + (d - b) * (j + .5) / n; if (min && (era.offRoad(x, z) < min || era.clearOf(x, z)[0] !== x)) continue; piece(a + (c - a) * j / n, b + (d - b) * j / n, a + (c - a) * (j + 1) / n, b + (d - b) * (j + 1) / n, kind); } } };
  // Kinds: 1 a fence, 2 a stone wall, 3 a bank of earth, 4 everything that is not a fence or wall of the field maps: the paling or wall of a yard, a garden or a town lot, the fence along a road (climbed like a fence, but no line dresses on it or closes up for it).
    // The fences and walls of the field maps, as before: a line dresses on them, and a man who would stand in one steps clear.
  D.fences.forEach((f, i) => run(f, i % 4 === 1 ? 2 : 1, 7)); for (const f of D.stone) run(f, 2, 3); for (const f of D.iron) run(f, 1, 4);
  // the board fences a report names (site/parts/wall.js): held like a fence of the field maps
  for (const f of window.HOLD?.boards || []) run(f, 1, 5.5);
  // Everything else that is drawn (era.rails, but for those): up to four pieces in a row are taken as one stretch of 12 m, kind 4.
  if (era.rails) { const r = era.rails; let a = 0, b = 0, c = 0, d = 0, n = 0; const flush = () => { if (n) piece(a, b, c, d, 4); n = 0; };
    for (let i = 0; i < r.length; i += 5) { if (r[i + 4] < 10) { flush(); continue; } if (n && n < 4 && Math.abs(r[i] - c) < .05 && Math.abs(r[i + 1] - d) < .05 && Math.abs((c - a) * (r[i + 3] - r[i + 1]) - (d - b) * (r[i + 2] - r[i])) < .1 && (c - a) * (r[i + 2] - r[i]) + (d - b) * (r[i + 3] - r[i + 1]) > 0) { c = r[i + 2]; d = r[i + 3]; n++; continue; } flush(); a = r[i]; b = r[i + 1]; c = r[i + 2]; d = r[i + 3]; n = 1; } flush(); }
  { const DUG = {collier: '1861-07', milroy: '1862-07', star: '1863-01', west: '1863-01'}, has = d => !day || day >= (d || '1863-01'); if (has('1863-01')) for (const t of D.trench) run(t, 3, 0); if (has('1861-07')) run(D.spur, 3, 0); for (const o of D.opened) if (has(DUG[o.f])) run(o.l, 3, 0); for (const f in D.forts) if (has(DUG[f])) run([...D.forts[f], D.forts[f][0]], 3, 0); }
  // Woods: one byte for every 12 m square, read with a soft edge.
  const [x0, z0, x1, z1] = D.box, G = 12, nx = Math.ceil((x1 - x0) / G) + 2, nz = Math.ceil((z1 - z0) / G) + 2, W = new Uint8Array(nx * nz), xs = [];
  for (const p of D.woods) { let a = 1e9, b = -1e9; for (const q of p) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); } for (let j = Math.max(0, Math.floor((a - z0) / G)); j <= Math.min(nz - 1, Math.floor((b - z0) / G)); j++) { const z = z0 + (j + .5) * G; xs.length = 0; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const [c, d] = p[i], [e, f] = p[k]; if (d > z !== f > z) xs.push(c + (e - c) * (z - d) / (f - d)); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) for (let c = Math.max(0, Math.ceil((xs[i] - x0) / G - .5)); c <= Math.min(nx - 1, Math.floor((xs[i + 1] - x0) / G - .5)); c++) W[j * nx + c] = 1; } }
  const wood = (x, z) => { const u = (x - x0) / G - .5, v = (z - z0) / G - .5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return 0; const o = j * nx + i, a = W[o], b = W[o + 1], c = W[o + nx], d = W[o + nx + 1]; if (!(a + b + c + d)) return 0; const e = u - i, f = v - j; return (a + (b - a) * e) * (1 - f) + (c + (d - c) * e) * f; };
  // Trunks, each listed in every 4 m square its foot touches.
  const trunk = new Map(), tr = era.trunks; for (let i = 0; i < tr.length; i += 2) { const x = tr[i], z = tr[i + 1]; for (let u = Math.floor((x - 1) / 4); u <= Math.floor((x + 1) / 4); u++) for (let v = Math.floor((z - 1) / 4); v <= Math.floor((z + 1) / 4); v++) { const key = u * K + v, l = trunk.get(key); l ? l.push(x, z) : trunk.set(key, [x, z]); } }
  // the gravestones, each to be stepped round like a trunk
  for (const [x, z] of [...(window.CEM?.at || []), ...(D.graves || [])]) for (let u = Math.floor((x - 1) / 4); u <= Math.floor((x + 1) / 4); u++) for (let v = Math.floor((z - 1) / 4); v <= Math.floor((z + 1) / 4); v++) { const key = u * K + v, l = trunk.get(key); l ? l.push(x, z) : trunk.set(key, [x, z]); }
  // The openings: where one line of fence ends and goes on, in the same direction, 3 to 16 m farther on, for a gate or a road. [middle x, z, direction x, z, half the width], each listed in every 16 m square within 12 m of it.
  const gapsAt = new Map(), GP = []; { const E = new Map(), n = P.length / 6, ends = [], key = (x, z) => Math.round(x * 4) + ',' + Math.round(z * 4);
    for (let i = 0; i < n; i++) { const o = i * 6; if (P[o + 5] > 2) continue; for (const g of [-1, 1]) { const x = P[o] + P[o + 2] * P[o + 4] * g, z = P[o + 1] + P[o + 3] * P[o + 4] * g, k = key(x, z); E.set(k, (E.get(k) || 0) + 1); ends.push([x, z, P[o + 2] * g, P[o + 3] * g, k]); } }
    const free = ends.filter(e => E.get(e[4]) === 1), near = new Map(); for (const e of free) { const k = Math.floor(e[0] / 16) * K + Math.floor(e[1] / 16); near.get(k)?.push(e) || near.set(k, [e]); }
    for (const e of free) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const f of near.get((Math.floor(e[0] / 16) + a) * K + Math.floor(e[1] / 16) + b) || []) { const dx = f[0] - e[0], dz = f[1] - e[1], d = Math.hypot(dx, dz); if (d < 3 || d > 16 || (dx * e[2] + dz * e[3]) / d < .9 || (dx * f[2] + dz * f[3]) / d > -.9 || e[0] + e[1] * 1.7 > f[0] + f[1] * 1.7) continue; const i = GP.length, mx = (e[0] + f[0]) / 2, mz = (e[1] + f[1]) / 2; GP.push([mx, mz, dx / d, dz / d, d / 2]); for (let u = Math.floor((mx - 13) / 16); u <= Math.floor((mx + 13) / 16); u++) for (let v = Math.floor((mz - 13) / 16); v <= Math.floor((mz + 13) / 16); v++) { const k = u * K + v; gapsAt.get(k)?.push(i) || gapsAt.set(k, [i]); } } }
  const ponds = [...D.ponds, ...(D.run ? D.run.pits : [])].map(p => ({p, x0: Math.min(...p.map(q => q[0])), x1: Math.max(...p.map(q => q[0])), z0: Math.min(...p.map(q => q[1])), z1: Math.max(...p.map(q => q[1]))}));
  return {cells, P: Float32Array.from(P), wood, trunk, gapsAt, GP, solid: era.solid, ponds};
}
// One man meets the ground. He is delayed where his way crosses a fence or wall and climbs it, is loose among trees, steps round a trunk, goes round a house by its side and round a pond; where his line has halted beside a fence, a wall or a bank that runs along it, he settles behind it.
// Everything is worked out from where his place in the ranks is now, so the same moment always gives the same picture. Answers in QX, QZ, QL (lift), QP (pose).
let QX = 0, QZ = 0, QL = 0, QP = 0, QB = 0;
// The guns that stand near the viewer: men go round a gun, not through it.
let nearGuns = [];
// The next man mostly looks into the same squares as the last one, so the last answer of each table is kept.
const memo = {c: null, ck: NaN, cv: undefined, t: null, tk: NaN, tv: undefined, s: null, sk: NaN, sv: undefined};
const cellOf = (m, k) => { if (memo.c === m && memo.ck === k) return memo.cv; memo.c = m; memo.ck = k; return memo.cv = m.get(k); }, trunkOf = (m, k) => { if (memo.t === m && memo.tk === k) return memo.tv; memo.t = m; memo.tk = k; return memo.tv = m.get(k); }, solidOf = (m, k) => { if (memo.s === m && memo.sk === k) return memo.sv; memo.s = m; memo.sk = k; return memo.sv = m.get(k); };
let lite = false; // men several hundred yards off only keep out of the houses
let gunsBy = [], gapBy = false, pondsBy = [];
// Asked once for each unit: which of these guns, and whether any opening in a fence, lie where it stands.
function about(x, z, len, n) { const R = len / 2 + 22, R2 = R * R; gunsBy = []; for (let g = 0; g < nearGuns.length; g += 3) if (nearGuns[g + 2] !== n && (nearGuns[g] - x) ** 2 + (nearGuns[g + 1] - z) ** 2 < R2) gunsBy.push(nearGuns[g], nearGuns[g + 1]); if (!terr) return; pondsBy = terr.ponds.filter(q => x > q.x0 - R && x < q.x1 + R && z > q.z0 - R && z < q.z1 + R); gapBy = terr.GP.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (R + 15) ** 2); }
function shun(x, z) { QX = x; QZ = z; for (let g = 0; g < gunsBy.length; g += 2) { const dx = QX - gunsBy[g], dz = QZ - gunsBy[g + 1], d2 = dx * dx + dz * dz; if (d2 < 3.6 && d2 > 1e-4) { const d = Math.sqrt(d2), k = (1.9 - d) / d; QX += dx * k; QZ += dz * k; } } }
function stones(x, z) { for (let q = 0; q < 2; q++) { const tr = trunkOf(terr.trunk, Math.floor(x / 4) * 100003 + Math.floor(z / 4)); if (!tr) break; const x0 = x, z0 = z; for (let n = 0; n < tr.length; n += 2) { const dx = x - tr[n], dz = z - tr[n + 1], d2 = dx * dx + dz * dz; if (d2 < .49) { const d = Math.sqrt(d2) || 1; if (d2 < 1e-6) { x += .7; continue; } const k = (.7 - d) / d; x += dx * k; z += dz * k; } } if (x === x0 && z === z0) break; } QX = x; QZ = z; }
// A house in the line. Where a building stands on the ground a line of battle takes up, the files part round it and close again beyond it, as real lines did: the men whose places fall in the house, and their neighbours for some
// yards on either side, close up toward the flanks of the gap. shade() finds, once for a unit, the stretches of its line that buildings take up (measured along the line from its middle, in the strip the two ranks stand in);
// meet() then shifts each man along the line. A house at the very end of a line sends everyone inward. Worked out from the unit's place alone, so the same moment always gives the same picture.
const PART = new Float32Array(36), PT = {n: 0, x: 0, z: 0, ax: 0, az: 0, fx: 0, fz: 0, v0: 0, h: 0, near: false}, CLIP = [new Float32Array(16), new Float32Array(16)]; let shadeN = 0;
function shade(x, z, ax, az, fx, fz, len, s) {
  PT.n = 0; PT.near = false; if (!terr || len < 6) return; const h = len / 2, v0 = -(1.25 * s + 1.7), v1 = 1.2, S = terr.solid, stamp = ++shadeN; PT.x = x; PT.z = z; PT.ax = ax; PT.az = az; PT.fx = fx; PT.fz = fz; PT.v0 = v0; PT.h = h; let n = 0;
  for (let t = -h; t < h + 20; t += 20) { const cx = Math.floor((x + ax * Math.min(t, h)) / 20), cz = Math.floor((z + az * Math.min(t, h)) / 20);
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = S.get((cx + a) * 10007 + cz + b); if (!l) continue; PT.near = true;
      for (let m = 0; m < l.length; m++) { const q = l[m]; if (q._sh === stamp) continue; q._sh = stamp; if (Math.max(q.w, q.d) < 2.3) continue; /* a pump, a post: stepped round, not parted for */
        // the building's outline in the line's own measure (u along it, v toward its front), cut down to the strip the ranks stand in
        let A = CLIP[0], B = CLIP[1], k = 4; for (let c = 0; c < 4; c++) { const e = (c === 0 || c === 3 ? -1 : 1) * q.w, f = (c < 2 ? -1 : 1) * q.d, wx = q.x + e * q.c - f * q.s - x, wz = q.z + e * q.s + f * q.c - z; A[c * 2] = wx * ax + wz * az; A[c * 2 + 1] = wx * fx + wz * fz; }
        for (const [lim, sg] of [[v0, 1], [v1, -1]]) { let o = 0; for (let c = 0; c < k; c++) { const u0 = A[c * 2], w0 = A[c * 2 + 1], u1 = A[(c + 1) % k * 2], w1 = A[(c + 1) % k * 2 + 1], i0 = (w0 - lim) * sg >= 0, i1 = (w1 - lim) * sg >= 0; if (i0) { B[o * 2] = u0; B[o * 2 + 1] = w0; o++; } if (i0 !== i1) { const g = (lim - w0) / (w1 - w0); B[o * 2] = u0 + (u1 - u0) * g; B[o * 2 + 1] = lim; o++; } } k = o; const sw = A; A = B; B = sw; if (!k) break; }
        if (!k) continue; let lo = 1e9, hi = -1e9; for (let c = 0; c < k; c++) { lo = Math.min(lo, A[c * 2]); hi = Math.max(hi, A[c * 2]); } if (hi < -h || lo > h || n >= 12 || hi - lo < 2) continue; /* a corner that takes less than 2 m of the line: the men there step round it, the line does not part */ PART[n * 3] = lo - .25; PART[n * 3 + 1] = hi + .25; n++; } } }
  if (!n) return;
  // in order along the line; two that lie within 5 m of each other count as one
  for (let a = 1; a < n; a++) for (let b = a; b > 0 && PART[b * 3] < PART[b * 3 - 3]; b--) { const lo = PART[b * 3], hi = PART[b * 3 + 1]; PART[b * 3] = PART[b * 3 - 3]; PART[b * 3 + 1] = PART[b * 3 - 2]; PART[b * 3 - 3] = lo; PART[b * 3 - 2] = hi; }
  let m = 0; for (let a = 1; a < n; a++) { if (PART[a * 3] - PART[m * 3 + 1] < 5) PART[m * 3 + 1] = Math.max(PART[m * 3 + 1], PART[a * 3 + 1]); else { m++; PART[m * 3] = PART[a * 3]; PART[m * 3 + 1] = PART[a * 3 + 1]; } } n = m + 1;
  // how far to either side the files close up: two and a half times the width of the gap (four times at the end of the line, where all go one way), so that the files stand no closer than four fifths of their distance, and never into the next gap's share
  for (let a = 0; a < n; a++) { const lo = PART[a * 3], hi = PART[a * 3 + 1], end = lo < 1 - h ? hi + h : hi > h - 1 ? h - lo : 0; let D = end ? clamp(end * 4, 8, 90) : clamp((hi - lo) * 2.5, 8, 60); if (a) D = Math.min(D, (PART[a * 3] - PART[a * 3 - 2]) / 2); if (a < n - 1) D = Math.min(D, (PART[a * 3 + 3] - PART[a * 3 + 1]) / 2); PART[a * 3 + 2] = D; }
  PT.n = n;
}
// ---- a line that holds a wall ----
// A record in site/battles.js that carries "h": 1 (wallmoves.py) is a place where the unit holds the wall, fence or bank it stands at: holder() says whether the unit's halt at x, z is such a record
// (one of this step's, or the one it stood on when the step began).
function holder(b, i, id, x, z) { const all = b._holds ||= {}; let l = all[i + ' ' + id]; if (!l) { l = all[i + ' ' + id] = []; const add = m => { if (m && m.h) l.push(X(m.p[1]), Z(m.p[0])); }, ph = b.ph[i]; add(ph.m[id]); for (const q of ph.mid || []) add(q.m[id]); let j = i - 1; for (; j >= 0; j--) if (b.ph[j].m[id]) { add(b.ph[j].m[id]); break; } if (j < 0) add(b.from?.[id]); }
  for (let n = 0; n < l.length; n += 2) if (Math.abs(l[n] - x) + Math.abs(l[n + 1] - z) < 4) return true; return false; }
// Where such a line halts along a drawn stone wall, a fence of the field maps, a board fence or a bank of earth, the whole line is dressed on it: the front rank up against it on the side away from the enemy,
// the rear rank a pace behind, following its bends. hold() works this out for one unit from its line alone (middle x, z; direction ax, az; length; nx, nz: the way the nearest enemy is): every 2 m along the
// line, how far before it the obstacle runs (up to 24 m before it, or up to 4 m behind it), if one runs there within some 35 degrees of the line. The fences the map itself puts along roads, lots and yards
// (kind 4) are nobody's position. A short break (a gate, a road) is bridged; past the obstacle's end the men come back to the recorded line over some 25 m. Nothing is held unless the obstacle runs along 12 m of
// the line. A man's place stays his distance w along the line from its middle: heldAt(w, s) then says how far toward the enemy he stands from it (HD.g: how much he is at the obstacle,
// HD.k: its kind). Worked out from the unit's state alone, so the same moment always gives the same picture; troops() and fallenLife's spot() both use it.
const HV = new Float32Array(600), HG = new Float32Array(600), HK = new Uint8Array(600), HD = {n: 0, h: 0, g: 0, k: 0};
function hold(x, z, ax, az, len, nx, nz) {
  if (!terr || len < 8) return false; const n = Math.min(600, Math.floor(len / 2) + 1), h = (n - 1), P = terr.P; let hits = 0; HD.n = n; HD.h = h;
  for (let i = 0; i < n; i++) { const w = i * 2 - h, px = x + ax * w, pz = z + az * w, cu = Math.floor((px + nx * 10) / 16), cv = Math.floor((pz + nz * 10) / 16); let bv = 99, bk = 0;
    /* the squares about a point 10 m before him list every piece within 24 m before and 4 m behind */ for (let c = 0; c < 9; c++) { const L = terr.cells.get((cu + c % 3 - 1) * 100003 + cv + (c / 3 | 0) - 1); if (L) for (let m = 0; m < L.length; m++) { const o = L[m] * 6, k = P[o + 5]; if (k === 4) continue; const tx = P[o + 2], tz = P[o + 3]; if (Math.abs(tx * ax + tz * az) < .8) continue;
      const v = -((px - P[o]) * tz - (pz - P[o + 1]) * tx) / (nx * tz - nz * tx); if (v < -4 || v > 24 || Math.abs(v) >= Math.abs(bv)) continue; if (Math.abs((px + nx * v - P[o]) * tx + (pz + nz * v - P[o + 1]) * tz) > P[o + 4] + .5) continue; bv = v; bk = k; } }
    HK[i] = bk; HV[i] = bk ? bv : 0; if (bk) hits++; }
  if (hits * 2 < 12) return false;
  // a break of up to 16 m is bridged
  let last = -1; for (let i = 0; i < n; i++) { if (!HK[i]) continue; if (last >= 0 && i - last > 1 && i - last <= 9) for (let j = last + 1; j < i; j++) { HV[j] = HV[last] + (HV[i] - HV[last]) * (j - last) / (i - last); HK[j] = HK[last]; } last = i; }
  // beyond its ends: back to the recorded line over 24 m
  let e = 99, v = 0, k = 0; for (let i = 0; i < n; i++) { if (HK[i]) { e = 0; v = HV[i]; k = HK[i]; HG[i] = 1; } else if (++e <= 12) { HG[i] = 1 - e / 12; HV[i] = v; HK[i] = k + 16; } else HG[i] = 0; }
  e = 99; for (let i = n - 1; i >= 0; i--) { if (HG[i] === 1) { e = 0; v = HV[i]; k = HK[i]; } else if (++e <= 12 && 1 - e / 12 > HG[i]) { HG[i] = 1 - e / 12; HV[i] = v; HK[i] = k + 16; } }
  // no sudden step where one stretch of wall ends and another, nearer or farther, goes on
  for (let q = 0; q < 2; q++) for (let i = 1; i < n - 1; i++) if (HG[i] > 0 && HG[i - 1] > 0 && HG[i + 1] > 0) HV[i] = (HV[i - 1] + 2 * HV[i] + HV[i + 1]) / 4;
  return true;
}
function heldAt(w, s) { const t = clamp((w + HD.h) / 2, 0, HD.n - 1), i = Math.min(HD.n - 2, t | 0), e = t - i, g = HG[i] + (HG[i + 1] - HG[i]) * e, k = HK[e < .5 ? i : i + 1] & 15; HD.g = g; HD.k = k; return g > 0 ? g * ((HG[i] > 0 ? HV[i] : HV[i + 1]) * (1 - e) + (HG[i + 1] > 0 ? HV[i + 1] : HV[i]) * e - (k === 3 ? 2.6 : .75) * s) : 0; }
// Is there a wall within reach metres of a man at x, z in the direction dx, dz? (era.js solid: every building with a margin of .9 m)
function walled(x, z, dx, dz, reach) { const S = terr.solid; for (let t = 2; t <= reach; t += 3) { const px = x + dx * t, pz = z + dz * t, l = solidOf(S, Math.floor(px / 20) * 10007 + Math.floor(pz / 20)); if (l) for (let m = 0; m < l.length; m++) { const b = l[m]; if (Math.abs((px - b.x) * b.c + (pz - b.z) * b.s) < b.w - .6 && Math.abs(-(px - b.x) * b.s + (pz - b.z) * b.c) < b.d - .6 && Math.max(b.w, b.d) > 2.3) return true; } } return false; }
function meet(x, z, j, r, hx, hz, go, cw, cover, fx, fz, ax, az, s) {
  QL = 0; QP = 0; QB = 0;
  if (PT.n) { const u = (x - PT.x) * PT.ax + (z - PT.z) * PT.az, v = (x - PT.x) * PT.fx + (z - PT.z) * PT.fz; if (v > PT.v0 - 1.2 && v < 2.6) for (let n = 0; n < PT.n; n++) { const a = PART[n * 3], b = PART[n * 3 + 1], D = PART[n * 3 + 2], H = PT.h; if (u <= a - D || u >= b + D) continue; const L = a < 1 - H, R = b > H - 1; if (L && R) break;
      let nu; if (L) nu = b + .3 + (u + H) * D / (b + D + H); else if (R) nu = a - .3 - (H - u) * D / (H - a + D); else { const c = (a + b) / 2, hh = (b - a) / 2, t = u - c, sd = t > 0 || t === 0 && (j & 1) ? 1 : -1; nu = c + sd * (hh + .3 + Math.abs(t) * (D - .3) / (hh + D)); }
      x += PT.ax * (nu - u); z += PT.az * (nu - u); break; } }
  const F = terr, wd = lite ? 0 : F.wood(x, z); if (wd > 0) { const i = j - r * 977, f = wd * s * (1.05 * Math.sin(i * .61) + .75 * Math.sin(i * 1.37 + 2)), g = wd * s * .3 * Math.sin(i * .83 + 1); x += ax * g - fx * f; z += az * g - fz * f; }
  const L = lite ? null : cellOf(F.cells, Math.floor(x / 16) * 100003 + Math.floor(z / 16));
  // An opening in a fence on his way: those within a few yards of it close in and go through one behind another, the farthest last, and spread out again beyond.
  if (go > 0 && gapBy && s < 1.5) { const g = F.gapsAt.get(Math.floor(x / 16) * 100003 + Math.floor(z / 16)); if (g) for (const i of g) { const [mx, mz, tx, tz, hw] = F.GP[i], nh = hz * tx - hx * tz; if (Math.abs(nh) < .5) continue; const dx = x - mx, dz = z - mz, past = (dz * tx - dx * tz) / nh, a = dx * tx + dz * tz - past * (hx * tx + hz * tz), reach = hw + 4.5; if (Math.abs(a) > reach || past < -9 || past > 14) continue;
      const w = go * (1 - sm01(reach - .6, reach, Math.abs(a))) * sm01(-9, -1.5, past) * (1 - sm01(2, 14, past)), to = a * Math.max(.3, hw - .7) / reach, back = w * .75 * Math.max(0, Math.abs(a) - hw * .4); x += tx * (to - a) * w - hx * back; z += tz * (to - a) * w - hz * back; QB += back; break; } }
  if (L) { const P = F.P; let best = 1e9, bi = -1, bc = 0, cross = 1e9, ck = 0;
    for (let n = 0; n < L.length; n++) { const o = L[n] * 6, dx = x - P[o], dz = z - P[o + 1], tx = P[o + 2], tz = P[o + 3], hl = P[o + 4], a = dx * tx + dz * tz, c = dz * tx - dx * tz, e = Math.max(0, Math.abs(a) - hl), d2 = e * e + c * c;
      if (d2 < best && P[o + 5] !== 4) { best = d2; bi = o; bc = c; }
      if (go > 0) { const nh = hz * tx - hx * tz; if (nh > .25 || nh < -.25) { const past = c / nh; if (past > -.3 && past < cross && Math.abs(a - past * (hx * tx + hz * tz)) <= hl + .05) { cross = past; ck = P[o + 5]; } } } }
    const Dl = (ck === 2 ? 2.6 : 1.8) + 2.6 * HT[j + 25], R = Dl * 2.6;
    if (cross < R) { const p2 = cross < 0 ? cross : cross < Dl ? cross * .3 : Dl * .3 + (cross - Dl) / (R - Dl) * (R - Dl * .3), b = (cross - p2) * go; x -= hx * b; z -= hz * b; QB += b; if (p2 < .9 && ck !== 3) { QL = Math.sin(Math.PI * (p2 + .3) / 1.2) * (ck === 2 ? .7 : .95) * s * go; QP = 15; } }
    else if (bi >= 0 && cw > 0) { const tx = P[bi + 2], tz = P[bi + 3], d = Math.sqrt(best), bank = P[bi + 5] === 3, keep = (bank ? 2.6 : .6) * s;
      if (cover && d < 15 && Math.abs(tx * ax + tz * az) > .5) { const side = fz * tx - fx * tz > 0 ? -1 : 1, cur = bc * side; if (cur > -4) { const wgt = cw * (d < 9 ? 1 : 1 - (d - 9) / 6), sh = (keep + (r * .95 + HT[j + 27] * .25) * s - cur) * wgt * side; x -= tz * sh; z += tx * sh; if (wgt > .6) QP = bank || r || HT[j + 29] > .3 ? 3 : 11; } }
      else if (d < keep && go < 1) { /* standing clear of a fence or a bank; over the first yards of a march the men leave those places by degrees, not at a jump */ const sh = (keep - Math.abs(bc)) * (bc < 0 ? -1 : 1) * cw * (1 - go); x -= tz * sh; z += tx * sh; } }
  }
  if (!lite) { stones(x, z); x = QX; z = QZ; }
  for (let n = 0; n < 3; n++) { const l = solidOf(F.solid, Math.floor(x / 20) * 10007 + Math.floor(z / 20)); if (!l) break; let hit = false;
    for (let m = 0; m < l.length; m++) { const b = l[m], u = (x - b.x) * b.c + (z - b.z) * b.s, v = -(x - b.x) * b.s + (z - b.z) * b.c, du = b.w - Math.abs(u), dv = b.d - Math.abs(v); if (du <= 0 || dv <= 0) continue; hit = true;
      // on the march a man goes round by the side: the way out that lies across his heading counts as shorter
      let p = u, q = v; if (du * (.3 + Math.abs(hx * b.c + hz * b.s) * go) < dv * (.3 + Math.abs(hz * b.c - hx * b.s) * go)) p = (u < 0 ? -1 : 1) * (b.w + .05); else q = (v < 0 ? -1 : 1) * (b.d + .05); x = b.x + p * b.c - q * b.s; z = b.z + p * b.s + q * b.c; }
    if (!hit) break; }
  for (let n = 0; n < pondsBy.length; n++) { const o = pondsBy[n]; if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; const p = o.p; let inside = false, bd = 1e9, bx = x, bz = z; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i][0], b = p[i][1], c = p[k][0], d = p[k][1]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1), e = Math.hypot(a + u * t - x, b + v * t - z); if (e < bd) { bd = e; bx = a + u * t; bz = b + v * t; } } if (inside) { x = bx + (bx - x) / (bd || 1); z = bz + (bz - z) / (bd || 1); } }
  QX = x; QZ = z;
}
// Is the place within the walls of a building? (the grid of lay(): footprints with .9 m about them; here .2 m inside that margin counts)
function housed(x, z) { const l = terr && terr.solid.get(Math.floor(x / 20) * 10007 + Math.floor(z / 20)); if (l) for (let m = 0; m < l.length; m++) { const b = l[m], u = (x - b.x) * b.c + (z - b.z) * b.s; if (Math.abs(u) > b.w - .7) continue; if (Math.abs(-(x - b.x) * b.s + (z - b.z) * b.c) <= b.d - .7) return true; } return false; }
// A place moved out of any house or pond it lies in: nobody falls, sits or walks inside a wall or in the water. Answers in QX, QZ.
function clear(x, z) {
  const F = terr; if (F) { for (let n = 0; n < 7; n++) { const l = F.solid.get(Math.floor(x / 20) * 10007 + Math.floor(z / 20)); if (!l) break; let hit = false; // houses in a row: out of one may be into the next, so try again, the long way out on a later try
    for (let m = 0; m < l.length; m++) { const b = l[m], u = (x - b.x) * b.c + (z - b.z) * b.s, v = -(x - b.x) * b.s + (z - b.z) * b.c, du = b.w + .9 - Math.abs(u), dv = b.d + .9 - Math.abs(v); if (du <= 0 || dv <= 0) continue; hit = true; let p = u, q = v; if (du < dv === (n < 3 || n === 5)) p = (u < 0 ? -1 : 1) * (b.w + .95); else q = (v < 0 ? -1 : 1) * (b.d + .95); x = b.x + p * b.c - q * b.s; z = b.z + p * b.s + q * b.c; }
    if (!hit) break; }
  for (const o of F.ponds) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1) continue; const p = o.p; let inside = false, bd = 1e9, bx = x, bz = z; for (let i = 0, k = p.length - 1; i < p.length; k = i++) { const a = p[i][0], b = p[i][1], c = p[k][0], d = p[k][1]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) inside = !inside; const u = c - a, v = d - b, t = clamp(((x - a) * u + (z - b) * v) / (u * u + v * v || 1), 0, 1), e = Math.hypot(a + u * t - x, b + v * t - z); if (e < bd) { bd = e; bx = a + u * t; bz = b + v * t; } } if (inside) { x = bx + (bx - x) / (bd || 1); z = bz + (bz - z) / (bd || 1); } } }
  if (F) return stones(x, z);
  QX = x; QZ = z;
}
// The fallen. A share of the figures, never a count: where a unit stood under fire during a step, some of its figures go down. How many is worked out as before, from how long and how close the unit was under fire.
// What is new is when and why each one falls. Each is tied where possible to something that can be seen: a round from a battery that is aimed at his unit (that round is then made to come down on him, see fire), or a volley from a company of the line facing him.
// About half fall while the unit moves into the step, the rest in the first half minute of the standing fight that follows it, since that is when a person watches the guns and the lines fire. Once a step is over all of its fallen lie where they fell for the rest of the battle.
// Worked out once for a step from the planned movement, so it is the same however the step is played. No record says who fell where or how: the places, the moments and the manner are drawn by lot.
// For each unit REC numbers a figure: [moment (seconds on the battle clock from the start of the step), x, z, place along the line, rank, what becomes of him (0 lies there, 1 helped to the rear, 2 sits up, 3 crawls a little way, 4 limps to the rear), rear x, rear z, the blow's direction x, z,
//   cause (0 musketry, 1 solid shot, 2 shell in the air, 3 shell on the ground, 4 canister, 5 not tied to anything), the way he falls (20 to 28; 40 a horse down, 41 a rider shot from the saddle), ground slope x, z, his own number, 1 if he carried the colours].
const REC = 16, FLY = 380, STANDING = 34, sm01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const bump = (a, b, c, d, x) => sm01(a, b, x) * (1 - sm01(c, d, x));
// Skirmishers work in pairs, the two files some paces apart and half a reload out of step, so that one of them always has a loaded musket. i: the man; [how far along the line, how far out, his place in the reload].
const skJ = i => ((i >> 1) * 14 + 1900) % 2380, skW = (i, many, len) => { const np = Math.ceil(many / 2), j = skJ(i); return (((i >> 1) + .5) / np - .5) * len + (HT[j] - .5) * len / np * .4 + (i & 1 ? .5 : -.5) * Math.min(4.2, len / np * .45); }, skOut = i => 85 + HT[skJ(i) + 1] * 35, skPh = i => (HT[skJ(i) + 4] + (i & 1) * .5) % 1;
// Slow motion: how many seconds after the body of his unit a man sets off and pulls up. Most by a fraction of a second, a rider by a second or two; a few hang back some seconds and come in after the halt, more of them at the end of a long march.
const lateOf = (j, cav, leg) => (cav ? .3 + 1.5 * HT[j + 27] : .1 + .75 * HT[j + 27]) + (HT[j + 19] < (leg.Ct > 500 ? .13 : .07) ? 1.5 + 5 * HT[j + 33] : 0);
// When a man falls the next file steps into his place, then the next, and so on outward from the colors: how far along a man n files off is with it, age seconds after.
// How hard a broken crowd runs just now (life.js): from how far it is to its halt, and from where it stood broken before.
const runs = (st, legs, slow) => { if (!st.moving || !legs) return 0; const L = st.leg; let h = 1e9; if (slow && st.bs != null) h = L === legs[0] && L.f0 !== 'rout' && L.sch && st.bs <= st.s + 1 ? st.be : Math.min(st.bs, st.be); else { if (L === legs[0] && L.f0 === 'rout') h = st.s; if (L === legs[legs.length - 1]) h = Math.min(h, L.S - st.s); } return Life.fleeing(h); };
// The men missing from the two ends of a line because the files closed up on those who fell in earlier steps: [left, right] for the front rank and for the rear. Their places are not filled again.
function short_(bt, id) {
  const o = [0, 0, 0, 0], M = window.Moves; for (let j = bt.i - 1; j >= 0; j--) { const pj = M.plan(bt.b, j), D = LX && pj._fallL || pj._fall, F = D?.[id]; if (F) for (let q = 0; q < F.length; q += REC) if (F[q + 4] < 2 && F[q + 3] !== .5) o[F[q + 4] * 2 + (F[q + 3] < .5 ? 0 : 1)]++; } return o;
}
const shutBy = (age, n) => sm01(2.5, 5.2, age - Math.min(n, 60) * .16);
const seedOf = id => { let seed = 0; for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 997; return seed; };
// A solid shot first touches the ground a little short of the line, skips through it at the height of a man and goes on in shorter and shorter bounds. g1: how far short. Returns the seconds from the gun to the line.
// Where gun i stands along its battery’s row, as the row is drawn close by (a battery wider than its guns need is spread at 4.4 m a gun).
const gunW = (len, G, i) => { const per = clamp(Math.floor(len / 4.4) + 1, 2, G); return i < per ? (i - (per - 1) / 2) * Math.max(len, 4.4 * (per - 1)) / Math.max(1, per - 1) : ((i + .5) / G - .5) * len; };
const tof = (d, life) => life ? Life.flight(d) : d / FLY; // seconds in the air: in slow motion from 440 m a second and slowing
const shotDelay = (kind, rng, r2, life) => kind === 4 ? rng / 300 : kind === 1 ? tof(rng - (18 + 22 * r2), life) + (18 + 22 * r2) / 210 : tof(rng, life);
function fallen(bt, pl, i) {
  if (pl._fall && (pl._fall._terr || !terr) && pl._fall._fg === Fire.gen) return pl._fall; const M = window.Moves, N = 12, rest = M.rest(bt.b, i), ids = Object.keys(bt.b.at[i]), out = pl._fall = {}, S = [], UN = bt.b.units, dur = (pl.dur || 6000) / 1000, t0 = i * 97, shots = new Map(), list = [], bearer = {};
  // Who fires at whom at each of those moments is asked of fire.js, the same rule that draws the smoke: FL the units as it sees them, SOL its answer.
  const FL = [], SOL = [];
  for (let m = 0; m <= N; m++) { const a = m < N ? M.at(pl, m / N) : pl.end, row = {}, now = {}, sts = {}; for (const id of ids) { const st = a[id] || rest[id]; if (st) { row[id] = [X(st.p[1]), Z(st.p[0]), st.p[2] * RAD, st.p[3], st.rout || 0, 1, st.moving || st.limber ? 1 : 0]; now[id] = st.p; sts[id] = st; } } S.push(row); const l = Fire.from(now, sts, UN); FL.push(Object.fromEntries(l.map(u => [u.id, u]))); SOL.push(Fire.solve(l)); }
  // what each battery is aimed at, at each of those moments: its target, as when the guns are drawn
  const guns = ids.filter(id => UN[id][2] === 2 && UN[id][3]), aim = S.map((row, m) => { const o = {}; for (const g of guns) { const r = SOL[m][g]; if (row[g] && r && r.fire && row[r.tg]) (o[r.tg] ||= []).push(g); } return o; });
  // A round from battery g for the man at x, z of unit id: which gun and which of its shots comes nearest the moment wanted (or, in the standing fight, any shot of the first half minute), and when it reaches him.
  const round = (g, id, m, x, z, want, salt) => { const a = S[m][g], G = UN[g][3], seed = seedOf(g), c = S[m][id], dC = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const near = clamp(Math.floor(a[3] / 4.4) + 1, 2, G), lx = Math.cos(a[2]), lz = -Math.sin(a[2]); // the guns that are drawn close by, in a row on the battery's recorded line
    for (let tr = 0; tr < 6; tr++) { const gi = Math.floor(hash(salt + tr * 7.7) * near) % near, P = 11 + 7 * HT[gi * 3 + seed], h = HT[gi * 3 + seed + 1], gw = gunW(a[3], G, gi), gx = a[0] + lx * gw, gz = a[1] + lz * gw, rng = Math.hypot(x - gx, z - gz) || 1;
      let k = want == null ? Math.ceil((t0 + dur + .4 - rng / FLY) / P + h) + Math.floor(hash(salt * 1.7 + tr * 3.1) * Math.max(1, Math.floor(STANDING / P))) : Math.round((t0 + want - rng / FLY) / P + h);
      const r2 = hash(k * 3.31 + gi * 9.1 + seed), r3 = hash(k * 5.77 + gi * 1.9 + seed), kind = dC < 330 ? 4 : r3 < .42 ? 1 : r3 < .8 ? 2 : 3, tc = (k - h) * P + shotDelay(kind, rng, r2) - t0, key = seed * 1e7 + gi * 1e5 + k;
      if (shots.has(key) || (want == null ? tc < dur + .3 || tc > dur + STANDING : tc <= 0 || tc >= dur)) continue;
      const at_ = [x, z, kind, id]; shots.set(key, at_); return [tc, kind, (x - gx) / rng, (z - gz) / rng, at_]; }
    return null; };
  // One man of a skirmish line for him: the skirmisher nearest him whose shot comes nearest the moment wanted.
  const picket = (E, m, x, z, want, salt) => { const b = S[m][E], cav = UN[E][2] === 1, rf = cav ? .4 : 1, per = Math.min(Math.floor(b[3] / (cav ? 1.5 : .78) / 2) * 2 + 1, cav ? 220 : 700), many = Math.max(4, Math.round(per / 5)), T = RELOAD / rf, sg = SOL[m][E].sg || 1, sn = Math.sin(b[2]), cs = Math.cos(b[2]); let best = null, bs = 1e9;
    for (let c = 0; c < many; c++) { const sph = skPh(c), w = skW(c, many, b[3]), ah = skOut(c) * sg, ex = b[0] + cs * w + sn * ah, ez = b[1] - sn * w + cs * ah, d = Math.hypot(x - ex, z - ez) || 1; if (d > 520) continue;
      const k = want == null ? Math.ceil((t0 + dur + .3) / T + sph) + (hash(salt + c) < .3 ? 1 : 0) : Math.round((t0 + want) / T + sph), tc = (k - sph) * T - t0 + d / 400, sc = want == null ? hash(salt * 1.9 + c * 7.3) + d / 80 : Math.abs(tc - want) + d / 100; if ((want == null ? tc > dur && tc < dur + STANDING + 8 : tc > 0 && tc < dur) && sc < bs) { bs = sc; best = [tc, 0, (x - ex) / d, (z - ez) / d]; } }
    return best; };
  // A volley from the line E for him: a company of it that fires together if there is one, and the moment its fire reaches him.
  const way = E => ({i, legs: pl.tracks[E], dur, lull: bt.b.ph[i].lull}), volley = (E, m, x, z, want, salt) => { const W = way(E), b = S[m][E], cav = UN[E][2] === 1, rf = cav ? .4 : 1, per = Math.min(Math.floor(b[3] / (cav ? 1.5 : .78) / 2) * 2 + 1, cav ? 220 : 700), nC = Math.max(1, Math.ceil(per / 40)), sd = seedOf(E), T = RELOAD / rf; let best = null, bs = 1e9;
    // every company of that line loads and fires on its own count: the one whose fire comes nearest the moment wanted, a company that fires together before one that fires by file or at will
    for (let c = 0; c < nC; c++) { const cm = HT[c * 7 + 13 + sd % 50], hc = HT[c * 7 + 11] + (cm < .3 ? .015 : cm < .6 ? .22 : .25), w = (Math.min(per - 1, c * 40 + 20) / Math.max(1, per - 1) - .5) * b[3], ex = b[0] + Math.cos(b[2]) * w, ez = b[1] - Math.sin(b[2]) * w, d = Math.hypot(x - ex, z - ez) || 1; if (d > 520) continue;
      let n = want == null ? Math.ceil((t0 + dur + .3) / T + hc) + (hash(salt * 2.3 + c) < .3 ? 1 : 0) : Math.round((t0 + want) / T + hc); if (Life.quiet(W, sd, c, n, rf)) { if (want != null || Life.quiet(W, sd, c, ++n, rf)) continue; } const tc = (n - hc) * T - t0 + .12 + d / 400 + hash(salt * 3.1) * (cm < .3 ? .3 : 1.5), score = (want == null ? hash(salt * 1.9 + c * 7.3) * 1.5 + d / 40 : Math.abs(tc - want) + d / 200) + (cm < .3 ? 0 : 1.5);
      if ((want == null ? tc > dur && tc < dur + STANDING + 8 : tc > 0 && tc < dur) && score < bs) { bs = score; best = [tc, 0, (x - ex) / d, (z - ez) / d]; } }
    return best; };
  // everything that is firing on unit id at moment m: [line, 0 the line or 1 its skirmishers or 2 a battery], the nearest first
  const onHim = (id, m) => { const o = []; for (const e of ids) { const r = SOL[m][e]; if (!r || UN[e][0] === UN[id][0]) continue; if (UN[e][2] === 2) { if (UN[e][3] && r.fire && r.tg === id) o.push([e, 2, 1e4]); } else if ((r.fire || r.sk) && r.on.includes(id)) o.push([e, r.fire ? 0 : 1, Fire.near(FL[m][e], FL[m][id])[0]]); } return o.sort((a, b) => a[2] - b[2]); };
  ids.forEach((id, n) => { const U = UN[id]; if (U[2] === 2 && U[3] || !S[0][id]) return; const cum = [0], fe = [], fd = [], gd = [], cav = U[2] === 1; let tot = 0;
    // Under fire: from the nearest line that is firing and has this unit before it (who, foot metres off; only its skirmishers if thin), and from the batteries aimed at it. tx, tz: toward the nearest enemy line, which is where its front is if it is not firing itself.
    for (let m = 0; m <= N; m++) { const a = S[m][id]; let foot = 1e9, gun = 1e9, tx = 0, tz = 0, nd = 1e9, who = null, thin = false; for (const jd of ids) { const V = UN[jd], b = S[m][jd]; if (V[0] === U[0] || !b) continue; const d = Math.hypot(b[0] - a[0], b[1] - a[1]), r = SOL[m][jd]; if (V[2] === 2 && V[3]) { if (r.fire && r.tg === id) gun = Math.min(gun, d); continue; } if (d < nd) { nd = d; tx = b[0] - a[0]; tz = b[1] - a[1]; }
        if ((r.fire || r.sk) && r.on.includes(id)) { const e = Fire.near(FL[m][jd], FL[m][id])[0]; if (e < foot) { foot = e; who = jd; thin = r.sk; } } }
      const mine = SOL[m][id]; a[5] = mine.sg || (tx * Math.sin(a[2]) + tz * Math.cos(a[2]) < 0 ? -1 : 1); fe.push(thin ? null : who); fd.push(foot); gd.push(gun); if (m < N) { tot += (!who ? 0 : thin ? .25 : foot < 160 ? 1 : .55) * (1 + a[4] * .5) + (gun < 1e8 ? .12 : 0); cum.push(tot); } }
    const many = Math.min(36, Math.round(tot / N * S[0][id][3] * .09)), F = new Float32Array(many * REC), E = S[N][id], endHot = E[4] < .3 && (fd[N] < 1e8 || aim[N][id]), nMove = endHot ? Math.round(many * .45) : many; if (!many) return; out[id] = F; list.push({id, side: U[0], cav, F});
    const write = (q, tc, x, z, t, r, sg, ang, ev, mate) => { const o = q * REC, hv = hash(q * 6.1 + n * 2.3 + i * 1.7), hk = hash(q * 9.7 + n * 3.1 + i), cause = ev ? ev[1] : 5, rx = -sg * Math.sin(ang), rz = -sg * Math.cos(ang); let v, kind;
      if (cav) { v = hv < .4 ? 40 : 41; kind = hk < .35 ? 2 : 0; } else { v = cause === 1 ? (hv < .45 ? 27 : hv < .75 ? 20 : 21) : cause === 2 || cause === 3 ? (hv < .55 ? 27 : hv < .8 ? 24 : 25) : cause === 4 ? [20, 21, 24, 25][hv * 4 | 0] : [20, 21, 22, 23, 24, 25, 26][hv * 7 | 0];
        kind = hk < .1 ? 1 : hk < .25 ? 4 : hk < .4 ? 2 : hk < .5 ? 3 : 0; if ((kind === 1 || kind === 4) && cause >= 1 && cause <= 3 || kind === 2 && !ONBACK[v - 20] || kind === 3 && (ONBACK[v - 20] || v === 24)) kind = 0; }
      F.set([tc, x, z, t, r, kind, rx, rz, ev ? ev[2] : -rx, ev ? ev[3] : -rz, cause, v, (H(x + 1.5, z) - H(x - 1.5, z)) / 3, (H(x, z + 1.5) - H(x, z - 1.5)) / 3, hash(q * 3.77 + n * 5.3 + i * 1.1), 0], o); return mate; };
    let q = 0; while (q < many) { const h5 = hash(q * 4.3 + n * 1.9 + i * 2.7), salt = q * 2.71 + n * 13.7 + i * 5.9, moving = q < nMove; let m, fr, A, B;
      if (moving) { const c = hash(n * 31.7 + q * 1.37 + i * 7.1) * tot; m = 0; while (m < N - 1 && cum[m + 1] < c) m++; fr = clamp((c - cum[m]) / (cum[m + 1] - cum[m] || 1), 0, 1); A = S[m][id]; B = S[m + 1][id] || A; } else { m = N; fr = 0; A = B = E; }
      const gap = cav ? 1.5 : .78; let ang, len, sg, t = .035 + .93 * hash(n * 17.3 + q * 5.11 + i), r = hash(n + q * 2.9 + i * 3.3) < .5 ? 0 : 1;
      const at = (t, r, jit) => { ang = A[2] + short(B[2] - A[2]) * fr; len = A[3] + (B[3] - A[3]) * fr; sg = A[5]; const w = (t - .5) * len, bk = r * (cav ? 3.4 : 1.25) + jit * .6; clear(A[0] + (B[0] - A[0]) * fr + Math.cos(ang) * w - sg * Math.sin(ang) * bk, A[1] + (B[1] - A[1]) * fr - Math.sin(ang) * w - sg * Math.cos(ang) * bk); return [QX, QZ]; };
      const flagMan = !moving && q === nMove && !cav && many - nMove > 1; if (flagMan) { t = .5 + .9 / Math.max(1, E[3]); r = 0; }
      let [x, z] = at(t, r, flagMan ? -1.2 : hash(q + n)), tc = moving ? (m + fr) / N * dur : dur + .5 + STANDING * hash(salt) ** 1.6, ev = null; const bl = aim[m][id], near = fe[m];
      if (bl && (!near || h5 < .35)) ev = round(bl[Math.floor(hash(salt * 1.3) * bl.length) % bl.length], id, m, x, z, moving ? tc : null, salt); if (!ev && near) ev = volley(fe[m], m, x, z, moving ? tc : null, salt);
      // Nothing seen could have hit him just then: whatever else is firing on his unit, at that moment or the nearest one before or after it; and if nothing at all does, he falls in the standing fight instead.
      if (!ev) { const ms = moving ? Array.from({length: N}, (_, a) => a).sort((a, b) => Math.abs(a - m) - Math.abs(b - m)) : [N]; if (moving && endHot) ms.push(N);
        for (const m2 of ms) { const end = m2 === N; for (const [e, how] of onHim(id, m2)) { const w = end ? null : (m2 + .5) / N * dur; ev = how === 2 ? round(e, id, m2, x, z, w, salt) : how ? picket(e, m2, x, z, w, salt) : volley(e, m2, x, z, w, salt); if (ev) break; } if (ev) { if (end && moving) { m = N; fr = 0; A = B = E; } break; } } }
      if (ev) { tc = ev[0]; if (tc < dur) { m = Math.min(N - 1, Math.floor(tc / dur * N)); fr = tc / dur * N - m; A = S[m][id]; B = S[m + 1][id] || A; } [x, z] = at(t, r, flagMan ? -1.2 : hash(q + n)); if (ev[4]) { ev[4][0] = x; ev[4][1] = z; } }
      // the first to fall in the standing fight of a line of foot carries the colours: they go down with him and the next man takes them up
      if (flagMan) { write(q, tc, x, z, t, 2, sg, ang, ev); F[q * REC + 15] = 1; bearer[id] = tc; q++; continue; }
      write(q, tc, x, z, t, r, sg, ang, ev); q++;
      // one round takes more than one man: a solid shot the file behind or in front, a shell or canister the men on either side
      if (ev && ev[1] >= 1) { const more = ev[1] === 1 ? (h5 < .6 ? 1 : 0) : Math.floor(hash(salt * 4.1) * 3); for (let c = 0; c < more && q < many; c++) { const t2 = clamp(t + (ev[1] === 1 ? 0 : (c ? -1 : 1) * (1 + Math.floor(hash(salt + c) * (ev[1] === 4 ? 4 : 2))) * gap / Math.max(gap, len)), 0, 1), r2 = ev[1] === 1 ? 1 - r : hash(salt * 5.3 + c) < .5 ? 0 : 1, [x2, z2] = at(t2, r2, hash(q + n));
        write(q, tc + .04 + .07 * c, x2, z2, t2, r2, sg, ang, ev[1] === 1 ? ev : [tc, ev[1], (x2 - x) || ev[2], (z2 - z) || ev[3]]); if (ev[1] !== 1) { const o = q * REC, l = Math.hypot(F[o + 8], F[o + 9]) || 1; F[o + 8] /= l; F[o + 9] /= l; } q++; } } } });
  Object.defineProperties(out, {_shots: {value: shots}, _list: {value: list}, _bearer: {value: bearer}, _dur: {value: dur}, _terr: {value: !!terr}, _fg: {value: Fire.gen}});
  return out;
}
// The fallen in slow motion: the same men as in fallen() (the same number of each unit, the same manner, near the same hour), each now struck by a shot that is really fired at that second of life.
// They are taken in groups: the men one volley hits fall together, side by side opposite the company that fired; the men by one round where it strikes. The moments people are taken to (Life.events) come first,
// so that the volley one is shown has its effect. A man falls exactly where he is standing or walking at that second.
function fallenLife(bt, pl, i) {
  if (pl._fallL && (pl._fallL._terr || !terr) && pl._fallL._fg === Fire.gen) return pl._fallL; const base = fallen(bt, pl, i), M = window.Moves, UN = bt.b.units, S = Life.scan(bt.b, i), life = pl.life, dur = base._dur, out = pl._fallL = {}, shots = new Map(), list = [], bearer = {}, evs = Life.events(bt.b, i), ids = Object.keys(bt.b.at[i]), N = S.m.length;
  let tied = 0, all = 0; const near = new Map(), sol = t => { const k = Math.round(t * 2); let r = near.get(k); if (!r) near.set(k, r = Life.moment(bt.b, i, Math.min(life, k / 2))); return r; };
  // who fires on unit id at look m: [who, 0 line, 1 skirmishers, 2 battery]
  const on = (q, id) => { const o = []; for (const e of ids) { const r = q.sol[e]; if (!r || UN[e][0] === UN[id][0]) continue; if (UN[e][2] === 2) { if (UN[e][3] && r.fire && r.tg === id) o.push([e, 2]); } else if ((r.fire || r.sk) && r.on.includes(id)) o.push([e, r.fire ? 0 : 1]); } return o; };
  const line = p => { const a = p[2] * RAD; return {x: X(p[1]), z: Z(p[0]), ax: Math.cos(a), az: -Math.sin(a), len: p[3]}; };
  // Where the man of file f, rank r of unit id stands at t: the sum that troops() does for a figure of life size.
  const spot = (id, q, t, f, r, per) => { const cav = UN[id][2] === 1, st = q.st[id], g = line(st.p), going = !!st.moving, j = f + r * 977, h1 = HT[j], gap = cav ? 1.5 : .78, seed = seedOf(id), pitch = g.len / Math.max(1, per - 1), w = (f - (per - 1) / 2) * pitch + (h1 - .5) * gap * .3, back = r * (cav ? 3.4 : 1.25) + (HT[j + 5] - .5) * .35; let fx = -g.az, fz = g.ax, dir = going ? st.hx * fx + st.hz * fz : 0;
    if (Math.abs(dir) < .35) { let d = 5000; for (const e of ids) if (UN[e][0] !== UN[id][0] && q.st[e]) { const o = line(q.st[e].p), dx = o.x - g.x, dz = o.z - g.z, l = Math.hypot(dx, dz); if (l < d) { d = l; dir = dx * fx + dz * fz; } } } if (!going && q.sol[id].sg) dir = q.sol[id].sg; const sg = dir < 0 ? -1 : 1, bs = going ? sg * Life.front(bt.b, i, id, t / life) : 1; fx *= sg; fz *= sg;
    const T = Life.T0(i, t), be = going ? Math.min(st.bs, st.be) : 1e9, mv = going ? clamp(be / 12, 0, 1) : 0, cw = going ? 1 - clamp(be / 25, 0, 1) : 1, lag = mv * (.45 * Math.sin(T * (.5 + h1 * .7) + h1 * 40) + .5 * Math.sin(f * .13 - T * .9 + seed) + (HT[j + 19] < .07 ? 5 * Math.max(0, Math.sin(T * .23 + HT[j + 3] * 6.283)) ** 2 : 0)) + (st.bd ? M.behind(st, lateOf(j, cav, st.leg)) : 0);
    let px = g.x + g.ax * w - fx * back * bs, pz = g.z + g.az * w - fz * back * bs; const sp = st.form > 0 && st.spine, rt = st.rout || 0;
    if (rt > 0) { // one of a broken crowd: he falls where he has got to in it
      const mine = clamp(rt * 1.7 - HT[j + 13] * .7, 0, 1), fl = runs(st, pl.tracks[id], true), deep = (30 + g.len * .2) * (.5 + .5 * fl), side = (HT[j + 17] - .5) * g.len * .45, behind = HT[j + 21] * HT[j + 23] * deep * 2 - deep * .3 + (HT[j + 5] - .5) * 6 + 7 * fl * Math.sin(T * (.25 + h1 * .3) + HT[j + 3] * 6.283); px += (g.x - st.hz * side - st.hx * behind - px) * mine; pz += (g.z + st.hx * side - st.hz * behind - pz) * mine;
      if (sp) { const u = HT[j + 17] * 9.99, c = u | 0, e = u - c, A = sp[c], B = sp[c + 1], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, off = (HT[j + 21] - .5) * 7; px += (A[0] + (B[0] - A[0]) * e - (B[1] - A[1]) / d * off - px) * st.form; pz += (A[1] + (B[1] - A[1]) * e + (B[0] - A[0]) / d * off - pz) * st.form; } }
    else if (sp) { const tl = f / Math.max(1, per - 1), tc = ((f >> 1) + .5) / Math.ceil(per / 2), u = (tl + (tc - tl) * st.form) * 10, c = Math.min(9, u | 0), e = u - c, A = sp[c], B = sp[c + 1], dx = B[0] - A[0], dz = B[1] - A[1], d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d, sn = -tz * -g.az + tx * g.ax < 0 ? -1 : 1, off = -sg * bs * sn * back * (1 - st.form) + (((f & 1) * 2 + r - 1.5) * (cav ? 1.5 : .8) + (HT[j + 5] - .5) * .3) * st.form, al = (h1 - .5) * gap * .3 - lag * .6 * (st.head ? 1 : -1); px = A[0] + dx * e + tx * al - tz * off; pz = A[1] + dz * e + tz * al + tx * off; }
    else { px -= (going || st.bd ? st.hx : 0) * lag; pz -= (going || st.bd ? st.hz : 0) * lag; if (going && st.chg && !cav) { const lead = sm01(0, .6, Math.min(st.tm, st.tr)) * mv * (5 * HT[j + 15] * HT[j + 33] + 1.6 * Math.sin(f * .37 + seed) - r * .8); px += fx * lead; pz += fz * lead; } }
    // a line that holds a wall (hold), as in troops()
    let hg = 0; if (terr && !cav && UN[id][2] !== 2 && st.form < .3 && !(rt > .3)) { let tf = 0, fd = 5000; for (const e of ids) if (UN[e][0] !== UN[id][0] && q.st[e]) { const o = line(q.st[e].p), dx = o.x - g.x, dz = o.z - g.z, l = Math.hypot(dx, dz); if (l < fd) { fd = l; tf = dx * -g.az + dz * g.ax; } }
      const s_ = tf ? Math.sign(tf) : sg, hd = going ? (st.be < st.bs ? st.be : -st.bs) : 0, hq = going ? (1 - clamp((Math.abs(hd) - 3) / 22, 0, 1)) * (1 - clamp(st.form / .3, 0, 1)) * (1 - clamp(rt / .3, 0, 1)) : 1, nx = -g.az * s_, nz = g.ax * s_; const hL = going && st.leg, hpx = hL ? X((hd > 0 ? hL.B : hL.A)[1]) : g.x, hpz = hL ? Z((hd > 0 ? hL.B : hL.A)[0]) : g.z; if (hq > 0 && holder(bt.b, i, id, hpx, hpz) && hold(hpx, hpz, g.ax, g.az, g.len, nx, nz)) { const d = heldAt(w, 1) * hq; hg = HD.g * hq; if (hg > 0) { const e = ((fx * nx + fz * nz) * bs < 0 ? back * 2 : 0) + (r ? 0 : (HT[j + 5] - .5) * .35) * hg; px += nx * d + fx * bs * e; pz += nz * d + fz * bs * e; } } }
    if (terr && st.form < .3) { const was = gapBy, w2 = pondsBy; gapBy = true; pondsBy = terr.ponds; shade(g.x, g.z, g.ax, g.az, fx * bs, fz * bs, g.len, 1); meet(px, pz, j, r, going ? st.hx : 0, going ? st.hz : 0, mv, cw, !cav && !(going && st.chg) && hg < .5, fx * bs, fz * bs, g.ax, g.az, 1); gapBy = was; pondsBy = w2; PT.n = 0; px = QX; pz = QZ; } return [px, pz, -fx, -fz]; };
  for (const E0 of base._list) { const {id, side, cav, F: F0} = E0, n = ids.indexOf(id), many = F0.length / REC, F = new Float32Array(F0.length), gone = new Set(); out[id] = F; list.push({id, side, cav, F}); if (!S.m[0].st[id]) { F.set(F0); continue; }
    const hot = S.m.map(q => on(q, id)), hotEnd = on(S.end, id), rec = Array.from({length: many}, (_, q) => ({q, T: F0[q * REC] < dur ? F0[q * REC] / dur * life : life + F0[q * REC] - dur, flag: F0[q * REC + 15]})).sort((a, b) => a.T - b.T); let left = rec.slice();
    // one shot and the men it takes. who: [unit, kind of fire]; want: the moment looked for, within lo and hi
    const strike = (men, who, want, lo, hi, set) => { const [e, how] = who, sd = seedOf(e), sal = men[0].q * 2.71 + n * 13.7 + i * 5.9, mid = sol(want), pe = mid.st[e]?.p, pt = mid.st[id]?.p; if (!pe || !pt) return false; const le = line(pe), lt = line(pt); let t0 = null, sx, sz, kind = 0, key = null, r2 = 0;
      if (how === 2) { const G = UN[e][3], dC = Math.hypot(lt.x - le.x, lt.z - le.z), dx = (lt.x - le.x) / dC, dz = (lt.z - le.z) / dC, row = clamp(Math.floor(le.len / 4.4) + 1, 2, G); let b = null;
        for (let g = 0; g < row; g++) for (const [t, k] of Life.rounds(i, sd, g, Math.max(0, lo - 6), hi)) { const kk = sd * 1e7 + g * 1e5 + k, sc = Math.abs(t - want); if (!shots.has(kk) && (!b || sc < b.sc)) b = {t, k, g, kk, sc}; } if (!b) return false; const w = gunW(le.len, G, b.g); t0 = b.t; key = b.kk; sx = le.x + le.ax * w; sz = le.z + le.az * w; r2 = hash(b.k * 3.31 + b.g * 9.1 + sd); const r3 = hash(b.k * 5.77 + b.g * 1.9 + sd); kind = dC < 330 ? 4 : r3 < .42 ? 1 : r3 < .8 ? 2 : 3; }
      else { const W = {i, legs: pl.tracks[e], dur: life, lull: bt.b.ph[i].lull, slow: true}, c2 = UN[e][2] === 1, rf = c2 ? .4 : 1, per = Life.files(le.len, c2), st = mid.st[e]; let b = null; const T = Life.RELOAD / rf;
        if (how === 1) { const m = Math.max(4, Math.round(per / 5)), sg = mid.sol[e].sg || 1; for (let c = 0; c < m; c++) { const sph = skPh(c), w = skW(c, m, le.len), ah = skOut(c) * sg, x = le.x + le.ax * w - le.az * ah, z = le.z + le.az * w + le.ax * ah, d = Math.hypot(x - lt.x, z - lt.z), k = Math.round(Life.T0(i, want) / T + sph), t = (k - sph) * T - Life.T0(i, 0), sc = Math.abs(t - want) + d / 30; if (t >= lo && t <= hi && (!b || sc < b.sc)) b = {t, x, z, sc}; } }
        else { const nC = Math.max(1, Math.ceil(per / 40)); for (let c = 0; c < nC; c++) { const w = (Math.min(per - 1, c * 40 + 20) / Math.max(1, per - 1) - .5) * le.len, x = le.x + le.ax * w, z = le.z + le.az * w, u = clamp((x - lt.x) * lt.ax + (z - lt.z) * lt.az, -lt.len / 2, lt.len / 2), d = Math.hypot(lt.x + lt.ax * u - x, lt.z + lt.az * u - z);
            const ts = st.hold && st.ts < 1e8 ? [0, 1, 2].map(k => want - st.ts + Life.WORD + k * T).filter(t => t < want + st.tn) : Life.volleys(i, sd, c, rf, lo, hi, hi > life ? n => Life.quiet(W, sd, c, n, rf) : null); for (const t of ts) { if (t < lo || t > hi) continue; const sc = Math.abs(t - want) + d / 12 + (st.hold || Life.manner(sd, c) < .3 ? 0 : 6) + hash(sal + c) * 6; if (!b || sc < b.sc) b = {t, x, z, sc}; } } }
        if (!b) return false; t0 = b.t; sx = b.x; sz = b.z; }
      if (t0 < life && !on(sol(t0), id).some(q => q[0] === e && q[1] === how)) return false; // is it truly firing on him at that second?
      // opposite the muzzles, on the line as it stands when the fire reaches it
      const per = Life.files(lt.len, cav), dd = Math.hypot(lt.x - sx, lt.z - sz), when = t0 + (how === 2 ? shotDelay(kind, dd, r2, true) : .15 + dd / 400), at = sol(when), la = line(at.st[id].p), u = clamp(((sx - la.x) * la.ax + (sz - la.z) * la.az) / Math.max(1, la.len) + .5, .04, .96) + (hash(sal * 1.9) - .5) * (how === 2 ? .5 : Math.min(.5, 30 / la.len)); let f0 = Math.round(clamp(u, .03, .97) * (per - 1)), done = [];
      if (men[0].flag) f0 = (per - 1 >> 1) + 1;
      men.forEach((m, a) => { let r = men[0].flag && !a ? 0 : kind === 1 ? a & 1 : hash(sal + a * 3.1) < .55 ? 0 : 1, f = f0 + (kind === 1 ? a >> 1 : (a & 1 ? 1 : -1) * Math.ceil(a / 2) * (1 + Math.floor(hash(sal * 3.3 + a) * 2.4))), g = 0; f = clamp(f, 0, per - 1); while (gone.has(f + r * per) && g++ < per) f = (f + 1) % per; gone.add(f + r * per);
        const tm = when + (kind ? .04 + .07 * a : hash(sal * 7.7 + a) * (how ? .1 : .45)), [x, z, rx, rz] = spot(id, sol(tm), tm, f, r, per), o = m.q * REC, l = Math.hypot(x - sx, z - sz) || 1; F.set(F0.subarray(o, o + REC), o); F[o] = tm; F[o + 1] = x; F[o + 2] = z; F[o + 3] = f / Math.max(1, per - 1); F[o + 4] = m.flag ? 2 : r; F[o + 6] = rx; F[o + 7] = rz; F[o + 8] = (x - sx) / l; F[o + 9] = (z - sz) / l; F[o + 10] = kind;
        F[o + 12] = (H(x + 1.5, z) - H(x - 1.5, z)) / 3; F[o + 13] = (H(x, z + 1.5) - H(x, z - 1.5)) / 3; let v = F[o + 11]; const hv = hash(m.q * 6.1 + n * 2.3 + i * 1.7); if (!cav) { v = kind === 1 ? (hv < .45 ? 27 : hv < .75 ? 20 : 21) : kind === 2 || kind === 3 ? (hv < .55 ? 27 : hv < .8 ? 24 : 25) : kind === 4 ? [20, 21, 24, 25][hv * 4 | 0] : F0[o + 10] === 0 || F0[o + 10] === 5 ? v : [20, 21, 22, 23, 24, 25, 26][hv * 7 | 0]; const kd = F[o + 5]; if ((kd === 1 || kd === 4) && kind >= 1 && kind <= 3 || kd === 2 && !ONBACK[v - 20] || kd === 3 && (ONBACK[v - 20] || v === 24)) F[o + 5] = 0; F[o + 11] = v; }
        if (m.flag) bearer[id] = tm; done.push([x, z]); tied++; });
      if (key != null) shots.set(key, [done[0][0], done[0][1], kind, id]); return true; };
    const take = (k, T) => { left.sort((a, b) => Math.abs(a.T - T) - Math.abs(b.T - T)); return left.filter(m => m.T < life && !m.flag).slice(0, k); }, drop_ = men => { left = left.filter(m => !men.includes(m)); };
    for (const e of evs) if (e.tg === id && e.kind !== 'march') { const men = take(2 + Math.floor(hash(e.t + n) * 3), e.t); if (men.length && strike(men, [e.id, UN[e.id][2] === 2 ? 2 : 0], e.t, e.t - 1.5, e.t + (UN[e.id][2] === 2 ? 20 : 1.5))) drop_(men); }
    left.sort((a, b) => a.T - b.T);
    while (left.length) { const m0 = left[0], stand = m0.T >= life, sal = m0.q * 4.3 + n * 1.9 + i * 2.7, men = left.filter(m => m.T >= life === stand && (!m0.flag || m === m0)).slice(0, m0.flag ? 1 : 1 + Math.floor(hash(sal) * 3.2)); let ok = false;
      if (!stand) { const c = clamp(Math.floor(m0.T / S.dt), 0, N - 1), ms = Array.from({length: N}, (_, a) => a).filter(a => hot[a].length).sort((a, b) => Math.abs(a - c) - Math.abs(b - c)); let tries = 0; for (const a of ms) { if (tries++ > 14 || ok) break; const h = hot[a].slice().sort((p, q) => (p[1] === 2 ? hash(sal * 1.3) < .3 ? -1 : 1 : p[1]) - (q[1] === 2 ? hash(sal * 1.3) < .3 ? -1 : 1 : q[1])); for (const w of h) if (strike(men, w, S.m[a].t, Math.max(1, S.m[a].t - Math.min(60, S.dt / 2)), S.m[a].t + Math.min(60, S.dt / 2))) { ok = true; break; } } }
      if (!ok && hotEnd.length) { const w = life + (stand ? m0.T - life : 2 + 30 * hash(sal)); for (const h of hotEnd) if (strike(men, h, w, life + .3, life + STANDING + 6)) { ok = true; break; } }
      if (!ok) for (const m of men) { const o = m.q * REC; F.set(F0.subarray(o, o + REC), o); F[o] = m.T; F[o + 10] = 5; const q = sol(Math.min(m.T, life)), per = Life.files(q.st[id].p[3], cav), f = Math.round(F[o + 3] * (per - 1)), [x, z] = spot(id, q, m.T, f, Math.min(1, F[o + 4]), per); F[o + 1] = x; F[o + 2] = z; if (m.flag) bearer[id] = m.T; }
      drop_(men); }
    // By then the files had closed up on the gaps left by those who fell before him: he falls where that had brought him.
    if (!cav) for (let q = 0; q < F.length; q += REC) { const t = F[q], r = F[q + 4]; if (r > 1 || F[q + 10] > 4) continue; const g = sol(Math.min(t, life)), st = g.st[id]; if (!st || (st.rout || 0) >= .2 || st.form >= .3) continue; const L_ = line(st.p), per = Life.files(L_.len, cav), mid = per - 1 >> 1, f = Math.round(F[q + 3] * (per - 1)); let cl = 0; for (let p = 0; p < F.length; p += REC) { if (F[p + 4] !== r || F[p] >= t) continue; const e = Math.round(F[p + 3] * (per - 1)); if (e > mid && e < f) cl += shutBy(t - F[p], f - e); else if (e < mid && e > f) cl -= shutBy(t - F[p], e - f); }
      if (!cl) continue; const w = -cl * L_.len / Math.max(1, per - 1), hx = F[q + 1], hz = F[q + 2]; clear(hx + L_.ax * w, hz + L_.az * w); F[q + 1] = QX; F[q + 2] = QZ; for (const v of shots.values()) if (v[3] === id && Math.fround(v[0]) === hx && Math.fround(v[1]) === hz) { v[0] = QX; v[1] = QZ; } }
    all += many; }
  Object.defineProperties(out, {_shots: {value: shots}, _list: {value: list}, _bearer: {value: bearer}, _dur: {value: life}, _terr: {value: !!terr}, _fg: {value: Fire.gen}, _tied: {value: [tied, all]}}); return out;
}
// How far one full stride (two steps) carries a figure of life size at each gait, in slow motion: 56 inches at common and quick time, 66 at the double-quick; a horse's walk, trot and gallop.
// The clips of the same length are in look-models.js (marchL and the others): the foot that is down goes back under the body just as fast as the body goes forward.
const cycle = (cav, pose) => cav ? (pose === 4 || pose === 10 ? 4.2 : pose === 16 ? 2.5 : 1.448) : pose === 4 || pose === 10 ? 1.68 : 1.42, FEET = {D: new Float32Array(11), vx: new Float32Array(11), vz: new Float32Array(11)}; let teamTrot = true;
// Smoke, flashes, thrown earth and shot are all points, placed afresh each frame from how long ago each thing happened on the battle clock: nothing is kept from frame to frame.
const PUFFS = 4200, pg = new T.BufferGeometry(), PP = new Float32Array(PUFFS * 3), PA = new Float32Array(PUFFS * 3), PS = new Float32Array(PUFFS); pg.setAttribute('position', new T.BufferAttribute(PP, 3)); pg.setAttribute('a', new T.BufferAttribute(PA, 3)); let pn = 0;
const dot = (x, y, z, size, alpha, tint, own = -1) => { if (pn >= PUFFS || alpha <= .004) return; PS[pn] = own; const o = pn++ * 3; PP[o] = x; PP[o + 1] = y; PP[o + 2] = z; PA[o] = size; PA[o + 1] = alpha; PA[o + 2] = tint; };
// A cloud of powder smoke t seconds old that lives l seconds: a flash at first if hot, then it rolls out, rises and thins.
const cloud = (x, y, z, s, t, l, vx, vz, thin, hot) => { if (t < 0 || t > l) return; const k = t / l, r = 1 - Math.exp(-t * 2.5), h = hot && t < .11; const W = acts.wind, d = near2(x, y, z); dot(x + W[0] * t * s * .8 + vx * r, y + t * s * (l > 8 ? .22 : .55), z + W[1] * t * s * .8 + vz * r, s * (h ? (thin ? .9 : 2.6) : thin ? .9 + 3.4 * Math.sqrt(k) : 3.5 + 9 * k), h ? 2 : (thin ? .55 : .8) * Math.min(1, k * 14) * (1 - k) * d, 0, hash(Math.round(x * 5) * .37 + Math.round(z * 5) * .91)); };
// Smoke right in front of the lens is let through, so that a volley beside the camera does not blot out everything.
const near2 = (x, y, z) => clamp((Math.hypot(x - cam.position.x, y - cam.position.y, z - cam.position.z) - 1.5) / 6, .15, 1);
// Earth thrown up where something strikes: a few brown points that jump and fall back.
const spurt = (x, y, z, s, t, big, dx = 0, dz = 0) => acts.earth(x, z, s, t, big, Math.round(x * 3) + Math.round(z * 7) * .37, dx, dz);
const HITS = new Float32Array(96 * 5), MINE = new Int8Array(12), GONE = new Uint8Array(1500), GC = new Float32Array(1500), CL = new Float32Array(1500), CV = new Int8Array(1500), tip = new T.Quaternion(), skq = new T.Quaternion(), XV = new T.Vector3(1, 0, 0); let hits = 0, nh = 0, shells = 0, owed = 0, lastShot = -1e9, fresh = 0, tbLast = 0, idle0 = -1, idleKey = null;
const hit = (x, z, t, n, kind) => { if (hits < 96 && t >= 0 && t < 13.5) { const o = hits++ * 5; HITS[o] = x; HITS[o + 1] = z; HITS[o + 2] = t; HITS[o + 3] = n; HITS[o + 4] = kind; } };
// Each gun fires on its own beat of the battle clock. Returns the seconds since its last shot and sets SHOTN to that shot’s number.
let SHOTN = 0, BEATP = 11, TNOW = 0, idleFix = null; const beat = (u, i, tb) => { const P = BEATP = LX ? Life.GUN0 + Life.GUN1 * HT[i * 3 + u.seed] : 11 + 7 * HT[i * 3 + u.seed], v = (tb + HT[i * 3 + u.seed + 1] * P) / P; SHOTN = Math.floor(v); return (v - SHOTN) * P; };
// What a battery’s fire does at the other end. Under about 350 yards canister: a fan of dust kicked up in front of the guns. Farther off solid shot or shell.
// Solid shot is seen all the way: a dark ball with a short streak behind it, rising a little and coming down to graze the ground short of the line (earth and dust thrown up), skipping through the line at the height of a man, and on in three shorter bounds, each with its own dust, until it rolls out.
// Shell comes over with a thread of fuse smoke and bursts above the line (a flash, a ball of smoke that drifts, fragments driving down and forward into the ground) or on the ground (a flash, a fountain of earth, dark smoke that hangs, a ring of dust).
// The 12-pounder’s shot left at about 440 m a second and slowed quickly; 380 is used for the flight to the first graze, then 210, 130 and 80 for the bounds. Where each round lands along the enemy’s line is drawn by lot, except a round that fells a man (see fallen): that one comes down where he stands. No record says where single rounds fell.
const BND = [0, 1.25, 1.0, .5];
// In slow motion the ball is drawn by how far it is from the camera itself: some three points across far off, a hand's breadth close by, with a short unbroken streak behind it.
// way(g): the place at g of the time; T: seconds of the flight; R: its length in metres.
function streak(way, f, T, R, S, fuse) {
  const h = way(f), q = Math.hypot(h[0] - cam.position.x, h[1] - cam.position.y, h[2] - cam.position.z) * 2 * Math.tan(cam.fov * RAD / 2) / Hh, z = Math.max(.17 * S, 3.2 * q), gap = z * .55 / (R / T) / T; dot(h[0], h[1], h[2], z, .95, 2);
  for (let c = 1; c < 16; c++) { const g = f - c * gap; if (g < 0) break; const a = way(g); fuse ? dot(a[0], a[1], a[2], z * (.8 + c * .09), .3 * (1 - c / 16), 0) : dot(a[0], a[1], a[2], z * (1 - c * .04), .5 * (1 - c / 16), 2); }
}
// In slow motion a round belongs to the moment it was fired: at whom the guns were laid then, and where that line stood when it came down. It does not follow the line about afterwards, nor vanish if the guns cease.
function fire(o, n, tb, bound, byId) {
  const u = units[o.id], la = o.p[2] * RAD; let e = o.tg, d = o.td, S = 1, cx = 0, cz = 0, ea = 0; const lay_ = () => { S = clamp(units[e.id]?.s || u.s || 1, 1, 30); cx = (e.x - o.x) / d; cz = (e.z - o.z) / d; ea = e.p[2] * RAD; }; if (!LX) lay_();
  for (let i = 0; i < o.guns; i++) { const since = beat(u, i, tb), k = SHOTN, r1 = hash(k * 7.13 + i * 3.7 + u.seed), r2 = hash(k * 3.31 + i * 9.1 + u.seed), r3 = hash(k * 5.77 + i * 1.9 + u.seed);
    if (LX) { const bd = bound && bound.get(u.seed * 1e7 + i * 1e5 + k), q = acts.past(BT, TNOW - since), r = q.sol[o.id], id = bd ? bd[3] : r && r.fire ? r.tg : null, now = id && byId[id]; if (!now || !q.st[id]) continue; const p0 = q.st[id].p, d0 = Math.hypot(X(p0[1]) - o.x, Z(p0[0]) - o.z), p1 = acts.past(BT, TNOW - since + tof(d0, true)).st[id]?.p || p0; e = {id, x: X(p1[1]), z: Z(p1[0]), p: p1}; d = Math.hypot(e.x - o.x, e.z - o.z) || 1; n = now.n; lay_(); }
    const w = (r1 - .5) * e.p[3] * .9, over = (r2 - .5) * 50 * (.5 + d / 1500), gw = gunW(o.p[3], o.guns, i), gx = o.x + Math.cos(la) * gw, gz = o.z - Math.sin(la) * gw; let tx = e.x + Math.cos(ea) * w + cx * over, tz = e.z - Math.sin(ea) * w + cz * over;
    const b = bound && bound.get(u.seed * 1e7 + i * 1e5 + k), own = b && b[3] === e.id; if (own) { tx = b[0]; tz = b[1]; }
    const rng = Math.hypot(tx - gx, tz - gz) || 1, dx = (tx - gx) / rng, dz = (tz - gz) / rng, wpx = Math.hypot(tx - cam.position.x, tz - cam.position.z, cam.position.y - Y(tx, tz)) * 2 * Math.tan(cam.fov * RAD / 2) / Hh, ball = Math.max(S * .42, 4.5 * wpx), gapT = Math.max(.012, 5 * wpx / FLY); // a ball is drawn at least some pixels across, with a streak behind it long enough to see which way it goes
    if (d < 330) { if (since < 13) { if (since < 2.6) for (let q = 0; q < 16; q++) { const far = 18 + (q + hash(k + q * 1.3 + i)) * 17, off = (hash(k * 2.1 + q * 7.7 + i) - .5) * .34, a = since - far / 300, c = Math.cos(off), sn = Math.sin(off), px = gx + (dx * c - dz * sn) * far, pz = gz + (dz * c + dx * sn) * far; if (a > 0 && a < 1.1 && far < rng + 40) { dot(px, Y(px, pz) + S * (.3 + a * 1.5), pz, S * (1.1 + 2.8 * a), .6 * (1 - a / 1.1), 1); if (a < .2 && !(q & 3)) dot(px, Y(px, pz) + S * .3, pz, S * .5, .5, 2); } } hit(tx, tz, since - rng / 300, n, 0); } continue; }
    const tf = tof(rng, LX), ty = Y(tx, tz), part = (g, T_, R) => LX ? Life.flown(g * T_) / R : g; // part: how much of the way is behind it when g of the time is
    if (r3 < .42) { // solid shot
      const g1 = 18 + 22 * r2, T1 = tof(rng - g1, LX), t = since - T1; if (t > 7) continue; const far = [-g1, 35 + 25 * r1, 80 + 25 * r1, 105 + 25 * r1], at = [0, (g1 + far[1]) / 210, 0, 0]; at[2] = at[1] + 45 / 130; at[3] = at[2] + 25 / 80;
      for (let m = 0; m < 4; m++) { const x1 = tx + dx * far[m], z1 = tz + dz * far[m], x0 = m ? tx + dx * far[m - 1] : gx, z0 = m ? tz + dz * far[m - 1] : gz, a0 = m ? at[m - 1] : -T1, a1 = at[m], f = (t - a0) / (a1 - a0);
        if (LX) { if (f > 0 && f <= 1) streak(gt => { const g = m ? gt : part(gt, T1, rng - g1), px = x0 + (x1 - x0) * g, pz = z0 + (z1 - z0) * g; return [px, Y(px, pz) + S * .35 + (m ? BND[m] * S : rng * .012) * 4 * g * (1 - g) + (m ? 0 : S * .8 * (1 - g)), pz]; }, f, a1 - a0, Math.hypot(x1 - x0, z1 - z0) || 1, S, false); }
        else if (f > 0 && f <= 1) for (let c = 0; c < 7; c++) { const gt = f - c * gapT / (a1 - a0); if (gt < 0) break; const g = m ? gt : part(gt, T1, rng - g1), px = x0 + (x1 - x0) * g, pz = z0 + (z1 - z0) * g; dot(px, Y(px, pz) + S * .35 + (m ? BND[m] * S : rng * .012) * 4 * g * (1 - g) + (m ? 0 : S * .8 * (1 - g)), pz, ball * (1 - c * .1), c ? .62 - c * .09 : .95, 2); }
        const ta = t - a1; if (ta > 0) { spurt(x1, 0, z1, S, ta, (LX ? 1.2 : 1) * (1 - m * .2), dx, dz); if (ta < 3.2) dot(x1 + dx * S * 2.5 * (1 - Math.exp(-ta * 2)) + ta * S * .3, Y(x1, z1) + S * (.5 + ta * .5), z1 + dz * S * 2.5 * (1 - Math.exp(-ta * 2)), S * (1.6 + 2.4 * ta) * (1 - m * .15), .5 * Math.min(1, ta * 10) * (1 - ta / 3.2), 4); } }
      const tr = t - at[3]; if (tr > 0 && tr < 1.2) { const g = tr / 1.2, far2 = far[3] + 14 * (1 - (1 - g) * (1 - g)), px = tx + dx * far2, pz = tz + dz * far2; dot(px, Y(px, pz) + S * .12, pz, LX ? Math.min(ball, .3 * S) : ball, .95, 2); }
      hit(tx, tz, t - g1 / 210, n, 1); continue; }
    const t = since - tf, air = r3 < .8, hb = air ? S * (own ? 3.2 + 2.5 * r2 : 5 + 6 * r2) : S * .7, by = ty + hb; if (t > 13) continue;
    if (t < 0 && LX) { streak(gt => { const g = part(gt, tf, rng), px = gx + (tx - gx) * g, pz = gz + (tz - gz) * g; return [px, Y(px, pz) * (1 - g) + ty * g + S * 1.1 * (1 - g) + hb * g + rng * .02 * 4 * g * (1 - g), pz]; }, 1 + t / tf, tf, rng, S, true); continue; }
    if (t < 0) { for (let c = 0; c < 6; c++) { const gt = 1 + t / tf - c * gapT * 1.3 / tf; if (gt < 0) break; const g = part(gt, tf, rng), px = gx + (tx - gx) * g, pz = gz + (tz - gz) * g, py = Y(px, pz) * (1 - g) + ty * g + S * 1.1 * (1 - g) + hb * g + rng * .02 * 4 * g * (1 - g); c ? dot(px, py, pz, ball * (.9 + c * .5), .34 - c * .05, 0) : dot(px, py, pz, ball * .8, .95, 2); } continue; }
    if (t < (S > 3 ? .3 : .12)) dot(tx, by, tz, S * (air ? 4.5 : 5.5) * (S > 3 ? 1.5 : 1), 2, 0);
    if (t < 5.5) { shells++; const r = 1 - Math.exp(-t * 2.2), W = acts.wind; dot(tx + t * S * W[0] * .7, by + t * S * .45 + (air ? 0 : r * S * 1.5), tz + t * S * W[1] * .7, S * (3 + 5.5 * r + t * .5), .72 * (S > 3 ? 1.3 : 1) * Math.min(1, t * 12) * (1 - t / 5.5) ** .7, air ? 0 : 3); }
    if (air) { // the fragments: dark specks driving forward and down from the burst, and a spurt of dust where each comes to the ground
      for (let q = 0; q < 7; q++) { const a = (hash(k * 1.9 + q * 3.3 + i) - .5) * 1.5, c = Math.cos(a), sn = Math.sin(a), reach = hb * (.5 + 1.6 * hash(k + q * 5.1)), px1 = tx + (dx * c - dz * sn) * reach, pz1 = tz + (dz * c + dx * sn) * reach, tg = .16 + .2 * hash(k * 2.7 + q), f = t / tg;
        if (f < 1) dot(tx + (px1 - tx) * f, by + (Y(px1, pz1) - by) * f * f, tz + (pz1 - tz) * f, Math.max(S * .22, 2 * wpx), .9, 2); else if (t - tg < .9) { const ta = t - tg; dot(px1, Y(px1, pz1) + S * (.3 + ta * 1.1), pz1, S * (.8 + 1.8 * ta), .6 * (1 - ta / .9), 1); } } }
    else { spurt(tx, ty, tz, S, t, 1.7); spurt(tx + dz * S, ty, tz - dx * S, S, t, 2.1); if (t > 1) dot(tx + t * S * .25, ty + S * (.8 + t * .22), tz, S * (2.2 + .35 * t), .34 * Math.min(1, t - 1) * (1 - t / 13), 3); // what is left smoulders for a while
      if (t < 1.4) { const R = S * 7.5 * (1 - Math.exp(-t * 3.2)); for (let q = 0; q < 9; q++) { const a = (q + r1) / 9 * 6.283, px = tx + Math.cos(a) * R, pz = tz + Math.sin(a) * R; dot(px, Y(px, pz) + S * (.35 + t * .7), pz, S * (1.5 + 2.2 * t), .75 * (1 - t / 1.4), 1); } } }
    hit(tx, tz, t, n, air ? 2 : 3); if (t < fresh) heard('boom', tx, tz);
  }
}
// The fallen and the wounded, drawn from the lists above: those of this step by how long ago each one was hit, those of every earlier step where they came to rest. Nothing is remembered from frame to frame.
// A man who is killed goes down in one of nine ways and lies as the ground slopes. Of the wounded one sits up after a while, one drags himself a few yards, one limps to the rear by himself and one is helped there by a comrade, who then goes back to the line; they sit down some hundred yards behind it.
// A trooper’s horse goes down with him, or he is shot from the saddle and the horse bolts.
// From far off, where one figure stands for many, fewer are drawn, enlarged like the standing ones.
const slopeQ = new T.Quaternion(), bq = new T.Quaternion(), nrm = new T.Vector3(); let laid = 0;
function bodies(bt, tnow, T0) {
  const M = window.Moves; laid = 0; let late = 0; /* the lists of earlier steps for slow motion are worked out one a frame */ if (!bt.plan || !M?.ready) return; const cx = cam.position.x, cy = cam.position.y, cz = cam.position.z, kf = (mode === 'ground' ? .0075 : .0062) * cam.fov / (mode === 'ground' ? 58 : 45);
  const lists = []; for (let j = bt.i; j >= 0; j--) { let D = null; try { const pj = j === bt.i ? bt.plan : M.plan(bt.b, j); D = LX && (j === bt.i || pj._fallL || !late++) ? fallenLife(bt, pj, j) : fallen(bt, pj, j); } catch (e) { continue; } const old = bt.i - j; if (old < 2 || j > 0) lists.push([j, D]);
    for (const E of D._list) { const F = E.F, side = E.side, horse = side + 'c';
      for (let q = 0, c = 0; q < F.length; q += REC, c++) { const age = old ? 1e4 : tnow - F[q]; if (age < 0) continue; let px = F[q + 1], pz = F[q + 2]; const dx = px - cx, dz = pz - cz, d2 = dx * dx + dz * dz; if (old > 1 && d2 > 1.2e6) continue;
        const gy = Y(px, pz), s0 = Math.hypot(dx, dz, cy - gy) * kf, s = clamp(s0 < 1.6 ? s0 : s0 < 7.44 ? 1.6 + (s0 - 1.6) * .6 : Math.min(s0, 5.1 + (s0 - 7.44) * 1.141), 1, 42), wide = Math.pow(2, Math.round(Math.log2(s) - .25)); if (wide > 2 && c % (wide / 2) || old && s > 5 && c % 4 || old > 1 && s > 12) continue;
        if (LX && look && acts.taken(E).has(q)) { if (s > 1.5 && age > 60 || acts.bearers(side, F, q, age, s * (.94 + F[q + 14] * .12), s < 1.6 && acts.bare(bt, j, D, E.id, q))) continue; }
        if (look && s < 1.6 && !E.cav && (old || age > .15) && acts.bare(bt, j, D, E.id, q)) { EX.on = true; EX.bare = true; } else if (EX.on) plain();
        const kind = F[q + 5], v = F[q + 11], seed = F[q + 14], tall = s * (.94 + seed * .12), rx = F[q + 6], rz = F[q + 7], off = s > 2.5 && !old ? Math.min(s, 14) * 1.1 * (.4 + (c % 5) * .3) : 0; px += rx * off; pz += rz * off; laid++;
        const face = Math.atan2(rx, rz) + (seed - .5) * (v === 27 ? 0 : 1.6), lie = yaw => { nrm.set(-F[q + 12] * ve, 1, -F[q + 13] * ve).normalize(); return bq.setFromAxisAngle(UPV, yaw).premultiply(slopeQ.setFromUnitVectors(UPV, nrm)); };
        if (E.cav) { // the horse, then the man
          const right = [Math.cos(face), -Math.sin(face)];
          if (v === 40) place1(horse, px, Y(px, pz), pz, lie(face), tall, 8, Math.min(1, age / 1.4), seed, 1);
          else if (age < 15 && !calm) { const a = Math.atan2(rx, rz) + (seed - .5) * 1.8, hx = Math.sin(a), hz = Math.cos(a), far = 2 + 9.5 * age - 6 * (1 - Math.exp(-age)), wx = px + hx * far, wz = pz + hz * far; let f = far / 4.2 + seed; f -= Math.floor(f); place1(horse, wx, Y(wx, wz), wz, bq.setFromAxisAngle(UPV, Math.atan2(-hx, -hz)), tall, 7, f, seed, 1); }
          const mx = px + right[0] * .9 * s, mz = pz + right[1] * .9 * s, sat = kind === 2 ? age - 6 - 6 * seed : -1;
          if (sat > 1.6) place1(side, mx, Y(mx, mz), mz, lie(face + 1.2), tall, 30, T0 * .13 + seed, seed, 1); else if (sat > 0) place1(side, mx, Y(mx, mz), mz, lie(face + 1.2), tall, 29, sat / 1.6, seed, 8); else place1(side, mx, Y(mx, mz), mz, lie(face + 1.2), tall, 28, Math.min(1, age / FALLT[8]), seed, 1);
          continue; }
        if (kind === 1 || kind === 4) { // the walking wounded: hit, he doubles over, then goes to the rear, and sits down there
          if (old > 1) continue; const R = 85 + 60 * seed, sp = kind === 1 ? 1.1 : .85, far = Math.max(0, age - 1.2) * sp;
          if (age < 1.2) { place1(side, px, gy, pz, bq.setFromAxisAngle(UPV, face), tall, 13, 0, seed, Math.min(1, age * 5)); continue; }
          if (far < R && !calm) { clear(px + rx * far, pz + rz * far); const wx = QX, wz = QZ, yw = Math.atan2(-rx, -rz); bq.setFromAxisAngle(UPV, yw); let f = far / ((LX ? .95 : 1.0) * s) + seed; f -= Math.floor(f); place1(side, wx, Y(wx, wz), wz, bq, tall, 14, f, seed, 1); if (LX) { f = far / (cycle(0, 1) * s) + seed; f -= Math.floor(f); } plain(); if (kind === 1) { const hx = wx - rz * .55 * s, hz = wz + rx * .55 * s; place1(side, hx, Y(hx, hz), hz, bq, s, 8, f, HT[(c * 13 + 7) % 2300], 1); } continue; }
          clear(px + rx * R, pz + rz * R); const wx = QX, wz = QZ; place1(side, wx, Y(wx, wz), wz, bq.setFromAxisAngle(UPV, Math.atan2(rx, rz) + (seed - .5) * 3), tall, 30, T0 * .13 + seed, seed, 1);
          if (kind === 1 && !calm) { const back = R - (age - 1.2 - R / sp) * 1.4; if (back > 2 && back < R) { const hx = px + rx * back - rz * 1.5 * s, hz = pz + rz * back + rx * 1.5 * s; let f = (R - back) / ((LX ? cycle(0, 1) : 1.065) * s) + seed; f -= Math.floor(f); place1(side, hx, Y(hx, hz), hz, bq.setFromAxisAngle(UPV, Math.atan2(rx, rz)), s, 1, f, HT[(c * 13 + 7) % 2300], 1); } }
          continue; }
        const yaw = v === 27 ? Math.atan2(-F[q + 8], -F[q + 9]) : face, k = Math.min(1, age / FALLT[v - 20]), t2 = age - FALLT[v - 20] - 4 - 6 * seed;
        if (kind === 2 && t2 > 0) { t2 > 1.6 ? place1(side, px, gy, pz, lie(yaw), tall, 30, T0 * .13 + seed, seed, 1) : place1(side, px, gy, pz, lie(yaw), tall, 29, t2 / 1.6, seed, v - 20); continue; }
        if (kind === 3 && t2 > -3) { const far = Math.min(13, (t2 + 3) * .32), turn = sm01(0, 5, far), yw = yaw + short(Math.atan2(-rx, -rz) - yaw) * turn, hx = -Math.sin(yw), hz = -Math.cos(yw), wx = px + rx * far * turn + hx * far * (1 - turn) * .3, wz = pz + rz * far * turn + hz * far * (1 - turn) * .3; let f = far / (.8 * s); f -= Math.floor(f);
          far < 13 && !calm ? place1(side, wx, Y(wx, wz), wz, lie(yw), tall, 31, f, seed, 1) : place1(side, wx, Y(wx, wz), wz, lie(yw), tall, 22, 1, seed, 1); continue; }
        place1(side, px, gy, pz, lie(yaw), tall, v, k, seed, 1); } } }
  plain(); return lists;
}
// The men's own doings, the breeze, the smoke that lingers and the things that lie about are worked out in acts.js.
let wetG = false, listNow = null; const TRK = {steady: false, pace: 0, hx: 0, hz: 0};
const acts = window.Acts({T, HT, hash, RAD, clamp, mix, sm01, short: a => short(a), Y, H, X, Z, dot, place1, EX, plain, cam, REC, UPV, clear: (x, z) => { clear(x, z); return [QX, QZ]; }, units, HITS, MINE, get nh() { return nh; }, get RL() { return RL; }, get LX() { return LX; }, get look() { return look; }, get terr() { return terr; }, get wet() { return wetG; }, get steady() { return TRK.steady; }, get pace() { return TRK.pace; }, get hx() { return TRK.hx; }, get hz() { return TRK.hz; }, v: new T.Vector3(), dur: 0, st: id => ctx.bt()?.st?.[id],
  // where a round that does not burst in the air strikes the ground: the same sums as in fire()
  shotAt(id, sd, G, p, ep, i, k, lx, bound) { const ox = X(p[1]), oz = Z(p[0]), ex = X(ep[1]), ez = Z(ep[0]), d = Math.hypot(ex - ox, ez - oz), ea = ep[2] * RAD, r1 = hash(k * 7.13 + i * 3.7 + sd), r2 = hash(k * 3.31 + i * 9.1 + sd), r3 = hash(k * 5.77 + i * 1.9 + sd); if (d < 330 || r3 >= .42 && r3 < .8) return null;
    const cx = (ex - ox) / d, cz = (ez - oz) / d, w = (r1 - .5) * ep[3] * .9, over = (r2 - .5) * 50 * (.5 + d / 1500), gw = gunW(p[3], G, i), gx = ox + Math.cos(p[2] * RAD) * gw, gz = oz - Math.sin(p[2] * RAD) * gw; let tx = ex + Math.cos(ea) * w + cx * over, tz = ez - Math.sin(ea) * w + cz * over; const b = bound && bound.get(sd * 1e7 + i * 1e5 + k); if (b) { tx = b[0]; tz = b[1]; }
    const rng = Math.hypot(tx - gx, tz - gz) || 1, dx = (tx - gx) / rng, dz = (tz - gz) / rng; if (r3 >= .8) return {dx, dz, at: [[tx, tz, tof(rng, lx)]]}; const g1 = 18 + 22 * r2, T1 = tof(rng - g1, lx), far = [-g1, 35 + 25 * r1, 80 + 25 * r1, 105 + 25 * r1], t1 = (g1 + far[1]) / 210, at = [0, t1, t1 + 45 / 130, t1 + 45 / 130 + 25 / 80]; return {dx, dz, at: far.map((f, m) => [tx + dx * f, tz + dz * f, T1 + at[m]])}; }});
let BT = null, lastStep = null; const OFF = new Uint8Array(60); const slopeOf = [-1, 0]; const SKP = [0, 0, 0];
function troops(dt, now) {
  const bt = ctx.bt(), kk = bt ? bt.k ?? 1 : 1; marching = false; pn = 0; if (laid0) terr = worksOn((bt ? bt.e.d : ctx.date()).slice(0, 10)); if (seenBy) seenBy.length = 0; if (seenAll) seenAll.length = 0; hits = 0; shells = 0; for (const k in n) n[k] = 0; cam.getWorldDirection(eye); side3.setFromMatrixColumn(cam.matrixWorld, 0); wideTan = Math.tan(cam.fov * RAD / 2) * cam.aspect * 1.04; fineIn = 60 * clamp((mode === 'ground' ? 58 : 45) / cam.fov, 1, 3);
  // The battle clock, in seconds: it runs with the step, stops when the step is held or paused, runs backward if the step is dragged back, and runs on by the wall clock once the step is over so that a standing fight does not freeze.
  if (bt && kk >= 1) { const key = bt.e.id + bt.i; if (idle0 < 0 || idleKey !== key) { idle0 = now; idleKey = key; } } else idle0 = -1;
  const lx = bt && bt.life || 0, turned = lx !== LX; LX = lx; RL = LX ? Life.RELOAD : RELOAD; GAITN = LX === 20 ? 2 : 1;
  // In slow motion the clock counts life seconds: as many as the step stands for, and after it real seconds.
  const pl_ = bt?.plan, dur = !bt ? 0 : LX ? pl_.life : (pl_?.dur || 6000) / 1000, idle = idleFix ?? (now - idle0) / 1000, tb = calm && !LX || !bt ? 0 : LX ? Life.T0(bt.i, kk < 1 ? kk * dur : dur + idle) : bt.i * 97 + kk * dur + (kk < 1 ? 0 : idle), cont = bt && lastStep && lastStep.b === bt.b && lastStep.i === bt.i - 1 && lastStep.k >= 1 && lastStep.lx === LX && kk < .2, dtc = tb - tbLast, jump = turned || dtc < 0 || dtc > .6 * Math.max(1, LX), T0 = tb; tbLast = tb; fresh = jump ? 0 : dtc; const snap = jump && !cont; /* going on to the next step, the men turn and change their pose from what they were at; they do not start afresh */ if (!bt || !lastStep || lastStep.b !== bt.b || lastStep.i !== bt.i || lastStep.k !== kk || lastStep.lx !== LX) lastStep = bt ? {b: bt.b, i: bt.i, k: kk, lx: LX} : null; if (bt && kk >= 1) lastStep.k = 1; owed = Math.min(6, owed + dt * 30);
  const tnow = !bt ? 0 : kk < 1 ? kk * dur : dur + (calm ? 1e3 : idle); TNOW = tnow; // seconds since the step began on the battle clock: the fallen are counted by it
  for (const id in units) if (!bt || units[id].e !== bt.e || !(id in bt.now) || acted && acted.hides(id)) drop(id);
  if (bt) {
    acts.K.dur = dur; { const w = acts.breeze(bt.e.id), g = gfxNow(), W_ = look?._.LU.lkWind.value; acts.K.gq = g === 'high' ? 0 : g === 'medium' ? 1 : 2; /* grass and clouds lean with the same breeze */ if (W_) W_.set(w[0] / w[2], w[1] / w[2], .55 + .3 * w[2], 0); } wetG = light.rain > .05; BT = bt; if (!calm) wave.value = LX ? tb / LX : tb;
    const list = Object.entries(bt.now).filter(([id]) => !(acted && acted.hides(id))).map(([id, p], n) => ({n, id, p, side: bt.b.units[id][0], cav: bt.b.units[id][2] === 1, guns: bt.b.units[id][2] === 2 && bt.b.units[id][3], x: X(p[1]), z: Z(p[0])}));
    const down = bt.plan && window.Moves?.ready ? (LX ? fallenLife : fallen)(bt, bt.plan, bt.i) : null, MV = window.Moves;
    // Who fires at whom: one rule (fire.js) for the smoke, the flashes, the poses, the rounds and the fallen. A unit with no proper target is silent.
    const sol = Fire.solve(Fire.from(bt.now, bt.st, bt.b.units)), byId = Object.fromEntries(list.map(o => [o.id, o])); for (const o of list) o.r = sol[o.id]; listNow = list;
    // First the guns: what each battery is aimed at, and what its rounds are doing at the other end, so that the men there can be seen to duck. A battery with no target still points at the nearest enemy.
    nearGuns = []; if (dist < 400) for (const o of list) if (o.guns && !(bt.st?.[o.id]?.limber) && Math.hypot(o.x - cam.position.x, o.z - cam.position.z) < 500) { const la = o.p[2] * RAD; for (let i = 0; i < o.guns; i++) { const w = gunW(o.p[3], o.guns, i); nearGuns.push(o.x + Math.cos(la) * w, o.z - Math.sin(la) * w, o.n); } }
    list.forEach(o => { if (!o.guns) return; let gd = 3200, ge = null; for (const e of list) if (e.side !== o.side) { const d = Math.hypot(e.x - o.x, e.z - o.z); if (d < gd) { gd = d; ge = e; } } const t = o.r.fire && byId[o.r.tg]; if (t) { ge = t; gd = Math.hypot(t.x - o.x, t.z - o.z); } o.tg = ge; o.td = gd; const u = units[o.id]; o.hot = !calm && !!t && gd > 1; if (u && (o.hot || LX && !calm && !(bt.st?.[o.id]?.moving))) fire(o, ge && ge.n, tb, down && down._shots, byId); });
    for (const o of list) {
      const {id, p, x, z} = o, a = p[2] * RAD, len = p[3], u = units[id] ||= newUnit(id, o, bt); let ax = Math.cos(a), az = -Math.sin(a);
      // What the movement engine (move.js) says of this unit: whether it is moving and which way, how far it is folded into column along its spine, how broken it is, skirmishers out, guns limbered.
      const st = bt.st?.[id], sp = st?.spine && st.form > 0 ? st.spine : null, form = sp ? st.form : 0, rt = st ? st.rout : 0, going = !!st?.moving, L = going ? st.leg : null, legs = bt.plan?.tracks?.[id];
      // How far it is from a halt, in metres: counted from where the step’s first leg began and to where its last leg ends. The men’s unevenness on the march grows over the first yards and they settle into cover over the last.
      let halt = 1e9; if (L && legs) { if (L === legs[0]) halt = st.s; if (L === legs[legs.length - 1] || legs.slice(legs.indexOf(L) + 1).every(l => !(l.S > .5))) halt = Math.min(halt, L.S - st.s); /* the last leg, or the last it walks: those after it stand where it ends */ } if (LX && going && st.bs != null) halt = Math.min(st.bs, st.be); const mv = going ? clamp(halt / 12, 0, 1) : 0, cw = going ? 1 - clamp(halt / 25, 0, 1) : 1;
      // slow motion: metres since it set off on this bound and till it halts; how far each part of the body has walked (feet), for the legs
      const lv = LX && going && st.bs != null, FT = lv ? MV.feet(st, FEET) : null, out_ = FT && L.W ? Math.max(FT.D[0], FT.D[10]) : 0, vmax = FT && st.wheeling ? Math.max(1e-6, Math.hypot(FT.vx[0], FT.vz[0]), Math.hypot(FT.vx[10], FT.vz[10])) : 0;
      u.moving = going; marching ||= going;
      // A battery stands on its recorded line, as site/fire.js and build/guncheck.js take it (its sight, its arc, the ground its limbers stand on). Only the pieces turn, below.
      // Its front is a sum of the moment and nothing kept from the frame before: the face its target is on when it fires, else the face the nearest enemy is on, however far off.
      let gsg = 0; if (o.guns && !going) { let bd = 1e12; for (const e of list) if (e.side !== o.side && !bt.st?.[e.id]?.lost) { const ex = e.x - x, ez = e.z - z, d = ex * ex + ez * ez; if (d < bd) { bd = d; gsg = ex * -az + ez * ax < 0 ? -1 : 1; } } if (o.r.fire && o.r.sg) gsg = o.r.sg; gsg ||= 1; }
      // Face the way they are marching, or else the closest enemy.
      let fx = -az, fz = ax, dir = going ? st.hx * fx + st.hz * fz : 0; // across the line
      let foe = 5000, foot = 5000, toFoe = 0; for (const e of list) if (e.side !== o.side) { const d = Math.hypot(e.x - x, e.z - z); if (!e.guns && d < foot) foot = d; if (d < foe) { foe = d; toFoe = (e.x - x) * fx + (e.z - z) * fz; } }
      if (Math.abs(dir) < .35 && toFoe) dir = toFoe; if (!going && o.r.sg && !o.guns) dir = o.r.sg; if (gsg) dir = gsg; // a line or a battery that fires fronts its target
      if (dir) u.sgn = Math.sign(dir); fx *= u.sgn; fz *= u.sgn;
      // the men of a line that fires turn toward their target, up to 35 degrees off square (the oblique fire of the drill book); the line itself stays as it is recorded
      // the pieces of a battery that fires are turned on their own ground toward what they fire at, up to 60 degrees off square (site/fire.js lets it fire no farther round); limbers and teams stand behind each piece
      let yaw = Math.atan2(-fx, -fz); if (!going && (o.guns ? o.r.fire && !(st && (st.limber || st.lost)) : o.r.fire || o.r.sk) && !calm) { const lim_ = o.guns ? 1.06 : .61; yaw += clamp(short(Math.atan2(-o.r.ax, -o.r.az) - yaw), -lim_, lim_); } u.yaw ??= yaw; let t = short(yaw - u.yaw); u.yaw += Math.abs(t) < .02 || calm || snap ? t : t * Math.min(1, dt * 5); if (Math.abs(t) > .02) marching = true;
      const cx = cam.position.x - x, cz = cam.position.z - z, along = clamp(cx * ax + cz * az, -len / 2, len / 2), dist = Math.hypot(cx - ax * along, cz - az * along, cam.position.y - Y(x, z));
      // The figures grow with distance so that they can still be seen, but slowly between about 250 m and 1,200 m, where more of the men are drawn instead, each smaller.
      const s0 = dist * (mode === 'ground' ? .0075 : .0062) * cam.fov / (mode === 'ground' ? 58 : 45), s = clamp(s0 < 1.6 ? s0 : s0 < 7.44 ? 1.6 + (s0 - 1.6) * .6 : Math.min(s0, 5.1 + (s0 - 7.44) * 1.141), 1, 42), wideBy = Math.pow(2, Math.round(Math.log2(s) - .25)), gap = (o.guns ? 4.4 : o.cav ? 1.5 : .78) * wideBy, k = o.side + (o.guns ? 'g' : o.cav ? 'c' : ''), mesh = TROOPS[k], cap = mesh.instanceMatrix.count, per = o.guns ? clamp(Math.floor(len / gap) + 1, 2, o.guns) : Math.min(Math.floor((len / gap) / 2) * 2 + 1, o.cav ? 220 : 700);
      const pitch = Math.max(len, o.guns ? gap * (per - 1) : 0) / Math.max(1, per - 1); q4.setFromAxisAngle(UPV, u.yaw);
      // What they are doing. On the march: at the quick step with the musket on the shoulder; at the double-quick with it at the trail when the hours given for the move make it faster than about four miles an hour, when coming up within half a mile of the enemy, or when rallying; at the charge with the bayonet levelled in the last few hundred yards. A change of pose eases out of the old one and into the new.
      let fast = false, real = 0; if (L && bt.plan.clock && L.S > 50) { const hrs = (L.u1 - L.u0) * (bt.plan.clock[1] - bt.plan.clock[0]); real = hrs > 0 ? L.S / (hrs * 3600) : 0; fast = real > 1.7; }
      if (lv) { real = st.sp > .05 ? (st.be + st.bs) / (st.tm + st.tr) : 1; fast = real > 1.7; }
      const toward = toFoe * u.sgn > 0, closing = going && (lv ? st.chg || fast && toward && foot < 350 && !o.cav : toward && foot < (o.cav ? 1000 : 350)) && form < .3, quick = going && !o.cav && !o.guns && form < .3 && (fast || !lv && (toward && foot < 800 || L?.mode === 'rally')), ordered = form < .5 && rt < .5;
      const want = !ordered ? (going && !calm && rt < .5 ? 1 : 0) : calm ? (o.r.fire && !o.guns ? 2 : 0) : going ? (closing ? 4 : o.cav ? (real > (lv ? 4.8 : 5.5) || !lv && L?.mode === 'rally' ? 10 : real > (lv ? 2.7 : 1.9) || !real && L && L.S > 300 ? 16 : 1) : quick ? 10 : 1) : o.r.fire && !o.guns ? 2 : 0; // cavalry: at the walk, the trot (16) or the gallop (10) by the pace the hours give, and at the charge with sabres out
      // In column each stretch of the spine has its own heading, so the men follow the bends of the road.
      if (sp) { const wq = clamp((form - .25) * 2, 0, 1), hd = st.head ? 1 : -1, f0x = -az, f0z = ax; for (let c = 0; c < 10; c++) { const dx = sp[c + 1][0] - sp[c][0], dz = sp[c + 1][1] - sp[c][1], d = Math.hypot(dx, dz) || 1, tx = dx / d, tz = dz / d; SEG[c * 3] = tx; SEG[c * 3 + 1] = tz; SEG[c * 3 + 2] = -tz * f0x + tx * f0z < 0 ? -1 : 1; SEGY[c] = u.yaw + short(Math.atan2(-tx * hd, -tz * hd) - u.yaw) * wq; SEGQ[c].setFromAxisAngle(UPV, SEGY[c]); } }
      const fleeing = rt > 0 && going && !calm, fy = rt > 0 ? Math.atan2(-st.hx, -st.hz) : 0, fl = rt > 0 && st && !calm ? runs(st, legs, lv) : 0, bs = going ? u.sgn * Life.front(bt.b, bt.i, id, tnow / dur) : 1, deep = rt > 0 ? (30 + len * .2) * (.5 + .5 * fl) * clamp(s / 3, 1, 3.5) : 0;
      if (snap || calm) { u.pose = want; u.how = 1; } else { if (want !== u.pose && (u.how -= dt * 3) <= 0) { u.pose = want; u.how = 0; } if (want === u.pose) u.how = Math.min(1, u.how + dt * 2.5); u.how = Math.max(0, u.how); }
      if (LX && st && st.ts != null) { u.pose = want; u.how = going ? sm01(0, .6, Math.min(st.tm, st.tr)) : sm01(0, .6, st.ts); } // in slow motion the change of pose goes by the clock alone
      const L_ = st && st.bd ? (st.bd.c1 - st.bd.c0) / (st.bd.t1 - st.bd.t0) : 0; // the pace of the bound just ended
      const rate = o.cav ? (u.pose === 4 || u.pose === 10 ? 1.9 : u.pose === 16 ? 1.6 : .95) : u.pose === 4 ? 1.35 : u.pose === 10 ? 1.2 : .95, cyc = (LX ? cycle(o.cav, u.pose) * GAITN : o.cav ? (u.pose === 4 || u.pose === 10 ? 4.2 : u.pose === 16 ? 1.62 : .97) : u.pose === 4 ? 2.48 : u.pose === 10 ? 1.72 : 1.065) * s;
      // The step is counted from the ground the unit has covered on this leg, not from the clock: the legs stop when it stops and quicken when it quickens. cyc is how far one full stride of that gait carries a figure of this size.
      // The battle is played hundreds of times faster than life, so the ground goes by faster than any stride could cover it: the stride is then stretched (never past 1.6 times the gait’s own beat), and only at slow playing speeds or on short moves do the feet match the ground exactly.
      let step = T0 * rate; u.stride = 0; if (going && L && L.S > 1) { const v = L.S / Math.max(.05, (L.u1 - L.u0) * dur); u.stride = Math.max(cyc, v / (rate * 1.6)); u.cyc = cyc; u.gone = st.s; step = st.s / u.stride; if (lv) { u.stride = cyc; u.gone = out_ || FT.D[5]; step = u.gone / cyc; } }
      // foeLine: the line is firing. skFire: only its skirmishers are. mx, mz: the way the muskets point.
      const foeLine = u.pose === 2 && (u.how > .9 || LX && st?.ts != null) && !calm && o.r.fire, skFire = !calm && o.r.sk && rt < .5, word = LX && !going && st?.hold && st.ts < 1e8 ? st.ts - Life.WORD : null, rf = o.cav ? .4 : 1, mx = -Math.sin(u.yaw), mz = -Math.cos(u.yaw);
      // Close by, each man is himself: he meets the ground (meet), keeps his own pace and falls a little behind and catches up, and the unit’s fallen leave gaps in the ranks.
      const fine = !!terr && s < 5.1, hx = going ? st.hx : 0, hz = going ? st.hz : 0, cover = !o.cav && !going || cw > 0 && !o.cav, quota = Math.min(1, (s < 1.5 ? 260 : 100) / per), F = down?.[id]; nh = 0; for (let h = 0; h < hits && nh < 12; h++) if (HITS[h * 5 + 3] === o.n) MINE[nh++] = h;
      // Does it hold a wall, a fence or a bank (hold)? Asked of the place where it halts: within 25 m of a halt the men are already on their way to their places there, or still leaving them (hw).
      // hnx, hnz: toward the nearest enemy. The colours stand between the ranks then, not before the front rank.
      let HOn = false, hnx = 0, hnz = 0, hw = 0, hflip = 0, hcol = 0; if (!o.guns && !o.cav && form < .3 && !(rt > .3) && terr) { const sg_ = toFoe ? Math.sign(toFoe) : u.sgn || 1; hnx = -az * sg_; hnz = ax * sg_;
        // on the move: the halt it is coming to or has just left, whichever is the marked one, and how near that is (all of it within 3 m, none of it 25 m off)
        let hd = 0, hq = 1, hpx = x, hpz = z; if (going && L) { const e = LX && st.bs != null ? st.be : L.S - st.s, b0 = LX && st.bs != null ? st.bs : st.s; const Bx = X(L.B[1]), Bz = Z(L.B[0]), Ax = X(L.A[1]), Az = Z(L.A[0]); hd = e; hpx = Bx; hpz = Bz; if (e > b0 || e > 25 || !holder(bt.b, bt.i, id, Bx, Bz)) { hd = -b0; hpx = Ax; hpz = Az; if (b0 > 25 || e <= b0 && !holder(bt.b, bt.i, id, Ax, Az)) hd = 1e9; } hq = (1 - clamp((Math.abs(hd) - 3) / 22, 0, 1)) * (1 - clamp(form / .3, 0, 1)) * (1 - clamp((rt || 0) / .3, 0, 1)); }
        const hx_ = hpx, hz_ = hpz, key = terr === u.ht && Math.abs(hx_ - u.hx) + Math.abs(hz_ - u.hz) + Math.abs(len - u.hl) < .02 && Math.abs(ax * sg_ - u.ha) + Math.abs(az * sg_ - u.hb) < 2e-4; /* worked out afresh only when the line has moved */
        if (!(hq > 0) || !holder(bt.b, bt.i, id, hx_, hz_)) HOn = false; else if (key) { HOn = u.hon; if (HOn) { HD.n = u.hn; HD.h = u.hn - 1; HV.set(u.hV); HG.set(u.hG); HK.set(u.hK); } } else { HOn = u.hon = hold(hx_, hz_, ax, az, len, hnx, hnz); u.ht = terr; u.hx = hx_; u.hz = hz_; u.hl = len; u.ha = ax * sg_; u.hb = az * sg_; if (HOn) { u.hn = HD.n; u.hV = HV.slice(0, HD.n); u.hG = HG.slice(0, HD.n); u.hK = HK.slice(0, HD.n); } }
        if (HOn) { hw = hq; hflip = (fx * hnx + fz * hnz) * bs < 0 ? 2 : 0; heldAt(0, s); hcol = HD.g * hw; } }
      const hs0 = HOn ? heldAt(0, s) * hw : 0, hsx = hnx * hs0 - fx * 1.35 * s * hcol, hsz = hnz * hs0 - fz * 1.35 * s * hcol;
      about(x, z, len, o.n); if (fine && form < .3 && !o.guns) shade(x, z, ax, az, fx * bs, fz * bs, len, s); else { PT.n = 0; PT.near = false; } const shut_ = !o.guns && o.r.open ? o.r : null, wallBy = PT.near; let gaps = false; const shut = rt < .2 && form < .3; /* a broken crowd and a column do not close up */ if (F && F.length && wideBy === 1 && !o.guns && (shut || LX)) { GONE.fill(0, 0, per * 2); GC.fill(0, 0, per * 2); for (let q = 0; q < F.length; q += REC) if (F[q] <= tnow && F[q + 4] < 2) { const g = Math.round(F[q + 3] * (per - 1)) + F[q + 4] * per; GONE[g] = 1; GC[g] = tnow - F[q]; gaps = true; }
        // the files close up toward the colours: some seconds after a man falls his place is taken and the line is that much shorter at its ends
if (gaps) { CL.fill(0, 0, per * 2); CV.fill(0, 0, per * 2); if (shut) { const mid = (per - 1) >> 1; for (let r = 0; r < 2; r++) for (let g = 0; g < per; g++) { if (!GONE[g + r * per]) continue; const age = GC[g + r * per]; for (let i = g < mid ? g - 1 : g + 1; i >= 0 && i < per && g !== mid; i += g < mid ? -1 : 1) { const m = shutBy(age, Math.abs(i - g)); if (!m) break; CL[i + r * per] += g < mid ? -m : m; if (m < 1) CV[i + r * per] = g < mid ? -1 : 1; } } } } }
      // What each company's volley leaves behind: a bank that rolls out before the line, thins and goes off down the breeze, and outlasts the firing.
      if (!o.guns && !calm) acts.bank(bt, Object.assign(o, {dist}), u, tnow, T0, s, o.cav, u.seed);
      if (foeLine && s > 1.5 && !o.guns) { const nb = clamp(Math.round(len / (5 * s)), 3, 18); for (let b = 0; b < nb; b++) { const h = HT[b * 3 + u.seed], P = 7 + 6 * HT[b * 3 + u.seed + 1], v = T0 / P + h, t = (v - Math.floor(v)) * P, w = ((b + hash(Math.floor(v) * 3.7 + b + u.seed)) / nb - .5) * len; if (t < .22 && (!shut_ || Fire.opens(shut_, w / len + .5)) && (LX || tnow - t > Life.halted(legs, dur, tnow) + Life.opens(u.seed, b)) && hash(Math.floor(v) * 1.9 + b * 5.3 + u.seed) >= Life.thin(tnow - dur, bt.b.ph[bt.i].lull, !!LX)) { const f = s * 2.5, hv = HOn ? heldAt(w, s) * hw : 0, bx = x + ax * w + mx * f + hnx * hv, bz = z + az * w + mz * f + hnz * hv; dot(bx, Y(bx, bz) + s * 1.5, bz, s * 2.2, 2, 0); } } }
      // A line that has just fired on the word may cease at once, its target gone: the smoke of that volley still hangs and drifts. (Asked once for each halt: did it fire?)
      let after = false; if (word > 0 && word < 15 && !foeLine && !calm) { const pl = bt.plan, key = id + st.leg.u0; pl._word ||= {}; after = pl._word[key] ??= !!Life.moment(bt.b, bt.i, tnow - word).sol[id]?.fire; }
      // A line that fired and then went on leaves the smoke of its muskets standing where it was.
      let left = null; if (lv && st.tm < 14 && !o.guns && !calm && s < 1.5 && form < .3) { const q = acts.past(bt, tnow - st.tm - 1), qs = q.st[id]; if (q.sol[id]?.fire && qs && qs.ts != null) left = {hold: qs.hold ? qs.ts + 1 + st.tm - Life.WORD : -1, x: q.sol[id].ax, z: q.sol[id].az}; }
      const near_ = !!look && s < 1.6 && LX && !calm && !o.guns, CLS = near_ ? acts.clashes(bt).filter(c => (c.a === id || c.b === id) && tnow > c.t0 && tnow < c.t1 + 150) : null;
      const fuss = !!look && fine && !calm && !o.guns; if (fuss) { TRK.steady = lv && !(st.wade > 0); TRK.pace = lv ? st.sp : 0; TRK.hx = hx; TRK.hz = hz; o.p = p; acts.incoming(o, list, T0); acts.unit(o, u, shut && wideBy === 1 ? F : null, per, tnow, going, s, T0, foeLine || acts.IN.length > 0, fx, fz); acts.shorts(o, u, fx, fz, ax, az, s); }
      // The files that fell out of the ends of this line in earlier steps.
      let miss = null; if (!o.guns && wideBy === 1 && bt.i) { miss = short_(bt, id); const m_ = Math.floor(.033 * (per - 1)); for (let q = 0; q < 4; q++) miss[q] = Math.min(miss[q], m_); }
      // Which companies hold their fire just now: those that have only just come up, and as the fight dies down more and more of the others.
      const nC = Math.min(20, Math.ceil(per / 40)), way = {i: bt.i, legs, dur, lull: bt.b.ph[bt.i].lull, slow: !!LX}; if (foeLine && !o.guns && word == null) for (let c = 0; c < nC; c++) { const nb = Math.floor(T0 / RL * rf + HT[c * 7 + 11]); for (let k = 0; k < 3; k++) OFF[c * 3 + k] = Life.quiet(way, u.seed, c, nb + k, rf) ? 1 : 0; }
      // In reserve, out of the enemy’s reach and with nothing ordered for the moment, some of the men sit down where they stand.
      let ease_ = 0; if (!going && !o.guns && !o.cav && !rt && u.pose === 0 && foe > 650 && !o.r.sk && fine && s < 2.6 && !calm) { const nx = bt.i + 1 < bt.b.ph.length ? MV.plan(bt.b, bt.i + 1).tracks[id]?.[0].u0 : null, on_ = legs?.find(l => l.u0 * dur > tnow); ease_ = nx != null && nx < .25 ? 0 : Math.min(tnow - Life.halted(legs, dur, tnow), on_ ? on_.u0 * dur - tnow : 1e9); }
      let sx = 0, sz = 0, sn = 0; // where the men really are: a column or a broken crowd may be far from the unit's own point
      if (o.guns) { o.walk = LX ? {D: FT ? FT.D[5] : 0, sp: lv ? real : 0} : null; battery(o, u, {x, z, ax, az, fx, fz, s, per, pitch, k, T0, sp, lim: st ? st.limber : going, st, foe: (nx, nz) => o.tg ? (o.tg.x - x) * nx + (o.tg.z - z) * nz : 1}); } else
      for (let r = 0; r < 2; r++) for (let i = 0; i < per; i++) {
        if (gaps && GONE[i + r * per] || miss && (i < miss[r * 2] || i >= per - miss[r * 2 + 1])) continue;
        const j = i + r * 977, h1 = HT[j], w = (i - (per - 1) / 2 - (gaps ? CL[i + r * per] : 0)) * pitch + (h1 - .5) * gap * .3, back = r * (o.cav ? 3.4 : 1.25) * s + (HT[j + 5] - .5) * s * .35, tall = s * (.94 + HT[j + 9] * .12), g = HT[j + 3];
        // his own unevenness on the march: a slow sway of his own, a ripple that runs along the rank, and now and then a man who drops some yards behind and closes up again
        const lag0 = mv > 0 ? mv * s * (.45 * Math.sin(T0 * (.5 + h1 * .7) + h1 * 40) + .5 * Math.sin(i * .13 * wideBy - T0 * .9 + u.seed) + (HT[j + 19] < .07 ? 5 * Math.max(0, Math.sin(T0 * .23 + g * 6.283)) ** 2 : 0)) : 0;
        const behind_ = LX && dist < 420 && st && st.bd && !(rt > 0) ? MV.behind(st, lateOf(j, o.cav, st.leg)) * s : 0, lag = lag0 + behind_; let px = x + ax * w - fx * back * bs, pz = z + az * w - fz * back * bs, pose = u.pose, ph = 0, walked = 0, body = per > 1 ? i / (per - 1) * 10 : 5, q = q4, how = u.how, lift = 0, yw = u.yaw, own = false, idle = false;
        if (rt > 0) { // broken: each man leaves the line in his own time and goes back in a loose crowd, stragglers trailing
          const mine = clamp(rt * 1.7 - HT[j + 13] * .7, 0, 1), side = (HT[j + 17] - .5) * len * .45, behind = HT[j + 21] * HT[j + 23] * deep * 2 - deep * .3 + (HT[j + 5] - .5) * 6 * s + 7 * fl * s * Math.sin(T0 * (.25 + h1 * .3) + g * 6.283);
          const cx = x - st.hz * side - st.hx * behind, cz = z + st.hx * side - st.hz * behind; px += (cx - px) * mine; pz += (cz - pz) * mine; yw = fy;
          if (sp) { const t = HT[j + 17] * 9.99, c = t | 0, e = t - c, A = sp[c], B = sp[c + 1], off = (HT[j + 21] - .5) * (5 + 2 * s); px += (A[0] + (B[0] - A[0]) * e - SEG[c * 3 + 1] * off - px) * form; pz += (A[1] + (B[1] - A[1]) * e + SEG[c * 3] * off - pz) * form; if (form > .3) yw = SEGY[c]; } // on a road the crowd strings out along it
          if (mine > .15) { yw += (HT[j + 7] - .5) * mix(2.6, .7, fl); own = true; how = 1; if (fleeing && fl > .02) { pose = o.cav ? fl > .5 ? 10 : 1 : fl < .15 + .4 * h1 ? 1 : g < .4 ? 32 : g < .8 ? 10 : 1; /* of the men who run, two in five have thrown their muskets away */ ph = T0 * (o.cav ? 1.9 : 1.3 + h1 * .4) + h1; ph -= Math.floor(ph); } else pose = 0; }
        } else if (sp) { // along the spine: a line two deep at one end of the change, a column four abreast at the other
          const tl = per > 1 ? i / (per - 1) : .5, tc = ((i >> 1) + .5) / Math.ceil(per / 2), t = (tl + (tc - tl) * form) * 10, c = Math.min(9, t | 0), e = t - c, A = sp[c], B = sp[c + 1], tx = SEG[c * 3], tz = SEG[c * 3 + 1];
          const off = -u.sgn * bs * SEG[c * 3 + 2] * back * (1 - form) + (((i & 1) * 2 + r - 1.5) * (o.cav ? 1.5 : .8) * s + (HT[j + 5] - .5) * s * .3) * form, al = (h1 - .5) * gap * .3 - lag * .6 * (st.head ? 1 : -1);
          px = A[0] + (B[0] - A[0]) * e + tx * al - tz * off; pz = A[1] + (B[1] - A[1]) * e + tz * al + tx * off; q = SEGQ[c]; yw = SEGY[c]; body = t;
          if (lv) { walked = -lag * .6; if (form < .98 && !st.wade) { const vx = FT.vx[c] + (FT.vx[c + 1] - FT.vx[c]) * e, vz = FT.vz[c] + (FT.vz[c + 1] - FT.vz[c]) * e; if (vx * vx + vz * vz > .04) { q = spin.setFromAxisAngle(UPV, yw = Math.atan2(-vx, -vz)); } } } // while a line folds into column or opens out of it, each man faces the way he walks
        } else if (lag) { const kx = going || behind_ ? st.hx : 0, kz = going || behind_ ? st.hz : 0; px -= kx * lag; pz -= kz * lag; walked = -lag; }
        // a line that holds a wall: his place on the line first (w), then up to the wall as it bends; the front rank in one even row
        let hg = 0, hk = 0; if (HOn) { const d = heldAt(w, s) * hw; hg = HD.g * hw; hk = HD.k; if (hg > 0) { const e = (hflip ? back * hflip : 0) + (r ? 0 : (HT[j + 5] - .5) * s * .35) * hg; px += hnx * d + fx * bs * e; pz += hnz * d + fz * bs * e; walked += d * (hnx * hx + hnz * hz); } }
        if (fine && form >= .3 && s < 2.5) { clear(px, pz); px = QX; pz = QZ; } // in column in a street: nobody inside a house
        if (u.pose === 4 && !sp && !own && !o.cav) { const lead = u.how * mv * s * (5 * HT[j + 15] * HT[j + 33] + 1.6 * Math.sin(i * .37 * wideBy + u.seed) - r * .8); px += fx * lead; pz += fz * lead; walked += lead; } // a charge is ragged: the boldest some yards ahead, the line bent
        if (fine && form < .3 && (s < 2.5 || cw > 0 || own)) { const far_ = clamp((Math.sqrt((px - cam.position.x) ** 2 + (pz - cam.position.z) ** 2) - 320) / 80, 0, 1), x0 = px, z0 = pz; lite = far_ >= 1; meet(px, pz, j, r, hx, hz, own && fleeing ? fl : mv, own ? 0 : cw, cover && !own && u.pose !== 4 && hg < .5, fx * bs, fz * bs, ax, az, s); lite = false; if (hg > .6 && !QP && hk !== 2 && !own && !going) QP = hk === 3 || r || HT[j + 29] > .3 ? 3 : 11; /* behind a fence or a bank they kneel or lie; at a stone wall they stand and fire over it */ px = far_ > 0 && far_ < 1 ? QX + (x0 - QX) * far_ : QX; pz = far_ > 0 && far_ < 1 ? QZ + (z0 - QZ) * far_ : QZ; lift = QL * (1 - far_); walked -= QB; if (gunsBy.length && s < 1.5) { shun(px, pz); px = QX; pz = QZ; }
          if (QP === 15) { pose = o.cav ? pose : 15; how = 1; } else if (QP && (pose === 2 || pose === 0)) { if (pose === 2) pose = QP; else if (foot < 1500) { pose = 3; how = 1; idle = true; } } }
        if (fuss && going && sp) { TRK.hx = -Math.sin(yw); TRK.hz = -Math.cos(yw); }
        const stir = fuss && !o.cav && !own && acts.react(i, r, j, w, px, pz, yw, tall, pose, going) ? acts.OUT : null;
        if (stir) { px += stir.x + TRK.hx * stir.walk; pz += stir.z + TRK.hz * stir.walk; walked += stir.walk; }
        const coming = !going && behind_ > .04 * s && !own && !sp && fine; if (coming) { pose = o.cav ? 1 : L_ > 1.7 ? 10 : 1; how = clamp(behind_ / s * 2.5, .25, 1); lift = 0; yw = Math.atan2(-st.hx, -st.hz); own = true; ph = -behind_ / (cycle(o.cav, pose) * GAITN * tall) + h1; ph -= Math.floor(ph); }
        if (gaps && CV[i + r * per] && look && !going && !own && !o.cav && s === 1 && !(stir && stir.down) && !coming && !EX.w) { const d = CV[i + r * per] * u.sgn * (ax * -fz + az * fx > 0 ? 1 : -1) * u.sgn; EX.on = true; EX.to = d > 0 ? 'sideL' : 'sideR'; EX.w = -1; EX.tp = Math.abs(CL[i + r * per]) * pitch / .39 % 1; }
        const out1 = CLS && CLS.length && !r && s === 1 ? acts.duel(CLS, id, i, per, w - (h1 - .5) * gap * .3, px, pz, tnow, tall) : null; if (out1) { px = out1.x; pz = out1.z; lift = 0; plain(); }
        const dumb = !out1 && CLS && CLS.length && (pose === 2 || pose === 3) && acts.facing(CLS, id, w, tnow); if (dumb) { pose = o.cav ? 0 : r ? 7 : 33; how = 1; ph = T0 * .2 + h1; ph -= Math.floor(ph); if (pose === 7) { pose = 0; ph = 0; } }
        if (ease_ && pose === 0 && !own && !out1 && !(stir && stir.down) && HT[j + 47] < .34) { const e = ease_ - 5 - 14 * HT[j + 51]; if (e > 1) { pose = 30; ph = T0 * .13 + h1; plain(); } else if (e > 0) { pose = 3; ph = .8; how = sm01(0, 1, e); } }
        // The last net: whatever has moved him there (a charge, a broken crowd, a skirmisher's bound), nobody is drawn inside a house.
        if (fine && (form < .3 || s >= 2.5) && housed(px, pz)) { clear(px, pz); px = QX; pz = QZ; }
        // A man fires only if he can see: not from a stretch of the line that buildings hide the enemy from (fire.js), and not with a wall a few yards before his muzzle. He stands with his musket at the shoulder instead.
        if ((shut_ || wallBy) && (pose === 2 || pose === 11 || pose === 3 && !idle) && (shut_ && !Fire.opens(shut_, ((px - x) * ax + (pz - z) * az) / len + .5) || wallBy && walled(px, pz, mx, mz, 14))) { pose = 0; how = 1; ph = 0; idle = false; }
        let py = Y(px, pz) + lift, lie = 0, up = pose === 3 ? 1.06 : o.cav ? 2.1 : 1.46;
        if (pose === 2 || pose === 3 || pose === 11) { // Each company of about forty has its own way: a volley together, a fire by file that runs down the company, or every man loading and firing at his own pace.
          const c = i / 40 | 0, cm = HT[c * 7 + 13 + u.seed % 50], v = word != null ? word / RL + h1 * .02 : T0 / RL * rf + HT[c * 7 + 11] + (cm < .3 ? h1 * .03 : cm < .6 ? (i % 40) * .011 + h1 * .02 : (i % 40) * .0022 + h1 * .42); ph = idle ? .8 : v < 0 ? Math.max(.74, 1 + v) : v - Math.floor(v); let mute = false; if (foeLine && word == null && !idle) { const q = c * 3 + clamp(Math.floor(v) - Math.floor(T0 / RL * rf + HT[c * 7 + 11]), 0, 1); mute = !!OFF[q]; if (mute) ph = Math.max(.8, ph); if (OFF[q + 1]) ph = Math.min(.8, ph); } if (pose === 2 && !o.cav && !r && g < .14) { pose = 3; up = 1.06; }
          // under fire a man here and there fumbles his loading: he stops, bends for what he has dropped, and hurries through the rest
          if (look && pose === 2 && !o.cav && !idle && s < 1.5 && ph > .3 && ph < .7 && hash(j * 1.7 + Math.floor(v) * 5.3) < .03 + .13 * acts.strain) { const f = (ph - .3) / .4, k = bump(.08, .22, .5, .66, f); ph = .3 + .4 * (f < .15 ? f * 1.2 : f < .6 ? .18 + (f - .15) * .2 : .27 + (f - .6) * 1.825); if (!EX.w) { EX.on = true; EX.to = 'crouch'; EX.w = -k; EX.lean = Math.max(EX.lean, .62 * k); } }
          if (pose === 11) { lie = -1.42; up = .34; px -= fx * tall * 1.2; pz -= fz * tall * 1.2; py = Y(px, pz); }
          if (foeLine && !out1 && !dumb && !coming && !(stir && stir.down)) { const age = v < 0 || mute ? 99 : (v - Math.floor(v)) * RL / rf, some = HT[j + 41] < quota; const hang = some ? (2.5 + 3 * HT[j + 43]) * (LX ? 2.6 : 1) : 1.2; /* in slow motion the smoke hangs as long as it did in life, some six to fourteen seconds, and drifts off */ if (age < hang && (s < 1.5 || some)) { const f = tall * 1.5; cloud(px + mx * f, py + tall * up, pz + mz * f, s * (s < 1.5 ? .75 : .95), age, hang, mx * s * 2.4, mz * s * 2.4, true, true); } if (age < fresh && owed >= 1 && Math.random() < .5) { owed--; heard('crack', px, pz); } }
        } else if (lv && pose && pose !== 15 && !own) { // slow motion: his legs go by the ground he himself has walked, so that a foot that is down stays where it is. In line and in the column of drill they keep step; on the road and at the run each man has his own.
          const c = Math.min(9, body | 0), e = body - c, D = out_ || FT.D[c] + (FT.D[c + 1] - FT.D[c]) * e; ph = (D + walked) / (cyc * tall / s) + (L.onRoad && !o.cav ? h1 : o.cav ? h1 + HT[j + 4] : (h1 - .5) * .05);
          if (vmax) { const r = Math.hypot(FT.vx[c] + (FT.vx[c + 1] - FT.vx[c]) * e, FT.vz[c] + (FT.vz[c + 1] - FT.vz[c]) * e) / vmax; if (r < .12 && !o.cav) pose = 17; else how *= r; } // in a wheel all keep the same time: the outer flank with a full step, the men toward the pivot with shorter and shorter ones, and the pivot marks time
          ph -= Math.floor(ph);
        } else if (pose && !own) { ph = step * (.95 + HT[j + 2] * .1) + h1 + HT[j + 4]; ph -= Math.floor(ph); }
        // a round has just come down close by: the nearest throw themselves flat for a moment, the others duck (in slow motion only men at a halt: a man on the move keeps his place in the line, and lying there he would slide along with it)
        if (!look && nh && fine && !o.cav && !(LX && going)) for (let h = 0; h < nh; h++) { const b = MINE[h] * 5, d = Math.hypot(px - HITS[b], pz - HITS[b + 1]), t = HITS[b + 2]; if (d < 3.6 * s && HITS[b + 4] && t < 3.4) { lie = -1.4 * Math.min(1, t / .25) * (1 - clamp((t - 2.4 - h1 * .6) / .4, 0, 1)); if (lie < -.3) { pose = 12; how = 1; } } else if (d < 11 * s && t < 1.1) { pose = 13; how = Math.min(1, t * 8) * (1 - t / 1.1); } }
        if (lv && look && s === 1 && !o.cav && !own && (px - cam.position.x) ** 2 + (pz - cam.position.z) ** 2 < 14400 && !(stir && stir.down) && pose !== 15 && pose !== 17 && !out1) { if (!(i % 6) || slopeOf[0] !== o.n) { slopeOf[0] = o.n; slopeOf[1] = clamp((H(px + hx * 1.5, pz + hz * 1.5) - H(px - hx * 1.5, pz - hz * 1.5)) / 3, -.35, .35); }
          const D = (out_ || FT.D[5]) + walked, c = D / 13 + HT[j + 11], n = Math.floor(c), e = (c - n) * 13, rough = .022 + .05 * terr.wood(px, pz) + (u.pose === 4 || u.pose === 10 ? .03 : 0), lean = slopeOf[1] > 0 ? slopeOf[1] * 1.1 : slopeOf[1] * .7; if (!EX.on) { EX.on = true; EX.lean = lean; } else EX.lean += lean;
          if (e < 1.9 && !EX.w && hash(n * 7.13 + j * .37) < rough) { EX.to = 'trip'; EX.w = .9 * sm01(0, .35, e) * (1 - sm01(.7, 1.9, e)); } }
        if (stir && stir.down && !out1) { pose = stir.pose; ph = stir.ph; how = 1; plain(); q = spin.setFromAxisAngle(UPV, stir.yaw); py = Y(px, pz); }
        if (out1) { pose = out1.pose; ph = out1.ph; how = 1; q = spin.setFromAxisAngle(UPV, out1.yaw); lie = 0; } else if (own || lie) { q = spin.setFromAxisAngle(UPV, yw); if (lie) { q.multiply(tip.setFromAxisAngle(XV, lie)); py += tall * .14 * Math.min(1, -lie); } }
        if (left && HT[j + 41] < quota) { const c = i / 40 | 0, cm = HT[c * 7 + 13 + u.seed % 50], v = left.hold >= 0 ? left.hold / RL + h1 * .02 : T0 / RL * rf + HT[c * 7 + 11] + (cm < .3 ? h1 * .03 : cm < .6 ? (i % 40) * .011 + h1 * .02 : (i % 40) * .0022 + h1 * .42), age = (v - Math.floor(v)) * RL / rf, hang = (2.5 + 3 * HT[j + 43]) * 2.6; if (age > st.tm && age < hang) { const x0 = px - hx * st.bs + left.x * tall * 1.5, z0 = pz - hz * st.bs + left.z * tall * 1.5; cloud(x0, Y(x0, z0) + tall * 1.46, z0, s * .75, age, hang, left.x * s * 2.4, left.z * s * 2.4, true, false); } }
        if (after && HT[j + 41] < quota) { const f = tall * 1.5; cloud(px + mx * f, py + tall * 1.46, pz + mz * f, s * (s < 1.5 ? .75 : .95), word + h1 * .02 * RL, (2.5 + 3 * HT[j + 43]) * 2.6, mx * s * 2.4, mz * s * 2.4, true, true); }
        if (o.cav && !pose && look) { ph = T0 / 9 + h1; ph -= Math.floor(ph); }
        if (seenAll) who = [o.id, i, r]; place1(k, px, py, pz, q, tall, pose, ph, g, how); who = null; if (EX.on) plain(); if (!(i & 7)) { sx += px; sz += pz; sn++; }
      }
      if (fuss && !o.cav && wideBy === 1) acts.rear(o, u, {x, z, ax, az, fx, fz, per, T0, s, going, gone: lv ? out_ || FT.D[5] : step * 1.42, fast: u.pose === 4 || u.pose === 10, form, rt, hot: foeLine || acts.IN.length > 0, wOf: i => (i - (per - 1) / 2 - (gaps ? CL[i + per] : 0)) * pitch, shift: w => { const hv = HOn ? heldAt(w, s) * hw : 0, bx = x + ax * w - fx * 1.25, bz = z + az * w - fz * 1.25; meet(bx + hnx * hv, bz + hnz * hv, 977, 1, hx, hz, mv, cw, cover && u.pose !== 4 && !(HOn && HD.g * hw >= .5), fx, fz, ax, az, s); return [QX - bx, QZ - bz]; }});
      // Skirmishers: a thin chain of men well out in front of the line, a few yards apart. Close by, each one takes the nearest tree within a few yards, or whatever fence or wall is there, and kneels behind it.
      // The same chain is put out, on the side of the enemy, by any line whose skirmishers alone are firing (fire.js): a halted line with the enemy beyond line range, or a line falling back or passing across his front.
      if (st && !o.guns && (st.skirm > .05 && !o.cav || skFire)) { const many = Math.max(4, Math.round(per / 5)), out = Math.max(st.skirm, skFire ? 1 : 0), kx = skFire ? -az * o.r.sg : fx, kz = skFire ? ax * o.r.sg : fz, kq = skFire ? skq.setFromAxisAngle(UPV, Math.atan2(-o.r.ax, -o.r.az)) : q4, firing = (u.pose === 2 || skFire) && !going;
        // Close by, one man of each pair is behind a tree, a fence or a fold of the grass with his musket ready while the other makes his dash; then they change over. Halted, they shift between two places a few yards apart; on the move, forward or back, they go by leaps past each other.
        const dash = !!look && fine && !o.cav && s < 2.5 && out > .9 && !calm, trail = dash && lv && form < .3 && !st.wade, LEAP = 20, smx = skFire ? o.r.ax : mx, smz = skFire ? o.r.az : mz, face = skFire ? Math.atan2(-o.r.ax, -o.r.az) : u.yaw, hang = LX ? 9 : 3.5, shoots = foeLine || skFire;
        const place = (px, pz, i, go) => { SKP[2] = 0; let bd = 49, bx = 0, bz = 0; if (!go) for (let a = -2; a < 2; a++) for (let b = -2; b < 2; b++) { const tr = terr.trunk.get(Math.floor(px / 4 + a + .5) * 100003 + Math.floor(pz / 4 + b + .5)); if (tr) for (let n = 0; n < tr.length; n += 2) { const d = (tr[n] - px) ** 2 + (tr[n + 1] - pz) ** 2; if (d < bd) { bd = d; bx = tr[n]; bz = tr[n + 1]; } } }
          if (bd < 49) { SKP[0] = bx - kx * .85 * s + ax * (i & 1 ? .3 : -.3); SKP[1] = bz - kz * .85 * s + az * (i & 1 ? .3 : -.3); SKP[2] = 1; } else { meet(px, pz, (i * 7 + 1900) % 2380, 0, go ? hx : 0, go ? hz : 0, go ? mv : 0, go ? cw : 1, true, kx, kz, ax, az, s); SKP[0] = QX; SKP[1] = QZ; SKP[2] = QP === 15 ? 15 : QP ? 1 : 0; } };
        for (let i = 0; i < many; i++) { const j = (i * 7 + 1900) % 2380, w = skW(i, many, len), ahead = skOut(i) * out, v = T0 / RL * rf + skPh(i), cyc_ = Math.floor(v), f = v - cyc_, age = f * RL / rf; let px = x + ax * w + kx * ahead, pz = z + az * w + kz * ahead, pose = firing ? (HT[j + 2] < .5 && !o.cav ? 3 : 2) : u.pose, ph = 0, how = firing ? 1 : u.how, qk = kq, lie = 0, sx0, sz0; if (dash && firing) pose = HT[j + 2] < .28 ? 11 : HT[j + 2] < .8 ? 3 : 2;
          if (dash && !going) { // two places, a few yards apart; he runs from one to the other once in every round, just after his partner has loaded
            const at = n => { const e = n & 1, h = hash(n * 3.3 + j); place(px + kx * (e ? 10 : 0) + ax * (h - .5) * 5, pz + kz * (e ? 10 : 0) + az * (h - .5) * 5, i, false); }, ps = cyc_, runs = f > .1; at(runs ? ps : ps - 1); let x1 = SKP[0], z1 = SKP[1], c1 = SKP[2]; sx0 = x1; sz0 = z1;
            if (runs) { at(ps - 1); const x0 = SKP[0], z0 = SKP[1], dx_ = x1 - x0, dz_ = z1 - z0, d = Math.hypot(dx_, dz_), t = (f - .12) * RL, g = d > 1 ? clamp(t / (d / 3.3), 0, 1) : 1; if (age < hang + 2 && f < .5) { sx0 = x0; sz0 = z0; } if (g < 1) { const e = g; x1 = x0 + (x1 - x0) * e; z1 = z0 + (z1 - z0) * e; pose = 51; ph = d * e / 1.68 + HT[j]; ph -= Math.floor(ph); how = clamp(Math.min(t, (1 - g) * d / 3.3) * 3, 0, 1); qk = spin.setFromAxisAngle(UPV, Math.atan2(-dx_, -dz_)); if (t <= 0) { pose = 3; ph = .1; how = 1; qk = kq; } } }
            px = x1; pz = z1; if (c1 && pose !== 51 && firing) pose = 3; }
          else if (trail) { // leaps: he lies up at a place on the ground till the line of the chain has come past it, then runs on ahead of his partner
            const v_ = (st.c + (i & 1 ? LEAP / 2 : 0) + HT[skJ(i)] * LEAP) / LEAP, n = Math.floor(v_), fr = v_ - n, g = Math.min(1, fr / .42), rel = ((n + g) - v_ + .29) * LEAP * mv; px += hx * rel; pz += hz * rel; const lat = (hash(n * 5.7 + j) - .5) * 3 * (1 - g) + (hash(n * 5.7 + 5.7 + j) - .5) * 3 * g; px += ax * lat * mv; pz += az * lat * mv; meet(px, pz, j, 0, hx, hz, mv, 0, false, kx, kz, ax, az, s); px = QX; pz = QZ; sx0 = px; sz0 = pz; const running = g < 1 || mv < 1;
            if (running) { pose = QP === 15 ? 15 : 51; ph = (g < 1 ? g * LEAP : st.c) / 1.68 + HT[j]; ph -= Math.floor(ph); how = mv < 1 ? 1 : clamp(Math.min(g, 1 - g) * 12, .15, 1); qk = spin.setFromAxisAngle(UPV, Math.atan2(-hx, -hz)); } else { pose = 3; how = 1; ph = shoots ? 0 : .8; } }
          else { if (fine && !o.cav) { place(px, pz, i, going); px = SKP[0]; pz = SKP[1]; if (SKP[2] === 1 && firing) pose = 3; } sx0 = px; sz0 = pz; }
          const loadPh = age * rf / RL;
          if (shoots && age < hang && !(trail && pose === 51 && f > .02)) { const low = pose === 3 || pose === 51; cloud(sx0 + smx * s * 1.5, Y(sx0, sz0) + s * (pose === 11 ? .34 : low ? 1.06 : o.cav ? 2.1 : 1.46), sz0 + smz * s * 1.5, s * .8, age, hang, smx * s * 2.4, smz * s * 2.4, true, true); if (s < 2.5) cloud(sx0 + smx * s * 2.6 + ax * (HT[j + 6] - .5), Y(sx0, sz0) + s * (pose === 11 ? .5 : low ? 1.25 : 1.6), sz0 + smz * s * 2.6 + az * (HT[j + 6] - .5), s * .55, age, hang * .8, smx * s * 1.2, smz * s * 1.2, true, false); if (skFire && age < fresh && owed >= 1 && Math.random() < .5) { owed--; heard('crack', px, pz); } }
          if (pose === 2 || pose === 3 || pose === 11) { if (!(dash && !going && (ph || 0) === .1)) ph = trail && !shoots ? .8 : loadPh; } else if (pose !== 51 && pose !== 15 && pose) { ph = step + HT[j] * .5; ph -= Math.floor(ph); }
          let py = Y(px, pz); if (pose === 11) { px -= kx * s * 1.2; pz -= kz * s * 1.2; py = Y(px, pz) + s * .14; qk = spin.setFromAxisAngle(UPV, face).multiply(tip.setFromAxisAngle(XV, -1.42)); }
          if (seenAll) who = [o.id, i, 'skirmisher']; place1(k, px, py, pz, qk, s, pose, ph, HT[j + 3], how); who = null; } }
      // The color-bearer stands under the flag, with a mounted officer behind. In a charge the colors go out in front.
      const ahead = u.pose === 4 && !o.cav && !sp ? 4.5 * u.how * mv : 0, bd = down?._bearer[id], ba = bd == null ? -1 : tnow - bd, dip = ba > 0 && ba < 3.6 && !calm ? sm01(0, .7, ba) * (1 - sm01(2, 3.4, ba)) : 0;
      if (!o.guns) { const f = step - Math.floor(step), by = (w, b, kind, pose, c, ph = LX && going ? (u.gone || 0) / ((kind.length > 1 ? cycle(1, 1) : cycle(0, 1)) * GAITN * s) % 1 : f) => { let px = x + ax * w * s + fx * b * s + hsx, pz = z + az * w * s + fz * b * s + hsz; if (fine && s < 2.5) { clear(px, pz); px = QX; pz = QZ; } place1(kind, px, Y(px, pz), pz, q4, s, pose, ph, c, pose === 9 ? 1 : u.how); }; const go = u.pose === 1 || u.pose === 4 || u.pose === 10 || u.pose === 16;
        // a shell bursting close by: the officer’s horse goes up on its hind legs
        let shy = -1; if (!o.cav && nh && s < 5) { const ox = x - ax * 2.2 * s - fx * 4.6 * s, oz = z - az * 2.2 * s - fz * 4.6 * s; for (let h = 0; h < nh; h++) { const b = MINE[h] * 5, t = HITS[b + 2]; if (HITS[b + 4] >= 2 && t > 0 && t < 1.8 && Math.hypot(ox - HITS[b], oz - HITS[b + 1]) < 22 * s) shy = t / 1.8; } } if (o.cav) by(0, 1, k, go ? 5 : 0, .3); else { for (let i = 0; i < u.flags; i++) by(i * 3.1, .72 + ahead, k, go ? 8 : 9, .3); shy >= 0 ? by(-2.2, -4.6, o.side + 'c', 9, .62, shy) : go || !look ? by(-2.2, -4.6, o.side + 'c', 5, .62) : by(-2.2, -4.6, o.side + 'c', 0, .62, T0 / 9 % 1); }
        // dust under hooves and under a column on a dry day, and water thrown up where a line wades a stream
        if (going && !calm && s < 12) { const dry = light.rain < .05 && (o.cav || form > .5 || u.pose === 4), wet = st.wade > 0; if (dry || wet) for (let b = 0; b < 6; b++) { let t = T0 * (wet ? 1.4 : .45) + HT[b * 5 + u.seed]; t -= Math.floor(t); const w = (HT[b * 7 + u.seed + 3] - .5) * (sp ? 6 * s : len), c = sp ? sp[(b * 2) % 11] : null, px = (c ? c[0] : x) + ax * w - hx * (wet ? 0 : 3 + t * 12) * s, pz = (c ? c[1] : z) + az * w - hz * (wet ? 0 : 3 + t * 12) * s; wet ? dot(px, Y(px, pz) + s * (.2 + t * .9), pz, s * (.8 + 1.4 * t), .5 * st.wade * (1 - t), 0) : dot(px, Y(px, pz) + s * (.5 + t * 1.6), pz, s * (3 + 6 * t), (o.cav ? .26 : .16) * Math.min(1, t * 6) * (1 - t), 4); } } }
      const ts = clamp(s0, s, 42) * (o.cav ? 4.6 : 3.8), y = Y(x, z), W = acts.wind; /* the colors keep their old size, so that a unit is found at a glance */ u.flag.children.forEach((f, i) => { const px = x + (ax * i * 3.1 + fx * (1 + ahead)) * s + hsx, pz = z + (az * i * 3.1 + fz * (1 + ahead)) * s + hsz, gy = i ? Y(px, pz) : y;
        // Close by they are their true size (see TRUE) and stream with the breeze; from some 25 m on they grow with distance, slowly, to the size that can still be read from the air.
        const [hoist, fly, pole, butt] = TRUE[o.cav ? 'guidon' : o.guns ? 'guns' : f.children[1].userData.kind], g = sm01(3.2, 5.4, Math.log(Math.max(1, Math.hypot(px - cam.position.x, pz - cam.position.z, cam.position.y - gy)))), mix_ = (a, b) => Math.exp(mix(Math.log(a), Math.log(b), g)), [P, C] = f.children, H0 = P.userData.h, big = mix_(pole / 1.22, ts), ch = mix_(hoist / C.userData.h, ts), cw = mix_(fly / C.userData.w, ts * .75);
        P.scale.set(mix_(1, ts * .75), big, mix_(1, ts * .75)); C.scale.set(cw, ch, cw); C.position.y = big * 1.22 - .02 * big; f.position.set(px, gy + butt * (1 - g) * (u.pose === 0 || u.pose === 2 ? .12 : 1), pz); const r0 = Math.atan2(-W[1], W[0]); f.rotation.y = r0 + short(-yawView + .35 - r0) * g; f.rotation.z = i ? 0 : -1.25 * dip; C.userData.true = [hoist, fly, ch * C.userData.h, cw * C.userData.w]; C.material = C.userData[+(s > 3.5)]; });
      if (u.lost !== !!st?.lost) { u.lost = !!st?.lost; u.flag.visible = !u.lost; u.el.style.opacity = u.lost ? .6 : ''; } // nobody’s colors fly over captured guns, and their name is dimmed
      Object.assign(u, {x, z, y, top: y + ts * 1.25, s, fx, fz, ax, az, len, side: o.side, cav: o.cav, guns: o.guns, per, pitch, dist, cx: sn ? sx / sn : x, cz: sn ? sz / sn : z, heat: (fleeing ? 5 : 0) + (closing ? 6 : 0) + (going && toward && foot < 800 ? 3 : 0) + (foeLine || o.hot ? 2 : skFire ? 1 : 0) + (going ? 1 : 0) + (foot < 400 ? 1.5 : 0) - (o.guns ? 1 : 0), fire: foeLine || !!o.hot, sk: skFire, tg: o.tg || (o.r.tg && byId[o.r.tg]) || null});
    }
  }
  if (bt && listNow) acts.orderlies(bt, listNow, tnow, T0);
  if (bt) { const lists = bodies(bt, tnow, T0); if (lists && !calm) acts.litter(bt, lists, tnow); }
  // September 1864: the prisoners in the courthouse yard, and their guards.
  if (era && ctx.then() && penned(bt)) { const g = 1 + (ve - 1) * .5, [ox, oz] = era.held.guards[0]; if (Math.hypot(ox - cam.position.x, oz - cam.position.z, cam.position.y - Y(ox, oz)) < 1600) for (const [k, l] of [['p', era.held.prisoners], ['u', era.held.guards]]) l.forEach(([x, z, a], i) => place1(k, x, Y(x, z) + (k === 'u' ? .12 : 0), z, q4.setFromAxisAngle(UPV, a), g * (.94 + HT[i + 9] * .12), 0, 0, HT[i + 3], 0)); }
  if (acted && acted.on) acted.draw();
  for (const [set, pre] of [[TROOPS, ''], [CLOSE, 'near ']]) for (const k in set) { const m = set[k]; m.count = n[pre + k] || 0; if (m.count) { m.instanceMatrix.needsUpdate = true; if (m.act) m.act.needsUpdate = true; } }
}
// A battery: guns in a row with their crews, and behind them the limbers with six-horse teams. On the move each gun is hooked to its limber and the team pulls.
// gunLog: when a test hands over an object (LD._.gunLog = {}), every battery writes down what it has just drawn: each piece, limber and team horse as x, z and the turn it was given. A piece's muzzle, a limber's pole and a horse's head are at the model's -z, so they point to -sin, -cos of that turn.
let gunLog = null;
function battery(o, u, {x, z, ax, az, fx, fz, s, per, pitch, k, T0, sp, lim, st, foe}) {
  const near = s < 2.6, right = [Math.cos(u.yaw), -Math.sin(u.yaw)], face = [-Math.sin(u.yaw), -Math.cos(u.yaw)], man = o.side, horse = o.side + 'c', lw = LX && lim ? o.walk : null, gait = lw ? lw.D / (cycle(1, lw.sp > 2.7 ? 16 : 1) * GAITN * s) % 1 : T0 * .95 % 1, legs = lw && !lw.sp ? .01 : 1; if (lim) teamTrot = !lw || lw.sp > 2.7;
  // flash and smoke go the way the pieces point; the limbers and teams stay square behind the line
  const lfx = fx, lfz = fz, lyw = Math.atan2(-lfx, -lfz); if (!lim) { fx = face[0]; fz = face[1]; }
  const lg = gunLog ? gunLog[o.id] = {s, lim: !!lim, hot: !!o.hot, col: !!sp, near, lost: !!(st && st.lost), drill: !!(st && st.drill), moving: !!(st && st.moving), hx: st ? st.hx : 0, hz: st ? st.hz : 0, flash: [fx, fz], front: [lfx, lfz], g: [], l: [], t: []} : null;
  for (let i = 0; i < per; i++) {
    const w = (i - (per - 1) / 2) * pitch + (HT[i] - .5) * .4 * s; let since = o.hot && !lim ? beat(u, i, T0) : 99; const kick = since < .22 ? 1.3 * (1 - (1 - since / .22) ** 2) : since < 1.4 ? 1.3 : since < 3.4 ? 1.3 * (1 - sm01(1.4, 3.4, since)) : 0; // the piece runs back about four feet on its wheels; the crew run it up again by hand
    let gx = x + ax * w, gz = z + az * w, yw = u.yaw;
    // One gun at a time goes off: a flash, a kick and a cloud rolling out of the muzzle.
    if (since < .3 && s > 3) dot(gx + fx * s * 2.2, Y(gx, gz) + s * 1.3, gz + fz * s * 2.2, s * 4.5, 2, 0); // the flash of a gun, seen from far off
    const late = LX && since === 99 && !calm && !sp && !(st && st.moving) ? (b_ => acts.past(BT, TNOW - b_).sol[o.id]?.fire ? b_ : 99)(beat(u, i, T0)) : 99, sm_ = Math.min(since, late); // the smoke of the last round stays when the guns cease
    if (sm_ < (LX ? 13 : 4.8)) { if (since < fresh) heard('boom', gx, gz); for (let j = 0; j < 5; j++) { const f = s * (1.6 + j * .8), px = gx + fx * f, pz = gz + fz * f; cloud(px, Y(px, pz) + s * 1.25, pz, s * (.75 + j * .12), sm_, (2.2 + 2.5 * HT[i * 5 + j + 70]) * (LX ? 2.7 : 1), fx * s * (1 + j), fz * s * (1 + j), false, j < 2); } }
    if (since < 98 || late < 98) acts.gunBank(BT, o.id, TNOW, gx + fx * s * 3, gz + fz * s * 3, fx, fz, s, Math.min(since, late), BEATP, u.seed + i * 3.1, true);
    if (st && st.drill && s < 2.6 && look && !calm && !sp) { // the place on the road: along the line as it is recorded, heading the way the battery comes or goes
      const a = o.p[2] * RAD, bx = Math.cos(a), bz = -Math.sin(a); let nx = -bz, nz = bx, d = nx * st.hx + nz * st.hz; if (Math.abs(d) < .35) d = foe(nx, nz); if (d < 0) { nx = -nx; nz = -nz; } const flip = bx * ax + bz * az < 0 ? -1 : 1; acts.drill(st.drill, i, o.side, k, gx, gz, fx, fz, x + bx * w * flip, z + bz * w * flip, nx, nz, CREW, u.seed % 50); continue; }
    if (sp) { const t = (i + .5) / per * 10, c = Math.min(9, t | 0), e = t - c; gx = sp[c][0] + (sp[c + 1][0] - sp[c][0]) * e; gz = sp[c][1] + (sp[c + 1][1] - sp[c][1]) * e; yw = SEGY[c]; right[0] = Math.cos(yw); right[1] = -Math.sin(yw); face[0] = -Math.sin(yw); face[1] = -Math.cos(yw); } // in column of pieces along the road
    const at = (side, back, kind, deg, pose, phase, chance, how) => { const px = gx + (right[0] * side - face[0] * back) * s, pz = gz + (right[1] * side - face[1] * back) * s; if (lg && kind !== man) (kind === k ? lg.g : kind === 'limber' ? lg.l : lg.t).push(px, pz, yw + deg * RAD); place1(kind, px, Y(px, pz), pz, spin.setFromAxisAngle(UPV, yw + deg * RAD), s, pose, phase, chance, how); };
    if (st && st.lost) { at(0, 0, k, 0, 0, 0, 0, 1); continue; } // a captured gun stands where it was left, with nobody at it
    if (lim) { // limber and team in front, the gun trailing muzzle last
      at(0, near ? 3.6 : 0, k, 180, 0, 0, 0, 1); if (near) at(0, 0, 'limber', 0);
      for (let p = 0; p < (near ? 3 : 1); p++) for (const e of [-1, 1]) at(e * .55, -(near ? 2.2 : 4) - p * 2.9, horse, 0, e < 0 ? 5 : 6, (gait + HT[i * 6 + p * 2 + (e > 0)]) % 1, HT[i * 6 + p * 2 + e + 3], legs);
      for (let c = 0; c < 4; c++) at(c % 2 ? 1.7 : -1.7, 1 + c * 1.3, man, 0, lw && lw.sp > 1.7 ? 10 : 8, lw ? (lw.D / (cycle(0, lw.sp > 1.7 ? 10 : 1) * GAITN * s) + HT[c + i]) % 1 : (gait + HT[c + i] * .1) % 1, HT[i * 5 + c + 40], legs); continue;
    }
    at(0, kick, k, 0, 0, 0, 0, 1);
    // The drill between two shots, in the order the manual gave it: the piece is run up (the men at the wheels, the gunner at the trail), sponged, the round brought from the limber and put in, rammed home, the gunner sights and primes, all stand clear and the lanyard is pulled.
    const work = !calm && since < 99, raw = since; if (LX && work && since > 3.6) since = 3.6 + (since - 3.6) * 7.4 / (BEATP - 7.6); // the slower beat of life: the same drill with more time to each motion
    CREW.forEach(([a, b, d], c) => { if (!near && c > 3) return; const seed = HT[i * 6 + c + 60]; let pose = 5, ph = 0, side = a, back = b, deg = d, how = 1;
      if (!work) { if (c === 0) { side = 1.35; back = -1.1; deg = 0; } else if (c === 1) { side = -1.35; back = -1; deg = 0; } else if (c === 4) { if (since === 99) pose = 7; else { side = .9; back = 3; } } else if (c === 5) pose = 9; }
      else if (c === 0) { const spg = since > 3.6 && since < 5.6, rm = since > 7.3 && since < 9, in_ = sm01(3.1, 3.6, since) * (1 - sm01(9, 9.6, since)); if (spg || rm) { pose = 6; ph = (LX ? raw : since - (spg ? 3.6 : 7.3)) * .55 % 1; } side = mix(1.35, a, in_); back = mix(-1.1, b, in_); deg = d * in_; }
      else if (c === 1) { const in_ = sm01(5.2, 5.7, since) * (1 - sm01(7.1, 7.6, since)); side = mix(-1.35, a, in_); back = mix(-1, b, in_); deg = d * in_; if (since > 5.6 && since < 7.2) pose = 9; }
      else if (c === 2 || c === 3) { const push = sm01(.3, 1.2, since) * (1 - sm01(3.4, 4.2, since)); side = mix(a, c === 2 ? 1.12 : -1.12, push); back = mix(b, kick + .3, push); deg = d * (1 - push); if (since > 1.2 && since < 3.5) pose = 7; if (c === 3 && since > 9.6) { const l = sm01(9.6, 10.3, since); side = mix(a, -1.9, l); back = mix(b, .9, l); deg = mix(d, -70, l); } }
      else if (c === 4) { const tr = sm01(.4, 1.3, since) * (1 - sm01(3.4, 4, since)), aim = sm01(8.8, 9.3, since) * (1 - sm01(10.4, 10.9, since)), in_ = Math.max(tr, aim); side = mix(.9, tr > aim ? 0 : .25, in_); back = mix(3, tr > aim ? kick + 2.95 : 2.7, in_); if (in_ > .8) pose = 7; }
      else { side = -1.7; if (since < 1) { back = 9; pose = 9; } else if (since < 6) { back = 9 - 7.4 * (since - 1) / 5; pose = 8; ph = (9 - back) / (LX ? cycle(0, 1) : 1) % 1; } else if (since < 7.2) { back = 1.6; side = -1.5; pose = 9; } else if (since < 11) { back = 1.6 + 7.4 * (since - 7.2) / 3.8; deg = 180; pose = 8; ph = LX ? (9 - back) / cycle(0, 1) % 1 : back / 1 % 1; } else { back = 9; pose = 9; } }
      at(side, back, man, deg, pose, ph, seed, how); });
    if (near) { const atL = (side, back, kind, pose, chance, how) => { const px = gx + (-lfz * side - lfx * back) * s, pz = gz + (lfx * side - lfz * back) * s; if (lg) (kind === 'limber' ? lg.l : lg.t).push(px, pz, lyw); place1(kind, px, Y(px, pz), pz, spin.setFromAxisAngle(UPV, lyw), s, pose, 0, chance, how); }; atL(0, 19.2, 'limber', 0, 0); for (let p = 0; p < 3; p++) for (const e of [-1, 1]) atL(e * .55, 17 - p * 2.9, horse, e < 0 ? 5 : 6, HT[i * 6 + p * 2 + e + 3], 0); }
  }
}
function newUnit(id, o, bt) {
  const flag = new T.Group(), list = colors(o, bt); list.forEach(([kind, stars, far], i) => { const g = new T.Group(), pole = new T.Mesh(poleG, poleM), c = new T.Mesh(kind === 'battle' ? squareG : wideG, bunting(kind, stars)); c.position.y = 1.19; pole.userData = {h: 1.22}; c.userData = Object.assign( [c.material, far && kind !== 'bars' ? bunting(far, far === 'battle' ? 'far' : stars) : c.material], {kind, w: kind === 'battle' ? .74 : 1, h: kind === 'battle' ? .74 : .62}); g.add(pole, c); flag.add(g); }); scene.add(flag);
  const el = tagEl('unit3', bt.b.units[id][1], COL[o.side]); el.onclick = () => ctx.unitTip(id); let seed = 0; for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 997;
  return {flag, flags: list.length, el, e: bt.e, sgn: 1, seed, pose: 0, how: 0};
}
// Smoke hangs where muskets and guns have just fired, and where shells have burst; thrown earth is brown and a shot in the air is a dark speck.
const smoke = new T.Points(pg, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {fogC: U.fogC, fogD: U.fogD, lit: U.sunC, amb: U.amb, mist: U.mist, k: {value: 1}},
  vertexShader: 'attribute vec3 a;varying float o,far,tn;varying vec3 pw;uniform float k;void main(){o=a.y;tn=a.z;pw=position;vec4 m=viewMatrix*vec4(position,1.);far=-m.z;gl_Position=projectionMatrix*m;gl_PointSize=min(420.,a.x*k/max(1.,far));}',
  fragmentShader: 'uniform vec3 fogC,lit,amb;uniform float fogD;varying float o,far,tn;varying vec3 pw;\n#include <mist_pars>\nvoid main(){vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);if(r>1.)discard;float s=(1.-r)*(1.-r)*o;vec3 c=(amb*.9+lit*.5)*(tn>2.5?vec3(.5,.47,.42):tn>1.5?vec3(.06,.06,.06):tn>.5?vec3(.47,.38,.27):vec3(.86,.86,.84))*(1.-p.y*.12);if(tn>1.5&&tn<2.5)s=r<.6?o:0.;if(o>1.){c=mix(vec3(1.,.55,.15),vec3(1.,.95,.7),1.-r);s=min(1.,s*1.5);}gl_FragColor=vec4(mix(c,fogC,1.-exp(-far*far*fogD*fogD-mistT(pw))),s);\n#include <colorspace_fragment>\n}'})); smoke.frustumCulled = false; scene.add(smoke);
// Hands a shot to the sound player with its distance and which side it comes from. From the air the delay is shortened.
const heard = (kind, x, z) => { if (!Sound.on) return; const dx = x - cam.position.x, dz = z - cam.position.z, d = Math.hypot(dx, dz, cam.position.y - Y(x, z)), v = cam.getWorldDirection(v3.set(0, 0, 0)), h = Math.hypot(v.x, v.z) || 1, w = Math.hypot(dx, dz) || 1; lastShot = performance.now(); Sound[kind](mode === 'air' ? d * .55 : d, (dz * v.x - dx * v.z) / h / w, LX ? (mode === 'air' ? 1 / .55 : 1) / LX : mode === 'air' ? .35 : 1); }; // in slow motion the report comes after the flash by its real distance, at the speed of sound
function smokes() { pg.setDrawRange(0, pn); pg.attributes.position.needsUpdate = pg.attributes.a.needsUpdate = true; smoke.material.uniforms.k.value = canvas.height / (2 * Math.tan(cam.fov * RAD / 2)); if (look) look.dots(PP, PA, pn, PS); }
// Tufts of grass right around someone standing on the ground, for a sense of size.
const tuftG = new T.BufferGeometry(); tuftG.setAttribute('position', new T.Float32BufferAttribute([-.02, 0, 0, .02, 0, 0, .05, .3, .05, .06, 0, -.02, .06, 0, .02, .01, .25, .02, -.08, 0, .03, -.045, 0, .05, -.13, .22, .06], 3)); tuftG.setAttribute('normal', new T.Float32BufferAttribute(Array(9).fill([0, 1, 0]).flat(), 3));
const tuftM = new T.MeshBasicMaterial({side: T.DoubleSide}), TUFT = 9000, tufts = new T.InstancedMesh(tuftG, tuftM, TUFT); tufts.frustumCulled = false; tufts.visible = false; scene.add(tufts); let tuftAt = null;
function plant() {
  tufts.visible = mode === 'ground'; if (!tufts.visible) return;
  const cx = cam.position.x, cz = cam.position.z; if (tuftAt && Math.hypot(tuftAt[0] - cx, tuftAt[1] - cz) < 6 && tuftAt[2] === ve) return; tuftAt = [cx, cz, ve];
  const survey = ctx.then() && era, g = tight.c.getContext('2d'); tuftM.color.copy(U.grass.value).lerp(U.dry.value, .5); { const c = U.sunC.value.clone().multiplyScalar(U.sun.value.y).add(U.amb.value); tuftM.color.multiply(c).multiplyScalar(1.12); }; let n = 0; const R = 40, st = .8, i0 = Math.floor(cx / st), j0 = Math.floor(cz / st), m = Math.ceil(R / st), b = U.spotBox.value, px = tight.c.width / b.z, x0 = Math.floor((cx - R - b.x) * px), z0 = Math.floor((cz - R - b.y) * px), sz = Math.ceil(2 * R * px), road = g.getImageData(x0, z0, sz, sz).data;
  for (let j = -m; j <= m; j++) for (let i = -m; i <= m && n < TUFT; i++) {
    const h = (i0 + i) * 71.3 + (j0 + j) * 13.7, x = (i0 + i + hash(h)) * st, z = (j0 + j + hash(h + 1)) * st, d = Math.hypot(x - cx, z - cz); if (d > R || d < 1.2) continue;
    if (road[(clamp(Math.floor((z - b.y) * px) - z0, 0, sz - 1) * sz + clamp(Math.floor((x - b.x) * px) - x0, 0, sz - 1)) * 4 + 3] > (survey ? 230 : 40)) continue;
    if (survey) { const o = (clamp(Math.floor((z - b.y) * px) - z0, 0, sz - 1) * sz + clamp(Math.floor((x - b.x) * px) - x0, 0, sz - 1)) * 4; if (road[o] > road[o + 1] * 1.2 || era.wet(x, z, .4)) continue; }
    const s = (.7 + hash(h + 2) * 1.1) * (1 - (d / R) ** 3); q4.setFromAxisAngle(UPV, hash(h + 3) * 6.28); tufts.setMatrixAt(n++, mat4.compose(v3.set(x, Y(x, z) - .03, z), q4, s3.set(s * 1.3, s, s * 1.3)));
  }
  tufts.count = n; tufts.instanceMatrix.needsUpdate = true;
}

// ---- names ----
function tagEl(cls, text, color) { const b = document.createElement(cls === 'far3' || cls === 'town3' || cls === 'farm3' ? 'span' : 'button'); b.className = 'tag3 ' + cls; b.textContent = text; if (color) b.style.color = color; over.append(b); return b; }
const HILLS = [['Blue Ridge', 38.9562, -78.0258], ['Blue Ridge', 39.1615, -77.8158], ['Massanutten Mountain', 38.949, -78.335], ['Great North Mountain', 39.0264, -78.5381]].map(([n, a, b]) => ({n, x: X(b), z: Z(a), el: tagEl('far3', n), far: 1}));
// Forts that were not there yet say so on their labels.
const LATER = {star: '1863-01', west: '1863-01', milroy: '1862-07'};
const spots = PLACES.map(p => { const el = tagEl('place3', p.n); el.insertAdjacentHTML('afterbegin', ctx.icon(p.k)); el.onclick = () => ctx.place(p); return {p, x: X(p.at[1]), z: Z(p.at[0]), el}; });
const shots = Object.entries(PICS).filter(e => e[1].at).map(([k, p]) => { const el = tagEl('place3 pic3', p.n); el.insertAdjacentHTML('afterbegin', ctx.icon('pic')); el.onclick = () => ctx.picture(k); return {k, x: X(p.at[1]), z: Z(p.at[0]), el}; });
const town = {x: X(-78.1645), z: Z(39.1845), el: tagEl('town3', 'Winchester')}, you = {el: tagEl('place3 you3', '')};
const pv = new T.Vector3();
function screen(x, y, z) { pv.set(x, y, z).project(cam); return pv.z < 1 && pv.z > -1 ? {x: (pv.x + 1) / 2 * W, y: (1 - pv.y) / 2 * Hh} : null; }
function hidden(x, y, z) { // does a hill stand between the camera and this point?
  const c = cam.position, n = 40; for (let i = 1; i < n; i++) { const t = (i / n) ** 1.5, a = mix(c.x, x, t), b = mix(c.z, z, t); if (Y(a, b) > mix(c.y, y, t) + 1.5) return true; } return false;
}
// Does a building or a deep belt of woods stand between the camera and this point? The buildings are the ones the old landscape draws (era.js solid, in squares of 20 m, each with the
// height of its walls where that is known); the squares under the line of sight are walked one after another, and a building counts when the line passes through its ground plan below its eaves.
// own: metres round the point within which a building is taken to be the place itself and hides nothing (a name is not hidden by the house it names, or by the wing or the kitchen against it).
// g: + to be hard to satisfy (a name that is hidden now stays hidden until the line clears the building by that much), - to be easy (a name that shows stays until the building covers it by that much),
// so that a name at the edge of a roof does not come and go. Woods: the line has to run below the tree tops for about 70 m (60 to stay hidden, 84 to become hidden), the last 40 m before the point left out.
let cutN = 0;
const wallTop = b => b.h ? b.h * 1.12 : clamp((Math.min(b.w, b.d) - .9) * 1.1, 2.4, 5.5);
function screened(x, y, z, g, own = 8) {
  const S = era && era.group.visible && era.solid; if (!S) return false;
  const c = cam.position, dx = x - c.x, dz = z - c.z, D = Math.hypot(dx, dz); if (D < 2) return false;
  const ux = dx / D, uz = dz / D, sl = (y - c.y) / D, vs = 1 + (ve - 1) * .5, stamp = ++cutN;
  const walk = (t0, t1) => {
    let px = c.x + ux * t0, pz = c.z + uz * t0, i = Math.floor(px / 20), j = Math.floor(pz / 20), t = t0;
    const si = ux > 0 ? 1 : -1, sj = uz > 0 ? 1 : -1, ex = Math.abs(ux) > 1e-9 ? 20 / Math.abs(ux) : 1e18, ez = Math.abs(uz) > 1e-9 ? 20 / Math.abs(uz) : 1e18;
    let tx = Math.abs(ux) > 1e-9 ? t0 + ((ux > 0 ? (i + 1) * 20 - px : px - i * 20) / Math.abs(ux)) : 1e18, tz = Math.abs(uz) > 1e-9 ? t0 + ((uz > 0 ? (j + 1) * 20 - pz : pz - j * 20) / Math.abs(uz)) : 1e18;
    for (let n = 0; n < 400 && t <= t1; n++) {
      const l = S.get(i * 10007 + j);
      if (l) for (let m = 0; m < l.length; m++) { const b = l[m]; if (b._n === stamp) continue; b._n = stamp;
        const hw = b.w - .9 + g, hd = b.d - .9 + g; if (hw < (g > 0 ? 1.5 + g : 1.5) && hd < (g > 0 ? 1.5 + g : 1.5) || hw <= 0 || hd <= 0) continue;
        const ox = (c.x - b.x) * b.c + (c.z - b.z) * b.s, oz = -(c.x - b.x) * b.s + (c.z - b.z) * b.c, du = ux * b.c + uz * b.s, dv = -ux * b.s + uz * b.c;
        let a0 = 0, a1 = D;
        if (Math.abs(du) < 1e-9) { if (Math.abs(ox) > hw) continue; } else { const p = (-hw - ox) / du, q = (hw - ox) / du; a0 = Math.max(a0, Math.min(p, q)); a1 = Math.min(a1, Math.max(p, q)); }
        if (Math.abs(dv) < 1e-9) { if (Math.abs(oz) > hd) continue; } else { const p = (-hd - oz) / dv, q = (hd - oz) / dv; a0 = Math.max(a0, Math.min(p, q)); a1 = Math.min(a1, Math.max(p, q)); }
        if (a0 >= a1 || a0 <= 0) continue;
        if (Math.abs(ox + du * D) < b.w + own && Math.abs(oz + dv * D) < b.d + own) continue;
        if (c.y + sl * (sl > 0 ? a0 : a1) < Y(b.x, b.z) + wallTop(b) * vs + g) return true; }
      if (tx < tz) { t = tx; tx += ex; i += si; } else { t = tz; tz += ez; j += sj; }
    }
    return false;
  };
  if (walk(0, Math.min(D, 4000)) || D > 4600 && walk(D - 600, D)) return true;
  if (terr) { const need = g > 0 ? 5 : 7, end = D - 40; let n = 0;
    const woods = (t0, t1) => { for (let t = t0; t < t1; t += 12) { const px = c.x + ux * t, pz = c.z + uz * t; if (terr.wood(px, pz) > .5 && c.y + sl * t < Y(px, pz) + 9 * vs && ++n >= need) return true; } return false; };
    if (woods(12, Math.min(end, 3000)) || end > 3600 && woods(end - 600, end)) return true; }
  return false;
}
let labelT = 0;
function labels(force, now) {
  if (!force && now - labelT < 60) return; labelT = now;
  const bt = ctx.bt(), mv = bt ? bt.b.ph[bt.i].m : {}, used = [], gnd = mode === 'ground', list = [], near_ = !!(acted && (acted.held || acted.live)) && dist < 45; // near_: close to the people of a scene, whose faces the names of far places would cover
  const add = (el, x, y, z, pri, show, o = {}) => list.push({el, x, y, z, pri, show, ...o});
  for (const id in units) { const u = units[id]; add(u.el, u.x, u.top, u.z, id in mv ? 0 : 1, !(acted && acted.held) || Math.hypot(u.x - cam.position.x, u.z - cam.position.z) < (near_ ? 200 : 900), {must: id in mv, check: gnd, u}); }
  for (const s of spots) { const v = ctx.visible(s.p), d = Math.hypot(s.x - cam.position.x, s.z - cam.position.z, cam.position.y - Y(s.x, s.z)), hot = ctx.hot(s.p); add(s.el, s.x, Y(s.x, s.z) + (gnd ? 8 : 5), s.z, hot ? 2 : 4, v && (hot && !near_ || d < (near_ ? 150 : s.p.z < 13 ? 14000 : s.p.z < 15 ? 7000 : 3200)), {check: gnd, dot: 1}); }
  for (const s of shots) add(s.el, s.x, Y(s.x, s.z) + 5, s.z, 3, ctx.pics(), {check: gnd, dot: 1});
  const sc0 = list.length; if (acted && acted.on) acted.labels(add); const sc1 = list.length;
  // the names of a scene's people (scene.js) are left as they were: no building hides them
  for (let i = sc0; i < sc1; i++) list[i].scene = 1;
  if (lives) for (const e of lives.l) add(e.el, e.x, Y(e.x, e.z) + (gnd ? 6 : 5 + dist * .02), e.z, -.5, true, {must: true, check: gnd, dot: 1});
  const pin = ctx.pin(); you.el.textContent = pin ? pin.n : ''; if (pin) { you.x = X(pin.at[1]); you.z = Z(pin.at[0]); add(you.el, you.x, Y(you.x, you.z) + 6, you.z, -1, !(gnd && Math.hypot(you.x - cam.position.x, you.z - cam.position.z) < 80), {must: true, check: gnd}); } else you.el.hidden = true;
  add(town.el, town.x, Y(town.x, town.z) + (gnd ? 30 : 60), town.z, 2.5, !gnd || Math.hypot(town.x - cam.position.x, town.z - cam.position.z) > 900, {});
  for (const h of HILLS) add(h.el, h.x, Y(h.x, h.z) + 60, h.z, 5, !near_, {sky: 1});
  if (era) { const past_ = ctx.then(), c = cam.position;
    for (const m of era.marks) { const d = Math.hypot(m.x - c.x, m.z - c.z, c.y - Y(m.x, m.z)); add(m.el, m.x, Y(m.x, m.z) + m.h * (1 + (ve - 1) * .5) + 2, m.z, 4.2, past_ && !(m.twin && ctx.visible(m.twin.p)) && d < (gnd ? 500 : 2200), {check: gnd}); }
    for (const m of era.farms) { const d = Math.hypot(m.x - c.x, m.z - c.z, c.y - Y(m.x, m.z)); add(m.el, m.x, Y(m.x, m.z) + 14, m.z, 6, past_ && !near_ && d < (gnd ? 900 : 3000), {check: gnd}); } }
  list.sort((a, b) => a.pri - b.pri);
  for (const l of list) {
    let q = l.show && screen(l.x, l.y, l.z); if (q && (q.x < -60 || q.x > W + 60 || q.y < 0 || q.y > Hh)) q = null;
    // A name whose place is behind a hill is not shown at all (it would seem to name the hillside in front); a unit's name stays, faded.
    let hid = q && !l.sky && l.el !== town.el && hidden(l.x, l.y - 3, l.z); const unit = l.el.classList.contains('unit3') || l.el === you.el;
    // Nor is a name shown through a house, a barn or a deep wood (screened): the place it names is out of sight. The far mountains are named only when they show over the roofs,
    // and, to someone standing on the ground, over the hills. The yellow scene buttons and the names of a scene's people are never hidden this way.
    if (q && !l.scene && !l.el.classList.contains('act3')) {
      if (l.sky && gnd && !hid) hid = hidden(l.x, l.y - 3, l.z);
      const cut = !hid && screened(l.x, Math.max(l.y - 3, Y(l.x, l.z) + 1.2), l.z, l.el._cut ? .8 : -.8); l.el._cut = cut; if (cut) hid = true;
      // A unit's name stays, faded, while any of its line can be seen; when a building or a hill hides the middle and both ends of it, the name goes.
      if (hid && l.u && l.u.len > 0) { const u = l.u, h = u.len / 2, out = (a, b) => hidden(a, u.y + 1.6, b) || screened(a, Y(a, b) + 1.6, b, l.el._gone ? .8 : -.8, 0);
        l.el._gone = out(u.x - u.ax * h, u.z - u.az * h) && out(u.x + u.ax * h, u.z + u.az * h); if (l.el._gone) { l.el.hidden = true; continue; } } else if (l.u) l.el._gone = false;
    }
    if (!q || (hid && !unit)) { l.el.hidden = true; continue; }
    const w = l.el._w ||= l.el.textContent.length * 7.8 + (l.dot ? 26 : 8), h = 20; let y = q.y - (l.dot ? 0 : 12), clash = false;
    for (let k = 0; k < 4; k++) { clash = used.some(r => Math.abs(r.x - q.x) < (r.w + w) / 2 && Math.abs(r.y - y) < h); if (!clash || !l.must) break; y -= h; }
    if (clash && !l.must) { l.el.hidden = true; continue; }
    used.push({x: q.x, y, w}); l.el.hidden = false; l.el.style.transform = `translate(${q.x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`;
    l.el.classList.toggle('behind', !!hid);
  }
  for (const id in units) units[id].el.classList.toggle('open', bt?.tip === id);
  const a = ((yawView / RAD) % 360 + 360) % 360; needle.style.transform = `rotate(${-a}deg)`; if (gnd) say.textContent = `Looking ${['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(a / 45) % 8]}`;
}

// ---- the acted scenes of the stories ---- (scene.js) The camera flies to the scene, then stays with its people until the user's hand takes over.
let acted = null, staging = false, fly_ = null, rise_ = 0;
// The same scenes happen in the battles too, at their own place once the armies have reached it in their step. Each goes on by its own clock, looked at or not, and once over it stays as it ended until the step is played again; the people are drawn when the camera comes near.
let lives = null, kept_ = null; const SEEN = 300; // kept_: how far the scenes of a step had got when a story was opened from it; back from the story they go on from there
// Inside a battle a scene's people join the battle's own men, so it plays only where those men stand: one of its units within 70 m of where the people it names are.
function joined(e, bt) {
  const S = window.SCENES?.[e.id]; if (!S?.hide || !S.bodies) return true; const last = Math.min(e.to, S.live?.hold ?? 1e9);
  for (const id of S.hide) { const p = bt.now[id]; if (!p) continue; const a = p[2] * RAD, ax = Math.cos(a), az = -Math.sin(a), h = (p[3] || 0) / 2, x = X(p[1]), z = Z(p[0]); for (const q of S.people || []) if (q.name && !q.only) for (const k of q.track) { if (!k[1] || k[0] > last) continue; const dx = k[1][0] - x, dz = k[1][1] - z, w = clamp(dx * ax + dz * az, -h, h); if (Math.hypot(dx - ax * w, dz - az * w) < 70) return true; } }
  return false;
}
function live_(dt) {
  const bt = ctx.bt(); if (!bt || ctx.touring?.() || !window.Happens) { if (lives) { kept_ = {key: lives.key, t: lives.l.map(e => e.t)}; for (const e of lives.l) e.el.remove(); lives = null; } return null; }
  const key = bt.e.id + ':' + bt.i; if (lives?.key !== key) { if (lives) for (const e of lives.l) e.el.remove(); lives = {key, l: window.Happens(bt.e.id, bt.i).map((e, i) => { const el = tagEl('act3', e.name); el.title = 'Go there and hear it told'; el.onclick = v => { v.stopPropagation(); ctx.visit(e); }; return {...e, el, t: kept_?.key === key ? kept_.t[i] : e.lo, by: false}; })}; }
  let best = null, bd = SEEN; const set_ = bt.k >= 1 && !bt.drag;
  for (const e of lives.l) { const d = Math.hypot(e.x - cam.position.x, e.z - cam.position.z, cam.position.y - Y(e.x, e.z)), by = set_ && d < SEEN * (e.by ? 1.15 : 1) && (e.join ??= joined(e, bt)); if (!set_) e.t = e.lo; else if (calm) e.t = (e.lo + e.to) / 2; else e.t = Math.min(e.to, e.t + dt); e.by = by; if (by && d < bd * 1.15) { bd = d; best = e; } }
  lives.on = best; return best && {live: 1, id: best.id, key: 'live:' + key + best.id, t: best.t, done: best.t >= best.to};
}
function stage_(dt, now) {
  const l_ = live_(dt), c = ctx.cue?.() || l_; if (!c && !(acted && acted.on)) return; if (!window.Scenes) return;
  acted ||= window.Scenes({T, scene, cam, X, Z, H, Y, RAD, clamp, mix, sm01, short, hash, HT, UPV, EX, plain, place1, cloud, heard, bunting, poleG, poleM, squareG, wideG, figure, cloth, tagEl, COL: ctx.COL, calm, FALLT, dissolve, era: () => era, look: () => look});
  const was = acted.held, v = acted.tick(dt, now, c); dirty = true; if (!acted.on) { fly_ = null; return; } if (!v) { fly_ = null; return; }
  if (!was || !fly_ || fly_.key !== c.key) { const gone = mode === 'ground', far_ = gone ? 1e3 : Math.hypot(v.x - aim.x, v.z - aim.z); if (fly_ && was && far_ < 300) fly_ = {key: c.key, t0: now, ms: 2200, x: aim.x, z: aim.z, d: dist, yaw: yawView, p: pitch, v: ve}; else { staging = true; if (gone) { aim.x = me.x + Math.sin(yawView) * 60; aim.z = me.z - Math.cos(yawView) * 60; dist = 70; pitch = 12 * RAD; mode = 'air'; cam.fov = 45; } follow = null; fly_ = {key: c.key, t0: now, ms: clamp(1800 + far_ * .5, 2000, 3800), x: aim.x, z: aim.z, d: dist, yaw: yawView, p: pitch, v: ve}; staging = false; ui(); } glide = null; }
  const f = fly_, k = calm ? 1 : ease(clamp((now - f.t0) / f.ms, 0, 1)), hop = Math.min(1.2, Math.hypot(v.x - f.x, v.z - f.z) / Math.max(f.d, v.d) * .25) * Math.sin(Math.PI * k);
  aim.x = mix(f.x, v.x, k); aim.z = mix(f.z, v.z, k); dist = Math.exp(mix(Math.log(f.d), Math.log(v.d), k)) * (1 + hop); rise_ = (v.up || 0) * k; yawView = f.yaw + short(v.yaw - f.yaw) * k; pitch = mix(f.p, v.p, k); ve = U.ve.value = mix(f.v, 1, k); touched = true;
}

// ---- camera ----
// In the air the camera circles a point on the ground (aim). On the ground it stands at a spot and looks around.
// Things that move or come and go by date, one per file in parts/. Each is a function of the scene's tools and may return {tick(dt, now, state)}. A part that must keep moving calls wake() each tick.
let live = [];
let mode = 'air', W = 1, Hh = 1, yawView = 0, pitch = 40 * RAD, dist = 6000, dirty = true, on = false, glide = null, touched = false, placing = false;
const aim = {x: 0, z: 0}, me = {x: 0, z: 0, up: 0}, free = () => ctx.free();
function place() {
  if (mode === 'air') {
    const y = H(aim.x, aim.z) * ve + (acted?.on && !acted.live ? rise_ : 0), c = Math.cos(pitch) * dist; cam.position.set(aim.x - Math.sin(yawView) * c, y + Math.sin(pitch) * dist, aim.z + Math.cos(yawView) * c);
    // close in, the camera may come down to a man's height, but over the roofs in town
    cam.position.y = Math.max(cam.position.y, H(cam.position.x, cam.position.z) * ve + (dist >= 120 ? 25 : Math.max(acted && acted.held ? 1.5 : 1.6 + dist * .195, era && ctx.then() && era.clearOf(cam.position.x, cam.position.z)[0] !== cam.position.x ? 13 : 0))); cam.up.set(0, 1, 0); cam.lookAt(aim.x, y + (dist < 120 ? 1.1 * (1 - dist / 120) : 0), aim.z);
  } else { cam.position.set(me.x, H(me.x, me.z) * ve + 2.6 + me.up, me.z); cam.rotation.set(pitch, -yawView, 0, 'YXZ'); }
  const v = free(), near_ = mode === 'air' ? dist < 120 ? Math.max(.4, dist * .042) : Math.max(5, dist * .02) : .4; if (cam.near !== near_) cam.near = near_;
  cam.setViewOffset(W, Hh, -(v.l - v.r) / 2, -(v.t - v.b) / 2, W, Hh); cam.updateMatrixWorld();
}
const short = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
function tween(ms, f, then) { glide = {t0: performance.now(), ms: calm ? 1 : ms, f, then}; dirty = true; }
const ease = k => k < .5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
function toAir(x, z, d, yaw = yawView, tilt = 40 * RAD, ms = 1300, then) {
  unfollow();
  const f = {x: aim.x, z: aim.z, d: dist, y: yawView, p: pitch, v: ve}, turn = short(yaw - yawView), hop = Math.min(1.2, Math.hypot(x - f.x, z - f.z) / Math.max(f.d, d) * .25);
  if (mode === 'ground') { Object.assign(f, {x: me.x + Math.sin(yawView) * 60, z: me.z - Math.cos(yawView) * 60, d: 70, p: 12 * RAD}); Object.assign(aim, f); mode = 'air'; cam.fov = 45; }
  tween(ms, k => { aim.x = mix(f.x, x, k); aim.z = mix(f.z, z, k); dist = Math.exp(mix(Math.log(f.d), Math.log(d), k)) * (1 + hop * Math.sin(Math.PI * k)); yawView = f.y + turn * k; pitch = mix(f.p, tilt, k); ve = U.ve.value = mix(f.v, 1.8, k); }, then); ui();
}
// For the stories: fly to a stop, by way of the air when it is far to walk. pose() reads where the camera is, pose(p) puts it back.
function visit([lat, lng], v, hour) {
  stopHour = typeof hour === 'number' ? hour : null; stopDay = ctx.date().slice(0, 10); aimLight(); dirty = true; // a story stop may name its hour
  const x = X(lng), z = Z(lat), p = mode === 'air' ? aim : me, far_ = Math.hypot(x - p.x, z - p.z), ms = clamp(1500 + far_ * .35, 1500, 3600), az = v.stand ?? 0;
  if (v.stand == null) toAir(x, z, v.dist || 1500, (v.yaw || 0) * RAD, clamp((v.pitch ?? 38) * RAD, 8 * RAD, 85 * RAD), ms);
  else if (far_ < 400 && mode === 'ground' || far_ < 60) stand(lat, lng, az, true, v.fov); else toAir(x, z, 420, az * RAD, 26 * RAD, ms, () => stand(lat, lng, az, true, v.fov));
}
const pose = p => { if (!p) return {mode, x: aim.x, z: aim.z, me: {...me}, yaw: yawView, pitch, dist, fov: cam.fov, ve, touched}; glide = null; follow = null; mode = p.mode; aim.x = p.x; aim.z = p.z; Object.assign(me, p.me); yawView = p.yaw; pitch = p.pitch; dist = p.dist; cam.fov = p.fov; ve = U.ve.value = p.ve; touched = p.touched; tuftAt = null; ui(); };
// Fits a set of [lat, lng] points into the part of the window the card leaves free.
function frame(pts, near_ = 1500, tilt) {
  if (!pts.length) return; let a = 1e9, b = -1e9, c = 1e9, d = -1e9; const s = Math.sin(yawView), k = Math.cos(yawView);
  for (const p of pts) { const x = X(p[1]), z = Z(p[0]), r = x * k + z * s, u = -x * s + z * k; a = Math.min(a, r); b = Math.max(b, r); c = Math.min(c, u); d = Math.max(d, u); }
  const v = free(), t = Math.tan(22.5 * RAD) * 2, w = Math.max(200, W - v.l - v.r) / Hh, h = Math.max(200, Hh - v.t - v.b) / Hh, r = (a + b) / 2, u = (c + d) / 2;
  toAir(r * k - u * s, r * s + u * k, clamp(Math.max((b - a) / (t * w), (d - c) * .72 / (t * h)) * (tilt ? 1.12 : 1.22), near_, 16000), yawView, tilt || clamp(pitch, 32 * RAD, 60 * RAD));
}
const bearing = (x, z, a, b) => Math.atan2(a - x, -(b - z));
function stand(lat, lng, az, keep, fov = 52) {
  unfollow();
  let x = clamp(X(lng), near.x0 + 80, near.x1 - 80), z = clamp(Z(lat), near.z0 + 80, near.z1 - 80); if (era && ctx.then() && era.clearOf(x, z)[0] !== x) [x, z] = era.street(x, z);
  const s = fight(), y1 = az != null ? az * RAD : s ? bearing(x, z, s.x, s.z) : bearing(x, z, town.x, town.z);
  if (mode === 'air') { const f = {x: aim.x, z: aim.z, d: dist, y: yawView, p: pitch, v: ve}, turn = short(y1 - yawView), tx = x + Math.sin(y1) * 30, tz = z - Math.cos(y1) * 30;
    tween(2100, k => { const q = Math.min(1, k * 1.6); aim.x = mix(f.x, tx, q); aim.z = mix(f.z, tz, q); dist = Math.exp(mix(Math.log(f.d), Math.log(32), k)); yawView = f.y + turn * k; pitch = mix(f.p, 5 * RAD, k); ve = U.ve.value = mix(f.v, 1, k); }, () => { mode = 'ground'; me.x = x; me.z = z; me.up = 0; pitch = .01; yawView = y1; cam.fov = fov; ve = U.ve.value = 1; touched = !!keep; ui(); });
  } else { const f = {x: me.x, z: me.z, y: yawView, o: cam.fov}, turn = short(y1 - yawView), d = Math.hypot(x - f.x, z - f.z); tween(1500, k => { me.x = mix(f.x, x, k); me.z = mix(f.z, z, k); me.up = Math.min(500, d * .12) * Math.sin(Math.PI * k); yawView = f.y + turn * k; cam.fov = mix(f.o, fov, k); pitch = .01 - .25 * Math.sin(Math.PI * k) * Math.min(1, d / 800); }, () => { me.up = 0; touched = !!keep; }); }
  placing = false; ui();
}
// The middle of what is moving in this step, or of the whole field.
function fight() {
  const bt = ctx.bt(); if (!bt) return null; const c = mode === 'ground' ? cam.position : null; let ps = Object.values(bt.b.ph[bt.i].m).map(m => [X(m.p[1]), Z(m.p[0])]); if (!ps.length) return null;
  if (c) { ps = ps.map(p => [...p, Math.hypot(p[0] - c.x, p[1] - c.z)]).sort((a, b) => a[2] - b[2]); ps = ps.filter(p => p[2] < ps[0][2] * 1.7 + 400); }
  return {x: ps.reduce((s, p) => s + p[0], 0) / ps.length, z: ps.reduce((s, p) => s + p[1], 0) / ps.length};
}
// Where the fighting of this step is: the units that come within 500 m of an enemy part-way through the step or at its end, and those that move up beside them. Of several separate fights the largest is taken, and the others too when they are close enough to share the picture.
function fightPts() {
  const bt = ctx.bt(), M = window.Moves; if (!bt?.plan || !M?.ready) return null; const to = bt.b.at[bt.i], rest = M.rest(bt.b, bt.i), mid = M.at(bt.plan, .5), end = bt.plan.end, ids = Object.keys(to), mv = bt.b.ph[bt.i].m;
  const P = ids.map(id => { const a = (mid[id] || rest[id])?.p, b = (end[id] || rest[id])?.p || to[id]; return {id, side: bt.b.units[id][0], a: a ? [X(a[1]), Z(a[0])] : null, b: [X(b[1]), Z(b[0])], ang: b[2] * RAD, len: b[3], hot: false, g: -1}; });
  for (const p of P) for (const q of P) if (p.side !== q.side && (Math.hypot(p.b[0] - q.b[0], p.b[1] - q.b[1]) < 500 || p.a && q.a && Math.hypot(p.a[0] - q.a[0], p.a[1] - q.a[1]) < 500)) p.hot = true;
  for (const p of P) if (!p.hot && p.id in mv && P.some(q => q.hot && q.g !== -2 && Math.hypot(p.b[0] - q.b[0], p.b[1] - q.b[1]) < 600)) p.g = -2; for (const p of P) if (p.g === -2) { p.hot = true; p.g = -1; }
  const H_ = P.filter(p => p.hot); if (!H_.length) return null; let n = 0;
  for (const p of H_) { if (p.g >= 0) continue; p.g = n; const todo = [p]; while (todo.length) { const c = todo.pop(); for (const q of H_) if (q.g < 0 && Math.hypot(c.b[0] - q.b[0], c.b[1] - q.b[1]) < 900) { q.g = n; todo.push(q); } } n++; }
  const size = g => H_.filter(p => p.g === g).length; let g = 0; for (let i = 1; i < n; i++) if (size(i) > size(g)) g = i;
  const span = l => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of l) { a = Math.min(a, p.b[0]); b = Math.max(b, p.b[0]); c = Math.min(c, p.b[1]); d = Math.max(d, p.b[1]); } return Math.hypot(b - a, d - c); };
  const main = H_.filter(p => p.g === g), use = n > 1 && span(H_) < Math.max(span(main), 700) * 1.4 ? H_ : main, out = [];
  for (const p of use) { const c = Math.cos(p.ang) * p.len / 2, s = -Math.sin(p.ang) * p.len / 2; out.push(geo(p.b[0] + c, p.b[1] + s), geo(p.b[0] - c, p.b[1] - s)); if (p.a) out.push(geo(p.a[0], p.a[1])); }
  return out;
}
// Frames the fighting from as near as holds it all. False when no one is engaged in this step.
function focus() { const p = on && mode === 'air' && !ctx.touring?.() && fightPts(); if (!p) return false; frame(p, 500, 31 * RAD); return true; }
// ---- following the fighting ----
// The camera comes down to some 200 m from the unit where most is happening, low and off one flank, and stays with it. It changes its subject no more often than every eight seconds or so, and gives way at once to the user's hand.
let follow = null, hinted = false;
function sight(u, a, b) { // how much stands in the way of seeing this unit from that side: woods and rising ground along the line of sight
  let dx = u.ax * a + u.fx * b, dz = u.az * a + u.fz * b; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const D = clamp(80 + u.len * .1, 110, 170), y0 = H(u.x, u.z); let bad = 0;
  for (let i = 1; i <= 10; i++) { const t = i / 10, x = u.x - dx * D * .97 * t, z = u.z - dz * D * .97 * t, y = y0 + 1 + t * D * .2; if (H(x, z) > y - 2) bad += 3; else if (terr && terr.wood(x, z) > .3 && y - H(x, z) < 20) bad += 1; }
  return [bad, Math.atan2(dx, -dz)];
}
function watch(id, pin) {
  const u = units[id]; if (!u || u.x == null) return false; let best = null;
  for (const [a, b] of [[.75, .65], [-.75, .65], [0, 1], [.9, .15], [-.9, .15], [.75, -.5], [-.75, -.5]]) { const [bad, yaw] = sight(u, a, b), cost = bad + Math.abs(short(yaw - yawView)) * .25 + (b < .5 ? 1 : 0) + (a ? 0 : .6); if (!best || cost < best.cost) best = {cost, a, b}; }
  follow = {id, pin: !!pin, t: performance.now(), a: best.a, b: best.b, name: ctx.bt()?.b.units[id]?.[1] || ''}; glide = null; if (mode === 'ground') { aim.x = me.x + Math.sin(yawView) * 60; aim.z = me.z - Math.cos(yawView) * 60; dist = 70; pitch = 12 * RAD; mode = 'air'; cam.fov = 45; }
  hinted = true; tip3.hidden = true; ui(); return true;
}
// How much is going on at a unit, less what it costs to go there: the view does not fly from one end of the field to the other for it.
const farOff = d => d / 1400 + Math.max(0, d - 3500) / 400, heatOf = (id, u) => u.x == null ? -9 : u.heat - (terr && terr.wood(u.x, u.z) > .5 ? 2.5 : 0) - farOff(Math.hypot(u.x - aim.x, u.z - aim.z));
function hottest(not) { let best = null, bh = -8; for (const id in units) { if (id === not) continue; const h = heatOf(id, units[id]); if (h > bh) { bh = h; best = id; } } return best; }
function unfollow() { fz = 1; if (acted && !staging) { if (acted.letgo()) ctx.letgo?.(); } if (!follow) return; follow = null; ui(); }
function nextUnit() { // another unit that is engaged: the next one down the list by how much is going on
  const l = Object.keys(units).filter(id => units[id].x != null).sort((a, b) => heatOf(b, units[b]) - heatOf(a, units[a])), hot = l.filter(id => units[id].heat >= 1.5), from = hot.length > 1 ? hot : l, i = from.indexOf(follow?.id); if (from.length) watch(from[(i + 1) % from.length], true);
}
function chase(dt, now) {
  if (!follow) return; const bt = ctx.bt(); if (!bt || !on) return unfollow(); if (!bt.life && slowZ !== 1) { if (fz === slowZ) fz = 1; slowZ = 1; }
  let u = units[follow.id]; const age = now - follow.t;
  if (!u || u.x == null || !follow.pin && age > (LX ? 45000 : 8500)) { const b = hottest(); if (b && b !== follow.id && (!u || u.x == null || heatOf(b, units[b]) > heatOf(follow.id, u) + 1.5 && (LX || age > 8500 + 10 * Math.hypot(units[b].x - aim.x, units[b].z - aim.z)))) /* the farther off, the longer it stays with the men it has */ { if (!watch(b)) return; u = units[b]; } else if (!u || u.x == null) return; }
  let dx = u.ax * follow.a + u.fx * follow.b, dz = u.az * follow.a + u.fz * follow.b; const l = Math.hypot(dx, dz) || 1, D = clamp(80 + u.len * .1, 110, 170) * fz, ahead = 10 * Math.min(1, fz), ty = Math.atan2(dx / l, -dz / l), off = -Math.sign(follow.a) * Math.min(u.len * .2, 110), mid = Math.hypot(u.cx - u.x, u.cz - u.z) < 40, tx = mid ? u.x + u.fx * ahead + u.ax * off : u.cx, tz = mid ? u.z + u.fz * ahead + u.az * off : u.cz, r = calm ? 1 : 1 - Math.exp(-dt * (2.6 + 1.4 * clamp((Math.hypot(tx - aim.x, tz - aim.z) - 400) / 1000, 0, 1)));
  const ox = aim.x, oz = aim.z, od = dist, oy = yawView, op = pitch; const gap = Math.hypot(tx - aim.x, tz - aim.z), far_ = clamp((gap - 120) / 1500, 0, 1); // going to a unit that is far off, it rises to see the way and comes down as it arrives
  aim.x += (tx - aim.x) * r; aim.z += (tz - aim.z) * r; dist = Math.exp(mix(Math.log(dist), Math.log(D + far_ * 900), r)); yawView += short(ty - yawView) * r; pitch += ((17 + far_ * 18) * RAD - pitch) * r; if (ve !== 1.8) ve = U.ve.value = Math.abs(ve - 1.8) < .01 ? 1.8 : mix(ve, 1.8, r);
  if (Math.abs(aim.x - ox) + Math.abs(aim.z - oz) > .02 || Math.abs(dist - od) > .05 || Math.abs(yawView - oy) + Math.abs(pitch - op) > 1e-4) dirty = true;
}
function hint() { if (hinted) return; hinted = true; tip3.hidden = false; setTimeout(() => { tip3.hidden = true; }, 14000); }
// Called at every battle step: set the hour, and move or turn toward the action.
function step(pts, camera) {
  aimLight();
  { const d = ctx.date().slice(0, 10), turned = era?.date(d), dry_ = d === DRY; if ((turned || dry_ !== !!dried) && ctx.then()) { dried = dry_; paintWide(); } }
  for (const s of spots) if (LATER[s.p.id] || s.p.later) { const t = s.p.later ? nameOn(s.p, ctx.date()) : s.p.n + (ctx.date().slice(0, 7) < LATER[s.p.id] ? `, not built until ${LATER[s.p.id].slice(0, 4)}` : ''); if (s.el.lastChild.data !== t) s.el.lastChild.data = t; }
  dirty = true; ui(); if (on && ctx.bt() && mode === 'air' && !ctx.touring?.()) hint(); if (!camera || !on) return;
  if (mode === 'air') { if (!follow && !glide?.then) focus() || frame(pts); } else if (!touched && !glide) { const s = fight(); if (s) { const f = yawView, t = short(bearing(me.x, me.z, s.x, s.z) - f), p = pitch; tween(1100, k => { yawView = f + t * k; pitch = mix(p, .01, k); }); } }
}
function pick(cx, cy) { // where on the ground is the mouse?
  const r = canvas.getBoundingClientRect(); pv.set((cx - r.left) / W * 2 - 1, 1 - (cy - r.top) / Hh * 2, .5).unproject(cam).sub(cam.position).normalize();
  const c = cam.position, d = pv.clone(); let a = 0, st = mode === 'air' ? dist * .01 : 2;
  for (let t = st; t < 45000; t += st, st *= 1.015) { const x = c.x + d.x * t, z = c.z + d.z * t; if (c.y + d.y * t < Y(x, z)) { let b = t; for (let i = 0; i < 16; i++) { const m = (a + b) / 2; c.y + d.y * m < Y(c.x + d.x * m, c.z + d.z * m) ? b = m : a = m; } return [c.x + d.x * b, c.z + d.z * b, b]; } a = t; }
  return null;
}
function pickPlace(p) { // a house with a story under the mouse? Uses the ray pick() left in pv, as far as the ground it hit.
  const c = cam.position, d = pv, far = p ? p[2] : 900, q = d.x * d.x + d.z * d.z; let best = null, bt_ = far;
  for (const s of spots) {
    if (!s.p.hit) continue; const m = era && ctx.then() && era.marks.find(m => m.twin === s), x = m ? m.x : s.x, z = m ? m.z : s.z, r = s.p.hit;
    const t0 = q > 1e-9 ? ((x - c.x) * d.x + (z - c.z) * d.z) / q : 0, e = Math.hypot(c.x + d.x * t0 - x, c.z + d.z * t0 - z); if (e > r) continue;
    const h = q > 1e-9 ? Math.sqrt((r * r - e * e) / q) : far, a = Math.max(0, t0 - h), b = Math.min(far, t0 + h); if (a > b) continue;
    if (Math.min(c.y + d.y * a, c.y + d.y * b) < Y(x, z) + (m ? m.h : 9) * (1 + (ve - 1) * .5) + 1 && a < bt_) { best = s.p; bt_ = a; }
  }
  return best;
}
function pickUnit(cx, cy) {
  const r = canvas.getBoundingClientRect(), x = cx - r.left, y = cy - r.top; let best = null, bd = 18;
  for (const id in units) { const u = units[id], e = [-1, 1].map(s => { const a = u.x + u.ax * u.len / 2 * s, b = u.z + u.az * u.len / 2 * s; return screen(a, Y(a, b) + u.s, b); }); if (!e[0] || !e[1]) continue;
    const dx = e[1].x - e[0].x, dy = e[1].y - e[0].y, k = clamp(((x - e[0].x) * dx + (y - e[0].y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(e[0].x + dx * k - x, e[0].y + dy * k - y); if (d < bd) { bd = d; best = id; } }
  return best;
}
const NEARBY = 9; // the closest the camera comes to what it looks at, in metres: a few men fill the window
const keep = () => { aim.x = clamp(aim.x, near.x0 + 1500, near.x1 - 1500); aim.z = clamp(aim.z, near.z0 + 1500, near.z1 - 1500); };
// While following a unit, zooming brings the camera nearer to it or farther off and keeps following; far enough out, it lets go.
let fz = 1;
let slowZ = 1; // the nearness action() chose for slow motion; given up again when slow motion ends, unless the viewer has zoomed since
const zoomFollow = k => { if (!follow) return false; const n = fz * k; if (n > 4) return false; fz = Math.max(.07, n); glide = null; dirty = true; return true; };
const zoom = (k, cx, cy) => {
  if (zoomFollow(k)) return; unfollow(); glide = null; dirty = true;
  if (mode === 'ground') { cam.fov = clamp(cam.fov * k, 2.5, 70); touched = true; return ui(); }
  const p = cx != null && k < 1 && pick(cx, cy), n = clamp(dist * k, NEARBY, 22000), f = 1 - n / dist; dist = n; if (p) { aim.x += (p[0] - aim.x) * f; aim.z += (p[1] - aim.z) * f; } keep();
};
const turn = (a, b = 0) => { unfollow(); glide = null; dirty = true; touched = true; yawView += a; pitch = mode === 'air' ? clamp(pitch + b, 8 * RAD, 85 * RAD) : clamp(pitch + b, -1.2, 1.2); };
function move(r, f) { // right and forward, in metres
  unfollow(); glide = null; dirty = true; const s = Math.sin(yawView), c = Math.cos(yawView), o = mode === 'air' ? aim : me; o.x += r * c + f * s; o.z += r * s - f * c;
  if (o === me) { me.x = clamp(me.x, near.x0 + 80, near.x1 - 80); me.z = clamp(me.z, near.z0 + 80, near.z1 - 80); if (era && ctx.then()) [me.x, me.z] = era.clearOf(me.x, me.z); } else keep();
}
const pts = new Map(); let down = null, pinch = 0;
canvas.onpointerdown = e => { canvas.setPointerCapture(e.pointerId); pts.set(e.pointerId, e); down = {x: e.clientX, y: e.clientY, b: e.button, moved: pts.size > 1}; canvas.focus({preventScroll: true}); };
canvas.onpointermove = e => {
  const was = pts.get(e.pointerId); if (!was) return; const dx = e.clientX - was.clientX, dy = e.clientY - was.clientY; pts.set(e.pointerId, e);
  if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) down.moved = true; if (!down.moved) return;
  if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) zoom(pinch / d); pinch = d; turn(-dx * .002, 0); return; }
  if (mode === 'ground') return turn(-dx * cam.fov * RAD / Hh, dy * cam.fov * RAD / Hh);
  if (down.b === 2 || e.ctrlKey || e.shiftKey) return turn(-dx * .005, dy * .004);
  const m = dist * 2 * Math.tan(22.5 * RAD) / Hh; move(-dx * m, dy * m / Math.max(.35, Math.sin(pitch)));
};
canvas.onpointerup = canvas.onpointercancel = e => {
  pts.delete(e.pointerId); pinch = 0; if (e.type === 'pointercancel' || !down || down.moved || down.b) return;
  const p = pick(e.clientX, e.clientY); if (placing) { if (p) stand(...geo(p[0], p[1])); return; }
  const h = pickPlace(p), u = pickUnit(e.clientX, e.clientY); u ? ctx.unitTip(u) : h ? ctx.place(h) : ctx.click(p && inside(near, p[0], p[1]) ? geo(p[0], p[1]) : null);
};
canvas.oncontextmenu = e => e.preventDefault();
canvas.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY * (e.deltaMode ? 20 : 1), -160, 160) * .0016), e.clientX, e.clientY); }, {passive: false});
const held = new Set();
canvas.onkeydown = e => { const k = e.key.toLowerCase(); if (k === '+' || k === '=') zoom(.8); else if (k === '-') zoom(1.25); else if (/^(arrow|[wasdqe]$)/.test(k) && !e.ctrlKey && !e.metaKey) { held.add(k); e.preventDefault(); } };
addEventListener('keyup', e => held.delete(e.key.toLowerCase())); canvas.onblur = () => held.clear();
function keys(dt) {
  if (!held.size) return; const h = (...k) => k.some(x => held.has(x)) ? 1 : 0, gnd = mode === 'ground', v = (gnd ? 22 : dist * .7) * dt, side = h('arrowright') - h('arrowleft');
  if (gnd) { move((h('d') - h('a')) * v, (h('arrowup', 'w') - h('arrowdown', 's')) * v); if (side || h('q', 'e')) turn((side + h('e') - h('q')) * 1.1 * dt * cam.fov / 58); }
  else { move((side + h('d') - h('a')) * v, (h('arrowup', 'w') - h('arrowdown', 's')) * v); if (h('q', 'e')) turn((h('e') - h('q')) * 1.1 * dt); }
}

// ---- buttons ----
const pad = document.createElement('div'); pad.id = 'pad3';
const I = d => `<svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2.2">${d}</svg>`;
pad.innerHTML = `<button data-c="follow" aria-pressed="false" hidden title="Go down beside the unit where most is happening and stay with it">Follow the fighting</button><button data-c="next" hidden title="Follow another unit that is engaged">Next unit</button><button data-c="mode"></button><div><button data-c="l" aria-label="Turn left" title="Turn left">${I('<path d="M5 9a6 6 0 1 1 1 6M5 3v6h6"/>')}</button><button data-c="n" aria-label="Face north" title="Face north"><svg id="needle" width="22" height="22" viewBox="0 0 22 22"><path d="M11 1l5 10H6z" fill="#c8453c"/><path d="M11 21l5-10H6z" fill="currentColor" opacity=".55"/></svg></button><button data-c="r" aria-label="Turn right" title="Turn right">${I('<path d="M15 9a6 6 0 1 0-1 6M15 3v6H9"/>')}</button><button data-c="+" aria-label="Closer" title="Closer">${I('<path d="M10 3v14M3 10h14"/>')}</button><button data-c="-" aria-label="Farther" title="Farther">${I('<path d="M3 10h14"/>')}</button></div>`;
const say = document.createElement('div'); say.id = 'say3'; const credit = document.createElement('div'); credit.id = 'credit3'; credit.textContent = '© OpenStreetMap contributors, Overture Maps · Terrain: Mapzen, USGS';
const tip3 = document.createElement('div'); tip3.id = 'tip3'; tip3.hidden = true; tip3.textContent = 'Follow the fighting to see the men up close.';
box.append(pad, say, credit, tip3); const needle = pad.querySelector('#needle');
// When the note wraps onto more lines (a narrow window), the hour and weather note above it moves up by as much, so that neither covers the other.
if (window.ResizeObserver) new ResizeObserver(() => { sky3.style.bottom = say.offsetHeight > 40 ? say.offsetHeight + 19 + 'px' : ''; }).observe(say);
// How the 3D view is drawn. "Classic" is the first, plain drawing, all of it in this file. High, Medium and Low are the richer one (look.js, look-models.js, post.js), fetched the first time it is wanted.
// Left on automatic, the machine is tried for a moment when the 3D view first opens and the best level it keeps up with is chosen; a machine that draws without a graphics card gets Classic at once.
const look3 = document.createElement('div'); look3.id = 'look3'; look3.style.cssText = 'position:absolute;right:12px;top:calc(var(--chipsb, 56px) + 4px);display:flex;gap:6px;align-items:center';
look3.innerHTML = '<select data-c="gfx" aria-label="Graphics" title="How richly the 3D view is drawn. High needs a fair graphics card; Classic is the plain drawing and runs anywhere." style="height:34px;border:0;border-radius:6px;padding:0 8px;background:#14191cd0;color:#fff;font:600 13px \'Public Sans\',sans-serif;box-shadow:0 2px 8px #0003"><option value="auto">Graphics: automatic</option><option value="high">Graphics: High</option><option value="medium">Graphics: Medium</option><option value="low">Graphics: Low</option><option value="classic">Graphics: Classic</option></select>'; box.append(look3);
const gfxSel = look3.firstChild, wxBtn = document.createElement('button'); wxBtn.dataset.c = 'wx'; wxBtn.style.cssText = "height:34px;border:0;border-radius:6px;padding:0 10px;font:600 13px 'Public Sans',sans-serif;box-shadow:0 2px 8px #0003;cursor:pointer"; look3.prepend(wxBtn);
function wxTell() { wxBtn.textContent = wxOff ? 'Weather: off' : 'Weather: on'; wxBtn.setAttribute('aria-pressed', !wxOff); wxBtn.title = wxOff ? 'Fog, rain and darkness are cleared so that the troops can be seen. Click to show the hour and weather as they were recorded.' : 'Fog, rain and darkness are drawn as they were recorded. Click to clear them and see the troops.'; wxBtn.style.background = wxOff ? '#fff' : '#14191cd0'; wxBtn.style.color = wxOff ? '#14191c' : '#fff'; }
wxBtn.onclick = () => { wxOff = !wxOff; kept('wx', wxOff ? 'off' : null); wxTell(); aimLight(); light.d = ''; dirty = true; };
const GFX = {high: 'High', medium: 'Medium', low: 'Low', classic: 'Classic'}, gfx = {want: 'auto', why: ''};
const kept = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); v === null ? sessionStorage.removeItem(k) : sessionStorage.setItem(k, v); } catch (e) {} return null; };
const software = () => { try { const e = gl.getContext().getExtension('WEBGL_debug_renderer_info'), r = e ? gl.getContext().getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; return /swiftshader|llvmpipe|software|basic render/i.test(r); } catch (e) { return false; } };
wxOff = kept('wx') === 'off'; wxTell();
const gfxNow = () => look ? look.quality() : 'classic';
function gfxTell() { const now = gfxNow(); gfxSel.options[0].textContent = 'Graphics: ' + GFX[now] + (look && look.probing ? ' (trying)' : ' (automatic)'); gfxSel.value = gfx.want; box.dataset.gfx = now; }
// probed(level): look.js has finished trying the machine. 'classic' means even Low was too slow.
function probed(level) { if (gfx.want !== 'auto') return; kept('gfx-auto', level); if (level === 'classic') newLook(false); gfxTell(); }
function setGfx(want, quiet) {
  if (!GFX[want]) want = 'auto'; gfx.want = want; if (!quiet) { kept('gfx', want); if (want === 'auto') kept('gfx-auto', null); }
  let level = want; if (want === 'auto') { level = kept('gfx-auto'); if (!GFX[level]) level = software() ? (kept('gfx-auto', 'classic'), gfx.why = 'no graphics card', 'classic') : 'probe'; }
  return (level === 'classic' ? newLook(false) : newLook(true, level)).then(v => { gfxTell(); return v; });
}
const lookKit = () => ({T, gl, scene, cam, canvas, box, look3, U, MIST, sky, rain, sunL, ambL, smoke, tufts, TROOPS, CLOSE, units, H, Y, X, Z, RAD, clamp, mix, hash, HT, GROUND: FRAG, calm, ctx, wake: () => { dirty = true; }, tell: gfxTell, probed, get era() { return era; }, get terr() { return terr; }, get mode() { return mode; }, get dist() { return dist; }, get aim() { return aim; }, get ve() { return ve; }, get light() { return light; }, get month() { return goal.m; }, get clock() { return acted && acted.drawing ? acted.clock : tbLast; }, get life() { return acted && acted.drawing ? 1 : LX; }, get teamTrot() { return acted && acted.drawing ? false : teamTrot; }, get ratio() { return ratio; }, get W() { return W; }, get H2() { return Hh; }});
let lookOn = false;
function newLook(v, q) {
  lookOn = !!v; dirty = true;
  if (!v) { if (look) { look.off(); look = null; } return Promise.resolve(false); }
  lookWait ||= ['post.js', 'look-models.js', 'look.js'].reduce((p, f) => p.then(() => new Promise((y, n) => { const s = document.createElement('script'); s.src = f + '?v=aebec8bd7e'; s.onload = y; s.onerror = n; document.head.append(s); })), Promise.resolve());
  return lookWait.then(() => { if (!lookOn) return false; lookObj ||= window.Look(lookKit()); look = lookObj; look.on(q); dirty = true; return true; }).catch(e => { console.warn(e); lookOn = false; look = null; lookWait = null; if (gfx.want === 'auto') kept('gfx-auto', 'classic'); return false; });
}
gfxSel.onchange = () => setGfx(gfxSel.value);
// What the address asks for (the tests use these): ?graphics=high, medium, low, classic, auto, or probe to try the machine even without a graphics card. ?look=new&quality=... is the older spelling.
function gfxStart() { const q = location.search, g = (q.match(/[?&]graphics=(\w+)/) || [])[1], old = /[?&]look=new\b/.test(q) ? (q.match(/[?&]quality=(\w+)/) || [])[1] || 'probe' : /[?&]look=classic\b/.test(q) ? 'classic' : null, forced = g || old;
  if (forced === 'probe') { gfx.want = 'auto'; return newLook(true, 'probe').then(gfxTell); }
  return setGfx(forced || kept('gfx') || 'auto', true); }
const smooth = (a, b) => { unfollow(); const f = yawView; tween(450, k => { yawView = f + a * k; }); touched = true; };
pad.onclick = e => { const c = e.target.closest('button')?.dataset.c; if (!c) return;
  if (c === 'mode') { if (mode === 'ground') { const f = ctx.frame(); f ? frame(f) : toAir(me.x, me.z, 3000, yawView, 34 * RAD, 1500); } else { placing = !placing; ui(); } }
  if (c === 'l') smooth(-Math.PI / 6); if (c === 'r') smooth(Math.PI / 6); if (c === 'n') smooth(short(-yawView));
  if (c === 'follow') { if (follow) unfollow(); else { const b = hottest(); if (b) watch(b); } }
  if (c === 'next') nextUnit();
  if (c === '+' || c === '-') { if (zoomFollow(c === '+' ? .62 : 1.6)) return; unfollow(); const k = c === '+' ? .62 : 1.6, d = dist, f = cam.fov; mode === 'air' ? tween(350, q => { dist = clamp(d * k ** q, NEARBY, 22000); }) : tween(350, q => { cam.fov = clamp(f * k ** q, 2.5, 70); touched = true; }); } };
let hintT = 0;
function ui() {
  const g = mode === 'ground'; pad.querySelector('[data-c=mode]').textContent = g ? 'Back to the air' : placing ? 'Cancel' : 'Stand on the ground'; canvas.classList.toggle('placing', placing); box.classList.toggle('gnd', g);
  const fb = pad.querySelector('[data-c=follow]'), nb = pad.querySelector('[data-c=next]'), battle = !!ctx.bt(); if (follow && !battle) follow = null; fb.hidden = !battle; nb.hidden = !follow; fb.setAttribute('aria-pressed', !!follow); if (!battle) tip3.hidden = true;
  if (placing) say.textContent = 'Click the spot where you want to stand.'; else if (follow) say.textContent = `Following ${follow.name}${follow.name.endsWith('.') ? '' : '.'} Scroll to zoom. Drag the view to take over.`; else if (!g) say.textContent = 'Drag to move. Right-drag to turn. Scroll to zoom.'; ctx.changed?.(); dirty = true;
}

// ---- drawing ----
function size() { W = stage.clientWidth; Hh = stage.clientHeight; gl.setPixelRatio(ratio); gl.setSize(W, Hh, false); cam.aspect = W / Hh; RAIN.res.value.set(W * ratio, Hh * ratio); dirty = true; }
let last = 0, slow = 0, raf = 0, frames = 0, drift_ = 0;
function draw(now) {
  raf = on ? requestAnimationFrame(draw) : 0; const real = now - last, dt = Math.min(.1, real / 1000); last = now; keys(dt);
  chase(dt, now); stage_(Math.min(.4, real / 1000), now);
  if (glide) { const g = glide, k = clamp((now - g.t0) / g.ms, 0, 1); g.f(ease(k)); dirty = true; if (k === 1 && glide === g) { glide = null; g.then?.(); } }
  else if (drift_ && !pts.size && !held.size) { yawView += drift_ * dt; dirty = true; } // a story being played turns the view slowly
  const run = ctx.bt(), ticking = run && run.hour != null && run.k < 1; if (ticking || run && run.hour != null && run.i === draw.i) { goal.h = run.hour; const w = wxAt(goal.d, goal.h); goal.fog = w.fog; goal.cloud = w.cloud; goal.rain = w.rain; } if (run && acted?.on && !acted.live && acted.hour != null) goal.h = acted.hour; // the battle clock moves the sun; in steps of a few minutes, so the ground is not relit every frame
  if (Math.abs(light.h - goal.h) > (ticking ? .06 : .01) || Math.abs(light.fog - goal.fog) + Math.abs(light.cloud - goal.cloud) + Math.abs(light.rain - goal.rain) > .005 || light.d !== goal.d || (light.fog > .01 && wasMode !== mode)) { const k = calm || ticking || light.d !== goal.d ? 1 : Math.min(1, dt * 1.6); light.h += (goal.h - light.h) * k; light.fog += (goal.fog - light.fog) * k; light.cloud += (goal.cloud - light.cloud) * k; light.rain += (goal.rain - light.rain) * k; light.d = goal.d; setLight(); tellSky(); tuftAt = null; dirty = true; }
  if (ticking && run.life) tellSky(); // in slow motion the hour is told to the second
  if (light.fog > .01) { const p = mode === 'air' ? aim : me, y = (H(p.x, p.z) + 5) * ve; MIST[1] = MIST[3] && !calm ? MIST[1] + (y - MIST[1]) * Math.min(1, dt * 1.2) : y; MIST[3] = 1; } else MIST[3] = 0;
  if (rain.visible && !calm) { RAIN.t.value = now / 1000 % 1000; dirty = true; }
  const bt = ctx.bt(); if (!dirty && !(look && look.live()) && !(bt && !calm) && !marching && !(bt && bt.i !== draw.i) && !Object.keys(units).length === !bt) return;
  draw.i = bt?.i; const was = dirty; dirty = false; wave.value = calm ? 0 : now / 1000;
  place(); lod(); paintSpot(); crispen(); if (look) look.begin(dt, now); troops(dt, now); smokes(); plant(); if (era?.group.visible) era.update(cam, mode, Object.values(units), goal.m, light.night, cam.position.y - H(cam.position.x, cam.position.z) * ve); for (const p of live) p.tick?.(dt, now, {mode, ve, light, units: Object.values(units), then: ctx.then(), date: ctx.date().slice(0, 10), bt, calm, acted: !!(acted && acted.on)}); look ? look.render(dt, now) : gl.render(scene, cam); labels(was, now); if (was || marching) ctx.moved(); frames++;
  if (real > 45 && real < 500) { if (++slow > 25 && ratio > .7) { ratio = Math.max(.7, ratio * .75); slow = 0; size(); look ? look.render(0, now) : gl.render(scene, cam); } } else slow = Math.max(0, slow - 1);
}
function open(lat, lng, d) { follow = null; on = true; box.hidden = false; size(); ve = U.ve.value = 1.8; mode = 'air'; cam.fov = 45; pitch = 75 * RAD; yawView = 0; glide = null; placing = false; aim.x = X(lng); aim.z = Z(lat); dist = d; keep(); last = performance.now(); step([], false); Object.assign(light, {h: goal.h, fog: goal.fog, cloud: goal.cloud, rain: goal.rain, d: ''}); ui(); if (!raf) raf = requestAnimationFrame(draw); }
function close() { on = false; acted?.end(); fly_ = null; box.hidden = true; cancelAnimationFrame(raf); raf = 0; held.clear(); const p = mode === 'air' ? aim : me; return {at: geo(p.x, p.z), dist: mode === 'air' ? dist : 3000}; }
addEventListener('resize', () => on && size());
const pic = src => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = src; });
const ready = Promise.all([pic('hills.png'), pic('ridges.png'), ctx.rows]).then(([a, b, r]) => { near = today = readGrid(a, NEAR); far = readGrid(b, FAR); rows = r; buildGround(); setLight(); return loadEra().catch(e => console.warn(e)); }).then(landscape).then(gfxStart);
// The picture as it is fades into the new one: used when slow motion goes on or off or the clock jumps, since then the men are at other motions than a moment before.
let veil = null; function dissolve() {
  if (!on || calm) return; try { look ? look.render(0, performance.now()) : gl.render(scene, cam); veil ||= Object.assign(document.createElement('canvas'), {id: 'veil3'}); veil.width = canvas.width / 2; veil.height = canvas.height / 2; veil.getContext('2d').drawImage(canvas, 0, 0, veil.width, veil.height); } catch (e) { return; }
  veil.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:1;transition:none'; canvas.after(veil); void veil.offsetWidth; veil.style.transition = 'opacity .55s'; veil.style.opacity = 0; clearTimeout(veil.t); veil.t = setTimeout(() => veil.remove(), 650);
}
// Slow motion has gone to a moment when unit id does something (app.js): from the air the camera goes to it and follows it; on the ground it turns that way if it is near enough to be seen.
// In slow motion single men can be watched, so the view comes nearer than for a whole line.
function action(id) { if (!on || ctx.touring?.()) return; requestAnimationFrame(() => requestAnimationFrame(() => { const u = units[id]; if (!on || !u || u.x == null) return; if (mode === 'air') { watch(id); const near = ctx.bt()?.life === 1 ? .42 : ctx.bt()?.life === 5 ? .6 : 1; if (fz === 1 || fz === slowZ) fz = slowZ = near; return; } const d = Math.hypot(u.x - me.x, u.z - me.z); if (d < 2500) { const f = yawView, t = short(bearing(me.x, me.z, u.x, u.z) - f); tween(900, k => { yawView = f + t * k; }); } })); }
return {ready, open, close, dissolve, action, visit, lit: hour => { stopHour = typeof hour === 'number' ? hour : null; stopDay = ctx.date().slice(0, 10); aimLight(); dirty = true; }, pose, frame, stand, step, old, focus, follow: v => v === false ? unfollow() : typeof v === 'string' ? watch(v, true) : watch(hottest()), next: nextUnit, get following() { return follow ? follow.id : null; }, get on() { return on; }, get mode() { return mode; }, get frames() { return frames; }, loud: () => performance.now() - lastShot < 4000,
  newLook, graphics: v => v ? setGfx(v) : gfxNow(), landscape, tilt: () => toAir(aim.x, aim.z, dist, yawView, 38 * RAD, 1400), refresh: () => { dirty = true; }, gliding: () => !!glide || !!(!calm && fly_ && acted?.held && performance.now() - fly_.t0 < fly_.ms * .8), get acted() { return acted; }, get lives() { return lives; }, /* somebody is watching a scene that is not over: the battle waits for it */ get watched() { return !calm && !!lives?.on && lives.on.t < lives.on.to; }, drift: r => { drift_ = calm ? 0 : r || 0; },
  at: (lat, lng) => { const x = X(lng), z = Z(lat); return screen(x, Y(x, z), z); }, behind: id => { const u = units[id];
    // With a battery, stand a few steps behind one gun and look along the row; with a line of men, stand well back.
    if (u?.guns) { const n = clamp(Math.floor(u.len / 4.4) + 1, 2, u.guns), w = (n % 2 ? 0 : u.len / (n - 1) / 2) + 5, c = -.6; return [geo(u.x + u.ax * w - u.fx * 8, u.z + u.az * w - u.fz * 8), Math.atan2(u.fx + u.ax * c, -(u.fz + u.az * c)) / RAD]; }
    return u && [geo(u.x - u.fx * 45, u.z - u.fz * 45), Math.atan2(u.fx, -u.fz) / RAD]; },
  _: {cam, units, acts, sight: {screened, Y}, get look() { return look; }, get light() { return light; }, get era() { return era; }, get terr() { return terr; }, crowd: {TROOPS, CLOSE, PP, PA, get dots() { return pn; }, get bursts() { return shells; }}, fallenLife: j => { const bt = ctx.bt(); return fallenLife(bt, j === bt.i ? bt.plan : window.Moves.plan(bt.b, j), j); }, fallen: j => { const bt = ctx.bt(); return fallen(bt, j === bt.i ? bt.plan : window.Moves.plan(bt.b, j), j); }, REC, get tnow() { return TNOW; }, get guns() { const o = []; for (let g = 0; g < nearGuns.length; g += 3) o.push([nearGuns[g], nearGuns[g + 1]]); return o; }, set idle(v) { idleFix = v; dirty = true; }, set seen(a) { seenBy = a; }, set seenAll(a) { seenAll = a; }, get life() { return LX; }, get gunLog() { return gunLog; }, set gunLog(v) { gunLog = v; dirty = true; }, get clock() { return tbLast; }, get laid() { return laid; }, get hits() { return Array.from(HITS.subarray(0, hits * 5)); }, set: o => { if ('yaw' in o) yawView = o.yaw * RAD; if ('pitch' in o) pitch = o.pitch * RAD; if ('dist' in o) dist = o.dist; if ('fov' in o) cam.fov = o.fov; glide = null; dirty = true; }, H, X, Z, gl}};
}
