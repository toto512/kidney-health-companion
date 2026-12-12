// Runs inside the phone app's WebView only. Sends JSON messages to the app: ready, interactive, token, expired, error.
(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var sitekey = params.get('sitekey') || '';
  var lang = params.get('lang') || 'en';
  if (!/^[0-9A-Za-z_-]{10,64}$/.test(sitekey)) sitekey = '';
  if (!/^(en|fr|es|he)$/.test(lang)) lang = 'en';

  function send(msg) {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) window.ReactNativeWebView.postMessage(JSON.stringify(msg));
  }
  function start() {
    if (!sitekey) return send({ type: 'error', code: 'bad-sitekey' });
    send({ type: 'ready' });
    window.turnstile.render('#w', {
      sitekey: sitekey,
      appearance: 'interaction-only',
      language: lang,
      callback: function (token) { send({ type: 'token', token: token }); },
      'expired-callback': function () { send({ type: 'expired' }); },
      'error-callback': function (code) { send({ type: 'error', code: String(code || 'unknown') }); },
      'timeout-callback': function () { send({ type: 'expired' }); },
      'unsupported-callback': function () { send({ type: 'error', code: 'unsupported' }); },
      'before-interactive-callback': function () { send({ type: 'interactive' }); },
      'after-interactive-callback': function () { send({ type: 'interactive-done' }); }
    });
  }
  window.addEventListener('error', function () { send({ type: 'error', code: 'page-script' }); });
  // The script tag is async: poll briefly rather than depend on its onload (CSP-friendly, no inline code).
  var tries = 0;
  (function wait() {
    if (window.turnstile) return start();
    if (tries++ > 150) return send({ type: 'error', code: 'script-load' });
    setTimeout(wait, 100);
  })();
})();
