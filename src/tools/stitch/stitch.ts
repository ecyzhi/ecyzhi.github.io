// Layout and overlap detection for the stitch tool. Pure maths plus canvas reads; no React.

export interface Crop {
  t: number;
  b: number;
  l: number;
  r: number;
}

export interface ShotGeom {
  /** Source image size. */
  w: number;
  h: number;
  crop: Crop;
  /** Rows of this image's visible top that lie over the image above, in this image's source px. */
  overlap: number;
}

/** A rectangle of one source image drawn into the output. */
export interface Piece {
  index: number;
  /** Source rows and columns. */
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  /** Output position, in output px (x is always 0, width is the output width). */
  dy: number;
  dh: number;
  /** The top part of a lower image that lies over the image above (overlap view only). */
  ghost?: boolean;
}

export interface Placed {
  /** Output scale for this image: output px per source px. */
  s: number;
  /** Top of the visible part, in output px. */
  y: number;
  /** Visible height, in output px. */
  vh: number;
  /** Overlap with the image above, in output px. */
  ov: number;
}

export interface Layout {
  width: number;
  height: number;
  placed: Placed[];
  /** What the export draws: each overlap is cut at its middle. */
  result: Piece[];
  /** Every image whole, with the overlapping tops drawn as ghosts. */
  overlap: Piece[];
}

export const MIN_SIDE = 8;

export const visW = (g: ShotGeom) => g.w - g.crop.l - g.crop.r;
export const visH = (g: ShotGeom) => g.h - g.crop.t - g.crop.b;

/** Keep crops inside the image. */
export function clampCrop(c: Crop, w: number, h: number): Crop {
  const t = Math.max(0, Math.round(c.t));
  const l = Math.max(0, Math.round(c.l));
  const b = Math.max(0, Math.min(Math.round(c.b), h - MIN_SIDE - t));
  const r = Math.max(0, Math.min(Math.round(c.r), w - MIN_SIDE - l));
  return { t: Math.min(t, h - MIN_SIDE - b), b, l: Math.min(l, w - MIN_SIDE - r), r };
}

/** Largest overlap (in the lower image's px) that still leaves a row of each image showing. */
export function maxOverlap(upper: ShotGeom, lower: ShotGeom, sUpper: number, sLower: number): number {
  return Math.max(0, Math.floor(Math.min(visH(lower) - 1, (visH(upper) * sUpper) / sLower - 1)));
}

export function layout(shots: ShotGeom[]): Layout {
  if (!shots.length) return { width: 0, height: 0, placed: [], result: [], overlap: [] };
  const width = visW(shots[0]);
  const placed: Placed[] = [];
  let y = 0;
  shots.forEach((g, i) => {
    const s = width / visW(g);
    let ov = 0;
    if (i > 0) {
      const prev = placed[i - 1];
      const ovSrc = Math.min(Math.max(0, g.overlap), maxOverlap(shots[i - 1], g, prev.s, s));
      ov = ovSrc * s;
      y = prev.y + prev.vh - ov;
    }
    placed.push({ s, y, vh: visH(g) * s, ov });
  });

  const piece = (i: number, top: number, bottom: number, ghost?: boolean): Piece => {
    const g = shots[i];
    const p = placed[i];
    return {
      index: i,
      sx: g.crop.l,
      sw: visW(g),
      sy: g.crop.t + (top - p.y) / p.s,
      sh: (bottom - top) / p.s,
      dy: top,
      dh: bottom - top,
      ghost,
    };
  };

  const result: Piece[] = [];
  let top = 0;
  placed.forEach((p, i) => {
    const next = placed[i + 1];
    const seam = next ? next.y + next.ov / 2 : p.y + p.vh;
    const a = Math.max(top, p.y);
    const b = Math.max(a, Math.min(seam, p.y + p.vh));
    if (b > a) result.push(piece(i, a, b));
    top = b;
  });

  const overlap: Piece[] = [];
  placed.forEach((p, i) => {
    overlap.push(piece(i, p.y + p.ov, p.y + p.vh));
    if (p.ov > 0) overlap.push(piece(i, p.y, p.y + p.ov, true));
  });

  const last = placed[placed.length - 1];
  return { width, height: Math.max(top, last.y + last.vh), placed, result, overlap };
}

// ----- export -----

/** Output scale that keeps the canvas inside what this browser can draw. */
export function exportScale(w: number, h: number): number {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const ios = /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1);
  const maxArea = ios ? 16_700_000 : 120_000_000;
  const maxDim = 32_000;
  return Math.min(1, maxDim / w, maxDim / h, Math.sqrt(maxArea / (w * h)));
}

export function render(images: CanvasImageSource[], lay: Layout, scale = 1): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(lay.width * scale));
  c.height = Math.max(1, Math.round(lay.height * scale));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingQuality = 'high';
  for (const p of lay.result) {
    // Round to whole output rows so neighbouring pieces meet without a hairline gap.
    const y0 = Math.round(p.dy * scale);
    const y1 = Math.round((p.dy + p.dh) * scale);
    if (y1 <= y0) continue;
    ctx.drawImage(images[p.index], p.sx, p.sy, p.sw, p.sh, 0, y0, c.width, y1 - y0);
  }
  return c;
}

// ----- overlap detection -----

interface Plane {
  w: number;
  h: number;
  d: Uint8Array;
}

/** Grey levels at a few sizes, halving from full width down to about 100 px. */
export type Pyramid = Plane[];

function toPlane(c: HTMLCanvasElement): Plane {
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  const px = ctx.getImageData(0, 0, c.width, c.height).data;
  const d = new Uint8Array(c.width * c.height);
  for (let i = 0, j = 0; i < d.length; i++, j += 4) d[i] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8;
  return { w: c.width, h: c.height, d };
}

function canvasOf(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** Widths of the levels used for an image `width` px wide, finest first. */
export function levelWidths(width: number): number[] {
  const out = [Math.min(width, 1600)];
  while (out[out.length - 1] > 200) out.push(Math.round(out[out.length - 1] / 2));
  return out;
}

/** Build the grey pyramid of an image scaled to the given level widths. */
export function pyramid(img: CanvasImageSource, srcW: number, srcH: number, widths: number[]): Pyramid {
  const levels: Plane[] = [];
  let prev: HTMLCanvasElement | null = null;
  for (const w of widths) {
    const h = Math.max(1, Math.round((srcH * w) / srcW));
    const c: HTMLCanvasElement = canvasOf(prev ?? img, w, h);
    levels.push(toPlane(c));
    prev = c;
  }
  return levels;
}

function rowDiff(P: Plane, y: number, Q: Plane, y2: number, x0: number, x1: number, step: number): number {
  const a = P.d;
  const b = Q.d;
  let i = y * P.w + x0;
  let j = y2 * Q.w + x0;
  let sum = 0;
  let n = 0;
  for (let x = x0; x < x1; x += step, i += step, j += step) {
    const v = a[i] - b[j];
    sum += v < 0 ? -v : v;
    n++;
  }
  return n ? sum / n : 0;
}

function texture(P: Plane, y: number, x0: number, x1: number, step: number): number {
  const a = P.d;
  let i = y * P.w + x0;
  let sum = 0;
  let n = 0;
  for (let x = x0; x + step < x1; x += step, i += step) {
    const v = a[i] - a[i + step];
    sum += v < 0 ? -v : v;
    n++;
  }
  return n ? sum / n : 0;
}

const SAME = 6; // mean grey difference below which two rows count as equal
const TEXTURED = 1;

interface Level {
  A: Plane;
  B: Plane;
  x0: number;
  x1: number;
  step: number;
  staticA: Uint8Array;
  staticB: Uint8Array;
  cand: number[];
}

/**
 * Rows that look the same at the same place in both images belong to fixed bars
 * (status bar, header, tab bar) or empty space, so they say nothing about scrolling.
 */
function prepare(A: Plane, B: Plane): Level {
  const w = Math.min(A.w, B.w);
  // Skip the edges: iOS draws a scroll indicator near the right side.
  const x0 = Math.floor(w * 0.01);
  const x1 = Math.ceil(w * 0.95);
  const step = w > 800 ? 2 : 1;
  const staticA = new Uint8Array(A.h);
  const staticB = new Uint8Array(B.h);
  const n = Math.min(A.h, B.h);
  for (let y = 0; y < n; y++) {
    if (rowDiff(A, y, B, y, x0, x1, step) < SAME) staticA[y] = staticB[y] = 1;
    const ya = A.h - 1 - y;
    const yb = B.h - 1 - y;
    if (rowDiff(A, ya, B, yb, x0, x1, step) < SAME) staticA[ya] = staticB[yb] = 1;
  }
  const cand: number[] = [];
  for (let y = 0; y < B.h; y++) if (!staticB[y] && texture(B, y, x0, x1, step) > TEXTURED) cand.push(y);
  return { A, B, x0, x1, step, staticA, staticB, cand };
}

/** Cost of matching B row y to A row y + d: trimmed mean of row differences, or Infinity. */
function cost(L: Level, d: number, minRows: number): number {
  const diffs: number[] = [];
  for (const y of L.cand) {
    const ya = y + d;
    if (ya < 0) continue;
    if (ya >= L.A.h) break;
    if (L.staticA[ya]) continue;
    diffs.push(rowDiff(L.B, y, L.A, ya, L.x0, L.x1, L.step));
  }
  if (diffs.length < minRows) return Infinity;
  diffs.sort((p, q) => p - q);
  // Drop the worst fifth: a changed clock, a blurred bar edge or a scroll indicator.
  const keep = Math.max(1, Math.ceil(diffs.length * 0.8));
  let sum = 0;
  for (let i = 0; i < keep; i++) sum += diffs[i];
  return sum / keep;
}

function best(L: Level, from: number, to: number): { d: number; c: number } {
  const minRows = Math.max(3, Math.round(L.B.h * 0.04));
  let bestD = -1;
  let bestC = Infinity;
  for (let d = Math.max(1, from); d <= to; d++) {
    const c = cost(L, d, minRows);
    if (c < bestC - 1e-9) {
      bestC = c;
      bestD = d;
    }
  }
  return { d: bestD, c: bestC };
}

/** A run of `R` rows that match, with some texture in it, so plain space doesn't count. */
function firstRun(n: number, R: number, match: (i: number) => boolean, textured: (i: number) => boolean): number {
  let run = 0;
  let tex = 0;
  for (let i = 0; i < n; i++) {
    if (match(i)) {
      run++;
      if (textured(i)) tex++;
      if (run >= R && tex >= Math.ceil(R / 4)) return i - run + 1;
    } else {
      run = 0;
      tex = 0;
    }
  }
  return -1;
}

export interface Match {
  found: boolean;
  /** Rows to trim off the bottom of the upper image (its fixed bottom bar), upper source px. */
  footer: number;
  /** Rows to trim off the top of the lower image (its fixed top bar), lower source px. */
  header: number;
  /** Overlap left after the trims, in upper source px. */
  overlap: number;
}

/**
 * Find how far the content of B (below) is scrolled from A (above).
 * Both pyramids use the same level widths (A's). Returns trims and overlap in source px.
 */
export function detect(pa: Pyramid, pb: Pyramid, aSrcW: number, bSrcW: number): Match {
  const none: Match = { found: false, footer: 0, header: 0, overlap: 0 };
  const n = Math.min(pa.length, pb.length);
  if (!n) return none;

  // Full search on the smallest level, then refine on each larger one.
  let d = -1;
  let c = Infinity;
  for (let k = n - 1; k >= 0; k--) {
    const L = prepare(pa[k], pb[k]);
    if (d < 0) {
      ({ d, c } = best(L, 1, L.A.h - 1));
    } else {
      const ratio = pa[k].h / pa[k + 1].h;
      const guess = Math.round(d * ratio);
      const span = Math.ceil(ratio) + 2;
      ({ d, c } = best(L, guess - span, guess + span));
    }
    if (d < 0) return none;
  }

  const A = pa[0];
  const B = pb[0];
  const L = prepare(A, B);
  if (!(c < 10)) return none;

  const R = Math.max(4, Math.round(A.h * 0.008));
  const match = (yb: number, ya: number) => ya >= 0 && ya < A.h && yb >= 0 && yb < B.h && rowDiff(B, yb, A, ya, L.x0, L.x1, L.step) < SAME;

  // Fixed bar at the top of B: rows before B's content starts matching A.
  let header = firstRun(
    Math.max(0, Math.min(B.h, A.h - d)),
    R,
    (y) => match(y, y + d),
    (y) => texture(B, y, L.x0, L.x1, L.step) > TEXTURED
  );
  // Fixed bar at the bottom of A: rows after A's content stops matching B.
  let footer = firstRun(
    Math.max(0, A.h - d),
    R,
    (k) => match(A.h - 1 - k - d, A.h - 1 - k),
    (k) => texture(A, A.h - 1 - k, L.x0, L.x1, L.step) > TEXTURED
  );
  if (header < 0) header = 0;
  if (footer < 0) footer = 0;
  let overlap = A.h - footer - header - d;
  if (overlap < 0) {
    header = Math.max(0, A.h - footer - d);
    overlap = Math.max(0, A.h - footer - header - d);
  }

  // Back to source px. Level 0 of A may be scaled down from very wide images.
  const toA = aSrcW / A.w;
  const toB = bSrcW / B.w;
  return {
    found: true,
    footer: Math.round(footer * toA),
    header: Math.round(header * toB),
    overlap: Math.round(overlap * toA),
  };
}
