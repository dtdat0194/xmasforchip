import { CONFIG } from "./config.js";
import { createAudio } from "./audio.js";
import { createGrid, createLayout } from "./grid.js";
import { createShow, SCENE_IDS } from "./scenes.js";

const params = new URLSearchParams(location.search);
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");
const glyphCanvas = document.createElement("canvas");
const gctx = glyphCanvas.getContext("2d");
const layout = createLayout(canvas, glyphCanvas);
const grid = createGrid();
const audio = createAudio();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const show = createShow(audio, reduceMotion);

const muteBtn = document.getElementById("mute");
const hintEl = document.getElementById("hint");
const progEl = document.getElementById("progress");
const wishInput = document.getElementById("wish");
const wishBar = document.getElementById("wish-bar");
const wishSend = document.getElementById("wish-send");

let last = performance.now();
let unlocked = false;
let pointer = null;

grid.resize(layout.COLS, layout.ROWS);
show.rebuildSky(layout);

function unlock() {
  if (unlocked) return;
  unlocked = true;
  audio.unlock();
}

function syncChrome() {
  muteBtn.textContent = audio.muted ? "[ sound: off ]" : "[ sound: on ]";
  hintEl.textContent = show.hint();
  progEl.textContent = show.progress();
  const lanternIdle = show.state.id === "lantern" && show.state.wishPhase === "idle";
  wishBar.hidden = !lanternIdle;
  if (lanternIdle) {
    wishInput.placeholder = CONFIG.wish.prompt;
    wishSend.textContent = CONFIG.wish.send;
  } else if (document.activeElement === wishInput) {
    wishInput.blur();
  }
}

function go(id) {
  const next = SCENE_IDS.includes(id) ? id : "sky";
  show.enter(next, layout);
  if (next === "photos") show.preparePhoto(layout);
  if (next !== "lantern") {
    wishInput.value = "";
    show.state.wish = "";
  }
  syncChrome();
}

function nextScene() {
  const i = SCENE_IDS.indexOf(show.state.id);
  if (show.state.id === "finale") {
    replay();
    return;
  }
  if (!show.canAdvance(layout)) {
    show.fastForward(layout);
    syncChrome();
    return;
  }
  if (show.state.id === "sky" && show.sky.taps < CONFIG.sky.tapsToContinue && !params.has("scene")) {
    // Next still allowed, matching the brief: after 3 taps or Next.
  }
  if (i < SCENE_IDS.length - 1) go(SCENE_IDS[i + 1]);
}

function prevScene() {
  const i = SCENE_IDS.indexOf(show.state.id);
  if (i > 0) go(SCENE_IDS[i - 1]);
}

function replay() {
  show.sky.fireworks = [];
  show.sky.sparks = [];
  show.state.checked = CONFIG.bucket.items.map(() => false);
  go("sky");
}

function cellFromEvent(e) {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * layout.COLS;
  const y = ((e.clientY - r.top) / r.height) * layout.ROWS;
  return { x, y };
}

function onPointerDown(e) {
  if (e.target.closest && e.target.closest("button, input")) return;
  unlock();
  pointer = { ...cellFromEvent(e), t: performance.now(), x0: e.clientX, y0: e.clientY };
}

function onPointerUp(e) {
  if (!pointer) return;
  const dx = e.clientX - pointer.x0;
  const dy = e.clientY - pointer.y0;
  const dt = performance.now() - pointer.t;
  const cell = cellFromEvent(e);
  const start = pointer;
  pointer = null;
  if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) && show.state.id === "photos") {
    const dir = dx < 0 ? 1 : -1;
    const n = CONFIG.photos.length;
    show.state.photoIndex = (show.state.photoIndex + dir + n) % n;
    show.preparePhoto(layout);
    return;
  }
  if (Math.hypot(dx, dy) > 18 || dt > 700) return;

  if (show.state.id === "sky") {
    show.skyTap(start.x, start.y, layout);
    syncChrome();
    return;
  }
  if (show.state.id === "letter") {
    if (!show.state.letterDone) show.fastForward(layout);
    else nextScene();
    syncChrome();
    return;
  }
  if (show.state.id === "photos") {
    if (cell.x < layout.COLS * 0.22) {
      const n = CONFIG.photos.length;
      show.state.photoIndex = (show.state.photoIndex - 1 + n) % n;
      show.preparePhoto(layout);
    } else if (cell.x > layout.COLS * 0.78) {
      const n = CONFIG.photos.length;
      show.state.photoIndex = (show.state.photoIndex + 1) % n;
      show.preparePhoto(layout);
    } else if (show.canAdvance(layout)) {
      nextScene();
    } else {
      show.fastForward(layout);
    }
    syncChrome();
    return;
  }
  if (show.state.id === "bucket") {
    const i = show.bucketIndexAt(cell.y, layout);
    if (i >= 0) show.toggleBucket(i, layout);
    else nextScene();
    syncChrome();
    return;
  }
  if (show.state.id === "lantern") {
    if (show.state.wishPhase === "idle") {
      if (cell.y > layout.ROWS * 0.52) show.skipWish();
      else wishInput.focus();
    } else if (show.state.wishPhase === "done") nextScene();
    syncChrome();
    return;
  }
  if (show.state.id === "finale") {
    if (cell.y > layout.ROWS * 0.7) replay();
    return;
  }
  nextScene();
  syncChrome();
}

function wishField(target) {
  return target === wishInput || target === wishSend || (target && target.closest && target.closest("#wish-bar"));
}

function onKey(e) {
  if (wishField(e.target)) return;
  if (e.key === "m" || e.key === "M") {
    audio.toggleMute();
    syncChrome();
    return;
  }
  unlock();
  if (e.key === " " || e.key === "ArrowRight" || e.key === "Enter") {
    e.preventDefault();
    if (show.state.id === "sky" && show.sky.taps < 1) {
      show.skyTap(layout.COLS / 2, layout.ROWS * 0.3, layout);
    }
    nextScene();
    syncChrome();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    prevScene();
  } else if (show.state.id === "photos" && (e.key === "ArrowUp" || e.key === ",")) {
    show.state.photoIndex = (show.state.photoIndex - 1 + CONFIG.photos.length) % CONFIG.photos.length;
    show.preparePhoto(layout);
  }
}

function submitWish() {
  if (show.state.id !== "lantern" || show.state.wishPhase !== "idle") return;
  const text = wishInput.value;
  wishInput.value = "";
  show.startWish(text, layout);
  wishInput.blur();
  syncChrome();
}

muteBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  unlock();
  audio.toggleMute();
  syncChrome();
});

hintEl.addEventListener("click", (e) => {
  e.stopPropagation();
  unlock();
  if (show.state.id === "lantern" && show.state.wishPhase === "idle") show.skipWish();
  else nextScene();
  syncChrome();
});

wishInput.addEventListener("input", () => {
  show.state.wish = wishInput.value.slice(0, 42);
});
wishInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    submitWish();
  }
});
wishBar.addEventListener("submit", (e) => {
  e.preventDefault();
  unlock();
  submitWish();
});

window.addEventListener("pointerdown", onPointerDown);
window.addEventListener("pointerup", onPointerUp);
window.addEventListener("keydown", onKey);

window.addEventListener("resize", () => {
  grid.resize(layout.COLS, layout.ROWS);
  show.rebuildSky(layout);
  if (show.state.id === "midnight") show.enter("midnight", layout);
  if (show.state.id === "photos") show.preparePhoto(layout);
});

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (layout.COLS !== grid.cols || layout.ROWS !== grid.rows) {
    grid.resize(layout.COLS, layout.ROWS);
    show.rebuildSky(layout);
  }
  show.update(dt, layout);
  if (show.state.id === "countdown" && show.state.countdownDone) {
    go("midnight");
  }
  show.draw(grid, layout);
  grid.paint(ctx, gctx, glyphCanvas, layout, !reduceMotion);
  syncChrome();
  requestAnimationFrame(frame);
}

const startId = params.get("scene");
if (startId && SCENE_IDS.includes(startId)) go(startId);
else go("sky");

if (params.has("fast")) {
  show.fastForward(layout);
}

requestAnimationFrame(frame);

window.newyear = {
  CONFIG,
  SCENE_IDS,
  get scene() { return show.state.id; },
  get state() { return show.state; },
  go,
  next: nextScene,
  back: prevScene,
  replay,
  launchFirework(x, y) { show.launchFirework(x ?? layout.COLS / 2, y ?? layout.ROWS * 0.28, layout, true); },
  holdBurst(x, y) { show.holdBurst(x ?? layout.COLS / 2, y ?? layout.ROWS * 0.28, layout); },
  get fireworkCount() { return show.sky.fireworks.length; },
  get fireworks() {
    return show.sky.fireworks.map((fw) => ({ tx: fw.tx, ty: fw.ty, phase: fw.phase }));
  },
  clearFireworks() { show.clearFireworks(); },
  fastForward() { show.fastForward(layout); },
  setPhotoSrc(i, src) {
    if (CONFIG.photos[i]) CONFIG.photos[i].src = src;
    if (show.state.id === "photos") {
      show.state.photoIndex = i;
      return show.preparePhoto(layout);
    }
  },
  checkBucket(i) { show.toggleBucket(i, layout); },
  typeWish(text) {
    wishInput.value = text;
    show.state.wish = text;
  },
  submitWish,
  skipWish() { show.skipWish(); },
  layout,
  audio,
  grid,
};
