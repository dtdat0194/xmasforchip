export const TAU = Math.PI * 2;

export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export const span = (t, a, b) => clamp((t - a) / (b - a));

export const easeOut = (t) => {
  t = clamp(t);
  return 1 - Math.pow(1 - t, 3);
};

export const easeInOut15 = (t) => {
  t = clamp(t);
  return t < 0.5 ? 0.5 * Math.pow(2 * t, 1.5) : 1 - 0.5 * Math.pow(2 * (1 - t), 1.5);
};

export const easeBack = (t) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.70158;
  const u = t - 1;
  return 1 + (c + 1) * u * u * u + c * u * u;
};

export const hash = (a, b, c) => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

export const pick = (s, k) => s[Math.floor(k * s.length) % s.length];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gauss(rnd) {
  return (rnd() + rnd() + rnd() + rnd() - 2) * 0.87;
}

export function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}

const HUES = [318, 282, 228, 190, 150, 56, 38, 56, 150, 190, 228, 282, 318];

export function hueOf(c) {
  c = ((c % 1) + 1) % 1 * 12;
  const i = Math.floor(c);
  const h = HUES[i] + (HUES[i + 1] - HUES[i]) * (c - i);
  return Math.round((h + 360) % 360);
}

export const isWarm = (h) => h > 26 && h < 80;

export const goldHue = (h) => (isWarm(h) ? Math.round(38 + (h - 26) * 0.22) : h);

const colorCache = new Map();

export function hsl(h, s, l, a = 1) {
  const key = `${h | 0}|${s | 0}|${l | 0}|${(a * 100) | 0}`;
  let v = colorCache.get(key);
  if (!v) {
    v = a >= 0.999 ? `hsl(${h | 0},${s | 0}%,${l | 0}%)` : `hsla(${h | 0},${s | 0}%,${l | 0}%,${a.toFixed(3)})`;
    colorCache.set(key, v);
  }
  return v;
}

export function rgba(r, g, b, a) {
  return `rgba(${r},${g},${b},${a.toFixed(3)})`;
}
