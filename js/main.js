import { createLayout } from "./layout.js";
import { createGrid } from "./grid.js";
import { buildWorld } from "./models.js";
import { drawScene, HOLDS, STAGES, TL, spinKickAmount, growthF } from "./scene.js";
import { createAudio } from "./audio.js";
import { createHands } from "./hands.js";
import { createGestures } from "./gestures.js";
import { createUI } from "./ui.js";

const params = new URLSearchParams(location.search);
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const offscreen = document.createElement("canvas");
const octx = offscreen.getContext("2d");
const layout = createLayout(canvas, offscreen);
const grid = createGrid();
const world = buildWorld(11);
const audio = createAudio();
const gestures = createGestures();
const hands = createHands({
  video: document.getElementById("cam"),
  overlay: document.getElementById("cam-overlay"),
  statusEl: document.getElementById("cam-status"),
  wrap: document.getElementById("cam-wrap"),
});

const state = {
  mode: params.has("auto") ? "auto" : "gesture",
  gate: 0,
  T: 0,
  clock: 0,
  rot: 0,
  now: performance.now(),
  lastNow: performance.now(),
  t0: performance.now(),
  stageT0: performance.now(),
  stageBase: 0,
  paused: false,
  pauseAt: 0,
  snowAt: -1e9,
  snowLevel: 0,
  snowAmt: 0,
  snowX: 0.5,
  snowLast: 0,
  spinBase: 0,
  spinAt: -1e9,
  cometAt: -1e9,
  cometAuto: false,
  cometNext: 0,
  want: [-1e9, -1e9, -1e9, -1e9, -1e9, -1e9, -1e9],
};

function unlock() {
  audio.unlock();
}

function reset() {
  const now = performance.now();
  state.T = 0;
  state.t0 = now;
  state.stageT0 = now;
  state.stageBase = 0;
  state.gate = 0;
  state.paused = false;
  state.want.fill(-1e9);
  state.spinBase = 0;
  state.spinAt = -1e9;
  state.cometAt = -1e9;
  state.cometAuto = false;
  state.cometNext = 0;
  state.snowAmt = 0;
  state.snowAt = -1e9;
  for (const bb of world.baubles) bb.tA = undefined;
  for (const sn of world.snow) {
    sn.on = false;
    sn.a = 0;
    sn.dying = false;
  }
  gestures.reset(now);
  audio.syncMusic(false);
}

function triggerStage(n) {
  if (n < 1 || n > STAGES) return;
  if (state.mode !== "gesture") {
    state.mode = "gesture";
  }
  if (n > state.gate + 1) {
    state.gate = n - 1;
    state.T = HOLDS[state.gate];
  }
  if (n === state.gate + 1) {
    state.gate = n;
    state.stageBase = state.T;
    state.stageT0 = performance.now();
    gestures.afterStage(performance.now());
    if (state.gate >= 1) audio.syncMusic(true);
    if (n === 2) triggerSpin();
  }
}

function triggerSnow() {
  state.snowAt = performance.now();
  state.snowLevel = 1;
  state.snowX = 0.5;
}

function triggerSpin() {
  if (state.mode !== "auto" && state.gate < 2) return;
  const now = performance.now();
  state.spinBase += spinKickAmount((now - state.spinAt) / 1000);
  state.spinAt = now;
}

function triggerComet() {
  const now = performance.now();
  if (now - state.cometAt < 900) return;
  state.cometAt = now;
  state.cometNext = now + 11000;
  audio.play("comet");
}

function setAuto(on) {
  state.mode = on ? "auto" : "gesture";
  reset();
  if (on) {
    state.gate = STAGES;
    audio.syncMusic(true);
  }
}

async function toggleCamera() {
  unlock();
  if (hands.running) hands.stop();
  else await hands.start();
}

const ui = createUI({
  onStage: triggerStage,
  onSnow: triggerSnow,
  onComet: triggerComet,
  onAuto: () => setAuto(state.mode !== "auto"),
  onCamera: toggleCamera,
  onReset: reset,
  onMute: () => audio.toggleMute(),
  unlock,
});

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, Math.max(0, (now - state.lastNow) / 1000));
  state.lastNow = now;
  state.now = now;
  state.clock = now / 1000;
  if (!state.paused) {
    if (state.mode === "auto") {
      state.T = (now - state.t0) / 1000;
    } else if (state.gate === 0) {
      state.T = 0;
    } else {
      const cap = HOLDS[state.gate];
      state.T = Math.min(cap, state.stageBase + (now - state.stageT0) / 1000);
    }
  } else {
    state.stageT0 = now - (state.T - state.stageBase) * 1000;
    if (state.mode === "auto") state.t0 = now - state.T * 1000;
  }
  const spin = spinKickAmount((now - state.spinAt) / 1000);
  state.rot = state.clock * 0.5 + state.spinBase + spin;

  hands.pump(now);
  if (hands.running) {
    const ev = gestures.detect(hands.hands, now, state.gate, growthF(state.T) >= 0.93);
    if (ev.stage) triggerStage(ev.stage);
    if (ev.snow) {
      state.snowAt = now;
      state.snowLevel = ev.snow;
      state.snowX = ev.snowX;
    }
  }

  const deerDone = state.T >= TL.deer[1] + 0.2 && (state.gate >= STAGES || state.mode === "auto");
  if (deerDone && !state.cometAuto) {
    state.cometAuto = true;
    triggerComet();
  } else if (deerDone && state.now >= state.cometNext && state.now - state.cometAt > 7800) {
    triggerComet();
  }

  audio.syncMusic(state.gate >= 1 || state.mode === "auto");
  audio.tick(state.T, state.paused, state.spinAt, state.snowAmt, state.snowAt);

  grid.resize(layout.COLS, layout.ROWS);
  grid.clear();
  drawScene(grid, layout, world, state);
  grid.paint(ctx, octx, offscreen, layout, true);
}

window.addEventListener("pointerdown", unlock);
window.addEventListener("keydown", (e) => {
  unlock();
  if (e.key >= "1" && e.key <= String(STAGES)) triggerStage(+e.key);
  if (e.key === " " || e.code === "Space") {
    e.preventDefault();
    if (state.mode === "gesture") triggerStage(Math.min(STAGES, state.gate + 1));
    else if (state.paused) {
      state.t0 += performance.now() - state.pauseAt;
      state.paused = false;
    } else {
      state.pauseAt = performance.now();
      state.paused = true;
    }
  }
  if (e.key === "s" || e.key === "S") triggerSnow();
  if (e.key === "m" || e.key === "M") triggerComet();
  if (e.key === "a" || e.key === "A") setAuto(state.mode !== "auto");
  if (e.key === "r" || e.key === "R" || e.key === "0") reset();
  if (e.key === "c" || e.key === "C") toggleCamera();
  if (e.key === "h" || e.key === "H") ui.setOpen(!ui.isOpen());
});

window.xmas = {
  state,
  triggerStage,
  triggerSnow,
  triggerSpin,
  triggerComet,
  setAuto,
  reset,
  audio,
  layout,
  grid,
  world,
  hands,
  ui,
};

reset();
if (params.has("auto")) setAuto(true);
if (params.has("t")) {
  const jump = +params.get("t");
  if (jump > 0) {
    state.mode = "auto";
    state.gate = STAGES;
    state.T = jump;
    state.t0 = performance.now() - jump * 1000;
    audio.syncMusic(true);
  }
}
requestAnimationFrame(frame);

if (!params.has("nocam")) {
  hands.start().catch(() => {});
} else {
  document.getElementById("cam-wrap").hidden = false;
  document.getElementById("cam-status").textContent = "camera off";
}
