import { TAU, clamp, span, easeOut, easeInOut15, easeBack, hash, pick, hueOf, isWarm, goldHue, hsl } from "./math.js";
import { NP, NL, GN } from "./models.js";
import { deerPrims, sdf } from "./deer.js";
import { PC } from "./layout.js";

export const TL = {
  drop: 0.05,
  land: 0.39,
  stage: [0.05, 1.4],
  trunk: [1.5, 2.05],
  ring: 1.55,
  grow: [2.15, 6.25],
  star: [6.4, 7.3],
  wave: [7.4, 10.4],
  gift: 10.45,
  deer: [12.0, 13.4],
};

export const HOLDS = [0, 1.44, 6.3, 7.3, 10.4, 11.95, 99];
export const STAGES = 6;

const STG = 0.28;
const HC = 1.36;
const WT = 4;
const PITCH = HC / WT;
const LEAD = 0.18;
const RING_IN = 0.6;
const HALO = 5;
const CHALO = 2.35;

export function growthF(t) {
  return easeInOut15(span(t, TL.grow[0], TL.grow[1])) * 1.12;
}

function bodyColor(b, hj, fr) {
  const f2 = Math.min(1, Math.max(0, fr - 0.28) * 1.25 * clamp((b - 0.42) / 0.36));
  const L = 4 + 66 * Math.pow(b, 1.08);
  const S = 72 - 22 * b;
  return hsl((150 + hj - 6 * b) * (1 - f2) + 46 * f2, S * (1 - 0.8 * f2) + 4 * f2, L + (97 - L) * f2);
}

export function spinKickAmount(age) {
  if (age < 0 || age > 30) return 0;
  const v = clamp((age - 0.85) / 1.3);
  return 1.69 * (1 - Math.exp(-age / 0.26)) - 0.5 * (Math.min(age, 0.85) + 0.325 * (1 - Math.pow(1 - v, 4)));
}

export function drawScene(grid, layout, world, state) {
  const { COLS, ROWS, cx, Rmax, yB, yT, TH, floorRow, TILT, AR, SC } = layout;
  const t = state.T;
  const tA = state.clock;
  const rot = state.rot;
  const F = growthF(t);
  const wv = span(t, TL.wave[0], TL.wave[1]);
  const phiC = 0.6 + wv * WT * TAU;
  const n = COLS * ROWS;
  const glows = [];

  if (!state.tz || state.tz.length !== n) {
    state.tz = new Float32Array(n);
    state.tb = new Float32Array(n);
    state.tk = new Float32Array(n);
    state.th = new Int16Array(n);
    state.tlf = new Float32Array(n);
    state.tcH = new Int8Array(n);
    state.tfr = new Float32Array(n);
    state.tnw = new Uint8Array(n);
    state.trim = new Float32Array(n);
    state.trh = new Int16Array(n);
    state.dd = new Float32Array(n);
    state.cd = new Float32Array(n);
  }
  state.tz.fill(-1e9);
  state.th.fill(-1);
  state.dd.fill(99);
  state.cd.fill(99);

  drawSnow(grid, layout, world, state, tA);
  drawStage(grid, layout, state, t, rot, glows);
  drawTrunk(grid, layout, t);
  drawGifts(grid, layout, world, state, t, rot, glows);
  computeDeer(layout, state, t);
  computeMerry(layout, state);
  drawTree(grid, layout, world, state, t, rot, F, wv, phiC, glows);
  drawTinsel(grid, layout, world, t, rot, F, state, glows);
  drawBaubles(grid, layout, world, state, t, rot, F, wv);
  drawRing(grid, layout, world, state, t, F, glows);
  drawDust(grid, layout, world, t, rot, F);
  drawComets(grid, layout, world, t, wv, glows);
  drawStar(grid, layout, t, glows);
  drawDeer(grid, layout, state, t, glows);
  drawMerryComet(grid, layout, world, state, glows);

  grid.halo(glows, tA, AR);
  stampMerryBanner(grid, layout, state);
}

function drawSnow(grid, layout, world, state, tA) {
  const { COLS, ROWS, SC, PC: _pc } = { ...layout, PC };
  const sdt = Math.min(0.05, Math.max(0, tA - state.snowLast));
  state.snowLast = tA;
  const live = state.now - state.snowAt < 1200;
  state.snowAmt += ((live ? state.snowLevel : 0) - state.snowAmt) * Math.min(1, sdt * 4);
  const TILES = Math.ceil(SC / PC);
  for (const s of world.snow) {
    if (s.bg) {
      for (let j = -TILES; j <= TILES; j++) {
        grid.put(
          SC + (s.x + j + Math.sin(tA * 0.4 + s.d * 9 + j) * 0.01) * PC,
          ((s.y + tA * s.v + Math.abs(j) * 0.371 + (j < 0 ? 0.19 : 0)) % 1) * ROWS,
          "+",
          `rgba(248,250,255,${(0.22 + s.d * s.d * 0.78).toFixed(3)})`,
          -900
        );
      }
      continue;
    }
    s.y += s.v * 5.5 * sdt;
    if (s.y > 1) {
      s.y -= 1;
      s.on = live && s.r < state.snowAmt;
      s.dying = false;
      s.a = 0;
      s.x = state.snowX + (Math.random() + Math.random() + Math.random() - 1.5) * 0.22;
    }
    if (!s.on) continue;
    if (state.now - state.snowAt > 1700) s.dying = true;
    if (s.dying) {
      s.a -= sdt / 1.3;
      if (s.a <= 0) {
        s.on = false;
        continue;
      }
    } else s.a = Math.min(1, s.a + sdt * 6);
    grid.put(SC + s.x * PC, s.y * ROWS, "+", `rgba(248,250,255,${((0.45 + s.d * s.d * 0.55) * s.a).toFixed(3)})`, -900);
  }
}

function drawStage(grid, layout, state, t, rot, glows) {
  const { COLS, ROWS, cx, floorRow, AR } = layout;
  const ts = t - TL.stage[0];
  if (ts <= 0) return;
  const Rs = PC * 0.8;
  const Rb = Rs * AR * STG;
  const DROP = 0.34;
  if (ts < DROP) {
    const d = ts / DROP;
    const dy = floorRow - (1 - d * d) * ROWS * 0.6;
    for (let q = 0; q < 22; q++) {
      for (let w = -1; w <= 1; w++) {
        if (w && q > 9) continue;
        grid.put(cx + w, dy - q, q < 2 ? "@" : w ? ":" : q < 8 ? "#" : "|", `hsla(50,60%,${(97 - q * 1.6) | 0}%,${((1 - q / 22) * (w ? 0.6 : 1)).toFixed(3)})`, 40);
      }
    }
    glows.push({ x: cx, y: dy, hue: -1, a: 1.2, rad: 8 });
    return;
  }
  const sp = ts - DROP;
  const rf = easeOut(sp / 1.0);
  const hot = 1 - easeOut(sp / 0.9);
  const pulseR = (t * 0.38) % 1.25;
  if (sp < 0.6) glows.push({ x: cx, y: floorRow - 2, hue: -1, a: 1.8 * (1 - sp / 0.6), rad: 10 + sp * 40 });
  const x0 = Math.max(0, Math.floor(cx - Rs * 1.45));
  const x1 = Math.min(COLS - 1, Math.ceil(cx + Rs * 1.45));
  for (let y = Math.max(0, Math.floor(floorRow - Rb * 1.45)); y <= Math.min(ROWS - 1, floorRow + Rb * 1.45); y++) {
    for (let x = x0; x <= x1; x++) {
      const ex = (x + 0.5 - cx) / Rs;
      const ey = (y + 0.5 - floorRow) / Rb;
      const rho = Math.sqrt(ex * ex + ey * ey);
      const h = hash(x, y, 5);
      if (rho > 1 || rho > rf) {
        for (let m = 0; m < 3; m++) {
          const rr = (sp - m * 0.2) * 1.5;
          if (rr > 0 && rr < 1.45 && Math.abs(rho - rr) < 0.035 && rho > Math.min(1, rf)) {
            grid.put(x, y, rr < 0.8 ? ":" : ".", `hsla(50,40%,94%,${((1 - rr / 1.45) * 0.9).toFixed(3)})`, -480);
          }
        }
        continue;
      }
      const ang = Math.atan2(ey, ex);
      const lam = Math.atan2(ex, ey) - rot;
      const front = rf < 1 ? clamp(1 - (rf - rho) / 0.24) : 0;
      const rim = rho > 0.955 || (rho > 0.9 && rho < 0.925);
      const petal = rho > 0.69 && rho < 0.9 && Math.abs(Math.cos(lam * 8)) > 0.22 + (rho - 0.69) * 3.4;
      const ringA = rho > 0.62 && rho < 0.668;
      const ringB = rho > 0.3 && rho < 0.345;
      const spoke = rho >= 0.345 && rho <= 0.62 && (Math.abs(Math.sin(lam * 4)) < 0.05 / rho || (rho > 0.47 && rho < 0.56 && Math.abs(Math.sin(lam * 4)) < 0.2 - Math.abs(rho - 0.515) * 3));
      const mark = rim || petal || ringA || ringB || spoke;
      const sweep = Math.pow(Math.max(0, Math.cos(ang - t * 1.15)), 14);
      const pulse = Math.exp(-Math.pow((rho - pulseR) * 9, 2));
      const lift = Math.max(front, sweep * 0.5, pulse * 0.5);
      if (h > (mark ? 0.94 : 0.72) + hot * 0.3) continue;
      const ch = front > 0.4 || (hot > 0.5 && h < hot) ? "#" : rim ? "#" : ringA || ringB ? "=" : spoke ? "#" : petal ? "+" : "-";
      const L = mark ? 56 + 14 * lift : 28 + 14 * lift;
      grid.put(x, y, ch, `hsla(46,${mark ? 34 : 16}%,${Math.min(97, L + 40 * hot + 14 * front) | 0}%,${mark ? 1 : 0.7 + 0.3 * hot})`, -500);
    }
  }
  for (let m = 0; m < 3; m++) {
    const rr = (sp - m * 0.15) * 1.9;
    if (rr <= 0.03 || rr > 1.8) continue;
    const aR = Math.pow(1 - rr / 1.8, 0.7);
    const steps = Math.ceil(TAU * Rs * rr * 1.2) + 20;
    for (let q = 0; q < steps; q++) {
      const an = (q / steps) * TAU;
      const x = cx + Rs * rr * Math.cos(an);
      const y = floorRow + Rb * rr * Math.sin(an);
      for (let w = 0; w < 3 - m; w++) {
        grid.put(x, y - w * 0.9, "#", `hsla(${48 - m * 4},${50 + m * 20}%,${96 - m * 8}%,${(aR * (1 - w * 0.25)).toFixed(3)})`, Math.sin(an) > 0 ? 43 : -460);
      }
    }
  }
  if (sp < 1.1) {
    for (let j = 0; j < 80; j++) {
      const an = 0.25 + hash(j, 1, 7) * (Math.PI - 0.5);
      const v = 26 + hash(j, 2, 7) * 46;
      const life = 0.55 + hash(j, 3, 7) * 0.55;
      const u = sp / life;
      if (u > 1) continue;
      const x = cx + Math.cos(an) * v * sp * 1.25;
      const y = floorRow - (Math.sin(an) * v * sp - 34 * sp * sp) * AR * 1.5;
      grid.put(x, y, u < 0.35 ? "*" : u < 0.7 ? "+" : ".", `hsla(${j % 3 ? 48 : hueOf(j / 80)},${j % 3 ? 60 : 85}%,${(94 - u * 10) | 0}%,${(1 - u * u).toFixed(3)})`, 44);
    }
  }
  if (sp > 0.6) {
    for (let j = 0; j < 30; j++) {
      const u = (t * 0.45 + j * 0.377) % 1;
      const a2 = j * 2.399 + t * 0.15;
      const sx = cx + Rs * 0.97 * Math.cos(a2);
      const sy = floorRow + Rb * 0.97 * Math.sin(a2) - u * (5 + (j % 4) * 2);
      grid.put(sx, sy, u < 0.35 ? "*" : u < 0.7 ? "+" : ".", `hsla(50,45%,94%,${((1 - u) * 0.95).toFixed(3)})`, Math.sin(a2) > 0 ? 45 : -450);
      if (u < 0.3) glows.push({ x: sx, y: sy, hue: 46, a: 0.5 * (1 - u), rad: 2 });
    }
  }
}

function drawTrunk(grid, layout, t) {
  const { cx, yB, floorRow } = layout;
  const tkL = span(t, TL.trunk[0], TL.trunk[1]);
  if (tkL <= 0) return;
  const tTop = yB + 1 + (floorRow - yB - 1) * 0.5;
  const nRows = Math.ceil(floorRow - tTop);
  const shown = Math.floor(tkL * (nRows + 2));
  for (let r = 0; r < Math.min(shown, nRows); r++) {
    const y = Math.floor(floorRow) - 1 - r;
    const w = 3.3 + 1.7 * Math.pow(1 - r / nRows, 3);
    const lead = tkL < 1 ? clamp(1 - (shown - 1 - r) / 2.2) : 0;
    for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w - 1); x++) {
      const e = (x + 0.5 - cx) / w;
      const sh = Math.pow(Math.max(0, Math.cos((e + 0.22) * 1.28)), 1.25);
      grid.put(x, y, lead > 0.3 ? "#" : pick("#8#%@#8#", hash(x, y, 3)), hsl(20 + 4 * lead, 46 - 6 * lead, 2 + 13 * sh + lead * (8 + 8 * sh)), -5);
    }
  }
}

function drawGifts(grid, layout, world, state, t, rot, glows) {
  if (t <= TL.gift) return;
  const { cx, floorRow, Rmax, AR } = layout;
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);
  const GT = AR * STG;
  const GAP = 0.26;
  for (let gi = 0; gi < world.gifts.length; gi++) {
    const g = world.gifts[gi];
    const sc = easeBack(span(t, TL.gift + gi * GAP, TL.gift + gi * GAP + 0.42));
    if (sc <= 0) continue;
    const [bh, bs] = g.body;
    const [rh, rs] = g.rib;
    for (let j = 0; j < GN; j++) {
      const i = gi * GN + j;
      const px = g.cxg + world.gox[i] * sc;
      const pz = g.czg + world.goz[i] * sc;
      const X = px * cr + pz * sr;
      const Z = pz * cr - px * sr;
      const x = Math.floor(cx + X * Rmax);
      const y = Math.floor(floorRow + Z * Rmax * GT - world.goy[i] * sc * Rmax * AR);
      if (x < 0 || y < 0 || x >= layout.COLS || y >= layout.ROWS) continue;
      const k = y * layout.COLS + x;
      const z = Z * Rmax + (world.gtop[i] ? 0.4 : 0);
      if (z < grid.depth[k]) continue;
      const nX = world.gnx[i] * cr + world.gnz[i] * sr;
      const nZ = world.gnz[i] * cr - world.gnx[i] * sr;
      const b = (world.gtop[i] ? 1 : 0.08 + 1.0 * Math.pow(Math.max(0, nX * -0.69 + nZ * 0.72), 1.35)) * world.gsh[i];
      if (world.grib[i]) {
        grid.put(x, y, world.gtop[i] ? pick("#=#@", world.gk[i]) : "|", hsl(rh, rs, 26 + 56 * b), z);
      } else {
        grid.put(x, y, b > 0.6 ? pick("####@", world.gk[i]) : b > 0.35 ? pick("%%%%&", world.gk[i]) : pick("8888&", world.gk[i]), hsl(bh, bs - 14 * (1 - b), 7 + 52 * Math.pow(b, 0.9)), z);
      }
    }
    const X = g.cxg * cr + g.czg * sr;
    const Z = g.czg * cr - g.cxg * sr;
    const bx = cx + X * Rmax;
    const by = floorRow + Z * Rmax * GT - g.h * sc * Rmax * AR;
    const bowZ = Z * Rmax + 1.4;
    const bowHue = g.rib[0];
    const bow = [
      [-1, -2, "\\"], [1, -2, "/"],
      [-1, -1, "o"], [0, -1, "O"], [1, -1, "o"],
      [0, 0, "@"],
    ];
    for (const [dx, dy, ch] of bow) {
      grid.put(bx + dx, by + dy, ch, hsl(bowHue, 80, ch === "@" ? 78 : 70), bowZ);
    }
    const pop = 1 - span(t, TL.gift + gi * GAP, TL.gift + gi * GAP + 0.55);
    if (pop > 0) {
      glows.push({ x: bx, y: by, hue: 46, a: pop * 1.25, rad: 8 });
      for (let s = 0; s < 14; s++) {
        const u = 1 - pop;
        const an = s * 0.45 + gi;
        const rr = 2 + u * 9;
        grid.put(bx + Math.cos(an) * rr, by - 1 + Math.sin(an) * rr * 0.7 - u * 3, u < 0.4 ? "*" : u < 0.7 ? "+" : ".", `hsla(${s % 2 ? 46 : hueOf(s / 14)},90%,88%,${pop.toFixed(3)})`, bowZ + 0.4);
      }
    }
  }
}

function computeDeer(layout, state, t) {
  const { COLS, ROWS, cx, yB, TH, Rmax, AR } = layout;
  const dg = easeBack(span(t, TL.deer[0], TL.deer[1]));
  state.deerG = dg;
  if (dg <= 0) return;
  const run = Math.max(0, t - TL.deer[0]) * 1.05;
  const ph = run % 1;
  const P = deerPrims(ph);
  const S = Rmax * 0.47 * Math.max(0.03, dg);
  const dox = cx + PC * 0.01;
  const doy = yB - TH * 0.2 - Math.abs(Math.sin(ph * TAU)) * 1.2;
  state.dox = dox;
  state.doy = doy;
  const tilt = -0.07 + 0.045 * Math.sin(ph * TAU * 2 + 0.6);
  const tc = Math.cos(tilt);
  const ts = Math.sin(tilt);
  let x0 = 1e9;
  let x1 = -1e9;
  let y0 = 1e9;
  let y1 = -1e9;
  for (const [lx, ly] of [[-1.25, -1.75], [1.1, -1.75], [-1.25, 0.85], [1.1, 0.85]]) {
    const X = dox + (lx * tc - ly * ts) * S;
    const Y = doy + (lx * ts + ly * tc) * S * AR;
    x0 = Math.min(x0, X);
    x1 = Math.max(x1, X);
    y0 = Math.min(y0, Y);
    y1 = Math.max(y1, Y);
  }
  const HX = Math.ceil(HALO) + 1;
  for (let y = Math.max(0, Math.floor(y0 - HALO * AR) - 1); y <= Math.min(ROWS - 1, Math.ceil(y1 + HALO * AR) + 1); y++) {
    for (let x = Math.max(0, Math.floor(x0) - HX); x <= Math.min(COLS - 1, Math.ceil(x1) + HX); x++) {
      const sx = (x + 0.5 - dox) / S;
      const sy2 = (y + 0.5 - doy) / (S * AR);
      state.dd[y * COLS + x] = sdf(P, sx * tc + sy2 * ts, -sx * ts + sy2 * tc) * S;
    }
  }
}

function drawTree(grid, layout, world, state, t, rot, F, wv, phiC, glows) {
  if (F <= 0) return;
  const { COLS, ROWS, cx, Rmax, yB, TH, TILT, AR } = layout;
  const tailF = Math.max(0, t - (TL.grow[0] + 0.78 * (TL.grow[1] - TL.grow[0]))) * 0.5;
  const Lx = -0.82;
  const Lz = 0.15;
  const n = COLS * ROWS;
  for (let i = 0; i < NP + NL; i++) {
    const f = world.pf[i];
    const lag = F - f;
    if (lag < 0) continue;
    const gr = lag >= 0.12 ? 1 : 0.25 + 0.75 * easeOut(lag / 0.12);
    const r = world.prn[i] * Rmax * gr;
    const phi = world.pa[i] + rot;
    const sn = Math.sin(phi);
    const cs = Math.cos(phi);
    const z = r * cs;
    const x = Math.floor(cx + r * sn);
    const y = Math.floor(yB - f * TH + world.pyo[i] * Rmax * AR * gr + z * TILT);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
    const k = y * COLS + x;
    const hue = world.phue[i];
    if (hue >= 0) {
      const wdS = wv * HC - (1 - f) - PITCH * ((((phiC - phi) / Math.PI) % 1 + 1) % 1) * 0.5;
      if (wdS <= 0) continue;
      if (lag < 0.08 || z + 2 < state.tz[k]) continue;
      state.tz[k] = z + 2;
      state.th[k] = hue;
      state.tk[k] = world.pk[i];
      state.tb[k] = (0.45 + 0.55 * Math.max(0, cs)) * (0.6 + 0.4 * Math.abs(sn));
      state.tlf[k] = wdS;
      continue;
    }
    if (z < state.tz[k]) continue;
    const dot = (sn * 0.85 * Lx + 0.05 + cs * 0.85 * Lz) / 0.8;
    const diff = Math.pow(Math.max(0, (dot + 0.55) / 1.55), 2.0);
    state.tz[k] = z;
    state.th[k] = -1;
    state.tk[k] = world.pk[i];
    state.tcH[k] = world.phj[i];
    state.tfr[k] = world.pfr[i];
    state.tnw[k] = lag < 0.075 && F < 1.1 ? 1 : 0;
    state.trim[k] = world.prim[i] > 0 && wv > 0 && wv * HC - (1 - f) - PITCH * ((((phiC - phi) / Math.PI) % 1 + 1) % 1) * 0.5 > 0 ? world.prim[i] : 0;
    state.trh[k] = world.prh[i];
    const bb = Math.min(1, world.pao[i] * (0.04 + 0.2 * clamp((dot + 1) / 2) + 1.5 * diff));
    const fl = lag < 0.04 && F < 1.1 ? (1 - lag / 0.04) * 0.3 : 0;
    const fresh = 1 - clamp((lag + tailF - 0.06) / 0.26);
    const bbG = bb - fresh * Math.max(0, bb - 0.44) * 0.85;
    state.tb[k] = bbG + (1 - bbG) * fl;
    state.tfr[k] = world.pfr[i] * (1 - fresh);
  }
  const dg = state.deerG || 0;
  for (let k = 0; k < n; k++) {
    if (state.tz[k] < -1e8) continue;
    const x = k % COLS;
    const y = (k / COLS) | 0;
    const kk = state.tk[k];
    const deerDim = state.dd[k] >= HALO ? 1 : 1 - (1 - clamp(state.dd[k] / HALO)) * Math.min(1, dg);
    const cometHalo = state.merryFront || 0;
    const cometDim = !cometHalo || state.cd[k] >= CHALO ? 1 : 1 - (1 - clamp(state.cd[k] / CHALO)) * cometHalo;
    const dim = Math.min(deerDim, cometDim);
    if (cometHalo && state.cd[k] < 0.95) continue;
    const b = dim < 1 ? Math.min(0.2 + 0.8 * dim, state.tb[k] * (0.28 + 0.72 * dim)) : state.tb[k];
    if (state.th[k] >= 0 && dim < 0.55) state.th[k] = -1;
    if (state.th[k] >= 0) {
      const wd = state.tlf[k];
      const on = clamp(wd / 0.05);
      const hit = wd < 0.16 ? 1 - wd / 0.16 : 0;
      const tw = 0.5 + 0.5 * Math.sin(t * 4.2 + kk * 97 + y * 0.18);
      const cascade = 0.5 + 0.5 * Math.sin(t * 2.4 - (1 - (y / Math.max(1, layout.ROWS))) * 8);
      if (on <= 0) {
        grid.put(x, y, pick("o*o@", kk * 7), hsl(state.th[k], 88, (50 + 12 * tw) * (0.5 + 0.5 * dim)), state.tz[k]);
        continue;
      }
      if (isWarm(state.th[k]) && (kk * 13) % 1 < 0.18 && dim >= 1) {
        grid.put(x, y, "*", hsl(50, 100, 70 + 12 * tw), state.tz[k]);
        continue;
      }
      grid.put(x, y, hit > 0.35 ? "@" : pick("@o*0", kk * 7), hsl(goldHue(state.th[k]), (isWarm(state.th[k]) ? 70 : 100) - 36 * (1 - dim), Math.min(94, (58 + 12 * tw + 8 * cascade + hit * 28 - (isWarm(state.th[k]) ? 4 : 0)) * (0.35 + 0.65 * dim))), state.tz[k]);
      if (dim > 0.45) glows.push({ x, y, hue: state.th[k], a: Math.min(1, b * (0.46 + 0.34 * tw) + hit * 0.65), rad: 2.0 + hit * 2.0 });
      continue;
    }
    const spark = dim >= 1 && hash(x, y, Math.floor(t * 5)) < 0.004;
    const ch = spark ? "*" : state.tnw[k] ? "#" : b < 0.2 ? pick("88888&", kk) : b < 0.34 ? pick("&&&&8%", kk) : b < 0.52 ? pick("%%%%&#", kk) : b < 0.74 ? pick("####%@", kk) : pick("@@@@#8", kk);
    const color = spark ? "#ffffff" : state.trim[k] > 0.42 && dim >= 1 ? hsl(goldHue(state.trh[k]), isWarm(state.trh[k]) ? 66 : 74 + 22 * state.trim[k], 47 + 17 * b - (isWarm(state.trh[k]) ? 6 : 0)) : bodyColor(b, state.tcH[k], state.tfr[k]);
    grid.put(x, y, ch, color, state.tz[k]);
  }
}

function drawBaubles(grid, layout, world, state, t, rot, F, wv) {
  const { COLS, ROWS, cx, Rmax, yB, TH, TILT, AR } = layout;
  for (const bb of world.baubles) {
    if (F - bb.f < 0.1) continue;
    if (bb.tA === undefined) {
      let lo = TL.grow[0];
      let hi = TL.grow[1];
      for (let q = 0; q < 24; q++) {
        const m = (lo + hi) / 2;
        if (growthF(m) < bb.f + 0.1) lo = m;
        else hi = m;
      }
      bb.tA = hi;
    }
    const age = clamp((t - bb.tA) / 0.4);
    const fall = (1 - easeBack(age)) * 3.2;
    const puff = age > 0.5 && age < 0.85;
    const phi = bb.a + rot;
    const r = bb.rn * Rmax;
    const z = r * Math.cos(phi);
    const x = Math.floor(cx + r * Math.sin(phi));
    const y = Math.floor(yB - bb.f * TH + bb.yo * Rmax * AR + z * TILT - fall);
    if (x < 2 || y < 2 || x >= COLS - 2 || y >= ROWS - 1 || z < -2) continue;
    const k = y * COLS + x;
    if (z + 7 < state.tz[k] || state.dd[k] < HALO || ((state.merryFront || 0) > 0.35 && state.cd[k] < CHALO)) continue;
    const on = clamp((wv * HC - (1 - bb.f) - 0.2) / 0.06);
    const sh = 0.6 + 0.4 * Math.cos(phi + 0.9);
    const red = (l2) => hsl(bb.hue, 78 + 16 * on, (l2 + 10 * on) * (0.65 + 0.35 * sh));
    const BL = [[40, 46, 44], [34, 32, 24]];
    const BC = ["@@@", "@O@"];
    if (puff) {
      for (let c2 = -1; c2 <= 3; c2++) grid.put(x - 1 + c2, y, "@", red(42), z + 6.9);
      for (let c2 = 0; c2 < 3; c2++) {
        grid.put(x - 1 + c2, y - 1, "@", red(46), z + 6.9);
        grid.put(x - 1 + c2, y + 1, "@", red(30), z + 6.9);
      }
    }
    for (let r2 = 0; r2 < 2; r2++) {
      for (let c2 = 0; c2 < 3; c2++) grid.put(x - 1 + c2, y + r2, BC[r2][c2], red(BL[r2][c2]), z + 7);
    }
    grid.put(x + 1, y, "*", hsl(bb.hue, 40 - 16 * on, 82 + 14 * on), z + 7.1);
  }
}

function drawTinsel(grid, layout, world, t, rot, F, state, glows) {
  if (F < 0.18) return;
  const { cx, Rmax, yB, TH, TILT, COLS, ROWS } = layout;
  for (let ti = 0; ti < world.NT; ti++) {
    const f0 = world.TBs[ti];
    const f1 = world.TBs[ti + 1];
    const turns = 2.4 + ti * 0.18;
    const steps = 96 + ti * 8;
    const gold = ti % 2 === 0;
    for (let q = 0; q < steps; q++) {
      const u = q / (steps - 1);
      const f = f0 + (f1 - f0) * (0.12 + 0.76 * u);
      if (F < f + 0.04) continue;
      const a = u * turns * TAU + rot * 0.92 + ti * 0.8;
      const sag = 0.012 * Math.sin(u * TAU * 3 + t * 1.4 + ti);
      const r = (world.treeR(f) * 1.03 + 0.02) * Rmax;
      const z = r * Math.cos(a);
      const x = cx + r * Math.sin(a);
      const y = yB - (f + sag) * TH + z * TILT;
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      if ((state.merryFront || 0) > 0.35 && ix >= 0 && iy >= 0 && ix < COLS && iy < ROWS && state.cd[iy * COLS + ix] < CHALO) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 3.2 + q * 0.2);
      const ch = q % 7 === 0 ? "*" : q % 5 === 0 ? "+" : q % 2 ? "=" : "~";
      const hue = gold ? 46 : 210;
      const sat = gold ? 72 : 18;
      grid.put(x, y, ch, hsl(hue, sat, 62 + 18 * tw), z + 1.35);
      if (q % 9 === 0) glows.push({ x, y, hue: gold ? 46 : -1, a: 0.28 * tw, rad: 2.2 });
    }
  }
}

function drawRing(grid, layout, world, state, t, F, glows) {
  const { cx, Rmax, yB, TH, TILT } = layout;
  const Fr = growthF(t + LEAD);
  const shut = clamp((F - 0.96) / 0.045);
  if (t <= TL.grow[0] - RING_IN || shut >= 1) return;
  const Fc = Math.min(Fr, 1);
  const fade = clamp((t - (TL.grow[0] - RING_IN)) / 0.22) * (1 - shut);
  const ringR = (f) => Rmax * world.envS(f) * 1.14 + 2.2;
  const ringY = (f) => yB - f * TH + 0.1 * ringR(f) * layout.AR;
  const sweepIn = clamp((t - (TL.grow[0] - RING_IN)) / (RING_IN - 0.05));
  const Rr = ringR(Fc) * Math.max(0.05, 1 - shut);
  const yF = ringY(Fc);
  for (let ring = 0; ring < 4; ring++) {
    const R2 = Rr * (1 + ring * 0.045) + ring * 0.85;
    const steps = Math.ceil(TAU * R2 * 1.5) + 14;
    for (let q = 0; q < steps; q++) {
      const th2 = (q / steps) * TAU;
      const phi = th2 - t * 2.4 * (ring % 2 ? -0.6 : 1);
      const sn = Math.sin(phi);
      const z = R2 * Math.cos(phi);
      const pulse = 0.55 + 0.45 * Math.sin(th2 * 7 + t * 10);
      const hue = (th2 * 57.3 * 2 + t * 140) % 360;
      const trav = ((((phi - Math.PI) % TAU) + TAU) % TAU) / TAU;
      if (trav > sweepIn) continue;
      const head = sweepIn < 1 && sweepIn - trav < 0.022 && ring < 2;
      const x = cx + R2 * sn;
      const y = yF + z * TILT * 1.45;
      const a = fade * (head ? 1 : [1, 1, 0.75, 0.45][ring] * (0.7 + 0.3 * pulse));
      if (head) {
        grid.put(x, y, "@", "#ffffff", z + 1.7);
        grid.put(x, y - 1, "@", "#ffffff", z + 1.7);
        continue;
      }
      grid.put(x, y, "#", `hsla(${hue | 0},100%,${[96, 88, 78, 70][ring]}%,${a.toFixed(3)})`, z + 1.6);
      if (ring === 0) {
        for (let up = 1; up <= 3; up++) {
          grid.put(x, y - up, "#", `hsla(${hue | 0},100%,${92 - up * 6}%,${(a * [0, 0.75, 0.48, 0.24][up]).toFixed(3)})`, z + 1.6);
        }
      }
      if (ring === 1 && q % 3 === 0) glows.push({ x, y, hue, a: 0.5 * a, rad: 4.2 });
    }
  }
  glows.push({ x: cx, y: yF, hue: -1, a: 0.22 * fade, rad: Rr * 0.9 + 4 });
  for (let j = 0; j < 16; j++) {
    const u = (t * 0.9 + j * 0.31) % 1;
    grid.put(cx + Math.sin(j * 2.4 + t * 2) * (1 + 2.5 * u), yF - 1 - u * 26, u < 0.4 ? "*" : u < 0.75 ? "+" : ".", `hsla(${world.PAL[j % world.PAL.length]},100%,90%,${((1 - u) * fade).toFixed(3)})`, 30);
  }
  for (let m = 0; m < 3; m++) {
    const age = (t * 1.5 + m / 3) % 1;
    const fe = Math.min(1, growthF(t + LEAD - age / 1.5));
    if (fe <= 0) continue;
    const R3 = ringR(fe) * (1 + age * 0.75) + age * 4;
    const steps = Math.ceil(TAU * R3 * 0.7);
    for (let q = 0; q < steps; q++) {
      const phi = (q / steps) * TAU + m;
      const z = R3 * Math.cos(phi);
      grid.put(cx + R3 * Math.sin(phi), ringY(fe) + z * TILT, age < 0.35 ? ":" : ".", `rgba(255,255,255,${((1 - age) * 0.85 * fade).toFixed(3)})`, z + 1.2);
    }
  }
  for (let j = 0; j < 54; j++) {
    const cyc = t / 0.9 + j * 0.618;
    const u = cyc % 1;
    const fe = growthF(t + LEAD - u * 0.9);
    if (fe <= 0 || fe > 1.03) continue;
    const fe2 = Math.min(1, fe);
    const phi = hash(j, Math.floor(cyc), 1) * TAU + t * 0.8;
    const R4 = ringR(fe2) * (1 + 0.55 * u);
    const z = R4 * Math.cos(phi);
    const x = cx + R4 * Math.sin(phi);
    const y = ringY(fe2) + z * TILT - 6 * u + 9 * u * u;
    const hue = world.PAL[j % world.PAL.length];
    grid.put(x, y, u < 0.3 ? "*" : u < 0.6 ? "+" : ".", `hsla(${hue},100%,86%,${((1 - u) * fade).toFixed(3)})`, z + 1.4);
    if (u < 0.45) glows.push({ x, y, hue, a: (0.6 - u) * fade, rad: 2 });
  }
}

function drawDust(grid, layout, world, t, rot, F) {
  if (F <= 0.3) return;
  const { cx, Rmax, yB, TH, TILT } = layout;
  for (const d of world.dust) {
    const f = (d.f + t * d.v) % 1;
    const phi = d.a + t * d.w;
    const r = Rmax * (1 - f * 0.85) * d.r * 0.9;
    const z = r * Math.cos(phi);
    const tw = 0.5 + 0.5 * Math.sin(t * 2.5 + d.ph);
    if (tw < 0.35 || f > F) continue;
    grid.put(cx + r * Math.sin(phi), yB - f * TH + z * TILT, tw > 0.82 ? "*" : tw > 0.55 ? "+" : ".", `hsla(${d.hue},84%,92%,${(tw * (z < 0 ? 0.45 : 0.98)).toFixed(3)})`, z);
    if (tw > 0.78 && z > 0) {
      grid.put(cx + r * Math.sin(phi) + 1, yB - f * TH + z * TILT, ".", `hsla(${d.hue},70%,90%,0.45)`, z - 0.2);
    }
  }
}

const MERRY_LINES = ["MERRY XMAS", "CHIP"];
const MERRY_DUR = 8.2;
const MERRY_FADE = 8.9;
const GLYPH_W = 7;
const GLYPH_H = 9;
const LETTER_GAP = 2;
const WORD_GAP = 4;
const LINE_GAP = 3;
const BANNER_MARGIN = 2;
const FONT7 = {
  M: ["##...##", "###.###", "###.###", "##.#.##", "##...##", "##...##", "##...##", "##...##", "##...##"],
  E: ["#######", "##.....", "##.....", "##.....", "######.", "##.....", "##.....", "##.....", "#######"],
  R: ["######.", "##...##", "##...##", "##...##", "######.", "##.##..", "##..##.", "##...##", "##...##"],
  Y: ["##...##", "##...##", ".##.##.", "..###..", "...#...", "...#...", "...#...", "...#...", "...#..."],
  X: ["##...##", ".##.##.", "..###..", "...#...", "..###..", ".##.##.", "##...##", "##...##", "##...##"],
  A: ["..###..", ".##.##.", "##...##", "##...##", "#######", "##...##", "##...##", "##...##", "##...##"],
  S: [".######", "##.....", "##.....", ".###...", "..###..", "....##.", ".....##", ".....##", "######."],
  C: [".######", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", "##.....", ".######"],
  H: ["##...##", "##...##", "##...##", "##...##", "#######", "##...##", "##...##", "##...##", "##...##"],
  I: ["#######", "...#...", "...#...", "...#...", "...#...", "...#...", "...#...", "...#...", "#######"],
  P: ["######.", "##...##", "##...##", "##...##", "######.", "##.....", "##.....", "##.....", "##....."],
};

function merryLineWidth(line) {
  let w = 0;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === " ") w += WORD_GAP;
    else {
      w += GLYPH_W;
      if (i < line.length - 1 && line[i + 1] !== " ") w += LETTER_GAP;
    }
  }
  return w;
}

const MERRY_W = Math.max(...MERRY_LINES.map(merryLineWidth));
const MERRY_H = MERRY_LINES.length * GLYPH_H + (MERRY_LINES.length - 1) * LINE_GAP;

function merryEase(u) {
  const p = clamp(u);
  return clamp(p + 0.68 * Math.sin(TAU * p) / TAU);
}

function merryHead(layout, u) {
  const { cx, Rmax, yB, yT, TILT } = layout;
  const p = merryEase(u);
  const turns = 1.18;
  const ang = Math.PI + 0.72 + p * turns * TAU;
  const rx = Rmax * 1.34;
  const rz = Rmax * 1.2;
  const z = rz * Math.cos(ang);
  const x = cx + rx * Math.sin(ang);
  const yMid = yT + (yB - yT) * 0.4;
  const y = yMid + z * TILT * 1.05 + Math.sin(p * TAU * 1.1) * 1.6;
  const dir = Math.cos(ang) >= 0 ? 1 : -1;
  return { x, y, z, ang, p, dir };
}

function merryStageBounds(layout) {
  const stage0 = layout.SC || 0;
  return { stage0, stage1: stage0 + PC };
}

function merryBannerLeft(layout, head) {
  const { stage0, stage1 } = merryStageBounds(layout);
  const rx = layout.Rmax * 1.34;
  const sweep = clamp((head.x - (layout.cx - rx)) / Math.max(1, 2 * rx));
  const leftMin = stage0 + BANNER_MARGIN + 1;
  const leftMax = stage1 - BANNER_MARGIN - 1 - MERRY_W;
  return Math.round(leftMin + sweep * Math.max(0, leftMax - leftMin));
}

function layoutMerryBanner(layout, head) {
  const cells = [];
  const occ = new Set();
  const left = merryBannerLeft(layout, head);
  const top = Math.round(head.y - MERRY_H / 2);
  for (let li = 0; li < MERRY_LINES.length; li++) {
    const line = MERRY_LINES[li];
    const lineW = merryLineWidth(line);
    let cursor = left + Math.round((MERRY_W - lineW) / 2);
    const rowTop = top + li * (GLYPH_H + LINE_GAP);
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === " ") {
        cursor += WORD_GAP;
        continue;
      }
      const glyph = FONT7[ch];
      for (let r = 0; r < GLYPH_H; r++) {
        for (let c = 0; c < GLYPH_W; c++) {
          if (glyph[r][c] !== "#") continue;
          const x = cursor + c;
          const y = rowTop + r;
          cells.push({ x, y, ch });
          occ.add(x + "," + y);
        }
      }
      cursor += GLYPH_W;
      if (i < line.length - 1 && line[i + 1] !== " ") cursor += LETTER_GAP;
    }
  }
  for (const cell of cells) {
    const edge = !occ.has(cell.x + 1 + "," + cell.y) || !occ.has(cell.x - 1 + "," + cell.y) || !occ.has(cell.x + "," + (cell.y + 1)) || !occ.has(cell.x + "," + (cell.y - 1));
    cell.glyph = edge ? "#" : "@";
    cell.edge = edge;
  }
  return { cells, occ, left, top, width: MERRY_W, height: MERRY_H };
}

function computeMerry(layout, state) {
  const age = (state.now - (state.cometAt || -1e9)) / 1000;
  state.merryFront = 0;
  state.merry = null;
  if (age < 0 || age > MERRY_FADE) return;
  const u = age / MERRY_DUR;
  const fade = age < 0.18 ? age / 0.18 : age > 7.7 ? Math.max(0, 1 - (age - 7.7) / 1.2) : 1;
  if (fade <= 0) return;
  const head = merryHead(layout, Math.min(1.08, u));
  const banner = layoutMerryBanner(layout, head);
  const front = clamp((head.z + layout.Rmax * 0.18) / (layout.Rmax * 0.42));
  const leadX = banner.left + banner.width + 10;
  const leadY = banner.top - 4;
  state.merry = { age, u, fade, head, banner, front, leadX, leadY };
  state.merryFront = front * fade;
  if (state.merryFront < 0.08) return;
  const { COLS, ROWS } = layout;
  const n = COLS * ROWS;
  if (!state.cd || state.cd.length !== n) state.cd = new Float32Array(n);
  for (let y = banner.top - BANNER_MARGIN - 1; y <= banner.top + banner.height + BANNER_MARGIN; y++) {
    for (let x = banner.left - BANNER_MARGIN - 1; x <= banner.left + banner.width + BANNER_MARGIN; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      const dx = x < banner.left ? banner.left - x : x > banner.left + banner.width - 1 ? x - (banner.left + banner.width - 1) : 0;
      const dy = y < banner.top ? banner.top - y : y > banner.top + banner.height - 1 ? y - (banner.top + banner.height - 1) : 0;
      const d = Math.hypot(dx, dy);
      const k = y * COLS + x;
      if (d < state.cd[k]) state.cd[k] = d;
    }
  }
}

function merryBannerVisible(state) {
  const merry = state.merry;
  return merry && merry.front >= 0.12;
}

function wipeMerryMargin(grid, layout, banner) {
  const { COLS, ROWS } = layout;
  const haloZ = 90;
  for (let y = banner.top - BANNER_MARGIN; y <= banner.top + banner.height - 1 + BANNER_MARGIN; y++) {
    for (let x = banner.left - BANNER_MARGIN; x <= banner.left + banner.width - 1 + BANNER_MARGIN; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) continue;
      if (banner.occ.has(x + "," + y)) continue;
      grid.wipe(x, y, haloZ);
    }
  }
}

function paintMerryLetters(grid, banner, fade, front) {
  const a = Math.max(0.72, fade * front);
  const letterZ = 96;
  for (const cell of banner.cells) {
    grid.put(cell.x, cell.y, cell.edge ? "#" : "@", hsl(48, 100, cell.edge ? 94 : 98, a), letterZ);
  }
}

function stampMerryBanner(grid, layout, state) {
  if (!merryBannerVisible(state)) return;
  const { fade, banner, front } = state.merry;
  wipeMerryMargin(grid, layout, banner);
  paintMerryLetters(grid, banner, fade, front);
}

function drawMerryComet(grid, layout, world, state, glows) {
  const merry = state.merry;
  if (!merry) return;
  const { fade, head, banner, front, leadX, leadY } = merry;
  const hue = 46;
  const behind = head.z < 0;
  const showBanner = front >= 0.12;
  const hx = showBanner ? leadX : head.x;
  const hy = showBanner ? leadY : head.y;
  const headZ = behind && !showBanner ? head.z + 1.4 : 92;
  const tw = 0.62 + 0.38 * Math.sin(state.clock * 14);
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -3; dx <= 3; dx++) {
      if (Math.abs(dx) + Math.abs(dy) * 1.4 > 3.4) continue;
      const core = dx === 0 && dy === 0;
      grid.put(
        hx + dx,
        hy + dy,
        core ? "@" : Math.abs(dx) + Math.abs(dy) < 2 ? "*" : "+",
        core ? `hsla(48,96%,98%,${fade.toFixed(3)})` : `hsla(${hue},92%,${86 - Math.abs(dx) * 4}%,${(fade * tw).toFixed(3)})`,
        headZ
      );
    }
  }
  for (let d = 1; d <= 6; d++) {
    const aa = (1 - d / 7) * fade * tw;
    grid.put(hx + d + 2, hy, d < 3 ? "-" : ".", `hsla(46,90%,92%,${aa.toFixed(3)})`, headZ - 0.2);
    grid.put(hx - d - 2, hy, d < 3 ? "-" : ".", `hsla(46,90%,92%,${aa.toFixed(3)})`, headZ - 0.2);
    if (d <= 4) {
      grid.put(hx, hy - 1 - d, d < 3 ? "|" : ":", `hsla(46,88%,90%,${aa.toFixed(3)})`, headZ - 0.2);
      grid.put(hx, hy + 1 + d, d < 3 ? "|" : ":", `hsla(46,88%,90%,${aa.toFixed(3)})`, headZ - 0.2);
    }
  }
  glows.push({ x: hx, y: hy, hue, a: 1.55 * fade, rad: 10 });
  if (showBanner && (Math.abs(hx - head.x) > 2 || Math.abs(hy - head.y) > 2)) {
    grid.put(head.x, head.y, "*", `hsla(46,90%,92%,${(0.7 * fade).toFixed(3)})`, head.z < 0 ? head.z + 1.2 : 83);
  }

  const tailDir = head.dir;
  for (let j = 1; j <= 36; j++) {
    const lagU = Math.max(0, merry.u - j * 0.012);
    const pose = merryHead(layout, lagU);
    const ageT = j / 36;
    const ch = ageT < 0.22 ? "*" : ageT < 0.5 ? "+" : ageT < 0.78 ? ":" : ".";
    const z = pose.z < 0 ? pose.z + 1.1 : 84 - ageT * 4;
    const wobble = Math.sin(state.clock * 9 + j) * ageT * 1.4;
    grid.put(
      pose.x - tailDir * ageT * 1.2,
      pose.y + wobble,
      ch,
      `hsla(${46 + (j % 5)},88%,${90 - ageT * 14}%,${((1 - ageT) * 0.92 * fade).toFixed(3)})`,
      z
    );
  }

  if (front < 0.12) return;

  wipeMerryMargin(grid, layout, banner);
  paintMerryLetters(grid, banner, fade, front);
}

function drawComets(grid, layout, world, t, wv, glows) {
  if (wv <= 0 || t >= TL.wave[1] + 0.05) return;
  const { cx, Rmax, yB, TH, TILT, AR, floorRow } = layout;
  const tail = clamp(1 - (wv - 0.9) / 0.1);
  const NTL = 110;
  for (let hd = 0; hd < 2; hd++) {
    for (let j = 0; j < NTL; j++) {
      const w2 = wv - j * 0.0032;
      if (w2 <= 0) continue;
      const age = j / NTL;
      const f2 = 1 - w2 * HC;
      if (f2 < -0.1) continue;
      const ph2 = 0.6 + w2 * WT * TAU + hd * Math.PI;
      const h1 = hash(j, hd, 3);
      const h2 = hash(j, hd, 8);
      const loose = Math.max(0, (age - 0.42) / 0.58);
      const r = (world.treeR(Math.max(0, f2)) * 1.1 + 0.05 + loose * (0.05 + 0.25 * h1)) * Rmax;
      const z = r * Math.cos(ph2);
      const x = cx + r * Math.sin(ph2) + (h2 - 0.5) * loose * 6;
      const y = yB - Math.max(-0.05, f2) * TH + z * TILT + world.treeR(Math.max(0, f2)) * Rmax * AR * 0.2 + loose * loose * (3 + 10 * h1) + (h1 - 0.5) * loose * 3;
      const a = (1 - 0.85 * age) * tail * (z < 0 ? 0.5 : 1);
      const hue = (t * 150 + hd * 180 - j * 3.4 + 720) % 360;
      if (j === 0) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (Math.abs(dx) + Math.abs(dy) * 2 < 3.6) {
              grid.put(x + dx, y + dy, "@", dx === 0 && dy === 0 ? "#ffffff" : `hsla(${hue | 0},100%,${70 - 3 * Math.abs(dx)}%,${tail.toFixed(3)})`, z + 3.5);
            }
          }
        }
        const tw2 = 0.6 + 0.4 * Math.sin(t * 16 + hd * 2);
        for (let d = 1; d <= 5; d++) {
          const aa = (1 - d / 6) * tail * tw2;
          grid.put(x + 3 + d, y, "-", `hsla(${hue | 0},100%,74%,${aa.toFixed(3)})`, z + 3.4);
          grid.put(x - 3 - d, y, "-", `hsla(${hue | 0},100%,74%,${aa.toFixed(3)})`, z + 3.4);
          if (d <= 3) {
            grid.put(x, y - 1 - d, "|", `hsla(${hue | 0},100%,74%,${aa.toFixed(3)})`, z + 3.4);
            grid.put(x, y + 1 + d, "|", `hsla(${hue | 0},100%,74%,${aa.toFixed(3)})`, z + 3.4);
          }
        }
        glows.push({ x, y, hue, a: 1.3 * tail, rad: 6.5 });
      } else {
        grid.put(x, y, age < 0.14 ? "#" : age < 0.42 ? "*" : age < 0.75 ? "+" : ".", `hsla(${hue | 0},100%,${(age < 0.42 ? 66 : 82 - age * 8) | 0}%,${(a * 0.9).toFixed(3)})`, z + 2.5);
        if (age < 0.2) grid.put(x, y + (j % 2 ? 1 : -1), "#", `hsla(${hue | 0},100%,62%,${(a * 0.75).toFixed(3)})`, z + 2.4);
      }
    }
  }
  if (wv > 0.92 && tail > 0) glows.push({ x: cx, y: floorRow, hue: 46, a: 0.9 * tail * clamp((wv - 0.92) / 0.08), rad: PC * 0.28 });
}

function drawStar(grid, layout, t, glows) {
  const stIn = span(t, TL.star[0], TL.star[1]);
  if (stIn <= 0) return;
  const { cx, yT, AR } = layout;
  const sy = Math.floor(yT) - 3;
  const dot = easeOut(span(stIn, 0, 0.3));
  const open = easeOut(span(stIn, 0.22, 1));
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.5);
  const glint = Math.exp(-Math.pow(((t % 3.6) - 0.5) / 0.22, 2)) * open;
  const Lh = (20 + pulse * 3.2 + glint * 4.4) * open;
  const SC = (l2, a2) => `hsla(44,70%,${l2 | 0}%,${a2.toFixed(3)})`;
  for (let k = 0; k < 8; k++) {
    const an = (k * TAU) / 8;
    const dx = Math.cos(an);
    const dy = Math.sin(an);
    const L = k % 2 ? Lh * 0.55 : Lh;
    const ch = k % 4 === 0 ? "-" : k % 4 === 2 ? "|" : k === 1 || k === 5 ? "\\" : "/";
    for (let d = 1; d <= L; d += 0.45) {
      grid.put(cx + dx * d, sy + 0.5 + dy * d * AR, d > L * 0.75 ? (k % 4 === 0 ? "." : ":") : ch, SC(82 - 10 * d / L, (1 - 0.5 * d / L) * (0.9 + 0.1 * Math.sin(d * 0.9 - t * 2.2))), 70);
    }
  }
  for (let k = 0; k < 8; k++) {
    const an = (k * TAU) / 8 + TAU / 16 + t * 0.22;
    const L = Lh * 0.42;
    for (let d = 1.4; d <= L; d += 0.5) {
      grid.put(cx + Math.cos(an) * d, sy + 0.5 + Math.sin(an) * d * AR, d > L * 0.7 ? "." : ":", SC(80, 0.78 - 0.5 * d / L), 69);
    }
  }
  const core = open > 0.6 ? ["   ###   ", " ##@@@## ", "##@@@@@##", " ##@@@## ", "   ###   "] : dot > 0.5 ? ["  ###  ", " #@@@# ", "  ###  "] : ["#@#"];
  core.forEach((row, i, arr) => {
    [...row].forEach((ch, j) => {
      if (ch !== " ") grid.put(cx - row.length / 2 + j, sy - (arr.length >> 1) + i, ch, ch === "@" ? `hsla(46,64%,${(90 + 6 * pulse) | 0}%,${dot.toFixed(3)})` : SC(72 + 6 * pulse + 6 * glint, dot), 71);
    });
  });
  for (let k = 0; k < 28; k++) {
    const an = (k * TAU) / 28 - t * 0.55;
    const R5 = 15 + Math.sin(t * 1.3 + k) * 1.1;
    const tw = 0.5 + 0.5 * Math.sin(t * 2.2 + k * 1.7);
    if (tw > 0.22) grid.put(cx + Math.cos(an) * R5 * open, sy + 0.5 + Math.sin(an) * R5 * AR * open, tw > 0.82 ? "*" : "+", `hsla(${hueOf(k / 28)},74%,88%,${(tw * open).toFixed(3)})`, 68);
  }
  glows.push({ x: cx, y: sy + 0.5, hue: 46, a: (0.55 + 0.2 * pulse + 0.25 * glint) * dot, rad: 7 + 9 * open + pulse * 1.4 });
}

function drawDeer(grid, layout, state, t, glows) {
  const dg = state.deerG || 0;
  if (dg <= 0) return;
  const { COLS, ROWS } = layout;
  const n = COLS * ROWS;
  for (let k = 0; k < n; k++) {
    if (state.dd[k] >= 0) continue;
    const x = k % COLS;
    const y = (k / COLS) | 0;
    const depth = -state.dd[k];
    const h = hash(x, y, 9);
    const tw = hash(x, y, Math.floor(t * 6));
    if (depth < 1.2) {
      grid.put(x, y, tw < 0.1 ? "*" : pick("@@#@8", h), "#ffffff", 60);
      glows.push({ x, y, hue: -1, a: 0.85, rad: 1.3 });
    } else if (h < 0.9 || tw < 0.14) {
      grid.put(x, y, tw < 0.14 ? "*" : pick("+*x:*+", h * 7), `rgba(226,240,255,${(0.7 + 0.3 * tw).toFixed(3)})`, 60);
      glows.push({ x, y, hue: -1, a: 0.3, rad: 1.3 });
    }
  }
  if (dg < 1) glows.push({ x: state.dox, y: state.doy - 2, hue: -1, a: (1 - dg) * 2.5, rad: 10 * dg + 2 });
}
