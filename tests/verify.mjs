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

  const fav = await page.evaluate(() => document.querySelector('link[rel="icon"]')?.getAttribute("href") || "");
  if (!fav.startsWith("data:image/svg+xml")) failures.push(name + " missing inline favicon");

  await page.click("#guide-btn");
  await wait(200);
  const guideText = await page.locator("#guide").innerText();
  for (const needle of [
    "open both hands",
    "one hand open, one hand spin",
    "snap your fingers",
    "twist your hand like a light bulb",
    "clap your hands 3 times",
    "make a heart",
    "reach in from the top and rub your fingers",
    "merry xmas chip",
  ]) {
    if (!guideText.toLowerCase().includes(needle)) failures.push(name + " how-to missing: " + needle);
  }
  await page.screenshot({ path: `${OUT}/howto_${name}.png` });
  await page.screenshot({ path: `screenshots/howto_${name}.png` });

  const holdT = [0, 1.5, 6.15, 6.17, 8.95, 10.5, 12.4];
  for (let s = 1; s <= 6; s++) {
    await page.evaluate((n) => window.xmas.triggerStage(n), s);
    await page.waitForFunction((t) => window.xmas.state.T >= t - 0.02, holdT[s], { timeout: 12000 });
    const gate = await page.evaluate(() => window.xmas.state.gate);
    if (gate !== s) failures.push(`${name} stage ${s} gate=${gate}`);
  }

  await page.evaluate(() => window.xmas.triggerSnow());
  await wait(250);
  const snowAt = await page.evaluate(() => window.xmas.state.snowAt);
  if (!(snowAt > 0)) failures.push(name + " snow did not trigger");

  await page.evaluate(() => window.xmas.triggerSpin());
  await wait(200);
  const spinAt = await page.evaluate(() => window.xmas.state.spinAt);
  if (!(spinAt > 0)) failures.push(name + " spin did not trigger");

  await page.evaluate(() => window.xmas.ui.setOpen(false));
  await wait(200);
  await page.screenshot({ path: `${OUT}/scene_${name}.png` });
  await page.screenshot({ path: `screenshots/scene_${name}.png` });

  await page.keyboard.press("m");
  await page.waitForFunction(() => {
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
      if ((ch !== "@" && ch !== "#") || !color.includes("46,95%")) continue;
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
    return n >= 90 && maxX - minX >= 60 && Math.abs(mid - cx) <= 10 && maxY - minY >= 4 && maxY - minY <= 8;
  }, null, { timeout: 7000 }).catch(() => failures.push(name + " comet block letters not found on grid"));
  await wait(40);
  const cometAt = await page.evaluate(() => window.xmas.state.cometAt);
  if (!(cometAt > 0)) failures.push(name + " M comet did not trigger");
  const cues = await page.evaluate(() => window.xmas.audio.cues.map((c) => c.name));
  if (!cues.includes("comet")) failures.push(name + " comet audio cue missing: " + cues.join(","));

  await page.screenshot({ path: `${OUT}/comet_${name}.png` });
  await page.screenshot({ path: `screenshots/comet_${name}.png` });

  // auto comet after stage 6 hold
  await page.evaluate(() => {
    window.xmas.reset();
    window.xmas.setAuto(true);
  });
  await page.waitForFunction(() => window.xmas.state.T >= 12.3, null, { timeout: 20000 });
  await wait(400);
  const autoComet = await page.evaluate(() => window.xmas.state.cometAuto && window.xmas.state.cometAt > 0);
  if (!autoComet) failures.push(name + " comet did not auto-play after stage 6");
  await wait(900);
  await page.screenshot({ path: `${OUT}/auto_comet_${name}.png` });
  await page.screenshot({ path: `screenshots/auto_comet_${name}.png` });

  const asciiOk = await page.evaluate(() => {
    const chars = window.xmas.grid.chars;
    return chars.some((ch) => ch === "@" || ch === "#" || ch === "*");
  });
  if (!asciiOk) failures.push(name + " scene grid empty");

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
