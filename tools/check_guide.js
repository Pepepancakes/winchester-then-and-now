// Checks the "How to use" guide against the built site in docs/. Needs Node and Playwright.
//     node tools/check_guide.js [folder for pictures]
const http = require('http'), fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require(require('child_process').execSync('npm root -g').toString().trim() + '/playwright'); }
const docs = path.join(__dirname, '..', 'docs'), pics = process.argv[2], bad = [];
const type = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp'};
const server = http.createServer((q, r) => { const f = path.join(docs, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, {'content-type': type[path.extname(f)] || 'application/octet-stream'}); r.end(d); }); });
const ok = (c, m) => { if (!c) bad.push(m); };

async function walk(browser, url, w, h) {
  const p = await browser.newPage(), name = `${w}x${h}`;
  p.on('pageerror', e => bad.push(`${name} error: ${e.message}`));
  await p.goto(url); await p.waitForSelector('#guide:not([hidden])', {timeout: 8000}); await p.waitForTimeout(400);
  if (pics) await p.screenshot({path: `${pics}/${name}-welcome.png`});
  await p.click('text=Show me how');
  const n = await p.evaluate(() => GUIDE.steps.length);
  for (let i = 0; i < n; i++) {
    const s = await p.evaluate(i => { const b = document.getElementById('gbox'), r = b.getBoundingClientRect(), t = document.getElementById('gspot').getBoundingClientRect(), a = GUIDE.steps[i].at; return {want: [a || []].flat().length, got: GUIDE.targets(i).length, over: r.left < t.right && t.left < r.right && r.top < t.bottom && t.top < r.bottom, cut: b.scrollHeight > b.clientHeight + 1, out: r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight, h: b.querySelector('h2').textContent}; }, i);
    ok(s.got === s.want, `${name} step ${i + 1} "${s.h}": found ${s.got} of ${s.want} controls`); ok(!s.out, `${name} step ${i + 1}: box off the screen`);
    if (w > 820) { ok(!s.want || !s.over, `${name} step ${i + 1}: box covers its control`); ok(!s.cut, `${name} step ${i + 1}: box needs scrolling`); }
    if (pics) await p.screenshot({path: `${pics}/${name}-${i + 1}.png`});
    await p.click('#gbox .main');
  }
  if (pics) await p.screenshot({path: `${pics}/${name}-end.png`});
  await p.click('#gbox .main'); ok(await p.$eval('#guide', g => g.hidden), `${name}: guide did not close`);
  await p.reload(); await p.waitForTimeout(800); ok(await p.$eval('#guide', g => g.hidden), `${name}: guide came back on a second visit`);
  if (w > 820) {
    // From the middle of the history tour, and then the three choices on the last page.
    await p.click('#showgo'); await p.waitForTimeout(700); await p.click('#howto');
    ok(await p.evaluate(() => GUIDE.targets(3).length === 3), `${name}: battle controls missing after the tour`);
    ok(await p.$eval('#story', x => x.hidden), `${name}: the tour kept running under the guide`);
    await p.keyboard.press('Escape'); await p.fill('#q', 'Star Fort'); await p.press('#q', 'Enter'); await p.waitForTimeout(400); await p.click('#howto');
    ok(await p.evaluate(() => GUIDE.targets(3).length === 3), `${name}: battle controls missing after a search`);
    const last = async go => { await p.evaluate(n => { GUIDE.open(n); }, n); await p.click(`[data-go=${go}]`); await p.waitForTimeout(500); };
    await p.keyboard.press('Escape'); ok(await p.$eval('#guide', g => g.hidden), `${name}: Esc did not close it`);
    await last('find'); ok(await p.evaluate(() => document.activeElement.id === 'q'), `${name}: address choice`);
    await last('battle'); ok(await p.evaluate(() => /Pause/.test(document.getElementById('bplay').textContent)), `${name}: battle choice`);
    await last('tour'); ok(await p.evaluate(() => !document.getElementById('story').hidden), `${name}: tour choice`);
  }
  await p.close();
}
server.listen(0, async () => {
  const b = await pw.chromium.launch(), url = `http://localhost:${server.address().port}/`;
  const sizes = [[1366, 768], [1280, 600], [1000, 700], [390, 800]];
  await Promise.all(sizes.map(async ([w, h]) => { const c = await b.newContext({viewport: {width: w, height: h}}); await walk(c, url, w, h).catch(e => bad.push(`${w}x${h}: ${e.message.slice(0, 200)}`)); }));
  await b.close(); server.close(); console.log(bad.length ? bad.join('\n') : 'The guide works at every size checked.'); process.exit(bad.length ? 1 : 0);
});
