// Lautstärke ist über Radio (Online) und Local hinweg gemeinsam
let masterVolume=.75;
const VOL_KEY="hyperterminal.volume.v1";
try{ const v=parseFloat(localStorage.getItem(VOL_KEY)); if(isFinite(v)) masterVolume=Math.min(1,Math.max(0,v)); }catch(e){}
radioAudio.volume=masterVolume;
localAudio.volume=masterVolume;
function setVolume(v){
 masterVolume=Math.min(1,Math.max(0,v));
 radioAudio.volume=masterVolume;
 localAudio.volume=fxGraph?1:masterVolume;
 if(fxGraph) fxGraph.master.gain.value=masterVolume;
 try{ localStorage.setItem(VOL_KEY,String(masterVolume)); }catch(e){}
 updateVolUI();
}
function updateVolUI(){
 const pct=Math.round(masterVolume*100);
 if($("#radioVolFill")){ $("#radioVolFill").style.width=pct+"%"; $("#radioVolPct").textContent=pct+"%"; }
 if($("#localVolFill")){ $("#localVolFill").style.width=pct+"%"; $("#localVolPct").textContent=pct+"%"; }
}
function bindVolBar(barId){
 const bar=$("#"+barId); if(!bar)return;
 const seek=e=>{
  const r=bar.getBoundingClientRect();
  setVolume(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)));
 };
 bar.onmousedown=e=>{
  seek(e);
  const move=ev=>seek(ev);
  const up=()=>{ document.removeEventListener("mousemove",move); document.removeEventListener("mouseup",up); };
  document.addEventListener("mousemove",move);
  document.addEventListener("mouseup",up);
 };
}
function bindProgBar(barId,audio){
 const bar=$("#"+barId); if(!bar)return;
 bar.onclick=e=>{
  if(!isFinite(audio.duration))return;
  const r=bar.getBoundingClientRect();
  audio.currentTime=Math.min(1,Math.max(0,(e.clientX-r.left)/r.width))*audio.duration;
 };
}
