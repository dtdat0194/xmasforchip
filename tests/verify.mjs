import { chromium } from "playwright";
import { mkdirSync } from "fs";
import { spawn } from "child_process";

const PORT = 8080;
const BASE = `http://127.0.0.1:${PORT}`;
const OUT = "/opt/cursor/artifacts";
mkdirSync(OUT, { recursive: true });
mkdirSync("screenshots", { recursive: true });

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE + "/index.html");
      if (res.ok) return;
    } catch {}
    await wait(150);
  }
  throw new Error("server did not start");
}

const server = spawn("python3", ["-m", "http.server", String(PORT)], { stdio: "ignore" });
await waitForServer();

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  args: ["--no-sandbox", "--disable-gpu"],
});

const failures = [];

async function runViewport(name, width, height) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  const failed = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  page.on("pageerror", (err) => pageErrors.push(String(err)));
  page.on("requestfailed", (req) => failed.push(req.url() + " " + req.failure()?.errorText));
  page.on("response", (res) => {
    if (res.status() >= 400) failed.push(res.status() + " " + res.url());
  });

  await page.goto(BASE + "/?nocam", { waitUntil: "networkidle" });
  await page.waitForFunction(() => window.xmas && window.xmas.state);
  await wait(400);

  const bootMusic = await page.evaluate(() => ({
    gate: window.xmas.state.gate,
    musicPlaying: window.xmas.audio.musicPlaying,
    musicWanted: window.xmas.audio.musicWanted,
  }));
  if (bootMusic.gate !== 0) failures.push(name + " boot gate=" + bootMusic.gate);
  if (bootMusic.musicPlaying) failures.push(name + " musicPlaying at gate 0 startup");
  if (bootMusic.musicWanted) failures.push(name + " musicWanted at gate 0 startup");

  const fav = await page.evaluate(() => document.querySelector('link[rel="icon"]')?.getAttribute("href") || "");
  if (!fav.startsWith("data:image/svg+xml")) failures.push(name + " missing inline favicon");

  await page.click("#guide-btn");
  await wait(200);
  const guideText = await page.locator("#guide").innerText();
  for (const needle of [
    "ring appears",
    "show your hand",
    "tree grows & spins",
    "open both hands",
    "snap your fingers",
    "twist both hands like light bulbs",
    "clap your hands 3 times",
    "make a heart",
    "reach in from the top and rub your fingers",
    "merry xmas chip",
  ]) {
    if (!guideText.toLowerCase().includes(needle)) failures.push(name + " how-to missing: " + needle);
  }
  if (guideText.toLowerCase().includes("one hand open, one hand spin")) {
    failures.push(name + " how-to still lists the old one-hand tree spin");
  }
  if (guideText.toLowerCase().includes("twist your hand like a light bulb")) {
    failures.push(name + " how-to still lists a one-hand light-bulb twist");
  }
  if (guideText.toLowerCase().includes("tree spins")) {
    failures.push(name + " how-to still lists anytime tree spins");
  }
  const anytimeNames = await page.locator("#guide .k").nth(1).evaluate((el) => {
    const names = [];
    let node = el.nextElementSibling;
    while (node && node.tagName !== "P") {
      for (const li of node.querySelectorAll(".name")) names.push(li.textContent.trim().toLowerCase());
      node = node.nextElementSibling;
    }
    return names;
  });
  if (anytimeNames.includes("tree spins")) {
    failures.push(name + " anytime list still includes tree spins");
  }
  if (!anytimeNames.includes("let it snow") || !anytimeNames.includes("merry xmas chip")) {
    failures.push(name + " anytime list missing snow or merry xmas chip: " + anytimeNames.join(","));
  }
  await page.screenshot({ path: `${OUT}/howto_${name}.png` });
  await page.screenshot({ path: `screenshots/howto_${name}.png` });
  await page.evaluate(() => window.xmas.ui.setOpen(false));

  await wait(900);
  const idle = await page.evaluate(() => {
    const { chars, cols } = window.xmas.grid;
    let stars = 0;
    let other = 0;
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k];
      if (!ch) continue;
      if (ch === "+") stars++;
      else other++;
    }
    return {
      T: window.xmas.state.T,
      gate: window.xmas.state.gate,
      stars,
      other,
    };
  });
  if (idle.gate !== 0) failures.push(name + " idle gate=" + idle.gate);
  if (idle.T !== 0) failures.push(name + " idle T=" + idle.T);
  if (idle.stars < 20) failures.push(name + " starry sky missing on startup: " + idle.stars);
  if (idle.other > 0) failures.push(name + " ring/tree visible on startup: " + idle.other);
  const idleMusic = await page.evaluate(() => window.xmas.audio.musicPlaying);
  if (idleMusic) failures.push(name + " musicPlaying while idle at gate 0");
  await page.screenshot({ path: `${OUT}/startup_${name}.png` });
  await page.screenshot({ path: `screenshots/startup_${name}.png` });

  await page.mouse.click(Math.floor(width / 2), Math.floor(height / 2));
  await page.keyboard.press("1");
  await page.waitForFunction(() => window.xmas.state.T >= 1.42, null, { timeout: 5000 });
  await wait(200);
  const ring = await page.evaluate(() => {
    const { chars, cols } = window.xmas.grid;
    const { floorRow } = window.xmas.layout;
    let circle = 0;
    let above = 0;
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k];
      if (!ch) continue;
      const y = (k / cols) | 0;
      if (y >= floorRow - 18 && y <= floorRow + 18 && ch !== "+") circle++;
      if (y < floorRow - 32 && ch !== "+" && ch !== ":" && ch !== ".") above++;
    }
    return {
      T: window.xmas.state.T,
      gate: window.xmas.state.gate,
      circle,
      above,
    };
  });
  if (ring.gate !== 1) failures.push(name + " ring gate=" + ring.gate);
  if (!(ring.T >= 1.4 && ring.T < 1.5)) failures.push(name + " ring T=" + ring.T);
  if (ring.circle < 80) failures.push(name + " magic circle missing after ring stage: " + ring.circle);
  if (ring.above > 0) failures.push(name + " tree/trunk visible on ring-only stage: " + ring.above);
  const ringMusic = await page.evaluate(() => ({
    gate: window.xmas.state.gate,
    musicPlaying: window.xmas.audio.musicPlaying,
    musicWanted: window.xmas.audio.musicWanted,
    ctx: window.xmas.audio.live && window.xmas.audio.live.ac.state,
  }));
  if (ringMusic.gate !== 1) failures.push(name + " ring music gate=" + ringMusic.gate);
  if (ringMusic.ctx !== "running") failures.push(name + " AudioContext not running at gate 1: " + ringMusic.ctx);
  if (!ringMusic.musicPlaying) failures.push(name + " musicPlaying false at gate 1");
  if (!ringMusic.musicWanted) failures.push(name + " musicWanted false at gate 1");
  await page.screenshot({ path: `${OUT}/ring_${name}.png` });
  await page.screenshot({ path: `screenshots/ring_${name}.png` });

  const holdT = [0, 1.44, 6.3, 7.3, 10.4, 11.95, 13.6];
  for (let s = 2; s <= 6; s++) {
    await page.evaluate((n) => window.xmas.triggerStage(n), s);
    await page.waitForFunction((t) => window.xmas.state.T >= t - 0.02, holdT[s], { timeout: 12000 });
    const gate = await page.evaluate(() => window.xmas.state.gate);
    if (gate !== s) failures.push(`${name} stage ${s} gate=${gate}`);
    const stageMusic = await page.evaluate(() => window.xmas.audio.musicPlaying);
    if (!stageMusic) failures.push(`${name} musicPlaying false at stage ${s}`);
    if (s === 2) {
      const grown = await page.evaluate(() => {
        const { chars, cols } = window.xmas.grid;
        const { yB, yT } = window.xmas.layout;
        let foliage = 0;
        for (let k = 0; k < chars.length; k++) {
          const ch = chars[k];
          if (!ch || ch === "+") continue;
          const y = (k / cols) | 0;
          if (y >= yT - 4 && y <= yB + 2) foliage++;
        }
        return { foliage, rot: window.xmas.state.rot, T: window.xmas.state.T };
      });
      if (grown.foliage < 200) failures.push(name + " tree did not grow on stage 2: " + grown.foliage);
      await wait(350);
      const rot1 = await page.evaluate(() => window.xmas.state.rot);
      if (Math.abs(rot1 - grown.rot) < 0.08) failures.push(name + " tree did not spin on stage 2");
      const spinAtGrow = await page.evaluate(() => window.xmas.state.spinAt);
      if (!(spinAtGrow > 0)) failures.push(name + " grow-tree spin kick did not trigger");
      await page.screenshot({ path: `${OUT}/stage2_${name}.png` });
      await page.screenshot({ path: `screenshots/stage2_${name}.png` });
    }
  }

  await page.evaluate(() => window.xmas.triggerSnow());
  await wait(250);
  const snowAt = await page.evaluate(() => window.xmas.state.snowAt);
  if (!(snowAt > 0)) failures.push(name + " snow did not trigger");

  const spinAtBeforeT = await page.evaluate(() => window.xmas.state.spinAt);
  await page.keyboard.press("t");
  await wait(200);
  const spinAtAfterT = await page.evaluate(() => window.xmas.state.spinAt);
  if (spinAtAfterT !== spinAtBeforeT) failures.push(name + " T key still triggers an anytime spin");

  await page.waitForFunction(() => !window.xmas.state.merry, null, { timeout: 12000 }).catch(() => {});
  await wait(200);
  await page.screenshot({ path: `${OUT}/scene_${name}.png` });
  await page.screenshot({ path: `screenshots/scene_${name}.png` });

  await page.evaluate(() => {
    window.xmas.state.cometAt = -1e9;
  });
  await page.keyboard.press("m");
  await page.waitForFunction(() => {
    const merry = window.xmas.state.merry;
    if (!merry || merry.front < 0.55) return false;
    const chars = window.xmas.grid.chars;
    const colors = window.xmas.grid.colors;
    const cols = window.xmas.grid.cols;
    let n = 0;
    let minX = 1e9;
    let maxX = -1e9;
    let minY = 1e9;
    let maxY = -1e9;
    for (let k = 0; k < chars.length; k++) {
      const ch = chars[k];
      const color = colors[k] || "";
      if ((ch !== "@" && ch !== "#") || !color.includes("48,100%")) continue;
      n++;
      const x = k % cols;
      const y = (k / cols) | 0;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    const cx = window.xmas.layout.cx;
    const mid = (minX + maxX) / 2;
    return n >= 220 && maxX - minX >= 70 && Math.abs(mid - cx) <= 14 && maxY - minY >= 18 && maxY - minY <= 22;
  }, null, { timeout: 10000 }).catch(() => failures.push(name + " comet block letters not found on grid"));
  await wait(40);
  const cometAt = await page.evaluate(() => window.xmas.state.cometAt);
  if (!(cometAt > 0)) failures.push(name + " M comet did not trigger");
  const cometMusic = await page.evaluate(() => window.xmas.audio.musicPlaying);
  if (!cometMusic) failures.push(name + " musicPlaying false during M comet");
  const cues = await page.evaluate(() => window.xmas.audio.cues.map((c) => c.name));
  if (!cues.includes("comet")) failures.push(name + " comet audio cue missing: " + cues.join(","));

  const marginNoise = await page.evaluate(() => {
    const merry = window.xmas.state.merry;
    if (!merry || !merry.banner) return 9999;
    const { chars, colors, cols, rows } = window.xmas.grid;
    const { left, top, width, height, occ } = merry.banner;
    let noise = 0;
    for (let y = top - 2; y <= top + height - 1 + 2; y++) {
      for (let x = left - 2; x <= left + width - 1 + 2; x++) {
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        const k = y * cols + x;
        const letter = occ.has(x + "," + y);
        if (letter) {
          if ((chars[k] !== "@" && chars[k] !== "#") || !(colors[k] || "").includes("48,100%")) noise++;
        } else if (chars[k]) noise++;
      }
    }
    return noise;
  });
  if (marginNoise > 0) failures.push(name + " comet banner margin is not clean: " + marginNoise);
  await page.screenshot({ path: `${OUT}/comet_${name}.png` });
  await page.screenshot({ path: `screenshots/comet_${name}.png` });

  await page.keyboard.press("r");
  await wait(250);
  const resetMusic = await page.evaluate(() => ({
    gate: window.xmas.state.gate,
    musicPlaying: window.xmas.audio.musicPlaying,
    musicWanted: window.xmas.audio.musicWanted,
  }));
  if (resetMusic.gate !== 0) failures.push(name + " reset gate=" + resetMusic.gate);
  if (resetMusic.musicPlaying) failures.push(name + " musicPlaying still true after R reset");
  if (resetMusic.musicWanted) failures.push(name + " musicWanted still true after R reset");

  // auto comet after reindeer hold
  await page.evaluate(() => {
    window.xmas.reset();
    window.xmas.setAuto(true);
  });
  await page.waitForFunction(() => window.xmas.state.T >= 13.6, null, { timeout: 20000 });
  await wait(400);
  const autoComet = await page.evaluate(() => window.xmas.state.cometAuto && window.xmas.state.cometAt > 0);
  if (!autoComet) failures.push(name + " comet did not auto-play after the reindeer");
  await page.waitForFunction(() => {
    const chars = window.xmas.grid.chars;
    const colors = window.xmas.grid.colors;
    let n = 0;
    for (let k = 0; k < chars.length; k++) {
      if ((chars[k] === "@" || chars[k] === "#") && (colors[k] || "").includes("48,100%")) n++;
    }
    return n >= 220;
  }, null, { timeout: 10000 }).catch(() => failures.push(name + " auto comet banner not found"));
  await wait(200);
  await page.screenshot({ path: `${OUT}/auto_comet_${name}.png` });
  await page.screenshot({ path: `screenshots/auto_comet_${name}.png` });

  const ascii = await page.evaluate(() => {
    const chars = window.xmas.grid.chars;
    let filled = 0;
    let bad = 0;
    for (const ch of chars) {
      if (!ch) continue;
      filled++;
      if (ch.length !== 1 || ch.charCodeAt(0) > 127) bad++;
    }
    return { filled, bad, hasGlyph: chars.some((ch) => ch === "@" || ch === "#" || ch === "*") };
  });
  if (!ascii.hasGlyph) failures.push(name + " scene grid empty");
  if (ascii.bad) failures.push(name + " scene canvas is not ASCII-only: " + ascii.bad);

  if (consoleErrors.length) failures.push(name + " console errors: " + consoleErrors.join(" | "));
  if (pageErrors.length) failures.push(name + " page errors: " + pageErrors.join(" | "));
  const realFails = failed.filter((u) => !u.includes("mediapipe") && !u.includes("jsdelivr") && !u.includes("googleapis"));
  if (realFails.length) failures.push(name + " request failures: " + realFails.join(" | "));

  console.log(name, {
    consoleErrors,
    pageErrors,
    failed: realFails,
    cues,
    gate: await page.evaluate(() => window.xmas.state.gate),
  });
  await context.close();
}

try {
  await runViewport("portrait", 1080, 1920);
  await runViewport("desktop", 1440, 900);
} finally {
  await browser.close();
  server.kill("SIGTERM");
}

if (failures.length) {
  console.error("VERIFICATION FAILURES:");
  for (const f of failures) console.error(" - " + f);
  process.exit(1);
}
console.log("verification passed");
