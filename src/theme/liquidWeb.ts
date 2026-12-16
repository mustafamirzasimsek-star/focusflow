import { GLASS_FINISH_ALPHA } from './glassTokens';
import { prismRimPoint } from './prismField';
import { LENS_TARGETS } from './prismLens';

const PRISM_SURFACES = `:is(${LENS_TARGETS})`;
const MAGNETIC_BUTTONS = ':is([data-testid="crystal-dock"] [role="button"], [data-testid="crystal-fab"], [data-testid="crystal-task-header"] [role="button"])';
// A tiled rasterized SVG used as a surface texture, not an animated noise filter.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.89' numOctaves='3' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** SVG shifts the painted backdrop, never the interactive controls or their labels. */
export const LIQUID_WEB_CSS = `
  html[data-butino-material="liquid"] {
    --glass-center-opacity: ${GLASS_FINISH_ALPHA.light.center};
    --glass-dock-opacity: ${GLASS_FINISH_ALPHA.light.dock};
    --glass-edge-opacity: .88;
    --glass-glint: ${GLASS_FINISH_ALPHA.light.glint};
    --glass-rim: .86;
    --glass-ambient: .25;
  }
  html[data-butino-glass-palette="liquid"] {
    --glass-center-opacity: ${GLASS_FINISH_ALPHA.crystal.center};
    --glass-dock-opacity: ${GLASS_FINISH_ALPHA.crystal.dock};
  }
  html[data-butino-glass-dark="true"] {
    --glass-center-opacity: ${GLASS_FINISH_ALPHA.dark.center};
    --glass-dock-opacity: ${GLASS_FINISH_ALPHA.dark.dock};
    --glass-edge-opacity: .95;
    --glass-glint: ${GLASS_FINISH_ALPHA.dark.glint};
    --glass-rim: .52;
    --glass-ambient: .52;
  }
  html[data-butino-material="liquid"] [data-testid="butino-canvas"] {
    background-image:
      radial-gradient(ellipse at 12% 16%, rgb(var(--butino-glass-face, 250 253 255) / .93) 0%, transparent 47%),
      radial-gradient(ellipse at 89% 76%, rgb(var(--butino-glass-soft, 221 215 245) / .92) 0%, transparent 56%),
      radial-gradient(ellipse at 8% 95%, rgb(var(--butino-glass-accent, 189 229 238) / var(--glass-ambient, .25)) 0%, transparent 62%),
      linear-gradient(154deg, var(--butino-glass-bg, #edf4fe), var(--butino-glass-deep, #c6d7ee));
  }
  @media (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (prefers-reduced-transparency: no-preference) and (prefers-contrast: no-preference) {
    html[data-butino-material="liquid"] [data-testid="butino-canvas"] { overflow: hidden; }
    html[data-butino-material="liquid"] [data-testid="butino-canvas"]::before {
      content: "";
      position: absolute;
      inset: -8%;
      pointer-events: none;
      background:
        radial-gradient(ellipse at 23% 42%, rgb(var(--butino-glass-accent, 141 211 237) / .19), transparent 48%),
        radial-gradient(ellipse at 76% 61%, rgb(var(--butino-glass-soft, 185 167 232) / .63), transparent 50%),
        radial-gradient(ellipse at 52% 14%, rgb(var(--butino-glass-face, 255 252 255) / .64), transparent 40%);
      animation: butino-prism-tide 24s ease-in-out infinite alternate;
    }
    @keyframes butino-prism-tide {
      from { transform: translate3d(-2%,1%,0) scale(1.01); }
      55% { transform: translate3d(4%,-4%,0) scale(1.07); }
      to { transform: translate3d(1%,4%,0) scale(1.02); }
    }
  }
  [data-testid="crystal-swatch"] {
    background-image: linear-gradient(130deg,#f0faff 10%,#b8dfea 49%,#ddd2f4 88%);
    border-radius: 14px !important;
  }
  [data-testid="crystal-swatch"] > div {
    background-color: rgba(255,255,255,.62) !important;
    border-radius: 8px !important;
    border-color: rgba(255,255,255,.9) !important;
    box-shadow: inset 0 1px 1px white, 0 3px 7px #44608433;
  }
  [data-testid="crystal-task-header"] {
    border-radius: 24px !important;
  }
  [data-testid="crystal-task-header"] [role="button"] {
    border-radius: 9999px !important;
  }
  [data-testid="crystal-task-filters"], [data-testid="crystal-task-filters"] [role="button"],
  [data-testid="crystal-task-filters"] > div > div:first-child {
    border-radius: 9999px !important;
  }
  [data-testid="crystal-search"] {
    border-radius: 9999px !important;
    background-color: var(--butino-glass-solid, #f3f9ff) !important;
    box-shadow: inset 0 1px 1px #fff, inset 0 -1px 2px #8daacd44, 0 4px 12px -6px #47678b44;
  }
  [data-testid="crystal-fab"], [data-testid="crystal-fab"] > div {
    border-radius: 9999px !important;
  }
  [data-testid="crystal-fab"] > div {
    background-image: linear-gradient(162deg, #c1e2ff28, transparent 48%, #15224744);
    box-shadow: inset 0 1px 1px #e5f6ff69, inset 0 -1px 2px #182f62aa;
  }
  [data-testid="crystal-dock"], [data-testid="crystal-dock-solid"] {
    position: absolute !important;
    bottom: max(10px, env(safe-area-inset-bottom, 0px)) !important;
    align-self: center;
    max-width: min(calc(100% - 24px), 520px);
    z-index: 70;
    border-radius: 9999px;
  }
  [data-testid="crystal-dock-solid"] {
    background-color: var(--butino-glass-solid, #f7fbff) !important;
    border: 1px solid var(--butino-glass-line, #acbfd9);
    box-shadow: 0 8px 22px -8px #1e365b66;
  }
  ${PRISM_SURFACES} {
    --prism-center: rgb(var(--butino-glass-face, 255 255 255) / var(--glass-center-opacity, .62));
    --prism-edge: rgb(var(--butino-glass-face, 255 255 255) / var(--glass-edge-opacity, .8));
    --prism-fallback: blur(22px) saturate(160%) brightness(1.06);
    background-color: transparent !important;
    background-image:
      radial-gradient(ellipse 100px 76px at var(--mouse-x, 22%) var(--mouse-y, 0%), rgb(255 255 255 / var(--glass-glint, .36)), transparent 85%),
      radial-gradient(ellipse closest-side, var(--prism-center) 68%, var(--prism-edge) 156%);
    -webkit-backdrop-filter: var(--prism-fallback);
    backdrop-filter: var(--prism-fallback);
    border-color: transparent !important;
    box-shadow:
      inset 0 1px 1.5px rgba(255,255,255,.78),
      inset 1.5px 0 2px rgba(130,225,255,.28), inset -1.5px -1px 2px rgba(255,165,220,.22),
      inset 0 -1px 2px rgba(32,55,88,.19),
      0 7px 16px -9px rgba(195,244,255,.9), 0 19px 37px -17px rgba(28,54,97,.4);
  }
  ${PRISM_SURFACES}[style*="--butino-optical-lens"] {
    backdrop-filter: var(--butino-optical-lens) blur(1.35px) saturate(150%) brightness(1.055);
  }
  /* Frost stays at the rim. A local reading surface stops background text from
     ghosting through Settings headings, controls and scroll gaps. */
  [data-testid="crystal-settings"] > div:nth-child(-n+2) {
    background-image: linear-gradient(90deg,
      transparent, var(--crystal-settings-backing) 8px,
      var(--crystal-settings-backing) calc(100% - 8px), transparent);
  }
  [data-testid="crystal-settings"] > div:first-child {
    --crystal-settings-backing: color-mix(in srgb, var(--butino-glass-solid, #f7fbff) 95%, transparent);
  }
  [data-testid="crystal-settings"] > div:nth-child(2) {
    --crystal-settings-backing: var(--butino-glass-solid, #f7fbff);
  }
  [data-testid="crystal-dock"] { --prism-center: rgb(var(--butino-glass-face, 255 255 255) / var(--glass-dock-opacity, .58)); }
  /* Only the foreground glass samples the backdrop while a translucent panel is open.
     Retain tint/rim below the scrim and keep the cached lens ready for closing. */
  html:has(:is([data-testid="crystal-settings"], [data-testid="crystal-sheet"]))
    :is([data-testid="crystal-dock"], [data-testid="crystal-search"]) {
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  /* One live pass while moving; keep the same refractive rim and tint.
     Modal occlusion and accessibility overrides continue to take precedence. */
  html[data-butino-glass-motion="moving"] ${PRISM_SURFACES} {
    -webkit-backdrop-filter: blur(6px) saturate(130%);
    backdrop-filter: var(--butino-optical-lens, blur(6px) saturate(130%));
  }
  html[data-butino-glass-motion="moving"] [data-testid="butino-canvas"]::before {
    animation-play-state: paused !important;
  }
  ${PRISM_SURFACES}::before, ${PRISM_SURFACES}::after {
    content: "";
    pointer-events: none;
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }
  ${PRISM_SURFACES}::before {
    z-index: 2;
    padding: 1.25px;
    opacity: var(--glass-rim, .86);
    background:
      radial-gradient(ellipse 82px 48px at var(--rim-x, 20%) var(--rim-y, 0%), #fff 4%, #f1fcffdf 31%, #e4f3ff00 100%),
      linear-gradient(128deg, #fff 3%, #f9fdffc9 21%, #c7f6ff66 43%, #9ab7da44 62%, #f5d2e99c 81%, #fff 98%);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
  }
  ${PRISM_SURFACES}::after {
    background-image: ${GRAIN};
    background-size: 128px 128px;
    opacity: .015;
    z-index: 1;
  }
  [data-testid="crystal-search"]:focus-within {
    outline: 2px solid var(--butino-glass-ink, #365b95);
    outline-offset: -2px;
  }
  [data-testid="crystal-dock"] [data-testid="dock-selection-pill"] {
    background-color: rgb(var(--butino-glass-soft, 250 252 255) / .76) !important;
    background-image: linear-gradient(155deg, rgb(255 255 255 / var(--glass-glint, .30)), #ffffff00 52%, rgb(var(--butino-glass-accent, 170 200 239) / .13));
    border-color: var(--butino-glass-line, #f8fcff) !important;
    box-shadow: inset 0 1px 1px #fff, inset 0 -2px 4px #94b9e845, 0 2px 6px #2f4d7929;
  }
  [data-testid="crystal-dock"] [role="button"]:focus-visible {
    box-shadow: inset 2px 0 0 #78c6e8, inset -2px 0 0 #9a8bd5;
  }
  @media (prefers-reduced-motion: no-preference) {
    ${MAGNETIC_BUTTONS} > div {
      translate: var(--prism-move-x, 0px) var(--prism-move-y, 0px);
      scale: 1;
      transition: translate 250ms cubic-bezier(.22,1,.36,1), scale 310ms cubic-bezier(.16,1.36,.36,1);
    }
    ${MAGNETIC_BUTTONS}:active > div {
      scale: 1.03 .95;
      transition-duration: 130ms;
    }
    [data-testid="crystal-settings"] > div:first-child,
    [data-testid="crystal-sheet"] > div:first-child {
      animation: butino-prism-reveal 140ms cubic-bezier(.2,.8,.2,1) both;
    }
    [data-testid="crystal-settings"] > div:nth-child(2),
    [data-testid="crystal-sheet"] > div:nth-child(2) {
      animation: butino-prism-reveal 150ms 14ms cubic-bezier(.2,.8,.2,1) both;
    }
    @keyframes butino-prism-reveal {
      from { opacity: 0; translate: 0 3px; }
      to { opacity: 1; translate: none; }
    }
  }
  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    [data-testid="crystal-search"] { background-color: var(--butino-glass-solid, #f7fbff) !important; background-image: none; }
  }
  @media (prefers-reduced-transparency: reduce), (forced-colors: active), (prefers-contrast: more) {
    html[data-butino-material="liquid"] [data-testid="butino-canvas"] { background-image: none; }
    html ${PRISM_SURFACES}, html[data-butino-glass-motion="moving"] ${PRISM_SURFACES},
    html[data-butino-glass-motion="moving"][data-butino-glass-dark="true"] ${PRISM_SURFACES} {
      -webkit-backdrop-filter: none !important;
      backdrop-filter: none !important;
      background-color: var(--butino-glass-solid, #f7fbff) !important;
      background-image: none;
      border-color: #8DAACF !important;
    }
    ${PRISM_SURFACES}::before, ${PRISM_SURFACES}::after { display: none; }
    [data-testid="crystal-settings"] > div:nth-child(-n+2) { background-image: none; }
  }

`;

// One delegated RAF; clear old variables before a new target can inherit the light.
const coordinates = ['--mouse-x', '--mouse-y', '--rim-x', '--rim-y'];
const magnetic = ['--prism-move-x', '--prism-move-y'];
export function bindLiquidPointer() {
  let target: HTMLElement | null = null;
  let button: HTMLElement | null = null;
  let sample: { surface: HTMLElement | null; control: HTMLElement | null; x: number; y: number } | undefined;
  let frame = 0;
  const writeChanged = (node: HTMLElement | null, key: string, value: string) => {
    if (node && node.style.getPropertyValue(key) !== value) node.style.setProperty(key, value);
  };
  const clear = (node: HTMLElement | null, keys: string[]) => {
    keys.forEach((key) => node?.style.removeProperty(key));
  };
  const render = () => {
    frame = 0;
    const nextTarget = sample?.surface?.isConnected ? sample.surface : null;
    const nextControl = sample?.control?.isConnected ? sample.control : null;
    const bounds = nextTarget?.getBoundingClientRect();
    const controlBounds = nextControl?.getBoundingClientRect();
    if (target !== nextTarget) clear(target, coordinates);
    if (button !== nextControl) clear(button, magnetic);
    target = nextTarget;
    button = nextControl;
    if (target && sample && bounds?.width && bounds.height) {
      const x = Math.min(bounds.width, Math.max(0, sample.x - bounds.left));
      const y = Math.min(bounds.height, Math.max(0, sample.y - bounds.top));
      const r = target.matches('[data-testid="crystal-dock"], [data-testid="crystal-search"]') ? bounds.height / 2 : 30;
      const [edgeX, edgeY] = prismRimPoint(x, y, bounds.width, bounds.height, r);
      [x, y, edgeX, edgeY].forEach((n, i) => writeChanged(target, coordinates[i], `${Math.round(n)}px`));
    }
    if (button && sample && controlBounds?.width && controlBounds.height) {
      const dx = (sample.x - controlBounds.left) / controlBounds.width - .5;
      const dy = (sample.y - controlBounds.top) / controlBounds.height - .5;
      [dx, dy].forEach((n, i) => writeChanged(button, magnetic[i], `${Math.max(-3, Math.min(3, n * 6)).toFixed(2)}px`));
    }
  };
  const read = (event: PointerEvent) => {
    if (document.documentElement.dataset.butinoGlassMotion === 'moving') {
      if (sample || target || button) reset();
      return;
    }
    const el = event.target instanceof Element ? event.target : null;
    const pointerHover = event.pointerType === 'mouse' || (event.pointerType === 'pen' && event.buttons === 0);
    const surface = el?.closest<HTMLElement>(LENS_TARGETS) ?? null;
    const control = pointerHover ? el?.closest<HTMLElement>(MAGNETIC_BUTTONS) ?? null : null;
    if (!surface && !control && !target && !button && !frame) return;
    sample = { surface, control, x: event.clientX, y: event.clientY };
    if (!frame && (surface || control || target || button)) frame = requestAnimationFrame(render);
  };
  const reset = () => {
    sample = undefined;
    clear(target, coordinates);
    clear(button, magnetic);
    target = button = null;
  };
  const release = (event: PointerEvent) => { if (event.pointerType !== 'mouse') reset(); };
  const leave = (event: PointerEvent) => { if (!event.relatedTarget) reset(); };
  document.addEventListener('pointermove', read, { passive: true });
  document.addEventListener('pointerdown', read, { passive: true });
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointerout', leave, { passive: true });
  document.addEventListener('pointercancel', reset, { passive: true });
  window.addEventListener('blur', reset);
  return () => {
    cancelAnimationFrame(frame);
    reset();
    document.removeEventListener('pointermove', read);
    document.removeEventListener('pointerdown', read);
    document.removeEventListener('pointerup', release);
    document.removeEventListener('pointerout', leave);
    document.removeEventListener('pointercancel', reset);
    window.removeEventListener('blur', reset);
  };
}
