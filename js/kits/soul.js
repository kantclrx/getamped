// ดาบวิญญาณขี้งอน: ดาบมีอารมณ์ วิญญาณเป็นแมวดำ สีหน้ากับวงรอบหัวบอกอารมณ์ให้ทั้งสองฝ่ายเห็น
// - ตีโดนด้วยท่าที่ไม่ซ้ำเดิม วงค่อยๆ เต็ม   ใช้ท่าเดิมซ้ำหรือฟันลม วงหด
// - เต็มวง: กดสกิลค้างเพื่อเรียกชื่อ แมวตัวใหญ่ออกมา 5 วินาที ฟันได้ไกลขึ้นและได้ท่าใหม่
// - วงหมด: ดาบงอนลอยหนีไป ต้องเดินไปหา หรือก้มขอโทษให้มันกลับมาเอง   อีกฝ่ายแหย่มันเล่นได้ แต่แหย่ซ้ำจะโดนมันฟาด
import { DMath as Math_ } from '../dmath.js';
export const FULLM = 100, START = 45, RELEASE = 300, SULK = 270, CALM = 240, CALL = 46, HUSH = 26, NIGHT = 40, FLY = 22, GOOD = 80;
const KIND = { soul_1: 'a', soul_A: 'a', soul_s: 's', soul_S: 's', soul_d: 'd', soul_r: 'r', soul_j: 'j', soul_v: 'v', soul_q: 'q', soul_l: 'l' };
const BARE = { atk: 'j1', skill: 'soul_b', hold: 'soul_b', dash: 'dash', rskill: 'soul_b', jatk: 'kick', jskill: 'kick', gatk: 'bq', gskill: 'bq', ult: 'soul_u' };
export const away = f => f.k.off > 0;

// ความรู้สึกของดาบต่อท่าที่เพิ่งใช้ (เต็มวงแล้วค้างไว้จนกว่าจะเรียกชื่อ)
function feel(S, w, f, d, why) {
  const k = f.k; if (k.rel > 0 || k.off > 0 || k.m >= FULLM || w.phase !== 'fight') return; const was = k.m; k.m = S.Math.max(0, S.Math.min(FULLM, k.m + d));
  S.emit(w, 'soul.mood', { id: f.id, x: f.x, y: f.y, z: f.z, d, why, full: was < FULLM && k.m >= FULLM ? 1 : 0, low: was >= 20 && k.m < 20 ? 1 : 0 });
  if (k.m <= 0 && d < 0 && !k.calm) huff(S, w, f);
}
// ใช้ท่าเดียวกันติดกันกี่ครั้งแล้ว ยิ่งซ้ำยิ่งงอนแรง (ตีชุดธรรมดาไม่นับ มือใหม่จะได้ไม่โดนลงโทษ)
const count = (k, id) => { const c = KIND[id]; if (!c) return; k.rep = c === k.use && c !== 'a' ? (k.rep < 3 ? k.rep + 1 : 3) : 0; k.use = c; };
function huff(S, w, f) { // งอน: ลอยไปอยู่ทางกลางลานเสมอ ไม่ไปลอยนอกขอบ
  const k = f.k, r = S.rad(w, f.x, f.z), o = S.nearest(w, f), a = r > 2.4 ? S.inward(w, f.x, f.z) : o ? S.dirTo(o, f) : f.face + 3.14, p = S.inside(w, f.x + S.Math.sin(a) * 3, f.z + S.Math.cos(a) * 3, 1.2);
  k.off = SULK; k.fx = f.x; k.fz = f.z; k.x = p[0]; k.z = p[1]; k.fly = FLY; k.poke = 0; k.log = []; k.rep = 0; k.use = ''; S.emit(w, 'soul.huff', { id: f.id, x: f.x, y: f.y, z: f.z, x2: k.x, z2: k.z });
}
function back(S, w, f, mood, how) { const k = f.k; S.emit(w, 'soul.back', { id: f.id, x: k.x, z: k.z, x2: f.x, z2: f.z, how }); k.off = 0; k.m = mood; k.calm = CALM; }
function sheath(S, w, f, id, len) { // จุดที่ฟันผ่าน แล้วค่อยขาดทีหลังตอนเก็บดาบ
  const c = f.k.cut; if (!c.t) return; if (--c.t > 0) return; const m = S.MOVES[id]; S.emit(w, 'soul.click', { id: f.id, x: f.x, z: f.z, big: id === 'soul_y' ? 1 : 0, n: c.hits.length });
  for (const o of S.foes(w, f)) if (c.hits.includes(o.id)) { const a = S.dirTo(f, o); S.touchHit(w, f, o, m, o.x - S.Math.sin(a) * .3, o.z - S.Math.cos(a) * .3, S.Math.sin(a), S.Math.cos(a)); } c.hits = [];
}

const SOUL = {
  mana: { cost: { soul_b: 0, soul_c: 0, soul_S: 0 } }, // เรียกดาบคืน และแมวที่จ่ายด้วยอารมณ์ดีแล้ว
  id: 'soul',
  item: { name: 'ดาบวิญญาณขี้งอน', style: 'สายพลิกแพลง', range: 'ใกล้', quirk: 'ตีโดนด้วยท่าไม่ซ้ำ แมวจะอารมณ์ดี แล้วกดสกิลค้างเรียกมันออกมา ใช้แต่ท่าเดิมมันจะงอนลอยหนี',
    slots: { atk: 'soul_1', skill: 'soul_s', hold: 'soul_c', dash: 'soul_d', rskill: 'soul_r', jatk: 'soul_j', jskill: 'soul_v', gatk: 'soul_p', gskill: 'soul_k', ult: 'soul_u' } },
  moves: {
    soul_1: { light: 1, name: 'ตวัดแรก', from: 7, to: 9, next: 14, len: 30, dmg: 4, reach: 1.5, side: .95, step: 3, push: 3, stun: 27, react: 'headR', chain: 'soul_2' },
    soul_2: { light: 1, name: 'ตวัดกลับ', sub: 1, from: 8, to: 11, next: 16, len: 33, dmg: 4, reach: 1.55, side: 1, step: 3.2, push: 3, stun: 30, react: 'headL', chain: 'soul_3' },
    soul_3: { light: 1, name: 'แทงจบ', sub: 1, from: 12, to: 15, next: 99, len: 43, dmg: 7, lv: 2, reach: 1.85, side: .6, step: 4, push: 7, up: 4.5, react: 'blast' },
    soul_s: { skill: 1, name: 'ข่วนฟ้า', from: 24, to: 27, next: 40, len: 60, dmg: 11, reach: 1.95, side: .75, step: 5, push: 7, up: 5.5, react: 'launch', hold: 'soul_c' },
    soul_c: { skill: 1, name: 'เรียกแมวออกมา', from: CALL, to: CALL, next: 99, len: 60, dmg: 0, quiet: 1 },
    soul_d: { light: 1, name: 'พุ่งตะครุบ', from: 9, to: 14, next: 99, len: 41, dmg: 7, lv: 2, reach: 1.9, side: .55, step: 9.5, push: 7, up: 4, react: 'blast' },
    soul_r: { skill: 1, name: 'ดาบลากเจ้าของ', from: 14, to: 36, next: 99, len: 62, dmg: 7, reach: 1.35, side: .7, push: 6, up: 6, react: 'launch' },
    soul_j: { light: 1, name: 'แมวม้วนตัว', air: 1, from: 6, to: 22, next: 99, len: 60, dmg: 6, shape: 'round', reach: 1.4, push: 4, stun: 28, react: 'headL', land: 10 },
    soul_v: { skill: 1, name: 'ขี่ดาบเด้ง', air: 1, from: 14, to: 60, next: 99, len: 90, dmg: 7, shape: 'round', reach: 1.25, push: 4, up: 5, react: 'launch', drop: 1, land: 30 },
    soul_p: { light: 1, name: 'ศอกกลับ', parry: { win: 15, to: 'soul_q' }, len: 45 },
    soul_q: { light: 1, name: 'ศอกกลับ', sub: 1, lv: 2, from: 6, to: 9, next: 99, len: 32, dmg: 7, reach: 1.8, side: 1, step: 5, push: 8, up: 4.5, react: 'launch' },
    soul_k: { skill: 1, name: 'ดาบออกรับแทน', parry: { win: 14, heavy: 1, to: 'soul_l' }, len: 46 },
    soul_l: { skill: 1, name: 'ตบด้วยแบนดาบ', sub: 1, lv: 2, from: 9, to: 12, next: 99, len: 38, dmg: 9, reach: 1.7, side: 1.1, step: 5, push: 3, stun: 38, react: 'spin' },
    // ร่างแมวยักษ์: ไกลขึ้นกว้างขึ้น แต่ออกช้าลงนิด
    soul_A: { light: 1, name: 'กรงเล็บยักษ์', sub: 1, from: 8, to: 11, next: 16, len: 34, dmg: 5, reach: 2.4, side: 1.4, step: 2, push: 3, stun: 30, react: 'headR', chain: 'soul_B' },
    soul_B: { light: 1, name: 'กรงเล็บยักษ์กลับ', sub: 1, from: 9, to: 12, next: 17, len: 37, dmg: 6, reach: 2.4, side: 1.4, step: 2.4, push: 3, stun: 33, react: 'headL', chain: 'soul_C' },
    soul_C: { light: 1, name: 'หมุนไล่หาง', sub: 1, from: 15, to: 19, next: 99, len: 48, dmg: 7, lv: 2, shape: 'round', reach: 2.35, push: 9, up: 5, react: 'blast' },
    // ฟันผ่านไปก่อน เงียบ แล้วขาดตอนกระดิ่งดัง: กันให้ตรงเสียงกระดิ่ง หรือตีเจ้าของก่อนเก็บเสร็จก็รอด
    soul_S: { skill: 1, name: 'ข่วนแล้วเงียบ', sub: 1, from: 24, to: 28, next: 99, len: 74, dmg: 0, inv: [24, 29] },
    soul_x: { light: 1, name: 'ข่วนแล้วเงียบ', sub: 1, lv: 3, dmg: 12, push: 9, up: 6, react: 'launch' },
    soul_u: { skill: 1, name: 'ตาแมวในความมืด', lv: 3, from: 34, to: 40, next: 99, len: 104, dmg: 0, ult: 1, inv: [34, 80] },
    soul_y: { skill: 1, name: 'ตาแมวในความมืด', sub: 1, lv: 3, dmg: 16, push: 10, up: 7.5, react: 'launch' },
    soul_b: { skill: 1, name: 'ก้มขอโทษ', sub: 1, from: 50, to: 50, next: 99, len: 64, dmg: 0, quiet: 1 },
  },
  // m = อารมณ์ (วงเต็มที่ 100), log = 3 ท่าล่าสุดที่โดน, q j = ท่านี้ดาบตัดสินไปหรือยัง, use rep = ใช้ท่าไหนซ้ำติดกันกี่ครั้ง, rel = เปลี่ยนร่างเหลือกี่ tick, off = งอนเหลือกี่ tick, x z = ที่ลอยอยู่, fly = กำลังลอยไป, poke = โดนแหย่กี่ครั้ง, calm = ช่วงที่ยังไม่งอนซ้ำ, cut = รอยฟันที่รอขาด
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ดาบมีอารมณ์ ใช้ท่าไม่ซ้ำกันมันจะดีใจจนเรียกแมวยักษ์ได้ ใช้ท่าเดิมซ้ำๆ มันงอนแล้วหนีไป',
    tips: {
      soul_1: ['กดรัวฟันสามที', 'ใช้ตอนยืนใกล้กัน สลับกับท่าอื่นด้วย ดาบถึงจะอารมณ์ดี'],
      soul_s: ['ข่วนหนักทีเดียวจนเขาลอย ทะลุกัน', 'ใช้ตอนเขายืนกัน หรือเพิ่งออกท่าพลาด'],
      soul_c: ['ยืนเรียกแมวยักษ์ออกมาช่วยตี 5 วินาที', 'ใช้ตอนวงอารมณ์เต็มและเขาอยู่ไกล โดนตีก่อนจะหลุด'],
      soul_d: ['วิ่งแล้วกระโจนตะครุบ เขากระเด็น', 'ใช้ตอนเขาอยู่ห่าง'],
      soul_r: ['ดาบลากเราพุ่งไปชนเขา ทะลุกัน แต่เลี้ยวแทบไม่ได้', 'ใช้ตอนเขาอยู่ไกล อย่าหันไปทางขอบ เดี๋ยวพาเราตก'],
      soul_j: ['หมุนตัวฟันกลางอากาศ', 'ใช้ตอนโดดเข้าหาเขา'],
      soul_v: ['ขี่ดาบทิ่มลงมา โดนแล้วเด้งขึ้นไปออกท่ากลางอากาศต่อ', 'ใช้ตอนอยู่เหนือตัวเขา แล้วกดตีต่อได้เลย'],
      soul_p: ['ตั้งท่ารอ เขาตีมา เราศอกสวนจนลอย', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      soul_k: ['ตั้งท่ารอ ดาบออกรับแทนแม้ท่าหนัก แล้วตบเขามึนนาน', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      soul_u: ['พุ่งผ่านตัวเขา แป๊บหนึ่งรอยฟันถึงระเบิด กันไม่ได้', 'ใช้ตอนเขาอยู่ตรงหน้าในทางที่เราพุ่ง'],
      soul_A: ['กดรัว กรงเล็บแมวยักษ์ฟาดกว้างและไกลสามที', 'ใช้ไล่ตีได้เลย แมวอยู่แค่ 5 วินาที'],
      soul_S: ['พุ่งผ่านเขาเงียบๆ พอกระดิ่งดัง เขาถึงโดน', 'ใช้ตอนเขาอยู่ตรงหน้า เขาเดาจังหวะกันยาก'],
      j1: ['กดรัวต่อยมือเปล่าสามหมัด', 'ใช้ป้องกันตัวไปก่อนระหว่างไม่มีดาบ'],
      soul_b: ['ก้มขอโทษเกือบวินาที แล้วดาบลอยกลับมา', 'ใช้ตอนเขาอยู่ไกล หรือจะเดินไปเก็บดาบเองก็ได้'],
    },
    forms: [
      { name: 'ตอนแมวยักษ์ออกมา', how: 'กดสกิลค้างตอนวงอารมณ์เต็ม', gap: 1.8, set(f) { f.k.m = FULLM; f.k.rel = RELEASE; } },
      { name: 'ตอนดาบงอนหนีไป', how: 'ใช้ท่าเดิมซ้ำๆ หรือตีพลาดบ่อย จนวงอารมณ์หมด', gap: 3, set(f) { Object.assign(f.k, { m: 0, off: SULK, x: f.x, z: 1.8, fx: f.x, fz: 0, fly: 0 }); } },
    ],
    show: { soul_c: { gap: 3.6, me: '10-60 skill, 96-150 mash', set(f) { f.k.m = FULLM; } }, soul_v: { gap: 1.4, me: '8-22 fwd, 8 jump, 20 skill, 62 atk' }, soul_A: { gap: 1.8 }, soul_b: { gap: 3.6 }, soul_S: { gap: 2, len: 110 } },
  },
  state() { return { m: START, log: [], q: -1, j: 0, use: '', rep: 0, rel: 0, off: 0, x: 0, z: 0, fx: 0, fz: 0, fly: 0, poke: 0, calm: 0, call: 0, cut: { t: 0, hits: [] } }; },
  slots(f) { const s = SOUL.item.slots; return f.k.off > 0 ? BARE : f.k.rel > 0 ? { ...s, atk: 'soul_A', skill: 'soul_S', hold: 'soul_S' } : null; },
  hold(S, w, f) { return f.k.m >= FULLM && !f.k.rel && !f.k.off; },
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, id = m.id;
    if (id === 'soul_c') { u.drag(.7); u.move(); u.clampEdge(); if (f.t === CALL) { k.rel = RELEASE; k.call = 0; S.emit(w, 'soul.free', { id: f.id, x: f.x, z: f.z }); } if (f.t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'soul_b') { // ก้มขอโทษจนสุด ดาบใจอ่อนลอยกลับมาเอง
      u.drag(.7); u.move(); u.clampEdge(); if (f.t === m.from && k.off > 0) back(S, w, f, 55, 'bow'); if (f.t >= m.len || (!k.off && f.t < m.from)) S.set(f, 'idle'); return true;
    }
    if (id === 'soul_r') { // ดาบพุ่งเอง เจ้าของห้อยตาม บังคับได้นิดเดียว ไม่เบรกให้ตรงขอบ
      if (f.t < 12) u.drag(.75); else if (f.t <= m.to && !f.blocked) { if (u.mag > .2) f.face = S.wrap(f.face + M.max(-.05, M.min(.05, S.wrap(M.atan2(u.ix, u.iz) - f.face)))); f.vx = M.sin(f.face) * 9; f.vz = M.cos(f.face) * 9; } else u.drag(.82);
      u.move(); if (f.t > m.to) u.clampEdge(); if (f.hits.length && f.t < m.to) f.t = m.to; if (f.t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'soul_S' || id === 'soul_u') {
      const big = id === 'soul_u', o = S.nearest(w, f), go = m.to - m.from + 1, L = big ? 8 : 4.6;
      if (f.t < m.from - 7 && o && f.t > 2) f.face = S.wrap(f.face + M.max(-.12, M.min(.12, S.wrap(S.dirTo(f, o) - f.face)))); // หันตาม แล้วล็อกทิศก่อนฟัน
      if (f.t === 1 && big && k.off > 0) back(S, w, f, START, 'ult');
      if (f.t < m.from) u.drag(.7), u.move(), u.clampEdge();
      else if (f.t <= m.to) {
        if (f.t === m.from) { k.cut = { t: go + (big ? NIGHT : HUSH), hits: [] }; S.emit(w, 'soul.pass', { id: f.id, x: f.x, z: f.z, dx: M.sin(f.face), dz: M.cos(f.face), len: L, big: big ? 1 : 0 }); }
        const x0 = f.x, z0 = f.z, p = S.inside(w, f.x + M.sin(f.face) * L / go, f.z + M.cos(f.face) * L / go, .5); f.x = p[0]; f.z = p[1]; f.vx = f.vz = 0;
        for (const o of S.foes(w, f)) { if (k.cut.hits.includes(o.id) || o.y > 1.4 || S.safe(o)) continue; const dx = o.x - x0, dz = o.z - z0, a = dx * M.sin(f.face) + dz * M.cos(f.face), s = M.abs(dx * M.cos(f.face) - dz * M.sin(f.face)); if (a > -.3 && a < L / go + .5 && s < (big ? 1.0 : .8)) { k.cut.hits.push(o.id); S.emit(w, 'soul.line', { id: f.id, to: o.id, x: o.x, y: o.y, z: o.z, dx: M.sin(f.face), dz: M.cos(f.face) }); } }
      } else { f.vx = f.vz = 0; sheath(S, w, f, big ? 'soul_y' : 'soul_x'); }
      if (f.t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  tick(S, w, f) {
    const k = f.k, m = f.st === 'atk' ? S.MOVES[f.move] : null; if (w.phase !== 'fight') return;
    if (k.calm > 0) k.calm--; if (k.rel > 0 && --k.rel === 0) { k.m = START; k.log = []; k.calm = CALM; S.emit(w, 'soul.fade', { id: f.id, x: f.x, z: f.z }); }
    if (!m || (m.id !== 'soul_S' && m.id !== 'soul_u')) { if (k.cut.t) { k.cut = { t: 0, hits: [] }; S.emit(w, 'soul.hush', { id: f.id, x: f.x, z: f.z }); } } // เก็บดาบไม่ทัน รอยฟันหาย
    if (k.off > 0) {
      if (k.fly > 0) k.fly--; if (--k.off === 0) { k.off = 1; back(S, w, f, 35, 'self'); return; }
      if (!k.fly && ['idle', 'walk', 'run'].includes(f.st) && S.hyp(f.x - k.x, f.z - k.z) < .95) back(S, w, f, 60, 'bonk');
      return;
    }
    // อารมณ์ดีเกือบเต็มวง ดาบออกมาปัดของที่ยิงมาให้เอง แลกกับวงหดไปนิด
    if (k.m >= GOOD && ['idle', 'walk', 'run', 'jump', 'atk'].includes(f.st)) { const x = w.shots.find(x => x.by !== f.id && !S.MOVES[x.move].shot.ball && S.hyp(x.x - f.x, x.z - f.z) < 2.3 && (f.x - x.x) * x.dx + (f.z - x.z) * x.dz > 0); if (x) { w.shots = w.shots.filter(y => y !== x); k.m -= 30; S.emit(w, 'soul.swat', { id: f.id, x: x.x, z: x.z, dx: x.dx, dz: x.dz }); } }
    if (f.stop > 0) return;
    if (!m) { if (k.m < START) k.m = S.Math.min(START, k.m + .03); k.call = 0; return; }
    k.call = m.id === 'soul_c' && f.t < CALL ? 1 : 0;
    if (k.q !== f.seq) { k.q = f.seq; k.j = 0; count(k, m.id); }
    if (!k.j && KIND[m.id] && !f.hits.length && !f.blocked && (f.landed ? m.id !== 'soul_v' || f.t > m.len - f.stun : f.t > m.to)) { k.j = 1; feel(S, w, f, -13 - 7 * k.rep, 'miss'); }
    if (m.id === 'soul_v' && f.landed && f.hits.length && !f.blocked) { f.landed = false; f.hits = []; S.set(f, 'jump'); f.y = .05; f.vy = 7.6; S.emit(w, 'soul.boing', { id: f.id, x: f.x, z: f.z }); } // โดนแล้วเด้งขึ้นไปต่อท่าอากาศได้
  },
  hit(S, w, f, o, m) {
    const k = f.k, c = KIND[m.id]; if (!c || (k.j && k.q === f.seq)) return; if (k.q !== f.seq) count(k, m.id); k.q = f.seq; k.j = 1; if (k.rel || k.off) return;
    const last = k.log.at(-1), old = k.log.includes(c); k.log = [...k.log, c].slice(-3); feel(S, w, f, !old ? 26 : last === c ? -14 - 7 * k.rep : 10, !old ? 'new' : last === c ? 'again' : 'ok');
  },
  hurt(S, w, o) { const k = o.k; if (k.call) { k.call = 0; k.m = 60; S.emit(w, 'soul.hush', { id: o.id, x: o.x, z: o.z, call: 1 }); } },
  parried() {},
  // แหย่ดาบที่งอนอยู่: ครั้งแรกมันลอยหนีไปอีก ครั้งที่สองมันฟาดคนแหย่ แล้วกลับไปหาเจ้าของอย่างอารมณ์ดี
  touch(S, w, f, o, m, arc) {
    const k = f.k; if (!k.off || k.fly || !arc(k.x, k.z, .45)) return; o.stop = S.Math.max(o.stop, 4); k.poke++;
    if (k.poke > 1) { const x = k.x, z = k.z, a = S.Math.atan2(o.x - x, o.z - z); S.emit(w, 'soul.snap', { id: f.id, to: o.id, x, z }); back(S, w, f, FULLM, 'snap'); S.touchHit(w, f, o, S.MOVES.j3, x, z, S.Math.sin(a), S.Math.cos(a)); return; }
    const a = S.dirTo(f, { x: k.x, z: k.z }) + .7, p = S.inside(w, k.x + S.Math.sin(a) * 2.6, k.z + S.Math.cos(a) * 2.6, 1.2); k.fx = k.x; k.fz = k.z; k.x = p[0]; k.z = p[1]; k.fly = FLY; k.off = S.Math.min(SULK, k.off + 50); S.emit(w, 'soul.poke', { id: f.id, to: o.id, x: k.fx, z: k.fz });
  },
  bait(S, w, f) { return f.k.off > 0 && !f.k.fly ? { x: f.k.x, z: f.k.z } : null; },
  cast() {},
  drill(f) { f.k.m = FULLM; },
  weak: [
    { text: 'เห็นมันยืนเรียกแมว รีบวิ่งเข้าไปตี วงอารมณ์จะหายไปเกือบครึ่ง', on: ['soul_c'], cue: 'ขัดเลย!' },
    { text: 'โดนฟันผ่านแล้วยังไม่เจ็บ กันให้ตรงเสียงกระดิ่งก็รอด', on: ['soul_S'], cue: 'รอกระดิ่ง!' },
    { text: 'อัลติตาแมวกันไม่อยู่ เห็นเขาย่อตัวให้รีบวิ่งเข้าไปตีก่อนเขาพุ่ง', on: ['soul_u'], cue: 'ตีก่อนพุ่ง!' },
  ],
  bot: {
    near: 1.8,
    think({ w, me, o, q, b, L, s, d, r, nx, nz, R, go }) {
      const k = me.k, last = k.log.at(-1), fresh = c => !k.log.includes(c); b.load = false;
      if (k.off > 0) { // ไปง้อ: ใกล้ก็เดินไปหา ไกลก็ก้มขอโทษตอนเขาอยู่ห่าง
        if (k.fly) return false; const x = k.x - me.x, z = k.z - me.z, l = Math_.hypot(x, z) || 1; if (d > 3.4 && l > 2.4 && R() < L.rate) { q.skill = true; return true; }
        if (d > 1.6 || l < 1.6) { const side = d < 2.4 && l > d ? .7 : 0; go(x / l - nz * side, z / l + nx * side, true); return true; } return false;
      }
      if (k.rel > 0) { // เปลี่ยนร่างแล้ว: เล่นระยะปลายเคียว
        if (d > 2.2 && d < 5 && s.st !== 'guard' && R() < L.rate * .7) { q.skill = true; return true; }
        if (d < 2.6 && R() < L.rate * 1.5) { q.atk = true; return true; } if (d > 2.5) { go(nx, nz, d > 3.5); return true; } return false;
      }
      if (k.m >= FULLM && (d > 4 || ['air', 'down', 'rise', 'ledge', 'climb'].includes(o.st)) && R() < L.spice * .5) { q.skill = true; b.load = true; return true; }
      if (k.m >= FULLM && d < 4 && r < w.R - 3 && R() < .3) { go(-nx, -nz, true); return true; }
      // เลือกท่าที่ดาบยังไม่เบื่อ
      if (me.st === 'run' && d < 3.6 && d > 1.8 && R() < L.rate * 2.2) { if (fresh('d')) { q.atk = true; return true; } if (fresh('r') && r < w.R - 3) { q.skill = true; return true; } }
      if (d < 2.7 && d > 1.2 && fresh('s') && R() < L.rate * .55) { q.skill = true; return true; }
      if (d < 2.6 && (fresh('j') || fresh('v')) && R() < L.rate * .4) { q.jump = true; return true; }
      if (d < 1.9 && last === 'a' && L.spice > .5) { if (R() < L.rate * .5) { q.skill = true; return true; } if (R() < L.rate * .5) { go(-nx * .8 + nz * b.strafe * .6, -nz * .8 - nx * b.strafe * .6, true); return true; } }
      if (d > 2.6 && fresh('d') && R() < .05) { go(nx, nz, true); return true; }
      return false;
    },
    atk({ me, q, b }) { if (me.move === 'soul_s' && me.t < 13) q.skillHeld = !!b.load; },
    fear({ w, me, o, q, b, L, s, d, nx, nz, R, go }) {
      const k = o.k, at = o.st === 'atk' ? o.move : '';
      if (at === 'soul_c' && s.move === 'soul_c' && o.t < CALL) { go(nx, nz, true); if (d < 1.9 || (me.st === 'run' && d < 3)) q.atk = R() < .5; return true; } // ขัดตอนขานชื่อ
      if (k.cut.t && k.cut.hits.length) { if (b.hush !== o.seq) { b.hush = o.seq; b.dodge = R(); } if (at === 'soul_S') { if (b.dodge < L.block) { q.guard = k.cut.t < 12; return true; } if (d < 1.8) { q.atk = R() < .3; return true; } } return false; }
      if ((s.move === 'soul_S' || s.move === 'soul_u') && s.st === 'atk' && o.t < 34) { if (b.line !== s.seq) { b.line = s.seq; b.dodge = R(); b.side = R() < .5 ? 1 : -1; } if (b.dodge < L.block + .15) { go(nz * b.side, -nx * b.side, true); return true; } }
      if (s.st === 'atk' && s.move === 'soul_s' && d < 3) { if (b.chop !== s.seq) { b.same = b.chop === s.seq - 1 ? (b.same || 0) + 1 : 0; b.chop = s.seq; b.side = R() < L.block * .8 + b.same * .25 ? (R() < .5 ? 1 : -1) : 0; } if (b.side && !o.hits.length) { if (at === 'soul_s' && o.t > 25) { if (d < 2.4) q.atk = R() < .7; go(nx, nz, d > 2.2); return true; } const u = b.same > 1 ? .9 : .2; go(nz * b.side - nx * u, -nx * b.side - nz * u, true); return true; } }
      if (k.off > 40 && !k.fly) { const x = k.x - me.x, z = k.z - me.z, l = Math_.hypot(x, z) || 1; if (!k.poke && l < 1.4 && l < d && R() < L.rate) { go(x / l * .4, z / l * .4); q.atk = true; return true; } if (d < 4 && R() < L.spice * .3) { go(nx, nz, true); return true; } } // มือเปล่าอยู่ รีบบุก
      return false;
    },
  },
};
for (const m of Object.values(SOUL.moves)) m.notrail = 1; // ชิ้นนี้วาดรอยฟันเอง
export default SOUL;
