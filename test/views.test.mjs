// ของทุกชิ้นใช้ตัวละครตัวเดียวกัน ถ้าสองชิ้นตั้งชื่อช่องเก็บของบนตัวละครซ้ำกัน เกมจะเปิดไม่ขึ้นเมื่อมีครบทั้งคู่ (เคยเกิดกับเข็มขัดกับโซ่)
import test from 'node:test'; import assert from 'node:assert'; import { readFileSync, readdirSync } from 'node:fs';
const dir = new URL('../js/kits/', import.meta.url), SHARED = new Set(['flash']); // ช่องกลางที่เกมเป็นเจ้าของ
export function clash(files) { const own = {}; for (const [f, s] of files) for (const m of s.matchAll(/\ba\.([A-Za-z_]\w*)\s*(?:\|\||\?\?)?=(?!=)/g)) if (!SHARED.has(m[1])) (own[m[1]] ||= new Set()).add(f); return Object.entries(own).filter(([, v]) => v.size > 1).map(([k, v]) => `a.${k}: ${[...v]}`); }
test('ชื่อช่องบนตัวละครไม่ซ้ำกันข้ามของ', () => assert.deepEqual(clash(readdirSync(dir).filter(f => f.endsWith('.view.js')).map(f => [f, readFileSync(new URL(f, dir), 'utf8')])), []));
test('ตัวตรวจจับชื่อซ้ำได้จริง', () => assert.equal(clash([['x', 'a.hq ||= 1'], ['y', '(a.hq ??= 2)']]).length, 1));
