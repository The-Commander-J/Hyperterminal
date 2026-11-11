const ICON_PLUS=cls=>`<svg class="${cls||""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 5v14M5 12h14"/></svg>`;
const ICON_FOLDER=cls=>`<svg class="${cls||""}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6Z"/></svg>`;
const ICON_STACK=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="4" y="7" width="13" height="13" rx="1"/><rect x="7" y="4" width="13" height="13" rx="1"/></svg>`;
function localList(){
 const ids=localView==="all"?localFiles.map(f=>f.id):localFiles.filter(f=>f.albums.includes(localView)).map(f=>f.id);
 const customOrder=localView==="all"?localAllOrder:((localAlbums.find(a=>a.id===localView)||{}).order||[]);
 const idSet=new Set(ids);
 const ordered=customOrder.filter(id=>idSet.has(id));
 const rest=ids.filter(id=>!ordered.includes(id));
 return [...ordered,...rest].map(id=>localFiles.find(f=>f.id===id));
}
function localCommitOrder(orderedIds){
 if(localView==="all") localAllOrder=orderedIds;
 else{ const a=localAlbums.find(x=>x.id===localView); if(a) a.order=orderedIds; }
 render();
}
function localAlbumName(f){ return f&&f.albums.length?((localAlbums.find(a=>a.id===f.albums[0])||{}).name||""):""; }
function localAlbumDisplay(f){ return f&&(f.album||localAlbumName(f))||""; }
function radioMarkup(){
 return `<div id="radio2">
  <div class="r2-hd"><img class="r2-back" src="img/app_back.png" alt=""><b>STARFIELD <i>RADIO</i></b><small>BROADCASTS FROM AROUND THE SETTLED SYSTEMS</small></div>
  <div class="r2-body">
   <div class="r2-side">
    ${radioTab==="local"?
     `<div class="r2-status"><img src="img/app_radio_mode_local.png" alt=""></div>
      <div class="r2-filestat"><i></i><span>LOCAL FILES</span></div>`
    :
     `<div class="r2-status"><img src="img/app_radio_mode_online.png" alt=""></div>
      <div class="r2-online"><i></i><span>ONLINE</span></div>`
    }
    <div class="r2-toggle">
     <button class="${radioTab==="radio"?"active":""}" data-rt="radio"><span>RADIO</span></button>
     <button class="${radioTab==="local"?"active":""}" data-rt="local"><span>LOCAL</span></button>
    </div>
    ${radioTab==="local"?`<button class="r2-upload" id="localReload" title="Reload music folder"><img class="off" src="img/app_radio_upload.png" alt=""><img class="on" src="img/app_radio_upload_on.png" alt=""></button>`:""}
   </div>
   <div class="r2-main">${radioTab==="local"?localMarkup():
   `<div class="r2-grid">${STATIONS.map((s,i)=>`<button class="r2-card${i===radioIdx?" active":""}" data-i="${i}">
     <div class="cov"><img src="img/${s.cover}" alt="" loading="lazy"></div>
     <div class="panel"></div>
     <div class="freq">${s.freq}<small>SFR</small></div>
     ${s.eps?`<div class="eps">${s.eps.map((e,k)=>`<span class="${i===radioIdx&&k===radioEp?"active":""}" data-ep="${k}">${e}</span>`).join("")}</div>`:""}
     ${i===radioIdx&&radioPlaying?'<div class="onair"><div class="eq"><i></i><i></i><i></i><i></i></div>ON AIR</div>':""}
     <div class="meta"><b>${s.name}</b><small>${s.desc}</small></div>
    </button>`).join("")}</div>`}</div>
  </div>
 </div>`;
}
function localMarkup(){
 const files=localList();
 return `<div class="r2-local2">
  <div class="r2-folders">
   <button class="r2-folder${localView==="all"?" active":""}" data-fv="all"><i class="ic"><img src="img/app_radio_icon_folder_${localView==="all"?"on":"off"}.png" alt=""></i><span>ALL FILES</span><b>${localFiles.length}</b></button>
   ${localAlbums.map(a=>`<button class="r2-folder${localView===a.id?" active":""}" data-fv="${a.id}"><i class="ic"><img src="img/app_radio_icon_folder_${localView===a.id?"on":"off"}.png" alt=""></i><span>${a.name}</span><b>${localFiles.filter(f=>f.albums.includes(a.id)).length}</b><i class="rm" data-rmalb="${a.id}" title="Remove album">−</i></button>`).join("")}
   <button class="r2-folder add" id="localAddAlbum"><i class="ic">${ICON_PLUS()}</i><span>ADD ALBUM</span></button>
   ${localHidden.length?`<button class="r2-folder add" id="localRestore"><i class="ic">↺</i><span>RESTORE REMOVED</span><b>${localHidden.length}</b></button>`:""}
   <button class="r2-folder add${localSelMode?" selon":""}" id="localSelToggle"><i class="ic">${localSelMode?"✓":"☐"}</i><span>${localSelMode?"DONE":"SELECT"}</span></button>
  </div>
  <div class="r2-songs">${localSelMode?`<div class="r2-selbar" style="grid-column:1/-1"><b>${localSel.size} SELECTED</b><button data-sel="all">ALL</button><button data-sel="none">NONE</button>${localAlbums.map(a=>`<button class="alb" data-selalb="${a.id}">+ ${a.name}</button>`).join("")}${localView!=="all"?'<button class="alb rem" data-sel="rem">REMOVE FROM ALBUM</button>':""}<button class="alb rem" data-sel="del">REMOVE FILES</button></div>`:""}${files.length?files.map((f,i)=>`<button class="r2-song${f.id===localIdx?" active":""}${localSelMode&&localSel.has(f.id)?" sel":""}" data-id="${f.id}">
     <i class="num"><span class="n">${pad(i+1)}</span><span class="rm" data-rmfile="${f.id}" title="Remove file">−</span></i>
     <i class="note${f.id===localIdx&&localPlaying?" playing":""}"><img src="img/app_radio_icon_file.png" alt=""></i>
     <span class="meta"><b>${f.name}</b><small>${f.artist||f.contributors||"Unknown"}</small></span>
     ${localSelMode?`<i class="chk">${localSel.has(f.id)?"✓":""}</i>`:`<i class="add" data-add="${f.id}" title="Add to album">+</i>`}
    </button>${f.id===localAddMenuFor?`<div class="r2-albdrop" style="grid-column:1/-1">${localAlbums.map(a=>{const has=f.albums.includes(a.id);
      return `<button class="r2-albbtn${has?" has":""}" data-tog="${f.id}:${a.id}"><i>${has?"−":"+"}</i><span>${a.name}</span></button>`;
     }).join("")}</div>`:""}`).join(""):`<div class="r2-empty" style="grid-column:1/-1">${localScanFailed?"Music folder not readable.":"No files available."}${nativeFolder?`<br><small>Put your music in:<br>${nativeFolder}</small>`:""}</div>`}</div>
 </div>`;
}
function radioBarMarkup(){
 return `<div class="btns">
   <button class="play" id="radioPlay" title="Play/Pause">${radioPlaying?"❚❚":"▶"}</button>
   <button class="stop" id="radioStop" title="Stop">■</button>
  </div>
  <div class="now">
   <div class="ant${radioPlaying?" active":""}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9.5 9.5a4 4 0 0 1 5 0"/><path d="M6.8 6.8a8 8 0 0 1 10.4 0"/><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/></svg></div>
   <div class="ninfo">
    <b id="radioTrack">${STATIONS[radioIdx].name}</b>
    <div class="prog" id="radioProgBar"><i id="radioProg"></i></div>
    <small id="radioStatus">On Air · 0:00 / 0:00</small>
   </div>
  </div>
  <div class="vol"><img src="img/app_radio_icon_vol.png" alt=""><div class="volbar" id="radioVolBar"><i id="radioVolFill" style="width:${Math.round(masterVolume*100)}%"></i></div><b id="radioVolPct">${Math.round(masterVolume*100)}%</b></div>`;
}
function localBarMarkup(){
 const f=localFiles.find(x=>x.id===localIdx);
 return `<div class="btns">
   <button class="nav" id="localPrev" title="Previous">⏮</button>
   <button class="play" id="localPlay" title="Play/Pause">${localPlaying?"❚❚":"▶"}</button>
   <button class="stop" id="localStop" title="Stop">■</button>
   <button class="nav" id="localNext" title="Next">⏭</button>
   <button class="nav shuf${localShuffle?" active":""}" id="localShuffle" title="Shuffle">⇄</button>
   <button class="nav fx${fxLevel?" active":""}" id="localFx" title="Speaker effect on/off">${fxLevel?FX_LEVELS[fxLevel].name:"FX"}</button>
  </div>
  <div class="now">
   <div class="ant${localPlaying?" active":""}">${ICON_STACK}</div>
   <div class="ninfo">
    <b id="localTrack">${f?f.name:"No file selected"}${f&&localAlbumDisplay(f)?`<span class="alb"> // ${localAlbumDisplay(f)}</span>`:""}</b>
    <div class="prog" id="localProgBar"><i id="localProg"></i></div>
    <small id="localStatus">Local · <span class="art">${f?(f.artist||f.contributors||"Unknown"):"–"}</span> · 0:00 / 0:00</small>
   </div>
  </div>
  <div class="vol"><img src="img/app_radio_icon_vol.png" alt=""><div class="volbar" id="localVolBar"><i id="localVolFill" style="width:${Math.round(masterVolume*100)}%"></i></div><b id="localVolPct">${Math.round(masterVolume*100)}%</b></div>`;
}
function radioSyncUI(){
 if(!$("#radio2"))return;
 if($("#radioTrack")){
  $("#radioTrack").textContent=STATIONS[radioIdx].name+(STATIONS[radioIdx].eps?" – "+STATIONS[radioIdx].eps[radioEp]:"");
  $("#radioPlay").textContent=radioPlaying?"❚❚":"▶";
  $("#radioStatus").textContent=(radioPlaying?"On Air":"Paused")+" · "+fmtTime(radioAudio.currentTime)+" / "+fmtTime(radioAudio.duration);
  $("#radioProg").style.width=(radioAudio.duration?radioAudio.currentTime/radioAudio.duration*100:0)+"%";
  $(".r2-bar .ant").classList.toggle("active",radioPlaying);
 }
 document.querySelectorAll(".r2-card").forEach((b,i)=>{
  b.classList.toggle("active",i===radioIdx);
  const oa=b.querySelector(".onair"); if(oa) oa.remove();
  if(i===radioIdx&&radioPlaying) b.querySelector(".meta").insertAdjacentHTML("beforebegin",'<div class="onair"><div class="eq"><i></i><i></i><i></i><i></i></div>ON AIR</div>');
  b.querySelectorAll(".eps span").forEach((e,k)=>e.classList.toggle("active",i===radioIdx&&k===radioEp));
 });
}
// bestimmt, welche Steuerleiste zu zeigen ist: die zuletzt aktiv gestartete Quelle bleibt bestehen
// (auch pausiert/gestoppt), solange die jeweils andere Quelle nicht startet; vorher folgt die Leiste dem Tab
function barMode(){ return activeSource||radioTab; }
// baut die Steuerleiste nur neu auf, wenn sich der Modus geändert hat, und hält sie sonst nur aktuell
function syncBar(){
 if(!$("#radiobar"))return;
 const mode=barMode();
 const showing=$("#radioPlay")?"radio":($("#localPlay")?"local":null);
 if(mode!==showing){
  $("#radiobar").innerHTML=mode==="local"?localBarMarkup():radioBarMarkup();
  if(mode==="local") bindLocalBar(); else bindRadioBar();
 }
 radioSyncUI();
 localSyncUI();
}
function radioLoad(i,ep,autoplay){
 radioIdx=i; radioEp=ep||0;
 radioAudio.src="audio/"+STATIONS[i].key+".mp3";
 if(autoplay){
  radioAudio.play().catch(()=>{});radioPlaying=true; activeSource="radio";
  if(localPlaying){localAudio.pause();localPlaying=false;}
 }
 syncBar();
}
function radioToggle(){
 if(!radioAudio.src){radioLoad(radioIdx,radioEp,true);return;}
 if(radioPlaying){radioAudio.pause();radioPlaying=false;}
 else{radioAudio.play().catch(()=>{});radioPlaying=true; activeSource="radio"; if(localPlaying){localAudio.pause();localPlaying=false;}}
 syncBar();
}
function radioStop(){ radioAudio.pause(); radioAudio.currentTime=0; radioPlaying=false; syncBar(); }
function initToggleUI(){
 document.querySelectorAll(".r2-toggle button").forEach(b=>b.onclick=()=>{radioTab=b.dataset.rt;render();});
}
function bindRadioBar(){
 $("#radioPlay").onclick=radioToggle;
 $("#radioStop").onclick=radioStop;
 bindVolBar("radioVolBar");
 bindProgBar("radioProgBar",radioAudio);
 radioSyncUI();
}
function initRadioUI(){
 document.querySelectorAll(".r2-card").forEach(b=>b.onclick=e=>{
  const ep=e.target.closest(".eps span");
  radioLoad(+b.dataset.i, ep?+ep.dataset.ep:0, true);
 });
 radioSyncUI();
}
function localSyncUI(){
 if(!$("#radio2"))return;
 const f=localFiles.find(x=>x.id===localIdx);
 if($("#localTrack")){
  $("#localTrack").innerHTML=(f?f.name:"No file selected")+(f&&localAlbumDisplay(f)?`<span class="alb"> // ${localAlbumDisplay(f)}</span>`:"");
  $("#localPlay").textContent=localPlaying?"❚❚":"▶";
  $("#localStatus").innerHTML="Local · <span class=\"art\">"+(f?(f.artist||f.contributors||"Unknown"):"–")+"</span> · "+fmtTime(localAudio.currentTime)+" / "+fmtTime(localAudio.duration);
  $("#localProg").style.width=(localAudio.duration?localAudio.currentTime/localAudio.duration*100:0)+"%";
  $(".r2-bar .ant").classList.toggle("active",localPlaying);
 }
 document.querySelectorAll(".r2-song").forEach(b=>{
  const on=+b.dataset.id===localIdx;
  b.classList.toggle("active",on);
  const note=b.querySelector(".note"); if(note){ note.classList.toggle("playing",on&&localPlaying); note.classList.toggle("paused",on&&!localPlaying); }
 });
}
