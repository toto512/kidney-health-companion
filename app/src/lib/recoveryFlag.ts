// Remembers that a password reset is in progress. It lives outside React on purpose: when the route guard swaps the
// navigator for a Redirect, the provider tree can mount again and a useState flag would silently go back to false,
// which sent the person to Today (or the profile form) instead of "Choose a new password".
let active = false;

export const isRecoveryActive = () => active;
export const setRecoveryActive = (v: boolean) => { active = v; };
