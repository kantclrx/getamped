// นาฬิกาปลอมของหน้า ใช้ร่วมกันใน hunt-chase.cjs กับ hunt-bet.cjs
module.exports = async pg => {
  await pg.addInitScript(() => { const raf = requestAnimationFrame.bind(window), pn = performance.now.bind(performance); let on = false, now = 0, Q = []; window.requestAnimationFrame = f => on ? (Q.push([f.id = (window.rid = (window.rid || 1e6) + 1), f]), f.id) : raf(f); const caf = cancelAnimationFrame.bind(window); window.cancelAnimationFrame = i => { Q = Q.filter(q => q[0] !== i); if (!on) caf(i); }; performance.now = () => on ? now : pn();
    // เฟรมที่ไม่ได้ถ่ายไม่ต้องวาดจริง
    window.blind = false; let screen = true; const G = WebGL2RenderingContext.prototype, bf = G.bindFramebuffer; G.bindFramebuffer = function (t, b) { screen = !b; bf.call(this, t, b); }; for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'clear']) { const f = G[k]; G[k] = function (...a) { if (!blind || !screen) f.apply(this, a); }; }
    window.hold = () => { now = pn(); on = true; }; window.go = (ms, stop, see) => { let t = 0; blind = !see; for (; t < ms && !stop?.(); t += 1000 / 60) { now += 1000 / 60; const L = Q; Q = []; for (const [, f] of L) f(now); } blind = false; return Math.round(t); }; });
};
