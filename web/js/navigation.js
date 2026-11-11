// Übergang "Terminal löst sich digital auf": Zittern + RGB-Split steigern sich, dazu horizontale Streifen,
// Helligkeitsblitze und Farbverschiebung. Etwa bei 55 % wird die fremde Oberfläche angefordert (sie lädt
// während die Auflösung noch läuft), am Ende schließt unser Terminal.
let morphBusy=false;
function uiMorph(startApp,finish){
 const fr=$("#frame"); uiGlitchT.forEach(clearTimeout); uiGlitchT=[];
 const N=16, STEP=45, CALL=Math.round(N*.8);  // Starcade wird erst spät angefordert: es erscheint, wenn unser Terminal schon fast aufgelöst ist
 for(let i=0;i<=N;i++){
  uiGlitchT.push(setTimeout(()=>{
   if(i===N){ fr.style.transform=""; fr.style.filter=""; fr.style.clipPath=""; fr.style.opacity="0"; finish(); return; }
   if(i===CALL) startApp();
   const p=i/(N-1), amp=4+p*30;
   const dx=(Math.random()*2-1)*amp, dy=(Math.random()*2-1)*(2+p*6), sp=3+p*16*Math.random();
   fr.style.transform=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px) scaleY(${(1+(Math.random()-.5)*p*.12).toFixed(3)})`;
   const flash=Math.random()<.25+p*.3?`brightness(${(1.6+Math.random()).toFixed(2)}) `:"";
   fr.style.filter=`${flash}hue-rotate(${Math.round((Math.random()-.5)*60*p)}deg) drop-shadow(${(-sp).toFixed(1)}px 0 0 rgba(255,40,60,.6)) drop-shadow(${sp.toFixed(1)}px 0 0 rgba(0,220,255,.6))`;
   if(p>.25&&Math.random()<.6){ // Streifen abschneiden
    const t=Math.random()*80, h=6+Math.random()*30;
    fr.style.clipPath=`polygon(0 0,100% 0,100% ${t.toFixed(0)}%,0 ${t.toFixed(0)}%,0 ${(t+h).toFixed(0)}%,100% ${(t+h).toFixed(0)}%,100% 100%,0 100%)`;
   } else fr.style.clipPath="";
   fr.style.opacity=String(Math.random()<p*.5?.12:Math.max(.2,1-p*.7));
   if(i>=N-3){ fr.style.filter=`brightness(${(2.4+i-(N-3)).toFixed(1)}) saturate(.6) `+fr.style.filter; fr.style.opacity="1"; }  // Schluss-Blitz: überdeckt das Aufploppen von Starcade
  },i*STEP));
 }
}
function launchExternal(u){
 const app=EXTERNAL_APPS[u];
 if(morphBusy) return;
 if(!window.osfui||typeof window.osfui.postMessage!=="function"){ showNotify(app.name,"Nur im Spiel verfügbar."); return; }
 morphBusy=true; uiClosing=true;
 sfx("appOpen"); sfxOpenAt=Date.now();
 let result=null, answered=false;
 const startApp=()=>{ nativeMusicList(app.request).then(res=>{ result=res; answered=true; }); };
 const finish=()=>{
  const fr=$("#frame");
  const end=()=>{
   morphBusy=false;
   if(result&&result.ok){
    try{ window.osfui.postMessage(JSON.stringify({kind:"send",name:"close",payload:{}})); }catch(e){ uiClosing=false; fr.style.opacity="1"; }
   } else { // Start fehlgeschlagen: Terminal wieder einblenden
    uiClosing=false; fr.style.opacity="1"; showNotify(app.name,app.hint);
   }
  };
  if(answered) end(); else { const t0=Date.now(); (function w(){ if(answered||Date.now()-t0>3000) end(); else setTimeout(w,50); })(); }
 };
 uiMorph(startApp,finish);
}
function go(u){
 if(u&&EXTERNAL_APPS[u]){ launchExternal(u); return; }
 if(u===hist[pos])return;
 if(u){ sfx(tab==="apps"?"appOpen":"pageOpen"); sfxOpenAt=Date.now(); }
 const wasRadio=hist[pos]==="radio.app";
 hist=hist.slice(0,pos+1).concat(u);
 pos++;
 const isRadio=u==="radio.app";
 // Radio-App wird geöffnet (Kachel antippen) oder verlassen (zurück zur App-Übersicht):
 // reiner Crossfade des Inhalts, kein Slide (anders als der Tab-Wechsel NET<->APPS).
 if(wasRadio||isRadio) viewFade(render); else render();
 // Vor dem eigentlichen Scan-Wipe erst ein kurzer Störungs-Burst ("Sendersuche"),
 // danach läuft der saubere Wipe wie gewohnt.
 if(isRadio&&!wasRadio) glitchBurst(true, ()=>radioBgWipe(true));
 else if(wasRadio&&!isRadio) glitchBurst(false, ()=>radioBgWipe(false));
}
function setTab(){ document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab)); }
