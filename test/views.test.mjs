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
// จุดต่อที่เกมเรียกจากภาพสนามต้องเป็นฟังก์ชันในทุกสนาม   ชื่อเดียวกันแต่เก็บของอื่นไว้ (เช่น eye = ลูกตาแมว) ทำให้กล้องล้มเฉพาะสนามนั้น
const maps = new URL('../js/maps/', import.meta.url), HOOKS = ['lens', 'turn', 'raise', 'on', 'update', 'show', 'set'];
const flat = s => { let d = 0, o = ''; for (const c of s) { if ('{[('.includes(c)) d++; else if ('}])'.includes(c)) { if (--d < 0) break; } else if (!d) o += c; } return o; }; // เหลือเฉพาะชั้นนอก
export const shadow = s => { const own = s.split('Object.assign(this, {').slice(1).map(flat); return HOOKS.filter(h => new RegExp(`\\bthis\\.${h}\\s*=(?!=)`).test(s) || own.some(o => new RegExp(`(?:^|,)\\s*${h}:`).test(o))); };
test('ภาพสนามไม่เก็บของอื่นทับชื่อจุดต่อ', () => assert.deepEqual(readdirSync(maps).filter(f => f.endsWith('.view.js')).flatMap(f => shadow(readFileSync(new URL(f, maps), 'utf8')).map(h => `${f}: ${h}`)), []));
test('ตัวตรวจชื่อจุดต่อจับได้จริง', () => assert.deepEqual(shadow('    Object.assign(this, { V, lift: .45, lens: [1] });\n    Object.assign(this, { a: [{ on: 0 }], b: f(1) });'), ['lens']));
