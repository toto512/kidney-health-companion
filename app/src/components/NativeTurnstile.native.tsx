import { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { useI18n } from '@/i18n/I18nProvider';
import { BigButton, Body } from './ui';
import { buildCaptchaUrl, isAllowedNavigation, parseCaptchaMessage } from './captchaNative';

// Same Cloudflare Turnstile widget as web, shown through a hosted page (captcha-native.html on health.carciente.ca).
// Cloudflare: "For native mobile applications, Turnstile does not run natively. Instead, you use a WebView"
// https://developers.cloudflare.com/turnstile/get-started/mobile-implementation/
const LOAD_TIMEOUT_MS = 25000;
const BOX_HEIGHT = 110; // room for the widget's checkbox row, big enough to tap

let heldToken: string | undefined;
let resetHook: (() => void) | undefined;

/** The token the widget holds right now (single use). */
export function nativeToken(): string | undefined { return heldToken; }
/** Loads a fresh widget after a used or failed attempt. */
export function nativeReset(): void { heldToken = undefined; resetHook?.(); }

type Status = 'loading' | 'interactive' | 'done' | 'error';

export function NativeTurnstile({ sitekey, onToken }: { sitekey: string; onToken: (t: string | null) => void }) {
  const { t, lang } = useI18n();
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);
  const [dbg, setDbg] = useState('no message yet');
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  const reload = useCallback(() => {
    heldToken = undefined;
    onTokenRef.current(null);
    setStatus('loading');
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    resetHook = reload;
    return () => { if (resetHook === reload) resetHook = undefined; heldToken = undefined; onTokenRef.current(null); };
  }, [reload]);

  // No token and no checkbox after a while: show the retry button instead of waiting forever.
  useEffect(() => {
    if (status !== 'loading') return;
    const id = setTimeout(() => setStatus('error'), LOAD_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [status, attempt]);

  const onMessage = (e: WebViewMessageEvent) => {
    // Never log the message: it can hold the token.
    const m = parseCaptchaMessage(e.nativeEvent.data, e.nativeEvent.url);
    if (!m) { if (__DEV__) setDbg('rejected a message'); return; }
    if (__DEV__) setDbg(m.type === 'error' ? `error ${m.code}` : m.type);
    switch (m.type) {
      case 'interactive': setStatus('interactive'); break;
      case 'interactive-done': setStatus((s) => (s === 'interactive' ? 'loading' : s)); break;
      case 'token': heldToken = m.token; setStatus('done'); onTokenRef.current(m.token); break;
      case 'expired': heldToken = undefined; onTokenRef.current(null); reload(); break;
      case 'error': heldToken = undefined; onTokenRef.current(null); setStatus('error'); break;
      default: break;
    }
  };

  const failed = () => { heldToken = undefined; onTokenRef.current(null); setStatus('error'); };

  return (
    <View>
      {status === 'loading' && <Body>{t('captcha.checking')}</Body>}
      {__DEV__ && <Body>{`[dev] ${dbg}`}</Body>}
      {status === 'interactive' && <Body>{t('captcha.hint')}</Body>}
      {status === 'error' && (
        <View>
          <Body tone="danger">{t('captcha.failed')}</Body>
          <BigButton label={t('captcha.retry')} onPress={reload} variant="secondary" />
        </View>
      )}
      {status !== 'error' && (
        // The WebView keeps a real size even while hidden: a 1 pixel viewport can stop Cloudflare's script from running.
        // The wrapper takes no layout space until the checkbox is needed.
        <View style={{ height: status === 'interactive' ? BOX_HEIGHT : 0 }}>
          <View
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: BOX_HEIGHT, opacity: status === 'interactive' ? 1 : 0, backgroundColor: '#fff' }}
            pointerEvents={status === 'interactive' ? 'auto' : 'none'}
            accessibilityElementsHidden={status !== 'interactive'}
            importantForAccessibility={status === 'interactive' ? 'auto' : 'no-hide-descendants'}
          >
            <WebView
              key={attempt}
              source={{ uri: buildCaptchaUrl(sitekey, lang) }}
              // '*' so the library never hands a link to the system browser (that would take the person out of the app).
              // What may load is decided by onShouldStartLoadWithRequest below.
              originWhitelist={['*']}
              // Frames inside the page are limited by the page's own CSP; only top-level navigation is checked here.
              onShouldStartLoadWithRequest={(r) => r.isTopFrame === false || isAllowedNavigation(r.url)}
              onMessage={onMessage}
              onError={failed}
              onHttpError={failed}
              javaScriptEnabled
              domStorageEnabled
              sharedCookiesEnabled
              thirdPartyCookiesEnabled
              setSupportMultipleWindows={false}
              allowFileAccess={false}
              mixedContentMode="never"
              scrollEnabled={false}
              javaScriptCanOpenWindowsAutomatically={false}
              style={{ backgroundColor: '#fff' }}
            />
          </View>
        </View>
      )}
    </View>
  );
}
