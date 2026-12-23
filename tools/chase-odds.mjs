// โจรตามทวง: คนที่เพิ่งถือของครั้งแรกชนะกี่ตา (แบบจำลอง ไม่ใช่คนจริง)   node tools/chase-odds.mjs [ตา] [ของ,ของ] [เลขสุ่ม]
// มือใหม่สามแบบ เห็นช้า 15-18 tick (0.25-0.3 วินาที) กดราว 4 ครั้งต่อวินาทีไม่สม่ำเสมอ เดินไม่ตรงเป๊ะ   mash = เข้าไปรัว  try = ลองทุกปุ่มมั่วๆ รวมกดค้าง  shy = อยู่ห่าง เข้าเมื่อกล้า
import { createWorld, step, NONE, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js'; import { beginner } from './masher.mjs';
export const KINDS = ['mash', 'try', 'shy'];
export function novice(kind, seed) {
  let s = seed * 7919 % 2147483647 || 1; const R = () => (s = s * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) R();
  const see = 15 + Math.floor(R() * 4), log = []; let next = 0, hold = 0, guard = 0, then = null, off = 0, turn = 0, run = false, side = 1;
  return w => { const f = w.f[0], o = w.f[1], q = { ...NONE }; log.push([o.x, o.z, o.st === 'atk']); if (log.length > see + 1) log.shift(); const [ox, oz, hot] = log[0], dx = ox - f.x, dz = oz - f.z, d = Math.hypot(dx, dz) || 1, r = Math.hypot(f.x, f.z);
    if (f.st === 'ledge') { q.jump = R() < .1; return q; }
    if (w.tick >= turn) { turn = w.tick + 25 + R() * 40; off = (R() - .5) * .8; run = R() < (kind === 'try' ? .35 : .15); side = R() < .5 ? 1 : -1; }
    const want = kind === 'shy' ? (w.tick % 420 < 200 ? 1 : 3.4) : 1, a = Math.atan2(dx, dz) + off, go = d > want + .4 ? 1 : d < want - 1 ? -1 : 0;
    if (r > w.R - 1.1 && d > 1.2) { q.x = -f.x / r; q.z = -f.z / r; } else if (go) { q.x = Math.sin(a) * go; q.z = Math.cos(a) * go; q.run = run && d > 2; } else if (kind === 'shy') { q.x = Math.cos(a) * side * .7; q.z = -Math.sin(a) * side * .7; }
    if (hold > 0) { hold--; q.skillHeld = true; } if (guard > 0) { guard--; q.guard = true; } if (then && w.tick >= then[0]) { q[then[1]] = true; if (then[1] === 'skill') q.skillHeld = true; then = null; }
    if (w.tick < next || hold > 0 || guard > 0) return q; if (f.ult >= 100 && R() < .3) { q.ult = true; next = w.tick + 30; return q; }
    if (d > (kind === 'mash' ? 3.2 : 6)) return q; next = w.tick + 8 + Math.floor(R() * 14); const x = R(), press = b => { q[b] = true; if (b === 'skill') { q.skillHeld = true; hold = 2 + Math.floor(R() * 5); } };
    if (kind === 'mash') press(x < .65 ? 'atk' : x < .92 ? 'skill' : 'jump');
    else if (kind === 'shy') { if (hot && d < 2.6 && x < .35) { guard = 14 + Math.floor(R() * 14); if (R() < .4) then = [w.tick + 6, R() < .5 ? 'atk' : 'skill']; } else if (d > 2.4) { if (x < .6) { press('skill'); if (R() < .4) hold = 18 + Math.floor(R() * 40); } next += 8; } else press(x < .75 ? 'atk' : 'skill'); }
    else if (x < .34) { if (d < 3.4) press('atk'); } else if (x < .56) press('skill'); else if (x < .74) { press('skill'); hold = 18 + Math.floor(R() * 40); } else if (x < .9) { press('jump'); then = [w.tick + 8 + Math.floor(R() * 8), R() < .5 ? 'atk' : 'skill']; } else { guard = 10 + Math.floor(R() * 16); if (R() < .6) then = [w.tick + 5, R() < .5 ? 'atk' : 'skill']; }
    return q; };
}
// คนตั้งใจไม่สู้: run = วิ่งวนหนีอย่างเดียว ไม่กดตีเลย   turtle = ยืนใกล้ กันตอนเขาง้าง สวนนานๆ ที ถอยบ้าง (ต้องไม่โดนลงโทษ)
export function dodger(kind, seed) {
  let s = seed * 7919 % 2147483647 || 1; const R = () => (s = s * 48271 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) R(); const log = []; let side = R() < .5 ? 1 : -1, guard = 0, was = false;
  return w => { const f = w.f[0], o = w.f[1], q = { ...NONE }; log.push([o.x, o.z, o.st === 'atk']); if (log.length > 16) log.shift(); const [ox, oz, hot] = log[0], dx = f.x - ox, dz = f.z - oz, d = Math.hypot(dx, dz) || 1, r = Math.hypot(f.x, f.z) || 1; if (f.st === 'ledge') { q.jump = R() < .15; return q; }
    if (kind === 'turtle') { if (hot && !was && d < 3 && R() < .8) guard = 24; was = hot; if (guard-- > 0) { q.guard = true; if (guard === 2 && R() < .25) q.atk = true; return q; } const go = d > 2.2 ? -1 : d < 1.3 && r < w.R - 1.5 ? .6 : 0; q.x = dx / d * go; q.z = dz / d * go; return q; }
    if (R() < .004) side = -side; const e = Math.max(0, Math.min(1, (r - w.R + 3) / 2)), x = dx / d * (1 - e) + (-f.z / r * side) * (.3 + e) - f.x / r * e * .55, z = dz / d * (1 - e) + (f.x / r * side) * (.3 + e) - f.z / r * e * .55, l = Math.hypot(x, z) || 1; q.x = x / l; q.z = z / l; q.run = true; if (hot && d < 2.6 && R() < .1) q.jump = true; return q; };
}
if (process.argv[1].endsWith('chase-odds.mjs')) {
  const { SPEC, fresh, plan, room, cap, patience, HEAD } = await import('../js/chase.js'), { KITS } = await import('../js/kits/index.js'); const [,, n = 100, items = '', sd = 77] = process.argv, ALL = Object.keys(ITEMS), pc = (a, b) => Math.round(a / b * 100) + '%';
  // node tools/chase-odds.mjs 60 run   ชนะเพราะหมดเวลากี่ % แบบเดิม (รอดครบก็พอ) เทียบกับแบบที่เวลาหยุดตอนหนี
  if (items.startsWith('run')) { for (const kind of ['run', 'turtle', ...KINDS]) for (const now of [0, 1]) { const T = [0].map(() => [0, 0, 0, 0, 0]); for (const it of Object.keys(KITS)) { const s = fresh(+sd); for (let i = 0; i < +n; i++) { const live = { item: it, plan: plan(s, it, ALL, KITS) }; for (const at of [0]) { const q = room(live, KITS), w = createWorld({ items: [it, q.foe], law: q.laws, seed: i * 613 + 7 + at * 31 }), p = (KINDS.includes(kind) ? novice : dodger)(kind, i + 1 + at * 5e4), b = newBrain(), wait = patience(q.cap); w.f[1].hp = q.hp; w.f[0].ult = q.ult; w.time = HEAD; let held = 0; while (w.phase !== 'over') { const ev = step(w, [p(w), think(w, 1, b, q.level)]); if ((now ? wait.tick(w, ev) : cap(w, q.cap)).length) held = 1; } const t = T[at]; t[0]++; t[1] += held; t[2] += w.winner === 0; t[3] += wait.held > 0; t[4] = Math.max(t[4], (w.time - HEAD) / 60); } } }
    console.log(kind.padEnd(6), now ? 'ใหม่' : 'เดิม', T.map((t, i) => `ยก ${i + 1}: หมดเวลา ${pc(t[1], t[0])} ชนะรวม ${pc(t[2], t[0])} โดนหยุดเวลา ${pc(t[3], t[0])} นานสุด ${t[4].toFixed(0)} วิ`).join(' | '), 'จากยกละ', T[0][0]); } process.exit(); }
  for (const it of items ? items.split(',') : [...new Set([...Object.keys(KITS), ...Object.keys(SPEC)])]) { const s = fresh(+sd), T = [0].map(() => ({ n: 0, win: 0, held: 0, sec: 0, k: {}, worst: {}, plain: 0 }));
    for (let i = 0; i < +n; i++) { const live = { item: it, plan: plan(s, it, ALL, KITS) }; let ok = 0; for (const at of [0]) for (const old of [0, 1]) { const q = room(live, KITS), kind = KINDS[i % 3], w = createWorld({ items: [it, q.foe], law: q.laws, seed: i * 613 + 7 + at * 31 + sd * 99991 }), p = old ? beginner('most', i + 1) : novice(kind, i + 1 + at * 5e4 + sd * 7001), b = newBrain(), wait = patience(q.cap); w.f[1].hp = q.hp; w.f[0].ult = q.ult; w.time = HEAD; let held = 0; while (w.phase !== 'over') { const ev = step(w, [p(w), think(w, 1, b, q.level)]); if (wait.tick(w, ev).length) held = 1; }
      const t = T[at], win = w.winner === 0 ? 1 : 0; if (old) { t.plain += win; continue; } ok += win; t.n++; t.win += win; t.held += held; t.sec += (w.time - HEAD) / 60; for (const k of [kind, q.foe, q.laws[0]]) { (t.k[k] ||= [0, 0])[0] += win; t.k[k][1]++; } } }
    T.forEach((t, i) => console.log(it.padEnd(5), 'ยก', i + 1, 'ชนะ', pc(t.win, t.n), `(รอดครบเวลา ${pc(t.held, t.n)})`, 'ยาว', (t.sec / t.n).toFixed(0), 'วิ |', Object.entries(t.k).map(([k, [a, b]]) => k + ' ' + Math.round(a / b * 100)).join(' '), '| masher', pc(t.plain, t.n))); }
}
