import { TL, growthF } from "./scene.js";

const PENTA = (i) => 523.25 * Math.pow(2, (Math.floor(i / 5) * 12 + [0, 2, 4, 7, 9][((i % 5) + 5) % 5]) / 12);

function wire(ac) {
  const bus = ac.createGain();
  const dry = ac.createGain();
  const wet = ac.createGain();
  const conv = ac.createConvolver();
  const cmp = ac.createDynamicsCompressor();
  const master = ac.createGain();
  const len = Math.floor(ac.sampleRate * 2.4);
  const ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = ir.getChannelData(c);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  }
  conv.buffer = ir;
  dry.gain.value = 0.85;
  wet.gain.value = 0.32;
  master.gain.value = 1.3;
  cmp.threshold.value = -16;
  cmp.ratio.value = 4;
  bus.connect(dry);
  bus.connect(conv);
  conv.connect(wet);
  dry.connect(cmp);
  wet.connect(cmp);
  cmp.connect(master);
  master.connect(ac.destination);
  const direct = ac.createGain();
  direct.connect(cmp);
  const music = ac.createGain();
  const musicLp = ac.createBiquadFilter();
  musicLp.type = "lowpass";
  musicLp.frequency.value = 3800;
  musicLp.Q.value = 0.65;
  music.gain.value = 0;
  music.connect(musicLp);
  musicLp.connect(bus);
  return { ac, bus, direct, nz: null, music, musicLp };
}

function noiseBuffer(o) {
  if (o.nz) return o.nz;
  const b = o.ac.createBuffer(1, o.ac.sampleRate * 2, o.ac.sampleRate);
  const ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  o.nz = b;
  return b;
}

function sBell(o, when, f, v, d, pan) {
  const ac = o.ac;
  let dst = o.bus;
  if (pan && ac.createStereoPanner) {
    const pn = ac.createStereoPanner();
    pn.pan.value = pan;
    pn.connect(o.bus);
    dst = pn;
  }
  for (const [m, a, dd] of [[1, 1, 1], [2.76, 0.2, 0.32], [5.4, 0.07, 0.14]]) {
    if (f * m > 16000) continue;
    const os = ac.createOscillator();
    const e = ac.createGain();
    os.frequency.value = f * m;
    e.gain.setValueAtTime(0, when);
    e.gain.linearRampToValueAtTime(v * a, when + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0001, when + d * dd);
    os.connect(e);
    e.connect(dst);
    os.start(when);
    os.stop(when + d * dd + 0.05);
  }
}

function sNoise(o, when, dur, kind, f0, f1, q, v, atk) {
  const ac = o.ac;
  const sr = ac.createBufferSource();
  const fl = ac.createBiquadFilter();
  const e = ac.createGain();
  sr.buffer = noiseBuffer(o);
  sr.loop = true;
  fl.type = kind;
  fl.Q.value = q;
  fl.frequency.setValueAtTime(Math.max(20, f0), when);
  fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
  e.gain.setValueAtTime(0, when);
  e.gain.linearRampToValueAtTime(v, when + (atk || 0.01));
  e.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  sr.connect(fl);
  fl.connect(e);
  e.connect(o.bus);
  sr.start(when, Math.random());
  sr.stop(when + dur + 0.05);
}

function sGlide(o, when, f0, f1, dur, v, type) {
  const ac = o.ac;
  const os = ac.createOscillator();
  const e = ac.createGain();
  os.type = type || "sine";
  os.frequency.setValueAtTime(f0, when);
  os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
  e.gain.setValueAtTime(0, when);
  e.gain.linearRampToValueAtTime(v, when + Math.min(0.02, dur * 0.3));
  e.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  os.connect(e);
  e.connect(o.bus);
  os.start(when);
  os.stop(when + dur + 0.05);
}

function sPad(o, when, f, v, atk, dur) {
  const ac = o.ac;
  const os = ac.createOscillator();
  const e = ac.createGain();
  os.frequency.value = f;
  e.gain.setValueAtTime(0, when);
  e.gain.linearRampToValueAtTime(v, when + atk);
  e.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  os.connect(e);
  e.connect(o.bus);
  os.start(when);
  os.stop(when + dur + 0.05);
}

function sJingle(o, when, v) {
  sNoise(o, when, 0.09, "bandpass", 6200, 5200, 4, v * 1.6);
  for (const f of [2637, 3520, 4186, 5274]) sBell(o, when, f * (0.985 + Math.random() * 0.03), v * 0.35, 0.22);
}

function sCurve(param, w, D, n, fn) {
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = fn(i / (n - 1));
  param.setValueCurveAtTime(a, w, D);
}

function sBed(o, w, D, kind, q, fq, gn, n = 48) {
  const ac = o.ac;
  noiseBuffer(o);
  const sr = ac.createBufferSource();
  const fl = ac.createBiquadFilter();
  const e = ac.createGain();
  sr.buffer = o.nz;
  sr.loop = true;
  fl.type = kind;
  fl.Q.value = q;
  sCurve(fl.frequency, w, D, 48, fq);
  sCurve(e.gain, w, D, n, gn);
  sr.connect(fl);
  fl.connect(e);
  e.connect(o.bus);
  sr.start(w);
  sr.stop(w + D + 0.05);
}

const swell = (x) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x))), 0.6);

function sLeaves(o, w, D, vol) {
  const flut = () => {
    const n = 240;
    const a = [];
    let v = 0.5;
    for (let i = 0; i < n; i++) {
      v += (Math.random() - 0.5) * 0.6;
      v = Math.max(0.06, Math.min(1, v));
      a.push(v);
    }
    return (x) => a[Math.min(n - 1, Math.floor(x * (n - 1)))];
  };
  const f1 = flut();
  const f2 = flut();
  sBed(o, w, D, "bandpass", 0.45, (x) => 2600 + 1200 * growthF(TL.grow[0] + x * D), (x) => vol * swell(x) * (0.3 + 0.7 * f1(x)), 240);
  sBed(o, w, D, "bandpass", 0.6, () => 6200, (x) => vol * 0.5 * swell(x) * f2(x), 240);
}

const BPM = 96;
const EIGHTH = 30 / BPM;
const MUSIC_GAIN = 0.42;
const LOOKAHEAD = 0.18;

const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function expandSeq(seq) {
  const ev = [];
  let s = 0;
  for (const [m, d] of seq) {
    if (m) ev.push({ s, m, d });
    s += d;
  }
  return { ev, len: s };
}

const SILENT = expandSeq([
  [79, 3], [81, 1], [79, 2],
  [76, 6],
  [79, 3], [81, 1], [79, 2],
  [76, 6],
  [86, 4], [86, 2],
  [83, 6],
  [84, 4], [84, 2],
  [79, 6],
  [81, 4], [81, 2],
  [84, 3], [83, 1], [81, 2],
  [79, 3], [81, 1], [79, 2],
  [76, 6],
  [81, 4], [81, 2],
  [84, 3], [83, 1], [81, 2],
  [79, 3], [81, 1], [79, 2],
  [76, 6],
  [86, 4], [86, 2],
  [89, 3], [86, 1], [83, 2],
  [84, 6],
  [88, 6],
  [84, 3], [79, 1], [76, 2],
  [79, 3], [77, 1], [74, 2],
  [72, 6],
  [72, 6],
]);

const WISH = expandSeq([
  [79, 2],
  [84, 1], [84, 1], [86, 1], [84, 1], [83, 2],
  [81, 2], [81, 2], [81, 2],
  [86, 1], [86, 1], [88, 1], [86, 1], [84, 2],
  [83, 2], [79, 2], [79, 2],
  [88, 1], [88, 1], [89, 1], [88, 1], [86, 2],
  [84, 2], [81, 2], [81, 2],
  [81, 2], [83, 2], [81, 1], [79, 1],
  [77, 2], [74, 2], [79, 2],
  [79, 2], [77, 2], [76, 2],
  [74, 6],
  [72, 6],
]);

const SILENT_CHORDS = [
  [48, 52, 55], [48, 52, 55], [48, 52, 55], [48, 52, 55],
  [43, 47, 50], [43, 47, 50], [48, 52, 55], [48, 52, 55],
  [41, 45, 48], [41, 45, 48], [48, 52, 55], [48, 52, 55],
  [41, 45, 48], [41, 45, 48], [48, 52, 55], [48, 52, 55],
  [43, 47, 50], [43, 47, 50], [48, 52, 55], [48, 52, 55],
  [48, 52, 55], [43, 47, 50], [48, 52, 55], [48, 52, 55],
];

const WISH_CHORDS = [
  [43, 47, 50],
  [48, 52, 55], [48, 52, 55], [43, 47, 50], [43, 47, 50],
  [48, 52, 55], [41, 45, 48], [43, 47, 50], [48, 52, 55],
  [43, 47, 50], [48, 52, 55], [48, 52, 55],
];

const REST_STEPS = 12;
const LOOP_STEPS = SILENT.len + REST_STEPS + WISH.len + REST_STEPS;

const SILENT_AT = new Map(SILENT.ev.map((n) => [n.s, n]));
const WISH_AT = new Map(WISH.ev.map((n) => [n.s, n]));

function melodyAt(step) {
  if (step < SILENT.len) return SILENT_AT.get(step) || null;
  const w0 = SILENT.len + REST_STEPS;
  if (step >= w0 && step < w0 + WISH.len) return WISH_AT.get(step - w0) || null;
  return null;
}

function barInfo(step) {
  if (step < SILENT.len) {
    return { pos: step % 6, chord: SILENT_CHORDS[Math.min(SILENT_CHORDS.length - 1, Math.floor(step / 6))] };
  }
  if (step < SILENT.len + REST_STEPS) return { pos: (step - SILENT.len) % 6, chord: [48, 52, 55] };
  const w = step - SILENT.len - REST_STEPS;
  if (w < WISH.len) {
    if (w < 2) return { pos: w, chord: WISH_CHORDS[0] };
    const local = w - 2;
    return {
      pos: local % 6,
      chord: WISH_CHORDS[Math.min(WISH_CHORDS.length - 1, 1 + Math.floor(local / 6))],
    };
  }
  return { pos: (step - SILENT.len - REST_STEPS - WISH.len) % 6, chord: [48, 52, 55] };
}

function mTone(ac, dest, when, freq, vel, dur, type, atk) {
  const os = ac.createOscillator();
  const e = ac.createGain();
  os.type = type;
  os.frequency.value = freq;
  e.gain.setValueAtTime(0, when);
  e.gain.linearRampToValueAtTime(vel, when + atk);
  e.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  os.connect(e);
  e.connect(dest);
  os.start(when);
  os.stop(when + dur + 0.04);
}

function mBox(o, when, midi, eighths) {
  const ac = o.ac;
  const f = midiHz(midi);
  const dur = Math.max(0.55, eighths * EIGHTH * 0.92 + 0.35);
  const v = 0.034;
  mTone(ac, o.music, when, f, v, dur, "sine", 0.004);
  mTone(ac, o.music, when, f * 2.003, v * 0.22, dur * 0.55, "sine", 0.003);
  mTone(ac, o.music, when, f * 3.01, v * 0.07, dur * 0.28, "triangle", 0.002);
}

function mHarp(o, when, midi, vel) {
  const f = midiHz(midi);
  mTone(o.ac, o.music, when, f, vel, 0.72, "triangle", 0.008);
  mTone(o.ac, o.music, when, f * 2, vel * 0.18, 0.38, "sine", 0.006);
}

function mPad(o, when, chord, eighths) {
  const dur = eighths * EIGHTH + 0.35;
  for (let i = 0; i < chord.length; i++) {
    const f = midiHz(chord[i]);
    mTone(o.ac, o.music, when, f, 0.011, dur, "sine", 0.42);
    mTone(o.ac, o.music, when, f * 1.003, 0.007, dur, "sine", 0.48);
  }
}

function scheduleStep(o, step, when) {
  const { pos, chord } = barInfo(step);
  if (pos === 0) mPad(o, when, chord, 6);
  if (pos === 0 || pos === 2 || pos === 4) {
    const tone = chord[pos === 0 ? 0 : pos === 2 ? 2 : 1];
    mHarp(o, when, tone + 12, 0.012);
    if (pos === 0) mHarp(o, when + EIGHTH * 0.5, tone + 19, 0.008);
  }
  const note = melodyAt(step);
  if (note) mBox(o, when, note.m, note.d);
}

const SFX = {
  drop(o, w) {
    sGlide(o, w, 2400, 620, 0.34, 0.07);
    sBell(o, w, PENTA(12), 0.05, 0.5);
  },
  land(o, w) {
    sGlide(o, w, 120, 44, 0.55, 0.3);
    sNoise(o, w, 1.2, "bandpass", 220, 2400, 0.8, 0.13, 0.05);
    sBell(o, w, PENTA(-5), 0.16, 3.0);
    sBell(o, w + 0.02, PENTA(-2), 0.1, 2.6);
    [8, 10, 12].forEach((i, k) => sBell(o, w + 0.12 + k * 0.13, PENTA(i), 0.04, 0.9));
  },
  trunk(o, w) {
    for (let k = 0; k < 6; k++) {
      sGlide(o, w + k * 0.075, 150 + k * 22, 110 + k * 22, 0.06, 0.16, "triangle");
      sNoise(o, w + k * 0.075, 0.03, "bandpass", 900, 700, 2, 0.05);
    }
  },
  ring(o, w) {
    sNoise(o, w, 0.6, "bandpass", 500, 3600, 3, 0.07, 0.25);
    sGlide(o, w, 330, 990, 0.58, 0.035);
    sBell(o, w + 0.55, PENTA(7), 0.07, 1.2);
  },
  star(o, w) {
    [8, 9, 10, 11, 12].forEach((i, k) => sBell(o, w + k * 0.055, PENTA(i), 0.05, 0.6));
    sNoise(o, w, 0.5, "bandpass", 3000, 9000, 0.7, 0.025, 0.3);
    [5, 8, 10, 12].forEach((i, k) => sBell(o, w + 0.38 + k * 0.012, PENTA(i), 0.1, 3.4, k % 2 ? 0.3 : -0.3));
    sNoise(o, w + 0.38, 1.6, "bandpass", 7000, 9000, 0.7, 0.02, 0.02);
  },
  waveStart(o, w) {
    sNoise(o, w, 0.9, "bandpass", 3200, 700, 1.5, 0.09, 0.2);
  },
  wave(o, w, k) {
    sBell(o, w, PENTA(Math.round(12 - k / 2) + (k % 2 ? 2 : 0)), 0.08, 0.8, k % 2 ? 0.55 : -0.55);
  },
  lit(o, w) {
    [0, 2, 3, 5].forEach((i) => sPad(o, w, PENTA(i) / 2, 0.05, 0.35, 3.2));
    sBell(o, w + 0.1, PENTA(5), 0.08, 2.4);
  },
  gift(o, w, i) {
    const f = 240 * Math.pow(1.16, i);
    sGlide(o, w, f, f * 3.2, 0.075, 0.2);
    sNoise(o, w, 0.04, "bandpass", 1800, 2600, 1.5, 0.06);
    sBell(o, w + 0.06, PENTA([-2, 0, 2, 3, 5][i % 5]), 0.11, 1.0);
  },
  deer(o, w) {
    [0, 2, 3, 5, 7, 8, 10].forEach((i, k) => sBell(o, w + k * 0.06, PENTA(i), 0.07, 1.2, -0.5 + k / 6));
    for (let k = 0; k < 8; k++) sJingle(o, w + 0.25 + k * 0.17 + (k % 2 ? 0.03 : 0), 0.07 * (k % 2 ? 0.7 : 1) * (1 - k * 0.06));
    sBell(o, w + 0.5, PENTA(12), 0.07, 2.5);
  },
  spin(o, w) {
    const up = (x) => Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, x))), 1.6);
    const d = { ac: o.ac, bus: o.direct || o.bus, nz: o.nz };
    sBed(d, w, 0.37, "lowpass", 0.6, (x) => 380 * Math.pow(2, 2.6 * Math.pow(Math.sin(Math.PI * x), 0.9)), (x) => 0.19 * up(x));
    sBed(d, w + 0.04, 0.29, "bandpass", 0.5, (x) => 2000 + 1200 * up(x), (x) => 0.05 * up(x));
    if (!o.nz) o.nz = d.nz;
  },
  comet(o, w) {
    sNoise(o, w, 0.85, "bandpass", 420, 2800, 0.7, 0.11, 0.04);
    sGlide(o, w, 180, 920, 0.7, 0.05, "sine");
    [7, 9, 10, 12, 14, 16].forEach((i, k) => sBell(o, w + 0.08 + k * 0.07, PENTA(i), 0.07, 1.15, -0.45 + k * 0.16));
    sBell(o, w + 0.52, PENTA(17), 0.08, 2.2);
  },
};

export function createAudio() {
  let live = null;
  let enabled = true;
  const cues = [];
  const SQ = { was: 0, g: [], w: -1, bus: null, spinAt: 0, snowAt: 0 };
  let musicWanted = false;
  let musicOn = false;
  let muted = false;
  let musicTimer = 0;
  let musicStep = 0;
  let musicNext = 0;

  function ensure(kick) {
    if (!enabled) return null;
    if (!live) {
      try {
        live = wire(new (window.AudioContext || window.webkitAudioContext)());
        live.ac.addEventListener("statechange", () => {
          if (live && live.ac.state === "running") beginMusic();
        });
      } catch (e) {
        enabled = false;
        return null;
      }
    }
    if (kick && live.ac.state === "suspended") live.ac.resume().catch(() => {});
    return live;
  }

  function fadeMusic(to, tau) {
    if (!live || !live.music) return;
    const now = live.ac.currentTime;
    live.music.gain.cancelScheduledValues(now);
    live.music.gain.setTargetAtTime(to, now, tau);
  }

  function pumpMusic() {
    if (!musicOn || muted || !live || live.ac.state !== "running") return;
    const ac = live.ac;
    if (musicNext < ac.currentTime - 0.05) musicNext = ac.currentTime + 0.02;
    while (musicNext < ac.currentTime + LOOKAHEAD) {
      scheduleStep(live, musicStep, musicNext);
      musicNext += EIGHTH;
      musicStep = (musicStep + 1) % LOOP_STEPS;
    }
  }

  function beginMusic() {
    if (!musicWanted || muted) return;
    const o = ensure(false);
    if (!o || o.ac.state !== "running") return;
    if (musicOn) return;
    musicOn = true;
    musicStep = 0;
    musicNext = o.ac.currentTime + 0.05;
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(pumpMusic, 28);
    fadeMusic(MUSIC_GAIN, 0.18);
    pumpMusic();
  }

  function haltMusic(immediate) {
    musicOn = false;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = 0;
    }
    if (!live || !live.music) return;
    fadeMusic(0, immediate ? 0.04 : 0.16);
  }

  function startMusic() {
    musicWanted = true;
    const o = ensure(true);
    if (!o) return;
    if (o.ac.state === "suspended") o.ac.resume().then(beginMusic).catch(() => {});
    else beginMusic();
  }

  function stopMusic() {
    if (!musicWanted && !musicOn) return;
    musicWanted = false;
    haltMusic(false);
  }

  function syncMusic(wanted) {
    if (wanted) startMusic();
    else if (musicWanted || musicOn) stopMusic();
  }

  function setMuted(on) {
    muted = !!on;
    if (muted) haltMusic(true);
    else if (musicWanted) beginMusic();
    return muted;
  }

  function mark(name) {
    cues.push({ name, t: performance.now() });
    if (cues.length > 80) cues.shift();
  }

  function tick(t, paused, spinAt, snowAmt, snowAt) {
    const was = SQ.was;
    SQ.was = t;
    if (t < was - 0.001) {
      SQ.g = [];
      SQ.w = -1;
      if (SQ.bus && live) SQ.bus.gain.setTargetAtTime(0, live.ac.currentTime, 0.04);
      SQ.bus = null;
    }
    if (paused) return;
    let o = ensure(false);
    if (o && o.ac.state !== "running") o = null;
    const w = o ? o.ac.currentTime + 0.01 : 0;
    const hit = (x) => was < x && t >= x && t - was < 0.3;
    const P = (fn, a) => {
      mark(fn);
      if (o) SFX[fn](o, w, a);
    };
    if (hit(TL.drop)) P("drop");
    if (hit(TL.land)) P("land");
    if (hit(TL.trunk[0])) P("trunk");
    if (hit(TL.grow[0] - 0.6)) P("ring");
    const D = (TL.grow[1] - TL.grow[0]) * 0.83;
    if (hit(TL.grow[0]) && o) {
      const sub = o.ac.createGain();
      sub.connect(o.bus);
      SQ.bus = sub;
      sLeaves({ ac: o.ac, bus: sub, nz: o.nz }, w, D, 0.085);
    }
    const gk = t >= TL.grow[0] ? Math.floor(Math.min(1, growthF(t)) * 39.999) : -1;
    const g0 = SQ.g[0] === undefined ? -1 : SQ.g[0];
    if (gk > g0) {
      if (o && gk - g0 <= 4) {
        for (let j = g0 + 1; j <= gk; j++) {
          if (Math.random() < 0.75) sBell(o, w + (j - g0 - 1) * 0.012, PENTA(8 + Math.floor(Math.random() * 7)), 0.024, 0.45, Math.random() - 0.5);
        }
      }
      SQ.g[0] = gk;
    }
    const gk2 = t >= TL.grow[0] ? Math.floor(Math.min(1, growthF(t)) * 45.999) : -1;
    const g1 = SQ.g[1] === undefined ? -1 : SQ.g[1];
    if (gk2 > g1) {
      if (o && gk2 - g1 <= 4) {
        for (let j = g1 + 1; j <= gk2; j++) {
          const f = 2400 + Math.random() * 3600;
          sNoise(o, w + (j - g1 - 1) * 0.012, 0.09 + Math.random() * 0.12, "bandpass", f, f * 1.15, 0.5, 0.024 + Math.random() * 0.026, 0.035);
        }
      }
      SQ.g[1] = gk2;
    }
    if (hit(TL.star[0])) P("star");
    if (hit(TL.wave[0])) P("waveStart");
    const wv = t <= TL.wave[0] ? 0 : Math.min(1, (t - TL.wave[0]) / (TL.wave[1] - TL.wave[0]));
    const wk = wv > 0 ? Math.floor(Math.min(0.9999, wv) * 24) : -1;
    if (wk > SQ.w) {
      if (wk - SQ.w <= 2) P("wave", wk);
      SQ.w = wk;
    }
    if (hit(TL.wave[1])) P("lit");
    for (let i = 0; i < 5; i++) if (hit(TL.gift + i * 0.26 + 0.05)) P("gift", i);
    if (hit(TL.deer[0])) P("deer");
    if (spinAt > (SQ.spinAt || 0)) {
      P("spin");
      SQ.spinAt = spinAt;
    }
    const nn = performance.now();
    if (o && snowAmt > 0.15 && nn - snowAt < 1200 && nn - (SQ.snowAt || 0) > 220 + Math.random() * 380) {
      SQ.snowAt = nn;
      sBell(o, w, PENTA(10 + Math.floor(Math.random() * 5)), 0.012 + 0.014 * snowAmt, 0.5, Math.random() * 1.6 - 0.8);
    }
  }

  function play(name) {
    mark(name);
    const o = ensure(true);
    if (!o || !SFX[name]) return;
    const fire = () => SFX[name](o, o.ac.currentTime + 0.02);
    if (o.ac.state === "suspended") o.ac.resume().then(fire).catch(() => {});
    else fire();
  }

  return {
    unlock() {
      ensure(true);
      if (musicWanted) beginMusic();
    },
    tick,
    play,
    cues,
    startMusic,
    stopMusic,
    syncMusic,
    setMuted,
    toggleMute() { return setMuted(!muted); },
    get live() { return live; },
    get musicWanted() { return musicWanted; },
    get musicPlaying() {
      return !!(musicOn && !muted && live && live.ac.state === "running");
    },
    get muted() { return muted; },
  };
}
