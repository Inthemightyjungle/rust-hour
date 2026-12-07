// All sound is synthesised; nothing is loaded. Audio starts on the first click or tap (browser rule).
const Sfx = (() => {
  let ac = null, out = null, mus = null, nbuf = null, on = true, step = 0, nextT = 0, mode = 'off', hush = null, amb = 'off', ambG = null;
  const IOS_AUDIO = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const BASS = [0, null, 12, 0, null, 3, 0, 12, 0, null, 10, 0, 5, null, 7, 10];

  // iPhones play web audio on the ringer channel, so the mute switch silences the game. Asking for the "playback"
  // session (newer iOS) or keeping a silent media element looping (older iOS) moves the page onto the media channel.
  function unmute() {
    if (!IOS_AUDIO) return;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }
    try {
      if (!hush) {
        const n = 4000, b = new ArrayBuffer(44 + n), v = new DataView(b), W = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
        W(0, 'RIFF'); v.setUint32(4, 36 + n, true); W(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); W(36, 'data'); v.setUint32(40, n, true);
        for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
        hush = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); hush.loop = true; hush.setAttribute('playsinline', ''); hush.setAttribute('x-webkit-airplay', 'deny');
      }
      if (hush.paused) { const pr = hush.play(); if (pr && pr.catch) pr.catch(() => { }); }
    } catch (e) { }
  }
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => { }); unmute(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { ac = new AC(); } catch (e) { ac = null; return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    out = ac.createGain(); out.gain.value = on ? 1 : 0; out.connect(comp);
    unmute();
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; lp.connect(out);
    mus = ac.createGain(); mus.gain.value = .5; mus.connect(lp);
    nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    setInterval(seq, 40);
    ambG = ac.createGain(); ambG.gain.value = .5; ambG.connect(out); setInterval(ambTick, 120);
  }
  function tone(type, f0, f1, dur, vol, at, dest) {
    if (!ac) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + dur + .03);
  }
  function noise(dur, vol, ft, f0, f1, at, dest) {
    if (!ac) return; const t = ac.currentTime + (at || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = nbuf; s.loop = true; f.type = ft; f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || out); s.start(t, Math.random() * .5); s.stop(t + dur + .03);
  }
  function seq() {
    if (!ac || mode === 'off' || ac.state !== 'running') return;
    const hot = mode === 'hot', spb = 60 / (hot ? 132 : 100) / 4;
    if (nextT < ac.currentTime) nextT = ac.currentTime + .05;
    while (nextT < ac.currentTime + .14) {
      const at = nextT - ac.currentTime, s = step & 15, root = [0, 0, -4, -2][(step >> 4) & 3], n = BASS[s];
      if (n !== null && (hot || s % 2 === 0)) { const f = 55 * Math.pow(2, (root + n) / 12); tone('sawtooth', f, f, spb * .9, hot ? .3 : .2, at, mus); }
      if (hot) {
        if (s % 4 === 0) tone('sine', 150, 40, .16, .8, at, mus);
        if (s % 4 === 2) noise(.04, .2, 'highpass', 6000, 6000, at, out);
        if (s === 4 || s === 12) noise(.11, .16, 'bandpass', 1800, 900, at, out);
      } else if (s % 8 === 0) tone('sine', 110, 40, .2, .5, at, mus);
      step++; nextT += spb;
    }
  }
  function ambTick() {
    if (!ac || ac.state !== 'running' || amb === 'off') return;
    const r = Math.random();
    if (amb === 'jungle') {
      if (r < .1) { const f = 2200 + Math.random() * 1800; for (let i = 0; i < 3; i++) tone('sine', f, f * (1.2 + Math.random() * .3), .07, .045, i * .1, ambG); }
      else if (r < .16) tone('sine', 900 + Math.random() * 400, 600, .25, .05, 0, ambG);
      if (Math.random() < .5) noise(.13, .018, 'bandpass', 5200, 5600, 0, ambG);
    } else if (amb === 'night') {
      if (r < .45) for (let i = 0; i < 3; i++) tone('square', 4300, 4300, .025, .012, i * .045, ambG);
      if (Math.random() < .06) tone('sine', 420, 380, .5, .03, 0, ambG);
    } else if (amb === 'sea') {
      if (r < .1) noise(1.6, .09, 'lowpass', 800, 220, 0, ambG);
      if (Math.random() < .05) { const f = 1800 + Math.random() * 600; tone('sine', f, f * .8, .25, .03, 0, ambG); }
    } else if (amb === 'road') {
      if (r < .08) noise(1.2, .05, 'lowpass', 500, 300, 0, ambG);
      if (Math.random() < .05) { const f = 2600 + Math.random() * 800; tone('sine', f, f * 1.3, .08, .04, 0, ambG); tone('sine', f, f * 1.25, .08, .04, .14, ambG); }
    }
  }
  const seqNotes = (fs, gap, type, dur, vol) => fs.forEach((f, i) => tone(type, f, f, dur, vol, i * gap));
  // steady sounds that run until turned down: an engine (sawtooth plus rumble) and wind (filtered noise)
  const loops = {};
  function loopSet(name, v, f) {
    if (!ac) return;
    let L = loops[name];
    if (!L) {
      const g = ac.createGain(), flt = ac.createBiquadFilter(), src = ac.createBufferSource(); g.gain.value = 0; src.buffer = nbuf; src.loop = true;
      if (name === 'motor') { const o = ac.createOscillator(), og = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 42; og.gain.value = .45; o.connect(og); og.connect(flt); o.start(); flt.type = 'lowpass'; flt.frequency.value = 420; L = { o }; }
      else { flt.type = 'bandpass'; flt.frequency.value = 700; flt.Q.value = .6; L = {}; }
      src.connect(flt); flt.connect(g); g.connect(out); src.start(); Object.assign(L, { g, flt }); loops[name] = L;
    }
    const t = ac.currentTime; L.g.gain.setTargetAtTime(Math.max(0, v), t, .25);
    if (f) { if (L.o) L.o.frequency.setTargetAtTime(f, t, .3); L.flt.frequency.setTargetAtTime(name === 'motor' ? f * 10 : f, t, .3); }
  }
  return {
    init,
    get running() { return !!ac && ac.state === 'running'; },
    get on() { return on; },
    toggle() { on = !on; if (out) out.gain.value = on ? 1 : 0; return on; },
    music(m) { mode = m; },
    shot(v) { noise(.16, .5 * (v || 1), 'lowpass', 5200, 500); tone('square', 220, 50, .12, .3 * (v || 1)); },
    mg(v) { noise(.07, .42 * (v || 1), 'bandpass', 3200, 1400); tone('square', 300, 90, .05, .22 * (v || 1)); },
    sg(v) { noise(.3, .7 * (v || 1), 'lowpass', 3800, 240); tone('square', 150, 36, .22, .4 * (v || 1)); noise(.06, .2, 'highpass', 2500, 2500, .28); },
    pick() { seqNotes([784, 1047, 1568], .06, 'square', .12, .16); },
    empty() { tone('square', 1200, 900, .03, .15); },
    reload() { tone('square', 700, 500, .04, .2); tone('square', 1100, 800, .05, .2, .09); noise(.05, .15, 'highpass', 3000, 3000, .09); },
    clank() { tone('triangle', 1400, 700, .09, .34); tone('square', 2100, 1500, .05, .12); noise(.04, .2, 'bandpass', 3000, 2000); },
    // an enemy blaster going off
    enemy(v) { v = v || 1; noise(.1, .45 * v, 'highpass', 2200, 700); noise(.2, .32 * v, 'lowpass', 900, 120); tone('sine', 95, 38, .14, .28 * v); },
    down() { tone('sine', 150, 55, .2, .35); noise(.14, .22, 'lowpass', 700, 150); },
    whoosh() { noise(.55, .22, 'bandpass', 500, 2400); tone('sine', 1100, 520, .45, .05); },
    sniper() { noise(.4, .9, 'lowpass', 4200, 200); tone('square', 190, 40, .32, .4); noise(.5, .28, 'lowpass', 1400, 200, .28); },
    // background: birds and insects by day, crickets at night, wind on the road
    amb(m) { amb = m; },
    // a round glancing off the shield: clang, then a whine as it flies off
    ricochet(v) { v = v || 1; noise(.05, .5 * v, 'bandpass', 2600, 1800); tone('triangle', 900, 520, .12, .45 * v); tone('square', 2700, 2300, .06, .14 * v); tone('sine', 3600, 1500, .34, .16 * v, .04); },
    // a round burying itself in a crate or a wall
    thunk() { noise(.09, .32, 'lowpass', 900, 220); tone('sine', 170, 70, .1, .3); },
    // the shield swinging up
    shield() { noise(.14, .22, 'bandpass', 500, 1900); tone('triangle', 180, 420, .12, .2); tone('square', 620, 620, .03, .1, .13); },
    boom() { noise(.45, .7, 'lowpass', 1800, 120); tone('sine', 120, 35, .4, .6); },
    beep() { tone('square', 1320, 1320, .06, .1); },
    zap() { tone('sawtooth', 900, 200, .12, .09); },
    hurt() { tone('sawtooth', 160, 50, .35, .5); noise(.2, .35, 'lowpass', 900, 200); },
    tick() { tone('square', 880, 880, .04, .12); },
    good() { seqNotes([523, 659, 784, 1047], .09, 'square', .16, .16); },
    bad() { seqNotes([392, 330, 262, 196], .16, 'sawtooth', .3, .16); },
    go() { tone('square', 660, 660, .1, .18); tone('square', 990, 990, .25, .2, .11); },
    siren() { tone('sawtooth', 500, 900, .5, .14); tone('sawtooth', 500, 900, .5, .14, .55); },
    // a shield giving way: a crack, then shards
    glass() { noise(.08, .6, 'highpass', 2500, 2500); tone('square', 1900, 700, .12, .18); for (let i = 0; i < 6; i++) tone('triangle', 2600 + Math.random() * 2400, 1800, .07, .07, .05 + i * .045); },
    // the grass bush going up
    rustle() { noise(.22, .2, 'bandpass', 2400, 1200); noise(.12, .12, 'highpass', 5000, 5000, .08); },
    hiss(v) { noise(.13, .12 * (v || 1), 'highpass', 3400, 2600); noise(.13, .06 * (v || 1), 'bandpass', 900, 900); },
    snap() { tone('square', 1600, 400, .1, .25); noise(.06, .35, 'bandpass', 3000, 1500); tone('triangle', 520, 300, .3, .2, .06); },
    jet() { noise(2.6, .7, 'lowpass', 300, 3000); noise(2.2, .3, 'bandpass', 1800, 500, .5); tone('sawtooth', 160, 70, 2.4, .12); },
    slowmo() { tone('sine', 320, 45, 1.3, .5); noise(1.1, .25, 'lowpass', 900, 80); },
    fastmo() { tone('sine', 60, 260, .45, .35); noise(.35, .2, 'bandpass', 300, 2000); },
    thump() { tone('sine', 90, 50, .08, .22); noise(.06, .12, 'lowpass', 500, 200); },
    crash() { noise(.6, .8, 'lowpass', 2400, 140); tone('sine', 110, 30, .5, .55); for (let i = 0; i < 5; i++) tone('square', 300 + Math.random() * 900, 120, .1, .08, .05 + i * .07); },
    ding() { tone('sine', 1320, 1320, .25, .2); tone('sine', 1980, 1980, .3, .12, .07); },
    horn() { tone('sawtooth', 330, 330, .5, .12); tone('sawtooth', 415, 415, .5, .1); },
    motor(v, f) { loopSet('motor', v * .3, f); },
    wind(v, f) { loopSet('wind', v * .35, f); },
  };
})();
