// ===== Glitch beim Öffnen/Schließen des ganzen Terminals =====
let uiFxAt=0, uiClosing=false, uiGlitchT=[];
function uiGlitch(opening,done){
 const fr=$("#frame"); uiGlitchT.forEach(clearTimeout); uiGlitchT=[];
 const N=7, STEP=38;
 const clean=()=>{ fr.style.transform=""; fr.style.filter=""; };
 for(let i=0;i<=N;i++){
  uiGlitchT.push(setTimeout(()=>{
   if(i===N){
    clean();
    fr.style.opacity=opening?"1":"0";
    if(done) done();
    return;
   }
   const dx=Math.random()*20-10, dy=Math.random()*4-2, sp=3+Math.random()*8;
   fr.style.transform=`translate(${dx.toFixed(1)}px,${dy.toFixed(1)}px)`;
   fr.style.filter=`drop-shadow(${(-sp).toFixed(1)}px 0 0 rgba(255,40,60,.55)) drop-shadow(${sp.toFixed(1)}px 0 0 rgba(0,220,255,.55))`;
   const p=i/(N-1);  // 0..1
   const lit=opening?p:1-p;
   fr.style.opacity=String(Math.random()<.3?.1:Math.min(1,.15+lit*.85));
  },i*STEP));
 }
}
function uiOpenFx(){
 if(Date.now()-uiFxAt<1200) return;
 uiFxAt=Date.now(); uiClosing=false;
 sfx("terminalOpen");
 $("#frame").style.opacity="0";
 uiGlitch(true);
}
function uiHiddenFx(){
 // geschlossen (z. B. mit Esc): Seite für das nächste Öffnen vorbereiten; Klang, falls nicht schon gespielt
 if(!uiClosing) sfx("terminalClose");
 uiClosing=false;
 $("#frame").style.opacity="0";
}
function uiClose(){
 if(uiClosing) return;
 uiClosing=true;
 sfx("terminalClose");
 uiGlitch(false,()=>{
  try{ window.osfui.postMessage(JSON.stringify({kind:"send",name:"close",payload:{}})); }catch(err){ uiClosing=false; $("#frame").style.opacity="1"; }
 });
}
