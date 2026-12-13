/** What the app shows while it checks the saved sign-in. Pure, so it is unit tested. */
export type GateState = 'ready' | 'connecting' | 'offline';

export const GATE_OFFLINE_AFTER_MS = 6000;
export const GATE_RETRY_EVERY_MS = 3000;

/**
 * `loading`: the first session check has not finished. `hasSession && aal === null`: signed in but the two-step level
 * is unknown, which is what happens when the network is off. Neither may ever leave a blank page.
 */
export function gateState(loading: boolean, hasSession: boolean, aal: string | null, waitedMs: number): GateState {
  if (!(loading || (hasSession && aal === null))) return 'ready';
  return waitedMs >= GATE_OFFLINE_AFTER_MS ? 'offline' : 'connecting';
}
