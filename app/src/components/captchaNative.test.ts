import { describe, expect, it } from 'vitest';
import { buildCaptchaUrl, isAllowedNavigation, parseCaptchaMessage } from './captchaNative';

const PAGE = 'https://health.carciente.ca/captcha-native.html?sitekey=x&lang=en';
const msg = (o: unknown) => JSON.stringify(o);

describe('parseCaptchaMessage', () => {
  it('accepts a token from our page', () => {
    expect(parseCaptchaMessage(msg({ type: 'token', token: 'abc.def' }), PAGE)).toEqual({ type: 'token', token: 'abc.def' });
  });
  it('accepts the state messages', () => {
    for (const type of ['ready', 'interactive', 'interactive-done', 'expired']) {
      expect(parseCaptchaMessage(msg({ type }), PAGE)).toEqual({ type });
    }
  });
  it('rejects a token from another origin or a look-alike host', () => {
    for (const url of ['https://evil.example/x', 'https://health.carciente.ca.evil.example/x', 'https://health.carciente.ca@evil.example/x', 'http://health.carciente.ca/x', undefined]) {
      expect(parseCaptchaMessage(msg({ type: 'token', token: 't' }), url)).toBeNull();
    }
  });
  it('rejects bad shapes', () => {
    expect(parseCaptchaMessage('not json', PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg({ type: 'token' }), PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg({ type: 'token', token: '' }), PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg({ type: 'token', token: 5 }), PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg({ type: 'other' }), PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg(null), PAGE)).toBeNull();
    expect(parseCaptchaMessage(msg({ type: 'token', token: 'a'.repeat(5000) }), PAGE)).toBeNull();
    expect(parseCaptchaMessage(42, PAGE)).toBeNull();
  });
  it('keeps error codes short', () => {
    expect(parseCaptchaMessage(msg({ type: 'error', code: '110200' }), PAGE)).toEqual({ type: 'error', code: '110200' });
    expect(parseCaptchaMessage(msg({ type: 'error', code: 'x'.repeat(100) }), PAGE)).toEqual({ type: 'error', code: 'x'.repeat(40) });
  });
});

describe('isAllowedNavigation', () => {
  it('allows only our page and Cloudflare', () => {
    expect(isAllowedNavigation(PAGE)).toBe(true);
    expect(isAllowedNavigation('https://challenges.cloudflare.com/cdn-cgi/challenge-platform/h/g/turnstile/if/ov2/av0/x')).toBe(true);
    expect(isAllowedNavigation('about:blank')).toBe(true);
    expect(isAllowedNavigation('about:srcdoc')).toBe(true);
  });
  it('blocks everything else', () => {
    for (const u of ['https://evil.example/', 'http://health.carciente.ca/', 'https://challenges.cloudflare.com.evil.example/', 'https://x@evil.example/', 'javascript:alert(1)', 'intent://x', 'file:///etc/passwd']) {
      expect(isAllowedNavigation(u)).toBe(false);
    }
  });
});

describe('buildCaptchaUrl', () => {
  it('encodes the parameters', () => {
    expect(buildCaptchaUrl('0x4AAA', 'he')).toBe('https://health.carciente.ca/captcha-native.html?sitekey=0x4AAA&lang=he');
    expect(buildCaptchaUrl('a&b', 'en')).toContain('sitekey=a%26b');
  });
});
