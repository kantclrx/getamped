// ยืนกดปุ่มเดียวซ้ำๆ แล้วชนะบอตปกติไหม (ต้องไม่เกิน 25%)   node tools/turret.mjs <ของ> [ปุ่ม,ปุ่ม] [คู่,คู่] [ตา]
// run+ปุ่ม = วิ่งเข้าหาแล้วกดปุ่มเดียวนั้นตลอด   ปุ่มอื่นยืนอยู่กับที่ แต่ระบบหันหน้าให้เอง
import { createWorld, step, nextRound, matchOver, NONE, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const HOW = { skill: { skill: true }, hold: { skill: true, skillHeld: true }, atk: { atk: true }, jatk: { jump: true, atk: true }, jskill: { jump: true, skill: true }, gatk: { guard: true, atk: true }, gskill: { guard: true, skill: true }, dash: { run: true, atk: true }, rskill: { run: true, skill: true } };
const it = process.argv[2] || 'cam', keys = (process.argv[3] && process.argv[3] !== 'all' ? process.argv[3] : process.argv[3] ? Object.keys(HOW).join() : 'skill,hold').split(','), foes = process.argv[4] ? process.argv[4].split(',') : ['glove', 'umb', 'amp', 'cam'], N = +process.argv[5] || 60; void ITEMS;
export function press(w, H) {
  const f = w.f[0], o = w.f[1], free = ['idle', 'walk'].includes(f.st), air = f.st === 'jump';
  if (H.jump) return { ...NONE, jump: free, atk: air && !!H.atk, skill: air && !!H.skill };
  if (H.run) { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, go = { ...NONE, x: dx / d, z: dz / d, run: true }; return f.st === 'run' && d < 4 ? { ...go, atk: !!H.atk, skill: !!H.skill } : go; }
  return { ...NONE, ...(free ? H : { skillHeld: !!H.skillHeld }) };
}
for (const key of keys) for (const foe of foes) { let a = 0; for (let s = 1; s <= N; s++) { const w = createWorld({ items: [it, foe], seed: s * 77 }), b = newBrain(); for (let t = 0; t < 30000; t++) { step(w, [press(w, HOW[key]), think(w, 1, b, 'mid')]); if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, [it, foe]); } } if (w.wins[0] > w.wins[1]) a++; } console.log(it, key, 'อย่างเดียว vs', foe, 'ปกติ: ชนะ', (a / N * 100).toFixed(0) + '%'); }
