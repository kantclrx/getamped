// ตัวในหมึกสามตัว วาดด้วยพู่กันบนผ้าใบครั้งเดียวตอนใช้ครั้งแรก ตัวละสี่เฟรม สลับช้าๆ แบบการ์ตูนมือ   ไม่มีไฟล์รูป
// จิ้งจก = มองจากบน แปะไปกับพื้น ขาสี่ข้างกางแผ่ หนวดกับเขาจิ๋วเพราะมันคิดว่าตัวเองเป็นมังกร   จระเข้ = มองข้าง ตัวเตี้ยยาว อ้าปากค้าง หลังเป็นซี่
// มังกร = มองข้าง ลอยเหนือพื้น แผงคอเป็นเส้นพู่กันปาดไปข้างหลัง เขาเป็นขนพู่กันสองกำ หางเป็นปลายพู่กันจุ่มหมึก
// ทุกตัวหันขวา   หน่วยที่วาดคือเมตร   x = 0 อยู่ปลายปาก ลบไปทางหาง   y ขึ้น
const INKY = '#17131f', SHEEN = '#4a3d66', CREAM = '#fff4dc', GOLD = '#ffc93c', RED = '#e0452f', PI = Math.PI, sin = Math.sin, cos = Math.cos;
// len ยาว  up สูงเหนือแกนตัว  down ต่ำกว่าแกน  lead ที่ว่างหน้าปาก   ช่องในแผ่นรวม: y เริ่ม สูง กว้างช่องละ (พิกเซล)
export const CELL = [null, { len: 1.56, up: .64, down: .64, lead: .16, y: 0, h: 192, w: 256 }, { len: 2.95, up: .60, down: .52, lead: .18, y: 192, h: 240, w: 512 }, { len: 5.12, up: 1.18, down: 1.02, lead: .30, y: 432, h: 224, w: 512 }];
export const SIZE = [2048, 656], POSES = 4;

const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// เส้นพู่กัน: จุดผ่าน กับความหนาที่แต่ละช่วง   คืนรูปปิดหนึ่งรูป
function brush(pts, wide) {
  const n = 26, at = u => { const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), t = f - i, p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)]; return [0, 1].map(k => .5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)); };
  const L = [], R = []; for (let i = 0; i <= n; i++) { const u = i / n, a = at(Math.max(0, u - .01)), b = at(Math.min(1, u + .01)), p = at(u), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = wide(u); L.push([p[0] - dy / l * w, p[1] + dx / l * w]); R.push([p[0] + dy / l * w, p[1] - dx / l * w]); }
  return [...L, ...R.reverse()];
}
const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
const poly = (P, pts) => { if (area(pts) < 0) pts = [...pts].reverse(); P.moveTo(...pts[0]); for (const p of pts.slice(1)) P.lineTo(...p); P.closePath(); };
const oval = (P, x, y, a, b, r = 0) => { P.moveTo(x + a * cos(r), y + a * sin(r)); P.ellipse(x, y, a, b, r, 0, PI * 2); };

/* ---------- ตัวละตัว: เติม P.ink (ตัวดำ) แล้ววาดรายละเอียดทับใน over(g) ---------- */
function gecko(k) {
  const ink = new Path2D(), s = sin(k * PI / 2), body = brush([[-.02, 0], [-.18, 0], [-.42, .02 * s], [-.66, -.02 * s], [-.92, .10 * s], [-1.18, -.10 * s], [-1.46, .16 * s]], u => u < .08 ? .05 + u * 1.2 : u < .22 ? .15 - (u - .08) * .35 : u < .55 ? .105 + .055 * sin((u - .22) / .33 * PI) : .10 * (1 - (u - .55) / .47)); poly(ink, body);
  const leg = (x, side, fore) => { const swing = (fore ? s : -s) * side * .13, foot = [x + (fore ? .14 : -.12) + swing, side * .40]; poly(ink, brush([[x, 0], [x + swing * .3 + (fore ? -.05 : .05), side * .22], foot], u => .046 - u * .014)); for (const a of [-.9, -.3, .3, .9]) { const t = [foot[0] + sin(a) * .11 + .02, foot[1] + side * cos(a) * .10]; poly(ink, brush([foot, t], () => .017)); oval(ink, t[0], t[1], .031, .031); } };
  for (const side of [-1, 1]) { leg(-.40, side, 1); leg(-.70, side, 0); poly(ink, brush([[-.20, side * .09], [-.31, side * .19], [-.29, side * .25]], u => .032 * (1 - u) + .006)); } // เขาจิ๋ว
  return { ink, over(g) {
    for (const side of [-1, 1]) { g.fillStyle = CREAM; g.beginPath(); oval(g, -.135, side * .098, .066, .058); g.fill(); g.fillStyle = GOLD; g.beginPath(); oval(g, -.13, side * .098, .048, .044); g.fill(); g.fillStyle = INKY; g.beginPath(); oval(g, -.122, side * .098, .036, .013); g.fill(); g.strokeStyle = GOLD; g.lineWidth = .020; g.beginPath(); g.moveTo(-.03, side * .04); g.quadraticCurveTo(.06, side * .09, .02, side * (.21 + .03 * s)); g.stroke(); } // หนวดมังกรของมัน
    g.strokeStyle = SHEEN; g.lineWidth = .022; g.beginPath(); g.moveTo(-.34, 0); g.quadraticCurveTo(-.6, -.02 * s, -1.0, .06 * s); g.stroke(); for (const x of [-.46, -.58, -.70]) { g.beginPath(); g.moveTo(x, -.07); g.lineTo(x - .03, 0); g.lineTo(x, .07); g.stroke(); }
  } };
}
function croc(k) {
  const ink = new Path2D(), s = sin(k * PI / 2), c = cos(k * PI / 2), gape = .20 + .05 * s, hy = .06;
  // ลำตัวกับหาง หลังโค้ง ท้องแบน
  poly(ink, [[-.80, .20], [-1.0, .21], [-1.30, .20], [-1.65, .15], [-2.0, .07 + .03 * s], [-2.35, .02 + .09 * s], [-2.62, .04 + .16 * s], [-2.88, .14 + .24 * s], [-2.62, -.07 + .15 * s], [-2.34, -.11 + .09 * s], [-2.0, -.14 + .03 * s], [-1.6, -.20], [-1.15, -.22], [-.85, -.19], [-.68, -.10]]);
  // หัว: กรามบนเชิด กรามล่างอ้า
  poly(ink, [[-.66, -.12], [-.96, -.10], [-1.0, .18], [-.80, .32], [-.68, .30], [-.56, .21 + gape * .15], [-.28, .15 + gape * .55], [-.12, .18 + gape * .85], [-.05, .13 + gape * .95], [-.02, .04 + gape * .9], [-.12, .02 + gape * .75], [-.34, .03 + gape * .35], [-.60, hy - .04]]);
  poly(ink, [[-.70, .04], [-.42, -.02 - gape * .30], [-.18, -.04 - gape * .75], [-.06, -.02 - gape * .95], [-.05, -.11 - gape * .95], [-.22, -.15 - gape * .80], [-.48, -.17 - gape * .25], [-.90, -.18]]);
  // ซี่หลัง
  for (let i = 0; i < 11; i++) { const x = -1.0 - i * .162, y = x > -1.65 ? .21 - (x + 1.1) * (x + 1.1) * .18 : .15 + (x + 1.65) * .21 + (x < -2.1 ? -.17 * s * (x + 2.1) : 0), h = .115 - i * .004; poly(ink, [[x + .075, y - .05], [x - .05, y + h], [x - .085, y - .06]]); }
  // ขาเตี้ย สี่ข้างสลับกัน
  const leg = (x, w, far) => { const a = w * .17, up = Math.max(0, far ? -c : c) * .06; poly(ink, brush([[x, -.08], [x + .07 + a * .5, -.26 + up], [x + a, -.40 + up]], u => .085 - .03 * u)); poly(ink, brush([[x + a - .04, -.41 + up], [x + a + .15, -.42 + up]], () => .038)); };
  leg(-1.06, s, 0); leg(-1.24, -s, 1); leg(-1.72, -s, 0); leg(-1.88, s, 1);
  poly(ink, brush([[-.82, .28], [-.94, .42], [-1.10, .47]], u => .045 * (1 - u) + .01)); // เขางอกมาข้างเดียว ใกล้เป็นมังกรแล้ว
  return { ink, over(g) {
    g.fillStyle = RED; g.beginPath(); g.moveTo(-.56, .04); g.lineTo(-.30, .03 + gape * .2); g.lineTo(-.20, -.02 - gape * .5); g.lineTo(-.44, -.05 - gape * .2); g.closePath(); g.fill();
    g.fillStyle = CREAM; for (let i = 0; i < 6; i++) { const u = i / 5, x = -.50 + u * .43, y = .03 + gape * (.15 + u * .62), h = .085 - .02 * Math.abs(u - .6); g.beginPath(); g.moveTo(x - .032, y + .022); g.lineTo(x + .032, y + .030); g.lineTo(x + .004, y - h); g.closePath(); g.fill(); const Y = -.03 - gape * (.20 + u * .62); g.beginPath(); g.moveTo(x - .03, Y - .02); g.lineTo(x + .034, Y - .028); g.lineTo(x + .012, Y + h * .85); g.closePath(); g.fill(); }
    g.fillStyle = CREAM; g.beginPath(); oval(g, -.76, .225, .082, .070); g.fill(); g.fillStyle = GOLD; g.beginPath(); oval(g, -.752, .225, .064, .055); g.fill(); g.fillStyle = INKY; g.beginPath(); oval(g, -.740, .225, .016, .052); g.fill(); g.beginPath(); g.moveTo(-.88, .33); g.lineTo(-.66, .250); g.lineTo(-.66, .33); g.closePath(); g.fill(); // คิ้วขมวด
    g.strokeStyle = SHEEN; g.lineWidth = .030; for (const [x, y, r] of [[-1.14, .02, .09], [-1.38, .01, .09], [-1.62, .0, .08], [-1.86, -.02, .065]]) { g.beginPath(); g.arc(x, y, r, -1.1, 1.1); g.stroke(); } g.strokeStyle = CREAM; g.lineWidth = .022; g.beginPath(); g.moveTo(-.84, -.12); g.quadraticCurveTo(-1.2, -.18, -1.66, -.13); g.stroke();
  } };
}
function dragon(k) {
  const ink = new Path2D(), ph = k * PI / 2, s = sin(ph), c = cos(ph), W = (a, u) => sin(ph - u * 3.2 + a), spine = x => [x, -.02]; // ตัวตรง ให้แผ่นที่มันแปะอยู่เลื้อยเอง
  poly(ink, brush([[-.62, .03], [-1.3, 0], [-2.1, 0], [-2.9, 0], [-3.7, 0], [-4.25, 0]], u => .245 - .02 * Math.abs(u - .25) - .17 * sm(.35, 1, u)));
  // หัว: จมูกงอน กรามเปิดนิดเดียว คางมีเครา
  poly(ink, [[-.70, -.20], [-.88, .02], [-.80, .30], [-.62, .39], [-.48, .33], [-.36, .24], [-.20, .23], [-.10, .30], [-.01, .25], [0, .12], [-.06, .05], [-.24, .045], [-.44, .0]]);
  poly(ink, [[-.52, .0], [-.30, -.05 - .03 * s], [-.12, -.07 - .04 * s], [-.09, -.15 - .04 * s], [-.24, -.21 - .03 * s], [-.46, -.23], [-.76, -.20]]);
  // เครากับเขา = กำขนพู่กัน
  for (const [a, b] of [[-.30, -.40], [-.40, -.47], [-.52, -.44]]) poly(ink, brush([[a, -.18], [a - .06, b * .8], [a - .20 + .03 * c, b]], u => .040 * (1 - u) + .004));
  for (const [x, y, l, h, w] of [[-.66, .33, .92, .40, .052], [-.56, .36, .74, .54, .044]]) { poly(ink, brush([[x, y], [x - l * .28, y + h * .50], [x - l * .62, y + h * .66], [x - l, y + h * 1.10]], u => w * (1 - u * .9) + .004)); poly(ink, brush([[x - l * .40, y + h * .56], [x - l * .44, y + h * .95], [x - l * .60, y + h * 1.28]], u => w * .72 * (1 - u) + .004)); }
  // แผงคอ: ปาดพู่กันไปข้างหลัง ยาวไล่กัน ปลายแหลม
  for (let i = 0; i < 6; i++) { const u = i / 5, x = -.78 - u * .60, y = .20, l = .66 - u * .10, f = W(i * .9, u) * .07; poly(ink, brush([[x + .16, y - .16], [x - l * .20, y + .16 + f * .5], [x - l * .62, y + .22 - u * .05 + f], [x - l, y + .40 - u * .14 + f * 1.6]], v => (.02 + .115 * sin(Math.min(1, v * 1.5 + .2) * PI * .6)) * (1 - v) ** .8 + .003)); }
  for (let i = 0; i < 4; i++) { const u = i / 3, x = -.74 - u * .46, l = .50 - u * .10, f = W(i * .9 + 1, u) * .05; poly(ink, brush([[x + .08, -.06], [x - l * .40, -.28 + f], [x - l, -.44 + u * .08 + f * 2]], v => .085 * (1 - v) + .003)); }
  // ครีบหลังเป็นฟันเลื่อยเอนไปข้างหลัง
  for (let i = 0; i < 12; i++) { const x = -1.62 - i * .22, t = .215 - .15 * sm(1.6, 4.2, -x), h = .21 - i * .010; poly(ink, [[x + .10, t - .05], [x - .14, t + h], [x - .10, t - .05]]); }
  // หาง = ปลายพู่กันชุ่มหมึก
  poly(ink, brush([[-4.10, 0], [-4.35, .02], [-4.62, .04 + .05 * s], [-4.98, .02 + .16 * s]], u => u < .35 ? .07 + u * .42 : .217 * (1 - (u - .35) / .65) ** .8 + .004)); for (const d of [-1, 1]) poly(ink, brush([[-4.30, .04 * d], [-4.58, .20 * d], [-4.84, .22 * d + .12 * s]], u => .055 * (1 - u) + .004));
  // ขาสองคู่ กรงเล็บสี่
  const leg = (x, w) => { const f = [x + .10 + w * .20, -.72 + Math.max(0, w) * .10]; poly(ink, brush([[x, -.08], [x - .16 + w * .1, -.40], f], u => .13 - .072 * u)); for (const a of [-.5, 0, .5, 1.15]) poly(ink, brush([f, [f[0] + .11 * cos(a - .55), f[1] + .11 * sin(a - .85)], [f[0] + .22 * cos(a - .75), f[1] + .20 * sin(a - .95)]], u => .038 * (1 - u) + .006)); poly(ink, brush([[x - .06, -.34], [x - .30, -.42], [x - .46, -.34 + .04 * w]], u => .045 * (1 - u) + .004)); };
  leg(-1.42, s); leg(-1.72, -c); leg(-3.02, -s); leg(-3.26, c);
  return { ink, wisp(g, fat = 0) { g.lineCap = 'round'; for (const [d, w] of [[0, .036], [1, .028]]) { g.lineWidth = w + fat; g.beginPath(); g.moveTo(-.10, .24 - d * .05); g.bezierCurveTo(.22, .34 + .05 * s, .10, .70 - d * .22, -.24 - d * .10, .72 - d * .26 + .05 * c); g.bezierCurveTo(-.44, .74 - d * .28, -.44, .90 - d * .30, -.62 - d * .1, .86 - d * .30 + .05 * s); g.stroke(); } }, over(g) {
    g.fillStyle = RED; g.beginPath(); g.moveTo(-.46, .0); g.lineTo(-.12, .045); g.lineTo(-.14, -.06 - .04 * s); g.lineTo(-.40, -.04 - .02 * s); g.closePath(); g.fill();
    g.fillStyle = CREAM; for (const [x, h] of [[-.10, .10], [-.17, .065], [-.24, .055], [-.31, .05]]) { g.beginPath(); g.moveTo(x - .028, .055); g.lineTo(x + .028, .055); g.lineTo(x + .004, .055 - h); g.closePath(); g.fill(); } g.beginPath(); g.moveTo(-.18, -.075 - .04 * s); g.lineTo(-.12, -.075 - .04 * s); g.lineTo(-.14, .02 - .03 * s); g.closePath(); g.fill();
    // ท้องเป็นปล้องสีครีม
    g.strokeStyle = CREAM; g.lineWidth = .030; for (let i = 0; i < 17; i++) { const x = -1.02 - i * .185, t = .215 - .15 * sm(1.6, 4.2, -x); g.beginPath(); g.moveTo(x, -t * .92); g.quadraticCurveTo(x + .07, -t * .62, x + .02, -t * .34); g.stroke(); }
    g.strokeStyle = SHEEN; g.lineWidth = .028; for (let i = 0; i < 15; i++) { const x = -1.06 - i * .205, t = .215 - .15 * sm(1.6, 4.2, -x); g.beginPath(); g.arc(x, t * .20, t * .42, -1.2, 1.2); g.stroke(); }
    // ขนหมึกในแผงคอ
    g.lineWidth = .020; for (let i = 0; i < 7; i++) { const u = i / 6, x = -.78 - u * .55, f = W(i * .6, u) * .05; g.beginPath(); g.moveTo(x, .18 - u * .06); g.quadraticCurveTo(x - .22, .34 - u * .10 + f, x - .46, .40 - u * .12 + f * 2); g.stroke(); }
    // ดวงตาที่เพิ่งแต้ม
    g.fillStyle = CREAM; g.beginPath(); g.moveTo(-.73, .20); g.quadraticCurveTo(-.58, .335, -.40, .185); g.quadraticCurveTo(-.56, .105, -.73, .20); g.fill(); g.fillStyle = GOLD; g.beginPath(); oval(g, -.555, .20, .072, .072); g.fill(); g.fillStyle = INKY; g.beginPath(); oval(g, -.545, .20, .020, .066); g.fill(); g.fillStyle = CREAM; g.beginPath(); oval(g, -.575, .228, .016, .016); g.fill();
    g.strokeStyle = GOLD; g.lineWidth = .026; g.lineCap = 'round'; g.beginPath(); g.moveTo(-.76, .30); g.quadraticCurveTo(-.58, .385, -.40, .265); g.stroke(); // คิ้วทอง
  } };
}
const DRAW = [null, gecko, croc, dragon];
let sheet = null;
export function atlas(T) {
  if (sheet) return sheet; const c = document.createElement('canvas'); [c.width, c.height] = SIZE; const g = c.getContext('2d'); g.lineJoin = 'round';
  for (let b = 1; b < 4; b++) for (let k = 0; k < POSES; k++) { const C = CELL[b], d = DRAW[b](k); g.save(); g.beginPath(); g.rect(k * C.w, C.y, C.w, C.h); g.clip(); g.translate(k * C.w, C.y); g.scale(C.w / (C.len + C.lead), -C.h / (C.up + C.down)); g.translate(C.len, -C.up);
    const rim = [0, .15, .17, .19][b]; g.strokeStyle = g.fillStyle = CREAM; g.lineJoin = 'round'; g.lineWidth = rim; g.stroke(d.ink); d.wisp?.(g, rim * .7);
    g.fillStyle = INKY; g.fill(d.ink); if (d.wisp) { g.strokeStyle = GOLD; d.wisp(g); } d.over(g); g.restore(); }
  sheet = new T.CanvasTexture(c); sheet.colorSpace = T.NoColorSpace; sheet.anisotropy = 4; sheet.premultiplyAlpha = true; return sheet;
}
