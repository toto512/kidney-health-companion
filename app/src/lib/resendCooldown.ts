export const RESEND_SECONDS = 60;

/** Whole seconds left before another email may be requested (0 when ready). */
export function secondsLeft(now: number, readyAt: number): number {
  return Math.max(0, Math.ceil((readyAt - now) / 1000));
}
