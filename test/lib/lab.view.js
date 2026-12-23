// ภาพของฉากทดลอง l_cat: พิสูจน์ช่องภาพของฉาก   ใช้ใน tools/map-shots.cjs เท่านั้น
import * as T from '../../vendor/three.module.min.js';
export class View {
  constructor(V) { this.V = V; this.log = { on: 0, update: 0, mem: 0 }; this.lift = .4; this.back = 2; this.m = new T.Mesh(new T.SphereGeometry(1.4, 16, 12), new T.MeshBasicMaterial({ color: '#ff9f2f' })); this.m.position.set(0, 1.5, -11); V.scene.add(this.m); }
  on() { this.log.on++; }
  update(w, prev, a, time) { this.log.update++; if (prev.mem) this.log.mem++; this.m.position.y = 1.5 + Math.sin(time * 2) * .3; }
  show(v) { this.m.visible = v; }
}
