// ของที่ยังไม่ปล่อย: ถ้าไม่ได้เปิดด้วย ?try=ชื่อ ต้องไม่มีร่องรอยในเกมเลย   เปิดแล้วใช้กับบอตได้ แต่ออนไลน์ไม่ได้และไม่จำค่า
import test from 'node:test'; import assert from 'node:assert/strict'; import { execFileSync } from 'node:child_process'; import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
// เปิดเกมในเครื่องแยก เหมือนเปิดหน้าเว็บด้วยที่อยู่นั้น
const open = (search, code) => { const env = { ...process.env }; delete env.TRY; return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', `globalThis.location = { search: ${JSON.stringify(search)}, hostname: 'x', origin: 'null' }; globalThis.window = {}; const L = f => import(${JSON.stringify(root.href)} + 'js/' + f); ${code}`], { env, encoding: 'utf8' })); };
const LOOK = `const { ITEMS, MOVES, createWorld } = await L('sim.js'), { KITS } = await L('kits/index.js'), { TRIALS, TRY } = await L('kits/trial.js'), { SKINS } = await L('kits/forms.js'), { VIEWS } = await L('kits/views.js'), { deck } = await L('party.js').then(m => ({ deck: m.readCard })), Move = await L('move.js'), { HOME: MAP } = await L('maps.js'), R = await L('room.js');
  const all = Object.keys(ITEMS), T = TRIALS, card = it => deck({ n: 1, round: 1, map: MAP, salt: 7, items: ['glove', it, 'umb'], wins: [0, 0, 0], ult: [0, 0, 0], dealt: [0, 0, 0], seats: ['', '', ''] });
  console.log(JSON.stringify({ TRY, T, items: T.filter(k => k in ITEMS), kits: T.filter(k => k in KITS), views: T.filter(k => k in VIEWS || k in SKINS), moves: Object.keys(MOVES).filter(m => T.some(k => m.startsWith(k + '_'))).length, code: Move.unpack(Move.pack({ own: T, clues: {}, runs: 0, wins: 0 }, {}, []), all).own || null, card: T.filter(k => card(k)), good: !!card('cam'), v: R.ruleset(), room: await R.getRoom().catch(() => 'พัง') }));`;
const none = open('', LOOK);
test('ไม่มีลิงก์ = ไม่มีในรายการของ กติกา ภาพ ท่า รหัสย้ายของ และการ์ดห้องออนไลน์', () => {
  assert.ok(none.T.length); assert.deepEqual([none.TRY, none.items, none.kits, none.views, none.moves, none.code, none.card], ['', [], [], [], 0, [], []]); assert.ok(none.good, 'การ์ดห้องแบบปกติต้องผ่าน');
});
test('ลิงก์ผิด ว่าง หรือชื่อแปลกๆ ก็ไม่มี', () => { for (const q of ['?try=', '?try=constructor', '?try=__proto__', '?try=CLAW', '?map=wide', '?try=glove']) { const r = open(q, LOOK.replace('R.ruleset()', '0')); assert.deepEqual([r.TRY, r.items, r.moves], ['', [], 0], q); } });
test('ลิงก์ถูก: มีชิ้นนั้นครบ แต่เป็นคนละรุ่นกับห้องออนไลน์ และเข้าห้องไม่ได้', () => { for (const id of none.T) { const r = open('?try=' + id, LOOK); assert.deepEqual([r.TRY, r.items, r.kits, r.views], [id, [id], [id], [id]]); assert.ok(r.moves > 6); assert.notEqual(r.v, none.v); assert.equal(r.room, null); } });
// ล่า เดิมพัน ชิงคืน และบอตทุกโหมดหยิบของจาก ITEMS ที่เดียว ถ้าไฟล์ไหนเขียนชื่อของที่ยังไม่ปล่อยไว้เอง ประตูนี้จะรั่ว
test('ไม่มีไฟล์ไหนเขียนชื่อของที่ยังไม่ปล่อยไว้เอง', () => {
  const files = ['js/', 'js/kits/', 'js/maps/'].flatMap(d => readdirSync(new URL(d, root)).filter(f => f.endsWith('.js')).map(f => d + f)).concat('index.html');
  // bow เป็นคำอังกฤษทั่วไป (ก้มหัว ลูกย้อน) ที่มีอยู่ก่อนแล้วในไฟล์เหล่านี้เท่านั้น   ไฟล์อื่นหรือชื่อท่า bow_... ยังโดนจับเหมือนเดิม
  const WORD = { bow: ['js/bet.view.js', 'js/chase.view.js', 'js/pose.js', 'js/kits/clock.view.js', 'js/kits/hook.view.js', 'js/kits/soul.js', 'js/kits/soul.view.js', 'js/kits/soul.wake.view.js', 'index.html'] };
  for (const id of none.T) assert.deepEqual(files.filter(f => !/^js\/kits\/(index|views|trial)\.js$/.test(f) && !f.startsWith(`js/kits/${id}.`) && new RegExp(WORD[id]?.includes(f) ? `\\b${id}_\\w+\\b` : `\\b${id}(_\\w+)?\\b`).test(read(f))), []);
});
test('หน้าที่เปิดด้วยลิงก์ลอง ซ่อนปุ่มล่าของกับสู้กับเพื่อน และไม่เขียนค่าที่จำไว้', () => { const m = read('js/main.js'); assert.match(m, /if \(TRIAL\) \{ if \(TRY\) opt\.item = TRY;[^\n]*for \(const k of \['hunting', 'friend'\]\) \$\(k\)\.hidden = true; \}/); assert.match(m, /const save = \(\) => \{ if \(TRIAL\) return;/); });
test('ลิงก์เก่าของฉากลอง (?try=wall ?try=tall) = เกมปกติทุกอย่าง', () => { for (const q of ['wall', 'tall']) assert.deepEqual(open('?try=' + q, LOOK), none); });
test('แรงท่า: ?try=nomana ปิดได้เฉพาะสู้กับบอต ออนไลน์ไม่ได้   ลิงก์เก่า ?try=mana คือเกมปกติ', () => {
  const M = LOOK.replace('TRY, T,', 'TRY, T, mana: createWorld().mana || 0,'), off = open('?try=nomana', M), on = open('?try=mana', M); assert.deepEqual([off.TRY, off.items, off.mana, off.room], ['', [], 0, null]); assert.notEqual(off.v, none.v); assert.deepEqual([on.mana, on.v], [1, none.v]); assert.deepEqual(on.room, none.room);
});
test('ตัวลองโดดซ้ำ (?try=leap): เปิดเฉพาะลิงก์นั้น เข้าห้องออนไลน์ไม่ได้', () => {
  const L = LOOK.replace('TRY, T,', 'TRY, T, leap: createWorld().leap || 0,'), on = open('?try=leap', L), off = open('', L); assert.deepEqual([on.TRY, on.items, on.room, on.leap], ['', [], null, 1]); assert.equal(off.leap, 0); assert.notEqual(on.v, none.v);
});
test('โดดซ้ำ: ได้ครั้งเดียวต่อการลอย ข้ามไปได้ไกลกว่าโดดเดียว เกมปกติกดแล้วไม่มีผล', async () => {
  const { createWorld, step, NONE } = await import('../js/sim.js'), go = leap => { const w = createWorld({ items: ['glove', 'umb'], map: 'wide', seed: 3, leap, practice: true }), f = w.f[0]; Object.assign(f, { x: -8, z: 0 }); let n = 0, top = 0; for (let t = 0; t < 90; t++) { step(w, [{ ...NONE, x: 1, run: true, jump: t % 12 === 11 }, NONE]); n += w.events.filter(e => e.type === 'jump2').length; top = Math.max(top, f.y); if (n && f.st !== 'jump') break; } return [n, top]; };
  const [a, h] = go(true), [b, l] = go(false); assert.equal(a, 1); assert.equal(b, 0); assert.ok(h > l);
});
