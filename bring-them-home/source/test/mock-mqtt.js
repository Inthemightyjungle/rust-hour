// Test-only stand-in for the two public MQTT relays: a WebSocket look-alike that speaks just enough MQTT 3.1.1 and passes
// publishes between pages over a BroadcastChannel, with a delay per hop like the real thing (about 85 ms each way).
// window.__mqttLag = ms per hop; window.__mqttDown = RegExp of relay URLs that refuse connections.
(() => {
  const Real = window.WebSocket, enc = new TextEncoder(), dec = new TextDecoder();
  const lag = () => (typeof window.__mqttLag === 'number' ? window.__mqttLag : 85);
  const vlen = n => { const o = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; o.push(d); } while (n > 0); return o; };
  class FakeWS {
    constructor(url, proto) {
      if (!/^wss:\/\/(broker\.emqx\.io|broker\.hivemq\.com|test\.mosquitto\.org)/.test(url)) return new Real(url, proto);
      this.url = url; this.readyState = 0; this.bufferedAmount = 0; this.binaryType = 'blob'; this.subs = []; window.__mqttSent = window.__mqttSent || 0;
      this.bus = new BroadcastChannel('fakemqtt:' + new URL(url).host);
      this.bus.onmessage = ev => this.route(ev.data);
      setTimeout(() => {
        if (this.readyState === 3) return;
        if (window.__mqttDown && window.__mqttDown.test(url)) { this.readyState = 3; if (this.onerror) this.onerror({}); if (this.onclose) this.onclose({ code: 1006 }); return; }
        this.readyState = 1; if (this.onopen) this.onopen({});
      }, 150);
    }
    route(m) {
      if (this.readyState !== 1) return; const b = m.topic.split('/');
      if (!this.subs.some(f => { const a = f.split('/'); return a.length === b.length && a.every((x, i) => x === '+' || x === b[i]); })) return;
      const t = enc.encode(m.topic), body = [t.length >> 8, t.length & 255, ...t, ...m.payload];
      this.back(new Uint8Array([0x30, ...vlen(body.length), ...body]));
    }
    back(bytes) { setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) }); }, lag()); }
    send(data) {
      if (this.readyState !== 1) throw new Error('not open');
      const b = new Uint8Array(data.buffer ? data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) : data);
      let i = 1, len = 0, mul = 1; for (;;) { const d = b[i++]; len += (d & 127) * mul; mul *= 128; if (!(d & 128)) break; }
      const type = b[0] >> 4, body = b.subarray(i, i + len);
      if (type === 1) this.back(new Uint8Array([0x20, 2, 0, 0]));
      else if (type === 8) { let at = 2; const codes = []; while (at < body.length) { const l = (body[at] << 8) | body[at + 1]; this.subs.push(dec.decode(body.subarray(at + 2, at + 2 + l))); at += 3 + l; codes.push(0); } this.back(new Uint8Array([0x90, 2 + codes.length, body[0], body[1], ...codes])); }
      else if (type === 3) { window.__mqttSent++; const l = (body[0] << 8) | body[1], m = { topic: dec.decode(body.subarray(2, 2 + l)), payload: Array.from(body.subarray(2 + l)) }; setTimeout(() => { if (this.readyState !== 1) return; this.bus.postMessage(m); this.route(m); }, lag()); }
      else if (type === 12) this.back(new Uint8Array([0xD0, 0]));
    }
    close() { if (this.readyState === 3) return; this.readyState = 3; try { this.bus.close(); } catch (e) { } setTimeout(() => { if (this.onclose) this.onclose({ code: 1000 }); }, 0); }
  }
  window.WebSocket = FakeWS;
})();
