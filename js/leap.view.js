// ภาพกับคำบอกของตัวลอง ?try=leap (กติกาอยู่ js/leap.js)   ตลาดดาดฟ้าโหลดไฟล์นี้เฉพาะตอนลอง
import * as T from '../vendor/three.module.min.js';
const V3 = T.Vector3, WHITE = new T.Color('#fffdf2'), AQUA = new T.Color('#4fe3d2'), SHOWN = 2.6;
export class LeapView {
  constructor(V) { Object.assign(this, { V, told: 0, hint: 0, say: document.getElementById('map-say') }); }
  on(e) {
    if (e.type !== 'jump2') return; const { fx, snd } = this.V; if (!e.id) this.told = 1; snd.jump();
    if (e.dx || e.dz) fx.add({ k: 'streak', p: new V3(e.x - e.dx * .7, e.y + .85, e.z - e.dz * .7), dir: new V3(e.dx, 0, e.dz), mode: 'along', w: 1.7, h: .2, life: .26, ca: WHITE, cb: AQUA, z: 4 }); else fx.add({ k: 'ring', p: new V3(e.x, e.y + .08, e.z), mode: 'ground', w: .35, h: .35, w1: 1.15, h1: 1.15, life: .28, ca: WHITE, cb: AQUA, z: 4 });
  }
  // บอกครั้งเดียว ตอนที่ใช้ได้จริงครั้งแรก
  update(w, dt) { if (this.hint > 0 && (this.hint -= dt) <= 0) this.say.hidden = true; const f = w.f[0]; if (this.told || w.phase !== 'fight' || w.time < 110 || f.out || f.st !== 'jump' || f.dj || f.t < 13 || f.vy > 3) return; this.told = 1; this.hint = SHOWN; this.say.textContent = 'โดดซ้ำกลางอากาศได้ ดันก้านด้วย = พุ่ง'; this.say.hidden = false; }
}
