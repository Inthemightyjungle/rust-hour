// Standalone link, direct path: phones connect straight to the big screen over WebRTC data channels (PeerJS does the
// pairing by room code). Same contract as the room link: each side keeps one state object, the other side reads the
// latest copy. Fast (a few milliseconds on the same Wi-Fi) but it cannot always be opened: mobile data, guest Wi-Fi and
// strict routers block it. The relay link in the next file covers those phones.
function PeerLink() {
  const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] };
  const hostId = c => 'bthome-' + c.toLowerCase();
  let peer = null, role = '', code = '', mine = {}, state = 'idle', epoch = 0, up = null, upPres = null, upSeen = 0, upQ = -1, dirty = false, lastSend = 0, pumpT = 0, redial = 0, seq = 0, tries = 0;
  const conns = new Map();

  function kill() {
    clearInterval(pumpT); clearTimeout(redial);
    for (const r of conns.values()) { try { r.conn.close(); } catch (e) { } } conns.clear();
    const u = up; up = null; upPres = null; if (u) { try { u.close(); } catch (e) { } }
    const p = peer; peer = null; if (p) { try { p.destroy(); } catch (e) { } }
  }
  function enter(c, presence) {
    const my = ++epoch; kill();
    code = c; mine = Object.assign({}, presence, { code: c }); role = presence.r === 'h' ? 'host' : 'gun';
    if (typeof window.Peer !== 'function') { state = 'off'; return; }
    state = 'joining';
    let p; try { p = role === 'host' ? new window.Peer(hostId(c), { debug: 0, config: ICE }) : new window.Peer({ debug: 0, config: ICE }); } catch (e) { state = 'off'; return; }
    peer = p;
    p.on('open', () => { if (my !== epoch) return; state = 'on'; if (role === 'gun') dial(my); });
    p.on('connection', conn => { if (my !== epoch || role !== 'host') { try { conn.close(); } catch (e) { } return; } accept(conn); });
    p.on('disconnected', () => { if (my !== epoch) return; setTimeout(() => { if (my === epoch && peer === p && !p.destroyed) { try { p.reconnect(); } catch (e) { } } }, 1200); });
    p.on('close', () => { if (my !== epoch || peer !== p) return; state = 'joining'; setTimeout(() => { if (my === epoch) enter(code, mine); }, 2000); });
    p.on('error', err => {
      if (my !== epoch) return; const t = err && err.type;
      if (t === 'unavailable-id') { if (api.onCodeTaken) api.onCodeTaken(); }          // another screen already uses this code
      else if (t === 'peer-unavailable') { if (role === 'gun') again(my, 1500); }       // no screen with this code yet: keep trying
      else if (t === 'browser-incompatible') state = 'off';
      // network and socket errors: PeerJS disconnects or closes, and the handlers above retry
    });
    pumpT = setInterval(() => pump(my), 16);
  }
  function dial(my) {
    if (my !== epoch) return;
    if (!peer || peer.destroyed || peer.disconnected) return again(my, 1500);
    const old = up; up = null; upPres = null; if (old) { try { old.close(); } catch (e) { } }
    let conn = null; try { conn = peer.connect(hostId(code), { serialization: 'json', reliable: false }); } catch (e) { }
    if (!conn) return again(my, 1500);
    up = conn; upQ = -1;
    conn.on('open', () => { if (my === epoch && up === conn) { dirty = true; tries = 0; } });
    conn.on('data', d => { if (my !== epoch || up !== conn || !d || typeof d !== 'object') return; const q = +d.q || 0; if (q < upQ && upQ - q < 5000) return; upQ = q; upPres = d; upSeen = Date.now(); });
    conn.on('close', () => { if (my === epoch && up === conn) { up = null; upPres = null; again(my, 1000); } });
    conn.on('error', () => { });
    again(my, ++tries < 4 ? 5000 : 20000, conn);      // a phone that cannot open a direct link keeps trying, but gently: the relay is carrying it
  }
  function again(my, ms, only) { clearTimeout(redial); redial = setTimeout(() => { if (my !== epoch) return; if (only && (up !== only || only.open)) return; dial(my); }, ms); }
  function accept(conn) {
    const id = conn.peer, rec = { conn, pres: null, seen: Date.now(), q: -1 }, old = conns.get(id);
    if (old) { try { old.conn.close(); } catch (e) { } }
    conns.set(id, rec);
    conn.on('open', () => { dirty = true; });
    conn.on('data', d => {
      if (!d || typeof d !== 'object') return;
      const q = +d.q || 0; if (q < rec.q && rec.q - q < 5000) return;   // unordered channel: drop anything older than what we have
      rec.q = q; rec.pres = d; rec.seen = Date.now();
    });
    const gone = () => { if (conns.get(id) === rec) conns.delete(id); };
    conn.on('close', gone); conn.on('error', gone);
  }
  function pump(my) {
    if (my !== epoch) return; const now = Date.now();
    if (role === 'gun') {
      if (up && up.open && (dirty || now - lastSend > 400)) { dirty = false; lastSend = now; try { up.send(Object.assign({ q: ++seq }, mine)); } catch (e) { } }
      if (upPres && now - upSeen > 3500) { upPres = null; dial(my); }
    } else {
      if ((dirty && now - lastSend > 50) || now - lastSend > 300) { dirty = false; lastSend = now; const msg = Object.assign({ q: ++seq }, mine); for (const r of conns.values()) if (r.conn.open) { try { r.conn.send(msg); } catch (e) { } } }
      for (const [id, r] of conns) if (now - r.seen > 12000) { try { r.conn.close(); } catch (e) { } conns.delete(id); }
    }
  }
  const api = {
    onCodeTaken: null,
    enter,
    leave() { epoch++; kill(); code = ''; mine = {}; if (state !== 'off') state = 'idle'; return Promise.resolve(); },
    set(patch) { Object.assign(mine, patch); dirty = true; },
    peers() {
      const out = [{ peer: 'me', isMe: true, sameTab: true, presence: mine }], now = Date.now();
      if (role === 'gun') { if (upPres && upPres.code === code) out.push({ peer: 'screen', isMe: false, sameTab: false, presence: upPres }); }
      else for (const [id, r] of conns) if (r.pres && r.pres.code === code && now - r.seen < 1500) out.push({ peer: id, isMe: false, sameTab: false, presence: r.pres });
      return out;
    },
    connected() { return !!(peer && peer.open && !peer.disconnected); },
    get state() { return state; },
    // everything heard from the other side, with when it was last heard: [{ presence, seen }]
    remote() {
      if (role === 'gun') return upPres ? [{ presence: upPres, seen: upSeen }] : [];
      const out = []; for (const r of conns.values()) if (r.pres) out.push({ presence: r.pres, seen: r.seen }); return out;
    },
  };
  return api;
}
