// Standalone link, relay path: the same state objects, passed through free public message relays (MQTT brokers, reached
// over an ordinary secure WebSocket). It adds roughly a fifth of a second, but it works from anywhere a web page loads,
// so a phone that cannot open the direct link (mobile data, guest Wi-Fi, a strict router) still gets into the game.
// Three relays are used at once, because any one of them can be slow or down: each gets ten updates a second, a third of
// a beat apart, and the newest copy to arrive wins. (Measured from Singapore: about 170 ms through each; one of them
// drops anything beyond roughly 13 messages a second, hence ten.)
// Nothing private goes through them: callsign, aim point, shot count, scores.
function RelayLink() {
  const URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://test.mosquitto.org:8081/', 'wss://broker.hivemq.com:8884/mqtt'], GAP = 100;
  const enc = new TextEncoder(), dec = new TextDecoder(), sid = Math.random().toString(36).slice(2, 10);
  let socks = [], role = '', code = '', base = '', mine = {}, epoch = 0, timer = 0, fast = true;
  const heard = new Map();                                   // topic -> { presence, seen }

  // ----- just enough MQTT 3.1.1: connect, subscribe, publish and receive at QoS 0, keep-alive pings -----
  const str = s => { const b = enc.encode(s), o = new Uint8Array(b.length + 2); o[0] = b.length >> 8; o[1] = b.length & 255; o.set(b, 2); return o; };
  function packet(head, parts) {
    let n = 0; for (const p of parts) n += p.length;
    const len = []; let v = n; do { let d = v % 128; v = Math.floor(v / 128); if (v > 0) d |= 128; len.push(d); } while (v > 0);
    const o = new Uint8Array(1 + len.length + n); o[0] = head; o.set(len, 1); let at = 1 + len.length; for (const p of parts) { o.set(p, at); at += p.length; }
    return o;
  }
  function open(s, my) {
    if (my !== epoch) return;
    let ws; try { ws = new WebSocket(s.url, 'mqtt'); } catch (e) { s.retry = setTimeout(() => open(s, my), 6000); return; }
    s.ws = ws; s.ok = false; s.buf = new Uint8Array(0); s.born = Date.now(); ws.binaryType = 'arraybuffer';
    ws.onopen = () => { if (my !== epoch || s.ws !== ws) return; ws.send(packet(0x10, [str('MQTT'), new Uint8Array([4, 2, 0, 30]), str('rh' + sid + Math.random().toString(36).slice(2, 8))])); };
    ws.onmessage = ev => {
      if (my !== epoch || s.ws !== ws || !(ev.data instanceof ArrayBuffer)) return;
      const add = new Uint8Array(ev.data), nb = new Uint8Array(s.buf.length + add.length); nb.set(s.buf); nb.set(add, s.buf.length); s.buf = nb;
      for (;;) {                                             // a frame can carry several packets, or part of one
        const b = s.buf; if (b.length < 2) break;
        let i = 1, len = 0, mul = 1, done = false;
        while (i < b.length && i < 5) { const d = b[i++]; len += (d & 127) * mul; mul *= 128; if (!(d & 128)) { done = true; break; } }
        if (!done) { if (i >= 5) { try { ws.close(); } catch (e) { } } break; }
        if (b.length < i + len) break;
        const type = b[0] >> 4, body = b.subarray(i, i + len); s.buf = b.slice(i + len);
        if (type === 2) {                                    // CONNACK: accepted, so ask for the other side's topic(s)
          if (body[1] !== 0) { try { ws.close(); } catch (e) { } break; }
          s.ok = true; s.dirty = true;
          const subs = role === 'host' ? [base + '/g/+', base + '/h'] : [base + '/h'], parts = [new Uint8Array([0, 1])];
          for (const t of subs) parts.push(str(t), new Uint8Array([0]));
          ws.send(packet(0x82, parts));
        } else if (type === 3 && body.length > 2) {          // PUBLISH
          const tl = (body[0] << 8) | body[1], qos = (b[0] >> 1) & 3, at = 2 + tl + (qos ? 2 : 0); if (at > body.length) continue;
          let d = null; try { d = JSON.parse(dec.decode(body.subarray(at))); } catch (e) { }
          if (!d || typeof d !== 'object' || d.sid === sid) continue;                 // not ours to read, or our own echo
          const topic = dec.decode(body.subarray(2, 2 + tl)), cur = heard.get(topic), now = Date.now();
          if (!cur || now - cur.seen > 3000 || (+d.n || 0) >= (+cur.presence.n || 0)) heard.set(topic, { presence: d, seen: now });
        }
      }
    };
    const lost = () => { if (s.ws !== ws) return; s.ws = null; s.ok = false; if (my === epoch) s.retry = setTimeout(() => open(s, my), 2500); };
    ws.onclose = lost; ws.onerror = () => { try { ws.close(); } catch (e) { } };
  }
  function pump(my) {
    if (my !== epoch) return; const now = Date.now(); let pk = null;
    // fast: this path is carrying the game for someone. slow: the direct link has it, so only a heartbeat to stay findable.
    const gap = fast ? GAP : 1200, beat = fast ? 400 : 1200;
    for (const s of socks) {
      if (!s.ok || !s.ws || s.ws.readyState !== 1) continue;
      if ((s.dirty && now - s.last >= gap) || now - s.last >= beat) {
        s.dirty = false; s.last = now;
        if (!pk) pk = packet(0x30, [str(role === 'host' ? base + '/h' : base + '/g/' + mine.pid), enc.encode(JSON.stringify(Object.assign({ sid }, mine)))]);
        if (s.ws.bufferedAmount < 20000) { try { s.ws.send(pk); } catch (e) { } }
      }
      if (now - s.ping > 12000) { s.ping = now; try { s.ws.send(new Uint8Array([0xC0, 0])); } catch (e) { } }
    }
    for (const s of socks) if (!s.ok && s.ws && now - s.born > 9000) { try { s.ws.close(); } catch (e) { } }           // stuck connecting: start again
    if (heard.size > 40) for (const [t, r] of heard) if (now - r.seen > 15000) heard.delete(t);
  }
  function kill() {
    clearInterval(timer);
    for (const s of socks) { clearTimeout(s.retry); const w = s.ws; s.ws = null; s.ok = false; if (w) { try { w.send(new Uint8Array([0xE0, 0])); } catch (e) { } try { w.close(); } catch (e) { } } }
    socks = []; heard.clear();
  }
  return {
    enter(c, presence) {
      const my = ++epoch; kill();
      code = c; base = 'bthome/1/' + c; mine = Object.assign({}, presence, { code: c }); role = presence.r === 'h' ? 'host' : 'gun'; fast = true;
      if (typeof WebSocket !== 'function') return;
      const now = Date.now(); socks = URLS.map((url, i) => ({ url, ws: null, ok: false, buf: null, born: 0, ping: 0, retry: 0, dirty: true, last: now - GAP + Math.round(i * GAP / URLS.length) }));      // staggered, so the three streams interleave
      for (const s of socks) open(s, my);
      timer = setInterval(() => pump(my), 16);
    },
    leave() { epoch++; kill(); code = ''; mine = {}; },
    set(patch) { Object.assign(mine, patch); for (const s of socks) s.dirty = true; },
    setFast(on) { if (on && !fast) for (const s of socks) s.dirty = true; fast = !!on; },
    connected() { return socks.some(s => s.ok); },
    get state() { return typeof WebSocket !== 'function' ? 'off' : socks.some(s => s.ok) ? 'on' : 'joining'; },
    remote() { const out = []; for (const r of heard.values()) out.push(r); return out; },
  };
}

// Both paths at once. Every state object carries a counter, so whichever path delivers the newest copy is the one used:
// the direct link whenever it is open, the relay when it is not, switching back and forth without the game noticing.
function ComboLink() {
  const p2p = PeerLink(), relay = RelayLink();
  let role = '', code = '', mine = {}, n = 0, timer = 0, route = new Map();
  function merged() {
    const now = Date.now(), best = new Map();
    const take = (r, direct) => {
      const p = r.presence; if (!p || p.code !== code || now - r.seen > (direct ? 1500 : 2500)) return;
      const key = p.r === 'h' ? 'h' + p.hs : p.r === 'g' ? 'g' + p.pid : ''; if (!key) return;
      const cur = best.get(key);                               // direct copies are offered last, so a tie goes to the direct link
      if (!cur || (+p.n || 0) >= (+cur.presence.n || 0)) best.set(key, { peer: key, isMe: false, sameTab: false, presence: p, direct });
    };
    for (const r of relay.remote()) take(r, false);
    for (const r of p2p.remote()) take(r, true);
    return best;
  }
  // how hard the relay has to work: flat out while it is carrying the game for somebody, a slow heartbeat otherwise
  function tune() {
    const now = Date.now(), direct = new Set();
    for (const r of p2p.remote()) if (r.presence && now - r.seen < 1500) direct.add(r.presence.r === 'h' ? 'h' : 'g' + r.presence.pid);
    if (role === 'gun') relay.setFast(!direct.has('h'));
    else { let need = false; for (const r of relay.remote()) { const p = r.presence; if (p && p.r === 'g' && p.code === code && now - r.seen < 2500 && !direct.has('g' + p.pid)) need = true; } relay.setFast(need); }
  }
  const api = {
    onCodeTaken: null,
    enter(c, presence) {
      code = c; role = presence.r === 'h' ? 'host' : 'gun'; n = Date.now(); mine = Object.assign({}, presence, { n });
      p2p.onCodeTaken = () => { if (api.onCodeTaken) api.onCodeTaken(); };
      p2p.enter(c, mine); relay.enter(c, mine);
      clearInterval(timer); timer = setInterval(tune, 250);
    },
    leave() { clearInterval(timer); relay.leave(); code = ''; return p2p.leave(); },
    set(patch) { const p = Object.assign({}, patch, { n: ++n }); Object.assign(mine, p); p2p.set(p); relay.set(p); },
    peers() {
      const out = [{ peer: 'me', isMe: true, sameTab: true, presence: mine }]; route = new Map();
      for (const [k, v] of merged()) { out.push(v); route.set(k, v.direct ? 'direct' : 'relay'); }
      return out;
    },
    // which path the latest word from a gun (by player id) or from the big screen (no argument) came by: 'direct', 'relay' or ''
    via(pid) { if (pid) return route.get('g' + pid) || ''; for (const [k, v] of route) if (k[0] === 'h') return v; return ''; },
    connected() { return p2p.connected() || relay.connected(); },
    get state() { const a = p2p.state, b = relay.state; return a === 'on' || b === 'on' ? 'on' : a === 'off' && b === 'off' ? 'off' : 'joining'; },
    get paths() { return { direct: p2p.state, relay: relay.state }; },
  };
  return api;
}
const Link = STANDALONE ? ComboLink() : RoomLink();
