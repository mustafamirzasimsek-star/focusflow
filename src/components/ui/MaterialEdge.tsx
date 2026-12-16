import React from 'react';
import { StyleSheet, View } from 'react-native';

/** A small machined lip, not a second card or a live effect. */
export function MaterialEdge({ light, shade, strength = .42, inset = 9 }: {
  light: string;
  shade?: string;
  strength?: number;
  inset?: number;
}) {
  return <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
    testID="material-edge" style={styles.frame}>
    <View style={[styles.line, { left: inset, right: inset, top: 0, backgroundColor: light, opacity: strength }]} />
    {shade && <View style={[styles.line, { left: inset, right: inset, bottom: 0, backgroundColor: shade, opacity: strength * .65 }]} />}
  </View>;
}

const styles = StyleSheet.create({
  frame: { ...StyleSheet.absoluteFill, zIndex: 1 },
  line: { position: 'absolute', height: 1, borderRadius: 1 },
});
