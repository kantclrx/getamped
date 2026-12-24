// แม่เหล็กยักษ์: จานเดียวมีวิญญาณสองหน้าที่ไม่ถูกกัน บวก = เจ้าตะกละ  ลบ = เจ้างอน   กับพญาห่านที่ก่อตัวจากเศษเหล็ก
// - ขั้วต่างดูด ขั้วเหมือนผลัก ใช้กับทุกคนและเศษทุกชิ้น   ใครไม่มีขั้ว แรงของจานไม่มีผลเลย
// - เราตีเขา เขาติดขั้วเดียวกับเรา   ใครตีเรา ขั้วเราพลิก   ใครตีเศษ เศษพลิกขั้วแล้วพุ่งไปทางนั้น
// - ขั้วต่างแตะกัน: แปะ! ติดกันครู่หนึ่ง ไฟไหลถึงกันจนขั้วเหมือนกัน แล้วเด้ง! ปลิวทั้งคู่ ใครกันไว้คนนั้นอยู่กับที่
// - แตะสกิล = พลิกขั้วแล้วปล่อยแรง   กดค้าง = ปล่อยแรงขั้วเดิม   จึงเลือกได้ทุกครั้งว่าจะดูดหรือผลัก
// - กระโดดแล้วเหยียบหน้าคู่กัด: หน้านั้นหลุดไปลอยงอนกลางอากาศ เป็นแป้นเด้งที่ใครเหยียบก็ได้ แล้วได้ขั้วของมันไป
// - เศษที่คอหนึ่งชิ้นแลกงับของที่ยิงมาได้หนึ่งลูก   ครบสามชิ้นเป็นคอห่าน ฟาดไกล   ชิ้นที่สี่ห่านสำลัก แล้วไม่กินอะไรอีกสองวินาทีครึ่ง (กันสำลักวนไม่จบตอนสองห่านเบียดกันในลานแคบ)
export const NEAR = 3.4, STICK = 26, REST = 70, STAMP = 420, MAXS = 5, ARM = 3, DROP = 170, FLY = 12.5, CHEW = 400, LOAD = 105, SOAK = 3, GAG = 150, BIG = 10, GUARD = 45, PULSE = [6.4, 8], PAD = { life: 170, wait: 200, n: 3, up: 7.6 }; // แรงประจำตัวถึงแค่ไหน / แปะนาน / พักก่อนแปะใหม่ / ขั้วติดตัวเขานาน / เศษในสนาม / เศษเต็มคอ / เศษหล่นทุกกี่ tick / ความเร็วเศษ / เคี้ยวนานก่อนงับลูกใหม่ / จานชาร์จไฟนาน / เศษรับหมัดหนักแทนอย่างน้อยกี่แต้ม / หมัดแรงเท่าไรถึงนับว่าหนัก (ต่ำกว่านี้ไม่รับแทน ไม่งั้นไม่มีใครล้มจนสนามแคบ) / พักกี่ tick ก่อนรับแทนได้อีก / แรงแตะกับแรงค้างไปไกลเท่าไร
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const FULL = { atk: 'mag_b1', skill: 'mag_x', dash: 'mag_d', rskill: 'mag_r', jatk: 'mag_j', jskill: 'mag_v', gatk: 'mag_g', gskill: 'mag_k', ult: 'mag_u' };
const OWN = { dmg: 1, stun: 10, push: 1 }; // เศษตัวเองโขกหัวเจ้าของ เจ็บน้อยกว่าคนอื่น
const SOFT = ['mag_d', 'mag_r']; // ท่าที่เอาตัวเข้าหา
const LOW = ['fall', 'ledge', 'climb', 'spawn', 'win'], STAND = ['idle', 'walk', 'run', 'guard', 'lower'];
const ev = (S, w, type, f, o, more) => S.emit(w, 'mag.' + type, { id: f.id, x: f.x, z: f.z, ...(o ? { to: o.id, x2: o.x, z2: o.z } : {}), ...more });
// หนึ่งคนมีขั้วเดียว รู้กันทั้งสนาม: คนถือแม่เหล็กใช้ขั้วจาน คนอื่นใช้ขั้วที่ติดตัว (จดไว้กับแม่เหล็กทุกอันที่อยู่ในสนาม)   เล่นกี่คนก็ใช้กฎเดียวกัน
export const poleOf = (f, o) => o.item === 'mag' && o.k ? o.k.p : f.k.m.find(q => q.by === o.id)?.p || 0;
const paint = (w, o, p) => { if (o.item === 'mag' && o.k) { if (p) o.k.p = p; return; } for (const g of w.f) if (g.item === 'mag' && g.k) { g.k.m = g.k.m.filter(q => q.by !== o.id); if (p) g.k.m.push({ by: o.id, p, t: STAMP }); } };
// เรื่องระหว่างคนสองคน: sk = แปะกันเหลือ  re = พักก่อนแปะใหม่  pn = กำลังโดนดึง   by กับ id คือสองคนนั้น
const pairOf = (k, a, b) => k.l.find(q => q.by === a.id && q.id === b.id || q.by === b.id && q.id === a.id), link = (k, a, b) => { let q = pairOf(k, a, b); if (!q) { q = { by: a.id, id: b.id, sk: 0, re: 0, pn: 0 }; k.l.push(q); } return q; };
export const stuckTo = (k, id) => k.l.find(q => q.sk > 0 && (q.by === id || q.id === id)); // คนนี้แปะกับใครอยู่ไหม
const alive = o => o && !o.out && o.hp > 0;
const loose = o => !LOW.includes(o.st) && !o.stop && !o.out;
const braced = o => o.guardT === 0 && STAND.includes(o.st) && o.y < .1;
const weight = o => braced(o) ? 0 : o.y > .1 ? 1.5 : o.st === 'atk' ? .5 : 1;
// วางเศษลงสนาม ชิ้นเก่าสุดหายไปถ้าล้น
function put(k, s) { if (k.s.length >= MAXS + 3) k.s.shift(); k.s.push({ x: 0, z: 0, y: 0, vx: 0, vz: 0, p: 1, n: 0, st: 0, t: 0, by: -1, ...s }); }
function lose(S, f, n) { const k = f.k, M = S.Math; for (let i = 0; i < n && k.a.length; i++) { const a = f.face + 2.1 + i * 2.1, c = k.a.pop(); put(k, { x: f.x, z: f.z, y: 1, vx: M.sin(a) * 4, vz: M.cos(a) * 4, p: c % 2 ? 1 : -1, n: c >> 1, st: 3, by: f.id }); } }
// แรงประจำตัวเบาๆ ไม่ดันใครตกขอบ ต้องโดนเด้งหรือโดนตีเท่านั้นถึงตก
function nudge(S, w, p, x, z) { const r = S.rad(w, p.x + x, p.z + z); if (r > w.R - .5 && r > S.rad(w, p.x, p.z)) return; p.x += x; p.z += z; }
function stagger(S, o, n, react = 'gut') { S.set(o, 'hurt'); o.stun = n; o.react = react; o.vx = o.vz = 0; o.landed = false; }

// ฉากสาธิต: เขาติดขั้วเดียวกับเราอยู่แล้ว (เหมือนเพิ่งโดนตี)   s = -1 คือขั้วต่าง
const tag = (f, o, s) => { f.k.m = [{ by: o.id, p: s === -1 ? -f.k.p : f.k.p, t: STAMP }]; };

const MAG = {
  id: 'mag',
  item: { name: 'แม่เหล็กยักษ์', style: 'สายขั้วบวกลบ', range: 'ผสม', quirk: 'ตีใครคนนั้นติดขั้วเรา ขั้วต่างดูด ขั้วเหมือนผลัก แตะสกิลสลับหน้า กดค้างใช้หน้าเดิม',
    slots: { atk: 'mag_1', skill: 'mag_s', hold: 'mag_h', dash: 'mag_d', rskill: 'mag_r', jatk: 'mag_j', jskill: 'mag_v', gatk: 'mag_g', gskill: 'mag_k', ult: 'mag_u' } },
  weak: [
    { text: 'ตีโดนเขาเมื่อไร ขั้วเขาพลิก แรงดูดที่เขาตั้งใจไว้กลายเป็นผลัก', on: ['mag_s', 'mag_h', 'mag_x'], cue: 'ตีพลิกขั้ว!' },
    { text: 'ตีเศษเหล็กบนพื้น มันพลิกขั้วแล้วพุ่งใส่เจ้าของได้', cue: 'เตะเศษ!' },
    { text: 'ตอนแปะติดกัน กดกันไว้ พอเด้งแล้วเขาปลิวคนเดียว' },
  ],
  moves: {
    mag_1: { light: 1, name: 'ตบจาน', from: 5, to: 7, next: 11, len: 26, dmg: 4, reach: 1.5, side: .7, step: 2.6, push: .6, stun: 18, react: 'headL', chain: 'mag_2' },
    mag_2: light({ name: 'พลิกหลังจานตบ', from: 7, to: 9, next: 13, len: 29, dmg: 4, reach: 1.55, side: .75, step: 2.6, push: .8, stun: 18, react: 'headR', chain: 'mag_3' }),
    mag_3: light({ name: 'ขั้วเหมือนกระแทก', from: 11, to: 14, next: 22, len: 40, dmg: 7, lv: 2, reach: 1.65, step: 2.6, push: 3, up: 5, react: 'launch' }),
    mag_b1: { light: 1, name: 'ห่านจิก', from: 10, to: 12, next: 17, len: 34, dmg: 2, lv: 2, reach: 2.35, side: .6, step: 1.6, push: 1.5, stun: 28, react: 'headL', chain: 'mag_b2' },
    mag_b2: light({ name: 'ห่านสะบัดคอ', from: 13, to: 17, next: 28, len: 46, dmg: 4, lv: 3, shape: 'cone', reach: 2.4, ang: 1.2, push: 5.5, up: 5.2, react: 'blast' }),
    mag_s: { skill: 1, aim: 1, name: 'สลับหน้าคู่กัด', from: 17, to: 17, next: 99, len: 33, dmg: 0, hold: 'mag_h', quiet: 1 },
    mag_x: { skill: 1, aim: 1, name: 'พลิกขั้วทั้งคอ', from: 17, to: 17, next: 99, len: 38, dmg: 0, hold: 'mag_t', quiet: 1 },
    mag_h: heavy({ aim: 1, name: 'หน้าเดิมเต็มแรง', from: 29, to: 29, next: 99, len: 52, dmg: 0, quiet: 1 }),
    mag_t: heavy({ aim: 1, name: 'ห่านคายเศษ', from: 22, to: 22, next: 99, len: 42, dmg: 0, quiet: 1 }),
    mag_pa: heavy({ name: 'โดนดูด', dmg: 10, lv: 2, push: .5, stun: 22, react: 'gut' }),
    mag_pr: heavy({ name: 'โดนผลัก', dmg: 7, lv: 2, push: 3.5, up: 4.8, react: 'blast' }),
    mag_c: light({ name: 'เศษเหล็กโขก', dmg: 3, lv: 2, push: .5, stun: 24, react: 'headR' }),
    mag_d: { light: 1, name: 'พุ่งจานนำ', from: 10, to: 17, next: 99, len: 60, dmg: 4, lv: 2, reach: 1.3, step: 8, push: 4, up: 4.4, react: 'launch' },
    mag_r: { skill: 1, name: 'ขี่จานกลิ้ง', from: 19, to: 52, next: 99, len: 72, dmg: 7, lv: 2, reach: .95, side: .8, push: 6.5, up: 5, react: 'launch' },
    mag_j: { light: 1, name: 'ทิ้งจานโครม', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 4, shape: 'round', reach: 1.4, push: 3.2, up: 4.6, react: 'launch', drop: 1, land: 24 },
    mag_v: { light: 1, name: 'เหยียบหน้าคู่กัด', air: 1, from: 11, to: 11, next: 99, len: 30, dmg: 0, quiet: 1 },
    mag_vh: light({ name: 'หน้าหลุดโขกหัว', lv: 2, dmg: 6, push: 3, stun: 26, react: 'gut' }),
    mag_g: { light: 1, name: 'ดูดหมัด', parry: { win: 14, to: 'mag_g2' }, len: 44 },
    mag_g2: light({ name: 'เหวี่ยงข้ามไป', lv: 2, from: 9, to: 12, next: 99, len: 36, dmg: 9, reach: 1.7, step: 2, push: 12, up: 5, react: 'launch' }), // สวนต้องคุ้ม: ท่านี้คือคำตอบของคนกดรัว ปลิวให้พ้นระยะก่อนเขาตีซ้ำ
    mag_k: { skill: 1, name: 'กอดเศษรับหนัก', parry: { win: 14, heavy: 1, to: 'mag_k2' }, len: 46, quiet: 1 },
    mag_k2: heavy({ name: 'ห่านตกใจ', lv: 3, from: 12, to: 14, next: 99, len: 44, dmg: 8, shape: 'round', reach: 1.9, push: 8, up: 5.4, react: 'blast', quiet: 1 }),
    mag_u: { skill: 1, aim: 1, name: 'ปลุกพญาห่านร้อยเศษ', lv: 3, from: 32, to: 32, next: 199, len: 150, dmg: 0, ult: 1, quiet: 1 },
    mag_ua: heavy({ name: 'ห่านยักษ์จิก', dmg: 3, lv: 2, push: 1.5, stun: 30, react: 'gut' }),
    mag_ub: heavy({ name: 'ห่านยักษ์ทับ', dmg: 6, lv: 3, push: 5, up: 6, react: 'blast' }),
  },
  guide: {
    rule: 'ตีโดนใคร คนนั้นติดขั้วเดียวกับเรา แล้วใช้สกิลเลือกว่าจะดูดหรือผลัก ขั้วต่างดูด ขั้วเหมือนผลัก',
    tips: {
      mag_1: ['กดรัวตบด้วยจานสามที ทีสุดท้ายเขาลอย', 'ใช้ตอนยืนใกล้กัน โดนแล้วเขาติดขั้วเรา'],
      mag_s: ['สลับขั้วเราแล้วปล่อยแรงรอบตัว ทะลุกัน', 'ใช้หลังตีโดนเขา เขาจะถูกดูดมาแปะเรา'],
      mag_h: ['ปล่อยแรงแบบไม่สลับขั้ว ไกลและแรงกว่ากดแตะ ทะลุกัน', 'ใช้หลังตีโดนเขาแล้วเขาอยู่ใกล้ขอบ เขาจะถูกผลัก'],
      mag_d: ['พุ่งเอาจานชนเขาลอย', 'ใช้ตอนเขาอยู่ห่าง ถ้าขั้วเหมือนกันเราจะเด้งกลับ'],
      mag_r: ['นั่งบนจานกลิ้งไปชน กดทิศเพื่อเลี้ยว ทะลุกัน', 'ใช้ตอนเขายืนกัน ใกล้ขอบให้กดกระโดดลงก่อน'],
      mag_j: ['ทิ้งจานลงมาทับเขา', 'ใช้ตอนโดดอยู่ใกล้ๆ ตัวเขา'],
      mag_v: ['ถีบหน้าอีกขั้วหลุดไปลอย เราเด้งขึ้นและสลับขั้ว', 'ใช้ตอนอยู่เหนือหัวเขา ใครโดดมาเหยียบก็เด้งได้'],
      mag_g: ['ตั้งท่ารอ เขาตีมา จานดูดหมัดแล้วเหวี่ยงเขาข้ามไป', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      mag_k: ['ตั้งท่ารอ รับได้แม้ท่าหนัก แล้วกระแทกเขาปลิว', 'ใช้ตอนเขาง้างสกิลใส่เรา'],
      mag_u: ['เรียกห่านเหล็กยักษ์มาจิกเขาสามที', 'ใช้ตอนขั้วต่างกัน ถ้าขั้วเหมือน มันหันมาจิกเรา'],
      mag_b1: ['ห่านจิกไกลสองที ทีหลังเขาปลิว', 'ใช้ตอนเขายืนห่างเกินหมัดนิดหน่อย'],
      mag_x: ['สลับขั้วเราแล้วปล่อยแรงรอบตัว ทะลุกัน', 'เหมือนตอนปกติ ใช้หลังตีโดนเขาเพื่อดูดเข้ามา'],
      mag_t: ['ห่านคายเศษเหล็กทั้งคอออกไปเป็นพัด', 'ใช้ตอนเขาอยู่ไกล ใครโดนจะติดขั้วของเศษ'],
    },
    forms: [{ name: 'ตอนคอห่านครบสามชิ้น', how: 'เดินไปหาเศษเหล็กขั้วต่างจากเรา มันจะติดเอง', gap: 1.8, set(f) { f.k.a = [1, 4, 7]; f.k.s = []; }, show: { mag_x: { gap: 3, set: tag }, mag_t: { gap: 3 } } }],
    show: { mag_s: { gap: 3, set: tag }, mag_h: { gap: 2.4, set: tag }, mag_r: { gap: 3.6, foe: '0-60 guard' }, mag_v: { gap: 1.2, me: '8-20 fwd, 8 jump, 18 skill' }, mag_u: { gap: 2.4, set: (f, o) => tag(f, o, -1) } },
  },
  // p = ขั้วเรา  m = ขั้วที่ติดตัวคนอื่น (ใคร ขั้ว เวลาที่เหลือ)  l = คู่ที่แปะหรือดึงกันอยู่  s = เศษในสนาม (st 0 นอน 1 พุ่งหาเจ้าของ 2 พุ่งออก 3 กลิ้งช้าๆ 4 กำลังหล่นจากฟ้า)  a = เศษที่คอ (ชนิดกับขั้ว)  c dr = นับเศษหล่น
  // fp fd fr = แรงที่เพิ่งปล่อย (อายุ ทิศ รัศมี)  ut ux uz uh = ห่านยักษ์  by = คนที่ห่านเล็ง   v vc = หน้าที่หลุดไปลอยเป็นแป้นเด้ง (ที่ อายุ ขั้ว เหยียบไปกี่ที) กับเวลาพัก
  state: () => ({ p: 1, m: [], l: [], s: [], a: [1, 4], c: 0, dr: 60, by: -1, fp: 99, fd: 1, fr: 5, fx: 0, fz: 0, ut: -1, ux: 0, uz: 0, uh: 0, uo: 0, ch: 0, ew: 0, hz: 0, gag: 0, uf: 0, rd: 0, aw: 0, v: null, vc: 0 }),
  slots: f => f.k?.a.length >= ARM ? FULL : null,
  act(S, w, f, q, m, u) {
    const k = f.k, M = S.Math, id = f.move, t = f.t, o = S.nearest(w, f), still = () => { u.drag(.75); u.move(); u.clampEdge(); }, end = () => { if (t >= m.len) S.set(f, 'idle'); return true; }, aim = () => { if (o) f.face = S.dirTo(f, o); };
    if (id === 'mag_s' || id === 'mag_h' || id === 'mag_x') {
      still(); if (t < m.from - 6) aim(); if (id !== 'mag_h' && t === 13) { k.p = -k.p; ev(S, w, 'flip', f, null, { p: k.p }); } if (t === m.from) pulse(S, w, f, o, id === 'mag_h' ? 1 : 0); return end();
    }
    if (id === 'mag_t') { // คายเศษทั้งคอเป็นพัด
      still(); if (t < 16) aim(); if (t === m.from) { const n = k.a.length; for (let i = 0; i < n; i++) { const c = k.a.pop(), a = f.face + (i - (n - 1) / 2) * .30; put(k, { x: f.x + M.sin(a) * .9, z: f.z + M.cos(a) * .9, y: .9, vx: M.sin(a) * FLY * 1.15, vz: M.cos(a) * FLY * 1.15, p: c % 2 ? 1 : -1, n: c >> 1, st: 2, by: f.id }); } f.vx = -M.sin(f.face) * 4; f.vz = -M.cos(f.face) * 4; ev(S, w, 'spit', f); } return end();
    }
    if (id === 'mag_b2' && t === m.from + 1) { lose(S, f, 1); return; }
    if (id === 'mag_r') { // นั่งบนจาน กลิ้งไปเก็บเศษ   เลยขอบไปก็ตกเอง   กดกระโดดเพื่อลงจากจานก่อนได้
      if (t < m.from) { still(); return true; } if (f.buf.jump > 0) { f.buf.jump = 0; S.set(f, 'jump'); f.vy = 7; f.vx *= .45; f.vz *= .45; f.landed = false; ev(S, w, 'bail', f); return true; } if (t <= m.to && !f.hits.length) { k.rd = 3; if (u.mag > .2) f.face = S.wrap(f.face + M.max(-.06, M.min(.06, S.wrap(M.atan2(u.ix, u.iz) - f.face)))); f.vx = M.sin(f.face) * 9; f.vz = M.cos(f.face) * 9; u.move(); } else { u.drag(.84); u.move(); u.clampEdge(); } return end();
    }
    if (id === 'mag_v') { // ถีบหน้าคู่กัดหลุดจากจาน ตัวเราเด้งขึ้น ใครอยู่ข้างใต้โดนโขก   หน้ายังลอยอยู่หรือเพิ่งใช้ไป = ถีบไม่ออก ร่วงต่อตามปกติ
      if (t === 1 && (k.v || k.vc > 0)) { ev(S, w, 'sulk', f); S.set(f, 'jump'); return true; } if (t < m.from) { f.vy = M.max(f.vy, -1.2); return; }
      const y = M.max(.95, f.y - .1), p = -k.p; k.v = { x: f.x, y, z: f.z, t: 0, p, n: 0, h: 0 }; k.vc = PAD.wait; ev(S, w, 'pad', f, null, { y, p });
      for (const g of w.f) if (g !== f && !S.safe(g) && g.y < y + .3 && S.hyp(g.x - f.x, g.z - f.z) < 1.05) { const a = S.hyp(g.x - f.x, g.z - f.z) > .05 ? S.dirTo(f, g) : f.face; if (S.touchHit(w, f, g, S.MOVES.mag_vh, f.x, f.z, M.sin(a), M.cos(a)) === 'hit' && g.hp > 0) paint(w, g, p); }
      S.set(f, 'jump'); f.landed = false; f.y = M.max(f.y, y); spring(S, w, f, f); return true;
    }
    if (id === 'mag_u') return ult(S, w, f, m, u, o, still, end);
  },
  tune(S, w, f, o, m) { // พุ่งหรือลอยใส่คนขั้วเดียวกัน เข้าไม่ถึงตัว เด้งออกเบาๆ ต้องพลิกขั้วก่อน
    if (f.item === 'mag' && f.k && SOFT.includes(m.id) && poleOf(f, o) === f.k.p) { f.vx *= -.5; f.vz *= -.5; ev(S, w, 'soft', f, o); return { ...m, dmg: 2, lv: 1, up: 0, push: 3, stun: 12, react: 'gut' }; }
  },
  hit(S, w, f, o, m) { if (f.item !== 'mag' || !f.k || o.hp <= 0) return; if (m.id === 'mag_c' || m.id === 'mag_vh' || m.id.startsWith('mag_p') || m.id.startsWith('mag_u')) return; const p = m.id === 'mag_g2' ? -f.k.p : f.k.p; if (poleOf(f, o) !== p) ev(S, w, 'stamp', f, o, { p }); paint(w, o, p); },
  // โดนตี: ขั้วพลิก เศษหลุดหนึ่งชิ้น   คอมโบหนึ่งชุดพลิกครั้งเดียว จะได้ตามทัน
  hurt(S, w, o, f, m) { const k = o.k; if (!k) return; if (k.rd > 0 && m.dmg >= 8 && o.hp > 0 && f !== o) { k.rd = 0; o.hp = S.Math.min(S.HP, o.hp + S.Math.round(m.dmg * .8) * S.bite(w)); o.vx *= .4; o.vz *= .4; o.vy *= .6; ev(S, w, 'armor', o, f, { disc: 1 }); } // ขี่จานอยู่ หมัดหนักโดนจานแทน
    else if (k.a.length && m.dmg >= BIG && !k.aw && f !== o) { k.aw = GUARD; if (o.hp > 0) { o.hp = S.Math.min(S.HP, o.hp + S.Math.max(S.Math.min(SOAK, m.dmg - 1), m.dmg - 7) * S.bite(w)); ev(S, w, 'armor', o, f); if (m.dmg >= 10) { o.vx *= .4; o.vz *= .4; o.vy *= .6; } } lose(S, o, 1); } // หมัดหนักโดนคอห่านก่อน: แตกหนึ่งชิ้น รับแรงแทนส่วนหนึ่ง   หมัดเบาไม่สะเทือนคอ
    for (const q of k.l) q.pn = 0; if (k.ch > 0 || o.hp <= 0 || f.item === 'mag') return; k.ch = 75; k.p = -k.p; ev(S, w, 'jolt', o, f, { p: k.p }); },
  touch(S, w, o, f, m, arc) { // มีคนฟาดเศษ: พลิกขั้วแล้วพุ่งไปทางที่ฟาด
    const k = o.k, v = k.v; if (v && v.t > 6 && arc(v.x, v.z, .4)) { k.v = null; put(k, { x: v.x, z: v.z, y: .9, p: -v.p, n: 2, st: 2, vx: S.Math.sin(f.face) * FLY, vz: S.Math.cos(f.face) * FLY, by: f.id }); ev(S, w, 'kick', f, null, { x: v.x, z: v.z, p: -v.p }); } // ตบหน้าที่ลอยอยู่ก็ได้ กลายเป็นเศษพุ่งไป
    for (const s of k.s) if (s.st !== 4 && !(s.by === f.id && s.st === 2) && s.y < 1.4 && arc(s.x, s.z, .5)) { s.p = -s.p; s.st = 2; s.t = 0; s.by = f.id; s.vx = S.Math.sin(f.face) * FLY; s.vz = S.Math.cos(f.face) * FLY; s.y = .7; f.stop = S.Math.max(f.stop, 3); ev(S, w, 'kick', f, null, { x: s.x, z: s.z, p: s.p }); }
  },
  // เศษที่กำลังพุ่งค้างตอนนาฬิกาหยุดเวลา ปล่อยแล้วพลิกขั้ววิ่งกลับไปหาเจ้าของ   หน้าที่ลอยอยู่กับเศษที่นอนอยู่คือของที่วางไว้แล้ว ไม่หยุด
  flying: f => f.k.s.filter(s => s.st === 1 || s.st === 2).map(s => ({ x: s.x, z: s.z, back(S, w, f, by) { const x = f.x - s.x, z = f.z - s.z, l = S.hyp(x, z) || 1; s.st = 2; s.t = 0; s.by = by.id; s.p = -f.k.p; s.vx = x / l * FLY; s.vz = z / l * FLY; } })),
  bait(S, w, o, f) { if (S.hyp(o.x - f.x, o.z - f.z) < 3.2) return null; let b = null, bd = 1.6; // เจ้าของอยู่ใกล้ เล็งเจ้าของก่อนเสมอ เศษไม่แย่งเป้า
    for (const s of o.k.s) if (s.st === 0) { const d = S.hyp(s.x - f.x, s.z - f.z); if (d < bd) { bd = d; b = { x: s.x, z: s.z }; } } return b; },
  tick(S, w, f) {
    const k = f.k, M = S.Math, o = S.nearest(w, f); if (k.fp < 99) k.fp++; if (k.hz > 0) k.hz--; if (k.gag > 0) k.gag--; if (k.rd > 0) k.rd--; if (k.aw > 0) k.aw--; if (k.ch > 0) k.ch--;
    k.m = k.m.filter(q => { const o = w.f.find(v => v.id === q.by); if (!alive(o) || o.item === 'mag') return false; if (--q.t > 0) return true; ev(S, w, 'fade', f, o); return false; }); // หมดเวลา ตกรอบ หรือได้แม่เหล็กเอง ขั้วที่ติดตัวหายไป
    // เศษหล่นจากฟ้าใกล้เจ้าของเรื่อยๆ ห่านเรียกมาเอง   ตำแหน่งวนตามลำดับ ไม่ใช้ค่าสุ่ม
    if (w.phase === 'fight' && --k.dr <= 0) { k.dr = DROP; if (k.s.length < MAXS) { const n = k.c++, a = n * 2.4 + 1, r = 1.5 + n % 3 * .5, [x, z] = S.inside(w, f.x + M.sin(a) * r, f.z + M.cos(a) * r, 1); put(k, { x, z, y: 9, p: n % 2 ? -1 : 1, n: n % 5, st: 4 }); ev(S, w, 'junk', { id: f.id, x, z }); } }
    if (k.ew > 0) k.ew--; if (k.a.length && !k.ew && w.shots.length) for (const q of w.shots) if (q.by !== f.id && !S.MOVES[q.move].shot.ball && f.y < 1.2 && S.hyp(q.x - f.x, q.z - f.z) < 1.5 && (f.x - q.x) * q.dx + (f.z - q.z) * q.dz > 0) { w.shots = w.shots.filter(v => v !== q); k.ew = CHEW; ev(S, w, 'eat', f, null, { x: q.x, z: q.z }); lose(S, f, 1); break; } // ห่านตะกละ งับของที่ยิงมา แลกกับเศษหนึ่งชิ้น
    pad(S, w, f); scraps(S, w, f); for (const q of k.l) if (q.re > 0) q.re--;
    for (const o of w.f) if (o !== f) pair(S, w, f, f, o, 1);
    // สองคนที่ไม่ได้ถือแม่เหล็กแต่ติดขั้วอยู่ ก็ดูดผลักกันเอง   มีแม่เหล็กหลายอัน ให้อันแรกที่ยังอยู่คิดให้อันเดียว
    if (w.f.length > 2 && w.f.find(q => q.item === 'mag' && !q.out) === f) for (const a of w.f) for (const b of w.f) if (a.id < b.id && a.item !== 'mag' && b.item !== 'mag') pair(S, w, f, a, b, 0);
    k.l = k.l.filter(q => q.sk > 0 || q.re > 0 || q.pn > 0);
  },
  drill(f, o) { const k = f.k; if (!k) return; k.s = []; k.a = f.move ? k.a : []; k.l = []; k.dr = 90; if (o) k.m = [{ by: o.id, p: k.p, t: STAMP }]; },
  chase: { foes: ['glove', 'umb', 'soul', 'flip', 'hero'], laws: ['ice', 'moon', 'wind', 'glass'], hp: [50, 42], back: 'สองหน้าบนจานเถียงกันว่าจะไปกับโจรไหม เลยเด้งกลับมาหาคุณทั้งคู่',
    say: [[(f, o, d) => d > 1.8 && d < 5 && !f.k.hz && poleOf(f, o) === f.k.p, ['mag_s', 'mag_x'], 'ฉันติดขั้วแล้วไง กดสกิลดูดฉันสิ ถ้ากล้า'], [f => f.k.a.length >= ARM, ['mag_t', 'mag_b1'], 'คอห่านครบแล้วเหรอ อย่ากดสกิลค้างคายใส่ฉันนะ']] },
  bot: {
    rush: .7, close: 1,
    rest: me => me.k.hz > 40 && me.k.a.length < ARM, // ตะลุมบอน: เพิ่งปล่อยแรงไป คอยังไม่ครบ ถอยไปเก็บเศษก่อน
    think(c) {
      const { me, o, q, b, L, s, d, r, nx, nz, R, go, open } = c, k = me.k, w = c.w, p = poleOf(me, o), or = Math.hypot(o.x, o.z), down = ['down', 'air', 'rise'].includes(s.st), tricky = s.st === 'atk' && b.guardKey !== s.seq;
      const st = stuckTo(k, me.id); if (st) { if (b.stuck !== w.tick - 1 && st.sk > STICK - 3) b.how = R(); b.stuck = w.tick; if (b.how < .4 + L.block * .5) { q.guard = st.sk < 12; b.held = 0; return true; } if (R() < L.rate * 3) q.atk = true; return true; }
      if (d < 1.9 && tricky) { b.guardKey = s.seq; const x = R(); if (x < L.block * .24) { q.guard = q.atk = true; return true; } if (x < L.block * .36) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d < 6 && !down && p !== k.p && s.st !== 'atk' && R() < L.rate) { q.ult = true; return true; }
      if (me.shade && (me.shade.t < 3 || b.wash) || o.cut && Math.hypot(me.x - o.cut.x, me.z - o.cut.z) < 1.5) return false; // เงาโดนตรึงหรือมีป้ายขวาง: ให้บอตกลางพาเดินออกก่อน
      // อยากดูดหรืออยากผลัก   แตะ = พลิก   ค้าง = ขั้วเดิม
      const ready = !k.hz, edge = or > w.R - 3.2 && or > r, want = edge ? 1 : -1, tap = p ? (-k.p === p ? 1 : -1) : 0, line = k.s.some(q => q.st === 0 && (q.x - me.x) * nx + (q.z - me.z) * nz > d && Math.abs((q.x - me.x) * nz - (q.z - me.z) * nx) < .9);
      const fly = o.k?.st === 'up'; // เขายืนชักว่าวอยู่ ขยับไม่ค่อยได้: ดูดเจ้าของลงมา สายก็ขาด
      const slow = s.st !== 'atk' || d > 5 || fly; // เขากำลังออกท่าไกลๆ คือจังหวะของเรา
      if (ready && !down && slow && p && d > (edge ? 1.2 : 2) && d < 6 && R() < L.rate * 2.2) { q.skill = true; b.load = tap !== want ? 1 : 0; return true; }
      if (!down && k.a.length >= ARM && d < 2.6 && s.st !== 'atk' && R() < L.rate * 2.4) { q.atk = true; go(nx, nz); return true; }
      if (!down && k.a.length >= ARM && d > 2.2 && d < 5.5 && R() < L.rate * 1.6) { q.skill = true; b.load = 1; return true; }
      if (ready && line && !down && d > 1.6 && d < 5 && R() < L.rate * .9) { const n = k.s.find(q => q.st === 0 && (q.x - me.x) * nx + (q.z - me.z) * nz > d); q.skill = true; b.load = n && n.p !== k.p ? 1 : 0; return true; }
      const near = k.s.filter(q => q.st === 0 && Math.hypot(q.x - me.x, q.z - me.z) < 5.6), mine = near.filter(q => q.p === k.p).length, shoot = near.length ? (mine * 2 >= near.length ? 1 : 0) : -1; // เขายังไม่มีขั้ว: ยิงเศษใส่ให้ติดก่อน เลือกหน้าที่มีเศษให้ยิงเยอะกว่า
      if (fly && !down && d > 1.6 && !k.hz && d < 7.4 && (p || shoot >= 0) && R() < L.rate * 5) { q.skill = true; b.load = p ? (tap === -1 ? 0 : 1) : shoot; return true; }
      if (ready && !p && shoot >= 0 && d > 2 && d < 7 && !down && slow && R() < L.rate * 2) { q.skill = true; b.load = shoot; return true; }
      // เขากำลังง้างจากไกล: เลิกวิ่งตรง เบี่ยงออกข้างก่อน   ตัดสินใจครั้งเดียวต่อหนึ่งท่าของเขา
      if (s.st === 'atk' && d > 2.6) { if (b.dodge !== s.seq) { b.dodge = s.seq; b.side = R() < L.block * 2.2 ? (R() < .5 ? 1 : -1) : 0; } if (b.side) { let x = nz * b.side, z = -nx * b.side; if (x * me.x + z * me.z > 0 && r > w.R - 2.5) { x = -x; z = -z; } go(x, z, true); return true; } }
      // เก็บเศษขั้วต่างที่อยู่ไม่ไกล
      if (k.a.length < ARM && d > 2.4 && s.st !== 'atk') { const n = k.s.find(q => q.st === 0 && q.p !== k.p && Math.hypot(q.x - me.x, q.z - me.z) < 2.6); if (n) { const l = Math.hypot(n.x - me.x, n.z - me.z) || 1; go((n.x - me.x) / l, (n.z - me.z) / l, true); return true; } }
      if (me.st === 'run' && p !== k.p && d > 1.4 && d < 2.6 && s.st !== 'atk' && R() < L.rate * .8) { q[R() < (s.st === 'atk' && d > 2 ? 0 : r < w.R - 4 ? .3 : .1) ? 'skill' : 'atk'] = true; go(nx, nz, true); return true; }
      if (!k.v && !k.vc && d > .8 && d < 2.4 && !down && (s.st !== 'atk' || open) && R() < L.rate * .16) { q.jump = true; go(nx, nz, true); return true; } // กระโดดข้ามหัว แล้วถีบหน้าใส่
      if (d < (k.a.length >= ARM ? 2.5 : 1.6) && (open || R() < L.rate * 1.2)) { q.atk = true; go(nx, nz); return true; }
      return false;
    },
    atk({ me, o, q, b, d, R, L }) { if (me.move === 'mag_u' && me.t < 32) { if (me.t < 4) b.wise = R() < .35 + L.block * .6; if (me.t > 12 && b.wise && !me.k.uf && poleOf(me, o) === me.k.p) q.skill = true; } if (me.move === 'mag_s' || me.move === 'mag_x') q.skillHeld = !!b.load; if (me.move === 'mag_r') { if (o.st === 'atk' && MAG.moves && me.t > 20 && o.t >= 8 && d > 1.3 && b.off !== o.seq) { b.off = o.seq; if (R() < L.block * 1.4) { q.jump = true; return; } } const l = Math.hypot(me.x, me.z); if (l > 5.6) { q.x = -me.x / l; q.z = -me.z / l; } } },
    fear(c) { // ติดขั้วแล้วเลือกเอาเปรียบได้: เตะเศษใส่ ตีตัดตอนง้าง กันตอนแปะ
      const { w, me, o, q, b, L, s, d, r, nx, nz, R, go, hx, hz } = c, k = o.k; if (!k) return false;
      const st = stuckTo(k, me.id), mine = poleOf(o, me); if (st) { if (b.stuck !== w.tick - 1 && st.sk > STICK - 3) b.how = R(); b.stuck = w.tick; if (b.how < L.block || r > w.R - 2.4) { q.guard = st.sk < 13; b.held = 0; return true; } if (R() < L.rate * 3) q.atk = true; return true; }
      if (s.st === 'atk' && ['mag_s', 'mag_h', 'mag_x', 'mag_t'].includes(s.move) && d < 2.6 && R() < L.block * .4) { q.atk = true; go(nx, nz, d > 1.6); return true; }
      // กระโดดพ้นแรงต้องกดก่อนแรงออกอย่างน้อย 9 tick (แรงแตะเร็วเกินกว่าจะเห็นทัน พ้นได้แค่แรงค้าง)
      if (s.st === 'atk' && ['mag_s', 'mag_h', 'mag_x'].includes(s.move) && d >= 1.8) { const at = s.move === 'mag_h' ? 29 : 17, now = s.t + L.see; if (b.hop !== s.seq) { b.hop = s.seq; b.leap = R() < L.block * .8; } if (b.leap && at - now <= 14 && at - now >= 9) { q.jump = true; b.held = 0; return true; } }
      if (s.st === 'atk' && s.move === 'mag_u') { const n = k.s.find(q => q.st < 4 && q.p === k.p && Math.hypot(q.x - me.x, q.z - me.z) < 3); if (b.gulp !== s.seq) { b.gulp = s.seq; b.wise = R() < L.block * .45; } if (n && b.wise && mine !== k.p) { const l = Math.hypot(n.x - me.x, n.z - me.z) || 1; go((n.x - me.x) / l, (n.z - me.z) / l, true); return true; } go(nz * b.strafe + hx * .5, -nx * b.strafe + hz * .5, true); return true; }
      // มีขั้วติดตัวแล้วยืนระยะกลางคือยืนให้ดูด: เข้าประชิดตอนที่เขายังชาร์จไม่เต็ม   ตัดสินใจครั้งเดียวต่อหนึ่งรอบชาร์จ
      if (k.hz > 0) { if (!(b.dry > w.tick)) { b.dry = w.tick + k.hz; b.near = me.item !== 'cam' && R() < L.block + .2; } if (b.near && d > 1.8 && d < 6 && s.st !== 'atk') { go(nx, nz, true); if (d < 2.6 && R() < L.rate * 2) q.atk = true; return true; } }
      for (const n of k.s) if (n.st === 0 && d > 1.8 && d < 6) { const x = n.x - me.x, z = n.z - me.z, l = Math.hypot(x, z) || 1; if (l < 1.5 && (x * nx + z * nz) / l > .8 && n.p === k.p && R() < L.rate) { q.atk = true; go(nx, nz); return true; } }
      return false;
    },
  },
};
for (const m of Object.values(MAG.moves)) m.notrail = 1; // ชิ้นนี้วาดรอยเอง

/* ---------- หน้าคู่กัดที่หลุดไปลอย ---------- */
// เจ้าของเหยียบซ้ำได้ทีเดียวแล้วหน้าหายไป จะได้ไม่ลอยค้าง   เบี่ยงตัวออกแทน หน้าก็อยู่ให้คนอื่นใช้ต่อ
function spring(S, w, f, g) { const v = f.k.v; g.vy = PAD.up; v.n++; v.h = 10; paint(w, g, v.p); ev(S, w, 'spring', f, g, { p: v.p, y: v.y, n: v.n }); if (v.n > PAD.n || g === f && v.t > 0) { f.k.v = null; ev(S, w, 'padout', { id: f.id, x: v.x, z: v.z }, null, { y: v.y, p: v.p }); } }
function pad(S, w, f) {
  const k = f.k, v = k.v; if (k.vc > 0) k.vc--; if (!v) return; if (v.h > 0) v.h--;
  if (++v.t > PAD.life) { k.v = null; ev(S, w, 'padout', { id: f.id, x: v.x, z: v.z }, null, { y: v.y, p: v.p }); return; }
  for (const g of w.f) {
    if (!alive(g) || g.stop || S.hyp(g.x - v.x, g.z - v.z) > .8) continue;
    if (g.st === 'jump' && g.vy <= 0 && g.y > v.y - .25 && g.y < v.y + .4) { spring(S, w, f, g); if (!k.v) return; continue; } // ลงมาเหยียบพอดี เด้งและได้ขั้วไป ใช้ได้ทุกคน
    if (g !== f && v.t > 24 && g.y < .3 && ['walk', 'run'].includes(g.st) && S.hyp(g.x - v.x, g.z - v.z) < .5) { // เดินชนหน้างอน: ติดขั้ว หน้าร่วงเป็นเศษ
      paint(w, g, v.p); ev(S, w, 'bonk', f, g, { p: v.p, y: v.y }); put(k, { x: v.x, z: v.z, y: v.y, p: v.p, n: 2, st: 3, vx: -g.vx * .5, vz: -g.vz * .5, by: f.id }); k.v = null; return;
    }
  }
}
/* ---------- แรงแม่เหล็ก ---------- */
// แรงระหว่าง a กับ b จดไว้ใน f   own = a คือคนถือแม่เหล็กอันนี้
function pair(S, w, f, a, b, own) {
  const k = f.k, M = S.Math, old = pairOf(k, a, b), drop = () => { if (old) old.sk = old.pn = 0; }, pa = poleOf(f, a), pb = poleOf(f, b);
  if (!alive(a) || !alive(b) || !loose(a) || !loose(b) || !pa || !pb || [a, b].some(q => q.st === 'atk' && q.move === 'mag_u')) { if (!a.stop && !b.stop) drop(); return; } // มีคนตก ตกรอบ หมดขั้ว หรือเรียกห่านยักษ์: หลุดจากกัน
  const both = own && b.item === 'mag'; if (both && pa !== pb && pa < 0) { drop(); return; } // แม่เหล็กสองอัน ขั้วต่าง: ฝั่งบวกคิดให้อันเดียว จะได้ไม่คิดซ้ำ
  const dx = b.x - a.x, dz = b.z - a.z, d = S.hyp(dx, dz) || .01, x = dx / d, z = dz / d, wa = weight(a), wb = weight(b), sum = wa + wb || 1;
  if (old?.sk > 0) { // แปะอยู่: ขยับได้ ตีได้ แต่ห่างกันไม่ได้   มีคนโดนตีจนขั้วเปลี่ยน เด้งทันที
    if (pa === pb) { boing(S, w, f, a, b, x, z, old); return; }
    if (d > .95) { const e = M.min(.3, d - .95); a.x += x * e * wa / sum; a.z += z * e * wa / sum; b.x -= x * e * wb / sum; b.z -= z * e * wb / sum; } if (--old.sk === 0) { paint(w, b, pa); boing(S, w, f, a, b, x, z, old); } return;
  }
  if (old?.pn > 0) { const g = M.max(0, d - 1) / old.pn, h = braced(a) ? 1 : .82; b.x -= x * g * h; b.z -= z * g * h; a.x += x * g * (1 - h); a.z += z * g * (1 - h); old.pn--; }
  if (pa !== pb && d < 1.12 && M.abs(a.y - b.y) < 1.2 && !(old?.re > 0) && a.y < .4 && b.y < .4 && !S.safe(a) && !S.safe(b)) { const q = link(k, a, b); q.sk = STICK; q.pn = 0; ev(S, w, 'clang', a, b, { p: pa }); return; }
  if (d < NEAR && !(old?.pn > 0) && w.phase === 'fight') { const g = (pa === pb ? -.7 : 1.5) * (both && pa === pb ? .5 : 1) * (1 - d / NEAR * .5) / S.HZ; if (pa === pb || d > 1) { nudge(S, w, a, x * g * wa, z * g * wa); nudge(S, w, b, -x * g * wb, -z * g * wb); } }
}
// ปล่อยแรงรอบตัว โดนทุกคนในวง แต่ละคนโดนดูดหรือผลักตามขั้วของตัวเอง
function pulse(S, w, f, near, big) {
  const k = f.k, M = S.Math, R = PULSE[big], dim = k.hz > 0; k.hz = LOAD; k.fp = 0; k.fr = dim ? R * .5 : R; k.fx = f.x; k.fz = f.z; k.fd = near && poleOf(f, near) === -k.p ? -1 : 1;
  for (const s of k.s) { const sx = s.x - f.x, sz = s.z - f.z, l = S.hyp(sx, sz) || .01; if (s.st === 4 || l > k.fr + 1) continue; s.t = 0; s.by = f.id; s.y = M.max(s.y, .5); if (s.p !== k.p) s.st = 1; else { const g = near && !poleOf(f, near) && S.hyp(near.x - s.x, near.z - s.z) < 9 ? near : null, gx = g ? g.x - s.x : sx, gz = g ? g.z - s.z : sz, gl = S.hyp(gx, gz) || .01; s.st = 2; s.vx = gx / gl * FLY; s.vz = gz / gl * FLY; } }
  ev(S, w, 'pulse', f, null, { p: k.p, r: k.fr, big, dim: dim ? 1 : 0 }); let kx = 0, kz = 0;
  for (const o of w.f) {
    const p = poleOf(f, o); if (o === f || !p || S.safe(o)) continue; const d = S.hyp(o.x - f.x, o.z - f.z) || .01, x = (o.x - f.x) / d, z = (o.z - f.z) / d; if (d > k.fr) continue;
    if (o.y > .75 && o.st === 'jump') { ev(S, w, 'hop', f, o); continue; } const far = (dim ? .45 : 1) * M.max(.45, 1 - d / R * .6), of = m => ({ ...m, dmg: M.round(m.dmg * far * (big ? 1.4 : 1)), push: m.push * (.55 + far * .45) * (big ? 1.15 : 1) }); // กระโดดตรงจังหวะ แรงลอดใต้เท้าไป   ยิ่งไกลยิ่งเบา
    if (p === -k.p) { if (S.touchHit(w, f, o, of(S.MOVES.mag_pa), o.x, o.z, x, z) === 'hit' && o.hp > 0) { link(k, f, o).pn = 10; ev(S, w, 'suck', f, o, { p: k.p }); } }
    else if (S.touchHit(w, f, o, of(S.MOVES.mag_pr), o.x, o.z, x, z) === 'hit') { ev(S, w, 'shove', f, o); paint(w, o, 0); kx -= x * 3; kz -= z * 3; }
  }
  if ((kx || kz) && !braced(f)) { f.vx = kx; f.vz = kz; }
}
// ไฟไหลจนขั้วเหมือนกัน แล้วเด้ง   ใครกันไว้อยู่กับที่ แรงทั้งหมดไปลงที่อีกคน
function boing(S, w, f, a, b, x, z, q) {
  const ha = braced(a), hb = braced(b); q.re = REST; q.sk = 0; q.pn = 0; ev(S, w, 'boing', a, b, { p: poleOf(f, a), hold: ha && !hb ? 1 : hb && !ha ? 2 : 0 });
  const go = (p, s, v) => { const hard = ['hurt', 'stun', 'down', 'air'].includes(p.st); if (p.st === 'atk' && S.MOVES[p.move].ult) return; S.set(p, hard ? 'air' : 'jump'); p.landed = false; p.bounce = hard ? 1 : 0; p.vx = x * s * v; p.vz = z * s * v; p.vy = 4.6; p.y = S.Math.max(p.y, .05); };
  if (!ha) go(a, -1, hb ? 6.4 : 4.2); if (!hb) go(b, 1, ha ? 6.4 : 4.2);
}
function scraps(S, w, f) {
  const k = f.k, M = S.Math, keep = [], others = w.f.filter(o => o !== f && !o.out), gap = (s, o) => S.hyp(o.x - s.x, o.z - s.z) || .01, close = (s, r, ok) => { let b = null; for (const o of others) { const d = gap(s, o); if (d < r && ok(o)) { r = d; b = o; } } return b; }; let choke = 0;
  for (const s of k.s) {
    if ((s.st === 1 || s.st === 2) && S.still(w, f, s.x, s.z)) { keep.push(s); continue; } // เวลาหยุดตรงนั้น
    s.t++; const fx = f.x - s.x, fz = f.z - s.z, fd = S.hyp(fx, fz) || .01, opp = s.p !== k.p;
    if (s.st === 4) { s.y -= 11 / S.HZ; if (s.y <= 0) { s.y = 0; s.st = 0; s.t = 0; ev(S, w, 'thud', { id: f.id, x: s.x, z: s.z }); for (const o of others) if (gap(s, o) < .75 && loose(o) && !S.safe(o)) S.touchHit(w, f, o, S.MOVES.mag_c, s.x, s.z, -M.sin(o.face), -M.cos(o.face)); } keep.push(s); continue; }
    if (s.st === 1) { // พุ่งหาเจ้าของ ใครขวางโดน
      s.vx = fx / fd * FLY; s.vz = fz / fd * FLY; s.y += (1 - s.y) * .2; if (s.t > 70 || !opp) s.st = 3;
    } else if (s.st === 2) { // พุ่งตรง เลี้ยวหาขั้วต่าง หนีขั้วเหมือน ใช้กับทุกคนยกเว้นคนที่ส่งมา
      for (const o of [f, ...others]) if (o.id !== s.by) { const p = poleOf(f, o), d = gap(s, o); if (!p || d > 2.6) continue; const g = (p === s.p ? -1 : 1) * 1.5 / d; s.vx += (o.x - s.x) * g; s.vz += (o.z - s.z) * g; }
      const v = S.hyp(s.vx, s.vz) || 1; s.vx *= FLY / v; s.vz *= FLY / v; if (s.t > 32) s.st = 3;
      if (s.by !== f.id && s.p === k.p && fd < 1.25) { s.by = f.id; s.vx = -fx / fd * FLY; s.vz = -fz / fd * FLY; s.t = 0; ev(S, w, 'deny', f, null, { x: s.x, z: s.z }); } // ขั้วเดียวกับเจ้าของ เข้าไม่ถึง เด้งกลับไป
    } else { s.y = M.max(0, s.y - .06); s.vx *= .90; s.vz *= .90; if (s.st === 3 && s.t > 8 && S.hyp(s.vx, s.vz) < .5 && s.y <= 0) { s.st = 0; s.t = 0; } if (fd < 2.8 && s.st === 0 && f.y < .6 && !k.gag && !LOW.includes(f.st)) { const g = opp ? 3.4 : -2.2; s.vx += fx / fd * g * .2; s.vz += fz / fd * g * .2; } } // นอนอยู่: ขั้วต่างไหลเข้าหา ขั้วเหมือนวิ่งหนี
    s.x += s.vx / S.HZ; s.z += s.vz / S.HZ; if (S.rad(w, s.x, s.z) > w.R + .3) { if (s.st < 2) { [s.x, s.z] = S.inside(w, s.x, s.z, .3); } else { ev(S, w, 'gone', { id: f.id, x: s.x, z: s.z }); continue; } }
    if (s.st === 1 || s.st === 2) { // คนแรกที่ขวางโดน ไม่ว่าใครเป็นคนส่งมา   คนส่งตกรอบไปแล้วก็ยังโดนได้
      const can = v => v.id !== s.by && v.y < 1.6 && !S.safe(v) && !v.stop, v = close(s, .72, can) || (fd < .72 && can(f) ? f : null), by = w.f.find(p => p.id === s.by); if (v && by) {
        const l = S.hyp(s.vx, s.vz) || 1, h = S.touchHit(w, by, v, v === f ? { ...S.MOVES.mag_c, ...OWN } : S.MOVES.mag_c, s.x, s.z, s.vx / l, s.vz / l); if (h) { if (h === 'hit' && v !== f && v.hp > 0) paint(w, v, s.p); if (h === 'hit' && v === f) ev(S, w, 'own', f); ev(S, w, 'clonk', by, v, { p: s.p }); if (h === 'reflect') { s.by = v.id; s.vx *= -1; s.vz *= -1; s.t = 0; s.st = 2; } else { s.st = 3; s.t = 0; s.vx *= -.22; s.vz *= -.22; } keep.push(s); continue; }
      }
    }
    if (s.st === 0) for (const o of others) if (gap(s, o) < .6 && o.y < .3 && loose(o) && o.item !== 'mag' && poleOf(f, o) !== s.p) { paint(w, o, s.p); ev(S, w, 'pickup', f, o, { p: s.p }); } // เดินผ่านเศษ: ได้ขั้วของเศษไป
    if ((s.st === 1 || s.st === 0 && opp) && fd < .62 && f.y < 1.5 && !k.gag && !LOW.includes(f.st)) { if (k.a.length < ARM) { k.a.push(s.n * 2 + (s.p > 0 ? 1 : 0)); ev(S, w, k.a.length === ARM ? 'goose' : 'grab', f, null, { n: k.a.length }); } else { choke = 1; s.st = 3; keep.push(s); } continue; }
    keep.push(s);
  }
  k.s = keep; if (choke) { k.gag = GAG; lose(S, f, ARM); ev(S, w, 'choke', f); if (f.y < .1 && !['hurt', 'stun', 'air', 'down', 'rise'].includes(f.st) && !(f.st === 'atk' && S.MOVES[f.move].ult)) stagger(S, f, 34); }
}
/* ---------- ห่านยักษ์ ---------- */
// ห่านมีขั้วเดียวกับเรา: เขาขั้วต่าง จิกแม่น / ไม่มีขั้ว จิกที่ที่เขาเพิ่งยืน / ขั้วเหมือน จิกเบี้ยว และทีสุดท้ายหันมาจิกเรา
const PECK = [22, 44, 72];
// เล็งคนเดิมจนจบท่า ถ้าคนนั้นตกรอบค่อยหาคนใกล้สุดใหม่   ใครเดินเข้ามาใต้ปากก็โดนด้วย
function ult(S, w, f, m, u, near, still, end) {
  const k = f.k, t = f.t, n = t - m.from; if (t === 1) k.by = -1; let o = w.f.find(q => q.id === k.by); if (!alive(o)) { o = near; k.by = near ? near.id : -1; } if (t === 1) { k.ut = -1; } still(); if (t < m.from) { // ตอนเรียกห่าน กดสกิลเพื่อพลิกขั้วได้หนึ่งครั้ง
    if (t === 1) k.uf = 0; if (o && t < 24) f.face = S.dirTo(f, o); if (t > 6 && !k.uf && f.buf.skill > 0) { k.uf = 1; f.buf.skill = 0; k.p = -k.p; ev(S, w, 'flip', f, null, { p: k.p }); } return true;
  }
  if (n === 0) { k.a = []; k.ut = 0; k.uh = 0; k.s = k.s.filter(s => s.st !== 4); ev(S, w, 'giant', f); [k.ux, k.uz] = [f.x, f.z]; }
  k.ut = n; const i = PECK.findIndex(p => n <= p); if (i < 0) { if (n === PECK[2] + 10) k.ut = -1; return n > PECK[2] + 22 ? (S.set(f, 'idle'), true) : end(); }
  const at = PECK[i], last = i === 2, p = o ? poleOf(f, o) : 0; if (n === at - 13 && o) { // เล็งแล้วล็อก เห็นเงาก่อนโดน 13 tick
    k.uo = p === k.p ? 1 : p ? 2 : 0; k.uh = 0; let x = o.x, z = o.z; if (k.uo === 1) { if (last) { x = f.x; z = f.z; k.uh = 1; } else { const a = S.dirTo(f, o) + 1.1, d = 2.6; x = f.x + S.Math.sin(a) * d; z = f.z + S.Math.cos(a) * d; } } [k.ux, k.uz] = S.inside(w, x, z, .3); ev(S, w, 'aim', { id: f.id, x: k.ux, z: k.uz }, null, { oops: k.uh });
  }
  if (n > at - 13 && n < at - 4 && o && k.uo === 2 && !k.uh) { k.ux += (o.x - k.ux) * .22; k.uz += (o.z - k.uz) * .22; }
  if (n === at) {
    ev(S, w, 'peck', { id: f.id, x: k.ux, z: k.uz }, null, { big: last ? 1 : 0, oops: k.uh }); const r = last ? 1.7 : 1.1;
    if (k.uh) { stagger(S, f, 50, 'gut'); k.ut = -1; ev(S, w, 'oops', f); lose(S, f, 3); return true; }
    let got = 0; for (const o of w.f) if (o !== f && !S.safe(o) && o.y < 1.6 && S.hyp(o.x - k.ux, o.z - k.uz) < r) { got = 1; const l = S.hyp(o.x - f.x, o.z - f.z) || 1; S.touchHit(w, f, o, last ? S.MOVES.mag_ub : S.MOVES.mag_ua, k.ux, k.uz, (o.x - f.x) / l, (o.z - f.z) / l); }
    if (!got) put(k, { x: k.ux, z: k.uz, y: .6, vx: (f.x - k.ux) * 2.4 + 2, vz: (f.z - k.uz) * 2.4 + 2, p: k.p, n: i, st: 3, by: f.id }); // จิกพลาดเศษหลุดจากปากห่าน เขาแตะแล้วได้ขั้วเหมือนห่าน รอบหน้าจิกเบี้ยว
  }
  return true;
}
export default MAG;
