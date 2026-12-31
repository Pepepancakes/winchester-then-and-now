"""Make the public website (docs/) from a working copy of the map.

    python3 tools/build_site.py path/to/working-copy

Copies only the files the page loads, then makes the few changes the public
version needs. It stops with an error if the page no longer looks as expected,
so a change is never skipped silently.
"""
import re, shutil, sys
from pathlib import Path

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
(out / 'index.html').write_text(html, 'utf-8')
(out / '.nojekyll').touch()
n = [p for p in out.rglob('*') if p.is_file()]
print(len(n), 'files,', round(sum(p.stat().st_size for p in n) / 1e6, 1), 'MB')
