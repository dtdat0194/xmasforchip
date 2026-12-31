export const FONT = '"JetBrains Mono", "IBM Plex Mono", ui-monospace, Menlo, Consolas, monospace';

export function createLayout(canvas, glyphCanvas) {
  const state = {
    W: 0,
    H: 0,
    DPR: 1,
    CW: 8,
    CH: 13,
    COLS: 50,
    ROWS: 40,
    CX0: 0,
    contentCols: 50,
    contentX: 0,
  };

  function layout() {
    const ctx = canvas.getContext("2d");
    const gctx = glyphCanvas.getContext("2d");
    state.DPR = Math.min(window.devicePixelRatio || 1, 2);
    state.W = window.innerWidth || 390;
    state.H = window.innerHeight || 844;

    const portrait = state.H >= state.W;
    let cols;
    // Phone: fewer columns so body glyphs land around 12px on a 390px screen.
    if (state.W <= 430) cols = 36;
    else if (portrait) cols = Math.max(36, Math.min(48, Math.round(state.W / 11)));
    else cols = Math.max(80, Math.min(120, Math.round(state.W / 12)));

    state.COLS = cols;
    state.CW = state.W / cols;
    state.CH = portrait ? state.CW * 1.58 : Math.min(state.CW * 1.42, state.H / 56);
    state.ROWS = Math.max(24, Math.floor(state.H / state.CH));
    state.contentCols = portrait ? cols : Math.min(cols, 68);
    state.contentX = Math.floor((cols - state.contentCols) / 2);
    state.CX0 = 0;
    // HUD sits in the top and bottom bands; scene content stays inside these.
    state.safeTop = Math.max(3, Math.ceil(36 / state.CH));
    state.safeBottom = Math.max(3, Math.ceil(40 / state.CH));
    state.fontPx = Math.max(7, Math.min(state.CH * 0.86, state.CW * 1.22));

    for (const c of [canvas, glyphCanvas]) {
      c.width = Math.max(1, Math.floor(state.W * state.DPR));
      c.height = Math.max(1, Math.floor(state.H * state.DPR));
    }
    canvas.style.width = state.W + "px";
    canvas.style.height = state.H + "px";
    ctx.setTransform(state.DPR, 0, 0, state.DPR, 0, 0);
    gctx.setTransform(state.DPR, 0, 0, state.DPR, 0, 0);
  }

  layout();
  window.addEventListener("resize", layout);
  return state;
}

export function createGrid() {
  let cols = 0;
  let rows = 0;
  let n = 0;
  let chars = [];
  let colors = [];
  let depth = new Float32Array(0);
  const bloom = document.createElement("canvas");
  const bctx = bloom.getContext("2d");
  let bgKey = "";
  let bgGrad = null;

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

  function put(x, y, ch, color, z = 0) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows || !ch) return;
    const k = y * cols + x;
    if (z < depth[k]) return;
    depth[k] = z;
    chars[k] = ch;
    colors[k] = color;
  }

  function wipe(x, y, z = 50) {
    x = Math.floor(x);
    y = Math.floor(y);
    if (x < 0 || y < 0 || x >= cols || y >= rows) return;
    const k = y * cols + x;
    if (z < depth[k]) return;
    depth[k] = z;
    chars[k] = "";
    colors[k] = "";
  }

  function wipeRect(x0, y0, x1, y1, z = 50) {
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) wipe(x, y, z);
    }
  }

  function text(x, y, str, color, z = 20) {
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      if (s[i] !== " ") put(x + i, y, s[i], color, z);
    }
  }

  function textCenter(colsN, y, str, color, z = 20) {
    const s = String(str);
    const x = Math.floor((colsN - s.length) / 2);
    text(x, y, s, color, z);
    return x;
  }

  function paint(ctx, gctx, glyphCanvas, layout, bloomPass = true) {
    const { W, H, DPR, CW, CH, COLS } = layout;
    const key = W + "x" + H + "x" + DPR;
    if (bgKey !== key) {
      bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#070b18");
      bgGrad.addColorStop(0.42, "#101428");
      bgGrad.addColorStop(0.78, "#1a1430");
      bgGrad.addColorStop(1, "#2a1830");
      bgKey = key;
    }

    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.filter = "none";
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    gctx.clearRect(0, 0, W, H);
    const fontPx = layout.fontPx || Math.max(7, Math.min(CH * 0.86, CW * 1.22));
    gctx.font = `600 ${fontPx}px ${FONT}`;
    gctx.textBaseline = "middle";
    gctx.textAlign = "center";
    for (let k = 0; k < n; k++) {
      if (!chars[k]) continue;
      gctx.fillStyle = colors[k];
      gctx.fillText(chars[k], (k % COLS) * CW + CW / 2, ((k / COLS) | 0) * CH + CH / 2);
    }
    ctx.drawImage(glyphCanvas, 0, 0, W, H);

    if (bloomPass) {
      const scale = 0.38;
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
      bctx.filter = `blur(${Math.max(1, Math.round(W * 0.005 * scale))}px)`;
      bctx.drawImage(glyphCanvas, 0, 0, bw, bh);
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 0.4;
      ctx.drawImage(bloom, 0, 0, W, H);
      bctx.clearRect(0, 0, bw, bh);
      bctx.filter = `blur(${Math.max(2, Math.round(W * 0.016 * scale))}px)`;
      bctx.drawImage(glyphCanvas, 0, 0, bw, bh);
      ctx.globalAlpha = 0.14;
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
    wipeRect,
    text,
    textCenter,
    paint,
    get cols() { return cols; },
    get rows() { return rows; },
    get chars() { return chars; },
    get colors() { return colors; },
  };
}

export function hash(a, b, c) {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

export function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

export function rgba(r, g, b, a) {
  return `rgba(${r | 0},${g | 0},${b | 0},${clamp(a, 0, 1).toFixed(3)})`;
}

export const PAL = {
  gold: (a = 1) => rgba(240, 213, 154, a),
  warm: (a = 1) => rgba(246, 239, 228, a),
  rose: (a = 1) => rgba(232, 160, 176, a),
  ice: (a = 1) => rgba(159, 212, 232, a),
  dim: (a = 1) => rgba(168, 176, 196, a),
  plum: (a = 1) => rgba(92, 64, 110, a),
  peach: (a = 1) => rgba(242, 184, 140, a),
  mint: (a = 1) => rgba(164, 214, 186, a),
};
