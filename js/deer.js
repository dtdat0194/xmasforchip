import { TAU, clamp } from "./math.js";

const E = (cx, cy, rx, ry, r) => ({ e: 1, cx, cy, rx, ry, c: Math.cos(r), s: Math.sin(r) });
const C = (ax, ay, bx, by, ra, rb = ra) => ({ e: 0, ax, ay, bx, by, ra, rb });
const AT = 0.03;
const AT2 = 0.023;

const DEER = [
  E(0.0, -0.01, 0.44, 0.165, -0.14),
  E(0.27, -0.08, 0.215, 0.255, -0.45),
  E(-0.34, 0.0, 0.2, 0.21, 0.18),
  C(0.3, -0.12, 0.34, -0.36, 0.155, 0.105),
  C(0.34, -0.36, 0.32, -0.57, 0.105, 0.078),
  E(0.42, -0.65, 0.15, 0.1, 0.12),
  C(0.48, -0.63, 0.67, -0.56, 0.08, 0.05),
  C(0.34, -0.72, 0.21, -0.85, 0.052, 0.022),
  C(-0.5, -0.1, -0.68, -0.28, 0.065, 0.032),
  C(0.57, -0.6, 0.5, -0.82, AT),
  C(0.5, -0.82, 0.4, -0.98, AT, AT2),
  C(0.4, -0.98, 0.26, -1.08, AT2, 0.016),
  C(0.5, -0.82, 0.61, -0.96, AT2, 0.016),
  C(0.4, -0.98, 0.45, -1.16, AT2, 0.016),
  C(0.33, -1.03, 0.27, -1.2, AT2, 0.016),
  C(0.61, -0.6, 0.64, -0.84, AT),
  C(0.64, -0.84, 0.59, -1.02, AT, AT2),
  C(0.59, -1.02, 0.49, -1.14, AT2, 0.016),
  C(0.64, -0.84, 0.77, -0.93, AT2, 0.016),
  C(0.59, -1.02, 0.68, -1.15, AT2, 0.016),
];

DEER.slice(9).forEach((p) => {
  for (const [kx, ky] of [["ax", "ay"], ["bx", "by"]]) {
    p[kx] = 0.37 + (p[kx] - 0.59) * 1.1;
    p[ky] = -0.71 + (p[ky] + 0.6) * 1.1;
  }
});

const KF = {
  1: [[0.5, 0.95], [1.35, 1.62], [2.0, 1.85], [1.15, 2.75]],
  0: [[1.25, 0.95], [1.95, 1.3], [2.55, 2.25], [2.05, 0.85]],
};

const LEGS = [
  { hip: [0.3, 0.07], l: [0.28, 0.29], r: 0.074, off: 0, front: 1 },
  { hip: [0.21, 0.09], l: [0.28, 0.29], r: 0.066, off: 0.5, front: 1 },
  { hip: [-0.38, 0.07], l: [0.33, 0.36], r: 0.1, off: 0.5, front: 0 },
  { hip: [-0.3, 0.09], l: [0.33, 0.36], r: 0.088, off: 0, front: 0 },
];

export function deerPrims(ph) {
  const nx = 0.022 * Math.sin(ph * TAU * 2);
  const ny = 0.02 * Math.cos(ph * TAU * 2 + 0.5);
  const tw = 0.05 * Math.sin(ph * TAU * 2 + 1);
  const out = DEER.map((p, i) => {
    if (i === 4) return { ...p, bx: p.bx + nx, by: p.by + ny };
    if (i === 8) return { ...p, bx: p.bx + tw * 0.4, by: p.by + tw };
    if (i >= 5 && i !== 8) {
      return p.e
        ? { ...p, cx: p.cx + nx, cy: p.cy + ny }
        : { ...p, ax: p.ax + nx, ay: p.ay + ny, bx: p.bx + nx, by: p.by + ny };
    }
    return p;
  });
  for (const L of LEGS) {
    const x4 = ((ph + L.off) % 1) * 4;
    const i = Math.floor(x4) % 4;
    const f = x4 - Math.floor(x4);
    const sm = f * f * (3 - 2 * f);
    const K = KF[L.front];
    const A = K[i];
    const B = K[(i + 1) % 4];
    const a1 = A[0] + (B[0] - A[0]) * sm;
    const a2 = A[1] + (B[1] - A[1]) * sm;
    const [hx, hy] = L.hip;
    const kx = hx + Math.cos(a1) * L.l[0];
    const ky = hy + Math.sin(a1) * L.l[0];
    out.push(C(hx, hy, kx, ky, L.r, L.r * 0.62));
    out.push(C(kx, ky, kx + Math.cos(a2) * L.l[1], ky + Math.sin(a2) * L.l[1], L.r * 0.56, L.r * 0.4));
  }
  return out;
}

export function sdf(P, px, py) {
  let d = 9;
  for (const p of P) {
    let v;
    if (p.e) {
      const qx = (px - p.cx) * p.c + (py - p.cy) * p.s;
      const qy = -(px - p.cx) * p.s + (py - p.cy) * p.c;
      v = (Math.hypot(qx / p.rx, qy / p.ry) - 1) * Math.min(p.rx, p.ry);
    } else {
      const vx = p.bx - p.ax;
      const vy = p.by - p.ay;
      const u = clamp(((px - p.ax) * vx + (py - p.ay) * vy) / (vx * vx + vy * vy));
      v = Math.hypot(px - p.ax - vx * u, py - p.ay - vy * u) - (p.ra + (p.rb - p.ra) * u);
    }
    if (v < d) d = v;
  }
  return d;
}
