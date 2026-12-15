import {
  IBMPlexMono_400Regular,
  IBMPlexMono_500Medium,
  IBMPlexMono_600SemiBold,
  IBMPlexMono_700Bold,
} from '@expo-google-fonts/ibm-plex-mono';
import {
  PixelifySans_500Medium,
  PixelifySans_700Bold,
} from '@expo-google-fonts/pixelify-sans';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { OnboardingStoryModal } from '@/components/onboarding/OnboardingStoryModal';
import { PaywallModal } from '@/components/pro/PaywallModal';
import { CrtOverlay } from '@/components/ui/CrtOverlay';
import { AppDataProvider } from '@/context/AppDataContext';
import { AuthProvider } from '@/context/AuthContext';
import { OnboardingProvider } from '@/context/OnboardingContext';
import { SubscriptionProvider, useSubscription } from '@/context/SubscriptionContext';
import { ThemeProvider, useAppTheme } from '@/theme/ThemeContext';
import { useMotionPreference } from '@/theme/motion';
import { PALETTES } from '@/theme/tokens';
import { isProThemeMode } from '@/types/todo';
import { releaseSoundEffects } from '@/utils/soundEffects';

void SplashScreen.preventAutoHideAsync().catch(() => {});

function RootShell() {
  const { palette, settings, settingsLoaded, setThemeMode, themeProgress } = useAppTheme();
  const { reducedMotion } = useMotionPreference();
  const { isHydrated: subscriptionHydrated, isPro } = useSubscription();

  useEffect(() => {
    if (
      settingsLoaded &&
      subscriptionHydrated &&
      !isPro &&
      isProThemeMode(settings.themeMode)
    ) {
      setThemeMode('bios');
    }
  }, [settingsLoaded, subscriptionHydrated, isPro, settings.themeMode, setThemeMode]);

  const activeDarkBg = palette.isDark ? palette.bg : PALETTES.bios.bg;

  const animatedShellStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      themeProgress.get(),
      [0, 1],
      [PALETTES.klasik.bg, activeDarkBg]
    ),
  }), [activeDarkBg]);

  return (
    <Animated.View style={[styles.root, animatedShellStyle]}>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="countdown" options={{ animation: reducedMotion ? 'none' : 'slide_from_right' }} />
      </Stack>
      <OnboardingStoryModal />
      <PaywallModal />
      <CrtOverlay />
    </Animated.View>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    PixelifySans_500Medium,
    PixelifySans_700Bold,
    IBMPlexMono_400Regular,
    IBMPlexMono_500Medium,
    IBMPlexMono_600SemiBold,
    IBMPlexMono_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError]);

  useEffect(() => {
    return () => {
      releaseSoundEffects();
    };
  }, []);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AuthProvider>
            <AppDataProvider>
              <SubscriptionProvider>
                <OnboardingProvider>
                  <RootShell />
                </OnboardingProvider>
              </SubscriptionProvider>
            </AppDataProvider>
          </AuthProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
