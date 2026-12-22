// ห้องปลอมสำหรับทดสอบในเครื่อง (?fakeroom=ดีเลย์ขาเดียวเป็น ms) เลียนแบบ claude.use('room') เฉพาะส่วนที่เกมใช้
// ไฟล์นี้ไม่ถูกโหลดเลยเมื่อเปิดเกมจริง
const wait = (f, ms) => setTimeout(f, ms), GAP = 1000 / 30;
export function makeRoom({ wire, delay = 0, jitter = 0, drop = 0, now = () => performance.now(), later = wait, frame = f => later(f, 16), random = Math.random, id = random().toString(36).slice(2, 12) }) {
  const joined = new Map(), post = d => wire.post(JSON.stringify(d));
  wire.listen(text => { if (random() < drop) return; const d = JSON.parse(text); if (d.from === id) return; later(() => joined.get(d.room)?.hear(d), Math.max(0, delay + (random() + random() - 1) * jitter)); });
  const make = name => {
    let mine = {}, seq = 0, live = true, due = false, sentAt = -1e9, snap = Object.freeze([]), dirty = false; const others = new Map(), subs = new Set(), fields = { by: null, isMe: true, kind: 'viewer', guest: false };
    const build = () => { snap = Object.freeze([{ ...fields, peer: id, sameTab: true, presence: mine, updatedAt: now() }, ...[...others].map(([peer, o]) => ({ ...fields, peer, sameTab: false, presence: o.presence, updatedAt: o.at }))]); };
    const tell = () => { build(); if (dirty) return; dirty = true; frame(() => { dirty = false; if (live) for (const f of [...subs]) f({ peers: snap }); }); };
    const flush = () => { due = false; if (!live) return; sentAt = now(); post({ room: name, from: id, seq: ++seq, p: mine }); };
    const beat = () => { if (!live) return; flush(); for (const [k, o] of others) if (now() - o.seen > 5000) { others.delete(k); tell(); } later(beat, 1000); };
    const api = {
      name, connected: () => live, peers: () => snap,
      presence(patch) {
        if (!live) return Promise.reject(Object.assign(new Error('left'), { code: 'invalid_argument' })); const next = { ...mine, ...JSON.parse(JSON.stringify(patch)) }; for (const k in next) if (next[k] === null) delete next[k];
        if (new TextEncoder().encode(JSON.stringify(next)).length > 4096) return Promise.reject(Object.assign(new Error('too big'), { code: 'invalid_argument' }));
        mine = Object.freeze(next); tell(); if (!due) { due = true; later(flush, Math.max(0, sentAt + GAP - now())); } return Promise.resolve();
      },
      onPeers(f) { subs.add(f); tell(); return () => subs.delete(f); }, onConnection(f) { later(() => live && f(true), 0); return () => {}; },
      leave() { if (live) { live = false; joined.delete(name); post({ room: name, from: id, seq: 1e9, p: null }); } return Promise.resolve(); },
      hear(d) { const o = others.get(d.from); if (d.p === null) { if (others.delete(d.from)) tell(); return; } if (o && d.seq <= o.seq) return; others.set(d.from, { presence: Object.freeze(d.p), seq: d.seq, at: now(), seen: now() }); if (!o) flush(); tell(); },
    };
    build(); beat(); return api;
  };
  return { id, join: name => new Promise(ok => later(() => { if (!joined.has(name)) joined.set(name, make(name)); ok(joined.get(name)); }, delay)), leaveAll: () => { for (const r of [...joined.values()]) r.leave(); } };
}
export function browserRoom(delay) {
  const ch = new BroadcastChannel('fakeroom'), q = new URLSearchParams(location.search), wire = { post: t => ch.postMessage(t), listen: f => { ch.onmessage = e => f(e.data); } };
  const r = makeRoom({ wire, delay, jitter: delay * .15, drop: +(q.get('drop') ?? .03), frame: f => requestAnimationFrame(f) }); addEventListener('pagehide', () => r.leaveAll()); return r;
}
