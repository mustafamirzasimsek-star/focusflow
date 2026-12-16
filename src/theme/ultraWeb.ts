import { ULTRA_GRAIN } from './ultraTextures';

const U = 'html[data-theme="ultra-liquid"]';
const L = `${U}[data-ulg-variant="light"]`;
const sur = '[data-ultra-surface]';
const glass = (parts: string) => ':is(' + parts.split(' ').map(role => `[data-ultra-surface="${role}"]`).join(',') + ')';
const rich = glass('dock hero card modal pill hero-pill');
const floats = glass('dock hero modal hero-pill');
const pill = glass('pill hero-pill');
const grain = `url("${ULTRA_GRAIN}")`;
const blur = glass('dock hero modal hero-pill');

export const ULTRA_LIQUID_CSS = `
${U} {
  --ulg-fill-primary: linear-gradient(145deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,.04) 52%, rgba(255,255,255,.10) 100%);
  --ulg-fill-elevated: linear-gradient(155deg, rgba(255,255,255,.20) 0%, rgba(255,255,255,.06) 50%, rgba(255,255,255,.13) 100%);
  --ulg-fill-recessed: linear-gradient(180deg, rgba(0,0,0,.34) 0%, rgba(255,255,255,.05) 100%);
  --ulg-backdrop-hero: blur(22px) saturate(215%) contrast(1.07) brightness(1.09);
  --ulg-backdrop-card: blur(18px) saturate(195%) contrast(1.05) brightness(1.06);
  --ulg-bevel-primary: inset 0 1.5px 1px rgba(255,255,255,.92), inset 0 -2px 6px rgba(255,255,255,.26), inset 0 6px 18px rgba(0,0,0,.28);
  --ulg-bevel-pill: inset 0 1.5px 1.5px rgba(255,255,255,.95), inset 0 -1.5px 4px rgba(145,225,255,.32), inset 0 3px 10px rgba(0,0,0,.22);
  --ulg-bevel-recessed: inset 0 2px 6px rgba(0,0,0,.48), inset 0 -1px 1px rgba(255,255,255,.28);
  --ulg-shadow-float: 0 22px 48px -12px rgba(0,0,0,.60), 0 4px 18px -2px rgba(135,215,255,.16);
  --ulg-shadow-hover: 0 28px 56px -10px rgba(0,0,0,.68), 0 6px 24px -2px rgba(185,165,255,.24);
  --ulg-spring: cubic-bezier(.22,1.15,.36,1);
  --ulg-fluid: cubic-bezier(.16,1,.3,1);
  --ulg-solid: #1A2840;
  --ulg-meniscus: radial-gradient(125% 75% at 50% -18%, rgba(255,255,255,.44) 0%, rgba(255,255,255,.08) 52%, transparent 62%);
}
${U} [data-testid="ulg-canvas"] {
  contain: strict; isolation: isolate;
  background: #05060a linear-gradient(164deg,#07091a 0%,#101427 47%,#070712 100%) !important;
}
${U} [data-testid^="ulg-ribbon-"] {
  position: absolute; pointer-events: none;
  width: min(120vw,970px); height: min(67vh,540px);
  animation: butino-ulg-ribbon var(--drift,26s) ease-in-out infinite alternate;
}
${U} [data-testid="ulg-ribbon-indigo"] { left:-18%;top:-12%; --rot:-23deg; --tx:9%; --ty:10%; --drift:27s;
  background:radial-gradient(ellipse at 45% 48%,#6469b69c 0%,#383f8865 29%,#16265c2e 48%,transparent 68%); }
${U} [data-testid="ulg-ribbon-ice"] { right:-38%;top:11%; --rot:-33deg; --tx:-11%; --ty:12%; --drift:32s;
  background:radial-gradient(ellipse at 46% 46%,#73dcf27a 0%,#2b91b74f 23%,#15466431 46%,transparent 67%); }
${U} [data-testid="ulg-ribbon-orchid"] { left:-21%;bottom:-14%; --rot:-23deg; --tx:12%; --ty:-10%; --drift:29s;
  background:radial-gradient(ellipse at 45% 49%,#b879dd92 0%,#784aa971 20%,#49397b33 47%,transparent 68%); }
${U} [data-testid="ulg-ribbon-silver"] { right:-18%;bottom:9%; --rot:-42deg; --tx:-14%; --ty:9%; --drift:24s;
  background:radial-gradient(ellipse 58% 32% at 42% 52%,#cbdff250 3%,#9db8e435 27%,#718dd818 48%,transparent 73%); }
@keyframes butino-ulg-ribbon {
  from { transform: translate3d(0,0,0) rotate(var(--rot)); }
  to { transform: translate3d(var(--tx),var(--ty),0) rotate(calc(var(--rot) + 12deg)); }
}
${U}[data-ulg-paused] [data-testid^="ulg-ribbon-"],
${U}:has([data-ultra-surface="modal"]) [data-testid^="ulg-ribbon-"] {
  animation-play-state: paused;
}
${U} ${sur} {
  --ulg-radius: 26px;
  --ulg-inset: 8px;
  --ulg-inner-radius: max(8px, calc(var(--ulg-radius) - var(--ulg-inset)));
  --ulg-fill: var(--ulg-fill-primary);
  --ulg-bevel: var(--ulg-bevel-primary);
  --ulg-tint: rgb(12 21 43 / .82);
  --ulg-elevation: 0 7px 18px -9px #010612aa;
  --ulg-material: var(--ulg-backdrop-card);
  --ulg-readable: linear-gradient(180deg,transparent 0%,rgba(8,16,29,.43) 13%,rgba(8,16,29,.43) 84%,transparent 100%);
  background-color: var(--ulg-tint) !important;
  background-image: var(--ulg-fill) !important;
  border-color: #bddcf257 !important;
  border-radius: var(--ulg-radius) !important;
  box-shadow: var(--ulg-bevel), var(--ulg-elevation) !important;
}
${U} ${rich} { isolation: isolate; }
${U} ${floats} { --ulg-elevation: var(--ulg-shadow-float); }
${U} ${blur} {
  -webkit-backdrop-filter: var(--ulg-material);
  backdrop-filter: var(--ulg-material);
}
${U} [data-testid^="tab-pane-"][aria-hidden="true"] ${sur} {
  -webkit-backdrop-filter:none !important;
  backdrop-filter:none !important;
}
${U} ${blur} ${blur},
${U}:has([data-ultra-surface="modal"]) ${glass('dock hero hero-pill')} {
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}
${U} [data-ultra-surface="dock"] {
  --ulg-radius: 9999px;
  --ulg-material: var(--ulg-backdrop-hero);
  --ulg-bevel: var(--ulg-bevel-pill);
  --ulg-tint: rgb(16 27 47 / .82);
  position: absolute !important;
  z-index: 70;
  bottom: max(10px,env(safe-area-inset-bottom,0px)) !important;
  align-self: center;
  max-width: min(calc(100% - 24px),520px);
}
${U} [data-ultra-surface="hero"] { --ulg-radius: 28px; --ulg-inset: 12px; }
${U} [data-ultra-surface="modal"] {
  --ulg-radius: 30px; --ulg-inset: 10px;
  --ulg-fill: var(--ulg-fill-elevated);
  --ulg-tint: rgb(14 22 39 / .92);
}
${U} [data-ultra-surface="modal"] > div:first-child { background-image: linear-gradient(180deg,#111b2ed6,transparent); }
${U} ${pill} {
  --ulg-radius: 9999px;
  --ulg-bevel: var(--ulg-bevel-pill);
  --ulg-fill: var(--ulg-fill-elevated);
  --ulg-tint: rgb(19 33 55 / .93);
  --ulg-elevation: 0 3px 10px -6px #000a;
}
${U} [data-ultra-surface="hero-pill"] { --ulg-material: var(--ulg-backdrop-hero); --ulg-fill: var(--ulg-fill-primary); }
${U} ${sur}[data-ultra-accent] {
  --ulg-tint: #a3e3fa;
  --ulg-readable: linear-gradient(transparent,transparent);
  --ulg-fill: linear-gradient(155deg,#fff8,transparent 54%,#6c91cb44);
  --ulg-bevel: inset 0 1.5px 1px #fff, inset 0 -2px 5px #667fb0a6;
}
${U} ${sur} [data-ultra-face] { border-radius: var(--ulg-inner-radius); border-color: transparent; }
${U} [data-ultra-surface="recessed"] {
  --ulg-radius: var(--ulg-cavity-radius,14px);
  --ulg-fill: var(--ulg-fill-recessed);
  --ulg-bevel: var(--ulg-bevel-recessed);
  --ulg-tint: #131E32;
  --ulg-elevation: 0 1px 0 #aecaf12e;
}
${U} [data-ultra-surface="hero"] > [data-ultra-surface="recessed"] { --ulg-cavity-radius: max(8px, calc(28px - 12px)); }
${U} [data-ultra-surface="recessed"]:focus-within {
  outline: 2px solid #b5eaff !important; outline-offset: -2px !important;
}
${U} [data-ultra-surface="indicator"] {
  --ulg-radius: 9999px;
  --ulg-fill: linear-gradient(145deg,#e4f9ff42,#a2dcff21 50%,#d7b2fe4d);
  --ulg-tint: #263f5d;
  --ulg-bevel: var(--ulg-bevel-pill);
}
${U} [data-ultra-surface="row"] {
  --ulg-radius: 16px;
  --ulg-fill: linear-gradient(90deg,transparent,#fff3,transparent) top center / 94% 1px no-repeat, linear-gradient(153deg,#e4f2ff10,#e4f2ff02 58%,#c5d0fb09);
  --ulg-tint: #101a2cc7;
  --ulg-bevel: inset 0 1px 0 #d7e8ff18;
  --ulg-elevation: 0 4px 10px -8px #000a;
  border-color: #94a7dc26 !important;
}
${U} [data-ultra-surface="row"]:hover { --ulg-tint: #1A2D48ea; }
${U} #root ${sur}:focus-visible { outline: 2px solid #bbe9ff !important; outline-offset: -3px !important; }
${U} ${rich}::before, ${U} ${rich}::after {
  content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none;
}
/* Asymmetric, masked 1.5px Fresnel highlight. Overlay only; never intercept a tap. */
${U} ${rich}::before {
  z-index:2; padding:1.5px;
  background: radial-gradient(80px 52px at var(--rim-x,19%) var(--rim-y,1%),rgba(247,254,255,.86),transparent 88%),
    conic-gradient(from var(--rim-angle,135deg),rgba(255,255,255,.96),rgba(130,230,255,.58) 16%,rgba(255,255,255,.10) 35%,rgba(215,155,255,.52) 65%,rgba(255,255,255,.88) 91%,rgba(255,255,255,.96));
  -webkit-mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
  mask:linear-gradient(#fff 0 0) content-box,linear-gradient(#fff 0 0);
  -webkit-mask-composite:xor;mask-composite:exclude;
}
${U} ${rich}::after {
  z-index:0;
  background:
    ${grain}, var(--ulg-readable), radial-gradient(100px 74px at var(--x,26%) var(--y,7%),#cdf1ff28,transparent 100%),
    var(--ulg-meniscus) top center / 100% 38% no-repeat,
    linear-gradient(115deg, transparent 28%, rgba(255,255,255,.40) 50%, transparent 72%) -150% 0 / 45% 100% no-repeat;
}
${U} ${rich}[data-ulg-hover="true"]::after {
  background:
    ${grain}, var(--ulg-readable), radial-gradient(113px 93px at var(--x,26%) var(--y,7%),#edfbff4c,transparent 100%),
    var(--ulg-meniscus) top center / 100% 38% no-repeat;
}
${U} ${floats}[data-ulg-hover="true"] { --ulg-elevation: var(--ulg-shadow-hover); }
${U} [data-ulg-ripple] {
  position:absolute;left:var(--press-x);top:var(--press-y);
  width:86px;height:86px;margin:-43px;
  border-radius:50%;pointer-events:none;
  box-shadow:inset 0 0 7px #d5f4ffbc,0 0 0 1px #e8f7ff91;
  animation:butino-ulg-ripple 550ms var(--ulg-fluid) both;
}
@keyframes butino-ulg-ripple {
  from { transform:scale(0);opacity:.76; }
  to { transform:scale(2.4);opacity:0; }
}
${U} [data-ulg-sweep] {
  position:absolute;inset:0;overflow:hidden;border-radius:inherit;pointer-events:none;
}
${U} [data-ulg-sweep]::before {
  content:"";position:absolute;inset:0;
  background:linear-gradient(115deg,transparent 28%,rgba(255,255,255,.40) 50%,transparent 72%);
  animation:butino-ulg-sweep 620ms var(--ulg-fluid) both;
}
@keyframes butino-ulg-sweep {
  from { transform:translate3d(-110%,0,0);opacity:0; }
  29% { opacity:.58; }
  to { transform:translate3d(120%,0,0);opacity:0; }
}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference) {
  ${U} ${pill} {
    translate:var(--ulg-mx,0px) var(--ulg-my,0px);
    scale:var(--ulg-lift,1);
    transition:translate 160ms var(--ulg-spring),scale 160ms var(--ulg-spring);
  }
  ${U} ${pill}[data-ulg-pressed="true"] { scale:none; }
}
${U} ${pill}[data-ulg-pressed="true"] { transform:scale3d(1.02,.96,1); }
@supports (backdrop-filter:url("#butino-ultra-lens")) {
  ${U}[data-ulg-svg] [data-ulg-lens="on"] {
    backdrop-filter:url("#butino-ultra-lens") var(--ulg-backdrop-hero);
  }
}
/* During gesture/scroll, keep the optical displacement rather than snapping
   to a flat dock. Drop the expensive broad blur pass until the track settles. */
${U}:is([data-ulg-busy],[data-ulg-dock-touch]) [data-ultra-surface="dock"] {
  -webkit-backdrop-filter: blur(8px) saturate(145%);
  backdrop-filter: blur(8px) saturate(145%);
}
@supports (backdrop-filter:url("#butino-ultra-lens")) {
  ${U}[data-ulg-svg]:is([data-ulg-busy],[data-ulg-dock-touch]) [data-ultra-surface="dock"][data-ulg-lens="on"] {
    backdrop-filter:url("#butino-ultra-lens") saturate(145%) brightness(1.05);
  }
}
${U}:is([data-ulg-busy],[data-ulg-dock-touch]) ${glass('hero hero-pill')} {
  -webkit-backdrop-filter:none !important; backdrop-filter:none !important;
}
${U}:is([data-ulg-busy],[data-ulg-dock-touch]) [data-testid^="ulg-ribbon-"] { animation-play-state:paused; }
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) {
  ${U} ${blur} { --ulg-tint:var(--ulg-solid); }
}
@supports not ((mask-composite:exclude) or (-webkit-mask-composite:xor)) {
  ${U} ${rich}::before { display:none; }
}
@media (prefers-reduced-motion:reduce) {
  ${U} [data-testid^="ulg-ribbon-"] { animation:none; transform:rotate(var(--rot)); }
  ${U} [data-ulg-ripple], ${U} [data-ulg-sweep] { display:none; }
  ${U} ${pill}[data-ulg-pressed="true"] { transform:none;scale:none; }
}
@media (prefers-reduced-transparency:reduce), (prefers-contrast:more), (forced-colors:active) {
  ${U} [data-testid^="ulg-ribbon-"] { display:none; }
  ${U} ${sur} { background-color:var(--ulg-solid) !important; background-image:none !important; box-shadow:none !important; backdrop-filter:none !important; -webkit-backdrop-filter:none !important; }
  ${U} ${sur}[data-ultra-accent] { background-color:#a3e3fa !important; }
  ${U} ${rich}::before, ${U} ${rich}::after { display:none; }
}

/* Daylight crystal shares the geometry and gesture budget, not the night colors. */
${L} {
  --ulg-fill-primary: linear-gradient(145deg,#ffffffbd,#ffffff38 52%,#ddeaff65);
  --ulg-fill-elevated: linear-gradient(155deg,#ffffffe5,#ffffff63 50%,#e1edff99);
  --ulg-fill-recessed: linear-gradient(180deg,#94acce45,#ffffff30);
  --ulg-backdrop-hero: blur(22px) saturate(154%) brightness(1.04);
  --ulg-backdrop-card: blur(18px) saturate(143%) brightness(1.04);
  --ulg-bevel-primary: inset 0 1.5px 1px #fffffff5,inset 0 -2px 6px #b2c4e061,inset 0 6px 18px #ffffff4a;
  --ulg-bevel-pill: inset 0 1.5px 1.5px #fff,inset 0 -1.5px 4px #a8c1e673,inset 0 3px 10px #ffffff4d;
  --ulg-bevel-recessed: inset 0 2px 5px #6f8eae33,inset 0 -1px 1px #fffffff2;
  --ulg-shadow-float: 0 16px 39px -14px #304b844a,0 4px 18px -7px #9aaee756;
  --ulg-shadow-hover: 0 19px 43px -13px #304b8454,0 6px 21px -6px #949fe667;
  --ulg-solid: #edf4fc;
  --ulg-meniscus: radial-gradient(125% 75% at 50% -18%,#ffffffba 0%,#ffffff29 52%,transparent 62%);
}
${L} [data-testid="ulg-canvas"] {
  background: #edf4fc linear-gradient(155deg,#fcfdff,#e7f1fc 53%,#f0edf9) !important;
}
${L} [data-testid="ulg-ribbon-indigo"] {background:radial-gradient(ellipse at 45% 48%,#b6c5f9a0,#c7d5fd61 29%,#dce5fc45 47%,transparent 69%);}
${L} [data-testid="ulg-ribbon-ice"] {background:radial-gradient(ellipse at 46% 46%,#99dceca6,#bee9f373 29%,#d5f2fb38 47%,transparent 68%);}
${L} [data-testid="ulg-ribbon-orchid"] {background:radial-gradient(ellipse at 45% 49%,#d5c1f0a8,#e6d3f56e 26%,#eee6fc46 47%,transparent 68%);}
${L} [data-testid="ulg-ribbon-silver"] {background:radial-gradient(ellipse 58% 32% at 42% 52%,#fffdf9d6,#fffbf28c 27%,#f8f4fb43 48%,transparent 73%);}
${L} ${sur} {
  --ulg-tint:rgb(239 246 255 / .85);
  --ulg-elevation:0 7px 18px -10px #2a477d54;
  --ulg-readable:linear-gradient(180deg,transparent,#f7faff57 13%,#f7faff57 84%,transparent);
  border-color:#90acc363 !important;
}
${L} ${floats} {--ulg-elevation:var(--ulg-shadow-float);}
${L} [data-ultra-surface="dock"] {--ulg-tint:rgb(231 241 255 / .84);}
${L} [data-ultra-surface="modal"] {--ulg-tint:rgb(241 247 255 / .94);}
${L} [data-ultra-surface="modal"] > div:first-child {background-image:linear-gradient(180deg,#edf4fff0,transparent);}
${L} ${pill} {--ulg-tint:rgb(236 244 255 / .89);}
${L} [data-ultra-surface="recessed"] {--ulg-tint:#e3eefb;--ulg-elevation:0 1px 0 #fff;}
${L} [data-ultra-surface="indicator"] {
  --ulg-tint:#d4e5ff;
  --ulg-fill:linear-gradient(145deg,#ffffffeb,#eaf1ff38 57%,#b9bdf473);
}
${L} [data-ultra-surface="row"] {
  --ulg-fill:linear-gradient(90deg,transparent,#fff,transparent) top center / 94% 1px no-repeat;
  --ulg-tint:rgb(241 247 255 / .79);
  --ulg-bevel:inset 0 1px 0 #ffffffe0;
}
${L} [data-ultra-surface="row"]:hover {--ulg-tint:#e2edff;}
${L} ${rich}::before {
  background:radial-gradient(80px 52px at var(--rim-x,19%) var(--rim-y,1%),#fff,transparent 88%),
    conic-gradient(from var(--rim-angle,135deg),#fff,#a0d5e6ad 16%,#bfd0e363 35%,#b9adecaf 65%,#ffffffde 91%,#fff);
}
${L} ${sur}[data-ultra-accent] {
  --ulg-tint:#2e508e;
  --ulg-readable:linear-gradient(transparent,transparent);
  --ulg-fill:linear-gradient(155deg,#9db8f52b,transparent 52%,#152f6247);
  --ulg-bevel:inset 0 1px 0 #adccffce,inset 0 -2px 5px #1d376b85;
}
${L} [data-ultra-surface="recessed"]:focus-within,
${L} #root ${sur}:focus-visible {outline-color:#345c9f !important;}
${L} [data-ulg-ripple] {box-shadow:inset 0 0 7px #6a9fd18f,0 0 0 1px #6596ca80;}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))) {
  ${L} ${blur}:not([data-ultra-accent]) { --ulg-tint:var(--ulg-solid); }
}
@media (prefers-reduced-transparency:reduce), (prefers-contrast:more) {
  ${L} ${sur}[data-ultra-accent] {background-color:#2e508e !important;}
}

@media (forced-colors:active) {
  ${U} ${sur} { background-color:Canvas !important; border-color:CanvasText !important; }
  ${U} ${sur}[data-ultra-accent] { background-color:ButtonFace !important; color:ButtonText !important; }
}
`;
