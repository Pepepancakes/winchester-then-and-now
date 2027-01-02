// The story player: guided tours, stop by stop, over the flat map and the 3D view. Stories live in story-*.js files, format:
// (window.STORIES ||= []).push({id, name, blurb, stops: [{t, x, day, battle: [event, step], at, view: {stand: azimuth} | {dist, pitch, yaw, fixed: keep this view when the story plays by itself} | {map: zoom}, hour, route, guess, sure: a solid documented line, pic, show: [place ids to label], q: {q, by, who, d, f}, s: [keys or [title, url]]}]})
// A stop may be acted out in 3D (scene.js): scene: {id, cam, cues: [[words in the sentence at which it happens ('' the start, 'q' the quotation), second of the scene], ...], to: where the scene's clock stops}.
// eye: whose account the stop itself is, eyes: [{name, t, x, q, s, scene}] the same moment as others lived it. Choosing one reads that account and shows it from there.
// What happens where in the battles: the acted scenes of the stories that belong to one of their steps, and other people's accounts of the same step that have a place of their own.
// {id: the scene, story, stop, eye, name, x, z, lo, to}. AT: scenes whose stop shows no battle, or which belong to another step than their stop.
window.Happens = (() => {
  const AT = {house: ['k2', 5], welcome: ['w1', 4], worsham: null, cut: null}; /* worsham happens at the church, where the scene called church already plays, and cut on the same bridge as the scene called bridge, so it is only in the story */ let all = null;
  // where the scene is at its middle: what its first camera looks at then
  const spot = (id, at) => { const S = window.SCENES?.[id], l = S && (S.cams.main || Object.values(S.cams)[0]); if (!l) return null; const c = (l.filter(k => k[0] <= at).pop() || l[0])[1]; if (c.at) return [...c.at, c.yaw]; let p = null;
    const t = [...S.people || [], ...S.wagons || []].find(p => p.id === c.on).track.map(k => [k[0], p = k[1] || p]); let i = 0; while (i < t.length - 1 && t[i + 1][0] <= at) i++; const u = t[i], v = t[i + 1] || u, f = v === u ? 0 : Math.max(0, (at - u[0]) / (v[0] - u[0])); return [u[1][0] + (v[1][0] - u[1][0]) * f, u[1][1] + (v[1][1] - u[1][1]) * f, c.yaw]; };
  const list = () => {
    const m = {};
    for (const st of window.STORIES || []) st.stops.forEach((s, stop) => [s, ...s.eyes || []].forEach((e, n) => {
      const b = e.scene && (e.scene.id in AT ? AT[e.scene.id] : s.battle); if (!b) return; const l = m[b.join(':')] ||= [], id = e.scene.id, lo = Math.max(0, Math.min(...e.scene.cues.map(c => c[1]))), had = l.find(q => q.id === id);
      if (had) { if (n === 0) { had.lo = Math.min(had.lo, lo); had.to = Math.max(had.to, e.scene.to); } return; }
      if (window.SCENES?.[id]) l.push({id, story: st.id, stop, eye: n - 1, name: e.t, lo, to: e.scene.to});
    }));
    for (const l of Object.values(m)) for (const q of l) { const v = window.SCENES?.[q.id]?.live; if (v) q.to = Math.min(q.to, v.to); } for (const l of Object.values(m)) for (const q of l) [q.x, q.z, q.yaw] = spot(q.id, window.SCENES?.[q.id]?.live?.look ?? (q.lo + q.to) / 2); for (const l of Object.values(m)) for (const q of l) { const s = window.SCENES?.[q.id]?.live?.shift; if (s) { q.x += s[0]; q.z += s[1]; } }
    return m;
  };
  return (id, i) => (all ||= list())[id + ':' + i] || [];
})();
function Tour(ctx) {
const {$, esc, map, calm, PICS, SRC} = ctx, el = $('story'), btn = $('stories'), stories = () => window.STORIES || [], MAIN = () => stories().find(s => s.id === 'winchester') || stories()[0];
const TRI = '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M3 1l12 7-12 7z"/></svg>';
el.innerHTML = '<div id="stext" aria-live="polite"></div><div id="sline"><i></i></div><div id="sbar"><div id="sleft"></div><button id="sback">Back</button><button id="splay" aria-pressed="false"></button><button id="snext">Next</button><button id="sread" aria-pressed="false">Read aloud</button><button id="svoice" aria-pressed="true"></button></div>';
let on = false, story = null, at = 0, list = false, saved = null, me = 0; // me goes up at every move, so that a slow load can tell it is out of date
let put3 = false, flat = false, broken = false, reading = null, timer = 0;
// Playing hands-free: auto while it runs, paused while it waits for the person, ended on the closing page. piece is the sentence being read, run goes up whenever the playing is interrupted.
let auto = false, paused = false, ended = false, mute = false, piece = 0, run = 0, poll = 0, clock = 0, t0 = 0, spent = 0, landed = -1, landedAt = 0;
let solo = false, over = false; // solo: come from a battle to see one scene; over: it has been told
let eye = -1, kick = 0, fresh = false, loose = false, seen = 0, seenAt = 0; // eye: whose account is on; kick goes up when the scene is to be taken up again; loose: the person has moved the view away from it; seen: seconds of the account gone by, without a voice, at the moment seenAt
const trail = L.layerGroup(), base = () => story.stops[at], stop = () => { const s = base(), e = s.eyes?.[eye]; return e ? e.as ||= {...s, route: null, pic: null, q: null, s: s.s, ...e, eyes: null} : s; };

// ---- the panel ----
const links = a => a?.length ? `<details><summary>Sources</summary><div class="src">${a.map(k => Array.isArray(k) ? k : SRC[k]).filter(Boolean).map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join('')}</div></details>` : '';
const rows = f => stories().map((s, i) => f(s) ? `<div class="srow"><button class="go" data-story="${i}"><b>${esc(s.name)}</b><small>${esc(s.blurb)} ${s.stops.length} stops, ${mins(total(s))}.</small></button><button class="splay" data-play="${i}" aria-label="Play ${esc(s.name)} by itself" title="Plays by itself, from the first stop to the last">${TRI}Play</button></div>` : '').join('');
function paint() {
  el.hidden = !on; $('card').hidden = on; btn.setAttribute('aria-expanded', on && list); $('showgo').hidden = on && !!story && !list; if (!on) return;
  $('sbar').hidden = $('sline').hidden = list || ended;
  if (list) {
    const m = MAIN();
    $('stext').innerHTML = `<button id="sx" data-x="close">${story ? 'Back to the story' : 'Close'}</button><div class="date">Guided tours</div><h2 tabindex="-1">Stories</h2><button class="tourgo" data-play="${stories().indexOf(m)}">${TRI}<b>Play the tour</b><small>${esc(m.name)}: the town, its battles and its people in one show that plays by itself. ${m.stops.length} stops, ${mins(total(m))}.</small></button><p>Each story moves the map, the date and the armies for you. Open one to go stop by stop, or press Play to sit back and watch. Space pauses.</p>${rows(() => true)}`;
  } else if (ended) {
    const main = story === MAIN();
    $('stext').innerHTML = `<button id="sx" data-x="leave">Leave</button><div class="date">${esc(story.name)}</div><h2 tabindex="-1">${main ? 'The end of the tour' : 'The end of this story'}</h2><p>${main ? 'That was the whole war in Winchester in one sitting. The other stories go deeper into four parts of it.' : 'The other stories are below.'}</p><div class="date">Go deeper</div>${rows(s => s !== story)}<button class="again" data-play="${stories().indexOf(story)}">Play this one again</button>`;
  } else {
    const s = stop(), n = story.stops.length, q = s.q;
    $('stext').innerHTML = `<button id="sx" data-x="leave">${solo ? 'Back to the battle' : 'Leave'}</button><div class="date">${esc(story.name)}, stop ${at + 1} of ${n}</div><h2 tabindex="-1">${esc(s.t)}</h2>${over ? '<button class="redo back" data-x="leave">Back to the battle</button>' : ''}${loose ? again() : ''}${strip()}<p>${esc(s.x)}</p>${loose ? '' : again()}${s.pic && PICS[s.pic] ? ctx.thumb([s.pic, PICS[s.pic]]) : ''}${q ? `<figure class="say" id="squote"><blockquote>“${esc(q.q)}”</blockquote><figcaption><b>${esc(q.by)}</b>${[q.who, q.d].filter(Boolean).map(v => ', ' + esc(v)).join('')}</figcaption></figure>` : ''}${s.route && s.guess ? '<p class="note">The dashed route is a best guess.</p>' : ''}${links(s.s)}`;
    $('sback').disabled = !at; $('snext').textContent = at === n - 1 ? 'Finish' : 'Next'; mark();
  }
  $('stext').scrollTop = 0; keys();
}
// Under the text of an acted stop: whose eyes to see it through, and the scene once more.
const again = () => base().scene && (ctx.land()?.on || !flat && !go.no3) ? `<button class="redo${loose ? ' back' : ''}" data-redo="1">${loose ? 'Back to the scene' : 'Watch the scene again'}</button>` : '';
const strip = () => { const s = base(); if (!s.eyes) return ''; const b = (i, n) => `<button data-eye="${i}" aria-pressed="${i === eye}">${esc(n)}</button>`; return `<div class="eyes">${s.eyes ? `<div class="date">The same moment, told by</div>${b(-1, s.eye || 'The story')}${s.eyes.map((e, i) => b(i, e.name)).join('')}` : ''}</div>`; };
function keys() {
  const show = auto || paused;
  $('sread').hidden = !window.speechSynthesis || show; $('sread').disabled = broken; $('sread').textContent = broken ? 'No reading voice' : reading && !auto ? 'Stop reading' : 'Read this stop aloud'; $('sread').setAttribute('aria-pressed', !!reading && !auto);
  $('splay').innerHTML = auto ? '<svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M2 1h4v14H2zM10 1h4v14h-4z"/></svg>Pause' : TRI + (paused ? 'Resume' : 'Play'); $('splay').setAttribute('aria-pressed', auto); $('splay').title = auto ? 'Pause (Space)' : 'Plays by itself from here (Space)';
  $('svoice').hidden = !show || !window.speechSynthesis; $('svoice').disabled = broken; $('svoice').textContent = broken ? 'No reading voice: text only' : mute ? 'Narration is off: text only' : 'Narration is on'; $('svoice').setAttribute('aria-pressed', !mute && !broken);
}

// ---- how long it takes: a recording’s length is known from its size, the computer’s own voice is guessed from the words ----
const FULL = {Gen: 'General', Col: 'Colonel', Lt: 'Lieutenant', Capt: 'Captain', Sgt: 'Sergeant', Maj: 'Major'};
const pieces = t => t.replace(/\b(Gen|Col|Lt|Capt|Sgt|Maj)\. /g, (m, k) => FULL[k] + ' ').split(/(?<=[.!?][”’]?)\s+(?=[A-Z“])/).reduce((o, p) => { if (o.length && /(\b(Mrs|Mr|Dr|St)|\b[A-Z]|[ap]\.m)\.$/.test(o.at(-1))) o[o.length - 1] += ' ' + p; else o.push(p); return o; }, []);
const words = t => t.split(/\s+/).length;
const parts = s => [...pieces(s.t + '. ' + s.x).map(t => [t, {narrator: 1}]), ...s.q ? [[[s.q.by, s.q.who].filter(Boolean).join(', ') + '.', {narrator: 1}], [s.q.q, {f: s.q.f, quote: 1}]] : []];
const long = p => { let u = {}; try { u = ctx.utter(...p); } catch (x) {} return (u.rec ? window.SPOKEN.get(u.rec)[2] / 6000 : words(p[0]) / 2.5) + .3; }; // the recordings are 48 kbit/s
const told = (s, from = 0) => s.told?.[from] ?? ((s.told ||= [])[from] = parts(s).slice(from).reduce((a, p) => a + long(p), 0));
const secs = s => 3.5 + told(s) + 2, total = st => st.stops.reduce((a, s) => a + secs(s), 0);
const mins = t => t < 50 ? 'under a minute' : `about ${Math.max(1, Math.round(t / 60))} min`;
// The line and the words under it: how far along, and how long is left when it plays by itself.
function mark() {
  if (!story || list || ended) return; let before = 0; for (let i = 0; i < at; i++) before += secs(story.stops[i]);
  const all = total(story), cur = secs(stop()), into = Math.min(cur - 1, spent + (auto && t0 ? (performance.now() - t0) / 1000 : 0));
  $('sline').firstChild.style.width = (before + into) / all * 100 + '%'; const t = `Stop ${at + 1} of ${story.stops.length} · ${mins(all - before - into)} left`; if ($('sleft').textContent !== t) $('sleft').textContent = t;
  // a stop taller than the panel is scrolled along with the reading
  if (auto && t0) { const box = $('stext'), room = box.scrollHeight - box.clientHeight, to = room * Math.min(1, Math.max(0, (spent + (performance.now() - t0) / 1000) / told(stop()) * 1.3 - .25)); if (room > 4 && to > box.scrollTop + 2) box.scrollTo({top: to, behavior: calm ? 'auto' : 'smooth'}); }
}

// ---- the acted scene ---- Which second of the scene the telling has reached. Read aloud, it goes by the sentence being read; otherwise by how long the text would take to read.
const cues = s => s.scene.at ||= (() => { const P = parts(s), l = s.scene.cues.map(([w_, t]) => { const w = w_.replace(/\b(Gen|Col|Lt|Capt|Sgt|Maj)\. /g, (m, k) => FULL[k] + ' '); let i = w === '' ? 0 : w === 'q' ? P.length - 1 : P.findIndex(p => p[0].includes(w)); if (i < 0) { console.warn('scene cue not in the text:', w); i = 0; } return [i, t]; }); return l; })();
const gone = () => auto && t0 ? spent + (performance.now() - t0) / 1000 : paused || auto ? spent : seen + (performance.now() - seenAt) / 1000;
function cue() {
  if (!on || !story || list || ended || landed !== me) return null; const s = stop(); if (!s.scene) return null; const C = cues(s), P = parts(s); let p = 0;
  if (reading) p = piece; else if (auto && piece >= P.length) p = P.length; else { let v = gone(); while (p < P.length && v > long(P[p])) v -= long(P[p++]); }
  let i = 0; while (i < C.length - 1 && C[i + 1][0] <= p) i++; const wait_ = auto && !t0 && !reading, c = {id: s.scene.id, cam: s.scene.cam, key: me + '.' + eye + '.' + kick, fresh, lo: C[i][1], hi: wait_ ? C[i][1] + .01 : C[i + 1]?.[1] ?? s.scene.to, run: !paused}; const a = ctx.land()?.on && ctx.land().acted; if (a) placed(a.on && a.id === c.id ? a.place : ''); return c;
}
const acted = () => { const a = ctx.land()?.on && ctx.land().acted, s = on && story && stop(); return a && a.on && s && s.scene && a.t < s.scene.to - .5; };
function regard(i) { // somebody else's account of the same moment, or the same again
  const was = auto, held = paused, voice = reading; quiet(); eye = i; if (put3 && stop().scene) ctx.land()?.lit(stop().hour); kick++; fresh = true; loose = false; piece = 0; spent = seen = 0; t0 = 0; seenAt = performance.now(); paused = false; paint(); if (was || held) play(); else if (!mute && !broken && window.speechSynthesis) read(); $('stext').querySelector(`[data-eye="${i}"]`)?.focus({preventScroll: true});
}

// ---- reading aloud ----
// Stops whatever is read or played.
function quiet() { if (reading && !auto && story) { seen = told(stop()) - told(stop(), Math.min(piece, parts(stop()).length)); seenAt = performance.now(); } auto = false; run++; clearTimeout(timer); clearInterval(poll); clearInterval(clock); ctx.land()?.drift?.(0); const r = reading; reading = null; if (r) { r.off = null; ctx.hush(); } ctx.still?.(); keys(); } // still(): nothing recorded may play on into the next stop
// Pauses a story that plays by itself: the voice stops, the troops and the camera stand still, and Resume takes up at the same sentence.
function rest() {
  if (!auto) return quiet(); const p = piece; if (t0) spent += (performance.now() - t0) / 1000; t0 = 0; quiet(); paused = true; piece = p;
  const b = ctx.bt(); if (b && b.k < 1) b.hold = b.k; keys(); mark();
}
// Short pieces, one after another, since some browsers drop long ones. If no voice starts within a few seconds there is none.
function read(done, from = 0) {
  const s = stop(), r = reading = {off: rest}, todo = parts(s).slice(from); piece = from;
  ctx.speak(r); keys();
  const next = () => {
    if (reading !== r) return; const p = todo.shift(); clearTimeout(timer); if (!p) { reading = null; r.off = null; seen = 1e4; seenAt = performance.now(); ctx.hush(); keys(); return done?.(); }
    if (p[1].quote) see($('squote'));
    const u = ctx.utter(...p); let begun = false, over = false; r.u = u; // kept, or the browser may forget it and never say it is done
    const end = () => { if (over) return; over = true; piece++; next(); }, none = () => { if (over || reading !== r) return; over = true; broken = true; reading = null; r.off = null; ctx.hush(); keys(); if (auto) wait(done); };
    u.onstart = () => { begun = true; clearTimeout(timer); timer = setTimeout(end, words(p[0]) * 1400 + 6000); }; u.onend = end; u.onerror = () => begun ? end() : none();
    timer = setTimeout(none, u.rec ? 8000 : 4000); ctx.voice(u);
  };
  next();
}
// Brings the quotation into sight when its turn comes, since a long stop is taller than the panel.
function see(f) { const box = $('stext'); if (!f) return; const a = f.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.bottom > b.bottom || a.top < b.top) box.scrollTo({top: box.scrollTop + a.bottom - b.bottom + 12, behavior: calm ? 'auto' : 'smooth'}); }
// Without a voice the stop stays up for as long as it would take to read.
const wait = done => { clearTimeout(timer); const s = stop(), left = Math.max(4, told(s, piece)), my = run; timer = setTimeout(done, left * 1000); if (s.q) setTimeout(() => { if (my === run) see($('squote')); }, Math.max(0, left - told(s, parts(s).length - 2)) * 1000); };

// ---- playing by itself ----
// At each stop: wait until the view has arrived, let the troops of a battle step move and the camera turn slowly, read the stop, take a breath, go on. After the last stop comes the closing page.
function play(from = 0) {
  quiet(); auto = true; paused = false; ended = false; piece = from; const my = run, s = stop(), fine = () => auto && my === run; keys();
  clock = setInterval(mark, 1000);
  const on2 = () => {
    if (solo && !(eye < 0 && story.stops[at + 1]?.scene?.id === base().scene?.id)) { const n = told(stop()); quiet(); paused = false; over = true; seen = n; seenAt = performance.now(); paint(); return; } // a visit from a battle ends with its scene
    if (at + 1 < story.stops.length) go(at + 1); else { quiet(); ended = true; paint(); $('stext').querySelector('h2').focus({preventScroll: true}); }
  };
  // The troops get a little time to finish their move, then comes a short breath.
  const done = () => { const since = performance.now(); clearInterval(poll); poll = setInterval(() => { if (!fine()) return clearInterval(poll); const b = ctx.bt(); if (s.battle && b && b.k < 1 && performance.now() - since < 8000 || acted() && performance.now() - since < 20000) return; clearInterval(poll); timer = setTimeout(() => fine() && on2(), 1800); }, 200); };
  const start = () => {
    t0 = performance.now(); const l = ctx.land(), b = ctx.bt(); if (l?.on && !s.scene) { fit(s); l.drift?.(s.battle ? .0055 : l.mode === 'ground' && s.view?.stand != null ? .005 : .009); }
    if (s.battle && b) b.hold = undefined;
    if (mute || broken || !window.speechSynthesis) wait(done); else read(done, from);
  };
  const began = performance.now();
  poll = setInterval(() => {
    if (!fine()) return clearInterval(poll); const l = ctx.land(), now = performance.now();
    if (landed !== me || now - landedAt < (l?.on ? 350 : calm ? 300 : 2000) || l?.on && l.gliding() && now - landedAt < 9000) return;
    clearInterval(poll); start();
  }, 120);
}
// A battle stop that looks at the moving troops must hold all of them: where they start, the way they go and where they end.
function fit(s) {
  const l = ctx.land(), b = ctx.bt(), v = s.view || {}; if (!s.battle || !b || l.mode !== 'air' || v.stand != null || v.fixed) return;
  const pts = Object.values(b.b.ph[b.i].m).flatMap(m => [...(m.c || []), m.p.slice(0, 2)]); const box = pts.length && L.latLngBounds(pts); if (!box || !box.pad(.3).contains(s.at) || map.distance(box.getNorthWest(), box.getSouthEast()) > (v.dist || 1500) * 4) return; // a close view of one place inside a wide movement stays on its place
  const f = ctx.view(), w = $('stage').clientWidth, h = $('stage').clientHeight, out = pts.filter(p => { const q = l.at(p[0], p[1]); return !q || q.x < f.l - 20 || q.x > w - f.r + 20 || q.y < f.t - 20 || q.y > h - f.b + 20; }).length;
  if (out > pts.length * .08) l.frame(pts, Math.min(1500, (v.dist || 1500) * .8));
}

// ---- the flat map ----
// Beyond the detailed map: rough hills from the 3D view’s far ground, and the names of the towns.
const FAR = [[38.75, -78.80], [39.60, -77.60]], TOWNS = [['Winchester', 39.1845, -78.1645], ['Martinsburg', 39.4562, -77.9639], ['Harpers Ferry', 39.3254, -77.7289], ['Cumberland', 39.6529, -78.7625], ['Hancock', 39.699, -78.178], ['Romney', 39.342, -78.7567], ['Berryville', 39.1518, -77.9822], ['Charles Town', 39.289, -77.8597], ['Strasburg', 38.9887, -78.3586], ['Front Royal', 38.9182, -78.1944], ['Middletown', 39.0284, -78.2806], ['Newtown', 39.0834, -78.2183], ['Bunker Hill', 39.3343, -78.0533], ['Woodstock', 38.8818, -78.5058]];
const towns = L.layerGroup(TOWNS.map(([n, a, b]) => L.marker([a, b], {pane: 'names', interactive: false, keyboard: false, icon: L.divIcon({className: 'stown', iconSize: [0, 0], html: `<span>${n}</span>`})})));
let hills = null;
function beyond() {
  if (hills) return hills.addTo(map); map.createPane('beyond').style.zIndex = 390; map.getPane('beyond').style.pointerEvents = 'none'; hills = L.layerGroup().addTo(map);
  const i = new Image(); i.onload = () => {
    const c = document.createElement('canvas'), w = c.width = i.width, h = c.height = i.height, g = c.getContext('2d', {willReadFrequently: true}); g.drawImage(i, 0, 0);
    const p = g.getImageData(0, 0, w, h), d = p.data, v = new Float32Array(w * h); for (let k = 0; k < w * h; k++) v[k] = (d[k * 4] * 256 + d[k * 4 + 1]) / 10 - 100;
    const H = (x, y) => v[Math.min(h - 1, Math.max(0, y)) * w + Math.min(w - 1, Math.max(0, x))];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const sx = (H(x + 1, y) - H(x - 1, y)) / 400, sy = (H(x, y + 1) - H(x, y - 1)) / 400, l = 1 + Math.max(-.26, Math.min(.12, (sx + sy) * 1.1)), k = (y * w + x) * 4; d[k] = 197 * l; d[k + 1] = 199 * l; d[k + 2] = 189 * l; d[k + 3] = 255; }
    g.putImageData(p, 0, 0); beyond.c = c; beyond.done?.(); L.imageOverlay(c.toDataURL(), FAR, {pane: 'beyond'}).addTo(hills);
  }; i.src = 'ridges.png';
}
const far = () => { const w = map.getZoom() < 12.2; w ? towns.addTo(map) : towns.remove(); map.getContainer().classList.toggle('wide', w); };
const inB = p => ctx.B.contains(p);
// Beside a scene that is one moment of a long road: a small map of the whole of it. way: 1 at the stop asks for it; the gold spot is where the scene is.
const mini = document.createElement('canvas'); mini.id = 'sway'; mini.hidden = true; mini.setAttribute('role', 'img'); $('stage').append(mini);
const spot = document.createElement('div'); spot.id = 'splace'; spot.hidden = true; $('stage').append(spot); let spot_ = ''; // where a scene outside the map is, and what in it is a guess
function placed(w) { if (w === spot_) return; spot_ = w; spot.textContent = w; spot.hidden = !w; $('stage').classList.toggle('far', !!w); spot.style.left = (ctx.view().l || 0) + 16 + 'px'; }
setInterval(() => { if (spot_ && !ctx.land()?.on) placed(''); }, 700);
function way(s) {
  if (!s) placed('');
  mini.hidden = !(s && s.way && s.scene && (s.route || s.span) && ctx.land()?.on); if (mini.hidden) return; const W = 250, H = 190, R = Math.min(2, devicePixelRatio || 1), g = mini.getContext('2d'); mini.width = W * R; mini.height = H * R; mini.setAttribute('aria-label', 'A small map of the whole way. The gold spot is where this scene is.');
  mini.style.left = (ctx.view().l || 0) + 16 + 'px'; const here = s.way.length ? s.way : s.at, my = a => Math.log(Math.tan(Math.PI / 4 + a * Math.PI / 360)) * 180 / Math.PI, pts = [...s.route || [], ...s.span || [], ...s.sure || [], here].filter(p => p[1] > -79.2 && p[0] < 39.75), xs = pts.map(p => p[1]), ys = pts.map(p => my(p[0])), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.min((W - 60) / Math.max(.05, x1 - x0), (H - 52) / Math.max(.05, y1 - y0)), X = o => W / 2 + (o - (x0 + x1) / 2) * k, Y = a => H / 2 + 6 - (my(a) - (y0 + y1) / 2) * k;
  const paint = () => { g.setTransform(R, 0, 0, R, 0, 0); g.fillStyle = '#c5c7bd'; g.fillRect(0, 0, W, H); const a = beyond.c; if (a) g.drawImage(a, X(FAR[0][1]), Y(FAR[1][0]), X(FAR[1][1]) - X(FAR[0][1]), Y(FAR[0][0]) - Y(FAR[1][0])); g.lineCap = g.lineJoin = 'round';
    for (const [r, dash] of [[s.route, s.guess], [s.sure, false]]) if (r) for (const [c, w] of [['#f6f6ec', 6], ['#6b2d73', 3]]) { g.beginPath(); r.forEach((p, i) => i ? g.lineTo(X(p[1]), Y(p[0])) : g.moveTo(X(p[1]), Y(p[0]))); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash && w < 6 ? [1, 6] : []); g.stroke(); } g.setLineDash([]);
    g.font = '600 12px "Public Sans", sans-serif'; g.textBaseline = 'middle'; const put = []; for (const [n, a, o] of [...TOWNS].sort((a, b) => (b[0] === 'Winchester') - (a[0] === 'Winchester'))) { const x = X(o), y = Y(a), w = g.measureText(n).width, l = x + 6 + w > W - 4 ? x - 6 - w : x + 6; if (x < 4 || x > W - 4 || y < 8 || y > H - 8 || l < 3 || put.some(q => l < q[0] + q[2] + 3 && l + w > q[0] - 3 && Math.abs(y - q[1]) < 14)) continue; put.push([l, y, w]); g.fillStyle = '#14191c'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.strokeStyle = '#f1f1e6'; g.lineWidth = 3; g.strokeText(n, l, y); g.fillText(n, l, y); }
    g.beginPath(); g.arc(X(here[1]), Y(here[0]), 6.5, 0, 7); g.fillStyle = '#d9a514'; g.strokeStyle = '#14191c'; g.lineWidth = 2; g.fill(); g.stroke(); };
  paint(); if (!beyond.c) { beyond.done = paint; if (!hills) { beyond(); hills.remove(); } }
}
function draw(s) {
  trail.clearLayers(); trail.addTo(map); const o = {renderer: ctx.arrowsR, interactive: false, lineCap: 'round'}, dash = s.guess ? '2 11' : null;
  const line = (r, d) => { if (r?.length > 1) { L.polyline(r, {...o, color: '#f6f6ec', weight: 9, opacity: .85}).addTo(trail); L.polyline(r, {...o, color: '#6b2d73', weight: 5, dashArray: d}).addTo(trail); } };
  line(s.route, dash); line(s.sure, null); // sure: a documented stretch, always solid, beside a guessed route
  const dot = (p, r, c) => L.circleMarker(p, {...o, radius: r, color: '#f6f6ec', weight: 2, fill: true, fillColor: c, fillOpacity: 1}).addTo(trail);
  if (s.route?.length) { dot(s.route[0], 5, '#6b2d73'); dot(s.route.at(-1), 7, '#d9a514'); } if (!s.battle && !s.route) dot(s.at, 8, '#d9a514');
}
function onMap(s) {
  const v = s.view || {}, wide = v.map && v.map < 11.5 || !inB(s.at) || [...s.route || [], ...s.sure || []].some(p => !inB(p)); if (wide) beyond();
  map.setMinZoom(8.5); map.setMaxBounds(L.latLngBounds(FAR).pad(.6));
  const size = map.getSize(), f = ctx.view(), z = v.map || (v.dist ? Math.min(16.5, Math.max(11, Math.log2(40075016 * Math.cos(s.at[0] * Math.PI / 180) * size.y / .8284 / v.dist) - 8)) : 16);
  if (s.battle && !v.map) return ctx.fly(ctx.frame() || [s.at], 15.5, true); // the armies matter more than the spot when there is no 3D
  const c = map.unproject(map.project(s.at, z).add([(f.r - f.l) / 2, (f.b - f.t) / 2]), z);
  calm ? map.setView(c, z, {animate: false}) : map.flyTo(c, z, {duration: 1.8});
}

// ---- moving from stop to stop ----
// A story that is playing goes on playing from the new stop, and a paused one stays paused there.
async function go(i) {
  over = false;
  const was = auto, held = paused; quiet(); eye = -1; fresh = false; loose = false; seen = 0; paused = held; ended = false; piece = 0; spent = 0; t0 = 0;
  const my = ++me, land = ctx.land(); if (put3 && !land?.on) flat = true; else if (land?.on) flat = false; // a 3D view the person closed stays closed until they open it
  put3 = false; way(null); at = i; list = false; const s = stop(), v = s.view || {}; ctx.stop(); ctx.closeTip(); ctx.unpicture(); paint();
  if (s.battle) ctx.battle(...s.battle, s.scene ? {still: true} : was || held ? {hold: true, over: told(s) * 550} : null); else { ctx.date(ctx.num(s.day)); ctx.hot(s.show || ctx.PLACES.filter(p => map.distance(p.at, s.at) < 130).map(p => p.id)); }
  draw(s); if (was) play();
  if ((!v.map || s.scene) && !flat && !go.no3) {
    const up = await ctx.three(true); if (my !== me) return late(); if (!up) go.no3 = true;
  } else if (ctx.land()?.on) { await ctx.three(false); if (my !== me) return; }
  if (ctx.land()?.on) { put3 = true; if (s.scene) ctx.land().lit(s.hour); else ctx.land().visit(s.at, v, s.hour); } else onMap(s);
  way(s); landed = my; landedAt = seenAt = performance.now();
}
// A 3D view that finished loading after the person had moved on.
function late() { if (on ? stop()?.view?.map && !stop().scene : saved3 === false) ctx.three(false); }
let saved3 = null;
// From a battle to the people in it: one scene, told and acted, and then back.
function visit(e) { const s = (window.STORIES || []).find(s => s.id === e.story); if (!s) return; begin(s, true, e.stop, true); if (e.eye >= 0) regard(e.eye); }
function begin(s, playing, i = 0, alone = false) {
  if (!saved) { ctx.stop(); saved = {page: ctx.save(), pose: ctx.land()?.on ? ctx.land().pose() : null}; saved3 = !!saved.pose; map.on('zoomend', far); }
  quiet(); on = true; story = s; put3 = false; flat = false; paused = false; auto = !!playing; solo = alone; go(i); $('stext').querySelector('h2').focus({preventScroll: true});
}
function clear() {
  quiet(); way(null); me++; on = list = paused = ended = false; story = null; put3 = false; const b = ctx.bt(); if (b) { b.slow = 1; b.hold = undefined; } paint(); if (!saved) return null; const o = saved; saved = null;
  map.off('zoomend', far); trail.remove(); towns.remove(); map.getContainer().classList.remove('wide'); hills?.remove(); ctx.unpicture(); ctx.closeTip(); map.stop(); return o;
}
const bounds = () => { map.setMinZoom(11); map.setMaxBounds(ctx.B.pad(.12)); };
// Leaving puts everything back as it was.
async function leave() {
  const o = clear(); btn.focus({preventScroll: true}); if (!o) return; ctx.restore(o.page);
  if (o.pose) { if (await ctx.three(true)) ctx.land().pose(o.pose); } else if (ctx.land()?.on) await ctx.three(false);
  if (on) return; map.setView(o.page.c, o.page.z, {animate: false}); bounds();
}
// The person went somewhere else by the timeline or the search box: the story ends, and the page goes where they asked.
function quit() {
  if (!on) return; const battle = story && !ended && stop().battle, o = clear(); saved3 = null; if (!o) return; if (!battle) ctx.hot([]);
  const c = map.getCenter(), z = Math.max(11, map.getZoom()); if (!inB(c)) map.setView(o.page.c, o.page.z, {animate: false}); else if (z !== map.getZoom()) map.setView(c, z, {animate: false}); bounds();
}
// Pause and resume, by the button or the space bar.
const toggle = () => { if (auto) rest(); else if (paused) play(piece); else if (stop().battle && eye < 0) { auto = true; go(at); } else play(); }; // a battle stop starts its step again, so that the troops move while it is read

el.onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.story) begin(stories()[b.dataset.story]); else if (b.dataset.play) begin(stories()[b.dataset.play], true);
  else if (b.dataset.x === 'leave') leave(); else if (b.dataset.x === 'close') shut();
  else if (b.dataset.eye) regard(+b.dataset.eye); else if (b.dataset.redo) { if (loose) { kick++; fresh = false; loose = false; redo(); } else regard(eye); }
  else if (b.dataset.pic) ctx.showPic(b.dataset.pic);
  else if (b.id === 'sback') { solo = false; go(at - 1); } else if (b.id === 'snext') forward();
  else if (b.id === 'sread') { const was = reading && !auto; quiet(); if (!was) read(); }
  else if (b.id === 'splay') toggle();
  else if (b.id === 'svoice') { mute = !mute; if (auto) { const p = piece; if (t0) spent += (performance.now() - t0) / 1000; play(p); } else keys(); }
};
const redo = () => { const o = $('stext'); o.querySelector('.redo')?.remove(); o.querySelector(loose ? 'h2' : 'p')?.insertAdjacentHTML('afterend', again()); }; // the way back stands at the top, where it is seen at once
const forward = () => { solo = false; if (at + 1 < story.stops.length) return go(at + 1); quiet(); paused = false; ended = true; paint(); $('stext').querySelector('h2').focus({preventScroll: true}); };
const shut = () => { if (story) { list = false; paint(); } else { on = list = false; paint(); btn.focus({preventScroll: true}); } };
btn.onclick = () => { if (on && list) return shut(); rest(); ctx.stop(); ctx.hush(); on = list = true; paint(); $('stext').querySelector('h2').focus({preventScroll: true}); };
// The one button that starts the whole show, from wherever the page is.
$('showgo').onclick = () => { ctx.stop(); ctx.hush(); begin(MAIN(), true); };
// Left and right turn the page of the story, also when the map has the focus. W, A, S, D, Q and E still move the 3D view. Space pauses and resumes.
const mine = e => on && story && !list && !ended && !e.ctrlKey && !e.altKey && !e.metaKey && !e.target.closest?.('input,textarea,select,dialog') && !document.querySelector('dialog[open]');
addEventListener('keydown', e => {
  if (!mine(e)) return;
  if (e.key === ' ') { if (e.target.closest?.('button,a,summary') && !el.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); if (!e.repeat) toggle(); return; }
  if (!/^Arrow(Left|Right)$/.test(e.key)) return;
  e.preventDefault(); e.stopPropagation(); if (e.repeat) return; if (e.key === 'ArrowRight') { if (at + 1 < story.stops.length) go(at + 1); } else if (at) go(at - 1);
}, true);
// A button inside the panel that has the focus must not also be pressed by the space bar that paused the story.
addEventListener('keyup', e => { if (e.key === ' ' && mine(e) && el.contains(e.target)) e.preventDefault(); }, true);
btn.hidden = $('showgo').hidden = !stories().length;
return {get on() { return on && !!story; }, quit, visit, get at() { return at; }, get reading() { return !!reading; }, get auto() { return auto; }, get paused() { return paused; }, get ended() { return ended; }, get cue() { return cue(); }, get eye() { return eye; }, get piece() { return piece; }, letgo() { if (on && story && !list && !ended && landed === me && stop().scene) { loose = true; redo(); } }};
}
