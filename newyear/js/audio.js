const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

function wire(ac) {
  const bus = ac.createGain();
  const dry = ac.createGain();
  const wet = ac.createGain();
  const conv = ac.createConvolver();
  const cmp = ac.createDynamicsCompressor();
  const master = ac.createGain();
  const len = Math.floor(ac.sampleRate * 2.1);
  const ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) {
    const ch = ir.getChannelData(c);
    for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.1);
  }
  conv.buffer = ir;
  dry.gain.value = 0.86;
  wet.gain.value = 0.26;
  master.gain.value = 0.92;
  cmp.threshold.value = -18;
  cmp.ratio.value = 3.4;
  cmp.attack.value = 0.004;
  cmp.release.value = 0.18;
  bus.connect(dry);
  bus.connect(conv);
  conv.connect(wet);
  dry.connect(cmp);
  wet.connect(cmp);
  cmp.connect(master);
  master.connect(ac.destination);

  const music = ac.createGain();
  const lp = ac.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 3400;
  lp.Q.value = 0.6;
  music.gain.value = 0;
  music.connect(lp);
  lp.connect(bus);
  return { ac, bus, music, nz: null };
}

function noiseBuffer(o) {
  if (o.nz) return o.nz;
  const b = o.ac.createBuffer(1, o.ac.sampleRate * 2, o.ac.sampleRate);
  const ch = b.getChannelData(0);
  for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  o.nz = b;
  return b;
}

function tone(ac, dest, when, freq, vel, dur, type, atk) {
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

function bell(o, when, f, v, d) {
  for (const [m, a, dd] of [[1, 1, 1], [2.76, 0.16, 0.34], [5.4, 0.05, 0.12]]) {
    if (f * m > 14000) continue;
    tone(o.ac, o.bus, when, f * m, v * a, d * dd, "sine", 0.004);
  }
}

function noise(o, when, dur, kind, f0, f1, q, v, atk) {
  const sr = o.ac.createBufferSource();
  const fl = o.ac.createBiquadFilter();
  const e = o.ac.createGain();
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
  sr.stop(when + dur + 0.04);
}

function glide(o, when, f0, f1, dur, v, type) {
  const os = o.ac.createOscillator();
  const e = o.ac.createGain();
  os.type = type || "sine";
  os.frequency.setValueAtTime(f0, when);
  os.frequency.exponentialRampToValueAtTime(Math.max(20, f1), when + dur);
  e.gain.setValueAtTime(0, when);
  e.gain.linearRampToValueAtTime(v, when + Math.min(0.02, dur * 0.3));
  e.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  os.connect(e);
  e.connect(o.bus);
  os.start(when);
  os.stop(when + dur + 0.04);
}

/** Auld Lang Syne, public domain. MIDI notes with durations in eighths. */
const MELODY = [
  [60, 2], [60, 1], [60, 1], [64, 2], [62, 2],
  [60, 2], [62, 1], [64, 1], [60, 2], [60, 2],
  [64, 2], [67, 2], [69, 4],
  [69, 2], [67, 1], [67, 1], [64, 2], [60, 2],
  [62, 2], [60, 1], [62, 1], [64, 2], [60, 2],
  [57, 2], [57, 2], [55, 2], [60, 4],
  [60, 2], [60, 1], [60, 1], [64, 2], [62, 2],
  [60, 2], [62, 1], [64, 1], [60, 2], [60, 2],
  [64, 2], [67, 2], [69, 4],
  [69, 2], [67, 1], [67, 1], [64, 2], [60, 2],
  [62, 2], [64, 1], [62, 1], [60, 2], [57, 2],
  [57, 2], [55, 2], [60, 4],
];

const CHORDS = [
  [48, 52, 55], [48, 52, 55], [43, 47, 50], [48, 52, 55],
  [41, 45, 48], [48, 52, 55], [43, 47, 50], [48, 52, 55],
  [48, 52, 55], [48, 52, 55], [43, 47, 50], [48, 52, 55],
  [41, 45, 48], [43, 47, 50], [48, 52, 55], [48, 52, 55],
];

const BPM = 72;
const EIGHTH = 30 / BPM;
const LOOKAHEAD = 0.2;
const MUSIC_GAIN = 0.34;

function expand(seq) {
  const ev = [];
  let s = 0;
  for (const [m, d] of seq) {
    ev.push({ s, m, d });
    s += d;
  }
  return { ev, len: s };
}

const SONG = expand(MELODY);
const NOTE_AT = new Map(SONG.ev.map((n) => [n.s, n]));

function mBox(o, when, midi, eighths) {
  const f = midiHz(midi);
  const dur = Math.max(0.5, eighths * EIGHTH * 0.95 + 0.28);
  const v = 0.03;
  tone(o.ac, o.music, when, f, v, dur, "sine", 0.005);
  tone(o.ac, o.music, when, f * 2.003, v * 0.2, dur * 0.5, "sine", 0.003);
  tone(o.ac, o.music, when, f * 3.01, v * 0.06, dur * 0.24, "triangle", 0.002);
}

function mPad(o, when, chord, eighths) {
  const dur = eighths * EIGHTH + 0.4;
  for (let i = 0; i < chord.length; i++) {
    const f = midiHz(chord[i]);
    tone(o.ac, o.music, when, f, 0.01, dur, "sine", 0.38);
    tone(o.ac, o.music, when, f * 1.004, 0.006, dur, "sine", 0.44);
  }
}

function scheduleStep(o, step, when) {
  if (step % 8 === 0) {
    const chord = CHORDS[Math.floor(step / 8) % CHORDS.length];
    mPad(o, when, chord, 8);
  }
  const note = NOTE_AT.get(step);
  if (note) mBox(o, when, note.m, note.d);
}

const SFX = {
  whoosh(o, w) {
    noise(o, w, 0.42, "bandpass", 380, 2400, 0.8, 0.07, 0.04);
    glide(o, w, 180, 720, 0.38, 0.03, "sine");
  },
  pop(o, w) {
    noise(o, w, 0.18, "bandpass", 1800, 420, 0.7, 0.11, 0.004);
    glide(o, w, 140, 48, 0.22, 0.12, "sine");
    bell(o, w, 880 + Math.random() * 220, 0.04, 0.45);
  },
  crackle(o, w) {
    noise(o, w, 0.05, "bandpass", 4200 + Math.random() * 2400, 2800, 1.4, 0.035, 0.002);
  },
  tick(o, w) {
    tone(o.ac, o.bus, w, 920, 0.035, 0.08, "triangle", 0.002);
    noise(o, w, 0.03, "bandpass", 2400, 1600, 2, 0.02, 0.002);
  },
  click(o, w) {
    noise(o, w, 0.018, "bandpass", 2800, 1800, 2.2, 0.028, 0.001);
    tone(o.ac, o.bus, w, 1400 + Math.random() * 200, 0.012, 0.03, "square", 0.001);
  },
  print(o, w) {
    noise(o, w, 0.07, "bandpass", 900, 1400, 1.1, 0.045, 0.004);
    tone(o.ac, o.bus, w, 180, 0.02, 0.06, "square", 0.002);
  },
  pluck(o, w) {
    const f = 392 * Math.pow(2, Math.floor(Math.random() * 5) / 12);
    tone(o.ac, o.bus, w, f, 0.05, 0.28, "triangle", 0.004);
    tone(o.ac, o.bus, w, f * 2, 0.016, 0.16, "sine", 0.003);
  },
  chime(o, w) {
    [60, 64, 67, 72, 76].forEach((m, i) => {
      bell(o, w + i * 0.09, midiHz(m + 12), 0.07, 1.6);
    });
  },
  lantern(o, w) {
    [67, 71, 74, 79].forEach((m, i) => {
      bell(o, w + i * 0.11, midiHz(m), 0.055, 1.4);
    });
  },
};

export function createAudio() {
  let live = null;
  let enabled = true;
  let muted = false;
  let musicWanted = false;
  let musicOn = false;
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
      } catch {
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
      musicStep = (musicStep + 1) % SONG.len;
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
    musicTimer = setInterval(pumpMusic, 30);
    fadeMusic(MUSIC_GAIN, 0.2);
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

  function setMuted(on) {
    muted = !!on;
    if (muted) haltMusic(true);
    else if (musicWanted) beginMusic();
    return muted;
  }

  function play(name) {
    if (muted) return;
    const o = ensure(true);
    if (!o || !SFX[name]) return;
    const fire = () => SFX[name](o, o.ac.currentTime + 0.015);
    if (o.ac.state === "suspended") o.ac.resume().then(fire).catch(() => {});
    else fire();
  }

  return {
    unlock() {
      ensure(true);
      startMusic();
    },
    play,
    startMusic,
    setMuted,
    toggleMute() { return setMuted(!muted); },
    get muted() { return muted; },
  };
}
