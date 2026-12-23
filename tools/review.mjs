// ผู้ตรวจของ: ท่าไหนคุ้ม ท่าไหนไม่มีประโยชน์ วัดด้วยบอต
//   node tools/review.mjs kite          ตรวจหนึ่งชิ้น (ราวหนึ่งถึงสองนาที)
//   node tools/review.mjs all --n 3     ทุกชิ้น ตัวอย่าง 3 เท่า ความคลาดเคลื่อนลดลง
//   node tools/review.mjs kite --scenes ลองเฉพาะฉากใน tools/review/scenes.mjs ใหม่ แล้วตัดสินใหม่จากตัวเลขที่เก็บไว้
//   node tools/review.mjs kite --md     พิมพ์ตารางสั้นสำหรับ docs/review.md จากตัวเลขที่เก็บไว้
//   node tools/review.mjs kite --hints  ลองทำตามคำใบ้จุดอ่อนทุกข้อ เทียบกับยืนเฉยและยกการ์ด (ฉากอยู่ใน tools/review/hints.mjs)
//   ... --hints --hunt                  แบบเดียวกันในห้องจอมโจรของโหมดล่า (กฎสองข้อ พลังจริง นับถึงตอนเขาสลับของ)
//   ... --hints --slow 8                แบบเดียวกัน แต่คนกดช้าลงอีก 8 tick รวมเป็นราว 0.43 วินาที (มือถือ)
//   node tools/review.mjs --selftest    ตรวจตัวเครื่องมือเอง: ใส่ท่าปลอมที่รู้คำตอบ แล้วดูว่าจับได้ไหม
//   node tools/review.mjs --fit         หาค่า K ใหม่ (เมื่อพลังหรือความยาวยกเปลี่ยนมาก)
// บอกได้: ท่านี้ช่วยให้ชนะไหม   บอกไม่ได้: ท่านี้สนุกไหม
import { fork } from 'node:child_process'; import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
import * as C from './review/core.mjs'; import { DUMMIES, runScenes } from './review/scenes.mjs'; import { HINTS, KNOWN, hintsOf, runHints } from './review/hints.mjs';
const { MOVES, ITEMS, SITS, ANSWERS } = C, Z = 2.6; // เส้นตัดสิน: ห่างศูนย์เกิน 2.6 เท่าของความคลาดเคลื่อน (หลอกตาราว 1 ใน 100 ต่อการเทียบหนึ่งครั้ง)

/* ---------- ลูกมือ ---------- */
const JOB = {
  ablate: C.ablate, perUse: C.perUse, moments: C.moments, spam: C.spam, scenes: runScenes, hints: runHints,
};

let HUNT = 0, SLOW = 0; // --slow 8 = คนกดช้าลงอีก 8 tick (บนมือถือ)
let JOBS = 2; // จำนวนลูกมือ ลดได้ด้วย --jobs 1 ตอนเครื่องมีคนอื่นใช้
async function pool(jobs, size = JOBS) {
  const out = new Array(jobs.length); let next = 0, done = 0;
  await new Promise((ok, bad) => { if (!jobs.length) ok(); for (let i = 0; i < Math.min(size, jobs.length); i++) {
    const p = fork(fileURLToPath(import.meta.url), ['--worker']), give = () => { if (next < jobs.length) { p.send({ id: next, ...jobs[next] }); next++; } else p.disconnect(); };
    p.on('message', m => { out[m.id] = m.out; done++; if (process.stderr.isTTY) process.stderr.write(`\r${done}/${jobs.length} `); give(); if (done === jobs.length) ok(); }); p.on('exit', c => { if (c) bad(new Error('ลูกมือหยุดกลางทาง')); }); give(); } });
  return out;
}

/* ---------- สถิติ ---------- */
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const est = a => { const m = mean(a), n = a.length, v = n > 1 ? a.reduce((x, y) => x + (y - m) ** 2, 0) / (n - 1) : 1; return { m: m * 100, se: Math.max(Math.sqrt(v / Math.max(1, n)) * 100, 0), n }; }; // หน่วย: แต้มเปอร์เซ็นต์
const sure = e => e.n >= 20 && e.se > 0 && Math.abs(e.m) > Z * e.se ? Math.sign(e.m) : 0, hi = e => e.m + Z * e.se, lo = e => e.m - Z * e.se;
const pm = e => `${e.m >= 0 ? '+' : ''}${e.m.toFixed(1)}±${(Z * e.se).toFixed(1)}`;
const range = (a, n) => Array.from({ length: n }, (_, i) => a + i);

async function review(item, { n = 1, dummy = '', foes = Object.keys(ITEMS).filter(x => x !== item) } = {}) {
  const D = C.discover(item, foes), holds = D.roots.filter(r => D.roots.some(q => MOVES[q].hold === r)), M = Math.max(4, Math.round(240 * n / foes.length / 4) * 4), base = { item, D, dummy }, jobs = [];
  for (const foe of foes) {
    for (let s = 0; s < M; s += 16) jobs.push({ kind: 'ablate', ...base, foe, holds, seeds: range(1 + s, Math.min(16, M - s)) });
    for (let c = 0; c < Math.ceil(n); c++) { jobs.push({ kind: 'perUse', ...base, foe, seeds: range(5001 + c * 400, 60), want: Math.ceil(200 * n / foes.length / Math.ceil(n)) }); jobs.push({ kind: 'moments', ...base, foe, seeds: range(9001 + c * 400, 40), want: Math.ceil(240 * n / foes.length / Math.ceil(n)) }); }
    for (const slot of C.ownSlots(item)) if (slot !== 'ult') for (const lv of ['mid', 'hard']) jobs.push({ kind: 'spam', ...base, foe, slot, lv, seeds: range(1, Math.ceil(48 * Math.min(n, 3) / foes.length)) });
  }
  jobs.push({ kind: 'scenes', ...base, seeds: 120 });
  const order = { moments: 0, ablate: 1, perUse: 2, scenes: 3, spam: 4 }; jobs.sort((a, b) => order[a.kind] - order[b.kind]);
  const res = await pool(jobs), of = k => jobs.map((j, i) => [j, res[i]]).filter(([j]) => j.kind === k);
  const A = of('ablate'), rounds = A.reduce((s, [, r]) => s + r.rounds, 0), dmg = A.reduce((s, [, r]) => s + r.dmg, 0), outs = A.reduce((s, [, r]) => s + r.outs, 0);
  // บังคับลอง: ครึ่งแรกใช้เลือกสถานการณ์ที่เหมาะ ครึ่งหลังใช้วัดจริง จะได้ไม่เลือกเฉพาะที่บังเอิญดี
  const rows = of('moments').flatMap(([, r]) => r).map((x, i) => [...x, i % 2]), opts = [...new Set(rows.flatMap(r => Object.keys(r[1])))], rootOf = k => k.replace(/-$/, '');
  const pick = (sit, k, half) => rows.filter(r => r[0] === sit && r[1][k] !== undefined && (half < 0 || r[2] === half)).map(r => r[1][k]);
  const table = D.roots.map(r => {
    const sum = k => A.reduce((s, [, x]) => s + x.st[r][k], 0), use = sum('use'), dn = est(A.flatMap(([, x]) => x.d[r])), dt = holds.includes(r) ? est(A.flatMap(([, x]) => x.dTap[r])) : null;
    const ban = dt && dt.m < dn.m ? { ...dt, tap: 1 } : dn; // ท่ากดค้าง: ลองทั้ง "ไม่กดเลย" และ "กดแตะแทน" แล้วใช้แบบที่ผู้เล่นเสียน้อยกว่า
    const per = est(of('perUse').flatMap(([, x]) => x.val[r]));
    // เลือกจังหวะจากครึ่งหนึ่ง วัดจากอีกครึ่ง แล้วสลับครึ่ง: ตัวเลขที่ได้จึงไม่ลำเอียงไปทางที่บังเอิญดี
    const choose = h => { let c = null; for (const s in SITS) for (const k of opts) if (rootOf(k) === r) { const e = est(pick(s, k, h)); if (e.n >= 12 && (!c || e.m - e.se > c.score)) c = { sit: s, k, score: e.m - e.se }; } return c; };
    const rivals = (c, h) => { let v = null; for (const k of opts) { const q = rootOf(k); if (q === r || !D.roots.includes(q) || D.slotOf[q] === 'ult' || D.slotOf[r] === 'ult') continue; const a = est(gap(c, k, h)); if (a.n >= 12 && (!v || a.m > v.score)) v = { k, r: q, score: a.m }; } return v; };
    const gap = (c, k, h) => rows.filter(x => x[0] === c.sit && (h < 0 || x[2] === h) && x[1][k] !== undefined && x[1][c.k] !== undefined).map(x => x[1][k] - x[1][c.k]);
    const both = (x, y) => ({ m: (x.m + y.m) / 2, se: Math.hypot(x.se, y.se) / 2, n: x.n + y.n }), c0 = choose(0), c1 = choose(1), best = choose(-1); let rival = null;
    if (best) { best.e = c0 && c1 ? both(est(pick(c0.sit, c0.k, 1)), est(pick(c1.sit, c1.k, 0))) : { ...est(pick(best.sit, best.k, -1)), n: 0 };
      const v = rivals(best, -1), v0 = rivals(best, 0), v1 = rivals(best, 1); if (v && v0 && v1) best.rival = rival = { r: v.r, e: both(est(gap(best, v0.k, 1)), est(gap(best, v1.k, 0))) };
      best.sits = Object.fromEntries(Object.keys(SITS).map(s => [s, est(pick(s, best.k, -1))])); }
    const ans = of('perUse').map(([j, x]) => [j.foe, x.ans[r]]).reduce((o, [f, a]) => { const t = o[f] ||= { n: 0, ok: {} }; t.n += a.n; for (const k in a.ok) t.ok[k] = (t.ok[k] || 0) + a.ok[k]; if (a.late !== undefined) t.late = a.late; return o; }, {}), worst = Object.entries(ans).filter(([, a]) => a.n >= 5).map(([f, a]) => { const [k, v] = Object.entries(a.ok).sort((x, y) => y[1] - x[1])[0] || ['', 0]; return { foe: f, k, p: v / a.n * 100, n: a.n, late: a.late }; }).sort((a, b) => a.p - b.p)[0] || null;
    const slot = D.slotOf[r], mash = lv => { const S = of('spam').filter(([j]) => j.slot === slot && j.lv === lv), n = S.reduce((s, [, x]) => s + x.n, 0), w = S.reduce((s, [, x]) => s + x.win, 0) / n; return { m: w * 100, se: Math.sqrt(Math.max(.02, w * (1 - w)) / n) * 100, n }; }, spam = slot && slot !== 'ult' ? { mid: mash('mid'), hard: mash('hard') } : null;
    const foesD = Object.fromEntries(foes.map(f => [f, est(A.filter(([j]) => j.foe === f).flatMap(([, x]) => x.d[r]))]));
    const t = { r, name: MOVES[r].name, slot, use: use / rounds, uses: use, hit: use ? sum('hit') / use * 100 : 0, dmg: dmg ? sum('dmg') / dmg * 100 : 0, ko: outs ? sum('ko') / outs * 100 : 0, ring: outs ? sum('ring') / outs * 100 : 0, self: sum('self') / rounds * 100, pun: use ? sum('pun') / use * 100 : 0, ban, per, best, worst, ans, spam, foes: foesD };
    t.scene = of('scenes')[0][1].filter(x => x.move === r); return { ...t, ...judge(t) };
  });
  const score = A.flatMap(([, x]) => x.score); return { item, name: ITEMS[item].name, n, rounds, matches: score.length, win: { ...est(score) }, table, D, secs: 0 };
}

// คำตัดสิน อ่านตามลำดับ ข้อแรกที่เข้าคือคำตอบ
export function judge(t) {
  const good = sure(t.ban) > 0 || sure(t.per) > 0, sit = t.best && sure(t.best.e) > 0, sc = t.scene.some(s => s.ok), why = [];
  const mash = t.spam && lo(t.spam.mid) > 25 && lo(t.spam.hard) > 25, noAnswer = t.worst && t.worst.p + Z * Math.sqrt(Math.max(.02, t.worst.p / 100 * (1 - t.worst.p / 100)) / t.worst.n) * 100 < 40 && t.hit > 50 && good, rival = t.best?.rival && sure(t.best.rival.e) > 0;
  if (t.spam && lo(t.spam.mid) > 25 && !mash) why.push(`กดรัวชนะบอตปกติ ${t.spam.mid.m.toFixed(0)}% แต่บอตเก่งแก้ได้`); if (sure(t.ban) < 0) why.push('ห้ามใช้แล้วชนะมากขึ้น'); if (rival) why.push(`ในจังหวะที่ดีที่สุดของมัน ${MOVES[t.best.rival.r].name} ดีกว่า`);
  if (mash) return { verdict: 'แรงไปหรือกดซ้ำได้', why: [`กดซ้ำอย่างเดียวชนะ ${t.spam.mid.m.toFixed(0)}% (บอตเก่ง ${t.spam.hard.m.toFixed(0)}%)`, ...why] };
  if (noAnswer) return { verdict: 'แรงไปหรือกดซ้ำได้', why: [`${ITEMS[t.worst.foe].name}แทบไม่มีทางแก้`, ...why] };
  if (good && sure(t.ban) >= 0) return { verdict: 'มีประโยชน์', why };
  if (t.scene.length === 0 && !sit) why.push('ยังไม่มีฉากทดสอบ');
  if (sit || sc) return { verdict: 'ใช้ได้บางจังหวะ', why: [t.use < .1 ? 'บอตแทบไม่ใช้' : 'บอตใช้แล้วไม่เห็นผล', ...why] };
  // น่าสงสัย = มีหลักฐานว่าถ่วง หรือแม่นพอจะบอกว่าไม่ช่วยและท่าอื่นของชิ้นเดียวกันทำแทนได้ดีกว่า   แค่ "เสมอตัว" ยังไม่พอ
  const flat = t.best && hi(t.ban) < 4 && hi(t.best.e) < 4;
  const drag = sure(t.per) < 0 && t.scene.length > 0; if (drag) why.push('ใช้แต่ละครั้งแล้วเสียเปรียบ');
  if (sure(t.ban) < 0 || drag || (t.best && hi(t.best.e) < 0) || (flat && rival)) return { verdict: 'น่าสงสัยว่าไร้ประโยชน์', why };
  return { verdict: 'บอตตัดสินไม่ได้', why: [t.use < .1 ? 'บอตแทบไม่ใช้' : flat ? 'เสมอตัว ไม่ช่วยและไม่ถ่วง' : 'ความต่างยังอยู่ในความคลาดเคลื่อน', ...why] };
}

function show(R) {
  console.log(`\n== ${R.item} ${R.name}: ${R.matches} ตา ${R.rounds} ยก  ได้ยกเฉลี่ย ${R.win.m.toFixed(0)}%  (± = ช่วงที่ยังอาจเป็นเรื่องบังเอิญ)  ${R.secs} วิ`);
  console.log('ท่า | ใช้/ยก | โดน% | ดาเมจ% | น็อก%/ตก% | โดนสวน% | ตกเอง/100ยก | มีท่านี้แล้วชนะเพิ่ม | ต่อการใช้หนึ่งครั้ง | จังหวะที่ดีที่สุด | ท่าอื่นที่ดีกว่าตอนนั้น | ทางแก้ (ชิ้นที่แก้ยากสุด) | กดซ้ำชนะ% บอตปกติ/เก่ง | ตัดสิน');
  for (const t of R.table) { const b = t.best; console.log([`${t.slot || '-'} ${t.r} ${t.name}`, t.use.toFixed(2), t.hit.toFixed(0), t.dmg.toFixed(0), `${t.ko.toFixed(0)}/${t.ring.toFixed(0)}`, t.pun.toFixed(0), t.self.toFixed(1), pm(t.ban) + (t.ban.tap ? ' (เทียบกับกดแตะ)' : ''), pm(t.per) + ` n${t.per.n}`, b ? `${SITS[b.sit]}${b.k.endsWith('-') ? ' ถอยออก' : ''} ${pm(b.e)} n${b.e.n}` : '-', b?.rival ? `${b.rival.r} ${pm(b.rival.e)}${sure(b.rival.e) > 0 ? '!' : ''}` : '-', t.worst ? `${t.worst.foe} ${ANSWERS[t.worst.k.replace(/\d+$/, '')] || 'ไม่มี'} ${t.worst.p.toFixed(0)}%${t.worst.late ? '' : ' (ต้องเดา)'} n${t.worst.n}` : '-', t.spam ? `${t.spam.mid.m.toFixed(0)}/${t.spam.hard.m.toFixed(0)}` : '-', `${t.verdict}${t.why.length ? ' [' + t.why.join(', ') + ']' : ''}`].join(' | ')); for (const s of t.scene) console.log(`   ฉาก: ${s.text} -> ${s.result} ${s.ok ? '(ใช้ได้)' : '(ไม่ผ่าน)'}`); }
}

const LABEL = { atk: 'ตี', skill: 'สกิล', hold: 'สกิลค้าง', dash: 'วิ่ง+ตี', rskill: 'วิ่ง+สกิล', jatk: 'โดด+ตี', jskill: 'โดด+สกิล', gatk: 'กัน+ตี', gskill: 'กัน+สกิล', ult: 'อัลติ' };
const say = e => `${e.m >= 0 ? '+' : ''}${e.m.toFixed(0)} (±${(Z * e.se).toFixed(0)})`;
function table(R) {
  console.log(`\n### ${R.item} ${R.name}\n\n| ท่า | ตัดสิน | มีท่านี้แล้วชนะเพิ่ม | ใช้ต่อยก / โดน | เหตุผล |\n|---|---|---|---|---|`);
  for (const t of R.table) { const w = [...t.why]; if (t.best && sure(t.best.e) > 0) w.push(`ดีสุดตอน${SITS[t.best.sit]} ${say(t.best.e)}`); const g = t.scene.filter(s => s.ok).sort((a, b) => b.m - a.m)[0], b = t.scene.filter(s => s.bad); if (g) w.push(`ฉาก "${g.text}" ${say(g)}`); else if (t.scene.length) w.push(`ลอง ${t.scene.length} ฉากแล้วไม่ดีกว่าบอตเล่นเอง${b.length ? ` แย่กว่า ${b.length} ฉาก` : ''}`);
    console.log(`| ${LABEL[t.slot] || '(ต่อเนื่อง)'}: ${t.name} | ${t.verdict} | ${say(t.ban)} | ${t.use.toFixed(1)} / ${t.hit.toFixed(0)}% | ${w.join(' · ') || '-'} |`); }
}

/* ---------- คำใบ้จุดอ่อน ---------- */
const BRANCH = { idle: 'ยืนเฉย', guard: 'ยกการ์ด', play: 'เล่นปกติ' };
// ใช้ได้ = ดีกว่าทั้งยืนเฉยและยกการ์ดเกินความคลาดเคลื่อน   คำใบ้ผิด = แย่กว่าอย่างใดอย่างหนึ่ง
function judgeHint(r, t) {
  const G = sure(r.d.guard), I = sure(r.d.idle), B = t.bad ? Object.keys(t.bad).map(k => sure(r.d[k])) : [], why = [];
  let v = r.n < 40 ? 'ตัวอย่างไม่พอ' : t.kind === 'guard' ? (I > 0 ? 'ใช้ได้' : I < 0 ? 'คำใบ้ผิด' : 'ไม่ช่วยอะไร') : t.kind === 'dont' ? (Math.min(...B) > 0 ? 'ใช้ได้' : Math.min(...B) < 0 ? 'คำใบ้ผิด' : 'ไม่ช่วยอะไร') : G < 0 || I < 0 ? 'คำใบ้ผิด' : G > 0 ? (I > 0 ? 'ใช้ได้' : 'ไม่ดีกว่ายืนเฉย') : 'ไม่ดีกว่ายกการ์ด';
  if (t.kind === 'guard' && G < 0) why.push('ยกการ์ดค้างไว้ตั้งแต่แรกดีกว่ารอจังหวะ'); if (r.d.any) why.push(sure(r.d.any) > 0 ? 'จังหวะนี้เปิดช่องจริง' : 'เข้าตีตอนไหนก็ได้ผลพอกัน'); for (const k of Object.keys(t.also || {})) if (sure(r.d[k]) < 0) why.push(`${k}ดีกว่า`);
  return { verdict: v, why };
}
async function hints(item, n, known = -1) { const slow = SLOW, hunt = HUNT;
  const foes = Object.keys(ITEMS).filter(x => x !== item), jobs = foes.flatMap(foe => range(0, Math.ceil(n)).map(c => ({ kind: 'hints', item, foe, known, slow, hunt, want: Math.ceil(400 * n / foes.length / Math.ceil(n)), seeds: range(20001 + c * 100 + hunt * 10000, hunt ? 100 : 40) }))), res = await pool(jobs), all = {};
  for (const o of res) for (const k in o) { const a = all[k] ||= { rows: [], same: [] }; a.rows.push(...o[k].rows); a.same.push(...o[k].same); }
  const src = known < 0 ? HINTS[item] || [] : [[KNOWN[known].t]];
  return src.flatMap((h, i) => h.map((t, j) => {
    const { rows: R, same: S } = all[i + '.' + j], r = { hint: i + 1, name: t.name, kind: t.kind || '', fix: t.fix, n: R.length, b: {}, d: {} }; if (!R.length) return { ...r, verdict: 'ยังไม่เจอจังหวะนี้', why: [] };
    const D = k => est(R.map(x => x.follow.v - x[k].v)); for (const k in R[0]) { const m = f => mean(R.map(x => x[k][f])); r.b[k] = { hit: m('hit') * 100, by: m('by') * 100, taken: m('taken'), dealt: m('dealt'), mark: m('mark') * 100 }; if (k !== 'follow') r.d[k] = D(k); }
    if (S.length > 20) { const a = r.d.guard, b = est(S.map(x => x.follow.v - x.guard.v)); r.d.any = { m: a.m - b.m, se: Math.hypot(a.se, b.se), n: b.n }; }
    return { ...r, ...judgeHint(r, t) };
  }));
}
function showHints(item, H) {
  const w = hintsOf(item); console.log(`\n== คำใบ้ของ ${item} ${ITEMS[item].name}   (แต้ม = โอกาสชนะยกที่เพิ่มขึ้นเมื่อทำตาม ± คลาดเคลื่อน)`);
  w.forEach((x, i) => { console.log(`${i + 1}. ${x.text}${x.cue ? `   [ป้าย ${x.cue} ที่ ${(x.on || []).join(' ')}]` : ''}`); const L = H.filter(t => t.hint === i + 1); if (!L.length) console.log('   !! ยังไม่มีฉากทดสอบ เพิ่มใน tools/review/hints.mjs');
    for (const t of L) { console.log(`   ${t.verdict.padEnd(18)} ${t.name} (n=${t.n})${t.why.length ? '  ' + t.why.join(', ') : ''}`); if (!t.n) continue; console.log(`      ตามคำใบ้ ${Object.keys(t.d).map(k => `${k === 'any' ? 'เทียบเข้าตีตอนธรรมดา' : 'ดีกว่า' + (BRANCH[k] || k)} ${pm(t.d[k])}`).join(' | ')}`);
      console.log(`      โดนท่านั้น/โดนตี/เสียพลัง/ทำพลัง/เหตุการณ์: ${Object.entries(t.b).map(([k, b]) => `${k === 'follow' ? 'ตาม' : BRANCH[k] || k} ${b.by.toFixed(0)}/${b.hit.toFixed(0)}%/${b.taken.toFixed(1)}/${b.dealt.toFixed(1)}/${b.mark.toFixed(0)}%`).join(' | ')}`); if (t.fix) console.log(`      เสนอ "${t.fix.text}" on ${JSON.stringify(t.fix.on || [])} cue "${t.fix.cue || ''}"`); } });
}

async function main() {
  const arg = process.argv.slice(2), opt = k => { const i = arg.indexOf(k); return i < 0 ? null : arg.splice(i, 2)[1]; }, n = +(opt('--n') || 1); JOBS = +(opt('--jobs') || 2); SLOW = +(opt('--slow') || 0);
  if (arg[0] === '--fit') return fit(); const out = new URL('../out/review/', import.meta.url); mkdirSync(out, { recursive: true });
  const md = arg.includes('--md'), sc = arg.includes('--scenes'), hi = arg.includes('--hints'); HUNT = arg.includes('--hunt') ? 1 : 0; for (const k of ['--md', '--scenes', '--hints', '--hunt']) if (arg.includes(k)) arg.splice(arg.indexOf(k), 1);
  if (hi && arg[0] === '--selftest') { for (const [i, k] of KNOWN.entries()) { const [t] = await hints(k.item, n * (k.n || 1), i); console.log(`${t.verdict === k.want ? 'ผ่าน' : 'ไม่ผ่าน'} ${k.about} ควรได้ "${k.want}" ได้ "${t.verdict}" (เทียบยกการ์ด ${pm(t.d.guard)} เทียบยืนเฉย ${pm(t.d.idle)} n=${t.n})`); } return; }
  if (arg[0] === '--selftest') {
    for (const [id, d] of Object.entries(DUMMIES)) { if (arg[1] && arg[1] !== id) continue; d.put(MOVES, ITEMS); C.MUTE.id = d.mute ? d.move : ''; const R = await review(d.item, { n, dummy: id, foes: ['glove', 'umb', 'amp', 'cam'].filter(x => x !== d.item) }); d.undo(MOVES, ITEMS); C.MUTE.id = ''; const t = R.table.find(t => t.r === d.move); show({ ...R, table: [t] }); console.log(`${d.want.includes(t.verdict) ? 'ผ่าน' : 'ไม่ผ่าน'} ${id}: ${d.about} ควรได้ "${d.want.join('" หรือ "')}" ได้ "${t.verdict}"`); }
    return;
  }
  const list = arg[0] === 'all' ? Object.keys(ITEMS) : arg.length ? arg : ['']; if (list.some(i => !ITEMS[i])) { console.log('ใช้: node tools/review.mjs <' + Object.keys(ITEMS).join('|') + '|all> [--n เท่าของตัวอย่าง] [--jobs ลูกมือ]'); process.exitCode = 1; return; }
  if ((md || sc) && !hi) { for (const item of list) { const f = new URL(item + '.json', out), R = JSON.parse(readFileSync(f)); if (sc) { const S = (await pool([{ kind: 'scenes', item, seeds: 120 }]))[0]; for (const t of R.table) t.scene = S.filter(x => x.move === t.r); }
    R.table = R.table.map(t => ({ ...t, ...judge(t) })); if (sc) { writeFileSync(f, JSON.stringify(R, null, 1)); show(R); } if (md) table(R); } return; }
  if (hi) { for (const item of list) { const f = new URL(item + (SLOW ? '.slow' : '') + (HUNT ? '.hunt' : '') + '.hints.json', out), H = md ? JSON.parse(readFileSync(f)).map(r => [r, HINTS[item][r.hint - 1].find(t => t.name === r.name)]).filter(([, t]) => t).map(([r, t]) => ({ ...r, fix: t.fix, ...(r.n ? judgeHint(r, t) : {}) })) : await hints(item, n); writeFileSync(f, JSON.stringify(H)); showHints(item, H); } return; }
  for (const item of list) { const t = Date.now(), R = await review(item, { n }); R.secs = Math.round((Date.now() - t) / 1000); show(R); writeFileSync(new URL(item + '.json', out), JSON.stringify(R, null, 1)); }
}
function fit() {
  const items = Object.keys(ITEMS), pts = []; for (const a of items) for (const b of items) if (a !== b) for (let s = 1; s <= 30; s++) { const g = C.game(a, b, s * 13); let cur = []; while (g.next()) { if (g.w.phase === 'fight' && g.ticks % 60 === 0) cur.push(g.w.f[0].hp - g.w.f[1].hp); for (const e of g.w.events) if (e.type === 'round') { if (e.winner >= 0) for (const d of cur) pts.push([d, e.winner === 0]); cur = []; } } }
  let best = [Infinity, 0]; for (let k = 8; k < 90; k++) { let L = 0; for (const [d, y] of pts) { const p = 1 / (1 + Math.exp(-d / k)); L -= Math.log(y ? p : 1 - p); } if (L < best[0]) best = [L, k]; } console.log(`K ที่เข้ากับข้อมูลที่สุด ${best[1]} (ตอนนี้ใช้ ${C.K}) จาก ${pts.length} จุด`);
}

if (process.argv[2] === '--worker') {
  process.on('message', ({ id, kind, dummy, ...a }) => { if (dummy) { DUMMIES[dummy].put(MOVES, ITEMS); C.MUTE.id = DUMMIES[dummy].mute ? DUMMIES[dummy].move : ''; } process.send({ id, out: JOB[kind](a) }); });
} else await main();
