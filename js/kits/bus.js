// ป้ายรถเมล์ผี: ป้ายเก่าของ "สาย 61" รถที่วิ่งเฉพาะนาทีที่หกสิบเอ็ดของชั่วโมง มารับของที่หลงทางกลับบ้าน   กระเป๋ารถชื่อ "พี่ชิดใน" สุภาพมากและไม่รอใคร
// กฎเดียวของชิ้นนี้: ปักป้ายแล้วรถมาในสามวินาทีเป๊ะ เลขบนป้ายเห็นกันทุกคน   รถไม่สนว่าใครปัก
// - ยืนในกรอบป้าย = โดนรับขึ้นรถ   ยืนขวางเลนนอกกรอบ = โดนชน   คนติดตั๋ว = รถรับกลางทางได้เลย   เจ้าของโดนเหมือนกันทุกข้อ
// - อยู่บนรถกดกระโดดคือกดกริ่ง ลงก่อนถึงปลายทางได้   รถจอดก่อนถึงขอบเสมอ ไม่ทิ้งใครนอกฉาก
// - ฟาดป้ายแล้วป้ายหัน รถเปลี่ยนเลนตาม ทำได้จนกว่าไฟหน้าจะติด
import { eyes } from '../maps.js';
export const WAIT = 180, HEAD = 40, SPEED = .3, OUT = .22, FRAME = 1.05, LANE = .95, NOTE = 300, RIDE = 48, LAST = 1.3, BELL = 5, DOOR = 4, STAY = 37; // รถมาในกี่ tick / ไฟหน้าติดก่อนถึงกี่ tick / วิ่ง tick ละกี่เมตร ตอนเข้า ตอนออก / กรอบป้าย / ครึ่งเลน / ตั๋วติดนานแค่ไหน / นั่งนานสุด / จอดก่อนขอบ / ขึ้นไปกี่ tick ถึงกดกริ่งได้ / กดแล้วประตูเปิดในกี่ tick / สุดสายแล้วจอดรอให้คนบนรถได้นั่งอย่างน้อยกี่ tick
export const BIG = { c: 50, lane: 1.45, v: .37 }, REACH = 2.4, HANG = 1.05, SOON = 45, CUT = 60, NEAR = 1.6, FARTH = 4.4, THROW = 34; // เที่ยวสุดท้าย / ไหล่ดันไปหากรอบได้ไกลแค่ไหน / ห้อยข้างประตูสูงจากพื้นเท่าไร / ลูกที่ยิงมาโดนป้ายลดเวลาได้ถึงเหลือเท่านี้ ครั้งละเท่านี้ / กดแตะปักใกล้ ค้างปาไปปักไกลสุด ใช้กี่ tick
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const FREE = ['idle', 'walk', 'run', 'guard', 'lower'], AWAY = ['fall', 'ledge', 'climb', 'spawn', 'win', 'down', 'rise'];
export const lane = k => k.big ? BIG.lane : LANE, pace = k => k.big ? BIG.v : k.c > 0 ? SPEED : OUT; // ออกจากป้ายช้าลง คนบนรถจะได้ทันกดกริ่ง
export const front = k => k.c > 0 ? -k.c * pace(k) : k.g * pace(k); // หน้ารถอยู่ห่างป้ายเท่าไรตามเลน (ลบ = ยังมาไม่ถึง)
export const rolling = k => !!k && k.s > 0 && !k.e && k.c < (k.big ? BIG.c : HEAD); // รถออกมาแล้วและยังไม่ถึงปลายทาง
// จุดนี้อยู่ตรงไหนของเลน [ตามเลน, ห่างกลางเลน]   มีไว้ให้บอตกับภาพเท่านั้น กติกาใช้ along ข้างล่าง
export const where = (k, x, z) => { const s = Math.sin(k.a), c = Math.cos(k.a), dx = x - k.x, dz = z - k.z; return [dx * s + dz * c, dx * c - dz * s]; };
const ev = (S, w, type, f, more) => S.emit(w, 'bus.' + type, { id: f.id, x: f.k.x, z: f.k.z, ...more });
const still = u => { u.drag(.75); u.move(); u.clampEdge(); };
const along = (S, k, x, z) => { const s = S.Math.sin(k.a), c = S.Math.cos(k.a), dx = x - k.x, dz = z - k.z; return [dx * s + dz * c, dx * c - dz * s]; };
const spot = (S, k, p, side = 0) => { const s = S.Math.sin(k.a), c = S.Math.cos(k.a); return [k.x + s * p + c * side, k.z + c * p - s * side]; };
// ถึงปลายทางหรือยัง: กำลังวิ่งออกและเหลือที่ก่อนขอบไม่ถึงหนึ่งช่วงตัว
const limit = (S, w, k, p) => { const [x, z] = spot(S, k, p), [ox, oz] = S.out(w, x, z); return S.rad(w, x, z) > w.R - S.Math.min(LAST, w.R * .4) && ox * S.Math.sin(k.a) + oz * S.Math.cos(k.a) > 0; };

function plant(S, w, f, x, z, a) { const k = f.k; [k.x, k.z] = S.inside(w, x, z, .6); Object.assign(k, { s: 1, a, c: WAIT, g: 0, e: 0, big: 0, hits: [], o: [], t: [], b: [] }); k.r.hits = []; ev(S, w, 'plant', f, { n: 3 }); }

// ขึ้นรถ: คนอื่นโดนแบบกันไม่อยู่ (แต่ปัดได้)   เจ้าของขึ้นฟรี ไม่ลงให้ทันก็เทลงเหมือนกัน
function board(S, w, f, o, side) {
  const k = f.k, dx = S.Math.sin(k.a), dz = S.Math.cos(k.a);
  if (o !== f && (S.touchHit(w, f, o, S.MOVES.bus_in, o.x - dx, o.z - dz, dx, dz) !== 'hit' || o.hp <= 0)) return;
  S.set(o, 'hurt'); o.stun = 9; o.react = 'gut'; o.landed = false; o.vx = o.vy = o.vz = 0; o.y = .1; o.stop = 0; o.buf.jump = 0; k.hits.push(o.id); k.o.push(S.Math.max(-.4, S.Math.min(.4, side))); k.t.push(0); k.b.push(0); ev(S, w, 'board', f, { to: o.id, px: o.x, pz: o.z, own: o === f ? 1 : 0 });
}
// ลงรถ: how 0 = ถึงปลายทาง เทลงเป็นกอง   1 = กดกริ่งเอง
function alight(S, w, f, o, how) {
  const k = f.k, M = S.Math, dx = M.sin(k.a), dz = M.cos(k.a); o.y = 0; [o.x, o.z] = S.inside(w, o.x, o.z, .9); o.inv = 0; ev(S, w, how ? 'bell' : 'dump', f, { to: o.id, px: o.x, pz: o.z, own: o === f ? 1 : 0, big: k.big });
  if (o === f) { if (how) { S.set(f, 'idle'); f.vx = dx * 4; f.vz = dz * 4; f.inv = 8; return; } S.cost(w, f, 3); tumble(S, f, -dx, -dz); calm(S, w, f); return; }
  o.combo = M.min(o.combo, 2); S.touchHit(w, f, o, S.MOVES[how ? 'bus_out' : k.big ? 'bus_u2' : 'bus_end'], o.x, o.z, how ? dx : -dx, how ? dz : -dz); calm(S, w, o); // เทกลับเข้าหากลางสนาม
}
// สนามเหลือเล็กแค่ไหนก็กลิ้งไม่ถึงขอบอีกฝั่ง
function calm(S, w, o) { const v = S.hyp(o.vx, o.vz), l = w.R * .36; if (o.hp > 0 && v > l) { o.vx *= l / v; o.vz *= l / v; } }
function tumble(S, f, dx, dz) { S.set(f, 'air'); f.vx = dx * 3; f.vz = dz * 3; f.vy = 4.6; f.y = .05; f.react = 'launch'; f.bounce = 0; f.landed = false; f.face = S.Math.atan2(-dx, -dz); }

// หน้ารถแตะใคร: คนติดตั๋วกับเที่ยวสุดท้ายรับขึ้นเลย ที่เหลือโดนชนกระเด็นออกข้างเลน
function bump(S, w, f) {
  const k = f.k, p = front(k), M = S.Math;
  for (const o of w.f) {
    if (o.out || k.r.hits.includes(o.id) || k.hits.includes(o.id) || S.safe(o) || o.y > 1.3 || o.st === 'atk' && o.move === 'bus_o' && o.k?.h?.by >= 0) continue;
    const [q, side] = along(S, k, o.x, o.z), pass = k.big || o.id === k.p.by && k.p.t > 0; if (M.abs(side) > lane(k) + .28 || q > p + .45 || q < p - 1) continue;
    if (!pass && k.c > 0 && S.hyp(q, side) < FRAME) continue; // อยู่ในกรอบ รอขึ้นตรงเวลา
    k.r.hits.push(o.id); if (pass) { board(S, w, f, o, side); continue; }
    const s = side < 0 ? -1 : 1, x = M.cos(k.a) * s * .8 + M.sin(k.a) * .6, z = -M.sin(k.a) * s * .8 + M.cos(k.a) * .6; if (o !== f) { S.touchHit(w, f, o, S.MOVES.bus_b, o.x - M.sin(k.a), o.z - M.cos(k.a), x, z); continue; }
    S.cost(w, f, 3); tumble(S, f, x, z); ev(S, w, 'self', f, { px: f.x, pz: f.z });
  }
}
function arrive(S, w, f) {
  const k = f.k; ev(S, w, 'arrive', f, { big: k.big });
  if (!k.big) for (const o of w.f) { if (o.out || k.hits.includes(o.id) || S.safe(o) || o.y > 1.2) continue; const [q, side] = along(S, k, o.x, o.z), near = S.hyp(q, side); if (near < (o.id === k.p.by && k.p.t > 0 ? FRAME * 1.8 : FRAME)) { k.r.hits.push(o.id); board(S, w, f, o, side); } }
}
function drive(S, w, f) {
  const k = f.k, M = S.Math; if (k.c > 0) { k.c--; if (!k.big && k.c > 0 && k.c % 60 === 0) ev(S, w, 'count', f, { n: k.c / 60 }); if (!k.big && k.c === HEAD) ev(S, w, 'lamp', f); if (k.c === 0) arrive(S, w, f); } else if (k.big || !k.t.some(t => t < STAY) || !limit(S, w, k, front(k))) k.g++; // ถึงสุดสายเร็ว: จอดรอก่อน คนบนรถจะได้ทันกดกริ่ง
  if (!rolling(k)) { if (k.e && ++k.e > 26) k.s = 0; return; }
  const p = front(k), end = limit(S, w, k, p); if (!end) bump(S, w, f);
  for (let i = k.hits.length - 1; i >= 0; i--) {
    const o = w.f.find(e => e.id === k.hits[i]), leave = () => { for (const l of [k.hits, k.o, k.t, k.b]) l.splice(i, 1); }; if (!o || o.out || o.st !== 'hurt') { leave(); continue; } // โดนคนอื่นตีหลุดจากรถ
    k.t[i]++; o.vx = o.vy = o.vz = 0; o.y = .1; o.stun = o.t + 4; o.face = k.a; const [x, z] = spot(S, k, M.max(p - .5, along(S, k, o.x, o.z)[0]), k.o[i]); o.x = x; o.z = z;
    if (k.b[i] > 0) { if (--k.b[i] === 0) { alight(S, w, f, o, 1); leave(); continue; } } else if (o.buf.jump > 0) { o.buf.jump = 0; if (k.t[i] >= BELL && !k.big) { k.b[i] = DOOR; ev(S, w, 'ring', f, { to: o.id, px: x, pz: z }); } }
    if (end && (k.big || k.t[i] >= STAY && !k.b[i]) || k.t[i] >= RIDE) { alight(S, w, f, o, 0); leave(); }
  }
  if (end && k.c <= 0 && !k.hits.length) { k.e = 1; ev(S, w, 'leave', f); }
}
// ดันแล้วไถลไปหยุดในกรอบป้ายพอดี ถ้ากรอบอยู่ทางนั้นอยู่แล้ว
function shove(S, f, o, far) {
  const k = f.k, M = S.Math; if (!k.s || k.big || k.c <= 0) return; const dx = k.x - o.x, dz = k.z - o.z, d = S.hyp(dx, dz), v = S.hyp(o.vx, o.vz); if (d < .05 || d > far || v < .5) return; const push = M.min(17, d / .125); if ((dx * M.sin(f.face) + dz * M.cos(f.face)) / d < .72 && d > .7) return; o.vx = dx / d * push; o.vz = dz / d * push; return true;
}

const SLOTS = { atk: 'bus_1', skill: 'bus_s', hold: 'bus_h', dash: 'bus_d', rskill: 'bus_r', jatk: 'bus_j', jskill: 'bus_o', gatk: 'bus_g', gskill: 'bus_k', ult: 'bus_u' }, UP = { ...SLOTS, skill: 'bus_p', hold: undefined }; // มีป้ายอยู่แล้ว ปุ่มสกิลคือดันคนเข้ากรอบ
const BUS = {
  id: 'bus',
  item: { name: 'ป้ายรถเมล์ผี', style: 'สายตรงเวลา', range: 'ผสม', quirk: 'ปักป้ายแล้วรถผีมาในสามวิเป๊ะ รับทุกคนที่ยืนในกรอบ ไม่สนว่าใครปัก',
    slots: SLOTS },
  weak: [
    { text: 'เลขบนป้ายใกล้หมด ออกจากกรอบกับเลนรถให้ทัน แล้วล่อเขาเข้าแทน', on: ['bus_p'], cue: 'ออกนอกเลน!' },
    { text: 'โดนรับขึ้นรถแล้ว กดกระโดดเพื่อกดกริ่ง ลงก่อนถึงริมขอบ' },
    { text: 'ไฟดับทั้งฉาก มองหาไฟหน้ารถ แล้ววิ่งออกข้างเลน', on: ['bus_u'], cue: 'ออกข้างเลน!' },
  ],
  chase: { foes: ['glove', 'pan', 'amp', 'clock', 'umb'], laws: ['ice', 'sumo', 'wind', 'glass'], hp: [42, 40], back: 'โจรยืนโพสรอรถอยู่ในกรอบ พี่ชิดในรับขึ้นไปส่งบ้าน แล้วฝากป้ายกลับมาให้คุณ',
    say: [[(f, o, d) => !f.k.s && d > 1.5 && d < 4, ['bus_s', 'bus_h'], 'ป้ายเก่าขนาดนี้ กดสกิลปักไปรถก็ไม่มาหรอก'], [(f, o, d) => f.k.s > 0 && f.k.c > 40 && f.k.c < 100 && d < 2.4, ['bus_p'], 'ฉันยืนตรงนี้ปลอดภัยดี คุณไม่กล้ากดสกิลดันฉันหรอก']] },
  moves: {
    bus_1: { light: 1, name: 'ฟาดเสาป้าย', from: 9, to: 11, next: 16, len: 33, dmg: 3, reach: 1.65, side: .8, step: 3, push: 2.4, stun: 21, react: 'headL', chain: 'bus_2' },
    bus_2: light({ name: 'ฟาดกลับ', from: 9, to: 11, next: 20, len: 34, dmg: 3, reach: 1.65, side: .8, step: 3.2, push: 2.2, stun: 25, react: 'headR', chain: 'bus_3' }),
    bus_3: light({ name: 'กดกริ่ง ติ๊ง!', from: 12, to: 14, next: 26, len: 44, dmg: 5, lv: 2, reach: 1.5, side: .9, step: 3.4, push: 9, stun: 30, react: 'gut' }),
    // ---------- ป้ายกับรถ ----------
    bus_s: { skill: 1, name: 'ปักป้าย', lv: 1, from: 19, to: 21, next: 99, len: 38, dmg: 6, reach: 1.7, side: .7, push: 3, stun: 22, react: 'gut', hold: 'bus_h', quiet: 1 },
    bus_h: heavy({ name: 'ปาป้ายเลือกเลน', from: 199, to: 199, next: 199, len: 200, dmg: 0, quiet: 1 }),
    bus_p: heavy({ name: 'ชิดในหน่อย!', lv: 2, from: 19, to: 23, next: 99, len: 46, dmg: 6, shape: 'cone', reach: 1.9, ang: .8, push: 12, stun: 34, react: 'gut' }),
    bus_in: heavy({ name: 'รถรับ', lv: 2, dmg: 8, push: 0, stun: 20, react: 'gut' }),
    bus_out: heavy({ name: 'ลงป้ายนี้', dmg: 4, push: 3, stun: 20, react: 'headR' }),
    bus_end: heavy({ name: 'สุดสายแล้ว', lv: 3, dmg: 17, push: 3, up: 6, react: 'launch' }),
    bus_b: light({ name: 'รถชน', lv: 2, dmg: 16, push: 6, up: 5, react: 'blast' }),
    // ---------- ท่าอื่น ----------
    bus_d: { light: 1, name: 'วิ่งไล่รถไม่ทัน', from: 10, to: 19, next: 99, len: 45, dmg: 6, lv: 2, reach: 1.4, step: 10.8, push: 4.5, up: 4.4, react: 'launch' },
    bus_r: { skill: 1, name: 'ย้ายป้าย', from: 18, to: 32, next: 99, len: 60, dmg: 8, lv: 2, shape: 'round', reach: .9, push: 5, up: 4.6, react: 'spin' },
    bus_j: { light: 1, name: 'ทุ่มเสาลงหัว', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.4, push: 5, up: 4.8, react: 'launch', drop: 1, land: 24 },
    bus_o: { light: 1, name: 'โหนราว', air: 1, from: 199, to: 199, next: 199, len: 200, dmg: 0, land: 20, quiet: 1, notrail: 1 },
    bus_o2: light({ name: 'ปล่อยราวถีบ', air: 1, lv: 2, from: 3, to: 26, next: 99, len: 60, dmg: 13, reach: 1.4, side: 1, push: 7, up: 5, react: 'blast', land: 14 }),
    bus_m: light({ name: 'เที่ยวพิเศษคันเล็ก', dmg: 5, push: 3, stun: 24, react: 'gut' }),
    bus_g: { light: 1, name: 'ขอดูตั๋วค่ะ', parry: { win: 14, to: 'bus_g2' }, len: 44 },
    bus_g2: light({ name: 'แปะตั๋ว', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 4, reach: 1.55, side: .85, step: 6, push: 4, stun: 40, react: 'headL' }),
    bus_k: { skill: 1, name: 'ป้ายบังตัว', parry: { win: 14, heavy: 1, to: 'bus_k2' }, len: 47, quiet: 1 },
    bus_k2: heavy({ name: 'พลิกป้ายตบ', lv: 3, from: 9, to: 12, next: 99, len: 42, dmg: 14, reach: 1.75, side: .95, step: 6, push: 8, up: 5.4, react: 'blast' }),
    bus_u: { skill: 1, aim: 1, name: 'เที่ยวสุดท้าย นาทีที่ 61', lv: 3, from: 30, to: 30, next: 199, len: 66, dmg: 0, ult: 1, inv: [30, 40] },
    bus_u2: heavy({ name: 'ถึงปลายทางแล้ว', lv: 3, dmg: 21, push: 3, up: 7, react: 'launch' }),
  },
  guide: {
    rule: 'ปักป้ายแล้วสามวินาทีรถผีมารับทุกคนในกรอบ รวมทั้งเรา ใครยืนขวางเลนโดนชน',
    tips: {
      bus_1: ['กดรัวฟาดป้ายสามที ทีสุดท้ายผลักเขากระเด็น', 'ใช้ตอนยืนใกล้กัน'],
      bus_s: ['ปักป้ายตรงหน้า อีกสามวินาทีรถผีมารับคนในกรอบ', 'ปักแล้วรีบออกจากกรอบ แล้วล่อเขาเข้าไปแทน'],
      bus_h: ['ยิ่งค้าง ป้ายยิ่งไปปักไกล กดทิศเพื่อเลือกทางรถวิ่ง', 'ใช้ปักใกล้เท้าเขา หรือให้รถผ่านทางที่เขาจะหนี'],
      bus_p: ['พี่ชิดในดันเขาไถลไปหยุดในกรอบป้ายพอดี ทะลุกัน', 'ใช้ตอนเขายืนอยู่ระหว่างเรากับป้าย แล้วรถใกล้มา'],
      bus_d: ['ไถลตัวเสียบขาเขาจนลอย', 'ใช้ตอนเขาอยู่ห่าง'],
      bus_r: ['ลากป้ายวิ่งผ่านตัวเขาไปปักที่ใหม่ เลขยังเดินต่อ', 'ใช้ย้ายป้ายไปหาเขา ยังไม่มีป้ายก็แค่เหวี่ยงเสาใส่'],
      bus_j: ['ทิ้งตัวลงมาพร้อมเสาป้าย คนรอบๆ ลอย', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      bus_o: ['โหนราวรถที่วิ่งผ่านไปด้วยกัน ไม่มีรถก็ได้คันเล็ก', 'ใช้ตอนรถกำลังมา หรือข้ามไปหาเขา คันเล็กลงแล้วเสียท่า'],
      bus_o2: ['ปล่อยราวแล้วถีบไปข้างหน้าตามแรงรถ', 'ใช้ตอนโหนอยู่แล้วเขาอยู่ข้างหน้า'],
      bus_g: ['ตั้งท่ารอ เขาตีมา ติดตั๋วให้เขา รถรับเขาได้ทั้งเลน', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้ ตั๋วอยู่ห้าวินาที'],
      bus_k: ['ยกป้ายบัง รับได้แม้ท่าหนักแล้วตบกลับ', 'ใช้บังของที่ยิงมาด้วย บังได้รถมาเร็วขึ้นหนึ่งวินาที'],
      bus_u: ['ไฟดับ รถคันใหญ่วิ่งผ่านตัวเขา รับทุกคนในเลนไปเท', 'ใช้ตอนเขาล้มหรือมึนอยู่ เราอย่ายืนในเลน'],
    },
    forms: [{ name: 'ตอนมีป้ายปักอยู่', how: 'กดสกิลปักป้ายไว้แล้ว', gap: 1.4, set(f, o) { Object.assign(f.k, { s: 1, x: o.x + 1.4, z: 0, a: 0, c: 74 }); }, show: { bus_p: { gap: 1.4, me: '10 skill', len: 130 } } }],
    more: [['โหนรถอยู่ แล้วกดตี', 'bus_o2', { at: [-3, 2.6], me: '4 jump, 12 skill, 34 atk', len: 90, set(f) { Object.assign(f.k, { s: 1, x: -2, z: 0, a: Math.PI / 2, c: 26 }); } }]],
    show: { bus_s: { gap: 1.7, me: '10 skill, 50-70 back left run', foe: '70-120 fwd', len: 270 }, bus_h: { gap: 3.4, me: '10-34 skill', len: 270 }, bus_r: { gap: 3.4 }, bus_o: { gap: 2.6, me: '8 jump, 18 skill' }, bus_u: { gap: 3, len: 150 } },
  },
  // s = มีป้ายไหม  x z a = ป้ายกับทิศรถ  c = อีกกี่ tick ถึง  g = ผ่านป้ายมากี่ tick  e = ถึงปลายทางแล้วกำลังจาก  big = เที่ยวสุดท้าย  hits o t b = คนบนรถ: เลข ยืนเยื้อง ขึ้นมานาน กริ่งอีกกี่ tick เปิดประตู
  // r = โดนชนหรือรับไปแล้ว  p = ตั๋ว: ติดใคร เหลือกี่ tick  h = โหนรถของใครอยู่ นานแค่ไหน  m = ขี่คันเล็กอยู่  d = ก้านชี้ทางไหน (9 = ไม่ชี้)  v l = ทิศกับระยะที่เลือกไว้ (v 9 = ไม่ได้เลือก)  sh = ยกป้ายบังมากี่ tick
  state: () => ({ s: 0, x: 0, z: 0, a: 0, c: 0, g: 0, e: 0, big: 0, hits: [], o: [], t: [], b: [], r: { hits: [] }, p: { by: -1, t: 0 }, h: { by: -1, t: 0 }, m: 0, d: 9, v: 9, l: NEAR, sh: 0 }),
  slots: f => f.k?.s && !f.k.e && !f.k.big ? UP : null,
  hold: () => true,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, o = S.nearest(w, f), fx = M.sin(f.face), fz = M.cos(f.face); k.d = u.mag > .3 ? M.atan2(u.ix, u.iz) : 9;
    if (id === 'bus_s') { if (t === m.from) { plant(S, w, f, f.x + fx * k.l, f.z + fz * k.l, k.v < 9 ? k.v : f.face); k.v = 9; k.l = NEAR; } return; }
    if (id === 'bus_h') { // ยิ่งค้างยิ่งปาไปปักไกล เอียงก้านหมุนทิศรถ   ไม่เอียง = รถวิ่งขวางหน้าเรา
      still(u); k.l = NEAR + M.min(1, M.max(0, t - 6) / THROW) * (FARTH - NEAR); if (t <= 4 || k.v > 8) k.v = S.wrap(f.face + M.PI / 2); if (k.d < 9) k.v = S.wrap(k.v + M.max(-.16, M.min(.16, S.wrap(k.d - k.v)))); if (o) f.face = S.wrap(f.face + M.max(-.1, M.min(.1, S.wrap(S.dirTo(f, o) - f.face))));
      if (q.guard && t > 6) { k.v = 9; S.set(f, 'idle'); return true; } if (t > 6 && !f.held || t > 150) { const v = k.v, l = k.l; S.start(w, f, 'bus_s', S.NONE); f.t = 12; k.v = v; k.l = l; } return true;
    }
    if (id === 'bus_r') { // ป้ายลากตามหลัง เลขยังเดิน   ไฟหน้าติดแล้วลากไม่ได้   ไม่มีป้ายก็แค่เหวี่ยงเสา วิ่งกดซ้ำๆ จึงไม่ได้รถฟรี
      if (t < 12) u.drag(.75); else if (t <= m.to) { if (k.d < 9) f.face = S.wrap(f.face + M.max(-.07, M.min(.07, S.wrap(k.d - f.face)))); f.vx = M.sin(f.face) * 7.4; f.vz = M.cos(f.face) * 7.4; } else u.drag(.78); u.move(); u.clampEdge();
      if (t >= 12 && t <= m.to + 4 && k.s && !k.big && !k.e && k.c > HEAD) { [k.x, k.z] = S.inside(w, f.x - M.sin(f.face) * 1, f.z - M.cos(f.face) * 1, .6); k.a = f.face; if (t === 13) ev(S, w, 'drag', f); } if (t >= m.len + f.blocked) S.set(f, 'idle'); return true;
    }
    if (id === 'bus_o') return strap(S, w, f, q, m, u);
    if (id === 'bus_u') { still(u); if (t === m.from) BUS.cast(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
  },
  // เที่ยวสุดท้าย: เลนขวางหน้าเราผ่านตัวเขาพอดี รถเข้าจากฝั่งที่ใกล้เขา จะได้นั่งยาว
  cast(S, w, f) {
    const k = f.k, M = S.Math, o = S.nearest(w, f) || f; let a = S.wrap((o === f ? f.face : S.dirTo(f, o)) + M.PI / 2); const s = k.d < 9 ? M.sin(a) * M.sin(k.d) + M.cos(a) * M.cos(k.d) : -(o.x * M.sin(a) + o.z * M.cos(a)); if (s < 0) a = S.wrap(a + M.PI);
    const x = o.x - f.x, z = o.z - f.z, d = S.hyp(x, z) || 1, far = o === f ? 0 : M.min(1.3, M.max(0, BIG.lane + .75 - d)); // อยู่ชิดกัน เลื่อนเลนเลยเขาไปหน่อย คนกดจะได้ไม่โดนเองทุกครั้ง
    [k.x, k.z] = S.inside(w, o.x + x / d * far, o.z + z / d * far, .6); Object.assign(k, { s: 1, a, c: BIG.c, g: 0, e: 0, big: 1, hits: [], o: [], t: [], b: [] }); k.r.hits = []; ev(S, w, 'last', f);
  },
  // ฟาดป้าย: ป้ายหันไปทางที่ฟาด
  touch(S, w, f, h, m, arc) { const k = f.k; if (!k.s || k.big || k.e || k.c <= HEAD || h.hits.includes(9) || !arc(k.x, k.z, .35)) return; h.hits.push(9); k.a = h.face; ev(S, w, 'turn', f, { to: h.id }); },
  tick(S, w, f) {
    const k = f.k, M = S.Math; if (k.p.t > 0 && --k.p.t === 0) k.p.by = -1; if (k.p.by >= 0 && w.f.find(o => o.id === k.p.by)?.out) { k.p.by = -1; k.p.t = 0; }
    if (f.st !== 'atk' || f.move !== 'bus_o') { k.h.by = -1; k.h.t = 0; k.m = 0; } if (f.st !== 'atk' || f.move !== 'bus_h' && f.move !== 'bus_s') { k.v = 9; k.l = NEAR; }
    if (k.sh > 0 && k.sh <= 15 && FREE.includes(f.st)) { if (k.s && !k.big && k.c > SOON) { k.c = M.max(SOON, k.c - CUT); ev(S, w, 'early', f, { n: M.ceil(k.c / 60) }); } } k.sh = f.st === 'atk' && f.move === 'bus_k' ? f.t : 0; // ลูกที่ยิงมาโดนป้าย รถมาเร็วขึ้น
    if (!k.s) return; if (!k.big && k.c > HEAD) [k.x, k.z] = S.inside(w, k.x, k.z, .6); drive(S, w, f);
  },
  hit(S, w, f, o, m, r) {
    if (f.item !== 'bus' || r.ko) return; if (m.id === 'bus_g2') { f.k.p.by = o.id; f.k.p.t = NOTE; ev(S, w, 'ticket', f, { to: o.id }); }
    if (o.st === 'hurt' || o.st === 'stun') { if (m.id === 'bus_p' && shove(S, f, o, REACH)) ev(S, w, 'inside', f, { to: o.id }); else if (m.id === 'bus_3') shove(S, f, o, 1.6); }
  },
  bot: {
    near: 2.3,
    think(c) {
      const { w, me, q, b, L, s, d, r, nx, nz, R, go, ux, uz } = c, k = me.k, down = ['down', 'air', 'rise'].includes(s.st);
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = R(); if (x < .05) { q.guard = q.atk = true; return true; } if (x < .10) { q.guard = q.skill = true; return true; } }
      const shot = w.shots.find(e => e.by !== me.id && (me.x - e.x) * e.dx + (me.z - e.z) * e.dz > 0 && Math.hypot(me.x - e.x, me.z - e.z) < 3.4); if (shot && b.sign !== shot.n && me.st !== 'run') { b.sign = shot.n; if (R() < L.block * (k.s ? 1.2 : .8)) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d > 1.2 && d < 6 && !down && R() < L.rate * (s.st === 'atk' || s.st === 'lower' || s.st === 'stun' ? 2 : .7)) { q.ult = true; return true; }
      if (!k.s || k.e) {
        if (d > 1.5 && d < 4.6 && r < w.R - 1 && s.st !== 'atk' && R() < L.rate * (down ? 1.4 : .8)) { b.turn = R() < .6 ? 7 + Math.max(0, d + .9 + R() * .8 - NEAR) / (FARTH - NEAR) * THROW : 0; q.skill = true; return true; }
        if (me.st === 'run' && d > 2 && d < 4 && R() < L.rate * .4) { q.skill = true; return true; } return false;
      }
      if (k.big) return false; const [mq, ms] = where(k, me.x, me.z), out = Math.abs(ms) < LANE + .75 || Math.hypot(mq, ms) < FRAME + .3, p = front(k), sx = k.x - s.x, sz = k.z - s.z, ds = Math.hypot(sx, sz) || .01, way = (sx * nx + sz * nz) / ds;
      if (rolling(k) || k.c < 60) { // ใกล้ถึงแล้ว
        const eta = (mq - p) / SPEED; if (eta > 14 && eta < 32 && Math.abs(ms) < LANE + .5 && d > 1.5 && Math.abs(nx * Math.cos(k.a) - nz * Math.sin(k.a)) < .7 && b.strap !== k.x) { b.strap = k.x; if (R() < L.spice * 1.6) { q.jump = true; return true; } }
        if (k.c > 24 && d < 2.2 && ds < REACH && way > .72 && ds > .5 && !down && R() < L.rate * 5) { q.skill = true; return true; }
        if (ds < 1 && d < 1.9 && k.c > 8) { q.atk = R() < L.rate * 3; if (!out) { go(nx * .3, nz * .3); return true; } } // เขายืนในกรอบพอดี ตรึงไว้
        if (out && mq > p - 1.2 && R() < L.block + .45) { const g = ms >= 0 ? 1 : -1, x = Math.cos(k.a) * g, z = -Math.sin(k.a) * g, i = r > w.R - 1.6 && x * ux + z * uz > 0 ? -1 : 1; go(x * i, z * i, true); return true; } return false;
      }
      if (d < 2.2 && ds < REACH && ds > .5 && way > .76 && k.c < 82 && !down && R() < L.rate * 3) { q.skill = true; return true; }
      if (me.st === 'run' && k.c > 70 && ds > 3.4 && d < 3.4 && R() < L.rate) { q.skill = true; return true; }
      if (k.c < 120 && d < 3.6 && ds < 3.4 && way < .7 && s.st !== 'atk') { const x = s.x - sx / ds * 1.4 - me.x, z = s.z - sz / ds * 1.4 - me.z, l = Math.hypot(x, z) || 1; if (eyes.rad(w, me.x + x, me.z + z) < w.R - .8) { go(x / l + nz * .2 * b.strafe, z / l - nx * .2 * b.strafe, l > 1.6); return true; } } // อ้อมไปอยู่คนละฝั่งกับป้าย
      return false;
    },
    atk({ w, me, q, b, s, d, R }) {
      const k = me.k; void w; if (me.move === 'bus_s' && me.t < 13 && k.v > 8) q.skillHeld = b.turn > 0; if (me.move === 'bus_h') { q.skillHeld = me.t < b.turn && !(d < 1.7 && s.st === 'atk'); const [x, z] = eyes.home(w, s.x, s.z); q.x = -x; q.z = -z; }
      if (me.move === 'bus_o' && k.h.by >= 0 && k.h.t > 3) { const x = s.x - me.x, z = s.z - me.z, f = x * Math.sin(me.face) + z * Math.cos(me.face), side = Math.abs(x * Math.cos(me.face) - z * Math.sin(me.face)); if (f > .3 && f < 3 && side < 1.3 || k.h.t > 7 && R() < .5) q.atk = true; }
    },
    // ลอยอยู่: รถกำลังมาก็ชูมือโหน   ไม่มีรถก็ขึ้นคันเล็กข้ามไปหา ใกล้แล้วทุ่มเสา
    air({ me, q, b, d, nx, nz, r, w, R, go, hx, hz }) {
      const k = me.k, ride = k.s && b.strap === k.x && rolling(k); if (r > w.R - 1.4) go(hx, hz); else go(ride ? 0 : nx, ride ? 0 : nz);
      if (me.t > 6) { if (ride) q.skill = true; else if (d < 1.7) q.atk = R() < .25; else if (d < 3.6) q[R() < .4 ? 'skill' : 'atk'] = R() < .08; } return true;
    },
    // โดนรับขึ้นรถ: นึกออกไหมว่ากดกริ่งได้ ถามตัวเองครั้งเดียวต่อเที่ยว   ง่ายนานๆ ที ปกติครึ่งหนึ่ง เก่งเกือบทุกครั้ง
    caught({ me, by, q, L, R }) { const k = by.k, i = k.big ? -1 : k.hits.indexOf(me.id); if (i >= 0 && k.t[i] === 3 + Math.round(L.see * .5) && R() < (L.block - .1) * 1.45) q.jump = true; },
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, ux, uz } = c, k = o.k; if (!k.s || k.e) return false; const [mq, ms] = where(k, me.x, me.z), p = front(k), key = k.x + k.z + k.big; if (b.stop !== key) { b.stop = key; b.brave = R() < L.block + (k.big ? .2 : .35); b.spin = R() < L.block * .35; b.lazy = R() * 16; }
      const tick = k.p.by === me.id && k.p.t > 0, wide = lane(k) + (tick ? .7 : .45), hot = Math.abs(ms) < wide && mq > p - 1 || !k.big && Math.hypot(mq, ms) < FRAME * (tick ? 1.8 : 1) + .35, seen = k.big ? BIG.c - k.c > L.see + b.lazy * .5 : k.c < 58 - b.lazy;
      if (b.brave && hot && seen) { const g = ms >= 0 ? 1 : -1, x = Math.cos(k.a) * g, z = -Math.sin(k.a) * g, i = r > w.R - 1.5 && x * ux + z * uz > 0 ? -1 : 1; go(x * i, z * i, true); return true; }
      if (b.spin && k.c > HEAD + 24 && WAIT - k.c > L.see + 10) { const x = k.x - me.x, z = k.z - me.z, l = Math.hypot(x, z) || 1; if (l < 2.6 && l < d + .4 && s.st !== 'atk') { go(x / l, z / l); if (l < 1.5) { q.atk = true; b.spin = 0; } return true; } }
      void nx; void nz; return false;
    },
    taste: (w, me, o) => { const k = me.k; if (!k?.s || k.big || k.e) return 0; return Math.hypot(o.x - k.x, o.z - k.z) < 2 ? -1.5 : 0; },
    mend({ w, me, q }) { const k = me.k; if (!k?.s || !q.skill || me.st !== 'run') return; const l = eyes.rad(w, me.x + Math.sin(me.face) * 3, me.z + Math.cos(me.face) * 3); if (l > w.R - .5) q.skill = false; },
  },
};
// โหนราว: ชูมือรอรถ แล้วห้อยข้างประตูฝั่งที่เราอยู่ รถของใครก็ได้   คว้าติดแล้วไปกับรถ กดปุ่มไหนก็ปล่อยแล้วถีบ   ไม่มีรถ = คันเล็กมารับหนึ่งช่วงตัว แล้วทิ้งแบบเสียท่า
function strap(S, w, f, q, m, u) {
  const k = f.k, t = f.t, M = S.Math; if (f.landed) return; if (t === 1) { k.h.by = -1; k.h.t = 0; k.m = 0; }
  if (k.h.by < 0 && !k.m) {
    for (const o of w.f) if (o.item === 'bus' && !o.out && rolling(o.k)) { const [p, side] = along(S, o.k, f.x, f.z), n = front(o.k); if (M.abs(side) < lane(o.k) + .45 && p > n - 2.6 && p < n + .9 && !limit(S, w, o.k, n + .5)) { k.h.by = o.id; k.h.t = 0; o.k.r.hits.push(f.id); /* รถคันที่โหนไม่ชนคนโหน แม้ตอนปล่อยแล้ว */ f.buf.atk = f.buf.skill = f.buf.jump = 0; S.emit(w, 'bus.strap', { id: f.id, x: f.x, z: f.z, to: o.id }); break; } }
    if (k.h.by < 0) { f.vy = t < 8 ? 3 : M.max(f.vy - .3, -1.2); f.y = M.max(.35, f.y + f.vy / S.HZ); f.vx += u.ix * u.mag * .3; f.vz += u.iz * u.mag * .3; u.drag(.93); u.move(); if (t > 6 && f.buf.atk > 0) { S.start(w, f, 'bus_j', q); return true; } if (t >= 24) { k.m = 1; if (k.d < 9) f.face = k.d; f.hits = []; S.emit(w, 'bus.mini', { id: f.id, x: f.x, z: f.z }); } return true; }
  }
  if (k.h.by >= 0) {
    const o = w.f.find(e => e.id === k.h.by), b = o && !o.out && o.item === 'bus' ? o.k : null, p = b ? front(b) + pace(b) : 0; k.h.t++;
    if (!b || !rolling(b) || limit(S, w, b, p + .4)) { S.set(f, 'jump'); const a = f.face; f.vx = -M.sin(a) * 1; f.vz = -M.cos(a) * 1; f.vy = 2; return true; } // ถึงปลายทาง ลงเอง
    const side = (along(S, b, f.x, f.z)[1] < 0 ? -1 : 1) * (lane(b) + .22), [x, z] = spot(S, b, p - .75, side); f.face = b.a; f.vx = (x - f.x) * S.HZ; f.vz = (z - f.z) * S.HZ; const l = M.min(1, k.h.t / 5); f.x += (x - f.x) * l; f.z += (z - f.z) * l; f.y += (HANG - f.y) * .4; f.vy = 0;
    if (k.h.t > 3 && (f.buf.atk > 0 || f.buf.skill > 0 || f.buf.jump > 0)) { f.buf.jump = 0; const a = b.a; S.start(w, f, 'bus_o2', S.NONE); f.face = a; f.vx = M.sin(a) * 8.5; f.vz = M.cos(a) * 8.5; f.vy = 1.6; } return true;
  }
  // คันเล็ก
  const n = t - 24; if (n > 24) { if (n === 25) { f.vy = 1.5; f.vx *= .3; f.vz *= .3; } return; } const [ox, oz] = S.out(w, f.x, f.z), wall = S.rad(w, f.x, f.z) > w.R - .9 && ox * M.sin(f.face) + oz * M.cos(f.face) > 0; f.vx = wall ? 0 : M.sin(f.face) * 6.4; f.vz = wall ? 0 : M.cos(f.face) * 6.4; f.y += (.7 - f.y) * .3; f.vy = 0; u.move();
  for (const o of S.foes(w, f)) if (!f.hits.includes(o.id) && !S.safe(o) && o.y < 1.4 && S.hyp(o.x - f.x - M.sin(f.face) * .4, o.z - f.z - M.cos(f.face) * .4) < .95) { f.hits.push(o.id); S.touchHit(w, f, o, S.MOVES.bus_m, f.x, f.z, M.sin(f.face), M.cos(f.face)); } return true;
}
for (const id of ['bus_in', 'bus_out', 'bus_end', 'bus_b', 'bus_m', 'bus_u2']) BUS.moves[id].notrail = 1;
export default BUS;
