// ของที่ค้างอยู่ในสนาม: ประตูมิติ พายุ เส้นตรา และเครื่องหมายบอกว่าใครคือเรา
import * as T from '../vendor/three.module.min.js';
import { INK, GROUND, shared } from './look.js'; import { isRound } from './maps.js'; import { span } from './ground.view.js';
import { PULSE, MOVES } from './sim.js';
import { BEAT } from './moves.js'; import { SKINS, skinOf, formBy } from './kits/forms.js'; import { LOOK } from './style.js';
export class Zones {
  constructor(scene, cam) {
    this.cam = cam;
    const add = (g, vs, fs, o = {}) => { const u = { uK: { value: 0 }, uC: { value: new T.Color() }, uA: { value: new T.Vector3() }, uB: { value: new T.Vector3() } }; const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { ...shared, ...u }, vertexShader: vs, fragmentShader: `precision highp float; uniform float uInk, uK; uniform vec3 uC; ${INK}${/\bground\(/.test(fs) ? GROUND : ''}${fs}`, transparent: true, depthWrite: false, side: T.DoubleSide, ...o })); m.frustumCulled = false; m.visible = false; m.renderOrder = 4; m.u = u; scene.add(m); (this.made ||= []).push(m); return m; };
    const PLAIN = 'varying vec2 vU; varying vec3 vW; void main(){ vU = uv; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }';
    this.near = []; this.scene = scene; this.add = add; this.PLAIN = PLAIN;
    this.gates = [0, 1].map(i => add(new T.PlaneGeometry(2.3, 2.9), PLAIN, `varying vec2 vU; void main(){
      vec2 p = vU * 2. - 1.; float a = atan(p.y, p.x), n = 13., q = (a / 6.28318 + .5) * n, k = hash(floor(q) + ${i}.), r = length(p), R = (.70 + .22 * k * (.6 + .4 * sin(uTime * 3. + k * 20.))) * uK;
      float e = fwidth(r) * 1.4, f = abs(fract(q) - .5) * 2.; R *= mix(1., .80, f); if (r > R) discard; if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(uInk > 0. ? 0. : 1.), 1.); return; }
      float d = R - r, w = noise(vec2(r * 7. - uTime * 2.4, a * 2. + r * 5.)); vec3 c = mix(vec3(.08, .02, .18), vec3(.42, .12, .80), smoothstep(.35, .8, w) * (1. - r * .5));
      vec2 s = p * 7. + vec2(uTime * .3, 0.); c = mix(c, vec3(1.), step(.90, hash2(floor(s))) * smoothstep(.4, .1, length(fract(s) - .5)));
      c = mix(c, vec3(.83, .65, 1.), smoothstep(.10 + e, .10, d)); c = mix(c, vec3(1.), smoothstep(.045 + e, .045, d)); gl_FragColor = vec4(c, 1.); }`));
    const cone = new T.CylinderGeometry(2.7, .55, 5.6, 48, 1, true); cone.translate(0, 2.8, 0);
    this.storm = [1, .72, .45].map((s, i) => add(cone, PLAIN, `varying vec2 vU; void main(){ if (uK < .01) discard;
      float y = vU.y, a = vU.x, t = uTime * ${(LOOK ? .5 + i * .2 : 1.5 + i * .5).toFixed(1)}; /* ลุคใหม่หมุนช้าลงสามเท่า กันมึนหัว */ float n = noise(vec2(a * 8. + 0., y * 15. - a * 9. - t * 7.)), st = fract(a * 2. + y * 1.7 - t), dry = noise(vec2(a * 60., y * 5. - t * 3.));
      float k = step(.46 + (1. - uK) * .6 + y * .12, n * .62 + dry * .30 + smoothstep(.5, 0., st) * .28); k *= step(hash(floor(a * 40.)) * .22, 1. - y); if (k < .5) discard;
      if (abs(uInk) > .5) { gl_FragColor = vec4(vec3(uInk > 0. ? 0. : 1.), 1.); return; }
      vec3 c = mix(vec3(.05, .50, .61), vec3(.31, .89, .82), step(.40, n)); c = mix(c, vec3(1.), step(.60, n + dry * .12)); gl_FragColor = vec4(c, .88); }`));
    this.storm.forEach((m, i) => { m.k = [1, .72, .45][i]; });
    this.disc = add(new T.PlaneGeometry(13, 13).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; varying vec3 vW; void main(){ if (abs(uInk) > .5 || ground(vW.xz) > 0.) discard; vec2 p = (vU * 2. - 1.) * 6.5; float r = length(p), a = atan(p.y, p.x) / 6.28318; if (r > 6.) discard;
      float q = fract(a * 5. + r * .35 + uTime * ${LOOK ? '.45' : '1.3'}), w = .34 * (1. - r / 6.) + .05, dry = noise(vec2(q * 20., r * 6. + a * 5.)); float k = step(q, w) * step(.30, dry); if (k < .5) discard; gl_FragColor = vec4(mix(vec3(.31, .89, .82), vec3(1.), step(q, w * .45)), .75 * uK); }`);
    // เส้นโยงตรา: เห็นชัดว่าใครกำลังถูกหมายหัว
    const strip = new T.PlaneGeometry(1, 1, 24, 1);
    this.tether = add(strip, `uniform vec3 uA, uB; varying vec2 vU; uniform float uTime, uK; float h(float n){ return fract(sin(n * 127.1) * 43758.5453); }
      void main(){ vU = uv; float x = uv.x; vec3 p = mix(uA, uB, x), d = normalize(uB - uA + 1e-4), s = normalize(cross(d, normalize(cameraPosition - p))); float i = floor(x * 24. + .5), e = min(1., min(x, 1. - x) * 8.); p += s * (h(i + floor(uTime * 14.)) - .5) * .26 * e; p += s * position.y * .11 * (.6 + .4 * e); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
      `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float y = abs(vU.y - .5) * 2.; if (uK < .25 && fract(uTime * 8.) < .4) discard; vec3 c = mix(vec3(.42, .12, .88), vec3(1.), step(y, .38)); gl_FragColor = vec4(c, step(fract(vU.x * 12. - uTime * 3.), .8)); }`, { depthTest: false });
    // ตราลอยเหนือหัว
    this.mark = add(new T.PlaneGeometry(.62, .62), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float d = abs(p.x) * 1.35 + abs(p.y), z = abs(p.x - (abs(fract(p.y * 3.) - .5) - .25) * .35); if (d > 1.) discard;
      vec3 c = mix(vec3(.42, .12, .88), vec3(.12, .07, .16), step(.86, d)); c = mix(c, vec3(1.), step(z, .12) * step(d, .74)); if ((p.y + 1.) * .5 > uK + .02) c = mix(c, vec3(.12, .07, .16), .65); gl_FragColor = vec4(c, 1.); }`, { depthTest: false }); this.mark.renderOrder = 8;
    // ลูกศรและวงใต้เท้าของผู้เล่น: สลับที่กันกี่รอบก็ไม่หลงตัว
    this.me = add(new T.PlaneGeometry(.42, .34), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float d = max(abs(p.x) * .86 - p.y * .5, p.y) - .5; if (d > .22) discard; gl_FragColor = vec4(d > .02 ? vec3(.11, .07, .15) : vec3(.95, .15, .25), 1.); }`, { depthTest: false }); this.me.renderOrder = 8;
    // วงเตือนก่อนพื้นกระแทก: หดเข้าหาขอบวงจริง พอชนกันคือจังหวะที่ต้องโดด
    const warn = () => { const m = add(new T.PlaneGeometry(2.8, 2.8).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = (vU * 2. - 1.) * 1.4; float r = length(p), a = atan(p.y, p.x), e = fwidth(r) * 1.5; float edge = smoothstep(.035 + e, .035, abs(r - .97)), R = mix(1.36, .97, uK), run = smoothstep(.028 + e, .028, abs(r - R)) * step(.25, uK), fill = step(r, .97) * step(.5, fract(r * 7. - uK * 1.)) * .16 * uK; float hot = step(.72, uK);
      vec3 c = mix(vec3(1., .24, .52), vec3(1., .95, .75), hot * step(.5, fract(a * 6.3662))); float k = max(max(edge * .85, run), fill); if (k < .02) discard; gl_FragColor = vec4(c, k); }`); m.renderOrder = 1; return m; }; this.warn = [warn(), warn(), warn()]; // ช่อง 2 = คอนเสิร์ต ที่เหลือเป็นลำโพงของแต่ละคน
    // กล้อง: แนวเล็งบนพื้น (เขียว = ยังหันตาม ขาว = ล็อกแล้ว)  วงเวลาของเงา  และแถบฟิล์มโยงเจ้าตัวกับเงา
    const aim = () => { const m = add(new T.PlaneGeometry(2.6, 7.2).rotateX(-Math.PI / 2).translate(0, 0, 3.6), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float a = (1. - vU.y) * 7.2, x = (vU.x - .5) * 2.6, h = .59 + .06 * a, e = fwidth(x) * 1.3; if (a < .6 || a > 6.9) discard;
      float lock = step(1., uK), side = smoothstep(.035 + e, .035, abs(abs(x) - h)) * max(lock, step(.35, fract(a * 1.6 - uTime * 3.))), cap = smoothstep(.05, .03, abs(a - 6.8)) * step(abs(x), h) * step(h * .55, abs(x)), sweep = step(abs(x), h) * smoothstep(.5, .0, abs(a - fract(uK) * 7.5)) * (1. - lock), fill = step(abs(x), h) * mix(.13, .42, lock) * step(.5, fract((x + a) * 5.));
      float k = max(max(side, cap), max(fill, sweep * .55)); if (k < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .72, .36), vec3(1., 1., .86), lock), k); }`); m.renderOrder = 1; return m; }; this.aim = [aim(), aim()];
    const spot = () => { const m = add(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; uniform vec3 uA; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), a = atan(p.x, p.y) / 6.28318 + .5, e = fwidth(r) * 1.5; float k = smoothstep(.10 + e, .10, abs(r - .80)) * step(.12, fract(a * 16.)), on = step(a, uK); vec3 c = mix(vec3(.04, .22, .14), mix(vec3(.62, .95, .22), vec3(1., .22, .18), uA.x), on); k = max(k, step(r, .7) * .28); if (k < .02) discard; gl_FragColor = vec4(c, k * .95); }`); m.renderOrder = 1; return m; }; this.spot = [spot(), spot()];
    const reel = () => { const m = add(strip, `uniform vec3 uA, uB; varying vec2 vU; varying float vL; void main(){ vU = uv; vec3 d = uB - uA; vL = length(d); vec3 s = normalize(vec3(-d.z, 0., d.x) + 1e-5); vec3 p = mix(uA, uB, uv.x) + s * position.y * .34; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`, `varying vec2 vU; varying float vL; void main(){ if (abs(uInk) > .5) discard; float y = abs(vU.y - .5) * 2., x = vU.x * vL * 3.2 - uTime * 2.2, h = step(abs(fract(x * 2.) - .5), .24) * step(.68, y) * step(y, .90), w = step(abs(fract(x) - .5), .41) * step(y, .52); vec3 c = mix(vec3(.03, .10, .07), vec3(1., 1., .9), h); c = mix(c, mix(vec3(.10, .72, .36), vec3(.78, 1., .30), step(.5, fract(floor(x) * .5))), w); if (uK < .25 && fract(uTime * 8.) < .4) discard; gl_FragColor = vec4(c, .92); }`); m.renderOrder = 1; return m; }; this.reel = [reel(), reel()];
    this.ring = add(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float r = length(vU * 2. - 1.); float k = smoothstep(.09, .05, abs(r - .78)); if (k < .02) discard; gl_FragColor = vec4(.95, .15, .25, k * .9 * (1. - uK)); }`); this.ring.renderOrder = 1;
    this.grow = n => { while (this.aim.length < n) { this.aim.push(aim()); this.spot.push(spot()); this.reel.push(reel()); this.warn.push(warn()); } }; // ตะลุมบอน: คนที่ 3-8
  }
  // ภาพของค้างในสนามของของรุ่นใหม่ แยกคนละชุดต่อผู้เล่น สร้างเมื่อใช้ครั้งแรก
  kit(i, id) { return (this.kits ||= {})[i + id] ||= SKINS[id].field?.({ T, i, scene: this.scene, cam: this.cam, shared, add: this.add, PLAIN: this.PLAIN }) || {}; }
  // หลายคน: ป้ายสถานะ วงแหวน และเชือกของคนอื่น โผล่เฉพาะตอนเกี่ยวกับเรา (เขากำลังตีเรา หรือของชิ้นนั้นอยู่ใกล้เรา) แล้วค้างไว้ครู่หนึ่ง จะได้ไม่กะพริบ
  // f = เจ้าของ   spots = จุดของชิ้นนั้น [[x, z], ...]   ไม่ส่ง = ป้ายสถานะ เห็นแต่ของตัวเอง
  mind(w, f, spots, r = 2.6) {
    if (!LOOK || w.f.length < 3 || !f.id) return true; const me = w.f[0]; if (me.out || !spots) return false; const T = w.tick, k = this.near[f.id] || 0;
    if (this.threat?.(w, f) >= 0 || spots.some(([x, z]) => Math.hypot(x - me.x, z - me.z) < r)) this.near[f.id] = T + 45; else if (k > T + 45) this.near[f.id] = 0; return this.near[f.id] > T;
  }
  update(w, seen, R, time) {
    const N = w.f.length; this.grow(N); for (let i = N; i < 8; i++) { if (this.aim[i]) this.aim[i].visible = this.spot[i].visible = this.reel[i].visible = false; for (const id in SKINS) this.kits?.[i + id]?.hide?.(); }
    w.f.forEach((f, i) => { const skin = skinOf(f.item, i); for (const id in SKINS) if (skin === id) this.kit(i, id).update?.(f, seen[i], { w, seen, R, time, i, calm: this.calm, mind: (spots, r) => this.mind(w, f, spots, r), tidy: LOOK && N > 2 }); else this.kits?.[i + id]?.hide?.(); });
    const q = this.cam.quaternion, g = w.gates, s = w.storm;
    const own = g && formBy(g.by)?.zones; this.gates.forEach((m, i) => { m.visible = !!g && !own; if (!m.visible) return; const p = i ? g.b : g.a, k = Math.min(1, g.t / 9) * Math.min(1, (g.len - g.t) / 14), o = 1 + .25 * Math.max(0, 1 - Math.abs(g.t - 8) / 6); m.u.uK.value = Math.max(0, k) * o; m.position.set(p[0], 1.25, p[1]); m.rotation.y = Math.atan2(this.cam.position.x - p[0], this.cam.position.z - p[1]); });
    const k = s ? Math.min(1, s.t / 22, (s.len - s.t) / 24) : 0;
    for (const m of this.storm) { m.visible = !!s; if (s) m.position.set(s.x, 0, s.z); m.u.uK.value = k; m.scale.set(m.k * (.4 + .6 * k), .3 + .7 * k, m.k * (.4 + .6 * k)); }
    this.disc.visible = !!s && (R > 6 || !isRound(w)); if (s) this.disc.position.set(s.x, .06, s.z); this.disc.u.uK.value = k;
    const marked = f => f.mark > 0 && !f.out && f.markBy >= 0 && !formBy(f.markBy)?.zones && (!LOOK || N < 3 || !f.id || !f.markBy), i = w.f.findIndex(marked), o = w.f[i]; this.tether.visible = this.mark.visible = !!o;
    if (o) { const a = seen[o.markBy], b = seen[i]; this.tether.u.uA.value.set(a.x, a.y + .95, a.z); this.tether.u.uB.value.set(b.x, b.y + .95, b.z); this.tether.u.uK.value = this.mark.u.uK.value = o.mark / 240; this.mark.position.set(b.x, b.y + 2.15, b.z); this.mark.quaternion.copy(q); }
    this.warn.forEach((m, j) => { const i = j === 2 ? 9 : j > 2 ? j - 1 : j, f = w.f[i], b = f?.box, c = w.beat, on = i < 9 ? b?.st === 'set' : !!c; m.visible = !!on; if (!on) return; if (i < 9) { m.position.set(b.x, .04 + i * .004, b.z); m.scale.setScalar(PULSE); m.u.uK.value = (b.t % BEAT) / BEAT; } else { m.position.set(0, .05, 0); m.scale.setScalar(span(w)); m.u.uK.value = (c.t % BEAT) / BEAT; } });
    for (let i = 0; i < N; i++) {
      const f = w.f[i], s = f.shade, M = MOVES[f.move], a = this.aim[i], b = this.spot[i], r = this.reel[i]; a.visible = f.st === 'atk' && !!M.flash && f.t < M.from; if (a.visible) { a.position.set(seen[i].x, .045 + i * .003, seen[i].z); a.rotation.y = f.face; a.u.uK.value = f.t >= M.from - 9 ? 1 : f.t / (M.from - 9) * .99; }
      b.visible = r.visible = !!s; if (!s) continue; r.visible = this.mind(w, f, [[s.x, s.z]]); const k = s.hot ? 1 - (w.photo?.t || 0) / 144 : 1 - s.t / s.len; b.position.set(s.x, .04 + i * .004, s.z); b.scale.setScalar(.85); b.u.uK.value = r.u.uK.value = k; b.u.uA.value.x = s.hot; r.u.uA.value.set(s.x, .055, s.z); r.u.uB.value.set(seen[i].x, .055, seen[i].z);
    }
    const m = seen[0], on = !w.f[0].out && w.f[0].st !== 'fall'; this.me.visible = on; if (w.phase === 'ready' || !(time >= this.t0)) this.t0 = time; const old = LOOK ? Math.min(1, Math.max(0, (time - this.t0 - 3) / .5)) : 0; this.ring.u.uK.value = old; this.ring.visible = on && w.f[0].st !== 'ledge' && old < 1; // สู้สองคน: วงใต้เท้าบอกว่าใครคือเราแค่สามวินาทีแรก หลังจากนั้นลูกศรบนหัวพอ
    this.me.position.set(m.x, m.y + (SKINS[skinOf(w.f[0].item, 0)]?.tall?.(w.f[0]) ?? 2.12) - .2 + (this.lift || 0) + (w.f[0].mark > 0 ? .55 : 0), m.z); this.me.quaternion.copy(q); this.ring.position.set(m.x, .035, m.z);
  }
}
