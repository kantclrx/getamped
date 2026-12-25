// ตารางชนะของทุกคู่   node tools/matrix.mjs <mid|hard> [ตาต่อคู่] [ของ,ของ] [ส่วนที่/ทั้งหมด]
// ใส่ของ = เฉพาะคู่ที่มีของชิ้นนั้น   ใส่ a:b = คู่เดียว   เลขคือ % ที่ชิ้นแรกชนะ  200 ตาคลาดเคลื่อนราว ±7
// เปิดของตกเหมือนเกมจริง   DROPS=off = แบบโหมดล่า   MAP=wide = ตลาด   ท้ายสุดคือเฉลี่ยของแต่ละชิ้น (เฉพาะคู่ที่วัดรอบนี้)
import { step, nextRound, matchOver, ITEMS } from '../js/sim.js'; import { arena, WHERE } from './world.mjs'; import { think, newBrain } from '../js/bot.js';
const [,, lv = 'mid', n = 200, only = '', part = '0/1'] = process.argv, N = +n, [pi, pn] = part.split('/').map(Number), K = Object.keys(ITEMS), want = only ? only.split(',') : null;
export function winner(items, lv, seed) { const w = arena({ items, seed }), b = [newBrain(), newBrain()]; for (let t = 0; t < 30000; t++) { step(w, [think(w, 0, b[0], lv), think(w, 1, b[1], lv)]); if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); } } return w.wins[0] > w.wins[1]; }
const sum = {}, add = (k, p) => { const o = sum[k] ||= [0, 0]; o[0] += p; o[1]++; }; console.log(lv, WHERE, `คู่ละ ${N} ตา`);
let i = 0; for (let x = 0; x < K.length; x++) for (let y = x + 1; y < K.length; y++) {
  const a = K[x], b = K[y]; if (want && !want.some(q => q === a || q === b || q === `${a}:${b}` || q === `${b}:${a}`)) continue; if (i++ % pn !== pi) continue;
  let win = 0; for (let s = 1; s <= N; s++) { const sw = s % 2; if (winner(sw ? [a, b] : [b, a], lv, s * 991) === !!sw) win++; } const p = win / N * 100; console.log(lv, a, b, p.toFixed(0), p < 40 || p > 60 ? '<<' : ''); add(a, p); add(b, 100 - p);
}
console.log('เฉลี่ย', Object.entries(sum).sort((p, q) => q[1][0] / q[1][1] - p[1][0] / p[1][1]).map(([k, v]) => `${k} ${(v[0] / v[1]).toFixed(0)}`).join('  '));
