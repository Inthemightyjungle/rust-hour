// Gyroscope aim, as a true pointer.
// Calibration is two targets on the big screen (top-left, bottom-right): the player shoots each one, and from those two
// directions the game learns exactly where the screen sits in front of that player. After that the crosshair is where the
// phone points, one to one: pointing straight at the middle of the TV is always the middle, and coming back from
// off-screen lands exactly where it left. Position is worked out fresh from the phone's current direction on every
// reading, so nothing the player does (reloading, swinging about) can build up an offset.
// Any grip works. Which part of the phone is the "barrel" (top edge like a TV remote, a side edge when held sideways,
// the back when held upright like a camera) is not assumed: it is read off the two calibration shots, as the line
// through the phone that swung right and down between them the way a gun aimed at those targets would. So tilting the
// gun up always moves the aim up, and nobody has to hold the phone slanted or roll it.
// The only thing that can still creep is the phone's own gyroscope, slowly; "Recentre" (shoot one middle target) fixes that.
// Pointing off any edge is the "raise shield and reload" gesture.
const CAL_TGT = { 1: [.12, .15], 2: [.88, .8], 3: [.5, .5] };      // where the calibration targets sit on the screen
const Motion = (() => {
  const D = Math.PI / 180, REACH = [1, 1.3, 1.7];                    // 1 = true pointing; higher = less arm travel for the same distance
  const AXES = 5;                                                    // candidate barrels: 0 top edge, 1 right edge, 2 left edge, 3 bottom edge, 4 the back
  let on = false, live = false, lastH = null, yaw = 0, yawF = 0, pitchF = 0, sens = 0, off = false, cb = null, fy_ = null, fp_ = null, axis = 0;
  let cur = { x: .5, y: .5, t: 0 }, raw = { x: .5, y: .5 }, hist = [], win = [], map = null, step = 0, A = null, onStep = null;
  const wrap = d => (((d % 360) + 540) % 360) - 180;
  // Which way a line fixed to the phone points in the room, as [east, north, up].
  function dirOf(ax, a, b, g) {
    const cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g);
    if (ax === 4) return [-(cG * sA * sB + cA * sG), -(sA * sG - cA * cG * sB), -cB * cG];
    if (ax === 1 || ax === 2) { const k = ax === 1 ? 1 : -1; return [k * (cA * cG - sA * sB * sG), k * (cG * sA + cA * sB * sG), -k * cB * sG]; }
    const k = ax === 0 ? 1 : -1; return [-k * cB * sA, k * cA * cB, k * sB];
  }
  // the edge that faces away from the player, going by which way up the page is being shown (only a hint: rotation lock can fool it)
  function farEdge() {
    let ang = 0; try { ang = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : typeof window.orientation === 'number' ? window.orientation : 0; } catch (e) { }
    ang = ((Math.round(ang / 90) * 90) % 360 + 360) % 360;
    return ang === 90 ? 1 : ang === 270 ? 2 : ang === 180 ? 3 : 0;
  }
  const hp = v => [Math.atan2(v[0], v[1]) / D, Math.asin(clamp(v[2], -1, 1)) / D];     // compass-style heading, elevation above the horizon
  // One-euro filter: heavy smoothing while the hand is nearly still (steady aim), light smoothing during fast swings (no lag).
  function euro(minCut, beta) {
    let xp = null, dp = 0, tp = 0; const al = (dt, fc) => 1 / (1 + 1 / (2 * Math.PI * fc * dt));
    return (x, t) => {
      if (xp === null) { xp = x; tp = t; return x; }
      const dt = clamp((t - tp) / 1000, .002, .1); tp = t;
      const d = (x - xp) / dt, ad = al(dt, 1); dp = ad * d + (1 - ad) * dp;
      const a = al(dt, minCut + beta * Math.abs(dp)); xp = a * x + (1 - a) * xp; return xp;
    };
  }
  function setAxis(ax) { axis = ax; lastH = null; fy_ = euro(1.2, .09); fp_ = euro(1.2, .09); }
  function setStep(s, why) { step = s; if (onStep) onStep(s, why); }
  // Where every candidate barrel pointed just before the tap (the tap itself jolts the phone): the average over a tenth of a second.
  function pose() {
    const t = performance.now(); let use = win.filter(w => w[0] >= t - 170 && w[0] <= t - 50); if (!use.length) use = win.slice(-1);
    const out = [];
    for (let c = 0; c < AXES; c++) { const m = [0, 0, 0]; for (const w of use) { const v = dirOf(c, w[1], w[2], w[3]); m[0] += v[0]; m[1] += v[1]; m[2] += v[2]; } out.push(hp(V3.norm(m))); }
    return out;
  }
  // The player pulled the trigger on a calibration target.
  function capture() {
    if (!step || !live || !win.length) return;
    const P = pose();
    if (step === 1) { A = P; setStep(2, 'next'); }
    else if (step === 2) {
      // The barrel is a line that swung right (heading up) and down (elevation down) between the two shots, without pointing
      // anywhere near straight up or down. If more than one qualifies (a twist of the wrist between the shots can do that),
      // take the one whose swing is closest to the proportions of the game screen, leaning towards the edge that faces away
      // from the player going by which way up the page is being shown.
      const WANT = (CAL_TGT[2][0] - CAL_TGT[1][0]) * VW / ((CAL_TGT[2][1] - CAL_TGT[1][1]) * VH), far = farEdge(), lean = [.7, .7, .7, .7, .5]; lean[far] = 0; lean[3 - far] = 0;
      let best = -1, cost = 1e9;
      for (let c = 0; c < AXES; c++) {
        const dh = wrap(P[c][0] - A[c][0]), dp = A[c][1] - P[c][1], el = Math.max(Math.abs(A[c][1]), Math.abs(P[c][1]));
        if (dh < 3 || dh > 150 || dp < 1.5 || dp > 100 || dh / dp < .5 || dh / dp > 8 || el > 62) continue;
        const k = Math.abs(Math.log(dh / dp / WANT)) + lean[c]; if (k < cost) { cost = k; best = c; }
      }
      if (best < 0) { setStep(1, 'retry'); return; }               // not a believable pair of shots: start again
      map = { hA: A[best][0], dh: wrap(P[best][0] - A[best][0]), pA: A[best][1], dp: A[best][1] - P[best][1] };
      setAxis(best); finish();
    } else {
      const u = (CAL_TGT[3][0] - CAL_TGT[1][0]) / (CAL_TGT[2][0] - CAL_TGT[1][0]), v = (CAL_TGT[3][1] - CAL_TGT[1][1]) / (CAL_TGT[2][1] - CAL_TGT[1][1]);
      map.hA = P[axis][0] - u * map.dh; map.pA = P[axis][1] + v * map.dp; finish();
    }
  }
  function finish() { off = false; raw = { x: .5, y: .5 }; cur = { x: .5, y: .5, t: performance.now() }; hist = [cur]; setStep(0, 'done'); }
  function onOri(e) {
    if (e.alpha == null || e.beta == null) return;
    const a = e.alpha * D, b = e.beta * D, g = (e.gamma || 0) * D, t = performance.now();
    live = true;
    win.push([t, a, b, g]); while (win.length && t - win[0][0] > 400) win.shift();
    if (step || !map) return;
    // where the barrel points (twisting the phone about the barrel does not matter)
    const q = hp(dirOf(axis, a, b, g)), h = q[0], p = q[1];
    if (lastH === null) yaw = h; else yaw += wrap(h - lastH);      // unwrapped only so the filter never sees a 359 -> 0 jump
    lastH = h;
    yawF = fy_(yaw, t); pitchF = fp_(p, t);
    const gain = REACH[sens], T1 = CAL_TGT[1], T2 = CAL_TGT[2], vert = Math.abs(p) > 78;      // pointing at the ceiling or floor: heading means nothing there
    const px = T1[0] + (T2[0] - T1[0]) * wrap(yawF - map.hA) / map.dh, py = T1[1] + (T2[1] - T1[1]) * (map.pA - pitchF) / map.dp;
    if (!vert) raw = { x: .5 + (px - .5) * gain, y: .5 + (py - .5) * gain };
    // off the screen: a little past an edge to go out, back inside the edge to come in (so it cannot flicker)
    const m = off ? .015 : .06, my = off ? .02 : .08;
    off = vert || raw.x < -m || raw.x > 1 + m || raw.y < -my || raw.y > 1 + my;
    cur = { x: clamp(raw.x, 0, 1), y: clamp(raw.y, 0, 1), t };
    hist.push(cur); if (hist.length > 30) hist.shift();
    if (cb) cb(cur.x, cur.y, off);
  }
  return {
    // iOS hands out motion access only from inside a tap, so call this first thing in a tap handler.
    ask() {
      const E = window.DeviceOrientationEvent; if (!E) return Promise.resolve('none');
      if (typeof E.requestPermission === 'function') { try { return E.requestPermission().then(r => r === 'granted' ? 'ok' : 'denied', () => 'denied'); } catch (e) { return Promise.resolve('denied'); } }
      return Promise.resolve('ok');
    },
    // fn(x, y, offScreen) on every sensor reading once calibrated; stepFn(step, why) when calibration moves on (step 0 = aiming)
    start(fn, stepFn) { cb = fn; onStep = stepFn; if (on) return; on = true; live = false; off = false; map = null; step = 0; hist = []; win = []; cur = { x: .5, y: .5, t: 0 }; raw = { x: .5, y: .5 }; setAxis(0); window.addEventListener('deviceorientation', onOri); },
    stop() { if (!on) return; on = false; live = false; cb = null; onStep = null; step = 0; window.removeEventListener('deviceorientation', onOri); },
    // 'full' = both corner targets; 'centre' = one shot at the middle target, keeping the measured screen size
    calibrate(kind) { setStep(kind === 'centre' && map ? 3 : 1, 'begin'); },
    tap() { capture(); },
    setSens(i) { sens = clamp(i | 0, 0, 2); },
    // Aim as it was a moment before the tap: the tap itself jolts the phone.
    at(msAgo) { const t = performance.now() - msAgo; for (let i = hist.length - 1; i >= 0; i--) if (hist[i].t <= t) return hist[i]; return hist[0] || cur; },
    get live() { return live; },
    get step() { return step; },
    get ready() { return !!map && !step; },
    get axis() { return axis; },
  };
})();
