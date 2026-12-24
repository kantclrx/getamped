// วัดฉากกำแพงพังกับบอต เทียบกับลานกลมด้วยของและเมล็ดชุดเดียวกัน   TRY=wall node tools/wall.mjs <คน> [ยก] [ระดับ] [เริ่มที่เมล็ด] [json]   SET=warn=60 ลองเลขอื่นโดยไม่แก้ไฟล์ (smash=9:6:4 r=ระยะกำแพงจากกลาง o=กำแพงหนา hard=แข็งกี่เท่า px pz=เสา)
if (process.env.TRY !== 'wall') { console.log('ต้องใส่ TRY=wall'); process.exit(1); }
const { createWorld, step } = await import('../js/sim.js'), { brawl, newCrowd } = await import('../js/crowd.js'), { think, newBrain } = await import('../js/bot.js'), { SOLID, defsOf, standing } = await import('../js/solid.js'), { edge, MAPS } = await import('../js/maps.js'); const D = Math.hypot;
for (const p of (process.env.SET || '').split(',').filter(Boolean)) { const [k, v] = p.split('='); if (k === 'r') { for (const d of MAPS.wall.solid) if (d.kind === 'wall') { const q = v / D(d.x, d.z); d.x *= q; d.z *= q; } continue; } if (k === 'o') { for (const d of MAPS.wall.solid.slice(2, 4)) { const q = v / D(d.x, d.z); d.x *= q; d.z *= q; } continue; } if (k === 'hard') { for (const d of MAPS.wall.solid.slice(2, 4)) d.hard = +v; continue; } if (k === 'px' || k === 'pz') { MAPS.wall.solid.find(d => d.kind === 'pillar')[k[1]] = +v; continue; } SOLID[k] = v.includes(':') ? v.split(':').map(Number) : +v; }
const [N = 2, G = 100, LV = 'mid', G0 = 0, out = ''] = process.argv.slice(2), n = +N, F = ['glove', 'umb', 'amp', 'cam'], res = {};
for (const map of ['ring', 'wall']) {
  const T = { G: +G, sec: [], smash: 0, bump: 0, crack: 0, brk: 0, sink: 0, tip: 0, fall: 0, fallHit: 0, outs: 0, ringout: 0, saved: 0, savedReal: 0, caused: 0, causedPillar: 0, combo: 0, comboHits: {}, stuck: 0, stuckMax: 0, live: 0, win: Object.fromEntries(F.map(k => [k, [0, 0]])), none: 0, first: [], left: [], bad: 0, swing: 0, wallSwing: 0 };
  for (let g = +G0; g < +G0 + +G; g++) {
    const items = Array.from({ length: n }, (_, i) => n > 3 ? F[(i + g) % 4] : n > 2 ? F.filter((_, j) => j !== g % 4)[(i + (g >> 2)) % 3] : F[i ? (g % 4 + 1 + (g >> 2) % 3) % 4 : g % 4]), w = createWorld({ items, map, seed: g * 991 + 5, salt: g }), B = items.map(n > 2 ? newCrowd : newBrain), bot = n > 2 ? brawl : think, touch = items.map(() => [-999, '']), slow = items.map(() => 0), chain = items.map(() => ({ h: 0, w: 0 })), pend = []; let t = 0, first = -1;
    for (; t < 9000 && w.phase !== 'over'; t++) {
      const q = w.f.map((f, i) => bot(w, i, B[i], LV)), was = w.f.map(f => [f.x, f.z]), ev = step(w, q).map(e => ({ ...e })); if (w.phase === 'ready') continue;
      for (const f of w.f) { if (f.out) continue; T.live++; if (!Number.isFinite(f.x + f.z + f.vx)) T.bad++; const c = chain[f.id]; if (!['air', 'hurt', 'stun', 'down'].includes(f.st)) { if (c.w && c.h) { T.comboHits[c.h] = (T.comboHits[c.h] || 0) + 1; T.combo = Math.max(T.combo, c.h); } c.h = c.w = 0; }
        const near = map === 'wall' && !w.storm && standing(w).some(d => edge(d, f.x, f.z)[0] < .5), want = D(q[f.id].x, q[f.id].z) > .5 && ['idle', 'walk', 'run'].includes(f.st), mv = D(f.x - was[f.id][0], f.z - was[f.id][1]) * 60; if (near && want && mv < .5) { slow[f.id]++; T.stuck++; T.stuckMax = Math.max(T.stuckMax, slow[f.id]); } else slow[f.id] = 0; }
      for (const e of ev) {
        if (e.type === 'swing') T.swing++; if (e.type === 'hit' && e.to >= 0) chain[e.to].h++;
        if (e.type === 'wall.smash' || e.type === 'wall.bump') { T[e.type.slice(5)]++; chain[e.id].w = 1; if (first < 0 && e.type === 'wall.smash') first = w.time / 60; touch[e.id] = [w.time, e.type.slice(5)];
          if (e.type === 'wall.bump') { const y = Math.max(0, e.y), T_ = (e.vy + Math.sqrt(Math.max(0, e.vy * e.vy + 48 * y))) / 24; if (D(e.x + e.vx * T_, e.z + e.vz * T_) > w.R) { T.saved++; pend.push([e.id, w.time]); } } }
        if (e.type === 'wall.crack') T.crack++; if (e.type === 'wall.break') T.brk++; if (e.type === 'wall.sink') T.sink++; if (e.type === 'wall.tip') T.tip++; if (e.type === 'wall.fall') { T.fall++; T.fallHit += e.hit; for (const h of ev) if (h.type === 'hit' && h.id === -1) touch[h.to] = [w.time, 'pillar']; }
        if (e.type === 'out') { T.outs++; if (e.how === 'fall') { T.ringout++; if (w.time - touch[e.id][0] < 150) { if (touch[e.id][1] === 'smash') T.caused++; if (touch[e.id][1] === 'pillar') T.causedPillar++; } } for (const p of pend) if (p[0] === e.id && w.time - p[1] < 150) p[2] = 1; }
      }
    }
    T.savedReal += pend.filter(p => !p[2]).length; T.sec.push(w.time / 60); if (first >= 0) T.first.push(first); if (map === 'wall') T.left.push(standing(w).length); if (t >= 9000) T.none++; items.forEach((k, i) => { T.win[k][1]++; if (w.winner === i) T.win[k][0]++; });
  }
  res[map] = T;
}
if (out) console.log(JSON.stringify(res)); else {
  const q = (a, k) => a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length * k)].toFixed(0) : '-', P = (a, b) => (a / (b || 1) * 100).toFixed(1) + '%';
  for (const [k, T] of Object.entries(res)) console.log(`${k} ${n} คน ${LV} ${T.G} ยก | ยาวกลาง ${q(T.sec, .5)} วิ (10% ${q(T.sec, .1)} 90% ${q(T.sec, .9)}) ค้าง ${T.none} NaN ${T.bad} | ตกฉาก ${P(T.ringout, T.outs)} ของคนตกรอบ | ชนะ ${F.map(i => i + ' ' + P(...T.win[i])).join(' ')}`);
  const T = res.wall, a = x => (x / T.G).toFixed(2); console.log(`ต่อยก: ทะลุ ${a(T.smash)} เด้ง ${a(T.bump)} ร้าว ${a(T.crack)} ตีพัง ${a(T.brk)} เสาล้ม ${a(T.fall)} (โดนคน ${a(T.fallHit)}) ร่วงตามพื้น ${a(T.sink)} เหลือตั้งจบยก ${a(T.left.reduce((x, y) => x + y, 0))} | ทะลุครั้งแรกกลางวินาที ${q(T.first, .5)} มีทะลุ ${P(T.first.length, T.G)} ของยก`);
  console.log(`กำแพงกันตก ${a(T.saved)}/ยก รอดจริง ${a(T.savedReal)} | ทะลุแล้วตกใน 2.5 วิ ${a(T.caused)} โดนเสาแล้วตก ${a(T.causedPillar)} | คอมโบที่มีกำแพง ยาวสุด ${T.combo} ${JSON.stringify(T.comboHits)} | ติดกำแพง ${P(T.stuck, T.live)} ของเวลา นานสุด ${(T.stuckMax / 60).toFixed(1)} วิ`);
}
