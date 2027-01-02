{
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const DAY = 864e5, num = d => Date.parse(d + 'T00:00:00Z') / DAY;
const long = n => new Date(n * DAY).toLocaleDateString('en-US', {timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric'});
const T0 = num('1861-04-17'), T1 = num('1865-04-09');
const SIDE = {u: 'Held by the Union', c: 'Held by the Confederates', n: 'Between the lines'};
const COL = {u: '#1f4c8c', c: '#a5322c', n: '#66675a'};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = () => innerWidth <= 820;
EVENTS.forEach(e => e.t0 = num(e.d));
const P = Object.fromEntries(PLACES.map(p => [p.id, p]));
let day = num('1862-05-25'), ev = null, playing = 0, pin = null, pinned = null, land = null, tour = null, hot = [], then = false, then3 = true, streets = [], addr = [], dem = null;

// ---- map ----
const B = L.latLngBounds([39.075, -78.29], [39.29, -78.03]);
const map = L.map('map', {zoomControl: false, minZoom: 11, maxZoom: 20, maxBounds: B.pad(.12), maxBoundsViscosity: .8, zoomSnap: .25, preferCanvas: true});
map.attributionControl.setPrefix(false).addAttribution('© OpenStreetMap contributors, Overture Maps · National Address Database · Terrain: Mapzen, USGS');
map.setView([39.178, -78.172], 13);
L.imageOverlay('relief.jpg', [[39, -78.42], [39.36, -77.95]]).addTo(map);
for (const [n, z] of [['roads', 410], ['old', 420], ['arrows', 610], ['names', 620]]) { map.createPane(n).style.zIndex = z; map.getPane(n).style.pointerEvents = 'none'; }
const roadsR = L.canvas({pane: 'roads', padding: .3}), arrowsR = L.svg({pane: 'arrows', padding: .6});
const LK = {}, PIKES = [[/^(Martinsburg Pike|Valley Avenue|Valley Pike)$/, 'Valley Pike'], [/^Berryville (Pike|Avenue)$/, 'Berryville Pike'], [/^Front Royal Pike$/, 'Front Royal Road'], [/^Millwood (Pike|Avenue)$/, 'Millwood Road'], [/^Cedar Creek Grade$/, 'Cedar Creek Grade'], [/^Old Charles Town Road$/, 'Charles Town Road'], [/^(Northwestern Pike)$/, 'Northwestern Turnpike']];
const pike = n => (PIKES.find(p => p[0].test(n)) || [])[1];
const W = {m: [1.6, 5], t: [1.4, 4.5], p: [1.2, 4], s: [.9, 3.2], r: [.35, 2.4], x: [.7, 1.6], w: [1, 2.6], run: [1, 2.6], W: [.6, 1], city: [1.6, 2.6], old: [2.2, 4.4]};
const C = {m: '#fff', t: '#fff', p: '#fff', s: '#fbfbf5', r: '#f5f5ec', x: '#5d625f', w: '#5c8fa8', run: '#5c8fa8', W: '#5c8fa8', old: '#6e4a24', city: '#23508f'};
function weights() {
  const f = Math.min(1, Math.max(0, (map.getZoom() - 11.5) / 4.5));
  for (const k in W) LK[k]?.setStyle({weight: W[k][0] + (W[k][1] - W[k][0]) * f});
}
function thenNow() {
  for (const k of ['W', 'm', 't', 'p', 's', 'r', 'run']) if (LK[k]) then ? LK[k].remove() : LK[k].addTo(map);
  if (LK.old) { then ? LK.old.addTo(map) : LK.old.remove(); }
  if (LK.era) { then ? LK.era.addTo(map) : LK.era.remove(); }
  chips(); labels(); if (then && !LK.era) era();
}
// The flat version of the 1860s: woods, farms and lesser roads from the Army’s survey.
let eraIn = null, farms = [];
function era() {
  eraIn ||= fetch('era.json?v=aebec8bd7e').then(r => r.json()).then(d => {
    const ll = p => p.map(([x, z]) => [39.18 - z / 111132, -78.16 + x / (111320 * Math.cos(39.18 * Math.PI / 180))]), o = {renderer: roadsR, pane: 'roads', interactive: false};
    const box = ([x, z, a, w, h]) => { const c = Math.cos(a * Math.PI / 180) / 2, s = Math.sin(a * Math.PI / 180) / 2; return [ll([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => [x + c * w * i - s * h * j, z + s * w * i + c * h * j]))]; }, inTown = m => [...d.town.slice(0, d.traced), ...d.marks.filter(q => q[0] !== 'ruin').map(q => [...q.slice(2, 8), [0, 1, 4][q[8]]])].filter(t => m === ([0, 6].includes(t[6]) ? 0 : t[6] === 4 ? 2 : 1)).map(box);
    LK.era = L.featureGroup([L.polygon(d.creek.map(w => [ll(w)]), {...o, stroke: false, fill: true, fillColor: '#4f7f8e', fillOpacity: .8}), ...['#a0523f', '#b59a5c', '#7d8790'].map((c, m) => L.polygon(inTown(m), {...o, stroke: false, fill: true, fillColor: c, fillOpacity: .8})), L.polygon(d.woods.map(w => [ll(w)]), {...o, stroke: false, fill: true, fillColor: '#56733a', fillOpacity: .45}), L.polyline(d.roads.filter(r => r[0] === 'r').map(r => ll(r[1])), {...o, color: C.old, weight: 1.4, opacity: .75}), L.polyline([...d.streets, d.lane].map(ll), {...o, color: C.old, weight: 1.8, opacity: .8}), L.polyline(ll(d.rail), {...o, color: '#3b3b3b', weight: 2, dashArray: '6 4'}), L.polyline(d.stone.map(ll), {...o, color: '#3b3b3b', weight: 2.2}), L.polygon(d.ponds.map(w => [ll(w)]), {...o, stroke: false, fill: true, fillColor: '#4f7f8e', fillOpacity: .8}), ...d.farms.filter(f => f[1] !== 'n').map(f => L.circleMarker(ll([[f[2], f[3]]])[0], {...o, radius: 2.6, stroke: false, fill: true, fillColor: '#14191c', fillOpacity: .85}))]);
    farms = d.farms.filter(f => f[0]).map(f => ({n: f[0], at: ll([[f[2], f[3]]])[0]}));
    if (then) { LK.era.addTo(map); labels(); }
  }).catch(() => { eraIn = null; });
}

const ICON = {fort: '<path d="M9 0l2.6 5.4L18 9l-6.4 3.6L9 18l-2.6-5.4L0 9l6.4-3.6z"/>', hill: '<path d="M2 2l14 14M16 2L2 16" stroke="#14191c" stroke-width="3.4" fill="none"/>', hq: '<path d="M3 0h2v18H3zM5 1h12l-3 4 3 4H5z"/>', hosp: '<path d="M6 1h6v5h5v6h-5v5H6v-5H1V6h5z"/>', home: '<path d="M9 1l9 8h-3v8H3V9H0z"/>', life: '<path d="M9 1l8 7v9H1V8z"/><path d="M7.4 17v-5.5h3.2V17z" fill="#f1f1e6" stroke="none"/>', cem: '<path d="M3 18V8a6 6 0 0 1 12 0v10z"/>', pic: '<path d="M1 3h16v12H1z"/><path d="M3 13l4-5 3 3 2-2 3 4z" fill="#f1f1e6" stroke="none"/>'};
for (const p of PLACES) {
  p.m = L.marker(p.at, {icon: L.divIcon({className: 'pl', iconSize: [0, 0], html: `<div><svg viewBox="0 0 18 18" fill="#14191c" stroke="#f1f1e6" stroke-width=".8">${ICON[p.k]}</svg><em>${esc(p.n)}</em></div>`}), keyboard: true, title: p.n, alt: p.n}).addTo(map);
  p.m.on('click', () => { stop(); bt || tour?.on ? placeTip(p) : showPlace(p); });
}
// Forts, headquarters, hospitals and cemeteries are layers the buttons switch on and off. Other places come and go with the zoom.
const LAYERS = ['fort', 'hq', 'hosp', 'life', 'cem'], shown = new Set(['fort']);
const visible = p => (hot.includes(p.id) && !(bt && LAYERS.includes(p.k))) || (LAYERS.includes(p.k) ? shown.has(p.k) : map.getZoom() >= p.z - .6);
const named = p => hot.includes(p.id) || map.getZoom() >= p.z + (LAYERS.includes(p.k) ? -1.5 : .4);
function marks() {
  for (const p of PLACES) {
    const e = p.m.getElement(), h = hot.includes(p.id);
    if (!e) continue;
    e.style.display = visible(p) ? '' : 'none';
    e.classList.toggle('mute', !named(p));
    e.classList.toggle('hot', h);
    e.classList.toggle('dim', hot.length > 0 && !h && !LAYERS.includes(p.k));
    p.m.setZIndexOffset(h ? 1000 : 0);
  }
  shots.eachLayer(m => m.getElement()?.classList.toggle('mute', map.getZoom() < 14.5));
  land?.refresh();
}
// Wartime pictures that can be tied to a spot have pins of their own.
const shots = L.layerGroup(); let pics = false;
for (const [k, p] of Object.entries(PICS)) if (p.at) L.marker(p.at, {icon: L.divIcon({className: 'pl shot', iconSize: [0, 0], html: `<div><svg viewBox="0 0 18 18" fill="#14191c" stroke="#f1f1e6" stroke-width=".8">${ICON.pic}</svg><em>${esc(p.n)}</em></div>`}), keyboard: true, title: p.n, alt: p.n, zIndexOffset: 900}).on('click', () => { stop(); showPic(k); }).addTo(shots);
const names = L.layerGroup().addTo(map);
function labels() {
  names.clearLayers();
  const z = map.getZoom(), v = map.getBounds().pad(-.04), used = [];
  if (!streets.length || (over && fade > .6)) return;
  const clear = (q, r) => used.every(u => Math.abs(u.x - q.x) > r || Math.abs(u.y - q.y) > r * .5) && used.push(q);
  const cand = then ? streets.filter(s => s.old) : z >= 14.5 ? streets.filter(s => s.n && (z >= 15.75 || s.k !== 'r')) : [];
  const done = {};
  for (const s of cand) {
    const nm = then ? s.old : s.n;
    if ((done[nm] || 0) >= (then ? 2 : 1)) continue;
    let best = null;
    for (const l of s.l) for (let i = 1; i < l.length; i++) {
      if (!v.contains(l[i]) || !v.contains(l[i - 1])) continue;
      const a = map.latLngToContainerPoint(l[i - 1]), b = map.latLngToContainerPoint(l[i]), d = a.distanceTo(b);
      if (!best || d > best.d) best = {a, b, d};
    }
    if (!best) continue;
    let {a, b} = best; if (a.x > b.x) [a, b] = [b, a];
    const c = L.point((a.x + b.x) / 2, (a.y + b.y) / 2);
    if (!clear(c, then ? 110 : 95)) continue;
    done[nm] = (done[nm] || 0) + 1;
    const ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    L.marker(map.containerPointToLatLng(c), {pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({className: then ? 'pike' : 'street', iconSize: [0, 0], html: `<span style="transform:rotate(${ang.toFixed(1)}deg) translate(-50%,${then ? '-120%' : '-50%'})">${esc(nm)}</span>`})}).addTo(names);
    if (used.length > 34) break;
  }
  if (then && z >= 14.5) for (const f of farms) {
    if (!v.contains(f.at)) continue; const c = map.latLngToContainerPoint(f.at).add([0, -11]); if (!clear(c, 70)) continue;
    L.marker(map.containerPointToLatLng(c), {pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({className: 'farm', iconSize: [0, 0], html: `<span>${esc(f.n)}</span>`})}).addTo(names);
  }
}
map.on('zoomend', () => { weights(); marks(); });
map.on('moveend', labels);
// During a battle a stray click on the map does nothing but close an open tooltip.
const tapped = ll => { $('sug').hidden = true; closeTip(); if (bt || tour?.on) return; stop(); if (ll) ground(ll, 'This spot'); };
map.on('click', e => tapped(e.latlng));

const army = L.layerGroup().addTo(map);
function curve(pts) {
  const o = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p = [pts[i - 1] || pts[i], pts[i], pts[i + 1], pts[i + 2] || pts[i + 1]];
    for (let j = 0; j < 12; j++) { const t = j / 12; o.push([0, 1].map(k => .5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t ** 3))); }
  }
  o.push(pts.at(-1)); return o;
}
EVENTS.forEach(e => (e.a || []).forEach(a => a[3] = curve(a[2])));
function arrows(e) {
  clearArmy();
  if (BATTLES[e?.id]) return startBattle(e);
  for (const [s, name, pts, cv] of e?.a || []) {
    L.polyline(cv, {renderer: arrowsR, color: '#f6f6ec', weight: 11, opacity: .85, className: 'march', interactive: false}).addTo(army);
    L.polyline(cv, {renderer: arrowsR, color: COL[s], weight: 6.5, className: 'march', interactive: false}).addTo(army);
    const m = map.options.crs, a = m.latLngToPoint(L.latLng(cv.at(-4)), 15), b = m.latLngToPoint(L.latLng(cv.at(-1)), 15), r = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
    L.marker(cv.at(-1), {pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({className: 'head', iconSize: [0, 0], html: `<svg width="34" height="34" viewBox="-17 -17 34 34" style="position:absolute;left:-17px;top:-17px;transform:rotate(${r}deg)"><path d="M14 0L-8-11v22z" fill="${COL[s]}" stroke="#f6f6ec" stroke-width="2"/></svg>`})}).addTo(army);
    L.marker(cv[Math.floor(cv.length * .42)], {pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({className: 'lab', iconSize: [0, 0], html: `<span style="color:${COL[s]};top:-15px">${esc(name)}</span>`})}).addTo(army);
  }
  army.eachLayer(l => l.getElement?.()?.tagName === 'path' && l.getElement().setAttribute('pathLength', 1));
}
// ---- battles, step by step ----
// Every step moves some units; the rest stay where they were. at[i] holds every unit's place once step i is over.
for (const b of Object.values(BATTLES)) {
  let s = Object.fromEntries(Object.entries(b.from || {}).map(([u, m]) => [u, m.p])); const quiet = new Set(Object.keys(b.from || {}).filter(u => b.from[u].q)); // q: far from the fighting, on the way to it or from it: the map need not show where such a unit sets out
  b.at = b.ph.map(p => {
    const was = s; s = {...s};
    for (const [u, m] of Object.entries(p.m)) { if (was[u] && !quiet.has(u)) m.c = curve([was[u].slice(0, 2), ...(m.v || []), m.p.slice(0, 2)]); s[u] = m.p; m.q ? quiet.add(u) : quiet.delete(u); }
    for (const q of p.mid || []) for (const [u, m] of Object.entries(q.m || {})) if (!(u in p.m)) s[u] = m.p;
    for (const u of p.off || []) delete s[u];
    return s;
  });
}
let rate = 1; // playing speed, kept for the whole visit: one of SPEEDS
let slowX = 0; // slow motion: 0 off, else how many times as fast as life the battle runs: one of SLOW
let bt = null; // the battle on the map: {b, e, i, now, u, raf, timer, auto, done}
function clearArmy() {
  if (bt) { cancelAnimationFrame(bt.raf); clearTimeout(bt.timer); map.off('moveend', bt.fly); map.off('zoomend moveend', tags); bt = null; }
  closeTip(); document.body.classList.remove('battle'); army.clearLayers();
}
const ends = ([lat, lng, a, len]) => {
  const r = a * Math.PI / 180, y = Math.sin(r) * len / 2 / 111320, x = Math.cos(r) * len / 2 / 111320 / Math.cos(lat * Math.PI / 180);
  return [[lat - y, lng - x], [lat + y, lng + x]];
};
// A gun on its carriage, seen from the side. It keeps one size, since a battery is too small to see from far out.
const GUN = c => `<svg class="gun" width="26" height="26" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="12" fill="#fbfbf2" stroke="${c}" stroke-width="2"/><path d="M8.5 11.8 20.6 8.2l.6 2.1-11.4 4z" fill="${c}"/><path d="M11 13.5 4.6 18.6" stroke="${c}" stroke-width="2" stroke-linecap="round"/><circle cx="13.2" cy="15" r="4" fill="#fbfbf2" stroke="${c}" stroke-width="1.7"/><path d="M13.2 11v8M9.2 15h8" stroke="${c}" stroke-width="1"/></svg>`;
function unit(id) {
  const [s, name, kind] = bt.b.units[id], cav = kind === 1, guns = kind === 2, o = {renderer: arrowsR, interactive: false, lineCap: 'square'};
  const trail = L.polyline([], {...o, color: COL[s], weight: 4, opacity: .55, dashArray: '1 8', lineCap: 'round'}).addTo(army);
  const edge = L.polyline([], {...o, interactive: true, bubblingMouseEvents: false, color: '#fbfbf2', weight: guns ? 7 : small() ? 11 : 14}).addTo(army), bar = L.polyline([], {...o, interactive: true, bubblingMouseEvents: false, color: COL[s], weight: guns ? 3.5 : small() ? 7 : 10}).addTo(army);
  const flag = cav && L.polyline([], {...o, color: '#fbfbf2', weight: small() ? 4 : 6, dashArray: '3 5', lineCap: 'butt'}).addTo(army);
  const tag = L.marker([0, 0], {pane: 'names', title: `About ${name}`, icon: L.divIcon({className: 'lab unit', iconSize: [0, 0], html: `${guns ? GUN(COL[s]) : ''}<span style="color:${COL[s]}">${esc(name)}</span>`})}).addTo(army);
  for (const x of [edge, bar, tag]) x.on('click', () => unitTip(id));
  tag.on('keypress', e => { if (e.originalEvent.key === 'Enter') unitTip(id); });
  const sk = L.polyline([], {...o, color: COL[s], weight: 3, dashArray: '1 7', lineCap: 'round'});
  return {trail, bars: [edge, bar, flag].filter(Boolean), sk, wide: [edge.options.weight, bar.options.weight, flag && flag.options.weight], look: 0, tag, w: name.length * (small() ? 6.8 : 7.4) + 6};
}
// Draws a unit in the state the movement engine (move.js) gives it: a bar for a line, a thin bar along the road for a column, a broken bar for a rout, dots ahead for skirmishers.
function put(id, st) {
  const u = bt.u[id] ||= unit(id), p = st.p, col = st.spine && st.form > 0, l = col ? st.spine.map(q => Moves.LL(q[0], q[1])) : ends(p);
  bt.now[id] = p; bt.st[id] = st; u.bars.forEach(x => x.setLatLngs(l));
  const look = (col ? Math.round(st.form * 4) : 0) + (st.rout > .5 ? 8 : 0); u.tag.getElement()?.classList.toggle('lost', !!st.lost);
  if (look !== u.look) { u.look = look; const f = (look & 7) / 4, broke = look > 7; u.bars.forEach((x, i) => x.setStyle({weight: u.wide[i] * (1 - f * (i ? .55 : .42)), dashArray: i === 2 ? '3 5' : broke && i ? '2 9' : null, opacity: broke && !i ? .55 : 1})); }
  if (st.skirm > .05) {
    let near = 1e9, sg = 1; const r = p[2] * Math.PI / 180, n = [Math.cos(r) / 111132, -Math.sin(r) / 86291.37];
    for (const e in bt.now) if (bt.b.units[e][0] !== bt.b.units[id][0]) { const q = bt.now[e], d = map.distance(p.slice(0, 2), q.slice(0, 2)); if (d < near) { near = d; sg = Math.sign((q[0] - p[0]) * n[0] + (q[1] - p[1]) * n[1]) || 1; } }
    const d = 110 * st.skirm * sg; u.sk.setLatLngs(ends(p).map(q => [q[0] + n[0] * d, q[1] + n[1] * d])); if (!army.hasLayer(u.sk)) u.sk.addTo(army);
  } else if (army.hasLayer(u.sk)) u.sk.remove();
  u.tag.setLatLng([p[0], p[1]]); if (bt.tip === id) { tipAt = [p[0], p[1]]; placeAt(); }
}
// The tooltip sits beside what was clicked and stays inside the window, so the map never has to move for it.
const tip = $('tip');
let tipAt = null;
function closeTip() { if (!tipAt) return; tipAt = null; tip.hidden = true; if (bt?.tip) { bt.u[bt.tip]?.tag.getElement()?.classList.remove('open'); bt.tip = null; } }
function placeAt() {
  if (!tipAt) return;
  const s = map.getSize(), q = land?.on ? land.at(...tipAt) || L.point(s.x / 2, s.y / 2) : map.latLngToContainerPoint(tipAt), w = tip.offsetWidth, h = tip.offsetHeight, l = small() ? 8 : 392, gap = 46;
  const x = q.x + gap + w < s.x - 12 ? q.x + gap : q.x - gap - w > l ? q.x - gap - w : s.x - w - 12;
  tip.style.left = Math.max(l, x) + 'px'; tip.style.top = Math.max(68, Math.min(q.y - 70, s.y - h - 30)) + 'px';
}
function openTip(at, html) { closeTip(); tip.innerHTML = '<button id="tipx" aria-label="Close">×</button>' + html; tip.scrollTop = 0; tip.hidden = false; tipAt = at; placeAt(); }
map.on('move', placeAt);
tip.addEventListener('toggle', placeAt, true);
tip.onclick = e => { if (e.target.closest('#tipx')) return closeTip(); const w = e.target.closest('[data-watch]'); if (w) return watchUnit(w.dataset.watch); const b = e.target.closest('[data-with],[data-stand]'); if (b) standHere(b); };
addEventListener('keydown', e => { if (e.key === 'Escape') closeTip(); });
const KIND = ['infantry', 'cavalry', 'artillery'];
function unitTip(id) {
  stop();
  const [s, name, kind] = bt.b.units[id], i = UNITS[bt.e.id]?.[id]; if (!i) return;
  openTip(bt.now[id].slice(0, 2), `${face3(FACE[bt.e.id]?.[id])}<h3>${esc(name)}</h3><p class="side" style="color:var(--${s}t)">${s === 'u' ? 'Union' : 'Confederate'} ${KIND[kind || 0]}${i.r ? ', placed roughly' : ''}</p><p>${esc(i.w)}</p>${i.n || i.l ? `<dl>${i.n ? `<dt>${kind === 2 ? 'Guns' : 'Strength'}</dt><dd>${esc(i.n)}</dd>` : ''}${i.l ? `<dt>Losses</dt><dd>${esc(i.l)}</dd>` : ''}</dl>` : ''}<p>${esc(i.t)}</p><button class="to3" data-with="${id}">Stand with them in 3D</button> <button class="to3" data-watch="${id}">Watch this unit</button>${src(i.s)}`);
  bt.tip = id; bt.u[id].tag.getElement().classList.add('open');
}
// Words of people who were there, and a button that has the computer read them. Past two, the rest wait under a line to open.
const say = v => `<figure class="say"><blockquote>“${esc(v.q)}”</blockquote><figcaption><b>${esc(v.by)}</b>, ${esc(v.who)}, ${esc(v.d)}. <a href="${esc(v.u)}" target="_blank" rel="noopener">${esc(v.s)}</a></figcaption>${window.speechSynthesis ? `<button data-say="${VOICES.indexOf(v)}">Hear it read</button>` : ''}</figure>`;
const said = f => { const l = VOICES.filter(f).map(say), m = l.splice(2); return l.join('') + (m.length ? `<details class="voices"><summary>${m.length === 1 ? 'One more voice' : `${m.length} more voices`}</summary>${m.join('')}</details>` : ''); };
let saying = null;
function hush() { if (!saying) return; const was = saying; saying = null; was.off?.(); still(); speechSynthesis.cancel(); Sound.mood({voice: false}); document.querySelectorAll('[data-say]').forEach(b => b.textContent = 'Hear it read'); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-say]'); if (!b) return; const v = VOICES[b.dataset.say], again = saying === v; hush(); if (again) return;
  pause(); const card = $('card').querySelector(`[data-say="${b.dataset.say}"]`) || b; card.textContent = 'Stop'; saying = v; Sound.mood({voice: true});
  const u = utter(v.q, v); u.onend = u.onerror = () => { if (saying === v) hush(); }; voice(u);
});
// One piece of speech. Quotations get a man’s or a woman’s voice (f); a narrator takes the best voice there is.
// Most of what is read aloud was recorded ahead of time with a natural voice (say/, listed in spoken.js). Anything not recorded, or that fails to load, falls back to the computer's own voice.
const recKey = s => { let x = 0x811c9dc5; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; } return x.toString(16).padStart(8, '0'); };
let recNow = null;
function still() { const p = recNow; recNow = null; if (p) { p.onplaying = p.onended = p.onerror = null; p.pause(); } }
// Saving a pack can put extra bytes at its front, which would cut every sentence early and let its end play at the start of the next. The offsets count from the last byte listed for the pack, so whatever is over is at the front.
const lead = (pk, buf) => { let end = 0; for (const [p, o, l] of window.SPOKEN.values()) if (p === pk) end = Math.max(end, o + l); return Math.max(0, buf.byteLength - end); };
function voice(u) {
  if (!u.rec) return speechSynthesis.speak(u);
  still(); const a = recNow = new Audio(); let begun = false; // fetched and played from memory, which the page's host always allows
  const [pk, off, len] = window.SPOKEN.get(u.rec), got = window.SPOKEN.got ||= {}; // recordings travel in packs: fetch the pack once, cut this one out
  (got[pk] ||= fetch('say/' + window.SPOKEN.packs[pk] + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).catch(e => { delete got[pk]; throw e; })).then(buf => new Blob([buf.slice(off + lead(pk, buf), off + lead(pk, buf) + len)], {type: 'audio/mpeg'})).then(b => { if (recNow !== a) return; a.src = URL.createObjectURL(b); a.addEventListener('ended', () => URL.revokeObjectURL(a.src)); a.play().catch(() => { if (!begun) fall(); }); }).catch(() => fall());
  const fall = () => { if (recNow !== a) return; recNow = null; const r = u.real(); r.onstart = () => u.onstart?.(); r.onend = () => u.onend?.(); r.onerror = e => u.onerror?.(e); u.live = r; speechSynthesis.speak(r); };
  a.onplaying = () => { if (!begun) { begun = true; u.onstart?.(); } }; a.onended = () => { if (recNow === a) { recNow = null; u.onend?.(); } }; a.onerror = () => begun ? a.onended() : fall();
}
function utter(text, o = {}) {
  const key = recKey((o.narrator ? 'n' : o.f ? 'f' : 'm') + text);
  return window.SPOKEN?.has(key) && !window.NO_REC ? {text, rec: key, real: () => utter0(text, o)} : utter0(text, o);
}
function utter0(text, {f, narrator} = {}) {
  const u = new SpeechSynthesisUtterance(text.replace(/^…/, '').replace(/…/g, '. ').replace(/—/g, ', ')), all = speechSynthesis.getVoices().filter(q => /^en/i.test(q.lang)), women = /female|samantha|zira|aria|jenny|ava|allison|susan|karen|moira|victoria|hazel|michelle|emma/i, men = /\bmale|david|mark|guy|alex|daniel|fred|tom|aaron|christopher|eric|roger|brian|andrew/i, fit = q => narrator || (f ? women.test(q.name) && !/\bmale/i.test(q.name) : men.test(q.name) && !/female/i.test(q.name));
  const best = all.filter(fit).sort((a, c) => (/natural|enhanced|premium|online/i.test(c.name) - /natural|enhanced|premium|online/i.test(a.name)) || (/en.US/i.test(c.lang) - /en.US/i.test(a.lang)))[0]; if (best) u.voice = best; else if (!narrator) u.pitch = f ? 1.15 : .8; u.lang = best?.lang || 'en-US'; u.rate = narrator ? .95 : .88; return u;
}
// Sound: off until asked for, since a browser won’t start it on its own.
const soundBtn = () => { $('sound').textContent = Sound.on ? 'Turn sound off' : 'Turn sound on'; $('sound').setAttribute('aria-pressed', Sound.on); };
$('sound').onclick = async () => { try { await Sound.set(!Sound.on); } catch (x) { console.warn(x); } soundBtn(); };
// The scene the sounds belong to, checked twice a second. On the flat map only the units that have a target are heard (fire.js, the rule the 3D view draws by), from the middle of the view.
let gunAt = 0; setInterval(() => {
  if (!Sound.on || document.hidden) return; const g = land?.on, sol = bt && !g ? Fire.solve(Fire.from(bt.now, bt.st, bt.b.units)) : {}, us = bt ? Object.entries(bt.now).map(([id, p]) => ({p, s: bt.b.units[id][0], k: bt.b.units[id][2] || 0, n: bt.b.units[id][3] || 4, f: sol[id]?.fire || sol[id]?.sk})) : [];
  const lines = us.filter(q => q.k !== 2 && q.f);
  Sound.mood({three: !!g, ground: g && land.mode === 'ground', dark: !!document.querySelector('.night'), fight: g ? land.loud() : lines.length > 0});
  if (g || !bt) return; const c = map.getCenter(), far = 500 * 2 ** Math.max(0, 15.5 - map.getZoom()), hear = p => [far + map.distance(c, p.slice(0, 2)) * .4, Math.max(-1, Math.min(1, (p[1] - c.lng) / (map.getBounds().getEast() - c.lng || 1)))];
  for (const a of us) if (a.k === 2 && a.f && Math.random() < a.n / 42) { const [d, w] = hear(a.p); setTimeout(() => Sound.boom(d, w, 0), Math.random() * 500); }
  if (lines.length) { const a = lines[Math.floor(Math.random() * lines.length)], [d, w] = hear(a.p); for (let i = 0; i < 6; i++) setTimeout(() => Sound.crack(d * .7, w + (Math.random() - .5) * .5, 0), Math.random() * 500); }
}, 500);
const face3 = f => f ? `<a class="face" href="https://www.loc.gov/item/${FACES[f][1]}/" target="_blank" rel="noopener" title="Library of Congress"><img src="pics/${f}.jpg" width="104" height="130" alt="Portrait of ${esc(FACES[f][0])}">${esc(FACES[f][0])}</a>` : '';
const noteTip = (m, at) => openTip(at, `<h3>${esc(m.n)}</h3><p>${esc(m.note)}</p>`);
const placeTip = p => openTip(p.at, `<h3>${esc(p.n)}</h3><p class="side">${esc(KINDS[p.k])}</p><p>${esc(p.t)}</p>${said(v => v.p === p.id)}${standBtn(p.at)}${src(p.s)}`);
// Names go wherever there is room around the unit; units that move in this step choose first.
function tags() {
  if (!bt) return;
  const mv = bt.b.ph[bt.i].m, to = bt.b.at[bt.i], z = map.getZoom();
  const box = PLACES.filter(p => visible(p) && named(p)).map(p => { const q = map.project(p.at, z); return {x0: q.x - 13, x1: q.x + (small() ? 13 : 22 + p.n.length * 9), y0: q.y - 11, y1: q.y + 11}; });
  const gun = id => bt.b.units[id][2] === 2, must = id => id in mv && !gun(id), rank = id => (id in mv) - gun(id) * 2;
  const ids = Object.keys(to).sort((a, b) => rank(b) - rank(a));
  const bars = ids.map(id => { const [a, b] = ends(to[id]).map(q => map.project(q, z)); const g = gun(id) ? 13 : 0, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; return {id, x0: Math.min(a.x - 6, b.x - 6, mx - g), x1: Math.max(a.x + 6, b.x + 6, mx + g), y0: Math.min(a.y - 6, b.y - 6, my - g), y1: Math.max(a.y + 6, b.y + 6, my + g)}; });
  const hit = (p, q) => Math.max(0, Math.min(p.x1, q.x1) - Math.max(p.x0, q.x0)) * Math.max(0, Math.min(p.y1, q.y1) - Math.max(p.y0, q.y0));
  for (const id of ids) {
    const u = bt.u[id], me = bars.find(b => b.id === id), cx = (me.x0 + me.x1) / 2, cy = (me.y0 + me.y1) / 2, hw = u.w / 2, dx = (me.x1 - me.x0) / 2 + hw + 3, dy = (me.y1 - me.y0) / 2 + 10;
    let best = null;
    for (const [x, y] of [[0, dy], [0, -dy], [dx, 0], [-dx, 0], [dx, dy], [-dx, dy], [dx, -dy], [-dx, -dy], [0, dy + 17], [0, -dy - 17], [0, dy + 34], [0, -dy - 34]]) {
      const r = {x0: cx + x - hw, x1: cx + x + hw, y0: cy + y - 8, y1: cy + y + 8};
      const cost = box.reduce((n, q) => n + hit(r, q) * 3, 0) + bars.reduce((n, q) => n + hit(r, q), 0) + (Math.abs(x) + Math.abs(y)) * .4;
      if (!best || cost < best.cost) best = {cost, x, y, r};
    }
    const over = box.some(q => hit(best.r, q) > 60);
    const s = u.tag.getElement().lastElementChild.style; s.visibility = over && !must(id) ? 'hidden' : '';
    if (!over || must(id)) box.push(best.r);
    s.left = best.x + 'px'; s.top = best.y + 'px';
  }
}
Moves.load();
function startBattle(e) {
  bt = {b: BATTLES[e.id], e, i: 0, now: {}, st: {}, u: {}, auto: false, fly: () => {},
    // how fast the 3D smoke and gun fire run (land.js reads it): the chosen speed, and nothing while a step is held part-way
    get pace() { return this.k < 1 && (this.stopped || this.drag) ? 0 : pace(); },
    // slow motion in force: 0, or 20, 5 or 1 times life. Then the 3D view draws by life seconds (life.js) and the troops march as they did in life (move.js).
    get life() { return slowOn(); }};
  map.on('zoomend moveend', tags);
  document.body.classList.add('battle');
  marks();
  goStep(0, false, false);
}
// What the camera has to hold: the units that move in this step, where they came from, and anyone standing close to where they end up.
const frame = (b, i) => {
  const mv = Object.fromEntries(Object.entries(b.ph[i].m).filter(q => !q[1].q)), near = Object.entries(b.at[i]).filter(([u, p]) => !(u in mv) && Object.values(mv).some(m => map.distance(m.p.slice(0, 2), p.slice(0, 2)) < 1500)).map(q => q[1]);
  return [...Object.values(mv).flatMap(m => [...(m.c || []), ...ends(m.p)]), ...near.flatMap(ends)];
};
function goStep(i, move = true, camera = true) {
  // The picture fades over from one step to the next: the men stand where they stood, and only what their hands are doing changes.
  if (bt.i !== i && bt.plan && land?.on) land.dissolve();
  const b = bt.b, ph = b.ph[i], to = b.at[i], plan = Moves.plan(b, i), rest = Moves.rest(b, i);
  cancelAnimationFrame(bt.raf); clearTimeout(bt.timer); map.off('moveend', bt.fly); bt.live = bt.stopped = bt.drag = false; bt.shown = null;
  closeTip(); hush(); bt.i = i; move &&= !calm; if (!i && move) Sound.roll();
  bt.plan = plan; bt.k = move ? 0 : 1; actNote = ''; bt.hour = plan.clock ? plan.clock[move ? 0 : 1] : null;
  for (const id in bt.u) if (!(id in to)) { const u = bt.u[id]; [u.trail, u.tag, u.sk, ...u.bars].forEach(x => x.remove()); delete bt.u[id]; delete bt.now[id]; delete bt.st[id]; }
  const whole = id => plan.tracks[id] ? plan.tracks[id].flatMap(l => l.full) : [];
  for (const id in to) { put(id, move && plan.first[id] || rest[id]); bt.u[id].trail.setLatLngs(move ? [] : whole(id)); }
  tags(); paintStep(); land?.step(frame(b, i), camera);
  const dur = playing ? 1500 : plan.dur * (bt.slow || 1); bt.dur = dur; // a story being played may stretch the step over its narration
  const next = () => { if (!bt) return; bt.stopped = false; paintCtl(); const on_ = () => { if (!bt || !bt.auto) return; if (land?.on && land.watched) { bt.timer = setTimeout(on_, 1000); return; } if (i + 1 < b.ph.length) goStep(i + 1); else { bt.auto = false; bt.done = true; paintStep(); } }; if (bt.auto) bt.timer = setTimeout(on_, playing ? 900 : slowOn() ? 6000 : Math.max(2500, ph.x.length * 48 - dur / pace()) / Math.max(1, pace())); };
  // Everything at k of the way through the step. Always worked out afresh from the plan, so that going backward is as sound as going forward.
  const show = k => {
    bt.k = bt.shown = k; const all = k < 1 ? Moves.at(plan, k, !!slowOn()) : plan.end;
    for (const id in all) if (id in to) { put(id, all[id]); bt.u[id].trail.setLatLngs(k < 1 ? Moves.trail(all[id]) : whole(id)); }
    if (plan.clock) bt.hour = plan.clock[0] + (plan.clock[1] - plan.clock[0]) * k; tick();
  };
  // Shown again as it stands: slow motion on or off shows the same moment by the other schedule.
  bt.again = () => { if (bt.k < 1) show(bt.k); };
  // In slow motion a step opens where something happens, not at its first quiet minute.
  if (move && slowOn() && bt.hold == null && b.at[i]) { const m = Life.events(b, i)[0]; if (m) { show(leadIn(plan, m)); tellAct(m); } }
  // The step plays at the chosen speed, which may change while it plays. It stands still while it is paused or the handle is held.
  const run = () => {
    if (bt.live) return; bt.live = true; let last = performance.now();
    const draw = now => {
      const dt = now - last; last = now;
      if (!map._animatingZoom) { const k = bt.hold ?? (bt.stopped || bt.drag ? bt.k : Math.min(1, bt.k + Math.max(0, dt) * pace() / dur)); if (k !== bt.shown) show(k); } // bt.hold freezes the step part-way, for the stories and the tests
      if (bt.k < 1 || bt.drag) bt.raf = requestAnimationFrame(draw); else { bt.live = false; next(); }
    };
    bt.raf = requestAnimationFrame(draw);
  };
  // The handle on the step's own bar: any moment of the step, forward or backward. A step that was not playing stays where it is put.
  bt.seek = k => {
    clearTimeout(bt.timer); map.off('moveend', bt.fly); if (calm) bt.auto = false; if (!bt.auto && (bt.k >= 1 || bt.stopped)) bt.stopped = true;
    show(Math.min(1, Math.max(0, k))); paintCtl(); run();
  };
  // Move the camera only when this step would not fit or would look tiny, and wait for it before the units set off.
  const w = L.latLngBounds(frame(b, i)), v = view(), want = map.getBoundsZoom(w.pad(.02), false, L.point(v.l + v.r, v.t + v.b));
  const q = [map.latLngToContainerPoint(w.getNorthWest()), map.latLngToContainerPoint(w.getSouthEast())], s = map.getSize();
  const lost = camera && (q[0].x < v.l - 20 || q[0].y < v.t - 20 || q[1].x > s.x - v.r + 20 || q[1].y > s.y - v.b + 20 || Math.min(want, 15) > map.getZoom() + .6);
  if (lost && move) { bt.fly = run; map.once('moveend', run); }
  if (lost) fly(frame(b, i), 15, true);
  if (!move) next(); else if (!lost) run();
}
const PLAY = '<svg width="16" height="16" fill="currentColor"><path d="M3 1l12 7-12 7z"/></svg>', HALT = '<svg width="16" height="16" fill="currentColor"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg>';
const moving = () => bt && (bt.auto || bt.k < 1 && !bt.stopped);
// The buttons, the speed and the step's own bar. Cheap, so it is also called while a step plays.
function paintCtl() {
  if (!$('step') || !bt) return;
  const {b, i, plan} = bt, end = i === b.ph.length - 1, c = plan?.clock, held = bt.stopped && bt.k < 1;
  const face = moving() ? HALT + 'Pause' : PLAY + (held ? 'Keep going' : end ? 'Watch again' : i ? 'Keep going' : 'Watch the battle'); if ($('bplay').innerHTML !== face) $('bplay').innerHTML = face;
  $('bprev').disabled = !i; $('bnext').disabled = end;
  for (const q of $('bspeed').querySelectorAll('button')) q.setAttribute('aria-pressed', !slowX && +q.dataset.rate === rate);
  for (const q of $('bslow').querySelectorAll('[data-slow]')) q.setAttribute('aria-pressed', +q.dataset.slow === slowX);
  $('bact').hidden = !slowX; $('actnote').textContent = slowX ? actNote : ''; $('actnote').hidden = !slowX || !actNote;
  $('t0').textContent = c ? Moves.say(c[0]) : ''; $('t1').textContent = c ? Moves.say(c[1]) : '';
  const s = $('seek'); if (!bt.drag) s.value = Math.round(bt.k * 1000); s.setAttribute('aria-valuetext', c ? Moves.say(bt.hour ?? c[1]) : Math.round(bt.k * 100) + ' percent');
  $('pace').textContent = paceText();
}
// How much the step is compressed, in plain words: the father should be able to tell what he is watching.
function paceText() {
  const pl = bt?.plan; if (!pl) return ''; const sec = pl.dur * (bt.slow || 1) / pace() / 1000, n = v => v >= 10 ? Math.round(v) : Math.round(v * 2) / 2, word = (v, w) => `${v} ${w}${v === 1 ? '' : 's'}`;
  if (slowOn()) { const x = slowOn(), h = pl.life / 60, span = h >= 90 ? `${n(h / 60)} hours` : `${Math.round(h)} minutes`; return (x === 1 ? 'Life speed: one second is one second.' : `${x} times life: one second here is ${x} seconds of battle.`) + (pl.guess ? ` This step’s hours are not recorded; we allow ${span} for it.` : ` This step covers ${span}.`); }
  if (!pl.clock || pl.clock[1] <= pl.clock[0]) return `This step plays in about ${word(Math.max(1, Math.round(sec)), 'second')}. Its hours are not recorded.`;
  const min = (pl.clock[1] - pl.clock[0]) * 60, per = sec / min, x = 60 / per;
  return `${per >= .75 ? `1 minute of battle every ${n(per) <= 1 ? 'second' : n(per) + ' seconds'}` : `${n(1 / per)} minutes of battle every second`}, about ${x >= 100 ? Math.round(x / 10) * 10 : x >= 20 ? Math.round(x / 5) * 5 : Math.round(x)} times as fast as life.`;
}
function paintStep() {
  const el = $('step'); if (!el || !bt) return;
  const {b, i} = bt, ph = b.ph[i];
  paintCtl(); tick();
  $('bars').innerHTML = b.ph.map((p, j) => `<button data-step="${j}" ${j === i ? 'aria-current="step"' : ''} class="${j <= i ? 'on' : ''}" aria-label="${esc(p.t + ', ' + p.n)}" title="${esc(p.t)}"></button>`).join('');
  el.innerHTML = `<div class="clock">${esc(ph.t)}</div>${bt.plan?.clock || bt.plan?.caps.length ? '<div id="tick" aria-hidden="true"></div>' : ''}<h3>${esc(ph.n)}</h3>${tour && window.Happens?.(bt.e.id, i).length ? `<div class="acts"><div class="date">Happening here, up close</div>${window.Happens(bt.e.id, i).map((e, j) => `<button data-act="${j}">${esc(e.name)}</button>`).join('')}</div>` : ''}<p>${esc(ph.x)}</p>${Object.entries(PICS).filter(([, p]) => p.b?.[0] === bt.e.id && p.b[1] === i).map(thumb).join('')}${said(v => v.b?.[0] === bt.e.id && v.b[1] === i)}`;
  tick();
}
// The hour to the second, for slow motion.
const sayS = h => Life.say(h);
// The running clock under the step's own label, with the caption of the in-between moment being passed.
function tick() {
  const el = $('tick'), pl = bt?.plan; if (!el || !pl) return;
  if (actNote && bt.k < 1 && Math.abs(bt.k * pl.life - actT) > 120) { actNote = ''; paintCtl(); } // long past, or left by dragging the bar
  const cap = bt.k < 1 ? pl.caps.filter(c => c.u <= bt.k).at(-1) : null, s = bt.k < 1 ? [pl.clock ? slowOn() ? sayS(bt.hour) : Moves.say(bt.hour) : cap?.t, cap?.n].filter(Boolean).join(' · ') : '';
  if (el.textContent !== s) el.textContent = s;
  const k = $('seek'); if (k && !bt.drag) { const v = String(Math.round(bt.k * 1000)); if (k.value !== v) k.value = v; }
}
const SPEEDS = [[.125, '⅛×', 'one eighth'], [.25, '¼×', 'one quarter'], [.5, '½×', 'half'], [1, '1×', 'normal'], [2, '2×', 'double'], [4, '4×', 'four times'], [8, '8×', 'eight times']];
// The speed in force: the chosen one, except in a story, which sets its own pace.
const pace = () => tour?.on || playing ? 1 : slowX && bt?.plan ? slowX * bt.plan.dur * (bt.slow || 1) / (bt.plan.life * 1000) : rate;
function setRate(r) { rate = r; if (slowX) setSlow(0); paintCtl(); }
// ---- slow motion ----
// Speeds set against life and not against the step: at the last one a second is a second. See life.js for the clock and move.js for the marching.
const SLOW = [[0, 'Off', 'Off: the speeds above are used'], [20, '20× life', '20 times as fast as life: one second here is 20 seconds of battle'], [5, '5× life', '5 times as fast as life: one second here is 5 seconds of battle'], [1, 'Life speed', 'Exactly as fast as it was: one second here is one second of battle']];
const slowOn = () => slowX && !tour?.on && !playing ? slowX : 0; let actNote = '', actT = 0; // what the view was last taken to, and its second of the step
// How long before a moment the view arrives there, so that it is seen coming: 7 seconds at life speed, time enough for the view to fly there.
const LEAD = {1: 7, 5: 14, 20: 40}, leadIn = (pl, e) => Math.min(.9999, Math.max(0, (e.t - (LEAD[slowX] || 7)) / pl.life));
const DOES = {charge: 'about to charge', rush: 'going forward at the double-quick', volley: 'about to fire', cannonade: 'about to fire their guns', march: 'setting off on the march'};
function tellAct(e) { actT = e.t; const U = bt.b.units, u = U[e.id], pl = bt.plan, h = pl.clock ? Moves.say(pl.clock[0] + (pl.clock[1] - pl.clock[0]) * e.t / pl.life) : ''; actNote = `${h ? 'About ' + h : 'In this step'}: ${u[1]}, ${u[0] === 'u' ? 'Union' : 'Confederate'}, ${e.kind === 'charge' && e.volley ? 'about to fire a volley and charge' : DOES[e.kind]}${e.tg && U[e.tg] ? ', against ' + U[e.tg][1] : ''}. The exact minute is our estimate.`;
  if (!tour?.on) land?.action(e.id, e.tg); if (!land?.on) { const p = bt.now[e.id]; if (p && !map.getBounds().contains(p.slice(0, 2))) map.panTo(p.slice(0, 2)); } paintCtl(); }
function setSlow(x) {
  if (x === slowX) return; const was = !!slowOn(); if (bt && land?.on && (was !== !!x || slowX === 20 || x === 20)) land.dissolve(); slowX = x; if (!bt) return; if (was !== !!slowOn()) bt.again?.();
  if (slowOn() && bt.k >= 1 && !bt.drag) { const m = Life.main(bt.b, bt.i); if (m) { bt.auto = !calm; bt.seek(leadIn(bt.plan, m)); tellAct(m); } }
  paintCtl();
}
// On to the next moment of this step at which something happens; after the last one, to the first of the next step.
function nextAct() {
  if (!bt || !slowOn()) return; const t = bt.k * bt.plan.life, e = bt.k < 1 && Life.events(bt.b, bt.i).find(e => e.t - LEAD[slowX] > t + 1 && e.t > t + LEAD[slowX] + 1); const run = !bt.stopped || bt.k >= 1;
  if (e) { land?.on && land.dissolve(); if (run && !calm) { bt.auto = true; bt.stopped = false; } bt.seek(leadIn(bt.plan, e)); tellAct(e); }
  else if (bt.i + 1 < bt.b.ph.length) { stop(); bt.auto = !calm; goStep(bt.i + 1); if (calm) nextAct1(); }
  else { actNote = 'There is no more action after this moment in the battle.'; paintCtl(); }
}
const nextAct1 = () => { const e = Life.events(bt.b, bt.i)[0]; if (e) { bt.seek(leadIn(bt.plan, e)); tellAct(e); } };
// Slower and faster by the keys run through both rows: below one eighth come 20 times, 5 times and life speed.
const faster = d => { if (slowX) { const o = [20, 5, 1], j = o.indexOf(slowX) - d; if (j < 0) { setRate(rate); setSlow(0); } else if (o[j]) setSlow(o[j]); return; } if (d < 0 && rate === SPEEDS[0][0]) { setSlow(20); return; } const j = SPEEDS.findIndex(q => q[0] === rate) + d; if (SPEEDS[j]) setRate(SPEEDS[j][0]); };
// Pause holds the troops where they are, also part-way through a step. Play takes up from there.
function playPause() {
  if (!bt || !$('step')) return; const last = bt.b.ph.length - 1, on = moving(), held = bt.stopped && bt.k < 1 && !calm; stop();
  if (on) { if (bt.k < 1 && !calm) bt.stopped = true; paintCtl(); }
  else if (held) { bt.stopped = false; bt.auto = true; bt.done = false; paintCtl(); }
  else watch(bt.i === last ? 0 : bt.i ? bt.i + 1 : 0);
}
const pause = () => { if (bt) { bt.auto = false; clearTimeout(bt.timer); paintStep(); } };
function watch(i = 0) { if (!bt) return; bt.auto = true; bt.done = false; goStep(i); }
const view = () => { const w = $('stage').clientWidth, h = $('stage').clientHeight; return small() ? {l: 36, t: 138, r: 60, b: Math.min(h * .48, $('card').offsetHeight + 24)} : {l: Math.min(410, w * .5), t: 92, r: 80, b: 50}; };
function fly(pts, maxZoom = 14.5, quiet) {
  if (!pts.length) return;
  if (land?.on && !quiet && land.mode === 'air') land.frame(pts, 1400 * 2 ** (15.5 - Math.min(15.5, maxZoom)));
  const v = view(), o = {paddingTopLeft: [v.l, v.t], paddingBottomRight: [v.r, v.b]};
  map.flyToBounds(L.latLngBounds(pts), {...o, maxZoom, duration: calm ? 0 : 1.1, animate: !calm});
}

// ---- time ----
const hold = d => HOLD.filter(h => num(h[0]) <= d).at(-1);
function setDay(d, move, bare) { // bare: the date alone, without opening what happened around it
  day = Math.min(T1, Math.max(T0, Math.round(d)));
  $('t').value = day;
  const h = hold(day);
  $('day').textContent = long(day); $('who').textContent = SIDE[h[1]];
  $('t').setAttribute('aria-valuetext', long(day) + ', ' + SIDE[h[1]]);
  document.documentElement.style.setProperty('--hold', `var(--${h[1]})`);
  if (LK.city) LK.city.setStyle({color: COL[h[1]], fillColor: COL[h[1]], fillOpacity: .2});
  const near = bare ? null : EVENTS.filter(e => Math.abs(e.t0 - day) <= 5).sort((a, b) => Math.abs(a.t0 - day) - Math.abs(b.t0 - day))[0] || null;
  if (near !== ev || !near) {
    const was = ev; ev = near;
    if (ev) { hot = ev.p; arrows(ev); showEvent(ev); }
    else { if (was || !$('card').dataset.h || $('card').dataset.h !== h[0]) showHold(h); hot = []; clearArmy(); }
    chips(); marks();
  } else if (move) showEvent(ev);
  if (move && ev) flyEvent(ev);
  for (const p of PLACES) if (p.later) { const em = p.m?.getElement()?.querySelector('em'), t = nameOn(p, new Date(day * DAY).toISOString()); if (em && em.textContent !== t) em.textContent = t; } // a cemetery that was not there yet says so
  if (!bt) land?.step([], false);
}
const flyEvent = e => BATTLES[e.id] ? (fly(frame(BATTLES[e.id], bt?.e === e ? bt.i : 0), 15), land?.on && bt?.e === e && land.focus()) : fly([...e.p.map(i => P[i].at), ...(e.a || []).flatMap(a => a[2])]);
// Going to a battle starts it. A step number goes straight to that moment and waits there.
const goEvent = (e, i) => {
  if (ev === e) { hot = e.p; arrows(e); marks(); }
  if (BATTLES[e.id]) { setDay(e.t0); showEvent(e); Number.isInteger(i) ? goStep(i, false) : watch(); } else setDay(e.t0, true);
};
const src = a => `<details><summary>Sources</summary><div class="src">${a.map(k => `<a href="${esc(SRC[k][1])}" target="_blank" rel="noopener">${esc(SRC[k][0])}</a>`).join('')}</div></details>`;
function card(html, key = '') { hush(); $('card').innerHTML = html; $('card').dataset.h = key; $('card').scrollTop = 0; }
function showEvent(e) {
  const mx = e.loss && Math.max(...e.loss);
  const b = BATTLES[e.id];
  card(`${b ? X.replace('id="x" aria-label="Back to the timeline"', 'id="x" data-leave aria-label="Leave this battle" title="Leave this battle"') : ''}<div class="date">${long(e.t0)}</div><h2>${esc(e.n)}</h2>` + (b ? `<div class="ctl"><button id="bplay"></button><button id="bprev" aria-label="Previous step"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m11 2-6 6 6 6"/></svg></button><button id="bnext" aria-label="Next step"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6"><path d="m5 2 6 6-6 6"/></svg></button></div><div id="bars"></div><div id="scrub"><span id="t0"></span><input id="seek" type="range" min="0" max="1000" step="1" value="1000" aria-label="Moment within this step" title="Drag to any moment of this step"><span id="t1"></span></div><div id="bspeed" role="group" aria-label="Playing speed"><span>Speed</span>${SPEEDS.map(q => `<button data-rate="${q[0]}" aria-label="${q[2]} speed" title="${q[2][0].toUpperCase() + q[2].slice(1)} speed">${q[1]}</button>`).join('')}</div><div id="bslow" role="group" aria-label="Slow motion"><span>Slow motion</span>${SLOW.map(q => `<button data-slow="${q[0]}" title="${q[2]}">${q[1]}</button>`).join('')}</div><p id="pace"></p><button id="bact" hidden title="Go to the next moment in this step when a line fires, a battery opens or a charge goes in">Go to the next action</button><p id="actnote" hidden aria-live="polite"></p><div id="step"></div><p class="key"><i></i>Infantry<i class="cav"></i>Cavalry${GUN("#66675a")}Artillery<span>Click a unit to learn about it.</span></p><h3 class="sum">The whole battle</h3>` : '') + `<p>${esc(e.t)}</p>` + said(v => v.e === e.id) + (e.loss ? `<div class="loss"><b>Killed, wounded, captured or missing</b>${['u', 'c'].map((s, i) => `<div>${s === 'u' ? 'Union' : 'Confederate'}<span><i style="background:${COL[s]};width:${e.loss[i] / mx * 65}%"></i>${e.loss[i].toLocaleString('en-US')}</span></div>`).join('')}</div>${e.lossNote ? `<p class="note">${esc(e.lossNote)}</p>` : ''}` : '') + (b ? `<p class="note">${esc(b.note)}</p>` : e.a ? '<p class="note">Arrows are approximate.</p>' : '') + (e.m ? `<button class="go" data-m="${e.m}" ${over?.k === e.m ? 'hidden' : ''}><b>${esc(OLD[e.m].go)}</b></button>` : '') + src(e.s));
  paintStep();
}
function showHold(h) {
  const i = HOLD.indexOf(h), end = HOLD[i + 1] ? num(HOLD[i + 1][0]) : T1, n = end - num(h[0]);
  card(`<div class="date">${long(num(h[0]))} to ${long(end)}, ${n.toLocaleString('en-US')} days</div><h2>${SIDE[h[1]]}</h2><p>${esc(h[2])}</p><p class="note">Click anywhere on the map to see what happened there.</p>${src(h[3])}`, h[0]);
}

// ---- places and the ground under your feet ----
const X = '<button id="x" aria-label="Back to the timeline">×</button>';
const away = m => { const q = Math.round(m / 402.336) / 4; if (q < .25) return 'right around here'; const w = Math.floor(q), f = {0: '', .25: '¼', .5: '½', .75: '¾'}[q - w]; return `about ${w || ''}${f} mile${q > 1 ? 's' : ''} away`; };
const DIR = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const dir = (a, b) => DIR[Math.round(Math.atan2((b[1] - a.lng) * Math.cos(a.lat * Math.PI / 180), b[0] - a.lat) / Math.PI * 4 + 8) % 8];
const where = (ll, at) => { const m = ll.distanceTo(at), s = away(m); return s.startsWith('right') ? s : s.replace('away', 'to the ' + dir(ll, at)); };
function showPlace(p) {
  hot = [p.id]; marks(); 
  const es = EVENTS.filter(e => e.p.includes(p.id));
  card(`${X}<div class="date">${esc(KINDS[p.k])}${p.near ? ', about here' : ''}</div><h2>${esc(nameOn(p, new Date(day * DAY).toISOString()))}</h2><p>${esc(p.t)}</p>${placePics(p.id)}${said(v => v.p === p.id)}${standBtn(p.at)}${es.map(goBtn).join('')}${src(p.s)}`);
  fly([p.at], Math.max(map.getZoom(), 15));
}
const goBtn = (e, more, i) => `<button class="go" data-e="${e.id}"${typeof more === 'string' && i >= 0 ? ` data-i="${i}"` : ''}><b>${esc(e.n)}</b><small>${long(e.t0)}${typeof more === 'string' ? ', ' + more : ''}</small></button>`;
function nearest(ll, e) {
  let best = {m: Infinity};
  const at = (m, who, i) => { if (m < best.m) best = {m, who, i}; };
  for (const i of e.p) if (P[i].k === 'hill' || P[i].k === 'fort') at(ll.distanceTo(P[i].at), null);
  const b = BATTLES[e.id];
  b?.ph.forEach((p, i) => { for (const [u, m] of Object.entries(p.m)) { const [x, y] = ends(m.p); for (let k = 0; k <= 4; k++) at(ll.distanceTo([x[0] + (y[0] - x[0]) * k / 4, x[1] + (y[1] - x[1]) * k / 4]), b.units[u], i); for (const c of m.c || []) at(ll.distanceTo(c), b.units[u], i); } });
  return best;
}
const height = (lat, lng) => {
  if (!dem) return NaN;
  const my = a => Math.asinh(Math.tan(a * Math.PI / 180)), x = (lng + 78.29) / .26 * dem.w - .5, y = (my(39.29) - my(lat)) / (my(39.29) - my(39.075)) * dem.h - .5;
  const i = Math.floor(x), j = Math.floor(y), g = (a, b) => { const k = (Math.min(dem.h - 1, Math.max(0, b)) * dem.w + Math.min(dem.w - 1, Math.max(0, a))) * 4; return (dem.d[k] * 256 + dem.d[k + 1]) / 10; };
  const u = x - i, v = y - j; return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v;
};
function sees(ll, f) {
  const a = height(ll.lat, ll.lng) + 2, b = height(...f.at) + 4, n = Math.max(8, Math.round(ll.distanceTo(f.at) / 30));
  for (let i = 2; i < n - 1; i++) { const t = i / n; if (height(ll.lat + (f.at[0] - ll.lat) * t, ll.lng + (f.at[1] - ll.lng) * t) > a + (b - a) * t) return false; }
  return true;
}
function ground(ll, name) {
  if (!B.contains(ll)) { card(`${X}<h2>That is off this map</h2><p>The map covers Winchester and about seven miles around it, from Stephens City to Clear Brook.</p>`); return; }
  pin?.remove(); pinned = {n: name, at: [ll.lat, ll.lng]};
  pin = L.marker(ll, {zIndexOffset: 2000, icon: L.divIcon({className: '', iconSize: [0, 0], html: '<svg width="34" height="44" viewBox="0 0 34 44" style="position:absolute;left:-17px;top:-43px"><path d="M17 43C8 30 2 24 2 16a15 15 0 0 1 30 0c0 8-6 14-15 27z" fill="#f5c542" stroke="#14191c" stroke-width="2"/><circle cx="17" cy="16" r="5" fill="#14191c"/></svg>'})}).addTo(map);
  const near = EVENTS.filter(e => e.b).map(e => ({e, ...nearest(ll, e)})).sort((a, b) => a.m - b.m).slice(0, 3);
  const spot = PLACES.map(p => ({p, m: ll.distanceTo(p.at)})).sort((a, b) => a.m - b.m).slice(0, 3);
  const top = near[0], who = top.who && `${{u: 'Union', c: 'Confederate'}[top.who[0]]} ${top.who[2] === 2 ? 'guns' : 'troops'}`, ph = top.who && BATTLES[top.e.id].ph[top.i];
  const lead = top.m < 700 ? (who ? `${who} were right in this area during ${top.e.id === 'dep63' ? 'the retreat to Stephenson’s Depot' : lower(top.e.n)}. On this map that is ${top.who[1]}, at the step marked “${ph.t}.”` : `This is ${lower(top.e.n)} ground.`) : `The closest fighting on this map was ${lower(top.e.n)}, ${away(top.m)}.`;
  const ft = Math.round(height(ll.lat, ll.lng) * 3.281), forts = ['milroy', 'star'].map(i => P[i]).filter(f => ll.distanceTo(f.at) < 6500), seen = dem ? forts.filter(f => sees(ll, f)) : [];
  const sight = !dem || !forts.length ? '' : `<p>${seen.length ? `Over bare ground, ${seen.map(f => f.n).join(' and ')} had a clear view of this spot` : `The hills hide this spot from ${forts.map(f => f.n).join(' and ')}`}. You are ${ft.toLocaleString('en-US')} feet above sea level.</p>`;
  hot = spot.map(s => s.p.id); clearArmy(); marks();
  card(`${X}<div class="date">What happened near</div><h2>${esc(name)}</h2><p>${esc(lead)}</p>${sight}${standBtn([ll.lat, ll.lng])}${near.map(n => goBtn(n.e, n.m < 400 ? 'right around here' : away(n.m), n.who ? n.i : -1)).join('')}${spot.map(s => `<button class="go" data-p="${s.p.id}"><b>${esc(s.p.n)}</b><small>${where(ll, s.p.at)}</small></button>`).join('')}<p class="note">Distances to army movements are approximate.</p>`);
  fly([[ll.lat, ll.lng], ...spot.map(s => s.p.at)], 15.5);
}
const lower = n => /^(First|Second|Third)/.test(n) ? 'the ' + n + (/Battle/.test(n) ? '' : ' battle') : 'the fight at ' + n;
$('card').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (bt && $('step')) {
    const last = bt.b.ph.length - 1;
    if (b.dataset.rate) setRate(+b.dataset.rate);
    if (b.dataset.slow) setSlow(+b.dataset.slow); if (b.id === 'bact') nextAct();
    if (b.id === 'bplay') playPause();
    if (b.id === 'bprev' || b.id === 'bnext') { stop(); goStep(Math.min(last, Math.max(0, bt.i + (b.id === 'bnext' ? 1 : -1))), b.id === 'bnext'); }
    if (b.dataset.act) return tour.visit(window.Happens(bt.e.id, bt.i)[+b.dataset.act]);
    if (b.dataset.step) { stop(); goStep(+b.dataset.step); $('bars').children[bt.i].focus(); }
  }
  if ('leave' in b.dataset) { stop(); ev = null; hot = []; clearArmy(); chips(); marks(); showHold(hold(day)); return; }
  if (b.id === 'x') { hot = ev ? ev.p : []; chips(); marks(); if (ev) { arrows(ev); showEvent(ev); } else showHold(hold(day)); }
  if (b.dataset.e) goEvent(EVENTS.find(v => v.id === b.dataset.e), b.dataset.i && +b.dataset.i);
  if (b.dataset.stand) standHere(b);
  if (b.dataset.pic) showPic(b.dataset.pic);
  if (b.dataset.p) showPlace(P[b.dataset.p]);
  if (b.dataset.m) { lay(b.dataset.m); }
};

// ---- chips ----
let over = null, fade = .85;
map.getPane('old').style.opacity = fade;
// Zoomed in, the parts of the old map in view are laid on top at the full size of the Library’s scan.
function sharpen() {
  if (!over) return;
  const {k, at} = over, D = DETAIL[k], [[s, w], [n, e]] = OLD[k].box, my = a => Math.asinh(Math.tan(a * Math.PI / 180)), T = my(n), B = my(s), lat = y => Math.atan(Math.sinh(T + (B - T) * Math.min(1, y * 2048 / D.h))) * 180 / Math.PI, lng = x => w + (e - w) * Math.min(1, x * 2048 / D.w);
  const v = map.getBounds().pad(.25), need = (e - w) / 360 * 256 * 2 ** map.getZoom() * devicePixelRatio > {k62: 2600, h63: 3000, s64: 4000}[k] * .8;
  for (const [x, y] of D.t) { const id = x + '-' + y, b = L.latLngBounds([lat(y + 1), lng(x)], [lat(y), lng(x + 1)]), see = need && v.intersects(b); if (see && !at[id]) at[id] = L.imageOverlay(`old/${k}-${id}.webp`, b, {pane: 'old', className: 'oldmap', zIndex: 2}).addTo(map); else if (!see && at[id]) { at[id].remove(); delete at[id]; } }
}
map.on('moveend zoomend', sharpen);
function lay(k) {
  if (over) for (const id in over.at) over.at[id].remove();
  over?.l.remove();  over = k && over?.k !== k ? {k, l: L.imageOverlay(OLD[k].img, OLD[k].box, {pane: 'old', className: 'oldmap'}).addTo(map), at: {}} : null; sharpen();
  $('fade').hidden = !over; chips(); labels(); land?.old(over?.k, fade);
  const go = document.querySelector('#card [data-m]'); if (go) go.hidden = over?.k === go.dataset.m;
  if (!over) return;
  $('fname').textContent = OLD[k].b ? 'July 1864' : OLD[k].n.slice(0, 4);
}
function showOld(k) {
  lay(k); if (!over || bt || tour?.on) return; // in a battle the map just goes under the units
  hot = []; clearArmy(); marks();
  card(`${X}<div class="date">Library of Congress</div><h2>${esc(OLD[k].n)}</h2><p>${esc(OLD[k].t)}</p><p>Use the slider to fade between then and now.</p>${EVENTS.filter(e => e.m === k).map(goBtn).join('')}${src(OLD[k].s)}`);
  if (!map.getBounds().intersects(OLD[k].view || OLD[k].box)) fly(OLD[k].view || OLD[k].box, 13.5);
}
$('fr').oninput = () => { fade = $('fr').value / 100; map.getPane('old').style.opacity = fade; land?.old(over?.k, fade); };
$('fr').onchange = () => labels();
function chips() {
  $('chips').innerHTML = `<button data-three aria-pressed="${!!land?.on}" ${wait3 ? 'disabled' : ''}>${wait3 ? 'Loading…' : '3D view'}</button>` + Object.keys(OLD).map(k => `<button data-old="${k}" aria-pressed="${over?.k === k}" title="${esc(OLD[k].n)}">${OLD[k].b || OLD[k].n.slice(0, 4)} map</button>`).join('') + `<button data-then aria-pressed="${land?.on ? then3 : then}">1860s landscape</button>` + ['fort', 'hq', 'hosp', 'life', 'cem'].map(k => `<button data-k="${k}" aria-pressed="${shown.has(k)}">${KINDS[k]}</button>`).join('') + `<button data-pics aria-pressed="${pics}">Pictures</button>` + '<button data-about>Sources</button>';
}
function showKind(k) {
  shown.add(k); const ps = PLACES.filter(p => p.k === k);
  hot = ps.map(p => p.id); clearArmy(); marks(); chips();
  card(`${X}<h2>${KINDS[k]}</h2>${ps.map(p => `<button class="go" data-p="${p.id}"><b>${esc(p.n)}</b><small>${esc(p.t.split(/(?<=[a-z]{3}\.) /)[0])}</small></button>`).join('')}`);
  fly(ps.map(p => p.at), 15);
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; if ('three' in b.dataset) return three(); if (!bt) stop(); if ('pics' in b.dataset) { pics = !pics; pics ? shots.addTo(map) : shots.remove(); chips(); marks(); } else if ('about' in b.dataset) $('dlg').showModal(); else if (b.dataset.old) showOld(b.dataset.old); else if ('then' in b.dataset) { if (land?.on) { then3 = !then3; chips(); land.landscape(); } else { then = !then; thenNow(); } } else { const k = b.dataset.k; shown.delete(k) || shown.add(k); chips(); marks(); tags(); }; };

// ---- timeline ----
const t = $('t'); t.min = T0; t.max = T1;
const pc = d => (d - T0) / (T1 - T0) * 100;
$('rib').innerHTML = HOLD.map((h, i) => `<i class="h${h[1]}" style="width:${pc(HOLD[i + 1] ? num(HOLD[i + 1][0]) : T1) - pc(num(h[0]))}%"></i>`).join('');
$('ticks').innerHTML = EVENTS.map(e => `<b class="${e.b ? '' : 'm'}" style="left:${pc(e.t0)}%"></b>`).join('') + [1862, 1863, 1864, 1865].map(y => `<span style="left:${pc(num(y + '-01-01'))}%">${y}</span>`).join('');
t.oninput = () => { tour?.quit(); stop(); setDay(+t.value); };
t.onchange = () => { if (ev) goEvent(ev); };
// The handle on the step's bar. While it is held the step stands still under it. Letting go plays on, or stays, as it was before.
$('card').addEventListener('pointerdown', e => { if (e.target.id === 'seek' && bt) { bt.drag = true; if (playing) stop(); } });
$('card').addEventListener('input', e => { if (e.target.id === 'seek' && bt?.seek) { if (playing) stop(); bt.seek(e.target.value / 1000); } });
const drop_ = () => { if (bt?.drag) { bt.drag = false; paintCtl(); } }; addEventListener('pointerup', drop_); addEventListener('pointercancel', drop_); $('card').addEventListener('change', e => { if (e.target.id === 'seek') drop_(); });
// Keys for a battle on the map: comma and full stop slower and faster (slower than one eighth is slow motion), Space play and pause, left and right the step before and after. A story being played keeps Space and the arrows for itself, and so does a text field. The 3D view keeps the arrows while it has the focus, for moving about.
const battleKey = e => bt && $('step') && !tour?.on && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest?.('input:not([type=range]),textarea,select,dialog') && !document.querySelector('dialog[open]');
addEventListener('keydown', e => {
  if (!battleKey(e)) return; const k = e.key, t = e.target;
  if (k === ',' || k === '<' || k === '.' || k === '>') { e.preventDefault(); faster(k === ',' || k === '<' ? -1 : 1); return; }
  if (k === ' ') { if (t.closest?.('button,a,summary') && !t.closest('.ctl,#bars,#bspeed,#bslow,#bact')) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) playPause(); return; }
  if (!/^Arrow(Left|Right)$/.test(k) || t.id === 'seek' || t.closest?.('#land')) return;
  e.preventDefault(); e.stopPropagation(); if (e.repeat) return; const last = bt.b.ph.length - 1, to = bt.i + (k === 'ArrowRight' ? 1 : -1); if (to < 0 || to > last) return; stop(); goStep(to, k === 'ArrowRight');
}, true);
addEventListener('keyup', e => { if (e.key === ' ' && battleKey(e) && e.target.closest?.('.ctl,#bars,#bspeed,#bslow,#bact')) e.preventDefault(); }, true);
const step = n => { tour?.quit(); stop(); const e = n > 0 ? EVENTS.find(v => v.t0 > day) : EVENTS.filter(v => v.t0 < day).at(-1); if (e) goEvent(e); };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
const face = () => { $('play').innerHTML = playing ? '<svg width="16" height="16" fill="currentColor"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg>' : '<svg width="16" height="16" fill="currentColor"><path d="M3 1l12 7-12 7z"/></svg>'; $('play').setAttribute('aria-label', playing ? 'Pause' : 'Play the war'); };
function stop() { pause(); if (playing) { cancelAnimationFrame(playing); playing = 0; face(); } }
$('play').onclick = () => {
  if (playing) return stop(); tour?.quit();
  if (day >= T1) setDay(T0);
  let d = day, last = performance.now(), wait = 0;
  const tick = now => {
    const dt = Math.min(100, now - last); last = now;
    if (bt?.auto) wait = 2500;
    else if ((wait -= dt) <= 0) {
      const nx = EVENTS.find(e => e.t0 > d); d += dt * .05;
      if (nx && d >= nx.t0) { d = nx.t0; goEvent(nx); wait = 6500; } else setDay(d);
      if (d >= T1 && wait <= 0) return stop();
    }
    playing = requestAnimationFrame(tick);
  };
  playing = requestAnimationFrame(tick); face();
};

// ---- search ----
const AB = {st: 'street', ave: 'avenue', av: 'avenue', rd: 'road', dr: 'drive', ln: 'lane', ct: 'court', blvd: 'boulevard', cir: 'circle', pl: 'place', ter: 'terrace', hwy: 'highway', n: 'north', s: 'south', e: 'east', w: 'west', pk: 'pike'};
const norm = s => s.toLowerCase().replace(/[.,#']/g, ' ').split(/\s+/).filter(Boolean).map(x => AB[x] || x);
function look(text) {
  const w = norm(text.replace(/,?\s*(va|virginia)?\s*\d{5}\s*$/i, '').replace(/(,\s*|\s+)(va|virginia)\s*$/i, '').replace(/,\s*[a-z ]*$/i, '')), out = [];
  if (!w.length) return out;
  const no = /^\d/.test(w[0]) ? w.shift() : null;
  if (w.length) {
    const m = addr.filter(a => w.every((x, i) => i === w.length - 1 ? a.w.some(y => y.startsWith(x)) : a.w.includes(x))).sort((a, b) => a.s.length - b.s.length);
    for (const a of m) {
      if (out.length > 5) break;
      const list = (a.p ||= a.raw.split(' ').map(q => { const [n, y, x] = q.split(':'); return [n.replace(/_/g, ' '), 39 + y / 1e5, -78 - x / 1e5]; }));
      let hit = no && list.find(q => q[0].toLowerCase() === no), about = '';
      if (!hit && no) { hit = list.reduce((b, q) => Math.abs(parseInt(q[0]) - parseInt(no)) < Math.abs(parseInt(b[0]) - parseInt(no)) ? q : b); about = 'Closest number on this street, '; }
      const mid = hit || list[list.length >> 1];
      out.push({n: hit ? `${hit[0]} ${a.s}` : a.s, d: about + a.z, x: !about, go: () => ground(L.latLng(mid[1], mid[2]), hit ? `${hit[0]} ${a.s}` : a.s)});
    }
    if (no) out.sort((a, b) => b.x - a.x);
  }
  if (!no) {
    const s = w.join(' ');
    out.unshift(...PLACES.filter(p => norm(p.n.replace('’', "'")).join(' ').includes(s)).slice(0, 3).map(p => ({n: p.n, d: KINDS[p.k], x: 1, go: () => showPlace(p)})), ...EVENTS.filter(e => norm(e.n).join(' ').includes(s)).slice(0, 3).map(e => ({n: e.n, d: long(e.t0), x: 1, go: () => goEvent(e)})));
  }
  return out.slice(0, 7);
}
const isQ = s => /\?\s*$|^(show|where|who|what|when|why|how|tell|which|did|was|were|is|are|can|take|find)\b/i.test(s.trim());
let opts = [], sel = -1;
function suggest() {
  const s = $('q').value.trim(); sel = -1;
  opts = s.length < 2 || isQ(s) ? [] : look(s);
  $('sug').innerHTML = opts.map((o, i) => `<li><button type="button" data-i="${i}">${esc(o.n)}<small>${esc(o.d)}</small></button></li>`).join('');
  $('sug').hidden = !opts.length;
}
const pick = o => { tour?.quit(); $('sug').hidden = true; $('q').value = o.n; $('q').blur(); stop(); o.go(); };
$('q').oninput = suggest;
$('q').onkeydown = e => {
  if (e.key === 'Escape') $('sug').hidden = true;
  if (!/^Arrow(Up|Down)$/.test(e.key) || !opts.length) return;
  e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + opts.length) % opts.length;
  $('sug').querySelectorAll('button').forEach((b, i) => b.classList.toggle('sel', i === sel));
};
$('sug').onclick = e => { const b = e.target.closest('button'); if (b) pick(opts[b.dataset.i]); };
$('find').onsubmit = e => { e.preventDefault(); const s = $('q').value.trim(); if (!s) return; tour?.quit(); if (!opts.length && !isQ(s)) opts = look(s); if (opts.length && !isQ(s)) return pick(opts[Math.max(0, sel)]); if (/^\d+\s/.test(s) && !isQ(s)) return card(`${X}<h2>I can’t find that address</h2><p>Check the spelling, try just the street name, or tap the spot on the map.</p>`); ask(s); };

// ---- questions ----
let sample = null, busy = 0;
const FACTS = () => JSON.stringify({places: PLACES.map(p => ({id: p.id, type: KINDS[p.k], name: p.n, text: p.t})), events: EVENTS.map(e => ({id: e.id, date: e.d, name: e.n, text: e.t, losses_union_confederate: e.loss, places: e.p, steps: BATTLES[e.id]?.ph.map((p, i) => [i, p.t, p.n, p.x]), units: BATTLES[e.id] && Object.entries(BATTLES[e.id].units).map(([u, [s, n, k]]) => { const q = UNITS[e.id][u]; return [n, SIDE[s].slice(12) + ' ' + KIND[k || 0], q.w, q.n && (k === 2 ? 'guns: ' : 'strength: ') + q.n, q.l && 'losses: ' + q.l, q.t].filter(Boolean).join(' | '); })})), who_held_the_town_from: HOLD.map(h => [h[0], SIDE[h[1]], h[2]])});
const STOP = new Set('show me where what who when why how the a an of in on at was were is are did do does to and for were there happen happened during tell about civil war winchester town map battle can you us i'.split(' '));
function plain(s) {
  const l = s.toLowerCase();
  for (const [r, k] of [[/\bforts?\b|earthwork/, 'fort'], [/headquarter|generals?\b/, 'hq'], [/hospital|wounded/, 'hosp'], [/cemeter|buried|grave/, 'cem']]) if (r.test(l) && !/(star|west|milroy|collier)/.test(l)) return () => showKind(k);
  const w = l.replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(x => x.length > 2 && !STOP.has(x));
  const score = o => w.reduce((n, x) => n + (o.n.toLowerCase().includes(x) ? 3 : 0) + (o.t.toLowerCase().includes(x) ? 1 : 0), 0);
  const b = [...EVENTS, ...PLACES].map(o => [score(o), o]).sort((a, c) => c[0] - a[0])[0];
  return b[0] ? () => b[1].d ? goEvent(b[1]) : showPlace(b[1]) : null;
}
async function ask(s) {
  tour?.quit(); stop(); $('sug').hidden = true; $('q').blur();
  const me = ++busy, local = plain(s);
  const fall = () => local ? local() : card(`${X}<h2>I don’t have that one</h2><p>Try a place, a battle or a general, or tap the map.</p>`);
  if (!sample) return fall();
  card(`${X}<div class="date">You asked</div><h2>${esc(s)}</h2><p>Looking through the record…</p>`);
  try {
    const r = await sample.json(`You answer questions for a map of Winchester, Virginia in the Civil War. The person may know this history well, so accuracy matters more than anything. Use ONLY the record below. If it does not hold the answer, say plainly that this map does not cover it. Do not add facts from memory. Answer in one to three plain spoken sentences.\nReply with JSON only: {"answer": string, "places": [place ids to light up on the map, up to 8], "event": one event id to jump the timeline to, or null, "step": the number of the step in that event that best shows the answer, or null}\nThe timeline is now at ${long(day)}.\nRECORD:\n${FACTS()}\nQUESTION: ${s}`);
    if (me !== busy) return;
    const ps = (Array.isArray(r.places) ? r.places : []).filter(i => P[i]).slice(0, 8), e = EVENTS.find(v => v.id === r.event);
    if (typeof r.answer !== 'string') return fall();
    if (e) { setDay(e.t0); arrows(e); if (BATTLES[e.id]?.ph[r.step]) goStep(r.step, false); }
    if (ps.length) hot = ps; marks();
    const S = [...new Set([...(e ? e.s : []), ...ps.flatMap(i => P[i].s)])].slice(0, 6);
    card(`${X}<div class="date">You asked: ${esc(s)}</div><p style="font:500 20px/1.35 var(--slab);margin-top:8px">${esc(r.answer)}</p>${e ? goBtn(e, BATTLES[e.id]?.ph[r.step]?.t, r.step) : ''}${ps.slice(0, 5).map(i => `<button class="go" data-p="${i}"><b>${esc(P[i].n)}</b></button>`).join('')}<p class="note">Written by Claude from this map’s own record.</p>${S.length ? src(S) : ''}`);
    const pts = [...ps.map(i => P[i].at), ...(e?.a || []).flatMap(a => a[2]), ...(bt ? frame(bt.b, bt.i) : [])]; if (pts.length) fly(pts, 15);
  } catch (x) { if (x?.code === 'not_granted') sample = null; if (me === busy) fall(); }
}
window.claude?.use?.('sample').then(s => sample = s, () => {});
window.claude?.use?.('dictation').then(d => {
  if (!d) return;
  const m = $('mic'); let on = false, said = ''; m.hidden = false;
  d.onPartial(({text}) => $('q').value = (said + ' ' + text).trim());
  d.onFinal(({text}) => { said = (said + ' ' + text).trim(); $('q').value = said; if (on) d.stop().catch(() => {}); });
  d.onState(({state}) => { const was = on; on = state === 'listening'; m.classList.toggle('on', on); m.setAttribute('aria-label', on ? 'Stop listening' : 'Speak your question'); if (was && state === 'idle' && said) { const s = said; said = ''; setTimeout(() => { const o = isQ(s) ? [] : look(s.replace(/[.?]$/, '')); o.length && /^\d/.test(s) ? pick(o[0]) : ask(s); }, 50); } });
  m.onclick = () => { if (on) return d.stop().catch(() => {}); said = ''; $('q').value = ''; d.start().catch(() => {}); };
}, () => {});

$('about').onclick = () => $('dlg').showModal(); $('ok').onclick = () => $('dlg').close();
onresize = () => map.invalidateSize();

// ---- wartime pictures ----
// Who made it, which collection holds it, and the rights line from its record.
const credit = p => p.cm ? `${p.lic}, via Wikimedia Commons.${p.rs ? ' Resized.' : ''}` : p.col ? `${p.col}, Library of Congress. ${p.lic}.` : p.id ? 'Library of Congress. No known restrictions on publication.' : '';
const picLink = p => `<a href="${esc(p.url || `https://www.loc.gov/item/${p.id}/`)}" target="_blank" rel="noopener">${esc(p.from || (p.full ? 'Its record at the Library of Congress' : 'Library of Congress'))}</a>`;
// A photograph from Wikimedia Commons: its author as the file names them, the date, the licence linked to its deed, and the file's own page.
const ccLine = p => `${esc(p.by)}, ${esc(p.d)}. <a href="${esc(p.lu)}" target="_blank" rel="noopener">${esc(p.lic)}</a>, <a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.cm.replace(/ /g, '_'))}" target="_blank" rel="noopener">via Wikimedia Commons</a>.${p.rs ? ' Resized.' : ''}`;
const picImg = (k, p = PICS[k]) => `<img src="pics/${k}.jpg" width="${p.w}" height="${p.h}" alt="${esc(p.n)}" loading="lazy">`;
const thumb = ([k, p]) => { const q = PICS[p.now], cm = p.cm || q?.cm, sm = (v, w) => v.cm ? '' : `${w}${esc(v.by)}. ${esc(credit(v))} `;
  const cc = cm ? `<p class="cc">${q ? `${p.cm ? `Then: ${ccLine(p)} ` : ''}${q.cm ? `Now: ${ccLine(q)}` : ''}` : ccLine(p)}</p>` : '';
  const h = q
  ? `<button class="thumb two" data-pic="${k}" title="See them larger"><span class="duo"><span>${picImg(k)}<b>Then</b> ${esc(p.d)}</span><span>${picImg(p.now)}<b>Now</b> ${esc(q.d)}</span></span><span>${esc(p.n)}, with the same place today</span>${p.cm && q.cm ? '' : `<small>${sm(p, 'Then: ')}${sm(q, 'Now: ')}</small>`}</button>`
  : `<button class="thumb" data-pic="${k}" title="See it larger">${picImg(k)}<span>${esc(p.n)}${p.cm ? '' : `. ${esc(p.by)}, ${esc(p.d)}`}</span>${!p.cm && credit(p) ? `<small>${esc(credit(p))}</small>` : ''}</button>`;
  return cm ? `<div class="tw${q ? ' two' : ''}">${h}${cc}</div>` : h; };
const nowOf = k => Object.keys(PICS).find(j => PICS[j].now === k);
const placeOf = k => PICPLACE[k] || PICS[k].p;
// The pictures on a place's card. A present-day picture that has an older partner is shown beside it, not again on its own.
function placePics(id) {
  const ks = Object.keys(PICS).filter(k => placeOf(k) === id && !nowOf(k)), t = TODAY[id] && !ks.some(k => /20\d\d/.test(PICS[PICS[k].now || k].d)) && (SRC[TODAY[id]] || TODAY[id]);
  return (ks.length > 3 ? `<div class="pgrid">${ks.map(k => thumb([k, PICS[k]])).join('')}</div>` : ks.map(k => thumb([k, PICS[k]])).join('')) + (t ? `<p class="today">No present-day photograph that may be reused was found for this place. <a href="${esc(t[1])}" target="_blank" rel="noopener">See it today: ${esc(t[0])}</a></p>` : '');
}
function showPic(k) {
  if (nowOf(k)) k = nowOf(k);
  const p = PICS[k], q = PICS[p.now], e = p.b && EVENTS.find(v => v.id === p.b[0]);
  const cred = (j, v) => v.cm ? `<p class="cred">${ccLine(v)}${v.full ? ` Title of the file: “${esc(v.full)}”.` : ''}</p>` : `<p class="cred">${v.full ? `Title in the record: “${esc(v.full)}”. ` : ''}${esc(credit(v))} ${picLink(v)}</p>`;
  const more = p.g ? Object.keys(PICS).filter(j => PICS[j].g === p.g && j !== k && j !== p.now && !nowOf(j)) : [];
  $('pic').innerHTML = `<button class="shut" aria-label="Close">×</button>` + (q
    ? `<div class="duo big"><figure>${picImg(k)}<figcaption><b>Then</b> ${esc(p.by)}, ${esc(p.d)}</figcaption></figure><figure>${picImg(p.now)}<figcaption><b>Now</b> ${esc(q.by)}, ${esc(q.d)}</figcaption></figure></div><div><h2>${esc(p.n)}, with the same place today</h2><p>${esc(p.t)}</p>${p.x ? `<p class="note">${esc(p.x)}</p>` : ''}${cred(k, p)}<p>${esc(q.t)}</p>${q.x ? `<p class="note">${esc(q.x)}</p>` : ''}${cred(p.now, q)}`
    : `${picImg(k)}<div><h2>${esc(p.n)}</h2><p class="date">${esc(p.by)}, ${esc(p.d)}</p><p>${esc(p.t)}</p>${p.x ? `<p class="note">${esc(p.x)}</p>` : ''}${credit(p) ? cred(k, p) : ''}`)
    + (more.length ? `<p class="more">More from ${esc(p.g)}</p><div class="strip">${more.map(j => `<button data-pic="${j}" title="${esc(PICS[j].n)}">${picImg(j)}</button>`).join('')}</div>` : '')
    + `<p class="row">${p.at && !p.sub ? `<button data-now="${k}">${p.az == null ? 'Stand here in 3D' : 'See the same view in 3D'}</button>` : ''}${e && !tour?.on && !(bt?.e === e && bt.i === p.b[1]) ? `<button class="quiet" data-go="${k}">Go to this moment in the battle</button>` : ''}${tour?.on ? '' : '<button class="quiet" data-gal>All the pictures</button>'}${credit(p) ? '' : picLink(p)}</p></div>`;
  if (!$('pic').open) $('pic').showModal(); $('pic').scrollTop = 0;
}
// Every picture on one page, grouped by place. A picture opens its place's card, or its step of the battle, and the map goes there.
function gallery() {
  const ks = Object.keys(PICS), tile = k => `<button data-k="${k}" title="${esc(PICS[k].n)}">${picImg(k)}<span>${esc(PICS[k].n)}</span><small>${esc(PICS[k].d)}</small></button>`, sec = (n, a) => a.length ? `<h3>${esc(n)}</h3><div class="tiles">${a.map(tile).join('')}</div>` : '';
  const gs = [...new Set(ks.map(k => PICS[k].g).filter(Boolean))];
  $('gal').innerHTML = `<button class="shut" aria-label="Close">×</button><h2>All the pictures</h2><p class="note">${ks.length} pictures, grouped by place. Choose one to go to its place on the map. Each picture’s card gives its maker, its collection and its rights.</p>`
    + PLACES.map(pl => sec(pl.n, ks.filter(k => placeOf(k) === pl.id))).join('') + gs.map(g => sec(g, ks.filter(k => PICS[k].g === g))).join('')
    + EVENTS.filter(e => BATTLES[e.id]).map(e => sec(e.n, ks.filter(k => !placeOf(k) && !PICS[k].g && PICS[k].b?.[0] === e.id))).join('');
  $('gal').showModal(); $('gal').scrollTop = 0;
}
$('gal').onclick = e => {
  const b = e.target.closest('button'); if (e.target === $('gal') || b?.className === 'shut') return $('gal').close(); if (!b) return;
  const k = b.dataset.k, p = PICS[k], pl = placeOf(k); $('gal').close(); $('dlg').close();
  if (tour?.on) return showPic(k);
  stop();
  if (pl) return showPlace(P[pl]);
  if (p.b && !p.g) return goEvent(EVENTS.find(v => v.id === p.b[0]), p.b[1]);
  const at = p.at || Object.values(PICS).find(v => v.g === p.g && v.at)?.at; if (at) fly([at], 16);
  showPic(k);
};
$('galgo').onclick = gallery;
$('pic').onclick = async e => {
  const b = e.target.closest('button'); if (e.target === $('pic') || b?.className === 'shut') return $('pic').close(); if (!b) return;
  if (b.dataset.pic) return showPic(b.dataset.pic);
  $('pic').close(); if ('gal' in b.dataset) return gallery();
  const k = b.dataset.now || b.dataset.go, p = PICS[k]; if (b.dataset.go) return goEvent(EVENTS.find(v => v.id === p.b[0]), p.b[1]);
  stop(); if (tour?.on) ; else if (p.b) goEvent(EVENTS.find(v => v.id === p.b[0]), p.b[1]); else setDay(num(p.day));
  if (await three(true)) { then_(k); land.stand(...p.at, p.az, true, p.fov || (p.az == null ? 52 : 30)); }
};
// Holds the old drawing up against the view, so the two can be compared.
function then_(k) { const p = PICS[k], h = $('held'); h.hidden = !k; h.style.maxWidth = p?.small ? '300px' : ''; if (k) h.innerHTML = `<button class="shut" aria-label="Put the picture away">×</button><img src="pics/${k}.jpg" width="${p.w}" height="${p.h}" alt="${esc(p.n)}"><p>${esc(p.by)}, ${esc(p.d)}</p>`; land?.refresh(); }
$('held').onclick = e => { if (e.target.closest('.shut')) then_(); };

// ---- 3D view ----
let wait3 = null;
const standBtn = at => `<button class="to3" data-stand="${at.join()}">Stand here in 3D</button>`;
const load = u => new Promise((y, n) => { const s = document.createElement('script'); s.src = u + '?v=aebec8bd7e'; s.onload = y; s.onerror = n; document.head.append(s); });
const camera3 = () => { const c = map.getCenter(), v = view(), s = map.getSize(), q = map.containerPointToLatLng([(v.l + s.x - v.r) / 2, (v.t + s.y - v.b) / 2]); return [q.lat, q.lng, 40075016 * Math.cos(c.lat * Math.PI / 180) / 2 ** (map.getZoom() + 8) * s.y / .8284]; };
// Turns the 3D view on or off. It carries the same place, scale and battle step across.
async function three(on = !land?.on) {
  if (on === !!land?.on) return on;
  if (!on) {
    const {at, dist} = land.close(), v = view(), s = map.getSize(); then_(); document.body.classList.remove('three');
    const z = Math.min(16, Math.max(11.5, Math.log2(40075016 * Math.cos(at[0] * Math.PI / 180) * s.y / .8284 / dist) - 8));
    const c = map.unproject(map.project(at, z).add([s.x / 2 - (v.l + s.x - v.r) / 2, s.y / 2 - (v.t + s.y - v.b) / 2]), z);
    map.setView(c, z, {animate: false}); chips(); placeAt(); tags(); return false;
  }
  if (wait3) return wait3;
  wait3 = (async () => {
    if (!land) {
      if (!window.THREE) await load('three.js');
      if (!window.Land) { await Promise.all((window.PART_FILES || []).map(f => load('parts/' + f + '.js'))); await Promise.all([load('era.js'), load('acts.js').then(() => load('land.js')), load('scene.js')]); }
      const l = Land({COL, PLACES, PICS, OLD, DETAIL, calm, bt: () => bt, then: () => then3, mark: (m, at) => { stop(); noteTip(m, at); }, free: () => { const v = view(), h = $('held'); if (!h.hidden && !small() && !h.style.maxWidth) v.b = h.offsetHeight + 76; return v; }, visible: p => LAYERS.includes(p.k) || hot.includes(p.id) ? visible(p) : true, hot: p => hot.includes(p.id), pics: () => pics, pin: () => pin && !bt ? pinned : pinned && land?.mode === 'ground' ? pinned : null,
        icon: k => `<svg viewBox="0 0 18 18" width="16" height="16" fill="#14191c" stroke="#f1f1e6" stroke-width=".8">${ICON[k]}</svg>`, date: () => new Date(day * DAY).toISOString(),
        touring: () => !!tour?.on, cue: () => tour?.cue, letgo: () => tour?.letgo(), visit: e => tour?.visit(e), unitTip, click: ll => { if (ll) tapped(L.latLng(ll)); else closeTip(); }, place: p => { stop(); bt || tour?.on ? placeTip(p) : showPlace(p); }, picture: k => { stop(); showPic(k); }, moved: () => tipAt && placeAt(), frame: () => bt && frame(bt.b, bt.i), rows: rowsIn});
      await l.ready; land = l; land.old(over?.k, fade);
    }
    document.body.classList.add('three'); land.open(...camera3()); if (!(bt && !tour?.on && land.focus())) land.tilt(); return true;
  })();
  chips();
  try { return await wait3; } catch (x) { console.warn(x); card(`${X}<h2>The 3D view didn’t start</h2><p>It needs a browser with 3D graphics turned on. The flat map still works.</p>`); return false; } finally { wait3 = null; chips(); }
}
// From a unit's card: the 3D view goes down beside that unit and stays with it.
async function watchUnit(id) { if (!await three(true)) return; closeTip(); for (let i = 0; i < 60 && !land.follow(id); i++) await new Promise(y => setTimeout(y, 50)); }
async function standHere(b) {
  const w = b.dataset.with, at = b.dataset.stand?.split(',').map(Number); b.disabled = true;
  if (!w) stop();
  const up = await three(true); b.disabled = false; if (!up) return;
  then_(); if (!w) return land.stand(...at);
  // Wait for the figures to be placed, then stand just behind them.
  for (let i = 0; i < 60 && !land.behind(w); i++) await new Promise(y => setTimeout(y, 50));
  const q = land.behind(w); closeTip(); if (q) land.stand(...q[0], q[1], true);
}

// ---- stories ---- The player is in tour.js. This hands it the parts of the page it works.
tour = window.Tour?.({$, esc, map, calm, num, long, P, PLACES, PICS, SRC, EVENTS, BATTLES, COL, B, arrowsR, three, view, hush, utter, voice, stop, closeTip, thumb, showPic, still, fly, unpicture: () => then_(),
  land: () => land, hot: l => { hot = l; marks(); }, frame: () => bt && frame(bt.b, bt.i), date: d => setDay(d, false, true),
  // o, when a story plays by itself: {hold: wait at the start of the step until told, over: milliseconds the movement should about last}
  battle(id, i, o) { const e = EVENTS.find(v => v.id === id); setDay(e.t0); if (ev !== e || !bt) { ev = e; hot = e.p; arrows(e); showEvent(e); } i = Math.min(i, bt.b.ph.length - 1); bt.slow = o?.over ? Math.min(2, Math.max(1, o.over / Moves.plan(bt.b, i).dur)) : 1; bt.hold = o?.hold && !calm ? 0 : undefined; goStep(i, !o?.still, false); marks(); },
  bt: () => bt,
  speak(o) { hush(); saying = o; Sound.mood({voice: true}); },
  save: () => ({day, ev, hot, bt: bt && {i: bt.i}, html: $('card').innerHTML, key: $('card').dataset.h, top: $('card').scrollTop, c: map.getCenter(), z: map.getZoom()}),
  restore(o) { if (bt) { bt.slow = 1; bt.hold = undefined; } setDay(o.day, false, !o.ev); if (o.ev && o.ev !== ev) { ev = o.ev; arrows(ev); } if (o.bt && bt) goStep(o.bt.i, false, false); else if (!o.bt) clearArmy(); if (!o.bt && o.ev && !BATTLES[o.ev.id]) arrows(o.ev); hot = o.hot; marks(); chips(); $('card').innerHTML = o.html; if (o.key != null) $('card').dataset.h = o.key; $('card').scrollTop = o.top; paintStep(); }});

// ---- start ----
face(); chips(); setDay(day); flyEvent(ev);
const rowsIn = fetch('map.json?v=aebec8bd7e').then(r => r.json()).then(rows => {
  const g = {};
  for (const r of rows) {
    if (r.k in W) (g[r.k === 'w' && r.n === 'Town Run' ? 'run' : r.k] ||= []).push(...r.l);
    const o = r.n && pike(r.n); if (o && r.k !== 'w') { (g.old ||= []).push(...r.l); r.old = o; }
    if (r.n && !/^[wWx]|city/.test(r.k)) streets.push(r);
  }
  streets.sort((a, b) => 'mtpsr'.indexOf(a.k) - 'mtpsr'.indexOf(b.k));
  for (const k of ['W', 'w', 'run', 'city', 'r', 'x', 's', 'p', 't', 'm', 'old']) if (g[k]) {
    const o = {renderer: roadsR, pane: 'roads', color: C[k], interactive: false, smoothFactor: 1.2, opacity: k === 'x' ? .5 : .92};
    LK[k] = k === 'W' || k === 'city' ? L.polygon(g[k].map(q => [q]), {...o, fill: true, fillColor: C[k], fillOpacity: k === 'W' ? .8 : .2}) : L.polyline(g[k], o);
    if (k !== 'old') LK[k].addTo(map);
  }
  weights(); labels(); const h = hold(day)[1]; LK.city.setStyle({color: COL[h], fillColor: COL[h]}); return rows;
}).catch(() => []);
fetch('addresses.csv?v=aebec8bd7e').then(r => r.text()).then(x => { addr = x.trim().split('\n').slice(1).map(l => { const [s, z, raw] = l.split(','); return {s, z, raw, w: norm(s)}; }); }).catch(() => {});
const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', {willReadFrequently: true}); x.drawImage(im, 0, 0); dem = {w: im.width, h: im.height, d: x.getImageData(0, 0, im.width, im.height).data}; Moves.height = Fire.height = (x, z) => height(...Moves.LL(x, z)); }; im.src = 'elevation.png';
marks();
}

// The row of map buttons can wrap to two rows in a narrower window; what sits under it (the Graphics menu, the Today/1862 fade bar) follows its bottom edge.
{ const c = document.getElementById('chips'), set = () => document.documentElement.style.setProperty('--chipsb', (c.offsetTop + c.offsetHeight) + 'px'); if (c) { new ResizeObserver(set).observe(c); set(); } }
