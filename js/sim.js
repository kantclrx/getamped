// กติกาการต่อสู้ล้วนๆ ไม่มีภาพ ไม่มีเสียง เดินทีละ 1/60 วินาที
// แยกไว้เพื่อให้ทดสอบอัตโนมัติได้ และย้ายไปรันบนเซิร์ฟเวอร์ได้ในด่าน 2
import { MOVES, ITEMS, BEAT, FILM, slotsOf } from './moves.js'; import { KITS } from './kits/index.js'; import * as DROP from './drops.js';
export { MOVES, ITEMS };
import { DMath as Math } from './dmath.js'; // ใช้แทน Math ทั้งไฟล์ ให้ทุกเครื่องได้ผลเท่ากันทุกบิต
import { HOME, mapOf, isMap, isRound, closing, radius, memory, ground, rules, hug, spawn, ride } from './maps.js'; const { rad, out, home, inside, rim, hot } = rules; // พื้นสนามทุกคำถามอยู่ในไฟล์นั้น
import { open, at as inSolid, pelt } from './solid.js'; // กำแพงกับเสาของฉากที่มี ฉากอื่นตอบทันทีว่าไม่มีอะไรขวาง
import * as UP from './height.js'; const { rise } = UP; // ความสูงของพื้น ฉากที่ไม่มีตอบ 0 เสมอ
import { fill, rest, earn, give, pips, price, know, PIP } from './mana.js'; know(KITS); // แรงท่า: ทำงานเฉพาะโลกที่มี w.mana
import { NO_MANA } from './kits/trial.js'; import { bite, fly } from './pace.js'; // ยกยาวแค่ไหน ปรับในไฟล์นั้น
export const HZ = 60, ARENA = 8.6, BODY = .42, HP = 100;
export const STOP_MS = { 1: 35, 2: 62, 3: 90, 4: 130 };
const BUFFER = 11, GRAV = 24, MAX_COMBO = 4;
const ticks = ms => Math.max(1, Math.round(ms * HZ / 1000));
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), hyp = Math.hypot;
const BUTTONS = ['atk', 'skill', 'jump', 'ult'];
export const NONE = { x: 0, z: 0, run: false, atk: false, skill: false, jump: false, ult: false, guard: false, skillHeld: false };

const mk = (id, item) => ({
  id, item, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, face: 0, st: 'idle', t: 0, serial: 0, move: '', hits: [], stop: 0, hp: HP, ult: 0,
  buf: { atk: 0, skill: 0, jump: 0, ult: 0 }, held: false, guardT: 99, ctr: 0, blocked: 0, didBlock: false, charge: 0, mark: 0, markBy: -1,
  stun: 0, react: '', bounce: 0, combo: 0, comboDmg: 0, ledge: 0, out: false, inv: 0, gait: 0, port: 0, tx: 0, tz: 0, stormT: 0, seq: 0, dealt: 0, ran: 0, box: null,
  film: FILM, shade: null, cut: null, fake: null, snap: null, once: 0, k: KITS[item]?.state?.() ?? null, // k = สถานะเฉพาะของของชิ้นนั้น
});
// ท่าที่ตัดสินด้วยดวงไม่มีในกติกา ค่าสุ่มมีไว้ให้บอตเท่านั้น
export function rng(w) { w.seed = (w.seed * 48271) % 2147483647; return w.seed / 2147483647; }

export function createWorld({ items = ['glove', 'umb'], practice = false, seed = 7, law = null, map = HOME, salt = 0, drops = false, mana = !NO_MANA } = {}) { // drops = มีของตกในสนาม  map = ฉาก  salt = เลขประจำตา ใช้สุ่มของในฉากให้ทุกเครื่องได้ตรงกัน
  const w = { tick: 0, seed, map: isMap(map) ? map : HOME, salt, mem: null, events: [], practice, R: ARENA, time: 0, phase: 'ready', pt: 0, round: 1, wins: items.map(() => 0), winner: -1, gates: null, storm: null, beat: null, photo: null, shots: [], shotN: 0, f: items.map((it, i) => mk(i, it)) };
  if (law) Object.assign(w, { law, gust: null, rocks: [], sly: 0 }); // มีเฉพาะห้องล่า
  if (drops && !practice && !law) w.drop = DROP.freshDrop(salt || seed);
  if (mana) w.mana = 1;
  place(w); return w;
}
function place(w) {
  const n = w.f.length;
  if (many(w)) return placeMany(w, n);
  w.f.forEach((f, i) => { const a = Math.PI * 2 * i / n - Math.PI / 2, keep = { ult: f.ult, dealt: f.dealt, serial: f.serial + 1 }; Object.assign(f, mk(i, f.item), keep, { x: Math.sin(a) * 2.1, z: Math.cos(a) * 2.1 }); settleIn(w, f, i, n); });
  fresh(w);
}
const settleIn = (w, f, i, n) => { const p = spawn({ ...w, time: 0, practice: false, mem: memory(w) }, i, n); if (p) [f.x, f.z] = p; f.face = Math.atan2(-f.x, -f.z); if (UP.isTall(w)) { UP.setUp(f); f.h = UP.base({ ...w, time: 0 }, f.x, f.z); } }; // ฉากอื่นมีจุดเกิดของตัวเอง
const fresh = w => { if (w.mana) w.f.forEach(fill); Object.assign(w, { mem: memory(w), R: radius({ ...w, time: 0 }), time: 0, phase: w.practice ? 'fight' : 'ready', pt: 0, winner: -1, gates: null, storm: null, beat: null, photo: null, shots: [], ...(w.drop ? { drop: DROP.freshDrop(w.drop.s) } : {}) }); if (w.drop) DROP.stock(S, w); return w; };
export function nextRound(w, items) { items.forEach((it, i) => { w.f[i].item = it; }); w.round++; place(w); }

const KIT = f => KITS[f.item];
// ร่างที่ไม่ใช่คน: ชิ้นที่แปลงร่างได้ให้ body(f) คืนตัวเลขของร่าง ช่องที่ไม่ใส่ใช้ของคน   r ตัวหนาครึ่งหนึ่ง  run walk เร็ว  grip ออกตัวไว  turn หันไว  guard: '' ยกการ์ดไม่ได้ หรือชื่อท่าที่ออกแทน   shrug(...) จริง = เจ็บแต่ไม่ชะงัก
const MAN = { r: BODY, run: 7, walk: 1, grip: 1, turn: .3 }, frame = f => { const b = KIT(f)?.body?.(f); return b ? { ...MAN, ...b } : MAN; }, size = f => frame(f).r;
const set = (f, st) => { f.st = st; f.t = 0; f.serial++; };
const safe = f => f.out || f.inv > 0 || f.hp <= 0 || (f.st === 'air' && f.combo >= MAX_COMBO) || ['down', 'rise', 'ledge', 'climb', 'fall', 'spawn', 'win'].includes(f.st) || (f.st === 'atk' && ((f.move === 'gr' && f.t >= 12 && f.t <= 22) || (MOVES[f.move].inv && f.t >= MOVES[f.move].inv[0] && f.t <= MOVES[f.move].inv[1])));
export const busy = f => !['idle', 'walk', 'run', 'guard', 'jump'].includes(f.st);
const foes = (w, f) => w.f.filter(o => o !== f && !o.out);
export function nearest(w, f) { if (many(w)) { const o = w.f[f.tg]; if (o && !o.out) return o; } return closest(w, f); }
function closest(w, f) { let b = null, d = 1e9; for (const o of foes(w, f)) { const q = hyp(o.x - f.x, o.z - f.z); if (q < d) { d = q; b = o; } } return b; }
/* ---------- ตะลุมบอน 3-4 คน: ทุกอย่างในส่วนนี้ทำงานเฉพาะตอนมีเกินสองคน สองคนจึงเดินเหมือนเดิมทุก tick ---------- */
// f.tg = คนที่เรากำลังเล็ง ล็อกไว้ตลอดท่า ของทุกชิ้นถามผ่าน nearest() จึงไม่เปลี่ยนเป้ากลางท่า
export const many = w => w.f.length > 2;
function placeMany(w, n) { // ผู้เล่นยืนใกล้กล้อง ทุกคนห่างกันเท่ากับตอนสู้สองคน
  w.f.forEach((f, i) => { const a = Math.PI * 2 * i / n, R = 2.1 / Math.sin(Math.PI / n), keep = { ult: f.ult, dealt: f.dealt, serial: f.serial + 1 }; Object.assign(f, mk(i, f.item), keep, { x: Math.sin(a) * R, z: Math.cos(a) * R, tg: -1, pr: -1 }); settleIn(w, f, i, n); }); fresh(w);
}
// ชี้ก้านไปทางใคร = คนนั้น   ไม่ชี้ใคร = คนใกล้ที่อยู่ข้างหน้า   คนเดิมได้เปรียบนิดหน่อย เป้าจะได้ไม่กระพริบ
function choice(w, f, q, R = 99) {
  const m = hyp(q.x, q.z), a = m > .1 ? Math.atan2(q.x, q.z) : f.face; let b = null, bs = 1e9;
  for (const o of foes(w, f)) {
    const d = hyp(o.x - f.x, o.z - f.z), g = Math.abs(wrap(dirTo(f, o) - a)), s = d + Math.abs(rise(w, o, f)) * 1.5 + g * (m > .1 ? 2.4 : .7) - (m > .1 && g < .6 && d < R ? 6 : 0) + (safe(o) ? 4 : 0) - (o.id === f.tg ? .8 : 0); if (s < bs) { bs = s; b = o; }
  }
  return b;
}
const look = (w, f, o) => { if (many(w) && o && o !== f && !o.out) f.tg = f.pr = o.id; };
// คนที่ท่าล่าสุดตั้งใจใส่ ใช้กับของที่ปล่อยออกไปแล้ว (ว่าว แตะ) วิ่งหนีไปทางไหนมันก็ยังตามคนเดิม
const prey = (w, f) => { const o = many(w) && w.f[f.pr]; return o && !o.out ? o : nearest(w, f); };
// ยกการ์ดแล้วหันไปหาอะไร: ของที่พุ่งมา คนที่กำลังง้างใส่เรา แล้วจึงคนที่เล็งอยู่
function danger(w, f, q) {
  if (hyp(q.x, q.z) > .3) return choice(w, f, q); let b = null, bs = 1e9;
  for (const s of w.shots) if (s.by !== f.id) { const x = f.x - s.x, z = f.z - s.z, d = hyp(x, z); if (d < 5 && x * s.dx + z * s.dz > 0 && Math.abs(x * s.dz - z * s.dx) < 1 && d < bs) { bs = d; b = s; } }
  for (const o of foes(w, f)) if (o.st === 'atk' && o.tg === f.id && !o.landed) { const m = MOVES[o.move], d = hyp(o.x - f.x, o.z - f.z); if (o.t <= (m.to || m.from || 0) + 2 && d < 5 && d < bs) { bs = d; b = o; } }
  return b || nearest(w, f);
}
function aims(w, inputs) { for (const f of w.f) if (!f.out) { const o = w.f[f.tg]; if (!o || o.out || f.st !== 'atk') f.tg = choice(w, f, inputs[f.id] || NONE)?.id ?? -1; } }
// มีคนที่สามมาขัดกลางท่าได้ คนที่ถูกอุ้มหรือกำลังลอยจึงต้องร่วงลงมาเอง ไม่ค้างกลางอากาศ
function settle(w) {
  for (const f of w.f) if (!f.out && f.y > .1) { if (['idle', 'walk', 'run', 'guard', 'lower'].includes(f.st)) { set(f, 'jump'); f.vy = 0; } else if ((f.st === 'hurt' || f.st === 'stun') && !w.f.some(h => !h.out && KIT(h)?.holds?.(h) === f.id)) { set(f, 'air'); f.vy = 0; f.bounce = 1; } }
}
// คนตกรอบ ของที่เขาปล่อยไว้หายไปด้วย เหลือแค่ประตูกับพายุที่ใครก็ใช้ได้
function gone(w, f) {
  KIT(f)?.gone?.(S, w, f); w.shots = w.shots.filter(s => s.by !== f.id); f.box = f.cut = f.shade = f.fake = f.snap = null; f.mark = 0; f.markBy = -1;
  if (w.beat?.by === f.id) w.beat = null; if (w.photo?.by === f.id) w.photo = null; for (const o of w.f) if (o.markBy === f.id) { o.mark = 0; o.markBy = -1; }
}

const dirTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const emit = (w, type, o) => w.events.push({ type, ...o });

// กฎแปลกของห้องล่า ใช้กับทุกคนเท่ากัน
const has = (w, k) => !!w.law && w.law.includes(k);
export const GUST = 330, BLOW = [80, 230], ROCK = 72, ROCK_R = 1.55;
function laws(w) {
  if (has(w, 'wind')) {
    if (w.time % GUST === 60) { const a = rng(w) * 6.2832; w.gust = { x: Math.sin(a), z: Math.cos(a), t: 0 }; emit(w, 'gust', { ...w.gust }); }
    const g = w.gust; if (g) {
      if (++g.t > BLOW[1]) w.gust = null;
      else if (g.t > BLOW[0]) for (const f of w.f) if (!f.out && !f.stop && !['ledge', 'climb', 'down', 'fall'].includes(f.st)) { const k = (f.st === 'guard' ? .5 : f.y > .1 ? 4.2 : 2.6) / HZ; f.x += g.x * k; f.z += g.z * k; if (f.y <= .1 && f.st !== 'run') hug(w, f); }
    }
  }
  if (has(w, 'rain')) {
    // ตกใส่ที่ที่คนกำลังจะไป สลับคนละลูก ล่อให้อีกฝ่ายโดนแทนได้
    if (w.time > 60 && w.time % 95 === 0) { const f = w.f[w.time / 95 % w.f.length]; if (!f.out) { const [x, z] = inside(w, f.x + f.vx * .35, f.z + f.vz * .35, .6); w.rocks.push({ x, z, t: 0 }); emit(w, 'rock', { x, z }); } }
    w.rocks = w.rocks.filter(r => {
      if (++r.t < ROCK) return true; emit(w, 'crash', { x: r.x, z: r.z });
      for (const f of w.f) { const dx = f.x - r.x, dz = f.z - r.z, d = hyp(dx, dz) || .01; if (d > ROCK_R || f.y > 1.6 || safe(f)) continue;
        f.combo = 0; if (f.st !== 'guard') zap(w, f, 11, dx / d, dz / d); }
      return false;
    });
  }
}
// แรงจากสนาม ไม่ใช่จากใคร
function zap(w, f, dmg, dx, dz, eat = bite(w)) { // eat = กินหลอดกี่เท่าของ dmg (ฉากที่อันตรายต้องคงเดิมใส่ 1)
  if (!has(w, 'sumo')) f.hp = Math.max(0, f.hp - Math.round(dmg * (has(w, 'glass') ? 2 : 1)) * eat); const ko = f.hp <= 0, stop = ticks(STOP_MS[ko ? 4 : 2]);
  f.vx = dx * 5; f.vz = dz * 5; f.vy = 7.5; f.y = Math.max(f.y, .1); f.react = 'launch'; f.bounce = 0; f.landed = false; f.face = Math.atan2(-dx, -dz); set(f, 'air'); f.stop = stop;
  emit(w, 'hit', { x: f.x, y: 1, z: f.z, dx, dz, id: -1, to: f.id, move: 'jab', lv: ko ? 4 : 2, ko, dmg, combo: 1, react: 'launch', up: 7, stop, zone: 1 });
}
// จอมโจรเจ็บครึ่งหลอดหรือเกือบตกฉากแล้วสลับของกับเรา: เขาได้ของเรา เราได้ลองของที่กำลังล่า
function sly(w) {
  const o = w.f[1], f = w.f[0]; if (w.sly !== 1 || (o.hp > 55 && !o.ledge) || o.hp <= 0 || f.hp <= 0 || f.out || o.out || busy(o) || busy(f) || o.y > .1 || f.y > .1 || f.item === o.item) return;
  w.sly = 2; const a = f.item, b = o.item; f.item = b; o.item = a; w.shots = []; w.gates = w.storm = w.beat = w.photo = null;
  for (const q of w.f) { Object.assign(q, { charge: 0, mark: 0, markBy: -1, film: FILM, shade: null, cut: null, fake: null, snap: null, box: null, vx: 0, vz: 0, inv: 70, k: KIT(q)?.state?.() ?? null }); for (const n of BUTTONS) q.buf[n] = 0; }
  set(o, 'win'); set(f, 'stun'); f.stun = 40; emit(w, 'steal', { a: f.id, b: o.id, mine: a, his: b });
}

const GALE = 9, inward = (w, x, z) => { if (isRound(w)) return Math.atan2(-x, -z); const [a, b] = home(w, x, z); return Math.atan2(a, b); }; // พายุดูดไกลสุดเท่านี้ในฉากที่ใหญ่กว่าลานกลม   หันหน้าเข้าหาพื้น
// พื้นแผ่นไหนขยับ คนกับของที่อยู่บนแผ่นนั้นไปด้วยกัน   ของของแต่ละชิ้นย้ายเองในช่อง carry
function carried(w, was, flow) {
  const go = ride(was, ground(w), flow); if (!go) return; const move = (q, slack) => { const p = go(q.x, q.z, slack); if (p) { q.x = p[0]; q.z = p[1]; if ('face' in q) q.face = wrap(q.face + p[2]); } };
  for (const f of w.f) { if (f.out) continue; const hang = f.st === 'ledge' || f.st === 'climb'; if (hang || f.y <= .05 && f.st !== 'fall') move(f, hang ? .7 : .05); if (f.box?.st === 'set') move(f.box); if (f.cut) move(f.cut); if (f.shade) move(f.shade); KIT(f)?.carry?.(S, w, f, move, go); }
  if (w.drop) DROP.carry(w, move); if (w.gates) for (const n of ['a', 'b']) { const p = go(...w.gates[n]); if (p) w.gates[n] = [p[0], p[1]]; }
}

export const verbOf = (w, f) => w.drop && !f.out && w.phase === 'fight' ? DROP.verb(S, w, f) : null; // คำบนปุ่มตี
export function step(w, inputs) {
  w.tick++; w.events.length = 0; w.pt++;
  if (w.phase === 'ready' && w.pt >= 75) { w.phase = 'fight'; w.pt = 0; emit(w, 'go', {}); }
  const live = w.phase === 'fight', M = mapOf(w), was = live && !M.round && ground(w);
  if (w.phase === 'over' && w.pt > 45) for (const f of w.f) if (!f.out && f.st === 'idle') set(f, 'win');
  if (live && !w.practice) {
    w.time++;
    const at = closing(w)[0]; if (w.time === at) emit(w, 'shrink', {});
    if (w.time > at) w.R = radius(w);
  }
  if (was) carried(w, was, true);
  if (many(w)) aims(w, live ? inputs : []);
  const held = w.f.map(f => f.stop > 0), strikes = [];
  w.f.forEach((f, i) => {
    let q = live ? inputs[i] || NONE : NONE; if (w.drop) q = DROP.steer(S, w, f, q);
    for (const b of BUTTONS) if (q[b]) f.buf[b] = BUFFER;
    f.held = !!q.skillHeld; f.guardT = q.guard ? 0 : f.guardT + 1;
    if (f.out) return;
    if (held[i]) { f.stop--; return; }
    if (f.stop > 0) return;
    stepFighter(w, f, q);
    if (f.st === 'atk' && !f.out) strikes.push(f);
  });
  zones(w); things(w); if (w.drop) DROP.tickDrops(S, w); if (w.law && live) { laws(w); sly(w); }
  // ตัดสินหลังทุกคนขยับแล้ว ใครอยู่ลำดับไหนจึงไม่ได้เปรียบ
  for (const f of strikes) if (f.st === 'atk' && f.stop === 0) tryHit(w, f, MOVES[f.move]);
  if (many(w)) settle(w); separate(w); UP.level(S, w);
  if (live && M.tick) { const old = M.round ? null : ground(w); w.mem = M.tick(S, w, w.mem, strikes); if (old) carried(w, old); } // กติกาของฉากเอง เห็นทุกเหตุการณ์ของ tick นี้แล้ว
  judge(w); return w.events;
}

/* ---------- เลือกท่าจากปุ่ม ---------- */
function start(w, f, id, q) {
  const m = MOVES[id]; set(f, 'atk'); f.move = id; f.hits = []; f.blocked = 0; f.didBlock = false; f.landed = false; f.buf.atk = f.buf.skill = 0; f.seq++;
  const want = hyp(q.x, q.z) > .3 ? Math.atan2(q.x, q.z) : f.face; f.face = want;
  const aim = m.shot || m.flash || m.aim, R = m.warp || m.ult || aim ? 99 : m.wind ? 5 : m.step > 6 || m.ride || m.through ? 5 : 3.1; if (many(w) && (!m.sub || hyp(q.x, q.z) > .3)) look(w, f, choice(w, f, q, R));
  const o = nearest(w, f);
  if (o) {
    const far = hyp(o.x - f.x, o.z - f.z), to = dirTo(f, o), free = hyp(q.x, q.z) <= .3;
    if (!safe(o) && far < R && (m.air || m.parry || m.sub || (aim && free) || Math.abs(wrap(to - want)) < 1.9)) f.face = to;
    // ลำโพงของคู่ต่อสู้อยู่ใกล้กว่าตัวเขา ให้หันไปตีลำโพง
    const it = KIT(o)?.bait?.(S, w, o, f); if (it && !m.parry) { const d = hyp(it.x - f.x, it.z - f.z), a = dirTo(f, it); if (d < 2 && d < far && Math.abs(wrap(a - want)) < 1.2) f.face = a; }
    // ร่างลวงของเขาอยู่ใกล้กว่าตัวจริง ก็หลงหันไปตีร่างลวง   ส่วนภาพเซลฟี่ต้องหันไปฉีกเอง
    if (o.fake && !m.parry && Math.abs(o.fake.y - f.y + rise(w, o.fake, f)) <= 1.5) { const d = hyp(o.fake.x - f.x, o.fake.z - f.z), a = dirTo(f, o.fake); if (d < 2 && d < far && Math.abs(wrap(a - want)) < 1.2) f.face = a; }
    if (o.snap && !m.parry && !free && Math.abs(o.snap.y - f.y + rise(w, o.snap, f)) <= 1.5) { const d = hyp(o.snap.x - f.x, o.snap.z - f.z), a = dirTo(f, o.snap); if (d < 2 && Math.abs(wrap(a - want)) < .7) f.face = a; }
    if (o.box?.st === 'set' && !m.parry && Math.abs(rise(w, o.box, f)) < 1) { const d = hyp(o.box.x - f.x, o.box.z - f.z), a = dirTo(f, o.box); if (d < 2 && d < far && Math.abs(wrap(a - want)) < 1.2) f.face = a; }
  }
  if (m.ult) { f.ult = 0; if (f.box) { f.box = null; emit(w, 'boxhome', { id: f.id }); } }
  if (m.air && m.drop) { f.vy = Math.max(f.vy, 3.2); }
  emit(w, 'swing', { id: f.id, move: id, lv: m.lv });
}
// จ่ายขีดก่อนออกท่า ไม่พอ = ท่าไม่ออก ไม่เสียจังหวะ และล้างปุ่มที่จำไว้ ท่าจะได้ไม่โผล่มาทีหลัง   how = 0 คือไม่คิด 'atk' คือท่าจากปุ่มตี
function pay(w, f, id, how) {
  if (!w.mana) return true; if (!how || how === 'atk') { f.pl = how ? 1 : 0; return true; }
  const n = price(f, id, how, slotsOf(f)) * PIP; if (f.mp < n) { if (how !== 'more') f.buf.skill = 0; emit(w, 'dry', { id: f.id, how }); return false; }
  f.mp -= n; f.pl = 0; return true;
}
// ถาม pick ของชิ้นนั้นโดยไม่ให้มันจดอะไรลง f.k จริง
const guess = (w, f, id, q) => { const k = f.k; if (k) f.k = { ...k }; const v = KIT(f)?.pick?.(S, w, f, id, q) || id; f.k = k; return v; };
// ตอนนี้ถ้ากดสกิล จะเป็นท่าไหน กี่ขีด (บอตกับหน้าจอถาม ไม่แตะโลก)   ต้องเรียงเหมือน choose
export function bill(w, f, q = NONE) {
  const s = slotsOf(f), air = f.st === 'jump', G = f.guardT < 9 || q.guard || f.st === 'lower', ran = f.st === 'run' || f.ran > 0, low = ['air', 'fall', 'ledge'].includes(f.st);
  if (f.item === 'glove' && myBall(w, f) || f.fake && !f.fake.used || (air || low) && f.snap || low) return { id: '', n: 0 };
  let how = air ? 'jskill' : G ? 'gskill' : ran && s.rskill ? 'rskill' : 'skill', id = air ? (f.item === 'cam' && !f.film ? s.jatk : s.jskill) : s[how]; if (!id) return { id: '', n: 0 };
  if (!air && !G) { if (f.item === 'cam' && !f.film) id = 'cl'; else if (how === 'skill' && id === 'us' && f.charge >= 3) id = 'uS'; } if (how === 'gskill' && f.ctr > 0 && MOVES[id].parry) id = MOVES[id].parry.to;
  id = guess(w, f, id, q); return { id, how, n: price(f, id, how, s) };
}
const begin = start, ONCE = { gj: 1, cj: 1 }; // ทิ้งร่างลวงและเซลฟี่ได้ครั้งเดียวต่อการลอยหนึ่งครั้ง
function choose(w, f, q, air) {
  const K = KIT(f), begin = (w, f, id, q, how) => { if (!pay(w, f, w.mana && how ? guess(w, f, id, q) : id, how)) return false; start(w, f, K?.pick?.(S, w, f, id, q) || id, q); return true; }, s = slotsOf(f), b = f.buf, G = f.guardT < 9 && s.gatk !== s.atk, ran = f.st === 'run' || f.ran > 0;
  const D = w.drop && b.atk > 0 && !G && DROP.verb(S, w, f, air); if (D && !(air && f.t < 0)) { pay(w, f, D.id, 0); start(w, f, D.id, q); return true; } // มือถือของอยู่: ปุ่มตีเป็นของชิ้นนั้น ปุ่มอื่นยังเป็นของเรา
  if (b.ult > 0 && f.ult >= 100 && !air) { b.ult = 0; begin(w, f, s.ult, q); return true; }
  const s0 = b.skill > 0 && f.item === 'glove' ? myBall(w, f) : null;
  if (s0) { if (s0.t < 10) return false; b.skill = 0; if (air) ballSwap(w, f, s0); else begin(w, f, 'gx', q); return !air; }
  if (b.skill > 0 && f.fake && !f.fake.used) { if (f.fake.t < 10) return false; b.skill = 0; if (air) fakeSwap(w, f); else begin(w, f, 'gk', q); return !air; }
  if (air && b.skill > 0 && f.snap) { if (f.snap.t < 10) return false; begin(w, f, 'cb', q); return true; }
  if (air && f.t < 0) return false; // เพิ่งโผล่จากการสลับร่าง ยังตั้งตัวไม่ทัน
  if (air && b.skill > 0 && ONCE[s.jskill] && (f.once || f.fake)) { b.skill = 0; return false; } // ใช้ไปแล้ว หรือร่างเก่ายังไม่หาย: ไม่มีอะไรเกิด
  if (air) { const id = b.skill > 0 ? (f.item === 'cam' && !f.film ? s.jatk : s.jskill) : b.atk > 0 ? s.jatk : 0; return !!id && begin(w, f, id, q, b.skill > 0 ? 'jskill' : 'atk'); }
  // กันแล้วสวน: ถ้าเพิ่งกันสำเร็จ ออกหมัดสวนได้ทันที
  if (G && (b.atk > 0 || b.skill > 0)) { const id = b.skill > 0 ? s.gskill : s.gatk; if (!begin(w, f, f.ctr > 0 && MOVES[id].parry ? MOVES[id].parry.to : id, q, b.skill > 0 ? 'gskill' : 0)) return false; f.ctr = 0; return true; }
  if (b.skill > 0) {
    if (f.item === 'cam' && !f.film) return begin(w, f, 'cl', q, 'skill');
    if (ran && s.rskill) return begin(w, f, s.rskill, q, 'rskill');
    if (s.skill === 'us' && f.charge >= 3) { f.charge = 0; return begin(w, f, 'uS', q, 'skill'); }
    return begin(w, f, s.skill, q, 'skill');
  }
  if (b.atk > 0) return begin(w, f, ran ? s.dash : s.atk, q, 'atk');
  return false;
}

/* ---------- หนึ่งตัวละคร หนึ่ง tick ---------- */
function stepFighter(w, f, q) {
  f.t++; if (w.mana && w.phase === 'fight') rest(f);
  for (const b of BUTTONS) if (f.buf[b] > 0) f.buf[b]--;
  for (const k of ['ctr', 'inv', 'port', 'stormT', 'ran']) if (f[k] > 0) f[k]--;
  if (f.mark > 0 && --f.mark === 0) f.markBy = -1;
  if (UP.pre(S, w, f, q)) return;
  const move = () => { f.x += f.vx / HZ; f.z += f.vz / HZ; UP.fence(w, f); }, ice = has(w, 'ice'), drag = k => { if (ice) k = 1 - (1 - k) * .22; f.vx *= k; f.vz *= k; }, g = GRAV * (has(w, 'moon') ? .42 : 1);
  const mag = Math.min(1, hyp(q.x, q.z)), ix = mag ? q.x / mag : 0, iz = mag ? q.z / mag : 0;
  const lost = () => !isRound(w) && rad(w, f.x, f.z) > w.R + 1.2 && (set(f, 'fall'), f.vy = 0, true); // แผ่นที่เกาะอยู่หายไปแล้ว
  const edge = () => rad(w, f.x, f.z) > w.R, clampEdge = () => hug(w, f);

  switch (f.st) {
    case 'idle': case 'walk': case 'run': {
      f.combo = 0; f.comboDmg = 0; f.once = 0;
      const B = frame(f), top = mag < .12 ? 0 : q.run ? B.run : (1.6 + 2.2 * mag) * B.walk, k = (ice ? (top ? .05 : .022) : top ? .24 : .3) * B.grip;
      f.vx += (ix * top - f.vx) * k; f.vz += (iz * top - f.vz) * k;
      if (top) f.face = wrap(f.face + wrap(Math.atan2(ix, iz) - f.face) * B.turn);
      const sp = hyp(f.vx, f.vz), st = sp < .4 ? 'idle' : sp > 4.7 ? 'run' : 'walk';
      if (st !== f.st) set(f, st); if (st === 'run') f.ran = 8; // ผ่อนจอยตอนเอื้อมไปกดปุ่ม ยังนับเป็นวิ่งอีกนิด
      const old = f.gait; f.gait += sp / HZ * (st === 'run' ? 2.35 : 3.3);
      if (st === 'run' && Math.floor(old / Math.PI) !== Math.floor(f.gait / Math.PI)) emit(w, 'step', { x: f.x, z: f.z, dx: f.vx, dz: f.vz });
      move(); if (st !== 'run' && !edge()) f.wasIn = true; if (st !== 'run') clampEdge();
      if (choose(w, f, q, false)) break;
      if (f.buf.jump > 0) { f.buf.jump = 0; set(f, 'jump'); f.vy = 8.4; emit(w, 'jump', { id: f.id, x: f.x, z: f.z }); }
      else if (q.guard && B.guard !== undefined) { if (B.guard) start(w, f, B.guard, q); }
      else if (q.guard) { set(f, 'guard'); f.didBlock = false; const o = many(w) ? danger(w, f, q) : nearest(w, f); if (o && hyp(o.x - f.x, o.z - f.z) < 6) f.face = dirTo(f, o); }
      break;
    }
    case 'jump': {
      if (UP.air(S, w, f, ix, iz, mag)) break;
      f.vx += ix * mag * .42; f.vz += iz * mag * .42; const s = hyp(f.vx, f.vz), most = UP.swift(f, frame(f).run); if (s > most) { f.vx *= most / s; f.vz *= most / s; }
      f.vy -= g / HZ; f.y += f.vy / HZ; move();
      if (choose(w, f, q, true)) break;
      if (f.y <= 0 && f.vy < 0 && !edge()) { f.y = 0; f.vy = 0; set(f, 'idle'); emit(w, 'land', { x: f.x, z: f.z, f: 4 }); }
      break;
    }
    case 'guard': {
      drag(.7); move(); clampEdge();
      const o = many(w) ? danger(w, f, q) : nearest(w, f); if (o && f.t < 6) f.face = dirTo(f, o);
      if (choose(w, f, q, false)) break;
      if (!q.guard && f.t >= 12) { f.didBlock ? set(f, 'idle') : set(f, 'lower'); }
      break;
    }
    // แตะกันแล้วย้ายนิ้วไปปุ่มถัดไปไม่ทัน ยังนับเป็นกัน+ปุ่มนั้น
    case 'lower': drag(.7); move(); if (f.t <= 9 && (f.buf.atk > 0 || f.buf.skill > 0)) { const h = f.buf.skill > 0 ? 'gskill' : 'gatk', id = slotsOf(f)[h]; if (pay(w, f, id, h === 'gskill' ? h : 0)) begin(w, f, id, q); break; } if (f.t >= 11) set(f, 'idle'); break; // กันแล้วไม่มีใครตี = เสียจังหวะ
    case 'atk': stepAttack(w, f, q, MOVES[f.move], { ix, iz, mag, move, drag, clampEdge, edge }); break;
    case 'hurt': case 'stun': drag(.88); move(); clampEdge(); // หมัดที่ไม่ได้ซัดให้ลอย ดันตกฉากไม่ได้
      if (f.t >= f.stun) set(f, 'idle'); break;
    case 'air': {
      if (f.buf.skill > 0 && f.fake && edge() && saved(w, f)) break; // ปลิวเลยขอบไปแล้ว สลับกับร่างลวงได้
      f.vy -= g / HZ; f.y += f.vy / HZ; f.vx += ix * mag * .13; f.vz += iz * mag * .13; move(); // ดันจอยฝืนตอนปลิวได้
      if (f.y <= 0 && f.vy < 0 && !edge()) {
        const v = -f.vy; f.y = 0; emit(w, 'land', { id: f.id, x: f.x, z: f.z, f: v, hurt: 1 });
        if (v > 5.5 && f.bounce < 1 && f.hp > 0) { f.bounce++; f.vy = v * .34; drag(.55); } else { f.vy = 0; set(f, 'down'); }
      }
      break;
    }
    case 'down': drag(.86); move(); clampEdge(); if (f.hp <= 0) { if (f.t === 1) eliminate(w, f, 'ko'); } else if (f.t > 24) set(f, 'rise'); break;
    case 'rise': f.vx = f.vz = 0; if (f.t > 24) { set(f, 'idle'); f.inv = 14; } break;
    case 'fall': {
      if (f.buf.skill > 0 && saved(w, f)) break;
      f.vy -= GRAV / HZ; f.y += f.vy / HZ; drag(.96); move();
      const [ex, ez] = f.y < -.9 && !f.ledge && f.hp > 0 && rad(w, f.x, f.z) < w.R + 3.2 ? rim(w, f.x, f.z, .28) : [99, 99]; if (hyp(ex - f.x, ez - f.z) < 3.3) { f.ledge = 1; [f.x, f.z] = [ex, ez]; f.y = -1.18; f.vx = f.vy = f.vz = 0; f.face = inward(w, f.x, f.z); set(f, 'ledge'); emit(w, 'grab', { id: f.id, x: f.x, z: f.z }); }
      else if (f.y < -7) eliminate(w, f, 'fall');
      break;
    }
    case 'ledge': { if (lost()) break; if (f.buf.skill > 0 && f.t > 6 && saved(w, f)) break; [f.x, f.z] = rim(w, f.x, f.z, .28); if ((f.t > 14 && (f.buf.jump > 0 || f.buf.atk > 0)) || f.t > 60) { f.buf.jump = f.buf.atk = 0; set(f, 'climb'); } break; }
    case 'climb': { const u = f.t / 16; [f.x, f.z] = rim(w, f.x, f.z, .28, Math.max(0, u - .4) * 2.1); f.y = Math.min(0, -1.18 + u * 1.7); if (f.t >= 16) { f.y = 0; f.inv = 30; set(f, 'idle'); } break; }
    case 'spawn': f.vy -= GRAV / HZ; f.y += f.vy / HZ; if (f.y <= 0) { f.y = 0; emit(w, 'land', { x: f.x, z: f.z, f: 14, spawn: 1 }); set(f, 'rise'); } break;
    case 'win': if (w.phase === 'fight' && f.t >= 50) set(f, 'idle'); break;
  }
  if (!isRound(w) && f.y > 0 && f.y < .2 && ['idle', 'walk', 'run', 'guard', 'lower'].includes(f.st)) f.y = 0; // โดนตีตอนเท้าเกือบแตะพื้น หายมึนแล้วต้องเหยียบพื้น ไม่งั้นลอยค้างเหนือรูไม่มีวันตก   ลานกลมก็เป็นได้แต่ยังไม่แก้ ผลจะได้เท่าเดิมทุกบิต
  UP.fence(w, f);
  if (edge() && f.y <= 0 && !['fall', 'ledge', 'climb'].includes(f.st) && !f.out && !(f.st === 'atk' && MOVES[f.move].reel)) { f.vy = Math.min(f.vy, 0); set(f, 'fall'); emit(w, 'slip', { id: f.id, x: f.x, z: f.z }); }
}

function stepAttack(w, f, q, m, u) {
  const fx = Math.sin(f.face), fz = Math.cos(f.face);
  // กดตีกับกันแทบพร้อมกัน แต่ตีไปถึงก่อน ก็ยังนับเป็นกัน+ตี
  if (q.guard && f.t <= 6 && !f.hits.length) { const s = slotsOf(f), to = f.move === s.atk ? s.gatk : f.move === s.skill ? s.gskill : 0; if (to && to !== f.move && pay(w, f, to, to === s.gatk ? 0 : 'more')) { begin(w, f, to, q); return; } }
  // นวมกดค้าง: มีคนติดตราอยู่สลับที่ทันที ไม่มีก็ปล่อยลูกวาร์ป
  if (f.move === 'gs' && f.t === 12 && f.held && pay(w, f, 'gb', 'more')) { begin(w, f, w.f.some(o => o.mark > 0 && o.markBy === f.id && !o.out) ? 'gh' : 'gb', q); f.t = 4; return; }
  if (m.hold && f.t === 12 && f.held && (!MOVES[m.hold].pull || shaded(w, f)) && (!m.kit || (KIT(f).hold?.(S, w, f, m) ?? true)) && pay(w, f, m.hold, 'more')) { begin(w, f, m.hold, q); f.t = 4; return; }
  if (f.landed) { u.drag(.7); u.move(); u.clampEdge(); if (f.t >= m.len) { f.landed = false; set(f, 'idle'); } return; }
  if (m.kit && KIT(f)?.act?.(S, w, f, q, m, u)) return; if (m.thing && w.drop && DROP.act(S, w, f, m)) return;
  if (m.air) {
    if (m.float) {                                   // ร่มลอยตัว: ตกช้าและบังคับทิศได้
      f.vy = f.t < 10 ? 3 : Math.max(f.vy - .35, -1.15); f.vx += u.ix * u.mag * .5; f.vz += u.iz * u.mag * .5; u.drag(.94);
      if (f.t > 12 && f.buf.atk > 0) { begin(w, f, slotsOf(f).jatk, q); return; }
      if (f.hits.length && f.t % m.multi === 0) f.hits = [];
    } else if (m.drop) {
      u.drag(.85); if (f.t >= m.from) f.vy = -17; else f.vy = 1.6;
    }
    if (m.reel) return reelIn(w, f, m);
    if (m.decoy) {                                   // ย่อตัวกลางอากาศ แล้วถีบร่างลวงออกไปตามทิศที่ดันก้าน ไม่ดัน = ทิ้งตัวลงตรงๆ
      f.once = 1; if (f.t < m.from) { u.drag(.8); f.vy = Math.max(f.vy, .8); }
      if (f.t === m.from) { f.fake = { x: f.x, y: f.y, z: f.z, vy: 0, face: f.face, t: 0, len: FAKE, used: 0, pose: 0 }; const go = u.mag > .3; f.vx = go ? u.ix * 7.5 : 0; f.vz = go ? u.iz * 7.5 : 0; f.vy = go ? 3.6 : -6; emit(w, 'fake', { id: f.id, x: f.x, y: f.y, z: f.z, dx: f.vx, dz: f.vz }); }
    }
    if (m.selfie) {
      f.once = 1; if (f.t <= m.from) { u.drag(.82); f.vy = Math.max(f.vy * .8, .4); }
      if (f.t === m.from && f.film > 0) { f.film--; f.snap = { x: f.x, y: f.y, z: f.z, face: f.face, t: 0, len: SNAP }; emit(w, 'snap', { id: f.id, x: f.x, y: f.y, z: f.z }); }
    }
    if (!m.float && !(m.drop && f.vy < -14)) f.vy -= GRAV / HZ;
    f.y += f.vy / HZ; u.move();
    if (f.y <= 0 && !u.edge()) {
      f.y = 0; f.vy = 0;
      if (m.drop && f.t >= m.from) { emit(w, 'slam', { id: f.id, move: m.id, x: f.x, z: f.z }); tryHit(w, f, m); if (f.stop) f.stop = Math.min(f.stop, 5); }
      else emit(w, 'land', { x: f.x, z: f.z, f: 4 });
      f.stun = m.land || 6; f.vx *= .3; f.vz *= .3; set(f, 'recover');
      f.st = 'atk'; f.t = m.len - f.stun;                // ค้างท่าลงพื้นไว้ให้โดนลงโทษได้
      f.landed = true;
    } else if (f.t >= m.len) set(f, 'jump');
    return;
  }
  if (m.parry) { u.drag(.7); u.move(); if (f.t >= m.len) set(f, 'idle'); return; }

  if (m.ride) {
    if (f.t < 8) u.drag(.8); else if (f.t <= m.to) { if (u.mag > .2) f.face = wrap(f.face + Math.max(-.045, Math.min(.045, wrap(Math.atan2(u.ix, u.iz) - f.face)))); f.vx = Math.sin(f.face) * m.ride; f.vz = Math.cos(f.face) * m.ride; } else u.drag(.86);
  } else if (m.through) {
    if (f.t < 10) u.drag(.7); else if (f.t <= 22) { f.vx = fx * 21; f.vz = fz * 21; } else u.drag(.4);
    if (f.t === 10) emit(w, 'rift', { x: f.x, y: 1, z: f.z }); if (f.t === 23) { emit(w, 'rift', { x: f.x, y: 1, z: f.z }); const o = nearest(w, f); if (o) f.face = dirTo(f, o); }
  } else if (m.glide) {
    if (f.t < 9) u.drag(.75); else if (f.t <= 24) { const a = u.mag > .3 ? Math.atan2(u.ix, u.iz) : f.face; f.vx = Math.sin(a) * m.glide; f.vz = Math.cos(a) * m.glide; } else u.drag(.78);
  } else if (m.step && f.t <= m.from + 1) {
    const o = nearest(w, f), late = m.from > 16, wait = late && f.t < m.from - 6; let v = wait ? -.4 : m.step;
    if (o && !safe(o)) {
      const ahead = (o.x - f.x) * fx + (o.z - f.z) * fz, side = Math.abs((o.x - f.x) * fz - (o.z - f.z) * fx);
      if (side < .9 && ahead > 0 && !wait) v = Math.max(-1, Math.min(m.lv === 1 ? 11 : 16, (ahead - m.reach * .86) * HZ / Math.max(1, m.from - f.t + 1)));
    }
    // ร่างลวงหรือภาพที่ขวางอยู่ก่อนถึงตัว: หยุดแรงพุ่งไว้ตรงนั้น ไม่เลยผ่านไปก่อนหมัดออก
    if (!wait) for (const p of w.f) if (p !== f && (p.fake || p.snap)) for (const h of [p.fake, p.snap]) if (h && h.t > 5 && Math.abs(h.y - f.y + rise(w, h, f)) <= 1.5) {
      const a = (h.x - f.x) * fx + (h.z - f.z) * fz, b = o && !safe(o) ? (o.x - f.x) * fx + (o.z - f.z) * fz : 9;
      if (Math.abs((h.x - f.x) * fz - (h.z - f.z) * fx) < .7 && a > 0 && a < 3 && (b < 0 || b > (h === p.fake ? a : 3))) v = Math.max(-1, Math.min(v, (a - m.reach * .7) * HZ / Math.max(1, m.from - f.t + 1)));
    }
    f.vx = fx * v; f.vz = fz * v;
  } else u.drag(.8);
  u.move(); if (!m.ride) u.clampEdge();

  if (m.warp && f.t === m.from) { const mine = o => o.mark > 0 && o.markBy === f.id && !o.out, T = nearest(w, f), o = T && mine(T) ? T : w.f.find(mine); if (o && !['fall', 'ledge', 'climb', 'rise'].includes(o.st)) { swap(w, f, o); const g = o.st === 'guard'; o.mark = 0; o.markBy = -1; if (!g && o.y < .1 && o.st !== 'down') { set(o, 'hurt'); o.stun = 22; o.react = 'spin'; } f.face = dirTo(f, o); } else emit(w, 'fizz', { x: f.x, z: f.z }); }
  // คนยิงหันตามเป้าระหว่างง้าง แล้วล็อกทิศก่อนยิง 0.1 วินาที เดินเฉียงตอนนั้นจึงหลบได้
  if ((m.shot && f.t < m.from - 6) || (m.flash && f.t < m.from - 9)) { const o = nearest(w, f); if (o) { const a = wrap(dirTo(f, o) - f.face); if (Math.abs(a) < 1.6) f.face = wrap(f.face + Math.max(-.09, Math.min(.09, a))); } }
  if (m.ult && f.t === m.from) m.kit ? KIT(f).cast(S, w, f) : cast(w, f, m.ult);
  if (m.shot && f.t === m.from) { w.shots.push({ n: ++w.shotN, by: f.id, move: m.id, x: f.x + fx * .9, z: f.z + fz * .9, dx: fx, dz: fz, t: 0, k: 1, port: 0, hits: [] }); f.vx = -fx * (m.lv > 2 ? 5 : 2); f.vz = -fz * (m.lv > 2 ? 5 : 2); emit(w, 'shot', { id: f.id, move: m.id, x: f.x + fx * .9, z: f.z + fz * .9, dx: fx, dz: fz }); }
  if (m.id === 'gx' && f.t === m.from) { const s = myBall(w, f); if (s) ballSwap(w, f, s); else emit(w, 'fizz', { x: f.x, z: f.z }); }
  if (m.id === 'gk' && f.t === m.from) { if (f.fake && !f.fake.used) { fakeSwap(w, f); return; } emit(w, 'fizz', { x: f.x, z: f.z }); }
  if (m.flash && f.t === m.from) flash(w, f, m, fx, fz);
  if (m.pull && f.t === m.from) { const o = shaded(w, f); if (o) pull(w, f, o); else emit(w, 'click', { id: f.id }); }
  if (m.reload && f.t === m.from) { f.film = FILM; emit(w, 'reload', { id: f.id }); }
  if (m.cut && f.t === m.from && f.film > 0) { f.film--; f.cut = { x: f.x, z: f.z, face: f.face, t: 0 }; emit(w, 'cut', { id: f.id, x: f.x, z: f.z }); }
  if (m.toss && f.t === m.from && !f.box) f.box = { st: 'fly', t: 0, x: f.x + fx * .5, y: 1.2, z: f.z + fz * .5, vx: fx * 7.4, vy: 4.2, vz: fz * 7.4, hot: 1, hits: [] };
  if (m.recall && f.t === m.from && f.box && f.box.st !== 'back') { Object.assign(f.box, { st: 'back', t: 0, hot: 1, hits: [] }); emit(w, 'boxback', { id: f.id, x: f.box.x, z: f.box.z }); }

  const landed = f.hits.length > 0 && !f.blocked, end = m.len + f.blocked;
  if (f.t >= (landed ? m.next : end)) {
    if (landed && m.chain && f.buf.atk > 0) return begin(w, f, m.chain, q);
    if (f.buf.jump > 0 && landed) { set(f, 'idle'); return; }
    if (landed && (f.buf.skill > 0 || f.buf.atk > 0)) { f.st = 'idle'; if (choose(w, f, q, false)) return; f.st = 'atk'; }
  }
  if (f.t >= end) set(f, 'idle');
}

/* ---------- โดนหรือไม่โดน ---------- */
function tryHit(w, f, m) {
  if (m.parry || !m.reach || f.landed || f.t < m.from || f.t > m.to) return;
  if (m.drop && f.y > (m.id === 'sd' ? .2 : 1.6)) return;
  // หมัดที่ต่อยเข้าประตูมิติจะไปโผล่ที่อีกบาน
  const from = [[f.x, f.z, f.face]]; if (w.gates && m.shape !== 'round') { const p = through(w, f); if (p) from.push(p); }
  // ตีลำโพงที่วางอยู่ ให้กระเด็นกลับไปหาเจ้าของ
  for (const o of w.f) if (o !== f && o.box?.st === 'set' && Math.abs(rise(w, o.box, f)) < 1) { const dx = o.box.x - f.x, dz = o.box.z - f.z, fx = Math.sin(f.face), fz = Math.cos(f.face), a = dx * fx + dz * fz; if (hyp(dx, dz) < m.reach + .5 && (m.shape === 'round' || (a > -.1 && Math.abs(dx * fz - dz * fx) < m.side + .15))) { Object.assign(o.box, { st: 'back', t: 0, hot: 0 }); f.stop = Math.max(f.stop, 4); emit(w, 'boxhit', { id: f.id, to: o.id, x: o.box.x, y: .5, z: o.box.z, dx: fx, dz: fz }); } }
  // ตีโดนป้ายหลอก ป้ายแตกใส่คนตี   ป้ายบังได้เฉพาะตอนอยู่หน้าเจ้าของ ถ้าเจ้าของยืนอยู่หน้าป้ายเอง ก็โดนตีไปตรงๆ
  for (const o of w.f) if (o !== f && o.cut?.t > 8 && Math.abs(rise(w, o.cut, f)) < 1) { const dx = o.cut.x - f.x, dz = o.cut.z - f.z, fx = Math.sin(f.face), fz = Math.cos(f.face), a = dx * fx + dz * fz; if (f.hits.includes(o.id) || (!safe(o) && hyp(o.x - f.x, o.z - f.z) < Math.min(hyp(dx, dz), m.reach + BODY))) continue; if (hyp(dx, dz) < m.reach + .4 && (m.shape === 'round' || (a > -.1 && Math.abs(dx * fz - dz * fx) < m.side))) { boom(w, o); if (f.st !== 'atk') return; } }
  // ฟาดร่างลวง = โดนตราแปะหน้า   ฟาดภาพเซลฟี่ = ฉีกทิ้ง
  for (const o of w.f) if (o !== f && (o.fake || o.snap)) {
    const fx = Math.sin(f.face), fz = Math.cos(f.face), on = q => { if (!q || q.t < 6 || Math.abs(q.y - f.y + rise(w, q, f)) > (m.drop || m.float ? 3 : 1.5)) return false; const dx = q.x - f.x, dz = q.z - f.z, a = dx * fx + dz * fz; return hyp(dx, dz) < m.reach + BODY && (m.shape === 'round' || (a > -.1 && Math.abs(dx * fz - dz * fx) < m.side + .1)); };
    if (on(o.snap)) rip(w, o, f); if (on(o.fake)) { popFake(w, o, f); if (f.st !== 'atk') return; }
  }
  for (const o of w.f) if (o !== f && !o.out && KIT(o)?.touch) { const fx = Math.sin(f.face), fz = Math.cos(f.face), arc = (x, z, r = .4) => { const dx = x - f.x, dz = z - f.z, a = dx * fx + dz * fz; return hyp(dx, dz) < m.reach + r && (m.shape === 'round' || (a > -.1 && Math.abs(dx * fz - dz * fx) < m.side + r * .4)); }; KIT(o).touch(S, w, o, f, m, arc); if (f.st !== 'atk') return; }
  for (const o of w.f) {
    if (o === f || safe(o) || f.hits.includes(o.id) || Math.abs(o.y - f.y + rise(w, o, f)) > (m.drop || m.float ? 3 : 1.5) || rise(w, o, f) && o.y - f.y + rise(w, o, f) > 1.5) continue; // จากชั้นล่างตีทะลุขึ้นไปไม่ได้
    for (const [px, pz, face] of from) {
      const fx = Math.sin(face), fz = Math.cos(face), B = size(o), dx = o.x - px, dz = o.z - pz, d = hyp(dx, dz), ahead = dx * fx + dz * fz, side = Math.abs(dx * fz - dz * fx);
      const ok = m.shape === 'round' ? d < m.reach + B : m.shape === 'cone' ? d < m.reach + B && (d < .9 || Math.abs(wrap(Math.atan2(dx, dz) - face)) < m.ang) : ahead > -.1 && ahead < m.reach + B && side < m.side + (B - BODY);
      if (!ok || !open(w, px, pz, o.x, o.z)) continue;
      f.hits.push(o.id); const r = d || 1; land(w, f, o, m, m.shape ? dx / r : fx, m.shape ? dz / r : fz); break;
    }
  }
}
// far = โดนจากของที่ปล่อยไว้ (คลื่น ลำโพง จังหวะ) คนปล่อยจึงไม่หยุดและไม่กระเด้ง
function land(w, f, o, m, dx, dz, far) {
  if (m.kit) m = KITS[m.kit].tune?.(S, w, f, o, m) || m;
  const front = Math.abs(wrap(Math.atan2(-dx, -dz) - o.face)) < 1.75, P = o.st === 'atk' && MOVES[o.move].parry;
  const at = { x: o.x - dx * .28, y: Math.max(.5, o.y + m.y), z: o.z - dz * .28, dx, dz, id: f.id, to: o.id, move: m.id };
  if (!far && P && o.t <= P.win && front && (m.kind === 'light' || P.heavy)) {
    emit(w, 'parry', { ...at, by: o.move }); gain(o, 14); if (w.mana) { earn(o, 'parry'); o.pl = 0; } f.mark = 0; look(w, o, f);
    if (P.swap) swap(w, o, f); KIT(o)?.parried?.(S, w, o, f, m);
    f.vx = f.vz = 0; if (f.y > 0) { if (!UP.isTall(w)) f.y = 0; f.vy = 0; } f.landed = false; set(f, 'hurt'); f.stun = 34; f.react = 'headL'; f.combo = 0;
    o.face = dirTo(o, f); begin(w, o, P.to, NONE); f.stop = o.stop = 7; return;
  }
  if (o.st === 'guard' && o.t >= 2 && front) {
    if (m.kind === 'light') {
      o.didBlock = true; o.ctr = 26; if (!far) f.blocked = 9; gain(o, 6); if (w.mana) earn(o, 'block'); KIT(o)?.block?.(S, w, o, f, m); if (o.item === 'umb') { o.charge = Math.min(3, o.charge + 1); if (o.charge === 3) emit(w, 'charged', { id: o.id }); }
      o.vx = dx * 3; o.vz = dz * 3; o.stop = 4; if (!far) { f.vx = -dx * 3; f.vz = -dz * 3; f.stop = 4; } emit(w, 'block', at); return;
    }
    emit(w, 'break', at);
  }
  if (w.drop && DROP.meet(S, w, f, o, m, dx, dz, far)) return;
  const broke = o.st === 'guard' && front;
  o.combo++; const cap = o.combo >= MAX_COMBO;
  let dmg = Math.max(1, Math.round(m.dmg * (broke ? .6 : 1) * Math.max(.5, 1.1 - o.combo * .1) * (has(w, 'glass') ? 2.2 : 1)));
  if (m.thing) dmg = Math.min(dmg, spare(w, o)); // ของที่เก็บได้น็อกใครไม่ได้ ต้องปิดเอง
  if (!w.practice && !has(w, 'sumo')) o.hp = Math.max(0, o.hp - dmg * bite(w)); o.comboDmg += dmg; f.dealt += dmg;
  gain(f, dmg * 1.7 * bite(w)); gain(o, dmg * 1.2 * bite(w)); // อัลติเต็มตามหลอดที่หายไป
  const ko = o.hp <= 0, lv = ko ? 4 : m.lv, stop = ticks(STOP_MS[lv]); if (!far) f.stop = Math.max(f.stop, stop); o.stop = stop; o.landed = false;
  if (!ko && !m.thing && KIT(o)?.shrug?.(S, w, f, o, m, dmg)) { o.combo = 0; emit(w, 'hit', { ...at, lv: 1, ko, dmg, combo: 1, react: m.react, up: 0, stop, broke, tough: 1 }); if (m.kit) KITS[m.kit].hit?.(S, w, f, o, m, { ko, lv, dmg, far: !!far, broke }); KIT(o)?.hurt?.(S, w, o, f, m, { ko, lv, dmg }); return; }
  const air = o.y > .1 || o.st === 'air';
  // ยิ่งเจ็บยิ่งปลิวไกล: ต้นยกจึงไม่ตกฉากง่าย ปลายยกโดนทีเดียวอาจร่วง
  let up = UP.lift(w, o, m), push = m.push * (m.up ? fly(w, 1 - o.hp / HP) : 1); if (air) up = Math.max(up, 5.6); if (cap) { up = Math.max(up, 5); push = Math.max(push, 4.5); } if (m.leap) { up = 3; push = UP.SLAM; } if (ko) { up = Math.max(up, 7.5); push = Math.max(push, 11); }
  if (has(w, 'sumo') && push > 1) push = Math.min(15, push * (up ? 1.75 : 1.5)); // ตีไม่เจ็บแต่ปลิวไกล
  if (UP.isTall(w)) [dx, dz, push] = UP.aimed(w, f, o, m, dx, dz, push, up);
  o.face = Math.atan2(-dx, -dz); o.vx = dx * push; o.vz = dz * push; o.react = m.react;
  if (up && !cap && !ko) UP.launched(w, f, o, m); if (up) { set(o, 'air'); o.vy = up; o.y = Math.max(o.y, .05); o.bounce = 0; }
  else if (broke) { set(o, 'stun'); o.stun = 46; }
  else { set(o, 'hurt'); o.stun = m.stun; }
  if (w.mana && f.pl && !far && !m.thing) earn(f, 'hit');
  if (m.film) f.film = Math.min(FILM, f.film + 1);
  if (m.shade && !ko && !o.shade?.hot) stamp(w, f, o, m.shade);
  if (m.mark && !ko) { o.mark = m.mark; o.markBy = f.id; }
  emit(w, 'hit', { ...at, lv, ko, dmg, combo: o.combo, react: m.react, up, stop, broke });
  if (m.kit) KITS[m.kit].hit?.(S, w, f, o, m, { ko, lv, dmg, far: !!far, broke }); KIT(o)?.hurt?.(S, w, o, f, m, { ko, lv, dmg });
  if (m.swap && !ko) { swap(w, f, o); f.face = dirTo(f, o); o.face = dirTo(o, f); }
}
const cost = (w, f, n) => { if (!w.practice) f.hp = Math.max(Math.min(1, f.hp), f.hp - n * bite(w)); }; // เจ็บแต่ไม่น็อก เช่นของตัวเองย้อนใส่
const spare = (w, o) => Math.floor(Math.max(0, o.hp - 1) / bite(w)); // โดนได้อีกกี่แต้ม (เลขในตารางท่า) ให้เหลือพลังอย่างน้อย 1
const gain = (f, v) => { f.ult = Math.min(100, f.ult + v); };
function swap(w, a, b) {
  emit(w, 'swap', { a: a.id, b: b.id, ax: a.x, ay: a.y, az: a.z, bx: b.x, by: b.y, bz: b.z });
  [a.x, b.x] = [b.x, a.x]; [a.z, b.z] = [b.z, a.z]; UP.put(w, a); UP.put(w, b); a.serial++; b.serial++;
}

// ลูกวาร์ป: สลับทั้งที่ยืนและความสูง เจ้าของที่กำลังร่วงจึงรอด แล้วคนโดนลูกร่วงแทน
const myBall = (w, f) => w.shots.find(s => s.by === f.id && s.move === 'gb');
function trade(w, f, o, m, dx, dz) {
  if (f.out) return; const low = ['fall', 'ledge', 'climb'].includes(f.st), fy = f.y, fv = Math.min(0, f.vy), oy = o.y;
  land(w, f, o, m, dx, dz, true); if (o.hp <= 0) return; if (o.st === 'stun') o.stun = 26;
  swap(w, f, o); f.y = oy; o.y = fy;
  if (low) { set(o, 'fall'); o.vx = o.vz = 0; o.vy = fv; } else if (fy > .05) { set(o, 'air'); o.vy = fv; o.bounce = 0; }
  if (low || fy > .05 || oy > .05) { f.vx = f.vz = f.vy = 0; f.landed = false; set(f, oy > .05 ? 'jump' : 'idle'); }
  f.face = dirTo(f, o); o.face = dirTo(o, f); emit(w, 'traded', { id: f.id, to: o.id, x: f.x, z: f.z, save: low ? 1 : 0, oops: rad(w, f.x, f.z) > w.R ? 1 : 0 });
}
// กดซ้ำ: เจ้าของไปอยู่ตรงลูก ลูกมาอยู่ที่เดิมของเจ้าของแล้ววิ่งต่อ ถ้าลูกเลยขอบไปแล้วก็ร่วงเอง
function ballSwap(w, f, s) {
  const x = f.x, z = f.z; emit(w, 'ballswap', { id: f.id, x, y: f.y, z, x2: s.x, z2: s.z, jump: 1, oops: rad(w, s.x, s.z) > w.R ? 1 : 0 });
  if (UP.isTall(w)) { const h = s.h, y = f.h + f.y; f.h = UP.base(w, s.x, s.z); f.y = Math.max(f.y > 0 ? .06 : 0, h - f.h); s.h = y; }
  f.x = s.x; f.z = s.z; s.x = x; s.z = z; s.hits = []; f.serial++; const o = nearest(w, f); if (o) f.face = dirTo(f, o);
}

/* ---------- ร่างลวงของนวม กับภาพเซลฟี่ของกล้อง ---------- */
export const FAKE = 150, SNAP = 180, LATE = 12; // LATE = โผล่จากการสลับแล้วกี่ tick ถึงออกท่าได้ เขาจึงมีเวลาเห็น
// หลุดขอบไปแล้วแต่เตรียมทางไว้: นวมสลับกับร่างลวง กล้องกลับเข้าภาพ
function saved(w, f) {
  if (f.hp <= 0) return false;
  if (f.fake && !f.fake.used && f.fake.t >= 10) { f.buf.skill = 0; fakeSwap(w, f); return true; }
  if (f.snap && f.snap.t >= 10) { begin(w, f, 'cb', NONE); return true; }
  return false;
}
// สองร่างแลกที่กันทั้งตำแหน่งและความสูง ร่างลวงที่เหลืออยู่ตรงเราเดิมยังหลอกให้ตีได้อีกพัก แล้วร่วงแทนเราถ้าตรงนั้นไม่มีพื้น
function fakeSwap(w, f) {
  const k = f.fake, { x, y, z } = f, low = rad(w, x, z) > w.R; emit(w, 'fakeswap', { id: f.id, x, y, z, x2: k.x, y2: k.y, z2: k.z, jump: 1, save: low && rad(w, k.x, k.z) <= w.R ? 1 : 0, oops: rad(w, k.x, k.z) > w.R ? 1 : 0 });
  f.x = k.x; f.y = Math.max(.06, k.y); f.z = k.z; UP.put(w, f); f.vx = f.vz = 0; f.vy = 2.6; f.landed = false; f.combo = 0; f.once = 1; set(f, 'jump'); f.t = -LATE;
  Object.assign(k, { x, y, z, vy: 0, face: f.face, used: 1, len: Math.max(k.len, k.t + 70), pose: low ? 2 : y > .1 ? 0 : 1 }); const o = nearest(w, f); if (o) f.face = dirTo(f, o);
}
function popFake(w, f, o) {
  const k = f.fake; f.fake = null; emit(w, 'fakepop', { id: f.id, to: o.id, x: k.x, y: k.y, z: k.z });
  o.mark = 180; o.markBy = f.id; const a = dirTo(k, o); o.vx = Math.sin(a) * 3; o.vz = Math.cos(a) * 3; o.landed = false; if (o.y > .1) { o.vy = 3; set(o, 'jump'); } else { set(o, 'hurt'); o.stun = 18; o.react = 'headL'; } o.stop = 5;
}
function rip(w, f, o) { const s = f.snap; f.snap = null; gain(o, 8); o.stop = Math.max(o.stop, 4); emit(w, 'rip', { id: f.id, to: o.id, x: s.x, y: s.y, z: s.z }); }
// โดนดูดกลับเข้าภาพ: ระหว่างทางโดนตีไม่ได้ แต่ถ้าภาพโดนฉีกก่อนถึง ก็ร่วงตรงนั้น
function reelIn(w, f, m) { // จับใครติดเฟรมได้ = ภาพดี ได้ฟิล์มคืนหนึ่งใบ
  const s = f.snap; if (!s) { f.vx = f.vz = 0; f.vy = 0; if (rad(w, f.x, f.z) > w.R && f.y <= 0) set(f, 'fall'); else { f.y = Math.max(f.y, .06); set(f, 'jump'); } return; }
  const n = m.from - f.t + 1; f.vx = f.vy = f.vz = 0; f.x += (s.x - f.x) / n; f.y += (s.y - f.y + rise(w, s, f)) / n; f.z += (s.z - f.z) / n; if (f.t < m.from) return;
  f.snap = null; emit(w, 'framed', { id: f.id, x: s.x, y: s.y, z: s.z }); f.y = Math.max(.06, f.y); f.vy = 3; f.combo = 0; f.once = 1; set(f, 'jump'); let got = 0;
  for (const o of foes(w, f)) { const dx = o.x - s.x, dz = o.z - s.z, d = hyp(dx, dz); if (d < FRAME && Math.abs(o.y - s.y + rise(w, o, s)) < 1.9 && !safe(o)) { const hp = o.hp; land(w, f, o, MOVES.cf, d > .05 ? dx / d : Math.sin(f.face), d > .05 ? dz / d : Math.cos(f.face), true); if (o.hp < hp && !got) { got = 1; f.film = Math.min(FILM, f.film + 1); } } }
}
export const FRAME = 1.4; // ยืนใกล้ภาพกว่านี้ตอนเจ้าของกลับมา = อยู่ในเฟรม
function hung(w) {
  for (const f of w.f) for (const n of ['fake', 'snap']) {
    const q = f[n]; if (!q) continue; if (++q.t > q.len && !(n === 'snap' && f.st === 'atk' && f.move === 'cb')) { f[n] = null; emit(w, 'hungout', { id: f.id, x: q.x, y: q.y, z: q.z, snap: n === 'snap' ? 1 : 0 }); continue; }
    if (q.used) { const off = rad(w, q.x, q.z) > w.R; if (q.y > 0 || off) { q.vy -= GRAV / HZ; q.y += q.vy / HZ; if (q.y <= 0 && !off) { q.y = q.vy = 0; q.pose = 1; } } if (q.y < -7) { f[n] = null; continue; } }
    // โดนของที่ยิงมา: พังเหมือนกัน แต่ไม่มีหน้าใครให้แปะตรา
    const s = w.shots.find(s => s.by !== f.id && q.t > 6 && UP.over(w, q, s) <= MOVES[s.move].shot.over && !UP.under(w, q, s) && hyp(s.x - q.x, s.z - q.z) < .8); if (s) { f[n] = null; emit(w, n === 'snap' ? 'rip' : 'fakepop', { id: f.id, to: -1, x: q.x, y: q.y, z: q.z }); }
  }
}

/* ---------- อัลติ ---------- */
function cast(w, f, k) {
  if (k === 'photo') { if (many(w)) for (const o of w.f) if (o.shade?.hot) o.shade = null; w.photo = { t: 0, by: f.id }; for (const o of foes(w, f)) stamp(w, f, o, 999, 1); emit(w, 'pose', { id: f.id }); return; }
  if (k === 'beat') { w.beat = { t: 0, n: 4, by: f.id }; emit(w, 'concert', { id: f.id }); return; }
  if (k === 'storm') { const o = nearest(w, f) || f, [x, z] = isRound(w) ? [0, 0] : UP.isTall(w) ? inside(w, o.x, o.z, 1) : inside(w, (f.x + o.x) / 2, (f.z + o.z) / 2, 3); w.storm = { t: 0, len: 5 * HZ, by: f.id, x, z }; emit(w, 'storm', {}); return; } // ลานกลม: กลางสนามเสมอ  ฉากอื่น: ระหว่างเรากับคนที่เล็ง
  const o = nearest(w, f) || f, a = dirTo(f, o);
  const A = inside(w, f.x + Math.sin(a) * 1.9, f.z + Math.cos(a) * 1.9, 1), d = hyp(o.x - f.x, o.z - f.z);
  let B = inside(w, o.x + Math.sin(a) * 2.6, o.z + Math.cos(a) * 2.6, 1); if (hyp(B[0] - A[0], B[1] - A[1]) < 3 || d < .1) B = isRound(w) ? inside(w, -A[0] * 1.2 - Math.cos(a) * 3, -A[1] * 1.2 + Math.sin(a) * 3, 1) : inside(w, A[0] - Math.sin(a) * 5, A[1] - Math.cos(a) * 5, 1);
  w.gates = { t: 0, len: 8 * HZ, by: f.id, a: A, b: B, face: a }; emit(w, 'gates', { a: A, b: B });
}
function through(w, f) {
  const g = w.gates; for (const [p, q] of [[g.a, g.b], [g.b, g.a]]) { const dx = p[0] - f.x, dz = p[1] - f.z, d = hyp(dx, dz); if (d < 1.7 && Math.abs(rise(w, f, { x: p[0], z: p[1] })) < 1 && dx * Math.sin(f.face) + dz * Math.cos(f.face) > 0) return [q[0], q[1], f.face]; } return null;
}
function zones(w) {
  const g = w.gates, s = w.storm;
  if (g) {
    if (++g.t > g.len) { w.gates = null; emit(w, 'gone', {}); }
    else for (const f of w.f) { if (f.out || f.port > 0 || f.stop > 0 || ['ledge', 'climb', 'fall'].includes(f.st)) continue; for (const [p, q] of [[g.a, g.b], [g.b, g.a]]) if (hyp(f.x - p[0], f.z - p[1]) < .55 && f.y < 2 && Math.abs(rise(w, f, { x: p[0], z: p[1] })) < 1) { const v = hyp(f.vx, f.vz), k = v > .3 ? 1 / v : 0, dx = k ? f.vx * k : Math.sin(f.face), dz = k ? f.vz * k : Math.cos(f.face); emit(w, 'port', { id: f.id, x: f.x, z: f.z, x2: q[0], z2: q[1] }); f.x = q[0]; f.z = q[1]; UP.put(w, f); f.x += dx * .7; f.z += dz * .7; f.port = 40; f.serial++; break; } }
  }
  if (s) {
    if (++s.t > s.len) { w.storm = null; return; }
    for (const f of w.f) {
      if (f.out || f.stop > 0 || safe(f)) continue; const X = f.x - s.x, Z = f.z - s.z, r = hyp(X, Z) || .01, k = f.st === 'guard' ? .35 : 1, p = Math.min(1, s.t / 40) * (4.4 - Math.min(2, r * .22)) * k / HZ; if (r > GALE && !isRound(w) || Math.abs(rise(w, f, s)) > 1) continue;
      // ดูดเข้าและเหวี่ยงวน วิ่งหนีออกได้ แต่เดินหนีไม่พ้น   คนปล่อยก็โดนดูดและปลิวด้วย แต่เจ็บแค่ 4 และพายุตัวเองไม่ทำให้น็อก (ตกฉากยังตกได้)
      f.x += (-X / r * p) + (-Z / r) * p * .55; f.z += (-Z / r * p) + ((f.x - s.x) / r) * p * .55;
      if (r < 1.1 && f.stormT === 0 && f.st !== 'air' && s.t > 20) {
        const a = Math.atan2(f.x - s.x, f.z - s.z) + 1.2; f.stormT = 90; f.combo = 0; const own = f.id === s.by, dmg = own ? 4 : 10; if (!w.practice) f.hp = Math.max(own ? Math.min(1, f.hp) : 0, f.hp - dmg * bite(w)); const ko = f.hp <= 0, stop = ticks(STOP_MS[ko ? 4 : 3]);
        f.vx = Math.sin(a) * 6; f.vz = Math.cos(a) * 6; f.vy = 9.5; f.y = .1; f.react = 'launch'; f.bounce = 0; f.landed = false; set(f, 'air'); f.stop = stop;
        emit(w, 'hit', { x: f.x, y: 1.1, z: f.z, dx: Math.sin(a), dz: Math.cos(a), id: s.by, to: f.id, move: 'uu', lv: ko ? 4 : 3, ko, dmg, combo: 1, react: 'launch', up: 9, stop, zone: 1 });
      }
    }
  }
}

/* ---------- คลื่นเสียง ลำโพงในสนาม และจังหวะ ---------- */
export const PULSE = 2.3; // รัศมีที่ลำโพงกระแทกพื้น
const grounded = o => o.y < .25 && !safe(o) && o.st !== 'air';
function things(w) {
  w.shots = w.shots.filter(s => {
    const m = MOVES[s.move], S = m.shot, v = S.v * s.k / HZ; if (++s.t > S.len) return false;
    // ชนกำแพง: ลูกวาร์ปค้างอยู่ตรงนั้น ยังกดสลับไปหาได้   คลื่นดับ
    s.x += s.dx * v; s.z += s.dz * v; const W = inSolid(w, s.x, s.z); if (W >= 0) { if (S.ball) { s.x -= s.dx * v; s.z -= s.dz * v; } else { pelt(S_, w, W, s.dx, s.dz, m.lv > 2); return false; } } if (s.port > 0) s.port--; if (rad(w, s.x, s.z) > w.R + 2) return false;
    if (UP.flow(w, s)) { if (!S.ball) { emit(w, 'fizz', { x: s.x, z: s.z }); return false; } s.x -= s.dx * v; s.z -= s.dz * v; }
    if (w.gates && !s.port) for (const [p, q] of [[w.gates.a, w.gates.b], [w.gates.b, w.gates.a]]) if (hyp(s.x - p[0], s.z - p[1]) < .7) { s.x = q[0]; s.z = q[1]; if (UP.isTall(w)) s.h = UP.base(w, s.x, s.z); s.port = 30; emit(w, 'port', { id: -1, x: p[0], z: p[1], x2: q[0], z2: q[1] }); break; }
    const r = S.r + S.grow * s.t / S.len;
    for (const o of w.f) {
      if (o.id === s.by || s.hits.includes(o.id) || safe(o) || UP.over(w, o, s) > S.over || UP.under(w, o, s)) continue;
      const dx = o.x - s.x, dz = o.z - s.z; if (Math.abs(dx * s.dx + dz * s.dz) > .5 || Math.abs(dx * s.dz - dz * s.dx) > r + .2) continue;
      const P = o.st === 'atk' && MOVES[o.move].parry, front = Math.abs(wrap(Math.atan2(-s.dx, -s.dz) - o.face)) < 1.75, at = { x: s.x, y: 1, z: s.z, dx: s.dx, dz: s.dz, id: s.by, to: o.id };
      if (P && o.t <= P.win && front) {
        gain(o, 12);
        // ร่มหมุนส่งคลื่นกลับไปหาคนยิง ชิ้นอื่นแค่ปัดทิ้ง
        if (o.move === 'up') { const f = w.f[s.by], a = dirTo(o, f); Object.assign(s, { by: o.id, dx: Math.sin(a), dz: Math.cos(a), t: 0, k: 1.35, hits: [] }); emit(w, 'reflect', at); return true; }
        set(o, 'idle'); emit(w, 'absorb', at); return false;
      }
      s.hits.push(o.id); if (S.ball) { trade(w, w.f[s.by], o, m, s.dx, s.dz); return false; }
      land(w, w.f[s.by], o, m, s.dx, s.dz, true); if (!S.pierce) return false;
    }
    return true;
  });
  for (const f of w.f) if (f.box) stepBox(w, f, f.box);
  for (const f of w.f) if (!f.out) KIT(f)?.tick?.(S, w, f);
  shades(w); hung(w);
  const c = w.beat; if (c) {
    c.t++; if (c.t % BEAT === 0) {
      const n = c.t / BEAT, f = w.f[c.by], m = MOVES[n === c.n ? 'sB' : 'sb']; emit(w, 'beat', { n, last: n === c.n, id: c.by });
      for (const o of w.f) if (o !== f && !o.out && grounded(o)) { const a = dirTo(f, o); land(w, f, o, m, Math.sin(a), Math.cos(a), true); }
      if (n === c.n) w.beat = null;
    }
  }
}
function stepBox(w, f, b) {
  b.t++; const hit = (id, r) => { if (b.hot) for (const o of w.f) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || .01; if (o !== f && !b.hits.includes(o.id) && !safe(o) && d < r && Math.abs(o.y + .6 - b.y + rise(w, o, b)) < 1.1) { b.hits.push(o.id); const v = hyp(b.vx, b.vz) || 1; land(w, f, o, MOVES[id], b.vx / v, b.vz / v, true); } } };
  if (b.st === 'fly') {
    b.vy -= GRAV / HZ; b.x += b.vx / HZ; b.y += b.vy / HZ; b.z += b.vz / HZ; if (inSolid(w, b.x, b.z, .3) >= 0) { b.x -= b.vx / HZ; b.z -= b.vz / HZ; b.vx = b.vz = 0; } hit('st', .8);
    [b.x, b.z] = inside(w, b.x, b.z, .7); if (UP.toss(w, b)) { b.x -= b.vx / HZ; b.z -= b.vz / HZ; b.vx = b.vz = 0; }
    if (b.y <= 0) { b.y = 0; b.st = 'set'; b.t = 12; emit(w, 'boxset', { id: f.id, x: b.x, z: b.z }); }
  } else if (b.st === 'set') {
    if (b.t % BEAT === 0) {
      emit(w, 'pulse', { id: f.id, x: b.x, z: b.z });
      for (const o of w.f) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || .01; if (o !== f && !o.out && grounded(o) && d < PULSE && Math.abs(rise(w, o, b)) < 1) land(w, f, o, MOVES.sz, dx / d, dz / d, true); }
    }
    if (b.t > BEAT * 5 + 4 || rad(w, b.x, b.z) > w.R - .4) Object.assign(b, { st: 'back', t: 0, hot: 0 });
  } else {
    const dx = f.x - b.x, dz = f.z - b.z, d = hyp(dx, dz) || .01, v = Math.min(17, 5 + b.t * .9); b.vx = dx / d * v; b.vz = dz / d * v; b.x += b.vx / HZ; b.z += b.vz / HZ; UP.toss(w, b, 1); b.y += (f.y + .9 - b.y + rise(w, f, b)) * .2; hit('sr', .85);
    if (d < .6 || f.out) { f.box = null; emit(w, 'boxhome', { id: f.id }); }
  }
}

/* ---------- กล้อง: เงาค้าง ป้ายหลอก และภาพหมู่ ---------- */
export const COUNT = 48; // นับถอยหลังภาพหมู่ทีละ 0.8 วินาที
const shaded = (w, f) => { const mine = o => o.shade && o.shade.by === f.id && !o.shade.hot && !o.out, T = nearest(w, f); return T && mine(T) ? T : w.f.find(mine); };
function stamp(w, f, o, len, hot = 0) { const [x, z] = inside(w, o.x, o.z, .4); o.shade = { x, z, face: o.face, t: 0, len, by: f.id, arm: 0, hot }; emit(w, 'stamp', { id: f.id, to: o.id, x: o.shade.x, z: o.shade.z, hot }); }
// ดึงเจ้าตัวกลับไปที่เงา ถ้ากันอยู่จะแค่ย้ายที่ ไม่เสียจังหวะ
function toShade(w, f, o) { const s = o.shade, [x, z] = inside(w, s.x, s.z, .4); emit(w, 'pull', { id: f.id, to: o.id, x: o.x, y: o.y, z: o.z, x2: x, z2: z, hot: s.hot }); o.x = x; o.z = z; UP.put(w, o); o.vx = o.vz = 0; o.serial++; o.shade = null; }
function pull(w, f, o) {
  if (['fall', 'ledge', 'climb', 'rise', 'down'].includes(o.st)) { emit(w, 'click', { id: f.id }); return; }
  toShade(w, f, o); if (o.st !== 'guard' && o.y < 1.6 && o.st !== 'air') { o.y = 0; o.vy = 0; o.landed = false; set(o, 'hurt'); o.stun = 32; o.react = 'spin'; f.hits.push(o.id); cost(w, o, MOVES.ch.dmg); f.dealt += MOVES.ch.dmg; } f.face = dirTo(f, o);
}
function flash(w, f, m, fx, fz) {
  if (!f.film) return; f.film--; const F = m.flash; emit(w, 'flash', { id: f.id, x: f.x, z: f.z, dx: fx, dz: fz }); f.vx = -fx * 2; f.vz = -fz * 2;
  for (const o of foes(w, f)) {
    const dx = o.x - f.x, dz = o.z - f.z, a = dx * fx + dz * fz; if (a < 0 || a > F.len + BODY || Math.abs(dx * fz - dz * fx) > F.w + F.k * a + .25 || o.y - (UP.isTall(w) ? f.y : 0) + rise(w, o, f) > F.over || rise(w, o, f) + o.y - f.y < -2.4 || safe(o) || !open(w, f.x, f.z, o.x, o.z) || !UP.see(w, f, o)) continue;
    const P = o.st === 'atk' && MOVES[o.move].parry, front = Math.abs(wrap(Math.atan2(-fx, -fz) - o.face)) < 1.75, at = { x: o.x - fx * .5, y: 1, z: o.z - fz * .5, dx: fx, dz: fz, id: f.id, to: o.id };
    if (P && o.t <= P.win && front) {
      gain(o, 12); if (o.move === 'up') { emit(w, 'reflect', at); if (!safe(f)) land(w, o, f, { ...m, shade: 0 }, -fx, -fz, true); } else { set(o, 'idle'); emit(w, 'absorb', at); }
    } else land(w, f, o, m, fx, fz, true);
  }
}
function boom(w, f) {
  const c = f.cut; f.cut = null; emit(w, 'boom', { id: f.id, x: c.x, z: c.z });
  for (const o of foes(w, f)) { const dx = o.x - c.x, dz = o.z - c.z, d = hyp(dx, dz) || .01; if (d < 2.2 && o.y < 1.4 && Math.abs(rise(w, o, c)) < 1 && !safe(o)) land(w, f, o, MOVES.cx, dx / d, dz / d, true); }
}
function shades(w) {
  for (const o of w.f) {
    const s = o.shade; if (!s) continue; const d = hyp(o.x - s.x, o.z - s.z);
    if (++s.t > s.len || w.f[s.by].out || o.out) { o.shade = null; if (!o.out) emit(w, 'fade', { x: s.x, z: s.z }); continue; }
    // ออกห่างแล้วเดินกลับมาแตะเงาตัวเอง = ล้างเงาได้
    if (d > 1.3) s.arm = 1; else if (s.arm && d < .65 && o.y < .4 && !busy(o)) { o.shade = null; gain(o, 8); emit(w, 'wash', { id: o.id, x: s.x, z: s.z }); }
  }
  for (const f of w.f) {
    const c = f.cut; if (!c) continue; if (++c.t > 210 || rad(w, c.x, c.z) > w.R) { f.cut = null; emit(w, 'fade', { x: c.x, z: c.z }); continue; }
    const s = w.shots.find(s => s.by !== f.id && hyp(s.x - c.x, s.z - c.z) < .8 && !(UP.isTall(w) && Math.abs(s.h - UP.base(w, c.x, c.z)) > 1)); if (s) { f.cut = null; emit(w, 'fade', { x: c.x, z: c.z }); continue; }
    if (c.t > 14 && foes(w, f).some(o => o.y < 1 && Math.abs(rise(w, o, c)) < 1 && !safe(o) && hyp(o.x - c.x, o.z - c.z) < .75)) boom(w, f);
  }
  const p = w.photo; if (!p) return; const f = w.f[p.by]; p.t++;
  if (p.t % COUNT) return; const n = 3 - p.t / COUNT; emit(w, 'count', { n, id: p.by }); if (n) return;
  w.photo = null; for (const o of w.f) if (o.shade?.hot) { if (safe(o)) { o.shade = null; continue; } toShade(w, f, o); const a = dirTo(f, o); land(w, f, o, MOVES.cu2, Math.sin(a), Math.cos(a), true); }
}

/* ---------- ตกรอบ และตัดสินยก ---------- */
function eliminate(w, f, how) {
  if (f.out) return;
  if (w.practice) { emit(w, 'reset', { id: f.id }); const s = f.x > 0 ? -1 : 1, [x, z] = isRound(w) ? [s * 2, 0] : inside(w, s * 2, 0, 1); Object.assign(f, { x, z, y: 9, vx: 0, vz: 0, vy: -4, ledge: 0, combo: 0, mark: 0, shade: null, fake: null, snap: null, k: KIT(f)?.state?.() ?? null }); UP.put(w, f); set(f, 'spawn'); return; }
  if (many(w)) gone(w, f); f.out = true; f.k = KIT(f)?.state?.() ?? null; f.outBy = how; emit(w, 'out', { id: f.id, how, x: f.x, z: f.z });
}
function judge(w) {
  if (w.phase !== 'fight' || w.practice) return;
  const alive = w.f.filter(f => !f.out);
  // คนที่พลังหมดแล้วแต่ยังลอยอยู่ถือว่าตกรอบแน่นอน รอแค่ให้ตกถึงพื้น
  if (alive.length > 1) return;
  w.phase = 'over'; w.pt = 0; w.gates = w.storm = w.beat = w.photo = null; w.shots = []; for (const f of w.f) { f.shade = f.cut = f.fake = f.snap = null; f.k = KIT(f)?.state?.() ?? null; }
  if (alive.length === 1) { w.winner = alive[0].id; w.wins[w.winner]++; emit(w, 'round', { winner: w.winner, match: w.wins[w.winner] >= 2 }); }
  else emit(w, 'round', { winner: -1, match: false });
}
export const matchOver = w => w.wins.some(n => n >= 2);

function separate(w) {
  for (let i = 0; i < w.f.length; i++) for (let j = i + 1; j < w.f.length; j++) {
    const a = w.f[i], b = w.f[j]; if (safe(a) || safe(b) || Math.abs(a.y - b.y + rise(w, a, b)) > 1.1) continue;
    const dx = b.x - a.x, dz = b.z - a.z, r = hyp(dx, dz) || .001, min = size(a) + size(b); if (r >= min) continue;
    const k = (min - r) / r * .5; if (!a.stop) { a.x -= dx * k; a.z -= dz * k; } if (!b.stop) { b.x += dx * k; b.z += dz * k; }
  }
}

// ของที่ปล่อยออกไปแตะตัวคน: ดูให้ว่าโดนกัน ปัด สะท้อน หรือโดนเต็ม แล้วบอกผลกลับ
function touchHit(w, f, o, m, x, z, dx, dz) {
  if (safe(o)) return ''; const P = o.st === 'atk' && MOVES[o.move].parry, front = Math.abs(wrap(Math.atan2(-dx, -dz) - o.face)) < 1.75;
  if (P && o.t <= P.win && front) { const back = o.move === 'up' || MOVES[o.move].reflect, at = { x, y: 1, z, dx, dz, id: f.id, to: o.id }; gain(o, 12); emit(w, back ? 'reflect' : 'absorb', at); if (!back) set(o, 'idle'); return back ? 'reflect' : 'absorb'; }
  const hp = o.st === 'guard' && o.t >= 2 && front && m.kind === 'light'; land(w, f, o, m, dx, dz, true); return hp ? 'block' : 'hit';
}
// เครื่องมือที่ไฟล์ของแต่ละชิ้นใช้ได้
// ชิ้นไหนก็ถามได้: ของเราที่ลอยอยู่ตรงนี้ถูกหยุดเวลาไว้ไหม / ของที่คนนี้ปล่อยไปแล้วกำลังบินอยู่ (นอกจาก w.shots กับลำโพง)
const still = (w, f, x, z) => w.f.some(o => o !== f && !o.out && KIT(o)?.still?.(S, w, o, x, z)), flying = (w, f) => KIT(f)?.flying?.(f) || [];
// ใครเพิ่งตีโดนของในฉากที่ x z รัศมี r   ให้ผลครั้งเดียวต่อท่า   ใช้กับ strikes ที่ tick ของฉากได้มา
const struck = (strikes, x, z, r = .5) => strikes.find(f => { const m = MOVES[f.move]; if (f.st !== 'atk' || !m.reach || f.t !== m.from) return false; const dx = x - f.x, dz = z - f.z, s = Math.sin(f.face), c = Math.cos(f.face), a = dx * s + dz * c; return hyp(dx, dz) < m.reach + r && (m.shape === 'round' || a > -.1 && Math.abs(dx * c - dz * s) < m.side + r * .4); }) || null;
// ให้ของแต่ละชิ้นใช้: S.pip(w, f, n) ให้หรือเอาขีด (n ลบ = เอา) คืนจำนวนที่ขยับจริง   S.pips(w, f) มีกี่ขีดเต็ม -1 = ปิดระบบอยู่
const pip = (w, f, n) => { const v = give(w, f, n); if (v) emit(w, 'pip', { id: f.id, n: v, x: f.x, y: f.y, z: f.z }); return v; }, S = { rise, base: UP.base, frame, size, pip, pips: (w, f) => w.mana ? pips(f) : -1, bite, cost, spare, struck, zap, still, flying, many, look, prey, Math, HZ, GRAV, BODY, HP, NONE, MOVES, STOP_MS, set, start, land, touchHit, swap, gain, emit, foes, nearest, dirTo, wrap, hyp, safe, busy, grounded, inside, rad, out, home, rim, hot, inward, ticks }, S_ = S; // rad out home rim inside = คำถามเรื่องพื้น ดู maps.js
