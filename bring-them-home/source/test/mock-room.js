// Test-only stand-in for the artifact runtime's room capability (BroadcastChannel between pages of one browser).
(() => {
  const peerId = Math.random().toString(36).slice(2, 10);
  function mkRoom(name) {
    const ch = new BroadcastChannel('mock-' + name); let mine = {}; const others = new Map(); let snap = Object.freeze([]); let dirty = true, pend = false;
    function rebuild() { const arr = [Object.freeze({ peer: peerId, by: null, isMe: true, sameTab: true, kind: 'viewer', guest: false, presence: Object.freeze({ ...mine }), updatedAt: Date.now() })]; for (const [id, o] of others) arr.push(Object.freeze({ peer: id, by: null, isMe: false, sameTab: false, kind: 'viewer', guest: false, presence: Object.freeze(o.p), updatedAt: o.t })); snap = Object.freeze(arr); dirty = false; }
    ch.onmessage = ev => { const m = ev.data; if (m.bye) others.delete(m.id); else others.set(m.id, { p: m.p, t: Date.now() }); dirty = true; };
    const send = () => ch.postMessage({ id: peerId, p: mine });
    const iv = setInterval(() => { send(); const now = Date.now(); for (const [id, o] of others) if (now - o.t > 1500) { others.delete(id); dirty = true; } }, 300);
    return { name, emit: async () => {}, on: () => () => {},
      presence: async patch => { const n = { ...mine }; for (const k in patch) { if (patch[k] === null) delete n[k]; else n[k] = patch[k]; } mine = n; dirty = true; if (!pend) { pend = true; setTimeout(() => { pend = false; send(); }, 33); } },
      peers: () => { if (dirty) rebuild(); return snap; }, onPeers: () => () => {}, connected: () => true, onConnection: () => () => {},
      leave: async () => { clearInterval(iv); ch.postMessage({ id: peerId, bye: 1 }); ch.close(); }, join: async n => mkRoom(n) };
  }
  const lobby = mkRoom('lobby');
  window.claude = { use: async n => n === 'room' ? lobby : null };
})();
