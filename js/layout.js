export const PC = 124;
export const FONT = 'bold Menlo, Consolas, "DejaVu Sans Mono", monospace';

export function createLayout(canvas, offscreen) {
  const state = {
    W: 0,
    H: 0,
    DPR: 1,
    PW: 0,
    X0: 0,
    CW: 1,
    CH: 1,
    AR: 1,
    COLS: PC,
    ROWS: 10,
    SC: 0,
    GX0: 0,
    cx: PC / 2,
    Rmax: PC * 0.32,
    yB: 0,
    yT: 0,
    TH: 1,
    floorRow: 0,
    TILT: 0.1,
  };

  function layout() {
    const ctx = canvas.getContext("2d");
    const octx = offscreen.getContext("2d");
    state.DPR = Math.min(window.devicePixelRatio || 1, 2);
    state.H = window.innerHeight || 960;
    const IW = window.innerWidth || 540;
    state.PW = Math.min(IW, state.H * 9 / 16);
    state.W = IW;
    state.X0 = (state.W - state.PW) / 2;
    for (const c of [canvas, offscreen]) {
      c.width = Math.max(1, Math.floor(state.W * state.DPR));
      c.height = Math.max(1, Math.floor(state.H * state.DPR));
    }
    canvas.style.width = state.W + "px";
    canvas.style.height = state.H + "px";
    for (const c of [ctx, octx]) c.setTransform(state.DPR, 0, 0, state.DPR, 0, 0);
    state.CW = state.PW / PC;
    state.SC = Math.ceil(state.X0 / state.CW - 1e-6);
    state.COLS = PC + 2 * state.SC;
    state.GX0 = state.X0 - state.SC * state.CW;
    state.CH = state.CW * 1.62;
    state.AR = state.CW / state.CH;
    state.ROWS = state.CH > 0 ? Math.floor(state.H / state.CH) : 10;
    state.cx = state.COLS / 2;
    state.Rmax = PC * 0.355;
    state.yB = state.ROWS * 0.708;
    state.yT = state.ROWS * 0.248;
    state.TH = state.yB - state.yT;
    state.floorRow = state.ROWS * 0.832;
    state.TILT = 0.17 * state.AR;
  }

  layout();
  window.addEventListener("resize", layout);
  return state;
}
