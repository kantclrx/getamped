// สีและสูตรลงสีที่ทุกอย่างในฉากใช้ร่วมกัน
// uInk: 0 = ปกติ, 1 = impact frame พื้นขาว, -1 = impact frame พื้นดำ
import * as T from '../vendor/three.module.min.js';
import { LOOK } from './style.js';
T.ColorManagement.enabled = false;

export const shared = {
  uInk: { value: 0 }, uHit: { value: new T.Vector2() }, uSeed: { value: 0 }, uTime: { value: 0 },
  uRes: { value: new T.Vector2(1, 1) }, uOut: { value: 3 },
  uMood: { value: 0 }, uIce: { value: 0 }, uLo: { value: new T.Color('#160a33') }, uMi: { value: new T.Color('#6a2c8a') }, uHi: { value: new T.Color('#ffb27a') }, // ย้อมสีฉากตามห้องที่ล่า ไม่ย้อมตัวคน
};
// พื้นสนามที่เห็นอยู่ตอนนี้ (ground.view.js ใส่ให้ทุกเฟรม)   ลายบนพื้นถาม ground(xz) ได้: ลบ = มีพื้น บวก = เลยขอบไปกี่เมตร
export const PIECES = 20; Object.assign(shared, { uGn: { value: 0 }, uG: { value: Array.from({ length: PIECES * 3 }, () => new T.Vector4()) } });
export const GROUND = `
uniform int uGn; uniform vec4 uG[${PIECES * 3}];
float piece(int i, vec2 p, out vec2 q){ vec4 A = uG[i * 3], B = uG[i * 3 + 1]; vec2 d = p - A.xy; q = vec2(d.x * B.z - d.y * B.y, d.x * B.y + d.y * B.z);
  if (mod(B.w, 2.) > .5) { vec2 m = vec2(abs(q.x), q.y), c = vec2(B.x, A.w); float l = length(m) - A.z, v = length(m - c * clamp(dot(m, c), 0., A.z)); return max(l, v * (c.y * m.x - c.x * m.y < 0. ? -1. : 1.)); }
  vec2 m = abs(q) - A.zw + B.x; return length(max(m, 0.)) + min(max(m.x, m.y), 0.) - B.x; }
float ground(vec2 p){ float d = 99.; vec2 q; for (int i = 0; i < ${PIECES}; i++) { if (i >= uGn) break; float e = piece(i, p, q); d = uG[i * 3 + 1].w > 1.5 ? max(d, -e) : min(d, e); } return d; }
`;
export const LIGHT = 'vec3(.4364, .7928, .4256)';
export const LIGHT_V = new T.Vector3(.4364, .7928, .4256);

export const INK = `
uniform vec2 uHit, uRes; uniform float uSeed, uTime, uMood, uIce; uniform vec3 uLo, uMi, uHi;
vec3 mood(vec3 c, float k){ float l = clamp(dot(c, vec3(.34, .52, .14)) * 1.12 - .06, 0., 1.); return mix(c, l < .5 ? mix(uLo, uMi, l * 2.) : mix(uMi, uHi, l * 2. - 1.), uMood * k); }
float hash(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + 1.), f.x), f.y); }
// ลิ่มหมึกพุ่งออกจากจุดที่โดน: n = จำนวนลิ่ม, r0 = เริ่มห่างจากจุดโดนแค่ไหน
float wedge(vec2 p, float n, float r0, float fat, float seed){
  float r = length(p), a = (atan(p.y, p.x) / 6.28318 + .5) * n, i = floor(a), f = abs(fract(a) - .5) * 2.;
  float h = hash(i + seed * 17.), s = r0 + h * h * .75, w = (r - s) * fat * (.35 + hash(i * 3.1 + seed));
  float aa = n / (6.28318 * max(r, .01)) * 3. / uRes.y;
  return smoothstep(-aa, aa, min(w, .98) - f) * step(s, r);
}
vec2 fromHit(){ vec2 p = gl_FragCoord.xy / uRes * 2. - 1. - uHit; p.x *= uRes.x / uRes.y; return p; }
float inkWorld(){ vec2 p = fromHit(); return max(wedge(p, 96., .62, .95, uSeed), wedge(p, 34., .95, .75, uSeed + 5.)); }
`;

export const SHADE = `
vec3 inkBody(vec3 c, float d, float rim){
  float lit = step(.52, d), edge = step(.70, rim);
  bool pos = uInk > 0.;
  vec3 v = pos ? vec3(.04) : vec3(1.);
  if (lit + edge > .5) v = pos ? vec3(1.) : vec3(.04);
  // สีแดงยังอยู่ เป็นสีเดียวที่เหลือในภาพ
  if (c.r > .8 && c.g < .4 && lit < .5) v = vec3(.95, .08, .16);
  return v;
}
vec3 toon(vec3 c, float d, float rim, float y){${LOOK ? `
  float a_ = fwidth(d) * .75 + .002, r_ = fwidth(rim) + .01; vec3 s_ = mix(c * mix(vec3(.60, .48, .80), c, .35) + vec3(.0, .0, .02), c, smoothstep(.10 - a_, .10 + a_, d));
  return mix(s_, min(vec3(1.), s_ * 1.2 + vec3(.12, .16, .20)), smoothstep(.74 - r_, .74 + r_, rim) * .8);` : ''}
  float aa = fwidth(d) + .004;
  float k = smoothstep(.06 - aa, .06 + aa, d), hi = smoothstep(.86 - aa, .86 + aa, d);
  vec3 dark = c * vec3(.60, .47, .66) + vec3(.03, .0, .06);
  vec3 o = mix(dark, c, k);
  o = mix(o, min(vec3(1.), c * 1.12 + .10), hi);
  float e = smoothstep(.70, .73, rim);
  o = mix(o, mix(o * 1.25 + vec3(.05, .12, .14), vec3(1., .97, .86), k), e * .62);
  return o;
}`;
