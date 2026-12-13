import { useEffect, useState } from 'react';
import { AuthScreen, BigButton, Body, Field, TextLink } from '@/components/ui';
import { Captcha, captchaEnabled, currentCaptchaToken, resetCaptcha } from '@/components/Captcha';
import { useI18n } from '@/i18n/I18nProvider';
import { codeKey, codeProblem } from '@/lib/authErrors';
import { isResetCodeShape, normalizeResetCode, RESET_CODE_MAX } from '@/lib/resetCode';
import { RESEND_SECONDS, secondsLeft } from '@/lib/resendCooldown';
import { siteUrl } from '@/lib/siteUrl';
import { supabase } from '@/lib/supabase';

// Step 1: email a reset message. Step 2: enter the 6 to 8 digit code from that email (never a password by email).
// The email template must contain {{ .Token }} for the code; the default template only has a link.
export default function ResetPassword() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [readyAt, setReadyAt] = useState(0);
  const [left, setLeft] = useState(0);

  // Ticks once a second after a send so the button can show a plain countdown.
  useEffect(() => {
    if (!readyAt) return;
    const tick = () => setLeft(secondsLeft(Date.now(), readyAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [readyAt]);

  async function send() {
    setBusy(true); setMsg(''); setErr('');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      captchaToken: currentCaptchaToken(captchaToken),
      // Link flow (works with Supabase's default template): the link returns here and starts a recovery session.
      redirectTo: siteUrl(),
    });
    setCaptchaToken(null); resetCaptcha();
    // Supabase returns no error for an unknown address, so showing real failures (bot check, too many emails, mail server) does not reveal accounts.
    if (error) { setErr(error.status === 429 ? t('reset.errLimit') : t('reset.errSend')); setBusy(false); return; }
    // Same message whether or not the address exists, so the form cannot be used to find accounts.
    setSent(true); setMsg(t('reset.sent'));
    setReadyAt(Date.now() + RESEND_SECONDS * 1000);
    setBusy(false);
  }

  async function verify() {
    setBusy(true); setErr('');
    // On success a PASSWORD_RECOVERY session starts; the route guard then moves on to MFA and the new-password screen.
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: normalizeResetCode(code), type: 'recovery' });
    if (error) setErr(t(codeKey[codeProblem(error)]));
    setBusy(false);
  }

  return (
    <AuthScreen title={t('reset.title')}>
        <Field label={t('auth.email')} value={email} onChangeText={(v) => { setEmail(v); setErr(''); }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" editable={!sent} />
        <Captcha onToken={setCaptchaToken} />
        {sent && <Field label={t('reset.code')} value={code} onChangeText={(v) => { setCode(normalizeResetCode(v)); setErr(''); }} keyboardType="number-pad" maxLength={RESET_CODE_MAX + 2} />}
        {msg ? <Body>{msg}</Body> : null}
        {err ? <Body tone="danger">{err}</Body> : null}
        {!sent
          ? <BigButton label={busy ? t('reset.sending') : t('reset.send')} onPress={send} disabled={busy || !email || (captchaEnabled && !captchaToken)} />
          : <BigButton label={t('people.continue')} onPress={verify} disabled={busy || !isResetCodeShape(code)} />}
        {sent && <BigButton label={left > 0 ? t('reset.again.wait').replace('{n}', String(left)) : t('reset.again')} onPress={send} disabled={busy || left > 0 || (captchaEnabled && !captchaToken)} />}
        <TextLink href="/sign-in" label={t('reset.back')} />
    </AuthScreen>
  );
}
