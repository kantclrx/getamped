// รูปของแต่ละชิ้น ถ่ายจากตัวละครจริงในเกม  ของที่ยังไม่มีเห็นเป็นเงาดำ
import * as T from '../vendor/three.module.min.js';
import { Actor } from './rig.js'; import { shared } from './look.js'; import { ITEMS } from './sim.js'; import { KITS } from './kits/index.js'; import { SKINS } from './kits/forms.js';
export class Portraits {
  constructor(gl, geo, size = 224) { this.size = size; this.gl = gl; this.geo = geo; this.kept = {}; }
  // look: 0-3 ผู้เล่น 4 จอมโจร -1 หุ่น   dark: สีเงา หรือว่างถ้าให้เห็นสีจริง
  // skin: ร่างของชิ้นนั้น
  get(item, look, dark = '', skin = item, st = 'idle') {
    const key = skin + look + dark + (st === 'idle' ? '' : st); if (this.kept[key]) return this.kept[key]; if (!ITEMS[item]) return '';
    const { gl } = this, N = this.size; if (!this.scene) { this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(24, 1, .1, 40); this.rt = new T.WebGLRenderTarget(N, N, { samples: 4, stencilBuffer: true }); this.act = new Actor(this.scene, this.geo(look, skin)); this.px = new Uint8Array(N * N * 4); }
    const a = this.act, S = shared, was = [S.uRes.value.clone(), S.uOut.value, S.uInk.value]; a.wear(this.geo(look, skin), item, skin);
    const f = { id: 0, item, st, t: 20, move: '', serial: (this.n = (this.n || 0) + 1), react: '', stop: 0, vx: 0, vz: 0, vy: 0, x: 0, y: 0, z: 0, gait: 0, charge: 0, film: 3, hp: 100, hits: [], k: KITS[item]?.state?.() ?? null, box: null };
    for (let i = 0; i < 40; i++) a.update(f, new T.Vector3(), SKINS[skin]?.portrait ?? .35, 20 + i, i / 60, 1 / 60); a.show(true, false);
    const near = look >= 0 && look < 4; this.cam.position.set(.4, near ? 1.4 : 1.45, near ? 4.1 : 5.6); this.cam.lookAt(0, near ? 1.08 : .98, 0); this.cam.updateMatrixWorld(); S.uRes.value.set(N, N); S.uOut.value = 2.4; S.uInk.value = 0;
    const old = gl.getRenderTarget(), col = gl.getClearColor(new T.Color()), al = gl.getClearAlpha(); gl.setRenderTarget(this.rt); gl.setClearColor(0, 0); gl.clear(); gl.render(this.scene, this.cam); gl.readRenderTargetPixels(this.rt, 0, 0, N, N, this.px); gl.setRenderTarget(old); gl.setClearColor(col, al); S.uRes.value.copy(was[0]); S.uOut.value = was[1]; S.uInk.value = was[2];
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = N; const im = g.createImageData(N, N), tint = dark && new T.Color(dark).toArray();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = ((N - 1 - y) * N + x) * 4, o = (y * N + x) * 4, q = this.px[i + 3]; for (let k = 0; k < 3; k++) im.data[o + k] = tint ? tint[k] * 255 : this.px[i + k]; im.data[o + 3] = q; }
    g.putImageData(im, 0, 0); return this.kept[key] = c.toDataURL();
  }
}
