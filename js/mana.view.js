// ภาพของแรงท่า: ห้าขีดโค้งข้างปุ่มสกิล (มือถือ) หรือใต้หลอดพลังเรา (คอม) และขีดเล็กที่ป้ายของคนอื่น
// ทุกอย่างอ่านจาก f.mp ตรงๆ ไม่จำจากเหตุการณ์   เหตุการณ์ใช้แค่ตอนกดแล้วไม่พอ (เสียง สั่น และป้ายคำนิ่งๆ)   ห้ามมีอะไรกะพริบ
import { PIP, capOf } from './mana.js'; import { bill } from './sim.js';
const $ = id => document.getElementById(id), CSS = `
.mp{display:flex;gap:3px;align-items:center}.mp u{width:12px;height:10px;transform:skewX(-14deg);border:2px solid var(--ink);background:linear-gradient(90deg,#ffe14a calc(var(--p,0)*1%),#1d1226b0 0)}.r .mp{flex-direction:row-reverse}
.mp[data-dry="1"] u{border-color:#e3243b}.mp[data-dry="1"]:not(.me) u{background:#e3243b59}
.mp-no{display:none;white-space:nowrap;background:var(--red);color:#fff;font-weight:600;font-size:14px;line-height:20px;padding:0 8px}.mp-no[data-on="1"]{display:block}#skill .mp-no{position:absolute;right:calc(100% + 26px);bottom:-6px;pointer-events:none}body.touch :is(.under,#prac) .mp-no{display:none}#prac .mp-no{width:max-content;margin-top:8px}
#skill .mp{position:absolute;inset:-4px;display:block;pointer-events:none}#skill .mp u{position:absolute;left:50%;top:50%;width:14px;height:14px;margin:-7px;border-radius:50%;transform:rotate(calc(180deg + (var(--i) - 2)*23deg)) translateX(53px)rotate(calc(-180deg + (var(--i) - 2)*-23deg));background:linear-gradient(0deg,#ffe14a calc(var(--p,0)*1%),#1d1226 0)}
#skill[data-poor="1"]{background:#54486a;color:#ffffffb0}#skill.dry,.mp.dry{animation:mpno .22s}@keyframes mpno{25%{translate:-5px 0}75%{translate:5px 0}}
body.touch :is(#b0-mp,#pr-mp){display:none}#pr-mp{gap:4px;margin-top:10px;padding-left:4px}#pr-mp u{width:22px;height:16px}
body:not(.touch) .under .mp{gap:4px;margin:0 8px}body:not(.touch) .under .mp u{width:18px;height:14px}
.foe .mp{position:absolute;right:0;bottom:0;gap:2px}.foe{position:relative}.foe .mp u{width:9px;height:9px;border-width:1.5px}
[data-big="1"] .foe .mp{bottom:-4px;gap:1px}[data-big="1"] .foe .mp u{width:7px;height:6px;border-width:1px}.foe[data-out="1"] .mp{display:none}
@media(max-width:600px){.foe .mp{bottom:-8px}.foe{margin-bottom:5px}}
body.calm :is(#skill,.mp).dry{animation:none}`;
export class ManaView {
  constructor(V) { Object.assign(this, V, { at: 0, said: -999, was: [], off: 0 }); const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); }
  row(id, host, first) { let e = $(id); if (e && e.parentElement === host) return e; e?.remove(); e = document.createElement('span'); e.id = id; e.className = 'mp'; e.setAttribute('role', 'img'); e.innerHTML = [0, 1, 2, 3, 4].map(i => `<u style="--i:${i}"></u>`).join(''); first ? host.prepend(e) : host.append(e); return e; }
  draw(e, f, put, key, me) {
    const n = capOf(f); put('mp' + key, Math.floor(f.mp / PIP * 4) + n * 100, () => { const v = f.mp / PIP; [...e.children].forEach((u, i) => { u.hidden = i >= n; u.style.setProperty('--p', Math.round(Math.max(0, Math.min(1, Math.floor((v - i) * 4) / 4)) * 100)); }); e.setAttribute('aria-label', `แรงท่า ${Math.floor(v)} จาก ${n} ขีด`); });
    put('md' + key, f.mp < PIP, v => { e.dataset.dry = v ? 1 : 0; }); if (me) e.classList.add('me');
  }
  hud(w, put, ffa) {
    const on = !!w.mana; put('mp-on', on, v => { for (const e of document.querySelectorAll('.mp')) e.style.display = v ? '' : 'none'; if (!v) $('skill').dataset.poor = 0; }); if (!on) return;
    const f = w.f[0]; this.draw(this.row('sk-mp', $('skill')), f, put, 's', 1); this.draw(this.row('b0-mp', $('ch0').parentElement), f, put, 'b', 1); if (w.practice) this.draw(this.row('pr-mp', $('prac')), f, put, 'p', 1); // จอคอมตอนซ้อมไม่มีหลอดพลัง ขีดจึงอยู่ใต้แถวปุ่มฝึก
    for (const h of [$('skill'), $('ch0').parentElement, $('prac')]) if (!h.querySelector('.mp-no')) h.insertAdjacentHTML('beforeend', '<span class="mp-no">ขีดไม่พอ</span>');
    const b = bill(w, f); put('poor', b.n * PIP > f.mp, v => { $('skill').dataset.poor = v ? 1 : 0; });
    if (!ffa) this.draw(this.row('b1-mp', $('ch1').parentElement), w.f[1], put, 1); else for (let i = 1; i < w.f.length; i++) { const e = $('fo' + i); if (e) this.draw(this.row('f-mp' + i, e), w.f[i], put, i); }
  }
  // คนที่หมดขีด: พ่นควันหอบเหนือหัวเป็นพักๆ เห็นจากตัวละครเลยว่าเข้าไปได้   ทำเฉพาะคู่ที่เราเล็งอยู่ คนเยอะจะได้ไม่รก   มีคำบอกหนึ่งครั้ง ไม่ถี่กว่า 7 วินาที
  tick(w, seen) { if (!w.mana || w.phase !== 'fight') return; if (w.tick < this.said) this.said = -999;
    w.f.forEach((f, i) => { const dry = f.mp < PIP && !f.out, now = dry && !this.was[i]; this.was[i] = dry; const p = seen[i]; if (!i || !dry || !p || w.f[0].out || w.f.length > 2 && w.f[0].tg !== i) return;
      if (now && w.tick - this.said > 420) { this.said = w.tick; this.tag({ x: p.x, y: p.y + 1.6, z: p.z }, 'เขาหมดแรง บุก!', 1); }
      if (w.tick % 30 === 0) this.fx.smokeTrail(p.x, p.y + 1.75, p.z); }); }
  on(e) {
    if (e.type !== 'dry' || e.id || e.how === 'more') return; const now = performance.now(); if (now - this.at < 260) return; this.at = now;
    if (this.snd.ready()) { this.snd.tone(190, 120, .05, .30, { type: 'square', dirty: false }); this.snd.noise(1500, 700, .04, .22); }
    for (const k of ['skill', 'b0-mp', 'pr-mp']) { const q = $(k); if (!q) continue; q.classList.remove('dry'); void q.offsetWidth; q.classList.add('dry'); } this.buzz(15);
    for (const q of document.querySelectorAll('.mp-no')) q.dataset.on = 1; clearTimeout(this.off); this.off = setTimeout(() => { for (const q of document.querySelectorAll('.mp-no')) q.dataset.on = 0; }, 1100);
  }
}
