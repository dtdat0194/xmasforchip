import { FONT } from "./layout.js";
import { hash } from "./math.js";

export function createGrid() {
  let cols = 0;
  let rows = 0;
  let n = 0;
  let chars = [];
  let colors = [];
  let depth = new Float32Array(0);
  const bloom = document.createElement("canvas");
  const bctx = bloom.getContext("2d");
  const bgCanvas = document.createElement("canvas");
  const bgCtx = bgCanvas.getContext("2d");
  let bgKey = "";

  function resize(c, r) {
    if (c === cols && r === rows) return;
    cols = c;
    rows = r;
    n = cols * rows;
    chars = new Array(n);
    colors = new Array(n);
    depth = new Float32Array(n);
  }

  function clear() {
    chars.fill("");
    colors.fill("");
    depth.fill(-1e9);
  }

  function put(x, y, ch, color, z) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const k = y * cols + x;
    if (z < depth[k]) return;
    depth[k] = z;
    chars[k] = ch;
    colors[k] = color;
  }

  function wipe(x, y, z) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const k = y * cols + x;
    if (z < depth[k]) return;
    depth[k] = z;
    chars[k] = "";
    colors[k] = "";
  }

  function occupied(x, y) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return true;
    return !!chars[y * cols + x];
  }

  function halo(sources, t, AR) {
    const tq = Math.floor(t * 9);
    for (const src of sources) {
      const rad = src.rad;
      if (!rad || rad < 3.5 || src.a < 0.12) continue;
      const ry = rad * AR;
      const x0 = Math.max(0, Math.floor(src.x - rad));
      const x1 = Math.min(cols - 1, Math.ceil(src.x + rad));
      const y0 = Math.max(0, Math.floor(src.y - ry));
      const y1 = Math.min(rows - 1, Math.ceil(src.y + ry));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const k = y * cols + x;
          if (chars[k]) continue;
          const d = Math.hypot((x + 0.5 - src.x) / rad, (y + 0.5 - src.y) / ry);
          if (d >= 1) continue;
          const pr = Math.min(1, src.a) * Math.pow(1 - d, 1.6) * 0.75;
          if (hash(x, y, tq) > pr) continue;
          chars[k] = d < 0.35 ? "+" : d < 0.65 ? ":" : ".";
          const alpha = 0.5 + 0.5 * (1 - d);
          colors[k] = src.hue < 0
            ? `rgba(255,255,255,${alpha.toFixed(3)})`
            : `hsla(${src.hue | 0},100%,${(78 + 14 * (1 - d)) | 0}%,${alpha.toFixed(3)})`;
        }
      }
    }
  }

  function paint(ctx, octx, offscreen, layout, bloomPass = true) {
    const { W, H, PW, GX0, CW, CH, COLS, ROWS } = layout;
    const key = W + "x" + H + "x" + layout.DPR;
    if (bgKey !== key) {
      bgCanvas.width = Math.max(1, Math.floor(W * layout.DPR));
      bgCanvas.height = Math.max(1, Math.floor(H * layout.DPR));
      bgCtx.setTransform(layout.DPR, 0, 0, layout.DPR, 0, 0);
      const bg = bgCtx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#323a47");
      bg.addColorStop(0.55, "#394250");
      bg.addColorStop(0.86, "#4b5463");
      bg.addColorStop(1, "#666e7d");
      bgCtx.fillStyle = bg;
      bgCtx.fillRect(0, 0, W, H);
      bgKey = key;
    }
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    ctx.drawImage(bgCanvas, 0, 0, W, H);

    octx.clearRect(0, 0, W, H);
    octx.font = `bold ${Math.max(6, CH * 0.95)}px ${FONT}`;
    octx.textBaseline = "middle";
    octx.textAlign = "center";
    for (let k = 0; k < n; k++) {
      if (!chars[k]) continue;
      octx.fillStyle = colors[k];
      octx.fillText(chars[k], GX0 + (k % COLS) * CW + CW / 2, ((k / COLS) | 0) * CH + CH / 2);
    }
    ctx.drawImage(offscreen, 0, 0, W, H);
    if (bloomPass) {
      const scale = 0.35;
      const bw = Math.max(1, Math.round(W * scale));
      const bh = Math.max(1, Math.round(H * scale));
      if (bloom.width !== bw || bloom.height !== bh) {
        bloom.width = bw;
        bloom.height = bh;
      }
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.globalCompositeOperation = "source-over";
      bctx.globalAlpha = 1;
      bctx.filter = "none";
      bctx.clearRect(0, 0, bw, bh);
      bctx.filter = `blur(${Math.max(1, Math.round(PW * 0.006 * scale))}px)`;
      bctx.drawImage(offscreen, 0, 0, bw, bh);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.4;
      ctx.drawImage(bloom, 0, 0, W, H);
      bctx.clearRect(0, 0, bw, bh);
      bctx.filter = `blur(${Math.max(2, Math.round(PW * 0.02 * scale))}px)`;
      bctx.drawImage(offscreen, 0, 0, bw, bh);
      ctx.globalAlpha = 0.12;
      ctx.drawImage(bloom, 0, 0, W, H);
      bctx.filter = "none";
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }
  }

  return {
    resize,
    clear,
    put,
    wipe,
    occupied,
    halo,
    paint,
    get cols() { return cols; },
    get rows() { return rows; },
    get chars() { return chars; },
    get colors() { return colors; },
    get depth() { return depth; },
  };
}
