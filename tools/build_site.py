"""Make the public website (docs/) from a working copy of the map.

    python3 tools/build_site.py path/to/working-copy

Copies only the files the page loads, then makes the few changes the public
version needs. It stops with an error if the page no longer looks as expected,
so a change is never skipped silently.
"""
import hashlib, re, shutil, sys
from pathlib import Path
import corrections

src, out = Path(sys.argv[1]).resolve(), Path(__file__).resolve().parent.parent / 'docs'

# Pictures left out of the public site: no licence or clear public-domain record was found.
HOLD = ['pritchard', 'pritchard15', 'taylor64']


def swap(text, old, new):
    if text.count(old) != 1:
        sys.exit(f'expected exactly once, found {text.count(old)}: {old[:70]!r}')
    return text.replace(old, new)


html = (src / 'index.html').read_text('utf-8')
scripts = re.findall(r'<script src="([^"]+)"', html)
parts = [f'parts/{n}.js' for n in re.findall(r"'(\w+)'", re.search(r'PART_FILES = \[(.*?)\]', html)[1])]
code = html + ''.join(p.read_text('utf-8') for p in [*src.glob('*.js'), *(src / 'parts').glob('*.js')])
lazy = [p.name for p in src.glob('*.js') if p.name not in scripts and p.name in code]
data = [p.name for p in src.iterdir() if p.suffix in {'.png', '.jpg', '.webp', '.json', '.csv', '.css'} and p.name in code]

if out.exists():
    shutil.rmtree(out)
out.mkdir()
for f in sorted({*scripts, *parts, *lazy, *data}):
    (out / f).parent.mkdir(exist_ok=True)
    shutil.copyfile(src / f, out / f)
for d in ('pics', 'old', 'say'):
    shutil.copytree(src / d, out / d, copy_function=shutil.copyfile)
for k in HOLD:
    (out / 'pics' / f'{k}.jpg').unlink()

(out / 'public.js').write_text(
    '// The public site leaves out pictures whose rights are not clear. Written by tools/build_site.py.\n'
    f'for (const k of {HOLD}) {{ delete PICS[k]; delete PICPLACE[k]; }}\n', 'utf-8')
html = swap(html, '<script src="pictures3.js"></script>', '<script src="pictures3.js"></script><script src="public.js"></script>')
html = swap(html, '<meta name="claude:search"', '<meta name="description"')
html = swap(html, ', and ask questions about forts, battles and people', '')
html = html.replace('Type an address or ask a question', 'Type an address, place, battle or name')
html = swap(html, 'All but one come from the Library of Congress. James E. Taylor’s courthouse sketch is a colored copy supplied for this map, and so are the two photographs of the Pritchard House, which are not wartime.', 'All come from the Library of Congress.')

# The prototype notice: a label that is always in the header, which opens a short note.
# The note and the long Sources panel both close with an X that stays in view, or a click outside them.
X = '<button class="x" data-shut aria-label="Close">×</button>'
html = swap(html, '<h1>Winchester, then and now</h1>', '<h1>Winchester, then and now</h1><button id="proto" title="This map is still being built. Press to read more.">Prototype</button>')
html = swap(html, '<dialog id="dlg"><h2>', f'''<dialog id="protodlg" aria-labelledby="protoh">{X}<h2 id="protoh">This map is a prototype</h2>
<p>It is still being built, so expect rough edges, changes and mistakes. Some of what it shows is an estimate or a guess. Check the linked sources before relying on any detail.</p>
<p class="row"><button data-shut>Got it</button> <button id="protomore">How this map was made</button></p></dialog>
<dialog id="dlg">{X}<h2>''')
html = swap(html, '</style>', '''#proto{border:1.5px solid #fff;border-radius:99px;background:none;color:#fff;font:600 14px/1 "Public Sans",sans-serif;padding:7px 12px;flex:none}#proto:hover{background:#fff3}
#protodlg{max-width:440px}#protodlg p{margin:0 0 16px}#protodlg .row{display:flex;flex-wrap:wrap;gap:10px;margin:0}dialog #protomore{background:none;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
dialog .x{position:sticky;top:-10px;float:right;margin:-10px -10px 0 10px;width:44px;padding:0;border-radius:50%;font-size:24px;line-height:1;z-index:1}
#dlg{padding-right:66px}#dlg .x{margin-right:-54px}
@media(max-width:820px){header{flex-wrap:wrap}#proto{font-size:12px;padding:5px 9px}}
</style>''')
with (out / 'public.js').open('a', encoding='utf-8') as f:
    f.write('''{
  const note = document.getElementById('protodlg'), made = document.getElementById('dlg');
  document.getElementById('proto').onclick = () => note.showModal();
  document.getElementById('protomore').onclick = () => { note.close(); made.showModal(); made.scrollTop = 0; };
  for (const d of [note, made]) d.addEventListener('click', e => {
    const r = d.getBoundingClientRect(), outside = e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom);
    if (outside || e.target.closest('[data-shut]')) d.close();
  });
}
''')

# The Graphics menu of the 3D view and the old maps' fade bar sit at a fixed height, where the second row of map buttons covers them on most
# laptop screens. Keep them just under the buttons, however many rows they take.
html = swap(html, '</style>', '#look3,#fade{top:var(--under-chips,64px)!important}body:has(#fade:not([hidden])) #look3{top:calc(var(--under-chips,64px) + 56px)!important}\n</style>')
with (out / 'public.js').open('a', encoding='utf-8') as f:
    f.write('''{
  const chips = document.getElementById('chips'), set = () => document.documentElement.style.setProperty('--under-chips', chips.offsetTop + chips.offsetHeight + 8 + 'px');
  new ResizeObserver(set).observe(chips); addEventListener('resize', set);
}
''')

# The "How to use" guide. It runs last, when the page it explains is in place.
shutil.copyfile(Path(__file__).resolve().parent.parent / 'site' / 'guide.js', out / 'guide.js')
html = swap(html, '<script src="app.js"></script>', '<script src="app.js"></script><script src="guide.js"></script>')

# "Suggest a correction" and the Changes page.
html = corrections.add(html, out)

# Browsers keep files for ten minutes, so a visitor could get a new page with old code. A version made from the
# code and data goes on every address the page loads them from, so they always change together.
code_files = sorted(p for p in out.rglob('*') if p.suffix in {'.js', '.css', '.json', '.csv'})
stamp = '?v=' + hashlib.sha256(html.encode() + b''.join(p.read_bytes() for p in code_files)).hexdigest()[:10]
html = re.sub(r'(<script src="[^"]+\.js|<link rel="stylesheet" href="leaflet\.css)"', lambda m: m[1] + stamp + '"', html)
for p in code_files:
    if p.suffix != '.js' or p.name in ('three.js', 'leaflet.js'):
        continue
    t = p.read_text('utf-8')
    t = re.sub(r"\bs\.src = ([a-z])\b(?!\()", lambda m: f"s.src = {m[1]} + '{stamp}'", t)
    t = re.sub(r"fetch\('([\w.]+)'\)", lambda m: f"fetch('{m[1]}{stamp}')", t)
    p.write_text(t, 'utf-8')
(out / 'index.html').write_text(html, 'utf-8')
(out / '.nojekyll').touch()
n = [p for p in out.rglob('*') if p.is_file()]
print(len(n), 'files,', round(sum(p.stat().st_size for p in n) / 1e6, 1), 'MB')
