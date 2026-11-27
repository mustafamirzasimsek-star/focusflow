import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect } from 'react-native-svg';
import { useAppTheme } from '@/theme/ThemeContext';

/**
 * Okunabilirliği bozmayan çok hafif (~%3) CRT tarama çizgisi katmanı.
 */
export function CrtOverlay() {
  const { palette, settings } = useAppTheme();

  if (!settings.crtEnabled) {
    return null;
  }

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.overlay]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="ps1-crt-scanlines" width="4" height="4" patternUnits="userSpaceOnUse">
            <Rect x="0" y="0" width="4" height="1.5" fill={palette.crtLine} />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#ps1-crt-scanlines)" />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
  },
});
