// หน้ารายการท่า และป้ายใต้ฉากสาธิต   ข้อความกับฉากมาจาก guide.js ไฟล์นี้มีแต่การแสดงผล
import { groups, guideOf } from './guide.js'; import { ITEMS } from './moves.js';
const $ = id => document.getElementById(id);
const PADS = [['way', 'เดิน', 'WASD'], ['run', 'วิ่ง', 'Shift'], ['jump', 'โดด', 'Space'], ['guard', 'กัน', 'L'], ['atk', 'ตี', 'J'], ['skill', 'สกิล', 'K'], ['ult', 'อัลติ', 'I']];
const HOW = { atk: 'กดตีรัวๆ', skill: 'กดสกิล', hold: 'กดสกิลค้าง', dash: 'วิ่งอยู่แล้วกดตี', rskill: 'วิ่งอยู่แล้วกดสกิล', jatk: 'โดดแล้วกดตี', jskill: 'โดดแล้วกดสกิล', gatk: 'กดกันแล้วกดตีทันที', gskill: 'กดกันแล้วกดสกิลทันที', ult: 'เกจเต็มแล้วกดอัลติ' };
export const rowsOf = item => groups(item).flatMap(g => g.rows);
// live = แตะแล้วเล่นให้ดูได้   ระหว่างสู้จริงหรือออนไลน์มีแต่ข้อความ
export function drawList(item, live) {
  let i = 0; const line = r => { const T = live ? 'button' : 'div'; return `<${T} class="mv" data-i="${i++}"><span class="k">${r.press}</span><b>${r.name}</b><span class="what">${r.what}</span><span class="when">${r.when}</span></${T}>`; };
  $('l-name').textContent = ITEMS[item].name; $('l-quirk').textContent = guideOf(item).rule; $('l-live').textContent = live ? 'แตะท่าไหน ตัวละครจะเล่นท่านั้นให้ดู' : 'กำลังสู้อยู่ จึงอ่านได้อย่างเดียว ถ้าอยากเห็นท่าจริง เปิดหน้านี้จากหน้าแรกหรือตอนซ้อม';
  $('list').innerHTML = groups(item).map(g => `<section><h3>${g.name}${g.how ? `<small>${g.how}</small>` : ''}</h3><div class="mvs">${g.rows.map(line).join('')}</div></section>`).join('');
}
// ป้ายของท่าที่กำลังเล่นให้ดู
export function drawCard(rows, i, scene) {
  const r = rows[i], used = new Set(scene.me.flatMap(k => k.words).map(k => k === 'mash' ? 'atk' : ['fwd', 'back', 'left', 'right'].includes(k) ? 'way' : k)), key = !document.body.classList.contains('touch');
  $('s-name').textContent = r.name; $('s-how').textContent = r.extra ? r.press : r.press.includes('หรือ') ? 'กด ' + r.press : HOW[r.slot]; $('s-form').textContent = r.form ? r.form.name : ''; $('s-form').hidden = !r.form;
  $('s-what').textContent = r.what; $('s-when').textContent = r.when; $('s-n').textContent = `${i + 1}/${rows.length}`;
  $('s-pads').innerHTML = PADS.filter(p => used.has(p[0])).map(([k, n, c]) => `<i data-k="${k}">${n}${key ? ` <u>${c}</u>` : ''}</i>`).join(''); held = {};
}
let held = {};
export function lightPads(q) {
  const on = { way: q.x || q.z, run: q.run, jump: q.jump, guard: q.guard, atk: q.atk, skill: q.skill || q.skillHeld, ult: q.ult };
  for (const el of $('s-pads').children) { const k = el.dataset.k, was = held[k] > 0; held[k] = on[k] ? 9 : Math.max(0, (held[k] || 0) - 1); if (was !== held[k] > 0) el.dataset.on = held[k] > 0 ? 1 : 0; }
}
