// ถ่ายภาพตะลุมบอนขนาดจอมือถือ ตอนที่วุ่นที่สุด   node tools/ffa-shots.cjs <โฟลเดอร์> <กว้างxสูง> <คน> [รูป] [เมล็ด] [ชิ้นแรก]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..');
const [dir, size = '850x390', N = 4, count = 5, seed = 3, first = 'glove'] = process.argv.slice(2), [W, H] = size.split('x').map(Number);
const srv = http.createServer((q, s) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }), er = []; p.on('pageerror', e => er.push(e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 300)));
  p.setDefaultTimeout(100000); await p.goto('http://localhost:' + srv.address().port); await p.waitForSelector('body.ready', { timeout: 60000 });
  await p.screenshot({ path: path.join(dir, `home-${size}.png`) });
  await p.evaluate(async ([n, seed, first]) => { const { ITEMS } = await import('/js/sim.js'), K = Object.keys(ITEMS).filter(k => k !== first), P = punchLab; let r = seed * 7919; P.manual(true); P.brawl([first, ...Array.from({ length: n - 1 }, () => K.splice((r = r * 48271 % 2147483647) % K.length, 1)[0])], +seed);
    const { brawl, newCrowd } = await import('/js/crowd.js'), c = newCrowd(); let q = null; P.input.read = () => { q = brawl(P.w, 0, c, 'mid'); return q; }; }, [+N, +seed, first]); // บอตเล่นแทนคน ภาพใช้ของจริงของเกม
  for (let s = 0; s < count; s++) { const info = await p.evaluate(s => { const P = punchLab, U = []; let best = 0; // เดินต่อไปจนเจอจังหวะวุ่น: หลายคนออกท่าพร้อมกัน และมีคนเล็งเรา
      for (let i = 0; i < 1500; i++) { P.frame(1 / 60); const w = P.w; if (w.phase === 'over') break; const v = w.f.filter(f => !f.out && f.st === 'atk').length + (w.f.some(f => f.id && f.tg === 0 && f.st === 'atk' && !w.f[0].out) ? 1.5 : 0); if (i > 150 + s * 40 && v >= 3.5) break; }
      return P.w.f.map(f => `${f.id}:${f.item} ${f.out ? 'ตกรอบ' : f.st + (f.st === 'atk' ? ' ' + f.move : '') + '>' + f.tg}`).join('  ') + ` tick ${P.w.tick} ${P.w.phase}`; }, s);
    await p.screenshot({ path: path.join(dir, `ffa${N}-${size}-${seed}-${s}.png`) }); console.log(s, info); }
  console.log('error', er.length, er.slice(0, 4)); await b.close(); srv.close(); process.exit(er.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack.slice(0, 500)); process.exit(1); });
