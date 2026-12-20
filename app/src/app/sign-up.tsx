import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { SocialButtons } from '@/components/SocialButtons';
import { Captcha, captchaEnabled, currentCaptchaToken, resetCaptcha } from '@/components/Captcha';
import { AuthScreen, BigButton, Body, Field, TextLink } from '@/components/ui';
import { GuardedButton, HintLine, PasswordHint } from '@/components/FormHint';
import { codeKey, codeProblem, passwordProblem, sendKey, sendProblem, signUpKey } from '@/lib/authErrors';
import { isResetCodeShape, normalizeResetCode, RESET_CODE_MAX } from '@/lib/resetCode';
import { RESEND_SECONDS, secondsLeft } from '@/lib/resendCooldown';
import { checkPassword, emailLooksValid } from '@/lib/passwordRules';
import { useI18n } from '@/i18n/I18nProvider';
import { siteUrl } from '@/lib/siteUrl';
import { supabase } from '@/lib/supabase';

// One question per screen is the target design; this first version collects only the minimum (email, password).
export default function SignUp() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [emailLeft, setEmailLeft] = useState(false);
  const [tapped, setTapped] = useState(false);
  const emailOk = emailLooksValid(email);
  const pwOk = checkPassword(password).ok;
  const needCaptcha = captchaEnabled && !captchaToken;
  // After a successful sign-up the form is replaced by the "Check your email" step (code typed here, no browser round trip).
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');
  const [readyAt, setReadyAt] = useState(0);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!readyAt) return;
    const tick = () => setLeft(secondsLeft(Date.now(), readyAt));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [readyAt]);

  async function submit() {
    setBusy(true); setMsg('');
    const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { captchaToken: currentCaptchaToken(captchaToken), emailRedirectTo: siteUrl() } });
    setCaptchaToken(null); resetCaptcha();
    if (error) setMsg(t(signUpKey[passwordProblem(error)]));
    else {
      // Same screen whether or not the address already has an account (Supabase also reports success then), so it cannot be used to find accounts.
      setSentTo(email.trim()); setPassword(''); setCode(''); setErr(''); setNote(''); setReadyAt(Date.now() + RESEND_SECONDS * 1000);
    }
    setBusy(false);
  }

  async function resend() {
    setBusy(true); setErr(''); setNote('');
    const { error } = await supabase.auth.resend({ type: 'signup', email: sentTo ?? '', options: { captchaToken: currentCaptchaToken(captchaToken), emailRedirectTo: siteUrl() } });
    setCaptchaToken(null); resetCaptcha();
    if (error) setErr(t(sendKey[sendProblem(error)]));
    else { setNote(t('signup.sentAgain')); setReadyAt(Date.now() + RESEND_SECONDS * 1000); }
    setBusy(false);
  }

  async function confirm() {
    setBusy(true); setErr('');
    // On success a session starts and the route guard moves on to the profile steps.
    const { error } = await supabase.auth.verifyOtp({ email: sentTo ?? '', token: normalizeResetCode(code), type: 'signup' });
    if (error) setErr(t(codeKey[codeProblem(error)]));
    setBusy(false);
  }

  function otherEmail() { setSentTo(null); setCode(''); setErr(''); setNote(''); setReadyAt(0); setMsg(''); setCaptchaToken(null); }

  if (sentTo) {
    return (
      <AuthScreen title={t('signup.checkTitle')}>
        <Body>{t('signup.checkBody').replace('{email}', sentTo)}</Body>
        <Field label={t('reset.code')} value={code} onChangeText={(v) => { setCode(normalizeResetCode(v)); setErr(''); }} keyboardType="number-pad" maxLength={RESET_CODE_MAX + 2} />
        {err ? <Body tone="danger">{err}</Body> : null}
        {note ? <Body>{note}</Body> : null}
        <BigButton label={busy ? t('signup.confirming') : t('signup.confirm')} onPress={confirm} disabled={busy || !isResetCodeShape(code)} />
        <Body>{t('signup.noMail')}</Body>
        <Captcha onToken={setCaptchaToken} />
        <BigButton variant="secondary" label={left > 0 ? t('reset.again.wait').replace('{n}', String(left)) : t('reset.again')} onPress={resend} disabled={busy || left > 0 || (captchaEnabled && !captchaToken)} />
        <BigButton variant="secondary" label={t('signup.other')} onPress={otherEmail} disabled={busy} />
        <BigButton variant="secondary" label={t('signup.signedUp')} onPress={() => router.replace({ pathname: '/sign-in', params: { email: sentTo } })} disabled={busy} />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title={t('auth.createTitle')} disclaimer>
        <Field label={t('auth.email')} value={email} onChangeText={(v) => { setEmail(v); setMsg(''); }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" onBlur={() => setEmailLeft(true)} error={!emailOk && ((emailLeft && email.length > 0) || tapped) ? t('auth.emailHint') : undefined} />
        <Field label={t('auth.passwordMin')} value={password} onChangeText={(v) => { setPassword(v); setMsg(''); }} secureTextEntry autoComplete="new-password" invalid={!pwOk && (password.length > 0 || tapped)} />
        <PasswordHint password={password} forceShow={tapped} />
        <Captcha onToken={setCaptchaToken} />
        {msg ? <Body>{msg}</Body> : null}
        {tapped && emailOk && pwOk && needCaptcha ? <HintLine kind="problem">{t('captcha.hint')}</HintLine> : null}
        <GuardedButton label={busy ? t('auth.creating') : t('auth.createAccount')} onPress={submit} busy={busy} blocked={!emailOk || !pwOk || needCaptcha} onBlocked={() => setTapped(true)} />
        <SocialButtons verb="Sign up" />
        <TextLink href="/sign-in" label={t('auth.haveAccount')} />
    </AuthScreen>
  );
}
