const TAU = Math.PI * 2;

function wrapPi(d) {
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function dist2(a, b, asp) {
  return Math.hypot((a.x - b.x) * asp, a.y - b.y);
}

function circleScore(trail) {
  if (trail.length < 8) return { ok: false, sum: 0, rad: 0 };
  const mx = trail.reduce((a, q) => a + q.x, 0) / trail.length;
  const my = trail.reduce((a, q) => a + q.y, 0) / trail.length;
  let sum = 0;
  let rad = 0;
  for (let i = 0; i < trail.length; i++) {
    const q = trail[i];
    rad += Math.hypot(q.x - mx, q.y - my);
    if (i) {
      const p0 = trail[i - 1];
      sum += wrapPi(Math.atan2(q.y - my, q.x - mx) - Math.atan2(p0.y - my, p0.x - mx));
    }
  }
  rad /= trail.length;
  return { ok: Math.abs(sum) > 4.2 && rad > 0.035, sum, rad };
}

export function createGestures() {
  const state = {
    trail: [],
    idxAt: -1e9,
    lastTip: null,
    idleFrom: 0,
    armed: false,
    hold: 0,
    openTwo: 0,
    heart: 0,
    snapHist: [],
    twist: [],
    twistAt: -1e9,
    snowHand: null,
    lastRub: null,
    ignoreUntil: 0,
    clapN: 0,
    clapAt: -1e9,
    clapClose: false,
    clapWindow: -1e9,
  };

  function reset(now) {
    state.trail = [];
    state.idxAt = -1e9;
    state.lastTip = null;
    state.idleFrom = now;
    state.armed = false;
    state.hold = 0;
    state.openTwo = 0;
    state.heart = 0;
    state.snapHist = [];
    state.twist = [];
    state.clapN = 0;
    state.clapAt = -1e9;
    state.clapClose = false;
    state.clapWindow = -1e9;
    state.ignoreUntil = now + 200;
  }

  function afterStage(now) {
    state.trail = [];
    state.armed = false;
    state.idleFrom = now;
    state.hold = now + 400;
    state.ignoreUntil = now + 700;
    state.openTwo = 0;
    state.heart = 0;
    state.snapHist = [];
    state.twist = [];
    state.clapN = 0;
    state.clapClose = false;
  }

  function detect(hands, now, gate, treeReady) {
    const events = { stage: 0, snow: 0, snowX: 0.5, spin: false };
    if (now < state.ignoreUntil) return events;

    const ups = hands.filter((h) => h.g.upright && !h.g.down);
    const asp = hands[0] ? hands[0].g.asp : 4 / 3;

    for (const hd of hands) {
      if (hd.g.down) {
        state.snowHand = { x: hd.g.x, y: hd.g.y, t: now };
        if (state.lastRub != null) {
          const wig = Math.abs(hd.g.rub - state.lastRub);
          if (wig > 0.012) {
            events.snow = Math.min(1, 0.25 + wig * 8);
            events.snowX = hd.g.x;
          }
        }
        state.lastRub = hd.g.rub;
      }
    }

    if (gate === 0) {
      const opens = ups.filter((h) => h.g.open);
      if (opens.length >= 2) {
        const d = dist2(opens[0].lm[9], opens[1].lm[9], asp);
        if (d > (opens[0].g.size + opens[1].g.size) * 0.55) state.openTwo++;
        else state.openTwo = 0;
      } else state.openTwo = 0;
      if (state.openTwo >= 5) events.stage = 1;
    }

    const openH = ups.find((h) => h.g.open);
    const spinH = openH && ups.find((h) => h !== openH && dist2(h.lm[9], openH.lm[9], asp) > (h.g.size + openH.g.size) * 0.5);
    const tipSrc = spinH ? (spinH.g.pointing || spinH.g.idxUp ? spinH.lm[8] : spinH.lm[9]) : null;
    const tip = tipSrc ? { x: tipSrc.x * asp, y: tipSrc.y } : null;
    if (!state.armed) {
      if (tip && state.lastTip && Math.hypot(tip.x - state.lastTip.x, tip.y - state.lastTip.y) > 0.01) state.idleFrom = now;
      if (now - state.idleFrom > 280 && now >= state.hold) state.armed = true;
    }
    state.lastTip = tip;
    if (!state.armed) state.trail = [];
    else if (tip && openH) {
      state.trail.push({ x: tip.x, y: tip.y, t: now });
      state.idxAt = now;
    } else if (now - state.idxAt > 520) state.trail = [];
    state.trail = state.trail.filter((q) => now - q.t < 1900);
    if (gate === 1 && openH && spinH) {
      const cs = circleScore(state.trail);
      if (cs.ok) {
        events.stage = 2;
        state.trail = [];
      }
    }

    if (gate === 2 && treeReady) {
      state.snapHist = state.snapHist.filter((p) => now - p.t < 450);
      let snapped = false;
      for (const hd of ups.length ? ups : hands) {
        const g = hd.g;
        const pinchNow = Math.min(g.pinch, g.pinchR, g.pinchI);
        const hist = state.snapHist.filter((p) => Math.hypot(p.x - g.x, p.y - g.y) < 0.18);
        const pinched = hist.filter((p) => p.pinch < 0.42 && now - p.t < 400);
        if (pinched.length) {
          const lastPinch = pinched[pinched.length - 1];
          const jumped = pinchNow > lastPinch.pinch + 0.22 || pinchNow > 0.58;
          const flicked = g.mw < lastPinch.mw - 0.18 && g.thumbOut;
          const dt = now - lastPinch.t;
          if (dt > 30 && dt < 400 && (jumped || flicked) && pinchNow > 0.48) {
            snapped = true;
            events.stage = 3;
            break;
          }
        }
        state.snapHist.push({
          x: g.x,
          y: g.y,
          pinch: pinchNow,
          mw: g.mw,
          t: now,
        });
      }
      if (snapped) state.snapHist = [];
    }

    const twistHand = (ups.length ? ups : hands).find((h) => (h.g.upright || h.g.fo >= 2) && !h.g.down);
    state.twist = state.twist.filter((p) => now - p.t < 620);
    let twisted = false;
    if (twistHand) {
      const g = twistHand.g;
      let best = 0;
      let swing = 0;
      let signChanges = 0;
      let lastSign = 0;
      for (let i = 0; i < state.twist.length; i++) {
        const p = state.twist[i];
        if (Math.hypot(p.x - g.x, p.y - g.y) > 0.22) continue;
        const d = wrapPi(g.phi - p.phi);
        if (Math.abs(d) > Math.abs(best)) best = d;
        swing += Math.abs(d);
        const sg = d > 0.08 ? 1 : d < -0.08 ? -1 : 0;
        if (sg && lastSign && sg !== lastSign) signChanges++;
        if (sg) lastSign = sg;
      }
      if ((Math.abs(best) > 0.55 || (swing > 0.9 && signChanges >= 1) || swing > 1.15) && now - state.twistAt > 280) {
        twisted = true;
        state.twistAt = now;
        state.twist = [];
      } else {
        state.twist.push({ phi: g.phi, x: g.x, y: g.y, t: now });
      }
    } else {
      state.twist = [];
    }

    if (gate === 3 && twisted) events.stage = 4;

    if (gate === 4 && hands.length >= 2) {
      if (now - state.clapWindow > 4500) {
        state.clapN = 0;
        state.clapWindow = now;
      }
      const a = hands[0].lm[9];
      const b = hands[1].lm[9];
      const size = (hands[0].g.size + hands[1].g.size) / 2;
      const d = dist2(a, b, asp);
      const close = d < size * 1.15;
      const far = d > size * 1.7;
      if (!state.clapClose && close) state.clapClose = true;
      if (state.clapClose && far && now - state.clapAt > 180) {
        state.clapClose = false;
        state.clapAt = now;
        if (!state.clapN) state.clapWindow = now;
        state.clapN++;
        if (state.clapN >= 3 && now - state.clapWindow <= 4500) {
          events.stage = 5;
          state.clapN = 0;
        }
      }
    } else if (gate === 4) {
      if (now - state.clapWindow > 4500) state.clapN = 0;
    }

    if (gate === 5 && hands.length >= 2) {
      const a = hands[0];
      const b = hands[1];
      const thumbs = dist2(a.lm[4], b.lm[4], asp);
      const index = dist2(a.lm[8], b.lm[8], asp);
      const middle = dist2(a.lm[12], b.lm[12], asp);
      const wrists = dist2(a.lm[0], b.lm[0], asp);
      const size = (a.g.size + b.g.size) / 2;
      const thumbsBelow = (a.lm[4].y + b.lm[4].y) / 2 > (a.lm[8].y + b.lm[8].y) / 2 - size * 0.15;
      if (thumbs < size * 0.85 && (index < size * 0.9 || middle < size * 0.95) && wrists > size * 0.7 && thumbsBelow) state.heart++;
      else state.heart = 0;
      if (state.heart >= 3) events.stage = 6;
    }

    if (twisted && gate >= 4) events.spin = true;

    return events;
  }

  return { detect, reset, afterStage, state };
}
