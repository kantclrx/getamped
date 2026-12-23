// ถ่ายภาพตะลุมบอนขนาดจอมือถือ ตอนที่วุ่นที่สุด   node tools/ffa-shots.cjs <โฟลเดอร์> <กว้างxสูง> <คน> [รูป] [เมล็ด] [ชิ้นแรก] [tick,tick,...]   ROOT=โฟลเดอร์ TAG=ชื่อ ใช้เทียบกับรุ่นเก่า
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const root = process.env.ROOT || path.join(__dirname, '..'), tag = process.env.TAG || '';
let [dir, size = '850x390', N = 4, count = 5, seed = 3, first = 'glove', at = ''] = process.argv.slice(2); const [W, H] = size.split('x').map(Number); if (at) count = at.split(',').length;
const srv = http.createServer((q, s) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true }), er = []; p.on('pageerror', e => er.push(e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && er.push(m.text().slice(0, 300)));
  p.setDefaultTimeout(100000); await p.goto('http://localhost:' + srv.address().port); await p.waitForSelector('body.ready', { timeout: 60000 });
  await p.screenshot({ path: path.join(dir, `home-${size}.png`) });
  await p.evaluate(async ([n, seed, first]) => { const { ITEMS } = await import('/js/sim.js'), K = Object.keys(ITEMS).filter(k => k !== first), P = punchLab; let r = seed * 7919; P.manual(true); P.brawl([first, ...Array.from({ length: n - 1 }, () => K.splice((r = r * 48271 % 2147483647) % K.length, 1)[0])], +seed);
    const { brawl, newCrowd } = await import('/js/crowd.js'), c = newCrowd(); let q = null; P.input.read = () => { q = brawl(P.w, 0, c, 'mid'); return q; }; }, [+N, +seed, first]); // บอตเล่นแทนคน ภาพใช้ของจริงของเกม
  for (let s = 0; s < count; s++) { const info = await p.evaluate(([s, at]) => { const P = punchLab, U = []; let best = 0; // เดินต่อไปจนเจอจังหวะวุ่น: หลายคนออกท่าพร้อมกัน และมีคนเล็งเรา
      for (let i = 0; i < 1500; i++) { (at ? P.adv : P.frame)(1 / 60); const w = P.w; if (w.phase === 'over') break; if (at) { if (w.tick >= at) break; continue; } const v = w.f.filter(f => !f.out && f.st === 'atk').length + (w.f.some(f => f.id && f.tg === 0 && f.st === 'atk' && !w.f[0].out) ? 1.5 : 0); if (i > 150 + s * 40 && v >= 3.5) break; }
      if (at) P.frame(1e-6); return P.w.f.map(f => `${f.id}:${f.item} ${f.out ? 'ตกรอบ' : f.st + (f.st === 'atk' ? ' ' + f.move : '') + '>' + f.tg}`).join('  ') + ` tick ${P.w.tick} ${P.w.phase}`; }, [s, +at.split(',')[s] || 0]);
    await p.screenshot({ path: path.join(dir, `ffa${N}${tag}-${size}-${seed}-${s}.png`) }); console.log(s, info); }
  console.log('error', er.length, er.slice(0, 4)); await b.close(); srv.close(); process.exit(er.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.stack.slice(0, 500)); process.exit(1); });
