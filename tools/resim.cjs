// ค่าเดินซ้ำของตะลุมบอนออนไลน์ วัดในเบราว์เซอร์จริงที่กดความเร็วเครื่องลง   node tools/resim.cjs [ช้าลงกี่เท่า=4] [คน=4] [ฉาก]    ต้องหา playwright กับ ws เจอ (NODE_PATH)
const { chromium } = require('playwright'); const rate = +process.argv[2] || 4;
(async () => {
  const { serve } = await import('../server/node.mjs'), R = await serve(), b = await chromium.launch(), p = await b.newPage(); p.setDefaultTimeout(0); await p.goto(`http://localhost:${R.port}/manifest.webmanifest`); const c = await p.context().newCDPSession(p);
  const N = +process.argv[3] || 4, map = process.argv[4] || (N > 4 ? 'wide' : 'ring'), run = () => p.evaluate(async ([N, map]) => { const { thin } = await import('/js/party.js'), gap = thin(N);
    const { createWorld, step, ITEMS } = await import('/js/sim.js'), { brawl, newCrowd } = await import('/js/crowd.js'), { cloneWorld, hashWorld } = await import('/js/net.js'), K = Object.keys(ITEMS), now = () => performance.now(), out = {};
    const go = items => { const w = createWorld({ items, seed: 77, map }), C = items.map(newCrowd), T = { step: 0, clone: 0, hash: 0, bot: 0 }, deep = [], old = []; let n = 0, snap = null, tape = [];
      for (let t = 0; t < 1500 && w.phase !== 'over'; t++) { let a = now(); const q = items.map((_, i) => brawl(w, i, C[i], 'hard')); T.bot += now() - a; if (t % 12 === 0) { if (snap && w.phase === 'fight') { a = now(); const redo = g => { const a = now(); let z = cloneWorld(snap), i = 0; for (const x of tape) { step(z, x); if (++i % g === 0) cloneWorld(z); } return now() - a; }; if (t % 24) { old.push(redo(1)); deep.push(redo(gap)); } else { deep.push(redo(gap)); old.push(redo(1)); } } snap = cloneWorld(w); tape = []; } tape.push(q);
        a = now(); step(w, q); T.step += now() - a; a = now(); cloneWorld(w); T.clone += now() - a; a = now(); hashWorld(w); T.hash += now() - a; n++; }
      deep.sort((x, y) => x - y); for (const k in T) T[k] /= n; return { ...T, mid: deep[deep.length >> 1], p95: deep[Math.floor(deep.length * .95)], all: old.sort((x, y) => x - y)[old.length >> 1], max: deep.at(-1) }; };
    const L = n => Array.from({ length: N }, (_, i) => K[(n + i) % K.length]); go(L(0)); for (const k of K) out[k] = go(Array(N).fill(k)); out.mix = go(L(K.length - N)); return out;
  }, [N, map]);
  await run(); await c.send('Emulation.setCPUThrottlingRate', { rate }); const r = await run(), f = x => x.toFixed(2);
  console.log(`${N} คน ฉาก ${map} เครื่องช้าลง ${rate} เท่า  หน่วย ms`); for (const [k, v] of Object.entries(r).sort((a, b) => b[1].p95 - a[1].p95)) console.log(k.padEnd(6), 'เดิน', f(v.step), 'สำเนา', f(v.clone), 'ลายนิ้วมือ', f(v.hash), 'บอตทุกตัว', f(v.bot), '| ย้อน 12 tick กลาง', f(v.mid), `(เก็บทุก tick ${f(v.all)})`, 'p95', f(v.p95), 'มากสุด', f(v.max)); await b.close(); await R.stop();
})().catch(e => { console.log('FAIL', e.stack.slice(0, 600)); process.exit(1); });
