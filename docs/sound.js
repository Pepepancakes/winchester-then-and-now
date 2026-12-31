// Sound made on the spot, with no recordings: guns, musketry, a drum, wind, birds and crickets. Far guns are duller and arrive late, at the speed of sound.
const Sound = (() => {
  let ac, out, duck, tail, on = false, booms, cracks, roll, noise, live = 0, wind, night, bird = 0, mood = {};
  const rnd = (a, b) => a + Math.random() * (b - a);
  const buf = (s, f) => { const n = Math.ceil(s * ac.sampleRate), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); f(d, ac.sampleRate, n); return b; };
  const white = d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; };
  const even = d => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); if (m) for (let i = 0; i < d.length; i++) d[i] /= m; };
  // A cannon: a sharp crack, a falling thump, and a long uneven rumble.
  const gun = () => buf(2.6, (d, r) => { let a = 0, b = 0, ph = 0; const rough = rnd(5, 11); for (let i = 0; i < d.length; i++) { const t = i / r, w = Math.random() * 2 - 1, k = .5 * Math.exp(-t * 4) + .018; a += (w - a) * k; b += (a - b) * Math.min(1, k * 1.6); ph += 6.283 * (34 + 62 * Math.exp(-t * 11)) / r; d[i] = w * Math.exp(-t * 85) * .55 + Math.sin(ph) * Math.exp(-t * 5.2) * .95 + b * 3.4 * Math.exp(-t * 1.9) * (1 + .35 * Math.sin(t * rough + Math.sin(t * 17))) * Math.min(1, t * 90); if (t > 2.3) d[i] *= (2.6 - t) / .3; } even(d); for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 3.2); even(d); });
  const shot = () => buf(.32, (d, r) => { let a = 0; const k = rnd(.28, .55); for (let i = 0; i < d.length; i++) { const t = i / r, w = Math.random() * 2 - 1; a += (w - a) * k; d[i] = a * (Math.exp(-t * 70) + .22 * Math.exp(-t * 15)); } even(d); });
  // The long roll, the drum call that turned out the camps.
  const drum = () => buf(5.2, (d, r) => { const hit = (t0, g) => { const n = r * .11 | 0, s = t0 * r | 0; for (let i = 0; i < n && s + i < d.length; i++) { const t = i / r; d[s + i] += g * ((Math.random() * 2 - 1) * Math.exp(-t * 42) * .6 + Math.sin(6.283 * 186 * t) * Math.exp(-t * 34)); } }; for (let t = 0, i = 0; t < 4.5; i++) { hit(t, (.25 + .75 * Math.sin(Math.min(1, t / 4.1) * 1.57)) * (i % 2 ? .82 : 1) * rnd(.85, 1)); t += rnd(.044, .054); } hit(4.62, 1.25); hit(4.9, 1.4); even(d); });
  function start() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 5; duck = ac.createGain(); duck.gain.value = 0; duck.connect(out).connect(ac.destination);
    noise = buf(4, white); booms = [0, 1, 2, 3].map(gun); cracks = [0, 1, 2, 3, 4, 5].map(shot); roll = drum();
    tail = ac.createConvolver(); tail.buffer = (() => { const b = ac.createBuffer(2, ac.sampleRate * 2.4, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let a = 0; for (let i = 0; i < d.length; i++) { const t = i / ac.sampleRate; a += (Math.random() * 2 - 1 - a) * .16; d[i] = a * Math.exp(-t * 2.4) * Math.min(1, t * 25); } } return b; })(); const wet = ac.createGain(); wet.gain.value = .5; tail.connect(wet).connect(duck);
    const loop = (b, hz, q, type) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(duck); s.start(); return {f, g}; };
    wind = loop(noise, 260, .4, 'lowpass');
    night = loop(buf(3, (d, r) => { for (let i = 0; i < d.length; i++) { const t = i / r, p = (a, z) => { const u = (t * a + z) % 1; return u < .3 ? Math.max(0, Math.sin(u / .3 * 9.42)) : 0; }; d[i] = Math.sin(6.283 * 4300 * t) * p(1.3334, 0) * .5 + Math.sin(6.283 * 3700 * t) * p(1, .4) * .35; } }), 4000, .6, 'bandpass');
    setInterval(air, 500);
  }
  function play(b, {gain, lag = 0, pan = 0, cut = 20000, rate = 1, wet = 0}) {
    if (!on || live > 42 || ac.state !== 'running') return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + lag; let last = g;
    s.buffer = b; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = cut; g.gain.value = gain; s.connect(f).connect(g); if (ac.createStereoPanner) { last = ac.createStereoPanner(); last.pan.value = Math.max(-.9, Math.min(.9, pan)); g.connect(last); }
    last.connect(duck); if (wet) { const w = ac.createGain(); w.gain.value = wet; last.connect(w).connect(tail); } live++; s.onended = () => { live--; last.disconnect(); }; s.start(t);
  }
  // Air sounds follow the scene: birds by day, crickets by night, and neither while the guns are going.
  function air() {
    if (!on || ac.state !== 'running') return; const {ground, three, dark, fight} = mood, t = ac.currentTime, open = three && !fight;
    wind.g.gain.setTargetAtTime(three ? (ground ? .13 : .2) * (1 + .5 * Math.sin(t * .37) * Math.sin(t * .13)) : 0, t, 1.2); wind.f.frequency.setTargetAtTime(230 + 90 * Math.sin(t * .21), t, 1); night.g.gain.setTargetAtTime(open && ground && dark ? .09 : 0, t, 1);
    if (open && ground && !dark && t > bird) { bird = t + rnd(1.2, 5); const pan = rnd(-.8, .8), base = rnd(2300, 4200), n = 2 + Math.random() * 5 | 0, gap = rnd(.09, .2), up = rnd(.75, 1.35), g0 = rnd(.03, .09); for (let i = 0; i < n; i++) { const o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(), s = t + .05 + i * gap; if (p.pan) p.pan.value = pan; o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * up, s + gap * .6); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(g0, s + .012); g.gain.exponentialRampToValueAtTime(.0004, s + gap * .75); o.connect(g).connect(p).connect(duck); o.start(s); o.stop(s + gap); } }
  }
  const level = () => { if (ac) duck.gain.setTargetAtTime(on ? (mood.voice ? .16 : .85) : 0, ac.currentTime, .15); };
  return {
    get on() { return on; }, get ctx() { return ac; },
    async set(v) { on = v; if (v && !ac) start(); if (v) await ac.resume(); level(); },
    mood(m) { Object.assign(mood, m); level(); },
    boom(d, pan, slow = 1) { if (on) play(booms[Math.random() * 4 | 0], {gain: Math.min(1, 1500 / (d + 1300)), lag: Math.min(8, d / 343 * slow), pan, cut: 520 + 9000 * Math.exp(-d / 600), rate: rnd(.86, 1.12), wet: Math.min(.9, .25 + d / 1800)}); },
    crack(d, pan, slow = 1) { if (on && d < 2200) play(cracks[Math.random() * 6 | 0], {gain: Math.min(.6, 240 / (d + 330)), lag: d / 343 * slow, pan, cut: 750 + 9000 * Math.exp(-d / 450), rate: rnd(.75, 1.25), wet: .3}); },
    roll() { if (on) play(roll, {gain: .6, cut: 3800, wet: .25}); }, test: {get out() { return out; }, live: () => live},
  };
})();
