// Colours only (no React Native import), so the contrast test can read them.
// border: quiet divider for panels. outline: boundary of tappable cards and tiles (3:1 against the page and card colours).
// The app is always light (older users find the dark theme too dim). There is no dark palette on purpose.
export const light = {
  bg: '#EEF3FC',
  surface: '#FFFFFF',
  border: '#B3C6EE',
  outline: '#5F83C9',
  inputBorder: '#3F66B8',
  muted: '#3A4660',
  primaryTint: '#E6EFFF',
  text: '#111827',
  primary: '#0A60E6',
  primaryText: '#FFFFFF',
  danger: '#B42318',
  warn: '#8A4B00',
  shadow: '#0F2350',
  accent: { red: '#C1272D', orange: '#B45309', green: '#137535', teal: '#0B63C4', blue: '#1D4ED8', indigo: '#4338CA', purple: '#7E22CE' },
  // Soft header wash behind the top of each screen (pink to lilac to periwinkle), fading into bg.
  gradient: ['#FFD3CC', '#F4D9F0', '#D8D5FF'] as [string, string, string],
};
export type Palette = typeof light;
export type AccentName = keyof typeof light.accent;

// Blends colour a over colour b (alpha 0 to 1). Used for the soft background behind a category icon.
export function mix(a: string, b: string, alpha: number): string {
  const ch = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  const out = [0, 1, 2].map((i) => Math.round(ch(a, i) * alpha + ch(b, i) * (1 - alpha)).toString(16).padStart(2, '0'));
  return `#${out.join('')}`;
}
export const palettes = { light };

// Ordered single-hue ramp for the share chart: lightest to darkest by range, so order carries meaning and every slice also has a text label.
export function ramp(p: Palette, n: number, accent: 'red' | 'blue' = 'blue'): string[] {
  return Array.from({ length: n }, (_, i) => mix(p.accent[accent], p.surface, n === 1 ? 1 : 1 - (i / (n - 1)) * 0.35));
}
