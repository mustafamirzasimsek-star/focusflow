import { lazy, Suspense, useEffect, useRef, useSyncExternalStore, type ComponentType } from 'react';
import type { OpticalTrialProps } from './OpticalTrial';
import type { GlassLayerProps } from './vendor/liquid-glass/glass-layer';
import { useOpticalDemo } from './OpticalDemoContext';
// No optical renderer chunk is loaded until the visitor turns on demo mode.
const GlassLayer = lazy<ComponentType<GlassLayerProps>>(() => import('./vendor/liquid-glass/glass-layer').then(
  (source) => ({ default: source.GlassLayer }),
  () => ({ default: () => null }), // A failed chunk load leaves the locally drawn CSS fallback.
));

const readContrast = [
  '(prefers-reduced-transparency: reduce)',
  '(prefers-contrast: more)',
  '(forced-colors: active)',
];
const doNotSample = 'input,textarea,[contenteditable],[data-glass-host],[data-testid="dock-selection-pill"],[data-testid="email-account"]';
const fallbackCSS = `
  [data-butino-optics]:not([data-glass-ready]) {
    background-image:
      radial-gradient(118% 96% at 32% -34%, rgb(255 255 255 / .72), rgb(255 255 255 / .18) 55%, transparent 78%),
      linear-gradient(145deg, rgb(255 255 255 / .12), transparent 42%, rgb(103 151 255 / .20) 88%, rgb(238 179 255 / .22));
    box-shadow: inset 0 1.5px 1px rgb(255 255 255 / .76),
      inset 1px 0 2px rgb(150 225 255 / .35),
      inset -1px -1.25px 2px rgb(211 160 255 / .37),
      inset 0 -5px 8px -5px rgb(17 30 67 / .36);
  }
  [data-butino-optics="action"]:not([data-glass-ready]) {
    background-image:
      radial-gradient(92% 115% at 27% -55%, rgb(255 255 255 / .58), transparent 83%),
      linear-gradient(172deg, rgb(255 255 255 / .08), transparent 50%, rgb(10 17 48 / .28));
  }
  [data-butino-optics="dock"]:not([data-glass-ready]) {
    box-shadow: inset 0 1.5px 1px rgb(255 255 255 / .87),
      inset 1.5px 0 2px rgb(150 225 255 / .44),
      inset -1.5px -1.25px 2px rgb(211 160 255 / .38),
      inset 0 -5px 8px -5px rgb(17 30 67 / .35);
  }
  @media (hover:hover) and (prefers-reduced-motion:no-preference) {
    [data-testid]:is(:hover, :focus-visible) > [data-butino-optics]:not([data-glass-ready]):not([data-butino-optics="dock"]) {
      filter: brightness(1.035) saturate(1.16);
    }
  }
`;

function subscribeToDisplayAvailability(onChange: () => void) {
  const queries = readContrast.map((query) => window.matchMedia(query));
  document.addEventListener('visibilitychange', onChange);
  queries.forEach((query) => query.addEventListener('change', onChange));
  return () => {
    document.removeEventListener('visibilitychange', onChange);
    queries.forEach((query) => query.removeEventListener('change', onChange));
  };
}

function canShowOptics() {
  return !document.hidden && !readContrast.some((query) => window.matchMedia(query).matches);
}

export function OpticalTrial(props: OpticalTrialProps) {
  const { enabled } = useOpticalDemo();
  return enabled && !props.disabled ? <OpticsLayer {...props} /> : null;
}

function OpticsLayer({ kind, tint, dark, triggerId }: OpticalTrialProps) {
  const available = useSyncExternalStore(subscribeToDisplayAvailability, canShowOptics, () => false);
  const host = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = host.current;
    const movingPill = node?.parentElement;
    if (!available || kind !== 'dock' || !node || !movingPill) return;
    let previous = movingPill.style.transform;
    let frame = 0;
    const watch = new MutationObserver(() => {
      const next = movingPill.style.transform;
      if (next === previous) return;
      previous = next;
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        node.dispatchEvent(new Event('glass-measure'));
      });
    });
    watch.observe(movingPill, { attributes: true, attributeFilter: ['style'] });
    return () => { watch.disconnect(); cancelAnimationFrame(frame); };
  }, [available, kind]);
  if (!available) return null;
  const dock = kind === 'dock';
  const hero = kind === 'action';
  return (
    <>
    <style href="butino-optical-trial" precedence="default">{fallbackCSS}</style>
    <span
      ref={host}
      aria-hidden="true"
      data-glass-host=""
      data-butino-optics={kind}
      style={{
        position: 'absolute', inset: 0, isolation: 'isolate', pointerEvents: 'none',
        borderRadius: 'inherit', backgroundColor: tint, zIndex: 0, display: 'block',
      }}
    >
      <Suspense fallback={null}>
        <GlassLayer
          material={dock ? 'clear' : 'tinted'}
          trigger={triggerId ? `[data-testid="${triggerId}"]` : undefined}
          except={doNotSample}
          tint={dock ? (dark ? 0.43 : 0.54) : undefined}
          blur={dock ? 0.65 : 0}
          pull={false}
          swell={!dock}
          slack={dock ? { x: 304, y: 20, fixedWidth: true } : 0}
          optics={{
            tintColor: tint,
            borderColor: dark ? '#dcecff' : '#ffffff',
            borderAlpha: dock ? 0.62 : 0.32,
            borderWidth: 0.85,
            refraction: 0.82,
            magnify: 0.12,
            dispersion: 0.075,
            clearBlurEdge: 0.8,
            saturation: 1.12,
            reflection: hero ? 0.62 : 0.42,
            caustic: 0.4,
          }}
        />
      </Suspense>
    </span>
    </>
  );
}
