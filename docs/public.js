// The public site leaves out pictures whose rights are not clear. Written by tools/build_site.py.
for (const k of ['pritchard', 'pritchard15', 'taylor64']) { delete PICS[k]; delete PICPLACE[k]; }
{
  const note = document.getElementById('protodlg'), made = document.getElementById('dlg');
  document.getElementById('proto').onclick = () => note.showModal();
  document.getElementById('protomore').onclick = () => { note.close(); made.showModal(); made.scrollTop = 0; };
  for (const d of [note, made]) d.addEventListener('click', e => {
    const r = d.getBoundingClientRect(), outside = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside || e.target.closest('[data-shut]')) d.close();
  });
}
{
  const chips = document.getElementById('chips'), set = () => document.documentElement.style.setProperty('--under-chips', chips.offsetTop + chips.offsetHeight + 8 + 'px');
  new ResizeObserver(set).observe(chips); addEventListener('resize', set);
}
