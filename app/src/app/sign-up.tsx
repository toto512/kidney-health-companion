import { useState } from 'react';
import { SocialButtons } from '@/components/SocialButtons';
import { Captcha, captchaEnabled, currentCaptchaToken, resetCaptcha } from '@/components/Captcha';
import { AuthScreen, Body, Field, TextLink } from '@/components/ui';
import { GuardedButton, HintLine, PasswordHint } from '@/components/FormHint';
import { passwordProblem, signUpKey } from '@/lib/authErrors';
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

  async function submit() {
    setBusy(true); setMsg('');
    const { error } = await supabase.auth.signUp({ email: email.trim(), password, options: { captchaToken: currentCaptchaToken(captchaToken), emailRedirectTo: siteUrl() } });
    setCaptchaToken(null); resetCaptcha();
    setMsg(error ? t(signUpKey[passwordProblem(error)]) : t('auth.checkEmail'));
    setBusy(false);
  }

  return (
    <AuthScreen title={t('auth.createTitle')} disclaimer>
        <Field label={t('auth.email')} value={email} onChangeText={(v) => { setEmail(v); setMsg(''); }} autoCapitalize="none" keyboardType="email-address" autoComplete="email" onBlur={() => setEmailLeft(true)} />
        {!emailOk && ((emailLeft && email.length > 0) || tapped) ? <HintLine kind="problem">{t('auth.emailHint')}</HintLine> : null}
        <Field label={t('auth.passwordMin')} value={password} onChangeText={(v) => { setPassword(v); setMsg(''); }} secureTextEntry autoComplete="new-password" />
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
