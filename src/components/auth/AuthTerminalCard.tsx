import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import {
  CursorTriangleIcon,
  EyePixelIcon,
  MemoryCardIcon,
  ProfilePixelIcon,
} from '@/components/icons/RetroIcons';
import { BevelBox, BevelButton } from '@/components/ui/BevelBox';
import { useAppData } from '@/context/AppDataContext';
import { useAuth } from '@/context/AuthContext';
import { useAppTheme } from '@/theme/ThemeContext';
import { FONTS, SPACING } from '@/theme/tokens';
import { triggerSelectHaptic, triggerSuccessHaptic } from '@/utils/haptics';
import { playSoundEffect } from '@/utils/soundEffects';

type AuthMode = 'login' | 'register';

/**
 * Oturum kapalıyken Profil sekmesinde gösterilen ferah PS1 / Eski PC Giriş & Kayıt terminali.
 */
export function AuthTerminalCard() {
  const { palette, settings } = useAppTheme();
  const { signIn, signUp } = useAuth();
  const { showToast } = useAppData();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const tabIndicator = useSharedValue(0);

  useEffect(() => {
    tabIndicator.value = withTiming(mode === 'login' ? 0 : 1, { duration: 180 });
  }, [mode, tabIndicator]);

  const indicatorStyle = useAnimatedStyle(() => ({
    left: `${tabIndicator.value * 50}%`,
  }));

  const switchMode = (nextMode: AuthMode) => {
    if (nextMode === mode) return;
    void triggerSelectHaptic(settings.hapticsEnabled);
    void playSoundEffect('click', settings.soundEnabled);
    setMode(nextMode);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setErrorMsg('Lütfen geçerli bir e-posta adresi gir.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Şifre en az 6 karakter olmalıdır.');
      return;
    }
    if (mode === 'register' && displayName.trim().length < 2) {
      setErrorMsg('Lütfen en az 2 karakterlik bir oyuncu/görünen ad yaz.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await signIn(trimmedEmail, password);
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Giriş yapılamadı.');
        } else {
          void triggerSuccessHaptic(settings.hapticsEnabled);
          void playSoundEffect('complete', settings.soundEnabled);
          showToast('OTURUM AÇILDI · SENKRONİZASYON BAŞLADI');
        }
      } else {
        const res = await signUp(trimmedEmail, password, displayName);
        if (!res.ok) {
          setErrorMsg(res.error ?? 'Kayıt oluşturulamadı.');
        } else if (res.needsEmailConfirmation) {
          void triggerSuccessHaptic(settings.hapticsEnabled);
          void playSoundEffect('complete', settings.soundEnabled);
          setInfoMsg(
            'Doğrulama e-postası gönderildi! Gelen kutundaki bağlantıyı onayladıktan sonra giriş yapabilirsin.'
          );
          setMode('login');
        } else {
          void triggerSuccessHaptic(settings.hapticsEnabled);
          void playSoundEffect('complete', settings.soundEnabled);
          showToast('HESAP OLUŞTURULDU · HOŞ GELDİN');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      {/* Mod Seçici (GİRİŞ YAP / KAYIT OL) */}
      <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.tabsOuter}>
        <View style={styles.tabsTrack}>
          <Animated.View
            style={[
              styles.activeIndicator,
              indicatorStyle,
              {
                backgroundColor: palette.surface,
                borderColor: palette.bevelOutline,
              },
            ]}
          />

          <Pressable onPress={() => switchMode('login')} style={styles.tabItem}>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: mode === 'login' ? palette.ink : palette.inkMuted,
                  fontFamily: mode === 'login' ? FONTS.displayBold : FONTS.display,
                },
              ]}
            >
              GİRİŞ YAP
            </Text>
          </Pressable>

          <Pressable onPress={() => switchMode('register')} style={styles.tabItem}>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: mode === 'register' ? palette.ink : palette.inkMuted,
                  fontFamily: mode === 'register' ? FONTS.displayBold : FONTS.display,
                },
              ]}
            >
              KAYIT OL
            </Text>
          </Pressable>
        </View>
      </BevelBox>

      {/* Eski PC / PS1 Giriş Penceresi */}
      <BevelBox backgroundColor={palette.surface} innerStyle={styles.windowInner}>
        <View
          style={[
            styles.windowBar,
            { backgroundColor: palette.primary, borderBottomColor: palette.bevelOutline },
          ]}
        >
          <View style={styles.windowBarLeft}>
            <CursorTriangleIcon size={8} color={palette.primaryText} />
            <Text
              style={[
                styles.windowBarTitle,
                { color: palette.primaryText, fontFamily: FONTS.displayBold },
              ]}
            >
              {mode === 'login' ? 'OTURUM_AÇ.EXE' : 'YENİ_KAYIT.EXE'}
            </Text>
          </View>
          <ProfilePixelIcon size={15} color={palette.primaryText} />
        </View>

        <View style={styles.formBody}>
          {mode === 'register' ? (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
                OYUNCU / GÖRÜNEN AD
              </Text>
              <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
                <TextInput
                  value={displayName}
                  onChangeText={(text) => {
                    setDisplayName(text);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Örn: Kaptan Piksel"
                  placeholderTextColor={palette.inkSubtle}
                  maxLength={40}
                  style={[styles.input, { color: palette.ink, fontFamily: FONTS.monoMedium }]}
                />
              </BevelBox>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
              E-POSTA ADRESİ
            </Text>
            <BevelBox variant="inset" backgroundColor={palette.surfaceAlt}>
              <TextInput
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="ornek@eposta.com"
                placeholderTextColor={palette.inkSubtle}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={[styles.input, { color: palette.ink, fontFamily: FONTS.mono }]}
              />
            </BevelBox>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: palette.inkMuted, fontFamily: FONTS.display }]}>
              ŞİFRE
            </Text>
            <BevelBox
              variant="inset"
              backgroundColor={palette.surfaceAlt}
              innerStyle={styles.passwordRow}
            >
              <TextInput
                value={password}
                onChangeText={(text) => {
                  setPassword(text);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="En az 6 karakter"
                placeholderTextColor={palette.inkSubtle}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                returnKeyType="done"
                onSubmitEditing={() => void handleSubmit()}
                style={[styles.passwordInput, { color: palette.ink, fontFamily: FONTS.mono }]}
              />
              <Pressable
                accessibilityLabel={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}
                onPress={() => setShowPassword((prev) => !prev)}
                hitSlop={8}
                style={styles.eyeBtn}
              >
                <EyePixelIcon size={16} color={palette.inkMuted} hidden={!showPassword} />
              </Pressable>
            </BevelBox>
          </View>

          {errorMsg ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: palette.dangerSoft, borderColor: palette.danger },
              ]}
            >
              <Text style={[styles.alertText, { color: palette.danger, fontFamily: FONTS.mono }]}>
                {errorMsg}
              </Text>
            </View>
          ) : null}

          {infoMsg ? (
            <View
              style={[
                styles.alertBox,
                { backgroundColor: palette.successSoft, borderColor: palette.success },
              ]}
            >
              <Text style={[styles.alertText, { color: palette.success, fontFamily: FONTS.mono }]}>
                {infoMsg}
              </Text>
            </View>
          ) : null}

          <BevelButton
            disabled={submitting}
            onPress={() => void handleSubmit()}
            backgroundColor={palette.primary}
            pressedBackgroundColor={palette.primary}
            contentStyle={styles.submitBtnContent}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={palette.primaryText} />
            ) : (
              <Text
                style={[
                  styles.submitBtnText,
                  { color: palette.primaryText, fontFamily: FONTS.displayBold },
                ]}
              >
                {mode === 'login' ? 'OTURUM AÇ' : 'HESAP OLUŞTUR'}
              </Text>
            )}
          </BevelButton>
        </View>
      </BevelBox>

      {/* Sade Bulut Senkron Bilgilendirmesi */}
      <BevelBox variant="inset" backgroundColor={palette.surfaceAlt} innerStyle={styles.hintRow}>
        <MemoryCardIcon size={15} color={palette.primary} />
        <Text style={[styles.hintText, { color: palette.inkMuted, fontFamily: FONTS.mono }]}>
          Giriş yaptığında cihazındaki görevler bulut hesabına güvenle aktarılır.
        </Text>
      </BevelBox>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: SPACING.md,
  },
  tabsOuter: {
    padding: 3,
  },
  tabsTrack: {
    flexDirection: 'row',
    position: 'relative',
    height: 36,
    overflow: 'hidden',
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    width: '50%',
    borderWidth: 1.5,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabLabel: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  windowInner: {
    overflow: 'hidden',
  },
  windowBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderBottomWidth: 1.5,
  },
  windowBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  windowBarTitle: {
    fontSize: 13,
    letterSpacing: 0.6,
  },
  formBody: {
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    letterSpacing: 0.5,
  },
  input: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
  },
  eyeBtn: {
    padding: 4,
  },
  alertBox: {
    borderWidth: 1.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  alertText: {
    fontSize: 12,
    lineHeight: 17,
  },
  submitBtnContent: {
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontSize: 14,
    letterSpacing: 0.7,
  },
  hintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hintText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 16,
  },
});
