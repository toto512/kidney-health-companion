/**
 * Cloudflare's published Turnstile test site keys (always pass, always fail, forced challenge; visible and invisible).
 * Shape: one of 1/2/3, "x", twenty zeros, two letters. Source: https://developers.cloudflare.com/turnstile/troubleshooting/testing/
 * They give no bot protection, so they are allowed in development only.
 */
export const isTurnstileTestKey = (key: string): boolean => /^[123]x0{20}[A-Z]{2}$/.test(key);

/** True when a test key would ship in a production build. The widget is then not rendered and sign-in stays disabled. */
export const testKeyInProduction = (key: string, isDev: boolean): boolean => !isDev && isTurnstileTestKey(key);
