import{H as f,G as b,I as u,l as x,J as y,K as k,o as h,n as c,M as v,N as $,O as w,k as r,a as S,i as E,b as j,c as F,d as L,e as H,D as C,s as M,w as I,f as P,g as z,h as B,t as T}from"./frontShell--zWZv6v6.js";import{r as U}from"./reset-BMeJc6Ug.js";function g(){const a=x()?.heliId??y();return f.find(e=>e.id===a)??f[0]}function O(a,e,s,t){const n=`<span class="hc-art">${a.imageUrl?`<img class="img" src="${a.imageUrl}" alt="">`:`<span class="hc-mark">${c("heli")}</span>`}</span><span class="hc-name">${a.name}</span>`;if(v(a,e)){const o=a.id===t;return`<button type="button" class="helicard${o?" sel":""}" aria-pressed="${o}" data-heli="${a.id}">${n}<span class="hc-sub">${o?"Flying":"Tap to fly"}</span>${o?`<span class="hc-flag">${c("check")}</span>`:""}</button>`}const i=$(a),p=w(a),l=p>0&&s>=p;return`<div class="helicard ${l?"buyable":"locked"}">${n}<span class="hc-sub">${i} more job${i===1?"":"s"}</span>`+(l?`<button type="button" class="btn ember sm block hc-buy" data-buy="${a.id}">${p.toLocaleString("en-US")} pts</button>`:`<span class="hc-flag">${c("lock")}</span>`)+"</div>"}function A(a,e){const s=()=>{const t=k(),n=h();a.innerHTML=f.map(i=>O(i,t,n,g().id)).join("")};a.classList.add("heligrid"),a.addEventListener("click",t=>{const n=t.target,i=n.closest("[data-buy]")?.dataset.buy,p=i??n.closest("[data-heli]")?.dataset.heli,l=f.find(o=>o.id===p);!l||i&&!b(l).ok||(u(l.id),s(),e())}),s()}const K=[{href:"/?roam=1&region=british-columbia",img:"/images/maps/vancouver-flight.webp",kicker:"Mountains, coast, city",name:"British Columbia",text:"Take off from Vancouver.",cta:"Fly BC"},{href:"/?roam=1&region=saskatchewan",img:"/images/missions/saskatchewan/FirstLight.webp",kicker:"Lakes, forest, prairie",name:"Saskatchewan",text:"Lakes everywhere, and fire in the north.",cta:"Fly Saskatchewan"}],N={href:"/?province=1",img:"/images/missions/saskatchewan/Backburn.webp",kicker:"Everyone together",name:"Open Skies",text:"Every pilot fights the same fires today, on one leaderboard.",cta:"Join the shift"};function d(a,e="",s=""){return`<a class="card cut flight ${e}" href="${r(a.href)}"><img class="flight-img" src="${a.img}" alt="" /><span class="flight-fade"></span><span class="flight-top"><span class="flight-kick">${r(a.kicker)}</span>${s}</span><span class="flight-tx"><b>${r(a.name)}</b><span>${r(a.text)}</span><i class="btn secondary sm">${r(a.cta)}</i></span></a>`}function q(){if(document.getElementById("fd-flight-css"))return;const a=document.createElement("style");a.id="fd-flight-css",a.textContent=`
.bmf-app .flight { position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; min-height: 230px; padding: 16px 17px; overflow: hidden; color: var(--text); text-decoration: none; }
.bmf-app .flight:hover { border-color: var(--warm-stroke); }
.bmf-app .flight-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.bmf-app .flight-fade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(6,9,11,.94) 0%, rgba(6,9,11,.72) 42%, rgba(6,9,11,.12) 78%, rgba(6,9,11,.42) 100%); }
.bmf-app .flight-top, .bmf-app .flight-tx { position: relative; z-index: 1; }
.bmf-app .flight-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
.bmf-app .flight-kick { font-family: var(--mono); font-size: var(--fs-label); font-weight: var(--fw-bold); letter-spacing: .14em; text-transform: uppercase; color: var(--menu); text-shadow: 0 1px 6px rgba(0,0,0,.8); }
.bmf-app .flight-tx { display: flex; flex-direction: column; align-items: flex-start; }
.bmf-app .flight-tx b { font-size: var(--fs-xl); font-weight: var(--fw-black); line-height: 1.1; }
.bmf-app .flight-tx > span { margin: 6px 0 13px; max-width: 46ch; font-size: var(--fs-body); line-height: 1.45; color: var(--text-subtle); }
.bmf-app .flight-tx i { font-style: normal; text-decoration: none; }
`,document.head.appendChild(a)}S();E();j();F();L();H();q();J();const m=document.getElementById("game");if(m){U();const a=document.createElement("div");a.className="bmf-app front",a.innerHTML=C+D(),m.replaceChildren(a),document.getElementById("fd-boot")?.remove(),M(a,13),I(a),G(a),window.addEventListener("pageshow",e=>e.persisted&&location.reload())}function D(){return`
${P()}
${z("campaign")}
<div class="pad fhome">
  <header class="pl-head">
    <h1>Pick a map.</h1>
    <p>Fly anywhere. Fires, rescues and supply runs come in on the radio.</p>
  </header>
  <section class="pl-maps" aria-label="Maps">${K.map(a=>d(a)).join("")}</section>
  <section class="pl-hangar" id="helicopter" aria-label="Your helicopter">
    <div class="sec"><span class="tag">Your helicopter</span><span class="line"></span><span class="pts-bal"></span></div>
    <div class="pl-grid"></div>
  </section>
  <section class="pl-skies" aria-label="Open Skies">${d(N)}</section>
  ${B()}
</div>
${T("campaign")}`}function G(a){const e=t=>a.querySelector(t),s=()=>{const t=h();e(".pts-bal").hidden=t===0,e(".pts-bal").innerHTML=`${c("spark")}<b>${t.toLocaleString("en-US")}</b><span>pts</span>`,e(".pl-hangar .tag").textContent=`Flying the ${g().name}`};A(e(".pl-grid"),s),s()}function J(){const a=document.createElement("style");a.textContent=`
.bmf-app.front .pl-head { padding: 4px 2px 0; }
.bmf-app.front .pl-head h1 { margin: 0; font-size: var(--fs-banner); font-weight: var(--fw-black); line-height: 1.08; }
.bmf-app.front .pl-head p { margin: 6px 0 0; font-size: var(--fs-md); line-height: 1.45; color: var(--dim); }
.bmf-app.front .pl-maps { display: grid; gap: 12px; }
.bmf-app.front .pl-maps .flight { min-height: 200px; }
.bmf-app.front .pl-skies .flight { min-height: 170px; gap: 20px; }
.bmf-app.front .pl-hangar { margin-top: 6px; scroll-margin-top: 80px; }
.bmf-app.front .pl-hangar .sec { margin: 0; }
.bmf-app.front .pts-bal[hidden] { display: none; }
.bmf-app.front .pl-grid .hc-art { flex: none; aspect-ratio: 1; }
@media (min-width: 760px) {
  .bmf-app.front .pl-maps { grid-template-columns: 1fr 1fr; }
  .bmf-app.front .pl-maps .flight { min-height: 330px; }
  .bmf-app.front .pl-grid .hc-art { aspect-ratio: 16 / 9; }
}
`,document.head.appendChild(a)}
