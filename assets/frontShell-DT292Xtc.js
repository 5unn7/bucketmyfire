const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./FireMap-Drb_qAhD.js","./FireMap-CIGW-MKW.css"])))=>i.map(i=>d[i]);
(function(){const t=document.createElement("link").relList;if(t&&t.supports&&t.supports("modulepreload"))return;for(const o of document.querySelectorAll('link[rel="modulepreload"]'))r(o);new MutationObserver(o=>{for(const n of o)if(n.type==="childList")for(const i of n.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&r(i)}).observe(document,{childList:!0,subtree:!0});function a(o){const n={};return o.integrity&&(n.integrity=o.integrity),o.referrerPolicy&&(n.referrerPolicy=o.referrerPolicy),o.crossOrigin==="use-credentials"?n.credentials="include":o.crossOrigin==="anonymous"?n.credentials="omit":n.credentials="same-origin",n}function r(o){if(o.ep)return;o.ep=!0;const n=a(o);fetch(o.href,n)}})();const Uo=""+new URL("jetbrains-mono-latin-wght-normal-B9CIFXIH.woff2",import.meta.url).href,Wo="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";let Ta=!1;function Kd(){if(Ta||typeof document>"u")return;Ta=!0;const e=document.createElement("style");e.id="bmf-fonts",e.textContent=`@font-face{font-family:'JetBrains Mono Variable';font-style:normal;font-display:swap;font-weight:100 800;src:url(${Uo}) format('woff2-variations');unicode-range:${Wo};}`,document.head.appendChild(e);try{const t=document.fonts;t?.load("800 24px 'JetBrains Mono Variable'"),t?.load("700 16px 'JetBrains Mono Variable'")}catch{}}const Ea='"JetBrains Mono Variable", ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace',l={accent:"#67e8ff",accentSoft:"rgba(103,232,255,0.55)",accentFill:"rgba(103,232,255,0.10)",accentHi:"#9af1ff",warn:"#ff5d4d",fire:"#ff7a45",fireMarker:"#ff2a2a",warm:"#ff7a45",ember:"#ff6a2c",emberHi:"#ffc24a",water:"#56c4ee",waterBody:"rgba(86,196,238,0.34)",waterCrest:"rgba(120,224,255,0.9)",ok:"#63d68a",caution:"#ffc861",gold:"#ffd66b",silver:"#cfe0ee",bronze:"#e6a268",menu:"#ffc24a",menuSoft:"rgba(255,194,74,0.55)",menuFill:"rgba(255,194,74,0.12)",cta:"linear-gradient(180deg, #ffd45e 0%, #efaa2b 100%)",ctaHi:"linear-gradient(180deg, #ffdd76 0%, #f4b441 100%)",ctaInk:"#3a2406",ctaGlow:"rgba(239,170,43,0.42)",ping:"#ff6be6",text:"rgba(255,255,255,0.94)",textSubtle:"rgba(255,255,255,0.76)",textCool:"rgba(198,224,236,0.82)",ink:"#0c1410",dim:"rgba(255,255,255,0.60)",faint:"rgba(255,255,255,0.48)",bg:"#0e1318",panel:"rgba(14,20,27,0.50)",glass:"rgba(12,18,25,0.52)",warmGlass:"rgba(44,17,13,0.46)",cardGlass:"rgba(16,24,32,0.60)",cardGlassDeep:"rgba(16,24,32,0.93)",cardSoft:"rgba(16,24,32,0.42)",rowMine:"rgba(103,232,255,0.14)",field:"rgba(8,13,18,0.60)",track:"rgba(255,255,255,0.10)",bezel:"rgba(0,0,0,0.18)",recess:"rgba(5,9,13,0.55)",warmStroke:"rgba(255,138,110,0.85)",stroke:"rgba(255,255,255,0.12)",strokeStrong:"rgba(255,255,255,0.18)",hair:"rgba(255,255,255,0.07)",blur:"blur(12px) saturate(120%)",shadow:"0 6px 28px rgba(0,0,0,0.32)",textLift:"0 1px 4px rgba(0,0,0,0.75)",textOnWorld:"0 0 2px rgba(0,0,0,0.6), 0 1px 7px rgba(0,0,0,0.7)",shadowBtn:"0 6px 22px rgba(0,0,0,0.40)",shadowCard:"0 8px 30px rgba(0,0,0,0.45)",dropShadowCard:"drop-shadow(0 8px 15px rgba(0,0,0,0.45))",bevelTop:"rgba(255,255,255,0.14)",bevelHi:"rgba(255,255,255,0.5)",bevelLo:"rgba(0,0,0,0.18)",bevelEdge:"rgba(255,255,255,0.06)",warmGlassHi:"rgba(60,24,18,0.6)",cardGradient:"linear-gradient(158deg, rgba(22,32,44,0.72) 0%, rgba(12,18,26,0.68) 52%, rgba(8,12,18,0.64) 100%)",cardGradientFight:"linear-gradient(158deg, rgba(32,22,14,0.74) 0%, rgba(16,10,6,0.70) 52%, rgba(10,6,4,0.66) 100%)",shadowCardRich:"0 10px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.13), inset 1px 0 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.22)",glow:"0 0 10px rgba(103,232,255,0.45)",emberGlow:"0 0 16px rgba(255,106,44,0.5)",instrument:"#eaf6ff",commsAmber:"#ffb24a",accentFlash:"rgba(103,232,255,0.22)",warmText:"#ffe7df",knob:"rgba(214,234,244,0.30)",padGlass:"rgba(8,14,20,0.26)",font:Ea,fontMono:Ea,fontRead:'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'};function Vd(e){const t=l.accent,a=parseInt(t.slice(1,3),16),r=parseInt(t.slice(3,5),16),o=parseInt(t.slice(5,7),16);return`rgba(${a},${r},${o},${e})`}const S={ember05:"rgba(255,106,44,0.05)",ember10:"rgba(255,106,44,0.10)",ember12:"rgba(255,106,44,0.12)",ember14:"rgba(255,106,44,0.14)",ember18:"rgba(255,106,44,0.18)",ember20:"rgba(255,106,44,0.20)",ember22:"rgba(255,106,44,0.22)",ember30:"rgba(255,106,44,0.30)",ember32:"rgba(255,106,44,0.32)",ember35:"rgba(255,106,44,0.35)",ember40:"rgba(255,106,44,0.40)",ember42:"rgba(255,106,44,0.42)",ember50:"rgba(255,106,44,0.50)",fire06:"rgba(255,122,69,0.06)",fire12:"rgba(255,122,69,0.12)",fire16:"rgba(255,122,69,0.16)",fire28:"rgba(255,122,69,0.28)",fire55:"rgba(255,122,69,0.55)",glow50:"rgba(255,140,50,0.5)",glow60:"rgba(255,140,50,0.6)",glow80:"rgba(255,140,50,0.8)",glow90:"rgba(255,140,50,0.9)",warm26:"rgba(255,140,60,0.26)",warm38:"rgba(255,140,60,0.38)",gold32:"rgba(255,194,74,0.32)",gold70:"rgba(255,194,74,0.7)",ok12:"rgba(99,214,138,0.12)",ok50:"rgba(99,214,138,0.5)",okGlaze:"rgba(99,214,138,0.16)",okGlazeSoft:"rgba(99,214,138,0.06)",caution12:"rgba(255,200,97,0.12)",caution50:"rgba(255,200,97,0.5)",warn10:"rgba(255,93,77,0.1)",warn16:"rgba(255,93,77,0.16)",warn18:"rgba(255,93,77,0.18)",warn22:"rgba(255,93,77,0.22)",warn50:"rgba(255,93,77,0.5)",rank:"#ffa033",cardBg:"#0a0e12"},W={bgTop:"rgba(34,20,14,0.97)",bgBot:"rgba(8,5,4,0.992)",table:"rgba(20,13,9,0.55)",colHead:"rgba(0,0,0,0.18)",rowLeader:"rgba(255,170,70,0.07)",rowAlt:"rgba(255,255,255,0.012)",card:"rgba(28,16,11,0.6)",youRow:"rgba(22,12,8,0.92)",skeleton:"rgba(20,13,9,0.5)",mine:"rgba(255,128,52,0.15)",avatarInk:"#1a0f08",team:["#ff6a2c","#ffc24a","#ff8f5c","#ffd66b","#63d68a","#56c4ee","#74d0bf","#9a8cff","#ff7aa8","#f4a13b"]},P={landInk:"#0a0f14",tileTintSat:"brightness(52%) saturate(78%) contrast(118%)",tileTint:"saturate(72%) brightness(88%) contrast(112%) hue-rotate(178deg)",tileTintDay:"saturate(96%) brightness(101%) contrast(96%)",ocFill:"#ff7a2f",ocRing:"#ffdcae",bhFill:"#c2551b",bhRing:"#ff9a52",ucRing:"#a06334",outFill:"#46525f",outRing:"#6d7c8b",casing:"rgba(3,6,9,0.72)",halo:"rgba(255,122,47,0.55)",areaFill:"rgba(255,122,47,0.05)",areaStroke:"rgba(255,150,80,0.30)",scarFill:"rgba(120,72,44,0.20)",scarStroke:"rgba(168,104,64,0.45)",labelInk:"rgba(226,238,247,0.88)",labelHalo:"rgba(4,8,12,0.95)",labelInkDay:"rgba(12,20,16,0.94)",labelHaloDay:"rgba(255,255,255,0.95)"},Jd={S:l.gold,A:l.ok,B:l.accent,C:l.water,D:l.dim},x={micro:"8px",tag:"9px",label:"10px",meta:"11px",sm:"12px",body:"13px",md:"14px",lg:"15px",xl:"16px",title:"18px",hero:"20px",display:"24px",banner:"32px",mega:"42px"},k={medium:"500",semibold:"600",bold:"700",heavy:"800",black:"800"},$={xs:"2px",sm:"8px",md:"12px",lg:"10px",xl:"18px",pill:"99px",round:"50%"},jo={poster:"3 / 4"};function we(e,t,a){const r=document.createElement(e);return Object.assign(r.style,t),a!==void 0&&(r.textContent=a),r}function c(e,t){return we("div",e,t)}function Z(e){e.style.backdropFilter=l.blur,e.style.setProperty("-webkit-backdrop-filter",l.blur)}const Ra="blur(9px) saturate(108%)";function Go(e){const t=c({position:"absolute",inset:"0",display:"flex",alignItems:"center",justifyContent:"center",padding:"20px",boxSizing:"border-box",background:"radial-gradient(120% 90% at 50% 42%, rgba(6,12,18,0.46), rgba(3,6,10,0.74))",backdropFilter:Ra,pointerEvents:"auto",zIndex:"40",...e});return t.style.setProperty("-webkit-backdrop-filter",Ra),t}function ct(){try{return window.matchMedia("(prefers-reduced-motion: reduce)").matches}catch{return!1}}function Xd(e){const t=c({background:l.panel,border:`1px solid ${l.stroke}`,borderRadius:$.md,boxShadow:l.shadow,backdropFilter:l.blur,...e});return t.style.setProperty("-webkit-backdrop-filter",l.blur),t}function Zd(e,t){const a=c({position:"fixed",display:"flex",alignItems:"center",justifyContent:"center",borderRadius:$.round,background:l.glass,border:`1px solid ${l.strokeStrong}`,color:l.text,fontFamily:l.font,fontSize:x.display,fontWeight:k.semibold,boxShadow:l.shadowBtn,userSelect:"none",pointerEvents:"auto",touchAction:"none",...t});return Z(a),a.textContent=e,a}function Qd(e,t,a){const r=Math.min(window.devicePixelRatio||1,2),o=document.createElement("canvas");o.width=Math.round(e*r),o.height=Math.round(t*r),Object.assign(o.style,{width:`${e}px`,height:`${t}px`,pointerEvents:"none"},a),a.backdropFilter&&o.style.setProperty("-webkit-backdrop-filter",a.backdropFilter);const n=o.getContext("2d");return n.scale(r,r),{canvas:o,ctx:n}}function ec(e){return e<0?0:e>1?1:e}function tc(e){const t="calc(var(--bmf-safe-t) + var(--bmf-edge))",a="calc(var(--bmf-safe-r) + var(--bmf-edge))",r="calc(var(--bmf-safe-b) + var(--bmf-edge))",o="calc(var(--bmf-safe-l) + var(--bmf-edge))",n=c({position:"fixed",display:"flex",gap:"var(--bmf-gap)",pointerEvents:"none",zIndex:"10"});switch(e){case"top-left":Object.assign(n.style,{top:t,left:o,flexDirection:"column",alignItems:"flex-start"});break;case"top-center":Object.assign(n.style,{top:t,left:"50%",transform:"translateX(-50%)",flexDirection:"column",alignItems:"center"});break;case"top-right":Object.assign(n.style,{top:t,right:a,flexDirection:"column",alignItems:"flex-end"});break;case"left-center":Object.assign(n.style,{left:o,top:"50%",transform:"translateY(-50%)",flexDirection:"column",alignItems:"flex-start"});break;case"right-center":Object.assign(n.style,{right:a,top:"50%",transform:"translateY(-50%)",flexDirection:"column",alignItems:"flex-end"});break;case"bottom-left":Object.assign(n.style,{bottom:r,left:o,flexDirection:"column-reverse",alignItems:"flex-start"});break;case"bottom-center":Object.assign(n.style,{bottom:r,left:"50%",transform:"translateX(-50%)",flexDirection:"column-reverse",alignItems:"center"});break;case"bottom-right":Object.assign(n.style,{bottom:r,right:a,flexDirection:"column-reverse",alignItems:"flex-end"});break}return n}function mr(){return[`--ember:${l.ember};--ember-hi:${l.emberHi};--fire:${l.fire};`,`--menu:${l.menu};--menu-soft:${l.menuSoft};--menu-fill:${l.menuFill};`,`--cta:${l.cta};--cta-hi:${l.ctaHi};--cta-ink:${l.ctaInk};--cta-glow:${l.ctaGlow};`,`--warn:${l.warn};--ok:${l.ok};--caution:${l.caution};--gold:${l.gold};--silver:${l.silver};--bronze:${l.bronze};`,`--text:${l.text};--text-subtle:${l.textSubtle};--ink:${l.ink};--dim:${l.dim};--faint:${l.faint};`,`--bg:${l.bg};--card-glass:${l.cardGlass};--card-glass-deep:${l.cardGlassDeep};--card-soft:${l.cardSoft};--warm-glass:${l.warmGlass};--warm-glass-hi:${l.warmGlassHi};`,`--track:${l.track};--recess:${l.recess};--field:${l.field};--rowmine:${l.rowMine};`,`--stroke:${l.stroke};--stroke-strong:${l.strokeStrong};--warm-stroke:${l.warmStroke};--hair:${l.hair};`,`--shadow-card:${l.shadowCard};--drop-shadow-card:${l.dropShadowCard};--shadow-card-rich:${l.shadowCardRich};--bevel-top:${l.bevelTop};--bevel-hi:${l.bevelHi};--bevel-lo:${l.bevelLo};--bevel-edge:${l.bevelEdge};--ember-glow:${l.emberGlow};--blur:${l.blur};`,`--card-gradient:${l.cardGradient};--card-gradient-fight:${l.cardGradientFight};`,`--accent:${l.accent};--accent-hi:${l.accentHi};--accent-soft:${l.accentSoft};--accent-fill:${l.accentFill};--glow:${l.glow};`,`--instrument:${l.instrument};--comms-amber:${l.commsAmber};--panel:${l.panel};--glass:${l.glass};--bezel:${l.bezel};`,`--shadow:${l.shadow};--shadow-btn:${l.shadowBtn};--text-on-world:${l.textOnWorld};`,`--ember-05:${S.ember05};--ember-10:${S.ember10};--ember-12:${S.ember12};--ember-14:${S.ember14};--ember-18:${S.ember18};--ember-20:${S.ember20};--ember-22:${S.ember22};--ember-30:${S.ember30};--ember-32:${S.ember32};--ember-35:${S.ember35};--ember-40:${S.ember40};--ember-42:${S.ember42};--ember-50:${S.ember50};`,`--fire-06:${S.fire06};--fire-12:${S.fire12};--fire-16:${S.fire16};--fire-28:${S.fire28};--fire-55:${S.fire55};`,`--glow-50:${S.glow50};--glow-60:${S.glow60};--glow-80:${S.glow80};--glow-90:${S.glow90};--warm-26:${S.warm26};--warm-38:${S.warm38};`,`--gold-32:${S.gold32};--gold-70:${S.gold70};--ok-12:${S.ok12};--ok-50:${S.ok50};--ok-glaze:${S.okGlaze};--ok-glaze-soft:${S.okGlazeSoft};`,`--caution-12:${S.caution12};--caution-50:${S.caution50};`,`--warn-10:${S.warn10};--warn-16:${S.warn16};--warn-18:${S.warn18};--warn-22:${S.warn22};--warn-50:${S.warn50};`,`--rank:${S.rank};--card-bg:${S.cardBg};`,`--map-ink:${P.landInk};--map-oc:${P.ocFill};--map-oc-ring:${P.ocRing};--map-bh:${P.bhFill};--map-bh-ring:${P.bhRing};--map-uc-ring:${P.ucRing};--map-out:${P.outFill};--map-halo:${P.halo};--map-casing:${P.casing};`,`--font:${l.font};--mono:${l.fontMono};--font-read:${l.fontRead};`,`--fs-micro:${x.micro};--fs-tag:${x.tag};--fs-label:${x.label};--fs-meta:${x.meta};--fs-sm:${x.sm};--fs-body:${x.body};--fs-md:${x.md};--fs-lg:${x.lg};--fs-xl:${x.xl};--fs-title:${x.title};--fs-hero:${x.hero};--fs-display:${x.display};--fs-banner:${x.banner};--fs-mega:${x.mega};`,`--fw-medium:${k.medium};--fw-semibold:${k.semibold};--fw-bold:${k.bold};--fw-heavy:${k.heavy};--fw-black:${k.black};`,`--r-xs:${$.xs};--r-sm:${$.sm};--r-md:${$.md};--r-lg:${$.lg};--r-xl:${$.xl};--r-pill:${$.pill};--r-round:${$.round};`,`--ar-poster:${jo.poster};`].join(`
  `)}function qo(e){return`${e}{
  ${mr()}
}`}function br(e){return e==="fight"?{fg:l.menu,hi:l.emberHi,fill:l.menuFill,ring:l.menuSoft,glow:l.emberGlow}:{fg:l.accent,hi:l.accentHi,fill:l.accentFill,ring:l.accentSoft,glow:l.glow}}let za=!1;function Ye(){if(za)return;za=!0;const e=document.createElement("style");e.id="bmf-kit",e.textContent=qo(":root")+`
  .bmf-kit:focus-visible { outline: none; box-shadow: 0 0 0 3px var(--bmf-ring, ${l.accentSoft}); }
  .bmf-kit[disabled], .bmf-kit[aria-disabled="true"] { cursor: not-allowed; }
  @keyframes bmf-kit-spin { to { transform: rotate(1turn); } }
  @keyframes bmf-kit-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }

  /* ===== iOS Safari (and other touch browsers) AUTO-ZOOM the page when you focus a text field whose
     font-size is below 16px. Hold a 16px floor on TOUCH devices only — desktop never auto-zooms, so
     its compact field sizing (.field @ --fs-lg, .fd-field @ --fs-md, .firesel @ --fs-meta, …) is left
     untouched. The 16px here is the fixed BROWSER threshold, not a design token — do not "tokenize" it.
     !important is required to beat the per-screen field rules AND CloudSave's inline size. Non-text
     inputs (range/checkbox/radio/color) have no text caret → never zoom → skip them. ===== */
  @media (any-pointer: coarse) {
    input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=color]),
    textarea, select { font-size: 16px !important; }
  }

  /* ===== Branded "liquid glass" scrollbar — a translucent ember thumb with a white sheen at the top
     (the --bevel-top gloss) so it reads as wet glass, floating on a clear track. Applied to the modal
     body (and any kit surface that opts in via .bmf-kit-scroll). All tokens — no raw literals. ===== */
  .bmf-kit-scroll{ scrollbar-width:thin; scrollbar-color:var(--ember-50) transparent; }
  .bmf-kit-scroll::-webkit-scrollbar{ width:10px; }
  .bmf-kit-scroll::-webkit-scrollbar-track{ background:transparent; }
  .bmf-kit-scroll::-webkit-scrollbar-thumb{ border-radius:var(--r-pill); border:2px solid transparent; background-clip:padding-box;
    background:linear-gradient(180deg, var(--bevel-top), var(--ember-50)); }
  .bmf-kit-scroll::-webkit-scrollbar-thumb:hover{ background:linear-gradient(180deg, var(--bevel-top), var(--ember)); }

  /* ===== Canonical button — THE one button of record. Used by makeButton() AND by string-markup
     (class="btn …"). Warm "fight" register is the default; .cockpit switches to the cyan instrument
     register (DESIGN.md two registers). Rugged technical radius (--r-lg), never a round pill. ===== */
  .btn{ display:inline-flex; align-items:center; justify-content:center; gap:9px; box-sizing:border-box;
    cursor:pointer; font-family:var(--font); font-size:var(--fs-md); font-weight:var(--fw-heavy);
    letter-spacing:.06em; text-transform:uppercase; line-height:1; border:1px solid transparent;
    border-radius:var(--r-lg); padding:13px 22px; min-height:48px;
    transition:transform .12s, background .12s, box-shadow .12s, border-color .12s, color .12s; }
  .btn svg{ width:16px; height:16px; }
  .btn.block{ width:100%; }
  .btn.sm{ padding:11px 15px; min-height:44px; font-size:var(--fs-sm); }
  .btn.lg{ padding:16px 26px; min-height:54px; font-size:var(--fs-lg); }
  /* fight (warm) — the default register */
  .btn.primary{ background:var(--cta); color:var(--cta-ink); box-shadow:0 1px 0 var(--bevel-hi) inset, 0 -2px 0 var(--bevel-lo) inset, 0 8px 20px var(--cta-glow); }
  .btn.primary svg{ fill:var(--cta-ink); } .btn.primary:hover{ background:var(--cta-hi); transform:translateY(-2px); }
  .btn.ember{ color:var(--ember-hi); background:linear-gradient(180deg, var(--fire-16), var(--fire-06)); border-color:var(--warm-stroke); box-shadow:inset 0 1px 0 var(--bevel-edge), 0 4px 14px var(--ember-14); }
  .btn.ember svg{ fill:var(--ember-hi); } .btn.ember:hover{ background:linear-gradient(180deg, var(--fire-28), var(--fire-12)); transform:translateY(-1px); }
  .btn.secondary{ background:var(--warm-glass); color:var(--text); border-color:var(--warm-stroke); box-shadow:inset 0 1px 0 var(--bevel-edge); }
  .btn.secondary svg{ fill:var(--ember-hi); } .btn.secondary:hover{ background:var(--warm-glass-hi); transform:translateY(-2px); }
  .btn.ghost{ background:transparent; color:var(--dim); border-color:var(--stroke); } .btn.ghost:hover{ color:var(--text); border-color:var(--stroke-strong); }
  .btn.danger{ color:var(--warn); background:var(--warn-10); border-color:var(--warn-50); font-family:var(--mono); letter-spacing:.1em; } .btn.danger:hover{ background:var(--warn-18); }
  /* cockpit (cyan instrument) — token-only, no new literals */
  .btn.cockpit.primary{ background:var(--accent); color:var(--ink); box-shadow:var(--glow); }
  .btn.cockpit.primary svg{ fill:var(--ink); } .btn.cockpit.primary:hover{ background:var(--accent-hi); }
  .btn.cockpit.secondary{ background:var(--accent-fill); color:var(--accent); border-color:var(--accent-soft); }
  .btn.cockpit.secondary svg{ fill:var(--accent); } .btn.cockpit.secondary:hover{ border-color:var(--accent); }
  .btn.cockpit.ghost{ color:var(--accent); } .btn.cockpit.ghost:hover{ color:var(--accent-hi); }
  /* states — locked (gated content) and disabled both part of the one button */
  .btn:focus-visible{ outline:none; box-shadow:0 0 0 3px var(--bmf-ring, var(--accent-soft)); }
  .btn.locked{ opacity:.55; cursor:default; pointer-events:none; }
  .btn[disabled], .btn.is-disabled, .btn[aria-disabled="true"]{ opacity:.45; filter:grayscale(.4); cursor:not-allowed; }
  .btn.is-loading{ pointer-events:none; }
  @media (prefers-reduced-motion: reduce){ .btn{ transition:background .12s, box-shadow .12s, color .12s, border-color .12s; } .btn:hover{ transform:none; } }

  /* ===== Canonical badge — THE one status pill of record. Used by makeBadge() AND by string-markup
     (class="badge …"). Squared (--r-sm, never a round pill) with ONE fixed height, so every badge in a
     row lines up. Default is the warm "fight" register; tone modifiers map the DESIGN.md semantics. ===== */
  .badge{ display:inline-flex; align-items:center; justify-content:center; gap:5px; box-sizing:border-box;
    height:26px; padding:0 10px; font-family:var(--mono); font-size:var(--fs-tag); font-weight:var(--fw-bold);
    letter-spacing:.1em; text-transform:uppercase; line-height:1; white-space:nowrap;
    color:var(--menu); background:var(--menu-fill); border:1px solid var(--menu-soft); border-radius:var(--r-sm); }
  .badge svg{ width:12px; height:12px; }
  /* tones — token-only, no literals */
  .badge.accent{ color:var(--accent); background:var(--accent-fill); border-color:var(--accent-soft); }
  .badge.ok{ color:var(--ok); background:var(--ok-12); border-color:var(--ok-50); }
  .badge.warn{ color:var(--warn); background:var(--warn-10); border-color:var(--warn-50); }
  .badge.caution{ color:var(--caution); background:var(--caution-12); border-color:var(--caution-50); }
  .badge.neutral, .badge.locked{ color:var(--dim); background:var(--recess); border-color:var(--hair); }
  .badge.fire{ color:var(--ember-hi); background:var(--warm-glass); border-color:var(--warm-stroke); }
  .badge.fire svg path{ fill:var(--fire); }
  `,document.head.appendChild(e)}const Yo=`.bmf-app{
  ${mr()}
  --metal:linear-gradient(160deg,#22262a 0%,#15191d 40%,#0d1013 100%);
  --metal-hi:linear-gradient(160deg,#2c3137 0%,#1a1e23 55%,#101317 100%);
  --bevel-top:rgba(255,255,255,0.14); --rail-h:72px;
  /* Brand corner-cut geometry — ONE source for the chamfered "panel notch" so every card cuts the same.
     --cut-tl = the top-left panel notch (.card); --cut-br = the bottom-right card notch (list + grid cards).
     The hero poster (.artcard) keeps a deeper notch of its own. This is screen geometry, not a brand token,
     so it lives here with the other --metal/--bevel cosmetics rather than in theme.ts. */
  --cut-tl:polygon(16px 0, 100% 0, 100% 100%, 0 100%, 0 16px);
  --cut-br:polygon(0 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%);
}`,Ko=`
.bmf-app{ position:fixed; inset:0; z-index:50; height:100vh; height:100svh; height:100dvh; display:flex; flex-direction:column;
  font-family:var(--font); color:var(--text); background:#05080b; overflow:hidden; -webkit-font-smoothing:antialiased;
  -webkit-tap-highlight-color:transparent; }
.bmf-app *{ box-sizing:border-box; }
/* Controls never select-highlight on a phone press (iOS turns a held button's label into a text
   selection). Prose stays selectable — this is scoped to interactive elements only. */
.bmf-app button, .bmf-app .btn, .bmf-app [role=button]{
  -webkit-user-select:none; user-select:none; -webkit-touch-callout:none; }
.bmf-app .scene{ position:absolute; inset:0; z-index:0; overflow:hidden;
  background:radial-gradient(130% 60% at 50% -8%, var(--ember-20) 0%, var(--ember-05) 30%, transparent 56%),
    radial-gradient(150% 90% at 50% 118%, rgba(255,120,40,0.12) 0%, transparent 52%),
    linear-gradient(180deg,#0a0d10 0%, #0b0e10 42%, #07090b 100%); }
.bmf-app .scene::after{ content:""; position:absolute; inset:0; pointer-events:none; box-shadow:inset 0 0 160px 50px rgba(0,0,0,0.7); }
.bmf-app .embers{ position:absolute; inset:0; z-index:1; pointer-events:none; overflow:hidden; }
.bmf-app .mote{ position:absolute; bottom:-12px; width:3px; height:3px; border-radius:50%;
  background:radial-gradient(circle, #ffd27a 0%, #ff7a2c 55%, transparent 75%); box-shadow:0 0 6px var(--glow-80); animation:bmf-rise-mote linear infinite; opacity:0; }
@keyframes bmf-rise-mote{ 0%{transform:translateY(0); opacity:0;} 12%{opacity:.9;} 80%{opacity:.7;} 100%{transform:translateY(-100vh) translateX(var(--drift,16px)); opacity:0;} }

.bmf-app .pad{ position:relative; z-index:2; flex:1; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; scrollbar-width:none;
  width:100%; max-width:452px; margin:0 auto;
  padding: calc(env(safe-area-inset-top) + 14px) 16px calc(var(--rail-h) + env(safe-area-inset-bottom) + 14px); }
.bmf-app .pad::-webkit-scrollbar{ display:none; }

/* ===== HOME hub: SCROLLABLE column. Each section (dossier · daily · continue) takes its natural
   height and the pad scrolls vertically when the stack overflows the viewport, above the fixed rail.
   (Was a locked single-viewport flex column whose Continue card absorbed all spare height.) */
.bmf-app.home .pad{ display:flex; flex-direction:column; gap:11px; overflow-y:auto;
  padding-top:calc(env(safe-area-inset-top) + 12px); padding-bottom:calc(var(--rail-h) + env(safe-area-inset-bottom) + 12px); }
.bmf-app.home .pad > header{ flex:0 0 auto; }
.bmf-app.home .zone{ display:flex; flex-direction:column; }
.bmf-app.home .z-shop{ flex:0 0 auto; }
.bmf-app.home .z-cont{ flex:0 0 auto; }
.bmf-app.home .z-fires{ flex:0 0 auto; }
/* The live-fire tracker rides high (under the dossier) and must stay visible even on cramped windows:
   it reuses the shop banner's GLASS styling but NOT its short-window hide. The .z-fires .firebanner
   selector is 4 classes vs the @media hide's 3, so it always wins; keep the count line too. */
.bmf-app.home .z-fires .firebanner{ display:flex; }
.bmf-app.home .z-fires .firebanner .sb-sub{ display:block; }

/* ===== LIVE FIRE MAP overlay — a full-bleed Leaflet map + slide-up CWFIS detail sheet. Colours via
   tokens only (FireMap dots are themed from theme.ts). The map owns pan/zoom; the page never scrolls. */
.bmf-app .pad:has(> .firewrap){ padding:0 0 calc(var(--rail-h) + env(safe-area-inset-bottom)) 0; margin:0; max-width:none; display:flex; flex-direction:column; overflow:hidden; }
.bmf-app .pad:has(> .firewrap) .appbar{ display:none; }
.bmf-app .firewrap{ position:relative; flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
/* Control bar — a slim header row: the region filter + refresh only (the Layers/Sources sheet openers
   moved to a FLOATING cluster over the map, so the bar can never overflow off a phone). The status block
   below carries the live count; the map keeps the rest. */
.bmf-app .firebar{ flex:0 0 auto; z-index:2; display:flex; align-items:center; gap:8px; padding:calc(env(safe-area-inset-top) + 9px) 12px 9px; background:var(--card-bg); border-bottom:1px solid var(--stroke); }
/* SHRINKABLE (flex:0 1 auto + min-width:0), not fixed. While this was 0 0 auto the brand block, the
   region select and the refresh button summed past a 390px phone and pushed refresh clean off the right
   edge — the select is the one item here that can give up width without losing meaning, so it does. */
.bmf-app .firesel{ flex:0 1 auto; min-width:0; max-width:46%; min-height:38px; background:var(--field); color:var(--text); border:1px solid var(--stroke); border-radius:var(--r-md); padding:7px 9px; font-family:var(--font); font-size:var(--fs-meta); cursor:pointer; }
.bmf-app .firesel:focus{ outline:none; border-color:var(--ember); }
.bmf-app .firebar > .iconbtn{ flex:0 0 auto; } /* refresh never shrinks — it's a tap target */
/* The map region is the positioning context for everything that floats over it (the Layers/Sources
   cluster, the forecast scrubber, the slide-in detail/Layers drawer) — so they anchor to the MAP, not
   the header rows above it. */
.bmf-app .firemapwrap{ position:relative; flex:1 1 auto; min-height:0; display:flex; }
/* The map COLUMN: the map plus everything that floats over it. This — not .firemapwrap — is the
   positioning context for the float cluster, legend, scrubber and detail sheet, so a docked triage
   rail beside it can't have them anchoring to its left edge and sliding underneath. */
.bmf-app .firemapcol{ position:relative; flex:1 1 auto; min-width:0; min-height:0; display:flex; }
.bmf-app .firemap{ flex:1 1 auto; min-height:0; width:100%; }
/* Honest "feeds down" banner — a centred frosted readout shown ONLY when every source is unreachable, so a
   blank light basemap can't read as "no fires". Deep glass (it floats over the bright map) + a warm lip. */
.bmf-app .firedown{ position:absolute; z-index:700; left:50%; top:50%; transform:translate(-50%,-50%);
  display:flex; flex-direction:column; align-items:center; gap:6px; text-align:center; max-width:min(340px,82%);
  padding:16px 18px; border-radius:var(--r-md); background:var(--card-glass-deep); border:1px solid var(--warm-stroke);
  box-shadow:var(--shadow-card); backdrop-filter:blur(10px); -webkit-backdrop-filter:blur(10px); }
.bmf-app .firedown[hidden]{ display:none; }
.bmf-app .firedown b{ font-family:var(--mono); font-size:var(--fs-md); color:var(--text); letter-spacing:.02em; }
.bmf-app .firedown span{ font-size:var(--fs-sm); color:var(--text-subtle); line-height:1.5; }
.bmf-app .firedown a{ margin-top:4px; font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.06em;
  text-transform:uppercase; color:var(--ember-hi); text-decoration:none; }

/* ── Map marks that live in Leaflet panes ─────────────────────────────────────────────────────────
   Priority halo: the animated ring on the fires the triage rail ranks highest — the map half of "look
   here". DOM markers on their own pane rather than canvas circles, because a canvas ring can only be
   animated by redrawing the whole marker layer every frame; a dozen CSS-animated elements are free.
   Deliberately only a HANDFUL move: that IS the signal. Non-interactive throughout, so a tap falls
   through to the fire mark beneath. */
.bmf-app .lf-halo{ position:relative; }
.bmf-app .lf-halo i{ position:absolute; left:0; top:0; transform:translate(-50%,-50%); display:block;
  border-radius:var(--r-round); border:1.5px solid var(--map-halo); animation:bmf-halo 2.8s ease-out infinite; }
.bmf-app .lf-halo b{ position:absolute; left:0; top:0; transform:translate(-50%,-50%) translate(13px,-13px);
  min-width:15px; height:15px; padding:0 3px; display:grid; place-items:center; border-radius:var(--r-xs);
  background:var(--map-oc); color:var(--ink); font-family:var(--mono); font-size:var(--fs-micro);
  font-weight:var(--fw-bold); line-height:1; box-shadow:0 1px 4px var(--map-casing); }
@keyframes bmf-halo{ 0%{ transform:translate(-50%,-50%) scale(.62); opacity:0; }
  22%{ opacity:.95; } 100%{ transform:translate(-50%,-50%) scale(1); opacity:0; } }
/* Motion off: the ranking is INFORMATION, so the ring stays — it just stops breathing. */
@media (prefers-reduced-motion:reduce){
  .bmf-app .lf-halo i{ animation:none; opacity:.9; transform:translate(-50%,-50%) scale(1); }
}

/* Floating map controls — Layers + Sources as icon buttons pinned to the map's top-right corner
   (Leaflet's zoom owns top-left). A stronger fill + card shadow lifts them off the dark tiles; the
   Layers button carries a live count badge of how many layers are drawn. Never pills. */
.bmf-app .firefloat{ position:absolute; top:10px; right:10px; z-index:600; display:flex; flex-direction:column; gap:8px; }
/* Frosted glass-cockpit icon button: a translucent glass fill that BLURS the map behind it + a lit
   top-edge rim (the brand sheen) over the card shadow — reads as a panel cut from the cockpit glass,
   not a flat web button. Square (no pills). */
.bmf-app .fmbtn{ position:relative; width:42px; height:42px; flex:0 0 auto; display:grid; place-items:center; border-radius:var(--r-md); border:1px solid var(--stroke); background:var(--card-glass); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur); color:var(--text); cursor:pointer; box-shadow:var(--shadow-card), inset 0 1px 0 var(--bevel-top); transition:border-color .14s ease, color .14s ease, transform .14s ease, background .14s ease; }
.bmf-app .fmbtn:hover{ border-color:var(--ember); color:var(--ember-hi); transform:translateY(-1px); background:var(--card-glass); }
/* Pressed / active (toggled-ON) state — a warm ember FILL with an inner glow (the same "fight" register
   the .toggle uses): the floating Fire-weather button wears this whenever its raster is drawn, so on/off
   reads at a glance on the map. */
/* Icon stays WHITE (--text) on the warm fill — an ember-on-ember glyph drops to ~3.6:1 (fails AA + washes
   out in sun); white reads ~6.5:1, and the warm FILL already claims the "fight" register. */
.bmf-app .fmbtn.on{ background:linear-gradient(180deg, var(--fire-55), var(--ember-35)); border-color:var(--warm-stroke); color:var(--text); box-shadow:var(--shadow-card), inset 0 0 10px var(--ember-40), inset 0 1px 0 var(--bevel-top); }
.bmf-app .fmbtn.on:hover{ color:var(--text); transform:translateY(-1px); }
/* Greyed out where its data doesn't reach (Fire weather off-Canada / kill-switched) — un-tappable. */
.bmf-app .fmbtn.disabled{ opacity:.4; pointer-events:none; }
.bmf-app .fmbtn svg{ width:19px; height:19px; }
.bmf-app .fmn{ position:absolute; top:-6px; right:-6px; min-width:17px; height:17px; padding:0 4px; display:grid; place-items:center; border-radius:var(--r-pill); background:var(--ember); color:var(--ink); font-family:var(--mono); font-size:var(--fs-micro); font-weight:var(--fw-bold); line-height:1; }
.bmf-app .fmn:empty{ display:none; }

/* ── The console STATUS READOUT ────────────────────────────────────────────────────────────────────
   The tracker's headline instrument, repainted from a pure RegionStats POJO so it stays HONEST to the
   chosen region (a metric with no per-region source collapses; it never borrows a Canada number).

   This replaced a 14px grey ticker in which "890 active fires" — the most arresting fact on the site —
   sat as a footnote beside a refresh icon. Now the number is the instrument: oversized mono digits, the
   plain sentence that says what they count, and a stage-split threat bar whose SEGMENTS ARE THE RATIO,
   so the share still out of control reads without parsing a single figure. Tokens only → AA-safe. */
.bmf-app .firestats{ flex:0 0 auto; z-index:2; display:flex; flex-direction:column; padding:9px 14px 10px;
  background:linear-gradient(180deg, var(--card-bg), var(--map-ink)); border-bottom:1px solid var(--stroke); }
.bmf-app .firestats[hidden]{ display:none; }
.bmf-app .fstat-ticker{ min-width:0; }
.bmf-app .fstat-load{ font-size:var(--fs-meta); color:var(--dim); }
.bmf-app .fread{ display:flex; align-items:center; gap:8px 22px; flex-wrap:wrap; min-width:0; }
.bmf-app .fread.down{ display:flex; align-items:center; gap:8px; color:var(--dim); font-size:var(--fs-sm); }
.bmf-app .fread-ic{ width:16px; height:16px; color:var(--caution); flex:0 0 auto; }
.bmf-app .fread-lead{ display:flex; align-items:center; gap:11px; min-width:0; flex:0 1 auto; }
/* LIVE tag — the one thing on the readout that MOVES, because "is this actually live?" is the first
   question a live tracker has to answer. Ember, not cyan: the map is the fight register. */
.bmf-app .fread-live{ display:inline-flex; align-items:center; gap:5px; flex:0 0 auto; font-family:var(--mono);
  font-size:var(--fs-micro); font-weight:var(--fw-bold); letter-spacing:.14em; text-transform:uppercase; color:var(--ember-hi); }
.bmf-app .fread-live i{ width:7px; height:7px; border-radius:var(--r-round); background:var(--ember);
  box-shadow:0 0 0 0 var(--ember-50); animation:bmf-livepulse 2.4s ease-out infinite; }
@keyframes bmf-livepulse{ 0%{ box-shadow:0 0 0 0 var(--ember-50); } 70%{ box-shadow:0 0 0 7px transparent; } 100%{ box-shadow:0 0 0 0 transparent; } }
.bmf-app .fread-main{ display:flex; align-items:baseline; gap:9px; min-width:0; }
/* The headline. Mono + tabular so the digits don't jitter between refreshes. */
.bmf-app .fread-num{ font-family:var(--mono); font-size:var(--fs-banner); font-weight:var(--fw-heavy);
  line-height:1; letter-spacing:-.02em; color:var(--text); font-variant-numeric:tabular-nums; }
.bmf-app .fread-na{ font-family:var(--mono); font-size:var(--fs-hero); color:var(--faint); font-style:italic; }
.bmf-app .fread-cap{ display:flex; flex-direction:column; line-height:1.18; min-width:0; }
.bmf-app .fread-what{ font-size:var(--fs-sm); font-weight:var(--fw-bold); color:var(--text); }
.bmf-app .fread-where{ font-size:var(--fs-meta); color:var(--dim); }
/* The threat bar: flex-weighted segments, so the bar IS the OC/BH/UC ratio — no legend arithmetic. */
.bmf-app .fread-threat{ display:flex; flex-direction:column; gap:5px; flex:1 1 240px; min-width:180px; }
.bmf-app .tbar{ display:flex; height:8px; border-radius:var(--r-pill); overflow:hidden; background:var(--track); }
.bmf-app .tbar i{ display:block; min-width:2px; }
.bmf-app .tbar i.oc{ background:var(--map-oc); box-shadow:inset 0 0 6px var(--ember-50); }
.bmf-app .tbar i.bh{ background:var(--map-bh); }
.bmf-app .tbar i.uc{ background:var(--map-uc-ring); opacity:.6; }
.bmf-app .tkeys{ display:flex; flex-wrap:wrap; gap:3px 14px; }
.bmf-app .tkey{ display:inline-flex; align-items:center; gap:5px; font-size:var(--fs-tag); color:var(--dim); }
.bmf-app .tkey b{ font-family:var(--mono); font-weight:var(--fw-bold); color:var(--text); font-variant-numeric:tabular-nums; }
.bmf-app .tkey i{ width:7px; height:7px; flex:0 0 auto; border-radius:var(--r-xs); background:var(--faint); }
.bmf-app .tkey.oc i{ background:var(--map-oc); } .bmf-app .tkey.bh i{ background:var(--map-bh); } .bmf-app .tkey.uc i{ background:var(--map-uc-ring); }
/* Supporting instruments — value over label, the cockpit's "state before chrome" rule. */
.bmf-app .fread-side{ display:flex; align-items:center; flex-wrap:wrap; gap:6px 18px; margin-left:auto; min-width:0; }
.bmf-app .fread-stat{ display:flex; flex-direction:column; line-height:1.14; }
.bmf-app .fread-stat b{ font-family:var(--mono); font-size:var(--fs-body); font-weight:var(--fw-bold); color:var(--text); font-variant-numeric:tabular-nums; }
.bmf-app .fread-stat i{ font-style:normal; font-size:var(--fs-micro); color:var(--dim); }
.bmf-app .fread-stamp{ font-size:var(--fs-micro); color:var(--faint); }
.bmf-app .fstat-na{ color:var(--faint); font-style:italic; }
/* Phone: the headline + threat bar are the whole job. Supporting instruments drop to a quiet second
   line rather than being hidden — they're honest context, just not the point. */
@media (max-width:620px){
  .bmf-app .firestats{ padding:8px 12px 9px; }
  .bmf-app .fread{ gap:7px 14px; }
  .bmf-app .fread-num{ font-size:var(--fs-display); }
  .bmf-app .fread-threat{ flex-basis:100%; min-width:0; }
  .bmf-app .fread-side{ margin-left:0; flex-basis:100%; gap:5px 14px; }
  .bmf-app .fread-stat{ flex-direction:row; align-items:baseline; gap:4px; }
}

/* ── The TRIAGE RAIL ("What to watch") ────────────────────────────────────────────────────────────
   The answer layer. A map of ~900 marks is honest and unreadable to a member of the public: every dot
   looks equally important. This lists the handful worth a look and shows the INPUTS behind the order
   (size, stage, nearest town), so the ranking is inspectable rather than an oracle. Its rank numbers
   match the animated halos on the map, so a row and a mark are visibly the same fire.

   Two placements, one markup: DOCKED beside the map on a wide screen (it's the reason to be on this
   page, not something hidden behind a button), and a summoned bottom sheet on a phone, where there is
   no room for a permanent dock. */
/* On a wide screen the rail is a real FLEX SIBLING of the map, not an overlay on top of it. As an
   overlay it covered the westernmost 302px of the live map: place labels under it were clipped
   mid-word ("Prince George" → "George", "Vancouver" → "ver"), fitTo framed to a viewport wider than
   the visible map, and Leaflet's zoom control and the legend both needed hand-fed offsets to escape
   it. Taking the width out of the map instead fixes all four at once — the map measures what it can
   actually show, and nothing needs to know the rail's width. */
.bmf-app .firerail{ position:relative; z-index:620; flex:0 0 302px; min-width:0; display:flex; flex-direction:column;
  background:var(--card-bg); border-right:1px solid var(--stroke); }
.bmf-app .frail-head{ flex:0 0 auto; display:flex; align-items:flex-start; gap:8px; padding:11px 12px 9px; border-bottom:1px solid var(--stroke); }
.bmf-app .frail-ttl{ font-family:var(--mono); font-size:var(--fs-meta); font-weight:var(--fw-bold);
  letter-spacing:.14em; text-transform:uppercase; color:var(--ember-hi); }
.bmf-app .frail-sub{ margin-top:3px; font-size:var(--fs-micro); color:var(--dim); line-height:1.35; }
/* The docked rail has nothing to close. Scoped through .firerail so it outranks the .iconbtn base
   rule, which is defined later in this sheet and would otherwise win on source order. */
.bmf-app .firerail .frail-x{ display:none; flex:0 0 auto; }
.bmf-app .frail-empty{ padding:16px 12px; font-size:var(--fs-sm); color:var(--dim); }
/* A bounded inner scroll is allowed here — this IS the "genuinely long list" carve-out, and the page
   itself still never scrolls (the no-scroll law). */
.bmf-app .frail-list{ flex:1 1 auto; min-height:0; overflow-y:auto; -webkit-overflow-scrolling:touch; }
.bmf-app .frail-note{ flex:0 0 auto; padding:8px 12px calc(9px + env(safe-area-inset-bottom));
  border-top:1px solid var(--hair); font-size:var(--fs-micro); color:var(--faint); line-height:1.4; }
/* The mark key — the same swatch treatments the Leaflet marks draw with (filled / darker / hollow),
   so the key can't drift from the map. Three dots at real relative sizes carry the size rule without
   a sentence of explanation. */
.bmf-app .frail-key{ flex:0 0 auto; padding:9px 12px 10px; border-top:1px solid var(--hair); }
.bmf-app .fkey-ttl{ font-family:var(--mono); font-size:var(--fs-micro); font-weight:var(--fw-bold);
  letter-spacing:.12em; text-transform:uppercase; color:var(--dim); margin-bottom:7px; }
.bmf-app .fkey-size{ display:flex; align-items:center; gap:5px; margin-bottom:7px; font-size:var(--fs-micro); color:var(--text-subtle); }
.bmf-app .fkey-size i{ flex:0 0 auto; border-radius:var(--r-round); background:var(--map-oc); border:1px solid var(--map-oc-ring); }
.bmf-app .fkey-size i.s1{ width:6px; height:6px; } .bmf-app .fkey-size i.s2{ width:11px; height:11px; } .bmf-app .fkey-size i.s3{ width:17px; height:17px; }
.bmf-app .fkey-size span{ margin-left:4px; }
.bmf-app .fkey-stages{ display:flex; flex-wrap:wrap; gap:4px 12px; }
.bmf-app .fkey-st{ display:inline-flex; align-items:center; gap:5px; font-size:var(--fs-micro); color:var(--text-subtle); }
.bmf-app .fkey-st i{ width:11px; height:11px; flex:0 0 auto; border-radius:var(--r-round); }
.bmf-app .fkey-st i.oc{ background:var(--map-oc); border:1.5px solid var(--map-oc-ring); }
.bmf-app .fkey-st i.bh{ background:var(--map-bh); border:1.5px solid var(--map-bh-ring); }
.bmf-app .fkey-st i.uc{ background:none; border:1.5px solid var(--map-uc-ring); }
/* A row is a button: tap → fly the map there + open the record. Hairline separated, never boxed. */
.bmf-app .frow{ width:100%; display:flex; align-items:center; gap:10px; padding:9px 12px; background:none;
  border:0; border-bottom:1px solid var(--hair); text-align:left; cursor:pointer; color:var(--text);
  transition:background .13s ease; }
.bmf-app .frow:hover{ background:var(--ember-10); }
.bmf-app .frow:focus-visible{ outline:2px solid var(--ember-hi); outline-offset:-2px; }
.bmf-app .frow-rank{ flex:0 0 auto; width:21px; height:21px; display:grid; place-items:center; border-radius:var(--r-xs);
  background:var(--ember-20); border:1px solid var(--ember-40); color:var(--ember-hi);
  font-family:var(--mono); font-size:var(--fs-micro); font-weight:var(--fw-bold); }
.bmf-app .frow-body{ flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:2px; }
.bmf-app .frow-top{ display:flex; align-items:center; gap:7px; min-width:0; }
.bmf-app .frow-size{ font-family:var(--mono); font-size:var(--fs-body); font-weight:var(--fw-bold); color:var(--text); font-variant-numeric:tabular-nums; }
.bmf-app .frow-size.unk{ font-size:var(--fs-tag); font-weight:var(--fw-medium); color:var(--faint); font-style:italic; }
.bmf-app .frow-near{ font-size:var(--fs-tag); color:var(--text-subtle); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.bmf-app .frow-id{ font-family:var(--mono); font-size:var(--fs-micro); color:var(--faint); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.bmf-app .frow-go{ flex:0 0 auto; width:15px; height:15px; color:var(--faint); }
.bmf-app .frow:hover .frow-go{ color:var(--ember-hi); }
/* The stage chip on a rail row — the SAME ember ramp the map marks use (theme.ts → MAP), so a chip and
   a dot can never disagree. Contained reads as an outline, exactly like its mark. */
.bmf-app .fstage{ flex:0 0 auto; padding:1px 6px; border-radius:var(--r-sm); font-size:var(--fs-micro);
  font-weight:var(--fw-bold); letter-spacing:.03em; white-space:nowrap; }
.bmf-app .fstage.oc{ background:var(--map-oc); color:var(--ink); }
.bmf-app .fstage.bh{ background:var(--map-bh); color:var(--text); }
.bmf-app .fstage.uc{ background:none; border:1px solid var(--map-uc-ring); color:var(--map-uc-ring); }
.bmf-app .fstage.out{ background:none; border:1px solid var(--map-out); color:var(--dim); }
/* Phone: the rail becomes a summoned bottom sheet (the ⚑ float button toggles .open). Capped so the
   map stays visible behind it — you should see the fire you're picking. */
@media (max-width:900px){
  .bmf-app .firerail{ position:absolute; left:0; right:0; top:auto; bottom:0; flex:0 0 auto; max-height:min(72%, 470px);
    background:var(--card-glass-deep); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur);
    border-right:0; border-top:1px solid var(--stroke); border-radius:var(--r-xl) var(--r-xl) 0 0;
    box-shadow:var(--shadow-card); transform:translateY(101%); transition:transform .22s cubic-bezier(.22,1,.36,1); }
  .bmf-app .firerail.open{ transform:translateY(0); }
  .bmf-app .frail-x{ display:grid; }
  /* On a phone sheet the ranked list is the scarce resource, so the key compresses: the stage
     treatments stay (the hollow "under control" ring is the one genuinely unguessable mark) and the
     size scale drops — a bigger dot meaning a bigger fire is the part people read without being told. */
  .bmf-app .frail-key{ padding:7px 12px 8px; }
  .bmf-app .fkey-size{ display:none; }
}
@media (prefers-reduced-motion:reduce){ .bmf-app .firerail{ transition:none; } }
/* The ⚑ rail button is phone-only — on a wide screen the rail is always there to be read. */
/* .threats, NOT .rail — the app's bottom MODE RAIL already owns the .rail class (position:absolute,
   bottom:0, its own height), so a float button wearing it inherited the wrong box entirely and
   stacked on top of its neighbours. Modifier classes on shared components need scoped names. */
@media (min-width:901px){ .bmf-app .fmbtn.threats{ display:none; } }

/* Layers sheet — tiered toggles (reuse .srow/.toggle) + the full legend. A layer row's icon slot carries a
   legend swatch; a country-gated tier shows a reason badge instead of a toggle. */
.bmf-app .lgcap{ display:flex; align-items:baseline; gap:8px; }
.bmf-app .lgcap .sc{ font-size:var(--fs-micro); color:var(--dim); letter-spacing:.04em; text-transform:none; }
.bmf-app .firesheet .srow.off{ opacity:.5; }
.bmf-app .lgsw{ width:13px; height:13px; flex:0 0 auto; border-radius:var(--r-round); background:var(--faint); }
/* The Layers-sheet legend swatches read the SAME ember ramp the map marks draw with (theme.ts → MAP).
   They were still on the retired warn/caution/ok traffic light, which would have made the legend
   describe a map that no longer exists — the exact failure the shared semantics in view.ts prevent. */
.bmf-app .lgsw.oc{ background:var(--map-oc); border:1px solid var(--map-oc-ring); }
.bmf-app .lgsw.bh{ background:var(--map-bh); border:1px solid var(--map-bh-ring); }
.bmf-app .lgsw.uc{ background:none; border:1.5px solid var(--map-uc-ring); }
.bmf-app .lgsw.neutral{ background:var(--map-out); }
.bmf-app .lgsw.alert{ background:var(--warn); border:2px solid var(--text); width:15px; height:15px; }
.bmf-app .lgsw.ramp{ width:32px; border-radius:var(--r-sm); background:linear-gradient(90deg, var(--ember-hi), var(--ember), var(--warn)); }
.bmf-app .lgsw.fwiramp{ width:32px; border-radius:var(--r-sm); background:linear-gradient(90deg, var(--ok), var(--caution), var(--warn)); }
.bmf-app .lgsw.scar{ border-radius:var(--r-sm); background:var(--ember-12); border:1px solid var(--ember-50); }
.bmf-app .lgsw.ban{ border-radius:var(--r-sm); background:transparent; border:1.5px dashed var(--warn); }
.bmf-app .lgsw.smoke{ width:32px; border-radius:var(--r-sm); background:linear-gradient(90deg, var(--ember-10), var(--ember-40)); }
/* Layers-sheet footer link → the source ledger (honest-window provenance, kept reachable from the map
   now that the floating Sources button became Fire weather). A quiet full-width row, not a pill. */
.bmf-app .fsheet-link{ display:flex; align-items:center; gap:11px; width:100%; min-height:44px; margin-top:14px; padding:13px 2px; background:transparent; border:0; border-top:1px solid var(--hair); color:var(--menu); font-family:var(--font); font-size:var(--fs-meta); cursor:pointer; text-align:left; transition:color .14s ease; }
.bmf-app .fsheet-link:hover{ color:var(--ember-hi); }
.bmf-app .fsheet-link svg{ width:16px; height:16px; flex:0 0 auto; }
.bmf-app .fsheet-link .grow{ font-weight:var(--fw-semibold); color:var(--text); }
.bmf-app .fsheet-link:hover .grow{ color:var(--ember-hi); }

/* Leaflet — the LIGHT basemap; the chrome around it stays cockpit-dark. Tiles brightened for sun-readability
   (matches the front-door map filter); the fire dots + FWI sit on separate panes so this never dilutes them. */
.bmf-app .leaflet-container{ background:var(--card-bg); font-family:var(--font); }
.bmf-app .leaflet-tile{ filter:contrast(1.1) brightness(1.08); }
.bmf-app .leaflet-bar{ border:1px solid var(--stroke); box-shadow:var(--shadow-card); }
.bmf-app .leaflet-bar a, .bmf-app .leaflet-bar a:hover{ background:var(--field); color:var(--text); border-bottom-color:var(--hair); }
.bmf-app .leaflet-bar a:hover{ background:var(--recess); }
.bmf-app .leaflet-control-attribution{ background:var(--card-soft); color:var(--dim); }
.bmf-app .leaflet-control-attribution a{ color:var(--menu); }

/* Slide-in RIGHT drawer — the Layers panel + the full CWFIS detail record (bounded inner scroll is
   allowed for a long field list). Pinned to the map's right edge, full map-height, popping in from off
   the right. z-index clears Leaflet's control layer (its zoom +/- container sits at 1000) so the map
   controls can't poke OVER an open drawer; the warm-stroke lip reads it as a panel lifted off the map. */
.bmf-app .firesheet{ position:absolute; top:0; right:0; bottom:0; z-index:1200; width:min(380px, 86%); overflow-y:auto; -webkit-overflow-scrolling:touch;
  /* Frosted glass — the DEEP variant, because this sheet floats over the bright wildfire map: the standard
     0.60 card-glass let the white basemap bleed through and turn the panel milky (washing the dark-cockpit
     look + the faint hairline dividers). --card-glass-deep stays a crisp dark readout; the blur still frosts. */
  background:var(--card-glass-deep); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur);
  border-left:1px solid var(--warm-stroke); border-radius:var(--r-xl) 0 0 var(--r-xl); box-shadow:var(--shadow-card); padding:0 16px 16px;
  animation:bmf-sheet-right .2s cubic-bezier(.2,.7,.3,1); }
.bmf-app .firesheet[hidden]{ display:none; }
@keyframes bmf-sheet-right{ from{ transform:translateX(101%); } to{ transform:translateX(0); } }
/* FIRE-DETAIL variant — responsive. On a PHONE it's a BOTTOM sheet (thumb-reach, full width for the big
   name + chips) covering up to 75% of the map. On TABLET/DESKTOP (≥760px, the site-chrome handoff) it
   opens from the RIGHT as a 45%-wide full-height drawer — wider than the 380px Layers drawer because the
   fire record (chips + history chart + field groups) needs the room. Toggled by the .bottom class in
   menus.ts (showReported/showHotspot add it; the layers + ledger views remove it). */
/* NOTE the shadow swap: clip-path clips box-shadow away with the rest of the box, so the base
   .firesheet box-shadow:var(--shadow-card) is dead on every notched variant — leaving a 1px hairline
   as the only separation from the bright basemap. filter:var(--drop-shadow-card) follows the clipped
   silhouette and restores the lift. Keep them paired: clip-path here means drop-shadow here. */
.bmf-app .firesheet.bottom{ top:auto; left:0; right:0; bottom:0; width:auto; max-height:75%; max-height:75dvh;
  border-left:0; border-top:1px solid var(--warm-stroke); border-radius:0; clip-path:var(--cut-tl);
  box-shadow:none; filter:var(--drop-shadow-card);
  padding:0 16px calc(16px + env(safe-area-inset-bottom)); animation:bmf-sheet-up .22s cubic-bezier(.2,.7,.3,1); }
/* Standard "drag from bottom" grab pill (the right drawer has none — its close button is the dismiss). Purely
   an affordance; dismiss is still the close button / tap-empty-map, matching the drawer. Scrolls under the
   sticky header on a long record. */
.bmf-app .firesheet.bottom::before{ content:''; display:block; width:38px; height:4px; margin:9px auto 1px;
  border-radius:var(--r-pill); background:var(--hair); }
@keyframes bmf-sheet-up{ from{ transform:translateY(101%); } to{ transform:translateY(0); } }
@media (min-width:760px){
  .bmf-app .firesheet.bottom{ top:0; left:auto; right:0; bottom:0; width:45%; max-height:none;
    border-top:0; border-left:1px solid var(--warm-stroke); border-radius:0; clip-path:var(--cut-tl);
    box-shadow:none; filter:var(--drop-shadow-card); /* clipped ⇒ drop-shadow, see the bottom-sheet note */
    padding:0 16px 16px; animation:bmf-sheet-right .2s cubic-bezier(.2,.7,.3,1); }
  .bmf-app .firesheet.bottom::before{ display:none; } /* grab pill is a bottom-sheet affordance only */
}
@media (prefers-reduced-motion:reduce){ .bmf-app .firesheet, .bmf-app .firesheet.bottom{ animation:none; } }
/* Branded scrollbar — warm ember thumb (the "fight" register), floating on a clear track, pill-capped. */
.bmf-app .firesheet{ scrollbar-width:thin; scrollbar-color:var(--ember-50) transparent; }
.bmf-app .firesheet::-webkit-scrollbar{ width:8px; }
.bmf-app .firesheet::-webkit-scrollbar-track{ background:transparent; }
.bmf-app .firesheet::-webkit-scrollbar-thumb{ background:var(--ember-50); border-radius:var(--r-pill); border:2px solid transparent; background-clip:padding-box; }
.bmf-app .firesheet::-webkit-scrollbar-thumb:hover{ background:var(--ember); background-clip:padding-box; }
/* Sticky header: z-index lifts it ABOVE the scrolling rows below it (it's first in DOM, so without a
   stacking boost later rows paint over it and the title looks like content is bleeding through it); the
   opaque fill + hairline then let rows tuck cleanly underneath. (The drawer slides from the right, so it
   carries no bottom-sheet grab handle — the close button is the dismiss affordance.) */
/* Full-bleed FROSTED header bar (was an opaque var(--card-bg) strip that read as a solid box on the now-
   frosted drawer). The negative margins bleed it to the drawer's inner edges; its own card-glass + blur
   match the panel so it reads as one surface, with just the hairline separating it from the rows. */
.bmf-app .fsheet-head{ position:sticky; top:0; z-index:2; display:flex; align-items:flex-start; gap:12px; margin:0 -16px 6px; padding:15px 16px 12px;
  background:var(--card-glass-deep); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur); border-bottom:1px solid var(--hair); }
.bmf-app .fsheet-ttl{ font-family:var(--mono); font-size:var(--fs-lg); font-weight:var(--fw-heavy); letter-spacing:.01em; line-height:1.18; color:var(--text); }
.bmf-app .fsheet-head .s{ font-size:var(--fs-meta); color:var(--dim); margin-top:3px; line-height:1.3; }
.bmf-app .fsheet-head .iconbtn{ flex:0 0 auto; margin-top:-1px; }
/* Stage-of-control pill drops BELOW the title on its own line, so the fire name reads full-width
   (single line on mobile) instead of sharing the header row with the badge. */
.bmf-app .fsheet-head .fsheet-stage{ margin-top:8px; }
/* At-a-glance fact chips under the detail header — kind · jurisdiction · freshness. Ghost pills wrap to a
   second row in the narrow drawer; tighter tracking than the brand chips keeps the labels readable. */
.bmf-app .chiprow{ display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; }
.bmf-app .chip.mchip{ letter-spacing:.08em; }
.bmf-app .fgroup{ margin-top:12px; }
.bmf-app .fgh{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.12em; text-transform:uppercase; color:var(--ember-hi); margin-bottom:4px; }
.bmf-app .frow{ display:flex; justify-content:space-between; gap:14px; padding:5px 0; border-bottom:1px solid var(--hair); }
.bmf-app .frow .fk{ font-size:var(--fs-meta); color:var(--text-subtle); }
.bmf-app .frow .fv{ font-family:var(--mono); font-size:var(--fs-meta); color:var(--text); text-align:right; white-space:nowrap; }
/* Fire-detail STATUS panel — the brand corner-cut "panel notch" (--cut-tl), NOT a rounded web card. It
   REPLACES the old Status field rows above the timeline. Cool instrument register, existing tokens (AA). */
.bmf-app .fsum{ margin-top:12px; padding:13px 14px; clip-path:var(--cut-tl); border:1px solid var(--hair); background:var(--card-glass); }
/* Control scale — WHERE the fire sits on the Out-of-control↔Out spectrum NOW. NOT a progress bar: stage of
   control is a revisable agency call (it can move either way), so only the CURRENT segment lights, in its
   own danger-ramp colour; the rest are equal, unfilled positions — never "done" steps. */
.bmf-app .fscale{ display:flex; gap:5px; }
.bmf-app .fseg{ flex:1 1 0; min-width:0; height:5px; border-radius:var(--r-xs); background:var(--hair); }
.bmf-app .fseg.cur.oc{ background:var(--warn); }
.bmf-app .fseg.cur.bh{ background:var(--caution); }
.bmf-app .fseg.cur.uc{ background:var(--ok); }
.bmf-app .fseg.cur.out{ background:var(--dim); }
/* What the current stage means — one terse line (the answer to "when is it held / under control"). */
.bmf-app .fsum-def{ margin-top:9px; font-size:var(--fs-meta); color:var(--text-subtle); line-height:1.4; }
/* Fire-timeline chart — TWO labelled lanes sharing the time axis (was one confusing overlay of two units).
   Render order is "Fire activity" (per-day satellite columns) FIRST, then the "Reported size" step area
   below it when it's drawn. Lane labels in mono micro caps; shared date caption below. */
.bmf-app .fchart{ margin-top:10px; }
.bmf-app .flane-h{ margin:9px 0 3px; font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.07em; text-transform:uppercase; color:var(--text-subtle); }
.bmf-app .flane-h:first-child{ margin-top:0; }
.bmf-app .flane-svg{ display:block; width:100%; height:40px; overflow:visible; }
.bmf-app .fcap{ display:flex; justify-content:space-between; margin-top:6px; font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.02em; color:var(--faint); }
/* Headline facts — size / contained / response (or HFI / FRP for a hotspot) at a glance. */
.bmf-app .fsum-facts{ display:flex; flex-wrap:wrap; gap:9px 22px; margin-top:12px; }
.bmf-app .fstat{ display:flex; flex-direction:column; gap:2px; min-width:0; }
.bmf-app .fstat .fsv{ font-family:var(--mono); font-size:var(--fs-md); font-weight:var(--fw-heavy); color:var(--text); line-height:1.1; }
.bmf-app .fstat .fsl{ font-size:var(--fs-micro); color:var(--text-subtle); letter-spacing:.02em; }
/* Layer-chip status dot — live / cached / down / off / none-in-view. "empty ≠ down ≠ off": a doused-quiet
   layer reads 'none' (calm grey), a broken feed reads 'down' (red), an off toggle is already de-emphasised. */
.bmf-app .ldotc{ display:inline-block; width:7px; height:7px; border-radius:50%; margin-right:7px; flex:0 0 auto; background:var(--dim); vertical-align:middle; }
.bmf-app .ldotc.live{ background:var(--ok); } .bmf-app .ldotc.cache{ background:var(--caution); }
.bmf-app .ldotc.down{ background:var(--warn); } .bmf-app .ldotc.none{ background:var(--dim); } .bmf-app .ldotc.off{ background:var(--faint); }
/* Source ledger — the trust hero: every source, its status dot, its SOURCE publish time, link to origin. */
.bmf-app .ledger{ display:flex; flex-direction:column; gap:0; padding-top:2px; }
.bmf-app .lrow{ display:flex; align-items:center; gap:11px; padding:10px 2px; border-bottom:1px solid var(--hair); text-decoration:none; color:inherit; }
.bmf-app .lrow:last-child{ border-bottom:0; }
.bmf-app .lrow .sdot{ width:9px; height:9px; border-radius:50%; flex:0 0 auto; background:var(--dim); }
.bmf-app .lrow .sdot.live{ background:var(--ok); } .bmf-app .lrow .sdot.cache{ background:var(--caution); }
.bmf-app .lrow .sdot.down{ background:var(--warn); } .bmf-app .lrow .sdot.none{ background:var(--dim); }
.bmf-app .lrow .sdot.off{ background:var(--faint); } .bmf-app .lrow .sdot.link{ background:var(--ember); }
.bmf-app .lrow .lname{ display:block; font-size:var(--fs-sm); font-weight:var(--fw-bold); color:var(--text); }
.bmf-app .lrow .lwhat{ display:block; font-size:var(--fs-micro); color:var(--dim); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bmf-app .lrow .lfresh{ font-family:var(--mono); font-size:var(--fs-micro); color:var(--text-subtle); white-space:nowrap; flex:0 0 auto; text-align:right; }
.bmf-app .lrow.link .lfresh{ color:var(--ember-hi); }
.bmf-app .ledger .lnote{ font-size:var(--fs-micro); color:var(--faint); margin-top:11px; line-height:1.45; }
/* Smoke FORECAST scrubber — a slim timeline pinned over the map's bottom edge (shown only when Smoke is on).
   The range sits over a "Now … +48 h" rail; the label pairs the absolute frame time with an ember lead chip. */
.bmf-app .firescrub{ pointer-events:auto; display:flex; align-items:center; gap:11px; padding:6px 12px calc(7px + env(safe-area-inset-bottom)); background:var(--card-bg); border-top:1px solid var(--stroke); }
.bmf-app .firescrub[hidden]{ display:none; }
.bmf-app .firescrub .iconbtn{ width:38px; height:38px; flex:0 0 auto; }
.bmf-app .scrubtrack{ flex:1 1 auto; min-width:0; display:flex; flex-direction:column; gap:1px; }
.bmf-app .scrubrange{ width:100%; height:22px; margin:0; accent-color:var(--ember); cursor:pointer; }
.bmf-app .scrubrail{ display:flex; justify-content:space-between; font-size:var(--fs-micro); color:var(--faint); letter-spacing:.04em; padding:0 1px; }
/* Buffering pulse while the next frame's tiles load (no spinner — just a soft breath on the track). */
.bmf-app .scrubtrack.buffering .scrubrange{ animation:bmf-scrubpulse 1s ease-in-out infinite; }
@keyframes bmf-scrubpulse{ 0%,100%{ opacity:1; } 50%{ opacity:.5; } }
.bmf-app .scrublabel{ flex:0 0 auto; display:flex; flex-direction:column; align-items:flex-end; line-height:1.12; }
.bmf-app .scrubwhen{ display:flex; align-items:baseline; gap:6px; }
.bmf-app .scrubwhen b{ font-family:var(--mono); font-size:var(--fs-meta); font-weight:600; color:var(--text); white-space:nowrap; }
.bmf-app .scrubwhen i{ font-family:var(--mono); font-style:normal; font-size:var(--fs-micro); color:var(--ember-hi); white-space:nowrap; }
.bmf-app .scrubtag{ font-size:var(--fs-micro); letter-spacing:.1em; text-transform:uppercase; color:var(--faint); }
/* Bottom map rail — a flex COLUMN pinned to the map's lower edge that stacks the FWI legend ABOVE the
   forecast scrubber (each shows independently; hidden ones collapse). pointer-events:none lets map drags
   through the gaps; the two solid bars re-enable it. */
.bmf-app .firebottom{ position:absolute; left:0; right:0; bottom:0; z-index:401; display:flex; flex-direction:column; pointer-events:none; }
/* FWI legend — the danger-ramp KEY as a full-width horizontal SCALE, shown only while Fire Weather is on
   (toggled in syncFireWx). The swatches come from FWI_BANDS so they always match the raster; labels sit
   centred under each band. Solid card-bg + a hairline so it reads as one panel with the scrubber below. */
.bmf-app .firelegend{ pointer-events:auto; display:flex; flex-direction:column; gap:4px; padding:6px 12px 5px;
  background:var(--card-bg); border-top:1px solid var(--stroke); }
.bmf-app .firelegend[hidden]{ display:none; }
.bmf-app .firelegend .fl-scale{ display:flex; height:7px; border-radius:var(--r-pill); overflow:hidden; }
.bmf-app .firelegend .fl-scale .fl-sw{ flex:1 1 0; }
.bmf-app .firelegend .fl-labels{ display:flex; }
.bmf-app .firelegend .fl-labels .fl-lb{ flex:1 1 0; min-width:0; text-align:center; padding:0 2px; font-family:var(--mono);
  font-size:var(--fs-micro); color:var(--text-subtle); letter-spacing:.02em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
/* Alert / fire-ban detail-sheet body (the issuer's words + the official-source button + the standing caveat). */
.bmf-app .alertsum{ font-size:var(--fs-meta); color:var(--text-subtle); line-height:1.5; margin:12px 0; }
.bmf-app .firesheet .btn.block{ margin-top:6px; }
.bmf-app .alertnote{ font-size:var(--fs-micro); color:var(--faint); line-height:1.4; margin-top:12px; }
.bmf-app .credits a{ color:var(--menu); }

/* ===== ambient fire data strip — slim world-state ticker above the dossier. A warm glass bar
   showing the live fire count (settles async). Tapping opens the full fire map overlay. No corner
   cut (too tall relative to the strip height); just a rounded rectangle with a warm-tint fill. ===== */
.bmf-app.home .datastrip{ display:flex; align-items:center; gap:9px; width:100%; padding:8px 13px;
  background:linear-gradient(135deg, var(--fire-16) 0%, var(--ember-10) 60%, transparent 100%);
  border:1px solid var(--warm-stroke); border-radius:var(--r-md);
  color:inherit; font:inherit; cursor:pointer; text-align:left;
  -webkit-tap-highlight-color:transparent;
  transition:background .14s ease, border-color .14s ease; }
.bmf-app.home .datastrip:hover{ border-color:var(--ember); background:linear-gradient(135deg, var(--ember-18) 0%, var(--ember-12) 60%, transparent 100%); }
.bmf-app.home .datastrip:active{ opacity:.82; }
.bmf-app.home .ds-ic{ flex:0 0 auto; color:var(--ember-hi); display:grid; place-items:center; }
.bmf-app.home .ds-ic svg{ width:14px; height:14px; }
.bmf-app.home .ds-text{ flex:1; min-width:0; font-family:var(--mono); font-size:var(--fs-meta); color:var(--dim);
  white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bmf-app.home .ds-arr{ flex:0 0 auto; color:var(--ember-hi); display:grid; place-items:center; }
.bmf-app.home .ds-arr svg{ width:13px; height:13px; }

/* ===== compact dossier card — tighter padding + smaller avatar; the brand-row is gone (board +
   settings moved inline next to the name). The name truncates rather than wrapping so the
   button cluster always fits on one line. ===== */
.bmf-app.home header.card{ padding:11px 14px; }
.bmf-app.home header.card .helmet{ width:46px; height:46px; }
.bmf-app.home header.card .helmet .clip{ width:30px; height:30px; border-radius:7px; }
.bmf-app.home header.card .helmet .clip svg{ width:30px; height:30px; }
/* Name truncates rather than wrapping so the button cluster always fits on one row */
.bmf-app.home .doss-name{ overflow:hidden; text-overflow:ellipsis; white-space:nowrap; min-width:0; }

.bmf-app.home .sec{ margin:0 2px 8px; }
.bmf-app.home .z-cont .artcard{ min-height:200px; }
/* Province dispatch card — shift the backdrop right to frame the helicopter in the photo
   (the line-art illustration sits left-of-centre; the real airframe is right of that).
   Fill the gradient heavier so the mid-card reads dramatic and the illustration washes. */
.bmf-app.home .z-cont .artcard .img{ object-position:72% 36%; }
.bmf-app.home .z-cont .artcard .scrim{ background:linear-gradient(180deg, rgba(8,6,4,0.25) 0%, rgba(8,6,4,0.45) 34%, rgba(6,4,3,0.86) 68%, rgba(4,3,2,0.97) 100%), linear-gradient(90deg, rgba(4,3,2,0.75) 0%, rgba(4,3,2,0.38) 44%, transparent 70%); }

.bmf-app .rise{ opacity:0; transform:translateY(14px); animation:bmf-rise .5s cubic-bezier(.16,.84,.3,1) forwards; }
.bmf-app .d1{animation-delay:.04s} .bmf-app .d2{animation-delay:.11s} .bmf-app .d3{animation-delay:.18s} .bmf-app .d4{animation-delay:.26s}
@keyframes bmf-rise{ to{ opacity:1; transform:none; } }

.bmf-app .row{ display:flex; align-items:center; } .bmf-app .between{ justify-content:space-between; }
.bmf-app .grow{ flex:1; min-width:0; } .bmf-app .wrap{ flex-wrap:wrap; }
.bmf-app .mono{ font-family:var(--mono); } .bmf-app .muted{ color:var(--dim); } .bmf-app .faint{ color:var(--faint); }

.bmf-app .eyebrow{ font-family:var(--mono); font-size:var(--fs-label); letter-spacing:.28em; text-transform:uppercase; color:var(--menu); font-weight:var(--fw-bold); }
.bmf-app .h-screen{ font-size:var(--fs-display); font-weight:var(--fw-black); letter-spacing:.01em; line-height:1.04; color:#fff; }
.bmf-app .h-big{ font-size:var(--fs-banner); font-weight:var(--fw-black); line-height:1.02; color:#fff; }
.bmf-app .clamp2{ display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

.bmf-app .sec{ display:flex; align-items:center; gap:10px; margin:16px 2px 9px; }
.bmf-app .sec .tag{ font-family:var(--mono); font-size:var(--fs-label); letter-spacing:.28em; text-transform:uppercase; color:var(--menu); font-weight:var(--fw-bold); }
.bmf-app .sec .line{ flex:1; height:1px; background:linear-gradient(90deg, var(--gold-32), transparent); }
.bmf-app .sec .stamp{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.16em; color:var(--faint); font-weight:var(--fw-bold); border:1px solid var(--hair); padding:2px 7px; border-radius:3px; white-space:nowrap; }
.bmf-app .sec .stamp.link{ cursor:pointer; color:var(--menu); border-color:var(--menu-soft); }

.bmf-app .appbar{ display:flex; align-items:center; gap:12px; min-height:44px; margin-bottom:6px; }
.bmf-app .iconbtn{ width:44px; height:44px; flex:0 0 auto; border-radius:var(--r-sm); border:1px solid var(--stroke); background:var(--card-glass); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur); box-shadow:inset 0 1px 0 var(--bevel-top); color:var(--dim); display:grid; place-items:center; cursor:pointer; transition:border-color .14s, color .14s, transform .14s; }
.bmf-app .iconbtn:hover{ color:var(--ember-hi); border-color:var(--warm-stroke); transform:translateY(-1px); }
.bmf-app .iconbtn svg{ width:17px; height:17px; }
.bmf-app .appbar .ttl{ font-size:var(--fs-title); font-weight:var(--fw-heavy); letter-spacing:.04em; text-transform:uppercase; }

.bmf-app .flame path,.bmf-app .flame polygon{ fill:url(#flameGrad); }
/* Brand mark badge — the SAME treatment as the daily glyph (sibling logos down the board), but
   calm (no flicker) + a soft outer ember halo that reads as the pilot's identity crest. */
.bmf-app .brand{ width:36px; height:36px; flex:0 0 auto; display:grid; place-items:center; border-radius:var(--r-sm);
  background:radial-gradient(circle at 40% 30%, var(--warm-38), rgba(10,12,14,0.9)); border:1px solid var(--warm-stroke);
  box-shadow:inset 0 0 10px var(--ember-35), 0 0 14px var(--ember-18); }
.bmf-app .brand svg{ width:17px; height:21px; }
.bmf-app .brand.lg{ width:62px; height:62px; border-radius:var(--r-md); } .bmf-app .brand.lg svg{ width:31px; height:39px; }

.bmf-app .helmet{ position:relative; width:54px; height:54px; flex:0 0 auto; border-radius:var(--r-round);
  background:radial-gradient(circle at 38% 30%, #2b3034, #0c0f12 78%); border:2px solid #0a0c0e;
  box-shadow:0 0 0 1px rgba(255,255,255,0.06), inset 0 0 14px rgba(0,0,0,0.7), 0 5px 14px rgba(0,0,0,0.55); display:grid; place-items:center; }
.bmf-app .helmet::before{ content:""; position:absolute; inset:-3px; border-radius:50%; z-index:-1; opacity:.9;
  background:repeating-conic-gradient(#3a3f45 0deg 6deg, #181b1f 6deg 12deg);
  -webkit-mask:radial-gradient(circle, transparent 24px, #000 25px); mask:radial-gradient(circle, transparent 24px, #000 25px); }
.bmf-app .helmet .clip{ position:relative; width:36px; height:36px; overflow:hidden; border-radius:8px; }
.bmf-app .helmet .clip svg{ width:36px; height:36px; display:block; position:relative; z-index:1; }
.bmf-app .helmet .clip svg path{ fill:url(#helmGrad); filter:drop-shadow(0 1px 1px rgba(0,0,0,0.6)); }
.bmf-app .helmet .sheen{ position:absolute; inset:0; z-index:2; pointer-events:none; mix-blend-mode:screen; transform:translateX(-130%);
  background:linear-gradient(112deg, transparent 38%, rgba(255,255,255,0.78) 50%, transparent 62%); animation:bmf-sheen 5.4s ease-in-out 1.3s infinite; }
@keyframes bmf-sheen{ 0%{transform:translateX(-130%);} 18%{transform:translateX(130%);} 100%{transform:translateX(130%);} }

.bmf-app .card{ position:relative; background:var(--metal-hi); border:1px solid var(--stroke); border-top-color:var(--bevel-top);
  border-radius:var(--r-md); box-shadow:var(--shadow-card), inset 0 1px 0 rgba(255,255,255,0.13), inset 1px 0 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.22); padding:14px 15px;
  clip-path:var(--cut-tl); }
/* A <button> doesn't inherit font-family from .bmf-app, so a card rendered AS a button (the gameplay /
   shop feature cards) kept the UA default face instead of the brand font — which is why their headlines
   never followed the type system. Reset it so every card-button speaks --font like the div/anchor cards
   (matches the button-reset convention already on .daily-head / .shopbanner / the fly-picker cards). */
.bmf-app button.card{ font:inherit; }
.bmf-app .card.metal{ background:var(--metal); }
.bmf-app .card.warm{ background:radial-gradient(140% 160% at 88% -8%, rgba(255,140,40,0.18) 0%, rgba(255,100,30,0.08) 40%, transparent 62%), var(--metal-hi); }
/* The "readiness" register — a green glass glaze (the warm card's gradient, in the safe/ready hue) over a
   subtle tactical grid. Three stacked background layers (glaze ON TOP so it naturally dims the grid toward
   the lit corner; the faint --ok-12 grid lines beneath; --metal-hi base) — no pseudo-element, no mask, all
   tokenised. Used by the Prepare promo (home) + the readiness checklist card (prepare). */
.bmf-app .card.green{ background:
  radial-gradient(140% 160% at 88% -8%, var(--ok-glaze) 0%, var(--ok-glaze-soft) 42%, transparent 64%),
  repeating-linear-gradient(90deg, var(--ok-12) 0 1px, transparent 1px 22px),
  repeating-linear-gradient(0deg, var(--ok-12) 0 1px, transparent 1px 22px),
  var(--metal-hi); }
/* The notch is the DEFAULT on every .card (above) — so a bare class="card" (e.g. the Settings panels)
   cuts the same as the hub's warm "card cut". .cut stays as an explicit alias so existing markup still
   reads intentionally; it's a no-op now but harmless. (Brand law: every card carries the corner-cut.) */
.bmf-app .card.cut{ clip-path:var(--cut-tl); }
.bmf-app .card.click{ cursor:pointer; transition:transform .12s, border-color .12s; }
.bmf-app .card.click:hover{ transform:translateY(-2px); border-color:var(--warm-stroke); }
.bmf-app .card.crt{ overflow:hidden; }
.bmf-app .card.crt::after{ content:""; position:absolute; inset:0; pointer-events:none; mix-blend-mode:screen; opacity:.6;
  background:repeating-linear-gradient(0deg, rgba(255,170,60,0.035) 0 1px, transparent 1px 3px); }
.bmf-app .crt-streak{ position:absolute; top:0; left:0; right:0; height:2px; z-index:3; opacity:.85;
  background:linear-gradient(90deg,transparent,var(--ember) 30%,var(--ember-hi) 50%,var(--ember) 70%,transparent); animation:bmf-flick 3.4s ease-in-out infinite; }
@keyframes bmf-flick{ 0%,100%{opacity:.5} 30%{opacity:.95} 55%{opacity:.6} 80%{opacity:1} }

/* ===== Glass-cockpit card FX — a FAINT cursor-follow spotlight + a floating "glazing" rim glow, opt-in
   via .cardfx (the cardGlow.ts helper tags the flat glass cards; image-backed heroes keep their scrim).
   Both layers are token-only and sit at z-index:-1 inside an isolated stacking context, so they wash
   over the glass UNDER the content and never intercept taps (pointer-events:none). --mx/--my track the
   cursor (set in JS; default centre so a non-pointer / pre-move state reads calm); --rim-ang angles the
   rim specular toward the cursor. border/clip inherit so each layer traces the card's corner-cut. ===== */
.bmf-app .card.cardfx{ isolation:isolate; }
.bmf-app .card.cardfx::before, .bmf-app .card.cardfx::after{ content:""; position:absolute; inset:0; z-index:-1; pointer-events:none; border-radius:inherit; clip-path:inherit; }
/* (1) cursor spotlight — a faint ember radial that follows the pointer; fades in only while hovered. */
.bmf-app .card.cardfx::before{ opacity:0; transition:opacity .26s ease;
  background:radial-gradient(230px circle at var(--mx,50%) var(--my,50%), var(--ember-18), var(--ember-10) 28%, transparent 64%); }
.bmf-app .card.cardfx:hover::before{ opacity:1; }
/* (2) floating glazing rim — an always-on 1px specular edge (bevel light → ember toward the cursor side),
   masked to the border only so the glass looks lit at its rim (the "floating" read). A slow brightness
   breath keeps it alive at rest; hover lifts it. The mask uses an opaque token (alpha is all that matters). */
.bmf-app .card.cardfx::after{ padding:1px; opacity:.5; transition:opacity .26s ease;
  background:linear-gradient(var(--rim-ang,135deg), var(--bevel-top), transparent 40%, transparent 58%, var(--ember-30));
  -webkit-mask:linear-gradient(var(--text) 0 0) content-box, linear-gradient(var(--text) 0 0); -webkit-mask-composite:xor;
  mask:linear-gradient(var(--text) 0 0) content-box, linear-gradient(var(--text) 0 0); mask-composite:exclude;
  animation:bmf-rimbreath 7s ease-in-out infinite; }
.bmf-app .card.cardfx:hover::after{ opacity:.85; }
@keyframes bmf-rimbreath{ 0%,100%{ filter:brightness(.82); } 50%{ filter:brightness(1.18); } }
@media (prefers-reduced-motion: reduce){ .bmf-app .card.cardfx::after{ animation:none; } }

.bmf-app .artcard{ position:relative; border-radius:var(--r-xl); overflow:hidden; border:1px solid var(--stroke-strong); background:var(--card-bg);
  box-shadow:var(--shadow-card), 0 0 30px var(--ember-14), inset 0 1px 0 rgba(255,255,255,0.10), inset 0 -1px 0 rgba(0,0,0,0.35); clip-path:polygon(0 0,100% 0,100% calc(100% - 22px),calc(100% - 22px) 100%,0 100%); }
/* The Continue hero is a single tap target — give it tactile lift on hover + a press response so it
   reads as the primary action (transform/shadow only; home-scoped so the menu carousels are untouched). */
.bmf-app.home .artcard[data-act]{ cursor:pointer; transition:transform .16s cubic-bezier(.16,.84,.3,1), box-shadow .25s ease, border-color .16s ease; }
.bmf-app.home .artcard[data-act]:hover{ transform:translateY(-3px); box-shadow:var(--shadow-card), 0 0 34px var(--ember-22); border-color:var(--warm-stroke); }
.bmf-app.home .artcard[data-act]:active{ transform:translateY(-1px) scale(.995); }
/* Hover deepens the moment: the poster pushes in slightly (cinematic, Forza/GTA energy) and the corner
   reticle snaps to full accent — "target locked". Both motivated feedback, transform/token only. */
.bmf-app.home .artcard[data-act] .img{ transition:transform .6s cubic-bezier(.16,.84,.3,1); }
.bmf-app.home .artcard[data-act] .brackets i{ transition:border-color .2s ease, opacity .2s ease; }
.bmf-app.home .artcard[data-act]:hover .img{ transform:scale(1.05); }
.bmf-app.home .artcard[data-act]:hover .brackets i{ border-color:var(--menu); opacity:1; }
.bmf-app .artcard .img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:50% 34%; z-index:0; }
/* Region cards: the map art is a 3D terrain SLAB rendered on transparency — built to FLOAT, not to
   fill. So show the WHOLE slab (contain), parked in the upper card over a faint spotlight, casting a
   true silhouette shadow, with a slow idle bob on the focused slide — and let it sink into the scrim
   under the title/stats/CTA. (cover-cropping it threw the floating-object read away entirely.) */
.bmf-app .artcard.map{ background:radial-gradient(116% 76% at 50% 30%, #251b27, var(--card-bg) 70%); }
.bmf-app .artcard.map .img{ inset:0 0 auto 0; height:72%; padding:18px 16px 0; box-sizing:border-box;
  object-fit:contain; object-position:50% 44%; filter:drop-shadow(0 18px 20px rgba(0,0,0,0.5)); }
.bmf-app .artcard.map .scrim{ background:linear-gradient(180deg, transparent 0%, transparent 50%, rgba(6,4,3,0.72) 80%, rgba(4,3,2,0.95) 100%); }
/* Header pills are a real auto-layout row: the tagline chip flexes + ellipsizes, the status badge
   holds its width, and a gap keeps them apart — was a nowrap chip butting into a clipped badge. */
.bmf-app .artcard.map .inner > .row.between{ gap:10px; }
.bmf-app .artcard.map .chip.ghost{ flex:0 1 auto; min-width:0; display:block; overflow:hidden; text-overflow:ellipsis; }
.bmf-app .artcard.map .inner > .row.between > .badge{ flex:0 0 auto; }
.bmf-app .cslide.active .artcard.map .img{ animation:bmf-map-float 7s ease-in-out infinite; }
@keyframes bmf-map-float{ 0%,100%{ transform:translateY(0); } 50%{ transform:translateY(-7px); } }
.bmf-app .artcard .fallback{ position:absolute; inset:0; z-index:0; background:radial-gradient(120% 90% at 50% 120%, var(--ember-50), transparent 60%), linear-gradient(160deg,#2a2030,#160d12 70%); display:grid; place-items:center; }
.bmf-app .artcard .fallback b{ font-family:var(--mono); font-weight:var(--fw-black); font-size:64px; color:rgba(255,255,255,0.07); }
.bmf-app .artcard .scrim{ position:absolute; inset:0; z-index:1; pointer-events:none;
  background:radial-gradient(ellipse 80% 35% at 50% 100%, var(--ember-14) 0%, transparent 72%), linear-gradient(180deg, rgba(8,6,4,0.03) 0%, rgba(8,6,4,0.08) 30%, rgba(6,4,3,0.82) 72%, rgba(4,3,2,0.97) 100%), linear-gradient(90deg, rgba(4,3,2,0.65) 0%, transparent 48%); }
.bmf-app .artcard .inner{ position:relative; z-index:3; padding:15px 16px 18px; display:flex; flex-direction:column; }
/* auto-layout: the title/body/footer stack sits at the BASE of the poster (margin-top:auto), one gap
   between its rows — no spacer div, no per-element margins. Shared by the Map + Hangar poster cards. */
.bmf-app .artcard .pc-stack{ margin-top:auto; display:flex; flex-direction:column; gap:11px; }
.bmf-app .artcard .pc-title{ font-size:var(--fs-display); }
.bmf-app .brackets{ position:absolute; inset:11px; z-index:2; pointer-events:none; }
.bmf-app .brackets i{ position:absolute; width:15px; height:15px; border-color:var(--menu-soft); opacity:.6; }
.bmf-app .brackets i:nth-child(1){ top:0; left:0; border-top:2px solid; border-left:2px solid; }
.bmf-app .brackets i:nth-child(2){ top:0; right:0; border-top:2px solid; border-right:2px solid; }
.bmf-app .brackets i:nth-child(3){ bottom:0; left:0; border-bottom:2px solid; border-left:2px solid; }

.bmf-app .chip{ display:inline-flex; align-items:center; gap:5px; font-family:var(--mono); font-size:var(--fs-tag); letter-spacing:.18em; text-transform:uppercase; color:var(--cta-ink); font-weight:var(--fw-heavy); background:var(--cta); padding:4px 9px; border-radius:4px; box-shadow:0 1px 0 rgba(255,255,255,0.4) inset, 0 2px 8px rgba(239,170,43,0.4); white-space:nowrap; }
.bmf-app .chip.ghost{ color:var(--ember-hi); background:rgba(8,6,4,0.55); border:1px solid var(--warm-stroke); box-shadow:none; font-weight:var(--fw-bold); }
.bmf-app .chip svg{ width:11px; height:11px; }
.bmf-app .chip.reg{ letter-spacing:.12em; } /* region pin pill — looser tracking so the place name stays readable */

.bmf-app .ctx-row{ display:flex; flex-wrap:wrap; gap:7px; }
.bmf-app .ctx{ display:inline-flex; align-items:center; gap:5px; font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.1em; text-transform:uppercase; font-weight:var(--fw-bold); color:var(--dim); padding:5px 9px; border-radius:var(--r-sm); background:var(--recess); border:1px solid var(--hair); }
.bmf-app .ctx.hot{ color:var(--ember-hi); border-color:var(--warm-stroke); background:var(--ember-10); }
.bmf-app .ctx svg{ width:12px; height:12px; }

/* the global-rank readout is a .badge variant — inherits the canonical radius/border/tone, but sits in
   the dossier header beside the 36px .iconbtns, so it matches THEIR height (not the 26px status-pill
   height) to keep that row flush. It just swaps the single uppercase label for a #number + tiny caption. */
.bmf-app .grank{ gap:7px; height:36px; padding:0 13px; }
.bmf-app .grank b{ font-size:var(--fs-lg); font-weight:var(--fw-bold); color:var(--menu); }
.bmf-app .grank span{ font-size:var(--fs-micro); letter-spacing:.22em; color:var(--faint); }
/* Loading skeleton: a neutral shimmer chip while the global standing fetches; settles to "#N Global" or is
   removed (loadGlobalRank), so the dossier never paints a "#–" stub. */
.bmf-app .grank.loading{ background:var(--recess); border-color:var(--hair); }
.bmf-app .grank.loading .sk{ display:block; width:42px; height:10px; border-radius:var(--r-pill);
  background:linear-gradient(90deg, var(--recess), var(--hair) 50%, var(--recess)); background-size:200% 100%;
  animation:bmf-shimmer 1.25s ease-in-out infinite; }
@keyframes bmf-shimmer{ 0%{ background-position:200% 0; } 100%{ background-position:-200% 0; } }

.bmf-app .rank{ display:inline-flex; align-items:center; gap:6px; font-family:var(--mono); font-size:var(--fs-tag); font-weight:var(--fw-bold); letter-spacing:.16em; text-transform:uppercase; color:var(--rk,var(--rank)); padding:3px 9px 3px 7px; white-space:nowrap;
  background:repeating-linear-gradient(45deg, rgba(255,160,51,0.12) 0 2px, transparent 2px 4px), rgba(255,160,51,0.10);
  border:1.5px solid color-mix(in srgb, var(--rk,var(--rank)) 70%, transparent);
  clip-path:polygon(7px 0,100% 0,100% calc(100% - 7px),calc(100% - 7px) 100%,0 100%,0 7px);
  box-shadow:inset 0 0 8px color-mix(in srgb, var(--rk,var(--rank)) 18%, transparent), 0 0 12px color-mix(in srgb, var(--rk,var(--rank)) 20%, transparent); }
.bmf-app .rank i{ width:7px; height:7px; border-radius:1px; transform:rotate(45deg); background:var(--rk,var(--rank)); box-shadow:0 0 6px color-mix(in srgb, var(--rk,var(--rank)) 85%, transparent); }

.bmf-app .glyph{ width:36px; height:36px; flex:0 0 auto; display:grid; place-items:center; border-radius:var(--r-sm); border:1px solid var(--warm-stroke);
  background:radial-gradient(circle at 40% 30%, var(--warm-38), rgba(10,12,14,0.9)); box-shadow:inset 0 0 10px var(--ember-35); }
.bmf-app .glyph svg{ width:17px; height:21px; } .bmf-app .glyph svg path{ fill:url(#flameGrad); }
.bmf-app .glyph.flicker svg path{ animation:bmf-glyph 2.8s ease-in-out infinite; }
@keyframes bmf-glyph{ 0%,100%{opacity:1;transform:scale(1)} 45%{opacity:.82;transform:scale(.97)} 70%{opacity:.95} }


/* Daily Burn card: a COMPACT dispatch slip — brand-mark glyph at left (same logo as the dossier),
   collapsible. The whole header row is the toggle; the body holds the brief + resets/Fly. Default
   collapsed on phone/tablet (single-viewport), expanded on the desktop dashboard (set in markup). */
.bmf-app .daily-head{ display:flex; align-items:center; gap:12px; width:100%; background:none; border:0; padding:0; margin:0; font:inherit; color:inherit; text-align:left; cursor:pointer; -webkit-tap-highlight-color:transparent; }
.bmf-app .daily-head .dhead-id{ display:flex; flex-direction:column; gap:3px; flex:1; min-width:0; }
.bmf-app .daily-head .glyph{ flex:0 0 auto; }
.bmf-app .chev{ display:inline-grid; place-items:center; width:24px; height:24px; flex:0 0 auto; color:var(--dim); transition:transform .22s ease, color .2s; }
.bmf-app .chev svg{ width:16px; height:16px; }
.bmf-app .daily-head:hover .chev{ color:var(--ember-hi); }
.bmf-app .daily.collapsed .chev{ transform:rotate(-90deg); }
.bmf-app .daily-body{ overflow:hidden; }
.bmf-app .daily.collapsed .daily-body{ display:none; }
/* Compact collapsed variant (the Prepare readiness checklist): the closed card reads as a single tight
   title row beside its progress ring — the eyebrow + sub fold away, and the hero title drops to a compact
   size so it sits on one line. */
.bmf-app .daily.collapsed .fd-hero-eyebrow,
.bmf-app .daily.collapsed .fd-hero-sub{ display:none; }
.bmf-app .daily.collapsed .fd-hero-main{ gap:0; }
.bmf-app .daily.collapsed .fd-hero-head{ font-size:18px; }
/* Daily slip layout: brand-mark glyph at LEFT, the dispatch content (date · brief · resets/Fly) at right —
   mirrors the dossier's helmet-left row so the two warm cards read as a family, with the daily clearly the
   lighter secondary beneath the Continue poster hero. */
.bmf-app .daily .drow{ display:flex; align-items:flex-start; gap:12px; }
.bmf-app .dbrief{ margin-top:13px; font-size:var(--fs-body); line-height:1.45; color:rgba(255,255,255,0.86);
  padding-left:11px; border-left:3px solid var(--fire);
  display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }

/* ===== BMF Gear banner — a promo card in the home's left column, sitting UNDER Today's Burn and
   opening the standalone merch store (shop.bucketmyfire.com, same tab). On the desktop dashboard it's pinned to the BOTTOM of the Today's
   Burn cell so its base lines up with the Continue mission card (the "aligned" goal — see the desktop
   grid block below). On phone/tablet it flows directly under the daily slip; it's gated OUT only on the
   shortest viewports so the single-viewport no-scroll law still holds (CLAUDE.md). The whole card is ONE
   tap target. The hoodie card-background art (.sb-art) fills the pane under a left fade; the gradient
   glass tint + the specular highlight that SWIPES across on a loop ride over it — tokens only. ===== */
.bmf-app.home .shop-sec{ display:none; } /* section label only rides the desktop dashboard; phone/tablet show the banner alone */
.bmf-app .shopbanner{ position:relative; overflow:hidden; display:flex; width:100%; margin-top:11px; align-items:center; gap:13px; text-align:left; font:inherit; color:var(--text);
  cursor:pointer; -webkit-tap-highlight-color:transparent; transition:transform .14s ease, border-color .14s ease, box-shadow .22s ease; }
/* Almost-transparent gradient glass — a low-alpha fire/ember tint is the ONLY fill (no metal base), so
   the blurred hub shows through. Overrides the .card metal fill (3-class specificity, sourced after
   .card.warm so it wins). */
.bmf-app .shopbanner.card{ border-color:var(--stroke); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur);
  background:linear-gradient(135deg, var(--fire-16) 0%, var(--ember-10) 50%, transparent 92%);
  box-shadow:var(--shadow-card), inset 0 1px 0 var(--bevel-top); }
/* Card background art — the "Wear the fight." hoodie product shot (cardsbg/wearthefightbg.webp) cover-
   cropped behind the row, framed on the back print. A left-strong fade (the card backplate colour mixed
   to transparent) keeps the icon + copy on the left at AA over the photo; the foreground spans ride
   z-index:1 above it (the swipe streak stays on top at z-index:2). */
.bmf-app .sb-art{ position:absolute; inset:0; z-index:0; pointer-events:none; }
.bmf-app .sb-art img{ width:100%; height:100%; object-fit:cover; object-position:50% 35%; display:block; }
.bmf-app .sb-art::after{ content:""; position:absolute; inset:0; background:
  linear-gradient(90deg, var(--card-bg) 0%, color-mix(in srgb, var(--card-bg) 78%, transparent) 46%, color-mix(in srgb, var(--card-bg) 34%, transparent) 100%); }
.bmf-app .sb-ic,.bmf-app .sb-copy,.bmf-app .sb-go{ position:relative; z-index:1; }
/* Swipe reflection — a thin specular streak that sweeps left→right and rests off-frame; mix-blend screen
   so it only LIGHTENS the glass. Clipped by the .card.cut polygon + overflow:hidden, so it never spills. */
.bmf-app .shopbanner::after{ content:""; position:absolute; inset:0; z-index:2; pointer-events:none; mix-blend-mode:screen;
  background:linear-gradient(112deg, transparent 42%, var(--text-subtle) 50%, transparent 58%);
  transform:translateX(-130%); animation:bmf-swipe 5.5s ease-in-out 1.2s infinite; }
@keyframes bmf-swipe{ 0%{transform:translateX(-130%);} 22%{transform:translateX(130%);} 100%{transform:translateX(130%);} }
.bmf-app .shopbanner:hover{ transform:translateY(-2px); border-color:var(--warm-stroke); box-shadow:var(--shadow-card), inset 0 1px 0 var(--bevel-top), 0 0 30px var(--ember-30); }
.bmf-app .shopbanner:active{ transform:translateY(-1px); }
.bmf-app .sb-ic{ width:40px; height:40px; flex:0 0 auto; display:grid; place-items:center; border-radius:var(--r-sm);
  border:1px solid var(--warm-stroke); background:radial-gradient(circle at 40% 30%, var(--warm-38), var(--card-bg));
  box-shadow:inset 0 0 10px var(--ember-35); color:var(--ember-hi); }
.bmf-app .sb-ic svg{ width:19px; height:19px; }
.bmf-app .sb-copy{ flex:1; min-width:0; display:flex; flex-direction:column; gap:3px; }
.bmf-app .sb-title{ font-size:var(--fs-md); font-weight:var(--fw-black); line-height:1.08; color:var(--text); }
.bmf-app .sb-sub{ font-size:var(--fs-meta); line-height:1.36; color:var(--text-subtle); }
.bmf-app .sb-go{ flex:0 0 auto; display:grid; place-items:center; width:26px; height:26px; color:var(--ember-hi); transition:color .14s ease, transform .14s ease; }
.bmf-app .sb-go svg{ width:18px; height:18px; }
.bmf-app .shopbanner:hover .sb-go{ color:var(--text); transform:translateX(2px); }
/* Shortest viewports — drop the banner (and on short phones its sub line) so the single-column stack
   never scrolls. Scoped to the PHONE/TABLET layout (max-width:1039px) only: the desktop 2-column
   dashboard (≥1040px) has a dedicated left-column slot for the banner, so it must stay visible there
   even on short laptop windows (1366×768 etc.) — never hidden by a height gate. */
@media (max-width:1039px) and (max-height:760px){ .bmf-app.home .sb-sub{ display:none; } }
@media (max-width:1039px) and (max-height:670px){ .bmf-app.home .shopbanner{ display:none; } }

.bmf-app .stars{ display:inline-flex; gap:3px; } .bmf-app .stars svg{ width:15px; height:15px; }
.bmf-app .stars .on{ fill:var(--menu); stroke:none; filter:drop-shadow(0 0 5px var(--gold-70)); }
.bmf-app .stars .off{ fill:rgba(255,255,255,0.2); stroke:none; }

.bmf-app .bar{ height:6px; border-radius:var(--r-pill); background:var(--recess); overflow:hidden; border:1px solid var(--hair); box-shadow:inset 0 1px 3px rgba(0,0,0,0.6); position:relative; }
.bmf-app .bar > i{ display:block; height:100%; border-radius:var(--r-pill); background:linear-gradient(90deg,var(--fire),var(--ember-hi)); box-shadow:0 0 8px var(--glow-50); }
.bmf-app .barrow{ display:flex; justify-content:space-between; align-items:baseline; margin-bottom:5px; }
.bmf-app .barrow .l{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.18em; text-transform:uppercase; color:var(--dim); }
.bmf-app .barrow .r{ font-family:var(--mono); font-size:var(--fs-tag); color:var(--ember-hi); font-weight:var(--fw-bold); }
/* Home bars sweep to their fill on load — premium entrance that complements the staggered .rise. */
.bmf-app.home .bar > i{ animation:bmf-bar-grow .9s .3s cubic-bezier(.2,.8,.2,1) backwards; }
@keyframes bmf-bar-grow{ from{ width:0; } }
.bmf-app .spec{ display:grid; grid-template-columns:64px 1fr; align-items:center; gap:10px; margin:7px 0; }
.bmf-app .spec .name{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.12em; text-transform:uppercase; color:var(--dim); }
.bmf-app .spec .track{ height:7px; border-radius:var(--r-pill); background:var(--recess); border:1px solid var(--hair); overflow:hidden; }
.bmf-app .spec .track > i{ display:block; height:100%; background:linear-gradient(90deg,var(--fire),var(--ember-hi)); border-radius:var(--r-pill); }

/* The canonical .btn now lives globally in components/base.ts (injectKitStyles) — ONE button of record,
   shared by makeButton() and this hub's class="btn …" markup (injectHomeStyles pulls the kit in).
   Removed from here: the duplicate that had drifted (8px vs the kit's rugged 10px radius, and a
   round-pill .ember). No round pills now. */

.bmf-app .listrow{ display:flex; align-items:center; gap:12px; padding:11px 12px; border-radius:var(--r-md); background:var(--card-soft); border:1px solid var(--hair); }
.bmf-app .listrow + .listrow{ margin-top:7px; }
.bmf-app .listrow.mine{ background:var(--rowmine); border-color:var(--menu-soft); }
.bmf-app .listrow .pos{ font-family:var(--mono); font-size:var(--fs-md); font-weight:var(--fw-bold); color:var(--dim); width:34px; text-align:center; flex:0 0 auto; }
.bmf-app .listrow .pos.m1{ color:var(--gold); } .bmf-app .listrow .pos.m2{ color:var(--silver); } .bmf-app .listrow .pos.m3{ color:var(--bronze); }
.bmf-app .listrow .n{ font-size:var(--fs-lg); font-weight:var(--fw-semibold); white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bmf-app .listrow .val{ font-family:var(--mono); font-size:var(--fs-lg); font-weight:var(--fw-bold); color:var(--menu); }

.bmf-app .hscroll{ display:flex; gap:13px; overflow-x:auto; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch; scrollbar-width:none; margin:0 -16px; padding:2px 16px 4px; }
.bmf-app .hscroll::-webkit-scrollbar{ display:none; } .bmf-app .hscroll > *{ scroll-snap-align:center; flex:0 0 auto; }
.bmf-app .dots{ display:flex; justify-content:center; gap:6px; margin-top:12px; }
.bmf-app .dots i{ width:6px; height:6px; border-radius:50%; background:var(--track); transition:width .2s, background .2s; }
.bmf-app .dots i.on{ width:18px; border-radius:var(--r-pill); background:var(--menu); }

/* ===== hero carousel — Maps + Hangar share ONE shell (full-bleed, one card at a time) ===== */
.bmf-app .carousel{ position:relative; margin:8px -16px 0; }
.bmf-app .ctrack{ display:flex; gap:14px; overflow-x:auto; scroll-snap-type:x mandatory; -webkit-overflow-scrolling:touch; scrollbar-width:none; padding:14px 16px 6px; }
.bmf-app .ctrack::-webkit-scrollbar{ display:none; }
.bmf-app .cslide{ scroll-snap-align:center; flex:0 0 min(82%,360px); cursor:pointer; opacity:.42; transform:scale(.91);
  transition:opacity .34s ease, transform .34s cubic-bezier(.16,.84,.3,1); }
.bmf-app .cslide.active{ opacity:1; transform:scale(1); }
.bmf-app .cslide .artcard{ height:100%; }
.bmf-app .cslide .artcard .inner{ min-height:330px; }
.bmf-app .cslide .artcard.heli .inner{ min-height:368px; }
.bmf-app .cslide.locked .artcard{ filter:grayscale(.5) brightness(.72); }
.bmf-app .cslide:not(.active):hover{ opacity:.66; }

.bmf-app .cnav{ position:absolute; top:46%; transform:translateY(-50%); z-index:6; width:44px; height:44px; border-radius:50%; display:grid; place-items:center; cursor:pointer; color:var(--ember-hi); padding:0;
  background:rgba(10,13,16,0.74); border:1px solid var(--warm-stroke); backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px);
  box-shadow:0 6px 18px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.06); transition:transform .14s, background .14s, opacity .22s; }
.bmf-app .cnav svg{ width:20px; height:20px; }
.bmf-app .cnav.prev{ left:6px; } .bmf-app .cnav.next{ right:6px; }
.bmf-app .cnav:hover{ background:var(--ember-18); transform:translateY(-50%) scale(1.07); }
.bmf-app .cnav.hide{ opacity:0; pointer-events:none; }

/* Mobile (phone): the Campaign / Hangar hero carousel FILLS the space between the header and the
   rail, so the card always fits one viewport — it shrinks on short phones instead of overflowing or
   forcing a scroll. Tablet/desktop keep their taller fixed-height flanked hero (media blocks below). */
@media (max-width:739px){
  .bmf-app .pad:has(> .carousel){ display:flex; flex-direction:column; overflow:hidden; }
  .bmf-app .pad:has(> .carousel) > .carousel{ flex:1 1 auto; min-height:0; }
  .bmf-app .pad:has(> .carousel) .ctrack{ height:100%; }
  .bmf-app .pad:has(> .carousel) .cslide{ height:100%; }
  .bmf-app .pad:has(> .carousel) .cslide .artcard .inner{ min-height:0; height:100%; }
}
/* Poster rule — portrait ALWAYS (DESIGN.md). A tall portrait phone fills the card to the full height
   above and it reads portrait already. But a SHORT / landscape phone (≤739px wide and short) would
   flatten that height-filled hero into a landscape letterbox. There, centre the card in its slide and
   let its WIDTH derive from the available height at the locked --ar-poster aspect — it shrinks to
   stay taller-than-wide instead of going wide. (The card is now a flex item, so a definite height +
   auto width + aspect-ratio resolves the width; a plain block would just fill the slide.) */
@media (max-width:739px) and (max-height:500px){
  .bmf-app .pad:has(> .carousel) .cslide{ display:flex; justify-content:center; }
  .bmf-app .pad:has(> .carousel) .cslide .artcard{ flex:0 0 auto; width:auto; max-width:100%; aspect-ratio:var(--ar-poster); }
}

/* heli hero — procedural "hangar bay" art tinted by the airframe accent (--accent) */
.bmf-app .artcard.heli .heli-art{ position:absolute; inset:0; z-index:0; overflow:hidden;
  background:radial-gradient(95% 72% at 50% 30%, color-mix(in srgb, var(--accent,#c8362a) 50%, transparent), transparent 68%),
    radial-gradient(120% 90% at 50% 122%, var(--ember-32), transparent 58%),
    linear-gradient(160deg,#181c20 0%,#0b0e11 76%); }
.bmf-app .artcard.heli .heli-art .grid{ position:absolute; inset:0; opacity:.15;
  background-image:linear-gradient(rgba(255,255,255,0.6) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.6) 1px,transparent 1px); background-size:28px 28px;
  -webkit-mask:radial-gradient(circle at 50% 33%, #000 4%, transparent 68%); mask:radial-gradient(circle at 50% 33%, #000 4%, transparent 68%); }
.bmf-app .artcard.heli .heli-art .ring{ position:absolute; top:18px; left:50%; transform:translateX(-50%); width:150px; height:150px; border-radius:50%;
  border:1px dashed color-mix(in srgb, var(--accent,#c8362a) 62%, transparent); opacity:.45; animation:bmf-rotor 9s linear infinite; }
@keyframes bmf-rotor{ to{ transform:translateX(-50%) rotate(360deg); } }
.bmf-app .artcard.heli .heli-art .mark{ position:absolute; top:36px; left:0; right:0; display:grid; place-items:center; }
.bmf-app .artcard.heli .heli-art .mark svg{ width:112px; height:112px; color:#fff; opacity:.94; filter:drop-shadow(0 8px 26px rgba(0,0,0,0.6)); }
/* Brand flame livery mark — a small ember roundel on the airframe (fills via .flame → flameGrad). */
.bmf-app .artcard.heli .heli-art .livery{ position:absolute; right:18px; top:72px; width:23px; height:28px; z-index:2; opacity:.7; }
.bmf-app .artcard.heli .heli-art .livery svg{ width:100%; height:100%; }
/* When a heli has key-art (profile.imageUrl), frame the AIRFRAME — sits upper-mid, so pull focus
   above the map default (50% 34%) so the fuselage reads under the badge row and the title scrim. */
.bmf-app .artcard.heli .img{ object-position:50% 42%; }

.bmf-app .specgrid{ display:grid; grid-template-columns:1fr 1fr; gap:8px 16px; margin:11px 0 2px; }
.bmf-app .specgrid .spec{ grid-template-columns:50px 1fr; gap:8px; margin:0; }
.bmf-app .specgrid .spec .name{ color:rgba(255,255,255,0.62); }

/* Hangar points economy: the spendable-balance chip (right of the appbar title) + a foot that stacks
   the "Clear N missions" gate over the "Unlock · N pts" buy button. All colour from tokens. */
.bmf-app .pts-bal{ margin-left:auto; display:inline-flex; align-items:center; gap:6px; flex:0 0 auto;
  padding:5px 11px; border-radius:var(--r-sm); background:var(--card-glass); border:1px solid var(--hair);
  font-size:var(--fs-meta); font-weight:var(--fw-semibold); letter-spacing:.04em; color:var(--dim); white-space:nowrap; }
.bmf-app .pts-bal svg{ width:14px; height:14px; color:var(--ember-hi); flex:none; }
.bmf-app .pts-bal b{ color:var(--menu); font-weight:var(--fw-bold); }
/* Inline spendable-points chip — the bare ◇ spark wallet (no pill) shown in the dossier meta row, so the
   spendable balance reads alongside the Career total. Same colour language as .pts-bal. */
.bmf-app .pts-ic{ display:inline-flex; align-items:center; gap:5px; }
.bmf-app .pts-ic svg{ width:13px; height:13px; color:var(--ember-hi); flex:none; }
.bmf-app .pts-ic b{ color:var(--menu); font-weight:var(--fw-bold); }
.bmf-app .heli-foot{ display:flex; flex-direction:column; gap:8px; }

/* ===== Open Skies — aircraft picker as a 3-up grid of selectable card-buttons (warm "fight" register).
   Each card is a real <button>: a tinted procedural hangar tile + name + tagline, with a selected
   (ember) and a locked (dimmed + lock corner) state. All colour comes from the accent var + tokens. */
.bmf-app .heligrid{ display:grid; grid-template-columns:repeat(3,1fr); gap:9px; margin-top:11px; }
.bmf-app .helicard{ position:relative; display:flex; flex-direction:column; align-items:stretch; gap:8px; min-height:0;
  padding:9px 9px 11px; border-radius:var(--r-lg); clip-path:var(--cut-br); border:1px solid var(--stroke); background:var(--card-bg); color:var(--text);
  font:inherit; cursor:pointer; text-align:center; overflow:hidden; -webkit-tap-highlight-color:transparent;
  transition:border-color .16s ease, box-shadow .22s ease, transform .12s ease; }
.bmf-app .helicard:hover{ border-color:var(--warm-stroke); transform:translateY(-2px); }
.bmf-app .helicard.sel{ border-color:var(--menu-soft);
  background:radial-gradient(120% 92% at 50% 0%, var(--ember-12), transparent 62%), var(--card-bg);
  box-shadow:inset 0 0 0 1px var(--menu-soft), 0 0 22px var(--ember-22); }
.bmf-app .helicard.locked{ cursor:default; filter:grayscale(.55) brightness(.66); }
.bmf-app .helicard.locked:hover{ border-color:var(--stroke); transform:none; }
/* The art tile is the hero: it FILLS the card's available height (the grid flexes to the viewport, below),
   so the portrait key-art render reads at full size instead of a thin letterbox crop. */
.bmf-app .helicard .hc-art{ position:relative; width:100%; flex:1 1 auto; min-height:72px; border-radius:var(--r-md); overflow:hidden; display:grid; place-items:center;
  background:radial-gradient(92% 84% at 50% 28%, color-mix(in srgb, var(--accent) 50%, transparent), transparent 70%), var(--metal); }
/* Key-art render fills the tile; the subject (heli + slung bucket) sits mid-frame, so centre the crop
   slightly above middle to keep the airframe prominent when the tile shrinks to a band. */
.bmf-app .helicard .hc-art .img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:50% 44%; }
.bmf-app .helicard .hc-ring{ position:absolute; top:50%; left:50%; width:50%; aspect-ratio:1; max-width:120px; transform:translate(-50%,-50%); border-radius:50%;
  border:1px dashed color-mix(in srgb, var(--accent) 60%, transparent); opacity:.5; animation:bmf-rotor 9s linear infinite; }
.bmf-app .helicard .hc-mark{ position:relative; display:grid; place-items:center; color:var(--text); }
.bmf-app .helicard .hc-mark svg{ width:36%; height:auto; max-width:84px; aspect-ratio:1; }
.bmf-app .helicard .hc-name{ font-size:var(--fs-meta); font-weight:var(--fw-bold); line-height:1.16; color:var(--text);
  min-height:calc(1.16em * 2); display:flex; align-items:center; justify-content:center; }
.bmf-app .helicard .hc-sub{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.08em; text-transform:uppercase; color:var(--dim); }
.bmf-app .helicard.locked .hc-sub{ color:var(--faint); }
.bmf-app .helicard .hc-flag{ position:absolute; top:7px; right:7px; width:19px; height:19px; border-radius:50%; display:grid; place-items:center; color:var(--faint); }
.bmf-app .helicard .hc-flag svg{ width:12px; height:12px; }
.bmf-app .helicard.sel .hc-flag{ background:var(--menu); color:var(--cta-ink); box-shadow:0 0 10px var(--ember-35); }
/* A LOCKED airframe the pilot can AFFORD: not selectable, but it carries a real ember "Unlock" buy
   button so points are spent right here in the lobby (matches the Hangar). Kept INVITING — a warm
   stroke, an ember price, and ONLY the art tile dimmed (not the whole card, unlike .locked) so the
   Unlock button stays bright and clearly tappable. */
.bmf-app .helicard.buyable{ cursor:default; border-color:var(--warm-stroke); }
.bmf-app .helicard.buyable:hover{ transform:none; border-color:var(--warm-stroke); }
.bmf-app .helicard.buyable .hc-art{ filter:grayscale(.3) brightness(.82); }
.bmf-app .helicard.buyable .hc-sub{ color:var(--ember-hi); }
/* The inline Unlock button — tightened off the kit .btn.sm so "◇ Unlock" fits a narrow 3-up card. */
.bmf-app .helicard .hc-buy{ min-height:40px; padding:9px 8px; gap:6px; letter-spacing:.04em; }
.bmf-app .helicard .hc-buy svg{ width:13px; height:13px; }

/* Open Skies — single-viewport, NO PAGE SCROLL (CLAUDE.md hard rule). The body owns the title +
   subtitle hero, so the overlay appbar is hidden for this screen. The pad is a flex column locked to
   the viewport; the PITCH sits at top, the PICK fills the rest with the aircraft grid as its flexible
   hero, so the Join button always stays in view. On desktop (below) the two become a 2-column lobby. */
.bmf-app .pad:has(> .osky) .appbar{ display:none; }
.bmf-app .pad:has(> .osky){ display:flex; flex-direction:column; overflow:hidden; }
.bmf-app .osky{ flex:1 1 auto; min-height:0; display:flex; flex-direction:column; padding-top:8px; }
.bmf-app .osky-pitch{ flex:0 0 auto; }
.bmf-app .osky-pick{ flex:1 1 auto; min-height:0; display:flex; flex-direction:column; }
.bmf-app .osky-title{ margin-top:11px; }
.bmf-app .osky-sub{ margin-top:6px; font-size:var(--fs-title); font-weight:var(--fw-bold); color:var(--ember-hi); letter-spacing:.01em; }
.bmf-app .osky-desc{ margin-top:8px; font-size:var(--fs-body); line-height:1.5; color:var(--dim); max-width:42ch;
  display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
.bmf-app .osky-feats{ margin-top:11px; display:flex; flex-direction:column; gap:9px; }
.bmf-app .osky-feat{ display:flex; align-items:center; gap:10px; font-size:var(--fs-sm); font-weight:var(--fw-semibold); color:var(--text); }
.bmf-app .osky-feat svg{ width:17px; height:17px; flex:0 0 auto; color:var(--ember-hi); }
.bmf-app .osky-live-chip{ gap:6px; }
.bmf-app .osky-live-dot{ width:6px; height:6px; border-radius:50%; background:var(--ember); box-shadow:0 0 8px var(--ember), var(--ember-glow); flex:0 0 auto; animation:bmf-osky-pulse 1.8s ease-in-out infinite; }
@keyframes bmf-osky-pulse{ 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.4;transform:scale(.65)} }
@media(prefers-reduced-motion:reduce){ .bmf-app .osky-live-dot{animation:none!important} }
.bmf-app .osky-pick .sec{ margin:14px 2px 0; }
/* The aircraft grid is the HERO on phone: it flexes to fill all height between the "Your aircraft"
   header and the Join button, so the cards (and their portrait key-art) grow as large as the viewport
   allows. No-scroll is then guaranteed by construction — short phones shrink the cards, never overflow. */
.bmf-app .osky-pick .heligrid{ margin-top:11px; flex:1 1 auto; min-height:0; grid-template-rows:1fr; }
.bmf-app .osky-cta{ padding-top:14px; }
/* Short phones: shed the supporting copy so the cards + Join keep their room (no scroll). */
@media (max-height:760px){
  .bmf-app .osky-desc{ -webkit-line-clamp:1; }
  .bmf-app .osky-feats{ display:none; }
}
@media (max-height:650px){
  .bmf-app .osky-title{ font-size:var(--fs-display); margin-top:6px; }
  .bmf-app .osky-desc{ display:none; }
  .bmf-app .osky-pick .sec{ margin-top:10px; }
}
@media (max-height:520px){
  .bmf-app .osky-sub{ display:none; }
}

/* ===== mission card LIST (accordion) — copy on the left, art on the right, gradient fade left =====
   One vertical stack; the active mission expands (reveals its CTA), collapsed cards keep ALL their
   copy. The right-anchored poster reads through a left-to-right scrim so the left-hand text stays
   legible over any image. This is the one permitted bounded inner-scroll list (CLAUDE.md). */
.bmf-app .mlist{ display:flex; flex-direction:column; gap:11px; margin-top:12px; }
.bmf-app .mcard{ position:relative; display:block; width:100%; text-align:left; cursor:pointer; overflow:hidden;
  border-radius:var(--r-lg); border:1px solid var(--stroke-strong); background:var(--card-bg); color:inherit; font:inherit;
  box-shadow:var(--shadow-card); transition:border-color .18s, box-shadow .25s, transform .12s;
  clip-path:var(--cut-br); -webkit-tap-highlight-color:transparent; }
.bmf-app .mcard:hover{ border-color:var(--warm-stroke); transform:translateY(-2px); }
.bmf-app .mcard.active{ border-color:var(--menu-soft); box-shadow:var(--shadow-card), 0 0 26px var(--ember-14); transform:none; }
.bmf-app .mcard:focus-visible{ outline:none; border-color:var(--ember); box-shadow:0 0 0 3px var(--ember-22); }
/* right-anchored art + the left-fading scrim that buys the copy its contrast */
.bmf-app .mcard .mart{ position:absolute; inset:0; z-index:0; }
.bmf-app .mcard .mart .img{ position:absolute; inset:0; width:100%; height:100%; object-fit:cover; object-position:80% 36%; }
.bmf-app .mcard .mart .fallback{ position:absolute; inset:0; background:radial-gradient(120% 96% at 82% 28%, var(--ember-42), transparent 62%), linear-gradient(160deg,#2a2030,#160d12 72%); }
.bmf-app .mcard .mart .fallback b{ position:absolute; right:20px; top:50%; transform:translateY(-50%); font-family:var(--mono); font-weight:var(--fw-black); font-size:56px; color:rgba(255,255,255,0.08); }
.bmf-app .mcard .mfade{ position:absolute; inset:0; z-index:1; pointer-events:none;
  background:linear-gradient(90deg, var(--card-bg) 0%, var(--card-bg) 34%, rgba(10,14,18,0.80) 55%, rgba(10,14,18,0.20) 80%, transparent 100%),
    linear-gradient(0deg, rgba(5,8,11,0.55) 0%, transparent 42%); }
.bmf-app .mcard.locked .mart{ filter:grayscale(.6) brightness(.6); }
/* header spans the FULL card (above the 74% body) so the badge auto-layouts flush to the top-right
   corner — the chip flows left, the badge right via space-between, both over the art's top edge. */
.bmf-app .mcard .mhead{ position:relative; z-index:2; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:13px 15px 0; }
.bmf-app .mcard .mbody{ position:relative; z-index:2; padding:10px 15px 13px; max-width:74%; }
.bmf-app .mcard .mname{ font-size:var(--fs-lg); font-weight:var(--fw-black); line-height:1.1; color:#fff; }
.bmf-app .mcard .mtag{ font-size:var(--fs-meta); line-height:1.42; color:var(--text-subtle); margin-top:6px; max-width:32ch; }
.bmf-app .mcard .mmeta{ display:flex; align-items:center; gap:12px; margin-top:10px; }
/* run readout — token-only (was inline-styled in menus.ts): subtle body white + the gold best score */
.bmf-app .mcard .mscore{ font-size:var(--fs-meta); color:var(--text-subtle); }
.bmf-app .mcard .mscore b{ color:var(--menu); font-weight:var(--fw-bold); }
.bmf-app .mcard .mscore.tbd{ color:var(--faint); }
/* expand region — grid-rows trick animates the reveal without measuring height */
.bmf-app .mcard .mexpand{ display:grid; grid-template-rows:0fr; transition:grid-template-rows .28s cubic-bezier(.16,.84,.3,1); }
.bmf-app .mcard .mexpand > div{ overflow:hidden; min-height:0; }
.bmf-app .mcard.active .mexpand{ grid-template-rows:1fr; }
.bmf-app .mcard .mbrief{ font-size:var(--fs-meta); line-height:1.5; color:var(--text-subtle); margin-top:11px; max-width:34ch; }
.bmf-app .mcard .mexpand .btn{ margin-top:13px; max-width:300px; }

/* ===== bottom rail ===== */
.bmf-app .rail{ position:absolute; left:0; right:0; bottom:0; z-index:40; height:calc(var(--rail-h) + env(safe-area-inset-bottom)); padding-bottom:env(safe-area-inset-bottom);
  background:linear-gradient(180deg,#15191d 0%, #0c0f12 100%); border-top:1px solid var(--bevel-top); box-shadow:0 -8px 24px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.05); }
.bmf-app .rail .keys{ max-width:452px; margin:0 auto; height:var(--rail-h); display:flex; align-items:stretch; }
.bmf-app .key{ flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:5px; cursor:pointer; position:relative; border:0; background:transparent; color:var(--dim); font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.02em; text-transform:uppercase; font-weight:var(--fw-bold); }
.bmf-app .key + .key::before{ content:""; position:absolute; left:0; top:20%; bottom:20%; width:1px; background:rgba(0,0,0,0.5); }
.bmf-app .key svg{ width:20px; height:20px; transition:transform .12s, filter .12s; }
.bmf-app .key:hover{ color:rgba(255,255,255,0.7); }
.bmf-app .key.active{ color:var(--ember-hi); }
.bmf-app .key.active svg{ filter:drop-shadow(0 0 9px var(--glow-50)) drop-shadow(0 0 3px var(--ember-hi)); transform:translateY(-1px); }
.bmf-app .key .tick{ position:absolute; top:3px; width:18px; height:2px; border-radius:2px; background:var(--ember-hi); box-shadow:0 0 8px var(--glow-90); }

/* ===== bottom sheet / rows / toggle ===== */
.bmf-app .srow{ display:flex; align-items:center; gap:12px; padding:13px 2px; border-bottom:1px solid var(--hair); }
.bmf-app .srow:last-child{ border-bottom:0; }
.bmf-app .srow .ic{ width:30px; height:30px; flex:0 0 auto; border-radius:var(--r-sm); display:grid; place-items:center; background:var(--recess); border:1px solid var(--hair); color:var(--menu-soft); }
.bmf-app .srow .ic svg{ width:15px; height:15px; }
.bmf-app .srow .t{ font-size:var(--fs-md); font-weight:var(--fw-semibold); color:var(--text); }
.bmf-app .srow .s{ font-size:var(--fs-meta); color:var(--dim); margin-top:2px; }
.bmf-app .srow .s.ok{ color:var(--ok); }
.bmf-app .srow.danger .ic{ color:var(--warn); } .bmf-app .srow.danger .t{ color:var(--warn); }
.bmf-app .toggle{ width:48px; height:27px; flex:0 0 auto; border-radius:var(--r-pill); position:relative; cursor:pointer; background:var(--recess); border:1px solid var(--hair); box-shadow:inset 0 2px 4px rgba(0,0,0,0.5); transition:background .18s, border-color .18s; }
.bmf-app .toggle .knob{ position:absolute; top:2px; left:2px; width:21px; height:21px; border-radius:50%; background:linear-gradient(180deg,#d8dde2,#9aa1a8); box-shadow:0 2px 4px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.6); transition:transform .18s cubic-bezier(.3,1.3,.5,1), background .18s; }
.bmf-app .toggle.on{ background:linear-gradient(180deg, var(--fire-55), var(--ember-35)); border-color:var(--warm-stroke); box-shadow:inset 0 0 8px var(--ember-40); }
.bmf-app .toggle.on .knob{ transform:translateX(21px); background:linear-gradient(180deg,#fff,#ffd9a0); }

/* ===== themed modal (confirm / prompt) — replaces native window.prompt/confirm (menus.ts) ===== */
.bmf-app .modal{ position:absolute; inset:0; z-index:80; display:flex; align-items:center; justify-content:center; padding:22px;
  background:radial-gradient(120% 90% at 50% 38%, rgba(8,5,4,0.62), rgba(3,2,1,0.86)); backdrop-filter:var(--blur); -webkit-backdrop-filter:var(--blur);
  animation:bmf-rise .22s ease forwards; }
.bmf-app .modal-card{ width:100%; max-width:380px; background:var(--card-glass); border:1px solid var(--stroke); border-top-color:var(--bevel-top);
  border-radius:var(--r-xl); box-shadow:var(--shadow-card), inset 0 1px 0 rgba(255,255,255,0.05); padding:18px 18px 16px; }
.bmf-app .modal.danger .modal-card{ border-color:var(--warm-stroke); box-shadow:var(--shadow-card), 0 0 26px var(--warn-16); }
/* a phone has no room for the hint beside three levels: names only, so every effect fits without scrolling */
@media (max-width:480px){ .bmf-app .fxrow{ padding:5px 2px; } .bmf-app .fxrow .s,.bmf-app .fxrow .ic{ display:none; } }
@media (min-width:760px){ .bmf-app .modal-card:has(.fxgrid){ max-width:760px; } .bmf-app .fxgrid{ display:grid; grid-template-columns:1fr 1fr; column-gap:28px; } }
@media (max-height:480px){ .bmf-app .fxrow{ padding:3px 2px; } .bmf-app .fxrow .s,.bmf-app .fxrow .ic{ display:none; } .bmf-app .modal-card:has(.fxgrid){ padding-block:10px; } .bmf-app .modal-card:has(.fxgrid) .modal-head{ margin-bottom:4px; } .bmf-app .modal-card:has(.fxgrid) .modal-actions{ display:none; } .bmf-app .fxrow button{ padding-block:5px !important; } }
.bmf-app .modal-head{ display:flex; align-items:flex-start; gap:11px; margin-bottom:13px; }
.bmf-app .modal-head .mglyph{ width:34px; height:34px; flex:0 0 auto; display:grid; place-items:center; border-radius:var(--r-sm); border:1px solid var(--warm-stroke);
  background:radial-gradient(circle at 40% 30%, var(--warm-38), rgba(10,12,14,0.9)); color:var(--ember-hi); }
.bmf-app .modal.danger .modal-head .mglyph{ color:var(--warn); border-color:var(--warn-50); background:radial-gradient(circle at 40% 30%, var(--warn-22), rgba(10,12,14,0.9)); }
.bmf-app .modal-head .mglyph svg{ width:17px; height:17px; }
.bmf-app .modal-head .mtitle{ font-size:var(--fs-hero); font-weight:var(--fw-heavy); letter-spacing:.01em; color:#fff; }
.bmf-app .modal-head .msub{ font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.16em; text-transform:uppercase; color:var(--faint); margin-top:3px; }
.bmf-app .modal-head .mclose{ width:44px; height:44px; flex:0 0 auto; border-radius:var(--r-sm); border:1px solid var(--stroke); background:var(--card-soft); color:var(--dim); display:grid; place-items:center; cursor:pointer; transition:border-color .14s, color .14s; }
.bmf-app .modal-head .mclose:hover{ color:var(--text); border-color:var(--stroke-strong); } .bmf-app .modal-head .mclose svg{ width:16px; height:16px; }
.bmf-app .modal-body .mtext{ font-size:var(--fs-sm); line-height:1.55; color:var(--dim); margin:0; }
.bmf-app .modal-actions{ display:flex; gap:10px; margin-top:18px; } .bmf-app .modal-actions .btn{ flex:1; }

/* ===== text fields (new-pilot registration) — warm ember focus, the fight register ===== */
.bmf-app .field{ display:flex; align-items:center; gap:11px; background:var(--field); border:1px solid var(--stroke); border-radius:var(--r-lg);
  padding:0 15px; transition:border-color .18s ease, box-shadow .18s ease; }
.bmf-app .field:focus-within{ border-color:var(--ember); box-shadow:0 0 0 3px var(--ember-18), 0 2px 18px var(--ember-12); }
.bmf-app .field .pfx{ flex:0 0 auto; display:grid; place-items:center; color:var(--ember); }
.bmf-app .field .pfx svg{ width:18px; height:18px; }
/* brand pilot-helmet mark in the callsign field — fill via the shared helmet gradient (DEFS) */
.bmf-app .field .pfx.pilot svg{ width:21px; height:21px; }
.bmf-app .field .pfx.pilot svg path{ fill:url(#helmGrad); }
.bmf-app .field input{ flex:1; min-width:0; background:transparent; border:none; outline:none; color:#fff; font-family:var(--font);
  font-size:var(--fs-lg); font-weight:var(--fw-semibold); letter-spacing:.01em; padding:14px 0; }
.bmf-app .field input::placeholder{ color:var(--faint); font-weight:var(--fw-medium); letter-spacing:0; }
.bmf-app .field.sm input{ font-size:var(--fs-md); font-weight:var(--fw-medium); padding:12px 0; }
.bmf-app .field .max{ flex:0 0 auto; font-family:var(--mono); font-size:var(--fs-micro); letter-spacing:.1em; color:var(--faint); }
.bmf-app .fieldlabel{ font-family:var(--mono); font-size:var(--fs-label); letter-spacing:.22em; text-transform:uppercase; font-weight:var(--fw-bold); color:var(--ember); margin:0 0 8px; }
.bmf-app .fieldlabel .opt{ color:var(--faint); font-weight:var(--fw-medium); letter-spacing:.04em; text-transform:none; }
.bmf-app .fhint{ font-size:var(--fs-meta); color:var(--faint); line-height:1.5; margin-top:8px; }
.bmf-app .fmsg{ font-size:var(--fs-meta); font-weight:var(--fw-semibold); min-height:17px; margin-top:8px; color:var(--dim); }
.bmf-app .fmsg.bad{ color:var(--warn); } .bmf-app .fmsg.ok{ color:var(--ok); }
.bmf-app .legal{ text-align:center; font-size:var(--fs-meta); color:var(--faint); line-height:1.6; }
.bmf-app .legal a{ color:var(--dim); text-decoration:underline; cursor:pointer; } .bmf-app .legal a:hover{ color:var(--ember-hi); }

/* ===== new-pilot screen — single centred registration card (no rail; it's the gate) ===== */
.bmf-app.newpilot .pad{ display:flex; flex-direction:column;
  padding:calc(env(safe-area-inset-top) + 18px) 18px calc(env(safe-area-inset-bottom) + 18px); }
/* auto margins centre vertically when there's room but stay scroll-safe (no clipped top) on short phones */
.bmf-app.newpilot .reg{ width:100%; max-width:430px; margin:auto; }
.bmf-app.newpilot .crest{ display:flex; align-items:center; gap:11px; margin-bottom:18px; }
.bmf-app.newpilot .crest .wm{ font-family:var(--mono); font-size:var(--fs-tag); letter-spacing:.34em; text-transform:uppercase; color:var(--faint); font-weight:var(--fw-bold); }
.bmf-app.newpilot .crest .wm b{ color:var(--ember-hi); font-weight:var(--fw-heavy); }
.bmf-app.newpilot h1{ font-size:var(--fs-banner); font-weight:var(--fw-black); line-height:1.02; letter-spacing:-0.01em; color:#fff; margin:0; }
.bmf-app.newpilot .accent{ height:3px; width:46px; border-radius:var(--r-pill); margin:12px 0 12px;
  background:linear-gradient(90deg, var(--fire), var(--menu)); box-shadow:0 0 12px var(--ember-50); }
.bmf-app.newpilot .lede{ font-size:var(--fs-body); color:var(--dim); line-height:1.5; margin:0 0 24px; max-width:34ch; }
@media (min-width:740px){ .bmf-app.newpilot .reg{ max-width:460px; } }

/* ===== short viewports (iPhone SE 375×667, small Androids, landscape-ish) — keep the CTA above
   the fold WITHOUT page scroll: compress the vertical rhythm and shed non-essential prose so the
   warm "Enter the fight" CTA always fits. Single-viewport hard rule (CLAUDE.md). ===== */
@media (max-height:720px){
  .bmf-app.newpilot .pad{ padding-top:calc(env(safe-area-inset-top) + 12px); padding-bottom:calc(env(safe-area-inset-bottom) + 12px); }
  .bmf-app.newpilot .crest{ margin-bottom:12px; }
  .bmf-app.newpilot h1{ font-size:clamp(24px, 5.6vh, var(--fs-banner)); }
  .bmf-app.newpilot .accent{ margin:9px 0 9px; }
  .bmf-app.newpilot .lede{ margin-bottom:14px; }
  .bmf-app.newpilot .fieldlabel{ margin-bottom:6px; }
  .bmf-app.newpilot .field input{ padding:11px 0; }
  .bmf-app.newpilot .field.sm input{ padding:10px 0; }
  /* email block + CTA + load sit closer; the legal line tucks under the fold pressure */
  .bmf-app.newpilot [style*="margin-top:18px"]{ margin-top:12px !important; }
  .bmf-app.newpilot #np-cta{ margin-top:16px !important; }
  .bmf-app.newpilot #np-load{ margin-top:8px !important; }
  .bmf-app.newpilot .legal{ margin-top:14px !important; line-height:1.4; }
}
/* ===== very short (≤600px tall — small Androids, short landscape) — drop the optional prose so the
   form (callsign + email + CTA) is the whole card and the CTA is guaranteed in view. ===== */
@media (max-height:600px){
  .bmf-app.newpilot .lede{ display:none; }
  .bmf-app.newpilot .fhint{ display:none; }
  .bmf-app.newpilot .accent{ margin:7px 0 11px; }
  .bmf-app.newpilot h1{ font-size:clamp(22px, 6vh, 28px); }
  .bmf-app.newpilot #np-cta{ margin-top:14px !important; }
}

/* ===== HOME on shorter phones (≤820px tall, where a dynamic browser toolbar eats height) — gently
   compress the chrome (gaps, dossier padding, helmet) to shorten the scroll. Content is no longer
   shed: the hub scrolls now, so the daily brief + campaign progress stay reachable. ===== */
@media (max-height:820px){
  .bmf-app.home .pad{ gap:8px; padding-top:calc(env(safe-area-inset-top) + 9px); padding-bottom:calc(var(--rail-h) + env(safe-area-inset-bottom) + 9px); }
  .bmf-app.home header.card{ padding-top:10px; padding-bottom:10px; }
  .bmf-app.home header.card .helmet{ width:42px; height:42px; }
  .bmf-app.home header.card .helmet .clip{ width:28px; height:28px; }
  .bmf-app.home header.card .helmet .clip svg{ width:28px; height:28px; }
  .bmf-app.home .sec{ margin:0 2px 6px; }
}
@media (max-height:600px){
  .bmf-app.home header.card .helmet{ width:38px; height:38px; }
  .bmf-app.home header.card .helmet .clip{ width:24px; height:24px; }
  .bmf-app.home header.card .helmet .clip svg{ width:24px; height:24px; }
  .bmf-app.home .datastrip{ padding:6px 11px; }
}

@media (prefers-reduced-motion: reduce){
  .bmf-app .rise{ opacity:1 !important; transform:none !important; animation:none !important; }
  .bmf-app .helmet .sheen,.bmf-app .mote,.bmf-app .glyph.flicker svg path,.bmf-app .crt-streak,.bmf-app .artcard.heli .heli-art .ring,.bmf-app .cslide.active .artcard.map .img,.bmf-app.home .bar > i,.bmf-app .shopbanner::after,.bmf-app .grank.loading .sk{ animation:none !important; }
  .bmf-app .cslide{ opacity:1 !important; transform:none !important; }
  .bmf-app.home .artcard[data-act]:hover .img{ transform:none !important; } /* no cinematic zoom under reduced-motion */
  .bmf-app .embers{ display:none; }
}

/* ===== tablet / wide: roomier single column ===== */
@media (min-width:740px){
  .bmf-app.home .pad{ max-width:620px; }
  .bmf-app.home .artcard .inner{ min-height:300px; }
  /* Menu overlays (Campaign · Hangar · Co-op · Settings) get the same roomier centred column. */
  .bmf-app:not(.home):not(.newpilot) .pad{ max-width:600px; }
  /* The hero carousel grows into a bigger card with more peek + larger chevrons. */
  .bmf-app .cslide{ flex:0 0 min(72%,440px); }
  .bmf-app .cslide .artcard .inner{ min-height:360px; }
  .bmf-app .cslide .artcard.heli .inner{ min-height:396px; }
  .bmf-app .cnav{ width:46px; height:46px; } .bmf-app .cnav svg{ width:22px; height:22px; }
}

/* ===== desktop: centred single-column home · flanked-hero carousels · floating dock rail ===== */
@media (min-width:1040px){
  /* Single centred column — the Profile dossier + the PROVINCE Mission card + the gear promo. (Was a
     2-column dashboard whose left column held the retired Daily Burn; with that gone the home is a
     clean Profile + Mission-card stack.) overflow-y:auto + padding clear the floating dock rail. */
  .bmf-app.home .pad{ max-width:680px; display:flex; flex-direction:column; gap:13px; overflow-y:auto;
    padding-top:calc(env(safe-area-inset-top) + 30px); padding-bottom:120px; }
  .bmf-app.home .artcard .inner{ min-height:320px; }
  .bmf-app.home .shop-sec{ display:flex; }
  /* Menu overlays (Settings · Open Skies): a wide centred column. */
  .bmf-app:not(.home):not(.newpilot) .pad{ max-width:760px;
    padding-top:calc(env(safe-area-inset-top) + 30px); padding-bottom:120px; }
  /* The live-fire MAP is the exception — a map wants the whole desktop, not a 760px phone column. Full
     bleed (no max-width, no top padding: the firebar IS the top chrome), so it fills the screen. */
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .firewrap){ max-width:none; padding-top:0; padding-bottom:calc(var(--rail-h) + env(safe-area-inset-bottom)); }
  /* Front-door map on desktop: the tab bar is hidden (≥760 the merged top bar's nav takes over), so the
     map runs full-bleed to the bottom — no reserved strip. */
  .bmf-app.front-nav:not(.home):not(.newpilot) .pad:has(> .firewrap){ padding-bottom:0; }
  /* Carousels (Campaign region picker · Hangar) become a GRID on desktop — every card visible at
     once, no chevrons, no per-view paging. Maps (4) and aircraft (3) each fit one balanced row that
     fills the wider column, so a desktop stops reading like a stretched phone. The carousel JS still
     runs (it just centres/marks-active a non-scrolling track) — the grid overrides all cards to full
     opacity/scale, so .active is a no-op here. */
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .carousel){ max-width:1180px; display:flex; flex-direction:column; }
  /* Centre the single row of cards in the space below the title (margin:auto, not justify-content,
     so a short window can still scroll to reach the top card instead of clipping it). */
  .bmf-app .pad:has(> .carousel) > .carousel{ margin:auto 0; width:100%; }
  .bmf-app .ctrack{ display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr));
    gap:22px; overflow:visible; scroll-snap-type:none; padding:4px 2px 2px; }
  .bmf-app .cslide{ flex:initial; width:auto; opacity:1; transform:none; cursor:default; }
  .bmf-app .cslide.active{ transform:none; }
  .bmf-app .cslide .artcard{ height:100%; }
  .bmf-app .cslide .artcard .inner{ min-height:400px; }
  .bmf-app .cslide .artcard.heli .inner{ min-height:420px; }
  .bmf-app .cnav, .bmf-app .dots{ display:none; }
  .bmf-app .artcard.heli .heli-art .mark svg{ width:118px; height:118px; }
  .bmf-app .artcard.heli .heli-art .ring{ width:150px; height:150px; top:18px; }
  /* Mission drill-down: a 2-up grid with every CTA revealed inline (the phone accordion's
     one-open-at-a-time focus isn't needed when there's room to show them all at once). */
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .mlist){ max-width:1080px; }
  .bmf-app .mlist{ display:grid; grid-template-columns:repeat(2, minmax(0,1fr)); gap:16px; align-content:start; margin-top:16px; }
  .bmf-app .mcard .mexpand{ grid-template-rows:1fr; }
  .bmf-app .mcard .mbody{ max-width:80%; }
  /* Open Skies — a 2-column desktop LOBBY: the pitch (title · subtitle · what-it-is · teaser) on the
     left, the aircraft picker + Join on the right. Two wrapper columns (not a flat grid) so neither
     side's row heights couple to the other; centred + filling the width instead of a phone column. */
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .osky){ max-width:1000px; overflow-y:auto; }
  .bmf-app .osky{ flex:initial; margin:auto 0; display:grid; grid-template-columns:1fr 1.04fr; column-gap:48px; align-items:center; }
  .bmf-app .osky-pitch{ align-self:center; }
  .bmf-app .osky-title{ font-size:var(--fs-mega); }
  .bmf-app .osky-sub{ margin-top:9px; font-size:var(--fs-hero); -webkit-line-clamp:unset; }
  .bmf-app .osky-desc{ margin-top:13px; max-width:40ch; -webkit-line-clamp:unset; }
  .bmf-app .osky-feats{ margin-top:20px; gap:12px; }
  .bmf-app .osky-feat{ font-size:var(--fs-md); }
  .bmf-app .osky-pick{ flex:initial; display:block; min-height:0; }
  .bmf-app .osky-pick .sec{ margin-top:0; }
  .bmf-app .osky-pick .heligrid{ flex:initial; margin-top:14px; gap:14px; grid-template-rows:auto; }
  .bmf-app .osky .hc-art{ flex:0 0 auto; aspect-ratio:3/4; min-height:0; }
  .bmf-app .osky-cta{ padding-top:18px; }
  .bmf-app .osky-cta .btn{ margin-top:0; max-width:340px; }
  /* Floating dock rail — shared by the hub AND every menu overlay so it reads the same everywhere. */
  .bmf-app .rail{ left:50%; right:auto; transform:translateX(-50%); bottom:18px; width:auto; min-width:540px; height:auto; padding-bottom:0;
    border:1px solid var(--bevel-top); border-radius:var(--r-xl); box-shadow:0 14px 44px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.06); }
  .bmf-app .rail .keys{ max-width:none; height:66px; }
}
/* ===== large desktop: cap the centred grids so the cards never sprawl on huge monitors ===== */
@media (min-width:1320px){
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .carousel){ max-width:1220px; }
  .bmf-app:not(.home):not(.newpilot) .pad:has(> .mlist){ max-width:1120px; }
}
`;let Ht=!1;function Vo(){if(Ye(),Ht||document.getElementById("bmf-home-css")){Ht=!0;return}const e=document.createElement("style");e.id="bmf-home-css",e.textContent=Yo+Ko,document.head.appendChild(e),Ht=!0}function ur(e,t=12){if(!(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches))for(let a=0;a<t;a++){const r=document.createElement("span");r.className="mote",r.style.left=a*83%97+"%";const o=6+a%5;r.style.animationDuration=o+"s",r.style.animationDelay=-(a*.7)+"s",r.style.transform=`scale(${(.6+a%4*.3).toFixed(2)})`,r.style.setProperty("--drift",(a%2?1:-1)*(8+a%3*9)+"px"),e.appendChild(r)}}const Jo='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="flameGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc24a"/><stop offset="1" stop-color="#ff6a2c"/></linearGradient><linearGradient id="helmGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffd98a"/><stop offset="1" stop-color="#ff8a4a"/></linearGradient></defs></svg>',ac='<svg class="flame" viewBox="0 0 149.7 184.72"><polygon points="149.7 134.09 74.92 184.72 0 134.31 .57 108.82 74.83 158.71 148.67 108.67 149.7 134.09"/><path d="M73.06,58.25c-18.59,21.04-34.35,33.63-22.6,64.65-21.97-11.26-29.05-37.71-17.05-59.08C46.45,40.59,68.12,28.39,69.08,0c16.8,18.38,20.62,39.42,3.98,58.25Z"/><path d="M78.83,107.06c-5.97,5.58-8.3,13.06-8.78,21.51-10.73-8.26-13.63-23.66-5.17-35.08,13.99-18.88,30.5-27.51,32.95-51.73,22.16,26.58,26.3,62.23-2.1,82.13,1.38-11.22,2.02-20.02-3.9-28.97l-12.99,12.14Z"/></svg>',rc='<svg viewBox="0 0 358.46 358.48"><path d="M141.4,339.24l-.64,12.79-34.37-.23c-21.47-.14-38.75-16.55-43.86-36.87l-5.44-21.64,13.48,1.23,3.65,14.66c3.94,15.83,15.85,29.69,33.05,29.81l34.13.25Z"/><path d="M26.44,255.79c-7.22.5-13.98-4.37-15.4-11.49L.27,190.23c-1.69-8.48,4.81-16.16,12.76-17.11,1.22,28.16,5.52,54.92,13.42,82.68Z"/><path d="M347.52,243.93c-1.51,7.61-8.12,12.15-15.54,12.04,7.74-27.11,12.19-54.35,13.44-82.84,7.96.94,14.45,8.63,12.77,17.11l-10.67,53.69Z"/><path d="M196.83,358.23l-35.73.25c-1.89.01-5.39-1.13-6.17-2.55-3.1-5.61-1.42-16.47,3.49-16.5l36.84-.22c5.16-.03,9.05,4.09,9.52,8.77.39,3.84-2.42,10.21-7.95,10.25Z"/><path d="M281.15,128.09l-204.85.05c-13.4,0-24.81,10.83-24.83,24.05l-.07,44.03c-.02,12.26,4.98,23.32,11.37,33.39,3.01,17.59,6.97,34.21,11.58,51.38-12.88,2.58-27.2-3.41-31.59-16.32-12.48-36.65-18.27-74.87-16.82-113.61C29.1,66.68,93.24,0,179.24,0c54.49,0,104.24,27.41,131.46,74.92,13.32,23.24,20.85,48.94,21.83,76.27,1.39,38.93-4.36,77.43-17.15,114.14-4.4,12.64-18.85,18.08-31.11,15.67,4.48-17.29,8.37-33.85,11.44-51.4,6.36-10.09,11.38-21.11,11.36-33.4l-.07-43.92c-.02-14.16-11.98-24.19-25.85-24.19Z"/><path d="M200.65,217.41c-4.65-8.21-12.63-12.29-20.97-12.41-8.19-.11-16.9,3.65-21.21,11.47-11.05,20.02-33.56,30.86-56.05,25.4-20.82-5.05-38.16-23.92-38.17-46.63l-.02-43.23c0-4.48,4.87-10.89,10.16-10.89h209.71c5.32,0,10.18,6.41,10.18,10.89l-.03,43.22c-.01,22.44-16.93,41.16-37.39,46.44-22.05,5.68-44.85-4.26-56.19-24.26ZM88.27,176.82l13.27-13.53c1.73-1.76.46-6.47-1.13-7.86-1.43-1.26-6.36-2.34-7.77-.94l-14.16,14c-2.46,2.43-1.66,7.1.69,9.11s6.37,1.99,9.09-.79ZM95.13,208.43l44.11-44.16c2.45-2.45,1.48-7.11-.58-9.09-1.62-1.56-6.5-2.03-8.51-.03l-44.94,44.94c-2.78,2.78-2.09,7.26.2,9.33,2.83,2.55,6.55,2.17,9.71-1Z"/></svg>',Ha={home:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',users:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',map:'<polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21 3 6"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/>',layers:'<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',heli:'<line x1="3" y1="7" x2="14" y2="7"/><line x1="8.5" y1="7" x2="8.5" y2="4.5"/><path d="M4 13.5c0-2 1.6-3.5 3.5-3.5H11l5 2.5"/><path d="M4 13.5h8a2.5 2.5 0 0 0 2.5-2.5"/><line x1="16" y1="12.5" x2="21" y2="11"/><line x1="20" y1="9" x2="20" y2="14"/><path d="M7 16l-1.5 3"/>',trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',shop:'<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',garage:'<path d="M22 9v11a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1v-5a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 .6-.92l8-3.56a1 1 0 0 1 .8 0l8 3.56A1 1 0 0 1 22 9Z"/><path d="M7 17h10"/><path d="M7 20h10"/>',wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',settings:'<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',user:'<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',star:'<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',play:'<polygon points="6 3 20 12 6 21 6 3"/>',pause:'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',back:'<path d="M15 18l-6-6 6-6"/>',"chevron-right":'<path d="m9 18 6-6-6-6"/>',"chevron-down":'<path d="m6 9 6 6 6-6"/>',menu:'<path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/>',close:'<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',plus:'<path d="M5 12h14"/><path d="M12 5v14"/>',minus:'<path d="M5 12h14"/>',expand:'<path d="M8 3H5a2 2 0 0 0-2 2v3"/><path d="M21 8V5a2 2 0 0 0-2-2h-3"/><path d="M3 16v3a2 2 0 0 0 2 2h3"/><path d="M16 21h3a2 2 0 0 0 2-2v-3"/>',check:'<path d="M20 6 9 17l-5-5"/>',lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',fire:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5Z"/>',wind:'<path d="M12.8 19.6A2 2 0 1 0 14 16H2"/><path d="M17.5 8a2.5 2.5 0 1 1 2 4H2"/><path d="M9.8 4.4A2 2 0 1 1 11 8H2"/>',droplet:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',tree:'<path d="m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7H17z"/><path d="M12 22v-3"/>',mountain:'<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',house:'<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',clock:'<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 16 14"/>',target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',shield:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',volume:'<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>',music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',refresh:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M3 21v-5h5"/>',accessibility:'<circle cx="16" cy="4" r="1"/><path d="m18 19 1-7-6 1"/><path d="m5 8 3-3 5.5 3-2.36 3.5"/><path d="M4.24 14.5a5 5 0 0 0 6.88 6"/><path d="M13.76 17.5a5 5 0 0 0-6.88-6"/>',cloud:'<path d="M19 15a4 4 0 0 0-1-7.9A6 6 0 0 0 6 8a5 5 0 0 0 .5 10H19z"/>',pin:'<path d="M12 22s7-7.6 7-13a7 7 0 1 0-14 0c0 5.4 7 13 7 13z"/><circle cx="12" cy="9" r="2.5"/>',trash:'<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M7 7l1 14h8l1-14"/><path d="M10 11v6M14 11v6"/>',edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',spark:'<path d="M12 3l1.7 5.8L19 10l-5.3 1.2L12 17l-1.7-5.8L5 10l5.3-1.2z"/>',bell:'<path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/>',alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/>',moon:'<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',satellite:'<path d="M13 7 9 3 5 7l4 4"/><path d="m17 11 4 4-4 4-4-4"/><path d="m8 12 4 4 6-6-4-4Z"/><path d="m16 8 3-3"/><path d="M9 21a6 6 0 0 0-6-6"/>'};function w(e,t=""){return`<svg viewBox="0 0 24 24" class="${t}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Ha[e]??Ha["chevron-right"]}</svg>`}function gr(e){return Math.floor(e.getTime()/864e5)}function Xo(e){return{y:e.getUTCFullYear(),m:e.getUTCMonth()+1,d:e.getUTCDate()}}function Zo(e){let t=(gr(e)^2654435769)>>>0;return t=Math.imul(t^t>>>16,73244475)>>>0,t=Math.imul(t^t>>>16,73244475)>>>0,(t^t>>>16)>>>0}function Qo(e){return e.startsWith("daily-")}function en(e){const{y:t,m:a,d:r}=Xo(e);return`${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][a-1]} ${r}, ${t}`}const ea="bmf.campaign.v1";function ie(){try{const e=localStorage.getItem(ea);if(e){const t=JSON.parse(e);return{completed:t.completed??[],best:t.best??{},completions:t.completions??{},purchasedHelis:Array.isArray(t.purchasedHelis)?t.purchasedHelis.filter(a=>typeof a=="string"):[]}}}catch{}return{completed:[],best:{},completions:{},purchasedHelis:[]}}function Ne(e){try{localStorage.setItem(ea,JSON.stringify(e))}catch{}}function vr(){return ie()}function oc(e,t,a){const r=ie();!Qo(e)&&!r.completed.includes(e)&&r.completed.push(e);const o=!(e in r.best)||t>r.best[e];o&&(r.best[e]=t),a&&(o||!(e in r.completions))&&(r.completions[e]=a),Ne(r)}function ta(){return ie().purchasedHelis}function tn(e){const t=ie();t.purchasedHelis.includes(e)||(t.purchasedHelis.push(e),Ne(t))}function nc(e,t){if(!(t>0))return;const a=ie();(!(e in a.best)||t>a.best[e])&&(a.best[e]=t,Ne(a))}function an(){try{localStorage.removeItem(ea)}catch{}}function ic(){Ne({completed:[],best:{},completions:{},purchasedHelis:[]})}const Fa={"hold-the-line":"boots-on-the-ground","three-towns":"light-the-line"};function xr(e){const t=Object.keys(Fa).filter(o=>e.completed.includes(o)&&!e.completed.includes(Fa[o]));if(!t.length)return e;const a=o=>t.includes(o)?`first-campaign:${o}`:o,r=o=>Object.fromEntries(Object.entries(o).map(([n,i])=>[a(n),i]));return{...e,completed:e.completed.map(a),best:r(e.best),completions:r(e.completions)}}function sc(){Ne(xr(ie()))}function rn(){return ie()}function on(e){const t=ie(),a=xr({completed:Array.isArray(e.completed)?e.completed.filter(d=>typeof d=="string"):[],best:e.best&&typeof e.best=="object"?e.best:{},completions:e.completions&&typeof e.completions=="object"?e.completions:{},purchasedHelis:[]}),{completed:r,best:o,completions:n}=a,i=Array.isArray(e.purchasedHelis)?e.purchasedHelis:[],s={completed:Array.from(new Set([...t.completed,...r])),best:{...t.best},completions:{...t.completions},purchasedHelis:Array.from(new Set([...t.purchasedHelis,...i.filter(d=>typeof d=="string")]))};for(const[d,p]of Object.entries(o))typeof p!="number"||!isFinite(p)||(!(d in s.best)||p>s.best[d])&&(s.best[d]=p,n[d]&&(s.completions[d]=n[d]));for(const[d,p]of Object.entries(n))p&&!(d in s.completions)&&(s.completions[d]=p);Ne(s)}function lc(e){return ie().best[e]??null}const pt=[{key:"recruit",name:"Recruit",color:"#9aa7b0",min:0},{key:"hotshot",name:"Hotshot",color:"#ff7a45",min:12e3},{key:"veteran",name:"Veteran",color:"#ffa033",min:3e4},{key:"captain",name:"Captain",color:"#ffc24a",min:6e4},{key:"chief",name:"Chief",color:"#fff0c0",min:1e5}];function Ut(){return Object.values(vr().best).reduce((e,t)=>e+t,0)}function je(e){let t=pt[0];for(const a of pt)e>=a.min&&(t=a);return t}function nn(e){const t=je(e),a=pt[pt.indexOf(t)+1]??null;if(!a)return{next:null,frac:1,remaining:0};const r=a.min-t.min,o=e-t.min;return{next:a,frac:Math.max(0,Math.min(1,r>0?o/r:1)),remaining:Math.max(0,a.min-e)}}const aa="bmf.config.overrides.v1";function gt(){return typeof window<"u"&&typeof localStorage<"u"}let xe=null;function Ke(){if(xe)return xe;if(!gt())return xe={};try{const e=localStorage.getItem(aa);xe=e?JSON.parse(e):{}}catch{xe={}}return xe}function wr(e){if(gt())try{localStorage.setItem(aa,JSON.stringify(e))}catch{}}function dc(e,t,a){const r=Ke();let o=r[e]??(r[e]={});for(let n=0;n<t.length-1;n++)o=o[t[n]]??(o[t[n]]={});o[t[t.length-1]]=a,wr(r)}function yr(e,t){if(t.length===0)return;const[a,...r]=t;if(r.length===0){delete e[a];return}const o=e[a];o&&typeof o=="object"&&(yr(o,r),Object.keys(o).length===0&&delete e[a])}function cc(e,t){const a=Ke();yr(a,[e,...t]),wr(a)}function sn(){if(xe={},gt())try{localStorage.removeItem(aa)}catch{}}function pc(){return JSON.stringify(Ke(),null,2)}function kr(e){if(!e||typeof e!="object")return 0;let t=0;for(const a of Object.values(e))t+=a&&typeof a=="object"?kr(a):1;return t}function Ia(){return kr(Ke())}function Sr(e,t){for(const a of Object.keys(t)){const r=t[a],o=e[a];r&&typeof r=="object"&&o&&typeof o=="object"?Sr(o,r):e[a]=r}}function ln(){try{const e=new URLSearchParams(window.location.search);return e.has("qa")||e.has("tune")}catch{return!1}}function dn(e){if(!gt())return;if(!ln()){Ia()>0&&sn();return}const t=Ke(),a=Object.keys(t);if(a.length!==0){for(const r of a){const o=e[r],n=t[r];o&&typeof o=="object"&&n&&typeof n=="object"&&Sr(o,n)}try{console.info(`[bmf] applied ${Ia()} config override(s) from the tuning panel — press \` to open it`)}catch{}}}const cn={size:2100,seed:1337,baseGridCell:5,lakeBedDepth:5,lakeShoreDrop:.9,lakeBankHeight:1.6,lakeBankWidth:10,lakeBlendWidth:22},pn={fill:.93,unitsPerKm:1.63,realUnitsPerKm:826.875,worldSizeMin:1e3,worldSizeMax:3e3,boundsFill:.98,outlineBlendBand:90,offProvinceLevel:-12,lakeMinR:30,lakeMaxR:105,lakeAreaMin:30,lakeAreaMax:7850,lakeAreaDefault:28,metresPerUnit:11},Cr={baseAmplitude:8,baseFrequency:.0045,octaves:5,lacunarity:2,gain:.5,warpStrength:58,warpFrequency:.006,ridgeAmplitude:3.4,ridgeFrequency:.011,ridgeOctaves:3,ridgeThreshold:.62,lowlandFlatten:.62},fn={low:{cell:7,dropsPerCell:.9,steps:28,slumpPasses:3,segmentsMul:1},high:{cell:4,dropsPerCell:.8,steps:48,slumpPasses:6,segmentsMul:1.6},maxCut:7,maxRaise:.35,crest:[-.5,2.5],crestRadius:24,maxWear:3,wearRadius:11,slopeLo:.1,slopeHi:.9,waterFade:[2,16],roadFade:[2,14],roughness:.35,roughFrequency:.022,rainShare:.4,gullies:[[30,.46],[14,.33],[7,.21]],talus:.85,gullyFlow:[3,14],rain:{inertia:.08,capacity:2.2,minFall:.01,erode:.12,deposit:.25,gravity:3,evaporate:.025},screeColor:9407104,screeStrength:.45,gullyDarken:.4},hn={elongMin:1.25,elongMax:1.95,harmonics:2,harmonicAmp:.12,meshRings:14,outlineSmoothPasses:4},mn={width:3.4,tinyWidth:2,depth:2.6,shoreDrop:.8,bankHeight:.7,bankWidth:3.5,blendWidth:9,meander:3,meanderAmp:20,resample:6,tinyLength:55,tinyRise:2.5,tinyTries:6,connectChance:.5,maxConnectDist:360,tributaryChance:.3,mouthBlend:9},bn={moistureFrequency:.004,moistureOctaves:3,forestMoistLow:.42,forestMoistHigh:.62,rockSlope:.5,rockHeight:6,shoreWidth:6,swampMoist:.74,swampMaxHeight:1.5,swampMaxSlope:.18,colorShore:11968618,colorMeadow:8103994,colorForest:3108396,colorRock:7435386,colorSwamp:5464879,densForest:1,densMeadow:.45,densShore:.06,densRock:.03,densSwamp:.14,tintForest:3104052,tintMeadow:5209664,tintSwamp:3820080},un={leafy:.4,baseCandidates:2800,densityMul:2,canopyTiers:5,radialSegments:7,nearRadius:420,bottomRadius:1.75,topRadius:.42,aoGradient:.5,topLift:1.15,gradientJitter:.08,floorCanopy:.5,floorCanopyDarken:.78},gn={enginePower:30,linearDrag:.12,maxSpeed:50,windSpeed:8,windHoldSpeed:14,controlResponse:7,pullResponse:3,leanForward:.4,leanBack:[.36,.54],leanSide:.33,discResponse:8,pushEase:14,pushOver:8,flarePower:.5,pullEase:5,holdGain:.03,reversePower:.3,bankPull:35,maxBank:1,carveRate:.8,carveSpeed:[6,20],carvePower:.65,pedalFade:.65,pedalBank:.16,hoverBank:.07,sideDrag:[.35,.55],turnBleed:3,yawRate:.8,yawHover:1.25,yawCruise:.85,tailResponse:7,tailDamping:1,weathervane:.5,bodyResponse:6.5,bodyDamping:1,cruiseLevel:.4,diveCommand:.62,flareCommand:.16,maxBankHard:1.2,maxPitchHard:.95,diveTrade:.5,climbTrade:.14,diveSink:18,flareLift:.28,zoomLift:.5,bankSink:4,climbSpeed:18,hoverClimb:.8,cleanAir:[6,18],descendSpeed:20,collectiveResponse:.07,cushionSpeed:[10,24],settleRate:4,settleRise:1.5,roughLean:.02,roughYaw:.03,roughPush:1,roughLift:.8,roughWind:.5,roughFire:.8,fireLift:2.5,fireAirReach:[90,110],barePower:1.15,bareNimble:1.05,bareClimb:1.1,slingTug:.6,dropLift:5,rotorSpin:26,tailRotorSpin:42,startAltitude:60,minClearance:0,skidSpeed:12,skidCrash:28,skidDrag:3,slopeRide:8,slopeKeep:.45,slopeBounce:7,slopeHold:.7,maxClearance:444,startClearance:111,groundClearance:.5,scoopClearance:2,landClearance:.35,padBlendRadius:26,payloadAccelPenalty:.35,payloadSpeedPenalty:.18,payloadClimbPenalty:.4,payloadAttitudePenalty:.25,payloadCushionPenalty:.3,payloadSink:1.5,payloadResponsePenalty:.5},fc={real:{holdLean:.09,coordinate:.9,driftHold:.25,sideDrag:1,rough:1,wind:1,spill:1},easy:{holdLean:.3,coordinate:1,driftHold:1.4,sideDrag:2,rough:.25,wind:.6,spill:0}},vn={holdSeconds:7,spinDownSeconds:3},xn={reach:28,groundReach:16,groundLift:6,rippleInterval:.13,rippleStrength:.6,foliageRadius:24,foliageBend:1.8,fanRadius:20,fanStrength:1},wn={topSpeedKt:133,ceilingFt:2e3,maxVsiFpm:1600,lowAltFt:250},yn={ropeLength:7,bellyOffset:1.8,ropeSegments:10,ropeSagEmpty:1.3,ropeSagFull:.25,stiffness:8,damping:3,massEmpty:1,massFull:1.6,swayFromVel:.09,fullSag:1.5,verticalFollowEmpty:.32,verticalFollowFull:.55,swingTilt:.7,maxStep:1/30,capacity:100,refillRate:45,type:"bambi",dumpRate:200,dropRate:120,dropRadius:30,dipThreshold:1.2,dipReach:4,scoopTip:.5,scoopDip:.6,tipEase:.2,maxSwing:6.5,bottomOffset:.72,parkAhead:6.5,parkAgl:1.6,groundDrag:7,grabDepth:4,spillDragMin:4,spillPerDrag:.5},kn={bandHi:90,ceilAGL:200,tightRadiusMul:.9,wideRadiusMul:1.7,minDensityMul:.2,areaFalloff:1,edgeFloor:.45,coverWetFloor:.6,hotResist:.2,hotResistFloor:.3,extinguishLock:.3,fallG:42,v0Down:16,windDriftGain:4,windDriftMax:22,minDriftAgl:2},Sn={ringScale:.65,markerShowAGL:110,markerColorInBand:4841632,markerColorTooHigh:16757322,markerColorWide:16734810,markerWideDist:42,markerHideDist:180,markerMinOpacity:.18,markerMaxOpacity:.75,markerLift:.4,resultDirectFrac:.45,resultEdgeFrac:.12,resultTooHighEff:.5,resultGaugeTintMs:1100},Cn={minHeat:.18,color:16769712,lead:12,sizeBase:5,sizePerSize:5,lift:.5,minShare:.6,baseOpacity:.6,minOpacityFrac:.35,pulseHz:2,pulseDepth:.35},Wt={"bell-205a1":{id:"bell-205a1",hook:[2.4,.5],side:[2.2,.95,1.75],capacity:100,fillRate:45,powerMul:1,speedMul:1,climbMul:1,yawMul:1,dragMul:1,controlMul:1,collectiveMul:1,toughness:1},"bell-212":{id:"bell-212",hook:[2.4,.5],side:[2.2,.95,1.75],capacity:150,fillRate:55,powerMul:1.15,speedMul:1.12,climbMul:1.1,yawMul:1.05,dragMul:.92,controlMul:.95,collectiveMul:.95,toughness:1.15},"uh-60":{id:"uh-60",hook:[2.4,.5],side:[2.4,.95,1.9],capacity:200,fillRate:70,powerMul:1.4,speedMul:1.34,climbMul:1.25,yawMul:1.25,dragMul:.78,controlMul:.82,collectiveMul:.82,toughness:1.3}};function hc(e){return Wt[e??""]??Wt["bell-205a1"]}const Mn={lowWarn:.3,hardLandingSink:14,impactDmgPerUnit:.05,fatalSink:34,explodeSeverity:.5,repairPerSec:.1},$n={heliRadius:5,canopyCore:.62,strikeBite:3,bodyRadius:2.2,bodyBite:1,warnBite:1.5,warnSeconds:[1],gravity:30,maxFall:60,fallDrag:.5,initialDrop:6,tumbleYaw:4.6,tumbleBuild:1.3,tumbleRoll:.7,tumblePitch:.62,rotorCutSeconds:1.1,explodeEmbers:30,fallAbove:5,wreckGravity:17,bounce:.28,friction:.7,plough:.9,maxSpin:9,waterDrag:2.2,sinkSpeed:1.1,slowFor:.7,slowTo:.35,tailShare:.44,scraps:16,blastAfter:[.55,1.3],blastSpeed:9,burnFor:40,charFor:1.2,orbit:.16,follow:7,standBack:[8,4.5],holdAfter:2.6,giveUp:7,sinkCautionRate:15,sinkWarningRate:20,cautionAlt:90,pullUpAlt:40},Ln={enabled:!0,sites:[{name:"Churchill Crossing",river:"Churchill River",near:{lat:56.683,lon:-106.099}},{name:"Saskatoon",river:"S Saskatchewan river",near:{lat:51.963,lon:-107.126}}],crossingSearch:90,elbowRoom:60,roadSnapDist:90,deckRideMargin:3,span:84,roadway:6.4,archHalf:26,springY:3,deckClearance:15,deckThickness:1.8,railHeight:1.05,heliReach:4.5,heliTopRise:5,rewardCooldown:5,valley:{enabled:!0,beach:3,wall:24,alongHalf:24,alongTaper:60,approach:14,acrossTaper:85},track:{width:2,length:74,bend:34,clear:8}},mc=[{x:-120,z:-70,r:32},{x:150,z:50,r:28},{x:40,z:175,r:34},{x:-175,z:150,r:26}],An={count:3,maxIntensity:100,regrowth:3.5,spreadIntervalMs:4500,spreadChance:.2,spreadDistance:30,maxActive:14,dousePerLitre:1.2,fuelStart:1,burnRate:.03,smolderFloor:.35,scorchStrength:.85,firebreakStrength:.9,firebreakCooldownMs:14e3,gridCells:48,slopeBias:.6,initialSize:.35,sizeStart:.12,sizeGrowth:.034,sizeIntensityFloor:.22,spreadSizeThreshold:.4,sizeBurnBase:.5,reflareBoost:1.2,sizeDousePerLitre:.0045,killSize:.15,fireCells:160,surveyAtLoad:1e6,maxCells:25600,blobCells:24,townFuel:.7,seedHeat:.2,seedRadiusU:13,cellRegrow:.03,cellBurnRate:0,cellSmolderFloor:.3,charHeat:.5,charTime:22,wetRegrowSuppress:.85,spreadRate:.2,igniteThreshold:1.7,preheatDecay:.34,windSpread:1.7,grassHead:.45,grassFlank:.35,slopeSpread:1.3,slopeRef:6,wetResist:4,minFuel:.06,spotChance:.0018,spotDist:34,containedSpreadScale:.2,litresToClear:35,fullSizeArea:7924,fireArea:1378,repMinHeat:.15,repCellMin:.06,treeIgniteHeat:.25,treeBurnTime:9,treeScanInterval:.3,faunaFleeHeat:.12,faunaFleeRadius:60,faunaPanicSpeed:7,smokeBlindRadius:130,smokeBlindMax:.82},Tn={cabinCount:5,depot:!0,threatRadius:34,damagePerSec:.06,minFromOrigin:90,cabinSpacing:55,padRoom:16,cabinSize:1.8,depotSize:3.6,sizeJitter:.18,logTints:[7031343,8017462,6242601,7426096,5191202],roofTints:[4861724,3947059,5586986,3289131],woodpileChance:.5,shedChance:.4,roofRiseFactor:.9,roofOverhang:.28,foundationTint:5196356,trimTint:9075294,windowTint:2367257,porchChance:.45,stovepipeChance:.4},En={cabinFlameSize:.16,depotFlameSize:.4,flameBase:.5,flameGain:.5,glowHDR:2.6,smokePuffsCabin:2,smokePuffsDepot:5,smokeCrownCabin:4,smokeCrownDepot:6,emberRateCabin:.5,emberRateDepot:1,collapseStart:.45,lightHeatCabin:.5,lightHeatDepot:.85,igniteCooldown:18},Rn={baseCount:4,baseSpacing:360,townCount:5,minFromOrigin:130,spacing:200,clusterRadius:26,cabinSpacing:9,cabinsMin:3,cabinsMax:6,remoteCabins:3,baseShoreSearch:48,yardRadius:34,yardInner:.5,yardColor:7233093,yardSpeckle:.14,dockLength:16},zn={enabled:!0,tiers:{city:{count:15,spread:100,minH:3,maxH:8,footMin:3,footMax:6,spacing:6,flatRoof:!0,clearRadius:100,innerHole:0},base:{count:8,spread:44,minH:2,maxH:3.5,footMin:2.5,footMax:4,spacing:5,flatRoof:!1,clearRadius:40,innerHole:16},community:{count:5,spread:26,minH:2,maxH:2.5,footMin:2,footMax:3.5,spacing:4,flatRoof:!1,clearRadius:26,innerHole:0}},baseInnerHole:18,lowRise:4.2,padClear:12,cityWalls:[10134445,9146521,11576984,8358549,10920087,7370880],cityRoof:4672337,townWalls:[7032628,8018492,6178352,8612426,5195318],townRoof:[3819350,4601130,3095108,5585194],speckle:.1,sink:.7},Hn={enabled:!1,width:1.2,lift:.2,bridgeLift:.7,shoreClear:.8,smoothPasses:2,resample:4.5,routeCell:18,riverCrossCost:5,slopeCost:6,mergeDiscount:.45,simplifyTol:7,bridgeAttract:70,bridgeCrossCost:.3,bridgeApproachDiscount:.75,edgeConform:.7,edgeRagged:.16,gravelColor:6970697,speckleLo:.8,speckleHi:1.08},Fn={maxScore:1400,perFireDoused:9,perStructureSaved:35,perCrewMoved:21,winBonus:70,difficultyStep:.125,hardshipPeakThreat:.2,hardshipFireLoad:.15,hardshipFireLoadRef:6,precisionMax:42,precisionMinDrops:3,speedMax:52,parBase:40,parPerFire:14,parPerCrew:22,parSlackMul:2.4,rangeMax:28,perPristineStructure:14,pristineHealth:.92,multiFrontBonus:42,flawlessBonus:88,perStructureLost:28,hardLandingPenalty:9,wastedDropPenalty:4,lossMultiplier:.35,gradeS:1.6,gradeA:1.35,gradeB:1.15,gradeC:.9,starTwo:1.15,starThree:1.6},In={lzRadius:14,lzClearRadius:30,landAgl:1.2,landSpeed:2,pickupSec:2.2,dropSec:2.2,hoverSec:5,hoverAglMax:12,hoverSpeed:3.5,lowHoverSec:8,lowHoverAglMax:10,lowHoverSpeed:3,lowHoverGraceSec:1.2,lowHoverRadius:11,lowHoverClearRadius:19,zoneSmoke:3789055,zoneGlowNear:25,zoneGlowFar:90,zoneSmokeDone:5925746,zoneHome:6283424,zoneLost:9059124,casualtyHeat:.5,casualtyGrace:20,torchLightRadius:18,torchAgl:42,torchIgniteRadius:2,torchIgniteHeat:.5,torchLineColor:16742954,startFuel:1,idleBurn:.0029,thrustBurn:.0014,payloadBurn:.35,lowWarn:.2,refuelRadius:26,refuelPerSec:.25,refuelAgl:16,refuelSpeed:6,starveSinkLift:-.45},bc={innerR:13,outerR:20,treesPerU2:.13},On={ungulatePer1000:14,ungulateMax:90,mooseFraction:.4,loonsPerLake:3,wanderSpeed:1.6,turnRate:.5,grazeChance:.5,bob:.06,loonDrift:.5,cullDist:420,minFromOrigin:80},Nn={presets:{low:{name:"low",dprCap:1,shadows:!1,shadowMapSize:512,waterSegments:88,terrainSegments:128,bloom:0,msaa:0,treeViewDist:640,fill:2.6},med:{name:"med",dprCap:2,shadows:!0,shadowMapSize:1024,waterSegments:128,terrainSegments:168,bloom:1,msaa:0,treeViewDist:720,fill:1.2},high:{name:"high",dprCap:2,shadows:!0,shadowMapSize:2048,waterSegments:160,terrainSegments:208,bloom:1,msaa:4,treeViewDist:860,fill:1.2}},phoneHigh:{shadowMapSize:1024,msaa:0},dpr:{floor:1,phoneStart:1.5,step:.25,upWindowSec:4},downgradeMs:22,upgradeMs:17.6,downgradeWindowSec:2.5,struggleMs:36,struggleSec:12,emaAlpha:.08},Pn={bloomStrength:.9,bloomRadius:.55,bloomThreshold:1.05},_n={enabled:!0,file:"textures/hdri/autumn_field_puresky_1k.hdr",intensity:.35},Bn={radius:7,fromHangar:[16,20,24],hangarRoom:9.5,textured:!0,concrete:"brushed_concrete_03",concreteRepeat:2.2,normalScale:.6,gradeRadius:16,gradeFlatInner:.62},uc={groundTile:413.4375,groundLods:[{within:620,segments:64},{within:1400,segments:32},{within:2150,segments:16}],waterSegments:25,treeTile:400,treeDensity:2.2,townDetail:620,townFar:2100,roadStep:6,roadLift:.3,roadBank:{tilt:.22,spread:.55,concrete:8815741},asphalt:5000270,firstLook:900,firstTrees:300,firstRidges:4500,solidWithin:250,asks:3,sharpenAfter:350,budgetMs:2.5,fireWindow:256,edgeSoft:260,radarPixels:640},gc={farTile:1653.75,farLods:[{within:4600,segments:48},{within:9500,segments:24}],farSkirt:60,skirt:26,farSink:5,view:12500,near:.8,sunBearing:[.8,.58],shadeSteps:[45,90,150,230,340,490,700,980,1350,1850],shadeTop:2,shadeTree:.55,haze:29e-5,hazeThin:.0014,fog:[7200,9600],crag:[26,11,4.5],cragWave:[150,58,23],cragSlope:[.4,1.05],face:[.95,1.35],talus:[1.15,1.6],openShade:1.5,wallLight:.4,bank:{cobble:9275260,moss:4870708},cliff:[1.2,1.7],forest:2.4,forestReach:{low:900,med:1100,high:1200},forestEase:{slowMs:26,fastMs:19,least:.45,perSec:.05},forestThin:.4,leafy:.12,warnSeconds:[1.2,2.4],ceiling:2300,camera:{lookUp:5}},vc={tile:420,lods:[{within:900,tallest:0},{within:2400,tallest:4.6},{within:9e3,tallest:24}],bay:2.6,storey:2.7,windowLight:.8,smoke:.35,solid:{radius:4.6,tall:4.2,step:.5,rotor:5,rotorLow:2.7,body:2.2,bounce:.35,bridgeRoom:11,bridgeAgain:20,eye:7},yard:22,pier:2.2,walls:[[8364182,7310488,10336430,6257288,11123904,8232076,5597295,9414836],[12170408,11117980,13157044,10197654,12563362],[9198149,10514522,11770496,8018508,11049354],[13222578,10989746,11905167,9411220,13946562,10127992],[11908788,10922411,12762804]],flatRoofs:[8158330,9342087,6974316,10526102],houseRoofs:[5000010,5919307,6578266,4869973,7034440],traffic:{cars:{low:260,med:440,high:620},reach:430,gap:[14,55],minWidth:3,minTown:2.4,speed:[8,13],paint:[11447980,1842464,7304056,10396584,2374238,8134428,12368822,3358778,13214247]},streetTrees:1.5,deckRoad:4868941,deckSide:10723482},xc={shoulder:1.1,drop:.12,grade:.62,reach:15,gravel:.46,gravelLow:.62,stoneFrom:5,stone:.6},Dn={tileTexels:{low:{brush:512,bedrock:256},high:{brush:1024,bedrock:512}},shadeTexels:1536,shadeSpread:1.9,canopy:[.6,1.2],brushRelief:.55,rockRelief:.6,biomeHue:.22,grassA:8223301,grassB:6254648,shrubA:3885604,shrubB:6976567,rockA:9209728,rockB:7694428,lichen:10856079,sand:11047530,snow:13883874},Un={field:[54,38],crops:[12295512,11045462,13087605,13022784,8160070,5917500,10324572],grass:10720092,grid:10259307,rowSpacing:1.5,maxSlope:.1,bluffTrees:.9,riverside:[5,22],elevatorPaint:[10238508,14209988,5073746,11892282],elevatorRing:[32,62]},wc={treeHeight:2,treeGirth:1.35,house:1.6,block:2,cabin:1.3,depot:1.35,fields:[190,132]},Wn={low:{tiers:6,perTier:5,leafCards:12,lodDist:130},high:{tiers:9,perTier:6,leafCards:20,lodDist:175},spruceColor:14467988,birchColor:13221778,spruceRadius:1.5},jn={litChance:.3,logs:[10122320,9071180,11043936,8152144],roofs:[5986131,7162426,4740700,8008489,4938312],trims:[15131350,14077885,5981748],doors:[8006690,3495531,4151875,7031344],sidings:[14473419,12174532,11121562,13218956,10242618,8362152],bricks:[10706760,9131074,11897452],stucco:[13222318,11843248,11052179],awnings:[8006690,3099972,3495531],hangar:13882056,hangarAccent:9189932},Gn={enabled:!0,ground:"forest_ground_04",litter:"forest_leaves_04",rock:"rock_ground",scorch:"burned_ground_01",scale:.05,groundStrength:.45,groundMidLuma:.42,rockStrength:.7,rockBright:1.7,scorchStrength:.6},qn={enabled:!0,bark:"pine_bark",leaves:"forest_leaves_04",barkRepeat:2,leafRepeat:1.6,leafStrength:.5},Yn={passes:{low:2,high:3},taps:7,reach:.92,decay:.975,threshold:.42,cap:1.6,spread:.5,strength:.95,belowHorizonFade:.03},yc={paint:.55,glass:3,facing:.05,brightest:.5,ground:2765600},kc={loadBank:[.32,.8],loadPull:[.1,.42],loadEase:5,shudder:.08,trailPoints:{low:26,high:48},trailStep:.03,trailWidth:[.1,1],trailOpacity:.7,trailSink:5,coilRate:26,coilSize:.42,exhaust:.0055,exhaustLength:6,exhaustWidth:[.5,1.7]},Kn={warmHighlights:.07,coolShadows:.05,saturation:1.18,contrast:1.07,vignette:.32,grain:.035,smokeExposureDrop:.32,douseFlash:.45,douseFlashHeat:.5,flashDecay:5,flashExposure:.22,damageVignette:.5,damageDecay:2.2,weatherWarm:.06},Vn={enabled:!0,fullSec:300,citySec:900,max:1},Sc={tip:.75,glow:.75,shade:.7,lift:2.3,nightDrop:.75},Jn={smoke:4,smokeScatter:.006,smokeAbsorb:[.001,.0042,.011],bounce:.028,hazeForward:.76,ceiling:.8,night:.09,brightness:[.25,.42],sunDrop:.125,sunRadius:.014,sunBright:3,cloudCover:[.42,.72],cloudOpacity:.72,cloudBright:.9,cloudScale:.11,cloudDrift:[.0011,5e-4],cloudShadeReach:.02,rowsPerFrame:1,waterShallow:3631466,waterDeep:1389887,waterGlitter:.09,waterRoughness:.72,waterReflect:.85},Xn={count:5,color:16742950,intensity:140,distance:80,decay:1.6,heightOffset:3,flicker:.18},Zn={max:500,emitInterval:.08,maxPerBurst:3,rise:6.5,riseDamp:1,gravity:6,spread:2.6,windInfluence:15,windCatch:1.2,life:2.2,size:2.3,colorHot:16756314,colorCool:14168584,twinkleHz:7,minHeat:.3},Qn={max:130,radius:95,recycleScale:1.25,belowCam:46,aboveCam:22,rise:.45,drift:.5,windInfluence:3,windCatch:.5,swayAmp:.45,swayHz:.45,life:8,fadeIn:.14,fadeOut:.32,size:1.7,baseAlpha:.42,colorHot:16758886,colorCool:12865551,twinkleHz:2,ambientBright:.55,fireBright:1,fireBias:.65,fireSenseRadius:240,fireDownwind:16,fireScatter:16,fireLift:5,fireLiftRand:16,fireRise:1.8},Cc=8,ei={shallowColor:5418697,deepColor:1857656,skyTint:10471136,foamColor:13623526,foamStrength:.45,depthRange:7,foamWidth:.7,clearDepth:2.2,waveAmp:.08,waveScale:.12,waveSpeed:1.3,normalStrength:.34,fresnelPower:5,fresnelTint:.4,opacity:.9,sunGlitterColor:16773590,glitterStrength:.7,glitterPower:180,rippleSpeed:14,rippleLife:1.6,rippleWidth:1.6,dipStrength:.45,dropStrength:.9},ti={scale:.0017,speed:.45,coverageLo:.46,coverageHi:.74,darken:.66},ai={max:1e3,perEmit:28,emitInterval:.016,speedDown:16,spread:6,inherit:.55,gravity:42,life:1.1,size:5,color:15398911,airDrag:1.6,mistChance:.35,mistSize:9},ri={tex:"textures/smoke-puff.png",max:2400,recycleScan:24,spawnNearDist:700,spawnFarDist:2600,emitInterval:.07,rise:17,riseDamp:.1,spread:2.2,windInfluence:9,windCatch:.55,life:18,startSize:20,endSize:150,opacity:.92,maxScreenSize:680,nearFadeLo:4,nearFadeHi:17,minIntensity:.1,maxPuffsPerBurst:10,crownBase:3,crownPerSize:15,heatSize:2.1,heatOpacity:.7,bodyColor:5986127,darkColor:1052172,paleColor:11841446,warmColor:16738846,warmRise:22,warmStrength:1.5,darkLo:2,darkHi:64,darkStrength:.95,paleRise:120,spin:.28,swayAmp:7,swayFreq:.5,swayWave:.02,emberColor:16723464,warmFlicker:.4,flickerSpeed:7},Mc={grass:{share:.55,life:.62,rise:.34,seat:.5,entrain:.8,wind:1.35,opacity:.27,streak:.75,color:13616820},pull:.45,billow:.3,billowSec:2.6,twist:.011,max:{low:520,high:1400},life:23,rise:17,slowHeight:26,entrain:.17,seat:11.5,wind:13,shearHeight:90,shearMax:1.8,opacity:.9,soot:2301724,ash:10130314,sunGain:.95,skyGain:.6,fireGlow:16734740,fireGlowGain:1.5,fireGlowHeight:9},$c={max:{low:260,high:700},perCell:4,inside:2,minHeat:.06,settle:1.6,crown:36,crownFlank:.6,crownInside:.3,torch:.1,grass:7,grassFlank:.5,grassInside:.24,grassWide:5.2,gain:.8,hide:.88,refresh:.15,groundLight:.22},Lc=8,oi={enabled:!0,strength:.006,radiusWorld:26,riseHeight:9,noiseScale:7,noiseSpeed:1.4,minHeat:.25,maxRadius:.3},ni={masterVolume:.55,fadeInSec:.9,paramEaseSec:.14,windVolume:1.1,windCurve:1.8,windHz:[260,1500],windMask:.3,windWhistle:.12,windGust:.28,bladePassHz:10.6,slapVolume:.8,scoopVolume:.45,dropVolume:.5,winVolume:.4,crashVolume:.75},ii={fov:72,distance:[16,19],height:[6.2,7.6],lookAhead:12,lookUp:[.5,-2.5],swing:4.5,rigEase:.03,speedDistance:1,surge:4,surgeBrake:.25,surgeEase:.05,heave:.05,liftEase:.12,minGroundClearance:5,introDistance:9.5,introHeight:3.6,introLookAhead:3,introPullStart:.55,lookDragYaw:.009,lookDragPitch:.006,lookPitchMin:-.45,lookPitchMax:1.15,lookReturnLerp:.1,portraitHorizFovRef:100,portraitVfovMax:96,portraitFovBlendStart:1.05,portraitFovBlendEnd:.72,bombingRun:!0,bombingPortraitOnly:!0,bombingExtraHeight:10,bombingExtraPitch:.32,bombingExtraLookAhead:14,bombingArmAgl:130,bombingArmSpeed:26,bombingArmWater:1,bombingArmFireDist:180,bombingEngageLerp:.05,speedFovMax:6,speedFovEase:.06,lookIntoTurn:3,rollFollow:.14,shakeAmp:.035,shakeDecay:1.7,rumbleWash:.22,rumbleHeat:.4,rumbleHeatDist:70,kickDrop:.18,kickDouse:.3,kickLanding:.55,kickStrike:.7,kickCrash:1},si={targetActive:8,spawnEverySec:5,pointsPerFire:50,pointsPerHit:6,pointsPerBridge:2e3,fireMilestone:10,scoreMilestone:500,boardEverySec:45,netSendHz:12,netInterpMs:160,netStaleMs:6e3,netMaxRemotes:8,poseFlagBucket:1,poseFlagDropping:2,spawnRing:18,collideRadius:9,collideMinAgl:6,respawnInvulnSec:2.5},li={shiftCalls:12,fwiPeakSec:300,firstCallSec:12,callIntervalCalm:26,callIntervalPeak:9,townThreatChanceCalm:.2,townThreatChancePeak:.65,townLineOffsetCalm:85,townLineOffsetPeak:55,repPerFire:50,repPerHit:6,repPerCallAnswered:120,healthPerMiss:.12,healthPerStructure:.08,callDeadlineCalm:70,callDeadlinePeak:40,minShiftSec:90,boardEverySec:45,onboardFirstSec:8,onboardMaxWaitSec:35},fe={threatRailCount:10,fwiOpacity:6,smokeOpacity:.85,smokeForecastHours:48,smokeFrameMs:900,smokeFadeMs:140,fwiForecastDays:7,fwiFrameMs:1200,fwiFadeMs:1150,fwiProxyWidth:1024},Mr={WORLD3D:cn,MAPGEO:pn,TERRAIN:Cr,EROSION:fn,LAKE_SHAPE:hn,STREAM:mn,BIOMES:bn,FOREST:un,FLIGHT:gn,STARTUP:vn,WASH:xn,INSTRUMENTS:wn,BUCKET3D:yn,DROP_PHYSICS:kn,DROP_FX:Sn,FIREHEAD:Cn,HELI_CLASSES:Wt,HEALTH:Mn,CRASH:$n,BRIDGE:Ln,FIRE3D:An,STRUCTURES:Tn,STRUCT_FIRE:En,COMMUNITIES:Rn,SETTLEMENT3D:zn,ROADS:Hn,SCORE:Fn,MISSIONS:In,FFA:si,PROVINCE:li,FAUNA:On,HELIPAD:Bn,TERRAIN_TEX:Gn,TREE_TEX:qn,GROUND:Dn,PRAIRIE:Un,TREE_CARDS:Wn,BUILDINGS:jn,QUALITY:Nn,POSTFX:Pn,ENV:_n,GODRAYS:Yn,GRADE:Kn,TOD_ARC:Vn,FIRELIGHT:Xn,EMBERS:Zn,AMBIENT_EMBERS:Qn,WATER:ei,CLOUDS:ti,SKY:Jn,SPRAY:ai,SMOKE:ri,HAZE:oi,AUDIO:ni,CAMERA:ii,LIVEFIRE:fe},Ac=JSON.parse(JSON.stringify(Mr));dn(Mr);const Tc={reach:120,column:[2,5],lift:26,edge:.09,band:[.54,.58]},jt={stunts:{lowSpeed:30,lowAgl:14,forestAgl:34,skimAgl:12,holdSec:1.6,lowPay:40,skimPay:50,canyonPay:90,canyonReach:95,canyonWall:22,canyonSpeed:26,spinRate:.5,spinSpeed:14,spinPay:200,diveDrop:130,diveOut:45,divePay:350,bridgePay:600,peakPay:1e3,roofPay:400,roofPer:5,roofLevel:40,peakLevel:720,hillLevel:100,peakReach:110,comboSec:5,comboMax:5},town:{speed:30,agl:48,sec:1.8,fine:250,coolSec:25},jobs:{firstSec:14,everySec:22,offerSec:28,declinedSec:10,near:900,far:5200,landRadius:16,verge:[20,26,34,44,56],glade:20,cargoLoad:.45,roofHeight:45,gateRadius:26,gates:9,gateStep:420,gateHeight:42,holdSec:2.5,pay:{medevac:900,supply:600,race:700},perUnit:.22,hurryBonus:.5,pace:25,slackSec:45,racePace:31,fireSec:420,fireStart:26,fireRadius:330,fireAgain:.35},fires:{pay:{spot:1500,town:2400,strikes:2e3,hidden:1700,cutoff:1900,tank:1600,burnout:1900,sprinklers:1700,tanker:1600},settle:3,spotRadius:62,headRadius:28,mopSec:300,step:78,townSteps:6,townEvery:40,grassEvery:28,townEdge:90,lead:60,front:42,small:14,strikes:4,strikeSec:105,hidden:3,searchRadius:260,hiddenSec:130,scanAgl:45,scanReach:240,scanFind:34,crewGap:70,crewSteps:4,crewStep:70,crewEvery:20,crewLead:12,flat:.14,tankLitres:250,tankSec:330,tankGap:170,tankReach:11,tankAgl:26,linePoints:7,lineStep:48,lineGap:90,lineRunSteps:4,lineRunStep:60,lineEvery:18,lineLead:15,torchAgl:42,torchReach:20,cabins:3,cabinGap:90,cabinSteps:4,cabinStep:70,cabinEvery:30,cabinLead:40,cabinSec:60,leadGates:6,leadStep:170,leadHeight:35,leadSlope:.2,leadHigh:80,leadOff:42,leadPace:24,tankerAhead:105,tankerSide:30,tankerUp:11,passRange:520,passEvery:75,passBeside:55,passUp:46,waterMark:4633855,waterLook:1500,mopUpSec:14},others:{callsigns:["Kestrel 2","Osprey 5"],speed:34,climb:11,sink:7,accel:6.5,cruise:48,layer:24,look:340,near:260,reach:1500,lost:3400,back:2500,keepOff:1e3,wide:125,waitOff:55,townGap:260,fire:20,water:650,loads:7,litres:100,pourSec:1.3,pourRadius:34,fillSec:3.5,mopSec:5,landSec:7,hookSec:4,talkSec:75,seen:2400,detail:260,label:1e3},crash:{share:.1,max:2500},shop:{cost:[3e3,8e3,18e3],engine:{power:.12,speed:.07,climb:.12},bucket:.25,pump:.35,frame:.4}},$r="bmf.roam.v1",Q=jt.shop,di=[{id:"engine",name:"Engine",gain:"Faster, stronger climb"},{id:"bucket",name:"Bigger bucket",gain:`${Q.bucket*100}% more water`},{id:"pump",name:"Quick fill",gain:`Scoops ${Math.round(Q.pump*100)}% faster`},{id:"frame",name:"Airframe",gain:"Takes harder knocks"}],ve=(e,t=1/0)=>typeof e=="number"&&Number.isFinite(e)?Math.min(t,Math.max(0,Math.floor(e))):0;function Gt(e){let t={};try{t=JSON.parse(e??"{}")??{}}catch{}const a=t.parts??{},r=Q.cost.length;return{cash:ve(t.cash),parts:{engine:ve(a.engine,r),bucket:ve(a.bucket,r),pump:ve(a.pump,r),frame:ve(a.frame,r)},jobs:ve(t.jobs),bestCombo:ve(t.bestCombo)}}function ra(){try{return Gt(localStorage.getItem($r))}catch{return Gt(null)}}function ci(e){try{localStorage.setItem($r,JSON.stringify(e))}catch{}}function pi(e,t){const a=t.jobs>e.jobs?t:e,r=Object.fromEntries(di.map(({id:o})=>[o,Math.max(e.parts[o],t.parts[o])]));return{...a,parts:r,bestCombo:Math.max(e.bestCombo,t.bestCombo)}}function fi(e,t){return Q.cost[e.parts[t]]??null}function Ec(e,t){const a=fi(e,t);return a===null||a>e.cash?!1:(e.cash-=a,e.parts[t]++,!0)}function Rc(e,t){return{...e,powerMul:e.powerMul*(1+Q.engine.power*t.engine),speedMul:e.speedMul*(1+Q.engine.speed*t.engine),climbMul:e.climbMul*(1+Q.engine.climb*t.engine),capacity:Math.round(e.capacity*(1+Q.bucket*t.bucket)),fillRate:e.fillRate*(1+Q.pump*t.pump),toughness:e.toughness*(1+Q.frame*t.frame)}}function zc(e){return Math.min(jt.crash.max,Math.round(e*jt.crash.share))}const hi=[{id:"la-ronge",name:"La Ronge",kind:"both",home:!0,lat:55.142,lon:-105.337,blurb:"The main air-attack base, on the edge of the Shield."},{id:"prince-albert",name:"Prince Albert",kind:"base",urban:!0,lat:53.149,lon:-105.722,blurb:"Where the farms stop and the forest starts."},{id:"saskatoon-base",name:"Saskatoon Airport",kind:"base",urban:!0,lat:52.36,lon:-106.892,blurb:"Just north of the bridge city."},{id:"regina-base",name:"Regina Airport",kind:"base",urban:!0,lat:50.55,lon:-104.98,blurb:"Deep in the southern plains."},{id:"cypress-hills",name:"Cypress Hills",kind:"base",lat:49.68,lon:-109.42,blurb:"Pine forest on the highest ground in the province."},{id:"hudson-bay",name:"Hudson Bay",kind:"both",lat:52.881,lon:-102.406,blurb:"Between the Pasquia and the Porcupine Hills."},{id:"meadow-lake",name:"Meadow Lake",kind:"both",lat:54.13,lon:-108.43,blurb:"Gateway to the north-west lakes."},{id:"buffalo-narrows",name:"Buffalo Narrows",kind:"both",lat:55.744,lon:-108.367,blurb:"On the narrows between two great lakes."},{id:"denare-beach",name:"Denare Beach",kind:"both",lat:54.67,lon:-101.978,blurb:"A lakeside village near the Manitoba line."},{id:"southend",name:"Southend",kind:"both",lat:56.33,lon:-103.377,blurb:"The south end of Reindeer Lake."},{id:"points-north",name:"Points North",kind:"base",lat:58.27,lon:-104.08,blurb:"A gravel strip where the road runs out."},{id:"stony-rapids",name:"Stony Rapids",kind:"both",lat:59.26,lon:-105.84,blurb:"The far north, on the Fond du Lac River."}],C=(e,t,a,r)=>({id:e,name:t,kind:"community",lat:a,lon:r}),pe=(e,t,a,r)=>({id:e,name:t,kind:"city",lat:a,lon:r}),mi=[C("weyakwin","Weyakwin",54.43,-105.82),C("missinipe","Missinipe",55.597,-104.801),C("stanley-mission","Stanley Mission",55.378,-104.625),C("pinehouse","Pinehouse",55.492,-106.48),C("beauval","Beauval",55.159,-107.713),C("ile-a-la-crosse","Île-à-la-Crosse",55.415,-108.076),C("patuanak","Patuanak",55.932,-107.856),C("la-loche","La Loche",56.48,-109.333),C("pelican-narrows","Pelican Narrows",55.269,-102.924),C("sandy-bay","Sandy Bay",55.477,-102.277),C("cumberland-house","Cumberland House",53.866,-102.292),C("wollaston-lake","Wollaston Lake",58.067,-103.114),C("key-lake","Key Lake",57.21,-105.66),C("uranium-city","Uranium City",59.574,-108.633),C("fond-du-lac","Fond-du-Lac",59.373,-107.199),C("dorintosh","Dorintosh",54.358,-108.616),C("green-lake","Green Lake",54.29,-107.79),C("big-river","Big River",53.809,-106.956),C("waskesiu","Waskesiu",53.92,-106.08),C("candle-lake","Candle Lake",53.707,-105.219),C("nipawin","Nipawin",53.34,-103.917),C("melfort","Melfort",52.86,-104.61),C("humboldt","Humboldt",52.2,-105.12),C("wynyard","Wynyard",51.77,-104.18),C("kelvington","Kelvington",52.16,-103.53),C("rosetown","Rosetown",51.55,-108),C("kindersley","Kindersley",51.47,-109.16),C("leader","Leader",50.89,-109.54),C("outlook","Outlook",51.5,-106.984),C("fort-quappelle","Fort Qu'Appelle",50.738,-103.817),C("moosomin","Moosomin",50.14,-101.78),C("weyburn","Weyburn",49.699,-103.811),C("assiniboia","Assiniboia",49.63,-105.99),C("shaunavon","Shaunavon",49.65,-108.42),C("val-marie","Val Marie",49.229,-107.781),C("maple-creek","Maple Creek",49.98,-109.48),pe("saskatoon","Saskatoon",52.076,-106.561),pe("regina","Regina",50.445,-104.619),pe("moose-jaw","Moose Jaw",50.435,-105.553),pe("swift-current","Swift Current",50.284,-107.864),pe("north-battleford","North Battleford",52.78,-108.241),pe("lloydminster","Lloydminster",53.28,-109.85),pe("yorkton","Yorkton",51.21,-102.46),pe("estevan","Estevan",49.168,-103.002)],bi=[{name:"Hwy 1",through:["maple-creek","swift-current","moose-jaw","regina-base","regina","moosomin"]},{name:"Hwy 16",through:["lloydminster","north-battleford","saskatoon-base","saskatoon","wynyard","yorkton"]},{name:"Hwy 11",through:["regina","saskatoon","saskatoon-base","prince-albert"]},{name:"Hwy 2",through:["assiniboia","moose-jaw","humboldt","prince-albert","waskesiu","weyakwin","la-ronge"]},{name:"Hwy 102",through:["la-ronge","missinipe","southend"]},{name:"Hwy 905",through:["southend","points-north","stony-rapids"]},{name:"Hwy 7",through:["saskatoon","rosetown","kindersley"]},{name:"Hwy 4",through:["val-marie","swift-current","rosetown","north-battleford","meadow-lake","dorintosh"]},{name:"Hwy 55",through:["meadow-lake","green-lake","big-river","prince-albert","nipawin"]},{name:"Hwy 155",through:["green-lake","beauval","buffalo-narrows","la-loche"]},{name:"Hwy 908",through:["beauval","ile-a-la-crosse"]},{name:"Hwy 165",through:["beauval","pinehouse","la-ronge"]},{name:"Hwy 914",through:["pinehouse","key-lake"]},{name:"Hwy 106",through:["nipawin","denare-beach"]},{name:"Hwy 135",through:["denare-beach","pelican-narrows","sandy-bay"]},{name:"Hwy 915",through:["la-ronge","stanley-mission"]},{name:"Hwy 120",through:["prince-albert","candle-lake"]},{name:"Hwy 123",through:["nipawin","cumberland-house"]},{name:"Hwy 3",through:["prince-albert","melfort","hudson-bay"]},{name:"Hwy 9",through:["hudson-bay","yorkton","estevan"]},{name:"Hwy 6",through:["melfort","wynyard","regina"]},{name:"Hwy 5",through:["saskatoon","humboldt","kelvington"]},{name:"Hwy 10",through:["regina","fort-quappelle","yorkton"]},{name:"Hwy 39",through:["moose-jaw","weyburn","estevan"]},{name:"Hwy 13",through:["weyburn","assiniboia","shaunavon"]},{name:"Hwy 21",through:["cypress-hills","maple-creek","leader","kindersley"]},{name:"Hwy 37",through:["shaunavon","maple-creek"]},{name:"Hwy 15",through:["rosetown","outlook","saskatoon"]}],ui={fit:"bounds",mapKm:27,raster:"maps/saskatchewan.bin",latMin:49,latMax:60,lonMin:-110,lonMax:-101.36,outline:[{lat:49,lon:-110},{lat:49,lon:-101.36},{lat:52.5,lon:-101.62},{lat:55.8,lon:-101.92},{lat:60,lon:-102},{lat:60,lon:-110}]},gi={id:"saskatchewan",label:"Saskatchewan",names:{lakes:["Pinehouse Lake","Otter Lake","Nistowiak Lake","Iskwatikan Lake","Deschambault Lake","Sandfly Lake","Knee Lake","Wapawekka Lake","Trout Lake"],communities:["Air Ronge","Timber Bay","Sucker River","Jans Bay","Cole Bay","Michel Village","Dillon","Turnor Lake"],highways:["Hwy 167","Hwy 918","Hwy 922","Hwy 955"]},anchors:[...hi,...mi],flyIn:["uranium-city","fond-du-lac","wollaston-lake"],highwayRoutes:bi,prairie:{north:53.35,south:52.45,lean:-.17,about:-105.7,woods:[70,130]},fireRadiusKm:5,callPatience:2,geo:ui},vi={...Cr,lakeMaxHeight:3,lakeDensityScale:1},xi={id:"saskatchewan",name:"Saskatchewan",tagline:"Boreal north, open prairie",blurb:"Lake Athabasca to the Cypress Hills: granite and cold lakes in the north, spruce and aspen through the middle, wheat fields and deep river valleys in the south.",available:!0,accent:"#3f7d4a",glyph:"🌲",imageUrl:"images/maps/Saskatchewan.webp",stats:{area:"651,900 km²",lakes:"100,000+ lakes"}},wi={id:"saskatchewan",country:"canada",card:xi,region:gi,terrain:vi},yi=[{id:"vancouver",name:"Vancouver Harbour",kind:"base",urban:!0,home:!0,lat:49.2866,lon:-123.1062,blurb:"The heliport on the downtown waterfront."},{id:"kamloops",name:"Kamloops",kind:"base",urban:!0,lat:50.68,lon:-120.34,blurb:"Dry hills and the main interior fire centre."},{id:"prince-george",name:"Prince George",kind:"base",urban:!0,lat:53.91,lon:-122.76,blurb:"Plateau forest at the crossroads of the north."},{id:"revelstoke",name:"Revelstoke",kind:"both",lat:50.99,lon:-118.2,blurb:"Deep valley between the Monashees and the Selkirks."},{id:"nelson",name:"Nelson",kind:"both",lat:49.49,lon:-117.29,blurb:"Lake town in the Kootenays."},{id:"terrace",name:"Terrace",kind:"both",lat:54.52,lon:-128.6,blurb:"Where the Skeena leaves the mountains."},{id:"fort-st-john",name:"Fort St. John",kind:"both",lat:56.25,lon:-120.85,blurb:"Open Peace country east of the Rockies."},{id:"dease-lake",name:"Dease Lake",kind:"both",lat:58.44,lon:-129.99,blurb:"The far north-west."}],ki=[{id:"north-vancouver",name:"North Vancouver",kind:"community",lat:49.3165,lon:-123.0725},{id:"west-vancouver",name:"West Vancouver",kind:"community",lat:49.324,lon:-123.144},{id:"kitsilano",name:"Kitsilano",kind:"community",lat:49.2735,lon:-123.154},{id:"mount-pleasant",name:"Mount Pleasant",kind:"community",lat:49.2675,lon:-123.1},{id:"squamish",name:"Squamish",kind:"community",lat:49.75,lon:-123.12},{id:"whistler",name:"Whistler",kind:"community",lat:50.12,lon:-122.95},{id:"hope",name:"Hope",kind:"community",lat:49.38,lon:-121.44},{id:"lytton",name:"Lytton",kind:"community",lat:50.23,lon:-121.58},{id:"lillooet",name:"Lillooet",kind:"community",lat:50.69,lon:-121.94},{id:"merritt",name:"Merritt",kind:"community",lat:50.11,lon:-120.79},{id:"penticton",name:"Penticton",kind:"community",lat:49.4,lon:-119.55},{id:"golden",name:"Golden",kind:"community",lat:51.3,lon:-116.97},{id:"cranbrook",name:"Cranbrook",kind:"community",lat:49.51,lon:-115.77},{id:"clearwater",name:"Clearwater",kind:"community",lat:51.65,lon:-120.04},{id:"valemount",name:"Valemount",kind:"community",lat:52.83,lon:-119.26},{id:"williams-lake",name:"Williams Lake",kind:"community",lat:52.14,lon:-122.14},{id:"quesnel",name:"Quesnel",kind:"community",lat:52.98,lon:-122.49},{id:"bella-coola",name:"Bella Coola",kind:"community",lat:52.37,lon:-126.75},{id:"tofino",name:"Tofino",kind:"community",lat:49.2,lon:-125.5},{id:"campbell-river",name:"Campbell River",kind:"community",lat:50.02,lon:-125.25},{id:"prince-rupert",name:"Prince Rupert",kind:"community",lat:54.3,lon:-129.75},{id:"smithers",name:"Smithers",kind:"community",lat:54.78,lon:-127.17},{id:"stewart",name:"Stewart",kind:"community",lat:55.94,lon:-129.99},{id:"mackenzie",name:"Mackenzie",kind:"community",lat:55.34,lon:-123.09},{id:"fort-nelson",name:"Fort Nelson",kind:"community",lat:58.81,lon:-122.7},{id:"atlin",name:"Atlin",kind:"community",lat:59.58,lon:-133.69},{id:"victoria",name:"Victoria",kind:"city",lat:48.46,lon:-123.4},{id:"nanaimo",name:"Nanaimo",kind:"city",lat:49.14,lon:-123.99},{id:"kelowna",name:"Kelowna",kind:"city",lat:49.88,lon:-119.45}],Si=[{name:"Hwy 1",through:["vancouver","hope","lytton","kamloops","revelstoke","golden"]},{name:"Hwy 99",through:["vancouver","squamish","whistler","lillooet","lytton"]},{name:"Hwy 5",through:["hope","merritt","kamloops","clearwater","valemount"]},{name:"Hwy 97",through:["penticton","kelowna","kamloops","williams-lake","quesnel","prince-george","mackenzie","fort-st-john","fort-nelson"]},{name:"Hwy 16",through:["prince-rupert","terrace","smithers","prince-george","valemount"]},{name:"Hwy 3",through:["hope","penticton","nelson","cranbrook"]},{name:"Hwy 95",through:["cranbrook","golden"]},{name:"Hwy 20",through:["bella-coola","williams-lake"]},{name:"Hwy 37",through:["terrace","stewart","dease-lake","atlin"]},{name:"Hwy 19",through:["victoria","nanaimo","campbell-river"]},{name:"Hwy 4",through:["nanaimo","tofino"]}],Ci=(...e)=>e.map(([t,a])=>({lat:t,lon:a})),Mi={fit:"bounds",mapKm:36,raster:"maps/british-columbia.bin",city:{ground:"maps/vancouver.bin",buildings:"maps/vancouver-city.bin",lat:49.296,lon:-123.115,half:2796,shift:[-900,2500],rift:{line:[[46.5,-123.1],[48.3,-123.12],[48.8,-123.2],[49.2,-123.6],[49.5,-124.2],[49.8,-124.75],[50.1,-125.1],[50.5,-126.1],[50.8,-127.2],[51.2,-128.2],[53,-130.6]],push:[-4700,900],width:150,fade:[49.7,52.6]}},latMin:48.2,latMax:60,lonMin:-139.06,lonMax:-114.05,outline:Ci([49,-114.05],[49,-122.75],[48.85,-123.05],[48.55,-123.2],[48.25,-123.25],[48.22,-123.6],[48.45,-124.75],[48.7,-125.7],[49.2,-126.9],[50,-128.3],[50.7,-129.1],[51.7,-131],[52.4,-132],[53.3,-133.3],[54.15,-133.5],[54.45,-132.6],[54.55,-131.2],[54.75,-130.45],[55.3,-130.05],[56.08,-130.07],[56.59,-131.83],[57.08,-132.34],[58.4,-133.39],[59.24,-134.69],[59.57,-135.03],[59.79,-135.48],[59.62,-136.26],[59.17,-136.57],[58.9,-137.49],[59.24,-137.61],[60,-139.06],[60,-120],[53.82,-120],[53.36,-119.39],[52.84,-118.42],[52.37,-118.1],[51.72,-116.94],[51.31,-116.26],[50.85,-115.65],[50.55,-115.1],[49.6,-114.7])},$i={id:"british-columbia",label:"British Columbia",names:{lakes:["Nicola Lake","Bowron Lake","Cariboo Lake","Garibaldi Lake","Azure Lake","Kinaskan Lake"],communities:["Ashcroft","Cache Creek","Burns Lake","Vanderhoof","Barriere","Logan Lake","Chetwynd"],highways:["Hwy 24","Hwy 6","Hwy 33","Hwy 27","Hwy 31"]},anchors:[...yi,...ki],highwayRoutes:Si,fireRadiusKm:6,geo:Mi},Li={baseAmplitude:22,baseFrequency:.0026,octaves:6,lacunarity:2,gain:.5,warpStrength:140,warpFrequency:.0045,ridgeAmplitude:26,ridgeFrequency:.006,ridgeOctaves:4,ridgeThreshold:.42,lowlandFlatten:.3,lakeMaxHeight:14,lakeDensityScale:.45,soften:16,mountainAmplitude:100,mountainFrequency:.0017,mountainOctaves:5,mountainGain:.5,mountainExponent:1.8,treeline:700,snowline:960,bandBlend:90,colorScree:9078658,colorSnow:15922683},Ai={id:"british-columbia",name:"British Columbia",tagline:"Free roam",blurb:"The whole province, with downtown Vancouver at real size, ten minutes across. Take radio jobs, string stunts through the canyons, and spend the pay on your helicopter.",available:!0,accent:"#4f86a8",glyph:"🏔️",imageUrl:"images/maps/BritishColumbia.webp",stats:{area:"944,735 km²",lakes:"20,000+ lakes"}},Ti={id:"british-columbia",country:"canada",card:Ai,region:$i,terrain:Li},Ei={id:"alberta",label:"Alberta",names:{lakes:["Lesser Slave Lake","Lake Athabasca","Cold Lake","Lac La Biche","Calling Lake","Utikuma Lake","Wabasca Lake","Peerless Lake","Winefred Lake","Christina Lake","Touchwood Lake","Gull Lake","Sturgeon Lake","Pigeon Lake"],communities:["Fort McMurray","Slave Lake","High Level","Grande Prairie","Peace River","Fox Creek","Whitecourt","Hinton","Edson","Lac La Biche","Athabasca","Fort Chipewyan","High Prairie","Manning","Valleyview","Swan Hills","Wabasca","Conklin","Rainbow Lake","Zama City","Red Earth Creek","Cold Lake","Fort Vermilion","Janvier"],highways:["Hwy 63","Hwy 88","Hwy 35","Hwy 43","Hwy 40","Hwy 881","Hwy 686","Hwy 2","Hwy 58","Hwy 813"]}},Ri={id:"alberta",name:"Alberta",tagline:"Boreal & foothills",blurb:"Alberta’s northern boreal and foothills: Fort McMurray, Slave Lake, the Peace country. Big seasons, fast crown runs through black spruce.",available:!1,accent:"#c2702f",glyph:"🏕️",imageUrl:"images/maps/Alberta.webp",stats:{area:"661,848 km²",lakes:"600+ lakes"}},zi={id:"alberta",country:"canada",card:Ri,region:Ei},Hi={id:"ontario",label:"Ontario",names:{lakes:["Lake Nipigon","Lake of the Woods","Lac Seul","Rainy Lake","Wabigoon Lake","Eagle Lake","Lake Abitibi","Lake Temagami","Lake Nipissing","Lake St. Joseph","Trout Lake","Lake Superior","Lake Timiskaming","Wabakimi Lake"],communities:["Thunder Bay","Kenora","Dryden","Sioux Lookout","Red Lake","Atikokan","Marathon","Wawa","Hearst","Kapuskasing","Cochrane","Timmins","Chapleau","Nipigon","Geraldton","Ear Falls","Nakina","Fort Frances","Ignace","Manitouwadge","Longlac","Moosonee","Terrace Bay","Greenstone"],highways:["Hwy 11","Hwy 17","Hwy 71","Hwy 72","Hwy 105","Hwy 599","Hwy 101","Hwy 144","Hwy 129","Hwy 61"]}},Fi={id:"ontario",name:"Ontario",tagline:"Shield & boreal",blurb:"Northern Ontario’s Canadian Shield: endless boreal forest and big cold lakes from Thunder Bay to the James Bay lowlands.",available:!1,accent:"#2f8f7a",glyph:"🛶",imageUrl:"images/maps/Ontario.webp",stats:{area:"1,076,395 km²",lakes:"250,000+ lakes"}},Ii={id:"ontario",country:"canada",card:Fi,region:Hi},Lr=[wi,Ti,zi,Ii],oa=new Map(Lr.map(e=>[e.id,e])),Oi="saskatchewan",Ar=()=>oa.get(Oi);function na(e){return e==="vancouver"&&(e="british-columbia"),(e?oa.get(e):void 0)??Ar()}function Hc(e){return na(e).region}function Fc(e){return na(e).terrain??Ar().terrain}function Ic(){return[...oa.keys()]}function Ni(){return Lr.map(e=>e.card)}const ia=24,Oa=2,Tr=new Set(["pilot","admin","administrator","moderator","mod","system","root","owner","staff","support","official","bucketmyfire","null","undefined","anonymous","anon"]),Pi=["fuck","shit","cunt","bitch","bastard","asshole","piss","whore","slut","nigger","nigga","faggot","retard","rape","nazi"],_i=8205,Bi=65039;function Di(e){return e<=31||e>=127&&e<=159||e===173||e===8203||e===8204||e===8206||e===8207||e>=8234&&e<=8238||e===8288||e===65279}const Ui=/[\p{L}\p{N} _.'-]/u,Wi=/\p{Extended_Pictographic}/u;function se(e){let t="";for(const a of(e??"").normalize("NFC"))Di(a.codePointAt(0)??0)||(t+=a);return t=t.replace(/\s+/g," ").trim(),t=Array.from(t).filter(a=>{const r=a.codePointAt(0)??0;return Ui.test(a)||Wi.test(a)||r===_i||r===Bi}).join(""),Array.from(t).slice(0,ia).join("")}function Er(e){return e.toLowerCase().replace(/[@4]/g,"a").replace(/[!1|]/g,"i").replace(/3/g,"e").replace(/0/g,"o").replace(/[$5]/g,"s").replace(/7/g,"t").replace(/8/g,"b").replace(/9/g,"g").replace(/[^a-z]/g,"")}function ji(e){const t=se(e);if(Array.from(t).length<Oa)return{ok:!1,value:t,reason:`At least ${Oa} characters.`};const a=Er((e??"").normalize("NFC"));return a.length===0?{ok:!0,value:t}:Tr.has(a)?{ok:!1,value:t,reason:"That name is reserved. Pick another."}:Pi.some(r=>a.includes(r))?{ok:!1,value:t,reason:"Keep it clean. Choose another name."}:{ok:!0,value:t}}function Rr(e){return Tr.has(Er(se(e)))}const ye=Ni().map(e=>({...e,imageUrl:e.imageUrl?"/"+e.imageUrl:void 0})),Ft="/images/heli/",te=[{id:"bell-205a1",name:"Bell 205A-1",tagline:"The trainer",blurb:"Single-engine Huey in firefighting livery. The forgiving one: stable and easy to place, but the slowest, with the smallest bucket (half the Black Hawk). Learn the slung-bucket feel here.",available:!0,accent:"#c4232c",glyph:"🚁",imageUrl:Ft+"Bell205A1.webp",specs:[{label:"Speed",value:.55},{label:"Agility",value:.85},{label:"Bucket",value:.5},{label:"Airframe",value:.6}]},{id:"bell-212",name:"Bell 212",tagline:"Twin-engine medium",blurb:"The Twin-Pac sister of the Huey: more power, a bigger belly, and a tougher airframe. A balanced step up from the 205: faster and carries more, still steady in the gusts off the lakes.",available:!0,unlockAfter:2,unlockJobs:5,cost:5e3,accent:"#d8a12a",glyph:"🚁",imageUrl:Ft+"Bell212.webp",specs:[{label:"Speed",value:.7},{label:"Agility",value:.62},{label:"Bucket",value:.75},{label:"Airframe",value:.75}]},{id:"uh-60",name:"UH-60 Black Hawk",tagline:"Supreme, a handful",blurb:"A big four-blade utility ship: the fastest, biggest tank (double the 205), and toughest airframe. But heavy and twitchy down low; all that momentum overshoots, so it takes a confident hand. Supreme range and payload for an experienced pilot.",available:!0,unlockAfter:5,unlockJobs:15,cost:15e3,accent:"#5b6b50",glyph:"🚁",imageUrl:Ft+"UH60.webp",specs:[{label:"Speed",value:.95},{label:"Agility",value:.4},{label:"Bucket",value:1},{label:"Airframe",value:.95}]}];function ne(e){return e.find(t=>t.available)??e[0]}function ke(e,t){return e.find(a=>a.id===t)}function Gi(){return vr().completed.length}function qi(){try{const e=new URLSearchParams(window.location.search);return e.has("qa")||e.has("unlockall")}catch{return!1}}function sa(e,t=Gi(),a=ta()){return e.available&&(qi()||t>=(e.unlockAfter??0)||Yi(e)===0||a.includes(e.id))}function Yi(e){return Math.max(0,(e.unlockJobs??0)-ra().jobs)}function zr(e){return e.cost??0}function Ki(e=ta()){return te.reduce((t,a)=>e.includes(a.id)?t+zr(a):t,0)}function Vi(){return Math.max(0,Ut()-Ki())}function Oc(e){if(!e.available)return{ok:!1,reason:"unavailable"};if(ta().includes(e.id))return{ok:!1,reason:"owned"};if(sa(e))return{ok:!1,reason:"free"};const a=zr(e);return a<=0?{ok:!1,reason:"priceless"}:Vi()<a?{ok:!1,reason:"funds"}:(tn(e.id),{ok:!0})}const Hr="bmf.profile.v1",Fr="bmf.heli.v1";function Ji(){let e=null;try{e=localStorage.getItem(Fr)}catch{}const t=e?ke(te,e):void 0;return t&&sa(t)?t.id:ne(te).id}function Nc(e){const t=Se();if(t)return vt({...t,heliId:e});try{localStorage.setItem(Fr,e)}catch{}}function Se(){let e=null;try{e=localStorage.getItem(Hr)}catch{return null}if(!e)return null;try{const t=JSON.parse(e),a=typeof t.name=="string"?se(t.name):"";if(!a)return null;const r=ke(ye,t.mapId),o=ke(te,t.heliId);return{name:a,mapId:r?.available?r.id:ne(ye).id,heliId:o&&sa(o)?o.id:ne(te).id}}catch{return null}}function Pc(){return Se()!==null}function vt(e){try{localStorage.setItem(Hr,JSON.stringify(e))}catch{}}const Ir="bmf.coldstart.v1";function _c(){try{return localStorage.getItem(Ir)==="1"}catch{return!1}}function Bc(){try{localStorage.setItem(Ir,"1")}catch{}}function la(e){let t=0;for(const a of e)Number.isFinite(a.at)&&a.at>t&&(t=a.at);return t}function xt(e,t){return{status:e.status,fromCache:e.fromCache,publishedAt:t,fetchedAt:e.fetchedAt}}function Ce(e){if(typeof e!="string"||!e)return 0;const t=e.trim(),a=/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(t),r=Date.parse(a?`${t.replace(" ","T")}Z`:t);return Number.isFinite(r)?r:0}function Xi(e,t){const r=Math.floor(e/36e5)*36e5,o=Math.max(0,Math.floor(Number.isFinite(t)?t:0)),n=[];for(let i=0;i<=o;i++)n.push(new Date(r+i*36e5).toISOString().replace(/\.000Z$/,"Z"));return n}function Zi(e){if(!Number.isFinite(e)||e<=0)return"Now";const t=Math.round(e);if(t<24)return`+${t} h`;const a=Math.floor(t/24),r=t%24;return r?`+${a} d ${r} h`:`+${a} d`}function Qi(e){if(typeof e!="string"||!e)return 0;const a=(/<Name>\s*(?:public:)?fwi_current\s*<\/Name>[\s\S]{0,600}?<Title>([\s\S]*?)<\/Title>/i.exec(e)?.[1]??"").trim(),r=/(\d{4}-\d{2}-\d{2})\s*$/.exec(a)??/(\d{4}-\d{2}-\d{2})/.exec(a);return r?Ce(r[1]):0}const es=6,da=8e3,ft=new Set(["BC","AB","SK","MB","ON","QC","NB","NS","PE","PEI","NL","NF","YT","NT","NU","PC"]);function wt(e){const t=(e||"").toUpperCase();return ft.has(t)?"CA":t==="MX"?"MX":t.length===2?"US":"OT"}const Or=[{id:"CA",label:"Canada"},{id:"US",label:"United States"},{id:"MX",label:"Mexico"},{id:"all",label:"All North America"}];function Nr(e){return Or.find(t=>t.id===e)?.label??"All"}function ts(e,t){return t==="all"?e:e.filter(a=>a.country===t)}function Pr(e,t){return t==="all"?e:e.filter(a=>a.country===t)}const as=864e5,_r={BC:"British Columbia",AB:"Alberta",SK:"Saskatchewan",MB:"Manitoba",ON:"Ontario",QC:"Quebec",NB:"New Brunswick",NS:"Nova Scotia",PE:"Prince Edward Island",PEI:"Prince Edward Island",NL:"Newfoundland and Labrador",NF:"Newfoundland and Labrador",YT:"Yukon",NT:"Northwest Territories",NU:"Nunavut",PC:"Parks Canada"};function Br(e){const t=(e||"").trim();if(t==="US"||t==="MX"||t==="all")return{country:t};if(t.startsWith("CA:")){const a=t.slice(3).toUpperCase();return ft.has(a)?{country:"CA",agency:a}:{country:"CA"}}return{country:"CA"}}function st(e){return e.country==="CA"&&e.agency?`CA:${e.agency}`:e.country}function rs(e){return e.country==="CA"&&e.agency?_r[e.agency]??e.agency:Nr(e.country)}function qt(e,t){const a=Pr(e,t.country);return t.agency?a.filter(r=>(r.agency||"").toUpperCase()===t.agency):a}function Dr(e,t){const a=ts(e,t.country);return t.agency?a.filter(r=>(r.agency||"").toUpperCase()===t.agency):a}function os(e){const t=new Set;for(const r of e.fires){const o=(r.agency||"").toUpperCase();ft.has(o)&&t.add(o)}const a=[{value:"CA",label:"Canada — all",group:"Canada"}];for(const r of ft)t.has(r)&&a.push({value:`CA:${r}`,label:_r[r]??r,group:"Canada"});return a.push({value:"US",label:"United States",group:"Other"}),a.push({value:"MX",label:"Mexico",group:"Other"}),a.push({value:"all",label:"All North America",group:"Other"}),a}function Na(e){const t={OC:0,BH:0,UC:0};for(const a of e)(a.stage==="OC"||a.stage==="BH"||a.stage==="UC")&&(t[a.stage]+=1);return t}function rt(e){return{scope:"down",label:e,active:null,byStage:null,reportedToday:null,areaBurnedHa:null,prepLevel:null,ytdTotal:null,ytdOut:null,hotspots:null,asOfMs:0}}function ns(e,t,a,r,o){const n=rs(e),i=t.meta.status==="live",s=a.meta.status==="live",d=!!r&&r.meta.status==="live",p=s?Ur(Dr(a.hotspots,e)):null;if(e.country==="US"||e.country==="MX")return s?{scope:"foreign",label:n,active:null,byStage:null,reportedToday:null,areaBurnedHa:null,prepLevel:null,ytdTotal:null,ytdOut:null,hotspots:p,asOfMs:a.meta.publishedAt}:rt(n);if(e.agency){if(!i)return s?{...rt(n),scope:"down",hotspots:p,asOfMs:a.meta.publishedAt}:rt(n);const g=qt(t.fires,e);return{scope:"ca-province",label:n,active:g.length,byStage:Na(g),reportedToday:g.filter(b=>b.at>0&&o-b.at<as).length,areaBurnedHa:null,prepLevel:null,ytdTotal:null,ytdOut:null,hotspots:p,asOfMs:g.reduce((b,u)=>u.at>b?u.at:b,0)||t.meta.publishedAt}}if(!d&&!i&&!s)return rt(n);const m=i?Pr(t.fires,e.country):[];return{scope:d||i?"ca-national":"down",label:n,active:i?m.length:d?r.activeFires:null,byStage:i?Na(m):null,reportedToday:d?r.firesToday:null,areaBurnedHa:d?r.areaBurnedHa:null,prepLevel:d&&r.prepLevel>0?r.prepLevel:null,ytdTotal:d?r.ytdTotal:null,ytdOut:d?r.ytdOut:null,hotspots:p,asOfMs:i?m.reduce((g,b)=>b.at>g?b.at:g,0)||t.meta.publishedAt:d?r.meta.publishedAt:0}}function H(e){const t=typeof e=="number"?e:typeof e=="string"?parseFloat(e):NaN;return Number.isFinite(t)?t:null}function is(e,t,a,r){const n=(a-e)*Math.PI/180,i=(r-t)*Math.PI/180,s=Math.sin(n/2)**2+Math.cos(e*Math.PI/180)*Math.cos(a*Math.PI/180)*Math.sin(i/2)**2;return 2*6371*Math.asin(Math.min(1,Math.sqrt(s)))}function ss(e){return e>=1e4?"extreme":e>=4e3?"high":e>=500?"moderate":"low"}function ls(e){const t=e,a=Array.isArray(t?.features)?t.features:[],r=[];for(const o of a){const n=o,i=n?.properties??{};let s=H(i.lat),d=H(i.lon);if((s==null||d==null)&&Array.isArray(n?.geometry?.coordinates)){const b=n.geometry.coordinates;d=d??H(b[0]),s=s??H(b[1])}if(s==null||d==null||s<-90||s>90||d<-180||d>180)continue;const p=Math.max(0,H(i.hfi)??0),m=Ce(i.rep_date),g=typeof i.agency=="string"?i.agency:"";if(r.push({lat:s,lon:d,hfi:p,severity:ss(p),at:m,agency:g,country:wt(g),props:i}),r.length>=da)break}return r}function Ur(e){const t=[];for(const a of e){let r=!1;for(const o of t)if(is(a.lat,a.lon,o.lat,o.lon)<=es){o.lat=(o.lat*o.n+a.lat)/(o.n+1),o.lon=(o.lon*o.n+a.lon)/(o.n+1),o.n+=1,r=!0;break}r||t.push({lat:a.lat,lon:a.lon,n:1})}return t.length}function ds(e,t){const a=ls(e);return{hotspots:a,fireCount:Ur(a),totalDetections:a.length,meta:xt(t,la(a))}}function cs(e){const t=String(e??"").trim().toUpperCase();return t==="OC"||t==="BH"||t==="UC"||t==="OUT"?t:"UNK"}function Wr(e){return e==="OC"||e==="BH"||e==="UC"}function Dc(e){const t=Number.isFinite(e)&&e>0?e:0;return Math.sqrt(t*1e4/Math.PI)}function ps(e){const t=e,a=Array.isArray(t?.features)?t.features:[],r=[];for(const o of a){const n=o,i=n?.properties??{};let s=H(i.field_latitude),d=H(i.field_longitude);if((s==null||d==null)&&Array.isArray(n?.geometry?.coordinates)){const b=n.geometry.coordinates;d=d??H(b[0]),s=s??H(b[1])}if(s==null||d==null||s<-90||s>90||d<-180||d>180)continue;const p=Ce(i.field_situation_report_date),m=typeof i.field_agency_code=="string"?i.field_agency_code:"",g=typeof i.field_system_fire_id=="string"&&i.field_system_fire_id||typeof i.field_agency_fire_id=="string"&&i.field_agency_fire_id||"";if(r.push({lat:s,lon:d,sizeHa:H(i.field_fire_size)??-1,stage:cs(i.field_stage_of_control_status),agency:m,country:wt(m),at:p,fireId:g,props:i}),r.length>=da)break}return r}function fs(e,t){const a=ps(e),r={OC:0,BH:0,UC:0,OUT:0,UNK:0};for(const o of a)r[o.stage]++;return{fires:a.filter(o=>Wr(o.stage)),out:a.filter(o=>o.stage==="OUT"),byStage:r,meta:xt(t,la(a))}}function hs(e,t){const a=e&&typeof e=="object"?e:{},r=a.sitrep&&typeof a.sitrep=="object"?a.sitrep:{},o=Math.max(0,H(a.fire_count)??0),n=Math.max(0,H(a.active_fires)??0),i=Ce(r.date);return{firesToday:Math.max(0,H(a.fires_today)??0),activeFires:n,ytdTotal:o,ytdOut:Math.max(0,o-n),areaBurnedHa:Math.max(0,H(a.area_burned)??0),prepLevel:Math.max(0,H(a.preparedness_level)??H(r.preparedness_level)??0),meta:xt(t,i)}}function ms(e,t){const a=bs(e);return{polys:a,meta:xt(t,la(a))}}function bs(e){const t=e,a=Array.isArray(t?.features)?t.features:[],r=[],o=n=>{const i=[];if(!Array.isArray(n))return i;for(const s of n){if(!Array.isArray(s))continue;const d=H(s[0]),p=H(s[1]);if(!(p==null||d==null||p<-90||p>90||d<-180||d>180)&&(i.push([p,d]),i.length>=4e3))break}return i};for(const n of a){const i=n,s=i?.geometry,d=i?.properties??{},p=Math.max(0,H(d.area)??0),m=Ce(d.lastdate),g=b=>{b.length>=3&&r.push({ring:b,areaHa:p,at:m})};if(s?.type==="Polygon"&&Array.isArray(s.coordinates))g(o(s.coordinates[0]));else if(s?.type==="MultiPolygon"&&Array.isArray(s.coordinates))for(const b of s.coordinates)Array.isArray(b)&&g(o(b[0]));if(r.length>=da)break}return r}function us(e,t,a){const r=e,o=Array.isArray(r?.features)?r.features:[],n=new Map;let i=0,s=0,d=0,p=!1;for(const b of o){const u=b?.properties??{},E=Ce(u.rep_date);if(!E)continue;if(E<t){p=!0;continue}const F=new Date(E).toISOString().slice(0,10),I=Math.max(0,H(u.frp)??0),M=n.get(F)??{count:0,frp:0};M.count+=1,I>M.frp&&(M.frp=I),n.set(F,M),(!i||E<i)&&(i=E),E>s&&(s=E),d++}if(!d)return null;const m=[...n.entries()].map(([b,u])=>({day:b,count:u.count,frp:u.frp})).sort((b,u)=>b.day<u.day?-1:1),g=o.length>=a&&!p;return{firstAt:i,lastAt:s,total:d,days:m,clipped:g}}const me="https://wnorrtfkfqrgipmggfwh.supabase.co".replace(/\/$/,""),Yt="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indub3JydGZrZnFyZ2lwbWdnZndoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA0OTk0MTUsImV4cCI6MjA5NjA3NTQxNX0.wq5FtsIJtYc4uUKCZGuOytbeZNSOsyEUTuTjpQa6W-A";function D(){return me.length>0&&Yt.length>0}const Pa="bmf.client.v1";function he(){try{let e=localStorage.getItem(Pa);return e||(e=_a(),localStorage.setItem(Pa,e)),e}catch{return _a()}}function _a(){try{if(typeof crypto<"u"&&"randomUUID"in crypto)return crypto.randomUUID()}catch{}return"c-"+Math.abs(gs(`${navigator.userAgent}|${performance.now()}`)).toString(36)+"-"+Date.now().toString(36)}function gs(e){let t=0;for(let a=0;a<e.length;a++)t=Math.imul(31,t)+e.charCodeAt(a)|0;return t}function Me(e){return{apikey:Yt,Authorization:`Bearer ${Yt}`,...e}}function be(e){const t=new AbortController,a=setTimeout(()=>t.abort(),e);return{signal:t.signal,done:()=>clearTimeout(a)}}function Ie(){return me}function yt(e){return Me(e)}async function Uc(e){if(!D())return!1;let t=se(e.pilot);(t.length<2||Rr(t))&&(t=`Pilot-${he().replace(/[^a-zA-Z0-9]/g,"").slice(0,5)||"0000"}`),t=t.slice(0,24);const a={p_pilot:t,p_mission_id:e.missionId.slice(0,40),p_score:Math.max(0,Math.min(1e6,Math.round(e.score))),p_time_s:e.timeS!==void 0&&isFinite(e.timeS)?Math.max(0,Math.round(e.timeS*10)/10):null,p_client_id:he()},r=be(8e3);try{return(await fetch(`${me}/rest/v1/rpc/submit_score`,{method:"POST",headers:Me({"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify(a),signal:r.signal})).ok}catch{return!1}finally{r.done()}}async function vs(e,t,a,r){if(!D())return!1;const o=(e??"").trim().toLowerCase();if(o.length<5||o.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(o))return!1;const n=a?se(a):"",i=(r??"").trim(),s={p_email:o,p_source:t.slice(0,24),p_pilot:n.length>=2&&!Rr(n)?n.slice(0,24):null,p_note:i?i.slice(0,2e3):null,p_client_id:he()},d=be(8e3);try{return(await fetch(`${me}/rest/v1/rpc/submit_lead`,{method:"POST",headers:Me({"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify(s),signal:d.signal})).ok}catch{return!1}finally{d.done()}}async function xs(e,t,a,r){if(!D())return!1;const o=(e??"").trim(),n=(t??"").trim(),i=(a??"").trim().toLowerCase(),s=(r??"").trim();if(o.length<1||n.length<1||i.length<5||i.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i))return!1;const d={p_name:o.slice(0,80),p_description:n.slice(0,2e3),p_email:i,p_phone:s?s.slice(0,32):null,p_client_id:he()},p=be(8e3);try{return(await fetch(`${me}/rest/v1/rpc/submit_contact`,{method:"POST",headers:Me({"Content-Type":"application/json",Prefer:"return=minimal"}),body:JSON.stringify(d),signal:p.signal})).ok}catch{return!1}finally{p.done()}}async function ws(e,t=25){if(!D())return{rows:[],total:0};const a=`mission_id=eq.${encodeURIComponent(e)}&order=score.desc,time_s.asc.nullslast&limit=${t}`,r=await jr(`/rest/v1/mission_best?${a}`);return{rows:r?.data??[],total:r?.total??r?.data?.length??0}}async function ys(e=50){if(!D())return{rows:[],total:0};const t=await jr(`/rest/v1/career_totals?order=total.desc&limit=${e}`);return{rows:t?.data??[],total:t?.total??t?.data?.length??0}}async function ks(e){if(!D())return null;const t=he(),a=await ca(`/rest/v1/mission_best?mission_id=eq.${encodeURIComponent(e)}&client_id=eq.${encodeURIComponent(t)}&limit=1`);if(!a||a.length===0)return null;const r=a[0],o=await ht(`/rest/v1/mission_best?mission_id=eq.${encodeURIComponent(e)}&score=gt.${r.score}`);if(o==null)return null;const n=await ht(`/rest/v1/mission_best?mission_id=eq.${encodeURIComponent(e)}`);return{rank:o+1,total:n??o+1,entry:r}}async function Ss(e){if(!D())return null;const t=e.trim();if(t.length<2)return null;const a=await ca(`/rest/v1/career_totals?pilot=eq.${encodeURIComponent(t)}&limit=1`);if(!a||a.length===0)return null;const r=a[0],o=await ht(`/rest/v1/career_totals?total=gt.${r.total}`);if(o==null)return null;const n=await ht("/rest/v1/career_totals");return{rank:o+1,total:n??o+1,entry:r}}async function Wc(e,t){if(!D())return!1;const a=e.trim();if(a.length<2)return!1;const r=t??he(),o=await ca(`/rest/v1/scores?select=pilot,client_id&pilot=ilike.${encodeURIComponent(a)}&limit=50`);if(!o)return!1;const n=a.toLowerCase();return o.some(i=>(i.pilot??"").trim().toLowerCase()===n&&i.client_id!==r)}async function ca(e){const t=be(8e3);try{const a=await fetch(`${me}${e}`,{headers:Me(),signal:t.signal});return a.ok?await a.json():null}catch{return null}finally{t.done()}}async function jr(e){const t=be(8e3);try{const a=await fetch(`${me}${e}`,{headers:Me({Prefer:"count=exact"}),signal:t.signal});return a.ok?{data:await a.json(),total:Gr(a.headers.get("content-range"))}:null}catch{return null}finally{t.done()}}async function ht(e){const t=e.includes("?")?"&":"?",a=be(8e3);try{const r=await fetch(`${me}${e}${t}limit=1`,{headers:Me({Prefer:"count=exact"}),signal:a.signal});return r.ok?Gr(r.headers.get("content-range")):null}catch{return null}finally{a.done()}}function Gr(e){if(!e)return null;const t=e.indexOf("/");if(t<0)return null;const a=parseInt(e.slice(t+1),10);return Number.isFinite(a)?a:null}const qr="bmf.livefire.country.v1";function Cs(){try{const e=localStorage.getItem(qr);if(e==="CA"||e==="US"||e==="MX"||e==="all")return e}catch{}return"CA"}function Ms(e){try{localStorage.setItem(qr,e)}catch{}}const Yr="bmf.livefire.region.v1";function $s(){try{const e=localStorage.getItem(Yr);if(e)return Br(e)}catch{}return{country:Cs()}}function Ls(e){try{localStorage.setItem(Yr,st(e))}catch{}Ms(e.country)}const As="https://cwfis.cfs.nrcan.gc.ca/geoserver/public/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=public:hotspots_last24hrs&outputFormat=application/json&srsName=EPSG:4326",Ts="https://api.ciffc.net/v1/dashboard/summary",Es="https://api.ciffc.net/v1/dashboard/fires",Rs="https://cwfis.cfs.nrcan.gc.ca/geoserver/public/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=public:m3_polygons_current&outputFormat=application/json&srsName=EPSG:4326&count=1500",Kr="https://cwfis.cfs.nrcan.gc.ca/geoserver/public/wms",zs="public:fwi";function Hs(e=Date.now()){return new Date(e).toISOString().slice(0,10)}const Fs=`${Kr}?service=WMS&version=1.3.0&request=GetCapabilities`,jc="https://geo.weather.gc.ca/geomet",Gc="RAQDPS.Sfc_PM2.5-WildfireSmokePlume",qc="PM2.5_1e-9to2.5e-7kgm3_RedGrey",Yc="grayscale(1) contrast(1.15) brightness(0.92)",Kt=[{label:"Low",color:"#5bbf7a",q:2,op:.28},{label:"Moderate",color:"#f0a531",q:9,op:.48},{label:"High",color:"#ff7a45",q:18,op:.64},{label:"Very High",color:"#ff5d4d",q:30,op:.78},{label:"Extreme",color:"#e23a2a",q:45,op:.9}],Vr='<StyledLayerDescriptor version="1.0.0" xmlns="http://www.opengis.net/sld"><NamedLayer><Name>public:fwi</Name><UserStyle><FeatureTypeStyle><Rule><RasterSymbolizer><Opacity>1</Opacity><ColorMap type="ramp"><ColorMapEntry color="#63d68a" quantity="0" opacity="0"/>'+Kt.map(e=>`<ColorMapEntry color="${e.color}" quantity="${e.q}" opacity="${e.op}"/>`).join("")+"</ColorMap></RasterSymbolizer></Rule></FeatureTypeStyle></UserStyle></NamedLayer></StyledLayerDescriptor>",Is="https://ies-ows.jrc.ec.europa.eu/gwis",Jr="ecmwf.fwi",Os=Vr.replace("public:fwi",Jr),Ns={lonMin:-141,latMin:40,lonMax:-50,latMax:84},Ps={lonMin:-180,latMin:-90,lonMax:180,latMax:90},Ba=85.0511287798066,Da=e=>e/180*20037508342789244e-9,Ua=e=>{const t=Math.max(-Ba,Math.min(Ba,e));return 6378137*Math.log(Math.tan(Math.PI/4+t*Math.PI/360))};function Wa(e,t,a,r){const o=Da(a.lonMin),n=Da(a.lonMax),i=Ua(a.latMin),s=Ua(a.latMax),d=Math.round(r.width*(s-i)/(n-o)),p=new URLSearchParams({service:"WMS",version:"1.1.1",request:"GetMap",layers:t,styles:"",format:"image/png",transparent:"true",srs:"EPSG:3857",bbox:`${o},${i},${n},${s}`,width:String(r.width),height:String(d)});return r.time&&p.set("time",r.time),r.sld&&p.set("sld_body",r.sld),`${e}?${p.toString()}`}function Kc(e,t,a){return D()?`${Ie()}/functions/v1/fwi-frame?src=${e}&day=${t}&w=${a}`:e==="cwfis"?Wa(Kr,zs,Ns,{time:t,sld:Vr,width:a}):Wa(Is,Jr,Ps,{time:t,sld:Os,width:a})}const _s="bmf.livefire.v3",Bs="bmf.livefire.summary.v1",Xr="bmf.livefire.reported.v2",Ds="bmf.livefire.perim.v1",ja="bmf.livefire.fwi.v1",kt=1800*1e3,Us=360*60*1e3,Ws=12e3,js=15e3;function Ga(){return!0}const Oe=e=>({status:e,fromCache:!1,publishedAt:0,fetchedAt:0});function Pe(e){const t=new AbortController,a=setTimeout(()=>t.abort(),e);return{signal:t.signal,done:()=>clearTimeout(a)}}function Gs(e){try{const t=localStorage.getItem(e);if(!t)return null;const a=JSON.parse(t);return typeof a?.fetchedAt!="number"||a.json==null?null:a}catch{return null}}function qs(e,t){try{localStorage.setItem(e,JSON.stringify(t))}catch{}}async function pa(e,t,a,r,o){const n=Gs(t),i=()=>n?{json:n.json,fetchedAt:n.fetchedAt,status:"live",fromCache:!0}:{json:null,fetchedAt:0,status:"unavailable",fromCache:!1};if(!o&&n&&Date.now()-n.fetchedAt<a)return i();const s=Pe(r);try{const d=await fetch(e,{signal:s.signal,headers:{Accept:"application/json"}});if(!d.ok)return i();const p=await d.json(),m=Date.now();return qs(t,{fetchedAt:m,json:p}),{json:p,fetchedAt:m,status:"live",fromCache:!1}}catch{return i()}finally{s.done()}}async function Ys(e={}){const t=r=>({hotspots:[],fireCount:0,totalDetections:0,meta:r}),a=await pa(As,_s,kt,Ws,!!e.force);return a.json==null?t(Oe("unavailable")):ds(a.json,{fetchedAt:a.fetchedAt,status:a.status,fromCache:a.fromCache})}async function Ks(e={}){const t=r=>({firesToday:0,activeFires:0,ytdTotal:0,ytdOut:0,areaBurnedHa:0,prepLevel:0,meta:r}),a=await pa(Ts,Bs,kt,8e3,!!e.force);return a.json==null?t(Oe("unavailable")):hs(a.json,{fetchedAt:a.fetchedAt,status:a.status,fromCache:a.fromCache})}function Vs(){try{const e=localStorage.getItem(Xr);if(!e)return null;const t=JSON.parse(e);return typeof t?.fetchedAt!="number"||!t.feed||!Array.isArray(t.feed.fires)||!Array.isArray(t.feed.out)||!t.feed.meta?null:t}catch{return null}}function It(e){return{...e.feed,meta:{...e.feed.meta,fromCache:!0,status:"live"}}}async function Js(e={}){const t=o=>({fires:[],out:[],byStage:{OC:0,BH:0,UC:0,OUT:0,UNK:0},meta:o});if(D()){const o=await al();if(o&&(o.fires.length||o.out.length))return o}const a=Vs();if(!e.force&&a&&Date.now()-a.fetchedAt<kt)return It(a);const r=Pe(js);try{const o=await fetch(Es,{signal:r.signal,headers:{Accept:"application/json"}});if(!o.ok)return a?It(a):t(Oe("unavailable"));const n=await o.json(),i=Date.now(),s=fs(n,{fetchedAt:i,status:"live",fromCache:!1});try{localStorage.setItem(Xr,JSON.stringify({fetchedAt:i,feed:s}))}catch{}return s}catch{return a?It(a):t(Oe("unavailable"))}finally{r.done()}}function Xs(e){const t=e.agency??"",a=e.reported_at&&Date.parse(e.reported_at)||0;return{lat:e.lat,lon:e.lon,sizeHa:typeof e.size_ha=="number"?e.size_ha:-1,stage:e.stage,agency:t,country:e.country||wt(t),at:Number.isFinite(a)?a:0,fireId:e.fire_id??"",props:e.props??{}}}function Zs(e){const t=e.agency??"",a=Date.parse(e.updated_at_src??e.discovered_at??"")||0;return{lat:e.lat,lon:e.lon,sizeHa:typeof e.size_ha=="number"?e.size_ha:-1,stage:e.stage||"UNK",agency:t,country:wt(t),at:Number.isFinite(a)?a:0,fireId:e.source_fire_id??"",props:e.props??{},source:e.source,name:e.name??void 0}}const Qs=new Set(["nl-ffa"]),Ot=1e3,el=24;function tl(e){const t=e?.split("/")[1]?.trim();if(!t||t==="*")return null;const a=Number(t);return Number.isFinite(a)?a:null}async function qa(e,t){const a=[];for(let r=0;r<el;r++){const o=r*Ot,n=Pe(8e3);try{const i=await fetch(`${Ie()}/rest/v1/${e}?${t}`,{headers:{...yt(),Range:`${o}-${o+Ot-1}`},signal:n.signal});if(!i.ok)return r===0?null:a;const s=await i.json();if(!Array.isArray(s))return r===0?null:a;a.push(...s);const d=tl(i.headers.get("Content-Range"));if((d!=null?a.length>=d:s.length<Ot)||s.length===0)return a}catch{return r===0?null:a}finally{n.done()}}return a}async function al(){const[e,t]=await Promise.all([qa("fires","select=fire_id,lat,lon,agency,country,stage,size_ha,props,reported_at&stage=in.(OC,BH,UC,OUT)&order=size_ha.desc.nullslast,fire_id.asc"),qa("provincial_fires","select=source,source_fire_id,agency,name,lat,lon,stage,size_ha,props,discovered_at,updated_at_src&order=size_ha.desc.nullslast,source.asc,source_fire_id.asc")]),a=(t??[]).filter(d=>!Qs.has(d.source)).map(Zs);if((e==null||e.length===0)&&a.length===0)return null;const r=new Set(a.map(d=>d.agency.toUpperCase()).filter(Boolean)),o=(e??[]).map(Xs).filter(d=>!r.has(d.agency.toUpperCase())),n=[...a,...o],i={OC:0,BH:0,UC:0,OUT:0,UNK:0};let s=0;for(const d of n)i[d.stage]++,d.at>s&&(s=d.at);return{fires:n.filter(d=>Wr(d.stage)),out:n.filter(d=>d.stage==="OUT"),byStage:i,meta:{status:"live",fromCache:!1,publishedAt:s,fetchedAt:Date.now()}}}async function rl(e,t){if(!D()||!e)return null;const a="select=stage,size_ha,reported_at,observed_at&order=observed_at.asc&limit=500",r=t?`${Ie()}/rest/v1/provincial_fire_snapshots?source=eq.${encodeURIComponent(t)}&source_fire_id=eq.${encodeURIComponent(e)}&${a}`:`${Ie()}/rest/v1/fire_snapshots?fire_id=eq.${encodeURIComponent(e)}&${a}`,o=Pe(8e3);try{const n=await fetch(r,{headers:yt(),signal:o.signal});if(!n.ok)return null;const i=await n.json();return Array.isArray(i)?i.map(s=>({stage:s.stage,sizeHa:typeof s.size_ha=="number"?s.size_ha:-1,reportedAt:s.reported_at&&Date.parse(s.reported_at)||0,observedAt:Date.parse(s.observed_at)||0})):null}catch{return null}finally{o.done()}}const ol="https://cwfis.cfs.nrcan.gc.ca/geoserver/public/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=public:hotspots&outputFormat=application/json&srsName=EPSG:4326&propertyName=rep_date,frp&sortBy=rep_date+D",Ya=3e3,nl=10;async function il(e,t,a=Date.now()){if(!Number.isFinite(e)||!Number.isFinite(t))return null;const r=nl/111,o=r/Math.max(.2,Math.cos(e*Math.PI/180)),n=`${(e-r).toFixed(4)},${(t-o).toFixed(4)},${(e+r).toFixed(4)},${(t+o).toFixed(4)},urn:ogc:def:crs:EPSG::4326`,i=`${ol}&count=${Ya}&bbox=${encodeURIComponent(n)}`,s=Pe(12e3);try{const d=await fetch(i,{signal:s.signal,headers:{Accept:"application/json"}});return d.ok?us(await d.json(),Date.UTC(new Date(a).getUTCFullYear(),0,1),Ya):null}catch{return null}finally{s.done()}}async function sl(e={}){const t=await pa(Rs,Ds,kt,15e3,!!e.force);return t.json==null?{polys:[],meta:Oe("unavailable")}:ms(t.json,{fetchedAt:t.fetchedAt,status:t.status,fromCache:t.fromCache})}async function ll(e={}){let t=null;try{const r=localStorage.getItem(ja);if(r){const o=JSON.parse(r);typeof o?.fetchedAt=="number"&&typeof o?.publishedAt=="number"&&(t=o)}}catch{}if(!e.force&&t&&Date.now()-t.fetchedAt<Us)return{status:"live",fromCache:!0,publishedAt:t.publishedAt,fetchedAt:t.fetchedAt};const a=Pe(15e3);try{const r=await fetch(Fs,{signal:a.signal});if(!r.ok)throw new Error("caps");const o=await r.text(),n=Qi(o),i=Date.now();try{localStorage.setItem(ja,JSON.stringify({fetchedAt:i,publishedAt:n}))}catch{}return{status:"live",fromCache:!1,publishedAt:n,fetchedAt:i}}catch{return t?{status:"live",fromCache:!0,publishedAt:t.publishedAt,fetchedAt:t.fetchedAt}:Oe("unavailable")}finally{a.done()}}function Vt(e){return Math.round(Number.isFinite(e)?e:0).toLocaleString()}function Nt(e){const t=Number.isFinite(e)?Math.max(0,e):0;return t>=1e6?`${(t/1e6).toFixed(1)}M ha`:t>=1e5?`${Math.round(t/1e3)}k ha`:t>=1e4?`${(t/1e3).toFixed(1)}k ha`:`${Vt(t)} ha`}const ee={title:"Live wildfires",bannerSummary:e=>`${Vt(e.activeFires)} active ${e.activeFires===1?"fire":"fires"} · ${Nt(e.areaBurnedHa)} burned this year`,bannerActiveAndArea:(e,t)=>`${Vt(e)} active ${e===1?"fire":"fires"} · ${Nt(t)} burned this year`,bannerSub:(e,t)=>`${e.toLocaleString()} active ${e===1?"fire":"fires"} in ${t}`,bannerQuiet:e=>`No active fires in ${e}`,bannerLoading:"Loading the live fire map…",bannerOffline:"Tap to open the fire map",overlayTitle:"Live fire map",head:(e,t)=>`${e.toLocaleString()} active ${e===1?"fire":"fires"} · ${t}`,subStats:(e,t)=>`${e.toLocaleString()} satellite detections · ${t||"last 24h"}`,layers:{reported:"Active fires",out:"Out fires",hotspots:"Hotspots",perimeters:"Burn area",fwi:"Fire weather",smoke:"Smoke"},layerHint:{reported:"Agency-reported fires, sized by area & coloured by stage of control",out:"Fires reported out (extinguished) this year",hotspots:"Raw satellite heat detections, last 24 hours",perimeters:"Satellite-mapped burn footprints",fwi:"Fire Weather Index: worldwide forecast (CWFIS over Canada, GWIS globally)",smoke:"Surface-smoke forecast (ECCC FireWork). Drag the timeline to see it move"},stat:{today:"Reported today",active:"Active",out:"Out",total:"Total",area:"Area burned",prep:"Prep level"},prepLevel:e=>e>0?`Level ${e}`:"—",strip:{active:"Active fires",today:"Reported today",area:"Burned this year",season:(e,t,a,r)=>`Out ${e} · Total ${t} · ${a}${r?` · ${r}`:""}`,caOnly:"Season totals are Canada only",down:"Live totals unavailable",na:"Data not available",activeLabel:"active",todayLabel:"today",areaLabel:"burned ’yr",prepLabel:"prep",detections:e=>`${e.toLocaleString()} ${e===1?"fire":"fires"} · satellite`,detectionsLabel:"detected"},tiers:{fires:"Fires",weather:"Weather"},tierScope:{fires:"",weather:"Canada"},disabledReason:{weather:"Canada only"},console:{liveTag:"Live",burningLabel:e=>e===1?"fire burning now":"fires burning now",burningIn:e=>`in ${e}`,stage:{OC:"out of control",BH:"being held",UC:"under control"},areaLabel:"burned this year",prepLabel:"national prep level",todayLabel:"reported today",railTitle:"What to watch",railSub:"Ranked by size, stage and distance to the nearest town",railNote:"Our reading of public CIFFC data. Not an official assessment, and not an evacuation notice.",railEmpty:"No active fires in view.",railBtn:"What to watch",near:(e,t)=>`${e<1?"<1":Math.round(e)} km from ${t}`,sizeUnknown:"Size not reported",unnamed:"Unnamed fire",basemap:{satellite:"Satellite map",console:"Dark map",daylight:"Daylight map"},keyTitle:"Reading the map",keySize:"Mark size = area burned",keyOc:"Out of control",keyBh:"Being held",keyUc:"Under control"},layersBtn:"Layers",fireWxBtn:"Fire weather",sourcesBtn:"Data sources",legendTitle:"Legend",layersTitle:"Map layers",layersSub:"Choose what the map draws",stageGloss:"Being held = not expected to grow under current conditions",sub:"Satellite-detected · last 24 hours",hint:"Tap a fire for its full detail",emptyTitle:"No active fires",emptyBody:"Nothing detected on the last satellite pass.",offlineTitle:"Live data unavailable",offlineBody:"Couldn’t reach the fire service. Check your connection and tap Refresh.",refresh:"Refresh",detail:"Fire detail",fireSize:e=>e>=0?Nt(e):"Size unknown",coords:(e,t)=>`${Math.abs(e).toFixed(3)}°${e>=0?"N":"S"}, ${Math.abs(t).toFixed(3)}°${t>=0?"E":"W"}`},dl={OC:"Out of control",BH:"Being held",UC:"Under control",OUT:"Out",UNK:"Unknown"};function Ve(e){const t=String(e??"").trim().toUpperCase();return dl[t]??"Unknown"}const cl={OC:"fstage oc",BH:"fstage bh",UC:"fstage uc",OUT:"fstage out",UNK:"fstage out"};function Zr(e){return cl[e]??"badge"}const Qr=[{stage:"OC",label:"Out of control"},{stage:"BH",label:"Being held"},{stage:"UC",label:"Under control"},{stage:"OUT",label:"Out"}];function pl(e){return Qr.findIndex(t=>t.stage===e)}function fl(e){switch(e){case"OC":return"Spreading — not yet contained.";case"BH":return"Holding at its current size.";case"UC":return"Contained — crews mopping up.";case"OUT":return"Extinguished.";default:return"Stage not reported."}}const hl={low:"Low",moderate:"Moderate",high:"High",extreme:"Extreme"};function eo(e){return hl[e]}const ml={low:"badge",moderate:"badge",high:"badge fire",extreme:"badge fire"};function bl(e){return ml[e]}function fa(e,t=Date.now()){if(!e||e<=0)return"";const a=Math.max(0,Math.round((t-e)/6e4));if(a<1)return"just now";if(a<60)return`${a}m ago`;const r=Math.round(a/60);return r<36?`${r}h ago`:`${Math.round(r/24)}d ago`}function to(e,t=Date.now()){return!e||e<=0?"publish time unknown":t-e<2160*60*1e3?`updated ${fa(e,t)}`:`as of ${new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric"})}`}function ao(e){return e.status==="disabled"?"Turned off":e.status==="unavailable"?"Unavailable: couldn’t reach the source":`${e.fromCache?"Cached":"Live"} · ${to(e.publishedAt)}`}function ul(e){return e.status==="disabled"?"off":e.status==="unavailable"?"down":e.fromCache?"cache":"live"}const Ka={reported:{label:"Active fires",what:"Agency-reported fires, stage of control + size — CIFFC",url:"https://ciffc.net"},hotspots:{label:"Satellite hotspots",what:"Last-24h thermal detections — CWFIS (NRCan)",url:"https://cwfis.cfs.nrcan.gc.ca"},perimeters:{label:"Burn area",what:"Satellite-mapped fire footprints — CWFIS M3",url:"https://cwfis.cfs.nrcan.gc.ca"},fwi:{label:"Fire weather",what:"Fire Weather Index FORECAST — CWFIS over Canada, GWIS (EC JRC) worldwide",url:"https://gwis.jrc.ec.europa.eu"},smoke:{label:"Smoke forecast",what:"Surface PM2.5 wildfire-smoke FORECAST — ECCC FireWork",url:"https://eccc-msc.github.io/open-data/msc-data/nwp_raqdps-fw/readme_raqdps-fw_en/"},summary:{label:"National totals",what:"Year-to-date national summary, CIFFC",url:"https://ciffc.net"}};function ro(e){const t=Date.parse(e);return Number.isFinite(t)?new Date(t).toLocaleString(void 0,{weekday:"short",hour:"numeric"}):"—"}function gl(e){return e?`Forecast · ${ro(e)}`:"Forecast"}function vl(e,t){return e.status!=="live"?ao(e):t?`Forecast · ${t}`:"Forecast"}const oo="A window onto real data, not an emergency tool. Always follow official sources and local authorities.",Va={label:"Saskatchewan (SPSA) active fire map",url:"https://gisappl.saskatchewan.ca/Html5Ext/?viewer=wfmpublic"};function Jt(e){Ye();const t=e.size??56,a=e.variant==="warm",r=e.variant==="accent",o=a?l.warmStroke:r?l.accentSoft:l.strokeStrong,n=a?l.warmGlass:l.glass,i=a?l.warm:l.accent,s=we("button",{width:`${t}px`,height:`${t}px`,display:"flex",alignItems:"center",justifyContent:"center",borderRadius:$.round,background:n,border:`1px solid ${o}`,color:a?l.warm:l.text,fontFamily:l.font,fontSize:`${Math.round(t*.42)}px`,fontWeight:k.semibold,boxShadow:l.shadowBtn,cursor:"pointer",userSelect:"none",touchAction:"none",transition:ct()?"background 0.15s ease, border-color 0.15s ease":"transform 0.12s ease, background 0.15s ease, border-color 0.15s ease"},e.glyph);return s.type="button",s.className="bmf-kit",s.style.setProperty("--bmf-ring",o),Z(s),e.title&&(s.title=e.title,s.setAttribute("aria-label",e.title)),s.addEventListener("pointerenter",()=>{ct()||(s.style.transform="translateY(-1px)"),s.style.borderColor=i}),s.addEventListener("pointerleave",()=>{s.style.transform="none",s.style.borderColor=o}),s.addEventListener("click",()=>e.onClick?.()),{el:s,setActive:d=>{s.style.borderColor=d?i:o,s.style.color=d?i:a?l.warm:l.text},setGlyph:d=>s.textContent=d}}const xl='button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';function Ja(e){return Array.from(e.querySelectorAll(xl)).filter(t=>!t.hasAttribute("disabled")&&t.offsetParent!==null)}function ha(e={}){Ye();const t=e.dismissable!==!1,a=ct(),r=[];e.onClose&&r.push(e.onClose);const o=Go(),n=c({position:"relative",display:"flex",flexDirection:"column",width:"100%",maxWidth:e.width??"520px",maxHeight:"88vh",background:l.cardGlass,border:`1px solid ${l.stroke}`,borderRadius:$.xl,boxShadow:l.shadowCard,overflow:"hidden"});if(Z(n),a||(n.style.animation="bmf-kit-in 0.28s ease both"),e.title||t){const b=c({display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",padding:"16px 16px 12px"});if(b.appendChild(we("h2",{margin:"0",fontSize:x.display,fontWeight:k.heavy,color:l.text},e.title??"")),t){const u=Jt({glyph:"✕",size:36,title:"Close",onClick:()=>m()});b.appendChild(u.el)}n.appendChild(b)}const i=c({padding:"0 16px 4px",overflowY:"auto",flex:"1 1 auto"});i.className="bmf-kit-scroll",n.appendChild(i);const s=c({display:"flex",justifyContent:"flex-end",gap:"10px",padding:"14px 16px 16px"});n.appendChild(s),o.appendChild(n);const d=document.activeElement;document.body.appendChild(o);let p=!1;const m=()=>{if(!p){p=!0,document.removeEventListener("keydown",g,!0),o.remove(),d?.focus?.();for(const b of r)b()}},g=b=>{if(b.key==="Escape"&&t){b.stopPropagation(),m();return}if(b.key==="Tab"){const u=Ja(n);if(u.length===0)return;const E=u[0],F=u[u.length-1],I=document.activeElement;b.shiftKey&&I===E?(b.preventDefault(),F.focus()):!b.shiftKey&&I===F&&(b.preventDefault(),E.focus())}};return document.addEventListener("keydown",g,!0),t&&o.addEventListener("pointerdown",b=>{b.target===o&&m()}),requestAnimationFrame(()=>{(Ja(n)[0]??n).focus?.()}),{el:o,card:n,body:i,footer:s,close:m,onClose:b=>r.push(b)}}const ma=[{key:"home",label:"Home",href:"/"},{key:"campaign",label:"Play",href:"/campaign/"},{key:"halloffame",label:"Fireline",href:"/fireline/"},{key:"map",label:"Map",href:"/?map"},{key:"shop",label:"Shop",href:"/shop/"}];function h(e){return String(e).replace(/[&<>"']/g,t=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[t])}const no='<svg class="flame" viewBox="0 0 149.7 184.72"><polygon points="149.7 134.09 74.92 184.72 0 134.31 .57 108.82 74.83 158.71 148.67 108.67 149.7 134.09"/><path d="M73.06,58.25c-18.59,21.04-34.35,33.63-22.6,64.65-21.97-11.26-29.05-37.71-17.05-59.08C46.45,40.59,68.12,28.39,69.08,0c16.8,18.38,20.62,39.42,3.98,58.25Z"/><path d="M78.83,107.06c-5.97,5.58-8.3,13.06-8.78,21.51-10.73-8.26-13.63-23.66-5.17-35.08,13.99-18.88,30.5-27.51,32.95-51.73,22.16,26.58,26.3,62.23-2.1,82.13,1.38-11.22,2.02-20.02-3.9-28.97l-12.99,12.14Z"/></svg>',We={home:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/></svg>',campaign:'<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>',halloffame:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',map:'<svg class="flame" viewBox="-0.3 -7.7 144 144" aria-hidden="true"><path d="M73.06,58.25c-18.59,21.04-34.35,33.63-22.6,64.65-21.97-11.26-29.05-37.71-17.05-59.08C46.45,40.59,68.12,28.39,69.08,0c16.8,18.38,20.62,39.42,3.98,58.25Z"/><path d="M78.83,107.06c-5.97,5.58-8.3,13.06-8.78,21.51-10.73-8.26-13.63-23.66-5.17-35.08,13.99-18.88,30.5-27.51,32.95-51.73,22.16,26.58,26.3,62.23-2.1,82.13,1.38-11.22,2.02-20.02-3.9-28.97l-12.99,12.14Z"/></svg>',shop:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>'},io=e=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${e}</svg>`,wl=io('<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>'),yl=io('<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>');function kl(e=""){const t=ma.filter(a=>a.key!=="shop").map(a=>{const r=a.key===e?' aria-current="page"':"";return`<a class="fhome-nav-a" href="${a.href}"${r}>${a.label}</a>`}).join("");return`<a class="fhome-brand" href="/" aria-label="Bucket My Fire, home"><span class="bmk">${no}</span><b>Bucket My Fire</b></a><nav class="fhome-nav" aria-label="Primary">${t}</nav>`}function Sl({active:e="",actions:t="app"}={}){const a=ma.find(i=>i.key==="shop"),r=e==="shop"?' aria-current="page"':"",o=a?`<a class="fhome-shop" href="${a.href}"${r}>Shop</a>`:"",n=t==="app"?`<button class="iconbtn" data-front="board" type="button" aria-label="Leaderboard">${wl}</button><button class="iconbtn" data-front="settings" type="button" aria-label="Settings">${yl}</button>`:t==="play"?'<a class="fhome-cta" href="/campaign/">Fight the fire</a>':"";return'<header class="fhome-bar">'+kl(e)+'<span class="fhome-grow"></span>'+o+n+"</header>"}function so(e=""){const t=ma.find(r=>r.key==="shop");return'<nav class="fd-tabbar" aria-label="Primary">'+[{key:"home",label:"Home",href:"/",icon:We.home},{key:"campaign",label:"Play",href:"/campaign/",icon:We.campaign},{key:"map",label:"Map",href:"/?map",icon:We.map},{key:"halloffame",label:"Fireline",href:"/fireline/",icon:We.halloffame},{key:"shop",label:"Shop",href:t?t.href:"/",icon:We.shop}].map(r=>{const o=r.key===e?' aria-current="page"':"";return`<a class="fd-tab" href="${r.href}"${o}>${r.icon}<span>${r.label}</span></a>`}).join("")+"</nav>"}function Cl(){return`<a class="site-foot-brand" href="/" aria-label="Bucket My Fire, home"><span class="site-foot-mark">${no}</span><b>Bucket My Fire</b></a>`}function Vc(e){return`<nav class="site-crumbs" aria-label="Breadcrumb">${e.map(a=>a.href?`<a href="${a.href}">${h(a.label)}</a>`:`<span aria-current="page">${h(a.label)}</span>`).join('<span class="site-crumb-sep" aria-hidden="true">/</span>')}</nav>`}function Ml(){if(typeof document>"u"||document.getElementById("site-nav-css"))return;const e=document.createElement("style");e.id="site-nav-css",e.textContent=$l,document.head.appendChild(e)}const $l=`
/* ── Sticky top appbar ───────────────────────────────────────────────────────── */
.fhome-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 10px; min-height: 56px;
  max-width: 1080px; margin: 0 auto;
  /* viewport-fit=cover lets content render INTO the notch — pad the top by the safe-area inset (the
     bottom tab bar already does its own inset) so the sticky bar's frosted fill covers the status bar /
     Dynamic Island instead of letting the page bleed through above it. Right inset for a landscape notch. */
  padding: calc(10px + env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 10px max(14px, env(safe-area-inset-left));
  background: linear-gradient(180deg, rgba(7,10,13,0.92), rgba(7,10,13,0.4)); backdrop-filter: blur(10px) saturate(120%);
  -webkit-backdrop-filter: blur(10px) saturate(120%); border-bottom: 1px solid var(--hair); }
.fhome-brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--text); }
.fhome-brand .bmk { width: 30px; height: 30px; flex: 0 0 auto; display: grid; place-items: center; }
.fhome-brand .bmk .flame { width: auto; height: 28px; fill: url(#flameGrad); }
.fhome-brand b { font-family: var(--mono); font-weight: var(--fw-heavy); font-size: 13px; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; }
/* Keep the wordmark next to the mark at every width (the icon + wordmark IS the logo lockup); just
   tighten it on the narrowest phones so it never crowds the right-hand actions. */
@media (max-width: 400px) { .fhome-brand b { font-size: 11.5px; letter-spacing: .1em; } }
.fhome-grow { flex: 1; }
.fhome-nav { display: none; align-items: center; gap: 2px; }
@media (min-width: 760px) { .fhome-nav { display: inline-flex; } }
.fhome-nav-a { text-decoration: none; color: var(--dim); font-family: var(--mono); font-size: 11px; letter-spacing: .12em;
  text-transform: uppercase; font-weight: var(--fw-bold); padding: 10px 11px; min-height: 44px; display: inline-flex; align-items: center; }
.fhome-nav-a:hover { color: var(--ember-hi); }
.fhome-nav-a[aria-current="page"] { color: var(--text); }
/* Shop pill — right side of the desktop appbar, beside the action buttons. */
.fhome-shop { display: none; align-items: center; min-height: 36px; padding: 0 14px; border-radius: var(--r-lg);
  text-decoration: none; font-family: var(--mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase;
  font-weight: var(--fw-bold); color: var(--ember-hi); border: 1px solid color-mix(in srgb, var(--ember-hi) 35%, transparent); }
@media (min-width: 760px) { .fhome-shop { display: inline-flex; } }
.fhome-shop:hover { color: #fff; background: color-mix(in srgb, var(--ember-hi) 18%, transparent); }
/* "Fight the fire" CTA (static pages with no game bundle). */
.fhome-cta { display: inline-flex; align-items: center; min-height: 40px; padding: 0 16px; border-radius: var(--r-lg);
  text-decoration: none; font-family: var(--mono); font-size: 11px; letter-spacing: .12em; text-transform: uppercase;
  font-weight: var(--fw-heavy); color: var(--cta-ink); background: var(--cta); box-shadow: 0 1px 0 rgba(255,255,255,0.4) inset, 0 8px 20px var(--cta-glow); }
.fhome-cta:hover { color: var(--cta-ink); filter: brightness(1.05); }

/* ── Footer brand lockup (mini icon + wordmark) — shared by the front-door .fd-foot and the static
   .fn-foot, so every footer wears the same logo lockup as the appbar. Each footer is a wrapping flex
   row; the lockup is the last item (order 3), pushed to the right with margin-left:auto and sitting on
   the same bottom line as the policy links (align-self bottom; the front door re-centres it). ─────── */
.site-foot-brand { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; color: var(--text-subtle); margin: 0 0 0 auto; order: 3; align-self: end; }
.site-foot-mark { width: 20px; height: 22px; flex: 0 0 auto; display: grid; place-items: center; }
.site-foot-mark .flame { width: auto; height: 20px; fill: url(#flameGrad); }
.site-foot-brand b { font-family: var(--mono); font-weight: var(--fw-heavy); font-size: 11px; letter-spacing: .14em; text-transform: uppercase; }
.site-foot-brand:hover b { color: var(--ember-hi); }

/* ── Breadcrumb trail (below the appbar on pages with a hierarchy) ─────────────── */
.site-crumbs { font-family: var(--mono); font-size: var(--fs-meta); letter-spacing: .06em; color: var(--dim); margin: 0 0 18px; }
.site-crumbs a { color: var(--dim); text-decoration: none; }
.site-crumbs a:hover { color: var(--ember-hi); }
.site-crumbs span[aria-current="page"] { color: var(--text-subtle); }
.site-crumb-sep { opacity: .5; margin: 0 6px; }

/* ── Mobile bottom tab bar ────────────────────────────────────────────────────── */
.fd-tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; display: grid; grid-template-columns: repeat(5, 1fr);
  background: linear-gradient(180deg, rgba(7,10,13,0.86), rgba(7,10,13,0.98)); backdrop-filter: blur(12px) saturate(120%);
  -webkit-backdrop-filter: blur(12px) saturate(120%); border-top: 1px solid var(--hair); padding-bottom: env(safe-area-inset-bottom); }
@media (min-width: 760px) { .fd-tabbar { display: none; } }
.fd-tab { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; padding: 9px 4px 8px;
  text-decoration: none; color: var(--dim); min-height: 56px; }
.fd-tab svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linecap: round; stroke-linejoin: round; }
/* The Map glyph is the brand flame (a fill shape, not a Lucide stroke icon) — fill it instead of stroking. */
.fd-tab .flame { fill: currentColor; stroke: none; transform-box: fill-box; transform-origin: 50% 100%;
  animation: fd-flame-flicker 1.7s ease-in-out infinite; will-change: transform, opacity; }
/* A live flame: flicker from the base — gentle squash/lean/glow, transform+opacity only (no layout). */
@keyframes fd-flame-flicker {
  0%, 100% { transform: scale(1) skewX(0deg); opacity: 1; }
  20%      { transform: scale(1.05, 1.1) skewX(-2deg); opacity: 0.9; }
  45%      { transform: scale(0.97, 1.04) skewX(1.5deg); opacity: 1; }
  70%      { transform: scale(1.04, 1.07) skewX(-1deg); opacity: 0.94; }
}
@media (prefers-reduced-motion: reduce) { .fd-tab .flame { animation: none; } }
.fd-tab span { font-family: var(--mono); font-size: 9px; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; }
/* On the narrowest phones the 5-col bar squeezes each cell hard — shrink the label a hair so the longest
   word ("Fireline") stays on ONE line instead of wrapping the icon out of alignment. */
@media (max-width: 360px) { .fd-tab span { font-size: 8px; letter-spacing: .03em; } .fd-tab { padding-left: 2px; padding-right: 2px; } }
.fd-tab[aria-current="page"] { color: var(--ember-hi); }
/* Clear the fixed tab bar on static pages (blog/legal use body.fn). The front door pads its own column. */
@media (max-width: 759px) { body.fn { padding-bottom: calc(72px + env(safe-area-inset-bottom)); } }

/* ── Page title card "hero" — the ONE first-card / page-title standard, shared by the front-door first
   cards (Home dossier, Prepare checklist head) AND the blog + legal page titles. Every
   one leads with the same anatomy: an eyebrow, a headline, and a sub, with an optional lead slot
   (brand glyph / helmet / progress ring) and an optional trailing slot (rank pill / chevron). ─── */
.fd-hero { display: flex; align-items: center; gap: 14px; width: 100%; text-align: left; }
.fd-hero-lead { flex: 0 0 auto; display: grid; place-items: center; }
.fd-hero-main { flex: 1 1 auto; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
.fd-hero-eyebrow { margin: 0; font-family: var(--mono); font-size: var(--fs-label); letter-spacing: .28em; text-transform: uppercase; color: var(--menu); font-weight: var(--fw-bold); }
.fd-hero-head { margin: 0; font-size: clamp(24px, 3.6vw, 36px); font-weight: var(--fw-black); line-height: 1.08; letter-spacing: .01em; color: #fff; text-wrap: balance; }
.fd-hero-sub { margin: 0; font-size: clamp(13.5px, 1.5vw, 15.5px); line-height: 1.5; color: var(--text-subtle); max-width: 56ch; text-wrap: pretty; }
.fd-hero-sub b { color: var(--menu); font-weight: var(--fw-bold); }
.fd-hero-trail { flex: 0 0 auto; margin-left: auto; align-self: flex-start; display: inline-flex; align-items: center; gap: 8px; }
`;function Jc(e){return so(e)}function Xc(){return'<footer class="fd-foot"><p class="fd-disclaimer">A window onto real data, not an emergency tool. Always follow official sources and local authorities.</p><div class="fd-foot-links"><button type="button" class="fd-foot-contact" data-front="contact">Contact</button><a href="/privacy.html" data-front="legal" data-legal="privacy">Privacy</a><a href="/terms.html" data-front="legal" data-legal="terms">Terms</a></div>'+Cl()+"</footer>"}function Zc(){if(Ll(),document.getElementById("fd-shell-css"))return;const e=document.createElement("style");e.id="fd-shell-css",e.textContent=zl,document.head.appendChild(e)}function Ll(){if(document.getElementById("fd-shell-defs"))return;const e=document.createElementNS("http://www.w3.org/2000/svg","svg");e.id="fd-shell-defs",e.setAttribute("aria-hidden","true"),e.setAttribute("focusable","false"),e.style.cssText="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none",e.innerHTML='<defs><filter id="fd-liquid-glass" x="-30%" y="-30%" width="160%" height="160%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.008 0.013" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="38" xChannelSelector="R" yChannelSelector="G"/></filter><filter id="fd-lens" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.42 0.44" numOctaves="1" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.4" xChannelSelector="R" yChannelSelector="G"/></filter></defs>',(document.body||document.documentElement).appendChild(e)}function Al(){try{const e=localStorage.getItem("bmf.profile.v1");return e?se(JSON.parse(e).name??""):""}catch{return""}}function Tl(){const e=ha({title:"Work with us",width:"440px"});e.body.innerHTML='<form class="fd-cform" novalidate><p class="fd-cform-lead">We build software, sites, and live-data tools. Like this one.</p><label class="fd-field"><span>Name</span><input type="text" name="name" autocomplete="name" maxlength="80" required></label><label class="fd-field"><span>Email</span><input type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" required></label><label class="fd-field"><span>Phone <i>(optional)</i></span><input type="tel" name="phone" autocomplete="tel" inputmode="tel" maxlength="32"></label><label class="fd-field"><span>Tell us something about the project</span><textarea name="description" rows="3" maxlength="2000" required></textarea></label><p class="fd-cform-msg" role="status" aria-live="polite"></p><button class="btn primary fd-cform-go" type="submit">Send enquiry</button></form>';const t=e.body.querySelector("form"),a=e.body.querySelector(".fd-cform-msg"),r=e.body.querySelector(".fd-cform-go");setTimeout(()=>e.body.querySelector('input[name="name"]')?.focus(),0),t.addEventListener("submit",o=>{o.preventDefault();const n=t.elements.namedItem("name").value.trim(),i=t.elements.namedItem("description").value.trim(),s=t.elements.namedItem("email").value.trim(),d=t.elements.namedItem("phone").value.trim();if(a.className="fd-cform-msg",!n||!i){a.classList.add("err"),a.textContent="Please add your name and a note about the project.";return}if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s)){a.classList.add("err"),a.textContent="Please enter a valid email.";return}r.disabled=!0,r.textContent="Sending…",xs(n,i,s,d).then(p=>{p?(t.innerHTML=`<p class="fd-cform-msg ok">Thanks, we'll be in touch.</p><button class="btn ghost fd-cform-go" type="button">Close</button>`,t.querySelector("button")?.addEventListener("click",()=>e.close())):(r.disabled=!1,r.textContent="Send enquiry",a.className="fd-cform-msg err",a.textContent="Couldn't send right now. Please try again in a moment.")})})}function Qc(){El({title:"Coming soon",lead:"BMF gear is in final prep. Leave your email and you'll be first through the doors.",noteLabel:"What would you wear?",notePlaceholder:"Tees, hoodies, caps, patches: the designs you want…",tag:"notify:shop"})}function El(e){const t=ha({title:e.title,width:"440px"});t.body.innerHTML=`<form class="fd-cform" novalidate><p class="fd-cform-lead">${h(e.lead)}</p><label class="fd-field"><span>Email</span><input type="email" name="email" autocomplete="email" inputmode="email" maxlength="254" required></label><label class="fd-field"><span>${h(e.noteLabel)} <i>(optional)</i></span><textarea name="feature" rows="3" maxlength="2000" placeholder="${h(e.notePlaceholder)}"></textarea></label><p class="fd-cform-msg" role="status" aria-live="polite"></p><button class="btn primary fd-cform-go" type="submit">Notify me</button></form>`;const a=t.body.querySelector("form"),r=t.body.querySelector(".fd-cform-msg"),o=t.body.querySelector(".fd-cform-go");setTimeout(()=>t.body.querySelector('input[name="email"]')?.focus(),0),a.addEventListener("submit",n=>{n.preventDefault();const i=a.elements.namedItem("email").value.trim(),s=a.elements.namedItem("feature").value.trim();if(r.className="fd-cform-msg",!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(i)){r.classList.add("err"),r.textContent="Please enter a valid email.";return}o.disabled=!0,o.textContent="Signing up…";const d=Al()||void 0;vs(i,e.tag,d,s||void 0).then(p=>{p?(a.innerHTML=`<p class="fd-cform-msg ok">You're on the list. We'll email you once, when it's ready.</p><button class="btn ghost fd-cform-go" type="button">Close</button>`,a.querySelector("button")?.addEventListener("click",()=>t.close())):(o.disabled=!1,o.textContent="Notify me",r.className="fd-cform-msg err",r.textContent="Couldn't sign you up right now. Please try again in a moment.")})})}function Rl(e){const t=e==="terms"?"Terms of Use":"Privacy Policy",a=ha({title:t,width:"760px"});a.body.style.padding="0";const r=document.createElement("iframe");r.className="fd-legal-frame",r.src=`/${e}.html#embed`,r.title=t,a.body.appendChild(r)}function ep(){localStorage.getItem("bmf.reduceMotion")==="1"&&document.documentElement.classList.add("fd-reduce-motion")}const zl=`
/* ── App shell + appbar skeleton (Home keeps an identical critical copy in index.html). ──────── */
.fd-app { position: relative; z-index: 2; max-width: 1080px; margin: 0 auto;
  padding: 0 max(14px, env(safe-area-inset-left)) calc(40px + env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-right)); }
.fd-scene { position: fixed; inset: 0; z-index: 0; pointer-events: none; background:
  radial-gradient(130% 60% at 50% -8%, rgba(255,106,44,0.2) 0%, rgba(255,106,44,0.05) 30%, transparent 56%),
  radial-gradient(150% 90% at 50% 118%, rgba(255,120,40,0.1) 0%, transparent 52%),
  linear-gradient(180deg, #0a0d10 0%, #0b0e10 42%, #07090b 100%); }
.fd-scene::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 160px 50px rgba(0,0,0,0.7); }
.fd-bar { position: sticky; top: 0; z-index: 20; display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 10px 2px;
  background: linear-gradient(180deg, rgba(7,10,13,0.92), rgba(7,10,13,0.4)); backdrop-filter: blur(10px) saturate(120%);
  -webkit-backdrop-filter: blur(10px) saturate(120%); border-bottom: 1px solid var(--hair); }
.fd-brand { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; color: var(--text); }
.fd-glyph { width: 34px; height: 34px; flex: 0 0 auto; display: grid; place-items: center; border-radius: var(--r-md);
  border: 1px solid var(--warm-stroke); background: radial-gradient(circle at 40% 30%, var(--warm-38), rgba(10,12,14,0.9));
  box-shadow: inset 0 0 10px var(--ember-35), 0 0 14px var(--ember-12); }
.fd-glyph img { width: 17px; height: 17px; display: block; }
.fd-brand b { font-family: var(--mono); font-weight: 800; font-size: 13px; letter-spacing: 0.16em; text-transform: uppercase; white-space: nowrap; }
@media (max-width: 520px) { .fd-brand b { display: none; } }
.fd-spacer { flex: 1; }
.fd-navlink { text-decoration: none; color: var(--dim); font-family: var(--mono); font-size: 11px; letter-spacing: 0.12em;
  text-transform: uppercase; font-weight: 700; padding: 10px 11px; min-height: 44px; display: inline-flex; align-items: center; }
.fd-navlink:hover { color: var(--ember-hi); }

/* ── Appbar nav + chrome ──────────────────────────────────────────────────── */
.fd-bar .fd-nav { display: none; align-items: center; gap: 2px; }
@media (min-width: 760px) { .fd-bar .fd-nav { display: inline-flex; } }
.fd-navlink[aria-current="page"] { color: var(--text); }
.fd-navlink.shop { color: var(--ember-hi); }
.fd-chrome { display: inline-flex; align-items: center; gap: 8px; }

/* Returning-pilot dossier pill (appbar, top-right). */
.fd-pill { display: inline-flex; align-items: center; gap: 8px; text-decoration: none; padding: 6px 11px 6px 8px;
  border-radius: var(--r-pill); border: 1px solid var(--warm-stroke); background: var(--warm-glass); min-height: 38px; }
.fd-pill:hover { border-color: var(--ember-hi); }
.fd-pill-rk { width: 16px; height: 16px; display: grid; place-items: center; }
.fd-pill-rk i { width: 8px; height: 8px; border-radius: 1px; transform: rotate(45deg); background: var(--rk);
  box-shadow: 0 0 6px color-mix(in srgb, var(--rk) 80%, transparent); }
.fd-pill-cs { font-family: var(--mono); font-size: var(--fs-sm); font-weight: var(--fw-bold); color: #fff;
  letter-spacing: .02em; max-width: 12ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.fd-pill-tier { font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .12em; text-transform: uppercase; color: var(--ember-hi); }
@media (max-width: 460px) { .fd-pill-tier { display: none; } }

/* Settings gear. */
.fd-gear { appearance: none; cursor: pointer; width: 40px; height: 40px; flex: 0 0 auto; display: grid; place-items: center;
  border-radius: var(--r-md); border: 1px solid var(--hair); background: rgba(8,16,22,0.5); color: var(--dim); }
.fd-gear:hover { color: var(--ember-hi); border-color: var(--warm-stroke); }
.fd-gear svg { width: 18px; height: 18px; fill: currentColor; }

/* Settings popover. */
.fd-pop-back { position: fixed; inset: 0; z-index: 70; display: flex; align-items: flex-start; justify-content: flex-end;
  padding: 64px 14px; background: rgba(4,8,6,0.5); backdrop-filter: blur(3px); -webkit-backdrop-filter: blur(3px); }
.fd-pop { width: 100%; max-width: 320px; }
.fd-pop-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
.fd-pop-head h3 { font-size: var(--fs-title); color: #fff; }
.fd-pop-x { appearance: none; border: 1px solid var(--hair); background: var(--recess); color: var(--text); width: 36px; height: 36px;
  border-radius: var(--r-sm); cursor: pointer; }
.fd-pop-x:hover { border-color: var(--warm-stroke); color: var(--ember-hi); }
.fd-pop-body { display: flex; flex-direction: column; gap: 10px; }
.fd-pop-pilot { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: var(--fs-sm); }
.fd-pop-pilot span { color: var(--dim); } .fd-pop-pilot b { font-family: var(--mono); color: var(--text); }
.fd-pop-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: var(--fs-sm); color: var(--text);
  padding: 8px 0; border-top: 1px solid var(--hair); }
.fd-pop-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
.fd-pop-actions .btn { text-decoration: none; }

/* ── Agency "work with us" contact modal — the short enquiry form. Reuses the .fd-pop popover shell; these
   rules are only the centred placement + the form-field widgets (all values are theme tokens). ── */
/* The scrim + frosted card now come from the shared kit openModal (Modal.ts); these rules are only the
   form-field widgets + the legal-page iframe (all values are theme tokens). */
/* Embedded legal page (Privacy / Terms) — the iframe fills the modal body; the page hides its own chrome
   in #embed mode so only the legal text shows. */
.fd-legal-frame { width: 100%; height: 72vh; max-height: 72vh; border: 0; display: block; background: transparent; }
.fd-cform { display: flex; flex-direction: column; gap: 12px; }
.fd-cform-lead { margin: 0 0 2px; font-size: var(--fs-md); line-height: 1.4; color: var(--text); font-weight: var(--fw-semibold); }
.fd-field { display: flex; flex-direction: column; gap: 5px; }
.fd-field > span { font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .1em; text-transform: uppercase; color: var(--dim); }
.fd-field > span i { font-style: normal; color: var(--faint); text-transform: none; letter-spacing: 0; }
.fd-field input, .fd-field textarea { width: 100%; box-sizing: border-box; background: var(--recess); border: 1px solid var(--stroke);
  border-radius: var(--r-sm); color: var(--text); font-family: var(--font); font-size: var(--fs-md); padding: 10px 12px; }
.fd-field textarea { resize: vertical; min-height: 82px; line-height: 1.45; }
.fd-field input:focus, .fd-field textarea:focus { outline: none; border-color: var(--warm-stroke); box-shadow: 0 0 0 3px var(--ember-12); }
.fd-cform-msg { margin: 0; min-height: 1.1em; font-size: var(--fs-sm); line-height: 1.4; }
.fd-cform-msg.ok { color: var(--ok); }
.fd-cform-msg.err { color: var(--warn); }
.fd-cform-go { width: 100%; justify-content: center; }
.fd-cform-go[disabled] { opacity: .6; pointer-events: none; }

/* ── Card of record + section header (mirrors ui/home/styles.ts .card; also in index.html critical). ── */
.fd-card { position: relative; background: var(--metal-hi); border: 1px solid var(--stroke); border-top-color: var(--bevel-top);
  border-radius: var(--r-md); box-shadow: var(--shadow-card), inset 0 1px 0 rgba(255,255,255,0.05); padding: 16px 17px; }
.fd-card.metal { background: var(--metal); }
.fd-card.warm { background: radial-gradient(120% 140% at 82% 0%, var(--ember-12), transparent 55%), var(--metal-hi); border-color: var(--warm-stroke); }
.fd-card.cut { clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%, 0 18px); }
.fd-brackets { position: absolute; inset: 10px; z-index: 2; pointer-events: none; }
.fd-brackets i { position: absolute; width: 14px; height: 14px; border-color: var(--warm-stroke); opacity: .6; }
.fd-brackets i:nth-child(1) { top: 0; left: 0; border-top: 2px solid; border-left: 2px solid; }
.fd-brackets i:nth-child(2) { top: 0; right: 0; border-top: 2px solid; border-right: 2px solid; }
.fd-brackets i:nth-child(3) { bottom: 0; right: 0; border-bottom: 2px solid; border-right: 2px solid; }
.fd-eyebrow { margin: 0 0 13px; font-family: var(--mono); font-size: 10.5px; letter-spacing: .26em; text-transform: uppercase; color: var(--menu); font-weight: 700; }
.fd-eyebrow.cool { color: var(--accent); }
.fd-sec { display: flex; align-items: center; gap: 10px; margin: 0 0 13px; }
.fd-sec-tag { font-family: var(--mono); font-size: var(--fs-label); letter-spacing: .26em; text-transform: uppercase; color: var(--menu); font-weight: var(--fw-bold); white-space: nowrap; }
.fd-sec-line { flex: 1; height: 1px; background: linear-gradient(90deg, var(--gold-32), transparent); }

/* ── National-data GRID (the new glass-cockpit instrument grid). ──────────────── */
.fd-natgrid-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.fd-natgrid-head .fd-eyebrow { margin: 0; }
.fd-natgrid { display: grid; gap: 8px; grid-template-columns: repeat(2, 1fr); }
@media (min-width: 560px) { .fd-natgrid { grid-template-columns: repeat(4, 1fr); } }
.fd-stat { display: flex; flex-direction: column; gap: 4px; padding: 12px 13px; border-radius: var(--r-md);
  background: var(--bezel); border: 1px solid var(--hair); }
.fd-stat b { font-family: var(--mono); font-size: var(--fs-display); font-weight: var(--fw-bold); color: var(--text); line-height: 1; letter-spacing: -0.01em; }
.fd-stat.is-hot b { color: var(--ember-hi); }
.fd-stat span { font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .1em; text-transform: uppercase; color: var(--dim); }
.fd-fresh { margin-top: 12px; font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .04em; color: var(--faint); }
.fd-fresh a { color: var(--ember-hi); }
.fd-bar-live { display: inline-flex; align-items: center; gap: 6px; font-family: var(--mono); font-size: 10px; letter-spacing: .16em;
  text-transform: uppercase; color: var(--ok); padding: 5px 9px; border-radius: 6px; border: 1px solid var(--hair); background: rgba(8,16,22,0.5); }
.fd-bar-live::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: currentColor; box-shadow: 0 0 7px currentColor; }
.fd-bar-live.is-cached { color: var(--caution); }
.fd-bar-live.is-down { color: var(--warn); }

/* ── Mission/poster cards (the /campaign showcase + the gameplay pick posters). ── */
.fd-mgrid { display: grid; gap: 12px; grid-template-columns: 1fr; }
@media (min-width: 620px) { .fd-mgrid { grid-template-columns: repeat(2, 1fr); } }
@media (min-width: 980px) { .fd-mgrid { grid-template-columns: repeat(4, 1fr); } }
/* Poster rule (DESIGN.md → Spacing & Layout): a key-art card is PORTRAIT. The host fixes the WIDTH
   (rail flex-basis / grid track), so --ar-poster derives the height — the card never flattens to a
   landscape letterbox on a wide phone. min-height stays a floor for UAs without aspect-ratio, and
   content taller than the aspect still expands the box (so a long title never clips). */
.fd-mcard { position: relative; display: flex; flex-direction: column; justify-content: flex-end; aspect-ratio: var(--ar-poster); min-height: 230px; overflow: hidden;
  text-decoration: none; color: var(--text); padding: 0;
  clip-path: polygon(18px 0, 100% 0, 100% 100%, 0 100%, 0 18px); }
.fd-mcard .fd-m-art { position: absolute; inset: 0; z-index: 0; }
.fd-mcard .fd-m-art img { width: 100%; height: 100%; object-fit: cover; display: block; }
.fd-mcard .fd-m-art.proc { background: radial-gradient(120% 90% at var(--px, 70%) var(--py, 18%), var(--ember-22), transparent 60%), var(--metal); }
.fd-mcard .fd-m-scrim { position: absolute; inset: 0; z-index: 1; background: linear-gradient(180deg, rgba(6,9,11,0.05) 0%, rgba(6,9,11,0.55) 52%, rgba(6,9,11,0.92) 100%); }
.fd-mcard .fd-m-top { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.fd-mcard .fd-m-no { font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .16em; text-transform: uppercase; color: var(--menu); }
.fd-mcard .fd-m-body { position: relative; z-index: 2; padding: 14px 14px 15px; }
/* A card may stack the chip above the title in the body (missions keep theirs in .fd-m-top). */
.fd-mcard .fd-m-body .fd-m-no { display: block; margin-bottom: 6px; }
.fd-mcard .fd-m-name { font-size: var(--fs-title); font-weight: var(--fw-black); color: #fff; line-height: 1.08; }
.fd-mcard .fd-m-tag { margin-top: 5px; font-size: var(--fs-sm); line-height: 1.4; color: var(--text-subtle); }
.fd-mcard .fd-m-diff { display: inline-flex; gap: 3px; margin-top: 9px; }
.fd-mcard .fd-m-diff i { width: 7px; height: 7px; border-radius: 1px; transform: rotate(45deg); background: var(--fire); box-shadow: 0 0 6px var(--ember-35); }
.fd-mcard .fd-m-diff i.off { background: var(--recess); box-shadow: none; }
.fd-mcard .fd-m-go { margin-top: 10px; font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .06em; color: var(--ember-hi); }
.fd-mcard:hover .fd-m-art img { transform: scale(1.03); } .fd-mcard .fd-m-art img { transition: transform .3s ease; }
.fd-mcard.locked { pointer-events: none; }
.fd-mcard.locked .fd-m-art, .fd-mcard.locked .fd-m-body { filter: grayscale(.7); opacity: .72; }

/* ── Liquified-ember + distorted-GLASS 2px-mosaic texture (the branded card finish). ─────────────
   A liquified ember STREAK under a 2px glass-mosaic sheen, as one standalone layer:
     • .fd-glasstex — a self-contained layer dropped into ANY card (live-map tile, hero cards, …).
       It paints only the ember WELLS (transparent elsewhere) so the host card's own fill shows
       through — a texture OVER the card, not a replacement. Mark the host .fd-glass (relative
       + clipped + its real content lifted above the z:0 texture); the live-map tile already lifts its
       own content, so it just gets the layer + a hover hook.
   The SVG turbulence filters (#fd-liquid-glass / #fd-lens, injected once by injectShellDefs) do the
   warping; every layer is STATIC so the filter rasterizes once — no per-frame cost. Only literals are
   the neutral glass specular, same convention as .fd-m-scrim above. */
.fd-glasstex {
  position: absolute; inset: 0; z-index: 0; pointer-events: none; overflow: hidden; border-radius: inherit;
  /* WELLS ONLY (no --metal floor) — the host card's fill shows between them. */
  background:
    radial-gradient(120% 90% at 74% 10%, var(--ember-20), transparent 58%),
    radial-gradient(96% 120% at 8% 110%, var(--fire-12), transparent 56%);
}
/* The host marker: clip the inset streak to the card + lift the card's real content above the texture. */
.fd-glass { position: relative; overflow: hidden; isolation: isolate; }
.fd-glass > :not(.fd-glasstex) { position: relative; z-index: 1; }

/* The liquified gradient streak — a diagonal ember sweep the low-frequency filter pulls into a
   flowing ribbon, then a soft mask fades it to one corner so it reads as a STREAK, not a wash. Inset
   past the edge so the warp never reveals a transparent fringe inside the host's overflow:hidden. */
.fd-glasstex::before {
  content: ""; position: absolute; inset: -26%; z-index: 0; pointer-events: none;
  background:
    conic-gradient(from 208deg at 32% 16%, transparent 0deg, var(--ember-40) 64deg,
      var(--glow-80) 126deg, var(--ember-30) 188deg, transparent 286deg),
    linear-gradient(116deg, transparent 32%, var(--fire-28) 50%, transparent 72%);
  filter: url(#fd-liquid-glass) blur(6px);
  mix-blend-mode: screen; opacity: .92;
  -webkit-mask-image: linear-gradient(124deg, #000 30%, transparent 86%);
          mask-image: linear-gradient(124deg, #000 30%, transparent 86%);
  transition: opacity .3s ease;
}
/* The distorted-glass overlay — a 2px MOSAIC of glass tesserae: a faceted micro-glint tiled into
   every 2px cell (the tile that catches light) over a 2px grout grid (the seams), which the lens
   filter nudges off-grid so the tiles sit like hand-laid glass rather than a printed screen. Blended
   soft-light so it refracts the ember beneath rather than tinting it. A larger soft sheen sits on top
   un-tiled so the whole pane still reads as one sheet of glass. Static; opacity-only hover. */
.fd-glasstex::after {
  content: ""; position: absolute; inset: 0; z-index: 0; pointer-events: none;
  background:
    radial-gradient(120% 90% at 28% 16%, rgba(255,255,255,0.10), transparent 52%),
    radial-gradient(circle at 30% 30%, rgba(255,255,255,0.16) 0%, transparent 62%),
    repeating-linear-gradient(0deg,  rgba(0,0,0,0.16) 0 .5px, transparent .5px 2px),
    repeating-linear-gradient(90deg, rgba(0,0,0,0.16) 0 .5px, transparent .5px 2px);
  background-size: auto, 2px 2px, 2px 2px, 2px 2px;
  filter: url(#fd-lens);
  mix-blend-mode: soft-light; opacity: .8;
  transition: opacity .3s ease;
}
.fd-glass:hover .fd-glasstex::before,
.fhome-map:hover .fd-glasstex::before { opacity: 1; }
.fd-glass:hover .fd-glasstex::after,
.fhome-map:hover .fd-glasstex::after { opacity: .9; }

/* ── Live-map overlay + fire-detail sheet (the Map button surface). ───────────── */
.fd-map-over { position: fixed; inset: 0; z-index: 80; display: flex; flex-direction: column; background: rgba(5,8,11,0.96);
  backdrop-filter: blur(6px); -webkit-backdrop-filter: blur(6px); }
.fd-map-bar { display: flex; align-items: center; gap: 12px; padding: 12px max(14px, env(safe-area-inset-left)); border-bottom: 1px solid var(--hair); }
.fd-map-bar h2 { font-size: var(--fs-title); color: #fff; }
.fd-map-bar .fd-map-x { margin-left: auto; appearance: none; border: 1px solid var(--hair); background: var(--recess); color: var(--text);
  width: 40px; height: 40px; border-radius: var(--r-sm); cursor: pointer; }
.fd-map-bar .fd-map-x:hover { border-color: var(--warm-stroke); color: var(--ember-hi); }
.fd-map { position: relative; flex: 1; min-height: 0; background: var(--card-bg); }
.fd-map-skel { position: absolute; inset: 0; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px;
  color: var(--faint); font-family: var(--mono); font-size: var(--fs-meta); text-align: center; padding: 20px; }
.fd-map-note { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); z-index: 500; max-width: 92%; text-align: center;
  padding: 9px 14px; border-radius: var(--r-md); background: rgba(7,10,13,0.88); border: 1px solid var(--hair); color: var(--text);
  font-family: var(--mono); font-size: var(--fs-meta); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
.fd-map-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px;
  padding: 11px max(14px, env(safe-area-inset-left)) calc(11px + env(safe-area-inset-bottom)); border-top: 1px solid var(--hair); }
.fd-legend { display: flex; flex-wrap: wrap; gap: 12px; font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .04em; text-transform: uppercase; color: var(--dim); }
.fd-legend span { display: inline-flex; align-items: center; gap: 6px; }
.fd-legend i { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
.leaflet-container { background: var(--card-bg) !important; font-family: var(--mono); }
/* Sun-readability: on the light basemap, push BRIGHTNESS up (a brighter screen competes with ambient sun)
   while lifting contrast so the grey labels/roads/coastlines deepen instead of washing out. Tiles ONLY —
   the fire dots + FWI field sit on separate panes, so a brighter basemap never dilutes the markers. */
.fd-map .leaflet-tile { filter: contrast(1.1) brightness(1.08); }
.fd-detail-back { position: fixed; inset: 0; z-index: 90; display: flex; align-items: flex-end; justify-content: center;
  background: rgba(4,8,6,0.64); backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
.fd-detail { width: 100%; max-width: 560px; max-height: 78dvh; display: flex; flex-direction: column; background: var(--metal-hi);
  border: 1px solid var(--stroke); border-top-color: var(--bevel-top); border-bottom: 0; border-radius: var(--r-xl) var(--r-xl) 0 0;
  box-shadow: 0 -10px 40px rgba(0,0,0,0.55); overflow: hidden; }
@media (min-width: 620px) { .fd-detail-back { align-items: center; } .fd-detail { border-bottom: 1px solid var(--stroke); border-radius: var(--r-xl); } }
.fd-detail-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 16px 18px 12px; border-bottom: 1px solid var(--hair); }
.fd-detail-id { font-weight: var(--fw-heavy); font-size: var(--fs-lg); color: var(--text); }
.fd-detail-stage { margin-top: 3px; font-family: var(--mono); font-size: var(--fs-meta); color: var(--ember-hi); }
.fd-detail-x { appearance: none; border: 1px solid var(--hair); background: var(--recess); color: var(--text); width: 44px; height: 44px;
  border-radius: var(--r-sm); cursor: pointer; font-size: 14px; flex: 0 0 auto; }
.fd-detail-x:hover { border-color: var(--warm-stroke); color: var(--ember-hi); }
.fd-detail-body { overflow-y: auto; padding: 6px 18px 14px; }
.fd-grp { padding: 12px 0; border-bottom: 1px solid var(--hair); } .fd-grp:last-child { border-bottom: 0; }
.fd-grp h4 { margin: 0 0 8px; font-family: var(--mono); font-size: var(--fs-micro); letter-spacing: .14em; text-transform: uppercase; color: var(--faint); font-weight: var(--fw-bold); }
.fd-row { display: flex; align-items: baseline; justify-content: space-between; gap: 14px; padding: 5px 0; font-size: var(--fs-meta); }
.fd-row span { color: var(--dim); } .fd-row b { font-family: var(--mono); color: var(--text); font-weight: var(--fw-semibold); text-align: right; white-space: nowrap; }
.fd-link { display: inline-flex; align-items: center; gap: 6px; text-decoration: none; color: var(--ember-hi); font-weight: 700; font-size: 13.5px;
  min-height: 44px; appearance: none; background: none; border: 0; padding: 0; cursor: pointer; font-family: var(--font); }
.fd-link:hover { color: var(--ember); }

/* ── Footer (shared): a wrapping flex row. The disclaimer takes a full-width line of its own (flex
   basis 100%); the policy links and the brand lockup share the next line (links left, lockup pushed
   right with margin-left:auto). The links carry a 44px tap target, so the row is centre-aligned to keep
   the link text and the wordmark on one line; the links shrink/wrap so the lockup never drops a row. ─ */
.fd-foot { color: var(--dim); padding-top: 8px; margin-top: 6px;
  display: flex; flex-wrap: wrap; align-items: center; column-gap: 20px; row-gap: 8px; }
/* Ghost site-category row leads the footer: a full-width line above a hairline, then the disclaimer +
   policy links + brand share the base line below it. */
.fd-foot .fd-disclaimer { order: 1; flex: 1 1 100%; margin: 0; font-size: var(--fs-sm); max-width: 60ch; }
.fd-foot-links { order: 2; flex: 0 1 auto; min-width: 0; display: flex; flex-wrap: wrap; gap: 8px 18px; align-items: center; }
.fd-foot .site-foot-brand { align-self: center; }
.fd-foot-links a, .fd-foot-links .fd-foot-contact { text-decoration: none; color: var(--dim); font-size: var(--fs-sm); font-weight: var(--fw-semibold); min-height: 44px; display: inline-flex; align-items: center; }
.fd-foot-links a:hover, .fd-foot-links .fd-foot-contact:hover { color: var(--text); }
/* The Contact link is a <button> (opens the modal) — strip the native chrome so it reads as a link. */
.fd-foot-links .fd-foot-contact { appearance: none; background: none; border: 0; padding: 0; cursor: pointer; font-family: var(--font); }

/* ── Mobile bottom tab bar. ───────────────────────────────────────────────────── */
/* The base .fd-tabbar / .fd-tab rules now live in siteNav.mjs (navCss) — ONE source shared with the
   blog + legal pages. Injected by injectFrontShell() → injectNavStyles(). The override below is the
   front-door-only special case. */
/* The live-fire tracker is a front-door surface in a full-screen .bmf-app overlay (openLiveFires, when
   reached from the front door, tags the root .front-nav). On MOBILE the bottom tab bar carries the nav, so
   reserve its height; on DESKTOP (≥760) the tab bar hides (its default) and the merged top bar's own
   .fhome-nav takes over — so the map runs full-bleed to the bottom with no redundant second nav. */
.bmf-app.front-nav .pad:has(> .firewrap) { padding-bottom: calc(58px + env(safe-area-inset-bottom)); }
@media (min-width: 760px) { .bmf-app.front-nav .pad:has(> .firewrap) { padding-bottom: 0; } }
/* Make room above the fixed tab bar on phones so nothing hides behind it. */
@media (max-width: 759px) { .fd-app { padding-bottom: calc(78px + env(safe-area-inset-bottom)) !important; } }

/* Honour the reduce-motion preference (set via the settings gear). */
.fd-reduce-motion *, .fd-reduce-motion *::before, .fd-reduce-motion *::after {
  animation-duration: .001ms !important; animation-iteration-count: 1 !important; transition-duration: .001ms !important; scroll-behavior: auto !important; }
`,Hl="modulepreload",Fl=function(e,t){return new URL(e,t).href},Xa={},Il=function(t,a,r){let o=Promise.resolve();if(a&&a.length>0){let p=function(m){return Promise.all(m.map(g=>Promise.resolve(g).then(b=>({status:"fulfilled",value:b}),b=>({status:"rejected",reason:b}))))};const i=document.getElementsByTagName("link"),s=document.querySelector("meta[property=csp-nonce]"),d=s?.nonce||s?.getAttribute("nonce");o=p(a.map(m=>{if(m=Fl(m,r),m in Xa)return;Xa[m]=!0;const g=m.endsWith(".css"),b=g?'[rel="stylesheet"]':"";if(r)for(let E=i.length-1;E>=0;E--){const F=i[E];if(F.href===m&&(!g||F.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${m}"]${b}`))return;const u=document.createElement("link");if(u.rel=g?"stylesheet":Hl,g||(u.as="script"),u.crossOrigin="",u.href=m,d&&u.setAttribute("nonce",d),document.head.appendChild(u),g)return new Promise((E,F)=>{u.addEventListener("load",E),u.addEventListener("error",()=>F(new Error(`Unable to preload CSS for ${m}`)))})}))}function n(i){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=i,window.dispatchEvent(s),!s.defaultPrevented)throw i}return o.then(i=>{for(const s of i||[])s.status==="rejected"&&n(s.reason);return t().catch(n)})},ba="bmf.cloud.v1";function qe(){try{const e=localStorage.getItem(ba);if(!e)return null;const t=JSON.parse(e);if(typeof t.email=="string"&&typeof t.pilot=="string"&&t.email&&t.pilot)return{email:t.email,pilot:t.pilot}}catch{}return null}function lo(e){try{localStorage.setItem(ba,JSON.stringify(e))}catch{}}function Ol(){try{localStorage.removeItem(ba)}catch{}}function Nl(){return qe()!==null}function co(e){const t=e.trim();return t.length>=5&&t.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)}async function po(e){const t="bmf.cloud.v1|"+e.trim().toLowerCase();try{if(typeof crypto<"u"&&crypto.subtle){const o=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(t));return Array.from(new Uint8Array(o)).map(n=>n.toString(16).padStart(2,"0")).join("")}}catch{}let a=2166136261,r=3386659096;for(let o=0;o<t.length;o++)a=Math.imul(a^t.charCodeAt(o),16777619)>>>0,r=Math.imul(r+t.charCodeAt(o),133^o+1)>>>0;return"fnv-"+a.toString(16).padStart(8,"0")+r.toString(16).padStart(8,"0")}function Pl(e){const t=Se(),a={name:e,mapId:t?.mapId??ne(ye).id,heliId:t?.heliId??ne(te).id};return{v:1,progress:rn(),profile:a,roam:ra()}}async function _l(e,t){if(!D())return{ok:!1,reason:"Cloud saves are offline right now."};const a=se(e);if(a.length<2)return{ok:!1,reason:"Enter a callsign (2+ characters)."};if(!co(t))return{ok:!1,reason:"Enter a valid email address."};const r=Se();return vt({name:a,mapId:ke(ye,r?.mapId)?.available?r.mapId:ne(ye).id,heliId:ke(te,r?.heliId)?.available?r.heliId:ne(te).id}),await fo(a,t)?(lo({email:t.trim(),pilot:a}),{ok:!0,detail:"Progress saved to the cloud."}):{ok:!1,reason:"Could not reach the cloud. Try again."}}async function Bl(e,t){if(!D())return{ok:!1,reason:"Cloud saves are offline right now."};const a=se(e);if(a.length<2)return{ok:!1,reason:"Enter the callsign you saved under."};if(!co(t))return{ok:!1,reason:"Enter the email you saved under."};const r=await po(t),o=be(8e3);let n=null;try{const s=await fetch(`${Ie()}/rest/v1/rpc/load_cloud_progress`,{method:"POST",headers:yt({"Content-Type":"application/json"}),body:JSON.stringify({p_email_hash:r,p_pilot:a}),signal:o.signal});s.ok&&(n=await s.json())}catch{n=null}finally{o.done()}if(n===null)return{ok:!1,reason:"Could not reach the cloud. Try again."};if(n.length===0)return{ok:!1,reason:"No save found for that callsign + email."};const i=n[0].save;return i?.progress&&on(i.progress),i?.roam&&ci(pi(ra(),Gt(JSON.stringify(i.roam)))),Dl(i?.profile,a),lo({email:t.trim(),pilot:a}),{ok:!0,detail:"Progress restored."}}async function tp(){const e=qe();if(!(!e||!D()))try{await fo(e.pilot,e.email)}catch{}}async function fo(e,t){const a=await po(t),r=be(8e3);try{return(await fetch(`${Ie()}/rest/v1/rpc/save_cloud_progress`,{method:"POST",headers:yt({"Content-Type":"application/json"}),body:JSON.stringify({p_email_hash:a,p_pilot:e,p_save:Pl(e),p_client_id:he()}),signal:r.signal})).ok}catch{return!1}finally{r.done()}}function Dl(e,t){const a=typeof e?.name=="string"&&e.name.trim()?se(e.name):t,r=ke(ye,e?.mapId),o=ke(te,e?.heliId);vt({name:a||t,mapId:r?.available?r.id:ne(ye).id,heliId:o?.available?o.id:ne(te).id})}function Ul(e={}){Ye();const t=e.variant??"primary",a=e.register??"cockpit",r=e.size??"md",o=document.createElement("button");o.type="button";const n=["bmf-kit","btn",t];a==="cockpit"&&n.push("cockpit"),r!=="md"&&n.push(r),e.block&&n.push("block"),e.locked&&n.push("locked"),o.className=n.join(" "),o.style.setProperty("--bmf-ring",br(a).ring),e.title&&(o.title=e.title,e.label||o.setAttribute("aria-label",e.title));let i=null;e.icon&&(i=document.createElement("span"),i.textContent=e.icon,i.style.lineHeight="1",o.appendChild(i));const s=document.createElement("span");s.textContent=e.label??"",o.appendChild(s);let d=!e.locked,p=!1;return e.locked&&(o.disabled=!0),o.addEventListener("click",()=>{d&&!p&&!o.classList.contains("locked")&&e.onClick?.()}),{el:o,setLabel:u=>s.textContent=u,setEnabled:u=>{d=u,o.disabled=!u||p,u?o.removeAttribute("aria-disabled"):o.setAttribute("aria-disabled","true")},setLoading:u=>{p=u,o.classList.toggle("is-loading",u),o.disabled=u||!d,s.style.opacity=u?"0.7":"1",i&&(i.style.animation=u?"bmf-kit-spin 0.9s linear infinite":"")},setLocked:u=>{o.classList.toggle("locked",u),o.disabled=u||!d}}}function mt(e,t,a="cockpit"){Ye();const r=br(a),o=ct(),n=c({display:"inline-flex",gap:"4px",padding:"4px",background:l.field,borderRadius:$.pill}),i=[];let s=0;const d=()=>{i.forEach((p,m)=>{const g=m===s;p.style.background=g?r.fill:"transparent",p.style.color=g?r.fg:l.dim,p.style.fontWeight=g?k.heavy:k.semibold,p.setAttribute("aria-selected",g?"true":"false")})};return e.forEach((p,m)=>{const g=we("button",{border:"none",borderRadius:$.pill,padding:"7px 16px",cursor:"pointer",fontFamily:l.font,fontSize:x.sm,background:"transparent",color:l.dim,transition:o?"none":"background 0.15s ease, color 0.15s ease"},p);g.type="button",g.className="bmf-kit",g.setAttribute("role","tab"),g.style.setProperty("--bmf-ring",r.ring),g.addEventListener("click",()=>{s!==m&&(s=m,d(),t(m))}),i.push(g),n.appendChild(g)}),n.setAttribute("role","tablist"),d(),{el:n,select:p=>{s=p,d()}}}function Wl(e){new jl(e)}class jl{constructor(t){this.onClose=t,this.busy=!1,this.root=c({position:"fixed",inset:"0",zIndex:"70",display:"flex",alignItems:"center",justifyContent:"center",overflowY:"auto",background:"radial-gradient(120% 90% at 50% 0%, rgba(20,32,44,0.9), rgba(4,7,11,0.96))",fontFamily:l.font,color:l.text,padding:"34px 18px",boxSizing:"border-box"}),this.root.addEventListener("pointerdown",d=>{d.target===this.root&&this.close()}),this.onKey=this.onKey.bind(this),window.addEventListener("keydown",this.onKey);const a=c({width:"100%",maxWidth:"420px",background:l.cardGlass,border:`1px solid ${l.stroke}`,borderRadius:$.xl,boxShadow:l.shadowCard,padding:"22px 20px",boxSizing:"border-box"});Z(a);const r=c({display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:"4px"});r.appendChild(c({fontSize:x.hero,fontWeight:k.heavy,letterSpacing:"0.3px"},"☁ Cloud Save"));const o=c({fontSize:x.sm,fontWeight:k.bold,letterSpacing:"1px",color:l.dim,cursor:"pointer",padding:"6px 10px",borderRadius:$.pill,border:`1px solid ${l.stroke}`},"✕");if(o.addEventListener("pointerdown",d=>{d.stopPropagation(),this.close()}),r.appendChild(o),a.appendChild(r),a.appendChild(c({fontSize:x.sm,lineHeight:"1.5",color:l.dim,margin:"6px 0 16px"},"Pin your progress to an email, no password needed. Restore it on any device by entering the same callsign + email.")),!D()){a.appendChild(c({fontSize:x.body,lineHeight:"1.5",color:l.warm,padding:"14px",borderRadius:$.md,border:`1px solid ${l.stroke}`,background:l.field},"Cloud saves are offline right now. Your progress is still kept in this browser.")),this.status=c({}),this.callsign=document.createElement("input"),this.email=document.createElement("input"),this.saveBtn=we("button",{}),this.loadBtn=we("button",{}),this.linkNote=c({}),this.root.appendChild(a),document.body.appendChild(this.root);return}const n=qe(),i=Se()?.name??"";this.callsign=this.field("CALLSIGN","Your pilot name",n?.pilot||i,ia),this.email=this.field("EMAIL","you@example.com",n?.email||"",254),this.email.type="email",this.email.autocomplete="email",this.email.inputMode="email",a.appendChild(this.callsign.parentElement),a.appendChild(this.email.parentElement),this.status=c({fontSize:x.sm,fontWeight:k.semibold,minHeight:"16px",margin:"4px 2px 12px"}),a.appendChild(this.status);const s=c({display:"flex",gap:"10px"});this.saveBtn=this.actionBtn("⬆  Save",()=>{this.doSave()}),this.loadBtn=this.actionBtn("⬇  Load",()=>{this.doLoad()}),s.appendChild(this.saveBtn),s.appendChild(this.loadBtn),a.appendChild(s),this.linkNote=c({fontSize:x.meta,color:l.dim,marginTop:"14px",textAlign:"center"}),a.appendChild(this.linkNote),this.renderLinkNote(),this.root.appendChild(a),document.body.appendChild(this.root),queueMicrotask(()=>(n?.pilot?this.email:this.callsign).focus())}async doSave(){if(this.busy)return;this.setBusy(!0),this.showStatus("Saving…",l.dim);const t=await _l(this.callsign.value,this.email.value);this.setBusy(!1),t.ok?(this.showStatus("✓ "+(t.detail??"Saved."),l.ok),this.renderLinkNote()):this.showStatus(t.reason,l.warm)}async doLoad(){if(this.busy)return;this.setBusy(!0),this.showStatus("Looking up your save…",l.dim);const t=await Bl(this.callsign.value,this.email.value);if(t.ok){this.showStatus("✓ "+(t.detail??"Restored.")+" Reloading…",l.ok),window.setTimeout(()=>window.location.reload(),650);return}this.setBusy(!1),this.showStatus(t.reason,l.warm)}renderLinkNote(){if(Nl()){const t=qe();this.linkNote.replaceChildren(document.createTextNode(`Linked to ${t?.email??""} · `));const a=we("span",{color:l.accent,cursor:"pointer",textDecoration:"underline"},"unlink this device");a.addEventListener("pointerdown",r=>{r.stopPropagation(),Ol(),this.renderLinkNote(),this.showStatus("This device unlinked. Auto-sync off.",l.dim)}),this.linkNote.appendChild(a)}else this.linkNote.textContent="Once saved, this device auto-syncs your progress on every win."}field(t,a,r,o){const n=c({marginBottom:"12px"});n.appendChild(c({fontSize:x.label,fontWeight:k.bold,letterSpacing:"2px",color:l.dim,marginBottom:"5px"},t));const i=document.createElement("input");return Object.assign(i.style,{width:"100%",boxSizing:"border-box",background:l.field,border:`1px solid ${l.stroke}`,borderRadius:$.md,padding:"11px 12px",color:l.text,font:"inherit",fontSize:x.lg,outline:"none"}),i.type="text",i.value=r,i.placeholder=a,i.maxLength=o,i.autocomplete="off",i.spellcheck=!1,i.addEventListener("focus",()=>i.style.borderColor=l.accent),i.addEventListener("blur",()=>i.style.borderColor=l.stroke),i.addEventListener("keydown",s=>s.stopPropagation()),n.appendChild(i),i}actionBtn(t,a){const r=Ul({label:t,variant:"secondary",register:"cockpit",onClick:()=>{this.busy||a()}});return r.el.style.flex="1",r.el}setBusy(t){this.busy=t;for(const a of[this.saveBtn,this.loadBtn])a.style.opacity=t?"0.5":"1",a.style.pointerEvents=t?"none":"auto"}showStatus(t,a){this.status.textContent=t,this.status.style.color=a}close(){window.removeEventListener("keydown",this.onKey),this.root.remove(),this.onClose?.()}onKey(t){t.key==="Escape"&&this.close()}}const Pt={tagline:"The fires keep coming.",brief:"New fires keep breaking out. Dispatch will call you to each one. Scoop from the nearest lake and put them out before they reach the towns.",situation:"Fires keep breaking out. Dispatch will call you to each one. Put them out before they reach the towns.",shiftComplete:"That's the shift, Water-1. The province held. Good flying.",shiftReportTitle:"SHIFT REPORT",standDown:"Too many got past us. Stand down, Water-1. We fly again tomorrow.",onbIntro:"Water-1, Dispatch. Smoke just out from base. Dip your bucket in the nearest lake, then drop it on the fire.",onbReinforce:"Good drop, Water-1. Another spot has flared up. Same again.",onbHandoff:"You've got the hang of it, Water-1. The calls won't stop now. Hold the towns."};function ho(e){return e.split("-").map(t=>t&&t[0].toUpperCase()+t.slice(1)).join(" ")}function Gl(e){const t=e.getUTCFullYear(),a=String(e.getUTCMonth()+1).padStart(2,"0"),r=String(e.getUTCDate()).padStart(2,"0");return`${t}${a}${r}`}function Xt(e,t="saskatchewan"){return`prov-${t}-${Gl(e)}`}function ql(e){return e.startsWith("prov-")}function Yl(e="saskatchewan"){return e==="saskatchewan"?["weyakwin","missinipe","stanley-mission","denare-beach","buffalo-narrows","beauval","ile-a-la-crosse"]:[]}function ap(e,t="saskatchewan"){const a=na(t).id,r=(Zo(e)^1182158)>>>0,o=Yl(a);return{id:Xt(e,a),index:0,name:ho(a),brief:Pt.brief,tagline:Pt.tagline,situation:Pt.situation,difficulty:2,seed:r,map:a,homeBase:"la-ronge",timeOfDay:"golden",endless:!0,living:!0,fuel:!1,fire:{spreadScale:.9},fires:[{at:"random",count:2,size:"small",minFromOrigin:180}],structures:{depot:!0,groups:o.map(n=>({community:n,cabins:3}))},objectives:[{kind:"survive",seconds:1e9,label:"Hold the province."}],fails:[]}}const mo="bmf.career.v1",Zt=20,Kl={onboarded:!1,bestShift:0,regionsFlown:[],log:[]};function Vl(e,t){return{region:e.region,day:t,reputation:Math.max(0,Math.round(e.reputation)),grade:e.grade,completed:!!e.completed,callsHeld:Math.max(0,Math.round(e.callsHeld)),callsTotal:Math.max(0,Math.round(e.callsTotal)),townsStanding:Math.max(0,Math.round(e.townsStanding)),townsTotal:Math.max(0,Math.round(e.townsTotal))}}function St(){try{const e=localStorage.getItem(mo);if(e){const t=JSON.parse(e);return{onboarded:!!t.onboarded,bestShift:typeof t.bestShift=="number"?t.bestShift:0,regionsFlown:Array.isArray(t.regionsFlown)?t.regionsFlown.filter(a=>typeof a=="string"):[],log:Array.isArray(t.log)?t.log.filter(a=>a&&typeof a=="object").slice(0,Zt):[]}}}catch{}return{...Kl}}function bo(e){try{localStorage.setItem(mo,JSON.stringify(e))}catch{}}function rp(){return St().onboarded}function Jl(){return St().bestShift}function op(e,t=new Date){const a=St();let r=!1;a.onboarded||(a.onboarded=!0,r=!0),e&&!a.regionsFlown.includes(e)&&(a.regionsFlown.push(e),r=!0),r&&bo(a)}function np(e,t=new Date){const a=St(),r=Vl(e,gr(t));return a.log.unshift(r),a.log.length>Zt&&(a.log.length=Zt),a.bestShift=Math.max(a.bestShift,r.reputation),a.onboarded=!0,r.region&&!a.regionsFlown.includes(r.region)&&a.regionsFlown.push(r.region),bo(a),a}const G='ui-monospace, "SF Mono", "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace',Za="saskatchewan",Qa=W.mine,Xl=l.ember,N={bar:"var(--lb-bar)",pos:"var(--lb-pos)",move:"var(--lb-move)",avatar:"var(--lb-avatar)",right:"var(--lb-right)",gap:"var(--lb-gap)"};function Zl(e,t){nd(),new Ql(t)}class Ql{constructor(t){this.reqToken=0,this.headerRefreshBtn=null,this.myName=(Se()?.name??"").trim(),this.myClient=he(),this.prevSnaps=sr(),this.active=t&&ql(t)?"today":"allTime",this.root=c({position:"fixed",inset:"0",zIndex:"60",overflowY:"auto",background:`radial-gradient(125% 92% at 50% -4%, ${W.bgTop}, ${W.bgBot})`,fontFamily:l.font,color:l.text,boxSizing:"border-box"}),this.root.className="bmf-lb-root",Z(this.root),this.root.addEventListener("pointerdown",n=>{n.target===this.root&&this.close()}),this.onKey=this.onKey.bind(this),window.addEventListener("keydown",this.onKey);const a=c({maxWidth:"640px",margin:"0 auto",position:"relative"});a.appendChild(this.header());const r=mt(["Today","All-Time"],n=>{const i=n===0?"today":"allTime";i!==this.active&&(this.active=i,this.load())},"fight");r.select(this.active==="today"?0:1);const o=c({margin:"14px 0 2px"});o.appendChild(r.el),a.appendChild(o),this.body=c({marginTop:"14px"}),a.appendChild(this.body),this.root.appendChild(a),document.body.appendChild(this.root),this.refreshBtn=this.headerRefreshBtn,this.load()}header(){const t=c({display:"flex",alignItems:"flex-start",gap:"10px"}),a=c({flex:"1",minWidth:"0"}),r=c({display:"flex",alignItems:"center",gap:"7px",marginBottom:"3px"}),o=c({width:"7px",height:"7px",borderRadius:$.round,background:l.ember,boxShadow:l.emberGlow});o.className="bmf-lb-pulse",r.appendChild(o),r.appendChild(c({fontSize:x.label,fontWeight:k.heavy,letterSpacing:"3px",color:l.emberHi,fontFamily:G},"LIVE TIMING")),a.appendChild(r),a.appendChild(c({fontSize:x.banner,fontWeight:k.black,letterSpacing:"0.5px",lineHeight:"1"},"THE BOARD")),a.appendChild(c({fontSize:x.meta,color:l.dim,marginTop:"5px"},"Global rankings.")),t.appendChild(a);const n=c({display:"flex",gap:"8px",flex:"none"});return this.headerRefreshBtn=Jt({glyph:"⟳",size:36,title:"Refresh",onClick:()=>this.load()}).el,n.appendChild(this.headerRefreshBtn),n.appendChild(Jt({glyph:"✕",size:36,title:"Close",onClick:()=>this.close()}).el),t.appendChild(n),t}close(){window.removeEventListener("keydown",this.onKey),this.root.remove()}onKey(t){t.key==="Escape"&&this.close()}snapKey(){return this.active==="today"?`today:${Xt(new Date)}`:"allTime"}async load(){const t=++this.reqToken;if(!D()){this.renderOffline();return}this.setRefreshing(!0),this.body.replaceChildren(this.skeleton());try{if(this.active==="allTime"){const{rows:a,total:r}=await ys(50);if(t!==this.reqToken)return;const o=a.map((i,s)=>this.fromCareer(i,s+1));let n=o.find(i=>i.mine)??null;if(!n&&this.myName){const i=await Ss(this.myName);if(t!==this.reqToken)return;i&&(n=this.fromCareer(i.entry,i.rank))}this.renderBoard(o,r||o.length,n,!1)}else{const a=Xt(new Date,Za),{rows:r,total:o}=await ws(a,25);if(t!==this.reqToken)return;const n=r.map((s,d)=>this.fromMission(s,d+1));let i=n.find(s=>s.mine)??null;if(!i){const s=await ks(a);if(t!==this.reqToken)return;s&&(i=this.fromMission(s.entry,s.rank))}this.renderBoard(n,o||n.length,i,!0)}}finally{t===this.reqToken&&this.setRefreshing(!1)}}fromMission(t,a){const r=t.client_id===this.myClient||!!this.myName&&t.pilot.toLowerCase()===this.myName.toLowerCase(),o=[t.time_s!=null?rd(t.time_s):"",ir(t.created_at)].filter(Boolean).join("   ·   ");return{rank:a,pilot:t.pilot,value:t.score.toLocaleString(),num:t.score,sub:o,mine:r,key:t.pilot.toLowerCase(),delta:null,tier:null}}fromCareer(t,a){const r=!!this.myName&&t.pilot.toLowerCase()===this.myName.toLowerCase(),o=[`${t.missions} ${t.missions===1?"shift":"shifts"}`,ir(t.last_seen)].filter(Boolean).join("   ·   ");return{rank:a,pilot:t.pilot,value:t.total.toLocaleString(),num:t.total,sub:o,mine:r,key:t.pilot.toLowerCase(),delta:null,tier:je(t.total)}}renderBoard(t,a,r,o){if(t.length===0){const d=c({});o&&d.appendChild(this.todayHeader()),d.appendChild(this.note(o?"No runs today. Fly the shift and set the pace.":"No runs yet. Fly a shift and be first on the board."));const p=this.localPanel();p&&d.appendChild(p),this.body.replaceChildren(d);return}this.applyMovement(t);const n=t[0]?.num??0,i=c({});if(o)i.appendChild(this.todayHeader());else{const d=this.rankStrip();d&&i.appendChild(d)}i.appendChild(this.contextBar(a,r,o));const s=c({borderRadius:$.lg,overflow:"hidden",background:W.table,border:`1px solid ${l.stroke}`});if(Z(s),s.appendChild(this.columnHeader("REP")),t.forEach((d,p)=>s.appendChild(this.row(d,p,p>0?t[p-1].num:null))),i.appendChild(s),i.appendChild(this.caption(t.length,a)),r&&!t.some(d=>d.mine)){const d=o?null:je(r.num);i.appendChild(this.youRow(r,a,n,d))}this.body.replaceChildren(i)}applyMovement(t){const a=this.prevSnaps[this.snapKey()]??null;for(const n of t){const i=a?a[n.key]:void 0;n.delta=typeof i=="number"?i-n.rank:null}const r=sr(),o={};for(const n of t)o[n.key]=n.rank;r[this.snapKey()]=o,od(r)}rankStrip(){const t=Ut();if(t<=0)return null;const a=je(t),r=nn(t),o=c({margin:"2px 2px 14px",padding:"13px 16px",borderRadius:$.lg,background:W.card,border:`1px solid ${l.warmStroke}44`});Z(o),o.appendChild(c({fontSize:x.tag,fontWeight:k.heavy,letterSpacing:"1.6px",color:l.faint,fontFamily:G,marginBottom:"8px"},"YOUR RANK"));const n=c({display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px"}),i=c({display:"inline-flex",alignItems:"center",gap:"9px",minWidth:"0"});i.appendChild(c({width:"10px",height:"10px",borderRadius:$.round,background:a.color,boxShadow:`0 0 12px ${a.color}`,flex:"none"})),i.appendChild(c({fontSize:x.title,fontWeight:k.heavy,color:a.color,letterSpacing:"0.3px"},a.name)),n.appendChild(i),n.appendChild(c({fontFamily:G,fontSize:x.meta,fontWeight:k.bold,color:l.faint,letterSpacing:"0.4px",flex:"none"},`${t.toLocaleString()} REP`)),o.appendChild(n);const s=c({display:"flex",alignItems:"baseline",justifyContent:"space-between",gap:"10px",margin:"11px 0 6px"});s.appendChild(c({fontSize:x.tag,fontWeight:k.bold,letterSpacing:"1.2px",color:l.faint},"RANK ADVANCE")),s.appendChild(c({fontFamily:G,fontSize:x.tag,fontWeight:k.bold,letterSpacing:"0.4px",color:l.dim},r.next?`${r.remaining.toLocaleString()} TO ${r.next.name.toUpperCase()}`:"TOP RANK")),o.appendChild(s);const d=c({height:"6px",borderRadius:$.pill,background:l.track,overflow:"hidden"});return d.appendChild(c({height:"100%",width:`${Math.round(r.frac*100)}%`,borderRadius:$.pill,background:a.color,boxShadow:`0 0 12px ${a.color}`})),o.appendChild(d),o}todayHeader(){const t=c({display:"flex",alignItems:"center",justifyContent:"space-between",gap:"14px",flexWrap:"wrap",margin:"2px 0 14px",padding:"13px 16px",borderRadius:$.lg,background:W.card,border:`1px solid ${l.warmStroke}44`});Z(t);const a=c({minWidth:"0"});return a.appendChild(c({fontSize:x.label,fontWeight:k.heavy,letterSpacing:"2px",color:l.fire},"🔥 TODAY")),a.appendChild(c({fontSize:x.title,fontWeight:k.heavy,marginTop:"2px"},en(new Date))),a.appendChild(c({fontSize:x.meta,color:l.dim,marginTop:"2px"},`${ho(Za)} · ranked by score, then time`)),t.appendChild(a),t}contextBar(t,a,r){const o=c({display:"flex",alignItems:"center",justifyContent:"space-between",gap:"10px",margin:"2px 2px 10px",flexWrap:"wrap"}),n=t===1?"PILOT":"PILOTS";if(o.appendChild(c({fontSize:x.meta,fontWeight:k.bold,letterSpacing:"1.6px",color:l.faint,fontFamily:G},`${t.toLocaleString()} ${n} ${r?"TODAY":"RANKED"}`)),a){const i=c({display:"inline-flex",alignItems:"center",gap:"7px",padding:"5px 11px",borderRadius:$.pill,background:Qa,border:`1px solid ${l.ember}77`,fontSize:x.meta,fontWeight:k.heavy,letterSpacing:"0.4px",color:l.emberHi});i.textContent=`YOU · P${a.rank.toLocaleString()} · ${nr(a.rank,t)}`,o.appendChild(i)}return o}columnHeader(t){const a=c({display:"flex",alignItems:"center",gap:N.gap,padding:"9px var(--lb-px) 8px",borderBottom:`1px solid ${l.stroke}`,background:W.colHead,fontSize:x.tag,fontWeight:k.heavy,letterSpacing:"1.4px",color:l.faint,fontFamily:G});return a.appendChild(c({width:N.bar,flex:"none"})),a.appendChild(c({width:N.pos,flex:"none",textAlign:"center"},"POS")),a.appendChild(c({width:N.move,flex:"none",textAlign:"center"},"Δ")),a.appendChild(c({width:N.avatar,flex:"none"})),a.appendChild(c({flex:"1",minWidth:"0"},"PILOT")),a.appendChild(c({width:N.right,flex:"none",textAlign:"right"},t)),a}row(t,a,r){const o=t.rank<=3,n=td(t.rank),i=or(t.key),s=c({display:"flex",alignItems:"center",gap:N.gap,padding:"9px var(--lb-px)",borderBottom:`1px solid ${l.hair}`,background:t.mine?Qa:t.rank===1?W.rowLeader:a%2?W.rowAlt:"transparent",position:"relative"});s.className="bmf-lb-row",s.style.animationDelay=`${Math.min(a*22,280)}ms`,t.mine&&(s.style.boxShadow=`inset 0 0 0 1px ${Xl}99`),s.appendChild(c({width:N.bar,flex:"none",alignSelf:"stretch",borderRadius:$.pill,background:i})),s.appendChild(c({width:N.pos,flex:"none",textAlign:"center",fontFamily:G,fontSize:o?x.title:x.lg,fontWeight:k.black,color:o?n:l.dim,textShadow:o?`0 0 12px ${n}55`:"none",lineHeight:"1"},`${t.rank}`)),s.appendChild(ed(t.delta)),s.appendChild(ar(t.pilot,i,t.mine));const d=c({flex:"1",minWidth:"0"}),p=c({display:"flex",alignItems:"center",gap:"8px",minWidth:"0",overflow:"hidden"});return p.appendChild(c({flex:"0 1 auto",minWidth:"0",fontSize:x.lg,fontWeight:k.bold,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},t.pilot)),t.mine&&p.appendChild(rr()),d.appendChild(p),(t.tier||t.sub)&&d.appendChild(er(t.tier,t.sub)),s.appendChild(d),s.appendChild(tr(t.value,r===null?null:r-t.num,t.mine)),s}youRow(t,a,r,o){const n=or(t.key),i=c({position:"sticky",bottom:"8px",marginTop:"14px",display:"flex",alignItems:"center",gap:N.gap,padding:"11px var(--lb-px)",borderRadius:$.lg,background:W.youRow,border:`1px solid ${l.ember}99`,boxShadow:`0 0 0 1px ${l.ember}33, 0 -6px 26px rgba(0,0,0,0.55)`});Z(i),i.appendChild(c({width:N.bar,flex:"none",alignSelf:"stretch",borderRadius:$.pill,background:n})),i.appendChild(c({width:N.pos,flex:"none",textAlign:"center",fontFamily:G,fontSize:x.title,fontWeight:k.black,color:l.emberHi},`${t.rank}`)),i.appendChild(c({width:N.move,flex:"none"})),i.appendChild(ar(t.pilot,n,!0));const s=c({flex:"1",minWidth:"0"}),d=c({display:"flex",alignItems:"center",gap:"8px",minWidth:"0",overflow:"hidden"});return d.appendChild(c({flex:"0 1 auto",minWidth:"0",fontSize:x.lg,fontWeight:k.bold,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},t.pilot)),d.appendChild(rr()),s.appendChild(d),s.appendChild(er(o,`${nr(t.rank,a)} of ${a.toLocaleString()} pilots`)),i.appendChild(s),i.appendChild(tr(t.value,t.rank===1?null:r-t.num,!0)),i}caption(t,a){const r=a>t?`Top ${t} of ${a.toLocaleString()} pilots`:`${a.toLocaleString()} ${a===1?"pilot":"pilots"} ranked`,o=c({display:"flex",alignItems:"center",justifyContent:"center",gap:"12px",marginTop:"12px",fontSize:x.meta,color:l.faint,letterSpacing:"0.4px"});o.appendChild(c({},r)),o.appendChild(c({width:"3px",height:"3px",borderRadius:$.round,background:l.faint}));const n=c({display:"inline-flex",alignItems:"center",gap:"9px",fontFamily:G});return n.appendChild(_t("▲",l.ok,"up")),n.appendChild(_t("▼",l.warn,"down")),n.appendChild(_t("NEW",l.emberHi,"")),o.appendChild(n),o}renderOffline(){const t=c({});this.active==="today"&&t.appendChild(this.todayHeader()),t.appendChild(this.note("The global leaderboard is offline. Your scores are still saved on this device. set up the (free) Supabase backend to compete worldwide."));const a=this.localPanel();a&&t.appendChild(a),this.body.replaceChildren(t)}localPanel(){if(this.active==="today")return null;const t=Ut(),a=Jl();if(t<=0&&a<=0)return null;const r=je(t),o=[{label:"Reputation",value:t.toLocaleString()},{label:"Rank",value:r.name,color:r.color},{label:"Best shift",value:a.toLocaleString()}],n=c({maxWidth:"440px",margin:"0 auto",background:W.card,border:`1px solid ${l.warmStroke}44`,borderRadius:$.md,padding:"14px 16px"});Z(n),n.appendChild(c({fontSize:x.label,fontWeight:k.bold,letterSpacing:"2px",color:l.faint,marginBottom:"11px"},"ON THIS DEVICE"));const i=c({display:"flex",gap:"26px",flexWrap:"wrap"});for(const s of o){const d=c({});d.appendChild(c({fontSize:x.title,fontWeight:k.heavy,color:s.color??l.text,lineHeight:"1.1",fontFamily:G},s.value)),d.appendChild(c({fontSize:x.label,fontWeight:k.bold,letterSpacing:"1.2px",color:l.faint,marginTop:"3px"},s.label.toUpperCase())),i.appendChild(d)}return n.appendChild(i),n}skeleton(){const t=c({borderRadius:$.lg,overflow:"hidden",border:`1px solid ${l.stroke}`,background:W.skeleton});for(let a=0;a<7;a++){const r=c({display:"flex",alignItems:"center",gap:N.gap,padding:"11px var(--lb-px)",borderBottom:`1px solid ${l.hair}`});r.appendChild(ot({width:"20px",height:"16px"})),r.appendChild(ot({width:"30px",height:"30px",borderRadius:$.round})),r.appendChild(ot({flex:"1",height:"12px"})),r.appendChild(ot({width:"64px",height:"14px"})),t.appendChild(r)}return t}note(t){return c({fontSize:x.md,color:l.dim,lineHeight:"1.55",textAlign:"center",padding:"26px 16px 22px"},t)}setRefreshing(t){this.refreshBtn.classList.toggle("bmf-lb-spin",t)}}function er(e,t){const a=c({display:"flex",alignItems:"center",gap:"6px",marginTop:"2px",minWidth:"0",overflow:"hidden"});return e&&(a.appendChild(c({width:"6px",height:"6px",borderRadius:$.round,background:e.color,boxShadow:`0 0 6px ${e.color}`,flex:"none"})),a.appendChild(c({fontSize:x.meta,fontWeight:k.bold,color:e.color,whiteSpace:"nowrap",flex:"none"},e.name))),t&&a.appendChild(c({fontSize:x.meta,color:l.dim,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},e?`· ${t}`:t)),a}function ed(e){const t=c({width:N.move,flex:"none",display:"flex",alignItems:"center",justifyContent:"center",gap:"2px",fontFamily:G,fontSize:x.meta,fontWeight:k.heavy,lineHeight:"1"});if(e===null)return t.style.color=l.emberHi,t.style.fontSize=x.tag,t.style.letterSpacing="0.5px",t.textContent="NEW",t.title="New on the board",t;if(e===0)return t.style.color=l.faint,t.textContent="–",t.title="No change",t;const a=e>0;return t.style.color=a?l.ok:l.warn,t.title=`${a?"Up":"Down"} ${Math.abs(e)} since your last visit`,t.appendChild(c({fontSize:x.sm,lineHeight:"1"},a?"▲":"▼")),t.appendChild(c({},`${Math.abs(e)}`)),t}function tr(e,t,a){const r=c({width:N.right,flex:"none",textAlign:"right"});return r.appendChild(c({fontFamily:G,fontSize:x.title,fontWeight:k.heavy,color:a?l.emberHi:l.text,lineHeight:"1.05"},e)),r.appendChild(c({fontFamily:G,fontSize:x.tag,fontWeight:k.bold,color:t===null?l.menu:l.faint,marginTop:"3px",letterSpacing:"0.4px"},t===null?"LEADER":t<=0?"EVEN":`-${Math.round(t).toLocaleString()}`)),r}function _t(e,t,a){const r=c({display:"inline-flex",alignItems:"center",gap:"3px",color:t});return r.appendChild(c({fontWeight:k.heavy},e)),a&&r.appendChild(c({color:l.faint},a)),r}function ot(e){const t=c(e);return t.className="bmf-lb-skel",t}function ar(e,t,a){const r=c({flex:"none",boxSizing:"border-box",width:N.avatar,height:N.avatar,borderRadius:$.round,display:"flex",alignItems:"center",justifyContent:"center",fontSize:x.sm,fontWeight:k.heavy,color:W.avatarInk,background:`linear-gradient(155deg, ${t}, ${t}aa)`,border:`1px solid ${a?l.ember:t}`,boxShadow:a?`0 0 0 2px ${l.ember}66`:"none"});return r.textContent=ad(e),r}function rr(){return c({flex:"none",fontSize:x.tag,fontWeight:k.heavy,letterSpacing:"0.1em",color:l.ink,background:l.ember,borderRadius:$.pill,padding:"2px 7px"},"YOU")}function td(e){return e===1?l.gold:e===2?l.silver:e===3?l.bronze:l.dim}function or(e){let t=0;for(let a=0;a<e.length;a++)t=Math.imul(31,t)+e.charCodeAt(a)|0;return W.team[Math.abs(t)%W.team.length]}function ad(e){const t=e.trim().split(/\s+/).filter(Boolean);return t.length===0?"?":t.length===1?t[0].slice(0,2).toUpperCase():(t[0][0]+t[t.length-1][0]).toUpperCase()}function nr(e,t){return t<10?`P${e} of ${t}`:`Top ${Math.max(1,Math.min(100,Math.round(e/t*100)))}%`}function rd(e){const t=Math.max(0,Math.round(e));return`⏱ ${Math.floor(t/60)}:${(t%60).toString().padStart(2,"0")}`}function ir(e){const t=Date.parse(e);if(!Number.isFinite(t))return"";const a=Math.max(0,(Date.now()-t)/1e3);if(a<60)return"just now";const r=a/60;if(r<60)return`${Math.floor(r)}m ago`;const o=r/60;if(o<24)return`${Math.floor(o)}h ago`;const n=o/24;if(n<7)return`${Math.floor(n)}d ago`;const i=n/7;if(i<5)return`${Math.floor(i)}w ago`;const s=n/30;return s<12?`${Math.floor(s)}mo ago`:`${Math.floor(n/365)}y ago`}const uo="bmf.lb.snap.v1";function sr(){try{const e=localStorage.getItem(uo);if(!e)return{};const t=JSON.parse(e);return t&&typeof t=="object"?t:{}}catch{return{}}}function od(e){try{const t=Object.keys(e);if(t.length>6){const a=t.filter(r=>r!=="allTime").sort().slice(0,t.length-6);for(const r of a)delete e[r]}localStorage.setItem(uo,JSON.stringify(e))}catch{}}let lr=!1;function nd(){if(lr)return;lr=!0;const e=document.createElement("style");e.textContent=`
  /* Column-width tokens + page padding. Default (tablet/desktop) widths; the breakpoints below tighten
     the fixed columns + gap on phones so the flexible PILOT column keeps real width instead of collapsing.
     Kept here (not inline) so the media queries win the cascade. */
  .bmf-lb-root { padding: 30px 16px 56px; --lb-bar: 4px; --lb-pos: 30px; --lb-move: 46px; --lb-avatar: 30px; --lb-right: 96px; --lb-gap: 10px; --lb-px: 13px; }
  @media (max-width: 400px) { .bmf-lb-root { padding: 28px 10px 52px; --lb-pos: 26px; --lb-move: 34px; --lb-avatar: 28px; --lb-right: 86px; --lb-gap: 8px; --lb-px: 11px; } }
  @media (max-width: 340px) { .bmf-lb-root { padding: 26px 8px 48px; --lb-pos: 24px; --lb-move: 30px; --lb-avatar: 26px; --lb-right: 80px; --lb-gap: 6px; --lb-px: 10px; } }
  @keyframes bmf-lb-shimmer { 0% { background-position: -240px 0 } 100% { background-position: 240px 0 } }
  @keyframes bmf-lb-spin { to { transform: rotate(360deg) } }
  @keyframes bmf-lb-in { from { opacity: 0; transform: translateY(6px) } to { opacity: 1; transform: none } }
  @keyframes bmf-lb-pulse { 0%, 100% { opacity: 1; transform: scale(1) } 50% { opacity: 0.45; transform: scale(0.7) } }
  .bmf-lb-skel { background: linear-gradient(90deg, rgba(255,255,255,0.05) 25%, rgba(255,180,120,0.14) 37%, rgba(255,255,255,0.05) 63%); background-size: 480px 100%; animation: bmf-lb-shimmer 1.2s infinite linear; border-radius: 6px; }
  .bmf-lb-spin { animation: bmf-lb-spin 0.7s linear infinite; }
  .bmf-lb-row { animation: bmf-lb-in 0.28s ease both; }
  .bmf-lb-pulse { animation: bmf-lb-pulse 1.8s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) { .bmf-lb-row, .bmf-lb-pulse { animation: none !important; } }
  `,document.head.appendChild(e)}const id=["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];function Ct(e){const t=typeof e=="number"?e:typeof e=="string"?parseFloat(e):NaN;return Number.isFinite(t)?t:null}function z(e,t=""){return a=>{const r=Ct(a);if(r==null)return"—";const o=r.toLocaleString(void 0,{minimumFractionDigits:e,maximumFractionDigits:e});return t?`${o} ${t}`:o}}function oe(e){return e==null||e===""?"—":String(e)}function sd(e){const t=Ct(e);return t==null?"—":`${Math.round(t)}° ${id[Math.round(t%360/22.5)%16]}`}function go(e){const t=Ct(e);return t==null?"—":t?"Yes":"No"}function ld(e){const t=Ct(e);return t==null||t<0?"—":`${Math.round(t)} %`}const dd={FUL:"Full response",MOD:"Modified response",MON:"Monitored",NDR:"No defined response"};function vo(e){if(e==null||e==="")return"—";const t=String(e).toUpperCase();return dd[t]??String(e)}function cd(e){if(e==null||e==="")return"—";const t=String(e).trim().toUpperCase();return t==="H"?"Human":t==="L"?"Lightning":t==="U"||t==="UND"||t==="UNK"?"Unknown":String(e)}function Qt(e){const t=Ce(e);return t?new Date(t).toLocaleString(void 0,{month:"short",day:"numeric",hour:"2-digit",minute:"2-digit"}):"—"}const pd=[{group:"Detection",fields:[{key:"rep_date",label:"Reported",fmt:Qt},{key:"agency",label:"Agency",fmt:oe},{key:"satellite",label:"Satellite",fmt:oe},{key:"sensor",label:"Sensor",fmt:oe},{key:"source",label:"Source",fmt:oe},{key:"frp",label:"Fire radiative power",fmt:z(1,"MW")}]},{group:"Fire behaviour",fields:[{key:"hfi",label:"Head fire intensity",fmt:z(0,"kW/m")},{key:"ros",label:"Rate of spread",fmt:z(2,"m/min")},{key:"fuel",label:"Fuel type",fmt:oe},{key:"sfc",label:"Surface fuel consumption",fmt:z(2,"kg/m²")},{key:"tfc",label:"Total fuel consumption",fmt:z(2,"kg/m²")},{key:"cfb",label:"Crown fraction burned",fmt:z(0,"%")},{key:"estarea",label:"Estimated area",fmt:z(1,"ha")},{key:"pconif",label:"Conifer cover",fmt:z(0,"%")}]},{group:"Fire Weather Index System",fields:[{key:"ffmc",label:"Fine Fuel Moisture Code (FFMC)",fmt:z(1)},{key:"dmc",label:"Duff Moisture Code (DMC)",fmt:z(1)},{key:"dc",label:"Drought Code (DC)",fmt:z(1)},{key:"isi",label:"Initial Spread Index (ISI)",fmt:z(1)},{key:"bui",label:"Buildup Index (BUI)",fmt:z(1)},{key:"fwi",label:"Fire Weather Index (FWI)",fmt:z(1)}]},{group:"Weather",fields:[{key:"temp",label:"Temperature",fmt:z(1,"°C")},{key:"rh",label:"Relative humidity",fmt:z(0,"%")},{key:"ws",label:"Wind speed",fmt:z(1,"km/h")},{key:"wd",label:"Wind direction",fmt:sd},{key:"pcp",label:"Precipitation (24h)",fmt:z(1,"mm")}]},{group:"Site",fields:[{key:"elev",label:"Elevation",fmt:z(0,"m")},{key:"ecozone",label:"Ecozone",fmt:oe},{key:"pcuring",label:"Grass curing",fmt:z(0,"%")},{key:"greenup",label:"Green-up",fmt:go}]}],fd=[{group:"Status",fields:[{key:"field_stage_of_control_status",label:"Stage of control",fmt:e=>Ve(e)},{key:"field_fire_size",label:"Size",fmt:z(1,"ha")},{key:"field_percent_contained",label:"Contained",fmt:ld},{key:"field_response_type",label:"Response",fmt:vo}]},{group:"Fire",fields:[{key:"field_system_fire_id",label:"Fire ID",fmt:oe},{key:"field_agency_fire_id",label:"Agency fire #",fmt:oe},{key:"field_system_fire_cause",label:"Cause",fmt:cd},{key:"field_fire_was_prescribed",label:"Prescribed burn",fmt:go}]},{group:"Reported",fields:[{key:"field_situation_report_date",label:"Situation report",fmt:Qt},{key:"field_status_date",label:"Status updated",fmt:Qt},{key:"field_agency_data_timezone",label:"Agency timezone",fmt:oe}]}],ip={OC:{fill:P.ocFill,ring:P.ocRing,weight:1.8,dim:!1},BH:{fill:P.bhFill,ring:P.bhRing,weight:1.5,dim:!1},UC:{fill:null,ring:P.ucRing,weight:1.6,dim:!1},OUT:{fill:P.outFill,ring:P.outRing,weight:1,dim:!0},UNK:{fill:P.bhFill,ring:P.bhRing,weight:1.2,dim:!0}},hd={OC:1,BH:.55,UC:.22,OUT:0,UNK:.35},sp={low:l.emberHi,moderate:l.ember,high:l.warn,extreme:l.warn},nt=["satellite","console","daylight"],md=[{name:"Vancouver",lat:49.28,lon:-123.12,tier:0},{name:"Calgary",lat:51.05,lon:-114.07,tier:0},{name:"Edmonton",lat:53.55,lon:-113.49,tier:0},{name:"Saskatoon",lat:52.13,lon:-106.67,tier:0},{name:"Regina",lat:50.45,lon:-104.62,tier:0},{name:"Winnipeg",lat:49.9,lon:-97.14,tier:0},{name:"Thunder Bay",lat:48.38,lon:-89.25,tier:0},{name:"Toronto",lat:43.65,lon:-79.38,tier:0},{name:"Ottawa",lat:45.42,lon:-75.7,tier:0},{name:"Montréal",lat:45.5,lon:-73.57,tier:0},{name:"Québec City",lat:46.81,lon:-71.21,tier:0},{name:"Halifax",lat:44.65,lon:-63.58,tier:0},{name:"St. John's",lat:47.56,lon:-52.71,tier:0},{name:"Fort McMurray",lat:56.73,lon:-111.38,tier:0},{name:"Yellowknife",lat:62.45,lon:-114.37,tier:0},{name:"Whitehorse",lat:60.72,lon:-135.05,tier:0},{name:"Victoria",lat:48.43,lon:-123.37,tier:1},{name:"Kelowna",lat:49.88,lon:-119.5,tier:1},{name:"Kamloops",lat:50.67,lon:-120.33,tier:1},{name:"Prince George",lat:53.92,lon:-122.75,tier:1},{name:"Fort St. John",lat:56.25,lon:-120.85,tier:1},{name:"Grande Prairie",lat:55.17,lon:-118.8,tier:1},{name:"Red Deer",lat:52.27,lon:-113.81,tier:1},{name:"Lethbridge",lat:49.69,lon:-112.84,tier:1},{name:"Prince Albert",lat:53.2,lon:-105.75,tier:1},{name:"Brandon",lat:49.85,lon:-99.95,tier:1},{name:"Thompson",lat:55.74,lon:-97.86,tier:1},{name:"Sudbury",lat:46.49,lon:-80.99,tier:1},{name:"Timmins",lat:48.48,lon:-81.33,tier:1},{name:"Sault Ste. Marie",lat:46.52,lon:-84.33,tier:1},{name:"North Bay",lat:46.31,lon:-79.46,tier:1},{name:"Hamilton",lat:43.26,lon:-79.87,tier:1},{name:"London",lat:42.98,lon:-81.25,tier:1},{name:"Windsor",lat:42.31,lon:-83.04,tier:1},{name:"Fredericton",lat:45.96,lon:-66.64,tier:1},{name:"Moncton",lat:46.09,lon:-64.78,tier:1},{name:"Charlottetown",lat:46.24,lon:-63.13,tier:1},{name:"Sept-Îles",lat:50.22,lon:-66.38,tier:1},{name:"Iqaluit",lat:63.75,lon:-68.52,tier:1},{name:"Williams Lake",lat:52.13,lon:-122.14,tier:1},{name:"Dawson Creek",lat:55.76,lon:-120.24,tier:1},{name:"Nanaimo",lat:49.16,lon:-123.94,tier:2},{name:"Penticton",lat:49.49,lon:-119.59,tier:2},{name:"Vernon",lat:50.27,lon:-119.27,tier:2},{name:"Cranbrook",lat:49.51,lon:-115.77,tier:2},{name:"Banff",lat:51.18,lon:-115.57,tier:2},{name:"Jasper",lat:52.87,lon:-118.08,tier:2},{name:"Hinton",lat:53.4,lon:-117.57,tier:2},{name:"Slave Lake",lat:55.28,lon:-114.77,tier:2},{name:"Peace River",lat:56.23,lon:-117.29,tier:2},{name:"Cold Lake",lat:54.46,lon:-110.18,tier:2},{name:"Lloydminster",lat:53.28,lon:-110,tier:2},{name:"La Ronge",lat:55.1,lon:-105.28,tier:2},{name:"Flin Flon",lat:54.77,lon:-101.86,tier:2},{name:"The Pas",lat:53.83,lon:-101.25,tier:2},{name:"Churchill",lat:58.77,lon:-94.17,tier:2},{name:"Kenora",lat:49.77,lon:-94.49,tier:2},{name:"Chibougamau",lat:49.92,lon:-74.37,tier:2},{name:"Gander",lat:48.95,lon:-54.61,tier:2},{name:"Corner Brook",lat:48.95,lon:-57.95,tier:2},{name:"Sydney",lat:46.14,lon:-60.19,tier:2},{name:"Fort Nelson",lat:58.81,lon:-122.7,tier:2},{name:"High Level",lat:58.52,lon:-117.14,tier:2},{name:"Hay River",lat:60.82,lon:-115.8,tier:2},{name:"Fort Smith",lat:60,lon:-111.89,tier:2},{name:"Inuvik",lat:68.36,lon:-133.72,tier:2},{name:"Norman Wells",lat:65.28,lon:-126.83,tier:2}],bd=6371;function ud(e,t,a,r){const o=Math.PI/180,n=(a-e)*o,i=(r-t)*o,s=Math.sin(n/2)**2+Math.cos(e*o)*Math.cos(a*o)*Math.sin(i/2)**2;return 2*bd*Math.asin(Math.min(1,Math.sqrt(s)))}function gd(e,t){let a=null;for(const r of md){const o=ud(e,t,r.lat,r.lon);(!a||o<a.km)&&(a={name:r.name,km:o})}return a}const dr=200;function vd(e,t=12){const a=[];for(const r of e){const o=hd[r.stage]??0;if(o<=0)continue;const n=gd(r.lat,r.lon),i=Math.log10(1+Math.max(0,r.sizeHa)),s=n?1+Math.max(0,(dr-n.km)/dr):1;a.push({fire:r,near:n,score:(i+.15)*o*s})}return a.sort((r,o)=>o.score-r.score||o.fire.sizeHa-r.fire.sizeHa),a.slice(0,Math.max(0,t))}const xo="bmf.handling.v1",cr=e=>e==="easy"||e==="real";let lt=null;function xd(){if(lt)return lt;const e=new URLSearchParams(location.search).get("handling");let t=null;try{t=localStorage.getItem(xo)}catch{}return lt=cr(e)?e:cr(t)?t:"easy"}function wd(e){lt=e;try{localStorage.setItem(xo,e)}catch{}}function yd(){const e=["easy","real"],t=mt(["Easy","Real"],a=>wd(e[a]),"fight");return t.el.setAttribute("aria-label","Handling"),t.select(e.indexOf(xd())),t.el}const bt=["low","med","high"],wo="bmf.quality.v1",Bt="bmf.quality.boot",kd=25e3;function yo(){try{const e=JSON.parse(localStorage.getItem(wo)??"null");return e&&bt.includes(e.level)?{level:e.level,chosen:!!e.chosen}:null}catch{return null}}function ko(e){try{localStorage.setItem(wo,JSON.stringify(e))}catch{}}function Sd(){return typeof navigator>"u"?!1:/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent??"")||/Macintosh/i.test(navigator.userAgent??"")&&(navigator.maxTouchPoints??0)>1}function ua(){if(typeof location<"u"){const e=new URLSearchParams(location.search).get("quality");if(e&&bt.includes(e))return e}return yo()?.level??Cd()}function Cd(){const e=typeof navigator<"u"?navigator:{};return Sd()&&!e.brave&&e.deviceMemory!==void 0&&e.deviceMemory<3?"low":"high"}function Md(e){ko({level:e,chosen:!0})}function $d(e){if(e==="slow"&&yo()?.chosen)return;const t=ua();ko({level:bt[Math.max(0,bt.indexOf(t)-1)],chosen:!1})}function lp(){try{sessionStorage.getItem(Bt)&&$d("crash"),sessionStorage.setItem(Bt,"1");const e=()=>sessionStorage.removeItem(Bt);window.setTimeout(e,kd),window.addEventListener("pagehide",e),document.addEventListener("visibilitychange",e)}catch{}}const dt=[{id:"erosion",label:"Erosion",sub:"Ridges, gullies, scree",icon:"mountain",byTier:{low:"off",med:"low",high:"high"}},{id:"ground",label:"Ground",sub:"Rock, brush, forest floor",icon:"map",byTier:{low:"low",med:"low",high:"high"}},{id:"trees",label:"Trees",sub:"Needles, leaves, branches",icon:"tree",byTier:{low:"low",med:"low",high:"high"}},{id:"buildings",label:"Buildings",sub:"Houses, pads, bridges",icon:"house",byTier:{low:"low",med:"low",high:"high"}},{id:"sky",label:"Sky",sub:"Sunlight, haze, clouds",icon:"sun",byTier:{low:"low",med:"low",high:"high"}},{id:"fire",label:"Fire and smoke",sub:"Flames, coals, smoke columns",icon:"fire",byTier:{low:"low",med:"low",high:"high"}},{id:"beams",label:"Sunbeams",sub:"Light through smoke, clouds",icon:"spark",byTier:{low:"off",med:"low",high:"high"}},{id:"sheen",label:"Reflections",sub:"Sky on paint and glass",icon:"heli",byTier:{low:"low",med:"low",high:"high"}},{id:"air",label:"Air",sub:"Wind, rotor trails, exhaust",icon:"wind",byTier:{low:"low",med:"high",high:"high"}}],ga="bmf.fx.v1",pr=e=>e==="off"||e==="low"||e==="high";function So(){try{const e=JSON.parse(localStorage.getItem(ga)??"{}");return e&&typeof e=="object"?e:{}}catch{return{}}}function fr(e,t=ua()){const a=new URLSearchParams(location.search).get("fx");for(const o of a?.split(",")??[]){const[n,i]=o.split(":");if(n===e&&pr(i))return i}const r=So()[e];return pr(r)?r:dt.find(o=>o.id===e).byTier[t]}function Ld(e,t){try{localStorage.setItem(ga,JSON.stringify({...So(),[e]:t}))}catch{}}function Ad(){try{localStorage.removeItem(ga)}catch{}}const hr="bmf.audio.muted.v1";function Dt(){return Se()??{name:"",mapId:"saskatchewan",heliId:Ji()}}let Fe=null;function Td(){Fe?.close(),Zl()}function Co(e,t,a,r=so()){Vo();const o=document.createElement("div");o.className="bmf-app front-nav",o.style.zIndex="60",o.innerHTML=Jo+`<div class="scene"></div><div class="embers"></div><div class="pad"><div class="appbar"><div class="ttl">${e}</div></div>${t}</div>`+r,document.body.appendChild(o);const n=o.querySelector(".embers");n&&ur(n,10);const i=()=>{window.removeEventListener("keydown",s),a?.(),o.remove(),Fe&&Fe.close===i&&(Fe=null)};function s(d){d.key==="Escape"&&i()}return window.addEventListener("keydown",s),Fe={close:i},{root:o,close:i}}function Mo(e,t){return e.map(a=>{const r=a.fields.filter(o=>{const n=t[o.key];return n!=null&&n!==""}).map(o=>`<div class="frow"><span class="fk">${o.label}</span><span class="fv">${h(o.fmt(t[o.key]))}</span></div>`).join("");return r?`<div class="fgroup"><div class="fgh">${a.group}</div>${r}</div>`:""}).join("")}function $o(e){const t=e.filter(a=>a.label&&a.label!=="—").map(a=>`<span class="chip ghost mchip">${w(a.icon)}${h(a.label)}</span>`).join("");return t?`<div class="chiprow">${t}</div>`:""}function Lo(e,t){const a=(e||"").toUpperCase(),r=Nr(t);return a?`${a} · ${r}`:r}function Ge(e,t){return`<div class="fstat"><span class="fsv">${h(e)}</span><span class="fsl">${h(t)}</span></div>`}function Ed(e){const t=[];e.hfi>0&&t.push(Ge(Math.round(e.hfi).toLocaleString(),"Head-fire intensity · kW/m"));const a=Number(e.props.frp);return Number.isFinite(a)&&a>0&&t.push(Ge(a.toLocaleString(void 0,{maximumFractionDigits:1}),"Radiative power · MW")),t.length?`<div class="fsum">
      <div class="fsum-def">${h(eo(e.severity))}-intensity satellite heat detection.</div>
      <div class="fsum-facts">${t.join("")}</div>
    </div>`:""}function Rd(e){return pl(e)<0?"":`<div class="fscale" role="img" aria-label="Stage of control: ${h(Ve(e))}">`+Qr.map(t=>`<i class="fseg${t.stage===e?` cur ${t.stage.toLowerCase()}`:""}"></i>`).join("")+"</div>"}function zd(e){const t=parseFloat(ut(e.props,Fd)),a=e.source?ut(e.props,Ao):vo(e.props.field_response_type),r=[];return e.sizeHa>=0&&r.push(Ge(ee.fireSize(e.sizeHa),"Size")),Number.isFinite(t)&&t>0&&t<=100&&r.push(Ge(`${Math.round(t)}%`,"Contained")),a&&a!=="—"&&r.push(Ge(a,"Response")),`<div class="fsum">
      ${Rd(e.stage)}
      <div class="fsum-def">${h(fl(e.stage))}</div>
      ${r.length?`<div class="fsum-facts">${r.join("")}</div>`:""}
    </div>`}function Hd(e){const t=$o([{icon:"fire",label:"Satellite hotspot"},{icon:"pin",label:Lo(e.agency,e.country)},{icon:"clock",label:fa(e.at)}]);return`<div class="fsheet-head">
      <div class="grow" style="min-width:0;">
        <div class="fsheet-ttl">${ee.coords(e.lat,e.lon)}</div>
        <div class="s">Thermal detection</div>
      </div>
      <span class="${bl(e.severity)}">${eo(e.severity)}</span>
      <button class="iconbtn" data-lf-close aria-label="Close detail">${w("close")}</button>
    </div>
    ${t}
    ${Ed(e)}
    <div>${Mo(pd,e.props)}</div>`}const Ao=["RESPONSE_TYPE_DESC","ResponseType","RESPONSE_OBJECTIVE","responsecategory"],To=["PercentContained","percent_contained"],Fd=["field_percent_contained",...To],Id=[{label:"Cause",keys:["FIRE_CAUSE","GENERAL_CAUSE","Cause","cause","CAUSE"]},{label:"Response",keys:Ao},{label:"Type",keys:["FIRE_TYPE","FireType","fire_type"]},{label:"Contained",keys:To},{label:"District",keys:["DISTRICT_NAME","FIRE_DISTRICT_NAME","REGION","region","FIRE_CENTRE"]}],Od=new Set(["Response","Contained"]);function ut(e,t){for(const a of t){const r=e[a];if(r!=null&&String(r).trim()!=="")return String(r).trim()}return""}function Nd(e){const t=[`<div class="frow"><span class="fk">Source</span><span class="fv">${h((e.agency||"").toUpperCase())} provincial agency</span></div>`];e.fireId&&t.push(`<div class="frow"><span class="fk">Fire ID</span><span class="fv">${h(e.fireId)}</span></div>`);for(const a of Id){if(Od.has(a.label))continue;const r=ut(e.props,a.keys);r&&t.push(`<div class="frow"><span class="fk">${a.label}</span><span class="fv">${h(r)}</span></div>`)}return`<div class="fgroup"><div class="fgh">Fire details</div>${t.join("")}</div>`}function Pd(e){const t=e.name?h(e.name):e.fireId?h(e.fireId):ee.coords(e.lat,e.lon),a=e.source?Nd(e):`<div>${Mo(fd.slice(1),e.props)}</div>`,r=e.source?ut(e.props,["FIRE_TYPE","FireType","fire_type"]):"",o=$o([{icon:"fire",label:r||"Wildfire"},{icon:"pin",label:Lo(e.agency,e.country)},{icon:"clock",label:fa(e.at)}]);return`<div class="fsheet-head">
      <div class="grow" style="min-width:0;">
        <div class="fsheet-ttl">${t}</div>
        <div class="fsheet-stage"><span class="${Zr(e.stage)}">${h(Ve(e.stage))}</span></div>
      </div>
      <button class="iconbtn" data-lf-close aria-label="Close detail">${w("close")}</button>
    </div>
    ${o}
    ${zd(e)}
    <div data-lf-hist></div>
    ${a}
    <p class="alertnote">${h(oo)}</p>`}function it(e){return new Date(e).toLocaleDateString(void 0,{month:"short",day:"numeric",timeZone:"UTC"})}function _d(e,t,a){const r=T=>T.reportedAt||T.observedAt,o=(e??[]).filter(T=>T.sizeHa>=0).sort((T,Y)=>r(T)-r(Y)),n=[];for(const T of e??[])(!n.length||n[n.length-1]!==T.stage)&&n.push(T.stage);const i=o.length>=1&&o.some(T=>T.sizeHa>0),s=n.length>=2;if(!e?.length&&!t)return"";const d=864e5,p=T=>Date.parse(`${T}T00:00:00Z`);let m=i?r(o[0]):1/0,g=i?r(o[o.length-1]):-1/0;t&&(m=Math.min(m,p(t.days[0].day)),g=Math.max(g,p(t.days[t.days.length-1].day)+d));const b=Number.isFinite(m)&&g>m,u=!!t&&t.days.some(T=>T.frp>0),E=new Set(o.map(T=>T.sizeHa)).size,F=!!t&&!t.clipped,I=i&&(E>=2||!F);let M="",$e="";if(b){const V=Math.max(1,g-m),ae=Te=>2+(Te-m)/V*248;let de="";if(t){const Ee=Math.max(...t.days.map(_=>_.frp),0),re=Math.max(...t.days.map(_=>_.count),1),q=t.days.map((_,Re)=>{const B=ae(p(_.day)),J=Math.max(.8,ae(p(_.day)+d)-B),ue=_.count/re,Je=Ee>0?_.frp/Ee:ue,ze=Math.max(1.4,ue*34),Xe=t.clipped&&Re===0?"url(#fclip)":"var(--ember)";return`<rect x="${B.toFixed(1)}" y="${(38-ze).toFixed(1)}" width="${J.toFixed(1)}" height="${ze.toFixed(1)}" fill="${Xe}" fill-opacity="${(.42+.58*Je).toFixed(2)}"/>`}).join(""),U=t.clipped?'<defs><pattern id="fclip" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="3" fill="var(--ember)" fill-opacity="0.35"/><line x1="0" y1="0" x2="0" y2="3" stroke="var(--ember)" stroke-width="1.4"/></pattern></defs>':"",K=38 .toFixed(1);de=`<div class="flane-h">Fire activity${u?" · satellite heat":""}</div><svg class="flane-svg" viewBox="0 0 252 42" preserveAspectRatio="none" role="img" aria-label="Satellite-detected fire activity per day over the fire's life: column height is detections that day, warmth is peak intensity">`+U+`<line x1="2" y1="${K}" x2="250" y2="${K}" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke"/>`+q+"</svg>"}let Be="";if(I){const Ee=Math.max(...o.map(B=>B.sizeHa),1),re=B=>(33-B/Ee*28).toFixed(1),q=[];let U="";for(const B of o){const J=ae(r(B)).toFixed(1),ue=re(B.sizeHa);U&&q.push(`${J},${U}`),q.push(`${J},${ue}`),U=ue}q.push(`${250 .toFixed(1)},${U}`);const K=q.join(" "),_=33 .toFixed(1),Re=`${ae(r(o[0])).toFixed(1)},${_} ${K} ${250 .toFixed(1)},${_}`;Be=`<div class="flane-h">Reported size</div><svg class="flane-svg" viewBox="0 0 252 38" preserveAspectRatio="none" role="img" aria-label="Reported fire size over time"><line x1="2" y1="${_}" x2="250" y2="${_}" stroke="var(--hair)" stroke-width="1" vector-effect="non-scaling-stroke"/><polygon points="${Re}" fill="var(--ember-12)" stroke="none"/><polyline points="${K}" fill="none" stroke="var(--ember-hi)" stroke-width="1.75" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`}const ce=`${!!t&&t.clipped&&p(t.days[0].day)<=m?"before ":""}${it(m)}`,De=it(g-1);M=de||Be?`<div class="fchart">${de}${Be}<div class="fcap"><span>${h(ce===De?"":ce)}</span><span>${h(De)}</span></div></div>`:""}if(i){const Y=(a.sizeHa>=0?a.sizeHa:o[o.length-1].sizeHa)-o[0].sizeHa,V=Y>1?"▲":Y<-1?"▼":"•",ae=Y>1?"grew":Y<-1?"shrank":"held",de=Math.abs(Y)>=1?` ${h(ee.fireSize(Math.abs(Y)))}`:"";$e=`<div class="frow"><span class="fk">Reported change</span><span class="fv">${V} ${ae}${de} since ${h(it(r(o[0])))}</span></div>`}const $t=t?`<div class="frow"><span class="fk">First detected</span><span class="fv">${h(`${t.clipped?"before ":"~"}${it(t.firstAt)} · ${t.total.toLocaleString()} detections`)}</span></div>`:"",le=s?`<div class="frow"><span class="fk">Stage path</span><span class="fv">${h(n.map(T=>Ve(T)).join(" → "))}</span></div>`:"",Le=!M&&!s?`<div class="frow"><span class="fk">Reported change</span><span class="fv" style="color:var(--faint)">${h(a.stage==="OUT"?"Reported out — no further change":a.stage==="UC"?"Under control — no size change recorded yet":a.stage==="BH"?"Holding — no size change recorded yet":"No changes recorded yet")}</span></div>`:"",_e=`<p class="alertnote" style="margin-top:6px;">${t?`Fire activity = satellite thermal detections within ~10 km, per day (taller = more detections${u?", warmer = more intense":""}); nearby fires can overlap. ${t.clipped?"The hatched first column is where our record begins, not the fire — the archive fetch hit its row limit. ":""}`:""}Sizes are agency estimates, revised at each report${t?"":"; the fire may have been burning before tracking began"}.</p>`;return`<div class="fgroup"><div class="fgh">Fire timeline</div>${M}${$t}${$e}${le}${Le}${_e}</div>`}function Bd(e){const t=ee.console,a=ee.strip;if(e.scope==="down")return`<div class="fread down">${w("shield","fread-ic")}<span>${h(a.down)}</span></div>`;const r=b=>b.toLocaleString(),o=e.scope==="foreign",n=o?e.hotspots:e.active,i=h(o?a.detectionsLabel:t.burningLabel(n??0)),s=n==null?`<div class="fread-main"><span class="fread-na">${h(a.na)}</span><span class="fread-cap">${i} ${h(t.burningIn(e.label))}</span></div>`:`<div class="fread-main">
        <b class="fread-num">${h(r(n))}</b>
        <span class="fread-cap"><span class="fread-what">${i}</span><span class="fread-where">${h(t.burningIn(e.label))}</span></span>
      </div>`;let d="";if(e.byStage){const b=e.byStage;if(b.OC+b.BH+b.UC>0){const E=I=>b[I]>0?`<i class="${I.toLowerCase()}" style="flex:${b[I]}" title="${h(t.stage[I])}"></i>`:"",F=I=>`<span class="tkey ${I.toLowerCase()}"><i></i><b>${h(r(b[I]))}</b>${h(t.stage[I])}</span>`;d=`<div class="fread-threat">
        <div class="tbar">${E("OC")}${E("BH")}${E("UC")}</div>
        <div class="tkeys">${F("OC")}${F("BH")}${F("UC")}</div>
      </div>`}}const p=(b,u)=>b==null?"":`<span class="fread-stat"><b>${h(b)}</b><i>${h(u)}</i></span>`,m=[p(e.reportedToday!=null?r(e.reportedToday):null,t.todayLabel),p(e.areaBurnedHa!=null?ee.fireSize(e.areaBurnedHa):null,t.areaLabel),p(e.prepLevel!=null?`L${e.prepLevel}`:null,t.prepLabel)].join(""),g=e.asOfMs?`<span class="fread-stamp">${h(to(e.asOfMs))}</span>`:"";return`<div class="fread">
    <div class="fread-lead"><span class="fread-live"><i></i>${h(t.liveTag)}</span>${s}</div>
    ${d}
    <div class="fread-side">${m}${g}</div>
  </div>`}function Dd(e){const t=ee.console,a=`<div class="frail-head">
      <div class="grow" style="min-width:0;">
        <div class="frail-ttl">${h(t.railTitle)}</div>
        <div class="frail-sub">${h(t.railSub)}</div>
      </div>
      <button class="iconbtn frail-x" data-lf-railclose aria-label="Close">${w("close")}</button>
    </div>`;if(!e.length)return`${a}<div class="frail-empty">${h(t.railEmpty)}</div>`;const r=e.map((n,i)=>{const s=n.fire,d=s.sizeHa>0?ee.fireSize(s.sizeHa):t.sizeUnknown,p=n.near?h(t.near(n.near.km,n.near.name)):"",m=s.name?h(s.name):h(s.fireId||t.unnamed);return`<button class="frow" type="button" data-lf-focus="${i}">
        <span class="frow-rank">${i+1}</span>
        <span class="frow-body">
          <span class="frow-top"><b class="frow-size${s.sizeHa>0?"":" unk"}">${h(d)}</b><span class="${Zr(s.stage)}">${h(Ve(s.stage))}</span></span>
          <span class="frow-near">${p}</span>
          <span class="frow-id">${m}</span>
        </span>
        ${w("chevron-right","frow-go")}
      </button>`}).join(""),o=`<div class="frail-key">
      <div class="fkey-ttl">${h(t.keyTitle)}</div>
      <div class="fkey-size"><i class="s1"></i><i class="s2"></i><i class="s3"></i><span>${h(t.keySize)}</span></div>
      <div class="fkey-stages">
        <span class="fkey-st"><i class="oc"></i>${h(t.keyOc)}</span>
        <span class="fkey-st"><i class="bh"></i>${h(t.keyBh)}</span>
        <span class="fkey-st"><i class="uc"></i>${h(t.keyUc)}</span>
      </div>
    </div>`;return`${a}<div class="frail-list">${r}</div>${o}<div class="frail-note">${h(t.railNote)}</div>`}function dp(e,t){Fe?.close();const a=Or.map(f=>`<option value="${f.id}">${f.label}</option>`).join(""),r=ee,o=new Date(`${Hs()}T00:00:00Z`).toLocaleDateString(void 0,{month:"short",day:"numeric",timeZone:"UTC"}),n=`<div class="fstat-ticker" data-lf-ticker><span class="fstat-load">${h(r.bannerLoading)}</span></div>`,i=[{id:"reported",tier:"fires",label:r.layers.reported,hint:r.layerHint.reported,swatch:"oc"},{id:"hotspots",tier:"fires",label:r.layers.hotspots,hint:r.layerHint.hotspots,swatch:"ramp"},{id:"perimeters",tier:"fires",label:r.layers.perimeters,hint:r.layerHint.perimeters,swatch:"scar"},{id:"out",tier:"fires",label:r.layers.out,hint:r.layerHint.out,swatch:"neutral"},{id:"fwi",tier:"weather",label:r.layers.fwi,hint:r.layerHint.fwi,swatch:"fwiramp"},{id:"smoke",tier:"weather",label:r.layers.smoke,hint:r.layerHint.smoke,swatch:"smoke"}],s=new Set(["fwi","smoke"]),d={reported:!0,out:!1,hotspots:!0,perimeters:!0,fwi:!1,smoke:!1},p=`<div class="firewrap">
    <div class="firebar">
      ${t??""}
      <select class="firesel" data-lf-region aria-label="Region filter">${a}</select>
      <span class="grow"></span>
      <button class="iconbtn" data-lf-refresh aria-label="Refresh">${w("refresh")}</button>
    </div>
    <div class="firestats" data-lf-stats>${n}</div>
    <div class="firemapwrap">
      <!-- The triage rail. On a wide screen it DOCKS beside the map as a real flex sibling — it TAKES
           width rather than covering it, so the map measures what it can actually show and nothing
           under the rail gets clipped. On a phone there's no room for a permanent dock, so it goes
           absolute and is summoned by the ⚠ float button as a bottom sheet. One builder, two
           placements, driven entirely by CSS. -->
      <aside class="firerail" data-lf-rail></aside>
      <!-- Everything that floats over the MAP lives in this column, not in .firemapwrap — otherwise
           the legend, the scrubber and the detail sheet all anchor to the wrap's left edge and slide
           under the docked rail. -->
      <div class="firemapcol">
      <div class="firemap" data-lf-map></div>
      <!-- Honest "feeds down" banner: shown ONLY when BOTH authoritative sources (CIFFC reported + national
           summary) are unreachable, so a blank basemap never reads as "no fires". Toggled after each load. -->
      <div class="firedown" data-lf-down hidden role="status">
        <b>${h(r.offlineTitle)}</b>
        <span>${h(r.offlineBody)}</span>
        <a href="${Ka.summary.url}" target="_blank" rel="noopener">Official sources ↗</a>
      </div>
      <div class="firefloat">
        <button class="fmbtn threats" data-lf-threats aria-label="${h(r.console.railBtn)}" title="${h(r.console.railBtn)}">${w("alert")}</button>
        <button class="fmbtn" data-lf-layers aria-label="${h(r.layersBtn)}" title="${h(r.layersBtn)}">${w("layers")}<span class="fmn" data-lf-layern></span></button>
        <button class="fmbtn" data-lf-firewx aria-pressed="false" aria-label="${h(r.fireWxBtn)}" title="${h(r.fireWxBtn)}">${w("fire")}</button>
        <!-- Basemap cycle: satellite imagery (default — the one that answers "where is this?") →
             the abstract dark console (least noise, marks read hardest) → daylight (a dark map
             genuinely loses its marks outdoors in glare). The glyph names what you'd switch TO. -->
        <button class="fmbtn" data-lf-day aria-label="${h(r.console.basemap.console)}" title="${h(r.console.basemap.console)}">${w("moon")}</button>
      </div>
      <div class="firebottom">
        <div class="firelegend" data-lf-legend hidden aria-hidden="true">
          <div class="fl-scale">${Kt.map(f=>`<i class="fl-sw" style="background:${f.color}" title="${f.label}"></i>`).join("")}</div>
          <div class="fl-labels">${Kt.map(f=>`<span class="fl-lb">${f.label}</span>`).join("")}</div>
        </div>
      <div class="firescrub" data-lf-scrub hidden>
        <button class="iconbtn" data-lf-play aria-label="Play forecast">${w("play")}</button>
        <div class="scrubtrack" data-lf-scrubtrack>
          <input type="range" class="scrubrange" data-lf-range min="0" max="0" value="0" step="1" aria-label="Forecast time" />
          <div class="scrubrail"><span data-lf-rail-a>Now</span><span data-lf-rail-b>+${fe.smokeForecastHours} h</span></div>
        </div>
        <div class="scrublabel"><span class="scrubwhen"><b data-lf-scrub-time>—</b><i data-lf-scrub-lead>Now</i></span><span class="scrubtag">Forecast</span></div>
        </div>
      </div>
      <div class="firesheet" data-lf-sheet hidden></div>
      </div>
    </div>
  </div>`;let m=null,g=!1,b=null;const{root:u}=Co(r.overlayTitle,p,()=>{g=!0,delete window.__fireQA,b!==null&&(clearInterval(b),b=null),m?.dispose(),m=null},e),E=u.querySelector("[data-lf-ticker]"),F=u.querySelector("[data-lf-map]"),I=u.querySelector("[data-lf-down]"),M=u.querySelector("[data-lf-sheet]"),$e=u.querySelector("[data-lf-refresh]"),$t=u.querySelector("[data-lf-layers]"),le=u.querySelector("[data-lf-firewx]"),Le=u.querySelector("[data-lf-rail]"),_e=u.querySelector("[data-lf-threats]"),T=u.querySelector("[data-lf-day]"),Y=u.querySelector("[data-lf-layern]"),V=u.querySelector("[data-lf-region]"),ae=u.querySelector("[data-lf-scrub]"),de=u.querySelector("[data-lf-legend]"),Be=u.querySelector("[data-lf-scrubtrack]"),Ae=u.querySelector("[data-lf-play]"),ce=u.querySelector("[data-lf-range]"),De=u.querySelector("[data-lf-scrub-time]"),Te=u.querySelector("[data-lf-scrub-lead]"),Lt=u.querySelector("[data-lf-rail-a]"),Ee=u.querySelector("[data-lf-rail-b]"),re={status:"unavailable",fromCache:!1,publishedAt:0,fetchedAt:0};let q={hotspots:[],meta:re},U={fires:[],out:[],meta:re},K=null,_={polys:[],meta:re},Re=re,B=null,J=null;const ue={status:"live",fromCache:!1,publishedAt:0,fetchedAt:0},Je=Xi(Date.now(),fe.smokeForecastHours);let ze=0;const At=Array.from({length:fe.fwiForecastDays},(f,v)=>new Date(Date.now()+v*864e5).toISOString().slice(0,10));let Xe=0,va=!1,X="none",Tt=!1,O=$s();V.value=st(O);let xa="";const Eo=()=>{if(document.activeElement===V)return;const f=os(U),v=f.map(R=>R.value).join(",");if(v===xa)return;xa=v;let y="",L="";for(const R of f)R.group!==L&&(L&&(y+="</optgroup>"),y+=`<optgroup label="${h(R.group)}">`,L=R.group),y+=`<option value="${h(R.value)}">${h(R.label)}</option>`;L&&(y+="</optgroup>"),V.innerHTML=y,f.some(R=>R.value===st(O))||(O={country:"CA"}),V.value=st(O)},Ze=()=>{M.querySelector("[data-lf-close]")?.addEventListener("click",()=>{M.hidden=!0})};let wa=0;const He=f=>{M.classList.add("bottom"),M.innerHTML=Pd(f),M.hidden=!1,M.scrollTop=0,Ze();const v=++wa;Promise.all([f.fireId?rl(f.fireId,f.source):Promise.resolve(null),il(f.lat,f.lon)]).then(([y,L])=>{if(g||v!==wa||y===null&&L===null)return;const R=M.querySelector("[data-lf-hist]");R&&(R.innerHTML=_d(y,L,f))})},Et=f=>{M.classList.add("bottom"),M.innerHTML=Hd(f),M.hidden=!1,M.scrollTop=0,Ze()};new URLSearchParams(location.search).has("qa")&&(window.__lfShow=f=>{const v=f.toUpperCase(),y=[...U.fires,...U.out].find(L=>L.fireId.toUpperCase().includes(v));return y&&He(y),y?y.fireId:null});const Ro=()=>{const v=[{key:"reported",meta:U.meta},{key:"hotspots",meta:q.meta},{key:"perimeters",meta:_.meta},{key:"fwi",meta:Re},{key:"smoke",meta:ue},{key:"summary",meta:K?.meta??re}].map(({key:y,meta:L})=>{const R=Ka[y],A=y==="smoke"&&L.status==="live"?gl(Ho()):y==="fwi"?vl(L,o):ao(L);return`<a class="lrow" href="${R.url}" target="_blank" rel="noopener">
          <i class="sdot ${ul(L)}"></i>
          <span class="grow" style="min-width:0;"><span class="lname">${h(R.label)}</span><span class="lwhat">${h(R.what)}</span></span>
          <span class="lfresh">${h(A)}</span>
        </a>`}).join("");return`<div class="fsheet-head">
        <div class="grow" style="min-width:0;"><div class="fsheet-ttl">Data sources</div><div class="s">Where this comes from &amp; how fresh it is</div></div>
        <button class="iconbtn" data-lf-close aria-label="Close">${w("close")}</button>
      </div>
      <div class="ledger">${v}
        <a class="lrow link" href="${Va.url}" target="_blank" rel="noopener"><i class="sdot link"></i><span class="grow" style="min-width:0;"><span class="lname">${h(Va.label)}</span><span class="lwhat">Saskatchewan's official viewer, opens in a new tab</span></span><span class="lfresh">official ↗</span></a>
        <div class="lnote">${h(oo)}</div>
      </div>`},zo=()=>{M.classList.remove("bottom"),M.innerHTML=Ro(),M.hidden=!1,M.scrollTop=0,Ze()},Ho=()=>Je[ze]??null,Ue=()=>X==="fwi"?At:Je,ya=()=>X==="fwi"?Xe:ze,ka=f=>{X==="fwi"?Xe=f:ze=f},Rt=()=>{if(X==="none")return;const f=Ue(),v=Math.min(f.length-1,Math.max(0,ya())),y=f[v];y&&(X==="fwi"?(m?.setFwiTime(y),De.textContent=new Date(`${y}T00:00:00Z`).toLocaleDateString(void 0,{weekday:"short",month:"short",day:"numeric",timeZone:"UTC"}),Te.textContent=v===0?"Today":`+${v} d`):(m?.setSmokeTime(y),De.textContent=ro(y),Te.textContent=Zi(v)),ce.value!==String(v)&&(ce.value=String(v)))},Qe=()=>{Tt=!1,b!==null&&(clearInterval(b),b=null),Ae.innerHTML=w("play"),Ae.setAttribute("aria-label","Play forecast")},Fo=()=>{if(X==="none"||Ue().length<2||g)return;X==="fwi"&&!va&&(va=!0,m?.preloadFwi?.(At)),b!==null&&clearInterval(b),Tt=!0,Ae.innerHTML=w("pause"),Ae.setAttribute("aria-label","Pause forecast");const f=X==="fwi"?fe.fwiFrameMs:fe.smokeFrameMs;b=window.setInterval(()=>{if(g)return Qe();ka((ya()+1)%Ue().length),Rt()},f)},Sa=f=>{if(Qe(),X=f,f==="none"){ae.hidden=!0;return}const v=Ue();ce.max=String(Math.max(0,v.length-1)),Lt.textContent=f==="fwi"?"Today":"Now",Ee.textContent=f==="fwi"?`+${v.length-1} d`:`+${fe.smokeForecastHours} h`,ae.hidden=!1,Rt()},Ca=()=>{const f=Object.keys(d).filter(v=>d[v]).length;Y.textContent=f?String(f):""};Ca();const Io=()=>{le.classList.toggle("on",d.fwi),le.setAttribute("aria-pressed",String(d.fwi)),de.hidden=!d.fwi,de.setAttribute("aria-hidden",String(!d.fwi))},Ma=()=>{const f=O.country!=="US"&&O.country!=="MX"&&Ga();le.classList.toggle("disabled",!f),le.setAttribute("aria-disabled",String(!f))},zt=(f,v)=>{d[f]=v,m?.setLayer(f,v),(f==="smoke"||f==="fwi")&&(v?Sa(f):X===f&&Sa(d[f==="smoke"?"fwi":"smoke"]?f==="smoke"?"fwi":"smoke":"none")),f==="fwi"&&Io(),Ca()},Oo=f=>f==="fires"?!0:O.country!=="US"&&O.country!=="MX",No=()=>{const f=v=>{const y=Oo(v),L=i.filter(A=>A.tier===v).filter(A=>!s.has(A.id)||Ga()).map(A=>{const j=d[A.id],Do=y?`<div class="toggle${j?" on":""}" data-lf-layer="${A.id}" role="switch" aria-checked="${j}" aria-label="${h(A.label)}" tabindex="0"><span class="knob"></span></div>`:`<span class="badge neutral">${h(r.disabledReason[v]??"")}</span>`;return`<div class="srow${y?"":" off"}"><div class="ic"><i class="lgsw ${A.swatch}"></i></div><div class="grow" style="min-width:0;"><div class="t">${h(A.label)}</div><div class="s">${h(A.hint)}</div></div>${Do}</div>`}).join("");if(!L)return"";const R=r.tierScope[v];return`<div class="fgroup"><div class="fgh lgcap">${h(r.tiers[v])}${R?`<span class="sc">${h(R)}</span>`:""}</div>${L}</div>`};return`<div class="fsheet-head">
        <div class="grow" style="min-width:0;"><div class="fsheet-ttl">${h(r.layersTitle)}</div><div class="s">${h(r.layersSub)}</div></div>
        <button class="iconbtn" data-lf-close aria-label="Close">${w("close")}</button>
      </div>
      ${f("fires")}${f("weather")}
      <button class="fsheet-link" data-lf-sources type="button" aria-label="${h(r.sourcesBtn)}">${w("shield")}<span class="grow">${h(r.sourcesBtn)}</span>${w("chevron-right")}</button>`},Po=()=>{M.classList.remove("bottom"),M.innerHTML=No(),M.hidden=!1,M.scrollTop=0,Ze(),M.querySelector("[data-lf-sources]")?.addEventListener("click",()=>zo()),M.querySelectorAll("[data-lf-layer]").forEach(f=>{const v=()=>{const y=f.dataset.lfLayer,L=!f.classList.contains("on");f.classList.toggle("on",L),f.setAttribute("aria-checked",String(L)),zt(y,L)};f.addEventListener("click",v),f.addEventListener("keydown",y=>{(y.key==="Enter"||y.key===" ")&&(y.preventDefault(),v())})})},$a=()=>{E.innerHTML=Bd(ns(O,U,q,K,Date.now()))};let et=[],ge=!1;const tt=()=>{Le.classList.toggle("open",ge),_e.classList.toggle("on",ge),_e.setAttribute("aria-pressed",String(ge))},_o=()=>{Le.innerHTML=Dd(et),Le.querySelector("[data-lf-railclose]")?.addEventListener("click",()=>{ge=!1,tt()}),Le.querySelectorAll("[data-lf-focus]").forEach(f=>{f.addEventListener("click",()=>{const v=et[Number(f.dataset.lfFocus)];v&&(m?.focusFire(v.fire),He(v.fire),ge=!1,tt())})})};tt();const La=f=>{const v=qt(U.fires,O),y=qt(U.out,O),L=Dr(q.hotspots,O);B=v.reduce((A,j)=>!A||j.sizeHa>A.sizeHa?j:A,null),J=L.reduce((A,j)=>!A||j.hfi>A.hfi?j:A,null);const R=O.country!=="US"&&O.country!=="MX";if(m?.setOutFires(y),m?.setHotspots(L),m?.setReportedFires(v),m?.setBurnPolygons(R?_.polys:[]),et=vd(v,fe.threatRailCount),_o(),m?.setPriority(et.map(A=>A.fire)),f){const A=(v.length?v:L).map(j=>[j.lat,j.lon]);m?.fitTo(A)}m?.invalidate()};new URLSearchParams(location.search).has("qa")&&(window.__fireQA={selectPrimary:()=>B?He(B):J?Et(J):void 0,selectHottest:()=>J?Et(J):B?He(B):void 0,selectReported:()=>B&&He(B)});const Aa=f=>{g||($e.disabled=!0,M.hidden=!0,Promise.allSettled([Ks({force:f}),Js({force:f}),Ys({force:f}),sl({force:f}),ll({force:f})]).then(([v,y,L,R,A])=>{if(g)return;v.status==="fulfilled"&&(K=v.value),y.status==="fulfilled"&&(U=y.value),L.status==="fulfilled"&&(q=L.value),R.status==="fulfilled"&&(_=R.value),A.status==="fulfilled"&&(Re=A.value),Eo(),$a(),La(!f);const j=U.meta.status!=="live"&&q.meta.status!=="live"&&(!K||K.meta.status!=="live");I.hidden=!j}).finally(()=>{g||($e.disabled=!1)}))};$e.addEventListener("click",()=>Aa(!0)),le.addEventListener("click",()=>{le.classList.contains("disabled")||zt("fwi",!d.fwi)}),$t.addEventListener("click",()=>Po()),_e.addEventListener("click",()=>{ge=!ge,tt()});const Bo={satellite:"satellite",console:"moon",daylight:"sun"};let at=0;T.addEventListener("click",()=>{at=(at+1)%nt.length;const f=nt[at];m?.setBasemap(f);const v=nt[(at+1)%nt.length];T.innerHTML=w(Bo[v]);const y=r.console.basemap[v]??"";T.setAttribute("aria-label",y),T.title=y}),Ma(),V.addEventListener("change",()=>{O=Br(V.value),Ls(O),M.hidden=!0,(O.country==="US"||O.country==="MX")&&["fwi","smoke"].forEach(f=>{d[f]&&zt(f,!1)}),Ma(),$a(),La(!0)}),Ae.addEventListener("click",()=>Tt?Qe():Fo()),ce.addEventListener("input",()=>{Qe(),ka(Math.min(Ue().length-1,Math.max(0,parseInt(ce.value,10)||0))),Rt()}),requestAnimationFrame(()=>{if(g)return;const f={onSelectHotspot:Et,onSelectReported:He,onSmokeLoad:v=>Be.classList.toggle("buffering",v),onDeselect:()=>{!M.querySelector("[data-lf-layer]")&&!M.querySelector("[data-lf-sources]")&&(M.hidden=!0)}};Il(()=>import("./FireMap-Drb_qAhD.js"),__vite__mapDeps([0,1]),import.meta.url).then(v=>new v.FireMap(F,f)).then(v=>{if(g){v.dispose();return}m=v,m.invalidate(),Aa(!1)}).catch(()=>{g||(E.innerHTML=`<span class="fstat-load">${h(r.offlineTitle)}</span>`)})})}function Ud(e){const{card:t,close:a}=Mt(e,{title:"Credits & data",sub:"Built on open data and tools",glyph:w("shield"),body:`<div class="credits"><p class="mtext"><b>Active fire data</b><br><a href="https://ciffc.net" target="_blank" rel="noopener">CIFFC</a>: Canadian Interagency Forest Fire Centre · CWFIS: <a href="https://cwfis.cfs.nrcan.gc.ca" target="_blank" rel="noopener">Canadian Wildland Fire Information System</a>, Natural Resources Canada</p><p class="mtext"><b>Globe outlines</b><br><a href="https://www.naturalearthdata.com" target="_blank" rel="noopener">Natural Earth</a> (public domain), drawn procedurally, no basemap imagery</p><p class="mtext"><b>British Columbia and Saskatchewan maps</b><br>Contains information licensed under the <a href="https://open.canada.ca/en/open-government-licence-canada" target="_blank" rel="noopener">Open Government Licence – Canada</a>. Elevation also from NOAA (ETOPO1) and USGS (SRTM, GMTED2010, 3DEP), via <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>. Coast and lakes: Natural Earth</p><p class="mtext"><b>Vancouver, on the British Columbia map</b><br>Streets and buildings © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, <a href="https://overturemaps.org" target="_blank" rel="noopener">Overture Maps Foundation</a>, Microsoft. Contains information licensed under the Open Government Licence – Vancouver. Our map files built from it are shared under the <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noopener">ODbL</a></p><p class="mtext"><b>Map engines</b><br><a href="https://threejs.org" target="_blank" rel="noopener">Three.js</a> (globe) · <a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a> (flat view)</p><p class="mtext"><b>Satellite imagery</b><br>Esri World Imagery: © <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community</p><p class="mtext"><b>Basemap tiles</b> (dark &amp; daylight maps)<br>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors · © <a href="https://carto.com/attributions" target="_blank" rel="noopener">CARTO</a></p><p class="mtext"><b>Icons</b><br>Lucide (MIT)</p></div><div class="modal-actions"><button class="btn primary" data-credits-ok>${w("check")}Got it</button></div>`});t.querySelector("[data-credits-ok]")?.addEventListener("click",a)}function Wd(e){const t=["off","low","high"],{card:a,close:r}=Mt(e,{title:"Picture quality",sub:"Changes show on your next flight",glyph:w("spark"),body:`<div class="srow fxrow"><div class="ic">${w("spark")}</div><div class="grow"><div class="t">Overall quality</div><div class="s">High is standard. Lower it if flying stutters</div></div><div data-quality></div></div><div class="fxgrid">`+dt.map(d=>`<div class="srow fxrow"><div class="ic">${w(d.icon)}</div><div class="grow"><div class="t">${d.label}</div><div class="s">${d.sub}</div></div><div data-fx-level="${d.id}"></div></div>`).join("")+`</div><div class="modal-actions"><button class="btn primary" data-fx-ok>${w("check")}Done</button></div>`}),o=new Map,n=()=>dt.forEach(d=>o.get(d.id)?.select(t.indexOf(fr(d.id)))),i=["low","med","high"],s=mt(["Low","Medium","High"],d=>{Md(i[d]),Ad(),n()},"fight");s.el.setAttribute("aria-label","Overall quality"),s.select(i.indexOf(ua())),a.querySelector("[data-quality]")?.appendChild(s.el);for(const d of dt){const p=mt(["Off","Low","High"],m=>Ld(d.id,t[m]),"fight");p.el.setAttribute("aria-label",`${d.label} level`),o.set(d.id,p),p.select(t.indexOf(fr(d.id))),a.querySelector(`[data-fx-level="${d.id}"]`)?.appendChild(p.el)}a.querySelector("[data-fx-ok]")?.addEventListener("click",r)}function jd(){const e=Dt(),t=localStorage.getItem(hr)==="1",a=`<div class="card" style="margin-top:8px;">
    <div class="srow"><div class="ic">${w("volume")}</div><div class="grow"><div class="t">Sound</div><div class="s">Rotor loop &amp; SFX</div></div>
      <div class="toggle ${t?"":"on"}" data-sound role="switch" tabindex="0"><span class="knob"></span></div></div>
    <div class="srow"><div class="ic">${w("accessibility")}</div><div class="grow"><div class="t">Reduced motion</div><div class="s">Calm the menus</div></div>
      <div class="toggle" data-rm role="switch" tabindex="0"><span class="knob"></span></div></div>
    <div class="srow"><div class="ic">${w("heli")}</div><div class="grow"><div class="t">Handling</div><div class="s">Easy stops and steadies for you</div></div>
      <div data-handling></div></div>
    <div class="srow"><div class="ic">${w("spark")}</div><div class="grow"><div class="t">Picture quality</div><div class="s">Overall level and each effect</div></div>
      <button class="btn ghost sm" data-fx aria-label="Open visual effects">${w("chevron-right")}</button></div>
  </div>
  <div class="card" style="margin-top:12px;">
    <div class="srow"><div class="ic">${w("user")}</div><div class="grow"><div class="t">Pilot</div><div class="s" id="callsign">${e.name||"Unnamed"}</div></div>
      <button class="btn ghost sm" data-edit>${w("edit")}Edit</button></div>
    <div class="srow"><div class="ic">${w("cloud")}</div><div class="grow" style="min-width:0;"><div class="t">Cloud save</div><div class="s" id="cloudsub" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">…</div></div>
      <button class="btn ghost sm" data-cloud id="cloudbtn" style="display:none;"></button></div>
    <div class="srow"><div class="ic">${w("shield")}</div><div class="grow"><div class="t">Credits &amp; data</div><div class="s">Map, fire data &amp; licences</div></div>
      <button class="btn ghost sm" data-credits aria-label="Open credits">${w("chevron-right")}</button></div>
  </div>
  <div class="card" style="margin-top:12px;">
    <div class="srow danger"><div class="ic">${w("trash")}</div><div class="grow"><div class="t">Reset progress</div><div class="s">Wipe ranks, stars &amp; unlocks</div></div>
      <button class="btn danger" data-reset>Reset…</button></div>
  </div>`,{root:r,close:o}=Co("Settings",a),n=document.createElement("button");n.className="iconbtn",n.style.marginLeft="auto",n.setAttribute("aria-label","Close settings"),n.innerHTML=w("close"),n.addEventListener("click",o),r.querySelector(".appbar")?.appendChild(n);const i=()=>{const s=qe(),d=D(),p=r.querySelector("#cloudsub"),m=r.querySelector("#cloudbtn");p&&(p.textContent=s?s.email:d?"Not saved yet":"Offline",p.classList.toggle("ok",!!s),s?p.title=s.email:p.removeAttribute("title")),m&&(m.style.display=d?"":"none",m.innerHTML=`${w(s?"edit":"cloud")}${s?"Manage":"Save"}`)};i(),r.querySelector("[data-cloud]")?.addEventListener("click",()=>Wl(i)),r.querySelector("[data-credits]")?.addEventListener("click",()=>Ud(r)),r.querySelector("[data-handling]")?.appendChild(yd()),r.querySelector("[data-fx]")?.addEventListener("click",()=>Wd(r)),r.querySelector("[data-sound]")?.addEventListener("click",s=>{const p=s.currentTarget.classList.toggle("on");localStorage.setItem(hr,p?"0":"1")}),r.querySelector("[data-rm]")?.addEventListener("click",s=>{s.currentTarget.classList.toggle("on")}),r.querySelector("[data-edit]")?.addEventListener("click",()=>{qd(r,Dt().name||"",s=>{vt({...Dt(),name:s});const d=r.querySelector("#callsign");d&&(d.textContent=s)})}),r.querySelector("[data-reset]")?.addEventListener("click",()=>{Gd(r,()=>{an(),location.reload()})})}function Mt(e,t){const a=document.createElement("div");a.className=`modal${t.danger?" danger":""}`,a.innerHTML=`<div class="modal-card" role="dialog" aria-modal="true" aria-label="${t.title}"><div class="modal-head">${t.glyph?`<span class="mglyph">${t.glyph}</span>`:""}<div class="grow"><div class="mtitle">${t.title}</div>${t.sub?`<div class="msub">${t.sub}</div>`:""}</div><button class="mclose" data-mx aria-label="Close">${w("close")}</button></div><div class="modal-body">${t.body}</div></div>`,e.appendChild(a);const r=()=>{window.removeEventListener("keydown",o,!0),a.remove()};function o(n){n.key==="Escape"&&(n.stopPropagation(),r())}return window.addEventListener("keydown",o,!0),a.addEventListener("pointerdown",n=>{n.target===a&&r()}),a.querySelector("[data-mx]")?.addEventListener("click",r),{card:a.querySelector(".modal-card"),close:r}}function Gd(e,t){const{card:a,close:r}=Mt(e,{title:"Reset progress?",sub:"This cannot be undone",glyph:w("trash"),danger:!0,body:`<p class="mtext">Wipes your rank, best scores and aircraft unlocks. You'll start over from Recruit.</p><div class="modal-actions"><button class="btn ghost" data-cancel>Keep my progress</button><button class="btn danger" data-confirm>Reset everything</button></div>`});a.querySelector("[data-cancel]")?.addEventListener("click",r),a.querySelector("[data-confirm]")?.addEventListener("click",()=>{r(),t()})}function qd(e,t,a){const{card:r,close:o}=Mt(e,{title:"Pilot callsign",sub:"The name your runs fly under",glyph:w("user"),body:`<label class="field"><span class="pfx">${w("user")}</span><input id="cs-edit" type="text" maxlength="${ia}" placeholder="Enter your callsign" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="Callsign" /></label><div id="cs-msg" class="fmsg"></div><div class="modal-actions"><button class="btn ghost" data-cancel>Cancel</button><button class="btn primary" data-save>${w("check")}Save</button></div>`}),n=r.querySelector("#cs-edit"),i=r.querySelector("#cs-msg");n.value=t;const s=()=>{const d=ji(n.value);if(!d.ok){i.textContent=d.reason??"Pick a different callsign.",i.className="fmsg bad";return}o(),a(d.value)};n.addEventListener("input",()=>{i.textContent="",i.className="fmsg"}),n.addEventListener("keydown",d=>{d.stopPropagation(),d.key==="Enter"&&(d.preventDefault(),s())}),r.querySelector("[data-cancel]")?.addEventListener("click",o),r.querySelector("[data-save]")?.addEventListener("click",s),"ontouchstart"in window||requestAnimationFrame(()=>n.focus())}function cp(){return'<div class="scene"></div><div class="embers"></div>'}function pp(e,t=13){const a=e.querySelector(".embers");a&&!a.childElementCount&&ur(a,t)}function fp(e){return Sl({active:e,actions:"app"})}function hp(e){e.querySelectorAll("[data-front]").forEach(t=>{t.addEventListener("click",a=>{const r=t.dataset.front;r==="legal"&&(a.metaKey||a.ctrlKey||a.shiftKey||a.altKey)||(a.preventDefault(),a.stopPropagation(),r==="board"?Td():r==="settings"?jd():r==="contact"?Tl():r==="legal"&&Rl(t.dataset.legal==="terms"?"terms":"privacy"))})})}function mp(){if(Ml(),document.getElementById("fd-frontshell-css"))return;const e=document.createElement("style");e.id="fd-frontshell-css",e.textContent=Yd,document.head.appendChild(e)}const Yd=`
/* Override the in-game hub's fixed full-viewport shell: a front page is a SCROLLING content page. */
.bmf-app.front { position: relative; inset: auto; height: auto; min-height: 100dvh; overflow: visible; display: block; z-index: 0; }
.bmf-app.front .scene { position: fixed; }
.bmf-app.front .embers { position: fixed; }

/* The pad becomes a normal centred content column (not the 452px mobile hub). Widened to 1280px so the
   front door uses more horizontal space on large/laptop screens (the bento, nav bar, and footer all
   stretch wider) while staying centred + readable; it fluidly fills narrower viewports below the cap. */
.bmf-app.front .pad.fhome { position: relative; z-index: 2; flex: none; width: 100%; max-width: 1280px; margin: 0 auto; overflow: visible;
  display: flex; flex-direction: column; gap: 12px; padding: 14px max(14px, env(safe-area-inset-left)) calc(96px + env(safe-area-inset-bottom)); }
@media (min-width: 760px) { .bmf-app.front .pad.fhome { padding-bottom: 40px; } }
/* Keep the sticky appbar's content edge aligned with the widened column (siteNav defaults it to 1080;
   the front door stretches to match the bento). */
.bmf-app.front .fhome-bar { max-width: 1280px; }
.bmf-app.front .fhome-eyebrow { margin: 0 0 11px; font-family: var(--mono); font-size: 10.5px; letter-spacing: .26em; text-transform: uppercase; color: var(--menu); font-weight: var(--fw-bold); }
.bmf-app.front .fhome-eyebrow.cool { color: var(--accent); }
/* The shared first-card "hero" standard (.fd-hero*) now lives in siteNav.mjs navCss (de-scoped), so the
   front-door first cards AND the blog + legal page titles share ONE definition. */
`;export{l as $,ts as A,Vt as B,Nt as C,Jo as D,to as E,Pr as F,Oc as G,te as H,Nc as I,Ji as J,Gi as K,Ka as L,sa as M,Yi as N,zr as O,Qc as P,P as Q,fe as R,jc as S,Gc as T,qc as U,sp as V,ip as W,Dc as X,md as Y,Ga as Z,Il as _,ep as a,ii as a$,Hs as a0,Ns as a1,Ps as a2,Kc as a3,Ba as a4,Yc as a5,c as a6,we as a7,k as a8,x as a9,jt as aA,yn as aB,Wt as aC,gn as aD,Wn as aE,bc as aF,mn as aG,Rn as aH,Bn as aI,xn as aJ,hc as aK,fc as aL,Mn as aM,$n as aN,kn as aO,pn as aP,hn as aQ,bn as aR,Hc as aS,Fc as aT,mc as aU,lp as aV,Nn as aW,$d as aX,Sd as aY,ua as aZ,On as a_,$ as aa,br as ab,na as ac,Un as ad,wc as ae,Dn as af,Gn as ag,cn as ah,gc as ai,ti as aj,fn as ak,un as al,uc as am,Ln as an,Hn as ao,xc as ap,vc as aq,An as ar,qn as as,ai as at,jn as au,zn as av,Tn as aw,En as ax,In as ay,yc as az,Ye as b,ne as b$,mr as b0,ha as b1,yd as b2,S as b3,Zd as b4,tc as b5,Z as b6,ct as b7,Vd as b8,zc as b9,wn as bA,fr as bB,ra as bC,Rc as bD,Tc as bE,Yl as bF,Sc as bG,vn as bH,Bc as bI,Kn as bJ,Vn as bK,si as bL,Ec as bM,ci as bN,tp as bO,op as bP,np as bQ,nc as bR,Uc as bS,he as bT,oc as bU,xd as bV,Yn as bW,oi as bX,Lc as bY,Pn as bZ,_n as b_,Ul as ba,di as bb,fi as bc,Qd as bd,Jt as be,lc as bf,Go as bg,Xd as bh,Jd as bi,Pt as bj,ec as bk,Cc as bl,ei as bm,Jn as bn,Sn as bo,Cn as bp,ri as bq,Mc as br,$c as bs,kc as bt,Zn as bu,Qn as bv,Xn as bw,ni as bx,Fn as by,li as bz,Vo as c,ye as c0,ur as c1,D as c2,ac as c3,rc as c4,ia as c5,Wl as c6,ji as c7,co as c8,Wc as c9,_l as ca,ke as cb,vt as cc,Zo as cd,ap as ce,Pc as cf,_c as cg,rp as ch,Zl as ci,sc as cj,ic as ck,Ic as cl,mt as cm,Mr as cn,pc as co,Ia as cp,sn as cq,Ac as cr,cc as cs,dc as ct,Zc as d,mp as e,cp as f,fp as g,Xc as h,Kd as i,Vc as j,h as k,Se as l,Ut as m,w as n,Vi as o,Xt as p,dp as q,je as r,pp as s,Jc as t,kl as u,so as v,hp as w,Ks as x,Js as y,Ys as z};
