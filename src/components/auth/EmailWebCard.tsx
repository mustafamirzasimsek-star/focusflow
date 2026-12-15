import { useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useI18n } from '@/i18n/useI18n';
import { useAppTheme } from '@/theme/ThemeContext';

type Mode = 'login' | 'register' | 'reset';

export function EmailWebCard({ recovery = false }: { recovery?: boolean }) {
  const { signIn, signUp, requestPasswordReset, finishPasswordReset, signOut } = useAuth();
  const { palette } = useAppTheme();
  const { t } = useI18n();
  const { showToast } = useAppData();
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const needsPasswordConfirmation = recovery || mode === 'register';
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [failed, setFailed] = useState(false);
  const label = recovery ? t('Yeni şifre belirle', 'Set a new password')
    : mode === 'register' ? t('Hesap oluştur', 'Create an account')
    : mode === 'reset' ? t('Şifremi yenile', 'Reset password')
    : t('E-posta ile giriş', 'Sign in with email');
  const changeMode = (next: Mode) => {
    setMode(next);
    setPassword('');
    setPasswordConfirmation('');
    setShowPassword(false);
    setNotice('');
    setFailed(false);
  };
  const warn = (message: string) => {
    setFailed(true);
    setNotice(message);
  };
  const submit = async () => {
    if (busy) return;
    setFailed(false);
    setNotice('');
    const addr = email.trim();
    if (!recovery && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) {
      warn(t('Geçerli bir e-posta adresi gir.', 'Enter a valid email address.'));
      return;
    }
    if (needsPasswordConfirmation && password.length < 12) {
      warn(t('En az 12 karakterli bir şifre seç.', 'Choose a password with at least 12 characters.'));
      return;
    }
    if (needsPasswordConfirmation && password !== passwordConfirmation) {
      warn(t('Şifreler eşleşmiyor.', 'The passwords do not match.'));
      return;
    }
    if (mode === 'login' && !recovery && !password) {
      warn(t('Şifreni gir.', 'Enter your password.'));
      return;
    }
    setBusy(true);
    try {
      if (recovery) {
        const res = await finishPasswordReset(password);
        if (!res.ok) warn(res.error ?? t('Şifre değişmedi. Yeni bir bağlantı iste.', 'Password was not changed. Request a new link.'));
        else {
          setPassword('');
          setPasswordConfirmation('');
          setShowPassword(false);
          showToast(t('Şifren yenilendi.', 'Your password was updated.'));
        }
      } else if (mode === 'reset') {
        const res = await requestPasswordReset(addr);
        if (!res.ok) warn(res.error ?? t('Şu anda gönderilemedi.', 'Could not send the email right now.'));
        else setNotice(t('Bu adres kayıtlıysa bir bağlantı alacaksın. Bağlantıyı bu tarayıcıda aç.', 'If this email is registered, you’ll get a link. Open it in this browser.'));
      } else if (mode === 'register') {
        const res = await signUp(addr, password, '');
        if (!res.ok) warn(res.error ?? t('Kayıt tamamlanamadı.', 'Sign-up could not be completed.'));
        else {
          setPassword('');
          setPasswordConfirmation('');
          setShowPassword(false);
          setNotice(t('Doğrulama bağlantısı için e-postanı kontrol et. Bağlantıyı bu tarayıcıda aç.', 'Check your email for a verification link. Open it in this browser.'));
        }
      } else {
        const res = await signIn(addr, password);
        if (!res.ok) warn(res.error ?? t('Giriş yapılamadı.', 'Could not sign in.'));
        else setPassword('');
      }
    } catch {
      warn(t('Bağlantıyı kontrol et ve tekrar dene.', 'Check your connection and try again.'));
    } finally {
      setBusy(false);
    }
  };
  const fieldStyle = [styles.field, { color: palette.ink, backgroundColor: palette.bgSecondary, borderColor: palette.borderSubtle }];
  const emailLabel = t('E-posta adresi', 'Email address');
  const pwLabel = recovery ? t('Yeni şifre', 'New password') : t('Şifre', 'Password');
  const confirmLabel = t('Şifreyi tekrar gir', 'Confirm password');
  const visibilityLabel = showPassword ? t('Şifreyi gizle', 'Hide password') : t('Şifreyi göster', 'Show password');
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.borderSubtle }]}>
      <Text accessibilityRole="header" style={[styles.heading, { color: palette.ink }]}>{label}</Text>
      {!recovery ? <TextInput accessibilityLabel={emailLabel} placeholder={emailLabel}
        placeholderTextColor={palette.inkMuted} autoCapitalize="none" autoCorrect={false}
        keyboardType="email-address" autoComplete="email" editable={!busy}
        value={email} onChangeText={setEmail} style={fieldStyle} /> : null}
      {recovery || mode !== 'reset' ? <>
        <View style={styles.passwordRow}>
          <TextInput accessibilityLabel={pwLabel} placeholder={pwLabel}
            placeholderTextColor={palette.inkMuted} autoCapitalize="none" autoCorrect={false}
            secureTextEntry={!showPassword} autoComplete={needsPasswordConfirmation ? 'new-password' : 'current-password'}
            editable={!busy} value={password} onChangeText={setPassword} style={[fieldStyle, styles.passwordField]} />
          <Pressable accessibilityRole="button" accessibilityLabel={visibilityLabel} disabled={busy}
            onPress={() => setShowPassword((visible) => !visible)} style={styles.visibilityButton}>
            <Text style={{ color: palette.brand.primary }}>{showPassword ? t('Gizle', 'Hide') : t('Göster', 'Show')}</Text>
          </Pressable>
        </View>
        {needsPasswordConfirmation ? <TextInput accessibilityLabel={confirmLabel} placeholder={confirmLabel}
          placeholderTextColor={palette.inkMuted} autoCapitalize="none" autoCorrect={false}
          secureTextEntry={!showPassword} autoComplete="new-password" editable={!busy}
          value={passwordConfirmation} onChangeText={setPasswordConfirmation} style={fieldStyle} /> : null}
      </> : null}
      {notice ? <Text accessibilityRole="alert" style={{ color: failed ? palette.danger : palette.ink }}>{notice}</Text> : null}
      <BevelButton accessibilityRole="button" accessibilityLabel={label}
        disabled={busy} accessibilityState={{ disabled: busy, busy }} onPress={() => void submit()}
        backgroundColor={palette.brand.primary} pressedBackgroundColor={palette.brand.primaryPressed}
        contentStyle={styles.action}>
        <Text style={{ color: palette.brand.onPrimary, fontWeight: '600' }}>
          {busy ? t('Bekle…', 'Please wait…') : label}
        </Text>
      </BevelButton>
      {recovery ? <Pressable accessibilityRole="button" onPress={() => {
        void signOut().then((ok) => {
          if (!ok) warn(t('Çıkış yapılamadı. Tekrar dene.', 'Could not sign out. Please try again.'));
        });
      }} disabled={busy}>
        <Text style={{ color: palette.brand.primary }}>{t('Vazgeç ve çıkış yap', 'Cancel and sign out')}</Text>
      </Pressable> : <>
        <Pressable accessibilityRole="button" onPress={() => changeMode(mode === 'login' ? 'register' : 'login')} disabled={busy}>
          <Text style={{ color: palette.brand.primary }}>{mode === 'login' ? t('Yeni hesap aç', 'Create an account') : t('Girişe dön', 'Back to sign in')}</Text>
        </Pressable>
        {mode === 'login' ? <Pressable accessibilityRole="button" onPress={() => changeMode('reset')} disabled={busy}>
          <Text style={{ color: palette.brand.primary }}>{t('Şifremi unuttum', 'Forgot password')}</Text>
        </Pressable> : null}
        {mode === 'register' ? <Pressable accessibilityRole="link"
          onPress={() => void Linking.openURL('https://github.com/mustafamirzasimsek/focusflow/blob/main/docs/web-account-privacy.md').catch(() => undefined)}>
          <Text style={{ color: palette.brand.primary }}>{t('Hesap ve gizlilik', 'Accounts and privacy')}</Text>
        </Pressable> : null}
        <Text style={{ color: palette.inkMuted }}>
          {t('Hesap isteğe bağlıdır. Görevler ve odak geçmişi bu tarayıcıda kalır; giriş yapınca buluta yüklenmez.',
            'Accounts are optional. Tasks and focus history stay in this browser and are not uploaded when you sign in.')}
        </Text>
      </>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 12, padding: 18, gap: 13 },
  heading: { fontSize: 19, fontWeight: '700' },
  field: { minHeight: 45, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 16 },
  passwordRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  passwordField: { flex: 1, minWidth: 0 },
  visibilityButton: { paddingHorizontal: 8, minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center' },
  action: { paddingHorizontal: 14, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
