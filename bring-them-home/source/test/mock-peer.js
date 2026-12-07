// Test-only stand-in for the PeerJS client: same surface the game uses, carried over a BroadcastChannel.
(() => {
  class Em { constructor() { this.h = {}; } on(ev, fn) { (this.h[ev] = this.h[ev] || []).push(fn); return this; } emit(ev, ...a) { (this.h[ev] || []).slice().forEach(f => f(...a)); } }
  class Conn extends Em {
    constructor(owner, remote, cid) { super(); this.owner = owner; this.peer = remote; this.cid = cid; this.open = false; }
    send(d) { if (this.open) this.owner.bus.postMessage({ t: 'data', to: this.peer, from: this.owner.id, cid: this.cid, d: JSON.parse(JSON.stringify(d)) }); }
    close() { const was = this.open; this.open = false; this.owner.conns.delete(this.cid); if (was) this.owner.bus.postMessage({ t: 'bye', to: this.peer, from: this.owner.id, cid: this.cid }); this.emit('close'); }
  }
  class Peer extends Em {
    constructor(id, opt) {
      super(); if (typeof id !== 'string') id = 'anon-' + Math.random().toString(36).slice(2, 10);
      (window.__peers = window.__peers || []).push(this);
      this.id = id; this.open = false; this.disconnected = false; this.destroyed = false; this.conns = new Map(); this.bus = new BroadcastChannel('fakepeer');
      let taken = false;
      this.bus.onmessage = ev => {
        const m = ev.data; if (this.destroyed) return;
        if (m.t === 'who' && m.id === this.id && this.open) this.bus.postMessage({ t: 'taken', id: this.id });
        else if (m.t === 'taken' && m.id === this.id && !this.open) taken = true;
        else if (m.to !== this.id) return;
        else if (m.t === 'offer') { const c = new Conn(this, m.from, m.cid); this.conns.set(m.cid, c); this.emit('connection', c); this.bus.postMessage({ t: 'answer', to: m.from, from: this.id, cid: m.cid }); setTimeout(() => { c.open = true; c.emit('open'); }, 20); }
        else if (m.t === 'answer') { const c = this.conns.get(m.cid); if (c) { c.answered = true; c.open = true; c.emit('open'); } }
        else if (m.t === 'data') { const c = this.conns.get(m.cid); if (c && c.open) c.emit('data', m.d); }
        else if (m.t === 'bye') { const c = this.conns.get(m.cid); if (c) { c.open = false; this.conns.delete(m.cid); c.emit('close'); } }
      };
      this.bus.postMessage({ t: 'who', id });
      setTimeout(() => { if (this.destroyed) return; if (taken) this.emit('error', { type: 'unavailable-id' }); else { this.open = true; this.emit('open', id); } }, 120);
    }
    connect(remote) { const c = new Conn(this, remote, Math.random().toString(36).slice(2)); this.conns.set(c.cid, c); if (window.__noP2P) return c;   // the data channel never opens, like a phone behind a strict network
      this.bus.postMessage({ t: 'offer', to: remote, from: this.id, cid: c.cid }); setTimeout(() => { if (!c.answered && !this.destroyed) this.emit('error', { type: 'peer-unavailable' }); }, 250); return c; }
    reconnect() { this.disconnected = false; }
    destroy() { if (this.destroyed) return; for (const c of [...this.conns.values()]) c.close(); this.destroyed = true; this.open = false; this.bus.close(); this.emit('close'); }
  }
  window.Peer = Peer;
})();
