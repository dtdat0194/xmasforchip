import { CONFIG } from "./config.js";
import { PAL, hash, clamp, rgba } from "./grid.js";
import { measure, inkCells, inkCellsSpaced, fitScale, GLYPH_H, measureSpaced, measureTall, stampSpacedCentered } from "./font.js";
import { imageToAscii, placeholderArt, loadImage } from "./ascii.js";

export const SCENE_IDS = [
  "sky",
  "countdown",
  "midnight",
  "letter",
  "receipt",
  "photos",
  "bucket",
  "lantern",
  "finale",
];

const STAR_GLYPHS = [".", "+", "*", "'", "."];
const FW_GLYPHS = ["*", "+", ".", "o", "x", "'"];
const FW_COLORS = [PAL.gold, PAL.rose, PAL.ice, PAL.warm, PAL.peach, PAL.mint];
const DECODE = "01#@$%&*+=?/";

function wrapText(str, width) {
  const words = String(str).split(/\s+/);
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? cur + " " + w : w;
    if (next.length <= width) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

  function padReceipt(label, value, width) {
    const left = String(label);
    let right = String(value);
    const room = Math.max(4, width - left.length - 4);
    if (right.length > room) right = right.slice(0, room - 1) + ".";
    const dots = Math.max(2, width - left.length - right.length - 2);
    return (left + " " + ".".repeat(dots) + " " + right).slice(0, width);
  }

export function createShow(audio, reduceMotion) {
  const sky = {
    stars: [],
    clouds: [],
    fireworks: [],
    sparks: [],
    taps: 0,
    citySeed: 1,
  };

  const state = {
    id: "sky",
    t: 0,
    clock: 0,
    reduceMotion,
    photoIndex: 0,
    photoReveal: 0,
    photoCells: [],
    photoReady: false,
    photoCaptionN: 0,
    checked: CONFIG.bucket.items.map(() => false),
    sparksUi: [],
    letterN: 0,
    letterDone: false,
    envelope: 0,
    receiptN: 0,
    receiptDone: false,
    countN: 10,
    countAge: 0,
    countdownDone: false,
    yearFall: [],
    yearLanded: 0,
    greetN: 0,
    midnightShow: false,
    wish: "",
    wishPhase: "idle",
    wishBits: [],
    lantern: null,
    finaleN: 0,
    finaleShow: false,
    fwTimer: 0,
    crackleAt: 0,
  };

  function starCount(layout) {
    const base = Math.floor((layout.COLS * layout.ROWS) / (reduceMotion ? 28 : 16));
    return clamp(base, 28, reduceMotion ? 70 : 140);
  }

  function rebuildSky(layout) {
    sky.stars = [];
    const n = starCount(layout);
    for (let i = 0; i < n; i++) {
      sky.stars.push({
        x: hash(i, 2, 9) * layout.COLS,
        y: (layout.safeTop || 3) + hash(i, 5, 3) * layout.ROWS * 0.62,
        g: STAR_GLYPHS[i % STAR_GLYPHS.length],
        p: hash(i, 8, 1) * 6,
        s: 0.4 + hash(i, 4, 7) * 0.8,
      });
    }
    sky.clouds = [];
    const cn = reduceMotion ? 2 : 4;
    for (let i = 0; i < cn; i++) {
      sky.clouds.push({
        x: hash(i, 11, 2) * layout.COLS,
        y: (layout.safeTop || 3) + 1 + hash(i, 13, 4) * layout.ROWS * 0.18,
        w: 8 + Math.floor(hash(i, 15, 6) * 8),
        v: 0.18 + hash(i, 17, 8) * 0.22,
      });
    }
    sky.citySeed = layout.COLS * 13 + layout.ROWS;
  }

  function holdBurst(gx, gy, layout) {
    if (!launchFirework(gx, gy, layout, true, false)) return;
    const fw = sky.fireworks[sky.fireworks.length - 1];
    fw.x = fw.tx;
    fw.y = fw.ty;
    burst(fw, layout);
    for (const p of fw.parts) {
      p.age = 0.12;
      p.x = fw.x + p.vx * 0.28;
      p.y = fw.y + p.vy * 0.28;
    }
  }

  function burstCap(layout) {
    if (reduceMotion) return 1;
    return layout.COLS < 50 ? 2 : 3;
  }

  function autoLaunchReady(layout) {
    if (sky.fireworks.length >= burstCap(layout)) return false;
    if (sky.fireworks.some((fw) => fw.phase === "rise")) return false;
    if (sky.fireworks.some((fw) => fw.phase === "burst" && fw.age < 0.5)) return false;
    return true;
  }

  function burstCeiling(layout) {
    if (state.id === "midnight" && state.yearOy) return Math.max((layout.safeTop || 3) + 3, state.yearOy - 5);
    return layout.ROWS * 0.4;
  }

  function clearFireworks() {
    sky.fireworks = [];
    sky.sparks = [];
  }

  function spreadBurst(gx, gy, layout) {
    const minX = 4;
    const maxX = layout.COLS - 5;
    const minY = (layout.safeTop || 3) + 2;
    const maxY = burstCeiling(layout);
    const minSep = layout.COLS < 50 ? 14 : 22;
    let bestX = clamp(gx, minX, maxX);
    let bestY = clamp(gy, minY, maxY);
    let best = -1;
    const tries = sky.fireworks.length ? 10 : 1;
    for (let i = 0; i < tries; i++) {
      const x = i === 0 ? clamp(gx, minX, maxX) : minX + Math.random() * (maxX - minX);
      const y = i === 0 ? clamp(gy, minY, maxY) : minY + Math.random() * (maxY - minY);
      let nearest = 999;
      for (const fw of sky.fireworks) {
        const d = Math.hypot(x - fw.tx, (y - fw.ty) * 1.35);
        if (d < nearest) nearest = d;
      }
      if (!sky.fireworks.length) return { x, y };
      const score = nearest >= minSep ? nearest + 40 : nearest;
      if (score > best) {
        best = score;
        bestX = x;
        bestY = y;
      }
    }
    return { x: bestX, y: bestY };
  }

  function launchFirework(gx, gy, layout, big, spread = false) {
    const max = burstCap(layout);
    if (sky.fireworks.length >= max) return false;
    const maxY = state.id === "midnight" ? burstCeiling(layout) : layout.ROWS * 0.58;
    const spot = spread
      ? spreadBurst(gx, gy, layout)
      : {
          x: clamp(gx, 2, layout.COLS - 3),
          y: clamp(gy, (layout.safeTop || 3) + 1, maxY),
        };
    const targetX = spot.x;
    const targetY = spot.y;
    sky.fireworks.push({
      x: targetX,
      y: layout.ROWS - 6,
      tx: targetX,
      ty: targetY,
      vy: reduceMotion ? -28 : -22 - Math.random() * 6,
      phase: "rise",
      parts: [],
      color: FW_COLORS[(Math.random() * FW_COLORS.length) | 0],
      big: !!big,
      age: 0,
    });
    audio.play("whoosh");
    return true;
  }

  function burst(fw, layout) {
    fw.phase = "burst";
    fw.age = 0;
    const n = reduceMotion ? 36 : fw.big ? 128 : 104;
    const unit = clamp(layout.COLS / 100, 0.5, 1) * (state.id === "midnight" ? 0.7 : 1);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.18;
      const ring = i % 3;
      const sp = (fw.big ? 15 : 13) * unit * (0.42 + ring * 0.22 + Math.random() * 0.45);
      fw.parts.push({
        x: fw.x,
        y: fw.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp * 0.72,
        ch: FW_GLYPHS[i % FW_GLYPHS.length],
        color: FW_COLORS[(i + ((Math.random() * 3) | 0)) % FW_COLORS.length],
        life: 1.15 + Math.random() * 0.55,
        age: 0,
      });
    }
    fw.flash = 0.22;
    audio.play("pop");
    if (!reduceMotion) {
      for (let i = 0; i < 16; i++) {
        sky.sparks.push({
          x: fw.x,
          y: fw.y,
          vx: (Math.random() - 0.5) * 12,
          vy: (Math.random() - 0.5) * 8,
          age: 0,
          life: 0.4 + Math.random() * 0.35,
        });
      }
    }
  }

  function updateFireworks(dt, layout) {
    for (const fw of sky.fireworks) {
      fw.age += dt;
      if (fw.phase === "rise") {
        fw.y += fw.vy * dt;
        fw.x += (fw.tx - fw.x) * Math.min(1, dt * 4);
        if (fw.y <= fw.ty) {
          fw.y = fw.ty;
          burst(fw, layout);
        }
      } else {
        if (fw.flash > 0) fw.flash -= dt;
        for (const p of fw.parts) {
          p.age += dt;
          p.vy += 7.5 * dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vx *= 0.985;
        }
        fw.parts = fw.parts.filter((p) => p.age < p.life);
      }
    }
    sky.fireworks = sky.fireworks.filter((fw) => fw.phase === "rise" || fw.parts.length);
    for (const s of sky.sparks) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 4 * dt;
    }
    sky.sparks = sky.sparks.filter((s) => s.age < s.life);
    if (sky.sparks.length && state.clock - state.crackleAt > 0.08) {
      state.crackleAt = state.clock;
      audio.play("crackle");
    }
  }

  function drawSkyBase(grid, layout, dimCity) {
    const t = state.clock;
    for (const st of sky.stars) {
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.s * 2.2 + st.p));
      const col = hash(st.x, st.y, 1) > 0.82 ? PAL.ice(tw) : PAL.warm(tw * 0.9);
      grid.put(st.x, st.y, st.g, col, -20);
    }
    if (!reduceMotion) {
      for (const c of sky.clouds) {
        c.x += c.v * 0.016;
        if (c.x > layout.COLS + 2) c.x = -c.w;
        const y = Math.floor(c.y);
        grid.put(c.x, y, ".", PAL.dim(0.4), -12);
        for (let i = 1; i < c.w - 1; i++) {
          grid.put(c.x + i, y, i % 2 ? "~" : "-", PAL.ice(0.28), -12);
        }
        grid.put(c.x + c.w - 1, y, ".", PAL.dim(0.4), -12);
        for (let i = 2; i < c.w - 2; i++) grid.put(c.x + i, y + 1, "-", PAL.dim(0.2), -12);
      }
    }
    const floor = layout.ROWS - 2;
    const cols = layout.COLS;
    let x = 0;
    while (x < cols) {
      const gap = hash(x, 9, sky.citySeed) < 0.18 ? 1 : 0;
      if (gap) {
        x += 1;
        continue;
      }
      const bw = 3 + Math.floor(hash(x, 1, sky.citySeed) * 3);
      const h = 4 + Math.floor(hash(x, sky.citySeed, 2) * 6);
      const roof = hash(x, 3, sky.citySeed);
      for (let dx = 0; dx < bw && x + dx < cols; dx++) {
        for (let k = 0; k < h; k++) {
          const y = floor - k;
          let ch = dx === 0 || dx === bw - 1 ? "|" : "#";
          if (k === h - 1) ch = roof > 0.55 ? "^" : dx === 0 ? "[" : dx === bw - 1 ? "]" : "#";
          grid.put(x + dx, y, ch, PAL.plum(dimCity ? 0.62 : 0.92), 2);
          if (k > 0 && k < h - 1 && dx > 0 && dx < bw - 1 && hash(x + dx, k, 4) > 0.45) {
            const flick = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(t * 3 + (x + dx) * 1.7 + k));
            grid.put(x + dx, y, hash(x + dx, k, 8) > 0.5 ? "*" : ".", PAL.gold(flick), 3);
          }
        }
      }
      x += bw;
    }
    for (let x = 0; x < cols; x++) grid.put(x, layout.ROWS - 1, "=", PAL.dim(0.4), 2);
  }

  function drawFireworks(grid) {
    for (const fw of sky.fireworks) {
      if (fw.phase === "rise") {
        grid.put(fw.x, fw.y, "|", PAL.gold(0.95), 30);
        grid.put(fw.x, fw.y + 1, "'", PAL.warm(0.7), 29);
        grid.put(fw.x, fw.y + 2, ".", PAL.peach(0.45), 28);
      } else {
        if (fw.flash > 0) {
          const pulse = clamp(fw.flash / 0.22, 0, 1);
          const core = [
            [0, 0, "@"],
            [-1, 0, "*"],
            [1, 0, "*"],
            [0, -1, "+"],
            [0, 1, "+"],
            [-1, -1, "o"],
            [1, -1, "o"],
            [-1, 1, "x"],
            [1, 1, "x"],
          ];
          for (const [dx, dy, ch] of core) {
            grid.put(fw.x + dx, fw.y + dy, ch, PAL.warm(0.75 + 0.25 * pulse), 42);
          }
        }
        for (const p of fw.parts) {
          const fade = 1 - p.age / p.life;
          const hold = p.age < 0.35 ? 1 : fade;
          const tw = Math.min(1, hold * (0.82 + 0.18 * Math.sin(p.age * 18 + p.x)));
          grid.put(p.x, p.y, fade < 0.18 ? "." : p.ch, p.color(tw), 33);
        }
      }
    }
    for (const s of sky.sparks) {
      const fade = 1 - s.age / s.life;
      grid.put(s.x, s.y, fade > 0.5 ? "'" : ".", PAL.warm(fade), 32);
    }
  }

  function contentBox(layout) {
    return {
      x: layout.contentX,
      w: layout.contentCols,
      cols: layout.COLS,
    };
  }

  function prepareYearFall(layout) {
    const box = contentBox(layout);
    const gap = 2;
    const room = Math.max(16, box.w - 4);
    let scale = 1;
    let tall = false;
    let w;
    let h;
    let cells;
    if (measureSpaced("2027", 2, gap).w <= room) {
      scale = 2;
      ({ w, h } = measureSpaced("2027", 2, gap));
      cells = inkCellsSpaced("2027", 2, gap);
    } else if (measureTall("2027", gap).w <= room) {
      tall = true;
      ({ w, h } = measureTall("2027", gap));
      cells = inkCellsSpaced("2027", 1, gap, true);
    } else {
      ({ w, h } = measureSpaced("2027", 1, gap));
      cells = inkCellsSpaced("2027", 1, gap);
    }
    const ox = box.x + Math.floor((box.w - w) / 2);
    const top = (layout.safeTop || 3) + 2;
    const oy = Math.max(top + 5, Math.floor(layout.ROWS * 0.32));
    state.yearGap = gap;
    state.yearTall = tall;
    state.yearFall = cells.map((c, i) => ({
      tx: ox + c.x,
      ty: oy + c.y,
      x: ox + c.x + (hash(i, 2, 1) - 0.5) * 8,
      y: -hash(i, 4, 3) * layout.ROWS * 0.6,
      delay: hash(i, 6, 5) * (reduceMotion ? 0.2 : 0.9),
      landed: false,
    }));
    state.yearLanded = 0;
    state.yearOx = ox;
    state.yearOy = oy;
    state.yearW = w;
    state.yearH = h;
    state.yearScale = scale;
    state.yearCells = cells.length;
  }

  async function preparePhoto(layout) {
    const slot = CONFIG.photos[state.photoIndex];
    const box = contentBox(layout);
    const top = (layout.safeTop || 3) + 2;
    const bottom = layout.ROWS - (layout.safeBottom || 3) - 6;
    const fw = Math.max(16, box.w - 4);
    const fh = Math.max(12, Math.min(Math.floor(layout.ROWS * 0.5), bottom - top));
    state.photoFrame = { x: box.x + 2, y: top, w: fw, h: fh };
    state.photoReveal = 0;
    state.photoCaptionN = 0;
    state.photoReady = false;
    const artW = fw - 2;
    const artH = fh - 3;
    if (slot && slot.src) {
      try {
        const img = await loadImage(slot.src);
        state.photoCells = imageToAscii(img, artW, artH);
      } catch {
        state.photoCells = placeholderArt(artW, artH, state.photoIndex + 1);
      }
    } else {
      state.photoCells = placeholderArt(artW, artH, state.photoIndex + 1);
    }
    state.photoReady = true;
  }

  function letterLines(layout) {
    const box = contentBox(layout);
    const width = Math.max(12, box.w - 6);
    const lines = [CONFIG.letter.greeting, ""];
    for (const p of CONFIG.letter.paragraphs) {
      lines.push(...wrapText(p, width));
      lines.push("");
    }
    lines.push(CONFIG.letter.signoff);
    return lines;
  }

  function letterFull(layout) {
    return letterLines(layout).join("\n");
  }

  function receiptLines(layout) {
    const box = contentBox(layout);
    const width = Math.max(16, Math.min(box.w - 4, 42));
    const lines = [CONFIG.receipt.header.slice(0, width), ""];
    for (const it of CONFIG.receipt.items) {
      const label = String(it.label);
      const value = String(it.value);
      if (label.length + value.length + 4 > width) {
        lines.push(label.slice(0, width));
        lines.push(("  " + value).slice(0, width));
      } else {
        lines.push(padReceipt(label, value, width));
      }
    }
    lines.push("");
    for (const b of CONFIG.receipt.bars) {
      const bar = "[" + "#".repeat(b.filled) + "-".repeat(Math.max(0, b.total - b.filled)) + "]";
      const line = `${b.label} ${bar} ${b.pct}`;
      if (line.length <= width) lines.push(line);
      else {
        lines.push(String(b.label).slice(0, width));
        lines.push((bar + " " + b.pct).slice(0, width));
      }
    }
    lines.push("");
    lines.push(CONFIG.receipt.tear.slice(0, width));
    lines.push(...wrapText(CONFIG.receipt.total, width));
    lines.push(...wrapText(CONFIG.receipt.footer, width));
    return { lines, width };
  }

  function enter(id, layout) {
    state.id = id;
    state.t = 0;
    if (id === "sky") {
      sky.taps = 0;
    }
    if (id === "countdown") {
      state.countN = 10;
      state.countAge = 0;
      state.countdownDone = false;
    }
    if (id === "midnight") {
      prepareYearFall(layout);
      state.greetN = 0;
      state.midnightShow = false;
      state.fwTimer = 0;
    }
    if (id === "letter") {
      state.letterN = 0;
      state.letterDone = false;
      state.envelope = 0;
    }
    if (id === "receipt") {
      state.receiptN = 0;
      state.receiptDone = false;
    }
    if (id === "photos") {
      state.photoIndex = 0;
      preparePhoto(layout);
    }
    if (id === "lantern") {
      state.wish = "";
      state.wishPhase = "idle";
      state.wishBits = [];
      state.lantern = null;
    }
    if (id === "finale") {
      state.finaleN = 0;
      state.finaleShow = false;
      state.fwTimer = 0;
    }
  }

  function update(dt, layout) {
    state.t += dt;
    state.clock += dt;
    updateFireworks(dt, layout);
    for (const s of state.sparksUi) {
      s.age += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    state.sparksUi = state.sparksUi.filter((s) => s.age < s.life);

    if (state.id === "countdown") {
      state.countAge += dt;
      if (state.countN > 1 && state.countAge >= 1) {
        state.countAge = 0;
        state.countN -= 1;
        audio.play("tick");
      } else if (state.countN <= 1 && state.countAge >= 1.2) {
        state.countdownDone = true;
      }
    }

    if (state.id === "midnight") {
      let landed = 0;
      for (const p of state.yearFall) {
        if (state.t < p.delay) continue;
        if (!p.landed) {
          p.y += (reduceMotion ? 28 : 18) * dt;
          p.x += (p.tx - p.x) * Math.min(1, dt * 3);
          if (p.y >= p.ty) {
            p.y = p.ty;
            p.x = p.tx;
            p.landed = true;
          }
        }
        if (p.landed) landed++;
      }
      state.yearLanded = landed;
      if (landed >= state.yearFall.length && state.yearFall.length) {
        if (!state.midnightShow) {
          state.midnightShow = true;
          audio.play("chime");
        }
        const greet = CONFIG.midnight.greeting;
        if (state.greetN < greet.length) {
          state.greetN = Math.min(greet.length, state.greetN + dt * (reduceMotion ? 40 : 16));
        }
        state.fwTimer += dt;
        if (state.fwTimer > (reduceMotion ? 1.8 : 1.15) && autoLaunchReady(layout)) {
          state.fwTimer = 0;
          launchFirework(
            4 + Math.random() * (layout.COLS - 8),
            4 + Math.random() * Math.max(4, (state.yearOy || layout.ROWS * 0.26) - 6),
            layout,
            true,
            true
          );
        }
      }
    }

    if (state.id === "letter") {
      state.envelope = Math.min(1, state.envelope + dt * (reduceMotion ? 4 : 1.1));
      if (state.envelope >= 1) {
        const full = letterFull(layout);
        if (state.letterN < full.length) {
          const prev = Math.floor(state.letterN);
          state.letterN = Math.min(full.length, state.letterN + dt * (reduceMotion ? 80 : 28));
          if (Math.floor(state.letterN) > prev && full[Math.floor(state.letterN) - 1] !== "\n") {
            audio.play("click");
          }
        } else state.letterDone = true;
      }
    }

    if (state.id === "receipt") {
      const { lines } = receiptLines(layout);
      if (state.receiptN < lines.length) {
        const prev = Math.floor(state.receiptN);
        state.receiptN = Math.min(lines.length, state.receiptN + dt * (reduceMotion ? 18 : 4.2));
        if (Math.floor(state.receiptN) > prev) audio.play("print");
      } else state.receiptDone = true;
    }

    if (state.id === "photos" && state.photoReady) {
      state.photoReveal = Math.min(1, state.photoReveal + dt * (reduceMotion ? 3 : 0.85));
      const cap = CONFIG.photos[state.photoIndex]?.caption || "";
      if (state.photoReveal > 0.55 && state.photoCaptionN < cap.length) {
        state.photoCaptionN = Math.min(cap.length, state.photoCaptionN + dt * 22);
      }
    }

    if (state.id === "lantern" && state.wishPhase === "rise") {
      for (const b of state.wishBits) {
        b.age += dt;
        const u = clamp(b.age / b.dur, 0, 1);
        b.x = b.sx + (b.tx - b.sx) * u;
        b.y = b.sy + (b.ty - b.sy) * u - Math.sin(u * Math.PI) * 2;
      }
      if (state.lantern) {
        state.lantern.age += dt;
        state.lantern.y -= dt * 1.7;
        state.lantern.x += Math.sin(state.lantern.age * 1.4) * dt * 2;
        if (state.lantern.age > 0.7 && !state.lantern.chimed) {
          state.lantern.chimed = true;
          audio.play("lantern");
        }
        if (state.lantern.y < 3) {
          sky.stars.push({
            x: state.lantern.x,
            y: 3,
            g: "*",
            p: 0,
            s: 1.2,
          });
          state.wishPhase = "done";
          state.lantern = null;
        }
      } else if (state.wishBits.every((b) => b.age >= b.dur)) {
        state.lantern = {
          x: layout.COLS / 2,
          y: layout.ROWS * 0.55,
          age: 0,
          chimed: false,
        };
        state.wishBits = [];
      }
    }

    if (state.id === "finale") {
      state.finaleShow = true;
      const sig = CONFIG.finale.signoff;
      if (state.finaleN < sig.length) state.finaleN = Math.min(sig.length, state.finaleN + dt * 10);
      state.fwTimer += dt;
      if (state.fwTimer > (reduceMotion ? 1.8 : 1.2) && autoLaunchReady(layout)) {
        state.fwTimer = 0;
        launchFirework(
          3 + Math.random() * (layout.COLS - 6),
          3 + Math.random() * layout.ROWS * 0.28,
          layout,
          false,
          true
        );
      }
    }
  }

  function drawCountdown(grid, layout) {
    const box = contentBox(layout);
    const label = String(state.countN);
    const scale = fitScale(label.length === 2 ? "10" : "8", box.w - 4, layout.ROWS > 40 ? 3 : 2);
    const { w, h } = measure(label, scale);
    const x = box.x + Math.floor((box.w - w) / 2);
    const y = Math.floor((layout.ROWS - h) / 2) - 1;
    grid.wipeRect(x - 2, y - 2, x + w + 1, y + h + 1, 51);
    const decodeT = reduceMotion ? 1 : clamp(state.countAge / 0.48, 0, 1);
    const cells = inkCells(label, scale);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      const settle = decodeT > hash(c.x, c.y, state.countN);
      const ch = settle ? "#" : DECODE[(Math.floor(state.clock * 18) + i) % DECODE.length];
      const col = settle ? PAL.gold(0.98) : PAL.ice(0.75);
      grid.put(x + c.x, y + c.y, ch, col, 52);
    }
    const capY = Math.min(y + h + 2, layout.ROWS - (layout.safeBottom || 3) - 2);
    grid.wipeRect(box.x, capY, box.x + box.w - 1, capY, 36);
    grid.textCenter(layout.COLS, capY, "until midnight", PAL.dim(0.85), 36);
  }

  function drawMidnight(grid, layout) {
    const greetY = state.yearOy + state.yearH + 2;
    grid.wipeRect(state.yearOx - 2, state.yearOy - 2, state.yearOx + state.yearW + 1, greetY, 51);
    grid.wipeRect(1, greetY, layout.COLS - 2, greetY, 51);
    for (const p of state.yearFall) {
      if (state.t < p.delay) continue;
      const ch = p.landed ? "#" : DECODE[Math.floor(p.y + state.clock * 10) % DECODE.length];
      grid.put(p.x, p.y, ch, p.landed ? PAL.gold(1) : PAL.ice(0.8), 52);
    }
    if (state.midnightShow) {
      const full = CONFIG.midnight.greeting;
      const n = Math.floor(state.greetN);
      const g = full.slice(0, n);
      const cursor = n < full.length ? "_" : "";
      grid.textCenter(layout.COLS, greetY, g + cursor, PAL.warm(0.95), 53);
    }
  }

  function drawLetter(grid, layout) {
    const box = contentBox(layout);
    const y0 = layout.safeTop || 3;
    if (state.envelope < 1) {
      const flap = state.envelope;
      const mid = box.x + Math.floor(box.w / 2);
      grid.text(box.x + 4, y0 + 4, "+" + "-".repeat(box.w - 10) + "+", PAL.gold(0.9), 20);
      for (let i = 0; i < 6; i++) {
        grid.put(box.x + 4, y0 + 5 + i, "|", PAL.gold(0.9), 20);
        grid.put(box.x + box.w - 6, y0 + 5 + i, "|", PAL.gold(0.9), 20);
      }
      grid.text(box.x + 4, y0 + 11, "+" + "-".repeat(box.w - 10) + "+", PAL.gold(0.9), 20);
      const open = Math.floor(flap * 5);
      grid.put(mid - 1, y0 + 3 - Math.min(2, open), "\\", PAL.warm(0.9), 21);
      grid.put(mid + 1, y0 + 3 - Math.min(2, open), "/", PAL.warm(0.9), 21);
      grid.textCenter(layout.COLS, y0 + 7, "for " + CONFIG.to, PAL.rose(0.9), 21);
      return;
    }
    const lines = letterLines(layout);
    const full = lines.join("\n");
    const shown = full.slice(0, Math.floor(state.letterN));
    const shownLines = shown.split("\n");
    const room = layout.ROWS - y0 - (layout.safeBottom || 3) - 1;
    const h = Math.min(room, Math.max(lines.length + 3, Math.floor(layout.ROWS * 0.5)));
    const x0 = box.x + 1;
    const x1 = box.x + box.w - 2;
    grid.wipeRect(x0, y0, x1, y0 + h, 18);
    grid.text(x0, y0, "+" + "-".repeat(x1 - x0 - 1) + "+", PAL.gold(0.9), 20);
    for (let y = 1; y < h; y++) {
      grid.put(x0, y0 + y, "|", PAL.gold(0.85), 20);
      grid.put(x1, y0 + y, "|", PAL.gold(0.85), 20);
    }
    grid.text(x0, y0 + h, "+" + "-".repeat(x1 - x0 - 1) + "+", PAL.gold(0.9), 20);
    for (let i = 0; i < shownLines.length && i < h - 2; i++) {
      const line = shownLines[i];
      const isLast = i === shownLines.length - 1 && !state.letterDone;
      const cursor = isLast && Math.floor(state.clock * 2.4) % 2 === 0 ? "_" : "";
      grid.text(x0 + 2, y0 + 2 + i, line + cursor, i === 0 ? PAL.rose(0.95) : PAL.warm(0.92), 22);
    }
  }

  function drawReceipt(grid, layout) {
    const box = contentBox(layout);
    const { lines, width } = receiptLines(layout);
    const shown = Math.floor(state.receiptN);
    const x0 = Math.max(1, box.x + Math.floor((box.w - width - 2) / 2));
    const top = layout.safeTop || 3;
    const maxVis = Math.max(6, layout.ROWS - top - (layout.safeBottom || 3) - 2);
    const start = Math.max(0, shown - maxVis);
    const paperH = Math.min(shown, maxVis);
    grid.wipeRect(x0 - 2, top, x0 + width + 2, top + 2 + paperH, 18);
    grid.text(x0 - 1, top, "+" + "-".repeat(width) + "+", PAL.dim(0.7), 21);
    for (let i = start; i < shown; i++) {
      const y = top + 1 + (i - start);
      const line = lines[i];
      const col = i === 0 ? PAL.gold(0.95) : line.startsWith("TOTAL") ? PAL.rose(0.95) : PAL.warm(0.9);
      grid.put(x0 - 1, y, "|", PAL.dim(0.65), 21);
      grid.text(x0, y, line.padEnd(width, " ").slice(0, width), col, 22);
      grid.put(x0 + width, y, "|", PAL.dim(0.65), 21);
    }
    grid.text(x0 - 1, top + 1 + paperH, "+" + "-".repeat(width) + "+", PAL.dim(0.7), 21);
    if (!state.receiptDone) {
      grid.text(x0, top + 1 + Math.min(shown, maxVis) - start, "_", PAL.gold(0.8), 23);
    }
  }

  function drawPhotos(grid, layout) {
    const box = contentBox(layout);
    const fr = state.photoFrame || { x: box.x + 2, y: 5, w: box.w - 4, h: 16 };
    grid.wipeRect(fr.x - 1, layout.safeTop || 3, fr.x + fr.w, fr.y + fr.h + 6, 16);
    grid.textCenter(layout.COLS, layout.safeTop || 3, "<  highlights  >", PAL.dim(0.85), 20);
    const right = fr.x + fr.w - 1;
    grid.text(fr.x, fr.y, "+" + "-".repeat(Math.max(1, fr.w - 2)) + "+", PAL.gold(0.9), 20);
    for (let y = 1; y < fr.h; y++) {
      grid.put(fr.x, fr.y + y, "|", PAL.gold(0.85), 20);
      grid.put(right, fr.y + y, "|", PAL.gold(0.85), 20);
    }
    grid.text(fr.x, fr.y + fr.h, "+" + "-".repeat(Math.max(1, fr.w - 2)) + "+", PAL.gold(0.9), 20);

    const slot = CONFIG.photos[state.photoIndex];
    if (state.photoReady) {
      const reveal = state.photoReveal;
      for (const c of state.photoCells) {
        const scan = c.y / Math.max(1, fr.h - 3);
        const dissolve = hash(c.x, c.y, 3);
        if (reduceMotion) {
          if (reveal < 1 && dissolve > reveal) continue;
        } else if (scan > reveal && dissolve > reveal * 0.85) {
          continue;
        }
        grid.put(fr.x + 1 + c.x, fr.y + 2 + c.y, c.ch, c.color, 22);
      }
    }
    if (!slot?.src) {
      const label = "[ " + (slot?.label || "photo") + " ]";
      grid.text(fr.x + Math.floor((fr.w - label.length) / 2), fr.y + 1, label, PAL.ice(0.95), 28);
    }

    const cap = (slot?.caption || "").slice(0, Math.floor(state.photoCaptionN));
    const capLines = wrapText(cap, box.w - 4);
    capLines.forEach((ln, i) => {
      grid.textCenter(layout.COLS, fr.y + fr.h + 2 + i, ln, PAL.warm(0.92), 22);
    });
    const idx = `${state.photoIndex + 1} / ${CONFIG.photos.length}`;
    grid.textCenter(layout.COLS, fr.y + fr.h + 5, idx, PAL.dim(0.7), 20);
  }

  function drawBucket(grid, layout) {
    const box = contentBox(layout);
    grid.wipeRect(box.x, layout.safeTop || 3, box.x + box.w - 1, layout.ROWS - (layout.safeBottom || 3), 16);
    const items = CONFIG.bucket.items;
    const gap = layout.ROWS > 46 ? 2 : 1;
    const block = 2 + items.length * gap;
    const top = Math.max((layout.safeTop || 3) + 2, Math.floor((layout.ROWS - 10 - block) / 2) + 2);
    grid.textCenter(layout.COLS, top - 2, CONFIG.bucket.title, PAL.gold(0.95), 22);
    for (let i = 0; i < items.length; i++) {
      const y = top + i * gap;
      const mark = state.checked[i] ? "[x]" : "[ ]";
      const line = mark + " " + items[i];
      const x = box.x + 2;
      grid.text(x, y, line, state.checked[i] ? PAL.rose(0.95) : PAL.warm(0.92), 36);
    }
    for (const s of state.sparksUi) {
      const fade = 1 - s.age / s.life;
      grid.put(s.x, s.y, fade > 0.5 ? "*" : ".", PAL.gold(fade), 24);
    }
  }

  function drawLantern(grid, layout) {
    const box = contentBox(layout);
    grid.wipeRect(box.x, Math.floor(layout.ROWS * 0.42), box.x + box.w - 1, Math.floor(layout.ROWS * 0.42) + 6, 16);
    if (state.wishPhase === "idle") {
      grid.textCenter(layout.COLS, Math.floor(layout.ROWS * 0.58), CONFIG.wish.skip, PAL.dim(0.75), 22);
    }
    for (const b of state.wishBits) {
      grid.put(b.x, b.y, b.ch, PAL.gold(0.95), 28);
    }
    if (state.lantern) {
      const x = Math.floor(state.lantern.x);
      const y = Math.floor(state.lantern.y);
      grid.wipeRect(x - 5, y - 3, x + 5, y + 4, 29);
      grid.put(x - 1, y - 3, ".", PAL.gold(0.9), 32);
      grid.put(x, y - 3, "*", PAL.warm(1), 32);
      grid.put(x + 1, y - 3, ".", PAL.gold(0.9), 32);
      grid.text(x - 3, y - 2, ".-----.", PAL.gold(1), 32);
      grid.text(x - 4, y - 1, "(       )", PAL.gold(1), 32);
      grid.text(x - 4, y, "(   *   )", PAL.warm(1), 32);
      grid.text(x - 3, y + 1, "'-----'", PAL.peach(1), 32);
      grid.put(x, y + 2, "|", PAL.peach(0.9), 32);
      grid.put(x, y + 3, "'", PAL.peach(0.7), 32);
    }
  }

  function drawFinale(grid, layout) {
    const maxW = Math.max(16, layout.COLS - 4);
    const budget = layout.ROWS - (layout.safeTop || 3) - (layout.safeBottom || 3) - 2;
    const gapCells = 1;
    const stacked = measureSpaced("NEW YEAR", 2, gapCells).w <= maxW
      ? [
          { t: CONFIG.finale.line1, c: PAL.gold(1) },
          { t: "NEW YEAR", c: PAL.warm(1) },
          { t: CONFIG.finale.line4, c: PAL.rose(1) },
        ]
      : [
          { t: CONFIG.finale.line1, c: PAL.gold(1) },
          { t: CONFIG.finale.line2, c: PAL.warm(1) },
          { t: CONFIG.finale.line3, c: PAL.warm(1) },
          { t: CONFIG.finale.line4, c: PAL.rose(1) },
        ];
    const pick = (text) => {
      if (measureSpaced(text, 2, gapCells).w <= layout.COLS - 2) return 2;
      return 1;
    };
    let scales = stacked.map((ln) => pick(ln.t));
    const heightOf = (ss) => ss.reduce((a, s) => a + GLYPH_H * s, 0) + ss.length + 3;
    while (heightOf(scales) > budget && scales.some((s) => s > 1)) {
      scales = scales.map((s) => Math.max(1, s - 1));
    }
    const total = heightOf(scales);
    let y = Math.max(layout.safeTop || 3, Math.floor((layout.ROWS - total) / 2) - 1);
    grid.wipeRect(1, y - 2, layout.COLS - 2, Math.min(layout.ROWS - (layout.safeBottom || 3), y + total + 3), 54);
    for (let i = 0; i < stacked.length; i++) {
      stampSpacedCentered(grid, stacked[i].t, layout.COLS, y, stacked[i].c, scales[i], gapCells, "#", 56);
      y += GLYPH_H * scales[i] + 1;
    }
    y += 1;
    const sig = CONFIG.finale.signoff.slice(0, Math.floor(state.finaleN));
    grid.textCenter(layout.COLS, y, sig, PAL.ice(0.95), 56);
  }

  function draw(grid, layout) {
    grid.clear();
    const dimCity = state.id !== "sky" && state.id !== "finale" && state.id !== "midnight";
    drawSkyBase(grid, layout, dimCity);
    drawFireworks(grid);

    if (state.id === "sky") {
      const cityTop = layout.ROWS - 12;
      const hintY = Math.max((layout.safeTop || 3) + 6, Math.min(cityTop - 3, layout.ROWS - (layout.safeBottom || 3) - 4));
      grid.wipeRect(0, hintY, layout.COLS - 1, hintY, 12);
      grid.textCenter(layout.COLS, hintY, CONFIG.sky.hint, PAL.gold(0.75 + 0.25 * Math.sin(state.clock * 2)), 14);
    } else if (state.id === "countdown") {
      drawCountdown(grid, layout);
    } else if (state.id === "midnight") {
      drawMidnight(grid, layout);
    } else if (state.id === "letter") {
      drawLetter(grid, layout);
    } else if (state.id === "receipt") {
      drawReceipt(grid, layout);
    } else if (state.id === "photos") {
      drawPhotos(grid, layout);
    } else if (state.id === "bucket") {
      drawBucket(grid, layout);
    } else if (state.id === "lantern") {
      drawLantern(grid, layout);
    } else if (state.id === "finale") {
      drawFinale(grid, layout);
    }
  }

  function skyTap(gx, gy, layout) {
    launchFirework(gx, gy, layout, false);
    sky.taps += 1;
  }

  function fastForward(layout) {
    if (state.id === "letter") {
      state.envelope = 1;
      state.letterN = letterFull(layout).length;
      state.letterDone = true;
    }
    if (state.id === "receipt") {
      state.receiptN = receiptLines(layout).lines.length;
      state.receiptDone = true;
    }
    if (state.id === "midnight") {
      for (const p of state.yearFall) {
        p.x = p.tx;
        p.y = p.ty;
        p.landed = true;
      }
      state.yearLanded = state.yearFall.length;
      state.midnightShow = true;
      state.greetN = CONFIG.midnight.greeting.length;
    }
    if (state.id === "photos") {
      state.photoReveal = 1;
      state.photoCaptionN = (CONFIG.photos[state.photoIndex]?.caption || "").length;
    }
    if (state.id === "countdown") {
      state.countN = 1;
      state.countAge = 0.6;
    }
  }

  function canAdvance(layout) {
    if (state.id === "sky") return true;
    if (state.id === "countdown") return true;
    if (state.id === "midnight") return state.midnightShow && state.greetN >= CONFIG.midnight.greeting.length;
    if (state.id === "letter") return state.letterDone;
    if (state.id === "receipt") return state.receiptDone;
    if (state.id === "photos") return state.photoReveal >= 1;
    if (state.id === "lantern") return state.wishPhase === "done" || state.wishPhase === "idle";
    return true;
  }

  function toggleBucket(i, layout) {
    if (i < 0 || i >= state.checked.length) return;
    state.checked[i] = !state.checked[i];
    audio.play("pluck");
    const box = contentBox(layout);
    const gap = layout.ROWS > 46 ? 2 : 1;
    const block = 2 + state.checked.length * gap;
    const top = Math.max((layout.safeTop || 3) + 2, Math.floor((layout.ROWS - 10 - block) / 2) + 2);
    const y = top + i * gap;
    const x = box.x + box.w - 4;
    if (!reduceMotion) {
      for (let k = 0; k < 8; k++) {
        state.sparksUi.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 8,
          vy: (Math.random() - 0.8) * 7,
          age: 0,
          life: 0.45,
        });
      }
    }
  }

  function bucketIndexAt(gy, layout) {
    const gap = layout.ROWS > 46 ? 2 : 1;
    const block = 2 + CONFIG.bucket.items.length * gap;
    const top = Math.max((layout.safeTop || 3) + 2, Math.floor((layout.ROWS - 10 - block) / 2) + 2);
    const i = Math.round((gy - top) / gap);
    if (i < 0 || i >= CONFIG.bucket.items.length) return -1;
    const y = top + i * gap;
    if (Math.abs(gy - y) > 0.7) return -1;
    return i;
  }

  function startWish(text, layout) {
    if (state.wishPhase !== "idle") return;
    const wish = String(text || "").trim();
    if (!wish) {
      skipWish();
      return;
    }
    state.wish = wish;
    state.wishPhase = "rise";
    const y = Math.floor(layout.ROWS * 0.5);
    const x0 = Math.floor((layout.COLS - wish.length) / 2);
    state.wishBits = [...wish].map((ch, i) => ({
      ch: ch === " " ? "." : ch,
      sx: x0 + i,
      sy: y,
      tx: layout.COLS / 2 + (i - wish.length / 2) * 0.3,
      ty: layout.ROWS * 0.55,
      x: x0 + i,
      y,
      age: -i * 0.05,
      dur: 0.7,
    }));
    state.wish = "";
  }

  function skipWish() {
    state.wishPhase = "done";
    state.wishBits = [];
    state.lantern = null;
    state.wish = "";
  }

  function hint() {
    if (state.id === "sky") return sky.taps >= CONFIG.sky.tapsToContinue ? "[ next > ]" : "[ tap ]";
    if (state.id === "finale") return CONFIG.finale.replay;
    if (state.id === "letter" && !state.letterDone) return "[ tap ]";
    if (state.id === "photos") return "[ next > ]";
    if (state.id === "lantern" && state.wishPhase === "idle") return "[ skip ]";
    return "[ next > ]";
  }

  function progress() {
    const i = SCENE_IDS.indexOf(state.id);
    const n = SCENE_IDS.length;
    const fill = Math.round(((i + 1) / n) * 10);
    return "[" + "#".repeat(fill) + "-".repeat(10 - fill) + "]";
  }

  return {
    state,
    sky,
    rebuildSky,
    enter,
    update,
    draw,
    skyTap,
    launchFirework,
    holdBurst,
    clearFireworks,
    fastForward,
    canAdvance,
    toggleBucket,
    bucketIndexAt,
    startWish,
    skipWish,
    preparePhoto,
    hint,
    progress,
    letterFull,
  };
}
