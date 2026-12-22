const TAU = Math.PI * 2;

export function createGestures() {
  const state = {
    fistAt: -1e9,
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
    twistDir: 1,
  };

  function reset(now) {
    state.fistAt = -1e9;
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
    state.ignoreUntil = now + 200;
  }

  function afterStage(now) {
    state.trail = [];
    state.armed = false;
    state.idleFrom = now;
    state.hold = now + 400;
    state.ignoreUntil = now + 700;
    state.fistAt = -1e9;
    state.openTwo = 0;
    state.heart = 0;
    state.snapHist = [];
  }

  function detect(hands, now, gate, treeReady) {
    const events = { stage: 0, snow: 0, snowX: 0.5, spin: false };
    if (now < state.ignoreUntil) return events;

    const ups = hands.filter((h) => h.g.upright && !h.g.down);
    const asp = hands[0] ? hands[0].g.asp : 16 / 9;

    for (const hd of hands) {
      if (hd.g.down) {
        state.snowHand = { x: hd.g.x, y: hd.g.y, t: now };
        if (state.lastRub != null) {
          const wig = Math.abs(hd.g.rub - state.lastRub);
          if (wig > 0.012) {
            events.snow = Math.min(1, 0.25 + wig * 8);
            events.snowX = 1 - hd.g.x;
          }
        }
        state.lastRub = hd.g.rub;
      }
    }

    if (gate === 0) {
      const fist = ups.find((h) => h.g.fist);
      const open = ups.find((h) => h.g.open);
      if (fist) state.fistAt = now;
      if (open && now - state.fistAt < 1000) events.stage = 1;
    }

    const ih = ups.find((h) => h.g.pointing && h.g.idxUp);
    const oh = ih && ups.find((h) => h !== ih && h.g.open && Math.hypot((h.lm[0].x - ih.lm[0].x) * asp, h.lm[0].y - ih.lm[0].y) > (h.g.size + ih.g.size) * 0.6);
    const tip = ih ? { x: (1 - ih.lm[8].x) * asp, y: ih.lm[8].y } : null;
    if (!state.armed) {
      if (tip && state.lastTip && Math.hypot(tip.x - state.lastTip.x, tip.y - state.lastTip.y) > 0.012) state.idleFrom = now;
      if (now - state.idleFrom > 400 && now >= state.hold) state.armed = true;
    }
    state.lastTip = tip;
    if (!state.armed) state.trail = [];
    else if (tip) {
      state.trail.push({ x: tip.x, y: tip.y, t: now, two: !!oh });
      state.idxAt = now;
    } else if (now - state.idxAt > 500) state.trail = [];
    state.trail = state.trail.filter((q) => now - q.t < 1800);
    if (state.trail.length >= 8) {
      const mx = state.trail.reduce((a, q) => a + q.x, 0) / state.trail.length;
      const my = state.trail.reduce((a, q) => a + q.y, 0) / state.trail.length;
      let sum = 0;
      let rad = 0;
      let two = 0;
      for (let i = 0; i < state.trail.length; i++) {
        const q = state.trail[i];
        rad += Math.hypot(q.x - mx, q.y - my);
        if (q.two) two++;
        if (i) {
          const p0 = state.trail[i - 1];
          let d = Math.atan2(q.y - my, q.x - mx) - Math.atan2(p0.y - my, p0.x - mx);
          if (d > Math.PI) d -= TAU;
          if (d < -Math.PI) d += TAU;
          sum += d;
        }
      }
      if (Math.abs(sum) > 4.6 && rad / state.trail.length > 0.04) {
        if (gate === 1 && two / state.trail.length >= 0.8) events.stage = 2;
        if (gate === 3) events.stage = 4;
        state.trail = [];
      }
    }

    if (gate === 2 && treeReady) {
      state.snapHist = state.snapHist.filter((p) => now - p.t < 400);
      let snapped = false;
      for (const hd of ups) {
        const g = hd.g;
        const pre = state.snapHist.filter((p) => Math.hypot(p.x - g.x, p.y - g.y) < 0.12 && p.mw >= 1.3 && p.tm <= 0.5);
        if (pre.length < 2 || g.pointing) continue;
        const bq = pre[pre.length - 1];
        const top = Math.max(...pre.map((p) => p.mw));
        if (now - bq.t < 250 && g.mw <= top - 0.45 && g.pinch >= bq.tm + 0.2) {
          snapped = true;
          events.stage = 3;
          break;
        }
      }
      if (snapped) state.snapHist = [];
      else for (const hd of ups) state.snapHist.push({ x: hd.g.x, y: hd.g.y, tm: hd.g.pinch, mw: hd.g.mw, t: now });
    }

    if (gate === 4) {
      const opens = ups.filter((h) => h.g.open);
      if (opens.length >= 2) {
        const d = Math.hypot((opens[0].lm[0].x - opens[1].lm[0].x) * asp, opens[0].lm[0].y - opens[1].lm[0].y);
        if (d > (opens[0].g.size + opens[1].g.size) * 0.75) state.openTwo++;
        else state.openTwo = 0;
      } else state.openTwo = 0;
      if (state.openTwo >= 6) events.stage = 5;
    }

    if (gate === 5 && hands.length >= 2) {
      const a = hands[0];
      const b = hands[1];
      const thumbs = Math.hypot((a.lm[4].x - b.lm[4].x) * asp, a.lm[4].y - b.lm[4].y);
      const index = Math.hypot((a.lm[8].x - b.lm[8].x) * asp, a.lm[8].y - b.lm[8].y);
      const middle = Math.hypot((a.lm[12].x - b.lm[12].x) * asp, a.lm[12].y - b.lm[12].y);
      const wrists = Math.hypot((a.lm[0].x - b.lm[0].x) * asp, a.lm[0].y - b.lm[0].y);
      const bent = a.g.n <= 1 && b.g.n <= 1;
      const size = (a.g.size + b.g.size) / 2;
      if (thumbs < size * 0.55 && (index < size * 0.55 || middle < size * 0.55) && wrists > size * 0.9 && bent) state.heart++;
      else state.heart = 0;
      if (state.heart >= 4) events.stage = 6;
    }

    const isSnow = (hd) => hd.g.down || (state.snowHand && now - state.snowHand.t < 700 && Math.hypot(hd.g.x - state.snowHand.x, hd.g.y - state.snowHand.y) < 0.15);
    const others = hands.filter((hd) => !isSnow(hd));
    const th = others.length === 1 && others[0].g.upright && others[0].g.fo >= 3 ? others[0] : null;
    state.twist = state.twist.filter((p) => now - p.t < 450);
    if (others.length !== 1) state.twist = [];
    if (th && gate >= 2) {
      const g = th.g;
      let best = 0;
      for (const p of state.twist) {
        if (Math.hypot(p.x - g.x, p.y - g.y) > 0.18) continue;
        let d = g.phi - p.phi;
        if (d > Math.PI) d -= TAU;
        if (d < -Math.PI) d += TAU;
        if (d * state.twistDir > best) best = d * state.twistDir;
      }
      if (best > 0.7 && now - state.twistAt > 250) {
        state.twistAt = now;
        state.twist = [];
        events.spin = true;
      } else state.twist.push({ phi: g.phi, x: g.x, y: g.y, t: now });
    }

    return events;
  }

  return { detect, reset, afterStage, state };
}
