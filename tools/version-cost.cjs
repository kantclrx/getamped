// เลขรุ่นของห้องหลายคนใช้เวลาเท่าไรบนเครื่องช้า และคิดทีละท่อนได้คำตอบเดียวกับคิดรวดเดียวไหม   node tools/version-cost.cjs [ช้าลงกี่เท่า=6]
const { chromium } = require('playwright'), rate = +process.argv[2] || 6;
(async () => {
  const { serve } = await import('../server/node.mjs'), R = await serve(), b = await chromium.launch(), got = [];
  for (const how of ['รวดเดียว', 'ทีละท่อน']) { const p = await b.newPage(); p.setDefaultTimeout(0); await p.addInitScript(() => { for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) WebGL2RenderingContext.prototype[k] = () => {}; }); await p.goto(`http://localhost:${R.port}/`); await p.waitForSelector('body.ready'); await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate });
    const r = await p.evaluate(async one => { const g = await import('/js/gang.js'), m = await import('/js/room.js'), t = performance.now(); if (one) { m.ruleset(); const t1 = performance.now(); return { v: g.manyset(), two: t1 - t, all: performance.now() - t, hold: performance.now() - t }; }
      let hold = 0, last = t, on = true; const mark = () => { const n = performance.now(); hold = Math.max(hold, n - last); last = n; if (on) requestAnimationFrame(mark); }; requestAnimationFrame(mark); const v = await g.between(g.manyWork); on = false; return { v, all: performance.now() - t, hold }; }, how === 'รวดเดียว');
    got.push(r.v); console.log(how, `ช้าลง ${rate} เท่า: ทั้งหมด ${r.all.toFixed(0)} ms`, r.two ? `(ส่วนของห้องสองคน ${r.two.toFixed(0)})` : '', `ช่วงระหว่างภาพยาวสุด ${r.hold.toFixed(0)} ms`, r.v); await p.close(); }
  await b.close(); await R.stop(); console.log(got[0] === got[1] ? 'ผ่าน คำตอบเท่ากัน' : 'พัง คำตอบไม่เท่ากัน'); process.exit(got[0] === got[1] ? 0 : 1);
})().catch(e => { console.log('FAIL', e.stack.slice(0, 500)); process.exit(1); });
