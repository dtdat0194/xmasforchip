const RAMP = " .:-=+*#%@";

const sample = document.createElement("canvas");
const sctx = sample.getContext("2d", { willReadFrequently: true });

function lum(r, g, b) {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export function imageToAscii(img, cols, rows) {
  const w = Math.max(1, cols);
  const h = Math.max(1, rows);
  sample.width = w;
  sample.height = h;
  sctx.drawImage(img, 0, 0, w, h);
  const data = sctx.getImageData(0, 0, w, h).data;
  const cells = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3] / 255;
      const L = lum(r, g, b) * a;
      const idx = Math.min(RAMP.length - 1, Math.floor(L * (RAMP.length - 0.001)));
      const ch = RAMP[idx];
      const boost = 0.55 + 0.45 * L;
      cells.push({
        x,
        y,
        ch: ch === " " ? "." : ch,
        color: `rgba(${Math.min(255, r * boost + 30) | 0},${Math.min(255, g * boost + 24) | 0},${Math.min(255, b * boost + 18) | 0},${(0.35 + 0.65 * L).toFixed(3)})`,
        lum: L,
      });
    }
  }
  return cells;
}

export function placeholderArt(cols, rows, seed) {
  const cells = [];
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2 + 0.4;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const nx = (x - cx) / (cols * 0.34);
      const ny = (cy - y) / (rows * 0.38);
      const heart = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
      const hill = Math.sin(x * 0.35 + seed) * 0.18 + Math.sin(x * 0.11 + seed * 2) * 0.12;
      const ground = y / rows > 0.62 + hill;
      const skyBand = y / rows;
      let ch = " ";
      let color = "rgba(159,212,232,0.25)";
      if (heart < 0 && y > 1 && y < rows - 2) {
        const edge = heart > -0.22;
        ch = edge ? "+" : (x + y + seed) % 3 === 0 ? "*" : ".";
        color = edge ? "rgba(232,160,176,0.98)" : "rgba(240,213,154,0.88)";
      } else if (ground) {
        ch = (x + y + seed) % 3 === 0 ? "," : ".";
        color = "rgba(164,214,186,0.55)";
      } else if (skyBand < 0.28 && (x * 3 + y * 7 + seed) % 11 === 0) {
        ch = (x + seed) % 2 ? "*" : "'";
        color = "rgba(246,239,228,0.7)";
      } else if ((x + y * 2 + seed) % 17 === 0) {
        ch = ".";
        color = "rgba(159,212,232,0.35)";
      }
      if (ch !== " ") cells.push({ x, y, ch, color, lum: 0.6 });
    }
  }
  return cells;
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image failed"));
    img.src = src;
  });
}
