import { ULTRA_LENS_FIELD } from './ultraTextures';
import { ultraRegion } from './prismField';

const svgNS = 'http://www.w3.org/2000/svg';
const opticalSelector = '[data-ultra-surface="dock"],[data-ultra-surface="hero-pill"]';
const surfaceSelector = '[data-ultra-surface]:not([data-ultra-surface="indicator"])';
const pressSelector = '[data-ultra-surface="pill"],[data-ultra-surface="hero-pill"],[data-ultra-surface="dock"] [role="button"]';
const cssNames = ['--x','--y','--rim-x','--rim-y','--rim-angle','--ulg-mx','--ulg-my','--ulg-lift'];

function targetOf(event: Event, selector: string) {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
}

function mountUltraLens(root: HTMLElement, preferences: readonly MediaQueryList[]) {
  if (typeof ResizeObserver === 'undefined' || typeof CSS === 'undefined'
      || !/Chrome\/|Edg\/|SamsungBrowser\//.test(navigator.userAgent)
      || !CSS.supports('backdrop-filter','url("#butino-ultra-lens")')) return undefined;
  const node = document.createElementNS(svgNS, 'svg');
  node.setAttribute('aria-hidden', 'true');
  node.setAttribute('width', '0');
  node.setAttribute('height', '0');
  node.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none';
  const defs = document.createElementNS(svgNS, 'defs');
  const filter = document.createElementNS(svgNS, 'filter');
  filter.id = 'butino-ultra-lens';
  const attrs = (element: Element, values: Record<string, string>) =>
    Object.entries(values).forEach(([k,v]) => element.setAttribute(k,v));
  attrs(filter, {x:'0%',y:'0%',width:'100%',height:'100%',filterUnits:'objectBoundingBox',
    primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
  const texture = document.createElementNS(svgNS, 'feImage');
  attrs(texture, {x:'0',y:'0',preserveAspectRatio:'none',result:'rim',href:ULTRA_LENS_FIELD});
  const displace = document.createElementNS(svgNS, 'feDisplacementMap');
  attrs(displace, {in:'SourceGraphic',in2:'rim',scale:'14',xChannelSelector:'R',yChannelSelector:'G'});
  filter.append(texture,displace); defs.append(filter); node.append(defs);
  let target: HTMLElement | null = null;
  let preferred: HTMLElement | null = null;
  const resize = () => {
    if (!target?.isConnected) return;
    const w=target.offsetWidth,h=target.offsetHeight;
    if (w<20||h<18) return;
    attrs(texture,{width:String(w),height:String(h)});
    target.dataset.ulgLens = 'on';
  };
  const observer = new ResizeObserver(resize);
  function refresh() {
    if (document.hidden || preferences.some(m => m.matches)) {
      target?.removeAttribute('data-ulg-lens');
      target = null;
      node.remove();
      observer.disconnect();
      delete root.dataset.ulgSvg;
      return;
    }
    if (!node.isConnected) document.body.append(node);
    root.dataset.ulgSvg = 'on';
    const next = preferred?.isConnected && preferred.matches(opticalSelector) ? preferred
      : document.querySelector<HTMLElement>('[data-ultra-surface="dock"]');
    if (target === next) return;
    target?.removeAttribute('data-ulg-lens');
    observer.disconnect();
    target = next;
    if (target) { observer.observe(target); resize(); }
  }
  const changes = new MutationObserver((records) => {
    if (target && !target.isConnected || records.some(r => {
      if (r.type === 'attributes') return r.target === target || r.target instanceof Element && r.target.matches(opticalSelector);
      return [...r.addedNodes,...r.removedNodes].some(n => n instanceof Element && (n.matches(opticalSelector) || n.querySelector(opticalSelector)));
    })) refresh();
  });
  changes.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-ultra-surface']});
  refresh();
  return {
    pick(candidate: HTMLElement | null) { preferred=candidate; refresh(); },
    refresh,
    destroy() { observer.disconnect(); changes.disconnect(); target?.removeAttribute('data-ulg-lens'); node.remove(); delete root.dataset.ulgSvg; },
  };
}

export function bindUltraLiquid() {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const hover = window.matchMedia('(hover:hover) and (pointer:fine)');
  const protectedModes = ['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)'].map(q => window.matchMedia(q));
  const lens = mountUltraLens(root, protectedModes);
  let current: HTMLElement | null = null;
  let raf = 0, busyTimer = 0, pressTimer = 0;
  let pressed: HTMLElement | null = null;
  let dockPointer: number | null = null;
  let lastPoint: {x:number;y:number}|null = null;
  let previousPoint = '';
  let effect: HTMLElement | null = null;
  let sweep: HTMLElement | null = null;
  const capture = { capture: true, passive: true } as const;
  const usable = () => !document.hidden && !reduced.matches && protectedModes.every(m => !m.matches);
  const removeVars = (node: HTMLElement) => cssNames.forEach(key => node.style.removeProperty(key));

  function flush() {
    raf=0;
    if (!current?.isConnected || !lastPoint || !usable()) { clearHover(); return; }
    const bounds=current.getBoundingClientRect();
    if (bounds.width<1 || bounds.height<1) return;
    const p=ultraRegion(lastPoint.x-bounds.left,lastPoint.y-bounds.top,bounds.width,bounds.height);
    const px=(n:number)=>n.toFixed(1)+'px';
    const values=[px(p.x),px(p.y),px(p.rx),px(p.ry),Math.round(p.angle)+'deg',px(p.mx),px(p.my),'1.018'];
    const key=values.join(':');
    if (key===previousPoint) return;
    previousPoint=key;
    cssNames.forEach((name,i)=>current?.style.setProperty(name,values[i]));
  }
  function move(event: PointerEvent) {
    if (event.pointerType!=='mouse' || !usable()) return;
    lastPoint={x:event.clientX,y:event.clientY};
    if (!raf) raf=requestAnimationFrame(flush);
  }
  function clearHover() {
    if (raf) cancelAnimationFrame(raf);
    raf=0; lastPoint=null; previousPoint='';
    current?.removeEventListener('pointermove', move);
    current?.removeAttribute('data-ulg-hover');
    if (current) removeVars(current);
    current=null;
    sweep?.remove(); sweep=null;
    if (!pressed) lens?.pick(null);
  }
  function shine(node: HTMLElement) {
    if (!usable()) return;
    sweep?.remove();
    const highlight=document.createElement('span');
    highlight.dataset.ulgSweep='';
    highlight.setAttribute('aria-hidden','true');
    sweep=highlight; node.append(highlight);
    highlight.addEventListener('animationend',()=>{highlight.remove(); if(sweep===highlight) sweep=null;},{once:true});
  }
  function over(event: PointerEvent) {
    if (!hover.matches || !usable() || event.pointerType!=='mouse') return;
    const next=targetOf(event,surfaceSelector);
    if (next===current) return;
    clearHover();
    if (!next || next.tagName==='INPUT' || next.tagName==='TEXTAREA') return;
    current=next;
    current.dataset.ulgHover='true';
    current.addEventListener('pointermove',move,{passive:true});
    if (next.matches('[data-ultra-surface="hero-pill"]')) lens?.pick(next);
    move(event);
    if (next.matches('[data-ultra-surface="pill"],[data-ultra-surface="hero-pill"]')) shine(next);
  }
  function out(event: PointerEvent) {
    if (!current || event.pointerType!=='mouse') return;
    const next=event.relatedTarget;
    if (next instanceof Element && current.contains(next)) return;
    clearHover();
  }
  function stopPress() {
    window.clearTimeout(pressTimer); pressTimer=0;
    pressed?.removeAttribute('data-ulg-pressed'); pressed=null;
    lens?.pick(current?.matches('[data-ultra-surface="hero-pill"]') ? current : null);
  }
  function down(event:PointerEvent) {
    if (!event.isPrimary || event.button!==0 || !usable()) return;
    if (targetOf(event,'[data-ultra-surface="dock"]')) {
      dockPointer=event.pointerId;
      root.dataset.ulgDockTouch='';
    }
    const control=targetOf(event,pressSelector);
    if (!control || control.getAttribute('aria-disabled')==='true') return;
    stopPress(); pressed=control; pressed.dataset.ulgPressed='true';
    if (control.matches('[data-ultra-surface="hero-pill"]')) lens?.pick(control);
    pressTimer=window.setTimeout(stopPress,580);
    const r=control.getBoundingClientRect();
    effect?.remove();
    const bubble=document.createElement('span');
    bubble.dataset.ulgRipple=''; bubble.setAttribute('aria-hidden','true');
    bubble.style.setProperty('--press-x',`${event.clientX-r.left}px`);
    bubble.style.setProperty('--press-y',`${event.clientY-r.top}px`);
    effect=bubble; control.append(bubble);
    bubble.addEventListener('animationend',()=>{bubble.remove();if(effect===bubble)effect=null;},{once:true});
  }
  function focus(event:FocusEvent) {
    const node=targetOf(event,pressSelector);
    if (node?.matches(':focus-visible')) shine(node);
  }
  function budget(duration: number) {
    if (document.hidden) return;
    root.dataset.ulgBusy='';
    window.clearTimeout(busyTimer);
    busyTimer=window.setTimeout(()=>{delete root.dataset.ulgBusy;busyTimer=0;},duration);
  }
  function scroll() { budget(145); }
  function dockClick(event:MouseEvent) { if (targetOf(event,'[data-ultra-surface="dock"]')) budget(440); }
  function lift(event:PointerEvent) {
    if(dockPointer===event.pointerId) {
      delete root.dataset.ulgDockTouch;
      dockPointer=null;
      budget(440);
    }
    stopPress();
  }
  function visibility() {
    root.toggleAttribute('data-ulg-paused',document.hidden);
    if (!usable()) { clearHover(); stopPress(); effect?.remove(); effect=null; }
    if(document.hidden) { window.clearTimeout(busyTimer);delete root.dataset.ulgBusy; delete root.dataset.ulgDockTouch;dockPointer=null; }
    lens?.refresh();
  }
  const media=[hover,reduced,...protectedModes]; media.forEach(m=>m.addEventListener?.('change',visibility));
  document.addEventListener('pointerover',over,capture);
  document.addEventListener('pointerout',out,capture);
  document.addEventListener('pointerdown',down,capture);
  document.addEventListener('pointerup',lift,capture);
  document.addEventListener('click',dockClick,capture);
  document.addEventListener('pointercancel',lift,capture);
  document.addEventListener('focusin',focus,capture);
  document.addEventListener('scroll',scroll,capture);
  document.addEventListener('visibilitychange',visibility);
  visibility();
  return () => {
    document.removeEventListener('pointerover',over,capture);
    document.removeEventListener('pointerout',out,capture);
    document.removeEventListener('pointerdown',down,capture);
    document.removeEventListener('pointerup',lift,capture);
    document.removeEventListener('click',dockClick,capture);
    document.removeEventListener('pointercancel',lift,capture);
    document.removeEventListener('focusin',focus,capture);
    document.removeEventListener('scroll',scroll,capture);
    document.removeEventListener('visibilitychange',visibility);
    media.forEach(m=>m.removeEventListener?.('change',visibility));
    clearHover();stopPress();effect?.remove();lens?.destroy();
    window.clearTimeout(busyTimer);
    delete root.dataset.ulgBusy;delete root.dataset.ulgPaused;delete root.dataset.ulgDockTouch;
  };
}
