// Das Plugin kopiert neue Dateien im Hintergrund in den Browser-Cache; so lange fragen wir nach, bis alle da sind.
async function nativePoll(){
 if(nativePolling) return; nativePolling=true;
 try{
  for(let i=0;i<300&&nativePending>0;i++){
   await new Promise(r=>setTimeout(r,1500));
   const res=await nativeMusicList();
   if(!res||!Array.isArray(res.files)) break;
   nativePending=res.pending|0;
   const have=new Set(localFiles.map(f=>f.src));
   const fresh=res.files.filter(n=>typeof n==="string"&&AUDIO_RE.test(n)&&!have.has(n)&&!localHidden.includes(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
   if(fresh.length){ fresh.forEach(file=>localAddTrack({file})); render(); }
  }
 }finally{ nativePolling=false; }
}
async function localListNames(){
 try{
  let nat=null;
  for(let i=0;i<3&&!nat&&window.osfui&&typeof window.osfui.postMessage==="function";i++){ nat=await nativeMusicList(); if(!nat) await new Promise(r=>setTimeout(r,1000)); }
  if(nat&&Array.isArray(nat.files)){
   const f=nat.files.filter(n=>typeof n==="string"&&AUDIO_RE.test(n));
   nativePending=nat.pending|0;
   if(nat.folder) nativeFolder=nat.folder;
   if(f.length||nativePending>0) return f.map(file=>({file}));
  }
 }catch(e){}
 try{
  const res=await fetch("music/");
  if(!res.ok) throw new Error("HTTP "+res.status);
  const doc=new DOMParser().parseFromString(await res.text(),"text/html");
  const names=[...doc.querySelectorAll("a[href]")]
   .map(a=>a.getAttribute("href")).filter(h=>h&&!h.startsWith("?")&&!h.startsWith("#")&&!h.endsWith("/"))
   .map(h=>decodeURIComponent(h.split("/").pop().split("?")[0])).filter(n=>AUDIO_RE.test(n));
  if(names.length) return names.map(file=>({file}));
 }catch(e){}
 return (window.MUSIC_TRACKS||[]).map(t=>typeof t==="string"?{file:t}:t).filter(t=>t&&AUDIO_RE.test(t.file));
}
async function localScanMusic(){
 const names=(await localListNames()).filter(t=>!localHidden.includes(t.file)).sort((a,b)=>a.file.localeCompare(b.file,undefined,{numeric:true}));
 names.forEach(localAddTrack);
 localApplyOrder();
 localScanFailed=!names.length;
 localLoaded=true;
 render();
 if(nativePending>0) nativePoll();
}
// Musikordner neu einlesen: neue Dateien ergänzen, verschwundene entfernen (Alben/Reihenfolge bleiben erhalten)
async function localOpenFolder(){
 const r=await nativeMusicList("hyperterminal.music.open");
 if(r&&r.path){ nativeFolder=r.path; render(); }
 const where=nativeFolder||"Documents\\My Games\\Starfield\\Hyperterminal\\music";
 if(r&&r.ok) showNotify("MUSIC FOLDER OPENED","Put your music, or whole folders, into "+where+" and switch back to the game. The list updates automatically.");
 else showNotify("ADD MUSIC","Put your music, or whole folders, into "+where+" . The list updates automatically.");
}
let localRescanBusy=false;
async function localRescan(silent,restore){
 if(localRescanBusy) return; localRescanBusy=true;
 try{
  const hiddenBefore=localHidden.length;
  if(restore) localHidden=[];  // nur "Restore removed" holt entfernte Dateien zurück
  const names=(await localListNames()).filter(t=>!localHidden.includes(t.file));
  const have=new Set(localFiles.filter(f=>f.src).map(f=>f.src));
  const fresh=names.filter(t=>!have.has(t.file)).sort((a,b)=>a.file.localeCompare(b.file,undefined,{numeric:true}));
  fresh.forEach(t=>localAddTrack(t));
  names.filter(t=>have.has(t.file)).forEach(t=>localAddTrack(t,true));
  const present=new Set(names.map(t=>t.file));
  let gone=0;
  if(names.length) localFiles=localFiles.filter(f=>{ const keep=!f.src||present.has(f.src)||f.id===localIdx; if(!keep) gone++; return keep; });
  render();
  if(nativePending>0) nativePoll();
  if(!silent) showNotify("MUSIC FOLDER RELOADED",fresh.length+" file(s) added"+(gone?", "+gone+" no longer in the folder":"")+".");
 }finally{ localRescanBusy=false; }
}
function bindLocalBar(){
 $("#localPlay").onclick=localToggle;
 $("#localStop").onclick=localStop;
 $("#localPrev").onclick=()=>localStep(-1);
 $("#localNext").onclick=()=>localStep(1);
 $("#localFx").onclick=fxCycle;
 $("#localShuffle").onclick=()=>{localShuffle=!localShuffle;$("#localShuffle").classList.toggle("active",localShuffle);};
 bindVolBar("localVolBar");
 bindProgBar("localProgBar",localAudio);
 localSyncUI();
}
function initLocalUI(){
 localSyncUI();
 if($("#localReload")) $("#localReload").onclick=localOpenFolder;
 if($("#localRestore")) $("#localRestore").onclick=()=>localRescan(false,true);
 if($("#localSelToggle")) $("#localSelToggle").onclick=()=>{ localSelMode=!localSelMode; localSel.clear(); localAddMenuFor=null; render(); };
 document.querySelectorAll(".r2-selbar button").forEach(b=>b.onclick=()=>{
  const ids=localList().map(f=>f.id);
  if(b.dataset.sel==="all") ids.forEach(i=>localSel.add(i));
  else if(b.dataset.sel==="none") localSel.clear();
  else if(b.dataset.sel==="del"){
   if(!localSel.size){ showNotify("NOTHING SELECTED","Select the files you want to remove first."); return; }
   const n=localSel.size;
   showConfirm("REMOVE FILES",`Remove ${n} file${n===1?"":"s"} from Local Files? The files stay in the music folder but are no longer listed.`,"REMOVE",()=>{
    sfxX("remove");
    const ids=new Set(localSel);
    if(ids.has(localIdx)) localStop();
    localFiles.forEach(f=>{ if(ids.has(f.id)){ try{ URL.revokeObjectURL(f.url); }catch(e){} if(f.src&&!localHidden.includes(f.src)) localHidden.push(f.src); } });
    localFiles=localFiles.filter(f=>!ids.has(f.id));
    localSel.clear(); localAddMenuFor=null;
    render();
   });
   return;
  }
  else if(b.dataset.sel==="rem"){
   localFiles.forEach(f=>{ if(localSel.has(f.id)){ const k=f.albums.indexOf(localView); if(k>=0) f.albums.splice(k,1); } });
   localSel.clear();
  } else if(b.dataset.selalb){
   const aid=+b.dataset.selalb;
   localFiles.forEach(f=>{ if(localSel.has(f.id)&&!f.albums.includes(aid)) f.albums.push(aid); });
   localSel.clear();
  }
  render();
 });
 if($("#localAddAlbum")) $("#localAddAlbum").onclick=localAddAlbum;
 document.querySelectorAll(".r2-folder[data-fv]").forEach(b=>b.onclick=e=>{
  const rm=e.target.closest(".rm");
  if(rm){ localRemoveAlbum(+rm.dataset.rmalb); return; }
  if(b.dataset.fv!=="all" && localView===+b.dataset.fv && e.target.closest("span")){
   const a=localAlbums.find(x=>x.id===+b.dataset.fv);
   if(a){ showPrompt("RENAME ALBUM","Enter a new name for the album:",a.name,name=>{ a.name=name.toUpperCase(); render(); }); return; }
  }
  localView=b.dataset.fv==="all"?"all":+b.dataset.fv; localAddMenuFor=null; render();
 });
 document.querySelectorAll(".r2-song").forEach(b=>{
  b.onclick=e=>{
   if(localJustDragged){ localJustDragged=false; return; }
   if(localSelMode){ const id=+b.dataset.id; if(localSel.has(id)) localSel.delete(id); else localSel.add(id); render(); return; }
   const add=e.target.closest(".add");
   if(add){ localAddToAlbum(+add.dataset.add); return; }
   const rm=e.target.closest(".rm");
   if(rm){ localRemoveFile(+rm.dataset.rmfile); return; }
   const id=+b.dataset.id;
   if(id===localIdx) localToggle();
   else localLoad(id,true);
  };
  b.onmousedown=e=>{
   if(e.button!==0||localSelMode||e.target.closest(".add,.rm")||localAddMenuFor!=null) return;
   const startX=e.clientX, startY=e.clientY, wrap=b.parentElement;
   let dragging=false;
   const onMove=ev=>{
    if(!dragging){
     if(Math.abs(ev.clientX-startX)<6&&Math.abs(ev.clientY-startY)<6) return;
     dragging=true; localJustDragged=true; b.classList.add("dragging");
    }
    const el=document.elementFromPoint(ev.clientX,ev.clientY);
    const over=el&&el.closest(".r2-song");
    if(over&&over!==b&&over.parentElement===wrap){
     const rect=over.getBoundingClientRect();
     wrap.insertBefore(b,ev.clientY<rect.top+rect.height/2?over:over.nextSibling);
    }
   };
   const onUp=()=>{
    document.removeEventListener("mousemove",onMove);
    document.removeEventListener("mouseup",onUp);
    b.classList.remove("dragging");
    if(dragging){
     localCommitOrder([...wrap.querySelectorAll(".r2-song")].map(el=>+el.dataset.id));
     setTimeout(()=>{ localJustDragged=false; },0);
    }
   };
   document.addEventListener("mousemove",onMove);
   document.addEventListener("mouseup",onUp);
  };
 });
 document.querySelectorAll(".r2-albbtn").forEach(b=>b.onclick=e=>{
  e.stopPropagation();
  const [fid,aid]=b.dataset.tog.split(":").map(Number);
  const f=localFiles.find(x=>x.id===fid); if(!f)return;
  const i=f.albums.indexOf(aid);
  if(i>=0) f.albums.splice(i,1); else f.albums.push(aid);
  render();
 });
 bindScrollFade($(".r2-folders"));
 bindScrollFade($(".r2-songs"));
}
