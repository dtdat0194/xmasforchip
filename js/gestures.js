const TAU = Math.PI * 2;

function wrapPi(d) {
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

function dist2(a, b, asp) {
  return Math.hypot((a.x - b.x) * asp, a.y - b.y);
}

function twistScore(hist, g) {
  let best = 0;
  let swing = 0;
  let signChanges = 0;
  let lastSign = 0;
  for (let i = 0; i < hist.length; i++) {
    const p = hist[i];
    if (Math.hypot(p.x - g.x, p.y - g.y) > 0.22) continue;
    const d = wrapPi(g.phi - p.phi);
    if (Math.abs(d) > Math.abs(best)) best = d;
    swing += Math.abs(d);
    const sg = d > 0.08 ? 1 : d < -0.08 ? -1 : 0;
    if (sg && lastSign && sg !== lastSign) signChanges++;
    if (sg) lastSign = sg;
  }
  return Math.abs(best) > 0.55 || (swing > 0.9 && signChanges >= 1) || swing > 1.15;
}

export function createGestures() {
  const state = {
    handSeen: 0,
    openTwo: 0,
    heart: 0,
    snapHist: [],
    twistL: [],
    twistR: [],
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
    state.handSeen = 0;
    state.openTwo = 0;
    state.heart = 0;
    state.snapHist = [];
    state.twistL = [];
    state.twistR = [];
    state.twistAt = -1e9;
    state.clapN = 0;
    state.clapAt = -1e9;
    state.clapClose = false;
    state.clapWindow = -1e9;
    state.ignoreUntil = now + 200;
  }

  function afterStage(now) {
    state.ignoreUntil = now + 700;
    state.handSeen = 0;
    state.openTwo = 0;
    state.heart = 0;
    state.snapHist = [];
    state.twistL = [];
    state.twistR = [];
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
      if (hands.length >= 1) state.handSeen++;
      else state.handSeen = 0;
      if (state.handSeen >= 5) events.stage = 1;
    }

    if (gate === 1) {
      const opens = ups.filter((h) => h.g.open);
      if (opens.length >= 2) {
        const d = dist2(opens[0].lm[9], opens[1].lm[9], asp);
        if (d > (opens[0].g.size + opens[1].g.size) * 0.55) state.openTwo++;
        else state.openTwo = 0;
      } else state.openTwo = 0;
      if (state.openTwo >= 5) events.stage = 2;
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

    const twistCands = (ups.length ? ups : hands).filter((h) => (h.g.upright || h.g.fo >= 2) && !h.g.down);
    state.twistL = state.twistL.filter((p) => now - p.t < 620);
    state.twistR = state.twistR.filter((p) => now - p.t < 620);
    let twisted = false;
    if (twistCands.length >= 2) {
      const sorted = twistCands.slice().sort((a, b) => a.g.x - b.g.x);
      const left = sorted[0];
      const right = sorted[sorted.length - 1];
      const leftHit = twistScore(state.twistL, left.g);
      const rightHit = twistScore(state.twistR, right.g);
      if (leftHit && rightHit && now - state.twistAt > 280) {
        twisted = true;
        state.twistAt = now;
        state.twistL = [];
        state.twistR = [];
      } else {
        state.twistL.push({ phi: left.g.phi, x: left.g.x, y: left.g.y, t: now });
        state.twistR.push({ phi: right.g.phi, x: right.g.x, y: right.g.y, t: now });
      }
    } else {
      state.twistL = [];
      state.twistR = [];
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
