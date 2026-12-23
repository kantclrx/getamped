// iPhone และเบราว์เซอร์ในแอปแชต: จำแนกเครื่องถูก และเสียงปลดล็อกได้ในจังหวะที่ Safari ยอม
import test from 'node:test'; import assert from 'node:assert/strict'; import { phone, fullTip, keepTip } from '../js/phone.js'; import { Sound } from '../js/sound.js';
const IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ', is = (userAgent, n = {}, d = {}, w = {}) => phone({ userAgent, ...n }, d, w);
test('จำแนก iPhone หน้าจอโฮม แอปแชต และไม่ยุ่งกับเครื่องอื่น', () => {
  const saf = is(IP + 'Version/18.5 Mobile/15E148 Safari/604.1', { standalone: false }, {}, { ongesturestart: null }); assert.deepEqual(saf, { iphone: true, home: false, app: '', touchy: true });
  assert.equal(is(IP + 'Mobile/15E148', { standalone: true }).home, true); assert.equal(is(IP + 'Mobile/15E148 Safari Line/15.6.0').app, 'LINE');
  assert.equal(is(IP + 'Mobile/15E148 Instagram 380.0').app, 'Instagram'); assert.equal(is(IP + 'Mobile/15E148 [FBAN/MessengerForiOS;FBAV/500]').app, 'Facebook');
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.5 Safari/605.1.15'; assert.equal(is(mac, { maxTouchPoints: 0 }).iphone, false); assert.equal(is(mac, { maxTouchPoints: 5 }).iphone, true); assert.equal(is(mac, { maxTouchPoints: 5 }, { fullscreenEnabled: true }).iphone, false);
  const droid = is('Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36', { maxTouchPoints: 5 }, { fullscreenEnabled: true }); assert.deepEqual(droid, { iphone: false, home: false, app: '', touchy: false });
  assert.match(fullTip(saf), /เพิ่มไปยังหน้าจอโฮม/); assert.match(fullTip({ app: 'LINE' }), /Safari ก่อน \(เมนูของ LINE\)/); assert.match(keepTip(saf), /7 วัน/); assert.doesNotMatch(keepTip({ home: true }), /7 วัน/);
});
test('เสียง: ปลุกซ้ำทุกครั้งที่แตะ ค้าง interrupted แล้วสร้างใหม่ แต่ไม่สร้างไม่รู้จบ', async t => {
  let clock = 0, made = 0, wake = false; t.mock.method(performance, 'now', () => clock); const par = () => new Proxy({}, { get: (o, k) => o[k] ??= k === 'setValueAtTime' ? () => {} : { value: 0 } });
  const node = () => { const p = par(); return new Proxy(p, { get: (o, k) => k === 'connect' ? x => x : o[k] }); };
  class AC { constructor() { made++; this.sampleRate = 100; this.state = 'suspended'; this.calls = 0; for (const k of ['Gain', 'DynamicsCompressor', 'Convolver', 'WaveShaper']) this['create' + k] = node; } createBuffer(c, n) { return { getChannelData: () => new Float32Array(n) }; } resume() { this.calls++; if (!wake) return new Promise(() => {}); this.state = 'running'; return Promise.resolve(); } close() { return Promise.resolve(); } }
  globalThis.window = { AudioContext: AC }; const s = new Sound(); s.unlock(); assert.equal(made, 1); assert.equal(s.ready(), false); // นิ้วเริ่มแตะ: iPhone ยังไม่ยอม
  wake = true; clock = 80; s.unlock(true); await 0; assert.equal(s.ready(), true); assert.equal(made, 1); // ยกนิ้ว: ดังแล้ว
  wake = false; s.ctx.state = 'interrupted'; clock = 9000; s.unlock(true); assert.equal(made, 1); clock = 9500; s.unlock(true); assert.equal(made, 1); clock = 11000; wake = true; s.unlock(true); assert.equal(made, 2); clock = 11100; s.unlock(true); await 0; assert.equal(s.ready(), true);
  wake = false; s.ctx.state = 'interrupted'; for (let i = 0; i < 60; i++) { clock += 1600; s.unlock(true); } assert.ok(made <= 7, 'สร้างใหม่ ' + made); delete globalThis.window;
});
