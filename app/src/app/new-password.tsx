import { router } from 'expo-router';
import { useState } from 'react';
import { AuthScreen, Body, Field } from '@/components/ui';
import { GuardedButton, PasswordHint } from '@/components/FormHint';
import { newPasswordKey, passwordProblem } from '@/lib/authErrors';
import { checkPassword } from '@/lib/passwordRules';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/i18n/I18nProvider';
import { supabase } from '@/lib/supabase';

export default function NewPassword() {
  const { clearRecovery } = useAuth();
  const { t } = useI18n();
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [tapped, setTapped] = useState(false);

  async function save() {
    setBusy(true); setMsg('');
    const { error } = await supabase.auth.updateUser({ password });
    if (error) { setMsg(t(newPasswordKey[passwordProblem(error)])); setBusy(false); return; }
    clearRecovery();
    router.replace('/');
  }

  return (
    <AuthScreen title={t('newpw.title')}>
        <Field label={t('newpw.label')} value={password} onChangeText={(v) => { setPassword(v); setMsg(''); }} secureTextEntry autoComplete="new-password" invalid={(password.length > 0 || tapped) && !checkPassword(password).ok} />
        <PasswordHint password={password} forceShow={tapped} />
        {msg ? <Body tone="danger">{msg}</Body> : null}
        <GuardedButton label={busy ? t('profile.saving') : t('newpw.save')} onPress={save} busy={busy} blocked={!checkPassword(password).ok} onBlocked={() => setTapped(true)} />
    </AuthScreen>
  );
}
