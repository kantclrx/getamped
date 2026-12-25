// กระทะเพลิง: ผนึกเฮียฉ่า เจ้าของร้านตามสั่งที่เป็นอสูรไฟไว้ข้างใน   ไข่ในกระทะสุกเองไม่หยุด ดิบ -> สุกพอดี -> ไหม้ -> ลวกมือ แล้ววนใหม่
// กฎเดียวของชิ้นนี้: เสิร์ฟตอนไหนได้ผลตอนนั้น   ดิบ = คราบไข่บนพื้น ลื่น และโดนไฟแล้วสุกเด้งใส่คนที่ยืนทับ   สุกพอดี = ตักเขาโยนแล้ววิ่งไปรับ   ไหม้ = แรงสุดแต่เราลวกมือ
import { eyes } from '../maps.js'; import { PIP } from '../mana.js';
export const RAW = 72, GOLD = 84, BURN = 84, END = RAW + GOLD + BURN, FAN = 2; // สุกช่วงละกี่ tick / เร่งไฟเร็วขึ้นอีกกี่เท่า
export const WET = 330, SLICK = .85, CATCH = 1.2, LOW = 1.1, SOON = 1.95, POT = 2.1, DROP = 46, NOSE = 260, STEP = 34; // คราบไข่อยู่นานเท่าไร กว้างแค่ไหน / รัศมีรับ / รับได้ต่ำกว่านี้ / กดก่อนนี้คือเร็วไป / กระทะยักษ์ / ไข่ยักษ์ตกหลังโยนกี่ tick / จามแล้วจมูกชินนานเท่าไร / กดเหยียบก่อนถึงกระทะได้นานสุด
export const stage = k => k.t < RAW ? 0 : k.t < RAW + GOLD ? 1 : 2;
export const SIZZ = 34, POP = 1.25, HEAT = { pan_h: 2.4, pan_3: 1.9, pan_t: 2.2, pan_b: 2.9, pan_d: 1.6, pan_r: 1.8 }; // คราบไข่โดนไฟแล้วอีกกี่ tick เด้ง / เด้งกว้างแค่ไหน / ท่าไหนไฟถึงคราบไกลแค่ไหน (ต้องเป็นกระทะร้อน ไข่สุกหรือไหม้ ยกเว้นเร่งไฟ)
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const SERVE = ['pan_e', 'pan_t', 'pan_b'], TUNED = { pan_3: 1, pan_d: 1, pan_r: 1, pan_j: 1, pan_g2: 1 }, FLIP = { pan_3: 1, pan_r: 1, pan_j: 1 }; // TUNED = ผลเปลี่ยนตามไข่  FLIP = โดนแล้วไข่พลิกเริ่มใหม่

const flip = (S, w, f, how) => { f.k.t = 0; S.emit(w, 'pan.flip', { id: f.id, how }); };
const ouch = (S, w, f) => { const k = f.k; k.o = 0; k.t = 0; k.by = -1; S.start(w, f, 'pan_ow', S.NONE); S.cost(w, f, 2); S.emit(w, 'pan.ouch', { id: f.id, x: f.x, z: f.z }); };
// ไข่ดิบแตกบนพื้น วางได้สองแผ่น
function splat(S, w, f, x, z) { const k = f.k, [px, pz] = S.inside(w, x, z, .5); if (k.p.length > 1) k.p.shift(); k.p.push([px, pz, 0, 0]); S.emit(w, 'pan.splat', { id: f.id, x: px, z: pz }); return [px, pz]; }
const who = (w, id) => w.f.find(o => o.id === id && !o.out); // จำคนด้วยเลขประจำตัว คนอื่นเข้ามาใกล้กว่าก็ไม่สลับเป้า
const still = u => { u.drag(.75); u.move(); u.clampEdge(); };

const PAN = {
  mana: { cost: { pan_h: 0 } }, // เร่งไฟแลกกับการยืนโดนตี ไข่คุมเองอยู่แล้ว
  id: 'pan',
  item: { name: 'กระทะเพลิง', style: 'สายโยนรับ', range: 'ใกล้', quirk: 'ไข่สุกเองไม่หยุด ดิบทำพื้นลื่น โดนไฟแล้วเด้ง สุกพอดีโยนเขาแล้ววิ่งไปรับ ไหม้แรงสุดแต่ลวกมือเรา',
    slots: { atk: 'pan_1', skill: 'pan_e', hold: 'pan_h', dash: 'pan_d', rskill: 'pan_r', jatk: 'pan_j', jskill: 'pan_v', gatk: 'pan_g', gskill: 'pan_k', ult: 'pan_u' } },
  weak: [
    { text: 'ไข่ดำควันโขมงเมื่อไรรีบตี ไฟลุกใส่มือเจ้าของเอง' },
    { text: 'โดนโยนขึ้นฟ้า กดตีครั้งเดียวตอนร่วงลงมา จะเหยียบกระทะใส่เขา', on: ['pan_c'], cue: 'เหยียบ!' },
    { text: 'เขาสะบัดมือร้อง ร้อนๆๆ กระทะลอยหลุดมืออยู่ รีบเข้าไปตีเลย', on: ['pan_ow'], cue: 'ตีเลย!' },
  ],
  moves: {
    pan_1: { light: 1, name: 'โป๊ก', from: 7, to: 9, next: 14, len: 30, dmg: 6, reach: 1.32, side: .8, step: 3.2, push: 2.6, stun: 21, react: 'headL', chain: 'pan_2' },
    pan_2: light({ name: 'โป๊กกลับ', from: 8, to: 10, next: 16, len: 32, dmg: 5, reach: 1.32, side: .8, step: 3.2, push: 2.6, stun: 25, react: 'headR', chain: 'pan_3' }),
    pan_3: light({ name: 'ตบเสิร์ฟ', from: 11, to: 14, next: 24, len: 46, dmg: 6, lv: 2, reach: 1.5, side: .9, step: 3.6, push: 5, up: 5.4, react: 'launch' }),
    // ---------- ปุ่มสกิล: ท่าเปลี่ยนตามไข่ ----------
    pan_e: { skill: 1, name: 'ตอกไข่ลงพื้น', from: 17, to: 17, next: 99, len: 36, dmg: 12, push: 3, up: 3.6, react: 'launch', hold: 'pan_h', quiet: 1 },
    pan_t: heavy({ name: 'ตักโยน', from: 18, to: 21, next: 99, len: 46, dmg: 8, reach: 1.76, side: .92, step: 6.4, push: .8, up: 11.2, react: 'launch', hold: 'pan_h', quiet: 1 }),
    pan_b: heavy({ name: 'ผัดไฟแดง', lv: 3, from: 20, to: 24, next: 99, len: 40, dmg: 16, shape: 'cone', reach: 2.8, ang: .8, push: 9.5, up: 5.2, react: 'blast', hold: 'pan_h', quiet: 1 }),
    pan_h: heavy({ name: 'เร่งไฟ', from: 199, to: 199, next: 199, len: 200, dmg: 0, quiet: 1 }),
    // ---------- โยนแล้ววิ่งรับ ----------
    pan_c: heavy({ name: 'วิ่งไปรับ', from: 199, to: 199, next: 199, len: 110, dmg: 0, quiet: 1, notrail: 1 }),
    pan_f: heavy({ name: 'พลิกกระทะเสิร์ฟ', lv: 3, from: 99, to: 99, next: 99, len: 32, dmg: 10, push: 8, up: 6.2, react: 'blast' }),
    pan_w: heavy({ name: 'เร็วไป', from: 99, to: 99, next: 99, len: 26, dmg: 0, quiet: 1 }),
    pan_st: light({ name: 'เหยียบกระทะ', lv: 2, dmg: 7, push: 4, stun: 34, react: 'gut' }), // คนโดนโยนเหยียบกลับ
    // ---------- ท่าอื่น ----------
    pan_d: { light: 1, name: 'ไถตักพื้น', from: 10, to: 18, next: 99, len: 42, dmg: 9, lv: 2, reach: 1.4, step: 10.8, push: 5, up: 4.8, react: 'launch' },
    pan_r: { skill: 1, name: 'หมุนตัวเสิร์ฟ', from: 18, to: 30, next: 99, len: 58, dmg: 9, lv: 2, shape: 'round', reach: 1.32, push: 6.5, up: 5, react: 'spin' },
    pan_j: { light: 1, name: 'นั่งทับกระทะ', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.4, push: 5, up: 4.8, react: 'launch', drop: 1, land: 25 },
    pan_v: { light: 1, name: 'โปรยพริกแห้ง', air: 1, from: 12, to: 12, next: 99, len: 60, dmg: 4, push: .6, stun: 32, react: 'gut', land: 16 },
    pan_g: { light: 1, name: 'ยกกระทะบัง', parry: { win: 14, to: 'pan_g2' }, len: 44 },
    pan_g2: light({ name: 'ฆ้องปากซอย', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 7, reach: 1.5, side: .85, step: 6, push: 5, up: 4.8, react: 'spin' }),
    pan_k: { skill: 1, name: 'รับเข้ากระทะ', parry: { win: 14, heavy: 1, to: 'pan_k2' }, len: 47, quiet: 1 },
    pan_k2: heavy({ name: 'รับแล้วโยน', lv: 2, from: 9, to: 12, next: 99, len: 40, dmg: 4, reach: 1.6, side: .9, step: 6, push: .8, up: 11.2, react: 'launch' }),
    pan_ow: heavy({ name: 'ร้อนๆๆ!', from: 199, to: 199, next: 199, len: 40, dmg: 0, quiet: 1, notrail: 1 }),
    pan_slip: light({ name: 'ลื่นไข่', dmg: 3, push: 5.5, up: 4.2, react: 'launch' }),
    pan_p: light({ name: 'ไข่เด้ง', lv: 2, dmg: 6, push: .8, up: 10.4, react: 'launch' }), // คราบไข่บนพื้นโดนไฟจนสุก เดินออก โดด หรือยกการ์ดก็รอด   ถ้าเรายังเร่งไฟอยู่ตอนเด้ง วิ่งไปรับต่อได้
    pan_u: { skill: 1, aim: 1, name: 'เพิ่มไข่สิบบาท', lv: 3, from: 30, to: 30, next: 199, len: 96, dmg: 0, ult: 1, inv: [30, 40] },
    pan_u1: heavy({ name: 'ขึ้นกระทะยักษ์', lv: 2, dmg: 6, push: .6, up: 11, react: 'launch' }),
    pan_u2: heavy({ name: 'ไข่ดาวยักษ์', lv: 3, dmg: 16, push: 7, up: 6.5, react: 'blast' }),
  },
  // t = ไข่สุกไปแค่ไหน  o = จะลวกมือตอนจบท่า  p = คราบไข่บนพื้น [x, z, เวลา, โดนไฟมากี่ tick]  by = เลขของคนที่อยู่ในกระทะเรา (-1 = ไม่มี)  d = ก้านชี้ทางไหน (9 = ไม่ชี้)  n m j = คนลอยกดตีไปกี่ครั้ง กี่ tick มาแล้ว กับค่าปุ่มก่อนหน้า
  // v = โปรยพริกไปแล้วในรอบกระโดดนี้  y = เขายังจมูกชินอยู่อีกกี่ tick  s = เสิร์ฟตอนสุกระดับไหน  g = ไข่ยักษ์: ของใคร อีกกี่ tick ตกตรงไหน
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ไข่ในกระทะสุกเองตลอด จากดิบเป็นเหลืองทองแล้วไหม้ ปุ่มสกิลเปลี่ยนไปตามไข่ ดูสีไข่ก่อนกด',
    tips: {
      pan_1: ['กดรัวตีด้วยกระทะสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      pan_e: ['ไข่ยังดิบ: ตอกไข่ลงพื้น ใครวิ่งเหยียบลื่นล้ม', 'ใช้ตอนเขากำลังวิ่งเข้ามา เราเหยียบก็ลื่นเหมือนกัน'],
      pan_t: ['ไข่เหลืองทอง: ตักเขาโยนขึ้นฟ้า ทะลุกัน', 'ใช้ตอนเขาอยู่ติดตัว แล้วเดินไปรอรับข้างใต้'],
      pan_f: ['รับเขาลงกระทะ แล้วเหวี่ยงออกไปสุดแรง', 'กดตอนเขาร่วงเกือบถึงกระทะ กดเร็วไปจะพลาด'],
      pan_b: ['ไข่ไหม้: พ่นไฟกว้างและแรงสุด แล้วมือเราพองเอง', 'ใช้ตอนเขาอยู่ใกล้ หลังพ่นเราจะยืนสะบัดมือครู่หนึ่ง'],
      pan_h: ['ค้างไว้เร่งไฟให้ไข่สุกเร็ว เดินช้าๆ ได้ ปล่อยเพื่อเสิร์ฟ', 'ปล่อยตอนไข่เหลืองจะได้โยนเขา ค้างนานไปมือพอง'],
      pan_d: ['วิ่งเอากระทะไถพื้น ตักเขาลอย', 'ใช้ตอนเขาอยู่ห่าง'],
      pan_r: ['หมุนตัวเหวี่ยงกระทะรอบตัว เดินหน้าไปด้วย ทะลุกัน', 'ใช้ตอนวิ่งเข้าไปแล้วเขายืนกัน หรือโดนรุม'],
      pan_j: ['ทิ้งตัวนั่งทับกระทะลงมาใส่เขา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      pan_v: ['โปรยพริกลงมา คนข้างล่างจามจนขยับไม่ได้', 'ใช้ตอนโดดอยู่ใกล้ๆ เขา ใช้ซ้ำเร็วไปเขาจะไม่จาม'],
      pan_g: ['ตั้งท่ารอ เขาตีโดนกระทะ เราตีสวนดังเหง่ง', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      pan_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วโยนเขาขึ้นฟ้า', 'ใช้ตอนเขาง้างสกิล แล้วเดินไปรอรับ กดตีซ้ำ'],
      pan_u: ['กระทะยักษ์ดีดเขาขึ้นฟ้า แล้วไข่ดาวยักษ์ตกทับ', 'ใช้ตอนเขาอยู่ใกล้ๆ หรือเพิ่งออกท่าพลาด'],
    },
    more: [['โยนเขาแล้ว กดตีตอนเขาร่วงลงมา', 'pan_f', { gap: 1.2, me: '10 skill, 34-60 fwd, 78 atk', set(f) { f.k.t = RAW + 8; } }]],
    forms: [
      { name: 'ตอนไข่เหลืองทอง', how: 'ไข่ในกระทะสุกเอง ราววินาทีเศษก็เหลือง', gap: 1.3, slots: { skill: 'pan_t' }, set(f) { f.k.t = RAW + 8; }, show: { pan_t: { gap: 1.2, foe: '0-26 guard' } } },
      { name: 'ตอนไข่ไหม้ มีควัน', how: 'ปล่อยให้สุกเกินเหลืองทอง', gap: 1.6, slots: { skill: 'pan_b' }, set(f) { f.k.t = RAW + GOLD + 8; } },
    ],
    show: { pan_e: { gap: 3.6, foe: '34-90 run back' }, pan_h: { gap: 1.4, me: '10-44 skill' }, pan_r: { gap: 3, foe: '0-60 guard' }, pan_v: { gap: 1.4 }, pan_u: { gap: 2 } },
    also: { pan_c: 'pan_t', pan_w: 'pan_f', pan_ow: 'pan_b' }, // ท่าที่เกมต่อให้เอง อธิบายไว้ในข้อความของท่าไหน
  },
  state: () => ({ t: 0, o: 0, p: [], by: -1, d: 9, n: 0, m: 0, j: 0, v: 0, y: 0, s: 0, g: { by: -1, t: 0, x: 0, z: 0 } }),
  pick(S, w, f, id) { if (id === 'pan_v' && f.k.v) return 'pan_j'; if (id === 'pan_e') return SERVE[stage(f.k)]; },
  hold: () => true,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, o = S.nearest(w, f), fx = M.sin(f.face), fz = M.cos(f.face); k.d = u.mag > .3 ? M.atan2(u.ix, u.iz) : 9;
    if (t === 1) k.s = stage(k);
    if (id === 'pan_h') { // เร่งไฟ: เดินช้าๆ ได้ ปล่อยปุ่มตอนไหนเสิร์ฟตอนนั้น
      k.t += FAN; f.vx += (u.ix * u.mag * 2.1 - f.vx) * .2; f.vz += (u.iz * u.mag * 2.1 - f.vz) * .2; u.move(); u.clampEdge(); if (o) f.face = S.wrap(f.face + M.max(-.12, M.min(.12, S.wrap(S.dirTo(f, o) - f.face))));
      if (q.guard && t > 6) { S.set(f, 'idle'); return true; } if (k.t < END && t > 6 && !f.held) { S.start(w, f, SERVE[stage(k)], S.NONE); f.t = 3; k.s = stage(k); } return true;
    }
    if (id === 'pan_e') { still(u); if (t === m.from) { const [x, z] = splat(S, w, f, f.x + fx * 2.1, f.z + fz * 2.1); for (const e of S.foes(w, f)) if (S.hyp(e.x - x, e.z - z) < 1.05 && e.y < .8 && !S.safe(e)) S.touchHit(w, f, e, m, x, z, fx, fz); flip(S, w, f, 0); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'pan_t' || id === 'pan_k2') { // โดนแล้ววิ่งตามไปรับ
      if (f.hits.length && t > m.from + 5) { const o = f.hits.map(i => who(w, i)).filter(e => e && e.st === 'air').sort((a, b) => S.hyp(a.x - f.x, a.z - f.z) - S.hyp(b.x - f.x, b.z - f.z))[0]; if (!o) return; S.start(w, f, 'pan_c', S.NONE); k.by = o.id; k.n = 0; k.m = 99; k.j = 99; return true; } return;
    }
    if (id === 'pan_c') { // ไม่มีขอบกั้น วิ่งตามจนตกเองก็ได้
      f.vx += (u.ix * u.mag * 6 - f.vx) * .2; f.vz += (u.iz * u.mag * 6 - f.vz) * .2; u.move(); if (u.mag > .3) f.face = S.wrap(f.face + S.wrap(k.d - f.face) * .25); const e = who(w, k.by); if (!e || e.st !== 'air' || t >= m.len) { k.by = -1; flip(S, w, f, 0); S.set(f, 'idle'); } return true;
    }
    if (id === 'pan_f' || id === 'pan_w') { still(u); if (t >= m.len) end(S, w, f); return true; }
    if (id === 'pan_ow') { // มือพอง วิ่งวนได้นิดหน่อย
      f.vx += (u.ix * u.mag * 2.6 - f.vx) * .16; f.vz += (u.iz * u.mag * 2.6 - f.vz) * .16; u.move(); u.clampEdge(); if (t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'pan_b' && t === m.to + 1) { k.o = 1; }
    if (id === 'pan_r') { if (t < 12) u.drag(.7); else if (t <= m.to) { const a = u.mag > .3 ? k.d : f.face; f.vx = M.sin(a) * 6.4; f.vz = M.cos(a) * 6.4; } else u.drag(.8); u.move(); u.clampEdge(); if (t === m.to) { if (k.s === 2) k.o = 1; else flip(S, w, f, 1); } if (t >= m.len) end(S, w, f); return true; }
    if (id === 'pan_v') { // พริกลงกระทะ ไฟแรงขึ้น ข้างล่างจามกันหมด
      if (t < m.from) { f.vy = M.max(f.vy, -.5); u.drag(.92); } if (t === m.from) { k.v = 1; const numb = k.y > 0; k.y = NOSE; k.t = stage(k) === 2 ? END : k.t + 70; f.vy = 4; const x = f.x + fx * 1.5, z = f.z + fz * 1.5; S.emit(w, 'pan.chili', { id: f.id, x, z }); if (!numb) for (const e of S.foes(w, f)) if (S.hyp(e.x - x, e.z - z) < 1.5 && e.y < 1 && !S.safe(e)) S.touchHit(w, f, e, m, x, z, fx, fz); }
      if (t > m.from + 12) { S.set(f, 'jump'); return true; } return;
    }
    if (id === 'pan_u') { still(u); if (t === 1) k.g.by = -1; if (t === m.from) PAN.cast(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
    if (f.blocked && k.s && TUNED[id]) { k.s = 0; k.o = 0; flip(S, w, f, 2); } // กันไว้ได้ ไข่กระเด้งพลิก เย็นลง
    if (k.o && t >= m.len + f.blocked - 1) { end(S, w, f); return true; }
  },
  cast(S, w, f) { const g = f.k.g, M = S.Math; g.t = DROP; S.emit(w, 'pan.pot', { id: f.id, x: g.x, z: g.z }); for (const o of S.foes(w, f)) if (S.hyp(o.x - g.x, o.z - g.z) < POT && o.y < 1.2 && !S.safe(o)) { const a = M.atan2(o.x - f.x, o.z - f.z); S.touchHit(w, f, o, S.MOVES.pan_u1, o.x, o.z, M.sin(a), M.cos(a)); } },
  // ดิบ: ไม่แรงแต่ไถลไกล   สุกพอดี: ลอยสูง   ไหม้: แรงและปลิว
  tune(S, w, f, o, m) { if (f.item !== 'pan' || !TUNED[m.id]) return; const s = f.k.s; return s === 0 ? { ...m, push: m.push + 1.5, up: m.up - 1 } : s === 1 ? { ...m, dmg: m.dmg + 1, up: m.up + 1.4 } : { ...m, dmg: m.dmg + 4, push: m.push + 2, react: 'blast', lv: 2 }; },
  hit(S, w, f, o, m, r) {
    if (f.item !== 'pan' || r.far || !TUNED[m.id]) return; const k = f.k;
    if (k.s === 2) { k.o = 1; S.emit(w, 'pan.blaze', { id: f.id, x: o.x, z: o.z }); } else if (FLIP[m.id] && m.id !== 'pan_r') flip(S, w, f, 1);
  },
  // โดนตีตอนไข่ไหม้ = ไฟลุกใส่มือตัวเอง   โดนซัดปลิว = ไข่พลิก เย็นลง
  hurt(S, w, o, f, m, r) { const k = o.k; k.by = -1; k.o = 0; if (stage(k) === 2 && !r.ko) { k.t = 0; S.cost(w, o, 3); S.emit(w, 'pan.flare', { id: o.id, x: o.x, z: o.z }); } else if (m.up) k.t = 0; },
  tick(S, w, f) {
    const k = f.k, M = S.Math, at = f.st === 'atk', free = ['idle', 'walk', 'run'].includes(f.st);
    if (w.phase === 'fight' && !f.stop && (free || f.st === 'jump' || at && f.move !== 'pan_ow' && f.move !== 'pan_u' && !(f.move === 'pan_c')) && !k.o) { const s = stage(k); k.t++; if (stage(k) !== s) S.emit(w, 'pan.cook', { id: f.id, n: stage(k) }); }
    if (!at && f.y <= 0) k.v = 0; if (k.y > 0) k.y--; if (!at) { k.o = 0; if (f.st !== 'atk') k.by = -1; }
    if (k.t >= END) { k.t = END; if (free || at && f.move === 'pan_h') ouch(S, w, f); }
    // ไฟหรือกระทะร้อนถึงคราบไข่: ฉ่าเตือนก่อน แล้วเด้ง
    const mv = at && S.MOVES[f.move], fire = !mv || f.stop ? 0 : f.move === 'pan_h' ? (f.t > 6 ? HEAT.pan_h : 0) : k.s > 0 && f.t >= mv.from && f.t <= mv.to ? HEAT[f.move] || 0 : 0;
    for (const p of k.p) { p[2]++; if (p[3]) p[3]++; else if (p[2] > 8 && S.hyp(p[0] - f.x, p[1] - f.z) < fire) { p[3] = 1; S.emit(w, 'pan.sizz', { id: f.id, x: p[0], z: p[1] }); }
      if (p[3] > SIZZ) { S.emit(w, 'pan.pop', { id: f.id, x: p[0], z: p[1] }); for (const e of S.foes(w, f)) { const dx = e.x - p[0], dz = e.z - p[1], d = S.hyp(dx, dz) || .01; if (d < POP && e.y < .7 && !S.safe(e) && S.touchHit(w, f, e, S.MOVES.pan_p, p[0], p[1], dx / d, dz / d) === 'hit' && e.st === 'air' && !e.out && at && f.move === 'pan_h') { S.start(w, f, 'pan_c', S.NONE); k.by = e.id; k.n = 0; k.m = 99; k.j = 99; } } } }
    k.p = k.p.filter(p => !(p[3] > SIZZ) && (p[3] || p[2] < WET) && S.rad(w, p[0], p[1]) < w.R);
    // วิ่งเหยียบไข่: ลื่น ไม่เลือกว่าใคร
    for (const o of w.f) { if (o.out || o.y > .05 || o.st !== 'run' || o.stop) continue; const p = k.p.find(p => p[2] > 8 && !p[3] && S.hyp(p[0] - o.x, p[1] - o.z) < SLICK); if (!p || (o !== f && S.safe(o))) continue;
      k.p = k.p.filter(q => q !== p); const v = S.hyp(o.vx, o.vz) || 1, dx = o.vx / v, dz = o.vz / v; S.emit(w, 'pan.slip', { id: f.id, to: o.id, x: o.x, z: o.z, own: o === f ? 1 : 0 });
      if (o !== f) S.land(w, f, o, S.MOVES.pan_slip, dx, dz, true); else { S.cost(w, o, 3); S.set(f, 'air'); f.vx = dx * 4.4; f.vz = dz * 4.4; f.vy = 4.2; f.y = .05; f.react = 'launch'; f.bounce = 0; f.landed = false; } }
    if (k.by >= 0) grab(S, w, f);
    if (at && f.move === 'pan_u' && f.t < 22) { const g = k.g; if (g.by < 0) g.by = S.nearest(w, f)?.id ?? -1; const e = who(w, g.by); if (e) { [g.x, g.z] = S.inside(w, e.x, e.z, 1); f.face = S.dirTo(f, e); } } // เล็งหลังทุกคนขยับแล้ว ใครอยู่ลำดับไหนจึงเท่ากัน
    if (k.g.t > 0) { const g = k.g, o = who(w, g.by); if (g.t > 20 && o) { const [x, z] = S.inside(w, o.x, o.z, .6); g.x += (x - g.x) * .12; g.z += (z - g.z) * .12; }
      if (--g.t === 0) { S.emit(w, 'pan.egg', { id: f.id, x: g.x, z: g.z }); for (const e of S.foes(w, f)) { const dx = e.x - g.x, dz = e.z - g.z, d = S.hyp(dx, dz) || .01; if (d < 1.75 && e.y < 2.2 && !S.safe(e)) S.touchHit(w, f, e, S.MOVES.pan_u2, g.x, g.z, dx / d, dz / d); } } }
    void M;
  },
  drill(f) { if (f.k) { f.k.t = RAW + 8; f.k.p = []; } },
  bot: {
    near: 1.8, rush: .4,
    rest: me => stage(me.k) === 0, // ตะลุมบอน: ไข่ยังดิบ ถอยรอให้สุกก่อน
    // ตะลุมบอน: วิ่งอยู่แล้วมีคนขวางหน้า หมุนตัวเสิร์ฟหรือไถตักเลย สองท่านี้โดนบ่อยสุดและไม่ต้องรอไข่สุก
    chance({ w, me, q, b, R }) {
      if (me.st !== 'run') return false; const o = w.f[b.eye], fx = Math.sin(me.face), fz = Math.cos(me.face); if (!o || eyes.rad(w, me.x + fx * 2.6, me.z + fz * 2.6) > w.R - .5) return false; // ไปต่อแล้วตก
      const D = e => Math.hypot(e.x - me.x, e.z - me.z), up = e => e !== me && !e.out && !['down', 'rise', 'fall', 'ledge', 'climb', 'air'].includes(e.st), ahead = (e, k) => (e.x - me.x) * fx + (e.z - me.z) * fz > D(e) * k, n = w.f.filter(e => up(e) && D(e) < 2.6 && ahead(e, .3)).length;
      const spin = n && me.mp >= 2 * PIP && stage(me.k) < 2 && R() < (n > 1 ? .3 : .1), scoop = !spin && up(o) && D(o) > 1.6 && D(o) < 3 && ahead(o, .85) && R() < .12; if (!spin && !scoop) return false;
      q.x = fx; q.z = fz; q.run = true; q[spin ? 'skill' : 'atk'] = true; return true;
    },
    think(c) {
      const { w, me, q, b, L, s, d, r, nx, nz, R, go, open, hx, hz, ux, uz } = c, k = me.k, g = stage(k), left = (g === 0 ? RAW : g === 1 ? RAW + GOLD : END) - k.t, down = ['down', 'air', 'rise'].includes(s.st); b.fan = 0;
      const slick = k.p.some(p => { const x = p[0] - me.x, z = p[1] - me.z, l = Math.hypot(x, z); return !p[3] && l < 1.7 && (x * nx + z * nz) > 0; }); // มีไข่ขวางทาง อย่าวิ่ง
      const wake = s.st === 'rise', set = () => { b.pan = R(); };
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = R(); if (x < .10) { q.guard = q.atk = true; return true; } if (x < .13) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d < 6 && !down && s.st !== 'jump' && R() < L.rate) { q.ult = true; return true; }
      if (me.st === 'run' && slick) { go(nx * .6 + nz * .5, nz * .6 - nx * .5); return true; }
      if (r > w.R - 2.6 && (ux * nx + uz * nz) > 0 === false && d > 1.5 && d < 5 && !down) { go(nx * .5 + hx + nz * b.strafe * .5, nz * .5 + hz - nx * b.strafe * .5, true); return true; } // หลังชิดขอบ: เลี้ยวกลับเข้ากลางก่อน
      const trap = k.p.find(p => !p[3] && p[2] > 8 && Math.hypot(p[0] - s.x, p[1] - s.z) < 1.35), lit = trap && Math.hypot(trap[0] - me.x, trap[1] - me.z); // เขายืนทับคราบไข่ของเรา
      if (trap && lit < HEAT.pan_h - .2 && d > 1 && s.st !== 'jump' && (g > 0 ? d < 2.4 : true) && (down ? s.st === 'down' && s.t + L.see > 23 && R() < L.rate * 5 : R() < L.rate * 1.6)) { b.fan = g || k.t > 26 ? 0 : k.t + 3 * (SIZZ + 9); q.skill = true; return true; }
      if (g === 0) { // ดิบ: วางไข่ขวางทาง วางใต้ตัวเขาตอนล้ม หรือเร่งไฟ
        if (open && !down && d > 1.1 && d < 2.9 && k.t < 40 && R() < L.rate * 4) { q.skill = true; return true; } // เขาพลาด: ตอกใส่เท้า แล้วเร่งไฟต่อ
        if (down && s.st !== 'rise' && s.y < .3 && d > 1.4 && d < 3 && !k.p.length && R() < L.rate * 1.2) { q.skill = true; return true; }
        if (down && s.st !== 'rise' && d > 1.2 && k.t > 20 && R() < L.rate * 1.6) { b.fan = RAW + 12 + R() * GOLD * .5; q.skill = true; return true; }
        if (d > 1.9 && d < 4.2 && !down && k.p.length < 2 && R() < L.rate * (s.st === 'run' ? 2.2 : .3)) { q.skill = true; return true; } // เขาวิ่งมา: ตอกไข่ดักทาง
        if (d > 3.2 && R() < L.rate * (s.st === 'atk' ? 0 : .5)) { b.fan = RAW + 10 + R() * GOLD * .6; q.skill = true; return true; }
      } else if (g === 1) { // สุกพอดี: เข้าไปตัก
        if (d < 2.2 && !down && left > 6 && (open || s.st === 'guard' || R() < L.rate * 1.3)) { q.skill = true; return true; }
        if (wake && d < 2.4 && R() < L.rate) { q.skill = true; return true; }
        if (d > 2.4 && !slick) { go(nx, nz, true); if (me.st === 'run' && d < 3.4 && R() < .06) q[R() < .4 ? 'skill' : 'atk'] = true; return true; }
      } else { // ไหม้: รีบใช้ให้โดน ไม่งั้นลวกมือเปล่า
        if (d < 2.7 && !down && (open || s.st === 'guard' || R() < L.rate * 1.2)) { q.skill = true; return true; }
        if (left < 26 && d < 3 && !down) { q.skill = true; return true; }
      }
      if (d < 2.8 && d > 1.4 && R() < L.rate * .22) { q.jump = true; return true; } void set; void r; void w;
      return false;
    },
    // เร่งไฟจนถึงเวลาที่อยากได้ แล้วปล่อย   โยนแล้วเดินไปรอรับ กดตอนเขาตกใกล้กระทะ
    atk({ w, me, o, q, b, s, R, L, d }) {
      const k = me.k; if (['pan_e', 'pan_t', 'pan_b', 'pan_h'].includes(me.move)) q.skillHeld = b.fan > k.t && !(d < 1.8 && s.st === 'atk');
      const e = who(w, k.by); if (me.move === 'pan_c' && e) { const p = e === o ? s : e, T = (e.vy + Math.sqrt(Math.max(0, e.vy * e.vy + 48 * e.y))) / 24, x = p.x + e.vx * T * .7 - me.x, z = p.z + e.vz * T * .7 - me.z, l = Math.hypot(x, z), rr = eyes.rad(w, p.x, p.z); if (l > .25) { q.x = x / Math.max(1, l); q.z = z / Math.max(1, l); } if (rr > 8 && eyes.rad(w, me.x, me.z) > 7.6 && R() < L.block) { q.x = q.z = 0; } if (b.grab !== me.seq) { b.grab = me.seq; const v = R(); b.gy = v < L.combo * .7 ? 1.75 : v < .95 ? 2.5 : 0; } if (e.vy < 0 && e.y < b.gy && l < 1.3 && !me.buf.atk) q.atk = true; }
    },
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz } = c, k = o.k, old = Math.max(0, k.t - L.see), burnt = old >= RAW + GOLD, gold = !burnt && old >= RAW;
      if (k.g.t > 0 || s.st === 'atk' && s.move === 'pan_u' && o.st === 'atk') { const x = me.x - k.g.x, z = me.z - k.g.z, l = Math.hypot(x, z) || 1; if (b.pot !== o.seq) { b.pot = o.seq; b.brave = R() < L.block + .2; } if (b.brave && l < 2.7) { const e = r > w.R - 1.8 ? 1 : 0; go(x / l + hx * e + nz * .3, z / l + hz * e - nx * .3, true); return true; } }
      for (const p of k.p) if (p[3] > L.see) { const x = me.x - p[0], z = me.z - p[1], l = Math.hypot(x, z) || 1; if (l > POP + .35) continue; if (b.hot !== p[0]) { b.hot = p[0]; b.dodge = R(); } if (b.dodge < L.block) { const e = r > w.R - 1.5 ? 1 : 0; go(x / l + hx * e, z / l + hz * e, true); return true; } if (b.dodge < L.block + .15) { q.guard = true; return true; } } // ไข่ฉ่าใต้เท้า: ก้าวออกหรือยกการ์ด
      // เห็นคราบไข่: เดินผ่าน ไม่วิ่ง
      for (const p of k.p) if (!p[3] && p[2] > L.see && Math.hypot(p[0] - me.x, p[1] - me.z) < 1.5) { if (b.wet !== p[0]) { b.wet = p[0]; b.careful2 = R() < L.block; } if (b.careful2 && me.st === 'run') { go(nx * .6, nz * .6); return true; } }
      if (s.st === 'atk' && s.move === 'pan_ow' && d < 4) { if (d < 1.8) { q.atk = true; go(nx, nz); } else go(nx, nz, true); return true; } // ลวกมืออยู่ เข้าไปเลย
      if (s.st === 'atk' && s.move === 'pan_h' && o.st === 'atk' && d < 3.6 && R() < L.rate * 2) { go(nx, nz, true); if (d < 2.4) q.atk = true; return true; }
      if (s.st === 'atk' && s.move === 'pan_t' && s.t < 14 && d < 2.6) { if (b.toss !== s.seq) { b.toss = s.seq; b.flee = R() < L.block * .8; } if (b.flee) { const e = r > w.R - 1.6; go(e ? nz : -nx, e ? -nx : -nz, true); return true; } }
      if (burnt && d < 3.4 && s.st !== 'atk' && R() < L.rate * 1.6) { go(nx, nz, d > 2.2); if (d < 1.9) q.atk = true; return true; }
      if (gold && d < 2.6 && s.st !== 'atk' && r < w.R - 2 && R() < L.block * .12) { go(-nx, -nz); return true; }
      return false;
    },
  },
};
// จบท่าตอนไข่ไหม้ = ลวกมือ
function end(S, w, f) { if (f.k.o) ouch(S, w, f); else S.set(f, 'idle'); }
// เขาตกมาถึงกระทะ: เราต้องกดพอดี เขาก็กดเหยียบได้พอดีเหมือนกัน   ตัดสินหลังทุกคนขยับแล้ว ใครอยู่ลำดับไหนจึงเท่ากัน
function grab(S, w, f) {
  const k = f.k, M = S.Math, o = who(w, k.by); if (!o || f.st !== 'atk' || f.move !== 'pan_c') { k.by = -1; return; } if (o.stop || f.stop) return;
  if (o.buf.atk > k.j) { k.n++; k.m = 0; } else k.m++; k.j = o.buf.atk; if (o.st !== 'air') return; const near = S.hyp(o.x - f.x, o.z - f.z) < CATCH, my = f.buf.atk > 0 || f.buf.skill > 0;
  if (my && o.vy < 0 && o.y > SOON) { k.by = -1; f.buf.atk = f.buf.skill = 0; S.start(w, f, 'pan_w', S.NONE); flip(S, w, f, 3); return; }
  if (!near || o.vy >= 0 || o.y > LOW) return;
  if (k.n && k.n < 3 && k.m < STEP) { // กดทีเดียวตอนร่วงลงมา: เหยียบกระทะใส่หน้าเจ้าของ   กดรัวหรือกดตั้งแต่โดนโยนไม่ได้ผล
    k.by = -1; const a = o.face, dx = M.sin(a), dz = M.cos(a); o.buf.atk = 0; S.emit(w, 'pan.stomp', { id: f.id, to: o.id, x: f.x, z: f.z }); S.set(o, 'jump'); o.vy = 7; o.combo = 0; o.stop = 5; S.land(w, o, f, S.MOVES.pan_st, dx, dz, true); return;
  }
  if (!my || S.safe(o)) return; k.by = -1; // คนอื่นตีเขาครบชุดกลางอากาศไปแล้ว รับไม่ได้
  const a = k.d > 8 ? f.face : k.d; f.face = a; k.t = 0; S.start(w, f, 'pan_f', S.NONE); f.face = a; f.t = 6; S.emit(w, 'pan.catch', { id: f.id, x: o.x, z: o.z }); S.land(w, f, o, S.MOVES.pan_f, M.sin(a), M.cos(a), false);
}
export default PAN;
