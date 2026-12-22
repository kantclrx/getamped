// ตารางชนะของทุกคู่   node tools/matrix.mjs <mid|hard> [ตาต่อคู่] [ของ,ของ] [ส่วนที่/ทั้งหมด]
// ใส่ของ = เฉพาะคู่ที่มีของชิ้นนั้น   ใส่ a:b = คู่เดียว   เลขคือ % ที่ชิ้นแรกชนะ  200 ตาคลาดเคลื่อนราว ±7
import { createWorld, step, nextRound, matchOver, ITEMS } from '../js/sim.js'; import { think, newBrain } from '../js/bot.js';
const [,, lv = 'mid', n = 200, only = '', part = '0/1'] = process.argv, N = +n, [pi, pn] = part.split('/').map(Number), K = Object.keys(ITEMS), want = only ? only.split(',') : null;
export function winner(items, lv, seed) { const w = createWorld({ items, seed }), b = [newBrain(), newBrain()]; for (let t = 0; t < 30000; t++) { step(w, [think(w, 0, b[0], lv), think(w, 1, b[1], lv)]); if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); } } return w.wins[0] > w.wins[1]; }
let i = 0; for (let x = 0; x < K.length; x++) for (let y = x + 1; y < K.length; y++) {
  const a = K[x], b = K[y]; if (want && !want.some(q => q === a || q === b || q === `${a}:${b}` || q === `${b}:${a}`)) continue; if (i++ % pn !== pi) continue;
  let win = 0; for (let s = 1; s <= N; s++) { const sw = s % 2; if (winner(sw ? [a, b] : [b, a], lv, s * 991) === !!sw) win++; } const p = win / N * 100; console.log(lv, a, b, p.toFixed(0), p < 40 || p > 60 ? '<<' : '');
}
