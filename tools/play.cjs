// เล่นแบบเวลาจริงด้วยนิ้วและคีย์บอร์ดจำลอง
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path'); const root = path.join(__dirname, '..'), out = path.join(__dirname, '../out/');
const srv = http.createServer((q, s) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url); fs.readFile(f, (e, d) => { s.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); s.end(d); }); }).listen(0);
const kind = process.argv[2], W = +process.argv[3] || 850, H = +process.argv[4] || 390;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: kind !== 'pc', isMobile: kind !== 'pc' }), pg = await ctx.newPage(); pg.on('pageerror', e => console.log('PE', e.stack.slice(0, 400)));
  await pg.goto('http://localhost:' + srv.address().port); await pg.waitForFunction(() => window.punchLab); const say = (...a) => console.log(kind, ...a), shot = n => pg.screenshot({ path: out + n + '.png' });
  // บันทึกท่าที่ผู้เล่นออก โดยอ่านจากกติกาทุกเฟรม
  await pg.evaluate(() => { window.log = []; let s = -1; setInterval(() => { const f = punchLab.w.f[0]; if (f.seq !== s) { s = f.seq; if (f.move) log.push(f.move); } }, 4); });
  const wait = ms => pg.waitForTimeout(ms), idle = () => pg.waitForFunction(() => ['idle', 'walk'].includes(punchLab.w.f[0].st) && punchLab.w.f[0].t > 3, null, { timeout: 15000 }), take = async () => { const l = await pg.evaluate(() => log.splice(0)); return l.join('>'); };
  if (kind === 'pc') {
    await pg.click('#train'); await idle(); await take();
    for (const [n, f] of Object.entries({ 'J': async () => { await pg.keyboard.press('j', { delay: 60 }); }, 'K': async () => { await pg.keyboard.press('k', { delay: 40 }); }, 'L+J': async () => { await pg.keyboard.down('l'); await wait(150); await pg.keyboard.press('j', { delay: 60 }); await pg.keyboard.up('l'); }, 'L+K': async () => { await pg.keyboard.down('l'); await wait(150); await pg.keyboard.press('k', { delay: 60 }); await pg.keyboard.up('l'); }, 'Space,J': async () => { await pg.keyboard.press('Space'); await wait(250); await pg.keyboard.press('j'); }, 'I': async () => { await pg.evaluate(() => { punchLab.w.f[0].ult = 100; }); await pg.keyboard.press('i'); } })) { await f(); await wait(300); await idle(); say(n, '->', await take()); }
    await pg.keyboard.press('Escape'); await wait(200); await shot('p_menu'); await pg.click('label:has(#lag-100)'); await pg.click('#close'); await wait(400); await idle();
    const lagT = await pg.evaluate(() => new Promise(r => { const f = punchLab.w.f[0], s0 = f.seq; let t = punchLab.w.tick; punchLab.input.press('atk'); const i = setInterval(() => { if (f.seq !== s0) { clearInterval(i); r(punchLab.w.tick - t); } }, 1); })); say('หน่วง 100 ms -> tick ที่ท่าออก', lagT);
    // จบยก -> หน้าคั่น -> ยกถัดไป -> จบตา
    await pg.keyboard.press('Escape'); await pg.click('#quit'); await pg.click('#go'); await pg.waitForFunction(() => punchLab.w.phase === 'fight', null, { timeout: 15000 });
    for (let r = 1; r <= 2; r++) { await pg.evaluate(() => { const o = punchLab.w.f[1]; o.x = 9.6; o.ledge = 1; o.y = -.2; o.st = 'fall'; o.serial++; }); await pg.waitForSelector('#between:not([hidden])', { timeout: 25000 }); await wait(200); say('คั่นยก', await pg.innerText('.big'), '|', await pg.innerText('#b-note'), '|', await pg.innerText('#b-go')); await shot('p_between' + r); if (r === 1) { await pg.click('#again label:nth-child(2)'); await pg.click('#b-go'); await pg.waitForFunction(() => punchLab.w.phase === 'fight', null, { timeout: 15000 }); say('ยก', await pg.evaluate(() => [punchLab.w.round, punchLab.w.f[0].item, punchLab.w.wins.join('-')].join(' '))); } }
    await pg.click('#b-home'); say('กลับหน้าแรก', await pg.isVisible('#intro'));
  } else {
    await pg.tap('#train'); await wait(300); await idle(); await take(); const cdp = await ctx.newCDPSession(pg), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts }), at = async s => { const r = await pg.locator(s).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const A = await at('#atk'), S = await at('#skill'), G = await at('#guard'), J = await at('#jump');
    const slide = async to => { await T('touchStart', [{ ...G, id: 1 }]); await wait(120); for (let i = 1; i <= 5; i++) { await T('touchMove', [{ x: G.x + (to.x - G.x) * i / 5, y: G.y + (to.y - G.y) * i / 5, id: 1 }]); await wait(16); } await wait(60); await T('touchEnd', []); };
    const tap = async p => { await T('touchStart', [{ ...p, id: 1 }]); await wait(50); await T('touchEnd', []); };
    for (const [n, f] of Object.entries({ 'ตี': () => tap(A), 'สกิล': () => tap(S), 'กันลากไปตี': () => slide(A), 'กันลากไปสกิล': () => slide(S), 'โดด,สกิล': async () => { await tap(J); await wait(200); await tap(S); }, 'จอยวิ่ง+ตี': async () => { const j = { x: 100, y: H - 90 }; await T('touchStart', [{ ...j, id: 1 }]); for (let i = 1; i < 6; i++) { await T('touchMove', [{ x: j.x - i * 14, y: j.y, id: 1 }]); await wait(20); } await wait(500); await T('touchStart', [{ x: j.x - 70, y: j.y, id: 1 }, { ...A, id: 2 }]); await wait(60); await T('touchEnd', []); } })) { await f(); await wait(300); await idle(); say(n, '->', await take()); }
    await shot('t_prac'); await pg.tap('#open'); await wait(150); await shot('t_menu'); await pg.tap('#move'); await wait(200); await shot('t_edit');
    await T('touchStart', [{ ...J, id: 1 }]); await T('touchMove', [{ x: J.x - 60, y: J.y - 40, id: 1 }]); await T('touchEnd', []); const J2 = await at('#jump'); say('ย้ายปุ่มโดด', Math.round(J2.x - J.x), Math.round(J2.y - J.y)); await pg.tap('#a-reset'); await pg.tap('#a-ok'); await wait(100); await pg.tap('#close'); await wait(200);
    await pg.tap('[data-k=moves]'); await wait(1500); await shot('t_drill'); say('โจทย์', await pg.innerText('#task'), '|', await pg.innerText('#sub'));
  }
  await b.close(); srv.close();
})().catch(e => { console.log('FAIL', e.message.slice(0, 400)); process.exit(1); });
