import { light, Palette } from './palette';
import { BASE_TOUCH, EASY_TOUCH, easyStep, scaledFont, TextStep } from './textSize';

export type { AccentName, Palette } from './palette';
export { mix, palettes, ramp } from './palette';

// Always light, whatever the phone's Dark mode says.
export function useColors(): Palette {
  return light;
}

// Mutable on purpose: setTextSize changes the sizes in place and the app remounts (see _layout), so every screen picks them up.
export const font = scaledFont('normal');
export function setTextSize(step: TextStep, easy = false): void { Object.assign(font, scaledFont(easyStep(step, easy))); MIN_TOUCH = easy ? EASY_TOUCH : BASE_TOUCH; }
export const space = { s: 8, m: 16, l: 24 } as const;
// Live binding: Easy read raises it to 64. Screens read it while drawing, and the app redraws when the setting changes.
export let MIN_TOUCH = BASE_TOUCH;
