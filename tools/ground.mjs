// หาที่ที่ยังคิดว่าสนามเป็นวงกลมรอบจุด 0,0   node tools/ground.mjs = รายงาน   node tools/ground.mjs fix = แก้แบบกลไกให้ก่อน ที่เหลือแก้มือ (วิธีอยู่ใน docs/kits.md หัวข้อ "พื้นสนาม")
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), FILES = ['js/bot.js', 'js/crowd.js', 'js/chase.js', 'js/drops.js', 'js/drops.bot.js', ...readdirSync(ROOT + 'js/kits').filter(f => f.endsWith('.js')).map(f => 'js/kits/' + f)];
const A = '((?:[^(),]|\\([^()]*\\))+)', VS = '(?=\\s*[<>]=?\\s*(?:c\\.|V\\.)?w\\.R)'; // A = ตัวเลขหนึ่งช่อง   VS = กำลังเทียบกับ w.R
const FIX = [
  [new RegExp(`S\\.hyp\\(${A}, ${A}\\)${VS}`, 'g'), 'S.rad(w, $1, $2)'],
  [new RegExp(`Math_?\\.hypot\\(${A}, ${A}\\)${VS}`, 'g'), 'eyes.rad(w, $1, $2)'],
  // ทิศกลับเข้าพื้นของบอต: hx hz มากับ c เหมือน r
  [/- me\.([xz]) \/ \(r \|\| 1\)/g, '+ h$1'], [/- me\.([xz]) \/ r\b/g, '+ h$1'], [/-me\.([xz]) \/ (?:r\b|\(r \|\| 1\))/g, 'h$1'],
];
// ฟังก์ชันของบอตที่ใช้ hx hz ux uz (ทางกลับเข้าพื้น ทางออก) แต่ยังไม่ได้หยิบออกมาจาก c: เติมให้ในวงเล็บ
function names(s) {
  const L = s.split('\n'), head = /^    \w+\(|^function |^export function /, at = i => { let j = i; while (j > 0 && !head.test(L[j])) j--; return j; };
  const bot = L.findIndex(l => /^  bot: \{/.test(l)); L.forEach((l, i) => { if (i < bot || !/\b[hu][xz]\b/.test(l)) return; const from = at(i); for (const n of ['hx', 'hz', 'ux', 'uz']) { if (!new RegExp(`(?<![.\\w])${n}\\b`).test(l)) continue; const body = L.slice(from, i + 1).join('\n'); if (new RegExp(`[{[,] ?${n}\\b[^\\n]*?[\\]}](?: = |\\))`).test(body.slice(0, body.length))) continue; for (let j = from; j <= i; j++) { const m = L[j].match(/\{ ([^{}]*?)\br\b(, nx, nz)?([^{}]*?) \}( = c\b|\))/) || L[j].match(/\{ ([^{}]*?)\bme\b()([^{}]*?) \}( = c\b|\))/); if (m) { const cut = L[j].indexOf(m[0]) + m[0].lastIndexOf(' }' + m[4]); L[j] = L[j].slice(0, cut) + ', ' + n + L[j].slice(cut); break; } } } });
  return L.join('\n');
}
// ที่ยังเหลือ: ระยะจาก 0,0 (สองช่องเป็น x กับ z ของสิ่งเดียวกัน) หรือหารด้วย r เพื่อหาทิศเข้ากลาง
const BAD = [[/\b(\w+) = (?:S\.hyp|Math_?\.hypot|\bhyp)\([^()-]*x\b[^()-]*z\b[^()-]*\)(?=[^\n]*\b\1 [<>]=? (?:c\.|V\.)?w\.R)/, 'ระยะจากกลางสนามที่เอาไปเทียบกับ w.R'], [/(?:S\.hyp|Math_?\.hypot|\bhyp)\(([\w.]*?)x, \1z\)(?=\s*[<>-]=?\s*(?:c\.|V\.)?w\.R)/, 'ระยะจากกลางสนามเทียบกับ w.R'], [/me\.[xz] \/ (?:c\.)?(?:r\b|\(r \|\| 1\))/, 'ทิศเข้ากลางสนาม'], [/w\.R [+-] [\d.]+\) \/ /, 'ย้ายไปที่ขอบแบบวงกลม'], [/\.x \/ \w+ \* \((?:c\.|V\.)?w\.R/, 'ย้ายไปที่ขอบแบบวงกลม'], [/\b(\w+)\.x \+ \1\.x \/ \w+/, 'ทิศออกจากกลางสนาม'], [/me\.x \/ e\b/, 'ทิศเข้ากลางสนาม']];
export function scan() { const out = []; for (const f of FILES) readFileSync(ROOT + f, 'utf8').split('\n').forEach((l, i) => { if (/\/\/ ลานกลมเท่านั้น/.test(l)) return; for (const [re, why] of BAD) { const m = l.match(re); if (m) out.push(`${f}:${i + 1} ${why}: ${l.slice(Math.max(0, m.index - 20), m.index + 60)}`); } }); return out; }
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'fix') for (const f of FILES) {
    const old = readFileSync(ROOT + f, 'utf8'); let s = old.split('\n').map(l => { if (/\/\/ ลานกลมเท่านั้น/.test(l)) return l; for (const [a, b] of FIX) l = l.replace(a, b); return l; }).join('\n');     if (!f.includes('.view.')) s = names(s); if (/(?<![.\w])eyes\.(rad|home|out|inside|rim)\(/.test(s) && !/import \{[^}]*\beyes\b/.test(s)) { const at = f.includes('/kits/') ? '../maps.js' : './maps.js', L = s.split('\n'); let i = 0; while (L[i].startsWith('//')) i++; L.splice(i, 0, `import { eyes } from '${at}';`); s = L.join('\n'); }
    if (s === old) continue; writeFileSync(ROOT + f, s); console.log('แก้', f);
  }
  const left = scan(); console.log(left.length ? left.join('\n') : 'ไม่เหลือที่คิดว่าสนามเป็นวงกลม'); process.exitCode = left.length ? 1 : 0;
}
