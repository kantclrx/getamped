// ของที่ทิ้งค้างไว้กลางอากาศ: ร่างลวงของนวม (ตัวเป่าลมที่หน้าเหมือนเราเป๊ะ) และภาพเซลฟี่ของกล้อง
// ทุกอย่างอ่านจากสถานะ f.fake กับ f.snap ภาพจึงถูกเสมอแม้เน็ตทำให้ต้องย้อนเดิน
import * as T from '../vendor/three.module.min.js';
import { eyes } from './maps.js'; import { Actor } from './rig.js'; import { FRAME, MOVES } from './sim.js'; import { covers } from './crew.js'; import { formBy } from './kits/forms.js';
const M4 = T.Matrix4, V = T.Vector3, at = new V(), S = new M4(), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const BOARD = `varying vec2 vU; uniform vec3 uA; void main(){
  vec2 p = (vU - .5) * vec2(1.62, 2.08), w = p - vec2(0., .13); float o = max(abs(p.x) - .77, abs(p.y) - 1.0), in_ = max(abs(w.x) - .65, abs(w.y) - .74), e = fwidth(p.x) * 1.2; if (o > .04) discard;
  float clip = max(abs(p.x) - .10, abs(p.y - .97) - .07);
  if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(in_ < 0. ? (uInk > 0. ? 0. : 1.) : (uInk > 0. ? 1. : 0.)), 1.); return; }
  vec2 g = mat2(.8, .6, -.6, .8) * p * 13.; float dots = step(length(fract(g) - .5), .20 + .24 * (1. - vU.y)), rays = step(.5, fract(atan(w.y + .75, w.x) * 3.2 + uTime * .12));
  vec3 im = mix(mix(vec3(.04, .30, .20), vec3(.07, .52, .30), rays), vec3(.45, .92, .36), dots * .8);
  float old = smoothstep(.34, .0, uK), burn = step(.5 + .5 * noise(p * 4.), old * 1.15); im = mix(im, vec3(1., 1., .90), burn);           // ใกล้หมดเวลา ภาพซีดขาวไป
  float hot = uA.x, sweep = step(abs(fract(w.y * .9 - uTime * 4.) - .5), .12) * hot; im = mix(im, vec3(1., 1., .9), max(sweep, hot * .35));
  vec3 rim = mix(vec3(1., 1., .96), vec3(.78, 1., .30), hot * step(.5, fract(uTime * 14.))); if (uK < .22 && fract(uTime * 7.) < .4) rim = vec3(.72, .86, .74);
  vec3 c = mix(rim, im, smoothstep(e, -e, in_)); c = mix(c, vec3(.06, .16, .11), smoothstep(e, -e, abs(in_) - .016)); c = mix(c, vec3(.06, .10, .09), smoothstep(-e, e, o)); c = mix(c, vec3(.95, .22, .28), smoothstep(e, -e, clip)); c = mix(c, vec3(.06, .10, .09), smoothstep(e, -e, abs(clip) - .014));
  gl_FragColor = vec4(c, in_ < -.02 && clip > .02 ? mix(.74, .95, max(hot, burn)) : 1.); gl_FragColor.a *= uA.y; }`;
const RING = `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), a = atan(p.x, p.y) / 6.28318 + .5, e = fwidth(r) * 1.5, hot = uA.x;
  float k = smoothstep(.055 + e, .055, abs(r - .93)) * max(hot, step(.4, fract(a * 14. + uTime * .25))); k = max(k, step(r, .9) * mix(.10, .5 * step(.4, fract(r * 6. - uTime * 3.)) + .12, hot)); if (k < .02) discard; gl_FragColor = vec4(mix(vec3(.05, .50, .26), vec3(1., 1., .80), hot), k * .9); }`;
export class Hung {
  constructor(scene, zones, geo) { Object.assign(this, { scene, zones, geo, s: [] }); this.grow(2); }
  grow(n) {
    while (this.s.length < n) { const z = this.zones, m = f => z.add(new T.PlaneGeometry(1.62, 2.08), z.PLAIN, f), ring = z.add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), z.PLAIN, RING); ring.renderOrder = 1; this.s.push({ doll: new Actor(this.scene, this.geo), board: m(BOARD), ring, puff: null, n: 0 }); }
    for (let i = n; i < this.s.length; i++) this.hide(this.s[i]);
  }
  hide(q) { q.doll.show(false, false); q.board.visible = q.ring.visible = false; q.puff = null; }
  wear(i, g, item, skin, s) { this.s[i].doll.wear(g, item, skin, s); this.s[i].puff = null; }
  pop(i, e) { this.s[i].puff = { t: 0, x: e.x, y: Math.max(0, e.y), z: e.z, a: Math.random() * 6.28, d: Math.random() < .5 ? -1 : 1 }; }
  // บิดทั้งตัวรอบจุดเดียว
  bend(doll, x, y, z, m) { S.makeTranslation(x, y, z).multiply(m).multiply(new M4().makeTranslation(-x, -y, -z)); for (const b of doll.m) b.premultiply(S); }
  update(w, time, dt, yaw, cam, seen) {
    w.f.forEach((f, i) => {
      const q = this.s[i], d = q.doll, k = f.fake, p = f.snap; q.board.visible = q.ring.visible = false; d.u.uGlow.value.setRGB(0, 0, 0); d.u.uGhost.value = 0;
      const who = (st, t, serial) => ({ id: f.id, item: f.item, st, t, serial, move: st === 'atk' ? 'cj' : '', gait: 0, react: 'launch', stun: 0, landed: false, box: null, k: null, film: 1 });
      if (k) {
        q.puff = null; const left = k.len - k.t, sag = clamp(1 - left / 36, 0, 1), born = clamp(k.t / 7, 0, 1), b = Math.sin(time * 7) * .5 + .5;
        d.update(who(['jump', 'idle', 'fall'][k.pose], k.pose === 0 ? 9 : k.t, k.pose + 1), at.set(k.x, k.y, k.z), k.face, k.pose === 0 ? 9 : k.t, time, dt);
        // ตัวเป่าลม: พองกว่าตัวจริงนิดเดียว หายใจผิดจังหวะ ใกล้หมดเวลาลมรั่วจนตัวเหี่ยว
        const fat = (1.06 + .05 * b) * (1 + (1 - born) * .35) * (1 - sag * .22), tall = (1 - .02 * b) * (.55 + .45 * born) * (1 - sag * .42), sway = Math.sin(time * 2.6) * (k.used ? .03 : .07) + sag * .35 * Math.sin(time * 15);
        const form = formBy(i)?.doll?.(d, k, { M4, time, sag, born, b }); if (!form) d.u.uGlow.value.set('#8a3cff').multiplyScalar(.55 + .35 * b); this.bend(d, k.x, k.y, k.z, form || new M4().makeRotationZ(sway).multiply(new M4().makeScale(fat, tall, fat))); d.show(true, eyes.rad(w, k.x, k.z) < w.R + .3 && k.y > -.1);
      } else if (p) {
        const back = f.st === 'atk' && f.move === 'cb' ? clamp(f.t / MOVES.cb.from, .2, 1) : 0, sx = Math.sin(yaw), sz = Math.cos(yaw), pop = 1 + .5 * Math.max(0, 1 - p.t / 7), tilt = Math.sin(time * 1.7 + i) * .05 + (back ? Math.sin(time * 40) * .035 : 0), k_ = (1 - p.t / p.len);
        q.puff = null; d.update(who('atk', MOVES.cj.from, 9), at.set(p.x, p.y, p.z), yaw + .30, MOVES.cj.from, time, dt); const fit = pop * .60;
        const flat = new M4().makeTranslation(sx * .16, .14 * pop, sz * .16).multiply(new M4().makeRotationY(yaw)).multiply(new M4().makeRotationZ(tilt)).multiply(new M4().makeScale(fit, fit, .03)).multiply(new M4().makeRotationY(-yaw)); this.bend(d, p.x, p.y, p.z, flat); d.u.uGhost.value = 2; d.u.uFade.value = clamp(k_ / .18, .1, 1); d.show(true, false);
        q.board.visible = true; q.board.position.set(p.x, p.y + .86 * pop, p.z); q.board.rotation.set(0, yaw, tilt, 'YXZ'); q.board.scale.setScalar(pop * .84); q.board.u.uK.value = k_; const hide = covers(cam, w, seen, { x: p.x, y: p.y + .9, z: p.z }, .8); q.board.u.uA.value.set(back ? 1 : 0, 1 - .6 * hide, 0); // ตะลุมบอน: บังใครอยู่ก็จางลง
        d.u.uFade.value *= 1 - .6 * hide;
        q.ring.visible = eyes.rad(w, p.x, p.z) < w.R + .4; q.ring.position.set(p.x, .043 + i * .003, p.z); q.ring.scale.setScalar(FRAME * (back ? 1.12 - .12 * back : 1)); q.ring.u.uA.value.x = back ? 1 : 0;
      } else if (q.puff) { // ลมรั่ว: ตัวเปล่าๆ ปลิวควงไปทั่ว
        const u = q.puff; u.t += dt; const n = u.t / .8; if (n >= 1) { q.puff = null; d.show(false, false); return; }
        const r = 1.9 * n, a = u.a + u.d * n * 11, x = u.x + Math.sin(a) * r, y = u.y + .3 + .9 * n + Math.sin(n * 23) * .25, z = u.z + Math.cos(a) * r * .6, s = .95 * (1 - n) ** .7 + .08;
        d.update(who('fall', u.t * 60, 5), at.set(x, y, z), a, u.t * 60, time, dt); this.bend(d, x, y + .8, z, new M4().makeRotationZ(u.d * n * 17).multiply(new M4().makeScale(s * (.75 + .3 * Math.sin(n * 60)), s, s * .5))); d.u.uGlow.value.set('#8a3cff').multiplyScalar(.8); d.show(true, false);
      } else d.show(false, false);
    });
  }
}
