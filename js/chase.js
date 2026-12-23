// ได้ของแล้วไปไหนต่อ: ลูกน้องมายกซ้อมหนึ่งยก ไม่มีเดิมพัน แล้วเลือกเอง เก็บของกลับบ้าน หรือเสี่ยงปลุกพลังกับจอมโจรตัวจริง   ไฟล์นี้มีแต่กติกาและข้อมูลที่เก็บ ไม่มีภาพ จึงทดสอบได้ (ภาพอยู่ใน chase.view.js)
// ของเป็นของผู้เล่นตั้งแต่ล่าจบแล้ว ยกซ้อมแพ้หรือข้ามก็ไม่หาย   ปลุกพลังแพ้ = ของค้างอยู่กับโจร ใช้กติกาชิงคืนของเดิมพัน (bet.js)   เก็บแยกจากคลัง (punch-hunt) ข้อมูลตรงนี้พังจึงไม่กระทบของกับเบาะแส
import { eyes } from './maps.js';
import { CLASH, LAWS, rand } from './loot.js';
export const HEAD = 15 * 60, CAP = 45 * 60, ULT = 60; // นาฬิกาสนามเริ่มที่เท่าไร (สนามแคบเร็วขึ้น) / รอดครบเท่านี้ = ชนะ / เริ่มมาอัลติมีแล้วเท่าไร จะได้เห็นท่าใหญ่ของของใหม่

// ของแต่ละชิ้น: foes laws = คู่กับห้องที่จุดเด่นของมันได้ใช้   hp = พลังลูกน้องในยกซ้อม (บอตง่าย) ปรับจาก tools/chase-odds.mjs ให้มือใหม่ชนะ 65-80%   ตัวที่สองเป็นของยกที่เลิกใช้แล้ว
// say = คู่ต่อสู้แซวใบ้ท่า: [ตอนไหน(เรา, เขา, ห่าง, สนาม), ท่าที่ถ้าใช้เป็นแล้วไม่ต้องพูด, คำพูด]   back = แพ้แล้วของกลับมาหาเราเองยังไง
// ของใหม่: ใส่ช่อง chase แบบเดียวกันในไฟล์ของชิ้นนั้น หรือเพิ่มบรรทัดที่นี่ ถ้าไม่ใส่เลยใช้ ANY
export const SPEC = {
  kite: { foes: ['glove', 'clock', 'soul', 'amp', 'hook'], laws: ['ice', 'wind', 'sumo', 'glass'], hp: [55, 45], back: 'โจรวิ่งไปได้สามก้าว ฟ้าผ่าใส่เขาเอง ว่าวลอยกลับมาหาคุณ',
    say: [[(f, o, d) => d > 3.2 && f.k.st === 'hand', ['kite_fly', 'kite_big', 'kite_zap'], 'อย่านะ อย่ากดสกิลค้างแล้วลากว่าวไปบนหัวใครเชียว'], [(f, o) => f.k.st === 'up' && o.y < .4 && Math.hypot(o.x - f.k.x, o.z - f.k.z) < 1.5, ['kite_zap', 'kite_big'], 'ว่าวอยู่บนหัวพอดี แต่คุณไม่กล้ากดสกิลหรอก']] },
  clock: { foes: ['glove', 'soul', 'hook', 'hero', 'ring'], laws: ['ice', 'moon', 'rain', 'glass'], hp: [55, 45], back: 'โจรหยิบนาฬิกาไป แต่เวลาย้อนกลับ มันเลยอยู่ในมือคุณเหมือนเดิม',
    say: [[(f, o, d) => d < 2.4 && f.k.s >= 360 && f.k.px.length > 8 && Math.hypot(f.x - f.k.px[0], f.z - f.k.pz[0]) > 1.6, ['clock_r'], 'โดนประชิดขนาดนี้ คงลืมว่ากดสกิลค้างแล้วย้อนหนีได้'], [(f, o, d) => d > 1.3 && d < 2.3 && o.y < .4, ['clock_s'], 'ลองฟันด้วยสกิลสิ เดี๋ยวตัวคุณเมื่อกี้ก็มาฟันซ้ำให้']] },
  seal: { foes: ['cam', 'flip', 'kite', 'ring', 'umb'], laws: ['ice', 'moon', 'rain', 'glass'], hp: [50, 40], back: 'โจรเก็บมีดใส่กระเป๋า หันมาอีกที มีดวาร์ปกลับมาหาคุณแล้ว',
    say: [[(f, o, d) => d > 2.6 && !f.k.m.length, ['seal_t', 'seal_r', 'seal_c'], 'มีดนั่นเอาไว้โชว์เหรอ กดสกิลปักสักเล่มสิ'], [(f, o, d) => d > 1.8 && f.k.m.some(p => p[4] === 1), ['seal_w', 'seal_h', 'seal_v'], 'ปักไว้แล้วไงต่อ กล้ากดสกิลค้างวาร์ปผ่านไหมล่ะ']] },
  soul: { foes: ['umb', 'glove', 'clock', 'hero', 'amp'], laws: ['moon', 'ice', 'glass', 'rain'], hp: [50, 45], back: 'ดาบงอนโจรตั้งแต่ก้าวแรก ลอยกลับมาหาคุณเอง',
    say: [[f => f.k.m >= 100 && !f.k.rel && !f.k.off, ['soul_c'], 'แมวอารมณ์ดีเชียว อย่ากดสกิลค้างเรียกมันออกมานะ!'], [f => f.k.off > 0, ['soul_b'], 'ดาบงอนไปแล้ว กดสกิลก้มขอโทษมันสิ ฮ่าๆ']] },
  ring: { foes: ['glove', 'hero', 'clock', 'hook', 'soul'], laws: ['sumo', 'moon', 'rain', 'ice'], hp: [50, 40], back: 'โจรลองพ่นไฟดู ถีบตัวเองตกฉาก แหวนกลิ้งกลับมาหาคุณ',
    say: [[(f, o, d, w) => f.k.a > 0 && eyes.rad(w, f.x, f.z) > w.R - 2.2, [], 'ยืนชิดขอบแล้วยังจะพ่นอีก เดี๋ยวก็ถีบตัวเองตกหรอก'], [(f, o, d, w) => d > 2 && d < 5 && eyes.rad(w, f.x, f.z) < w.R - 1.6, ['ring_b'], 'ดันจอยหนีแล้วกดสกิล มันพุ่งชนเขานะ แต่คุณคงไม่กล้า']] },
  flip: { foes: ['cam', 'seal', 'ring', 'clock', 'amp'], laws: ['ice', 'moon', 'sumo', 'rain'], hp: [50, 42], back: 'แตะเลี้ยวกลับมาหาคุณ โดนหัวโจรไปหนึ่งทีด้วย',
    say: [[(f, o, d) => d > 2.8 && !f.k.st, ['flip_s', 'flip_h', 'flip_r'], 'ไกลขนาดนี้ กล้ากดสกิลปาแตะมาไหมล่ะ'], [f => f.k.st === 3 && f.k.t > 20, ['flip_c'], 'แตะหล่นแล้ว กดสกิลเรียกมันกลับสิ แม่ฟังอยู่']] },
  hero: { foes: ['amp', 'umb', 'clock', 'ring', 'hook'], laws: ['sumo', 'glass', 'rain', 'ice'], hp: [48, 38], back: 'โจรเผลอโพสหนึ่งที กางเกงหลุด ทิ้งเข็มขัดไว้แล้ววิ่งหนี',
    say: [[(f, o, d) => !f.k.h && d < 4.6 && ['air', 'down', 'rise'].includes(o.st), ['hero_h'], 'ล้มอยู่แบบนี้ อย่ากดสกิลค้างโพสใส่กันนะ เสียมารยาท'], [f => f.k.h && f.k.n > 0, ['hero_x'], 'ติดพลุแล้วเหรอ อย่ากดสกิลนะ เดี๋ยวมันระเบิด!']] },
  hook: { foes: ['cam', 'flip', 'kite', 'ring', 'seal'], laws: ['ice', 'wind', 'moon', 'glass'], hp: [50, 42], back: 'โจรลืมว่าโซ่ยังล่ามอยู่กับคุณ โดนกระชากกลับมาทั้งคน',
    say: [[(f, o, d) => d > 1.8 && d < 4 && !f.k.on, ['hook_s', 'hook_h'], 'กุญแจนั่นหนักไหม กดสกิลปามาล่ามกันสิ'], [f => f.k.on === 1, ['hook_y', 'hook_w'], 'ล่ามแล้วไงต่อ กดสกิลกระชากสิ ถ้ามีแรง']] },
  pan: { foes: ['clock', 'umb', 'soul', 'glove', 'hook'], laws: ['moon', 'glass', 'rain', 'sumo'], hp: [50, 42], back: 'โจรคว้ากระทะโดนที่ร้อน ร้องลั่น โยนกลับมาให้คุณแทบไม่ทัน',
    say: [[(f, o, d) => d < 2.6 && o.y < .4 && f.k.t > 74 && f.k.t < 130, ['pan_t'], 'ไข่สุกพอดีเลย อย่ากดสกิลตักฉันโยนนะ!'], [(f, o, d) => d < 3 && f.k.t > 160 && f.k.t < 215, ['pan_b'], 'ไข่ไหม้แล้ว กดสกิลผัดไฟใส่สิ ถ้าไม่กลัวมือพอง']] },
  comet: { foes: ['kite', 'clock', 'hero', 'soul', 'umb'], laws: ['ice', 'moon', 'glass', 'rain'], hp: [50, 42], back: 'มังกรเหลือบเห็นหางตัวเอง วิ่งวนพันขาโจรจนล้ม แล้วเดินเชิดกลับมาหาคุณ',
    say: [[(f, o, d) => d > 1.6 && d < 4.6 && f.k.st === 0, ['comet_t', 'comet_h'], 'มังกรตัวแค่นี้จะทำอะไรฉันได้ กดสกิลปล่อยมันมาสิ'], [f => f.k.st === 2 && f.k.t > 60, ['comet_c'], 'มันวนจนหางลุกแล้วนะ อย่ากดสกิลเรียกกลับเชียว!']] },
  glove: { foes: ['cam', 'seal', 'umb', 'hero', 'clock'], laws: ['sumo', 'wind', 'ice', 'moon'], hp: [50, 40], back: 'โจรชกอากาศทีเดียว วาร์ปไปโผล่กลางเหว นวมหล่นไว้ให้คุณ' },
  umb: { foes: ['glove', 'soul', 'hero', 'ring', 'hook'], laws: ['sumo', 'wind', 'moon', 'ice'], hp: [58, 46], back: 'โจรกางร่มจะบินหนี ลมพัดกลับมาส่งถึงมือคุณ' },
  amp: { foes: ['kite', 'cam', 'seal', 'hero', 'clock'], laws: ['ice', 'rain', 'sumo', 'glass'], hp: [58, 50], back: 'โจรแบกลำโพงหนีไม่ไหว มันดังจนเขาวางทิ้งไว้' },
  cam: { foes: ['glove', 'soul', 'clock', 'hook', 'hero'], laws: ['ice', 'moon', 'rain', 'glass'], hp: [66, 58], back: 'โจรถ่ายรูปตัวเอง เงาเขาเลยติดอยู่ตรงนั้น คุณเดินไปหยิบคืนเฉยๆ' },
};
const ANY = { foes: null, laws: Object.keys(LAWS), hp: [50, 42], back: '' };
const LAST = [f => f.ult >= 100, null, 'อัลติเต็มแล้วยังไม่กดอีก เก็บไว้ทำอะไร']; // ไม่มีอะไรจะแซวแล้ว
export const spec = (item, kits = {}) => ({ ...ANY, ...(kits[item]?.chase || SPEC[item]) });
export const CLAIM = ['หัวหน้าให้มาดูว่าคุณใช้{}เป็นหรือยัง', 'ขอลอง{}ของคุณหน่อย ตัวต่อตัว', '{}เหรอ แกว่งให้ดูหน่อยสิ', 'หัวหน้าบอกว่าคุณถือ{}ไม่เท่ จริงไหม', 'ผมเคยขัด{}ทุกวัน ขอดูฝีมือหน่อย'];
/* ---------- ปลุกพลัง ---------- */
// จอมโจรตัวจริง: เล่นเก่งสุดที่บอตเล่นได้ พลังเต็มร้อยเท่าเรา ไม่มีกฎห้อง ไม่มีแต้มลับ ไม่มีนับเวลารอด ล้มเขาให้ได้อย่างเดียว
// foes = ของที่เขาถือ เลือกจาก tools/dare-odds.mjs ให้คนเล่นปกติ (บอต mid) ชนะ 25-30% คนเก่ง (บอต hard) 45-55%   ไม่ใส่ = ใช้ foes ของยกซ้อม
export const DARE = { kite: { foes: ['amp', 'umb', 'glove', 'ring'] }, soul: { foes: ['seal', 'glove', 'umb'] } }; // ชิ้นที่จอมโจรถือตอนดวลปลุกพลัง วัดด้วย tools/dare-odds.mjs
export const boss = (item, kits = {}) => ({ foes: spec(item, kits).foes || ['glove', 'umb', 'amp', 'cam'].filter(k => k !== item), hp: 100, level: 'hard', ...(kits[item]?.dare || DARE[item]) });
// กฎสองข้อของห้องชิงคืน เผื่อแพ้   มาจากห้องที่สุ่มไว้แล้ว ถ้าอยู่ด้วยกันไม่ได้เปลี่ยนข้อหลัง
export function pact(live) { const [a, b] = live.plan.map(p => p[1]); return [a, a === b || CLASH.some(c => c.includes(a) && c.includes(b)) ? Object.keys(LAWS).find(l => l !== a && l !== b && !CLASH.some(c => c.includes(a) && c.includes(l))) : b]; }
export const arena = (item, foe, kits) => { const q = boss(item, kits); return { chase: 2, dare: 1, arm: item, foe, laws: [], hp: q.hp, level: q.level, boss: true, sly: 0 }; };

const TALLY = ['hunts', 'shade', 'met', 'played', 'won', 'lost', 'skipped', 'offered', 'kept', 'dared', 'woke', 'taken'], int = (v, max = 1e6) => Number.isInteger(v) && v >= 0 && v <= max;
export const fresh = seed => ({ v: 1, seed: seed % 2147483646 + 1, seen: {}, told: {}, claim: 0, live: null, saw: 0, tally: Object.fromEntries(TALLY.map(k => [k, 0])) });
// own = ของที่มีจริง  ของที่ยังไม่มีไม่มีอะไรให้ทวง
export function load(raw, all, own, seed) {
  const s = fresh(seed); let o; try { o = JSON.parse(raw); } catch { return s; } if (!o || typeof o !== 'object' || o.v !== 1) return s;
  const pair = p => Array.isArray(p) && p.length === 2 && all.includes(p[0]) && typeof p[1] === 'string' && Object.hasOwn(LAWS, p[1]);
  if (int(o.seed, 2147483646) && o.seed) s.seed = o.seed; if (int(o.claim)) s.claim = o.claim; for (const k of TALLY) if (int(o.tally?.[k])) s.tally[k] = o.tally[k]; s.saw = o.saw === 1 || s.tally.played > 0 ? 1 : 0;
  for (const k of all) { if (Array.isArray(o.seen?.[k])) s.seen[k] = o.seen[k].filter(x => typeof x === 'string' && x.length < 24).slice(-SEEN); for (const i of [0, 1]) if (int(o.told?.[k + i], 9)) s.told[k + i] = o.told[k + i]; }
  const l = o.live; if (l && typeof l === 'object' && own.includes(l.item) && int(l.at, 1) && Array.isArray(l.plan) && l.plan.length === 2 && l.plan.every(p => pair(p) && p[0] !== l.item)) s.live = { item: l.item, at: l.at, plan: l.plan.map(p => [...p]), in: !!l.in };
  return s;
}
const SEEN = 10, mix = (a, r) => a.map(x => [r(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
// คู่ที่หนึ่ง = ลูกน้องยกซ้อม คู่ที่สอง = ของที่จอมโจรถือกับกฎของห้องชิงคืน   ไม่ซ้ำกัน และไม่ซ้ำกับที่เพิ่งเจอ
export function plan(s, item, all, kits) {
  const q = spec(item, kits), foes = (q.foes || all).filter(k => k !== item && all.includes(k)), old = s.seen[item] ||= [], r = rand(s.seed = s.seed * 48271 % 2147483647), out = []; for (let i = 0; i < 5; i++) r();
  for (let i = 0; i < 2; i++) { const big = boss(item, kits).foes.filter(k => k !== item && all.includes(k)), L = mix((i && big.some(k => k !== out[0][0]) ? big : foes).flatMap(f => q.laws.map(l => [f, l])), r).filter(p => !out.some(x => x[0] === p[0] || x[1] === p[1])), age = p => old.lastIndexOf(p.join('+')); L.sort((a, b) => age(a) - age(b)); out.push(L[0]); }
  s.seen[item] = [...old, ...out.map(p => p.join('+'))].slice(-SEEN); return out;
}
// ยกซ้อม ในรูปแบบเดียวกับห้องล่า
export function room(live, kits) {
  const [foe, law] = live.plan[0], q = spec(live.item, kits); return { chase: 1, arm: live.item, foe, laws: [law], hp: q.hp[0], level: 'easy', boss: false, cap: HEAD + CAP, ult: ULT };
}
// ครบเวลาแล้วยังยืนอยู่ = ชนะ   ถ้ากำลังร่วงหรือพลังหมดกลางอากาศ รอดูให้จบก่อน
export function cap(w, end) {
  const f = w.f[0]; if (w.phase !== 'fight' || w.time < end || w.f.some(q => q.hp <= 0 || q.st === 'fall' && q.y < -1.2)) return [];
  Object.assign(w, { phase: 'over', pt: 0, winner: f.id, gates: null, storm: null, beat: null, photo: null, shots: [] }); w.wins[f.id]++; return [{ type: 'round', winner: f.id, match: false, held: 1 }];
}
// 15 วิท้าย: เวลาเดินเฉพาะตอนเรายังสู้อยู่ (ตี กัน หรือสวน ใกล้ๆ เขา)   วิ่งหนีเฉยๆ เวลาหยุด โจรพุ่งตาม สนามก็แคบลงเรื่อยๆ   ยืนกันอย่างเดียวนับว่าสู้เต็มที่   ตอนโดนตีอยู่ไม่นับทั้งสองทาง
export const PUSH = 15 * 60, NEAR = 4.5, GRACE = 150, RUSH = 3.4; // ช่วงกดดันยาวเท่าไร / ใกล้แค่ไหน / ไม่สู้ได้นานเท่าไร / โจรพุ่งเร็วขึ้นเท่าไร
const FREE = ['idle', 'walk', 'run', 'jump', 'ledge', 'climb'], CALM = ['idle', 'walk', 'run'];
export function patience(end) {
  const me = { end, idle: 0, flee: false, held: 0 }; // end = เวลาจบที่เลื่อนออกไปแล้ว  flee = เวลากำลังหยุด  held = หยุดไปแล้วกี่ tick
  me.tick = (w, ev) => {
    const f = w.f[0], o = w.f[1]; if (w.phase !== 'fight') { me.flee = false; return []; } if (w.time <= end - PUSH) return []; const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 1;
    const fought = d < NEAR && (f.st === 'guard' || ev.some(e => e.type === 'swing' && e.id === 0)) || ev.some(e => e.type === 'hit' && e.id === 0 || (e.type === 'block' || e.type === 'parry') && (e.id === 0 || e.to === 0));
    if (fought || o.out || o.hp <= 0) me.idle = 0; else if (FREE.includes(f.st) && !['down', 'rise', 'air', 'fall', 'ledge', 'climb'].includes(o.st)) me.idle++; // เขาล้มอยู่ ถอยมาตั้งหลักได้
    if (me.flee = me.idle > GRACE) { me.end++; me.held++; if (CALM.includes(o.st) && !o.stop && d > 1.2 && eyes.rad(w, o.x, o.z) < w.R - .3) { o.x += dx / d * RUSH / 60; o.z += dz / d * RUSH / 60; } }
    return cap(w, me.end);
  };
  return me;
}
export const FLEE = ['หนีทำไม เวลาไม่เดินหรอกนะ', 'วิ่งวนอยู่นั่น ฉันหยุดเวลาไว้แล้ว', 'จะเอาของไหม กลับมาสู้กันก่อน'];
// จอมโจรแซว: ยกละไม่เกินหนึ่งประโยค พูดเฉพาะตอนที่ท่านั้นมีประโยชน์จริง ใช้เป็นแล้วไม่พูด และประโยคเดิมไม่เกินสองครั้งตลอดเกม
export function heckler(s, item, at, kits) {
  const say = spec(item, kits).say || [], list = [...(at ? [1, 0] : [0]).filter(i => say[i]).map(i => [...say[i], item + i]), [...LAST, '']], used = new Set(); let ok = 0, was = null, done = false;
  return (w, ev) => {
    for (const e of ev) if (e.type === 'swing' && e.id === 0) used.add(e.move); if (done || w.phase !== 'fight' || w.time < HEAD + 180) return '';
    const f = w.f[0], o = w.f[1], d = Math.hypot(o.x - f.x, o.z - f.z), hit = f.k !== undefined && !f.out && !o.out && list.find(([when, by, , key]) => !(by || []).some(m => used.has(m)) && (s.told[key] || 0) < 2 && (key || at) && when(f, o, d, w));
    if (hit !== was) { was = hit; ok = 0; } if (!hit || ++ok < (hit[1] ? 14 : 240)) return ''; done = true; if (hit[3]) s.told[hit[3]] = (s.told[hit[3]] || 0) + 1; return hit[2];
  };
}
// live.at: 0 = ยกซ้อม 1 = รอเลือกว่าจะเก็บหรือเสี่ยง   เซฟรุ่นก่อนที่ค้างยกสองอยู่จึงกลับมาที่หน้าเลือกพอดี
export const END = { won: 'won', lost: 'lost', skip: 'skipped' };
export const tried = (s, how) => { s.tally[END[how]]++; if (s.live) { s.live.at = 1; s.live.in = false; } };
export function close(s, how = 'skip') { const l = s.live; s.live = null; if (l && !l.at) s.tally[END[how]]++; return l; }
