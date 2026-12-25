// ของทุกชิ้นใช้ตัวละครตัวเดียวกัน ถ้าสองชิ้นตั้งชื่อช่องเก็บของบนตัวละครซ้ำกัน เกมจะเปิดไม่ขึ้นเมื่อมีครบทั้งคู่ (เคยเกิดกับเข็มขัดกับโซ่)
import test from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../js/kits/', import.meta.url), SHARED = new Set(['flash']); // ช่องกลางที่เกมเป็นเจ้าของ
export function clash(files) { const own = {}; for (const [f, s] of files) for (const m of s.matchAll(/\ba\.([A-Za-z_]\w*)\s*(?:\|\||\?\?)?=(?!=)/g)) if (!SHARED.has(m[1])) (own[m[1]] ||= new Set()).add(f); return Object.entries(own).filter(([, v]) => v.size > 1).map(([k, v]) => `a.${k}: ${[...v]}`); }
test('ชื่อช่องบนตัวละครไม่ซ้ำกันข้ามของ', () => assert.deepEqual(clash(readdirSync(dir).filter(f => f.endsWith('.view.js')).map(f => [f, readFileSync(new URL(f, dir), 'utf8')])), []));
test('ตัวตรวจจับชื่อซ้ำได้จริง', () => assert.equal(clash([['x', 'a.hq ||= 1'], ['y', '(a.hq ??= 2)']]).length, 1));
// ช่องต่อคนที่มีแค่สี่ช่อง ทำให้เกมล้มทันทีที่คนที่ห้าหยิบของชิ้นนั้น
export const four = s => [...s.matchAll(/\[0, 1, 2, 3\]\.map\(|= \[(null|0|\[\]|\{\}), \1, \1, \1\]|\(\{ length: 4 \}, \(\) => (?:\[\]|\(\{)|\bArray\(4\)/g)].map(m => m[0]);
test('ภาพของทุกชิ้นมีช่องพอสำหรับแปดคน', () => assert.deepEqual(readdirSync(dir).filter(f => f.endsWith('.view.js')).flatMap(f => four(readFileSync(new URL(f, dir), 'utf8')).map(m => `${f}: ${m}`)), []));
test('ตัวตรวจจับช่องสี่คนได้จริง', () => assert.equal(four('const hist = [[], [], [], []]; pins = [0, 1, 2, 3].map(() => 1); A = [null, null, null, null], B = [0, 0, 0, 0]').length, 4));
test('ตลาดดาดฟ้า: ร้านกับป้ายอยู่นอกพื้นที่เดินทั้งหมด ไม่มีอะไรบังฝั่งกล้อง', async () => {
  const { stalls, GAP, HALF } = await import('../js/maps/wide.view.js'), { ground } = await import('../js/maps.js'), { createWorld } = await import('../js/sim.js'), [b] = ground(createWorld({ items: ['glove', 'umb'], seed: 1, map: 'wide' })), P = stalls().attributes.position; assert.deepEqual(HALF, [b.w, b.h]);
  let bad = 0; for (let i = 0; i < P.count; i++) if (P.getZ(i) > 4.01 || Math.abs(P.getX(i)) < HALF[0] + GAP && Math.abs(P.getZ(i)) < HALF[1] + GAP) bad++; assert.equal(bad, 0);
});
