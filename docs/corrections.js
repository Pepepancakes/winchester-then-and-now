// "Suggest a correction" on the public site: a bar under the card, and a line in the prototype note and the Sources panel.
// It opens the Google Form in a new tab with the battle or place on screen already filled in.
// tools/corrections.py adds this file to the page and fills in FORM and PLACE from site/changes.json.
(() => {
  const FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSe7DYX1jQ9HlVodJ259A9PpagH8MmjwcA3u6iLlIDc9VIcwmQ/viewform', PLACE = 'entry.93883222', $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `
#fix{flex:none;display:flex;align-items:center;justify-content:space-between;gap:4px 14px;background:var(--paper);border-radius:6px;box-shadow:0 2px 10px #0004;padding:2px 16px;font-size:15px}
#fix a,.fixline a{color:var(--ink);font-weight:600}#fix a{display:flex;align-items:center;min-height:44px}
@media(max-width:820px){#fix{display:none}}`;
  document.head.append(css);

  const link = () => {
    const a = document.createElement('a'); a.textContent = 'Suggest a correction'; a.target = '_blank'; a.rel = 'noopener'; a.href = FORM;
    // Set just before the link is followed, however it is opened, so it names what is on screen now.
    const fill = () => {
      const from = $('story').hidden ? $('card') : $('story'), t = s => from.querySelector(s)?.textContent.trim();
      const about = [t('h2'), t('.date')].filter(Boolean).join(', ').slice(0, 200);
      a.href = PLACE && about ? `${FORM}?usp=pp_url&${PLACE}=${encodeURIComponent(about)}` : FORM;
    };
    for (const e of ['pointerdown', 'focus', 'click']) a.addEventListener(e, fill);
    return a;
  };
  const log = (text = 'Changes so far') => { const a = document.createElement('a'); a.textContent = text; a.href = 'changes.html'; return a; };

  const bar = document.createElement('div'); bar.id = 'fix';
  bar.append(...(FORM ? [link()] : []), log()); $('side').append(bar);
  const line = () => { const p = document.createElement('p'); p.className = 'fixline'; p.append(...(FORM ? ['Know something we got wrong or left out? ', link(), '. '] : []), 'See the ', log('changes so far'), '.'); return p; };
  $('protodlg').querySelector('.row').before(line());
  $('dlg').querySelector('h2').after(line());
})();
