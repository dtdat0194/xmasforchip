/** Compact 5x7 block glyphs. `#` is ink, space is empty. */

const G = {
  " ": ["     ", "     ", "     ", "     ", "     ", "     ", "     "],
  0: [" ### ", "#   #", "#  ##", "# # #", "##  #", "#   #", " ### "],
  1: ["  #  ", " ##  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
  2: [" ### ", "#   #", "    #", "  ## ", " #   ", "#    ", "#####"],
  3: [" ### ", "#   #", "    #", "  ## ", "    #", "#   #", " ### "],
  4: ["   # ", "  ## ", " # # ", "#  # ", "#####", "   # ", "   # "],
  5: ["#####", "#    ", "#### ", "    #", "    #", "#   #", " ### "],
  6: [" ### ", "#    ", "#    ", "#### ", "#   #", "#   #", " ### "],
  7: ["#####", "    #", "   # ", "  #  ", "  #  ", "  #  ", "  #  "],
  8: [" ### ", "#   #", "#   #", " ### ", "#   #", "#   #", " ### "],
  9: [" ### ", "#   #", "#   #", " ####", "    #", "    #", " ### "],
  A: [" ### ", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  B: ["#### ", "#   #", "#   #", "#### ", "#   #", "#   #", "#### "],
  C: [" ### ", "#   #", "#    ", "#    ", "#    ", "#   #", " ### "],
  D: ["#### ", "#   #", "#   #", "#   #", "#   #", "#   #", "#### "],
  E: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#####"],
  F: ["#####", "#    ", "#    ", "#### ", "#    ", "#    ", "#    "],
  G: [" ### ", "#   #", "#    ", "#  ##", "#   #", "#   #", " ### "],
  H: ["#   #", "#   #", "#   #", "#####", "#   #", "#   #", "#   #"],
  I: [" ### ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", " ### "],
  J: ["  ###", "   # ", "   # ", "   # ", "   # ", "#  # ", " ##  "],
  K: ["#   #", "#  # ", "# #  ", "##   ", "# #  ", "#  # ", "#   #"],
  L: ["#    ", "#    ", "#    ", "#    ", "#    ", "#    ", "#####"],
  M: ["#   #", "## ##", "# # #", "#   #", "#   #", "#   #", "#   #"],
  N: ["#   #", "##  #", "# # #", "#  ##", "#   #", "#   #", "#   #"],
  O: [" ### ", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  P: ["#### ", "#   #", "#   #", "#### ", "#    ", "#    ", "#    "],
  Q: [" ### ", "#   #", "#   #", "#   #", "# # #", "#  # ", " ## #"],
  R: ["#### ", "#   #", "#   #", "#### ", "# #  ", "#  # ", "#   #"],
  S: [" ####", "#    ", "#    ", " ### ", "    #", "    #", "#### "],
  T: ["#####", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  "],
  U: ["#   #", "#   #", "#   #", "#   #", "#   #", "#   #", " ### "],
  V: ["#   #", "#   #", "#   #", "#   #", "#   #", " # # ", "  #  "],
  W: ["#   #", "#   #", "#   #", "# # #", "# # #", "## ##", "#   #"],
  X: ["#   #", "#   #", " # # ", "  #  ", " # # ", "#   #", "#   #"],
  Y: ["#   #", "#   #", " # # ", "  #  ", "  #  ", "  #  ", "  #  "],
  Z: ["#####", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
  "-": ["     ", "     ", "     ", " ### ", "     ", "     ", "     "],
};

export const GLYPH_W = 5;
export const GLYPH_H = 7;
export const TALL_H = 9;

/** Taller 5x9 digits for the phone 2027 scene, where 2x 5x7 will not fit. */
const TALL = {
  0: [" ### ", "#   #", "#   #", "#  ##", "# # #", "##  #", "#   #", "#   #", " ### "],
  1: ["  #  ", " ##  ", "# #  ", "  #  ", "  #  ", "  #  ", "  #  ", "  #  ", "#####"],
  2: [" ### ", "#   #", "    #", "    #", "   # ", "  #  ", " #   ", "#    ", "#####"],
  3: [" ### ", "#   #", "    #", "    #", "  ## ", "    #", "    #", "#   #", " ### "],
  4: ["   # ", "  ## ", " # # ", "#  # ", "#  # ", "#####", "   # ", "   # ", "   # "],
  5: ["#####", "#    ", "#    ", "#### ", "    #", "    #", "    #", "#   #", " ### "],
  6: [" ### ", "#    ", "#    ", "#    ", "#### ", "#   #", "#   #", "#   #", " ### "],
  7: ["#####", "    #", "    #", "   # ", "   # ", "  #  ", "  #  ", "  #  ", "  #  "],
  8: [" ### ", "#   #", "#   #", "#   #", " ### ", "#   #", "#   #", "#   #", " ### "],
  9: [" ### ", "#   #", "#   #", "#   #", " ####", "    #", "    #", "    #", " ### "],
};

const B = {
  " ": ["    ", "    ", "    ", "    ", "    ", "    ", "    "],
  A: [" ## ", "#  #", "#  #", "####", "#  #", "#  #", "#  #"],
  C: [" ## ", "#  #", "#   ", "#   ", "#   ", "#  #", " ## "],
  E: ["####", "#   ", "#   ", "### ", "#   ", "#   ", "####"],
  H: ["#  #", "#  #", "#  #", "####", "#  #", "#  #", "#  #"],
  I: ["####", " ## ", " ## ", " ## ", " ## ", " ## ", "####"],
  N: ["#  #", "## #", "## #", "# ##", "# ##", "#  #", "#  #"],
  P: ["### ", "#  #", "#  #", "### ", "#   ", "#   ", "#   "],
  R: ["### ", "#  #", "#  #", "### ", "# # ", "#  #", "#  #"],
  W: ["#  #", "#  #", "#  #", "#  #", "# ##", "## #", "#  #"],
  Y: ["#  #", "#  #", "#  #", " ## ", " ## ", " ## ", " ## "],
};

export function glyph(ch) {
  const key = String(ch).toUpperCase();
  return G[key] || G[" "];
}

export function measure(text, scale = 1, gap = 1) {
  const n = String(text).length;
  if (!n) return { w: 0, h: GLYPH_H * scale };
  return {
    w: n * GLYPH_W * scale + (n - 1) * gap * scale,
    h: GLYPH_H * scale,
  };
}

export function stamp(grid, text, x, y, color, scale = 1, gap = 1, ink = "#") {
  const s = String(text);
  let cx = x;
  for (let i = 0; i < s.length; i++) {
    const rows = glyph(s[i]);
    for (let r = 0; r < GLYPH_H; r++) {
      const row = rows[r];
      for (let c = 0; c < GLYPH_W; c++) {
        if (row[c] === " ") continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            grid.put(cx + c * scale + sx, y + r * scale + sy, ink, color, 40);
          }
        }
      }
    }
    cx += (GLYPH_W + gap) * scale;
  }
}

export function stampCentered(grid, text, cols, y, color, scale = 1, gap = 1, ink = "#") {
  const { w } = measure(text, scale, gap);
  const x = Math.floor((cols - w) / 2);
  stamp(grid, text, x, y, color, scale, gap, ink);
  return { x, w, h: GLYPH_H * scale };
}

/** Width with gaps counted in grid cells, independent of scale. */
export function measureSpaced(text, scale = 1, gapCells = 1) {
  const n = String(text).length;
  if (!n) return { w: 0, h: GLYPH_H * scale };
  return {
    w: n * GLYPH_W * scale + (n - 1) * gapCells,
    h: GLYPH_H * scale,
  };
}

export function stampSpaced(grid, text, x, y, color, scale = 1, gapCells = 1, ink = "#", z = 40) {
  const s = String(text);
  let cx = x;
  for (let i = 0; i < s.length; i++) {
    const rows = glyph(s[i]);
    for (let r = 0; r < GLYPH_H; r++) {
      const row = rows[r];
      for (let c = 0; c < GLYPH_W; c++) {
        if (row[c] === " ") continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            grid.put(cx + c * scale + sx, y + r * scale + sy, ink, color, z);
          }
        }
      }
    }
    cx += GLYPH_W * scale + gapCells;
  }
}

export function stampSpacedCentered(grid, text, cols, y, color, scale = 1, gapCells = 1, ink = "#", z = 40) {
  const { w } = measureSpaced(text, scale, gapCells);
  const x = Math.floor((cols - w) / 2);
  stampSpaced(grid, text, x, y, color, scale, gapCells, ink, z);
  return { x, w, h: GLYPH_H * scale };
}

export function inkCells(text, scale = 1, gap = 1) {
  return inkCellsSpaced(text, scale, gap * scale);
}

/** Ink cells with gaps counted in grid columns, independent of scale. */
export function inkCellsSpaced(text, scale = 1, gapCells = 1, tall = false) {
  const cells = [];
  const s = String(text);
  const h = tall ? TALL_H : GLYPH_H;
  let cx = 0;
  for (let i = 0; i < s.length; i++) {
    const rows = tall ? TALL[s[i]] || TALL[0] : glyph(s[i]);
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < GLYPH_W; c++) {
        if (rows[r][c] === " ") continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            cells.push({ x: cx + c * scale + sx, y: r * scale + sy });
          }
        }
      }
    }
    cx += GLYPH_W * scale + gapCells;
  }
  return cells;
}

export function measureTall(text, gapCells = 2) {
  const n = String(text).length;
  if (!n) return { w: 0, h: TALL_H };
  return { w: n * GLYPH_W + (n - 1) * gapCells, h: TALL_H };
}

export function fitScale(text, cols, maxScale, gap = 1) {
  for (let s = maxScale; s >= 1; s--) {
    if (measure(text, s, gap).w <= cols) return s;
  }
  return 1;
}

export function bannerGlyph(ch) {
  return B[String(ch).toUpperCase()] || B[" "];
}

export function measureBanner(text, scale = 1, gap = 1) {
  const n = String(text).length;
  if (!n) return { w: 0, h: 7 * scale };
  return { w: n * 4 * scale + (n - 1) * gap * scale, h: 7 * scale };
}

export function stampBanner(grid, text, cols, y, color, scale = 1, gap = 1) {
  const s = String(text).toUpperCase();
  const { w } = measureBanner(s, scale, gap);
  let cx = Math.floor((cols - w) / 2);
  for (let i = 0; i < s.length; i++) {
    const rows = bannerGlyph(s[i]);
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 4; c++) {
        if (rows[r][c] === " ") continue;
        for (let sy = 0; sy < scale; sy++) {
          for (let sx = 0; sx < scale; sx++) {
            grid.put(cx + c * scale + sx, y + r * scale + sy, "#", color, 42);
          }
        }
      }
    }
    cx += (4 + gap) * scale;
  }
  return { w, h: 7 * scale };
}

export function fitBannerScale(text, cols, maxScale, gap = 1) {
  for (let s = maxScale; s >= 1; s--) {
    if (measureBanner(text, s, gap).w <= cols) return s;
  }
  return 1;
}
