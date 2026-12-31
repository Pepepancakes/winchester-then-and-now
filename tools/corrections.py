"""Add "Suggest a correction" to the website and write its Changes page, both from site/changes.json.

    python3 tools/corrections.py

build_site.py calls add() on every build. Run on its own, this updates docs/ in place without rebuilding the
map, which is all a new entry on the Changes page needs.

An entry never holds a name unless its writer agreed on the form to be thanked by name ("credit").
"""
import hashlib, json, re
from datetime import date
from html import escape as e
from pathlib import Path

root = Path(__file__).resolve().parent.parent
STATUS = {'changed': 'Changed', 'accepted': 'Accepted, not on the map yet', 'checking': 'Being checked',
          'disputed': 'Sources disagree', 'info': 'More information needed', 'declined': 'Not changed'}


def entry(x):
    d = date.fromisoformat(x['date'])
    src = ''.join(f'<li><a href="{e(u)}" target="_blank" rel="noopener">{e(t)}</a></li>' for t, u in x.get('sources', []) if u.startswith('https://'))
    return (f'<li class="{x["status"]}"><h2>{e(x["about"])}</h2><p class="when">{d:%B} {d.day}, {d.year}</p>'
            f'<p><b>Suggested:</b> {e(x["suggested"])}</p><p><b>{STATUS[x["status"]]}.</b> {e(x["result"])}</p>'
            + (f'<ul>{src}</ul>' if src else '') + (f'<p class="when">Thanks to {e(x["credit"])}</p>' if x.get('credit') else '') + '</li>')


def add(html, out):
    """Write corrections.js and changes.html into out, and return html with the script on it."""
    data = json.loads((root / 'site' / 'changes.json').read_text('utf-8'))
    form = data['form']
    if form and not re.fullmatch(r'https://docs\.google\.com/forms/d/e/[\w-]+/viewform', form):
        raise SystemExit(f'not a Google Form address: {form}')
    if data['place_field'] and not re.fullmatch(r'entry\.\d+', data['place_field']):
        raise SystemExit(f'not a form field: {data["place_field"]}')
    js = (root / 'site' / 'corrections.js').read_text('utf-8').replace('%FORM%', form).replace('%PLACE%', data['place_field'])
    (out / 'corrections.js').write_text(js, 'utf-8')
    page = (root / 'site' / 'changes.html').read_text('utf-8')
    items = sorted(data['entries'], key=lambda x: x['date'], reverse=True)
    ask = f'<p><a class="go" href="{form}" target="_blank" rel="noopener">Suggest a correction</a></p>' if form else ''
    (out / 'changes.html').write_text(page.replace('%ASK%', ask).replace('%ENTRIES%', '\n'.join(map(entry, items))), 'utf-8')
    html = re.sub(r'<script src="corrections\.js[^"]*"></script>', '', html)
    tag = re.search(r'<script src="guide\.js[^"]*"></script>', html)
    if not tag:
        raise SystemExit('the page no longer loads guide.js, so corrections.js has nowhere to go')
    v = hashlib.sha256(js.encode()).hexdigest()[:10]
    return html.replace(tag[0], tag[0] + f'<script src="corrections.js?v={v}"></script>')


if __name__ == '__main__':
    page = root / 'docs' / 'index.html'
    page.write_text(add(page.read_text('utf-8'), root / 'docs'), 'utf-8')
    print('docs/ updated')
