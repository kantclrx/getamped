// แหวนเพลิงดื้อ: ในแหวนเขาแพะมีไฟแพะจอมดื้อ มันโขกไปทางหนึ่ง เจ้าของโดนถีบไปอีกทางเสมอ
// - หงุดหงิด 3 ขั้น: พ่นแต่ละครั้งดังกว่าครั้งก่อน โดนตีก็ยิ่งหงุดหงิด   พ่นขั้นสามแล้วหอบ พ่นไม่ออกไปพักหนึ่ง
// - ทิศที่พ่นคือทิศที่ก้านชี้ จึงใช้พ่นใส่ พ่นหลังเพื่อพุ่งชน พ่นลงเพื่อบิน และพ่นออกนอกขอบเพื่อถีบตัวกลับ
export const PANT = 78, CALM = 130, GO = 11, FARS = [1.3, 3.4, 5, 6.6], WIDE = [.5, .62, .8, 1.05], KICK = [2.5, 6, 10, 15.5], UP = 28, DOWN = 96, SLAM = 2.45, LOCK = 16; // หอบกี่ tick / เงียบไปนานเท่านี้ค่อยหายหงุดหงิดหนึ่งขั้น / ไฟวิ่งเร็วเท่าไร / ไปไกล กว้าง และถีบเจ้าของแรงแค่ไหนในแต่ละขั้น / อัลติ: ลอยขึ้น ลงถึงพื้น รัศมี ล็อกเงาก่อนลงกี่ tick
const BLAST = ['ring_f0', 'ring_f1', 'ring_f2', 'ring_f3'], DRAG = .905;
export const loud = k => k.c > 0 ? 0 : k.a + 1; // ครั้งต่อไปจะดังขั้นไหน
const shot = lv => ({ v: GO + lv * 1.2, len: (FARS[lv] * 60 / (GO + lv * 1.2)) | 0, r: WIDE[lv] + .08, grow: 0, over: lv > 2 ? 1.35 : .95, own: 1 });
// โดนถีบแล้วจะไถลไปหยุดตรงไหน (ใช้ทั้งบอตและเครื่องหมายบนพื้น)
export const slide = lv => KICK[lv] / 60 / (1 - DRAG);

function used(S, w, f, lv) { const k = f.k; k.r = CALM; if (lv > 2) { k.a = 0; k.c = PANT; S.emit(w, 'ring.pant', { id: f.id, x: f.x, z: f.z }); } else if (lv > 0) k.a = S.Math.min(2, k.a + 1); }
function blast(S, w, f, a, lv, move) {
  const x = S.Math.sin(a), z = S.Math.cos(a); w.shots.push({ n: ++w.shotN, by: f.id, move: BLAST[lv], x: f.x + x * .7, z: f.z + z * .7, dx: x, dz: z, t: 0, k: 1, port: 0, hits: [] }); // ใช้ระบบของที่ยิงของแกน ทุกชิ้นจึงปัด ฟัน สะท้อนได้เอง
  S.emit(w, 'ring.blast', { id: f.id, x: f.x, y: f.y, z: f.z, dx: x, dz: z, lv, move });
}
const aimAt = (S, w, f) => { const o = S.nearest(w, f); return o ? S.dirTo(f, o) : f.face; };
// ก้านไม่ชี้ หรือชี้ใกล้ตัวเขา = เล็งเขา   ชี้ทางอื่น = พ่นทางนั้นจริงๆ
function want(S, w, f, u) { const to = aimAt(S, w, f); if (u.mag < .3) return to; const a = S.Math.atan2(u.ix, u.iz); return S.Math.abs(S.wrap(a - to)) < .8 ? to : a; }

const RING = {
  id: 'ring',
  item: { name: 'แหวนเพลิงดื้อ', style: 'สายแรงถีบ', range: 'ไกล', quirk: 'พ่นไปทางไหน ตัวเราปลิวไปอีกทาง ยิ่งพ่นติดกันยิ่งแรง ชี้ก้านหนีแล้วกดสกิล = พุ่งชนเขา',
    slots: { atk: 'ring_1', skill: 'ring_s', hold: 'ring_h', dash: 'ring_d', rskill: 'ring_r', jatk: 'ring_j', jskill: 'ring_v', gatk: 'ring_g', gskill: 'ring_k', ult: 'ring_u' } },
  weak: [
    { text: 'เขาอัดไฟค้างไว้ให้วิ่งเข้าไปตีก่อน พ่นสุดเสียงแล้วไฟจะหอบ เข้าได้อีก', on: ['ring_h'], cue: 'เข้าไปตี!' },
    { text: 'เขาหันหลังพ่นไฟเพื่อพุ่งมาชนเรา กดกันแล้วสกิล รับไว้แล้วสวนกลับได้', on: ['ring_b'], cue: 'กัน+สกิล!' },
    { text: 'เห็นเงาเขาแพะบนพื้น ให้วิ่งไม่หยุดจนกว่ามันจะตกลงมา เงาตามคนวิ่งไม่ทัน', on: ['ring_u'], cue: 'วิ่งอย่าหยุด!' },
  ],
  moves: {
    ring_1: { light: 1, name: 'หมัดหัวแหวน', from: 5, to: 7, next: 11, len: 25, dmg: 4, reach: 1.22, step: 3.4, push: 2.4, stun: 18, react: 'headL', chain: 'ring_2' },
    ring_2: { light: 1, sub: 1, name: 'ศอกตาม', from: 6, to: 8, next: 12, len: 27, dmg: 6, reach: 1.2, step: 3.6, push: 2.4, stun: 28, react: 'gut', chain: 'ring_3' },
    ring_3: { light: 1, sub: 1, name: 'แพะเสยคาง', from: 9, to: 12, next: 99, len: 40, dmg: 8, lv: 2, reach: 1.4, step: 4, push: 6, up: 6, react: 'launch' },
    ring_s: { light: 1, name: 'พ่นหัวโขก', from: 17, to: 17, next: 99, len: 46, dmg: 0, hold: 'ring_h' },
    ring_h: { light: 1, sub: 1, name: 'ยิ่งห้ามยิ่งแรง', from: 17, to: 17, next: 99, len: 120, dmg: 0 },
    ring_b: { light: 1, sub: 1, name: 'พ่นหลังพุ่งชน', lv: 2, from: 17, to: 29, next: 99, len: 54, dmg: 6, reach: .95, side: .8, push: 8, up: 4.6, react: 'blast' },
    // ไฟที่พ่นออกไป ขั้นสามทำลายกัน
    ring_f0: { light: 1, sub: 1, name: 'ไฟหอบ', dmg: 2, push: 1.5, stun: 14, react: 'gut', shot: shot(0) },
    ring_f1: { light: 1, sub: 1, name: 'พ่นหัวโขก', dmg: 6, push: 5, stun: 24, react: 'gut', shot: shot(1) },
    ring_f2: { light: 1, sub: 1, name: 'พ่นหัวโขกดังๆ', lv: 2, dmg: 8, push: 8, up: 4, react: 'blast', shot: shot(2) },
    ring_f3: { skill: 1, sub: 1, name: 'พ่นหัวโขกสุดเสียง', lv: 3, dmg: 10, push: 11, up: 5, react: 'blast', shot: shot(3) },
    ring_d: { light: 1, name: 'วิ่งขวิด', from: 9, to: 15, next: 99, len: 40, dmg: 8, lv: 2, reach: 1.25, step: 10, push: 7, up: 4.4, react: 'launch' },
    ring_r: { skill: 1, name: 'เบรกหงายท้อง', from: 17, to: 20, next: 99, len: 60, dmg: 9, shape: 'cone', reach: 2.3, ang: .8, push: 9, up: 4.4, react: 'blast' },
    ring_j: { light: 1, name: 'ทิ้งตัวขวิด', air: 1, lv: 2, from: 11, to: 60, next: 99, len: 90, dmg: 7, shape: 'round', reach: 1.45, push: 6, up: 5, react: 'launch', drop: 1, land: 25 },
    ring_v: { light: 1, name: 'พ่นพื้นบิน', air: 1, lv: 2, from: 9, to: 9, next: 99, len: 60, dmg: 6, push: 6, up: 4.5, react: 'launch', land: 24 },
    ring_g: { light: 1, name: 'เขาขัดหมัด', parry: { win: 14, to: 'ring_g2' }, len: 46 },
    ring_g2: { light: 1, sub: 1, name: 'ขวิดกลับ', lv: 2, from: 6, to: 9, next: 99, len: 34, dmg: 11, reach: 1.6, step: 6, push: 8, up: 5.5, react: 'launch' },
    ring_k: { skill: 1, name: 'ลูบหัวไฟ', parry: { win: 14, heavy: 1, to: 'ring_k2' }, len: 48, quiet: 1 },
    ring_k2: { skill: 1, sub: 1, name: 'งับคนขัดใจ', lv: 3, from: 9, to: 12, next: 99, len: 38, dmg: 13, reach: 1.6, step: 7, push: 11, up: 5, react: 'blast' },
    ring_u: { skill: 1, name: 'แพะตกสวรรค์', lv: 3, from: UP, to: UP, next: 99, len: 138, dmg: 16, push: 9, up: 9, react: 'launch', ult: 1, inv: [UP, DOWN] },
  },
  // a = หงุดหงิดกี่ขั้น (0-2) c = หอบเหลือกี่ tick r = นับถอยหลังหายหงุดหงิด d = ก้านชี้ทางไหนตอนกด (9 = ไม่ชี้) go = พ่นไปแล้วหรือยัง w = ทิศที่จะพ่น lv = ขั้นที่เพิ่งพ่น v = พ่นพื้นไปแล้วในการกระโดดครั้งนี้ tx tz = จุดที่จะตกลงมา
  // คำอธิบายให้คนเล่น กับฉากสาธิต (วิธีเขียนอยู่ใน docs/kits.md)
  guide: {
    rule: 'พ่นไฟไปทางไหน ตัวเราปลิวไปทางตรงข้าม พ่นติดกันยิ่งแรง พอแรงสุดแล้วไฟจะหอบครู่หนึ่ง',
    tips: {
      ring_1: ['กดรัวต่อยสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      ring_s: ['พ่นไฟใส่เขา แล้วไฟดันตัวเราถอยหลัง', 'ใช้ตอนเขาอยู่ห่างนิดหน่อย พ่นติดกันยิ่งไกลยิ่งแรง'],
      ring_h: ['ค้างไว้ไฟยิ่งโต ปล่อยปุ่มถึงพ่น', 'ใช้ตอนเขาล้มหรืออยู่ไกล ค้างนานเกินมันพ่นเอง'],
      ring_b: ['พ่นไฟไปข้างหลัง ดันตัวเราพุ่งชนเขา', 'ใช้ตอนเขาอยู่ใกล้ หรืออยากเข้าหาเร็วๆ'],
      ring_d: ['วิ่งเอาเขาแพะขวิดจนเขาลอย', 'ใช้ตอนเขาอยู่ห่าง'],
      ring_r: ['พ่นพื้นข้างหน้า เขากระเด็น เราตีลังกาถอยหลัง', 'ใช้ตอนวิ่งเข้าไปแล้วเขายืนกันหรือออกท่ารอ'],
      ring_j: ['ทิ้งตัวเอาหัวขวิดลงมา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      ring_v: ['พ่นไฟลงพื้น ดันเราบินไปทางที่กดทิศ', 'ใช้หนีหรือบินกลับเข้าสนาม ได้ครั้งเดียวต่อการโดด'],
      ring_g: ['ตั้งท่ารอ เขาตีมา เราขวิดสวนจนลอย', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      ring_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วแหวนงับเขากระเด็น', 'ใช้ตอนเขาง้างสกิล ถ้าไม่มีใครตีมา ไฟจะเย็นลง'],
      ring_u: ['บินขึ้นฟ้า กดทิศเลื่อนเงาไปหาเขา แล้วตกลงมาทับ', 'ใช้ตอนเขาอยู่กลางสนาม ลงนอกขอบเราตกเอง'],
    },
    more: [['กดทิศหนีเขา + สกิล', 'ring_b', { gap: 2.4, me: '10-14 back, 11 skill' }]],
    forms: [{ name: 'ตอนไฟหอบ', how: 'เพิ่งพ่นไฟแรงสุดไป', gap: 1.8, set(f) { f.k.c = PANT; }, slots: { hold: '' }, tips: { ring_s: ['พ่นได้แค่ควันจางๆ แทบไม่เจ็บ', 'อย่าเพิ่งกด รอวินาทีเดียวไฟก็กลับมา'] } }],
    show: { ring_s: { gap: 2.4 }, ring_h: { gap: 3.4, me: '10-74 skill' }, ring_r: { gap: 3 }, ring_v: { gap: 2, me: '8 jump, 18-40 fwd, 20 skill' }, ring_u: { gap: 3, me: '10 ult, 44-90 fwd' } },
  },
  state: () => ({ a: 0, c: 0, r: 0, d: 9, go: 0, w: 0, lv: 0, tx: 0, tz: 0, v: 0 }),
  pick(S, w, f, id, q) {
    const s = S.hyp(q.x, q.z), o = S.nearest(w, f); f.k.d = s > .3 ? S.Math.atan2(q.x, q.z) : 9; f.k.go = 0;
    if (id === 'ring_s' && o && s > .3 && S.hyp(o.x - f.x, o.z - f.z) < 5.4 && !S.safe(o) && S.Math.abs(S.wrap(f.k.d - S.dirTo(f, o))) > 2.05 && S.hyp(f.x, f.z) < w.R - .9) return 'ring_b';
  },
  hold: (S, w, f, m) => m.id === 'ring_s' && f.k.c <= 0,
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, sin = M.sin, cos = M.cos;
    if (id === 'ring_s' || id === 'ring_h') {
      const hold = id === 'ring_h';
      if (!k.go) {
        if (t <= 2 && !hold) { const to = aimAt(S, w, f); k.w = k.d > 8 || M.abs(S.wrap(k.d - to)) < .8 ? to : k.d; }
        if (hold && t < 6) k.w = f.face;
        if (hold && t > 5 || t < m.from - 6) { const a = hold ? want(S, w, f, u) : M.abs(S.wrap(k.w - aimAt(S, w, f))) < 1 ? aimAt(S, w, f) : k.w; k.w = S.wrap(k.w + M.max(-.1, M.min(.1, S.wrap(a - k.w)))); }
        f.face = k.w; u.drag(.75); u.move(); u.clampEdge();
        // กดค้าง: หงุดหงิดขึ้นทีละขั้น เต็มแล้วยังไม่ปล่อย มันพ่นเอง
        if (hold && (t - 4) % 24 === 0 && t > 10 && k.a < 2 && f.held) { k.a++; S.emit(w, 'ring.huff', { id: f.id, x: f.x, z: f.z, n: k.a }); }
        const fire = hold ? t >= m.from && (!f.held || t > 86) : t >= m.from; if (hold && f.held && t > 80 && t < 86 && t % 2) S.emit(w, 'ring.shake', { id: f.id, x: f.x, z: f.z });
        if (fire) { const lv = loud(k); k.go = t; k.lv = lv; blast(S, w, f, k.w, lv, id); used(S, w, f, lv); f.vx = -sin(k.w) * KICK[lv]; f.vz = -cos(k.w) * KICK[lv]; }
      } else {
        u.drag(DRAG); u.move(); if (k.lv < 2) u.clampEdge(); if (t - k.go >= (k.lv > 2 ? 40 : 32)) { k.go = 0; S.set(f, 'idle'); }
      }
      return true;
    }
    if (id === 'ring_b') { // หันหลังให้ไฟ แล้วปลิวเข้าหาเขาเอง
      if (t < m.from - 5) f.face = aimAt(S, w, f); if (t < m.from) { u.drag(.72); u.move(); u.clampEdge(); }
      if (t === m.from) { const lv = M.max(1, loud(k)); k.lv = lv; blast(S, w, f, f.face + M.PI, loud(k), id); used(S, w, f, loud(k)); const v = 13 + lv * 2.4; f.vx = sin(f.face) * v; f.vz = cos(f.face) * v; }
      if (t >= m.from) { if (f.hits.length || f.blocked) u.drag(.7); else if (t > m.from + 8) u.drag(.86); u.move(); if (k.lv < 2 || f.hits.length) u.clampEdge(); } if (t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'ring_r') { // วิ่งอยู่แล้วพ่นใส่พื้นข้างหน้า ตัวตีลังกากลับหลังขึ้นฟ้า
      if (t < m.from) { u.drag(.93); u.move(); u.clampEdge(); return true; }
      if (t === m.from) { const lv = loud(k); k.lv = lv; used(S, w, f, lv); S.emit(w, 'ring.skid', { id: f.id, x: f.x, z: f.z, dx: sin(f.face), dz: cos(f.face), lv }); f.vx = -sin(f.face) * (4 + lv); f.vz = -cos(f.face) * (4 + lv); f.vy = 6.6 + lv * .8; f.y = .05; }
      else { f.vy -= S.GRAV / S.HZ; f.y += f.vy / S.HZ; u.move(); if (t > m.to + 6) { S.set(f, 'jump'); f.landed = false; } }
      return true;
    }
    if (id === 'ring_v') {
      if (t < m.from) { f.vy = M.max(f.vy - .5, -1); u.drag(.92); return; }
      if (t === m.from) { // ยิ่งดังยิ่งสูง ก้านชี้ทางไหนลอยไปทางนั้น
        const lv = k.v ? 0 : loud(k); k.lv = lv; if (!k.v) used(S, w, f, lv); k.v = 1; f.vy = [1.5, 7.6, 9, 10.6][lv]; // ลอยตัวละครั้งต่อการกระโดด ขออีกมันไม่ให้
        f.vx = u.ix * u.mag * (2.5 + lv * 1.6); f.vz = u.iz * u.mag * (2.5 + lv * 1.6);
        S.emit(w, 'ring.down', { id: f.id, x: f.x, y: f.y, z: f.z, lv }); if (lv > 1) for (const o of S.foes(w, f)) { const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || .01; if (d < 1 + lv * .3 && o.y < f.y + .3 && !S.safe(o)) S.touchHit(w, f, o, m, o.x - dx / d * .3, o.z - dz / d * .3, dx / d, dz / d); }
      }
      if (t > m.from + 9) { S.set(f, 'jump'); return true; } return;
    }
    if (id === 'ring_k') { u.drag(.7); u.move(); if (t === 34) { k.a = 0; k.c = M.min(k.c, 1); S.gain(f, 6); S.emit(w, 'ring.pet', { id: f.id, x: f.x, z: f.z }); } if (t >= m.len) S.set(f, 'idle'); return true; }
    if (id === 'ring_u') {
      f.vx = f.vz = 0; if (t < UP) return true; if (t === UP) RING.cast(S, w, f); // เราคุมท่าเอง แกนจึงไม่ได้เรียก cast ให้
      if (t < DOWN - LOCK) { // เงาเลื่อนตามก้าน แต่ไฟดื้อจะแถเข้าหาเขาเองด้วย
        const o = S.nearest(w, f), dx = o ? o.x - k.tx : 0, dz = o ? o.z - k.tz : 0, d = S.hyp(dx, dz) || 1, p = o && d > .15 ? (u.mag > .3 ? 2.1 : 4.6) / S.HZ : 0; k.tx += dx / d * p + u.ix * u.mag * 4.4 / S.HZ; k.tz += dz / d * p + u.iz * u.mag * 4.4 / S.HZ;
        const r = S.hyp(k.tx, k.tz), l = w.R + 1; if (r > l) { k.tx *= l / r; k.tz *= l / r; }
      }
      if (t < DOWN - 12) f.y = M.min(11, (t - UP) * .62); else if (t < DOWN) { if (t === DOWN - 12) { f.x = k.tx; f.z = k.tz; f.serial++; S.emit(w, 'ring.dive', { id: f.id, x: f.x, z: f.z, jump: 1 }); } f.y = 11 * (DOWN - t) / 12; }
      if (t === DOWN) {
        f.y = 0; f.vy = 0; f.x = k.tx; f.z = k.tz; const off = S.hyp(f.x, f.z) > w.R; S.emit(w, 'ring.slam', { id: f.id, x: f.x, z: f.z, off: off ? 1 : 0 }); k.a = 0; k.c = PANT; if (off) { S.set(f, 'fall'); return true; }
        for (const o of S.foes(w, f)) { const dx = o.x - f.x, dz = o.z - f.z, d = S.hyp(dx, dz) || .01; if (d < SLAM && o.y < 1.3 && !S.safe(o)) S.touchHit(w, f, o, m, o.x - dx / d * .4, o.z - dz / d * .4, dx / d, dz / d); }
      }
      if (t > DOWN) f.y = 0; if (t >= m.len) S.set(f, 'idle'); return true;
    }
  },
  cast(S, w, f) { f.k.tx = f.x; f.k.tz = f.z; S.emit(w, 'ring.up', { id: f.id, x: f.x, z: f.z }); },
  tick(S, w, f) {
    const k = f.k; if (k.v && f.y <= 0 && f.st !== 'atk') k.v = 0; if (k.c > 0 && --k.c === 0) S.emit(w, 'ring.ready', { id: f.id, x: f.x, z: f.z });
    if (k.a > 0 && !(f.st === 'atk' && (f.move === 'ring_h' || f.move === 'ring_s')) && --k.r <= 0) { k.a--; k.r = CALM; }
    // ร่วงจากขอบ: พ่นลงถีบตัวกลับขึ้นมา ใช้แทนการคว้าขอบ ถ้ามันหงุดหงิดอยู่จะปลิวไกลเกินขอ
    if (f.buf.skill > 0 && f.hp > 0 && ((f.st === 'fall' && !f.ledge && f.y > -3.2) || (f.st === 'ledge' && f.t > 6))) {
      const lv = S.Math.max(1, loud(k)), r = S.hyp(f.x, f.z) || 1; f.buf.skill = 0; f.ledge = 1; f.x *= S.Math.min(1, (w.R + .5) / r); f.z *= S.Math.min(1, (w.R + .5) / r); f.y = .05; S.set(f, 'jump'); f.vy = 8.6 + lv * 1.1; f.vx = -f.x / r * (2 + lv * 1.9); f.vz = -f.z / r * (2 + lv * 1.9); f.inv = 10; used(S, w, f, lv); S.emit(w, 'ring.save', { id: f.id, x: f.x, z: f.z, lv, jump: 1 });
    }
  },
  hurt(S, w, o, f, m, r) { if (o.k.c > 0 || r.ko || r.dmg < 3 || o.k.a > 1) return; o.k.a++; o.k.r = CALM; S.emit(w, 'ring.huff', { id: o.id, x: o.x, z: o.z, n: o.k.a, hurt: 1 }); },
  drill(f) { f.k.a = 1; f.k.r = 999; },
  bot: {
    near: 1.7, range: true,
    think(c) {
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, open } = c, k = me.k, lv = loud(k), up = !['down', 'rise', 'ledge', 'climb', 'air', 'fall', 'spawn'].includes(o.st);
      const bx = me.x - nx * slide(lv), bz = me.z - nz * slide(lv), ok = lv < 2 || Math.hypot(bx, bz) < w.R - .5 + Math.max(0, .68 - L.block) * 5; // บอตธรรมดากะแรงถีบพลาดบ้าง ถีบตัวเองตกฉากให้ขำ
      b.load = 0;
      if (me.ult >= 100 && d < 6.5 && up && R() < L.rate * 1.2) { q.ult = true; return true; }
      if (k.c > 14) { // ไฟหอบ: ถอยออกมาก่อน หรือกันไว้
        if (d < 2.3 && s.st === 'atk' && b.pantKey !== s.seq) { b.pantKey = s.seq; if (R() < L.block) { b.held = 20; q.guard = true; return true; } }
        if (d < 3.2 && r < w.R - 2.4 && !['cam', 'amp', 'seal', 'kite'].includes(o.item)) { // เจอสายไกลอย่าถอย ยิ่งห่างยิ่งโดน
          go(-nx * .8 + nz * b.strafe * .6, -nz * .8 - nx * b.strafe * .6, d < 2.2); return true; } return false;
      }
      if (s.st === 'atk' && ['seal_t', 'cs', 'ss'].includes(s.move) && d > 2.4 && b.dart !== s.seq) { b.dart = s.seq; b.dartDo = R() < (s.move === 'seal_t' ? .85 : .6) ? 16 : 0; b.dartTo = R() < .5 ? 1 : -1; }
      if (b.dartDo > 0) { b.dartDo--; go(nx * .6 + nz * .8 * b.dartTo, nz * .6 - nx * .8 * b.dartTo, true); return true; } // เขากำลังจะปา: วิ่งเฉียงเข้าไป
      if (d < 1.9 && s.st === 'atk' && b.horn !== s.seq) { b.horn = s.seq; const x = R(); if (x < L.block * .3) { q.guard = q.atk = true; return true; } if (x < L.block * .42) { q.guard = q.skill = true; return true; } }
      if (k.a > 0 && d > 4 && r > w.R - 2.6 && R() < L.rate * .6) { q.guard = q.skill = true; return true; } // ริมขอบแล้วมันหงุดหงิด ลูบหัวก่อน
      if (up && me.st === 'run' && d < 2.7 && d > 1.2 && R() < L.rate * 2) { q.skill = true; q.x = nx; q.z = nz; return true; }
      if (up && !ok && d < 5 && d > 1.4 && R() < L.rate * 1.6) { q.skill = true; go(-nx, -nz); return true; } // หลังติดขอบ: พ่นออกนอกสนาม พุ่งเข้าหาเขา
      if (up && d > 1.9 && d < 4.6 && s.st !== 'guard' && R() < L.rate * (L.block > .6 ? .5 : .16)) { q.skill = true; go(-nx, -nz); return true; }
      if (up && ok && d > 1.8 && d < FARS[lv] + .6 && R() < L.rate * 1.4) { q.skill = true; go(nx * .5, nz * .5); return true; }
      if (L.block > .6 && d > 3 && ['cam', 'amp', 'seal', 'kite'].includes(o.item) && !(s.st === 'atk' && s.t > 14)) { go(nx, nz, true); return true; } // เจอสายยิง: ยืนอัดไฟเป็นเป้านิ่ง วิ่งเข้าหาก่อน อัดเฉพาะตอนเขาเพิ่งยิงไป
      if (up && d > 3.2 && d < 6.8 && Math.hypot(me.x - nx * 2.7, me.z - nz * 2.7) < w.R - .5 && R() < L.rate * .55) { b.load = k.a > 0 ? 40 : 60; q.skill = true; go(nx * .5, nz * .5); return true; }
      if (d < 2.4 && d > 1.2 && R() < L.rate * .25) { q.jump = true; return true; }
      if (d > 2.4 && d < 3.8 && me.st !== 'run' && R() < L.rate * .5) { go(nx, nz, true); return true; }
      if (d < 2.6 && !open && r < w.R - 3 && R() < .06) { go(-nx, -nz, true); return true; }
      return false;
    },
    atk({ me, o, q, b, L, nx, nz, w }) {
      if (me.move === 'ring_s') q.skillHeld = b.load > 0;
      if (me.move === 'ring_h') { q.skillHeld = me.t < b.load && !me.k.go; q.x = nx * .5; q.z = nz * .5; }
      if (me.move === 'ring_u' && me.t > UP) { const e = L.block > .6 ? .25 : -.16, x = o.x + o.vx * e - me.k.tx, z = o.z + o.vz * e - me.k.tz, l = Math.hypot(x, z); if (l > .5) { q.x = x / l * .8; q.z = z / l * .8; } if (Math.hypot(me.k.tx, me.k.tz) > w.R - .8) { const r = Math.hypot(me.k.tx, me.k.tz); q.x = -me.k.tx / r; q.z = -me.k.tz / r; } }
    },
    busy({ me, q, L, R }) { if (['fall', 'ledge'].includes(me.st) && !(me.st === 'fall' && me.ledge) && R() < L.rate * 1.5) q.skill = true; },
    // คนที่สู้กับไฟแพะ: หลบแนวไฟ เข้าไปตีตอนหอบ และอยู่ห่างเงาตอนมันลอยขึ้นฟ้า
    fear(c) {
      const { w, me, o, q, b, L, s, d, nx, nz, R, go, r } = c, k = o.k;
      if (o.st === 'atk' && o.move === 'ring_u' && o.t > UP + L.see * .6) { const x = me.x - k.tx, z = me.z - k.tz, l = Math.hypot(x, z) || 1; if (b.sky !== o.seq) { b.sky = o.seq; b.skip = R() < L.block + .25; } if (l < SLAM + 1.1 && (b.skip || o.t < DOWN - 26)) { const e = r > w.R - 1.6 ? .9 : .25; go(x / l * (1 - e) - me.x / (r || 1) * e + nz * b.strafe * .3, z / l * (1 - e) - me.z / (r || 1) * e - nx * b.strafe * .3, true); return true; } return false; }
      if (s.st === 'atk' && (s.move === 'ring_s' || s.move === 'ring_h') && !k.go && o.st === 'atk' && me.item !== 'clock' && me.item !== 'soul') {
        if (b.duck !== s.seq) { b.duck = s.seq; const x = R(); if (me.item === 'umb') { b.duckDo = 0; b.spin = x < .36 ? s.seq : 0; } else b.duckDo = x < L.block * .55 ? 1 : x < L.block * .55 + .25 ? 2 : 0; b.side = R() < .5 ? 1 : -1; }
        if (b.duckDo === 1 && d > 1.6) { go(nz * b.side, -nx * b.side, true); return true; } if (b.duckDo === 2) { go(nx, nz, true); if (d < 1.7) q.atk = true; return true; }
      }
      if (me.item === 'clock' && s.st === 'atk' && (s.move === 'ring_s' || s.move === 'ring_h') && !k.go && o.st === 'atk') { // ชิ้นมีคม: ใกล้พอพุ่งฟันตัดหน้า ไกลไปยืนรอฟันไฟทิ้ง ไม่วิ่งไปรับเต็มหน้า
        if (b.duck !== s.seq) { b.duck = s.seq; b.duckDo = R() < .72 ? 3 : 0; } if (b.duckDo !== 3) return false;
        if (d < 3.9) { go(nx, nz, true); if (d < 1.9 || (me.st === 'run' && d < 3.4)) q.atk = true; } else if (d < 5) go(-nx * .7, -nz * .7); return true;
      }
      if (s.st === 'atk' && s.move === 'ring_b' && b.ram !== s.seq) { b.ram = s.seq; const x = R(); if (x < .34) { b.held = 24; q.guard = true; return true; } if (x < .52) { go(nz, -nx, true); return true; } } // หันก้นให้เรา = จะพุ่งมา ยกการ์ดรอ
      if (me.item === 'umb' && b.spin && w.shots.some(p => p.by === o.id && Math.hypot(me.x - p.x, me.z - p.z) < 2.9)) { b.spin = 0; q.guard = q.atk = true; return true; } // ร่มหมุนส่งแพะกลับบ้าน
      if (k.c > 12 && d > 1.6 && d < 6 && R() < L.block + .2) { go(nx, nz, true); if (me.st === 'run' && d < 2.8 && R() < .2) q.atk = true; return true; }
      return false;
    },
  },
};
export default RING;
