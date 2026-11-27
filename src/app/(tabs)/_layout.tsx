import { Tabs, usePathname } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { SettingsModal } from '@/components/hud/SettingsModal';
import { ConsoleTabBar } from '@/components/nav/ConsoleTabBar';
import { SaveToast } from '@/components/ui/SaveToast';
import { useAppData } from '@/context/AppDataContext';
import { useAppTheme } from '@/theme/ThemeContext';

export default function TabsLayout() {
  const { palette } = useAppTheme();
  const pathname = usePathname();
  const {
    toast,
    undoLastDelete,
    settingsOpen,
    closeSettings,
    stats,
    clearCompleted,
  } = useAppData();

  const isTodoTab = pathname === '/' || pathname === '/index';

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <View style={styles.tabsHost}>
        <Tabs
          screenOptions={{
            headerShown: false,
            sceneStyle: { backgroundColor: palette.bg },
          }}
          tabBar={(props) => <ConsoleTabBar {...props} />}
        >
          <Tabs.Screen name="index" options={{ title: 'Görevler' }} />
          <Tabs.Screen name="pomodoro" options={{ title: 'Pomodoro' }} />
          <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
        </Tabs>

        <View pointerEvents="box-none" style={styles.toastLayer}>
          <SaveToast toast={toast} onUndo={undoLastDelete} hasFab={isTodoTab} />
        </View>
      </View>

      <SettingsModal
        visible={settingsOpen}
        stats={stats}
        onClose={closeSettings}
        onClearCompleted={clearCompleted}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabsHost: {
    flex: 1,
    position: 'relative',
  },
  toastLayer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 62,
    maxWidth: 640,
    width: '100%',
    alignSelf: 'center',
    zIndex: 40,
  },
});
