import { coverProject, toPreviewNorm, readHand } from "../js/hands.js";
import { createGestures } from "../js/gestures.js";

let passed = 0;
let failed = 0;

function assert(cond, msg) {
  if (cond) {
    passed++;
    console.log("ok  " + msg);
  } else {
    failed++;
    console.error("FAIL  " + msg);
  }
}

function almost(a, b, eps = 1e-6) {
  return Math.abs(a - b) <= eps;
}

function blank(x, y) {
  return Array.from({ length: 21 }, () => ({ x, y, z: 0 }));
}

function openHand(cx, cy, scale = 0.12, z5 = 0.02, z17 = -0.02) {
  const lm = blank(cx, cy);
  lm[0] = { x: cx, y: cy + scale, z: 0 };
  lm[1] = { x: cx - 0.22 * scale, y: cy + 0.32 * scale, z: 0 };
  lm[2] = { x: cx - 0.4 * scale, y: cy + 0.04 * scale, z: 0 };
  lm[3] = { x: cx - 0.52 * scale, y: cy - 0.22 * scale, z: 0 };
  lm[4] = { x: cx - 0.62 * scale, y: cy - 0.46 * scale, z: 0 };
  const xs = [0, -0.18, 0, 0.18, 0.34];
  for (let f = 1; f < 5; f++) {
    const i = 1 + f * 4;
    const bx = cx + xs[f] * scale;
    lm[i] = { x: bx, y: cy + 0.12 * scale, z: f === 1 ? z5 : f === 4 ? z17 : 0 };
    lm[i + 1] = { x: bx, y: cy - 0.28 * scale, z: 0 };
    lm[i + 2] = { x: bx, y: cy - 0.58 * scale, z: 0 };
    lm[i + 3] = { x: bx, y: cy - 0.9 * scale, z: 0 };
  }
  return lm;
}

function pinchHand(cx, cy, scale = 0.12, closed = true) {
  const lm = openHand(cx, cy, scale);
  if (closed) {
    lm[4] = { x: cx + 0.02 * scale, y: cy - 0.55 * scale, z: 0 };
    lm[12] = { x: cx + 0.04 * scale, y: cy - 0.52 * scale, z: 0 };
    lm[8] = { x: cx - 0.02 * scale, y: cy - 0.5 * scale, z: 0 };
    lm[16] = { x: cx + 0.08 * scale, y: cy - 0.5 * scale, z: 0 };
  } else {
    lm[12] = { x: cx, y: cy - 0.2 * scale, z: 0 };
    lm[4] = { x: cx - 0.62 * scale, y: cy - 0.46 * scale, z: 0 };
  }
  return lm;
}

function pack(lm, asp = 4 / 3) {
  return { lm, g: readHand(lm, asp) };
}

function twistPack(cx, cy, k) {
  const hand = pack(openHand(cx, cy, 0.12, 0.04 * (1 - 2 * k), -0.04 * (1 - 2 * k)));
  hand.lm[5].x = cx - 0.05 + 0.1 * k;
  hand.lm[17].x = cx + 0.05 - 0.1 * k;
  hand.g = readHand(hand.lm, 4 / 3);
  return hand;
}

function feed(gest, frames) {
  let hit = { stage: 0, snow: 0, spin: false };
  for (const fr of frames) {
    const ev = gest.detect(fr.hands, fr.t, fr.gate, fr.treeReady !== false);
    if (ev.stage) hit.stage = ev.stage;
    if (ev.snow) hit.snow = ev.snow;
    if (ev.spin) hit.spin = true;
  }
  return hit;
}

// --- cover crop projection ---
{
  const videoW = 1280;
  const videoH = 720;
  const boxW = 168;
  const boxH = 126;
  const scale = Math.max(boxW / videoW, boxH / videoH);
  assert(almost(scale, boxH / videoH), "cover scale uses the limiting preview dimension");
  const c = coverProject(0.5, 0.5, videoW, videoH, boxW, boxH, true);
  assert(almost(c.x, boxW / 2, 1e-6) && almost(c.y, boxH / 2, 1e-6), "center landmark stays centered after mirror+cover");
  const left = coverProject(0.1, 0.5, videoW, videoH, boxW, boxH, true);
  const right = coverProject(0.9, 0.5, videoW, videoH, boxW, boxH, true);
  assert(left.x > right.x, "selfie mirror swaps left/right in the preview box");
  const n = toPreviewNorm(0.5, 0.25, videoW, videoH, boxW, boxH);
  assert(n.x > 0.45 && n.x < 0.55, "preview-normalized x stays near center for mid landmark");
  const wide = coverProject(0, 0.5, 640, 480, 168, 126, false);
  assert(almost(wide.x, 0, 1e-6) && almost(wide.scale, 168 / 640), "same-aspect cover maps edges 1:1");
}

// readHand sanity
{
  const g = readHand(openHand(0.4, 0.5), 4 / 3);
  assert(g.open, "synthetic open hand is classified open");
  assert(g.upright, "synthetic open hand is upright");
}

// 1. show a hand -> ring appears
{
  const g = createGestures();
  g.reset(0);
  const a = pack(openHand(0.5, 0.48));
  let ev = { stage: 0 };
  for (let i = 0; i < 8; i++) ev = g.detect([a], 250 + i * 40, 0, false);
  assert(ev.stage === 1, "showing one hand reveals the magic ring");
}

{
  const g = createGestures();
  g.reset(0);
  const a = pack(openHand(0.32, 0.48));
  const b = pack(openHand(0.68, 0.48));
  let ev = { stage: 0 };
  for (let i = 0; i < 8; i++) ev = g.detect([a, b], 250 + i * 40, 0, false);
  assert(ev.stage === 1, "showing both hands from empty still only reveals the ring");
}

{
  const g = createGestures();
  g.reset(0);
  const a = pack(openHand(0.5, 0.48));
  let ev = { stage: 0 };
  ev = g.detect([a], 250, 0, false);
  ev = g.detect([a], 290, 0, false);
  ev = g.detect([], 330, 0, false);
  for (let i = 0; i < 3; i++) ev = g.detect([a], 370 + i * 40, 0, false);
  assert(ev.stage === 0, "a brief hand flash does not reveal the ring");
}

{
  const g = createGestures();
  g.reset(0);
  let ev = { stage: 0 };
  for (let i = 0; i < 8; i++) ev = g.detect([], 250 + i * 40, 0, false);
  assert(ev.stage === 0, "no hands keeps the empty sky");
}

// 2. open both hands
{
  const g = createGestures();
  g.reset(0);
  const a = pack(openHand(0.32, 0.48));
  const b = pack(openHand(0.68, 0.48));
  let ev = { stage: 0 };
  for (let i = 0; i < 8; i++) ev = g.detect([a, b], 250 + i * 40, 1, false);
  assert(ev.stage === 2, "open both hands grows the tree");
}

{
  const g = createGestures();
  g.reset(0);
  const a = pack(openHand(0.5, 0.48));
  let ev = { stage: 0 };
  for (let i = 0; i < 8; i++) ev = g.detect([a], 250 + i * 40, 1, false);
  assert(ev.stage === 0, "a single open hand does not grow the tree");
}

// 3. snap
{
  const g = createGestures();
  g.reset(0);
  let stage = 0;
  for (let i = 0; i < 4; i++) {
    const ev = g.detect([pack(pinchHand(0.5, 0.5, 0.12, true))], 300 + i * 33, 2, true);
    if (ev.stage) stage = ev.stage;
  }
  for (let i = 0; i < 4; i++) {
    const ev = g.detect([pack(pinchHand(0.5, 0.5, 0.12, false))], 450 + i * 33, 2, true);
    if (ev.stage) stage = ev.stage;
  }
  assert(stage === 3, "pinch then rapid separate triggers snap");
}

{
  const g = createGestures();
  g.reset(0);
  let ev = { stage: 0 };
  for (let i = 0; i < 16; i++) ev = g.detect([pack(openHand(0.5, 0.5))], 300 + i * 33, 2, true);
  assert(ev.stage === 0, "resting open hand does not false-trigger snap");
}

// 4. twist both hands like light bulbs
{
  const g = createGestures();
  g.reset(0);
  let stage = 0;
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    const ev = g.detect([twistPack(0.32, 0.48, k), twistPack(0.68, 0.48, k)], 300 + i * 40, 3, true);
    if (ev.stage === 4) stage = 4;
  }
  assert(stage === 4, "twisting both raised hands turns the lights on");
}

{
  const g = createGestures();
  g.reset(0);
  let stage = 0;
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    const ev = g.detect([twistPack(0.5, 0.48, k)], 300 + i * 40, 3, true);
    if (ev.stage === 4) stage = 4;
  }
  assert(stage === 0, "twisting a single hand does not turn the lights on");
}

{
  const g = createGestures();
  g.reset(0);
  let stage = 0;
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    const still = pack(openHand(0.68, 0.48));
    const ev = g.detect([twistPack(0.32, 0.48, k), still], 300 + i * 40, 3, true);
    if (ev.stage === 4) stage = 4;
  }
  assert(stage === 0, "twisting one hand while the other stays still does not turn the lights on");
}

{
  const g = createGestures();
  g.reset(0);
  let spun = false;
  let stage = 0;
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    const ev = g.detect([twistPack(0.32, 0.48, k), twistPack(0.68, 0.48, k)], 300 + i * 40, 4, true);
    if (ev.spin) spun = true;
    if (ev.stage) stage = ev.stage;
  }
  assert(!spun, "after lights on, twisting both hands does not emit an anytime spin event");
  assert(stage === 0, "after lights on, twisting both hands does not advance a stage");
}

{
  const g = createGestures();
  g.reset(0);
  let spun = false;
  for (let i = 0; i < 10; i++) {
    const k = i / 9;
    const ev = g.detect([twistPack(0.5, 0.48, k)], 300 + i * 40, 4, true);
    if (ev.spin) spun = true;
  }
  assert(!spun, "after lights on, twisting a single hand does not emit an anytime spin event");
}

{
  const g = createGestures();
  g.reset(0);
  let spun = false;
  for (const gate of [5, 6]) {
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      const ev = g.detect([twistPack(0.32, 0.48, k), twistPack(0.68, 0.48, k)], 300 + gate * 500 + i * 40, gate, true);
      if (ev.spin) spun = true;
    }
  }
  assert(!spun, "later stages do not emit an anytime spin event from twisting both hands");
}

// 5. clap 3 times
{
  const g = createGestures();
  g.reset(0);
  let stage = 0;
  let t = 300;
  for (let c = 0; c < 3; c++) {
    for (let i = 0; i < 3; i++) {
      const ev = g.detect([pack(openHand(0.46, 0.5)), pack(openHand(0.54, 0.5))], t, 4, true);
      if (ev.stage) stage = ev.stage;
      t += 40;
    }
    for (let i = 0; i < 4; i++) {
      const ev = g.detect([pack(openHand(0.28, 0.5)), pack(openHand(0.72, 0.5))], t, 4, true);
      if (ev.stage) stage = ev.stage;
      t += 40;
    }
  }
  assert(stage === 5, "three distinct claps pop the gifts");
}

{
  const g = createGestures();
  g.reset(0);
  let ev = { stage: 0 };
  let t = 300;
  ev = g.detect([pack(openHand(0.46, 0.5)), pack(openHand(0.54, 0.5))], t, 4, true);
  t += 80;
  ev = g.detect([pack(openHand(0.28, 0.5)), pack(openHand(0.72, 0.5))], t, 4, true);
  assert(ev.stage === 0, "a single clap does not pop gifts");
}

// 6. heart
{
  const g = createGestures();
  g.reset(0);
  const left = openHand(0.42, 0.5);
  const right = openHand(0.58, 0.5);
  left[4] = { x: 0.49, y: 0.58, z: 0 };
  right[4] = { x: 0.51, y: 0.58, z: 0 };
  left[8] = { x: 0.49, y: 0.38, z: 0 };
  right[8] = { x: 0.51, y: 0.38, z: 0 };
  let ev = { stage: 0 };
  for (let i = 0; i < 6; i++) ev = g.detect([pack(left), pack(right)], 300 + i * 40, 5, true);
  assert(ev.stage === 6, "two-hand heart starts the reindeer");
}

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
