// สวิตช์เงียบๆ ใต้แถวเลือกของ: ร่างเดิม หรือร่างใหม่   โผล่เฉพาะของที่มีร่างใหม่ ไม่เกี่ยวกับกติกา
import { formsOf, skinFor, wakeOf } from './kits/forms.js';
// box = ที่จะต่อท้าย   form = { ของ: ร่าง } ที่จำไว้   done = เรียกเมื่อเปลี่ยน
export function formSwitch(box, item, form, done, woke) { // woke = ร่างตื่นปลดแล้ว
  const all = [...formsOf(item), woke && wakeOf(item)].filter(Boolean); if (!all.length) return; const now = skinFor(item, form[item]), s = document.createElement('span'); s.className = 'seg forms'; s.setAttribute('role', 'radiogroup'); s.setAttribute('aria-label', 'เลือกร่าง');
  s.innerHTML = [{ id: item, name: 'ร่างเดิม' }, ...all].map(v => `<label><input type="radio" name="${box.id}-form" value="${v.id}"${v.id === now ? ' checked' : ''}><span>${v.name}</span></label>`).join('');
  s.onchange = e => { if (e.target.value === item) delete form[item]; else form[item] = e.target.value; done(); }; box.append(' ', s);
}
