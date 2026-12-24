// ภาพของฉากลองสนามสูง (กล่องล้วน ยังไม่ใช่งานศิลป์จริง): สีบอกความสูง   แถบสว่างที่ขอบบน = ตรงนี้คือขอบ   เงากลมใต้เท้า = จะลงตรงไหนที่ความสูงไหน
// ภาพทั้งเกมคิดจากพื้นใต้เท้า (y = 0 คือพื้น) ไฟล์นี้ยกทุกอย่างขึ้นตามความสูงจริงครั้งเดียวตอนท้าย: raise()   กล้องของฉากนี้เลื่อนซ้ายขวาอย่างเดียว: eye()
import * as T from '../../vendor/three.module.min.js'; import { Build } from '../rig.js'; import { INK, SHADE, LIGHT, shared } from '../look.js'; import { BLOCKS, HALF, MID, WING, DROP, WARNS, high, standing, half, LAST } from './tall.js'; import { canChase } from '../height.js'; import { MOVES } from '../sim.js'; import { Market, build } from './market.view.js';
const RIM = '#fff3d6', C = Object.fromEntries(Object.entries({ white: '#fffdf2', aqua: '#4fe3d2', gold: '#ffc526', orange: '#ff7a1f' }).map(([k, v]) => [k, new T.Color(v)]));
// กล้อง: มองสูงแค่ไหน ลึกตรงไหน ถอยเท่าไร (ปกติ / ภาพนิ่ง) ก้มเท่าไร   ค่าเดียวทั้งยก มีแต่ x ที่เปลี่ยน
const EYE = { y: 2.75, z: -2, dist: [16.2, 19.5], tilt: .36 }, TAN = Math.tan(20 * Math.PI / 180), SHOWN = 2.6;
const HINT = { jump2: 'โดดซ้ำกลางอากาศได้ ดันก้านด้วย = พุ่ง', kick: 'แตะกำแพงแล้วโดดอีกที = ถีบขึ้นไป', leap: 'เขาลอยแล้ว กดโดด = พุ่งตามไปตีซ้ำ!' };
export class View {
  constructor(V) {
    Object.assign(this, { V, lift: 0, back: 0, told: {}, hint: 0, say: document.getElementById('map-say') }); this.parts = [-1, 0, 1].map(p => this.solid(V.scene, BLOCKS.filter(o => o.part === p), p)); this.slabs = [-1, 1].map(p => this.solid(V.scene, null, p));
    this.spots = Array.from({ length: 4 }, () => { const m = V.zones.add(new T.CircleGeometry(.62, 28).rotateX(-Math.PI / 2), V.zones.PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; float r = length(vU * 2. - 1.); gl_FragColor = vec4(.10, .06, .18, (r > .82 ? .8 : .42) * uK); }`); m.renderOrder = 1; m.free = 1; return m; });
    // รอยต่อเงียบๆ ตรงที่ปีกจะหลุด   ลายเตือนขึ้นแค่ห้าวินาทีก่อนร่วง
    this.seams = [-1, 1].map(s => { const w = HALF[0] - WING, m = V.zones.add(new T.PlaneGeometry(w, HALF[1] * 2).rotateX(-Math.PI / 2).translate(s * (WING + w / 2), 0, MID), V.zones.PLAIN, `varying vec2 vU; varying vec3 vW; void main(){ if (abs(uInk) > .5) discard; float d = abs(vW.x) - ${WING}.; if (d < .07) { gl_FragColor = vec4(.17, .13, .21, .8); return; } if (uK < .01 || fract((vW.x + vW.z) * .55 + uTime * .6) > .5) discard; gl_FragColor = vec4(1., .30, .20, .62 * uK); }`); m.renderOrder = 1; m.free = 1; m.position.y = .035; return m; });
    this.turnUp = document.createElement('div'); this.turnUp.textContent = 'หมุนมือถือเป็นแนวนอนนะ\nฉากนี้กว้าง'; this.turnUp.style.cssText = 'position:fixed;inset:0;z-index:40;display:grid;place-items:center;padding:24px;text-align:center;white-space:pre-line;font:600 24px/1.5 Kanit,sans-serif;background:#1d1226;color:#fff3dc'; document.body.append(this.turnUp); this.turnUp.style.display = 'none';
    this.market = new Market(V, (g, fn) => this.solid(g, fn, 0)); this.show(true);
  }
  // list = กล่องยกพื้น   null = แผ่นพื้นของปีก ใช้ตอนร่วงอย่างเดียว   ฟังก์ชัน = วาดเอง (market.view.js)
  solid(scene, list, part) {
    const b = new Build(), box = (x0, x1, y0, y1, z0, z1, c) => b.add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), c), [L, R] = part ? [part < 0 ? -HALF[0] : WING, part < 0 ? -WING : HALF[0]] : [-WING, WING];
    if (typeof list === 'function') list(box); else if (list) build(box, part, o => { box(o.x0, o.x1, o.y - .16, o.y + .012, o.z1 - .14, o.z1 + .03, RIM); for (const [x, s] of [[o.x0, -1], [o.x1, 1]]) if (Math.abs(x) > 5.5) box(x - (s > 0 ? .14 : .03), x + (s > 0 ? .03 : .14), o.y - .16, o.y + .012, o.z0, o.z1, RIM); });
    else box(L, R, -1.2, 0, MID - HALF[1], MID + HALF[1], '#e8b48a');
    const g = b.done(), u = { ...shared, uHot: { value: 0 } }, pair = [[T.FrontSide, `varying vec3 vN, vC, vW; void main(){ vN = normal; vC = color; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }`, `uniform float uHot; varying vec3 vN, vC, vW; void main(){ vec3 N = normalize(vN); float d = dot(N, ${LIGHT}); if (abs(uInk) > .5) { float q = inkWorld(); gl_FragColor = vec4(vec3(uInk > 0. ? 1. - q : q), 1.); return; }
      vec3 c = vC * (N.y > .5 ? 1. : .72 + .28 * smoothstep(0., .5, abs(d))); vec2 g = N.y > .5 ? vW.xz : vec2(vW.x + vW.z, vW.y), f = abs(fract(g / 2.2) - .5) * 2.2; float e = fwidth(g.x) + fwidth(g.y); c = mix(c, c * .86, smoothstep(.03 + e, .03, min(f.x, f.y))); if (N.y > .5) c = mix(c, vec3(1., .30, .20), step(.5, fract((vW.x + vW.z) * .55 + uTime * .6)) * .62 * uHot); gl_FragColor = vec4(mood(c, .8), 1.); }`],
    [T.BackSide, `uniform vec2 uRes; void main(){ vec4 p = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); vec2 d = (projectionMatrix * viewMatrix * vec4(sn, 0.)).xy; p.xy += normalize(d + 1e-5) * 2.2 / uRes * 2. * min(p.w, 20.); gl_Position = p; }`, `void main(){ gl_FragColor = vec4(uInk < -.5 ? vec3(1.) : vec3(.12, .07, .17), 1.); }`]];
    return pair.map(([side, vs, fs]) => { const m = new T.Mesh(g, new T.ShaderMaterial({ side, uniforms: u, vertexShader: `attribute vec3 color, sn; ${vs.replaceAll('viewMatrix * modelMatrix', 'modelViewMatrix')}`, fragmentShader: `precision highp float; uniform float uInk; ${INK}${SHADE}${fs}` })); m.u = u; m.frustumCulled = false; scene.add(m); return m; });
  }
  show(on) { this.on_ = on; document.documentElement.toggleAttribute('data-tall', !!on); this.market.show(on); for (const p of [...this.parts, ...this.slabs]) for (const m of p) m.visible = on; for (const m of [...this.spots, ...this.seams]) m.visible = false; if (!on) { this.off = false; this.V.fx.floor = null; this.turnUp.style.display = 'none'; } }
  // จอแนวตั้งเล่นฉากนี้ไม่ได้: ขอให้หมุน แล้วหยุดรอ
  turn(playing, aspect) { const v = this.on_ && playing && aspect < 1; if (v !== this.off) { this.off = v; this.turnUp.style.display = v ? 'grid' : 'none'; } return v; }

  /* ---------- เหตุการณ์: การเคลื่อนไหวแต่ละอย่างมีรูปเดียว ---------- */
  // ยกเอฟเฟกต์ของเหตุการณ์นี้ขึ้นไปชั้นไหน   null = ดูพื้นตรงจุดนั้นเอง (เหตุการณ์ที่มีสองจุด)
  level(e, w) { if (['swap', 'gates', 'port', 'ballswap', 'fakeswap', 'pull', 'traded', 'beat', 'count'].includes(e.type)) return null; const f = w.f[e.to >= 0 ? e.to : e.id]; return f && e.x !== undefined && Math.hypot(f.x - e.x, f.z - e.z) < 1.6 ? f.h : null; }
  on(e, w) {
    const { fx, snd } = this.V, V3 = T.Vector3, was = fx.up; fx.up = e.type === 'wallkick' || e.type === 'jump2' || e.type === 'leap' ? w.f[e.id].h : null;
    this.market.on(e, w); if (e.type === 'stairs') { snd.gate(); fx.up = 0; fx.add({ k: 'smoke', p: new V3(e.x, .9, e.z), w: .5, h: .5, w1: 1.3, h1: 1.3, life: .3, ca: C.white, cb: C.gold, z: 3 }); fx.up = 3.6; fx.add({ k: 'ring', p: new V3(e.x2, .08, e.z2), mode: 'ground', w: .4, h: .4, w1: 1.4, h1: 1.4, life: .3, ca: C.white, cb: C.gold, z: 4 }); }
    if (e.type === 'jump2') { snd.jump(); if (e.dx || e.dz) fx.add({ k: 'streak', p: new V3(e.x - e.dx * .7, e.y + .85, e.z - e.dz * .7), dir: new V3(e.dx, 0, e.dz), mode: 'along', w: 1.7, h: .2, life: .26, ca: C.white, cb: C.aqua, z: 4 }); else fx.add({ k: 'ring', p: new V3(e.x, e.y + .08, e.z), mode: 'ground', w: .35, h: .35, w1: 1.15, h1: 1.15, life: .28, ca: C.white, cb: C.aqua, z: 4 }); }
    if (e.type === 'wallkick') { snd.step(); snd.jump(); fx.add({ k: 'ring', p: new V3(e.x + e.dx * .05, e.y, e.z + e.dz * .05), n: new V3(e.dx, 0, e.dz + .001), mode: 'wall', w: .25, h: .25, w1: .9, h1: .9, life: .26, ca: C.white, cb: C.gold, z: 4 }); }
    if (e.type === 'leap') { const o = w.f[e.to], d = new V3(o.x - e.x, o.y + o.h - e.y - w.f[e.id].h, o.z - e.z), l = Math.max(.6, d.length()); snd.swing(2); fx.add({ k: 'streak', p: new V3(e.x, e.y + .95, e.z).addScaledVector(d, .5), dir: d.normalize(), mode: 'along', w: l * .55, h: .26, life: .34, ca: C.white, cb: C.orange, z: 4 }); }
    if (e.id === 0) this.done ||= {}; if (e.id === 0 && { jump2: 1, wallkick: 1, leap: 1 }[e.type]) this.told[{ jump2: 'jump2', wallkick: 'kick', leap: 'leap' }[e.type]] = 1; fx.up = was;
  }
  // บอกครั้งเดียวต่ออย่าง ตอนที่ใช้ได้จริงครั้งแรก
  teach(w, dt) {
    if (this.hint > 0 && (this.hint -= dt) <= 0) this.say.hidden = true; const f = w.f[0]; if (this.hint > 0 || w.phase !== 'fight' || f.out) return; const k = canChase({ MOVES, safe: o => o.combo >= 4 || o.hp <= 0 }, w, f) ? 'leap' : f.st !== 'jump' ? '' : f.wt > 6 && f.y > .4 ? 'kick' : !f.dj && f.t > 12 && f.vy < 3 ? 'jump2' : '';
    if (!k || this.told[k]) return; this.told[k] = 1; this.hint = SHOWN; this.say.textContent = HINT[k]; this.say.hidden = false;
  }
  /* ---------- กล้อง: เลื่อนซ้ายขวาอย่างเดียว ไม่ลอยตามใคร ไม่ซูม ---------- */
  // จอสัมผัส: มุมขวาล่างเป็นปุ่ม นับว่ามองไม่เห็น จัดคนไว้ทางซ้ายของปุ่ม
  lens(w, seen, aspect, calm) {
    const touch = document.body.classList.contains('touch'), RT = touch ? .42 : .84, LF = .84, rest = touch ? 1.6 : 0;
    const dist = EYE.dist[+!!calm], { y, z, tilt } = EYE, n = Math.hypot(1, tilt), half = (Z, Y) => (tilt * (tilt * dist + y - Y) + dist + z - Z) / n * TAN * aspect, me = w.f[0].out ? -1 : 0, late = w.time > DROP;
    const all = seen.map((p, i) => ({ p, i, half: half(p.z, (p.h || 0) + 1) })).filter(q => !w.f[q.i].out && w.f[q.i].st !== 'fall'), from = me === 0 ? seen[0].x : 0; all.sort((a, b) => (b.i === me) - (a.i === me) || Math.abs(a.p.x - from) - Math.abs(b.p.x - from)); const must = []; let lo = 99, hi = -99;
    for (const q of all) { const a = Math.min(lo, q.p.x), b = Math.max(hi, q.p.x); if (must.length && b - a > q.half * (RT + LF - .18)) break; lo = a; hi = b; must.push(q); if (must.length > 1 && w.f.length > 2) break; }
    const mean = must.reduce((a, q) => a + q.half, 0) / (must.length || 1), near = Math.min(...must.map(q => q.half)), x = late || !must.length ? rest : Math.max(near * LF - HALF[0] - .6, Math.min(HALF[0] + .6 - near * RT, (lo + hi) / 2 + (LF - RT) / 2 * mean)), off = s => Math.max(late ? Math.abs(s.x - rest) - .4 : -1, ...must.map(q => Math.max(q.p.x - s.x - q.half * RT, s.x - q.p.x - q.half * LF))), move = s => off(s) > 0 && Math.abs(s.x - x) > .4; // เลื่อนได้น้อยกว่านี้ไม่คุ้มจะขยับ
    return { want: { at: { x, y, z }, dist }, short: s => dist + (move(s) ? 1 : 0), rush: s => must.length > 0 && Math.abs(must[0].p.x - s.x) > must[0].half * .95, tilt };
  }
  /* ---------- ยกทุกอย่างขึ้นตามความสูง ---------- */
  raise(w, dt, { acts, ghosts, cuts, seen, zones, loot, hung }) {
    const at = (x, z) => high(x, z, w.time), up = m => { const p = m.position; if (p.y !== m.ly) m.lb = p.y; m.ly = p.y = m.lb + at(p.x, p.z); }; // lb = ความสูงก่อนยก ชิ้นที่ไม่ได้วางใหม่ในเฟรมนี้จึงไม่ถูกยกซ้ำ และชิ้นที่ค่าเดิมเป๊ะก็ยังขึ้นตามพื้นใหม่
    w.f.forEach((f, i) => { if (f.shade) ghosts[i].u.uBase.value = at(f.shade.x, f.shade.z); if (f.cut) cuts[i].u.uBase.value = at(f.cut.x, f.cut.z); });
    for (const m of zones.made) if (m.visible && !m.free) up(m); for (const k in loot.pool) for (const m of loot.pool[k]) if (m.visible && !zones.made.includes(m)) up(m);
    for (const q of hung.s) q.doll.u.uBase.value = at(q.doll.at.x, q.doll.at.z); const u = zones.tether.u; if (zones.tether.visible) for (const k of ['uA', 'uB']) u[k].value.y += at(u[k].value.x, u[k].value.z);
    zones.reel.forEach(m => { if (m.visible) for (const k of ['uA', 'uB']) m.u[k].value.y += at(m.u[k].value.x, m.u[k].value.z); });
  }
  update(w, prev, a, time, dt, seen) {
    const t = w.time, left = standing(t), gone = left.length !== BLOCKS.length, s = (t - DROP) / 60, y = gone ? -9 * s * s - .6 * s : 0, hot = WARNS(t) ? 1 : 0;
    this.parts.forEach((p, i) => { for (const m of p) { m.visible = this.on_ && (i === 1 || y > -30); m.position.y = i === 1 ? 0 : y; m.scale.x = i === 1 ? half(t) / LAST : 1; m.u.uHot.value = i === 1 ? 0 : hot; } }); this.slabs.forEach(p => { for (const m of p) { m.visible = this.on_ && gone && y > -30; m.position.y = y; } });
    this.market.update(w, dt, time, y); this.seams.forEach(m => { m.visible = this.on_ && !gone; m.u.uK.value = hot; });
    this.spots.forEach((m, i) => { const s = seen[i], f = w.f[i]; m.visible = !!f && !f.out && f.st !== 'fall' && s.y > .05; if (m.visible) { m.position.set(s.x, high(s.x, s.z, t) + .03, s.z); m.u.uK.value = 1; } }); this.teach(w, dt);
  }
}
