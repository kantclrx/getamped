// คำอธิบายท่าให้คนเล่น และฉากสั้นๆ ที่เล่นท่านั้นให้ดูด้วยกติกาจริง   ไม่มีเรื่องภาพในไฟล์นี้ จึงทดสอบได้ใน node
// ข้อความอยู่คู่กับท่า: ของรุ่นใหม่อยู่ที่ guide ใน js/kits/<ชิ้น>.js   สี่ชิ้นแรกกับท่าพื้นฐานอยู่ที่ GUIDE ใน js/moves.js (วิธีเขียนอยู่ใน docs/kits.md)
import { createWorld, step, NONE, MOVES, ITEMS } from './sim.js'; import { SLOTS, GUIDE, slotsOf, isBase } from './moves.js'; import { KITS } from './kits/index.js'; import { PIP, brim } from './mana.js';
export const MAX = [56, 56]; // ยาวสุดกี่ตัวอักษรที่กินที่ (ทำอะไร, ใช้ตอนไหน) สระบนล่างกับวรรณยุกต์ไม่นับ
export const wide = t => [...t.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '')].length;
export const guideOf = item => KITS[item]?.guide || GUIDE[item], tipOf = (item, id, form) => form?.tips?.[id] || guideOf(item)?.tips[id] || GUIDE.base.tips[id];
export const rival = (item, s) => s?.vs || (item === 'glove' ? 'umb' : 'glove');
const slot = Object.fromEntries(SLOTS);

/* ---------- ฉากสาธิต ----------
   { gap: ยืนห่างกันกี่เมตร, me: 'ปุ่มของเรา', foe: 'ปุ่มของหุ่น', len: อย่างน้อยกี่ tick, vs: ของที่หุ่นใส่, at: [x เรา, x หุ่น], set(f, o, w) }
   ปุ่มเขียนเป็น 'tick คำสั่ง' หรือ 'tick-ถึง คำสั่ง' คั่นด้วยจุลภาค เช่น '0-24 run fwd, 22 atk'
   คำสั่ง: atk skill jump ult guard run fwd back left right   mash = รัวปุ่มตี   skill ที่มีช่วง = กดค้าง */
export const parse = t => (t || '').split(',').map(s => s.trim()).filter(Boolean).map(s => { const [r, ...words] = s.split(/\s+/), [a, b] = r.split('-').map(Number); return { a, b: b ?? a, words }; });
export function press(keys, t) {
  const q = { ...NONE };
  for (const { a, b, words } of keys) { if (t < a || t > b) continue; for (const k of words) if (k === 'fwd') q.x = 1; else if (k === 'back') q.x = -1; else if (k === 'left') q.z = -1; else if (k === 'right') q.z = 1; else if (k === 'run' || k === 'guard') q[k] = true; else if (k === 'mash') q.atk ||= (t - a) % 8 === 0; else { if (t === a) q[k] = true; if (k === 'skill') q.skillHeld = true; } }
  return q;
}
const meet = 16; // tick ที่ท่าของหุ่นมาถึงตัวเรา ในฉากสวน
const CAST = {
  atk: { gap: 1.1, me: '10-58 mash' }, skill: { gap: 1.6, me: '10 skill' }, hold: { gap: 2.2, me: '10-50 skill' }, dash: { gap: 3.6, me: '0-24 run fwd, 20 atk' }, rskill: { gap: 3.4, me: '0-24 run fwd, 20 skill' },
  jatk: { gap: 1.7, me: '8-22 fwd, 8 jump, 20 atk' }, jskill: { gap: 1.7, me: '8-22 fwd, 8 jump, 20 skill' }, ult: { gap: 2.4, me: '10 ult' },
  gatk: { gap: 1.15, me: '30 guard atk', foe: 'atk' }, gskill: { gap: 1.4, me: '30 guard skill', foe: 'skill' },
};
const shift = (keys, n) => keys.map(k => ({ ...k, a: k.a + n, b: k.b + n }));
// ฉากของแถวนี้: ค่าตั้งต้นของช่อง + ที่ของชิ้นนั้นเขียนไว้ + ทางเข้าของสภาพ (ถ้าต้องกดอะไรมาก่อน)
export function sceneOf(item, row) {
  const g = guideOf(item), F = row.form, own = row.show || F?.show?.[row.id] || g.show?.[row.id] || (row.base && GUIDE.base.show[row.id]), c = { ...CAST[row.slot], ...own }, vs = rival(item, c);
  let foe = parse(c.foe); if (c.foe === 'atk' || c.foe === 'skill') { const id = ITEMS[vs].slots[c.foe]; foe = [{ a: 30 + meet - 8 - MOVES[id].from, b: 0, words: [c.foe] }]; foe[0].b = foe[0].a; }
  const n = own?.raw ? 0 : F?.at || 0; // raw = ฉากนี้เขียนปุ่มมาครบเองแล้ว
  return { ...c, vs, set(f, o, w) { if (!own?.raw) F?.set?.(f, o, w); own?.set?.(f, o, w); }, gap: n && F.gap ? F.gap : c.gap, me: [...n ? parse(F.lead) : [], ...shift(parse(c.me), n)], foe: shift(foe, n), n };
}
export function stage(item, scene) {
  const w = createWorld({ items: [item, scene.vs], practice: true, seed: 11 }), [f, o] = w.f, at = scene.at || [-scene.gap / 2, scene.gap / 2];
  Object.assign(f, { x: at[0], y: 0, z: 0, face: Math.PI / 2, ult: 100 }); Object.assign(o, { x: at[1], y: 0, z: 0, face: -Math.PI / 2 }); if (w.mana) w.f.forEach(brim); scene.set?.(f, o, w);
  return w;
}
const REST = ['idle', 'walk', 'run'];
// เดินหนึ่ง tick ของฉาก คืนรายการเหตุการณ์   show.done เป็นจริงเมื่อทุกอย่างนิ่งแล้วครู่หนึ่ง
export class Show {
  constructor(item, row) { this.item = item; this.row = row; this.scene = sceneOf(item, row); this.again(); }
  again() { this.w = stage(this.item, this.scene); this.t = 0; this.calm = 0; this.q = NONE; const s = this.scene; this.last = Math.max(s.len || 0, ...[...s.me, ...s.foe].map(k => k.b)); return this.w; }
  get done() { return this.calm > 40 || this.t > 620; }
  tick() {
    const { w, scene: s } = this; this.q = press(s.me, this.t); const ev = step(w, [this.q, press(s.foe, this.t)]).slice(); this.t++;
    this.calm = this.t > this.last + 12 && w.f.every(f => REST.includes(f.st)) && !w.shots.length && !w.storm && !w.beat && !w.photo ? this.calm + 1 : 0; return ev;
  }
}

/* ---------- รายการท่า ----------
   คืนเป็นกลุ่ม: ท่าปกติ / ท่าที่เปลี่ยนไปตามสภาพ (แสดงเฉพาะที่ต่าง) / ท่าพื้นฐาน */
const memo = {};
export function formSlots(item, F) { // ปุ่มไหนเป็นท่าอะไรในสภาพนี้ ถามจากกติกาจริง
  const it = ITEMS[item].slots, w = stage(item, { gap: F.gap || 2, vs: rival(item), set: F.set }), keys = parse(F.lead); for (let t = 0; t < (F.at || 0); t++) step(w, [press(keys, t), NONE]);
  const s = { ...slotsOf(w.f[0]) }; if (s.skill !== it.skill) s.hold ??= MOVES[s.skill]?.hold; return { ...s, ...F.slots };
}
export function groups(item) {
  if (memo[item]) return memo[item]; const g = guideOf(item), it = ITEMS[item].slots, out = [];
  const rows = (s, F, pick) => { const r = []; for (const [k, n] of SLOTS) { const id = s[k]; if (!id || !pick(k, id)) continue; const old = r.find(x => x.id === id); if (old) { old.press += ' หรือ ' + n; continue; } r.push({ slot: k, press: n, id, form: F, base: !tipOwn(item, id, F) }); } return r; };
  const extra = (list, F) => (list || []).map(([press, id, show, sl]) => ({ press, id, show, slot: sl || 'skill', form: F, extra: 1 }));
  out.push({ name: 'ท่าปกติ', rows: [...rows(it, null, k => !isBase(item, k)), ...extra(g.more)] });
  for (const F of g.forms || []) { const s = formSlots(item, F); out.push({ name: F.name, how: F.how, rows: [...rows(s, F, (k, id) => id !== it[k] || F.tips?.[id]), ...extra(F.more, F)] }); }
  const base = rows(it, null, k => isBase(item, k)); if (base.length) out.push({ name: 'ท่าพื้นฐาน', how: 'หลายชิ้นใช้ท่าเหล่านี้เหมือนกัน', rows: base });
  for (const G of out) for (const r of G.rows) { r.name = MOVES[r.id].name; [r.what, r.when] = tipOf(item, r.id, r.form) || []; }
  return memo[item] = out;
}
// ท่านี้กินกี่ขีด: เล่นฉากของมันในกติกาจริงแล้วดูว่าขีดหายไปเท่าไร จึงตรงกับเกมเสมอ   กดค้าง = รวมที่จ่ายตอนแตะ   undefined = ไม่มีแรงท่า
export function priceOf(item, row) {
  if (row.cost !== undefined) return row.cost; const s = new Show(item, row); if (!s.w.mana) return undefined; let all = 0; const late = guideOf(item).late?.[row.id]; if (late !== undefined) return row.cost = late; // จ่ายกลางท่า ไม่ใช่ตอนกด
  while (!s.done) { const f = s.w.f[0], was = f.mp; if (f.st !== 'atk') all = 0; const ev = s.tick(), n = Math.max(0, Math.round((was - s.w.f[0].mp) / PIP * 4) / 4); all += n; if (ev.some(e => e.type === 'swing' && e.id === 0 && e.move === row.id)) return row.cost = row.slot === 'hold' ? all : n; }
  return row.cost = 0;
}
export const slotCost = (item, k) => { const r = groups(item).flatMap(g => g.rows).find(r => !r.form && r.id === ITEMS[item].slots[k]); return r && priceOf(item, r); };
const tipOwn = (item, id, F) => F?.tips?.[id] || guideOf(item).tips[id];
export const slotTip = (item, k) => tipOf(item, ITEMS[item].slots[k]); // ข้อความของช่องนั้นในสภาพปกติ ใช้ในไล่ลองท่า
export const slotName = k => slot[k];
