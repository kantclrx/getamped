// ตราชั่งแลกฟ้า: คานหาบทองของ "ผู้แบกฟ้า" ยักษ์ดาวที่กางแขนชั่งฟ้ากับดินมาตั้งแต่ก่อนมีกลางวันกลางคืน   แกยุติธรรมกับทุกคน รวมทั้งกับเจ้าของ
// กฎเดียวของชิ้นนี้: โยงเขาไว้ปลายคานอีกข้าง แล้วใครเท้ากระแทกพื้น อีกคนโดนดีดขึ้นฟ้า   เหมือนไม้กระดก ไม่มีเลขให้นับ
// - เราโดดลงมา เขาเด้ง   เขาโดดลงมา เราเด้ง   ยืนเฉยๆ อยู่แค่ลอย ออกท่าค้างอยู่ตีลังกา   ยกการ์ดหรือลอยอยู่ไม่โดน
// - หนึ่งการโดดดีดได้หนึ่งครั้ง คนที่โดนดีดลอยลงมาไม่ดีดกลับ และคานข้างที่เพิ่งดีดใครไปต้องพัก REST tick จึงไม่เด้งกันไม่รู้จบ
// - คนพองซาลาเปากับคนในระฆังหนักเกินคาน ไม่ลอย   แต่คนพองลงพื้นเมื่อไร อีกข้างโดนดีดเต็มแรง
// - กระโดด+สกิล = แลกความสูงกันตรงๆ เราลงพื้น เขาขึ้นไปแทนที่เรา
import { eyes } from '../maps.js'; import { puffed, belled } from '../drops.js';
export const REST = 80, ROPE = 330, HOP = 5.4, TUMBLE = 5.6, RISE = 40, HIGH = 2.1, SWAP = 9, FAR = 3.7, PALM = 1.35, GRAB = 42, UP = 72, HUGE = 3; // คานข้างหนึ่งพักกี่ tick หลังดีด / คานอยู่นานแค่ไหน / เด้งเบา / ตีลังกา / กดคานนานสุด / ยกสูงสุด / แลกความสูงใช้กี่ tick / แลกได้ไกลแค่ไหน / รัศมีฝ่ามือดาว / มือหุบ tick ไหน / ทุ่มลง tick ไหน / ยักษ์ยกสูงแค่ไหน
const light = o => ({ light: 1, sub: 1, ...o }), heavy = o => ({ skill: 1, sub: 1, ...o });
const FREE = ['idle', 'walk', 'run', 'lower'], ev = (S, w, type, f, more) => S.emit(w, 'scale.' + type, { id: f.id, x: f.x, y: f.y, z: f.z, ...more });
const who = (w, id) => id < 0 ? null : w.f.find(o => o.id === id && !o.out) || null;
export const mate = (w, f) => f.k?.t > 0 ? who(w, f.k.by) : null; // คนที่อยู่ปลายคานอีกข้าง
const tie = (S, w, f, o, t = ROPE) => { const k = f.k, was = k.t > 0 && k.by === o.id; k.by = o.id; k.t = S.Math.max(k.t * (was ? 1 : 0), t); if (!was) k.a = k.b = 0; if (!was) ev(S, w, 'tie', f, { to: o.id, px: o.x, pz: o.z }); };
const cut = f => { f.k.by = -1; f.k.t = 0; };
const still = u => { u.drag(.75); u.move(); u.clampEdge(); };
const grab = (S, o, y) => { if (o.st !== 'air') S.set(o, 'air'); o.y = S.Math.max(.12, y); o.vx = o.vy = o.vz = 0; o.bounce = 0; o.landed = false; o.react = 'launch'; }; // ถูกยกค้าง: เลิกยกเมื่อไรก็ร่วงเองตามปกติ
const got = o => o.hp > 0 && (o.st === 'hurt' || o.st === 'air'); // โดนเต็มตัวจริง ไม่ใช่ซาลาเปารับแทนแล้วเขาพุ่งหนีไป
const held = (S, o) => o && !o.out && o.st === 'air' && o.hp > 0;

// เท้ากระแทกพื้นข้างหนึ่ง อีกข้างโดนดีด   from = คนลงพื้น to = คนโดนดีด   hard = ลงพร้อมท่าโจมตี
function seesaw(S, w, f, from, to, hard) {
  const own = to === f, side = own ? 'c' : 'd'; if (S.safe(to) || to.y > .25 || to.st === 'air' || to.st === 'jump' || f.k[side] > 0) return ev(S, w, 'creak', f, { to: to.id });
  if (puffed(w, to) || belled(w, to)) return ev(S, w, 'brace', f, { to: to.id, px: to.x, pz: to.z, fat: 1 });
  if (to.st === 'guard') { ev(S, w, 'brace', f, { to: to.id, px: to.x, pz: to.z }); to.vx = to.vz = 0; return; }
  f.k[side] = REST; if (!hard && FREE.includes(to.st)) { S.set(to, 'jump'); to.vy = HOP; to.y = .06; if (own) f.k.a = 2; else f.k.b = 2; ev(S, w, 'hop', f, { to: to.id, px: to.x, pz: to.z, own: own ? 1 : 0 }); return; } // ยังบังคับตัวเองได้
  ev(S, w, 'flip', f, { to: to.id, px: to.x, pz: to.z, own: own ? 1 : 0 });
  if (!own) { const d = S.hyp(to.x - f.x, to.z - f.z) || 1; S.touchHit(w, f, to, S.MOVES.scale_w, to.x, to.z, (to.x - f.x) / d, (to.z - f.z) / d); return; }
  tumble(S, w, f, TUMBLE + (hard ? 1 : 0), 4);
}
function tumble(S, w, f, up, dmg) { if (!w.practice) f.hp = S.Math.max(1, f.hp - dmg); S.set(f, 'air'); f.vx *= .2; f.vz *= .2; f.vy = up; f.y = .06; f.react = 'launch'; f.bounce = 0; f.landed = false; f.k.a = 2; }
// คนนี้กำลังลอยเพราะตั้งใจโดดไหม แล้วเพิ่งแตะพื้นไหม   คืน 0 ยังไม่แตะ 1 ลงเบา 2 ลงพร้อมท่า
function foot(S, p, k, key) {
  const air = p.st === 'atk' && S.MOVES[p.move].air && !p.landed, up = p.st === 'jump' || air; if (up) { if (air || k[key] === 0) k[key] = 1; return 0; }
  const was = k[key]; k[key] = 0; if (was !== 1 || p.y > .05) return 0; if (p.st === 'atk' && p.landed) return S.MOVES[p.move].drop ? 2 : 1; return FREE.includes(p.st) || p.st === 'guard' ? 1 : 0;
}

const SLOTS = { atk: 'scale_1', skill: 'scale_s', dash: 'scale_d', rskill: 'scale_r', jatk: 'scale_j', jskill: 'scale_x', gatk: 'scale_g', gskill: 'scale_k', ult: 'scale_u' }, TIED = { ...SLOTS, skill: 'scale_t' }; // โยงคานอยู่แล้ว ปุ่มสกิลคือกระทืบ
const SCALE = {
  id: 'scale',
  item: { name: 'ตราชั่งแลกฟ้า', style: 'สายคานดาว', range: 'ผสม', quirk: 'โยงเขาไว้ปลายคาน แล้วใครเท้ากระแทกพื้น อีกคนโดนดีดขึ้นฟ้า', slots: SLOTS },
  weak: [
    { text: 'โดนโยงคานแล้ว กระโดดเลย เท้าเราแตะพื้นเมื่อไร เขาเด้งแทน' },
    { text: 'เขายกเท้าสูงจะกระทืบคาน กระโดดให้ตัวลอยไว้ เขาจะดีดวืด', on: ['scale_t'], cue: 'โดด!' },
    { text: 'ฝ่ามือดาวขึ้นที่พื้น วิ่งออกจากวง ไม่มีคนในวงแล้วมือดีดเจ้าของ', on: ['scale_u'], cue: 'ออกจากวง!' },
  ],
  chase: { foes: ['glove', 'cam', 'pan', 'amp', 'hero'], laws: ['ice', 'moon', 'sumo', 'glass'], hp: [48, 40], back: 'โจรโดดหนีสุดแรง พอเท้าแตะพื้น คานดีดคุณลอยไปขวางหน้าพอดี เลยยอมคืนตราชั่ง',
    say: [[(f, o, d) => !f.k.t && d > 1.8 && d < 4, ['scale_s'], 'จานเบาแค่นั้น ปาสกิลมาจะโยงฉันติดได้ยังไง'], [(f, o) => f.k.t > 60 && o.y < .1, ['scale_t', 'scale_h'], 'คานเส้นเดียว กดสกิลกระทืบไปฉันก็ไม่ลอยหรอก']] },
  moves: {
    scale_1: { light: 1, name: 'จานขวา', from: 8, to: 10, next: 15, len: 31, dmg: 3, reach: 1.55, side: .9, step: 3.2, push: 2.2, stun: 21, react: 'headL', chain: 'scale_2' },
    scale_2: light({ name: 'จานซ้าย', from: 9, to: 11, next: 18, len: 33, dmg: 3, reach: 1.55, side: .9, step: 3.4, push: 2.2, stun: 24, react: 'headR', chain: 'scale_3' }),
    scale_3: light({ name: 'คานงัดคาง', from: 12, to: 15, next: 27, len: 45, dmg: 6, lv: 2, reach: 1.5, side: .8, step: 4, push: 3.5, up: 5.6, react: 'launch' }),
    // ---------- คานกับไม้กระดก ----------
    scale_s: { light: 1, name: 'โยนจานโยงคาน', lv: 2, from: 19, to: 19, next: 99, len: 43, dmg: 4, push: 1.5, stun: 24, react: 'gut', quiet: 1, shot: { v: 11.5, len: 26, r: .42, grow: 0, over: 1.1, own: 1 } },
    scale_t: { skill: 1, name: 'กระทืบคาน', lv: 2, from: 23, to: 25, next: 99, len: 50, dmg: 5, shape: 'round', reach: .75, push: 4, stun: 24, react: 'gut', hold: 'scale_h' },
    scale_t2: heavy({ name: 'ดีดขึ้นฟ้า', lv: 3, dmg: 10, push: 1.4, up: 9.2, react: 'launch' }),
    scale_h: heavy({ name: 'กดคานค้าง', from: 199, to: 199, next: 199, len: 200, dmg: 0, quiet: 1 }),
    scale_h1: heavy({ name: 'ลอยขึ้นไป', dmg: 2, push: 0, stun: 20, react: 'launch' }),
    scale_h2: heavy({ name: 'ปล่อยคาน', lv: 3, dmg: 14, push: 0, up: 1, react: 'launch' }),
    scale_w: light({ name: 'ไม้กระดก', lv: 2, dmg: 6, push: 1, up: TUMBLE, react: 'launch' }),
    // ---------- ท่าอื่น ----------
    scale_d: { light: 1, name: 'หาบหมุน', from: 10, to: 20, next: 99, len: 42, dmg: 7, lv: 2, shape: 'round', reach: 1.05, step: 10, push: 5, up: 4.6, react: 'spin' },
    scale_r: { skill: 1, name: 'ข้ามคาน', from: 32, to: 34, next: 99, len: 58, dmg: 8, lv: 2, shape: 'round', reach: 1.0, push: 5, up: 4.6, react: 'launch' },
    scale_j: { light: 1, name: 'นั่งจานกดคาน', air: 1, lv: 2, from: 12, to: 60, next: 99, len: 90, dmg: 8, shape: 'round', reach: 1.35, push: 5, up: 5, react: 'launch', drop: 1, land: 24 },
    scale_x: { skill: 1, name: 'แลกฟ้า', air: 1, lv: 2, from: 11, to: 11, next: 99, len: 90, dmg: 3, push: 0, stun: 20, react: 'launch', land: 22, quiet: 1, notrail: 1 },
    scale_g: { light: 1, name: 'รับลงจาน', parry: { win: 14, to: 'scale_g2' }, len: 44 },
    scale_g2: light({ name: 'คืนให้เท่ากัน', lv: 2, from: 7, to: 10, next: 99, len: 32, dmg: 8, reach: 1.75, side: .95, step: 6, push: 1.6, up: 7.4, react: 'launch' }),
    scale_k: { skill: 1, name: 'คานค้ำฟ้า', parry: { win: 14, heavy: 1, to: 'scale_k2' }, len: 47, quiet: 1 },
    scale_k2: heavy({ name: 'ฟ้ากดหัว', lv: 3, from: 11, to: 14, next: 99, len: 44, dmg: 14, reach: 1.9, side: 1, step: 5, push: 1, stun: 34, react: 'gut' }),
    scale_u: { skill: 1, aim: 1, name: 'ผู้แบกฟ้าชั่งใหม่', lv: 3, from: 26, to: 26, next: 199, len: 48, dmg: 0, ult: 1, inv: [26, 34] },
    scale_u1: heavy({ name: 'ฝ่ามือดาวหุบ', lv: 2, dmg: 5, push: 0, stun: 20, react: 'launch' }),
    scale_u2: heavy({ name: 'ฟ้ากับดินเท่ากัน', lv: 3, dmg: 20, push: 2, up: 2, react: 'launch' }),
  },
  guide: {
    rule: 'โยงเขาไว้ปลายคาน แล้วใครเท้ากระแทกพื้น อีกคนโดนดีดขึ้นฟ้า ใช้ได้ทั้งสองฝ่าย',
    tips: {
      scale_1: ['กดรัวเหวี่ยงจานสองข้าง ทีสุดท้ายงัดเขาลอย', 'ใช้ตอนยืนใกล้กัน'],
      scale_s: ['โยนจานไปหาเขา โดนแล้วโยงคานไว้ห้าวินาที', 'ใช้ตอนเขาอยู่ห่าง เขากันไว้หรือหลบข้างแล้วโยงไม่ติด'],
      scale_t: ['กระทืบคานฝั่งเรา เขาโดนดีดขึ้นฟ้า ทะลุกัน', 'ใช้ตอนโยงอยู่และเขายืนบนพื้น เขาโดดอยู่จะวืด'],
      scale_h: ['ย่อกดคานค้าง เขาลอยขึ้นช้าๆ ปล่อยแล้วเขาร่วงหนัก', 'ยิ่งค้างยิ่งสูงยิ่งเจ็บ เราขยับไม่ได้ ระวังคนอื่นมาตี'],
      scale_d: ['พุ่งหมุนจานรอบตัว ใครใกล้ลอย', 'ใช้ตอนเขาอยู่ห่าง หรือมีหลายคนรุม'],
      scale_r: ['ค้ำคานตีลังกาข้ามหัวเขาไปอีกฝั่ง ลงพื้นแรง ทะลุกัน', 'ใช้ตอนเขายืนรอกัน โยงอยู่แล้วลงพื้นดีดเขาด้วย'],
      scale_j: ['นั่งจานทิ้งตัวลงมา คนรอบๆ ลอย', 'โยงอยู่แล้วทิ้งตัวตรงไหนก็ได้ เขาโดนดีดเหมือนกัน'],
      scale_x: ['แลกความสูงกับเขา เราลงพื้นทันที เขาขึ้นไปลอยแทน', 'ใช้ตอนลอยใกล้เขา แลกแล้วรีบเข้าไปรอตีข้างล่าง'],
      scale_g: ['ตั้งท่ารอ เขาตีมา แรงลงจานแล้วดีดเขาลอย', 'ใช้ตอนเขาเข้ามาตี รับท่าหนักไม่ได้'],
      scale_k: ['ยกคานรับ ได้แม้ท่าหนัก แล้วกดเขาแบนติดพื้น', 'ใช้ตอนเขาง้างท่าหนัก สำเร็จแล้วโยงคานให้ด้วย'],
      scale_u: ['ยักษ์ดาวหงายมือใต้เท้าเขา ยกขึ้นฟ้าแล้วทุ่มลง', 'ใช้ตอนเขาล้มหรือมึน เขาหนีพ้นวง มือจะดีดเราแทน'],
    },
    forms: [{ name: 'ตอนโยงคานอยู่', how: 'โยนจานโดนเขาแล้ว', gap: 2.6, set(f, o) { Object.assign(f.k, { by: o.id, t: ROPE, a: 0, b: 0 }); }, show: { scale_t: { gap: 2.6, me: '10 skill', len: 110 }, scale_h: { gap: 2.6, me: '10-62 skill', len: 130 } } }],
    show: { scale_s: { gap: 3.2, me: '10 skill, 70 skill', len: 150 }, scale_r: { gap: 3 }, scale_x: { gap: 2.2, me: '8 jump, 20 skill', len: 110 }, scale_u: { gap: 3, len: 150 } },
  },
  // by t = โยงใครอยู่ เหลือกี่ tick   a b = เท้าเรากับเท้าเขา: 0 อยู่พื้น 1 โดดเอง 2 โดนดีด   c d = คานข้างเรากับข้างเขาพักอีกกี่ tick   h = ยกใครค้างอยู่ นานแค่ไหน   s = แลกความสูงกับใคร tick ที่เท่าไร จากสูงเท่าไร   j = ข้ามคานจากไหนไปไหน
  // g = ฝ่ามือดาว: s ออกอยู่ไหม t นานแค่ไหน x z ใต้เท้าเขา u v ใต้เท้าเรา hits คนที่ถูกยก
  state: () => ({ by: -1, t: 0, a: 0, b: 0, c: 0, d: 0, h: { by: -1, n: 0, e: 0 }, s: { by: -1, t: 0, p: 0, q: 0 }, j: { x: 0, z: 0, u: 0, v: 0 }, g: { s: 0, t: 0, x: 0, z: 0, u: 0, v: 0, hits: [] } }),
  slots: f => f.k?.t > 0 ? TIED : null,
  hold: (S, w, f) => !!mate(w, f),
  act(S, w, f, q, m, u) {
    const k = f.k, id = f.move, t = f.t, M = S.Math, o = S.nearest(w, f), p = mate(w, f);
    if (id === 'scale_t') { // เล็งคนที่โยงไว้เสมอ อยู่ไกลแค่ไหนก็ดีดถึง
      still(u); if (p && t < m.from) f.face = S.wrap(f.face + M.max(-.12, M.min(.12, S.wrap(S.dirTo(f, p) - f.face))));
      if (t === m.from) { const ok = p && S.grounded(p), x = p ? p.x - f.x : 0, z = p ? p.z - f.z : 0, d = S.hyp(x, z) || 1; ev(S, w, 'stomp', f, { ok: ok ? 1 : 0 });
        if (ok) { f.hits.push(p.id); ev(S, w, 'flip', f, { to: p.id, px: p.x, pz: p.z, big: 1 }); S.touchHit(w, f, p, S.MOVES.scale_t2, p.x, p.z, x / d, z / d); k.b = 2; k.t = M.max(1, k.t - 80); for (const e of S.foes(w, f)) if (e !== p && S.grounded(e) && S.hyp(e.x - p.x, e.z - p.z) < 1.1) { f.hits.push(e.id); S.touchHit(w, f, e, S.MOVES.scale_w, p.x, p.z, (e.x - p.x) || .1, e.z - p.z); } } else if (p) ev(S, w, 'creak', f, { to: p.id }); }
      if (t >= m.len) S.set(f, 'idle'); return true;
    }
    if (id === 'scale_h') return press(S, w, f, q, u, p);
    if (id === 'scale_r') return vault(S, w, f, m, u, o);
    if (id === 'scale_x') return trade(S, w, f, m, u, p);
    if (id === 'scale_u') { still(u); if (t === m.from) SCALE.cast(S, w, f); if (t >= m.len) S.set(f, 'idle'); return true; }
  },
  // หงายมือสองข้าง: ข้างหนึ่งใต้เท้าเขา อีกข้างใต้เท้าเรา
  cast(S, w, f) { const g = f.k.g, o = S.nearest(w, f) || f; [g.x, g.z] = S.inside(w, o === f ? f.x + S.Math.sin(f.face) * 3 : o.x, o === f ? f.z + S.Math.cos(f.face) * 3 : o.z, .5); Object.assign(g, { s: 1, t: 0, u: f.x, v: f.z }); g.hits = []; ev(S, w, 'giant', f, { px: g.x, pz: g.z }); },
  tick(S, w, f) {
    const k = f.k; if (k.c) k.c--; if (k.d) k.d--; if (k.g.s) giant(S, w, f); if (f.st !== 'atk' || f.move !== 'scale_h') { k.h.by = -1; k.h.n = k.h.e = 0; } if (f.st !== 'atk' || f.move !== 'scale_x') { k.s.by = -1; k.s.t = 0; } if (!k.t) return;
    const o = mate(w, f); if (!o || --k.t <= 0) { if (o) ev(S, w, 'loose', f, { to: o.id }); cut(f); return; }
    for (const [p, to, key] of [[f, o, 'a'], [o, f, 'b']]) {
      if (p.st === 'fall' && p.t === 1 && !p.ledge) { if (!S.safe(to) && FREE.includes(to.st) && to.y < .1) { S.set(to, 'jump'); to.vy = 10.5; to.y = .06; k[key === 'a' ? 'b' : 'a'] = 2; ev(S, w, 'fly', f, { to: to.id, px: to.x, pz: to.z }); } continue; } // ใครร่วงขอบ อีกคนพุ่งขึ้นฟ้า ไม่เจ็บ
      const l = foot(S, p, k, key); if (l) { const hard = l > 1 || !!puffed(w, p); ev(S, w, 'thud', f, { to: p.id, px: p.x, pz: p.z, n: hard ? 2 : 1 }); seesaw(S, w, f, p, to, hard); if (f.k !== k || !k.t) return; }
    }
  },
  hit(S, w, f, o, m, r) {
    if (f.item !== 'scale' || r.ko || !f.k) return; if (['scale_s', 'scale_x', 'scale_g2', 'scale_k2'].includes(m.id)) tie(S, w, f, o, m.id === 'scale_s' ? ROPE : ROPE * .6);
    if (m.id === 'scale_k2') { S.set(o, 'down'); o.y = 0; o.vx = o.vz = 0; ev(S, w, 'flat', f, { to: o.id, px: o.x, pz: o.z }); }
  },
  gone(S, w, f) { cut(f); },
  bot: {
    near: 2.1,
    think(c) {
      const { w, me, q, b, L, s, d, r, R } = c, k = me.k, p = mate(w, me), down = ['down', 'air', 'rise'].includes(s.st);
      if (d < 1.9 && s.st === 'atk' && b.guardKey !== s.seq) { b.guardKey = s.seq; const x = R(); if (x < .06) { q.guard = q.atk = true; return true; } if (x < .11) { q.guard = q.skill = true; return true; } }
      if (me.ult >= 100 && d > .8 && d < 6 && R() < L.rate * (s.st === 'down' || s.st === 'atk' || s.st === 'stun' ? 2 : .5)) { q.ult = true; return true; }
      if (p) { // โยงอยู่: เขาอยู่พื้นก็กระทืบหรือกดค้าง เขาลอยอยู่ให้ยกการ์ดรอเขาลง
        if (['jump', 'air'].includes(s.st) && s.st === 'jump' && s.vy < 0 && R() < L.block * .3) { b.held = 9; q.guard = true; return true; }
        if (!down && s.st !== 'jump' && d > .9 && R() < L.rate * (s.st === 'atk' || s.st === 'hurt' || s.st === 'stun' ? 7 : 4.5)) { b.press = R() < .3 ? 18 + R() * 24 : 0; q.skill = true; return true; }
        if (!k.d && !down && s.st !== 'jump' && d > 1.2 && r < w.R - 1.2 && R() < L.rate * 3) { q.jump = true; return true; }
      } else {
        if (d > 1.9 && d < 4.4 && !down && s.st !== 'jump' && R() < L.rate * .8) { q.skill = true; return true; }
        if (d > 1.3 && d < 3.2 && !down && r < w.R - 1.5 && R() < L.rate * .25) { q.jump = true; return true; }
      }
      if (me.st === 'run' && d > 1.6 && d < 3.2 && !down && R() < L.rate * .4) { q.skill = true; return true; }
      void k; return false;
    },
    atk({ me, q, b, d, s }) { if (me.move === 'scale_t' && me.t < 13) q.skillHeld = b.press > 0; if (me.move === 'scale_h') q.skillHeld = me.t < b.press && !(d < 1.4 && s.st === 'atk'); },
    air({ w, me, o, q, d, nx, nz, r, R, L, go, hx, hz }) {
      if (r > w.R - 1.4) go(hx, hz); else go(nx * .8, nz * .8); const p = mate(w, me);
      if (me.t > 9 && me.vy < 4) { if (d < FAR - .4 && o.y < 1 && R() < L.rate * (p ? 1.6 : 2.6)) q.skill = true; else if ((d < 1.4 || p) && R() < L.rate * 1.4) q.atk = true; } return true;
    },
    // คู่ต่อสู้ของตราชั่ง: โดนโยงแล้วโดดเพื่อดีดกลับ เห็นยกเท้าก็โดดหลบ ฝ่ามือดาวขึ้นก็วิ่งออก
    fear(c) {
      const { w, me, o, q, b, L, s, d, r, R, go, hx, hz } = c, k = o.k, g = k.g;
      if (g.s && g.t < GRAB) { const x = me.x - g.x, z = me.z - g.z, l = Math.hypot(x, z) || .01, key = 'g' + g.x; if (b.palm !== key) { b.palm = key; b.flee = R() < L.block + .25; } if (b.flee && l < PALM + .5 && g.t > L.see) { const i = eyes.rad(w, g.x, g.z) > w.R - 2.4 && x * hx + z * hz < 0 ? -1 : 1; go(x / l * i, z / l * i, true); return true; } }
      if (mate(w, o) !== me) return false;
      if (s.st === 'atk' && s.move === 'scale_t' && s.t < 20 && b.stomp !== s.seq) { b.stomp = s.seq; if (R() < L.block * .5) { q.jump = true; return true; } }
      if (!k.c && d > 1.5 && r < w.R - 1 && ['idle', 'walk', 'run', 'atk', 'guard'].includes(s.st) && R() < L.rate * (s.st === 'atk' ? 1 : .5)) { q.jump = true; return true; }
      return false;
    },
    taste: (w, me, o) => me.k?.t > 0 && me.k.by === o.id ? -1.5 : 0,
  },
};
// กดคาน: เราย่อลง เขาลอยขึ้น ปล่อยเมื่อไรเขาร่วง   โดนตีกลางคัน เขาก็แค่หล่นลงมาเอง
function press(S, w, f, q, u, p) {
  const k = f.k, t = f.t, M = S.Math, h = k.h; still(u); if (p) f.face = S.wrap(f.face + M.max(-.12, M.min(.12, S.wrap(S.dirTo(f, p) - f.face))));
  if (h.e) { if (t >= 26) S.set(f, 'idle'); return true; } // ปล่อยแล้ว ค้างท่า
  if (h.by < 0) { if (t < 14) return true; const d = p ? S.hyp(p.x - f.x, p.z - f.z) || 1 : 1;
    if (!p || !S.grounded(p) || S.touchHit(w, f, p, S.MOVES.scale_h1, p.x, p.z, (p.x - f.x) / d, (p.z - f.z) / d) !== 'hit' || !got(p)) { if (p) ev(S, w, 'creak', f, { to: p.id }); h.by = -1; h.e = 1; f.t = 4; return true; }
    f.stop = p.stop = 0; h.by = p.id; h.n = 0; grab(S, p, .12); k.b = 2; ev(S, w, 'lift', f, { to: p.id, px: p.x, pz: p.z }); return true; }
  const o = who(w, h.by); if (!held(S, o)) { h.by = -1; h.e = 1; f.t = 4; return true; }
  h.n++; const g = M.min(1, h.n / RISE); grab(S, o, .12 + HIGH * g * (2 - g)); if (f.held && h.n < RISE + 6 || h.n < 10) return true;
  const n = g; ev(S, w, 'drop', f, { to: o.id, px: o.x, pz: o.z, py: o.y, n: M.round(n * 9) }); S.touchHit(w, f, o, { ...S.MOVES.scale_h2, dmg: M.round(5 + 9 * n) }, o.x, o.z, M.sin(f.face), M.cos(f.face)); if (o.hp > 0) { o.vx = o.vz = 0; } o.vy = -16; k.t = M.max(1, k.t - 80); h.by = -1; h.e = 1; f.t = 4; return true;
}
// ค้ำคานข้ามหัว: ลอยเป็นวงโค้งไปลงอีกฝั่ง ลงพื้นแล้วคานดีดคนที่โยงไว้
function vault(S, w, f, m, u, o) {
  const k = f.k, t = f.t, M = S.Math, A = 11; if (t < A) { u.drag(.8); u.move(); u.clampEdge(); return true; }
  if (t === A) { const x = o ? o.x - f.x : 0, z = o ? o.z - f.z : 0, d = S.hyp(x, z), on = o && d < 4.2 && x * M.sin(f.face) + z * M.cos(f.face) > d * .5, l = on ? M.min(5, d + 1.15) : 3.4, dx = on ? x / d : M.sin(f.face), dz = on ? z / d : M.cos(f.face), [a, b] = S.inside(w, f.x + dx * l, f.z + dz * l, .7); Object.assign(k.j, { x: f.x, z: f.z, u: a, v: b }); f.vx = f.vz = 0; ev(S, w, 'vault', f); }
  if (t <= m.from) { const n = (t - A) / (m.from - A); f.x = k.j.x + (k.j.u - k.j.x) * n; f.z = k.j.z + (k.j.v - k.j.z) * n; f.y = 4 * 2.0 * n * (1 - n); if (t === m.from) { f.y = 0; f.vy = 0; if (o) f.face = S.dirTo(f, o); const p = mate(w, f); ev(S, w, 'thud', f, { to: f.id, px: f.x, pz: f.z, n: 2 }); if (p) { f.hits.push(p.id); seesaw(S, w, f, f, p, 1); } } return true; }
  if (t >= m.len) S.set(f, 'idle'); return true;
}
// แลกความสูง: คว้าคนที่โยงไว้ หรือคนใกล้สุด แล้วสองคนสวนกันกลางอากาศ
function trade(S, w, f, m, u, p) {
  const k = f.k, t = f.t, M = S.Math, s = k.s; if (f.landed) return;
  if (s.by < 0) {
    if (t < m.from) { u.drag(.85); f.vy = M.max(f.vy * .8, .6); f.y += f.vy / S.HZ; u.move(); return true; } if (t > m.from) return; // แลกวืด ร่วงลงไปเสียท่า
    const o = p || S.nearest(w, f), d = o ? S.hyp(o.x - f.x, o.z - f.z) : 99, y = o ? o.y : 0, x = f.y; if (!o || d > (p ? 5 : FAR) || S.rad(w, f.x, f.z) > w.R - .2 || S.touchHit(w, f, o, m, o.x, o.z, d ? (o.x - f.x) / d : 0, d ? (o.z - f.z) / d : 1) !== 'hit' || !got(o)) { if (f.st === 'atk') ev(S, w, 'miss', f); return; }
    f.stop = o.stop = 0; Object.assign(s, { by: o.id, t: 0, p: M.max(x, 1.3) + .35, q: y < .25 ? 0 : y }); f.vx = f.vz = f.vy = 0; grab(S, o, y); k.a = k.b = 2; ev(S, w, 'trade', f, { to: o.id, px: o.x, pz: o.z, py: y }); return true;
  }
  const o = who(w, s.by); if (!held(S, o)) { s.by = -1; S.set(f, 'jump'); f.vy = 0; k.a = 2; return true; }
  const n = ++s.t / SWAP, e = n * n * (3 - 2 * n); f.y = M.max(.06, s.p + (s.q - s.p) * e); grab(S, o, s.q + (s.p - s.q) * e); f.vx = f.vz = f.vy = 0;
  if (n < 1) return true; const top = s.q > .25; s.by = -1; if (top) { S.set(f, 'jump'); f.vy = 2; } else { f.y = 0; S.set(f, 'idle'); f.inv = 6; } k.a = k.b = 2;
  if (s.p > .6) { S.set(o, 'jump'); o.t = -14; o.vy = 2.2; } else { o.y = .06; o.vy = -2; } // เขาแค่ไปลอยแทนเรา ตั้งตัวได้ในครู่เดียว ไม่ได้ล้ม
  ev(S, w, 'traded', f, { to: o.id, px: o.x, pz: o.z }); return true;
}
// ผู้แบกฟ้า: หงายมือรอ หุบมือยกขึ้นฟ้า แล้วคว่ำทุ่มลง   วงของเขาว่าง = อีกมือดีดเจ้าของแทน
function giant(S, w, f) {
  const g = f.k.g, M = S.Math, n = ++g.t;
  if (n < GRAB) return; if (n === GRAB) {
    for (const o of S.foes(w, f)) if (!S.safe(o) && o.y < 1.5 && S.hyp(o.x - g.x, o.z - g.z) < PALM + .2) { const d = S.hyp(o.x - f.x, o.z - f.z) || 1; if (S.touchHit(w, f, o, S.MOVES.scale_u1, o.x, o.z, (o.x - f.x) / d, (o.z - f.z) / d) === 'hit' && got(o)) { o.stop = 0; grab(S, o, o.y); g.hits.push(o.id); } }
    const own = !g.hits.length && !S.safe(f) && f.y < .25 && f.st !== 'guard' && S.hyp(f.x - g.u, f.z - g.v) < PALM; ev(S, w, 'close', f, { ok: g.hits.length ? 1 : 0, own: own ? 1 : 0, px: g.x, pz: g.z }); if (own) tumble(S, w, f, 10, 4); return;
  }
  const u = M.min(1, (n - GRAB) / 24), y = HUGE * u * (2 - u);
  for (let i = g.hits.length - 1; i >= 0; i--) { const o = who(w, g.hits[i]); if (!held(S, o)) { g.hits.splice(i, 1); continue; } if (n < UP) { grab(S, o, M.max(o.y, .12 + y)); continue; }
    const x = o.x - g.x, z = o.z - g.z, d = S.hyp(x, z) || 1; S.touchHit(w, f, o, S.MOVES.scale_u2, o.x, o.z, x / d, z / d); if (o.hp > 0) o.vy = -20; ev(S, w, 'crash', f, { to: o.id, px: o.x, pz: o.z }); }
  if (n === UP) g.hits = []; if (n >= UP + 26) g.s = 0;
}
for (const id of ['scale_t2', 'scale_h1', 'scale_h2', 'scale_w', 'scale_u1', 'scale_u2']) SCALE.moves[id].notrail = 1;
export default SCALE;
