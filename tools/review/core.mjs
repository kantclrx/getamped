// แกนของเครื่องมือตรวจของ (ใช้ผ่าน tools/review.mjs) ไม่แก้ js/sim.js หรือ js/bot.js เลย กรองปุ่มและคัดลอกโลกจากข้างนอก
// คำที่ใช้: ราก (root) = ท่าที่ผู้เล่นตั้งใจกด   ลูก = ท่าที่ตามมาเองหรือกดต่อ (คอมโบ สวนติด ของที่ทิ้งไว้) นับรวมกับราก
import { createWorld, step, nextRound, matchOver, MOVES, ITEMS, NONE } from '../../js/sim.js';
import { SLOTS, isBase } from '../../js/moves.js'; import { think, newBrain, LEVELS } from '../../js/bot.js';
import { FAMILY, CAUGHT } from './scenes.mjs';
// ของที่ปล่อยออกไปซึ่งมาจากได้หลายท่า: ยกให้ท่าที่เพิ่งใช้ล่าสุดในกลุ่ม   กับท่าของชิ้นอื่นที่ปัดหรือรับมาได้
const MANY = Object.fromEntries(Object.entries(FAMILY).filter(([, v]) => Array.isArray(v))), kitOf = m => m.includes('_') ? m.split('_')[0] : '', isOf = (D, m, r) => D.root[m] === r || !!MANY[m]?.includes(r);

export const T = 240, LONG = 540; // มองผลต่อไปอีก 4 วินาทีหลังใช้ท่า (อัลติ 9 วินาที เพราะหลายชิ้นอยู่ในสนามนาน)
export const K = 20;        // แปลงพลังที่ต่างกันเป็นโอกาสชนะยก: 1/(1+e^(-ต่าง/K)) ค่านี้ได้จาก node tools/review.mjs --fit
const LV = ['hard', 'mid']; // สลับระดับบอตทีละตา ครึ่งต่อครึ่ง

export const clone = v => { if (v === null || typeof v !== 'object') return v; if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < a.length; i++) a[i] = clone(v[i]); return a; } const o = {}; for (const k in v) o[k] = clone(v[k]); return o; };
const cloneBrain = b => { const { log, ...r } = b; return { ...clone(r), log: log.slice() }; }; // แต่ละช่องใน log ไม่ถูกแก้ ใช้ร่วมกันได้
export const sigma = d => 1 / (1 + Math.exp(-d / K));
export const worth = (w, me) => { if (w.phase === 'over') return w.winner === me ? 1 : w.winner < 0 ? .5 : 0; return sigma(w.f[me].hp - w.f[1 - me].hp); };

/* ---------- ใครเป็นลูกของใคร ---------- */
export function ownSlots(item) { return SLOTS.map(s => s[0]).filter(s => ITEMS[item].slots[s] && !isBase(item, s)); }
export function discover(item, foes) {
  const theirs = new Set(), back = new Set(), slots = ownSlots(item), root = {}, own = slots.map(s => ITEMS[item].slots[s]), after = {}, seen = new Set(own); let R = null;
  for (const m of own) root[m] = m;
  const link = () => { for (let i = 0; i < 6; i++) for (const id in root) { const m = MOVES[id]; for (const c of [m.chain, m.parry?.to]) if (c && MOVES[c].sub && !root[c]) root[c] = root[id]; } };
  link();
  // ดูบอตเล่นจริงว่าท่าอื่นๆ เริ่มจากไหน
  for (const foe of foes) for (let s = 1; s <= 12; s++) {
    const g = game(item, foe, 7000 + s * 37); let last = '';
    while (g.next()) for (const e of g.w.events) {
      if (e.type === 'swing' && e.id === g.me) { const o = after[e.move] ||= {}, from = g.was.st === 'atk' && !g.was.hits ? (MOVES[g.was.move].hold && g.was.t >= 11 ? '' : g.was.move) : ''; o[from] = (o[from] || 0) + 1; last = e.move; seen.add(e.move); }
      if (e.type === 'swing' && e.id !== g.me) theirs.add(e.move);
      if (e.type === 'hit' && e.id === g.me && kitOf(e.move) && kitOf(e.move) !== item) { if (!CAUGHT.includes(e.move)) back.add(e.move); }
      else if (e.type === 'hit' && e.id === g.me && !seen.has(e.move) && MOVES[e.move]) { const o = after[e.move] ||= {}; o[last] = (o[last] || 0) + 1; if (theirs.has(e.move)) back.add(e.move); }
    }
  }
  for (const id in FAMILY) { const p = [FAMILY[id]].flat()[0]; if (root[p] || after[p]) root[id] ??= p; }
  for (const id in after) { link(); if (root[id] || back.has(id) || ['dash', 'kick', 'bq', 'bq2'].includes(id)) continue; const m = MOVES[id]; if (!m.sub) { root[id] = id; continue; }
    const twin = Object.keys(root).find(r => root[r] === r && MOVES[r].name === m.name); if (twin) { root[id] = twin; continue; }
    const [from] = Object.entries(after[id]).sort((a, b) => b[1] - a[1])[0]; root[id] = from && from !== id ? root[from] || from : id; }
  link(); for (const id in root) while (root[root[id]] && root[root[id]] !== root[id]) root[id] = root[root[id]];
  R = [...new Set(Object.values(root))].filter(r => MOVES[r] && !['dash', 'kick', 'bq'].includes(r));
  const at = r => { const i = own.indexOf(r); return i < 0 ? 99 : i; }, first = own.map(m => SLOTS.findIndex(s => ITEMS[item].slots[s[0]] === m));
  R.sort((a, b) => (at(a) < 99 ? first[at(a)] : 50) - (at(b) < 99 ? first[at(b)] : 50) || (a < b ? -1 : 1));
  // ของที่อีกฝ่ายยิงมาแล้วเราปัดกลับไปโดนเขา นับเป็นผลงานของท่าสวน
  for (const id of back) if (!root[id] && slots.includes('gatk')) root[id] = root[ITEMS[item].slots.gatk];
  return { roots: R, root, slotOf: Object.fromEntries(R.map(r => [r, slots.find(s => ITEMS[item].slots[s] === r) || ''])) };
}

export const MUTE = { id: '' }; // ใช้ในการตรวจตัวเอง: ท่าที่บอตกดไม่เป็นเลย
/* ---------- หนึ่งแมตช์ เดินทีละ tick ห้ามท่าได้ ---------- */
export function game(item, foe, seed, { fam = null, ban = null, tap = false, probe = null } = {}) {
  const me = seed & 1, items = me ? [foe, item] : [item, foe], lv = LV[(seed >> 1) & 1];
  const g = { w: createWorld({ items, seed: seed * 991 }), B: [newBrain(), newBrain()], me, lv, items, was: null, ticks: 0, vetoes: 0 };
  let noHold = false; const isBan = m => (ban && (fam[m] ?? m) === ban) || (MUTE.id && m === MUTE.id);
  const inputs = () => [think(g.w, 0, g.B[0], lv), think(g.w, 1, g.B[1], lv)];
  g.next = () => {
    if (g.w.phase === 'over' && g.w.pt > 30) { if (matchOver(g.w)) return false; nextRound(g.w, items); }
    if (++g.ticks > 40000) return false;
    const q = inputs(), f = g.w.f[me], p = q[me];
    if (noHold) { if (f.st === 'atk' && MOVES[f.move].hold && f.t <= 13) p.skillHeld = false; else if (f.st !== 'atk' || f.t > 13) noHold = false; }
    g.was = { st: f.st, move: f.move, t: f.t, hits: f.hits.length };
    const pressed = !f.out && !f.stop && (p.atk || p.skill || p.ult || f.buf.atk > 1 || f.buf.skill > 1 || f.buf.ult > 1 || (f.st === 'atk' && ((p.guard && f.t < 7) || (MOVES[f.move].hold && f.t === 11)))); g.was.pressed = pressed;
    const press = (ban || probe || MUTE.id) && pressed, old = press ? clone(g.w) : null, bs = press ? g.B.map(cloneBrain) : null;
    step(g.w, q);
    if (press) {
      const e = started(g.w, me); if (e) {
        const r = intent(g, e, lv, me); // ท่านี้จะกลายเป็นท่ากดค้างไหม (มองล่วงหน้า ผลแน่นอนเพราะเกมไม่มีดวงนอก seed)
        if (isBan(r)) { g.vetoes++; if (tap && r !== e) noHold = true; else { const again = clone(old); g.w = deny(old, q, me); const e2 = started(g.w, me); if (e2 && isBan(e2)) g.w = deny(again, q, me, true); } }
        else if (probe) probe({ g, r: fam?.[r] ?? r, move: e, old, bs, q });
      }
    }
    return true;
  };
  return g;
}
// ท่าที่เพิ่งเริ่ม รวมการสลับกับลูกวาร์ปกลางอากาศซึ่งไม่มีท่า
export const started = (w, me) => { for (const e of w.events) { if (e.type === 'swing' && e.id === me) return e.move; if (e.type === 'ballswap' && e.id === me && w.f[me].move !== 'gx') return 'gx'; } return ''; };
export function deny(old, q, me, hard) { const f = old.f[me], p = { ...q[me], atk: false, skill: false, ult: false, skillHeld: false }; if (hard) p.guard = false; f.buf.atk = f.buf.skill = f.buf.ult = 0; step(old, me ? [q[0], p] : [p, q[1]]); return old; }
function intent(g, move, lv, me) {
  if (!MOVES[move].hold) return move; const w = clone(g.w), B = g.B.map(cloneBrain); let held = false;
  for (let i = 0; i < 40; i++) { const f = w.f[me]; if (f.st !== 'atk' || f.move !== move || f.t > 12) break; const q = [think(w, 0, B[0], lv), think(w, 1, B[1], lv)]; held = q[me].skillHeld; step(w, q); const e = started(w, me); if (e && e !== move) return e; }
  return held && w.f[me].move === move && w.f[me].st !== 'atk' ? MOVES[move].hold : move; // โดนตีก่อนครบเวลา: ดูว่าตั้งใจกดค้างไหม
}
const span = r => MOVES[r]?.ult ? LONG : T;
export function rollout(w, B, lv, me, n = T, drive = null) {
  for (let i = 0; i < n && w.phase === 'fight'; i++) { const q = [think(w, 0, B[0], lv), think(w, 1, B[1], lv)]; if (drive) drive(w, q); step(w, q); drive?.after?.(w); }
  return worth(w, me);
}

/* ---------- 1) เล่นปกติเทียบกับห้ามใช้ทีละท่า (เมล็ดเดียวกัน) ---------- */
export function ablate({ item, foe, seeds, D, holds }) {
  const st = Object.fromEntries(D.roots.map(r => [r, { use: 0, hit: 0, dmg: 0, ko: 0, ring: 0, self: 0, pun: 0 }])), out = { st, rounds: 0, wins: 0, score: [], dmg: 0, outs: 0, d: {}, dTap: {} };
  for (const r of D.roots) { out.d[r] = []; if (holds.includes(r)) out.dTap[r] = []; }
  const play = (seed, o) => { const g = game(item, foe, seed, o); while (g.next()); const [a, b] = [g.w.wins[g.me], g.w.wins[1 - g.me]]; return { s: a + b ? a / (a + b) : .5, a, n: g.w.round }; };
  for (const seed of seeds) {
    const g = game(item, foe, seed), { me } = g, used = new Set(); for (const k in uses) delete uses[k]; let alias = {}, cur = null, lastHit = null, lastMine = null, gotHit = -999, lastHitRoot = '';
    const close = () => { cur = null; };
    while (g.next()) {
      const w = g.w, now = g.ticks, f = w.f[me];
      for (const e of w.events) {
        if (e.type === 'hit' || e.type === 'parry') {
          if (e.type === 'hit' && e.id === me && e.to !== me) { let r = D.root[e.move]; r = alias[r] || r; const from = MANY[e.move]?.filter(x => uses[x]).sort((a, b) => uses[b].at - uses[a].at)[0]; if (from) r = from; if (st[r]) { st[r].dmg += e.dmg; out.dmg += e.dmg; const u = lastMine?.r === r ? lastMine : uses[r]; if (u && !u.hit) { u.hit = 1; st[r].hit++; } if (e.ko) { st[r].ko++; out.outs++; } } else { out.dmg += e.dmg; if (e.ko) out.outs++; } lastHit = now; lastHitRoot = r; }
          if ((e.type === 'hit' && e.to === me) || (e.type === 'parry' && e.id === me)) { gotHit = now; if (cur && !cur.pun) { cur.pun = 1; st[cur.r].pun++; } }
        }
        if (e.type === 'out' && e.how === 'fall') {
          if (e.id !== me) { out.outs++; if (lastHit && now - lastHit < 300 && st[lastHitRoot]) st[lastHitRoot].ring++; }
          else if (now - gotHit > 240 && lastMine && now - lastMine.at < 200) st[lastMine.r].self++;
        }
        if (e.type === 'round') { close(); lastHit = null; }
      }
      const m = started(w, me); if (m) {
        let r = D.root[m]; // ท่าที่ออกเองโดยไม่ได้กด (เช่นปล่อยปุ่มแล้วฟ้าผ่า) เป็นผลงานของท่าก่อนหน้า
        if (!g.was.pressed && g.was.st === 'atk' && lastMine && r !== lastMine.r && !(MOVES[g.was.move].hold && g.was.t <= 12)) { alias[r] = lastMine.r; r = lastMine.r; } else delete alias[r];
        // กดค้างหรือเปลี่ยนใจ: ย้ายการนับไปท่าใหม่
        if (g.was.st === 'atk' && g.was.t <= 12 && !g.was.hits && lastMine && r !== lastMine.r) { st[lastMine.r].use--; if (lastMine.pun) st[lastMine.r].pun--; }
        if (st[r] && !(g.was.st === 'atk' && lastMine?.r === r && (MOVES[m].sub || alias[D.root[m]]))) { st[r].use++; cur = lastMine = uses[r] = { r, at: now, hit: 0, pun: 0, end: 0 }; } else if (!st[r]) { lastMine = null; close(); }
        if (r) { used.add(r); }
      }
      if (cur) { if (f.st !== 'atk') cur.end ||= now; if (cur.end && now - cur.end > 15) close(); }
    }
    const [a, b] = [g.w.wins[me], g.w.wins[1 - me]], s = a + b ? a / (a + b) : .5; out.rounds += a + b; out.wins += a; out.score.push(s);
    for (const r of D.roots) {
      // ตาที่ไม่ได้ใช้ท่านี้เลย ห้ามหรือไม่ห้ามก็เหมือนกันทุก tick
      const may = used.has(r); out.d[r].push(may ? s - play(seed, { fam: D.root, ban: r }).s : 0);
      if (out.dTap[r]) out.dTap[r].push(may ? s - play(seed, { fam: D.root, ban: r, tap: true }).s : 0);
    }
  }
  return out;
}
const uses = {};

/* ---------- 2) คุณค่าต่อการใช้หนึ่งครั้ง และทางแก้ ---------- */
// แยกโลกเป็นสองใบตอนที่บอตเลือกใช้ท่านั้นเอง ใบหนึ่งใช้ อีกใบไม่ใช้ แล้วดูอีก 4 วินาที
const ANSWERS = { guard: 'กัน', jump: 'โดด', side: 'วิ่งออกข้าง', away: 'วิ่งหนี', in: 'วิ่งเข้าหา', gatk: 'กัน+ตี', gskill: 'กัน+สกิล', atk: 'ตีสวน' };
export { ANSWERS };
const REACT = 17; // คนเห็นแล้วกดทันราว 290 ms
function answer(kind, w, me, i) {
  const f = w.f[1 - me], o = w.f[me], q = { ...NONE }, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, r = Math.hypot(f.x, f.z), go = (x, z) => { if (r > w.R - 1.4 && x * f.x + z * f.z > 0) { x -= f.x / r; z -= f.z / r; } const l = Math.hypot(x, z) || 1; Object.assign(q, { x: x / l, z: z / l, run: true }); };
  if (kind === 'guard') q.guard = true; else if (kind === 'jump') q.jump = i === 0; else if (kind === 'side') { const s = (-dz * f.x + dx * f.z) > 0 ? -1 : 1; go(-dz / d * s, dx / d * s); } else if (kind === 'away') go(-dx, -dz); else if (kind === 'in') go(dx, dz);
  else if (kind === 'gatk' || kind === 'gskill') { q.guard = i < 2; q[kind === 'gatk' ? 'atk' : 'skill'] = i === 0; } else if (kind === 'atk') q.atk = true;
  return q;
}
export function perUse({ item, foe, seeds, D, want }) {
  const val = Object.fromEntries(D.roots.map(r => [r, []])), ans = Object.fromEntries(D.roots.map(r => [r, { n: 0, ok: {} }]));
  for (const seed of seeds) {
    if (D.roots.every(r => val[r].length >= want)) break; let next = 0;
    const g = game(item, foe, seed, { fam: D.root, probe({ g, r, old, bs, q }) {
      if (!val[r] || val[r].length >= want || g.ticks < next || g.w.phase !== 'fight') return; next = g.ticks + 30; const me = g.me;
      // ทางแก้: เฉพาะตอนที่อีกฝ่ายยังขยับได้ และถ้ายืนเฉยจะโดน
      const v = g.w.f[1 - me], A = ans[r]; if (A.n < want / 2 && ['idle', 'walk', 'run', 'guard'].includes(v.st) && MOVES[r].id && !MOVES[r].parry) {
        // ก่อนเห็นท่า เขาเดินต่อแบบเดิม แล้วกดทันที หรือรอจังหวะอีก 6 หรือ 12 tick   ท่าที่ออกเร็วกว่าที่คนเห็นทัน = ต้องเดาล่วงหน้า
        const p = q[1 - me], still = { ...NONE, x: p.x, z: p.z, run: p.run }, run = (kind, late) => { const w = clone(g.w), B = g.B.map(cloneBrain); for (let i = 0; i < (MOVES[r].len || 60) + 45 && w.phase === 'fight'; i++) { const a = think(w, me, B[me], g.lv), b = kind && i >= late ? answer(kind, w, me, i - late) : still; for (const e of step(w, me ? [b, a] : [a, b])) if (e.type === 'hit' && e.id === me && e.to !== me && isOf(D, e.move, r)) return true; } return false; };
        if (run('', 0)) { A.n++; A.late = REACT * (MOVES[r].from >= REACT); for (const k in ANSWERS) for (const wait of [0, 6, 12]) if (!run(k, A.late + wait)) A.ok[k + wait] = (A.ok[k + wait] || 0) + 1; }
      }
      const n = span(r), a = rollout(clone(g.w), g.B.map(cloneBrain), g.lv, me, n), b = rollout(deny(old, q, me), bs, g.lv, me, n); val[r].push(a - b);
    } }); while (g.next());
  }
  return { val, ans };
}

/* ---------- 3) บังคับลองทุกท่าในทุกสถานการณ์ ---------- */
export const SITS = { near: 'ยืนใกล้กัน', mid: 'ห่างหนึ่งช่วงพุ่ง', far: 'อยู่ไกล', guard: 'เขากันอยู่', light: 'เขากำลังตีเบา', heavy: 'เขากำลังง้างท่าหนัก', open: 'เขาพลาดหรือเซ', down: 'เขาล้มหรือลอย', edge: 'เขายืนริมขอบ', rim: 'เราอยู่ริมขอบ' };
// ใช้ภาพที่เห็นช้า 17 tick เหมือนคน ไม่ใช่สถานะจริง ณ ตอนนั้น
function situation(w, me, b) {
  const s = b.log[Math.max(0, b.log.length - 1 - REACT)], f = w.f[me], o = w.f[1 - me], d = Math.hypot(o.x - f.x, o.z - f.z), m = MOVES[s.move];
  if (['down', 'rise', 'air', 'ledge', 'climb', 'fall'].includes(s.st)) return 'down';
  if (s.st === 'atk') { const end = m.to || m.parry?.win || m.from || 0; if (m.kind === 'skill' && m.from >= 17 && s.t < m.from) return 'heavy'; if (s.t > end + 2) return 'open'; if (d < 3.6) return m.parry ? 'near' : m.from >= 17 ? 'heavy' : 'light'; }
  if (['stun', 'lower', 'hurt'].includes(s.st)) return 'open'; if (s.st === 'guard' && d < 3) return 'guard';
  if (Math.hypot(f.x, f.z) > w.R - 1.6) return 'rim'; if (d < 3.6 && Math.hypot(o.x, o.z) > w.R - 1.8) return 'edge';
  return d < 1.9 ? 'near' : d < 3.8 ? 'mid' : 'far';
}
export function options(item) { const o = []; for (const s of ownSlots(item)) if (['dash', 'rskill', 'jatk', 'jskill'].includes(s)) o.push([s, 1], [s, -1]); else o.push([s, 1]); return o; }
// กดช่องนั้นให้ออกจริง แล้วคืนการบังคับให้บอตเล่นต่อ
export function driver(me, slot, dir, D) {
  let on = true, i = 0, got = '', wait = -1; const run = slot === 'dash' || slot === 'rskill', air = slot === 'jatk' || slot === 'jskill', par = slot === 'gatk' || slot === 'gskill';
  const drive = (w, q) => {
    if (!on) return; const f = w.f[me], o = w.f[1 - me], p = q[me]; if (++i > 60) { on = false; return; }
    if (got) { if (f.st === 'atk' && f.t <= 13 && (slot === 'hold' || slot === 'skill') && MOVES[f.move].hold) p.skillHeld = slot === 'hold'; else on = false; return; }
    const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, free = ['idle', 'walk', 'run', 'guard'].includes(f.st); Object.assign(p, NONE);
    if (run) { let x = dx / d * dir, z = dz / d * dir; const r = Math.hypot(f.x, f.z); if (dir < 0 && r > w.R - 2.5) { x -= f.x / r * 1.2; z -= f.z / r * 1.2; const l = Math.hypot(x, z) || 1; x /= l; z /= l; } Object.assign(p, { x, z, run: true }); if (f.st === 'run' && f.t > 1) p[slot === 'dash' ? 'atk' : 'skill'] = true; }
    else if (air) { p.x = dx / d * dir * .8; p.z = dz / d * dir * .8; if (free) p.jump = true; else if (f.st === 'jump' && f.t >= 7) p[slot === 'jatk' ? 'atk' : 'skill'] = true; }
    else if (par) { if (wait < 0) { const m = o.st === 'atk' ? MOVES[o.move] : null; wait = m && m.from > 10 && o.t < m.from ? Math.max(0, m.from - 8 - o.t) : 0; } if (wait-- <= 0) { p.guard = true; p[slot === 'gatk' ? 'atk' : 'skill'] = true; } }
    else if (slot === 'ult') { f.ult = 100; p.ult = true; } else { p[slot === 'atk' ? 'atk' : 'skill'] = true; p.skillHeld = slot === 'hold'; if (f.st === 'run' || f.ran) { p.atk = p.skill = false; f.ran = 0; } }
  };
  drive.after = w => { if (!on) return; const m = started(w, me); if (m) got = D.root[m] || m; else if (!got && ['hurt', 'stun', 'air', 'fall'].includes(w.f[me].st)) on = false; };
  drive.got = () => got; return drive;
}
export function moments({ item, foe, seeds, D, want }) {
  const opts = options(item), rows = [], n = {}; // แต่ละแถว [สถานการณ์, {ราก: ค่าที่ต่างจากปล่อยบอตเล่นเอง}]
  for (const seed of seeds) {
    if (Object.keys(SITS).every(s => (n[s] || 0) >= want)) break;
    const g = game(item, foe, seed), { me } = g; let next = 20;
    while (g.next()) {
      const w = g.w, f = w.f[me]; if (w.phase !== 'fight' || g.ticks < next || !['idle', 'walk', 'run'].includes(f.st) || w.f[1 - me].out || g.B[me].log.length < 20) continue;
      const s = situation(w, me, g.B[me]); if ((n[s] || 0) >= want) continue; n[s] = (n[s] || 0) + 1; next = g.ticks + 25;
      const base = n => rollout(clone(w), g.B.map(cloneBrain), g.lv, me, n), short = base(T), row = {};
      for (const [slot, dir] of opts) { const d = driver(me, slot, dir, D), v = rollout(clone(w), g.B.map(cloneBrain), g.lv, me, slot === 'ult' ? LONG : T, d) - (slot === 'ult' ? base(LONG) : short), r = d.got(); if (r) { const k = r + (dir < 0 ? '-' : ''); row[k] ??= v; } }
      rows.push([s, row]);
    }
  }
  return rows;
}

/* ---------- 4) กดท่าเดียวซ้ำทั้งตา วิ่งเข้าหาเองได้ ---------- */
export function spam({ item, foe, seeds, D, slot, lv }) {
  let win = 0; for (const seed of seeds) {
    const me = seed & 1, items = me ? [foe, item] : [item, foe], w = createWorld({ items, seed: seed * 77 }), b = newBrain(); let d = null;
    for (let t = 0; t < 30000; t++) {
      if (w.phase === 'over' && w.pt > 30) { if (matchOver(w)) break; nextRound(w, items); d = null; }
      const q = [NONE, NONE].map(x => ({ ...x })), f = w.f[me]; q[1 - me] = think(w, 1 - me, b, lv);
      if (w.phase === 'fight') { if (['idle', 'walk', 'run'].includes(f.st)) d = driver(me, slot, 1, D); d?.(w, q); if (slot === 'hold') q[me].skillHeld = f.st !== 'atk' || f.t < 60; if (slot === 'atk') q[me].atk = true; }
      step(w, q); d?.after(w);
    }
    if (w.wins[me] > w.wins[1 - me]) win++;
  }
  return { n: seeds.length, win };
}
export { MOVES, ITEMS, SLOTS };
