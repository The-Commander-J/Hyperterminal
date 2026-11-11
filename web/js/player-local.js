function localLoad(id,autoplay){
 const f=localFiles.find(x=>x.id===id); if(!f)return;
 localIdx=id;
 localAudio.src=f.url;
 if(autoplay){
  localAudio.play().catch(()=>{});localPlaying=true; activeSource="local";
  if(radioPlaying){radioAudio.pause();radioPlaying=false;}
 }
 syncBar();
}
function localToggle(){
 if(localIdx==null){ const l=localList(); if(l.length) localLoad(l[0].id,true); return; }
 if(localPlaying){localAudio.pause();localPlaying=false;}
 else{localAudio.play().catch(()=>{});localPlaying=true; activeSource="local"; if(radioPlaying){radioAudio.pause();radioPlaying=false;}}
 syncBar();
}
function localStop(){ localAudio.pause(); localAudio.currentTime=0; localPlaying=false; localIdx=null; syncBar(); }
function localStep(dir){
 const l=localList(); if(!l.length)return;
 let i=l.findIndex(f=>f.id===localIdx);
 i=localShuffle?Math.floor(Math.random()*l.length):(i<0?0:(i+dir+l.length)%l.length);
 localLoad(l[i].id,true);
}
function localAddAlbum(){
 showPrompt("NEW ALBUM","Enter a name for the new album:","",name=>{
  localAlbums.push({id:localAlbumSeq++,name:name.toUpperCase()});
  render();
 });
}
function localAddToAlbum(fileId){
 if(!localAlbums.length){ showNotify("NO ALBUM AVAILABLE",'First create an album using "ADD ALBUM".'); return; }
 const f=localFiles.find(x=>x.id===fileId); if(!f)return;
 if(localAlbums.length===1){
  const a=localAlbums[0], i=f.albums.indexOf(a.id);
  if(i>=0) f.albums.splice(i,1); else f.albums.push(a.id);
  render(); return;
 }
 localAddMenuFor=localAddMenuFor===fileId?null:fileId;
 render();
}
function localRemoveAlbum(albumId){
 const a=localAlbums.find(x=>x.id===albumId); if(!a)return;
 showConfirm("REMOVE ALBUM",`Remove "${a.name}"? The files themselves will not be deleted.`,"REMOVE",()=>{
  localAlbums=localAlbums.filter(x=>x.id!==albumId);
  localFiles.forEach(f=>{ const i=f.albums.indexOf(albumId); if(i>=0) f.albums.splice(i,1); });
  if(localView===albumId) localView="all";
  if(localAddMenuFor!=null){ const ff=localFiles.find(x=>x.id===localAddMenuFor); if(!ff) localAddMenuFor=null; }
  render();
 });
}
function localRemoveFile(fileId){
 const f=localFiles.find(x=>x.id===fileId); if(!f)return;
 showConfirm("REMOVE FILE",`Remove "${f.name}" from Local Files? The file stays in the music folder but is no longer listed.`,"REMOVE",()=>{
  sfxX("remove");
  if(localIdx===fileId) localStop();
  try{ URL.revokeObjectURL(f.url); }catch(e){}
  localFiles=localFiles.filter(x=>x.id!==fileId);
  if(f.src&&!localHidden.includes(f.src)) localHidden.push(f.src);
  if(localAddMenuFor===fileId) localAddMenuFor=null;
  render();
 });
}
function readID3Tags(file){
 return new Promise(resolve=>{
  const reader=new FileReader();
  reader.onload=()=>{
   try{
    const buf=new Uint8Array(reader.result);
    if(buf.length<10||buf[0]!==0x49||buf[1]!==0x44||buf[2]!==0x33){resolve({});return;}
    const ver=buf[3];
    const tagSize=((buf[6]&0x7f)<<21)|((buf[7]&0x7f)<<14)|((buf[8]&0x7f)<<7)|(buf[9]&0x7f);
    let pos=10; const end=Math.min(10+tagSize,buf.length);
    const out={};
    while(pos+10<=end){
     const id=String.fromCharCode(buf[pos],buf[pos+1],buf[pos+2],buf[pos+3]);
     if(id==="\0\0\0\0")break;
     let size;
     if(ver>=4) size=((buf[pos+4]&0x7f)<<21)|((buf[pos+5]&0x7f)<<14)|((buf[pos+6]&0x7f)<<7)|(buf[pos+7]&0x7f);
     else size=(buf[pos+4]<<24)|(buf[pos+5]<<16)|(buf[pos+6]<<8)|buf[pos+7];
     const dataStart=pos+10;
     if(size<=0||dataStart+size>buf.length)break;
     if(id==="TPE1"||id==="TPE2"||id==="TALB"){
      const enc=buf[dataStart];
      let bytes=buf.slice(dataStart+1,dataStart+size), text="";
      try{
       if(enc===1) text=new TextDecoder("utf-16le").decode(bytes.slice(bytes[0]===0xFF&&bytes[1]===0xFE?2:(bytes[0]===0xFE&&bytes[1]===0xFF?2:0)));
       else if(enc===2) text=new TextDecoder("utf-16be").decode(bytes);
       else if(enc===3) text=new TextDecoder("utf-8").decode(bytes);
       else text=new TextDecoder("windows-1252").decode(bytes);
      }catch(e){}
      text=text.replace(/\0+$/,"").trim();
      if(text) out[id]=text;
     }
     pos=dataStart+size;
    }
    resolve({artist:out.TPE1||"",contributors:out.TPE2||"",album:out.TALB||""});
   }catch(e){ resolve({}); }
  };
  reader.onerror=()=>resolve({});
  reader.readAsArrayBuffer(file.slice(0,200000));
 });
}
function localUpload(fileList){
 [...fileList].forEach(file=>{
  const id=localIdSeq++, url=URL.createObjectURL(file);
  const entry={id,name:file.name.replace(/\.[^.]+$/,""),artist:"",contributors:"",album:"",url,duration:0,albums:[]};
  localFiles.push(entry);
  const probe=new Audio(url);
  probe.addEventListener("loadedmetadata",()=>{ entry.duration=probe.duration; });
  readID3Tags(file).then(tags=>{
   entry.artist=tags.artist||"";
   entry.contributors=tags.contributors||"";
   entry.album=tags.album||"";
   render();
  });
 });
 render();
}
// Speichern: Alben, Zuordnungen und Reihenfolge bleiben im localStorage erhalten (nur Dateien aus music/, Zuordnung per Dateiname)
const LS_KEY="hyperterminal.local.v1";
let localLastSig="";
let localLoaded=false, localSaved=null, localKept={}, localHidden=[], localAuto=new Set();
function localRestore(){
 try{
  const d=JSON.parse(localStorage.getItem(LS_KEY)||"null"); if(!d) return;
  localAlbums=(d.albums||[]).map(a=>({id:a.id,name:a.name,order:[]}));
  localAlbumSeq=Math.max(d.albumSeq||1,...localAlbums.map(a=>a.id+1),1);
  localKept=d.files||{}; localHidden=d.hidden||[]; localAuto=new Set(d.auto||[]); localSaved=d;
 }catch(e){}
}
function localApplyOrder(){
 if(!localSaved) return;
 const idBySrc=new Map(localFiles.filter(f=>f.src).map(f=>[f.src,f.id]));
 const toIds=l=>(l||[]).map(s=>idBySrc.get(s)).filter(x=>x!=null);
 localAllOrder=toIds(localSaved.allOrder);
 localAlbums.forEach(a=>{ const sa=(localSaved.albums||[]).find(x=>x.id===a.id); a.order=toIds(sa&&sa.order); });
}
function localSave(){
 if(!localLoaded) return;
 try{
  const srcOf=new Map(localFiles.filter(f=>f.src).map(f=>[f.id,f.src]));
  const toSrc=l=>(l||[]).map(i=>srcOf.get(i)).filter(Boolean);
  localFiles.forEach(f=>{ if(f.src) localKept[f.src]=f.albums.slice(); });
  const body={
   albums:localAlbums.map(a=>({id:a.id,name:a.name,order:toSrc(a.order)})),
   albumSeq:localAlbumSeq, allOrder:toSrc(localAllOrder), files:localKept, hidden:localHidden, auto:[...localAuto]
  };
  const json=JSON.stringify(body); if(json===localLastSig) return; localLastSig=json;
  localStorage.setItem(LS_KEY,json);
 }catch(e){}
}
// Musik aus music/ laden: 1) Verzeichnisanzeige des Servers, 2) Liste aus tracks.js (funktioniert auch ohne Server)
let localScanFailed=false;
const AUDIO_RE=/\.(mp3|ogg|wav|flac|m4a|aac|opus)$/i;
function localReadTags(entry){
 // Tags lesen (klappt nur mit Server; ohne bleibt der Dateiname als Titel)
 fetch(entry.url,{headers:{Range:"bytes=0-524287"},cache:"no-store"}).then(r=>r.blob()).then(b=>readID3Tags(b)).then(tags=>{
  if(tags.title) entry.name=tags.title;
  if(tags.artist) entry.artist=tags.artist;
  if(tags.contributors) entry.contributors=tags.contributors;
  if(tags.album) entry.album=tags.album;
  render();
 }).catch(()=>{});
}
function localAddTrack(t,refresh){
 const n=t.file;
 const old=localFiles.find(f=>f.src===n);
 if(old){ if(refresh) localReadTags(old); return; }
 const url="music/"+n.split("/").map(encodeURIComponent).join("/");
 const base=n.split("/").pop();
 // Unterordner in music/ werden beim ersten Einlesen automatisch zu einem Album
 let albs=(localKept[n]||[]).filter(id=>localAlbums.some(a=>a.id===id));
 const dir=n.includes("/")?n.slice(0,n.lastIndexOf("/")):"";
 if(dir&&!localAuto.has(n)){
  // einmalig pro Datei: Ordner-Album zuordnen (auch wenn die Datei früher schon einmal lose bekannt war)
  const nm=dir.split("/").join(" / ").toUpperCase();
  let a=localAlbums.find(x=>x.name===nm);
  if(!a){ a={id:localAlbumSeq++,name:nm,order:[]}; localAlbums.push(a); }
  if(!albs.includes(a.id)) albs=albs.concat(a.id);
  localAuto.add(n);
 }
 const entry={id:localIdSeq++,src:n,name:t.title||base.replace(/\.[^.]+$/,""),artist:t.artist||"",contributors:"",album:t.album||"",url,duration:0,albums:albs};
 localFiles.push(entry);
 const probe=new Audio(url);
 probe.addEventListener("loadedmetadata",()=>{ entry.duration=probe.duration; });
 localReadTags(entry);
}
