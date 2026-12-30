import{a as g,i as b,b as y,c as v,d as k,e as w,f as S,g as x,D as E,s as M,w as $,m as z,h as L,j,k as H,l as C,t as F,M as d,o as q,n as A,H as f,p as I,R as P,q as R,r as T,u as B}from"./frontShell-D1YES3EH.js";import{i as D,p as i,w as m}from"./flyPicker-wPRd2_O5.js";import{r as N}from"./reset-CIB_AyFT.js";g();b();y();v();k();w();D();S();U();let o=x(d).id;const p=document.getElementById("game");if(p){N();const e=document.createElement("div");e.className="bmf-app front",e.innerHTML=E+O(),p.innerHTML="",p.appendChild(e),document.getElementById("fd-boot")?.remove(),M(e,13),$(e),h(e)}function O(){const{done:e,total:a}=z();return`
${L()}
${j("campaign")}
<div class="pad fhome">
  <header class="fcamp-hero fd-hero rise">
    <div class="fd-hero-main">
      <p class="fd-hero-eyebrow">Campaign</p>
      <h1 class="fd-hero-head">Eight missions.</h1>
      <p class="fd-hero-sub">Water drops, crew landings, rescues and a burn line. Finish one to open the next, and earn new helicopters on the way.</p>
    </div>
  </header>

  <section class="fcamp-wizard" aria-label="Missions">
    <div class="fcamp-whead"><h2>Missions</h2><span class="fcamp-step">${e} of ${a} done</span></div>
    ${H()}
  </section>

  <section class="fcamp-solo" aria-label="Fly solo">
    <h2>Or fly solo.</h2>
    <p>Pick your ground and aircraft, then fly a private round: just you, the fire, and the towns to hold.</p>
  </section>
  <section class="fcamp-wizard" id="fd-wizard"></section>

  ${C()}
</div>
${F("campaign")}`}function h(e){const a=e.querySelector("#fd-wizard");if(!a)return;const n=d.map(s=>s.available?i(s,'<span class="badge fire">Fly here</span>',{pick:s.id}):i(s,'<span class="badge locked">Soon</span>',{locked:!0})).join("");a.innerHTML=`<div class="fcamp-whead"><h2>Choose your ground</h2></div><div class="fly-strip">${n}</div><div class="fly-dots" aria-hidden="true"></div>`,a.querySelectorAll("[data-pick]").forEach(s=>s.addEventListener("click",()=>{o=s.dataset.pick||o,u(e),e.querySelector(".fcamp-solo")?.scrollIntoView({behavior:"smooth"})})),a.querySelectorAll("[data-notify-map]").forEach(s=>s.addEventListener("click",c=>{c.stopPropagation(),q(s.dataset.notifyMap)})),m(a)}function u(e){const a=e.querySelector("#fd-wizard");if(!a)return;const n=A(),s=f.map(t=>{const r=I(t),l=`/?${P.includes(o)?"roam":"province"}=1&region=${encodeURIComponent(o)}&solo=1&heli=${encodeURIComponent(t.id)}`;return r?i(t,'<span class="badge ok">Ready</span>',{href:l}):i(t,'<span class="badge locked">Locked</span>',{locked:!0,wallet:n})}).join(""),c=d.find(t=>t.id===o)?.name??"";a.innerHTML=`<div class="fcamp-whead"><button class="fcamp-back" id="fd-back">← Maps</button><h2>Choose your aircraft</h2><span class="fcamp-step">${R(c)}</span><span class="pts-bal">${T("spark")}<b>${n.toLocaleString()}</b><span>pts</span></span></div><div class="fly-strip">${s}</div><div class="fly-dots" aria-hidden="true"></div><p class="fcamp-note">Locked aircraft unlock with career points earned in Open Skies and solo flights. Earn enough and unlock them right here.</p>`,a.querySelector("#fd-back")?.addEventListener("click",()=>{h(e),e.querySelector(".fcamp-solo")?.scrollIntoView({behavior:"smooth"})}),a.querySelectorAll("[data-buy-heli]").forEach(t=>t.addEventListener("click",()=>{const r=f.find(l=>l.id===t.dataset.buyHeli);r&&B(r).ok&&u(e)})),m(a)}function U(){if(document.getElementById("fd-camp-css"))return;const e=document.createElement("style");e.id="fd-camp-css",e.textContent=`
.bmf-app.front .fcamp-hero { padding: 2px 2px 0; }
.bmf-app.front .fcamp-solo { margin-top: 12px; }
.bmf-app.front .fcamp-solo h2 { font-size: var(--fs-display); font-weight: var(--fw-black); }
.bmf-app.front .fcamp-solo p { margin-top: 6px; font-size: var(--fs-md); line-height: 1.5; color: var(--dim); }
.bmf-app.front .fcamp-wizard { display: flex; flex-direction: column; gap: 16px; }
.bmf-app.front .fcamp-whead { display: flex; align-items: center; gap: 10px 12px; flex-wrap: wrap; }
/* Caption-style step header (mirrors .fd-sec-tag): a compact mono kicker, not a display heading — so
   the pick cards ride higher up the screen and their full detail clears the fold without scrolling. */
.bmf-app.front .fcamp-whead h2 { font-family: var(--mono); font-size: var(--fs-sm); font-weight: var(--fw-bold);
  letter-spacing: .2em; text-transform: uppercase; color: var(--menu); }
/* The step name rides inline after the heading; the .pts-bal balance chip (margin-left:auto from the
   home styles) anchors the row's right edge — don't double up the auto margin or the space splits. */
.bmf-app.front .fcamp-step { font-family: var(--mono); font-size: var(--fs-meta); letter-spacing: .08em; text-transform: uppercase; color: var(--dim); }
.bmf-app.front .fcamp-back { appearance: none; background: none; border: 0; padding: 0 4px 0 0; cursor: pointer; font: inherit;
  font-family: var(--mono); font-size: var(--fs-meta); letter-spacing: .06em; text-transform: uppercase; color: var(--ember-hi); min-height: 36px; display: inline-flex; align-items: center; }
.bmf-app.front .fcamp-back:hover { color: var(--menu); }
.bmf-app.front .fcamp-note { margin-top: 4px; font-size: var(--fs-sm); line-height: 1.5; color: var(--faint); }
`,document.head.appendChild(e)}
