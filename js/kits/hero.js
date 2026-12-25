import { eyes } from '../maps.js';
// เข็มขัดฮีโร่ "ท่านโฆษก": โพสให้คนดู ครบสามฉากแล้วแปลงร่าง
// กฎเดียวของชิ้นนี้: ระเบิดเกิดข้างหลังฮีโร่เสมอ   คนธรรมดาตีให้ล้มแล้วรีบโพส   ฮีโร่กระโดดข้ามหัวไปติดพลุ แล้วหันหลังโพสให้มันระเบิด
export const SCENE = 20, LOOK = 5, HERO = 400, FUSE = 330, PANTS = 50, STALE = 300; // หนึ่งฉากกี่ tick / คนดูต้องอยู่ใกล้แค่ไหน / เป็นฮีโร่ได้นานเท่าไร / พลุติดอยู่นานเท่าไร / กางเกงหลุดนานเท่าไร
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const POSES = ['hero_s', 'hero_h', 'hero_x', 'hero_r', 'hero_u'], PLANT = { hero_a1: 1, hero_a2: 1, hero_a3: 1, hero_e: 1, hero_jh: 1, hero_g2: 1 };
export const ZONE = { hero_b1: [1.45, 1.35], hero_b3: [1.9, 2.3], hero_uf: [1.7, 2.5] }; // ระเบิดอยู่ข้างหลังกี่เมตร / กว้างกี่เมตร
export const behind = (S, f, o) => S.Math.abs(S.wrap(S.dirTo(f, o) - f.face)) > 1.6;
const HEROIC = { atk: 'hero_a1', skill: 'hero_x', dash: 'hero_e', rskill: 'hero_r', jatk: 'hero_jh', jskill: 'hero_v', gatk: 'hero_g', gskill: 'hero_k', ult: 'hero_u' };

// คนที่มีพลุติดตัว   มีเกินสองคนต้องจำว่าใคร (k.by) ไม่ใช่คนที่ใกล้ที่สุด
function star(S, w, f) { if (!S.many(w) || !f.k.n) return S.nearest(w, f); const o = w.f[f.k.by]; return o && !o.out ? o : null; }
// ระเบิดหลังฉาก: ใครอยู่ในวงข้างหลังก็โดน
function blast(S, w, f, move) {
  const [D, r] = ZONE[move], x = f.x - S.Math.sin(f.face) * D, z = f.z - S.Math.cos(f.face) * D; S.emit(w, 'hero.boom', { id: f.id, x, z, r, big: move === 'hero_b1' ? 0 : 1 });
  for (const o of S.foes(w, f)) if (S.hyp(o.x - x, o.z - z) < r + .25 && S.Math.abs(o.y - f.y) < 1.9 && !S.safe(o)) { const d = S.hyp(o.x - f.x, o.z - f.z) || 1; S.touchHit(w, f, o, S.MOVES[move], x, z, (o.x - f.x) / d, (o.z - f.z) / d); }
}
// ฮีโร่ไม่หันไปมองระเบิด: พลุทำงานเฉพาะคนที่อยู่ข้างหลัง
function boom(S, w, f) {
  const k = f.k, o = star(S, w, f), n = k.n; if (!n || !o) return blast(S, w, f, 'hero_b1');
  if (S.safe(o)) { S.emit(w, 'hero.wait', { id: f.id }); return; } // เขายังไม่ลุก พลุยังอยู่
  k.n = 0; if (!behind(S, f, o)) { S.emit(w, 'hero.dud', { id: f.id, x: o.x, z: o.z, front: 1 }); return; }
  const d = S.hyp(o.x - f.x, o.z - f.z) || 1; S.emit(w, 'hero.pop', { id: f.id, x: o.x, z: o.z, n }); S.touchHit(w, f, o, S.MOVES['hero_n' + n], o.x, o.z, (o.x - f.x) / d, (o.z - f.z) / d);
}
function change(S, w, f, t) { const k = f.k; k.h = 1; k.t = t; k.s = 0; k.n = 0; k.d = 0; S.emit(w, 'hero.change', { id: f.id, x: f.x, z: f.z }); }
const away = (S, w, f) => { const o = star(S, w, f); if (o) f.face = S.wrap(S.dirTo(f, o) + S.Math.PI); };

const HERO_KIT = {
  mana: { cost: { hero_p: 0 } }, // ดึงกางเกงขึ้น
  id: 'hero',
  item: { name: 'เข็มขัดฮีโร่', style: 'สายโพส', range: 'ใกล้', quirk: 'โพสครบสามฉากได้แปลงร่าง ระเบิดเกิดข้างหลังเสมอ เป็นฮีโร่แล้วกระโดดข้ามไปติดพลุ หันหลังโพสให้ระเบิด',
    slots: { atk: 'hero_1', skill: 'hero_s', hold: 'hero_h', dash: 'hero_d', rskill: 'hero_r', jatk: 'hero_j', jskill: 'hero_v', gatk: 'hero_g', gskill: 'hero_k', ult: 'hero_u' } },
  weak: [
    { text: 'โพสยาวหลายฉากให้วิ่งไปเตะ กางเกงหลุด ต้องถ่ายใหม่หมด โพสสั้นให้ยกการ์ด', on: ['hero_h'], cue: 'เตะเลย!' },
    { text: 'แปลงร่างแล้วอย่าหนี เข้าไปตี ทุกทีที่โดน เวลาเป็นฮีโร่จะหดลง' },
    { text: 'โดนติดพลุแล้ว พอเขาหันหลังโพสให้ยกการ์ดค้างไว้ อย่าวิ่งเข้าไป', on: ['hero_x'], cue: 'ยกการ์ด!' },
  ],
  moves: {
    // ---------- คนธรรมดา ----------
    hero_1: { light: 1, name: 'หมัดซ้อมบท', from: 5, to: 7, next: 11, len: 25, dmg: 4, reach: 1.28, side: .68, step: 3.2, push: 2.6, stun: 20, react: 'headL', chain: 'hero_2' },
    hero_2: light({ name: 'ศอกซ้อมบท', from: 6, to: 8, next: 12, len: 27, dmg: 5, reach: 1.28, side: .7, step: 3.4, push: 2.6, stun: 24, react: 'headR', chain: 'hero_3' }),
    hero_3: light({ name: 'ถีบเข้าฉาก', from: 9, to: 12, next: 20, len: 36, dmg: 4, lv: 2, reach: 1.5, step: 3.6, push: 4, up: 5.6, react: 'launch' }),
    hero_s: { skill: 1, aim: 1, name: 'เล่นหนึ่งฉาก', from: 24, to: 24, next: 99, len: 54, dmg: 0, hold: 'hero_h', quiet: 1 },
    hero_h: heavy({ aim: 1, name: 'เล่นยาวสามฉาก', from: 24, to: 24, next: 199, len: 120, dmg: 0, quiet: 1 }),
    hero_p: light({ name: 'ดึงกางเกงขึ้น', from: 16, to: 16, next: 99, len: 26, dmg: 0, quiet: 1 }),
    hero_d: { light: 1, name: 'บินที่ยังบินไม่ได้', from: 10, to: 20, next: 99, len: 46, dmg: 5, reach: 1.15, step: 9.4, push: 3, up: 4.4, lv: 2, react: 'launch' },
    hero_j: { light: 1, name: 'ทิ้งพุง', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.35, push: 5, up: 4.8, react: 'launch', drop: 1, land: 26 },
    // ---------- ใช้ได้ทั้งสองร่าง ----------
    hero_r: { skill: 1, name: 'ไถลเข่าเข้าฉาก', from: 24, to: 24, next: 99, len: 54, dmg: 0, inv: [4, 24], quiet: 1 },
    hero_r2: { skill: 1, name: 'มุกซ้ำ', from: 24, to: 24, next: 99, len: 62, dmg: 0, quiet: 1 }, // ไถลซ้ำเร็วไป เข็มขัดไม่ระเบิดให้
    hero_v: { light: 1, name: 'โพสกลางฟ้า', air: 1, from: 14, to: 14, next: 99, len: 60, dmg: 0, land: 14 },
    hero_g: { light: 1, name: 'หมุนตัวเข้ามุมกล้อง', parry: { win: 14, to: 'hero_g2' }, len: 44 },
    hero_g2: light({ name: 'สะโพกดีด', lv: 2, from: 8, to: 16, next: 24, len: 38, dmg: 4, far: 4, side: .8, reach: 1.25, push: 7, up: 5, react: 'spin' }),
    hero_k: { skill: 1, name: 'กอดอกไม่สะเทือน', parry: { win: 14, heavy: 1, to: 'hero_k2' }, len: 46, quiet: 1 },
    hero_k2: heavy({ name: 'อกกระแทก', lv: 3, from: 10, to: 13, next: 99, len: 42, dmg: 6, shape: 'cone', step: 7, reach: 2.4, ang: .8, push: 10, up: 5, react: 'blast' }),
    // ---------- ร่างฮีโร่: ทุกหมัดพาข้ามไปอยู่อีกฝั่ง ----------
    hero_a1: { light: 1, aim: 1, name: 'ข้ามไหล่ติดพลุ', from: 8, to: 15, next: 18, len: 34, dmg: 3, reach: 1.15, side: .7, push: .5, stun: 25, react: 'headL', chain: 'hero_a2', far: 2.6 },
    hero_a2: light({ name: 'ตีลังกาติดพลุ', from: 8, to: 15, next: 18, len: 34, dmg: 3, reach: 1.15, side: .7, push: .5, stun: 26, react: 'headR', chain: 'hero_a3', far: 2.6 }),
    hero_a3: light({ name: 'ปิดกล้อง', from: 9, to: 17, next: 20, len: 40, dmg: 4, reach: 1.2, side: .75, push: .5, stun: 44, react: 'gut', far: 2.8 }),
    hero_e: { light: 1, aim: 1, name: 'พุ่งทะลุฉาก', from: 12, to: 21, next: 25, len: 44, dmg: 5, lv: 2, reach: 1.2, side: .7, push: .5, stun: 28, react: 'gut', far: 5 },
    hero_jh: { light: 1, aim: 1, name: 'ส้นตอกพลุ', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 6, shape: 'round', reach: 1.45, push: 2, stun: 34, react: 'gut', drop: 1, land: 20 },
    hero_x: { skill: 1, name: 'ห้ามหันไปมอง', from: 20, to: 20, next: 99, len: 46, dmg: 0, quiet: 1 },
    // ---------- ตัวระเบิด ----------
    hero_b1: light({ name: 'ระเบิดหลังฉาก', pop: 1, lv: 2, dmg: 8, push: 7, up: 4.8, react: 'blast' }),
    hero_b3: heavy({ name: 'ระเบิดเปิดม่าน', lv: 3, dmg: 12, push: 7, up: 6, react: 'blast' }),
    hero_n1: light({ name: 'พลุหนึ่งดอก', pop: 1, lv: 2, dmg: 5, push: 5, up: 4.6, react: 'launch' }),
    hero_n2: heavy({ name: 'พลุสองดอก', lv: 2, dmg: 11, push: 8, up: 5.4, react: 'blast' }),
    hero_n3: heavy({ name: 'พลุสามดอก', lv: 3, dmg: 14, push: 7, up: 6.4, react: 'blast' }),
    hero_uk: heavy({ name: 'ม่านคลุมหัว', lv: 2, dmg: 4, push: .5, stun: 50, react: 'gut' }),
    hero_uf: heavy({ name: 'ปิดม่าน', lv: 3, dmg: 9, push: 7, up: 7, react: 'blast' }),
    hero_u: { skill: 1, aim: 1, name: 'ปิดม่าน', lv: 3, from: 30, to: 30, next: 199, len: 124, dmg: 0, ult: 1, inv: [31, 62] },
  },
  // h = เป็นฮีโร่อยู่ไหม  t = เวลาฮีโร่ที่เหลือ  s = ถ่ายไปกี่ฉาก  q = ฉากนี้เดินไปแค่ไหน  c = เทกนี้ได้กี่ฉาก  e = จบโพสตอนไหน  m = ไม่มีคนดูมานานเท่าไร
  // n ft = พลุที่ติดตัวเขา กับเวลาที่เหลือ  p = กำลังโพส  d = กางเกงหลุดเหลืออีกเท่าไร  v = โพสกลางฟ้าไปแล้ว  r = อีกนานไหมมุกไถลถึงจะไม่ซ้ำ  g = ต้องหมุนตัวก่อน  x z = จุดที่จะไปลง
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'ระเบิดเกิดข้างหลังเราเสมอ โพสท่าครบสามฉากได้แปลงร่าง แต่โดนตีตอนโพส กางเกงจะหลุด',
    tips: {
      hero_1: ['กดรัวต่อยสามที ทีสุดท้ายถีบเขาปลิว', 'ใช้ตอนยืนใกล้กัน เขาล้มแล้วมีเวลาโพสท่า'],
      hero_s: ['โพสท่าหนึ่งฉาก จบแล้วระเบิดข้างหลังเรา', 'ใช้ตอนเขาอยู่ใกล้ให้เขาเห็น ครบสามฉากได้แปลงร่าง'],
      hero_h: ['ค้างไว้โพสต่อกันจนครบสามฉาก แล้วแปลงร่าง', 'ใช้ตอนเขาล้มอยู่ใกล้ๆ โดนตีกลางคันกางเกงหลุด'],
      hero_d: ['วิ่งแล้วพุ่งตัวชนเขา', 'ใช้ตอนเขาอยู่ห่าง'],
      hero_r: ['ไถลเข่าไปหาเขา ตอนไถลไม่มีใครตีโดน จบแล้วระเบิด', 'ใช้ตอนเขากำลังออกท่า ใช้ซ้ำใน 5 วินาทีจะไม่ระเบิด'],
      hero_j: ['ทิ้งพุงลงมาทับเขา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      hero_v: ['โพสกลางอากาศ ระเบิดข้างหลังดันเราพุ่งไปข้างหน้า', 'ใช้ตอนเขาอยู่ข้างหลัง หรืออยากหนีไปไกลๆ'],
      hero_g: ['ตั้งท่ารอ เขาตีมา เราหมุนตัวเอาสะโพกดีด', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      hero_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วเอาอกกระแทกกลับ', 'ใช้ตอนเห็นเขาง้างสกิลใส่ใกล้ๆ'],
      hero_u: ['โดดข้ามเขา คลุมผ้าใส่หัว แล้วระเบิด ได้แปลงร่างเลย', 'ใช้ตอนเขาอยู่ใกล้ๆ ตรงหน้า'],
      hero_p: ['ดึงกางเกงขึ้น แล้วกลับมาโพสท่าได้', 'ใช้ทันทีที่กางเกงหลุด เพราะระหว่างนั้นเราวิ่งช้า'],
      hero_a1: ['กดรัวตีลังกาข้ามตัวเขา ติดพลุไว้ทีละดอก', 'ใช้ติดให้ครบสามดอก แล้วกดสกิลให้ระเบิด'],
      hero_x: ['หันหลังใส่ แล้วพลุบนตัวเขาระเบิดทุกดอก', 'ใช้ตอนติดพลุแล้ว ยิ่งหลายดอกยิ่งแรง'],
      hero_e: ['พุ่งทะลุตัวเขา ติดพลุไว้หนึ่งดอก', 'ใช้ตอนเขาอยู่ห่าง แล้วกดสกิลให้ระเบิด'],
      hero_jh: ['กระทืบลงมาบนตัวเขา ติดพลุไว้หนึ่งดอก', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
    },
    forms: [
      { name: 'ตอนแปลงร่างแล้ว', how: 'โพสครบสามฉาก หรือใช้อัลติ', gap: 1.4, set(f) { f.k.h = 1; f.k.t = HERO; },
        tips: { hero_r: ['ไถลเข่า จบแล้วพลุที่ติดบนตัวเขาระเบิด', 'ใช้ตอนติดพลุแล้วเขากำลังออกท่าใส่'], hero_v: ['โพสกลางอากาศ แล้วพลุที่ติดบนตัวเขาระเบิด', 'ใช้ตอนติดพลุแล้วโดดข้ามเขาไป'] },
        show: { hero_a1: { gap: 1.2, len: 120 }, hero_x: { gap: 1.2, set(f) { f.k.n = 3; f.k.ft = FUSE; } }, hero_e: { gap: 3.4 }, hero_r: { gap: 3, set(f) { f.k.n = 2; f.k.ft = FUSE; } }, hero_v: { gap: .9, me: '2-40 run fwd, 8 jump, 22 skill', set(f) { f.k.n = 2; f.k.ft = FUSE; } } } },
      { name: 'ตอนกางเกงหลุด', how: 'โดนตีระหว่างโพสท่า', gap: 3, slots: { skill: 'hero_p', rskill: 'hero_p', hold: '' }, set(f) { f.k.d = 400; } },
    ],
    show: { hero_s: { gap: 1.5 }, hero_h: { gap: 1.7, me: '10-110 skill' }, hero_r: { gap: 3 }, hero_v: { gap: .9, me: '2-40 run fwd, 8 jump, 22 skill' }, hero_u: { gap: 2 } },
    also: { hero_r2: 'hero_r' }, // ท่าที่เกมต่อให้เอง อธิบายไว้ในข้อความของท่าไหน
  },
  state: () => ({ h: 0, t: 0, s: 0, q: 0, c: 0, e: 0, m: 0, n: 0, ft: 0, p: 0, d: 0, v: 0, r: 0, g: 0, x: 0, z: 0 }),
  slots: f => f.k?.h ? HEROIC : null,
  pick(S, w, f, id) { const k = f.k; if (k.d > 0 && (id === 'hero_s' || id === 'hero_r')) return 'hero_p'; if (id === 'hero_r' && k.r > 0) return 'hero_r2'; if (id === 'hero_v' && k.v) return k.h ? 'hero_jh' : 'hero_j'; },
  hold: (S, w, f) => !f.k.d,
  act(S, w, f, q, m, u) {
    let o = S.nearest(w, f); const k = f.k, M = S.Math, id = f.move, t = f.t, still = () => { u.drag(.75); u.move(); u.clampEdge(); };
    if (t === 1) { k.p = POSES.includes(id) ? 1 : 0; k.e = 0; k.g = 0; k.m = 0; if (id === 'hero_s') { k.q = 0; k.c = 0; } }
    if (id === 'hero_s' || id === 'hero_h') {
      still(); if (id === 'hero_h') k.p = k.e ? 0 : 1; if (t === (id === 'hero_h' ? 5 : 2)) away(S, w, f);
      if (k.e) { if (t - k.e > 12) S.set(f, 'idle'); return true; }
      if (o && S.hyp(o.x - f.x, o.z - f.z) < LOOK) { k.q++; k.m = 0; } else if (++k.m === 14) S.emit(w, 'hero.alone', { id: f.id, x: f.x, z: f.z }); // ไม่มีคนดู ฉากไม่เดิน
      if (k.m > 34) { k.e = t; k.p = 0; return true; }
      if (k.q >= SCENE) {
        k.q = 0; k.s++; k.c++; S.emit(w, 'hero.scene', { id: f.id, x: f.x, z: f.z, n: k.s });
        if (k.s >= 3) { k.e = t; k.p = 0; f.inv = 14; change(S, w, f, HERO); blast(S, w, f, 'hero_b3'); } else if (id === 'hero_s' || !f.held) { k.e = t; k.p = 0; blast(S, w, f, 'hero_b1'); }
      }
      return true;
    }
    if (id === 'hero_p') { still(); if (t === m.from) { k.d = 0; S.emit(w, 'hero.up', { id: f.id }); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'hero_x') { // เขาอยู่ข้างหน้าต้องหมุนตัวก่อน จึงช้ากว่า
      still(); const p = star(S, w, f); if (t === 1 && p && !behind(S, f, p)) k.g = 13; if (t === 6 && k.g) away(S, w, f); const T = t - k.g;
      if (T === m.from) { boom(S, w, f); k.p = 0; } if (T >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'hero_r' || id === 'hero_r2') {
      if (id === 'hero_r') k.r = STALE; if (t < 18) { f.vx = M.sin(f.face) * 9; f.vz = M.cos(f.face) * 9; } else u.drag(.78); u.move(); u.clampEdge();
      if (t === m.from) { if (id === 'hero_r') boom(S, w, f); else S.emit(w, 'hero.stale', { id: f.id, x: f.x, z: f.z }); k.p = 0; } if (t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'hero_v') { // แรงระเบิดข้างหลังดันตัวพุ่งไปข้างหน้า ได้ครั้งเดียวต่อการกระโดด
      if (t < m.from) { f.vy = M.max(f.vy - .2, 0) * .8; u.drag(.9); } if (t === m.from) { k.v = 1; boom(S, w, f); f.vx = M.sin(f.face) * 7.5; f.vz = M.cos(f.face) * 7.5; f.vy = 5.2; } if (t > m.from + 10) { S.set(f, 'jump'); return true; } return;
    }
    if (m.far) return vault(S, w, f, m, u, o);
    if (id === 'hero_u') {
      if (t < 30) { still(); if (o) f.face = S.dirTo(f, o); return true; } if (t === 30) { HERO_KIT.cast(S, w, f); k.p = 0; }
      if (t < 50) { f.vx = f.vz = 0; f.y = 1.9 * M.sin(M.min(1, (t - 29) / 14) * 1.57); if (o && t < 38) f.face = S.dirTo(f, o); if (t === 38) aim(S, w, f, o, 7.5); return true; }
      if (t <= 60) { const r = 61 - t; f.vx = (k.x - f.x) / r * S.HZ; f.vz = (k.z - f.z) / r * S.HZ; f.y = 1.9 * (r - 1) / 11; u.move(); if (o && !k.g && !S.safe(o) && S.hyp(o.x - f.x, o.z - f.z) < 1.15 && M.abs(o.y - f.y) < 2) { k.g = 1; const h = S.touchHit(w, f, o, S.MOVES.hero_uk, o.x, o.z, M.sin(f.face), M.cos(f.face)); if (h === 'hit') { k.n = 3; k.ft = FUSE; if (S.many(w)) k.by = o.id; } } if (t === 60) { f.y = 0; f.vx = f.vz = 0; k.p = 1; S.emit(w, 'hero.stand', { id: f.id, x: f.x, z: f.z }); } return true; }
      still(); if (t === 90) { k.p = 0; o = star(S, w, f); const hot = k.n > 0 && o && behind(S, f, o) && !S.safe(o); k.n = 0; if (hot) { const d = S.hyp(o.x - f.x, o.z - f.z) || 1; S.emit(w, 'hero.end', { id: f.id, x: o.x, z: o.z }); S.touchHit(w, f, o, S.MOVES.hero_uf, o.x, o.z, (o.x - f.x) / d, (o.z - f.z) / d); } else blast(S, w, f, 'hero_uf'); }
      if (t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  cast(S, w, f) { const k = f.k, left = k.t; change(S, w, f, S.Math.max(left, 210)); S.emit(w, 'hero.finale', { id: f.id, x: f.x, z: f.z }); },
  hit(S, w, f, o, m, r) { if (!f.k.h || !PLANT[m.id] || r.ko) return; if (S.many(w)) { if (f.k.by !== o.id) f.k.n = 0; f.k.by = o.id; } f.k.n = S.Math.min(3, f.k.n + 1); f.k.ft = FUSE; S.emit(w, 'hero.plant', { id: f.id, to: o.id, x: o.x, z: o.z, n: f.k.n }); },
  // โดนกลางโพส: คัต! เข็มขัดหลุด
  hurt(S, w, o, f, m) {
    const k = o.k; if (k.p) { k.p = 0; S.emit(w, 'hero.cut', { id: o.id, to: f.id, x: o.x, z: o.z, n: k.s }); k.s = 0; k.n = 0; if (k.h) k.t = S.Math.max(1, k.t - 120); else k.d = PANTS; }
    else if (k.h) k.t = S.Math.max(1, k.t - 24);
  },
  tick(S, w, f) {
    const k = f.k, act = f.st === 'atk'; if (k.r > 0) k.r--; if (!act) k.p = 0; if (f.y <= 0 && f.st !== 'jump' && !act) k.v = 0;
    if (k.h && !(act && f.move === 'hero_u') && --k.t <= 0) { k.h = 0; k.t = 0; k.n = 0; S.emit(w, 'hero.over', { id: f.id, x: f.x, z: f.z }); }
    if (k.n > 0 && !act && (--k.ft <= 0 || S.many(w) && !star(S, w, f))) { const o = star(S, w, f) || f; k.n = 0; S.emit(w, 'hero.dud', { id: f.id, x: o.x, z: o.z, front: 0 }); }
    if (k.d > 0) { if (--k.d === 0) S.emit(w, 'hero.up', { id: f.id }); if (f.st === 'run' || f.st === 'walk') { f.vx *= .86; f.vz *= .86; } } // กางเกงกองที่ข้อเท้า วิ่งไม่ออก
  },
  drill(f) { if (f.k) { f.k.d = 0; if (f.k.t > 1) f.k.t = 1; } },
  bot: {
    swing: { hero_g2: 4.6 }, // สะโพกดีดพุ่งเองในท่า ตัวเลขในตารางบอกไกลเกินจริง
    // ตะลุมบอน: ติดพลุใครไว้ต้องไประเบิดคนนั้น   ยังไม่แปลงร่างก็รอจังหวะที่ไม่มีใครสนใจ แล้วโพสให้คนทั้งสนามดู
    // โพสกลางฟ้าดันตัวไปข้างหน้าราวสี่เมตร จะพ้นขอบก็อย่ากด
    mend({ w, me, q }) { if (!q.skill || me.k.v || me.y < .05 || me.st === 'atk') return; const l = Math.hypot(q.x, q.z), x = l > .1 ? q.x / l : Math.sin(me.face), z = l > .1 ? q.z / l : Math.cos(me.face); if (eyes.rad(w, me.x + x * 4.2, me.z + z * 4.2) > w.R - .4) { q.skill = false; [q.x, q.z] = eyes.home(w, me.x, me.z); } },
    pal: me => me.k.h && me.k.n > 0 ? me.k.by : -1, taste: (w, me, o) => !me.k.h && ['down', 'air'].includes(o.st) ? -2.2 : 0,
    chance({ w, me, q, b, R, L }) {
      const k = me.k, foes = w.f.filter(o => o !== me && !o.out), D = o => Math.hypot(o.x - me.x, o.z - me.z), hunter = Math.min(9, ...foes.filter(o => o.tg === me.id && !['down', 'rise', 'fall', 'ledge'].includes(o.st)).map(D));
      if (me.st === 'atk') { if ((me.move === 'hero_s' || me.move === 'hero_h') && hunter < 2.3 && k.s > 0) b.load = 0; return false; }
      if (k.h || k.d > 0 || !['idle', 'walk', 'run'].includes(me.st) || !foes.some(o => D(o) < LOOK - .4) || hunter < 3) return false;
      if (R() > L.rate * (hunter > 5 ? 3 : 1.3)) return false; q.x = q.z = 0; q.skill = true; b.load = hunter > 4.2 ? 90 : 34; return true;
    },
    near: 1.75, rush: .45,
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go } = c, k = me.k, a = Math.atan2(nx, nz) - me.face, back = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 1.6, down = ['down', 'air', 'rise'].includes(s.st), tricky = s.st === 'atk' && b.guardKey !== s.seq; b.load = 0;
      const hitIn = tricky ? (c.S.MOVES[s.move].from || 0) - s.t - L.see : 0; // อีกกี่ tick หมัดเขาถึงตัว ตั้งท่ารอได้ 14 tick
      if (d < 1.9 && tricky) { b.guardKey = s.seq; if (hitIn < 1 || hitIn > 12) return false; const x = R(); if (x < L.block * .3) { q.guard = q.atk = true; return true; } if (x < L.block * .46) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d > 1.4 && d < 6.5 && !down && s.st !== 'atk' && R() < L.rate) { q.ult = true; return true; }
      if (d > 2.2 && d < 5.2 && s.st === 'atk' && s.t > 6 && b.farKey !== s.seq && !k.d) { b.farKey = s.seq; if (R() < L.block * .75) b.dash = w.tick + 22; } // เขายืนยิงจากไกล: วิ่งเข้าไปตัด
      if (o.item === 'bus' && o.k.s > 0) { b.dash = 0; if (!o.k.big && o.k.c > 0 && o.k.c < 75 && d > 1.6 && r < w.R - 1.6) { go(nz * b.strafe, -nx * b.strafe, true); return true; } } // ป้ายรถเมล์ปักอยู่: อย่าวิ่งผ่านเลน ใกล้มาแล้วก้าวออกข้าง
      if (b.dash > w.tick) { go(nx, nz, true); if (me.st === 'run' && !k.r && s.t < 26 && R() < .3) { q.skill = true; b.dash = 0; } else if (me.st === 'run' && d < (k.h ? 4.6 : 3.2)) { q.atk = true; b.dash = 0; } return true; }
      if (d > 3 && d < 7 && !k.d && !down && s.st !== 'atk' && R() < L.rate * 1.5) b.dash = w.tick + 26; // อย่าเดินเข้าไปให้เขายิง วิ่งเลย
      if (k.h) {
        if (k.n > 0 && !down && d < 6.5 && (back || s.st === 'hurt') && R() < L.rate * (k.n > 1 ? 5 : 2)) { q.skill = true; return true; }
        if (d > 2.2 && d < 5 && me.st === 'run' && R() < L.rate * 2.5) { q[k.n > 1 && d < 3 && R() < .4 ? 'skill' : 'atk'] = true; go(nx, nz, true); return true; }
        if (d < 2.8 && !down && R() < L.rate * 1.6) { q.atk = true; go(nx, nz); return true; }
        if (d < 3.4 && R() < L.rate * .35) { q.jump = true; return true; }
        if (d > 2.4 && !down) { go(nx, nz, true); return true; } return false;
      }
      if (k.d > 0) { if (d > 2.2 && R() < L.rate * 2) { q.skill = true; return true; } if (d < 3.4 && r < w.R - 2.4) { go(-nx, -nz); return true; } return false; }
      if (down && s.st !== 'rise' && d < LOOK - .5 && R() < L.rate * 5) { q.skill = true; b.load = s.st === 'air' && R() < .7 ? 34 : R() < .25 ? 90 : 0; return true; } // เขาล้มอยู่ รีบโพส
      if (d > 3 && d < LOOK - .3 && s.st !== 'atk' && R() < L.rate * (k.s > 1 ? .5 : .15)) { q.skill = true; return true; } // เสี่ยงโพสต่อหน้า
      if (me.st === 'run' && !k.r && d > 1.4 && d < 3.2 && R() < L.rate * .6) { q.skill = true; go(nx, nz, true); return true; }
      if (d < 2.6 && d > 1.4 && R() < L.rate * .3) { q.jump = true; return true; }
      return false;
    },
    atk({ me, q, b, s, R, L }) { if (me.move === 'hero_s' || me.move === 'hero_h') q.skillHeld = me.t < b.load; if (['hero_a3', 'hero_e', 'hero_jh'].includes(me.move) && me.hits.length && !me.blocked && R() < L.combo * .4) { q.skill = true; q.atk = false; } if (me.move === 'hero_3' && me.hits.length && me.t > 12) { q.atk = false; if (R() < L.combo * .3) { q.skill = true; b.load = R() < L.block ? 34 : 0; } } void s; },
    // คนที่สู้กับฮีโร่: เห็นโพสแล้ววิ่งไปเตะ ไกลเกินก็ถอยไม่ให้มีคนดู โดนติดพลุก็อ้อมไปข้างหน้า
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz } = c, k = o.k, posing = s.st === 'atk' && ['hero_s', 'hero_h', 'hero_x'].includes(s.move) && o.st === 'atk';
      if (posing) {
        if (b.cut !== s.seq) { b.cut = s.seq; b.brave = R() < L.block + .25; } if (!b.brave) return false;
        if (L.learn === 1 && s.move !== 'hero_h') { // นับจังหวะพลุข้างหลัง: ไปถึงไม่ทันก็อยู่นอกวงก่อน พอระเบิดแล้วค่อยวิ่งเข้า
          const B = s.move === 'hero_s' ? 20 : 33, C = s.move === 'hero_s' ? 33 : 59, now = s.t + L.see, left = now < B ? B - now : B + C - now, need = d < 1.75 ? 8 : 12 + (d - 1.75) * 9;
          if (need > left - 1 && d < 3.6 && r < w.R - 1.4) { go(-nx, -nz, true); return true; } if (need > left - 1) { go(nz * b.strafe * .5, -nx * b.strafe * .5); return true; }
        }
        if (d < 1.75) { q.atk = true; go(nx, nz); return true; } if (d < 3.7) { go(nx, nz, true); if (me.st === 'run' && d < 3) q.atk = true; return true; }
        if (!k.h && r < w.R - 1.5) { go(-nx, -nz, true); return true; } return false;
      }
      if (s.st === 'atk' && s.move === 'hero_u') { // เห็นเขาลอยขึ้นไปแล้ว วิ่งออกข้างตอนจุดเตะล็อก   ลงมาแล้วยืนโพสก็วิ่งไปเตะ
        if (b.cut !== s.seq) { b.cut = s.seq; b.brave = R() < L.block + .1; } if (!b.brave) return false;
        if (s.t < 26) { if (d < 2) { q.atk = true; go(nx, nz); } else go(nx, nz, true); return true; } if (o.t < 60) { const e = r > w.R - 2.4 ? 1 : 0; go(nz * b.strafe + hx * e, -nx * b.strafe + hz * e, true); return true; }
        if (s.t > 58 && d < 4) { if (d < 1.75) q.atk = true; go(nx, nz, true); return true; }
      }
      if (k.h && k.n > 1 && (w.f.length < 3 || k.by === me.id) && d < 3.4 && R() < L.block * .5) { const fx = o.x + Math.sin(o.face) * 1.3 - me.x, fz = o.z + Math.cos(o.face) * 1.3 - me.z, l = Math.hypot(fx, fz) || 1; go(fx / l, fz / l, true); return true; }
      return false;
    },
  },
};
// ล็อกจุดลงไว้หลังเขาแล้วพุ่งข้ามไป   เขาขยับหนีหลังล็อกแล้วก็พลาด
function aim(S, w, f, o, max) {
  const k = f.k, d = o ? S.hyp(o.x - f.x, o.z - f.z) : 99; if (o && d < max) f.face = S.dirTo(f, o); const go = o && d < max && !S.safe(o) ? d + 1.35 : max * .8, [x, z] = S.inside(w, f.x + S.Math.sin(f.face) * go, f.z + S.Math.cos(f.face) * go, .5); k.x = x; k.z = z;
}
function vault(S, w, f, m, u, o) {
  const k = f.k, t = f.t, A = m.from - 3; if (t < A) { u.drag(.75); u.move(); u.clampEdge(); return true; } if (t > m.to) { f.y = 0; f.vy = 0; return; }
  if (t === A) aim(S, w, f, o, m.far); if (f.blocked) { f.y = S.Math.max(0, f.y - .16); u.drag(.8); u.move(); u.clampEdge(); return true; } // โดนกันไว้ ข้ามไม่ได้
  const r = m.to - t + 1; f.vx = (k.x - f.x) / r * S.HZ; f.vz = (k.z - f.z) / r * S.HZ; f.y = 1.3 * S.Math.sin(S.Math.min(1, (t - A) / (m.to - A)) * 3.14159); u.move(); if (t === m.to) { f.y = 0; f.vx *= .25; f.vz *= .25; } return true;
}
export default HERO_KIT;
