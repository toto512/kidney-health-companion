// Pure layout rules for the Browse tiles (no React Native import, so vitest can check them).
// Goal: a label never breaks in the middle of a word. Wrapping between words is fine.
export const SCREEN_PAD = 24;      // matches Screen padding in ui.tsx
export const SCREEN_MAX = 640;     // matches Screen maxWidth in ui.tsx
export const GRID_GAP = 16;
export const TILE_PAD = 12;
export const BADGE_W = 52;
export const ROW_GAP = 12;
export const MIN_LABEL = 16;
// Bold (800) system font: widest measured about 0.64 of the font size per character; 0.66 for safety.
export const EM_PER_CHAR = 0.66;

export const longestWord = (label: string) => Math.max(...label.split(/\s+/).map((w) => w.length), 1);

export type BrowseLayout = { columns: 1 | 2; fontSize: number };

// Two tiles per row while the longest word fits at (nearly) the chosen text size, otherwise one wide tile per row.
// fontScale is the phone's own text scaling (PixelRatio.getFontScale), which stays on for older users.
export function browseLayout(labels: string[], windowWidth: number, labelFont: number, fontScale = 1): BrowseLayout {
  const content = Math.min(windowWidth, SCREEN_MAX) - 2 * SCREEN_PAD;
  const em = Math.max(...labels.map(longestWord)) * EM_PER_CHAR * Math.max(fontScale, 1);
  const inner2 = (content - GRID_GAP) / 2 - 2 * TILE_PAD;
  const fit2 = Math.floor(inner2 / em);
  if (fit2 >= Math.max(MIN_LABEL, Math.ceil(labelFont * 0.85))) return { columns: 2, fontSize: Math.min(labelFont, fit2) };
  const inner1 = content - 2 * TILE_PAD - BADGE_W - ROW_GAP;
  return { columns: 1, fontSize: Math.max(12, Math.min(labelFont, Math.floor(inner1 / em))) };
}

// Smallest box width (text plus the box's own padding and border) in which the longest word of any label stays on one line.
export const fitMinWidth = (labels: string[], fontSize: number, extra: number, fontScale = 1) =>
  Math.ceil(Math.max(...labels.map(longestWord)) * EM_PER_CHAR * fontSize * Math.max(fontScale, 1) + extra);

// Largest font size (not above max, not below min) at which the longest word fits in `width`.
export const fitFontSize = (labels: string[], width: number, max: number, min: number, fontScale = 1) =>
  Math.max(min, Math.min(max, Math.floor(width / (Math.max(...labels.map(longestWord)) * EM_PER_CHAR * Math.max(fontScale, 1)))));

// Splits n toggle buttons into rows of equal-ish length that each fit `width` (buttons at least minW wide, gap between).
// Explicit rows instead of flexWrap: on iOS a wrapped row with percentage widths reported the height of one row only,
// so the second row drew over the text below (Appointment screen, Reminder buttons).
export function segmentRows(n: number, width: number, minW: number, gap = 8): number[] {
  if (n <= 0) return [];
  const cols = Math.max(1, Math.min(n, Math.floor((width + gap) / (minW + gap))));
  const rows = Math.ceil(n / cols);
  const per = Math.ceil(n / rows);
  const out: number[] = [];
  for (let left = n; left > 0; left -= per) out.push(Math.min(per, left));
  return out;
}
