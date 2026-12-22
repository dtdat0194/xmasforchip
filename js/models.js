import { TAU, clamp, gauss, hash, hueOf, mulberry32, angDiff } from "./math.js";

export const NP = 168000;
export const NL = 7200;
export const GN = 3200;

export const GIFTS = [
  { a: 0.5, rg: 0.9, w: 0.25, d: 0.25, h: 0.23, yaw: 0.5, body: [356, 88], rib: [46, 100] },
  { a: 1.75, rg: 1.08, w: 0.13, d: 0.13, h: 0.11, yaw: 1.1, body: [42, 96], rib: [356, 88] },
  { a: 3.0, rg: 0.88, w: 0.31, d: 0.2, h: 0.1, yaw: 0.2, body: [152, 78], rib: [46, 100] },
  { a: 4.25, rg: 1.02, w: 0.14, d: 0.14, h: 0.31, yaw: 0.9, body: [222, 84], rib: [46, 100] },
  { a: 5.5, rg: 0.92, w: 0.19, d: 0.17, h: 0.16, yaw: 1.4, body: [326, 84], rib: [50, 100] },
];

export function buildWorld(seed = 11) {
  const rnd = mulberry32(seed);
  const NT = 6;
  const THs = [];
  const TBs = [0];
  const RTs = [];
  const LEAN = [];
  const LOBES = [];
  const DIP = [];
  const CURV = [];
  const hs = [1.0, 0.92, 0.84, 0.75, 0.66, 0.6].map((v) => v * (0.9 + rnd() * 0.2));
  const sum = hs.reduce((x, y) => x + y, 0);
  const P = [1.16, 0.86, 0.67, 0.5, 0.35, 0.21];
  const lobeCounts = [13, 11, 10, 8, 7, 6];

  for (let i = 0; i < NT; i++) {
    THs.push((hs[i] / sum) * 0.97);
    TBs.push(TBs[i] + THs[i]);
    RTs.push(P[i] * (0.97 + rnd() * 0.06));
    LEAN.push([rnd() * TAU, 0.015 + rnd() * 0.035]);
    const small = clamp(1 - P[i] / 0.7);
    const nl = lobeCounts[i];
    const lobes = [];
    DIP.push(0.86 - 0.17 * small);
    CURV.push(0.16 + 0.24 * small);
    for (let k = 0; k < nl; k++) {
      lobes.push({
        a: ((k + 0.3 + rnd() * 0.4) / nl) * TAU,
        l: 0.95 - 0.05 * small + rnd() * (0.11 + 0.12 * small),
        w: (0.85 + rnd() * 0.3) * TAU / nl,
        tone: 0.72 - 0.3 * small + rnd() * (0.5 + 0.78 * small),
        frost: rnd() < 0.3 ? 0.15 : 0.6 + rnd() * 1.0,
        sag: (rnd() - 0.5) * 0.09,
      });
    }
    LOBES.push(lobes);
  }

  const rimR = (i, a) => {
    let m = DIP[i];
    for (const L of LOBES[i]) {
      const d = angDiff(a, L.a) / L.w;
      const v = L.l * (1 - CURV[i] * d * d);
      if (v > m) m = v;
    }
    return RTs[i] * m * (1 + LEAN[i][1] * Math.cos(a - LEAN[i][0]));
  };
  const ruF = (i, u) => 1 - (i === NT - 1 ? 0.93 : 0.62) * Math.pow(u, 0.9);
  const tierOf = (f) => {
    let i = 0;
    while (i < NT - 1 && f >= TBs[i + 1]) i++;
    return i;
  };
  const treeR = (f) => {
    f = Math.max(0, Math.min(0.999, f));
    const i = tierOf(f);
    return RTs[i] * ruF(i, (f - TBs[i]) / THs[i]);
  };
  const lobeAt = (i, a) => {
    let best = LOBES[i][0];
    let bd = 9;
    for (const L of LOBES[i]) {
      const d = Math.abs(angDiff(a, L.a)) / L.w;
      if (d < bd) {
        bd = d;
        best = L;
      }
    }
    return best;
  };
  const droopAt = (i, a) => 0.55 + 0.14 * Math.sin(a * 3 + i * 1.7) + lobeAt(i, a).sag * 2;
  const envAt = (f) => treeR(clamp(f, 0, 0.999));
  const envS = (f) => (envAt(f - 0.03) + envAt(f - 0.015) + envAt(f) + envAt(f + 0.015)) / 4;
  const tierW = RTs.map((r) => r * r + 0.03);
  const tierWS = tierW.reduce((x, y) => x + y, 0);
  const pickTier = () => {
    let r = rnd() * tierWS;
    for (let i = 0; i < NT; i++) {
      r -= tierW[i];
      if (r <= 0) return i;
    }
    return NT - 1;
  };

  const total = NP + NL;
  const pf = new Float32Array(total);
  const prn = new Float32Array(total);
  const pa = new Float32Array(total);
  const pyo = new Float32Array(total);
  const pao = new Float32Array(total);
  const pk = new Float32Array(total);
  const phue = new Int16Array(total);
  const phj = new Int8Array(total);
  const pfr = new Float32Array(total);
  const prim = new Float32Array(total);
  const prh = new Int16Array(total);

  for (let i = 0; i < total; i++) {
    const light = i >= NP;
    pk[i] = rnd();
    phue[i] = -1;
    if (light) {
      const ti = pickTier();
      const a = rnd() * TAU;
      const row = rnd() < 0.87 ? 0 : 1;
      const R = rimR(ti, a);
      if (hash(Math.floor((a / TAU) * (9 + ti * 2)), ti, row + 2) < 0.12) {
        pao[i] = 0.05;
        continue;
      }
      pf[i] = TBs[ti] + 0.004 + row * 0.012;
      pa[i] = a;
      prn[i] = R * (0.99 - row * 0.02 + (rnd() - 0.5) * 0.015);
      pyo[i] = droopAt(ti, a) * R * 0.42 * (row ? 0.9 : 1) - R * 0.045 + (rnd() - 0.5) * 0.006 + R * 0.04 * Math.sin(a * (5 + ti) + ti * 2 + row);
      phue[i] = row ? 46 : hueOf((a / TAU) * 2 + ti * 0.3);
      continue;
    }
    if (rnd() < 0.3) {
      const f = rnd() * 0.97;
      const ti = tierOf(f);
      const a = rnd() * TAU;
      pf[i] = f;
      pa[i] = a;
      prn[i] = Math.pow(rnd(), 0.4) * rimR(ti, a) * ruF(ti, (f - TBs[ti]) / THs[ti]) * 0.72 + 0.01;
      pyo[i] = 0.1 * treeR(f);
      pao[i] = 0.04 + rnd() * 0.16;
      phj[i] = Math.round(gauss(rnd) * 10);
      continue;
    }
    const ti = pickTier();
    const a = rnd() * TAU;
    const u = (Math.floor(rnd() * 4) + rnd() * 0.45) / 4;
    const R = rimR(ti, a) * ruF(ti, u) * (0.93 + rnd() * 0.12);
    const sgm = Math.pow(rnd(), 0.5) * 1.04;
    const r = sgm * R;
    const LB = lobeAt(ti, a);
    pf[i] = TBs[ti] + u * THs[ti] * 0.9 + (rnd() - 0.5) * 0.008;
    pa[i] = a + gauss(rnd) * 0.025;
    prn[i] = r + 0.008;
    pyo[i] = droopAt(ti, a) * Math.pow(sgm, 1.8) * R * 0.42 - (sgm > 0.75 ? Math.pow((sgm - 0.75) / 0.25, 2) * R * 0.1 * (0.5 + pk[i]) : 0) + gauss(rnd) * 0.012;
    const nStk = Math.round(4 + 21 * RTs[ti]);
    const streak = 1 - (0.2 + 0.36 * clamp(1 - RTs[ti] / 0.7)) * (0.5 - 0.5 * Math.cos(a * nStk + ti * 2.1 + u * 5));
    pao[i] = (0.2 + 0.8 * Math.pow(Math.min(1, sgm), 1.5)) * (0.4 + 0.6 * Math.pow(1 - u, 1.3)) * (u > 0.73 ? 0.28 : 1) * streak * (0.6 + rnd() * 0.5) * (sgm > 0.85 ? 1.3 : 1) * LB.tone;
    phj[i] = Math.round(gauss(rnd) * 13) + (rnd() < 0.14 ? -26 : 0);
    prim[i] = sgm > 0.975 && u < 0.13 ? Math.min(1, (sgm - 0.975) / 0.04) * (0.45 + 0.55 * rnd()) : 0;
    prh[i] = hueOf((a / TAU) * 2 + ti * 0.3);
    pfr[i] = sgm > 0.78 && u < 0.55 ? Math.pow(rnd(), 1.4) * ((sgm - 0.78) / 0.26) * 1.3 * LB.frost : rnd() < 0.04 ? 0.4 : 0;
  }

  const BAUBLE_HUES = [354, 46, 188, 312, 142, 28, 200];
  const baubles = [];
  for (let ti = 0; ti < NT; ti++) {
    const count = Math.round(3 + 4.6 * RTs[ti]);
    const n = Math.min(8, Math.max(3, count));
    for (let k = 0; k < n; k++) {
      const a = ((k + rnd() * 0.55) / n) * TAU + ti * 0.7;
      const R = rimR(ti, a);
      baubles.push({
        f: TBs[ti] + 0.008 + (k % 2) * 0.012,
        a,
        rn: R * 0.98,
        yo: droopAt(ti, a) * R * 0.42 + 0.03,
        hue: BAUBLE_HUES[(k + ti * 2) % BAUBLE_HUES.length],
        ph: rnd() * TAU,
        tA: undefined,
      });
    }
  }

  const gifts = GIFTS.map((g) => ({ ...g, w: g.w * 1.58, d: g.d * 1.58, h: g.h * 1.58, rg: g.rg * 0.98 }));
  const gN = gifts.length * GN;
  const gox = new Float32Array(gN);
  const goy = new Float32Array(gN);
  const goz = new Float32Array(gN);
  const gnx = new Float32Array(gN);
  const gnz = new Float32Array(gN);
  const gtop = new Uint8Array(gN);
  const grib = new Uint8Array(gN);
  const gk = new Float32Array(gN);
  const gsh = new Float32Array(gN);

  gifts.forEach((g, gi) => {
    g.cxg = g.rg * Math.sin(g.a);
    g.czg = g.rg * Math.cos(g.a);
    const cy = Math.cos(g.yaw);
    const sy = Math.sin(g.yaw);
    const rw = 0.15 * Math.min(g.w, g.d);
    const aT = g.w * g.d;
    const aX = g.d * g.h;
    const aZ = g.w * g.h;
    const tot = aT + 2 * aX + 2 * aZ;
    for (let j = 0; j < GN; j++) {
      const i = gi * GN + j;
      let lx;
      let ly;
      let lz;
      let nx = 0;
      let nz = 0;
      let top = 0;
      let rib = 0;
      let sh = 1;
      if (j < 140) {
        const th = rnd() * TAU;
        const rr = Math.sqrt(rnd()) * g.w * 0.3;
        const side = rnd() < 0.5 ? -1 : 1;
        lx = side * (g.w * 0.18 + rr * Math.cos(th) * 0.75);
        lz = rr * Math.sin(th) * 0.65;
        ly = g.h + 0.02 + Math.abs(rr * Math.cos(th)) * 0.55 + rnd() * 0.025;
        top = 1;
        rib = 1;
      } else {
        const q = rnd() * tot;
        if (q < aT) {
          lx = (rnd() - 0.5) * g.w;
          lz = (rnd() - 0.5) * g.d;
          ly = g.h;
          top = 1;
          rib = Math.abs(lx) < rw || Math.abs(lz) < rw ? 1 : 0;
        } else if (q < aT + 2 * aX) {
          const sd = rnd() < 0.5 ? -1 : 1;
          lx = sd * g.w / 2;
          lz = (rnd() - 0.5) * g.d;
          ly = rnd() * g.h;
          nx = sd;
          rib = Math.abs(lz) < rw ? 1 : 0;
        } else {
          const sd = rnd() < 0.5 ? -1 : 1;
          lz = sd * g.d / 2;
          lx = (rnd() - 0.5) * g.w;
          ly = rnd() * g.h;
          nz = sd;
          rib = Math.abs(lx) < rw ? 1 : 0;
        }
        if (!top && ly > g.h * 0.74 && ly < g.h * 0.8) sh = 0.6;
      }
      gox[i] = lx * cy + lz * sy;
      goz[i] = -lx * sy + lz * cy;
      goy[i] = ly;
      gnx[i] = nx * cy + nz * sy;
      gnz[i] = -nx * sy + nz * cy;
      gtop[i] = top;
      grib[i] = rib;
      gk[i] = rnd();
      gsh[i] = sh;
    }
  });

  const dust = [];
  const PAL = [330, 285, 222, 190, 140, 48, 12];
  for (let k = 0; k < 280; k++) {
    dust.push({
      f: rnd(),
      a: rnd() * TAU,
      r: 0.7 + rnd() * 0.75,
      v: 0.012 + rnd() * 0.028,
      w: 0.1 + rnd() * 0.3,
      ph: rnd() * TAU,
      hue: PAL[(rnd() * PAL.length) | 0],
    });
  }

  const snow = [];
  for (let k = 0; k < 990; k++) {
    snow.push({
      x: rnd(),
      y: rnd(),
      v: 0.015 + rnd() * 0.035,
      d: rnd(),
      bg: k < 230,
      r: (k - 230) / 760,
      on: false,
      a: 0,
      dying: false,
    });
  }

  return {
    NT, THs, TBs, RTs, LOBES, rimR, treeR, envS, droopAt, tierOf,
    pf, prn, pa, pyo, pao, pk, phue, phj, pfr, prim, prh,
    baubles, gifts, gox, goy, goz, gnx, gnz, gtop, grib, gk, gsh,
    dust, snow, PAL,
  };
}
