import { useState } from 'react';
import { Text, View } from 'react-native';
import { BevelButton } from '@/components/ui/BevelBox';
import { useI18n } from '@/i18n/useI18n';
import { googleWebAccounts, googleWebRedirect, supabase } from '@/lib/supabase';
import { useAppTheme } from '@/theme/ThemeContext';

export function GoogleWebAccountCard() {
  const { t } = useI18n();
  const { palette } = useAppTheme();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const label = t('Google ile giriş yap', 'Sign in with Google');

  async function signIn() {
    if (!googleWebAccounts || !supabase || busy || typeof window === 'undefined') return;
    setBusy(true);
    setFailed(false);
    try {
      const { error, data } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: googleWebRedirect },
      });
      if (!error && data.url) return;
    } catch {
      // Keep provider details and credentials out of the UI and logs.
    }
    setFailed(true);
    setBusy(false);
  }

  return (
    <View style={{ gap: 10, paddingVertical: 12 }}>
      <BevelButton
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ busy, disabled: busy }}
        disabled={busy}
        onPress={() => void signIn()}
        backgroundColor={palette.surface}
        pressedBackgroundColor={palette.surfaceInteractive}
      >
        <Text style={{ color: palette.ink }}>{label}</Text>
      </BevelButton>
      <Text style={{ color: palette.inkMuted }}>
        {t(
          'Hesap açmadan kullanmaya devam edebilirsin. Görevlerin ve odak kayıtların bu tarayıcıda kalır.',
          'You can keep using Butino without an account. Tasks and focus records stay in this browser.'
        )}
      </Text>
      {failed ? (
        <Text accessibilityRole="alert" style={{ color: palette.danger }}>
          {t('Google ile giriş başlatılamadı. Tekrar dene.', 'Could not start Google sign-in. Try again.')}
        </Text>
      ) : null}
    </View>
  );
}
