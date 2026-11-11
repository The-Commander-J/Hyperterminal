// Uhr (UTC) & Datum im Spieljahr 2330
function tick(){
 const d=new Date();
 $("#date").textContent=d.toLocaleString("en",{month:"short",timeZone:"UTC"}).toUpperCase()+" "+pad(d.getUTCDate())+" 2330";
 $("#time").textContent=[d.getUTCHours(),d.getUTCMinutes(),d.getUTCSeconds()].map(pad).join(":")+" UTC";
}
setInterval(tick,1000);tick();

// Bühne nur verkleinern, nie über 100 % vergrößern
function fit(){
 const s=Math.min(1,innerWidth/1337,innerHeight/793), st=$("#stage").style;
 st.transform=`scale(${s})`; st.left=Math.round((innerWidth-1337*s)/2)+"px"; st.top=Math.round((innerHeight-793*s)/2)+"px";
}
// F6 schließt das Terminal wieder (im Spiel; im normalen Browser ohne Wirkung). Die Taste öffnet es über das Plugin.
addEventListener("keydown",e=>{
 if(e.repeat) return;
 const ov=$("#overlay"), typing=document.activeElement&&/^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName);
 if(e.key==="F6"||(e.key==="Escape"&&window.osfui&&!typing&&!(ov&&ov.style.display==="flex"))){
  if(!(window.osfui&&window.osfui.postMessage)) return;
  e.preventDefault();
  uiClose();
 }
});
// Liste automatisch aktualisieren: beim Zurückkehren ins Spiel und regelmäßig, solange Local Files sichtbar ist
let localAutoLast=0;
function localAutoRescan(){
 if(!localLoaded||!$("#localReload")||localSelMode||Date.now()-localAutoLast<3000) return;
 localAutoLast=Date.now(); localRescan(true);
}
addEventListener("focus",localAutoRescan);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) localAutoRescan(); });
setInterval(localAutoRescan,8000);
addEventListener("resize",fit);fit();ensureBridgeHook();
if(window.osfui&&window.osfui.postMessage){ document.documentElement.classList.add("ingame"); $("#frame").style.opacity="0"; setTimeout(uiOpenFx,60); }
localRestore();render();localScanMusic();
