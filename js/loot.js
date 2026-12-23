// ล่าของคนเดียว: คลัง เบาะแส และเส้นทาง ไม่มีภาพ ไม่มีเวลาจริงข้างใน (ส่งเวลาเข้ามาเอง) จึงทดสอบได้
export const START = ['glove', 'umb', 'amp', 'cam'], PER_WEEK = 2, KEEP = 8, HEARTS = 3;
export const LAWS = {
  ice:   { name: 'พื้นน้ำแข็ง', text: 'หยุดไม่อยู่ เลี้ยวไม่ทัน เผื่อระยะไถลด้วย', color: '#8fe3ff' },
  moon:  { name: 'แรงดึงดูดต่ำ', text: 'โดดสูง ลอยนาน โดนเตะแล้วปลิวไกลกว่าเดิม', color: '#c3b1ff' },
  wind:  { name: 'ลมกรรโชก', text: 'ลมเปลี่ยนทิศทุก 5 วินาที ตีตามลมจะส่งคนปลิวไกล', color: '#a8e08a' },
  rain:  { name: 'หินดาวตก', text: 'เห็นวงแดงให้รีบออก หรือล่อให้อีกฝ่ายยืนแทน', color: '#ff8f5a' },
  sumo:  { name: 'ตีไม่เจ็บ', text: 'พลังไม่ลด แต่ปลิวไกลมาก ต้องเตะให้ตกฉาก', color: '#ff9fc4' },
  glass: { name: 'ตัวแก้ว', text: 'ทุกคนบาง โดนทีเจ็บเกินสองเท่า ใครพลาดก่อนแพ้', color: '#d9fff2' },
};
export const CLASH = [['sumo', 'glass']];
export const rand = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const mix = (a, r) => a.map(x => [r(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
// สัปดาห์เริ่มวันจันทร์ตามเวลาเครื่อง
export const weekOf = (ms, offMin = 0) => Math.floor(((ms - offMin * 6e4) / 864e5 + 3) / 7);

export const fresh = (week, seed) => ({ v: 1, own: [...START], tick: KEEP, week, clues: {}, runs: 0, wins: 0, seed: seed % 2147483646 + 1, offers: null });
// ค่าที่เก็บไว้อาจเสียหรือมาจากรุ่นเก่า: เก็บส่วนที่ใช้ได้ ที่เหลือเริ่มใหม่
export function load(raw, all, week, seed) {
  const s = fresh(week, seed); let o; try { o = JSON.parse(raw); } catch { return s; } if (!o || typeof o !== 'object' || o.v !== 1) return s;
  const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  if (Array.isArray(o.own)) s.own = [...new Set([...START, ...o.own.filter(k => all.includes(k))])];
  for (const [k, m] of [['tick', KEEP], ['runs', 1e6], ['wins', 1e6]]) if (n(o[k], m)) s[k] = o[k]; if (n(o.week, 1e6)) s.week = o.week; if (n(o.seed, 2147483646) && o.seed) s.seed = o.seed;
  if (o.clues && typeof o.clues === 'object') for (const k of all) if (n(o.clues[k], 3)) s.clues[k] = o.clues[k];
  if (Array.isArray(o.offers) && o.offers.length === 3 && o.offers.every(q => q && all.includes(q.item) && Array.isArray(q.laws) && q.laws.length === 2 && q.laws.every(l => Object.hasOwn(LAWS, l)) && n(q.seed, 2147483646) && typeof q.fresh === 'boolean')) s.offers = o.offers;
  // ถอยนาฬิกาไม่ได้เบาะแสเพิ่ม และไม่โดนหัก
  if (week > s.week) { s.tick = Math.min(KEEP, s.tick + (week - s.week) * PER_WEEK); s.week = week; }
  return s;
}
const next = s => (s.seed = s.seed * 48271 % 2147483647);
// เบาะแส 3 ใบ: ของที่ยังไม่มีก่อน ที่เหลือเป็นโจรร่างโหด  ออกจากหน้านี้แล้วกลับมาใหม่ก็ยังเป็นสามใบเดิม
export function offers(s, all) {
  const want = s.tick > 0 ? all.filter(k => !s.own.includes(k)) : [];
  if (s.offers?.every(q => q.fresh ? want.includes(q.item) : s.own.includes(q.item)) && s.offers.filter(q => q.fresh).length === Math.min(3, want.length)) return s.offers;
  const r = rand(next(s)), laws = Object.keys(LAWS), items = [...mix(want, r).slice(0, 3).map(item => ({ item, fresh: true }))], old = mix(s.own, r); while (items.length < 3) items.push({ item: old.pop(), fresh: false });
  let first = mix(laws, r); s.offers = items.map((q, i) => { const a = first[i], b = mix(laws.filter(l => l !== a && !CLASH.some(c => c.includes(a) && c.includes(l))), r)[0]; return { ...q, laws: [a, b], seed: next(s) }; });
  return s.offers;
}
// โจรร่างโหดถือชิ้นที่เลือกเอง ไม่ใช้เบาะแส
export function tough(s, item) { const r = rand(next(s)), laws = Object.keys(LAWS); for (let i = 0; i < 3; i++) r(); const [a] = mix(laws, r), [b] = mix(laws.filter(l => l !== a && !CLASH.some(c => c.includes(a) && c.includes(l))), r); return { item, fresh: false, laws: [a, b], seed: next(s) }; }
// หนึ่งรอบ: สองห้อง แล้วดวลจอมโจรที่รวมกฎของทั้งสองห้อง
export function route(s, o, all) {
  const r = rand(o.seed || 1), pool = all.filter(k => k !== o.item), foes = mix(pool, r), lend = mix(pool, r), level = s.wins ? 'hard' : 'mid';
  const room = i => { const news = lend.filter(k => !s.own.includes(k)), had = lend.filter(k => s.own.includes(k)), pick = [...news.slice(i, i + 1), ...had.slice(i, i + 3)].slice(0, 3); return { laws: [o.laws[i]], foe: foes[i % foes.length], hp: 70, level: 'mid', lend: pick }; };
  return { offer: o, at: 0, hearts: HEARTS, last: '', rooms: [room(0), room(1), { laws: [...o.laws], foe: o.item, hp: 100, level, boss: true, lend: null }] };
}
export const clue = (s, item, max = 3) => (s.clues[item] = Math.min(max, (s.clues[item] || 0) + 1));
export function won(s, o) {
  s.runs++; s.wins++; s.offers = null; const got = o.fresh && !s.own.includes(o.item); if (got) { s.own.push(o.item); s.tick = Math.max(0, s.tick - 1); } return got;
}
export function lost(s) { s.runs++; s.offers = null; }

// จุดอ่อนของแต่ละชิ้น แพ้หนึ่งครั้งรู้เพิ่มหนึ่งข้อ  on = ท่าที่จะมีป้ายเตือนตอนจอมโจรง้าง
const WEAK = {
  glove: [{ text: 'หมัดฉีกมิติง้างนาน เห็นหมัดเรืองม่วงให้กดกันแล้วสกิล', on: ['gs'], cue: 'สวนเลย!' }, { text: 'ลูกวาร์ปวิ่งตรงเลียดพื้น วิ่งออกข้างทันที ยิ่งตอนเขาร่วงยิ่งห้ามโดน', on: ['gb'], cue: 'วิ่งออกข้าง!' }, { text: 'หมัดที่สามแปะตราแล้วเขาจะรัวต่อ ยกการ์ดค้างไว้แล้วกดสกิลรัวๆ สวนได้', on: ['g3'], cue: 'การ์ดค้างไว้!' }],
  umb: [{ text: 'ตอนร่มหมุนอย่าเพิ่งตี รอหุบแล้วค่อยเข้า', on: ['up'], cue: 'อย่าตี!' }, { text: 'เขากางร่มง้างจะเป่า กดกันแล้วสกิล รับลมไว้แล้วสวนกลับได้', on: ['us', 'uS'], cue: 'กัน+สกิล!' }, { text: 'พายุกลางสนามดูดทุกคนเข้าไป ให้วิ่งห่างจากเขาไว้จนกว่าพายุจะหมด', on: ['uu'], cue: 'วิ่งหนีไว้!' }],
  amp: [{ text: 'คลื่นเล็กยกการ์ดรับได้ ถ้าง้างนานเป็นคลื่นใหญ่ให้วิ่งออกข้าง', on: ['sh'], cue: 'วิ่งออกข้าง!' }, { text: 'ลำโพงที่ทิ้งไว้ตีทีเดียวก็ปลิวกลับบ้าน พื้นตรงนั้นเลิกเต้น', on: ['st'], cue: 'ตีลำโพงกลับ!' }, { text: 'ตีประชิดเบาที่สุด เข้าให้ถึงตัวแล้วเกาะไว้' }],
  cam: [{ text: 'แฟลชมีแค่ 3 ฟิล์ม หมดแล้วต้องหยุดกรอ เข้าตอนนั้น', on: ['cl'], cue: 'เข้าเลย!' }, { text: 'โดนตรึงเงาแล้วเดินออกห่างก่อน ค่อยกลับมาแตะเงาเพื่อล้าง' }, { text: 'ตัวที่ยืนนิ่งเกินไปคือป้ายหลอก อย่าตี', on: ['cd'], cue: 'ป้ายหลอก!' }],
};
export const weak = (item, kits = {}) => WEAK[item] || kits[item]?.weak || [];
