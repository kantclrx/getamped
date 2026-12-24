// รูปเอฟเฟกต์ของทุกชิ้นรวมอยู่ในโปรแกรมวาดตัวเดียว ถ้าซ้อนลึกเกิน เบราว์เซอร์ไม่ยอมแปล แล้วเอฟเฟกต์ทั้งเกมหาย
import test from 'node:test'; import assert from 'node:assert'; import { FS, halve } from '../js/fx.js';
// นับความซ้อนแบบเดียวกับตัวแปล: else if ซ้อนเพิ่มหนึ่งชั้น ไม่ใช่ชั้นเดิม
export const deep = s => { let top = 0; const st = [0]; for (const m of s.replace(/\/\/.*$/gm, '').matchAll(/\{|\}|\belse\s+if\b|\bif\b/g)) { if (m[0] === '{') st.push(st.at(-1) + 1); else if (m[0] === '}') { st.pop(); } else if (m[0] !== 'if') st[st.length - 1]++; top = Math.max(top, st.at(-1)); } return top; };
test('โปรแกรมวาดเอฟเฟกต์ไม่ซ้อนลึก', () => assert.ok(deep(FS) < 60, String(deep(FS))));
test('ของเพิ่มอีกหลายเท่าก็ยังไม่ลึก และทุกรูปอยู่ถูกช่อง', () => {
  const l = Array.from({ length: 400 }, (_, i) => [i + 14, `a = ${i + 14}.;`]), src = halve(l); assert.ok(deep(src) < 15, String(deep(src)));
  const run = new Function('k', `let a = 0; ${src} return a;`); for (const [k] of l) assert.equal(run(k), k);
});
test('ตัวนับเห็นโซ่ else if ยาว', () => assert.ok(deep(Array.from({ length: 118 }, (_, i) => `if (k < ${i}.) { a = 1.; }`).join(' else ')) > 100));
