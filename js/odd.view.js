// ภาพของของเพี้ยน: สปริงม่วงหัวเขียวบนตัวของ (เห็นได้ก่อนโดน) ลมดูดเข้า คลื่นขากลับ และวงนับของว่าว   กติกาอยู่ใน odd.js
import * as T from '../vendor/three.module.min.js'; import { Build } from './rig.js'; import { ODDS, CYCLE } from './odd.js';
export const COIL = '#a96bff', KNOB = '#c9ff4a'; // คู่สีนี้ใช้กับของเพี้ยนเท่านั้น
class Helix extends T.Curve { getPoint(t, o = new T.Vector3()) { const a = t * 3 * 6.2832, r = .085 * (1 - t * .35); return o.set(Math.cos(a) * r, t * .30, Math.sin(a) * r); } }
const AT = { umb: [15, [0, 1.04, 0], [0, 0, 0], 1.25], amp: [15, [0, .36, -.24], [-Math.PI / 2, 0, 0], 1.5], kite: [15, [0, .30, 0], [0, 0, 0], 1.4] };
export function spring(b, bone, at, rot, k) {
  const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)), up = (x, y, z) => new T.Vector3(x, y, z).multiplyScalar(k).applyMatrix4(m).add(new T.Vector3(...at)).toArray();
  b.add(new T.TubeGeometry(new Helix(), 34, .024, 6), COIL, { bone, at, rot, scale: [k, k, k] }); b.add(new T.SphereGeometry(1, 12, 9), KNOB, { bone, at: up(.05, .35, 0), scale: [.075 * k, .075 * k, .075 * k] });
}
// ต่อสปริงเข้ากับรูปทรงของตัวละคร วาดพร้อมกันครั้งเดียว ไม่มีชิ้นเพิ่มในฉาก
export function marked(geo, item) {
  const p = AT[item]; if (!p) return geo; const b = new Build(); spring(b, ...p); const g = b.done(), n = geo.attributes.position.count, out = new T.BufferGeometry();
  for (const k in geo.attributes) { const a = geo.attributes[k], q = g.attributes[k], v = new Float32Array(a.array.length + (q ? q.array.length : g.attributes.position.count * a.itemSize)); v.set(a.array); if (q) v.set(q.array, a.array.length); out.setAttribute(k, new T.BufferAttribute(v, a.itemSize)); }
  out.setIndex([...geo.index.array, ...Array.from(g.index.array, i => i + n)]); return out;
}
/* ---------- หน้าเลือกของ ---------- */
// ปกติ | เพี้ยน ใต้แถวของ   เริ่มที่ปกติเสมอ ผู้เล่นเป็นคนเลือกเพี้ยนเอง   น้ำเสียงสั้น: กติกา ข้อเสีย วิธีใช้
export function oddSwitch(box, item, on, done) {
  const o = ODDS[item]; if (!o) return; const s = document.createElement('span'); s.className = 'seg forms odds'; s.setAttribute('role', 'radiogroup'); s.setAttribute('aria-label', 'เลือกแบบปกติหรือเพี้ยน');
  s.innerHTML = [['', 'ปกติ'], ['1', 'เพี้ยน']].map(([v, n]) => `<label><input type="radio" name="${box.id}-odd" value="${v}"${!!v === !!on[item] ? ' checked' : ''}><span>${n}</span></label>`).join('');
  s.onchange = e => { on[item] = !!e.target.value; done(); }; box.append(' ', s);
}
export const oddLine = item => { const o = ODDS[item]; return `<span><b class="oddn">${o.name}</b> ${o.say} <span class="oddb">แต่${o.bad}</span></span>`; };
/* ---------- ระหว่างสู้ ---------- */
const CK = new T.Color(KNOB), CC = new T.Color(COIL), CW = new T.Color('#ffffff'), told = {}, few = (k, n) => (told[k] = (told[k] || 0) + 1) <= n; // ป้ายสอนขึ้นไม่กี่ครั้งแล้วเงียบ
export const nth = o => Math.max(0, o.ct - (CYCLE - 90)) / 81; // วงของว่าวเริ่มหดตอนเหลือ 1.5 วินาที
export const EV = {
  echo(V, e) { V.fx.add({ k: 'ring', p: new T.Vector3(e.x, .9, e.z), mode: 'face', w: 1.3, h: 1.3, w1: .4, h1: .4, life: .22, ca: CK, cb: CC, z: 7 }); V.snd.ping(); if (!e.id && few('echo', 3)) V.tag({ x: e.x, y: 1.6, z: e.z }, 'ย้อนกลับมาแล้ว!', 0); },
  rally(V, e) { V.fx.add({ k: 'star', p: new T.Vector3(e.x, 1, e.z), w: .4, h: .4, w1: 1.1, h1: 1.1, life: .16, ca: CW, cb: CC, z: 9, pull: .3, fps: 30 }); V.snd.shot(false); V.shake(.2); V.acts[e.id].thump = 1; if (!e.id) V.buzz(20); if (few('rally' + e.id, 3)) V.tag({ x: e.x, y: 1.5, z: e.z }, 'ฟาดคืน!', e.id ? 0 : 1); },
  self(V, e) { V.fx.pulse(e.x, e.z, .9); V.snd.bass(.7); V.shake(.3); V.acts[e.id].flash = 1; V.tag({ x: e.x, y: 1.6, z: e.z }, 'โดนเสียงตัวเอง!', e.id ? 1 : 0); if (!e.id) V.buzz(40); },
  pass(V, e) { const o = V.w.f[e.to]; V.fx.add({ k: 'ring', p: new T.Vector3(o.x, .06, o.z), mode: 'ground', w: 2.6, h: 2.6, w1: 1.2, h1: 1.2, life: .22, ca: CK, cb: CC, z: 1 }); V.snd.mark(); if (few('pass' + (e.to ? 1 : 0), 2)) V.tag({ x: o.x, y: 1.9, z: o.z }, e.to ? 'เงาไปหาเขาแล้ว!' : 'เงามาหาเรา ตีคืน!', e.to ? 1 : 0); },
};
// คลื่นขากลับมีวงม่วงเขียวซ้อน จะได้ไม่สับสนกับขาไป
export function back(fx, s, r) { if (s.t % 5 === 1) fx.add({ k: 'ring', p: new T.Vector3(s.x, .95, s.z), v: new T.Vector3(s.dx * 6, 0, s.dz * 6), mode: 'face', w: r * 1.7, h: r * 1.7, w1: r * 1.3, h1: r * 1.3, life: .16, ca: CK, cb: CC, z: 7.5 }); }
export const CSS = '.oddn{color:#c9ff4a}.oddb{color:#d9b8ff}.it-odd{color:#7a22d8}';
