// The "How to use" guide for the public site. It points at one control at a time and says what it does.
// It is offered on a first visit and reopened with the button in the header. The history tour is a separate thing.
// tools/build_site.py adds this file to the page; tools/check_guide.js checks that every step still finds its control.
(() => {
  const $ = id => document.getElementById(id), KEY = 'winchester-guide-seen';
  // at: the control to point at. An array is framed as one.
  const STEPS = [
    {h: 'Move around the map', p: ['To slide the map, hold down the mouse button and drag.', 'To move closer or farther away, roll the mouse wheel. On a laptop touchpad, slide two fingers up or down. Double-clicking also moves you closer.']},
    {at: '#find', h: 'Look something up', p: ['Type a Winchester street address, a battle, a place or a general here, then press Enter.', 'An address shows you what happened near that spot during the war.']},
    {at: '#card', h: 'Read about what you picked', p: ['Whatever you choose is explained in this panel. If there is more to read, scroll down inside it.', 'The × in its corner closes it.']},
    {at: ['#bplay', '#bars', '#bspeed', '#bslow'], h: 'Watch a battle', p: ['Press “Watch the battle” and the troops move on the map. Press the same button again to pause.', 'Each short bar is one step of the battle, and you can click any of them. If it goes too fast, choose a slower speed, such as ½×. The “Slow motion” buttons slow it much more, down to “Life speed”.', 'Blue is Union and red is Confederate. Click any unit to learn about it.']},
    {at: '#dock', h: 'Travel through the war', p: ['Drag the white handle to any date from 1861 to 1865. The page turns blue or red to show which army held the town. Stripes mean neither side held it for long.', 'The arrows at each end jump to the event before or after.']},
    {at: '#chips', h: 'Choose what the map shows', p: ['Each button turns something on. Press it again to turn it off.', 'The 1862, 1863 and 1864 buttons lay a real wartime map over today’s streets. The others mark forts, hospitals and more.']},
    {at: '[data-three]', h: 'See it in 3D', p: ['“3D view” shows the hills and the town from the air. Press it again to come back to the flat map.', 'There, drag to move and hold the right mouse button to turn. In a battle, a yellow button marks a scene happening at that spot, and pressing it takes you there to hear it. Buttons in the lower right corner also turn the view, move closer, and let you stand on the ground.', 'At the top right, the Weather button clears away fog and darkness. If 3D moves slowly, pick a lower setting in the Graphics menu beside it.', 'To watch the soldiers up close, start a battle, pick “Life speed” and press “Follow the fighting”.']},
    {at: '#showgo', h: 'Or sit back and watch', p: ['“Play the tour” tells the story of Winchester’s war out loud and moves the map for you. It takes about 16 minutes, and you can pause or leave at any time. Have your speakers on.', 'Parts of the story are acted out in 3D as you listen. When you see names under the title, such as a soldier on the other side, press one to hear and see that moment from there.']},
  ];
  const css = document.createElement('style');
  css.textContent = `
#howto{border:0;border-radius:99px;background:#fff;color:#1a2126;font:600 14px/1 "Public Sans",sans-serif;padding:9px 14px;flex:none;white-space:nowrap}
@media(max-width:1080px){#about{display:none}}
#guide{position:fixed;inset:0;z-index:5000;overflow:hidden}#guide[hidden]{display:none}
#gspot{position:absolute;border-radius:10px;box-shadow:0 0 0 4px #f5c542,0 0 0 9999px #0b1013b3;pointer-events:none}#gspot.none{width:0;height:0;left:50%;top:50%;box-shadow:0 0 0 9999px #0b101380}
#gbox{position:absolute;width:min(460px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;background:var(--paper);color:var(--ink);border-radius:10px;padding:20px 22px;box-shadow:0 6px 30px #0008;font-size:18px;line-height:1.5}
#gbox h2{font:600 27px/1.15 var(--slab);margin:0 44px 10px 0;outline:none}#gbox p{margin:0 0 12px}#gbox .n{font-size:15px;color:var(--soft);font-weight:600;margin:0 0 4px}
#gbox button{font-size:18px;font-weight:600;min-height:48px;padding:8px 20px;border-radius:8px;border:2px solid var(--line);background:none;color:var(--ink)}#gbox button.main{background:var(--ink);color:var(--paper);border-color:var(--ink)}
#gbox .row{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 0}#gbox .try{display:grid;gap:10px;margin:4px 0 0}#gbox .try button{text-align:left}#gbox .try small{display:block;font-size:15px;font-weight:400;opacity:.85}
#gbox #gx{position:absolute;top:10px;right:10px;width:44px;min-height:44px;padding:0;border:0;font-size:28px;line-height:1}`;
  document.head.append(css);

  const btn = document.createElement('button'); btn.id = 'howto'; btn.textContent = 'How to use';
  $('proto').after(btn);
  const el = document.createElement('div'); el.id = 'guide'; el.hidden = true;
  el.innerHTML = '<div id="gspot"></div><section id="gbox" role="dialog" aria-modal="true" aria-labelledby="gh"></section>';
  document.body.append(el);
  const spot = $('gspot'), box = $('gbox'), X = '<button id="gx" aria-label="Close this guide">×</button>';
  let at = -1; // -1 is the welcome, STEPS.length the last page

  const targets = i => [STEPS[i]?.at || []].flat().map(s => document.querySelector(s)).filter(e => e?.getClientRects().length);
  function place() {
    if (el.hidden) return;
    const W = innerWidth, H = innerHeight, w = box.offsetWidth, h = box.offsetHeight, g = 18, m = 12, R = targets(at).map(e => e.getBoundingClientRect());
    spot.className = R.length ? '' : 'none'; spot.style.cssText = '';
    let x = (W - w) / 2, y = (H - h) / 2;
    if (R.length) {
      const l = Math.max(4, Math.min(...R.map(r => r.left)) - 6), t = Math.max(4, Math.min(...R.map(r => r.top)) - 6), r = Math.min(W - 4, Math.max(...R.map(r => r.right)) + 6), b = Math.min(H - 4, Math.max(...R.map(r => r.bottom)) + 6);
      spot.style.cssText = `left:${l}px;top:${t}px;width:${r - l}px;height:${b - t}px`;
      const cx = Math.min(Math.max(m, (l + r - w) / 2), W - w - m), cy = Math.min(Math.max(m, (t + b - h) / 2), H - h - m);
      // Below, above, right or left of the control, wherever the box fits without covering it.
      const fit = [[cx, b + g, b + g + h <= H - m], [cx, t - g - h, t - g - h >= m], [r + g, cy, r + g + w <= W - m], [l - g - w, cy, l - g - w >= m]].find(f => f[2]);
      [x, y] = fit || [(W - w) / 2, t > H - b ? m : H - h - m];
    }
    box.style.left = Math.max(m, x) + 'px'; box.style.top = Math.max(m, y) + 'px';
  }
  const battle = () => { const c = $('card'), h = c.querySelector('h2')?.textContent, d = c.querySelector('.date')?.textContent; return h && d ? `${h}, ${d}` : 'See the troops move'; };
  function show(i) {
    at = i; const s = STEPS[i], last = i === STEPS.length;
    box.innerHTML = X + (i < 0
      ? `<h2 id="gh" tabindex="-1">Welcome to Winchester in the Civil War</h2><p>This is a map you can explore: battles, forts, old maps and the people who lived here.</p><p>Would you like to see how it works? It takes about two minutes.</p><div class="row"><button class="main" data-to="0">Show me how</button><button data-end>No thanks, I’ll explore</button></div>`
      : last
      ? `<h2 id="gh" tabindex="-1">That’s everything</h2><p>You can’t break anything by clicking, so try whatever you like. To see this again, press <b>How to use</b> at the top.</p><p>Where would you like to start?</p><div class="try"><button data-go="tour">Play the tour<small>Sit back and hear the whole story</small></button><button data-go="find">Look up an address<small>See what happened near a place you know</small></button><button data-go="battle">Watch a battle<small>${battle()}</small></button></div><div class="row"><button data-to="${i - 1}">Back</button><button class="main" data-end>I’ll explore on my own</button></div>`
      : `<p class="n">How to use this map: ${i + 1} of ${STEPS.length}</p><h2 id="gh" tabindex="-1">${s.h}</h2>${s.p.map(t => `<p>${t}</p>`).join('')}<div class="row">${i ? `<button data-to="${i - 1}">Back</button>` : ''}<button class="main" data-to="${i + 1}">Next</button></div>`);
    box.scrollTop = 0; $('card').scrollTop = 0; place(); $('gh').focus({preventScroll: true});
  }
  // The steps need the page as a visitor first finds it: no story running, nothing playing, and a battle on the card.
  // app.js keeps its parts to itself, so this presses the page's own buttons.
  function ready() {
    for (let i = 0; i < 3 && !$('story').hidden; i++) $('story').querySelector('[data-x=leave],[data-x=close]')?.click();
    if (/Pause/.test($('play').ariaLabel)) $('play').click();
    if (/Pause/.test($('bplay')?.textContent)) $('bplay').click();
    if (!$('bplay')) { const q = $('q'), was = q.value; q.value = 'First Battle of Winchester'; q.dispatchEvent(new Event('input')); $('find').requestSubmit(); q.value = was; }
  }
  function open(i) { el.hidden = false; $('app').inert = true; ready(); show(i); }
  function end() { el.hidden = true; $('app').inert = false; try { localStorage.setItem(KEY, '1'); } catch {} btn.focus({preventScroll: true}); }
  btn.onclick = () => open(0);
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.to) return show(+b.dataset.to);
    const go = b.dataset.go; end();
    if (go === 'tour') $('showgo').click(); else if (go === 'find') $('q').focus(); else if (go === 'battle') $('bplay')?.click();
  };
  // While the guide is open the page's own keys rest. Esc closes it, and Tab stays inside.
  addEventListener('keydown', e => {
    if (el.hidden) return; e.stopImmediatePropagation();
    if (e.key === 'Escape') return end();
    if (e.key === 'ArrowRight' && at >= 0 && at < STEPS.length) return show(at + 1);
    if (e.key === 'ArrowLeft' && at > 0) return show(at - 1);
    if (e.key !== 'Tab') return;
    const f = [...box.querySelectorAll('button')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }, true);
  addEventListener('resize', place); document.fonts?.ready.then(place);
  window.GUIDE = {steps: STEPS, open, targets};
  let seen = null; try { seen = localStorage.getItem(KEY); } catch {}
  if (!seen) open(-1);
})();
