// ภาพของผ้าคลุมขนจันทร์ (ตัวลอง)   ตัวคนยังเป็นงานหยาบ งานจริงอยู่ที่ร่างสัตว์สองตัวใน fur.beast.js
import { WHO } from '../crew.js'; import { beastOf } from './fur.beast.js'; import { WOLF, POODLE, STAY, LEAP } from './fur.js';
const NO = { toArray() {} }, NIGHT = '#35459c', DEEP = '#1f2860', MOON = '#ffe7a6', rnd = (a, b) => a + Math.random() * (b - a);
const base = { h: [0, .70, 0], hr: [0, .15, 0], c: [.10, .05, 0], n: [.02, -.2, 0], R: [-.34, .98, .28], L: [.34, .98, .28], W: [0, -1, .1], r: [-.22, .09, -.12], l: [.22, .09, .14] }, P = o => ({ ...base, ...o });
const A = P({ h: [0, .66, -.04], hr: [0, -.9, 0], c: [.1, -.5, 0], n: [0, 1.2, 0], R: [-.60, 1.20, -.24], L: [.30, 1.14, .30] }), B = P({ h: [0, .64, .16], hr: [.08, .7, 0], c: [.2, .7, 0], n: [-.1, -1.2, 0], R: [.24, 1.16, .92], L: [.46, 1.0, -.30], r: [-.2, .09, -.36], l: [.2, .09, .36] });
const B2 = P({ h: [0, .64, .16], hr: [.08, -.7, 0], c: [.2, -.7, 0], n: [-.1, 1.2, 0], L: [-.24, 1.16, .92], R: [-.46, 1.0, -.30], r: [-.2, .09, .36], l: [.2, .09, -.36] }), HIGH = P({ h: [0, .82, 0], c: [-.2, 0, 0], n: [-.3, 0, 0], R: [-.40, 1.80, .10], L: [.40, 1.80, .10] }), CURL = P({ h: [0, .44, 0], hr: [.3, 0, 0], c: [.8, 0, 0], n: [.6, 0, 0], R: [.10, .80, .40], L: [-.10, .80, .40], r: [-.16, .09, -.08], l: [.16, .09, .12] });
const poses = {
  rest: base, guard: P({ h: [0, .60, -.04], c: [.3, 0, 0], n: [.2, 0, 0], R: [.10, 1.22, .44], L: [-.10, 1.14, .46] }),
  moves: {
    fur_1: [[4, A, 'out'], [6, B, 'in'], [16, B, 'out']], fur_2: [[4, B, 'out'], [7, B2, 'in'], [18, B2, 'out']], fur_3: [[7, A, 'out'], [11, { ...B, ry: 0, rr: [0, 6.28, 0] }, 'in'], [24, { ...B, rr: [0, 6.28, 0] }, 'out']],
    fur_s: [[10, A, 'out'], [17, { ...A, h: [0, .58, -.14] }, 'io'], [20, B, 'in'], [32, B, 'out']], fur_u: [[8, HIGH, 'out'], [19, CURL, 'io'], [38, CURL, 'out']], fur_e: [[2, CURL, 'out'], [12, CURL, 'out']],
  },
};
// ผ้าคลุมยาวกับฮู้ดหูสัตว์
function gear(b, { T, ball, cone, sheet }) {
  const F = Math.PI * 2; sheet(b, (u, v) => { const a = .75 + u * (F - 1.5), r = .165 + v * .20; return [Math.sin(a) * r, .40 - v * .86 + (v > .9 ? .05 * Math.cos(a * 7) : 0), Math.cos(a) * r * .9 - .02]; }, [16, 5], NIGHT, MOON, { bone: 1, th: .014, sway: (x, y) => Math.max(0, .30 - y) * 1.1 });
  for (let i = 0; i < 9; i++) { const a = .6 + i / 8 * (F - 1.2); b.add(ball, MOON, { bone: 1, at: [Math.sin(a) * .185, .385, Math.cos(a) * .16 - .01], scale: [.075, .062, .07], line: .8 }); }
  b.add(ball, '#ffc93c', { bone: 1, at: [0, .345, .170], scale: [.04, .04, .02], line: .6 });
  for (const s of [-1, 1]) b.add(cone, NIGHT, { bone: 2, at: [s * .165, .60, .02], rot: [-.1, 0, -s * .34], scale: [.095, .30, .06] }).add(cone, '#e58ba6', { bone: 2, at: [s * .164, .60, .058], rot: [-.1, 0, -s * .34], scale: [.056, .20, .04], line: 0 });
}
const snd = (V, f) => { if (V.snd.ready()) f(V.snd); };
const growl = (s, v = 1, at = 0) => { s.tone(92, 58, .30, .5 * v, { at, type: 'sawtooth', a: .03 }); s.tone(67, 44, .34, .4 * v, { at, type: 'square', a: .04 }); s.noise(300, 160, .3, .5 * v, { at, q: 1.2, a: .03 }); }, yip = (s, k = 1, at = 0, v = 1) => { s.tone(760 * k, 1180 * k, .05, .34 * v, { at, type: 'triangle', dirty: false }); s.tone(1180 * k, 620 * k, .08, .34 * v, { at: at + .045, type: 'triangle', dirty: false }); }, snap = (s, k = 1) => { s.tone(420 * k, 110 * k, .06, .6, { type: 'square' }); s.noise(2800 * k, 900, .045, .7, { q: .6 }); };
const howl = s => { s.tone(220, 440, .30, .34, { type: 'triangle', dirty: false, wet: .7, a: .06 }); s.tone(440, 392, .55, .34, { at: .28, type: 'triangle', dirty: false, wet: .8, a: .02 }); s.tone(222, 198, .55, .2, { at: .28, type: 'sine', dirty: false, wet: .6 }); };
const poof = (V, x, z, big, y = .8) => { V.fx.dust(x, z, big ? 12 : 6, big ? 5 : 3, big ? .34 : .2); const n = big ? 7 : 5, S = big ? .30 : .18; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(0, .5); V.fx.add({ k: 'fur_moon', ca: NO, cb: NO, p: new V.T.Vector3(x, y, z), v: new V.T.Vector3(Math.sin(a) * rnd(2, 4), rnd(2, 4.5), Math.cos(a) * rnd(2, 4)), g: 9, drag: 1, w: S, h: S, w1: S * .5, h1: S * .5, rot: rnd(0, 6), dr: rnd(-7, 7), life: rnd(.4, .7), z: 6 }); } };
const bite = (V, a, f, S) => { const p = a.mouth; if (!p) return; V.fx.add({ k: 'fur_fang', ca: NO, cb: NO, p: p.clone().add(new V.T.Vector3(Math.sin(f.face) * S * .3, -.02, Math.cos(f.face) * S * .3)), w: S, h: S, life: .22, z: 8, fps: 30 }); };
const say = (V, e, y, s) => V.tag({ x: e.x, y, z: e.z }, s, e.id ? 1 : 0);

export default {
  id: 'fur', colors: [MOON, NIGHT, '#ffc93c'], dark: DEEP, portrait: .5, poses, gear, weapon() {}, reach: .3, trail: { width: .34, kind: 0 }, beast: beastOf,
  tall: f => { const lie = ['down', 'rise'].includes(f.st); return f.k?.b === WOLF ? lie ? 1.45 : 1.98 + (f.move === 'fur_w2' && f.st === 'atk' && f.t > LEAP[0] && f.t < LEAP[1] ? Math.sin((f.t - LEAP[0]) / (LEAP[1] - LEAP[0]) * Math.PI) * .8 : 0) : f.k?.b === POODLE ? lie ? .9 : 1.18 : 2.12; }, // ป้ายชื่อลอยสูงเท่าไร
  cel: { a: MOON, b: NIGHT, g: '#ffc93c', trail: NIGHT, wide: .46, draw(fx, e, p, d, S, lv) {
    const id = e.move || '', w = id.startsWith('fur_w'), c = fx.cam.position, back = new p.constructor(p.x - c.x, 0, p.z - c.z).normalize().multiplyScalar(.7), sx = d.x < 0 ? -1 : 1;
    fx.add({ k: w ? 'fur_claw' : 'fur_moon', ca: NO, cb: NO, p: p.clone().add(back).addScaledVector(d, S * .3).setY(Math.max(p.y, S * .5)), w: S * (w ? 1.05 : .85) * sx, h: S * (w ? 1.05 : .85), rot: -.12 * sx, life: [0, 0, .27, .36, .50][lv], z: 6, fps: 24 });
  } },
  particles: {
    // จันทร์เสี้ยวขอบเข้ม
    fur_moon: `float d = max(length(p) - .80, .62 - length(p - vec2(.42, .16))) + t * t * .35; a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .10)); c = mix(c, vec3(1.), sm(max(d + .20, p.x + .30)));`,
    // เขี้ยวสองแถวหุบเข้าหากัน
    fur_fang: `float o = mix(.52, .0, smoothstep(0., .30, t)), y = abs(p.y) - o, w = .30, x = p.x, k = abs(fract(x / w + .5) - .5) * w, i = abs(floor(x / w + .5)), h = i < .5 ? .30 : i < 1.5 ? .52 : .30; float d = max(max(k - w * .5 * (y / h), y - h), -y), g = max(abs(x) - .62, abs(y - h - .02) - .10); d = max(min(d * .8, g), abs(x) - .70) + max(0., t - .6) * .9; a = sm(d); c = mix(vec3(.12, .10, .28), vec3(1., .98, .90), sm(d + .055));`,
    // รอยเล็บสามเส้น
    fur_claw: `vec2 q = vec2(p.x * .80 + p.y * .60, p.y * .80 - p.x * .60); float d = 9.; for (int i = 0; i < 3; i++) { float f = float(i) - 1., l = .84 - abs(f) * .16, u = q.x + .10 * f, v = q.y - f * .40 - .14 * u * u; d = min(d, max(abs(v) - .15 * (1. - (u * u) / (l * l)), abs(u) - l)); } d += max(0., t - .45) * .4; a = sm(d); c = mix(vec3(.12, .16, .38), vec3(1., .91, .66), sm(d + .065));`,
  },
  move(V, f, a, t) {
    const id = f.move, s = V.snd;
    if (id === 'fur_u' && t === 3) snd(V, s => s.noise(400, 1600, .3, .3, { q: 1, a: .1 }));
    if (id === 'fur_w1' && t === 3 || id === 'fur_wd' && t === 1) snd(V, s => growl(s, .8)); if (id === 'fur_w2' && t === 5) snd(V, s => { growl(s, 1); growl(s, .7, .16); });
    if (id === 'fur_w1' && t === 14 || id === 'fur_wd' && t === 11) { bite(V, a, f, .92); s.swing(2); } if (id === 'fur_w1' && t === 16 || id === 'fur_wd' && t === 13) snd(V, s => snap(s, .8));
    if (id === 'fur_p1' && t === 5) bite(V, a, f, .42); if (id === 'fur_p1' && t === 6) snd(V, s => snap(s, 1.9)); if (id === 'fur_p1' && t === 9) snd(V, s => yip(s, 1.15, 0, .7));
    if (id === 'fur_p2' && t === 7) s.swing(1); if (id === 'fur_p2' && t > 8 && t < 22 && t % 4 === 0) V.fx.dust(f.x, f.z, 2, 2, .15); if (id === 'fur_p2' && t === 29) snd(V, s => { yip(s, 1); yip(s, 1.2, .13); });
    if (id === 'fur_ps' && t === 3) snd(V, s => yip(s, .8, 0, .6)); if (id === 'fur_pt' && t === 12) snd(V, s => { yip(s, 1.1); yip(s, 1.35, .11); });
    if (id === 'fur_w2' && t > LEAP[1] && t < LEAP[1] + 16 && t % 4 === 0) V.fx.dust(f.x, f.z, 2, 2.5, .26);
  },
  slam(V, e) { V.snd.land(13); V.shake(.45); V.fx.pulse(e.x, e.z, 2.1, true); V.fx.dust(e.x, e.z, 10, 5, .32); },
  ev: {
    on(V, e) { const W = e.was === WOLF; poof(V, e.x, e.z, 1); V.shake(W ? .4 : .15); snd(V, W ? howl : s => { s.pop?.(); yip(s, 1); yip(s, 1.25, .14); yip(s, 1.5, .26, .8); }); say(V, e, W ? 2.3 : 1.5, W ? 'บรู๊ววว!' : 'บ๊อก!'); },
    off(V, e) { poof(V, e.x, e.z, e.was === WOLF, Math.max(.4, (e.y || 0) + .5)); snd(V, s => { s.noise(900, 300, .16, .5, { q: .8 }); s.tone(500, 240, .14, .3, { type: 'triangle', dirty: false }); }); if (e.why === 'hurt') say(V, e, 2.2, 'หลุดร่าง!'); },
    leap(V, e) { V.fx.dust(e.x, e.z, 8, 4, .3); V.snd.swing(3); snd(V, s => growl(s, 1.1)); }, thud(V, e) { V.snd.land(11); V.shake(e.ok ? .2 : .35); V.fx.dust(e.x, e.z, 8, 4, .32); },
    under(V, e) { say(V, e, 1.5, 'ลอดขา!'); }, slip(V, e) { V.fx.dust(e.x, e.z, 5, 3, .2); say(V, e, 1.4, 'ตีไม่โดนหรอก'); snd(V, s => s.tone(600, 1500, .12, .3, { type: 'sine', dirty: false })); },
    boing(V, e) { snd(V, s => { s.tone(260, 780, .16, .5, { type: 'sine', dirty: false }); yip(s, 1.3, .06, .6); }); V.fx.pulse(e.x, e.z, .8); }, dizzy(V, e) { say(V, e, 1.3, 'มึนตึ้บ'); snd(V, s => { s.tone(900, 420, .22, .3, { type: 'triangle', dirty: false }); s.tone(700, 330, .22, .25, { at: .14, type: 'triangle', dirty: false }); }); },
  },
  photo: { idle: [2.4, {}, [2, 30]], wolf: [4, { 0: 'ult' }, [18, 22, 26, 34]] },
  // วงเวลาบนพื้น กับลูกศรสีเจ้าของเหนือตัวสัตว์
  field({ T, add, PLAIN, cam, i }) {
    const own = new T.Color(WHO[i % WHO.length].color), flat = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const ring = add(flat, PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float r = length(p), e = fwidth(r) * 1.3, a = atan(p.x, p.y) / 6.28318 + .5; float d = abs(r - .90) - .055; float k = 1. - smoothstep(-e, e, d); if (k < .02) discard; vec3 c = a < uK ? uC : vec3(.12, .10, .20); gl_FragColor = vec4(c, k * (a < uK ? 1. : .45)); }`); ring.renderOrder = 1;
    const tag = add(new T.PlaneGeometry(.40, .40), PLAIN, `varying vec2 vU; void main(){ if (abs(uInk) > .5) discard; vec2 p = vU * 2. - 1.; float d = max(abs(p.x) * .87 - p.y * .5 - .38, p.y - .52), e = fwidth(d) * 1.3, k = 1. - smoothstep(-e, e, d - .14); if (k < .02) discard; gl_FragColor = vec4(mix(vec3(.10, .07, .16), uC, 1. - smoothstep(-e, e, d)), k); }`, { depthTest: false }); tag.renderOrder = 8;
    for (const m of [ring, tag]) m.u.uC.value.copy(own); const hide = () => { ring.visible = tag.visible = false; };
    return { hide, update(f, seen, { w, time, mind = () => true }) { hide(); const b = f.k?.b; if (f.out || !b) return; const W = b === WOLF, r = .64; ring.visible = f.y > -.2 && mind(); ring.position.set(seen.x, .04 + i * .002, seen.z); ring.scale.set(r, 1, r); ring.u.uK.value = f.k.t / STAY; if (W || !i || w.f.length > 2) return; /* คนอื่นในวงใหญ่กับตัวเรามีป้ายของเกมอยู่แล้ว */ tag.visible = true; tag.position.set(seen.x, seen.y + 1.16 + Math.sin(time * 6) * .03, seen.z); tag.quaternion.copy(cam.quaternion); } };
  },
};
