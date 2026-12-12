/** Pure helpers for the phone human check (Cloudflare Turnstile in a WebView). No React, so they are unit tested. */

export const CAPTCHA_HOST = 'health.carciente.ca';
export const CAPTCHA_ORIGIN = `https://${CAPTCHA_HOST}`;
export const CAPTCHA_PAGE = `${CAPTCHA_ORIGIN}/captcha-native.html`;
const CLOUDFLARE_HOST = 'challenges.cloudflare.com';
// Tokens are short opaque strings; a hard cap stops a hostile page from pushing a huge value into state.
const MAX_TOKEN = 4096;

export type CaptchaMessage =
  | { type: 'ready' }
  | { type: 'interactive' }
  | { type: 'interactive-done' }
  | { type: 'expired' }
  | { type: 'token'; token: string }
  | { type: 'error'; code: string };

export function buildCaptchaUrl(sitekey: string, lang: string): string {
  return `${CAPTCHA_PAGE}?sitekey=${encodeURIComponent(sitekey)}&lang=${encodeURIComponent(lang)}`;
}

/** The origin of a URL string, or null when it is not a plain https URL. */
function httpsOrigin(url: string): string | null {
  const m = /^https:\/\/([^/?#:@]+)(?::443)?(?:[/?#]|$)/i.exec(url);
  return m ? `https://${m[1].toLowerCase()}` : null;
}

/**
 * Accepts a message only when it comes from our own hosted page and has an expected shape.
 * `pageUrl` is the URL the WebView reports for the page that sent the message.
 */
export function parseCaptchaMessage(data: unknown, pageUrl: string | undefined): CaptchaMessage | null {
  if (typeof data !== 'string' || data.length > MAX_TOKEN + 100 || !pageUrl) return null;
  if (httpsOrigin(pageUrl) !== CAPTCHA_ORIGIN) return null;
  let m: unknown;
  try { m = JSON.parse(data); } catch { return null; }
  if (!m || typeof m !== 'object') return null;
  const o = m as Record<string, unknown>;
  switch (o.type) {
    case 'ready': case 'interactive': case 'interactive-done': case 'expired':
      return { type: o.type };
    case 'token':
      return typeof o.token === 'string' && o.token.length > 0 && o.token.length <= MAX_TOKEN ? { type: 'token', token: o.token } : null;
    case 'error':
      return { type: 'error', code: typeof o.code === 'string' ? o.code.slice(0, 40) : 'unknown' };
    default:
      return null;
  }
}

/** Navigation the WebView may make: our page and Cloudflare's challenge frames only (plus blank pages Cloudflare uses). */
export function isAllowedNavigation(url: string): boolean {
  if (url === 'about:blank' || url === 'about:srcdoc') return true;
  const o = httpsOrigin(url);
  return o === CAPTCHA_ORIGIN || o === `https://${CLOUDFLARE_HOST}`;
}
