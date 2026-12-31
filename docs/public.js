// The public site leaves out pictures whose rights are not clear. Written by tools/build_site.py.
for (const k of ['pritchard', 'pritchard15', 'taylor64']) { delete PICS[k]; delete PICPLACE[k]; }
document.getElementById('proto').onclick = () => { const d = document.getElementById('dlg'); d.showModal(); d.scrollTop = 0; };
