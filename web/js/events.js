// Events
document.addEventListener("click",e=>{
 const p=e.target.closest(".pin");
 if(p){ pinned.has(p.dataset.p)?pinned.delete(p.dataset.p):pinned.add(p.dataset.p); render(); return; }
 const rb=e.target.closest(".r2-back"); if(rb){ go(""); return; }
 const t=e.target.closest(".t"); if(t) go(t.dataset.u);
});
$("#crumb").onclick=()=>go("");
$("#sort").onclick=()=>{az=!az;$("#sort").setAttribute("aria-pressed",az);render()};
$("#filter").onclick=()=>{favOnly=!favOnly;$("#filter").setAttribute("aria-pressed",favOnly);render()};
$("#back").onclick=()=>{pos--;render()};
$("#fwd").onclick=()=>{pos++;render()};
$("#ref").onclick=render;
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{
 if(b.dataset.tab!==tab){ sfxX("tabSwitch"); tabSwipe(b.dataset.tab); return; }
 tab=b.dataset.tab;setTab();render();
});
addEventListener("keydown",e=>{
 const k={ArrowRight:1,ArrowLeft:-1,ArrowDown:4,ArrowUp:-4}[e.key], t=[...document.querySelectorAll(".t")];
 if(e.key==="Backspace"&&pos)$("#back").click();
 if(k&&t.length){e.preventDefault();const i=t.indexOf(document.activeElement);(t[i<0?0:i+k]||t[i]).focus()}
});
