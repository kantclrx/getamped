// คนที่มีของครบทุกชิ้นเปิดเกมได้ไหม และสลับของทุกคู่ในหน้าเดิมแล้วภาพพังไหม   node tools/all.cjs [ส่วนที่/ทั้งหมด]
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..'), [pi, pn] = (process.argv[2] || '0/1').split('/').map(Number);
const srv = http.createServer((q, s) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 420, height: 240 } }), er = []; p.on('pageerror', e => er.push(e.stack.slice(0, 300)));
  const url = 'http://localhost:' + srv.address().port, { ITEMS } = await import(path.join(root, 'js/sim.js')), K = Object.keys(ITEMS);
  await p.goto(url); await p.waitForSelector('body.ready'); await p.evaluate(K => { const s = punchLab.hunt.s; s.own = K; localStorage.setItem('punch-hunt', JSON.stringify(s)); }, K);
  await p.reload(); await p.waitForSelector('body.ready', { timeout: 20000 }); console.log('เปิดเกมได้ มีของ', await p.evaluate(() => punchLab.hunt.s.own.length), 'จาก', K.length);
  const pairs = K.flatMap((a, i) => K.slice(i).map((c, j) => (i + j) % 2 ? [a, c] : [c, a])).filter((_, i) => i % pn === pi); let hits = 0;
  await p.evaluate(() => { punchLab.fight(); punchLab.manual(true); });
  for (const it of pairs) { const n0 = er.length; hits += await p.evaluate(async it => { const { think, newBrain } = await import('/js/bot.js'), { createWorld } = await import('/js/sim.js'), P = punchLab, B = [newBrain(), newBrain()]; let h = 0;
      Object.assign(P.w, createWorld({ items: it, seed: it.join('').length * 31 })); const { FORMS } = await import('/js/kits/forms.js'); P.dressAs([{}, Object.fromEntries(Object.values(FORMS).map(v => [v.of, v.id]))]); P.still(); P.w.phase = 'fight'; // แต่งตัวตามของคู่นี้ด้วย ไม่งั้นภาพเป็นของคู่แรกตลอด ที่นั่งสองใส่ร่างใหม่ถ้ามี
      // บอตคุมทั้งสองฝั่ง ภาพใช้ของจริงของเกม
      const { step } = await import('/js/sim.js'); for (let i = 0; i < 420; i++) { step(P.w, [think(P.w, 0, B[0], 'mid'), think(P.w, 1, B[1], 'mid')]); h += P.w.events.filter(e => e.type === 'hit').length; if (i % 6 === 0) P.frame(1 / 60); if (P.w.phase === 'over') break; } return h; }, it).catch(e => { if (/has been closed/.test(e.message)) { console.log('ไม่ครบ: เบราว์เซอร์ถูกปิดกลางทาง (มักเพราะหมดเวลา) ไม่ใช่เกมพัง'); process.exit(2); } er.push(it + ' ' + e.message.slice(0, 200)); return 0; }); if (er.length > n0) console.log('พังที่', it.join(' กับ '), er[n0]); }
  console.log('ลอง', pairs.length, 'คู่ โดนตี', hits, 'ครั้ง error', er.length); await b.close(); srv.close(); process.exit(er.length ? 1 : 0);
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
