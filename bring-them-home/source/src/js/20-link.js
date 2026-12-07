// Live link between the big screen and the phones, on the artifact's `room` capability.
// Everything travels as presence (absolute state, re-sent by the platform), so a dropped update never loses a shot:
// phones publish aim + a running shot counter, the screen publishes scores and warnings back.
function RoomLink() {
  const TERMINAL = ['revoked', 'not_granted', 'capability_disabled', 'capability_removed', 'transform_error'];
  const EMPTY = Object.freeze([]);
  let base = null, room = null, code = '', mine = {}, state = 'boot', epoch = 0, off = null;

  const ready = (async () => {
    const t0 = Date.now();
    while (!(window.claude && typeof window.claude.use === 'function')) {
      if (Date.now() - t0 > 6000) { state = 'off'; return; }
      await sleep(100);
    }
    try { base = await window.claude.use('room'); } catch (e) { base = null; }
    state = base ? 'idle' : 'off';
  })();

  function fail(e) { if (e && TERMINAL.includes(e.code)) { state = 'off'; room = null; } }

  async function drop(was) {
    if (off) { try { off(); } catch (e) { } off = null; }
    const r = room; room = null;
    if (!r) return;
    try {
      if (r !== base) await r.leave();
      else { const wipe = {}; for (const k in was) wipe[k] = null; await r.presence(wipe); }
    } catch (e) { }
  }

  // Join the room for one game code and publish `presence` there.
  async function enter(c, presence) {
    code = c; const my = ++epoch, was = mine;
    mine = Object.assign({}, presence, { code: c });   // set() calls made while joining land here and go out with the first send
    await ready;
    if (my !== epoch) return;
    if (!base) { state = 'off'; return; }
    await drop(was);
    if (my !== epoch) return;
    state = 'joining';
    let r = null;
    for (let i = 0; i < 3 && !r; i++) {
      try { r = await base.join('bth-' + c.toLowerCase()); }
      catch (e) {
        const k = e && e.code;
        if (TERMINAL.includes(k)) { state = 'off'; return; }
        if (k === 'not_permitted' || k === 'invalid_argument') break;
        await sleep(700);
      }
      if (my !== epoch) { if (r) r.leave().catch(() => { }); return; }
    }
    room = r || base;            // no named rooms here: share the page's own room and filter by code
    state = 'on';
    try { off = room.onPeers(() => { }, err => lost(err, my)); } catch (e) { }
    room.presence(mine).catch(fail);
  }
  function lost(err, my) {
    if (my !== epoch) return;
    if (err && TERMINAL.includes(err.code)) { state = 'off'; room = null; return; }
    room = null; state = 'joining';
    setTimeout(() => { if (my === epoch) enter(code, mine); }, 1500);
  }

  return {
    enter,
    leave() { epoch++; code = ''; if (state !== 'off' && state !== 'boot') state = 'idle'; const was = mine; mine = {}; return drop(was); },
    set(patch) { Object.assign(mine, patch); if (room) room.presence(patch).catch(fail); },
    // Everyone in this game, me included. Presence is other people's input: read it defensively.
    peers() {
      if (!room) return EMPTY;
      let ps; try { ps = room.peers(); } catch (e) { return EMPTY; }
      return ps.filter(p => p && p.presence && p.presence.code === code);
    },
    connected() { try { return !!(room && room.connected()); } catch (e) { return false; } },
    get state() { return state; },   // boot | idle | joining | on | off
    onCodeTaken: null,
  };
}
