# Winchester, then and now

An interactive map of Winchester, Virginia in the Civil War: a timeline from 1861 to 1865, seven engagements that play out step by step, wartime maps laid over today's streets, a 3D view of the 1860s landscape, narrated stories, and pictures then and now.

It is a plain web page with no server and no accounts. It is made for a laptop or desktop with a current browser. It has been tested in Chrome.

## What is here

- `docs/` is the website, exactly as visitors load it. GitHub Pages serves this folder.
- `tools/build_site.py` makes `docs/` from a working copy of the map. It leaves out pictures whose rights are not clear.
- `site/guide.js` is the "How to use" guide shown on a first visit. `node tools/check_guide.js` checks that each of its steps still finds its control. Run it after every rebuild.
- `site/changes.json` holds the entries on the Changes page and the address of the "Suggest a correction" form. After editing it, run `python3 tools/corrections.py`. `tools/make_form.gs` is the script that made the form.
- `build/` holds the research notes and the scripts that made the map's data. They are kept for the record: many paths in them point at the machine they first ran on.

## Run it on your own computer

    python3 -m http.server -d docs 8000

Then open <http://localhost:8000>. Opening `index.html` by double-clicking does not work, because browsers block a page from loading its data files that way.

## Credits

The page's "How this map was made" panel names its sources and says what is on record and what is a guess. Every picture names its maker, licence and source.

- Streets and buildings: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors and [Overture Maps Foundation](https://docs.overturemaps.org/attribution), under the Open Database License. Addresses: National Address Database.
- Terrain: Mapzen and USGS.
- Old maps, sketches and most pictures: Library of Congress, no known restrictions on publication.
- Other photographs: Wikimedia Commons, each under the licence shown with it. The ShareAlike photographs stay under their own licence.
- Code used: [Leaflet](https://leafletjs.com) (BSD 2-Clause) and [three.js](https://threejs.org) (MIT). Narration made with the [Kokoro](https://github.com/thewh1teagle/kokoro-onnx) voice model.
