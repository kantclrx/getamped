// ประกอบทุกอย่างเข้าด้วยกัน: เดินกติกา -> วาดภาพ -> ใส่แรงกระแทก
import * as T from '../vendor/three.module.min.js';
import { shared } from './look.js'; import { LOOK } from './style.js';
import { createWorld, nextRound, matchOver, step, NONE, HZ, MOVES, ITEMS, busy, verbOf, PULSE, ROCK, ROCK_R, FRAME } from './sim.js';
import { SLOTS, isBase, slotsOf, BEAT } from './moves.js';
import { think, newBrain } from './bot.js'; import { brawl, newCrowd } from './crowd.js'; import { Crew, WHO, chip, TILT } from './crew.js';
import { Actor, heroGeometry, dummyGeometry, light, LOOKS, THIEF, AIDE } from './rig.js';
import { createWorldView } from './world.js'; import { Steady, Blink, pair, need, lean, PITCH, LAW, CALM, MANY, CROWD } from './steady.js'; import { MAPS, HOME, suits, suited, mapOf, isMap, isRound, closing, nextClose, ground, eyes } from './maps.js'; import { span, crumb } from './ground.view.js'; import { MAP_VIEWS } from './maps/views.js';
import { Zones } from './zones.js'; import { Hung } from './hung.view.js';
import { Loot } from './drops.view.js'; import { THINGS, WAVE } from './drops.js';
import { FX } from './fx.js';
import { Sound } from './sound.js';
import { Input } from './input.js';
import { Online } from './online.js'; import { Gang } from './gang.js'; import { SEATS } from './party.js';
import { KITS } from './kits/index.js'; import { TRY, TRY_LEAP, TRY_ODD, TRIAL } from './kits/trial.js'; import { ManaView } from './mana.view.js'; import { brim } from './mana.js';
import { Hunt } from './hunt.js'; import { receive } from './bet.js';
import { phone, fullTip, keepTip } from './phone.js'; import { inClaude } from './room.js'; import { LAWS } from './loot.js'; import * as Move from './move.js';
import { ODDS } from './odd.js'; import { marked, oddSwitch, oddLine, back, EV as ODD_EV, CSS as ODD_CSS } from './odd.view.js'; import { Portraits } from './portrait.js';
import { Show, slotTip, slotName, slotCost } from './guide.js'; import { rowsOf, drawList, drawCard, lightPads, pipsOf } from './guide.view.js';
import { SKINS, formsOf, isWake, skinFor, skinOf, viewOf, moveView, formBy, eventForm, setCast } from './kits/forms.js'; import { formSwitch } from './formpick.js';

const $ = id => document.getElementById(id), V = T.Vector3, lerp = (a, b, u) => a + (b - a) * u, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), damp = (k, dt) => 1 - Math.exp(-k * dt);
const turn = (a, b, u) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u;

/* ---------- ค่าที่ผู้เล่นตั้งเอง ---------- */
// calm = โหมดภาพนิ่ง เปิดเองถ้าเครื่องขอลดการเคลื่อนไหว   ชนะ flash กับ shake เสมอ แต่ไม่แก้ค่าสองตัวนั้น ปิดโหมดแล้วได้ค่าเดิมคืน
const rest = matchMedia('(prefers-reduced-motion: reduce)').matches;
const opt = { calm: rest, flash: !rest, shake: !rest, sound: true, buzz: true, drops: true, all: false, slow: false, lag: 0, item: 'glove', look: 0, level: 'mid', map: HOME, count: 2, mp: 0, pad: {}, form: {} }; // form = ร่างของแต่ละชิ้นที่เลือกไว้ { ของ: ร่าง }
try { const o = JSON.parse(localStorage.getItem('punch-lab') || '{}'); for (const k in opt) if (typeof o[k] === typeof opt[k] && o[k] !== null) opt[k] = o[k]; if (o.calm === undefined && o.flash === false && o.shake === false) opt.calm = true; opt.slow = false; if (!isMap(opt.map) || !MAPS[opt.map].open) opt.map = HOME; if (!ITEMS[opt.item]) opt.item = 'glove'; if (!LOOKS[opt.look]) opt.look = 0; if (!['easy', 'mid', 'hard'].includes(opt.level)) opt.level = 'mid'; if (![2, 3, 4, 5, 6, 7, 8].includes(opt.count)) opt.count = 2; if (![0, 60, 100, 150].includes(opt.lag)) opt.lag = 0; } catch { /* ใช้ค่าเริ่มต้น */ }
if (TRIAL) { if (TRY) opt.item = TRY; if (TRY_LEAP) opt.count = Math.min(opt.count, 4); if (TRY_ODD) { opt.count = 2; opt.form = {}; $('n-of').hidden = true; $('how').textContent = 'ลองของเพี้ยน: ของชิ้นเดิม แต่กติกาแปลกไปหนึ่งข้อ'; if (!ODDS[opt.item]) opt.item = 'umb'; } for (const k of ['hunting', 'friend']) $(k).hidden = true; } // ?try=ชื่อของ = ลองของที่ยังไม่ปล่อย กับบอตเท่านั้น ไม่จำค่า
const linked = TRY_LEAP ? 'wide' : new URLSearchParams(location.search).get('map'), arena = () => isMap(linked) ? linked : opt.map; // ?map=ชื่อฉาก = ลองฉากที่ยังไม่เปิดให้เลือก ใช้กับสู้บอตและซ้อมเท่านั้น
const save = () => { if (TRIAL) return; try { localStorage.setItem('punch-lab', JSON.stringify(opt)); } catch { /* เล่นได้ปกติ แค่ไม่จำค่า */ } };

/* ---------- ฉาก ---------- */
const canvas = $('c');
const gl = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
gl.outputColorSpace = T.LinearSRGBColorSpace; gl.toneMapping = T.NoToneMapping;
const scene = new T.Scene(), cam = new T.PerspectiveCamera(40, 1, .5, 260), geos = {};
const looks = [opt.look, -1, -2, -3, -4, -5, -6, -7]; // -1 = หุ่นบอต   -2 ถึง -7 = หุ่นสีอื่นในตะลุมบอน
const skin = (look, item) => geos[look + item] ||= item.endsWith('~') ? marked(skin(look, item.slice(0, -1)), item.slice(0, -1)) : look < 0 ? dummyGeometry(item, WHO[-look].color) : heroGeometry(item, look), geo = (i, item) => skin(looks[i], item), faces = new Portraits(gl, skin);
// ตะลุมบอน: ตัวคนอื่นใช้รูปทรงเหลี่ยมน้อยลง (ขอบเพี้ยนไม่เกิน 3 มม.) เงาบนพื้นหยาบกว่านั้นได้ ภาระรวมจึงใกล้เคียงสู้สองคน
let fat = false; // เปิดไว้เทียบภาพตอนทดสอบ
const lite = (i, item, tol) => fat ? geo(i, item) : geos[tol + '/' + looks[i] + item] ||= light(tol, () => looks[i] < 0 ? dummyGeometry(item, WHO[-looks[i]].color) : heroGeometry(item, looks[i]));
const view = createWorldView(scene), acts = [new Actor(scene, geo(0, 'glove')), new Actor(scene, geo(1, 'umb'))], fx = new FX(scene, cam), ghosts = [0, 1].map(i => new Actor(scene, geo(i, 'cam'))), cuts = [0, 1].map(i => new Actor(scene, geo(i, 'cam'))), zones = new Zones(scene, cam), hung = new Hung(scene, zones, geo(0, 'glove')), loot = new Loot(scene, zones), crew = new Crew(zones), snd = new Sound(); zones.threat = (w, f) => crew.threat(w, f);
// ตัวละครคนที่ 3-8 สร้างตอนเริ่มตะลุมบอนครั้งแรก กลับไปสู้สองคนก็แค่ซ่อน
function grow(n) { hung.grow(n); for (let i = acts.length; i < n; i++) { acts.push(new Actor(scene, geo(i, 'umb'))); ghosts.push(new Actor(scene, geo(i, 'cam'))); cuts.push(new Actor(scene, geo(i, 'cam'))); fx.trails.push(fx.initTrail(fx.scene)); } for (let i = n; i < acts.length; i++) { for (const a of [acts[i], ghosts[i], cuts[i]]) a.show(false, false); fx.drawTrail(i, null); } }
snd.on = opt.sound;
let ratio = Math.min(devicePixelRatio || 1, 2);
function size() {
  const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
  gl.setPixelRatio(ratio); gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  gl.getDrawingBufferSize(shared.uRes.value); shared.uOut.value = 2.5 * ratio * clamp(h / 620, .75, 1.35);
}
new ResizeObserver(() => { size(); survey(); }).observe(canvas); size();
function survey() { if (!$('hud').hidden) crew.survey(canvas.clientWidth, canvas.clientHeight, canvas.getBoundingClientRect()); }

/* ---------- สถานะ ---------- */
const pads = { atk: $('atk'), skill: $('skill'), guard: $('guard'), jump: $('jump'), ult: $('ult') };
const input = new Input($('stage'), $('stick'), $('knob'), pads); input.lag = opt.lag;
let w = createWorld({ items: [opt.item, 'umb'], practice: true }), mode = 'demo', brain = newBrain(), bots = [newBrain(), newBrain()], crowd = [], drill = null, room = null, demo = null, after = 0, played = 0, won = 0;
const snap = () => Object.assign(w.f.map(f => ({ x: f.x, y: f.y, z: f.z, t: f.t, face: f.face, serial: f.serial, box: f.box && { x: f.box.x, y: f.box.y, z: f.box.z } })), { land: ground(w), mem: w.mem });
let prev = snap(), acc = 0, time = 0, playing = false, paused = false, seen = snap();
const slow = { wait: 0, hold: 0, k: 1 }, C = { yaw: 0, at: new V(.1, 1, 0), dist: 6, trauma: 0, kick: new V(), kickV: new V(), fov: 0, roll: 0, zoom: 0, focus: new V(), tilt: PITCH }, rig = new Steady();
const ink = { q: [], beat: new Blink() }, hitAt = new V(0, 1, 0), KV = (m, id) => moveView(MOVES[m], id), TH = (m, id) => MOVES[m]?.kit || formBy(id) ? 9 : ({ g: 1, u: 2, s: 3, c: 4 })[m[0]] || 0;
const ffa = () => w.f.length > 2; // กำลังตะลุมบอน
const dress = () => { grow(w.f.length); looks[0] = opt.look; for (let i = 1; i < SEATS; i++) looks[i] = mode === 'net' && w.f[i] ? net.look(LOOKS.length, opt.look, i) : i === 1 && mode === 'hunt' ? room?.boss ? THIEF : AIDE : -i; if (watching()) looks[0] = net.look(LOOKS.length, opt.look, 0); zones.lift = opt.look ? .34 : LOOKS[0].lift; const skins = w.f.map((f, i) => skinFor(f.item, forms[i]?.[f.item])); if (w.odd) w.f.forEach((f, i) => { if (f.odd) skins[i] = f.item + '~'; }); setCast(w.f.map((f, i) => ({ item: f.item, skin: skins[i].replace('~', '') }))); w.f.forEach((f, i) => { const many = ffa(), g = many && i ? lite(i, skins[i], w.f.length > 4 ? .008 : .003) : geo(i, skins[i]), s = many ? lite(i, skins[i], w.f.length > 4 ? .035 : .02) : g; for (const a of [acts[i], ghosts[i], cuts[i]]) a.wear(g, f.item, skins[i], s); hung.wear(i, g, f.item, skins[i], s); }); };
let forms = [opt.form]; // ร่างที่แต่ละที่นั่งเลือกไว้ ที่นั่งไหนไม่มีก็ร่างเดิม   โดนขโมยของ ร่างติดของไปด้วย

// แสงวาบทั้งจอ: หนึ่งจังหวะต่อครั้ง ไม่มีขาวสลับดำ   ถี่แค่ไหนดู Blink ใน steady.js   big = น็อกหรืออัลติ
const ulting = () => w.f.some(f => f.st === 'atk' && MOVES[f.move]?.ult);
function flashFrames(list, big = ulting()) {
  if (far || opt.calm || !opt.flash || !ink.beat.ask(performance.now(), big)) return false;
  ink.q = [{ v: list[0][0], ms: list[0][1] }]; shared.uSeed.value = Math.random() * 50; return true;
}
const buzz = p => { if (!far && opt.buzz && mode !== 'demo' && mode !== 'show' && navigator.vibrate) try { navigator.vibrate(p); } catch { /* บางเครื่องไม่ให้สั่น */ } };
// เรื่องเบาๆ จอไม่สั่นเลย   หนักแค่ไหนก็สั่นสั้นๆ ไม่เอียง
const moving = () => opt.shake && !opt.calm, shake = v => { if (moving() && !far && v >= .35) C.trauma = Math.max(C.trauma, v - .1); };

// ตะลุมบอน: เรื่องของคู่ที่เราไม่ได้สู้ด้วย จอไม่วาบ ไม่ซูม ไม่สั่น ไม่มีตัวหนังสือ ดังน้อยลง   จังหวะใหญ่จึงเป็นของเราเสมอ
let far = false, talk = true; // talk = เรื่องนี้มีเราอยู่ด้วย ขึ้นคำลอยได้ (ตะลุมบอนในลุคใหม่ คำของคนอื่นไม่ขึ้น คำเตือนขึ้นเสมอ)
const ALL = new Set(['storm', 'gates', 'concert', 'beat', 'count', 'pose', 'shrink', 'go', 'round', 'out']), last2 = () => w.f.filter(f => !f.out && f.hp > 0).length < 2;
const mine = e => !ffa() || ALL.has(e.type) || [e.id, e.to].includes(0) || e.ko && last2() || !w.f[0].out && w.f[e.id]?.tg === 0;
function quiet(fn) {
  const L = fx.lines, s = [L.v, L.fall, C.trauma, C.zoom, slow.wait, slow.hold], k = C.kickV.clone(), c = C.focus.clone(), h = hitAt.clone(); far = fx.soft = true; snd.vol = .4;
  try { fn(); } finally { far = fx.soft = false; snd.vol = 1; [L.v, L.fall, C.trauma, C.zoom, slow.wait, slow.hold] = s; C.kickV.copy(k); C.focus.copy(c); hitAt.copy(h); }
}

// เครื่องมือที่ไฟล์ภาพของแต่ละชิ้นใช้ได้
const VK = { T, fx, snd, acts, cam, hitAt, shared, opt, C, get w() { return w; }, get calm() { return opt.calm; }, shake: v => shake(v), buzz: p => buzz(p), flash: l => flashFrames(l), lines(v, fall = 2) { fx.lines.v = v; fx.lines.fall = fall; }, tip: e => fakeTip(e), tag: (...a) => tag(...a), warn: (...a) => warn(...a), call: (...a) => call(...a) };
let dropTold = 0;
const EV = {
  // ของที่ตกจากรอยแยก
  dropsoon(e) { if (!THINGS[e.what]) return; fx.rift(e.x, 2.45, e.z, 1.3); snd.tear(); if (dropTold++ < 3) tag({ x: e.x, y: 1.6, z: e.z }, THINGS[e.what].name + 'จะตกตรงนี้', 1); },
  dropland(e) { fx.land({ x: e.x, z: e.z, f: 12 }); snd.land(10); if (e.what === 'bell') snd.bong(.5); shake(.2); },
  dropget(e) { snd.grab(); fx.add({ k: 'ring', p: new V(e.x, 1, e.z), w: .4, h: .4, w1: 1.3, h1: 1.3, life: .2, ca: fxC.white, cb: fxC.orange, z: 6 }); if (!e.id) tag({ x: e.x, y: 1.7, z: e.z }, 'กดตี = ' + THINGS[e.what].word, 1); },
  droplost(e) { snd.pop(); fx.dust(e.x, e.z, 5, 3, .2); if (!w.f.some(f => f.out)) tag({ x: e.x, y: 1.4, z: e.z }, 'หลุดมือ!', 0); },
  dropgone(e) { fx.rift(e.x, e.y + .3, e.z, .8); snd.glass(.3); },
  dropthrow(e) { snd.toss(); fx.dust(e.x, e.z, 3, 2, .18); },
  dropcover(e) { const o = w.f[e.to]; snd.bong(1); snd.land(12); shake(.4); fx.land({ x: o.x, z: o.z, f: 12 }); fx.pulse(o.x, o.z, 1.2); tag({ x: o.x, y: 1.8, z: o.z }, e.to ? 'ครอบได้!' : 'กดตี = ตีจากข้างใน!', e.to ? 1 : 0); if (!e.to) buzz(40); },
  dropbong(e) { snd.bong(.8); fx.block(e); fx.pulse(e.x, e.z, .9); shake(.25); tag(e, 'เหง่ง!', e.to ? 0 : 1); },
  dropring(e) { snd.bong(1.2); snd.bass(.8); fx.pulse(e.x, e.z, WAVE, true); shake(.5); acts[e.id].squash = .2; },
  dropoff(e) { fx.land({ x: e.x, z: e.z, f: 9 }); fx.add({ k: 'star', p: new V(e.x, 1.2, e.z), w: .6, h: .6, w1: 1.6, h1: 1.6, life: .2, ca: fxC.white, cb: fxC.orange, z: 8, pull: .4 }); snd.crack(); },
  dropeat(e) { snd.inflate(); fx.pulse(e.x, e.z, 1.2); acts[e.id].squash = -.25; tag({ x: e.x, y: 1.9, z: e.z }, 'พองงง!', 1); },
  dropboing(e) { snd.pop(); acts[e.to].squash = .16; fx.block(e); },
  dropsoft(e) { snd.deflate(.4); if (!e.id) tag({ x: e.x, y: 1.9, z: e.z }, 'ลมจะออกทางก้น!', 0); },
  dropleak(e) { snd.deflate(1.4); for (let i = 0; i < 9; i++) fx.add({ k: 'smoke', p: new V(e.x - e.dx * .3, .7 + Math.random() * .4, e.z - e.dz * .3), v: new V(-e.dx * (2 + Math.random() * 5) + Math.random() - .5, Math.random() * 1.2, -e.dz * (2 + Math.random() * 5) + Math.random() - .5), w: .3, h: .3, w1: .9, h1: .9, life: .45, rot: Math.random() * 6, ca: fxC.white, cb: fxC.orange, z: 3 }); },
  dropburst(e) { hitAt.set(e.x, e.y, e.z); fx.crash(e, false); snd.hit(2); snd.pop(); shake(.45); tag(e, 'เจาะลม!', e.to ? 1 : 0); },
  dropsong(e) { snd.charged(); call('แย่งเก้าอี้!', 1); },
  dropseat(e) { snd.block(); fx.pulse(e.x, e.z, .9); },
  dropcount(e) { call(e.n, 1); snd.beep(); },
  dropstop() { call('เพลงหยุด!', 1); snd.beep(1); snd.crack(); shake(.4); },
  // ห้องล่า
  steal(e) { const f = w.f[e.a], o = w.f[e.b]; [forms[e.a], forms[e.b]] = [forms[e.b], forms[e.a]]; dress(); for (const q of [f, o]) { fx.dust(q.x, q.z, 16, 5, .34); for (let i = 0; i < 7; i++) fx.smokeTrail(q.x, .4 + i * .22, q.z); fx.crash({ x: q.x, y: 1.1, z: q.z, dx: 0, dz: 0 }, true); } acts[e.a].flash = acts[e.b].flash = 1; snd.pop(); snd.rewind(); shake(.6); buzz([0, 30, 40, 30]); hitAt.set(o.x, 1.4, o.z); fx.lines.v = 1.1; fx.lines.fall = 2; flashFrames([[-1, 60]]); call('ขอยืมหน่อยนะ!', 1); tag({ x: f.x, y: 1.5, z: f.z }, `คุณได้${ITEMS[e.his].name}มาแทน`, 1); },
  gust(e) { snd.wind(false); call('ลมกำลังมา', 1); }, rock(e) { fx.aim(e.x, e.z, .3, fxC.orange, fxC.pink, 1.5); snd.ping(); },
  crash(e) { fx.land({ ...e, f: 15 }); fx.crash({ x: e.x, y: .6, z: e.z, dx: 0, dz: 0 }, false); for (let i = 0; i < 8; i++) fx.add({ k: 'shard', p: new V(e.x, .4, e.z), v: new V((Math.random() - .5) * 9, 3 + Math.random() * 5, (Math.random() - .5) * 9), g: 15, w: .16, h: .2, dr: 9, life: .6, ca: fxC.orange, cb: fxC.violet, z: 3 }); snd.land(14); snd.crack(); shake(.5); },
  swing(e) { const m = MOVES[e.move]; drillSwing(e); if (e.id === 1 && mode === 'hunt') { const c = hunt.cue(e.move), o = w.f[1]; if (c) tag({ x: o.x, y: 2, z: o.z }, c, 1); } const v = KV(e.move, e.id); if (v?.swing?.(VK, e, m)) return; if (e.move === 'gs' || e.move === 'bq2' || e.move === 'gq2') snd.charge(); else if (m.parry) snd.swing(1); else if (m.flash) snd.whine(); else if (e.move === 'cb') { const f = w.f[e.id], p = f.snap; if (p) fx.pull(new V(f.x, f.y + 1, f.z), new V(p.x, p.y + 1, p.z)); snd.rewind(); snd.whine(); acts[e.id].flash = .6; } else if (m.selfie) snd.beep(); else if (m.cut) snd.shutter(0, .5); else if (m.shot) snd.hat(.2); else if (m.toss) snd.toss(); else if (!m.wind && !m.ult) snd.swing(m.lv > 1 || TH(e.move, e.id) > 1 ? 2 : 1); },
  step(e) { snd.step(); fx.dust(e.x, e.z, 2, 1.6, .16, Math.atan2(-e.dx, -e.dz)); },
  jump(e) { snd.jump(); fx.dust(e.x, e.z, 4, 2, .18); },
  land(e) { fx.land(e); snd.land(e.f); if (e.id !== undefined) acts[e.id].squash = Math.min(.28, e.f * .02); if (e.f > 7) shake(e.spawn ? .3 : .32); },
  slam(e) { fx.land({ ...e, f: 15 }); snd.land(14); shake(.45); acts[e.id].squash = .2; const v = KV(e.move, e.id); if (v?.slam) v.slam(VK, e); else if (e.move === 'sd') { fx.pulse(e.x, e.z, 2.4, true); snd.bass(1.1); } else fx.gust(e.x, .4, e.z, 0, true); },
  aim(e) { fx.aim(e.x, e.z, .30); },
  rift(e) { fx.rift(e.x, e.y, e.z); snd.glass(.5); },
  swap(e) { fx.rift(e.ax, e.ay + 1, e.az, 1.25); fx.rift(e.bx, e.by + 1, e.bz, 1.25); snd.tear(); for (const a of acts) a.flash = Math.max(a.flash, .6); },
  fizz(e) { fx.rift(e.x, 1, e.z, .5); },
  block(e) { fx.block(e); snd.block(); acts[e.to].jolt(-4, 0); if (e.to === 0) { buzz(10); tag(e, 'กันได้ สวนเลย', 1); } },
  break(e) { fx.crash(e, false); snd.crack(); tag(e, 'กันแตก', 0); },
  parry(e) { fx.crash(e, true); snd.parry(); shake(.4); buzz([0, 25]); hitAt.set(e.x, e.y, e.z); fx.lines.v = .8; fx.lines.fall = 3; tag(e, 'สวน!', 1); if (e.to === 0) drillCount(true); },
  charged(e) { snd.charged(); const f = w.f[e.id]; fx.swirl(f.x, 1, f.z, 1.3, .5); if (!e.id) tag({ x: f.x, y: 2, z: f.z }, 'ร่มชาร์จเต็ม', 1); },
  gates(e) { snd.gate(); for (const p of [e.a, e.b]) fx.rift(p[0], 1.2, p[1], 1.8); shake(.6); fx.lines.v = 1; fx.lines.fall = 2; hitAt.set(e.a[0], 1.2, e.a[1]); flashFrames([[-1, 60]]); },
  storm() { const { x, z } = w.storm || { x: 0, z: 0 }; snd.storm(); fx.gust(x, 1, z, 0, true); shake(.7); hitAt.set(x, 1.4, z); fx.lines.v = 1.1; fx.lines.fall = 2; flashFrames([[1, 60]]); },
  // สลับด้วยลูกวาร์ป: รอดจากขอบหรือพาตัวเองตกฉาก ต้องได้ขำทั้งคู่
  traded(e) { fx.rift(e.x, 1, e.z, 1.7); snd.glass(1.2); shake(.5); if (e.save) { tag({ x: e.x, y: 2.1, z: e.z }, 'ฝากตกแทนที!', 1); buzz(60); } else if (e.oops) tag({ x: e.x, y: 1.6, z: e.z }, 'ผิดแผน!', 1); },
  ballswap(e) { fx.rift(e.x, e.y + 1, e.z, 1.25); fx.rift(e.x2, e.y + 1, e.z2, 1.5); snd.tear(); acts[e.id].flash = Math.max(acts[e.id].flash, .6); if (e.oops) tag({ x: e.x2, y: 1.6, z: e.z2 }, 'ลูกเลยขอบไปแล้ว!', 1); },
  // ร่างลวงของนวม: เสียงเป่าลูกโป่ง สลับร่าง และลมรั่วตอนโดนฟาด
  fake(e) { const p = new V(e.x, e.y + .9, e.z); fx.add({ k: 'glass', p, w: .5, h: .5, w1: 1.15, h1: 1.15, life: .26, rot: Math.random() * 6, ca: fxC.lilac, cb: fxC.violet, z: 3, pull: -.4 }); fx.add({ k: 'ring', p, w: 1.5, h: 1.5, w1: .5, h1: .5, life: .22, ca: fxC.white, cb: fxC.violet, z: 6 }); for (let i = 0; i < 6; i++) fx.smokeTrail(e.x - e.dx * .03 * i, e.y + .4, e.z - e.dz * .03 * i); snd.inflate(); fakeTip(e); },
  fakeswap(e) { const a = new V(e.x, e.y + 1, e.z), b = new V(e.x2, e.y2 + 1, e.z2), d = b.clone().sub(a), l = d.length() || 1; fx.rift(a.x, a.y, a.z, 1.2); fx.rift(b.x, b.y, b.z, 1.6); for (const s of [1, -1]) fx.add({ k: 'streak', p: a.clone().addScaledVector(d, .5).setY((a.y + b.y) / 2 + s * .18), dir: d.clone().multiplyScalar(s / l), w: l * .5, h: .13, life: .2, mode: 'along', ca: fxC.white, cb: fxC.violet, z: 5.5 }); snd.tear(); snd.pop(); acts[e.id].flash = 1; shake(.3); if (!e.id) buzz(25);
    if (e.save) { tag({ x: e.x2, y: e.y2 + 1.4, z: e.z2 }, 'ให้ตัวปลอมตกแทน!', 1); shake(.5); } else if (e.oops) tag({ x: e.x2, y: 1.6, z: e.z2 }, 'ตัวปลอมอยู่นอกขอบ!', 1); },
  fakepop(e) { hung.pop(e.id, e); const p = new V(e.x, e.y + .9, e.z); fx.add({ k: 'star', p, w: .5, h: .5, w1: 1.2, h1: 1.2, life: .2, rot: Math.random() * 6, ca: fxC.white, cb: fxC.violet, z: 9, pull: .5, fps: 30 }); fx.crash({ x: p.x, y: p.y, z: p.z }, true); for (let i = 0; i < 12; i++) fx.add({ k: 'shard', p, v: new V((Math.random() - .5) * 8, 2 + Math.random() * 4, (Math.random() - .5) * 8), g: 12, w: .07, h: .11, dr: 12, life: .55, ca: i % 2 ? fxC.lilac : fxC.white, cb: fxC.violet, z: 3 }); snd.pop(); snd.deflate();
    const o = w.f[e.to]; if (!o) return; const q = new V(o.x, o.y + 1.55, o.z); fx.add({ k: 'star', p: q, w: .3, h: .3, w1: .75, h1: .75, life: .3, rot: .4, ca: fxC.lilac, cb: fxC.violet, z: 9.5, pull: .6, fps: 30 }); fx.add({ k: 'ring', p: q, w: 1.3, h: 1.3, w1: .3, h1: .3, life: .24, ca: fxC.white, cb: fxC.violet, z: 9, pull: .6 }); acts[e.to].flash = 1; acts[e.to].jolt(-13, 8); snd.mark(); shake(.3); hitAt.copy(q); if (!e.to) buzz([0, 30, 30, 20]); tag({ x: o.x, y: o.y + 1.5, z: o.z }, e.to ? 'หลงตีตัวปลอม!' : 'ตัวปลอม! หน้าติดตราแล้ว', e.to ? 1 : 0); },
  // ภาพเซลฟี่ของกล้อง
  snap(e) { const p = new V(e.x, e.y + 1.9, e.z); fx.add({ k: 'star', p, w: .5, h: .5, w1: 1.1, h1: 1.1, life: .18, rot: Math.random() * 6, ca: fxC.white, cb: fxC.lime, z: 9, pull: .4, fps: 30 }); fx.add({ k: 'cross', p, w: 2.4, h: 1.2, life: .18, ca: fxC.white, cb: fxC.lime, z: 10, pull: .6 }); fx.add({ k: 'frame', p: new V(e.x, e.y + 1, e.z), w: 2.2, h: 2.4, w1: .9, h1: 1.15, life: .3, ca: fxC.lime, cb: fxC.green, z: 7 }); snd.beep(1); snd.flash(); shake(.2); acts[e.id].thump = 1.6; if (playing && !e.id && told.snap++ < 4) tag({ x: e.x, y: e.y + 1.7, z: e.z }, 'ลอยอยู่กดสกิล = กลับเข้าภาพ', 1); },
  framed(e) { fx.burst(e.x, e.z, FRAME); const p = new V(e.x, e.y + 1, e.z); fx.add({ k: 'iris', p, w: .7, h: .7, w1: 1.5, h1: 1.5, life: .26, rot: Math.random() * 6, ca: fxC.lime, cb: fxC.green, z: 8, pull: -.3 }); for (let i = 0; i < 2; i++) fx.add({ k: 'frame', p, w: .8, h: 1, w1: 1.7 + i * .6, h1: 2 + i * .6, t: -i * .05, life: .3, ca: i ? fxC.lime : fxC.white, cb: fxC.green, z: 8.4, pull: .3 }); snd.flash(true); shake(.35); acts[e.id].flash = 1; acts[e.id].thump = 1.6; if (!e.id) buzz(25); },
  rip(e) { const p = new V(e.x, e.y + 1, e.z); for (let i = 0; i < 14; i++) fx.add({ k: 'shard', p: p.clone().add(new V((Math.random() - .5) * 1.1, (Math.random() - .5) * 1.5, (Math.random() - .5) * .3)), v: new V((Math.random() - .5) * 6, 1 + Math.random() * 4, (Math.random() - .5) * 6), g: 7, drag: 1.5, w: .09 + Math.random() * .12, h: .1 + Math.random() * .16, rot: Math.random() * 6, dr: (Math.random() - .5) * 16, life: .9, ca: fxC.white, cb: i % 3 ? fxC.white : fxC.green, z: 4 }); fx.add({ k: 'streak', p, dir: new V(.35, 1, 0).normalize(), w: 1.2, h: .1, life: .16, mode: 'along', ca: fxC.white, cb: fxC.lime, z: 9 }); snd.paper(); shake(.2); if (e.to >= 0) tag({ x: e.x, y: e.y + 1.4, z: e.z }, e.id ? 'ฉีกภาพทิ้ง!' : 'ภาพโดนฉีก!', e.id ? 1 : 0); },
  hungout(e) { if (!e.snap) { hung.pop(e.id, e); snd.deflate(.5); return; } for (let i = 0; i < 6; i++) fx.add({ k: 'shard', p: new V(e.x, e.y + .4 + Math.random() * 1.3, e.z), v: new V((Math.random() - .5) * 2, Math.random() * 2, 0), g: 4, w: .06, h: .07, dr: 6, life: .5, ca: fxC.white, cb: fxC.lime, z: 4 }); fx.add({ k: 'frame', p: new V(e.x, e.y + 1, e.z), w: .8, h: 1, w1: 1.1, h1: 1.4, life: .22, ca: fxC.white, cb: fxC.lime, z: 7 }); snd.shutter(0, .4); },
  shot(e) { if (MOVES[e.move].shot.ball) { fx.rift(e.x, .7, e.z, .9); snd.swing(2); snd.glass(.7); shake(.2); return; } const big = MOVES[e.move].lv > 2; fx.muzzle(e.x, 1.05, e.z, e.dx, e.dz, big); snd.shot(big); shake(big ? .6 : .22); acts[e.id].thump = 1.4; if (big && !e.id) buzz(40); },
  reflect(e) { fx.crash(e, true); fx.gust(e.x, 1, e.z, Math.atan2(-e.dx, -e.dz), false); snd.parry(); snd.wind(false); shake(.35); tag(e, 'ส่งกลับ!', 1); },
  absorb(e) { fx.crash(e, true); snd.block(); tag(e, 'ปัดทิ้ง', 1); },
  boxset(e) { fx.land({ ...e, f: 12 }); snd.land(11); shake(.3); acts[e.id].thump = 1; },
  pulse(e) { fx.pulse(e.x, e.z, PULSE); snd.bass(.85); acts[e.id].thump = 1.5; if (Math.hypot(w.f[0].x - e.x, w.f[0].z - e.z) < 4) shake(.26); },
  boxback(e) { fx.pulse(e.x, e.z, 1); snd.back(); }, boxhome(e) { snd.grab(); acts[e.id].thump = .8; },
  boxhit(e) { fx.hit({ ...e, move: 'j', lv: 2, react: 'gut' }); snd.hit(2); shake(.25); tag(e, 'ตีลำโพงกลับไป', e.id ? 0 : 1); },
  concert(e) { const f = w.f[e.id]; hitAt.set(f.x, 1.6, f.z); snd.shot(true); shake(.7); fx.lines.v = 1.1; fx.lines.fall = 2; flashFrames([[1, 60]]); call(e.id ? 'โดดให้ตรงจังหวะ!' : 'คอนเสิร์ต!', 1); },
  beat(e) { fx.pulse(0, 0, span(w), true); snd.bass(e.last ? 1.4 : 1.1); acts[e.id].thump = 1.8; shake(e.last ? .7 : .45); buzz(e.last ? 40 : 18); if (e.last) { const f = w.f[e.id]; hitAt.set(f.x, .5, f.z); flashFrames([[-1, 55]]); } },
  flash(e) { fx.flash(e.x, 1.36, e.z, e.dx, e.dz, 6.6); snd.flash(); shake(.3); acts[e.id].thump = 1.6; },
  stamp(e) { fx.stamp(e.x, e.z); snd.freeze(); tag({ x: e.x, y: 1.5, z: e.z }, e.to ? 'ตรึงเงาได้' : 'เงาโดนตรึง กลับไปแตะเพื่อล้าง', e.to ? 1 : 0); },
  pull(e) { fx.pull(new V(e.x, e.y + 1, e.z), new V(e.x2, 1, e.z2)); fx.stamp(e.x2, e.z2, true); snd.rewind(); if (!e.hot) snd.hit(1); shake(.35); acts[e.to].flash = 1; if (!e.to) buzz(20); },
  wash(e) { fx.stamp(e.x, e.z, true); snd.charged(); tag({ x: e.x, y: 1.2, z: e.z }, 'ล้างเงาแล้ว', e.id ? 0 : 1); }, fade(e) { fx.stamp(e.x, e.z, true); }, click() { snd.shutter(0, .5); }, reload(e) { snd.film(); if (!e.id) tag({ x: w.f[0].x, y: 1.4, z: w.f[0].z }, 'ฟิล์มเต็ม', 1); },
  cut(e) { fx.stamp(e.x, e.z); fx.dust(e.x, e.z, 5, 3, .2); snd.shutter(); },
  boom(e) { fx.burst(e.x, e.z, 2.2); snd.flash(true); shake(.5); tag({ x: e.x, y: 1.4, z: e.z }, 'ป้ายหลอก!', e.id ? 0 : 1); },
  pose(e) { const f = w.f[e.id]; hitAt.set(f.x, 1.7, f.z); acts[e.id].thump = 2; fx.lines.v = 1.1; fx.lines.fall = 2; snd.flash(true); snd.beep(); shake(.6); flashFrames([[-1, 60]]); call('3'); if (e.id) tag({ x: w.f[0].x, y: 1.4, z: w.f[0].z }, 'ออกห่างแล้วกลับมาแตะเงา!', 0); },
  count(e) { if (e.n) { call(e.n); snd.beep(); return; } snd.beep(1); snd.flash(true); fx.burst(0, 0, span(w)); flashFrames([[1, 60]]); shake(.7); call('แชะ!'); },
  port(e) { fx.rift(e.x, 1, e.z, .8); fx.rift(e.x2, 1, e.z2, .8); snd.glass(.4); },
  slip() { snd.fall(); }, grab(e) { snd.grab(); shake(.3); fx.dust(e.x, e.z, 4, 2, .18); if (!e.id) tag({ x: e.x, y: .6, z: e.z }, 'คว้าขอบทัน! ครั้งหน้าร่วงจริง', 0); },
  shrink() { snd.warn(); call('สนามกำลังแคบ', 1); },
  go() { snd.bell(); call('สู้!'); },
  out(e) { if (ffa()) { const f = w.f[e.id]; if (e.how === 'fall') { snd.land(12); if (!e.id) { shake(.5); buzz(60); } } if (!last2()) call(e.id ? WHO[e.id].name + 'ตกรอบ' : 'คุณตกรอบ', 1); else if (e.how === 'fall') call('ตกฉาก!'); return; } if (e.how === 'fall') { snd.land(12); shake(.5); buzz(60); call('ตกฉาก!'); } },
  round(e) { after = e.winner < 0 ? 90 : 170; snd.bell(2); },
  hit(e) {
    const lv = e.lv, d = acts[e.to], th = TH(e.move, e.id);
    hitAt.set(e.x, e.y, e.z); fx.hit(e); snd.hit(lv, e.combo); if (th === 1 && lv > 1) snd.glass(lv > 2 ? 1 : .55, .02); if (th === 2 && lv > 1) snd.wind(false); if (th === 3) snd.bass(.35 + lv * .15);
    KV(e.move, e.id)?.hit?.(VK, e); if (e.move === 'g3' && th === 1) snd.mark(); buzz(e.to && e.id ? 0 : [0, 12, 26, 48, [60, 30, 90]][lv]);
    d.flash = [0, .7, 1, 1.2, 1.4][lv] * fx.pale; d.jolt(e.react === 'gut' ? 7 : -9 - lv * 3, e.react === 'headL' ? 10 : e.react === 'headR' ? -10 : 0); d.squash = e.up && e.react === 'launch' ? -.10 : .05 * lv;
    if (moving() && lv > 1) { shake([0, 0, .35, .7, .85][lv]); if (lv > 2) C.kickV.set(e.dx, e.react === 'launch' ? .4 : 0, e.dz).multiplyScalar(lv > 3 ? 4.4 : 3.4); }
    if (lv === 3) { if (e.move !== 'kite_big' || !w.f[e.id]?.odd) { flashFrames([[1, 55]]); fx.lines.v = 1.15; fx.lines.fall = 2.3; } fx.crack(e.x, e.z, 1.5); }
    if (lv === 4) { flashFrames([[1, 62]], true); fx.lines.v = 1.5; fx.lines.fall = 1.3; const end = !ffa() || last2(); slow.wait = e.stop / HZ; slow.hold = end ? .62 : .22; C.zoom = moving() ? end ? 1 : .4 : 0; C.focus.copy(hitAt); call('น็อก!', 0, 420); }
    if (e.to === 0) drillCount(false); if (e.id === 0) count(e);
  },
};
// เหตุการณ์ของของรุ่นใหม่ชื่อขึ้นต้นด้วยชื่อของ เช่น kite.bolt   jump: 1 = มีคนย้ายที่ทันที ไม่ต้องไหลภาพตาม
const fire1 = e => { fx.crowd ||= () => w.f; fx.from = e; talk = !LOOK || !ffa() || ALL.has(e.type) || [e.id, e.to, e.a, e.b].includes(0); const d = e.type.indexOf('.'); if (e.type.startsWith('odd.')) return ODD_EV[e.type.slice(4)]?.(VK, e); if (d < 0) { if (eventForm(e, w)?.(VK, e) !== true) EV[e.type]?.(e); } else viewOf(e.type.slice(0, d), e.id)?.ev?.[e.type.slice(d + 1)]?.(VK, e); fx.from = null; talk = true; }, fire = e => { stage.v?.on?.(e, w); manaView.on(e); return mine(e) ? fire1(e) : quiet(() => fire1(e)); };
// ภาพเฉพาะของฉากที่กำลังเล่น
const stage = { id: '', v: null, all: {} };
function setStage() {
  if (stage.id === w.map) return; stage.v?.show(false); stage.v = null; const id = stage.id = w.map; if (!MAP_VIEWS[id]) return; const use = v => { stage.all[id] = v; if (stage.id === id) { stage.v = v; v.show(true); } }; if (stage.all[id]) return use(stage.all[id]);
  MAP_VIEWS[id]().then(m => use(stage.all[id] || new m.View(Object.assign(Object.create(VK), { scene, zones })))).catch(e => console.error('โหลดภาพฉากไม่ได้', e));
}
const JUMPS = { steal: 1, hit: 1, swap: 1, rift: 1, port: 1, grab: 1, reset: 1, ballswap: 1, traded: 1 }, told = { fake: 0, snap: 0 }, fakeTip = e => { if (playing && !e.id && told.fake++ < 4) tag({ x: e.x, y: e.y + 1.5, z: e.z }, 'กดสกิลอีก = สลับร่าง', 1); }; // คำบอกปุ่มขึ้นแค่สี่ครั้งแรก

/* ---------- ป้ายบนจอ ---------- */
let comboT, last_ = {};
function pop(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function count(e) { if (e.combo < (LOOK ? 3 : 2)) return; const c = $('combo'); $('n').textContent = e.combo; c.style.setProperty('--tilt', (Math.random() * 8 - 8).toFixed(1) + 'deg'); pop(c, 'pop'); clearTimeout(comboT); comboT = setTimeout(() => c.classList.remove('pop'), 1300); }
// คำเตือนที่เกี่ยวกับตัวเราโดยตรง (ฉากกำลังเล็งเรา) ชนะข้อความอื่นทั้งหมดครู่หนึ่ง ข้อความกลางจอรอขึ้นทีหลัง   จบยกแล้วไม่ต้องรอ
let urgent = 0, later = null;
function warn(e, text) { urgent = 0; word.t = 0; talk = true; tag(e, text, 0); $('tag').style.animationDuration = '1.3s'; $('call').classList.remove('pop'); tagT = urgent = 1.3; }
function call(text, small = 0, delay = 0) { if (urgent > 0 && w.phase === 'fight') { later = [text, small, delay]; return; } if (LOOK && urgent <= 0) { tagT = 0; $('tag').classList.remove('pop'); } const c = $('call'); c.textContent = text; c.classList.toggle('small', !!small); c.style.animationDelay = delay + 'ms'; pop(c, 'pop'); word.t = 1.3 + delay / 1000; word.at = null; c.style.fontSize = ''; const wide = c.offsetWidth / (innerWidth - 28); if (wide > 1) c.style.fontSize = parseFloat(getComputedStyle(c).fontSize) / wide + 'px'; /* จอแคบ คำยาวย่อให้พอดี */ word.w = c.offsetWidth / 2; word.h = c.offsetHeight * .38;
  word.no = ['open', 'stick', 'atk', 'skill', 'guard', 'jump', 'ult', ...$('combo').classList.contains('pop') ? ['combo'] : []].map($).concat([...$('foes').children]).map(q => q.getBoundingClientRect()).filter(q => q.width); }
// คำใหญ่กลางจอไม่บังคนสู้ ปุ่ม หรือป้ายพลัง: เลือกที่ว่างใกล้ที่เดิมที่สุด แล้วอยู่ตรงนั้นจนกว่าจะมีคนเดินมาชน
const word = { t: 0, at: null, no: [], w: 0, h: 0 }, lap = (x, y, q, m = 0) => Math.max(0, Math.min(x + word.w, q.right + m) - Math.max(x - word.w, q.left - m)) * Math.max(0, Math.min(y + word.h, q.bottom + m) - Math.max(y - word.h, q.top - m));
function seat(dt) {
  if (word.t <= 0) return; word.t -= dt; const W = innerWidth, H = innerHeight, top = ($('open').getBoundingClientRect().bottom || H * .15) + 4 + word.h, men = w.f.flatMap((f, i) => { if (f.out) return []; const s = seen[i]; pos.set(s.x, s.y, s.z).project(cam); const x = (1 + pos.x) * W / 2, b = (1 - pos.y) * H / 2; pos.set(s.x, s.y + 1.95, s.z).project(cam); const t = (1 - pos.y) * H / 2, k = (b - t) * .27; return [{ left: x - k, right: x + k, top: t, bottom: b }]; });
  const cost = (x, y, m) => men.reduce((a, q) => a + lap(x, y, q, m), 0) * 4 + word.no.reduce((a, q) => a + lap(x, y, q, 2), 0) * 6 + Math.hypot((x - W / 2) * .6, y - H * .26) * 3;
  if (!word.at || men.some(q => lap(word.at[0], word.at[1], q))) { let best = 1e9; const was = word.at; for (let y = top; y < H * .8; y += 12) for (let x = word.w + 8; x <= W - word.w - 8; x += Math.max(12, W / 40)) { const c = cost(x, y, 22) + (was ? Math.hypot(x - was[0], y - was[1]) : 0); if (c < best) { best = c; word.at = [x, y]; } } }
  if (word.at) $('call').style.transformOrigin = `${(clamp((word.at[0] - word.w - 8) / Math.max(1, W - 2 * word.w - 16), 0, 1) * 100).toFixed(0)}% 50%`, $('call').style.translate = `calc(${word.at[0].toFixed(0)}px - 50%) calc(${word.at[1].toFixed(0)}px - 50%)`;
}
const tagP = new V(); let tagT = 0, tagW = 0, tagX = 0, tagY = 0, keep = null;
// ปุ่มกับก้านที่เห็นอยู่ตอนนี้ เผื่อขนาดคำแล้ว: จุดกลางคำต้องไม่ตกในกรอบไหนเลย
const pads_ = h => ['stick', 'atk', 'skill', 'guard', 'jump', 'ult'].map(k => $(k).getBoundingClientRect()).filter(q => q.width).map(q => [q.left - tagW, q.right + tagW, q.top - h, q.bottom + h]);
// จุดว่างที่ใกล้ (x, y) ที่สุดในกรอบ x0..x1, y0..y1
function vacant(x, y, x0, x1, y0, y1) {
  const free = (a, b) => a >= x0 && a <= x1 && b >= y0 && b <= y1 && !keep.some(k => a > k[0] && a < k[1] && b > k[2] && b < k[3]); if (free(x, y)) return [x, y];
  let best = [x, y], far = 1e9; for (const a of [x, ...keep.flatMap(k => [k[0], k[1]])]) for (const b of [y, ...keep.flatMap(k => [k[2], k[3]])]) { const d = Math.hypot(a - x, b - y); if (d < far && free(a, b)) { far = d; best = [a, b]; } } return best;
}
// ลุคใหม่: บนสนามมีคำลอยทีละคำ (คำกลางจอขึ้นอยู่ คำลอยไม่ขึ้น คำเตือนชนะเสมอ) และหายในครึ่งวินาที   คำบอกปุ่มอยู่นานกว่าให้อ่านทัน
function tag(e, text, good) { if (urgent > 0 && w.phase === 'fight' || LOOK && (word.t > .15 || !talk || far) && w.phase === 'fight') return; const len = LOOK ? /กด/.test(text) ? 1 : .55 : .75; $('tag').style.animationDuration = LOOK ? len + 's' : ''; tagP.set(e.x, (e.y || 1) + .75, e.z); tagT = len; const g = $('tag'); g.textContent = text; g.dataset.good = good; pop(g, 'pop'); tagW = g.offsetWidth * .62 + 8; keep = null; } // ครึ่งความกว้างเผื่อตอนเด้งใหญ่สุด
// แตะหน้าเว็บเฉพาะตอนค่าเปลี่ยน
const put = (k, v, fn) => { if (last_[k] !== v) { last_[k] = v; fn(v); } };
function hud() { manaView.hud(w, put, ffa());
  // สามตาแรกบอกเรื่องขีดก่อน แล้วค่อยเป็นคำบอกของฉาก   ห้องล่าที่มีกฎพิเศษใช้ที่ตรงนี้บอกกฎอยู่แล้ว
  const teach = w.mana && opt.mp < 3 && w.round === 1 && !(mode === 'hunt' && room.laws.length), say = (w.odd && w.round < 3 && (w.f[1].odd ? ODDS[w.f[1].item].foe : w.f[0].odd ? (w.round > 1 && ODDS[w.f[0].item].use2 || ODDS[w.f[0].item].use) : '')) || mapOf(w).say || ''; // ของเพี้ยนบอกตอนเริ่มยกว่าเจออะไร put('taught', w.phase, v => { if (v === 'fight' && !w.practice && w.round === 1 && opt.mp < 9) { opt.mp++; save(); } });
  put('map-say', w.phase === 'ready' || !w.practice && w.time < 100 ? teach && (w.phase === 'ready' || !say) ? 'สกิลใช้ขีดเหลือง ต่อยโดนได้ขีดคืน' : say : '', v => { $('map-say').textContent = v; $('map-say').hidden = !v; });
  if (ffa()) put('gone', w.f[0].out || watching(), v => { $('watch').hidden = !v; $('skip').hidden = net.on; $('watch-t').textContent = watching() ? 'ตาหน้าคุณได้เล่น' : net.on ? 'ตกรอบแล้ว ดูต่อจนจบยก' : 'ดูต่อได้ หรือ'; $('hud').dataset.out = v ? 1 : 0; });
  if (w.f.length > 4 && (w.f[0].out || watching()) && w.phase !== 'over') put('eye', crew.eye, v => { $('watch-t').textContent = `กำลังดู${WHO[v].name} แตะจอเพื่อเปลี่ยนคน` + (watching() ? ' ตาหน้าคุณได้เล่น' : net.on ? '' : ' หรือ'); });
  w.f.forEach((f, i) => {
    if (i && ffa()) return crew.hud(f, i, w.wins[i], put);
    put('hp' + i, mode === 'hunt' && i ? Math.round(f.hp / room.hp * 100) : f.hp, v => { $('hp' + i).style.width = v + '%'; $('lag' + i).style.width = v + '%'; $('bar' + i).setAttribute('aria-valuenow', v); });
    put('ul' + i, Math.round(f.ult), v => { $('ul' + i).style.width = v + '%'; $('ug' + i).dataset.full = v >= 100 ? 1 : 0; if (!i) { pads.ult.dataset.ready = v >= 100 ? 1 : 0; if (w.f.length > 4) survey(); $('ready').hidden = v < 100; } });
    put('it' + i, skinOf(f.item, i) + (f.odd ? '~' : ''), v => { $('it' + i).textContent = f.odd ? ODDS[f.item].name : ITEMS[f.item].name + (v === f.item ? '' : ' ✦'); $('it' + i).classList.toggle('it-odd', !!f.odd); }); // ร่างใหม่ยังขึ้นชื่อเดิม คู่ต่อสู้จะได้รู้ว่าเจออะไร
    put('wn' + i, w.wins[i], v => { $('wn' + i).dataset.n = v; $('wn' + i).setAttribute('aria-label', `ชนะ ${v} ยก`); });
    put('ck' + i, f.item, v => { $('ch' + i).dataset.k = v; }); put('ch' + i, f.item === 'umb' ? f.charge : f.item === 'cam' ? f.film : viewOf(f.item, i)?.pips?.(f) ?? -1, v => { const c = $('ch' + i); c.hidden = v < 0; c.dataset.n = v; });
  });
  const V_ = verbOf(w, w.f[0]); put('verb', V_ ? V_.word : 'ตี', v => { pads.atk.textContent = v; pads.atk.dataset.thing = v === 'ตี' ? '' : V_.id === 'dr_g' ? 'near' : 'held'; });
  put('clock', w.practice || closing(w)[0] > 36000 ? '' : mode === 'hunt' && room.cap ? Math.max(0, Math.ceil((room.cap - w.time) / HZ)) : nextClose(w) ? Math.ceil((nextClose(w) - w.time) / HZ) : 'แคบ', v => { $('clock').textContent = v; });
}

/* ---------- โหมดฝึก ---------- */
const NEED = { counter: 10, moves: 20 };
function startDrill(kind) {
  mode = kind; drill = { kind, n: 0, ok: 0, list: [], wait: 60, left: 0, open: false, done: false }; brain = newBrain();
  if (kind === 'moves') { const s = SLOTS.filter(([k]) => ITEMS[w.f[0].item].slots[k]).map(x => x[0]); while (drill.list.length < 20) drill.list.push(...s.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1])); drill.list.length = 20; }
  // ได้ของใหม่: ไล่ลองเฉพาะท่าของชิ้นนั้น ทีละท่า ไม่จับเวลาและไม่นับพลาด
  if (kind === 'try') { const it = w.f[0].item; drill.list = SLOTS.map(x => x[0]).filter(k => ITEMS[it].slots[k] && !isBase(it, k)); }
  $('drills').hidden = kind === 'try'; $('then').hidden = kind !== 'try'; $('then').dataset.done = 0;
  for (const b of document.querySelectorAll('#drills button')) b.setAttribute('aria-pressed', b.dataset.k === kind);
  task();
}
function task(note = '') {
  const d = drill; if (!d) return; const s = $('task'), sub = $('sub');
  if (d.kind === 'still') { s.textContent = 'ลองท่าได้ตามใจ'; sub.textContent = 'หุ่นยืนนิ่ง พลังไม่ลด ขีดเหลืองหมดก็ต่อยหุ่นเติม กดหยุดเพื่อดูว่าแต่ละท่าทำอะไร'; return; }
  if (d.kind === 'try') { const it = ITEMS[w.f[0].item], k = d.list[d.n]; s.textContent = d.done ? 'ลองครบทุกท่าแล้ว!' : slotName(k); sub.textContent = d.done ? 'เล่นกับหุ่นต่อได้ หรือเอาไปใช้จริงเลย' : `${note}${MOVES[it.slots[k]].name} (ท่าที่ ${d.n + 1} จาก ${d.list.length})`; if (!d.done) sub.insertAdjacentHTML('beforeend', ' ' + pipsOf(slotCost(w.f[0].item, k), false)); if (!d.done) sub.append(...slotTip(w.f[0].item, k).map((t, i) => Object.assign(document.createElement('span'), { textContent: t, className: i ? 'when' : 'what' }))); return; }
  if (d.done) { s.textContent = `ได้ ${d.ok} จาก ${NEED[d.kind]}`; sub.textContent = `เกณฑ์ผ่านคือ ${d.kind === 'moves' ? 18 : 6} ขึ้นไป` + (d.kind === 'counter' && opt.lag !== 100 ? ' โดยตั้งเน็ตหน่วง 100 ms' : ''); return; }
  if (d.kind === 'counter') { s.textContent = 'กัน + สกิล ตอนบอตง้าง'; sub.textContent = `${note}สวนได้ ${d.ok} จาก ${d.n} (ครบ 10 ครั้งแล้วจบ)`; return; }
  const k = d.list[d.n]; s.textContent = SLOTS.find(x => x[0] === k)[1]; sub.textContent = `${note}ข้อ ${d.n + 1} จาก 20 ถูกแล้ว ${d.ok}`;
}
function answer(ok) { const d = drill; if (!d || d.done) return; d.n++; if (ok) d.ok++; d.open = false; d.pend = 0; d.wait = 45; if (d.kind === 'try') { if (d.n >= d.list.length) { d.done = true; $('then').dataset.done = 1; snd.end(true); } else snd.parry(); return task('ใช่เลย! ต่อไป '); } if (d.n >= NEED[d.kind]) { d.done = true; snd.end(d.ok >= (d.kind === 'moves' ? 18 : 6)); } task(ok ? 'ถูก! ' : 'พลาด '); }
function drillCount(ok) { if (drill?.kind === 'counter' && drill.open) answer(ok); }
function drillSwing(e) {
  const d = drill; if (!d || d.done) return;
  if (d.kind === 'counter') { if (e.id === 1 && MOVES[e.move].kind === 'skill') d.open = true; return; }
  if (d.kind === 'try') { if (e.id === 0 && e.move === ITEMS[w.f[0].item].slots[d.list[d.n]]) answer(true); return; }
  if (d.kind !== 'moves' || e.id !== 0 || !d.open || MOVES[e.move].sub) return;
  const k = d.list[d.n], want = ITEMS[w.f[0].item].slots[k]; if (w.f[0].box) return;
  if (k === 'hold' && e.move === MOVES_HOLD_FROM(want)) { d.pend = 18; return; }
  answer(e.move === want);
}
const MOVES_HOLD_FROM = id => Object.keys(MOVES).find(k => MOVES[k].hold === id);
function drillTick() {
  if (drill && drill.kind !== 'still' && w.mana) for (const f of w.f) if (!busy(f)) brim(f); // บทฝึกไม่มีวันขีดหมด: ยืนเฉยๆ ก็เต็ม แต่ยังเห็นว่าท่าไหนใช้เท่าไร
  const d = drill; if (!d || d.done) return;
  if (d.kind === 'moves' || d.kind === 'try') {
    const f = w.f[0], o = w.f[1];
    if (d.open) { if (d.pend > 0 && --d.pend === 0) return answer(false); if (--d.left <= 0) { if (d.kind === 'try') { d.open = false; d.wait = 1; } else answer(false); } return; }
    if (d.wait > 0) { d.wait--; return; }
    if (!['idle', 'walk', 'run'].includes(f.st) || !['idle', 'walk'].includes(o.st)) return;
    const k = d.list[d.n]; f.ult = k === 'ult' ? 100 : 0; o.shade = k === 'hold' && f.item === 'cam' ? { x: 0, z: 0, face: o.face, t: 0, len: 480, by: 0, arm: 0, hot: 0 } : null; if (o.shade) EV.stamp({ to: 1, x: 0, z: 0 }); f.film = 3; f.k = KITS[f.item]?.state?.() ?? null; if (k === 'hold') KITS[f.item]?.drill?.(f, o); f.cut = f.fake = f.snap = w.photo = null; f.box = null; w.shots = []; w.gates = w.storm = w.beat = null; d.open = true; d.left = (d.kind === 'try' ? 8 : 5) * HZ + Math.round(opt.lag * .06); if (d.kind !== 'try') task();
  }
}

/* ---------- วัดความลื่น ---------- */
const perf = { t: 0, n: 0, low: 0, win: 0, wn: 0, bad: 0 };
function measure(dt) {
  if (dt > .25) return;
  perf.t += dt; perf.n++; perf.win += dt; perf.wn++;
  if (perf.win < .5) return;
  const f = perf.wn / perf.win; if (f < 50) perf.low += perf.win; perf.win = perf.wn = 0;
  if (ffa()) { perf.bad = f < 57 ? perf.bad + 1 : Math.max(0, perf.bad - .5); if (perf.bad >= (w.f.length > 4 ? 3 : 5)) { perf.bad = 0; slim(ease.k + 1); } return; }
  // เครื่องเริ่มไม่ไหว: ลดความละเอียดก่อน แล้วค่อยลดจำนวนประกาย ไม่แตะจังหวะต่อสู้
  perf.bad = f < 54 ? perf.bad + 1 : Math.max(0, perf.bad - .5);
  if (perf.bad >= 4) { perf.bad = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .25); size(); } else fx.q = Math.max(.4, fx.q - .2); }
}

// ตะลุมบอนแล้วเครื่องไม่ไหวราว 2 วินาทีครึ่ง ลดทีละขั้นตามลำดับนี้: ประกายของคู่อื่น -> ความละเอียด -> ประกายทั้งหมด
// ลูกศรเตือน วงบนพื้น และแสงตอนง้างไม่อยู่ในรายการนี้   กลับไปสู้สองคนเมื่อไรคืนค่าเดิม
const ease = { k: 0, was: null }, STEPS = [[.5, 9, 1], [.85, 9, 1], [.85, 1.5, 1], [.85, 1.5, .7], [.95, 1.25, .5], [.95, 1, .4]];
function slim(k) { ease.k = Math.min(STEPS.length - 1, k); ease.was ||= { ratio, q: fx.q }; const [thin, r, q] = STEPS[ease.k], to = Math.min(ease.was.ratio, r); fx.thin = thin; fx.q = Math.min(ease.was.q, q); if (to !== ratio) { ratio = to; size(); } }
function plump() { if (!ease.was) return; fx.q = ease.was.q; if (ratio !== ease.was.ratio) { ratio = ease.was.ratio; size(); } ease.was = null; }

/* ---------- กล้อง ---------- */
// ไม่หมุนตามคน ไม่ลอยตามโดด ไม่เอียง   จอดนิ่งจนกว่ามีคนจะหลุดกรอบ แล้วเลื่อนครั้งเดียว (steady.js)
let tick0 = 0, round0 = 0;
function camera(dt, p, d) {
  // คนที่ตกหรือลอยสูง กล้องไม่ต้องตามจนอีกคนหลุดจอ
  const ride = ffa() || demo ? null : w.f.map((f, i) => viewOf(f.item, i)?.lean?.(f, w)).find(Boolean), aboard = q => ride?.some(i => seen[i] === q), lim = q => { const [x, z] = eyes.inside(w, q.x, q.z, aboard(q) ? w.R * .32 : -.8); return { x, y: clamp(q.y, -.6, 2.6), z }; }, many = ffa(), V_ = stage.v, up = V_?.lift || 0, back = (V_?.back || 0) + (w.storm ? 1.5 : 0), law = opt.calm || !playing ? CALM : many ? w.f.length > 4 ? CROWD : MANY : LAW;
  p = lim(p); d = lim(d); if (w.f[0].out) p = { ...d }; if (w.f[1].out) d = { ...p };
  let want, short; if (many) { cam.updateMatrixWorld(); want = crew.frame(w, seen.map(lim), cam, document.body.classList.contains('touch') && !w.f[0].out, watching()); const tx = Math.tan(20 * Math.PI / 180) * cam.aspect, y = want.at.y; want = { at: { ...want.at, y: .9 }, dist: want.dist, y: (y - .9) / want.dist }; short = s => crew.room && s.d ? crew.holds(s, want.y, cam, w.f[0].out) ? 0 : 1e9 : want.dist + Math.abs(s.x - want.at.x) / (tx * .92) + Math.abs(s.z - want.at.z) * 1.15; }
  else { if (ride) C.low = 1; const low = !!C.low; want = ride && rig.set ? lean([p, d], cam.aspect, rig.set) : pair([p, d], cam.aspect, demo ? LAW : law); short = s => need({ ...s, y: want.at.y }, [p, d], cam.aspect, 1, low); }
  if (w.tick < tick0 - 30 || w.round !== round0) rig.cut(); tick0 = w.tick; round0 = w.round; // เริ่มยกใหม่ = ตัดภาพ
  if (!rig.set) C.low = 0; const spot = rig.set?.z; want.dist += back; const rush = rig.now && (many ? crew.losing(seen[crew.eye || 0], cam) : short(rig.now) + back > rig.now.d * 1.04), n = rig.step(dt, want, q => short(q) + back, { law, tall: cam.aspect <= 1, rush, cap: w.f.some((f, i) => viewOf(f.item, i)?.glide?.(f)) ? (rig.now?.d || 0) * (cam.aspect > 1 ? .80 : .33) * (opt.calm ? .5 : 1) : 0, still: w.phase === 'over' });
  if (!ride && rig.set.z !== spot) C.low = 0; // จอดที่ใหม่แล้ว กลับไปใช้กรอบปกติ
  C.at.set(n.x, n.y + (want.y || 0) * n.d + up - (demo ? demo.low : 0), n.z); C.dist = n.d; C.yaw = 0; C.tilt = many ? TILT : PITCH;
  // น็อก: ขยับเข้าไปนิดเดียวแบบนุ่ม
  C.zoom = slow.hold > 0 || slow.wait > 0 ? C.zoom : Math.max(0, C.zoom - dt * 1.6); C.near = lerp(C.near || 0, C.zoom > .5 ? 1 : 0, damp(3.2, dt)); C.at.lerp(C.focus, C.near * .22); C.dist *= 1 - C.near * .12;
  // จอนอนแบบสัมผัส: ของที่พาคนไปอยู่หลังปุ่มขวาล่าง ขอให้กล้องเบี่ยงได้ (0-1)   ท่าใหญ่ที่ภาพอยู่บนฟ้า ขอให้เงยได้
  const ask = k => !many && !opt.calm && cam.aspect > 1.2 ? Math.max(0, ...w.f.map((f, i) => viewOf(f.item, i)?.[k]?.(f, w, cam) || 0)) : 0;
  C.aside = lerp(C.aside || 0, document.body.classList.contains('touch') ? ask('aside') : 0, damp(2.5, dt)); if (C.aside > .01) { C.at.x += C.dist * .15 * C.aside; C.at.y -= C.dist * .035 * C.aside; C.dist *= 1 + .10 * C.aside; } C.sky = lerp(C.sky || 0, ask('sky'), damp(2.2, dt));
  // หมัดหนัก: ภาพโดนผลักไปทางหมัดแล้วเด้งกลับ เลื่อนตรงๆ ไม่หมุน   สั่นเบาและจบในหนึ่งในห้าวินาที
  if (!moving()) { C.trauma = 0; C.kick.set(0, 0, 0); C.kickV.set(0, 0, 0); } C.trauma = Math.max(0, C.trauma - dt * 3.4); C.kickV.addScaledVector(C.kick, -240 * Math.min(dt, .03)).multiplyScalar(Math.exp(-15 * dt)); C.kick.addScaledVector(C.kickV, Math.min(dt, .03));
  const s = C.trauma * C.trauma * .09, wave = (k, f) => (Math.sin(time * f + k) + Math.sin(time * f * 1.71 + k * 2.3)) * .5, D = C.dist;
  cam.position.set(C.at.x, C.at.y + C.tilt * D, C.at.z + D); cam.up.set(0, 1, 0); cam.lookAt(C.at.x, C.at.y + .02 + D * .085 * C.sky, C.at.z); cam.position.add(C.kick);
  if (s > 1e-5) cam.position.addScaledVector(pos.setFromMatrixColumn(cam.matrix, 0), wave(1, 71) * s).addScaledVector(pos.setFromMatrixColumn(cam.matrix, 1), wave(4, 83) * s);
  cam.updateMatrixWorld();
}

/* ---------- หนึ่งเฟรม ---------- */
let last = 0; const pos = new V(), vel = new V(), zero = new V(), pts = Array.from({ length: fx.TN }, () => new V());
const COL = [['#ffc526', '#ff7a1f'], ['#b780ff', '#7a35f0'], ['#4fe3d2', '#1fb6cf'], ['#ff9a4e', '#ff3d86'], ['#c8ff4a', '#18b85a']];
// เอฟเฟกต์ที่เล่นตามเวลาในท่า ไม่ต้องรอให้โดนใคร
function moveFx(f, a) {
  fx.from = f;
  const m = MOVES[f.move], id = f.move, t = f.t, th = TH(id, f.id), kv = KV(id, f.id); viewOf(f.item, f.id)?.tick?.(VK, f, a);
  if (kv && f.st === 'atk' && !f.stop) kv.move?.(VK, f, a, t, id);
  const fist = () => a.fistAt(pos, id, t, zero, f.id);
  if (f.st === 'atk' && !f.stop && !f.landed) {
    if (m.from > 16 && !m.air && !m.quiet && t > 3 && t < m.from - 2) fx.gather(fist(), t / m.from, th, kv?.tint);
    if (m.from > 16 && !m.air && !m.quiet && t === m.from - 7) { const p = fist(); fx.charge(p, ...kv ? kv.tint : [[fxC.white, fxC.white], [fxC.lilac, fxC.violet], [fxC.aqua, fxC.teal], [fxC.pink, fxC.orange], [fxC.lime, fxC.green]][th]); snd.ping(); }
    if (id === 'cj' && t === 4) { fx.charge(fist(), fxC.white, fxC.lime); snd.beep(); } if (id === 'cb' && t % 2 === 0) fx.add({ k: 'frame', p: new V(f.x, f.y + 1, f.z), w: .5, h: .7, w1: .2, h1: .3, life: .26, rot: t * .2, ca: t % 4 ? fxC.lime : fxC.white, cb: fxC.green, z: 6 }); if (id === 'cl' && t > 6 && t < m.from && t % 5 === 0) snd.hat(.1); if (id === 'cp2' && t === 4) { fx.burst(f.x, f.z, 2.1); snd.flash(); a.thump = 1.6; } if (id === 'cd' && t > 9 && t < 25 && t % 3 === 0) fx.dust(f.x, f.z, 2, 2.4, .2);
    if (id === 'gs' && t === m.from && !kv) { fx.rift(f.x + Math.sin(f.face) * 1.3, 1.15, f.z + Math.cos(f.face) * 1.3, .8); snd.swing(2); }
    if ((id === 'us' || id === 'uS') && t === m.from) { if (f.odd) for (const a of id === 'uS' ? [0, 2.1, 4.2] : [0]) fx.gust(f.x + Math.sin(f.face + a) * 3.2, 1.1, f.z + Math.cos(f.face + a) * 3.2, f.face + a + Math.PI, false); else fx.gust(f.x, 1.1, f.z, f.face, id === 'uS'); snd.pop(); snd.wind(id === 'uS'); shake(id === 'uS' ? .5 : .25); }
    if (id === 'sh' && t < m.from) { a.thump = Math.max(a.thump, t / m.from * (t % 8 < 2 ? 1.3 : .3)); if (t % 8 === 0) { snd.hat(.06 + t * .004); fx.add({ k: 'ring', p: new V(f.x, .05, f.z), mode: 'ground', w: 1.6, h: 1.6, w1: .5, h1: .5, life: .2, ca: fxC.white, cb: fxC.pink, z: 1 }); const q = fist(), S = .25 + t / m.from * .75; fx.add({ k: 'eq', p: q, w: S * 1.3, h: S * 1.3, w1: S * .7, h1: S * .7, life: .16, rot: Math.random() * 6, ca: fxC.pink, cb: fxC.orange, z: 7, pull: .3 }); } if (t > 30) shake(.16); }
    if (id === 'sp2' && t === 4) { fx.howl(f.x, f.z); snd.howl(); a.thump = 1.6; } if (id === 'sp' && t === 3) { snd.hat(.25); a.thump = 1; }
    if (id === 'sd' && t > 11 && t % 2 === 0) fx.smokeTrail(f.x, f.y + 1.4, f.z);
    if (id === 'up2' && t === 4) { fx.gust(f.x, 1.0, f.z, 0, true); snd.wind(false); }
    if ((id === 'up' && t === 3) || (id === 'uf' && t === 9) || (id === 'ur' && t === 11)) snd.pop();
    if (id === 'up' && t < 18 && t % 5 === 0) fx.add({ k: 'brush', p: new V(f.x + Math.sin(f.face) * .8, 1.1, f.z + Math.cos(f.face) * .8), n: new V(Math.sin(f.face), 0, Math.cos(f.face)), mode: 'wall', w: .8, h: .8, w1: 1.05, h1: 1.05, life: .25, ca: fxC.white, cb: fxC.teal, z: 7 });
    if (id === 'uf' && t > 10 && t % 6 === 0) { fx.swirl(f.x, Math.max(.1, f.y * .3), f.z, 1.6, .4); if (t % 18 === 0) snd.wind(false); }
    if (id === 'ur' && t > 11 && t < m.to) { if (t % 3 === 0) fx.dust(f.x, f.z, 2, 2.5, .24, f.face + Math.PI); if (t % 7 === 0) fx.swirl(f.x, .1, f.z, 1.0, .3); }
    if (id === 'gr' && t > 10 && t < 23 && !kv) fx.add({ k: 'shard', p: new V(f.x, 1, f.z), v: new V((Math.random() - .5) * 3, Math.random() * 3, (Math.random() - .5) * 3), g: 8, w: .09, h: .13, dr: 9, life: .4, ca: fxC.white, cb: fxC.violet, z: 3 });
    if (id === 'uj' && t > 10 && t % 2 === 0) fx.smokeTrail(f.x, f.y + 1.4, f.z);
  }
  if (!f.stop && f.st === 'air' && Math.hypot(f.vx, f.vz) > 5.5) fx.smokeTrail(f.x, f.y + .8, f.z);
  if (f.item === 'umb' && f.charge >= 3 && w.tick % 16 === 0) fx.swirl(f.x, .1, f.z, .9, .4);
  fx.from = null;
}
const fxC = Object.fromEntries(Object.entries({ white: '#fffdf2', lilac: '#d3a6ff', violet: '#6a1fe0', aqua: '#4fe3d2', teal: '#0c7f9c', pink: '#ff3d86', orange: '#ff7a1f', lime: '#c8ff4a', green: '#0fa052' }).map(([k, v]) => [k, new T.Color(v)]));
const manaView = new ManaView({ snd, fx, buzz, tag });
function tickWorld() {
  prev = snap(); if (net.on) return netTick(); if (demo) return demoTick(); const mine = playing ? input.read(C.yaw) : think(w, 0, bots[0], 'mid');
  const level = mode === 'fight' ? opt.level : mode === 'hunt' ? room.level : mode === 'counter' ? (drill.done ? 'still' : 'heavy') : mode === 'demo' ? 'mid' : 'still';
  const ev = step(w, ffa() ? w.f.map((f, i) => i ? brawl(w, i, crowd[i] ||= newCrowd(), level) : mine) : [mine, think(w, 1, brain, level)]).slice(); if (mode === 'hunt') ev.push(...hunt.tick(w, ev, brain)); react(ev); manaView.tick(w, seen); drillTick();
  if (w.phase === 'over' && after > 0 && --after === 0) endRound();
}
// สู้กับเพื่อน: โลกมาจาก net.js ซึ่งอาจเพิ่งย้อนเดินใหม่ ถ้าต้องรอเน็ตก็ค้างภาพไว้ แต่เหตุการณ์ที่เพิ่งรู้ยังต้องเล่น
function netTick() {
  input.lag = 0; const ev = net.tick(() => input.on ? input.read(C.yaw) : NONE); w = net.view();
  if (net.moved) react(ev, net); else play(ev); net.settle(); manaView.tick(w, seen);
}
const play = ev => { for (const e of ev) { fire(e); if (JUMPS[e.type] || e.jump) prev = snap(); } };
function react(ev, by) {
  play(ev);
  w.f.forEach((f, i) => {
    for (const g of by ? by.steps(f, i) : [f]) if (i && ffa() && (f.tg !== 0 || w.f[0].out)) quiet(() => moveFx(g, acts[i])); else moveFx(g, acts[i]); const b = f.box; if (!b) return;
    if (b.st === 'set' && b.t % BEAT === BEAT / 2) snd.hat(); if (b.st !== 'set' && b.t % 2 === 0) fx.add({ k: 'ring', p: new V(b.x, b.y + .3, b.z), w: .35, h: .35, w1: .6, h1: .6, life: .2, ca: fxC.white, cb: fxC.pink, z: 4 });
  });
  // ลมและหินของห้องล่า
  const g = w.gust; if (g) { const on = g.t > 80, n = on ? 2 : w.tick % 4 ? 0 : 1; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * w.R; fx.add({ k: on && i ? 'streak' : 'streak', p: new V(Math.sin(a) * r - g.x * 2, on ? .2 + Math.random() * 2.2 : .08, Math.cos(a) * r - g.z * 2), v: new V(g.x, 0, g.z).multiplyScalar(on ? 15 : 5), w: on ? 1.0 : .5, h: on ? .035 : .05, life: on ? .4 : .5, mode: 'along', ca: fxC.white, cb: fxC.aqua, z: 5 }); } if (g.t === 80) { snd.wind(true); snd.wind(false); } }
  for (const r of w.rocks || []) { const u = r.t / ROCK; if (r.t % 6 === 0) fx.add({ k: 'ring', p: new V(r.x, .05, r.z), mode: 'ground', w: ROCK_R * 1.15, h: ROCK_R * 1.15, w1: ROCK_R * (1.15 - .8 * u), h1: ROCK_R * (1.15 - .8 * u), life: .2, ca: fxC.orange, cb: fxC.pink, z: 1 }); if (r.t > ROCK - 16) { const y = (ROCK - r.t) * .75; fx.add({ k: 'smoke', p: new V(r.x + y * .3, y + .4, r.z - y * .2), w: .5, h: .5, w1: .2, h1: .2, life: .3, rot: Math.random() * 6, ca: fxC.orange, cb: fxC.pink, z: 2 }); fx.add({ k: 'star', p: new V(r.x + y * .3, y, r.z - y * .2), w: .7, h: .7, life: .05, rot: Math.random() * 6, ca: fxC.white, cb: fxC.orange, z: 6 }); } }
  for (const s of w.shots) { const S = MOVES[s.move].shot; if (S.own) continue; if (S.ball) { const v = formBy(s.by); if (v?.ball) v.ball(VK, s, S.r); else fx.ball(s, S.r); } else fx.wave(s, S.r + S.grow * s.t / S.len, !!S.pierce); if (s.echo) back(fx, s, S.r); }
  if (w.beat && w.beat.t % BEAT === BEAT / 2) snd.hat(.22);
  if (w.f.some(f => f.item === 'amp' && !f.box) && w.tick % BEAT === 0) w.f.forEach((f, i) => { if (f.item === 'amp' && !f.box) acts[i].thump = Math.max(acts[i].thump, .45); });
  const [from, long] = closing(w); if (!nextClose(w) && w.time < from + long && w.phase === 'fight' && w.tick % 5 === 0) fx.crumble(...crumb(w));
}
// real = เวลาจริงที่ผ่านไป   ภาพขยับไม่เกิน 0.1 วินาทีต่อครั้ง แต่ห้องหลายคนต้องเดินให้ทันเวลาจริงแม้วาดช้า ไม่งั้นบอตจะเล่นแทน (net.burst = เดินได้กี่ tick ต่อภาพ)
function advance(dt, real = dt) {
  time += dt; shared.uTime.value = time;
  // สโลว์ตอนน็อก เริ่มหลังภาพหยุดจบ
  if (slow.wait > 0) slow.wait -= dt; else if (slow.hold > 0) { slow.hold -= dt; slow.k = .16; } else slow.k = Math.min(1, slow.k + dt * 2.6);
  const k = net.on ? 1 : slow.k * (demo ? demo.slow ? .3 : 1 : opt.slow ? .25 : 1), gdt = dt * k; // ออนไลน์ห้ามยืดเวลา อีกเครื่องเดินอยู่
  const burst = net.on && net.burst; if (burst) net.pulse(real * 1000); acc = Math.min(acc + (burst ? real : gdt) * (net.on ? net.pace : 1), (burst || 6) / HZ);
  while (acc >= 1 / HZ - 1e-9) { acc -= 1 / HZ; tickWorld(); }
  const a = clamp(acc * HZ, 0, 1);
  seen = w.f.map((f, i) => {
    const o = prev[i], act = acts[i], t = o.serial === f.serial ? lerp(o.t, f.t, a) : Math.max(0, f.t - 1 + a), m = f.st === 'atk' ? MOVES[f.move] : null, th = m ? TH(f.move, i) : 0;
    pos.set(lerp(o.x, f.x, a), lerp(o.y, f.y, a), lerp(o.z, f.z, a)); const at = { x: pos.x, y: pos.y, z: pos.z };
    // คนโดนสั่นระหว่างภาพหยุด ให้รู้สึกว่าแรงกำลังอัดเข้าไป
    if (f.stop > 0 && ['hurt', 'air', 'stun'].includes(f.st)) { const s = (Math.floor(time * 60) % 2 ? 1 : -1) * Math.min(.075, .018 + f.stop * .009); pos.x += Math.sin(f.face) * s; pos.z += Math.cos(f.face) * s; }
    act.twirl = m && ['up', 'up2', 'ur', 'uf', 'uu', 'uS'].includes(f.move) ? .55 : f.st === 'guard' ? .03 : 0;
    act.thump *= Math.exp(-9 * dt); const b = f.box, pb = o.box || b; act.box = b && { x: lerp(pb.x, b.x, a), y: lerp(pb.y, b.y, a), z: lerp(pb.z, b.z, a), a: b.st === 'set' ? 0 : time * 9, tilt: b.st === 'set' ? 0 : .5 };
    act.update(f, pos, turn(o.face, f.face, a), t, time, dt);
    const gone = !!viewOf(f.item, i)?.hidden?.(f); act.show(!f.out && !gone, eyes.rad(w, f.x, f.z) < w.R + .3 && f.y > -.1);
    const G = act.u.uGlow.value.setRGB(0, 0, 0); viewOf(f.item, i)?.glow?.(G, f, t, time);
    if (m && m.from > 16 && !m.air && t < m.from) G.set(KV(f.move, i)?.colors[1] || COL[th][1]).multiplyScalar(clamp(t / m.from, 0, 1) * (.9 + .3 * Math.sin(time * 60)));
    else if (m && m.parry && t < m.parry.win) G.set(m.parry.heavy ? '#ffb020' : '#dff6ff').multiplyScalar(.7);
    else if (f.item === 'umb' && f.charge >= 3) G.set('#38e6d6').multiplyScalar(.6 + .4 * Math.sin(time * 12));
    if (m && !m.parry && !m.ult && !m.wind && !m.float && !m.ride && !m.warp && !m.shot && !m.flash && !m.pull && !m.reload && !m.cut && !m.toss && !m.recall && !m.notrail && !f.landed && !gone && t > m.from - 3 && t < Math.min(m.to, m.from + 6) + 8) {
      const to = Math.min(m.to, m.from + 6), big = m.lv > 1 || m.kind === 'skill', st = th > 1 ? .5 : .38, kv = KV(f.move, i), start = m.from > 16 ? m.from - 3 : 2, y = m.air ? f.vy : 0;
      for (let i = 0; i < fx.TN; i++) { const tt = Math.max(start, Math.min(t, to + 2) - i * st), b = (t - tt) / HZ * .5; act.fistAt(pts[i], f.move, tt, vel.set(-f.vx * b, -y * b, -f.vz * b), f.id); }
      fx.drawTrail(i, pts, (kv?.trail?.width ? kv.trail.width : f.move === 'ud' ? .13 : th === 3 ? .22 : th > 1 ? .30 : .15) * (big ? 1.5 : 1), t <= to ? 1 : 1 - (t - to) / 8, kv?.colors[big ? 1 : 0] || COL[th][big ? 1 : 0], kv ? kv.trail?.kind ?? 0 : th === 3 ? 2 : th === 4 ? 0 : th);
    } else fx.drawTrail(i, null);
    // ตรึงท่าจากสถานะ ไม่ใช่จากเหตุการณ์ ภาพจึงถูกเสมอแม้เน็ตทำให้ต้องย้อนเดิน
    const g = f.shade, c = f.cut, keep = (G, s, kind) => { const k = `${s.x} ${s.z}`; if (G.key !== k || s.t < G.age) { G.key = k; G.freeze(acts[i], s.x, s.z, s.face, kind, C.yaw); } G.age = s.t; }; if (g) keep(ghosts[i], g, 1); if (c) keep(cuts[i], c, 2);
    ghosts[i].show(!!g, false); if (g) ghosts[i].u.uFade.value = g.hot ? 1 : clamp((g.len - g.t) / 50, .15, 1); cuts[i].show(!!c, !!c); if (c) cuts[i].u.uFade.value = clamp((210 - c.t) / 30, .15, 1);
    return at;
  });
  camera(dt, seen[0], seen[1]); loot.update(w, acts, seen, time, cam, Math.atan2(cam.position.x - C.at.x, cam.position.z - C.at.z), snd, fx); hung.update(w, time, dt, Math.atan2(cam.position.x - C.at.x, cam.position.z - C.at.z), cam, seen); streaks(); fx.update(gdt < dt ? lerp(gdt, dt, .25) : dt); setStage(); view.set(w, prev.land, a); stage.v?.update?.(w, prev, a, time, dt, seen, C); zones.update(w, seen, w.R, time); zones.me.visible &&= playing; zones.ring.visible &&= playing && !ffa(); zones.me.scale.setScalar(ffa() ? 1.45 : 1); crew.update(w, seen, cam, playing); if (ffa()) { crew.edges(w, seen, cam, crew.edge, playing); acts[0].xray(!w.f[0].out, WHO[0].color); } else acts[0].xray(false);
  // impact frame: เปลี่ยนสีทั้งโลกแวบเดียว โดยไม่ต้องวาดภาพซ้ำ
  if (ink.q.length) { shared.uInk.value = ink.q[0].v; ink.q[0].ms -= dt * 1000; if (ink.q[0].ms <= 0) { ink.q.shift(); shared.uSeed.value += 3.7; } } else shared.uInk.value = 0;
  const h = pos.copy(hitAt).project(cam); shared.uHit.value.set(h.x, h.y);
  if (urgent > 0 && ((urgent -= dt) <= 0 || w.phase !== 'fight')) { urgent = 0; if (later) call(...later); later = null; }
  // คำลอยตามคน แต่หลบปุ่มกับก้านเสมอ   เลื่อนไปหาที่ว่างแบบนุ่มๆ แล้วกันซ้ำอีกที ระหว่างเลื่อนจึงไม่ผ่านใต้ปุ่ม   ต้องใช้ translate ไม่ใช่ transform เพราะ scale ตอนเด้งจะคูณตำแหน่งใน transform ไปด้วย
  if (tagT > 0) { tagT -= dt; pos.copy(tagP).project(cam); const W = innerWidth, H = innerHeight, at = Math.min(tagW, W / 2), x1 = Math.max(at, W - at), x = clamp((pos.x + 1) * W / 2, at, x1), y = clamp((1 - pos.y) * H / 2, H * .18, H * .8), first = !keep; keep ||= pads_(20); const [a, b] = vacant(x, y - 7, at, x1, H * .18 - 7, H * .8 - 7), k = first ? 1 : damp(14, dt); tagX = lerp(first ? 0 : tagX, a - x, k); tagY = lerp(first ? 0 : tagY, b + 7 - y, k); const [X, Y] = vacant(x + tagX, y - 7 + tagY, at, x1, H * .18 - 7, H * .8 - 7); $('tag').style.translate = `calc(${X.toFixed(1)}px - 50%) ${(Y + 7).toFixed(1)}px`; }
  seat(dt); if (playing) hud();
}
// เส้นสปีดเต็มจอ: วาดครั้งเดียวแล้วจาง ไม่สุ่มใหม่ทุกภาพจนกะพริบ และไม่เข้มจนบังคน
let lined = 0; function streaks() { const L = fx.lines; fx.still = zones.calm = opt.calm; if (opt.calm || !opt.shake && !opt.flash) L.v = 0; L.v = Math.min(L.v, .75); L.fall = Math.max(L.fall, 2.4); if (lined > .02) L.f = Math.floor(time * 24); lined = L.v; }
function draw() { gl.render(scene, cam); }
let manual = false;
function loop(now) {
  requestAnimationFrame(loop); const dt = (now - last) / 1000; last = now;
  if (manual || paused || dt <= 0) return; if (playing) measure(dt);
  advance(Math.min(dt, .1), Math.min(dt, .25)); draw();
}

/* ---------- ลำดับของตา ---------- */
const KITS_ = ['pick', 'again', 'r-pick']; // แถวเลือกของ: หน้าแรก คั่นยก และในห้องกับเพื่อน
const cards = box => { const all = Object.entries(ITEMS), rest = all.filter(([k]) => !have(k) || lent(k)); box.innerHTML = all.filter(([k]) => have(k)).map(([k, v]) => `<label class="card" data-k="${myForm(k).replace('~', '')}"><input type="radio" name="${box.id}" id="${box.id}-${k}" value="${k}"><span><img alt="" src="${faces.get(k, opt.look, '', myForm(k))}"><b>${lent(k) ? formsOf(k)[0].name + '<i class="lent">ยืมลอง</i>' : v.name}</b></span></label>`).join('') + (rest.length && !TRY_ODD ? `<div class="card rest"><span><img alt="" src="${faces.get(rest[0][0], THIEF, '#6b5a7d')}"><b>ยังไม่เจออีก ${rest.length} ชิ้น</b></span></div>` : ''); box.onchange = e => { opt.item = e.target.value; save(); choose(); net.picked(); }; };
// ช่วงลองร่างใหม่: ชิ้นที่ยังล่าไม่ได้ให้ยืมเฉพาะในร่างใหม่ ใช้สู้และซ้อมได้ แต่ไม่นับว่ามีของ การล่ายังถามจากคลังจริงเสมอ
const lent = k => !TRY_ODD && !opt.all && !hunt.owns(k) && formsOf(k).length > 0;
const odd = {}, tally = [0, 0]; // ?try=odd: ชิ้นไหนเลือกแบบเพี้ยนไว้ และเล่นไปแล้วกี่ตา [ปกติ เพี้ยน] อยู่แค่ในหน้านี้ ไม่บันทึก
const myForm = k => TRY_ODD ? k + (odd[k] ? '~' : '') : lent(k) ? formsOf(k)[0].id : skinFor(k, opt.form[k]);
const wear = () => mode === 'hunt' ? opt.form : { ...opt.form, ...Object.fromEntries(Object.keys(ITEMS).filter(lent).map(k => [k, myForm(k)])) };
const have = k => TRY_ODD ? !!ODDS[k] : k === TRY || TRY_LEAP || opt.all || hunt.owns(k) || lent(k);
function recard() { for (const k in opt.form) if (isWake(opt.form[k]) && !opt.all && !hunt.woke.includes(k)) delete opt.form[k]; if (!have(opt.item)) opt.item = TRY_ODD ? 'umb' : 'glove'; for (const b of KITS_) cards($(b)); choose(); }
// เลื่อนแถวให้เห็นชิ้นที่เลือกอยู่ (ทำได้เฉพาะตอนแถวแสดงบนจอ)
function reveal(id) { const b = $(id), c = b.querySelector('input:checked')?.parentElement; if (c && b.clientWidth) b.scrollLeft = c.offsetLeft - (b.clientWidth - c.offsetWidth) / 2; }
function choose() {
  if (!have(opt.item)) opt.item = TRY_ODD ? 'umb' : 'glove'; const k = opt.item, it = ITEMS[k]; $('k-name').innerHTML = `${lent(k) ? formsOf(k)[0].name : it.name} <small>${it.style}</small>`; $('k-form').textContent = ''; $('k-pic').src = faces.get(k, opt.look, '', myForm(k));
  for (const b of KITS_) { $(`${b}-${k}`).checked = true; $(b + '-i').textContent = b === 'r-pick' ? it.quirk : `${it.name} ${it.style}: ${it.quirk}`; if (TRY_ODD) { const p = $(b + '-i'); p.innerHTML = odd[k] ? oddLine(k) : `<span><b>${it.name}</b> ${it.quirk}</span>`; oddSwitch(p, k, odd, () => recard()); if (tally[0] + tally[1]) p.insertAdjacentHTML('beforeend', ` <small>เล่นแล้ว ปกติ ${tally[0]} เพี้ยน ${tally[1]} ตา</small>`); } else if (!lent(k)) formSwitch($(b === 'r-pick' ? 'k-form' : b + '-i'), k, opt.form, () => { save(); recard(); dress(); net.picked(true); }, opt.all || hunt.woke.includes(k)); reveal(b); } list(k);
}
function reset(o, keep) { if (!keep) offline(); w = keep || createWorld({ seed: 1 + Math.floor(Math.random() * 1e9), ...o }); prev = snap(); seen = snap(); acc = 0; after = 0; brain = newBrain(); crowd = []; fx.list.length = 0; slow.wait = slow.hold = 0; slow.k = 1; C.zoom = 0; last_ = {}; input.clear(); mood(); forms = [wear()]; dress(); for (const k of ['call', 'tag', 'combo']) $(k).classList.remove('pop'); }
// บอตในลิงก์ลอง: ราวครึ่งหนึ่งหยิบหนึ่งในสามชิ้นแบบเพี้ยน จะได้เจอจากอีกฝั่งด้วย
const rival = () => { const k = Object.keys(ODDS); return Math.random() < .5 ? [k[Math.floor(Math.random() * k.length)], 1] : [other(opt.item), 0]; };
const other = it => { const k = Object.keys(ITEMS).filter(x => x !== it); return k[Math.floor(Math.random() * k.length)]; };
// เต็มจอ: เบราว์เซอร์ให้ขอได้เฉพาะตอนกดปุ่ม และแอปบางตัวไม่ให้เลย จึงต้องบอกผู้เล่นตรงๆ
let refused = false; const P_ = phone(), tips = P_.iphone && !inClaude(); // tips = เว็บของเราเองบน iPhone บอกทางเพิ่มไอคอนแทนปุ่มเต็มจอ
const isFull = () => !!document.fullscreenElement;
async function full() {
  if (!document.body.classList.contains('touch') || isFull() || navigator.userActivation?.isActive === false) return;
  try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); refused = false; } catch { refused = true; }
  if (isFull()) try { await screen.orientation.lock('landscape'); } catch { /* หมุนเครื่องเองได้ */ }
  fullSay();
}
function fullSay() {
  const on = isFull(), can = document.fullscreenEnabled && !refused; $('full').hidden = on || !can || !document.body.classList.contains('touch'); $('full-2').hidden = on || !can;
  if (tips) { $('full').hidden = P_.home || !document.body.classList.contains('touch'); $('full-say').textContent = fullTip(P_); return; }
  $('full-say').textContent = (on ? 'เปิดอยู่' : can ? 'ซ่อนแถบของเบราว์เซอร์' : 'แอปที่เปิดเกมอยู่ไม่ให้เต็มจอ ลองเปิดลิงก์นี้ใน Chrome') + ` (ใช้พื้นที่ ${innerWidth} × ${innerHeight} จากจอ ${Math.max(screen.width, screen.height)} × ${Math.min(screen.width, screen.height)})`;
}
document.addEventListener('fullscreenchange', fullSay); addEventListener('resize', fullSay);
document.addEventListener('click', async e => { if (!e.target.closest?.('.main,#full,#full-2')) return; await full(); if (refused && e.target.id === 'full') $('pick-i').textContent = $('full-say').textContent; });
// สีของฉากตามห้องที่ล่า [มืด กลาง สว่าง]
const MOOD = { boss: LOOK ? ['#06202c', '#1f6672', '#f0dca0'] : ['#12082b', '#5a2a86', '#ffcf70'], ice: ['#0a1c3f', '#2f86b8', '#e9fbff'], moon: ['#0b0a2e', '#4a3fa8', '#e6d6ff'], wind: ['#06302e', '#2f9a78', '#f4ffcf'], rain: ['#240a14', '#a83230', '#ffc06a'], sumo: ['#35103c', '#d4508c', '#ffe0d0'], glass: ['#0b2b35', '#5bbcae', '#fbfff2'] };
function mood() { const on = mode === 'hunt', m = on && MOOD[room.boss ? 'boss' : room.laws[0]]; shared.uMood.value = on ? 1 : 0; shared.uIce.value = on && room.laws.includes('ice') ? 1 : 0; if (m) [shared.uLo, shared.uMi, shared.uHi].forEach((u, i) => u.value.set(m[i])); $('hud').dataset.hunt = on ? 1 : ''; if (!on) delete $('hud').dataset.hunt; $('hunt-law').innerHTML = on ? room.laws.map(l => `<i class="law" style="--l:${LAWS[l].color}">${LAWS[l].name}</i>`).join('') : ''; }
function show(practice) {
  $('intro').hidden = true; $('between').hidden = true; $('hud').hidden = false; $('hud').dataset.mode = practice ? 'practice' : 'fight'; $('hud').dataset.n = w.f.length; $('hud').dataset.big = w.f.length > 4 ? 1 : 0; $('hud').dataset.out = 0; $('watch').hidden = true; perf.bad = 0; if (ffa()) { crew.build(w, $('foes'), ITEMS); survey(); if (ease.k || w.f.length > 4) slim(Math.max(ease.k, w.f.length > 4 ? 1 : 0)); } else { plump(); $('edges').innerHTML = ''; } last_ = {}; playing = true; paused = false; input.on = true; last = performance.now(); snd.unlock(); $('stage').focus({ preventScroll: true });
  full();
}
// ของในตะลุมบอนไม่ซ้ำกัน เห็นท่าก็รู้ว่าใคร
const deal = (n, keep = []) => { const out = [opt.item]; for (let i = 1; i < n; i++) { const left = Object.keys(ITEMS).filter(k => !out.includes(k)), spare = left.filter(k => !keep.includes(k)), free = spare.length ? spare : left; out.push(keep[i] && !out.includes(keep[i]) ? keep[i] : free[Math.floor(Math.random() * free.length)]); } return out; };
function fight() { mode = 'fight'; drill = null; if (opt.count > 2) { reset({ items: deal(opt.count), map: suits(arena(), opt.count), drops: opt.drops }); show(false); call('ตะลุมบอน!', 1); return; } const v = TRY_ODD && rival(); if (v) tally[odd[opt.item] ? 1 : 0]++; reset({ items: [opt.item, v ? v[0] : Math.random() < .7 ? other(opt.item) : opt.item], map: isMap(linked) ? linked : suits(opt.map, 2), drops: opt.drops, ...(v && { odd: [odd[opt.item] ? 1 : 0, v[1]] }) }); show(false); call('ยก 1'); }
function practice(kind = 'still', it = opt.item) { reset({ items: [it, it === 'glove' ? 'umb' : 'glove'], ...(TRY_ODD && { odd: [odd[it] ? 1 : 0, 0] }), practice: true, map: suits(arena(), opt.count) }); if (kind === 'counter') { w.f[1].item = 'glove'; dress(); } show(true); startDrill(kind); }
// หนึ่งห้องของการล่า: ยกเดียวจบ
function enterRoom(q) {
  mode = 'hunt'; drill = null; room = q; reset({ items: [q.arm, q.foe], law: q.laws }); w.f[1].hp = q.hp; w.sly = q.sly ?? (q.boss ? 1 : 0); w.f[0].ult = q.ult || 0; w.time = 15 * HZ; names(false); $('nm1').textContent = q.boss ? 'จอมโจร' : 'ลูกน้อง'; show(false); call(q.title, q.title.length > 9);
}
const hunt = new Hunt({ risky: tips && !P_.home, item: () => opt.item, pick(k) { opt.item = k; save(); }, look: () => opt.look, pic: (k, l, d, st) => faces.get(k, l, d, l === opt.look && !d ? myForm(k) : k, st), wakePic: k => faces.get(k, opt.look, '', k + '_wake'), wear(k) { opt.form[k] = k + '_wake'; save(); }, start: enterRoom, home: () => home(), tryout: () => practice('try'),
  snap(g, W, H) { draw(); g.drawImage(canvas, 0, 0, W, H); }, snd: (k, ...a) => snd[k](...a), call: t => call(t, 1), flash: () => opt.flash && !opt.calm, calm: () => opt.calm, rest() { home(); $('intro').hidden = true; },
  // ได้ของแล้ว ตัวละครถือของใหม่โชว์อยู่ข้างหลัง
  found(item, win) { recard(); paused = false; last = performance.now(); snd.end(win); if (item) { w.f[0].item = item; w.f[0].k = KITS[item]?.state?.() ?? null; forms = [opt.form]; dress(); snd.charged(); buzz([0, 40, 60, 40, 60, 120]); } },
});
let more = null;
// ตกรอบก่อน: ดูต่อได้ หรือกดข้าม แล้วให้บอตสู้กันจนจบยกในพริบตา ผลเหมือนตอนนั่งดูจนจบ
function skip() {
  if (!ffa() || net.on || !playing || paused || !w.f[0].out) return; const level = mode === 'fight' ? opt.level : 'still';
  for (let n = 0; n < 20000 && w.phase !== 'over'; n++) step(w, w.f.map((f, i) => i ? brawl(w, i, crowd[i] ||= newCrowd(), level) : NONE)); if (w.phase === 'over') { prev = snap(); after = 0; endRound(); }
}
function endMany() {
  const over = matchOver(w), r = w.winner; input.on = false; paused = true; if (over) { played++; if (r === 0) won++; snd.end(r === 0); }
  $('b-title').textContent = r < 0 ? 'ตกรอบพร้อมกัน' : (over ? '' : 'ยกนี้') + WHO[r].name + 'ชนะ'; $('b-score').innerHTML = w.f.map((f, i) => chip(i, w.wins[i])).join('');
  $('b-note').textContent = over ? `รอบนี้เล่นไปแล้ว ${played} ตา ชนะ ${won}` : r > 0 ? `${WHO[r].name}ใช้${ITEMS[w.f[r].item].name} เปลี่ยนของไปแก้ทางได้` : 'ใครชนะครบ 2 ยกก่อน ชนะทั้งตา';
  $('b-go').textContent = over ? 'อีกตา' : 'สู้ต่อ'; $('b-home').hidden = !over; $('between').hidden = false; choose(); $('b-go').focus();
  more = over ? fight : () => { const keep = w.f.map((f, i) => i && i !== r && Math.random() < .35 ? '' : f.item); nextRound(w, deal(w.f.length, keep)); prev = snap(); crowd = []; fx.list.length = 0; input.clear(); dress(); slow.hold = 0; slow.k = 1; show(false); call('ยก ' + w.round); };
}
function endRound() {
  if (ffa()) return endMany();
  if (mode === 'hunt') { input.on = false; paused = true; $('hud').hidden = true; hunt.done(w.winner); return; }
  const over = matchOver(w), r = w.winner; input.on = false; paused = true;
  if (over) { played++; if (r === 0) won++; snd.end(r === 0); }
  $('b-title').textContent = over ? (r === 0 ? 'คุณชนะ' : 'บอตชนะ') : r === 0 ? 'ยกนี้คุณชนะ' : r === 1 ? 'ยกนี้บอตชนะ' : 'ตกรอบพร้อมกัน';
  $('b-score').textContent = `${w.wins[0]} - ${w.wins[1]}`;
  $('b-note').textContent = over ? `รอบนี้เล่นไปแล้ว ${played} ตา ชนะ ${won}` : `บอตเพิ่งใช้${ITEMS[w.f[1].item].name} เปลี่ยนของไปแก้ทางได้`;
  $('b-go').textContent = over ? 'อีกตา' : 'สู้ต่อ'; $('b-home').hidden = !over; $('between').hidden = false; choose(); $('b-go').focus();
  more = over ? fight : () => {
    const lost = r === 0, bot = Math.random() < (lost ? .6 : .2) ? other(w.f[1].item) : w.f[1].item; if (w.odd) { w.odd[0] = odd[opt.item] ? 1 : 0; w.odd[1] = ODDS[bot] && (w.odd[1] || bot !== w.f[1].item && Math.random() < .5) ? 1 : 0; } nextRound(w, [opt.item, bot]); prev = snap(); brain = newBrain(); fx.list.length = 0; last_ = {}; input.clear(); dress(); slow.hold = 0; slow.k = 1; show(false); call('ยก ' + w.round);
  };
}
function home() { playing = false; paused = false; input.on = false; mode = 'demo'; drill = null; reset({ items: ['cam', 'umb'], practice: true }); $('between').hidden = $('hud').hidden = $('menu').hidden = true; hunt.hide(); hunt.run = null; $('intro').hidden = false; choose(); }

/* ---------- สู้กับเพื่อน ---------- */
function names(on) { const n = on ? 'เพื่อน' : 'บอต', lag = document.querySelector('#menu fieldset'); $('nm1').textContent = n; $('bar1').setAttribute('aria-label', 'พลังของ' + n); $('open').textContent = on ? 'เมนู' : 'หยุด'; lag.hidden = lag.nextElementSibling.hidden = on; }
function offline() { net.close(); names(false); WHO.forEach((q, i) => { q.name = NAMES[i]; }); input.lag = opt.lag; } // เปิดโลกใหม่ที่ไม่ใช่ของออนไลน์ = ออกจากห้อง
const lock = v => { for (const r of $('again').querySelectorAll('input')) r.disabled = v || !have(r.value); $('b-go').disabled = v; };
const NAMES = WHO.map(q => q.name), watching = () => net === gang && gang.on && gang.seat < 0, mine_ = { item: () => opt.item, drops: () => opt.drops, look: () => opt.look, form: () => wear(), full, home, kit(id) { $(id).insertBefore($('kit'), $(id).lastElementChild); choose(); }, resume() { $('between').hidden = true; paused = false; input.on = true; } }, use = n => { if (net === n) return; if (net.on) { home(); $('intro').hidden = true; } else net.close(); net = n; };
// จบตาแล้วกลับหน้าห้อง: ฉากหลังเป็นโลกโชว์เหมือนหน้าแรก แต่สายกับเพื่อนยังต่ออยู่   คืนผลไว้ขึ้นหัวแผ่น
function rest_(text) { snd.end(w.winner === 0 && !watching()); playing = paused = false; input.on = false; mode = 'demo'; drill = null; reset(0, createWorld({ seed: 1 + Math.floor(Math.random() * 1e9), items: ['cam', 'umb'], practice: true })); names(false); $('hud').hidden = $('between').hidden = $('menu').hidden = true; if (input.edit) arrange(false, false); return text; }
const gang = new Gang({
  ...mine_, use: () => use(gang), duo: () => duo.show(),
  start(v) { mode = 'net'; drill = null; reset({}, v); forms = w.f.map((_, i) => i || gang.seat < 0 ? gang.forms(i) : wear()); dress(); names(true); lock(false); $('hint').hidden = $('menu').hidden = true; show(false); call(w.round > 1 ? 'ยก ' + w.round : 'ตะลุมบอน!', w.round < 2); },
  end() { if (matchOver(w)) return rest_(w.winner < 0 ? 'เสมอกัน' : WHO[w.winner].name + 'ชนะ'); endMany(); $('menu').hidden = true; if (input.edit) { input.edit = false; document.body.classList.remove('edit'); $('arr').hidden = true; } $('b-home').hidden = false; lock(gang.seat < 0 && !matchOver(w)); more = () => { gang.ready(opt.item); lock(true); }; },
  wait(me, yes, all, left) { const over = matchOver(w), sit = gang.seat < 0 && !over; lock(me || sit); $('b-go').textContent = me ? `รอเพื่อน ${yes}/${all}` : over ? 'อีกตา' : 'พร้อม'; $('b-note').textContent = sit ? 'กำลังดูอยู่ ตาหน้าได้เล่น' : all < 2 ? 'เพื่อนออกไปหมดแล้ว กดเล่นต่อกับบอตหรือกลับหน้าแรก' : left && yes < all ? `พร้อมแล้ว ${yes} จาก ${all} คน เริ่มเองในอีก ${left} วินาที` : me ? 'พร้อมแล้ว รอเพื่อนเลือกของ' : over ? 'เล่นต่อได้เลย ห้องเดิม คนเดิม' : 'เลือกของแล้วกดพร้อม'; },
});
const duo = new Online({
  ...mine_, use: () => use(duo),
  start(v) { mode = 'net'; drill = null; reset({}, v); forms[1] = net.forms(); dress(); names(true); lock(false); $('hint').hidden = $('menu').hidden = true; show(false); call('ยก ' + w.round); },
  end() {
    const r = w.winner; if (matchOver(w)) return rest_(`${r === 0 ? 'คุณชนะ' : 'เพื่อนชนะ'} ${w.wins[0]} - ${w.wins[1]}`); input.on = false; paused = true; $('menu').hidden = true; if (input.edit) { input.edit = false; document.body.classList.remove('edit'); $('arr').hidden = true; }
    $('b-title').textContent = r === 0 ? 'ยกนี้คุณชนะ' : r === 1 ? 'ยกนี้เพื่อนชนะ' : 'ตกรอบพร้อมกัน';
    $('b-score').textContent = `${w.wins[0]} - ${w.wins[1]}`; $('b-home').hidden = false; choose(); lock(false); this.wait(false, false); $('between').hidden = false; $('b-go').focus();
    more = () => { net.ready(opt.item); lock(true); this.wait(true, false); };
  },
  // บอกว่าใครพร้อมแล้ว แต่ไม่บอกว่าเพื่อนเลือกอะไร
  wait(me, friend) { $('b-go').textContent = me ? 'รอเพื่อน...' : matchOver(w) ? 'อีกตา' : 'พร้อม'; $('b-note').textContent = me ? 'พร้อมแล้ว รอเพื่อนเลือกของและกดพร้อม' : friend ? 'เพื่อนพร้อมแล้ว เลือกของแล้วกดได้เลย' : matchOver(w) ? 'เล่นต่อได้เลย ตาใหม่เริ่มเมื่อกดครบทั้งสองคน' : `เพื่อนเพิ่งใช้${ITEMS[w.f[1].item].name} เลือกของแล้วกดพร้อม`; },
});
let net = duo; // ตัวที่ใช้อยู่ตอนนี้
$('hunting').onclick = () => { $('intro').hidden = true; snd.unlock(); hunt.show(); };
$('k-moves').onclick = () => menu(true); $('friend').onclick = () => { $('intro').hidden = true; duo.show(); }; $('r-many').onclick = () => gang.show(); $('l-again').onclick = () => net.again();

/* ---------- เมนู ---------- */
const touch = () => document.body.classList.add('touch');
if (matchMedia('(pointer: coarse)').matches) touch(); fullSay();
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touch(); snd.unlock(); }, true); addEventListener('keydown', () => snd.unlock(), true);
for (const t of ['pointerup', 'touchend', 'click']) addEventListener(t, () => snd.unlock(true), { capture: true, passive: true });
if (!navigator.vibrate) $('o-buzz').closest('.row').hidden = true;
if (tips) { document.body.classList.add('ip'); $('v-ios').textContent = keepTip(P_); $('v-ios').hidden = false; if (P_.home) navigator.storage?.persist?.().catch(() => {}); }
// หมุนจอหรือปิดแป้นพิมพ์แล้ว Safari อาจทิ้งหน้าไว้เลื่อนค้างครึ่งจอ
if (P_.touchy) for (const t of ['resize', 'orientationchange', 'focusout']) addEventListener(t, () => setTimeout(() => { if (scrollY || scrollX) scrollTo(0, 0); }, 60));
const canShow = () => !net.on && !net.open && (!playing || w.practice && !!drill); // ดูท่าจริงได้จากหน้าแรกกับตอนซ้อม ที่อื่นมีโลกที่กำลังเดินอยู่ ห้ามแตะ
const list = item => { if (!$('menu').hidden) { drawList(item, canShow()); if (TRY_ODD && odd[item]) $('l-quirk').innerHTML = oddLine(item); } };
document.head.append(Object.assign(document.createElement('style'), { textContent: Object.entries(SKINS).map(([k, v]) => `.card[data-k=${k}]{--c:${v.colors[1]}}.card[data-k=${k}] input:checked+span{background:${v.dark || v.colors[1]}}.chg[data-k=${k}]:not([data-n="0"]) u{--pip:${v.colors[0]}}`).join('') }));
if (TRY_ODD) document.head.append(Object.assign(document.createElement('style'), { textContent: ODD_CSS })), $('more').hidden = true;
recard();
$('looks').innerHTML = LOOKS.map((l, i) => `<label><input type="radio" name="look" value="${i}"${i === opt.look ? ' checked' : ''}><span><i style="background:${l.color}"></i>${l.name}</span></label>`).join(''); $('looks').onchange = e => { opt.look = +e.target.value; save(); dress(); recard(); };
$('go').onclick = fight; $('train').onclick = () => practice(); $('b-go').onclick = () => more?.(); $('b-home').onclick = home; $('t-bot').onclick = fight; $('t-hunt').onclick = () => { home(); $('intro').hidden = true; hunt.show(); };
for (const b of document.querySelectorAll('#drills button')) b.onclick = () => practice(b.dataset.k, w.practice ? w.f[0].item : opt.item);
const ctl = { calm: $('o-calm'), flash: $('o-flash'), shake: $('o-shake'), sound: $('o-sound'), buzz: $('o-buzz'), drops: $('o-drops'), slow: $('o-slow'), all: $('o-all') };
const sync = () => { for (const k in ctl) ctl[k].checked = opt[k]; still_(); $('lag-' + opt.lag).checked = true; $('lv-' + opt.level).checked = true; $('n-of').value = opt.count; const m = $('map-' + opt.map); if (m) m.checked = true; $('hint').hidden = !opt.lag || net.on; $('hint').textContent = `จำลองเน็ตหน่วง ${opt.lag} ms`; };
const still_ = () => { document.body.classList.toggle('calm', opt.calm); for (const k of ['flash', 'shake']) ctl[k].disabled = opt.calm; };
for (const k in ctl) ctl[k].onchange = () => { opt[k] = ctl[k].checked; if (k === 'calm') still_(); if (k === 'drops' && gang.party) gang.party.drops = opt.drops; if (k === 'sound') snd.mute(!opt.sound); if (k === 'all') recard(); save(); };
for (const r of document.querySelectorAll('[name=lag]')) r.onchange = () => { opt.lag = +r.value; input.lag = net.on ? 0 : opt.lag; save(); sync(); task(); };
function places() { const l = suited(opt.count), box = $('maps'), on = suits(opt.map, opt.count); box.hidden = l.length < 2 || TRY_LEAP; if (TRY_LEAP) for (const o of $('n-of').options) o.hidden = o.disabled = +o.value > 4; box.innerHTML = l.map(k => `<label><input type="radio" name="map" id="map-${k}" value="${k}"${k === on ? ' checked' : ''}><span>${MAPS[k].name}</span></label>`).join(''); } // มีฉากเดียวก็ไม่ต้องถาม
places(); $('maps').onchange = e => { opt.map = e.target.value; save(); };
$('n-of').onchange = e => { opt.count = +e.target.value; save(); places(); }; $('skip').onclick = skip; addEventListener('pointerdown', e => { for (const d of document.querySelectorAll('.box[open]')) if (!d.contains(e.target)) d.open = false; }, true);
for (const [id, go] of [['rooms', 'r-go'], ['gang', 'p-go']]) $(id).addEventListener('keydown', e => { if (e.code === 'Enter' && e.target.matches('input[type=radio]')) { e.preventDefault(); if (!$(go).hidden) $(go).click(); } });
$('stage').addEventListener('pointerdown', e => { if (playing && !paused && (w.f[0].out || watching()) && !e.target.closest('button')) crew.turn(w); });
for (const r of document.querySelectorAll('[name=level]')) r.onchange = () => { opt.level = r.value; save(); };
function menu(open, t = 'list') {
  if (open && (!$('between').hidden || !$('gate').hidden || !$('found').hidden || !$('claim').hidden || !$('bet').hidden || !$('dare').hidden)) return;
  $('menu').hidden = !open; sync(); fullSay(); last = performance.now(); if (playing) { paused = open && !net.on; input.on = !open; input.clear(); }
  $('move').hidden = !playing && net.open; $('quit').hidden = $('swap').hidden = !playing; $('swap').hidden ||= mode === 'fight' || mode === 'hunt' || net.on; $('close').textContent = playing ? 'เล่นต่อ' : net.open ? 'กลับห้อง' : 'ปิด';
  if (!open) { $('stage').focus({ preventScroll: true }); return; } list(playing ? w.f[0].item : opt.item); tab(t);
  const ok = perf.t > 3; $('m-fps').textContent = ok ? Math.round(perf.n / perf.t) : 'รอข้อมูล'; $('m-low').textContent = ok ? (perf.low / perf.t * 100).toFixed(1) + '%' : 'รอข้อมูล'; $('m-time').textContent = Math.floor(perf.t / 60) + ':' + String(Math.floor(perf.t % 60)).padStart(2, '0'); $('m-res').textContent = `${shared.uRes.value.x} × ${shared.uRes.value.y}`; $('m-ease').textContent = ease.k ? `ขั้น ${ease.k} จาก ${STEPS.length - 1}` : 'ยังไม่ต้องลด'; $('menu').scrollTop = 0; $('close').focus();
}
/* ---------- เล่นท่าให้ดู ----------
   ใช้กติกากับภาพชุดเดียวกับเกม แค่ป้อนปุ่มตามบท   โลกของห้องซ้อมถูกพักไว้ทั้งก้อน ปิดแล้วเดินต่อจากเดิม */
function demoStart(i) {
  if (!canShow()) return; const item = playing ? w.f[0].item : opt.item, back = demo?.back || { playing, mode, drill, w, item };
  const rows = rowsOf(item); demo = { rows, item, back, slow: demo?.slow || false, low: .68 }; mode = 'show'; drill = null; playing = false; paused = false; input.on = false;
  $('menu').hidden = $('intro').hidden = true; $('hud').hidden = false; $('hud').dataset.mode = 'show'; $('hud').dataset.n = 2; $('show').hidden = false; demoGo(i); $('s-next').focus();
}
function demoGo(i) { const n = demo.rows.length; demo.i = (i + n) % n; demo.show = new Show(demo.item, demo.rows[demo.i]); reset({}, demo.show.w); drawCard(demo.item, demo.rows, demo.i, demo.show.scene); last = performance.now(); }
function demoTick() { const s = demo.show; react(s.tick()); lightPads(s.q); if (s.done) reset({}, s.again()); }
function demoEnd() {
  const { back: b, i } = demo; demo = null; $('show').hidden = true;
  if (b.playing) { mode = b.mode; drill = b.drill; reset({}, b.w); playing = true; $('hud').dataset.mode = 'practice'; } else home();
  menu(true); const row = $('list').querySelector(`[data-i="${i}"]`); row?.scrollIntoView({ block: 'center' }); row?.focus({ preventScroll: true });
}
$('list').onclick = e => { const b = e.target.closest('button.mv'); if (b) demoStart(+b.dataset.i); };
$('s-prev').onclick = () => demoGo(demo.i - 1); $('s-next').onclick = () => demoGo(demo.i + 1); $('s-back').onclick = demoEnd; $('s-slow').onclick = () => { demo.slow = !demo.slow; $('s-slow').setAttribute('aria-pressed', demo.slow); };
for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => tab(b.dataset.t);
function tab(t) { for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.t === t); $('t-list').hidden = t !== 'list'; $('t-set').hidden = t !== 'set'; $('menu').scrollTop = 0; }
$('open').onclick = $('more').onclick = () => menu(true); $('set').onclick = () => menu(true, 'set'); $('close').onclick = () => menu(false); $('reset').onclick = () => { perf.t = perf.n = perf.low = 0; menu(true, 'set'); }; $('quit').onclick = home;
// ในห้องซ้อมลองได้ทุกชิ้นแม้ยังไม่มี แต่ไม่ถือว่าเลือกไปสู้
$('swap').onclick = () => { const k = Object.keys(ITEMS), it = k[(k.indexOf(w.f[0].item) + 1) % k.length]; if (have(it)) { opt.item = it; save(); } $('menu').hidden = true; practice(mode, it); };
// ย้ายของด้วยรหัส
$('v-out').onclick = async () => { const i = $('v-in'); i.value = Move.pack(hunt.s, hunt.bet.book.carry(), hunt.woke); try { await navigator.clipboard.writeText(i.value); $('v-say').textContent = 'คัดลอกรหัสแล้ว เอาไปวางที่หน้าใหม่'; } catch { i.focus(); i.select(); $('v-say').textContent = 'แตะค้างที่รหัสแล้วเลือกคัดลอก'; } };
$('v-get').onclick = () => {
  const got = Move.unpack($('v-in').value, Object.keys(ITEMS)); if (got.error) { $('v-say').textContent = got.error; return; }
  const wait = receive(hunt.bet.book, got.bet, got.own); got.own = got.own.filter(k => !wait.includes(k)); const news = Move.merge(hunt.s, got); hunt.save(); hunt.wakes(...got.woke.filter(k => hunt.owns(k))); recard(); $('v-in').value = ''; $('v-say').textContent = (news.length ? 'ได้ของเพิ่ม: ' + news.map(k => ITEMS[k].name).join(' ') : 'ของในรหัสนี้มีอยู่ครบแล้ว') + (got.strange ? ` (อีก ${got.strange} ชิ้นเกมรุ่นนี้ยังไม่รู้จัก เก็บรหัสไว้วางใหม่หลังเกมอัปเดต)` : '') + (wait.length ? ` ${ITEMS[wait[0]].name}ในรหัสอยู่กับโจร ชิงของที่ค้างอยู่ให้ได้ก่อนแล้วค่อยวางใหม่` : '') + (hunt.keeps ? '' : ' แต่เครื่องนี้ไม่ให้เกมจำข้อมูล ปิดหน้าแล้วจะหาย');
};
addEventListener('keydown', e => { if (demo) { if (e.code === 'Escape') demoEnd(); else if (e.code === 'ArrowLeft') demoGo(demo.i - 1); else if (e.code === 'ArrowRight') demoGo(demo.i + 1); return; } if (e.code === 'Escape') { if (!$('menu').hidden) menu(false); else if (playing) menu(true); } });
document.addEventListener('visibilitychange', () => { last = performance.now(); if (!document.hidden && snd.ctx) snd.unlock(); if (document.hidden && playing && ['fight', 'hunt'].includes(mode) && !paused) menu(true); });

// ย้ายปุ่มได้เอง จำเป็นระยะจากมุมขวาล่าง จึงใช้ได้แม้จอเปลี่ยนขนาด
const safe = () => { const b = $('hud').getBoundingClientRect(); return b.width ? b : { right: innerWidth, bottom: innerHeight, width: innerWidth, height: innerHeight }; };
function layout() { const s = safe(); for (const k in pads) { const p = opt.pad[k]; pads[k].style.right = p ? clamp(p[0], 0, s.width - 60) + 'px' : ''; pads[k].style.bottom = p ? clamp(p[1], 0, s.height - 60) + 'px' : ''; } }
for (const k in pads) {
  let from = null; const el = pads[k];
  el.addEventListener('pointerdown', e => { if (!input.edit) return; e.preventDefault(); e.stopPropagation(); const b = el.getBoundingClientRect(), s = safe(); from = [e.clientX, e.clientY, s.right - b.right, s.bottom - b.bottom]; el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', e => { if (!input.edit || !from) return; opt.pad[k] = [Math.round(from[2] - e.clientX + from[0]), Math.round(from[3] - e.clientY + from[1])]; layout(); });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, () => { if (from) save(); from = null; });
}
function arrange(on, back = !on) { input.edit = on; document.body.classList.toggle('edit', on); $('arr').hidden = !on; $('menu').hidden = on; if (back) menu(true, 'set'); }
$('move').onclick = () => { if (!playing) { practice(); } paused = !net.on; input.on = false; arrange(true); }; $('a-ok').onclick = () => arrange(false); $('a-reset').onclick = () => { opt.pad = {}; layout(); save(); };
addEventListener('resize', layout); layout();

// วาดล่วงหน้าทุกชนิดก่อนเริ่ม หมัดแรกจะได้ไม่สะดุด
sync(); dress(); for (const m of ['jab', 'g3', 'u3', 's2', 'c2']) fx.hit({ x: 0, y: 1, z: 0, dx: 1, dz: 0, lv: 4, react: 'launch', move: m }); w.gates = { t: 20, len: 480, by: 0, a: [-2, 0], b: [2, 0] }; w.storm = { t: 30, len: 300, by: 1, x: 0, z: 0 }; w.beat = { t: 20, n: 4, by: 0 }; w.f[1].shade = { x: 0, z: 0, face: 0, t: 0, len: 240, by: 0 }; w.f[0].cut = { x: 1, z: 0, face: 0, t: 0 }; ghosts[1].freeze(acts[1], 0, 0, 0, 1); cuts[0].freeze(acts[0], 1, 0, 0, 2); w.f[1].mark = 100; w.f[1].markBy = 0; advance(1 / 60);
for (const m of [fx.lines.mesh, ...fx.trails.map(t => t.m)]) m.visible = true; for (const m of [...zones.aim, ...zones.spot, ...zones.reel]) m.visible = true; for (const [i, k] of [0, 1].flatMap(i => Object.keys(ITEMS).map(k => [i, k]))) { acts[i].wear(geo(i, k), k); draw(); }
gl.compile(scene, cam); home(); C.trauma = 0;
document.body.classList.add('ready'); last = performance.now(); requestAnimationFrame(loop); if (!gang.boot()) duo.boot();
// ช่องทางทดสอบอัตโนมัติ
window.punchLab = { stage, gl, dressAs(list) { forms = list; dress(); }, hunt, faces, get net() { return net; }, gang, get w() { return w; }, get mode() { return mode; }, get drill() { return drill; }, get demo() { return demo; }, demoStart, demoGo, demoEnd, input, fight, practice, home, menu, perf, opt, fx, info: () => gl.info.render, manual(v) { manual = v; }, adv: advance, frame(dt = 1 / 60) { advance(dt); draw(); }, tick() { tickWorld(); }, still() { mode = 'still'; }, shared, skip, crew, ease, measure, fat(v) { fat = v; dress(); }, ratio: () => ratio, scene, seen: () => seen, cam, C,
  brawl(items, seed = 5, map = HOME, drops = false, odd = null) { mode = 'fight'; drill = null; reset({ items, seed, map, drops, odd }); show(false); } };
