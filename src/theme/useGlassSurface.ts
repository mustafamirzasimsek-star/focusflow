import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { glassTint } from './glassTokens';

export { glassTint };

/** Browser glass is optional, and returns to opaque when accessibility calls for it. */
export function useGlassSurface() {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function' || typeof CSS === 'undefined') return;
    if (!CSS.supports('backdrop-filter', 'blur(1px)') &&
      !CSS.supports('-webkit-backdrop-filter', 'blur(1px)')) return;
    const modes = [window.matchMedia('(prefers-reduced-transparency: reduce)'), window.matchMedia('(forced-colors: active)'), window.matchMedia('(prefers-contrast: more)')];
    const sync = () => setEnabled(modes.every((mode) => !mode.matches));
    let active = true;
    const update = () => { if (active) sync(); };
    queueMicrotask(update);
    modes.forEach((mode) => mode.addEventListener ? mode.addEventListener('change', update) : mode.addListener?.(update));
    return () => {
      active = false;
      modes.forEach((mode) => mode.removeEventListener ? mode.removeEventListener('change', update) : mode.removeListener?.(update));
    };
  }, []);
  return enabled;
}
