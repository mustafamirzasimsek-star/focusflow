import React, { useEffect } from 'react';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path, Polygon, Rect } from 'react-native-svg';

const AnimatedPolygon = Animated.createAnimatedComponent(Polygon);

interface IconProps {
  size?: number;
  color?: string;
}

/**
 * PS1 BIOS / Bellek Kartı yöneticisinden ilham alan düşük poligonlu dönen kristal amblemi.
 * Merkez sırtı UI thread üzerinde sinüs eğrisiyle kaydırarak 3D dönüş illüzyonu verir.
 */
export function LowPolyCrystal({
  size = 34,
  primaryColor,
  lightColor,
  darkColor,
}: {
  size?: number;
  primaryColor: string;
  lightColor: string;
  darkColor: string;
}) {
  const phase = useSharedValue(0);
  const floatY = useSharedValue(0);

  useEffect(() => {
    phase.value = withRepeat(
      withTiming(Math.PI * 2, { duration: 3600, easing: Easing.linear }),
      -1,
      false
    );
    floatY.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
  }, [phase, floatY]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (floatY.value - 0.5) * 3.5 }],
  }));

  const topLeftFace = useAnimatedProps(() => {
    const ridgeX = 12 + Math.sin(phase.value) * 5.2;
    return { points: `12,2 4,12 ${ridgeX.toFixed(2)},12` };
  });

  const topRightFace = useAnimatedProps(() => {
    const ridgeX = 12 + Math.sin(phase.value) * 5.2;
    return { points: `12,2 ${ridgeX.toFixed(2)},12 20,12` };
  });

  const bottomLeftFace = useAnimatedProps(() => {
    const ridgeX = 12 + Math.sin(phase.value) * 5.2;
    return { points: `4,12 ${ridgeX.toFixed(2)},12 12,22` };
  });

  const bottomRightFace = useAnimatedProps(() => {
    const ridgeX = 12 + Math.sin(phase.value) * 5.2;
    return { points: `${ridgeX.toFixed(2)},12 20,12 12,22` };
  });

  return (
    <Animated.View style={containerStyle}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <AnimatedPolygon animatedProps={topLeftFace} fill={lightColor} />
        <AnimatedPolygon animatedProps={topRightFace} fill={primaryColor} />
        <AnimatedPolygon animatedProps={bottomLeftFace} fill={primaryColor} />
        <AnimatedPolygon animatedProps={bottomRightFace} fill={darkColor} />
        <Polygon
          points="12,2 20,12 12,22 4,12"
          fill="none"
          stroke={darkColor}
          strokeWidth={1.1}
          strokeLinejoin="miter"
        />
      </Svg>
    </Animated.View>
  );
}

export function MemoryCardIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M5 3H16L19 6V21H5V3ZM7 5V19H17V7H15V5H7Z"
        fill={color}
      />
      <Rect x="8" y="10" width="8" height="7" fill={color} opacity={0.35} />
      <Rect x="9" y="5" width="2" height="3" fill={color} />
      <Rect x="12" y="5" width="2" height="3" fill={color} />
    </Svg>
  );
}

export function CheckPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="4" y="12" width="3" height="3" fill={color} />
      <Rect x="7" y="15" width="3" height="3" fill={color} />
      <Rect x="10" y="12" width="3" height="3" fill={color} />
      <Rect x="13" y="9" width="3" height="3" fill={color} />
      <Rect x="16" y="6" width="3" height="3" fill={color} />
    </Svg>
  );
}

export function PlusPixelIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="10" y="4" width="4" height="16" fill={color} />
      <Rect x="4" y="10" width="16" height="4" fill={color} />
    </Svg>
  );
}

export function EditPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="15" y="4" width="4" height="4" fill={color} />
      <Rect x="12" y="7" width="4" height="4" fill={color} />
      <Rect x="9" y="10" width="4" height="4" fill={color} />
      <Rect x="6" y="13" width="4" height="4" fill={color} />
      <Rect x="4" y="16" width="4" height="4" fill={color} />
      <Rect x="4" y="19" width="16" height="2" fill={color} opacity={0.45} />
    </Svg>
  );
}

export function TrashPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="9" y="3" width="6" height="2" fill={color} />
      <Rect x="4" y="6" width="16" height="2" fill={color} />
      <Rect x="6" y="9" width="12" height="12" fill="none" stroke={color} strokeWidth="2" />
      <Rect x="9" y="11" width="2" height="7" fill={color} />
      <Rect x="13" y="11" width="2" height="7" fill={color} />
    </Svg>
  );
}

export function SearchPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="4" width="8" height="2" fill={color} />
      <Rect x="4" y="6" width="2" height="8" fill={color} />
      <Rect x="14" y="6" width="2" height="8" fill={color} />
      <Rect x="6" y="14" width="8" height="2" fill={color} />
      <Rect x="14" y="14" width="3" height="3" fill={color} />
      <Rect x="17" y="17" width="3" height="3" fill={color} />
    </Svg>
  );
}

export function SettingsPixelIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="10" y="3" width="4" height="3" fill={color} />
      <Rect x="10" y="18" width="4" height="3" fill={color} />
      <Rect x="3" y="10" width="3" height="4" fill={color} />
      <Rect x="18" y="10" width="3" height="4" fill={color} />
      <Rect x="6" y="6" width="12" height="12" fill="none" stroke={color} strokeWidth="2.5" />
      <Rect x="10" y="10" width="4" height="4" fill={color} />
    </Svg>
  );
}

export function ThemeConsoleIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="4" y="5" width="16" height="14" fill="none" stroke={color} strokeWidth="2" />
      <Rect x="6" y="7" width="6" height="10" fill={color} />
      <Rect x="14" y="9" width="4" height="2" fill={color} />
      <Rect x="14" y="13" width="4" height="2" fill={color} />
    </Svg>
  );
}

export function ClosePixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="5" y="5" width="3" height="3" fill={color} />
      <Rect x="8" y="8" width="3" height="3" fill={color} />
      <Rect x="11" y="11" width="2" height="2" fill={color} />
      <Rect x="13" y="8" width="3" height="3" fill={color} />
      <Rect x="16" y="5" width="3" height="3" fill={color} />
      <Rect x="8" y="13" width="3" height="3" fill={color} />
      <Rect x="5" y="16" width="3" height="3" fill={color} />
      <Rect x="13" y="13" width="3" height="3" fill={color} />
      <Rect x="16" y="16" width="3" height="3" fill={color} />
    </Svg>
  );
}

export function UndoPixelIcon({ size = 15, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="7" y="5" width="3" height="3" fill={color} />
      <Rect x="4" y="8" width="3" height="3" fill={color} />
      <Rect x="7" y="11" width="3" height="3" fill={color} />
      <Rect x="7" y="8" width="10" height="3" fill={color} />
      <Rect x="16" y="11" width="3" height="6" fill={color} />
      <Rect x="10" y="16" width="7" height="3" fill={color} />
    </Svg>
  );
}

export function CursorTriangleIcon({ size = 10, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 12 12">
      <Polygon points="2,1 11,6 2,11" fill={color} />
    </Svg>
  );
}

export function TimerPixelIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="8" y="3" width="8" height="2" fill={color} />
      <Rect x="6" y="6" width="12" height="2" fill={color} />
      <Rect x="4" y="8" width="2" height="9" fill={color} />
      <Rect x="18" y="8" width="2" height="9" fill={color} />
      <Rect x="6" y="17" width="12" height="2" fill={color} />
      <Rect x="8" y="19" width="8" height="2" fill={color} />
      <Rect x="11" y="9" width="2" height="5" fill={color} />
      <Rect x="13" y="12" width="3" height="2" fill={color} />
    </Svg>
  );
}

export function PlayPixelIcon({ size = 15, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="4" width="3" height="16" fill={color} />
      <Rect x="9" y="6" width="3" height="12" fill={color} />
      <Rect x="12" y="8" width="3" height="8" fill={color} />
      <Rect x="15" y="10" width="3" height="4" fill={color} />
    </Svg>
  );
}

export function PausePixelIcon({ size = 15, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="5" width="4" height="14" fill={color} />
      <Rect x="14" y="5" width="4" height="14" fill={color} />
    </Svg>
  );
}

export function ResetPixelIcon({ size = 15, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="5" width="3" height="3" fill={color} />
      <Rect x="3" y="8" width="3" height="3" fill={color} />
      <Rect x="6" y="11" width="3" height="3" fill={color} />
      <Rect x="6" y="8" width="10" height="2" fill={color} />
      <Rect x="16" y="8" width="2" height="8" fill={color} />
      <Rect x="6" y="16" width="12" height="2" fill={color} />
      <Rect x="6" y="14" width="2" height="2" fill={color} />
    </Svg>
  );
}

export function SkipPixelIcon({ size = 15, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="4" y="6" width="3" height="12" fill={color} />
      <Rect x="7" y="8" width="3" height="8" fill={color} />
      <Rect x="10" y="10" width="3" height="4" fill={color} />
      <Rect x="16" y="6" width="3" height="12" fill={color} />
    </Svg>
  );
}

/**
 * Pomodoro başlığı için çalışan durumda hafif nefes alan eski PC / PS1 kum saati ikonu.
 */
export function ChronoHourglassIcon({
  size = 28,
  primaryColor,
  accentColor,
  running,
}: {
  size?: number;
  primaryColor: string;
  accentColor: string;
  running: boolean;
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (running) {
      pulse.value = withRepeat(
        withTiming(1.08, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        -1,
        true
      );
    } else {
      pulse.value = withTiming(1, { duration: 220 });
    }
  }, [running, pulse]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Animated.View style={animStyle}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Rect x="5" y="3" width="14" height="2" fill={primaryColor} />
        <Rect x="5" y="19" width="14" height="2" fill={primaryColor} />
        <Polygon points="6,5 18,5 13,12 11,12" fill={accentColor} />
        <Polygon points="11,12 13,12 18,19 6,19" fill={primaryColor} opacity={0.85} />
        <Rect x="11" y="14" width="2" height="3" fill={accentColor} />
      </Svg>
    </Animated.View>
  );
}

export function ProfilePixelIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="9" y="4" width="6" height="2" fill={color} />
      <Rect x="8" y="6" width="8" height="5" fill={color} />
      <Rect x="9" y="11" width="6" height="1" fill={color} />
      <Rect x="6" y="14" width="12" height="2" fill={color} />
      <Rect x="4" y="16" width="16" height="4" fill={color} />
    </Svg>
  );
}

export function ShieldPixelIcon({ size = 18, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="5" y="3" width="14" height="2" fill={color} />
      <Rect x="4" y="5" width="2" height="8" fill={color} />
      <Rect x="18" y="5" width="2" height="8" fill={color} />
      <Rect x="6" y="13" width="2" height="4" fill={color} />
      <Rect x="16" y="13" width="2" height="4" fill={color} />
      <Rect x="8" y="17" width="3" height="2" fill={color} />
      <Rect x="13" y="17" width="3" height="2" fill={color} />
      <Rect x="11" y="19" width="2" height="2" fill={color} />
      <Rect x="9" y="8" width="6" height="6" fill={color} opacity={0.4} />
    </Svg>
  );
}

export function EyePixelIcon({ size = 16, color = '#000', hidden = false }: IconProps & { hidden?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="7" width="12" height="2" fill={color} />
      <Rect x="4" y="9" width="2" height="6" fill={color} />
      <Rect x="18" y="9" width="2" height="6" fill={color} />
      <Rect x="6" y="15" width="12" height="2" fill={color} />
      <Rect x="10" y="10" width="4" height="4" fill={color} />
      {hidden ? <Rect x="4" y="11" width="16" height="2" fill={color} /> : null}
    </Svg>
  );
}

export function SyncPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="6" y="5" width="10" height="2" fill={color} />
      <Rect x="14" y="3" width="2" height="2" fill={color} />
      <Rect x="16" y="5" width="2" height="2" fill={color} />
      <Rect x="4" y="7" width="2" height="5" fill={color} />
      <Rect x="8" y="17" width="10" height="2" fill={color} />
      <Rect x="6" y="17" width="2" height="2" fill={color} />
      <Rect x="8" y="19" width="2" height="2" fill={color} />
      <Rect x="18" y="12" width="2" height="5" fill={color} />
    </Svg>
  );
}

export function LogoutPixelIcon({ size = 16, color = '#000' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x="4" y="4" width="9" height="2" fill={color} />
      <Rect x="4" y="6" width="2" height="12" fill={color} />
      <Rect x="4" y="18" width="9" height="2" fill={color} />
      <Rect x="10" y="11" width="9" height="2" fill={color} />
      <Rect x="16" y="8" width="2" height="2" fill={color} />
      <Rect x="18" y="10" width="2" height="4" fill={color} />
      <Rect x="16" y="14" width="2" height="2" fill={color} />
    </Svg>
  );
}
