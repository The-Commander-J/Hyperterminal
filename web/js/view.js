function bindScrollFade(el){
 if(!el)return;
 const upd=()=>el.classList.toggle("fadetop",el.scrollTop>2);
 el.onscroll=upd;
 upd();
}
radioAudio.addEventListener("timeupdate",radioSyncUI);
radioAudio.addEventListener("loadedmetadata",radioSyncUI);
radioAudio.addEventListener("ended",()=>{radioPlaying=false;syncBar();});
localAudio.addEventListener("play",()=>{ if(fxLevel||fxGraph) fxApply(); });
localAudio.addEventListener("timeupdate",localSyncUI);
localAudio.addEventListener("loadedmetadata",localSyncUI);
localAudio.addEventListener("ended",()=>{ if(localShuffle||localList().length>1) localStep(1); else {localPlaying=false; syncBar();} });

// baut das Kachelraster für NET oder APPS
function tileMarkup(list,i,j,prefix){
 const s=list[i],n=j+1,on=pinned.has(s[1]);
 const qrslug=QR.includes(s[2])?s[2]:QR[i%QR.length];
 const art=s[2]?`<img class="art" src="img/tile_${prefix}_${TILE_FILE[s[2]]||s[2]}.png" alt="">`:
  `<svg viewBox="0 0 183 178"><rect x="1" y="1" width="181" height="176" class="ph"/><text x="91" y="93" font-family="Courier New,monospace" font-size="12" fill="#0061ff" text-anchor="middle">PLACEHOLDER</text></svg>`;
 const overlay=prefix==="net"?`<img class="qr" src="img/detail_qr_${QR_NUM[qrslug]}.png" alt=""><img class="frame" src="img/tile_net_frame.png" alt=""><img class="num" src="img/detail_num_${pad(n)}.png" alt="">`:`<img class="frame" src="img/tile_net_frame.png" alt="">`;
 return `<button class="t" data-u="${s[1]}"><figure>${art}${overlay}</figure><s>${code(s[1])}</s><div class="cap"><span>${s[0]}</span><i class="pin${on?" on":""}" data-p="${s[1]}" title="Pin"></i></div></button>`;
}
function buildGrid(list,prefix){
 let order=list.map((s,i)=>i);
 if(az) order.sort((a,b)=>list[a][0].localeCompare(list[b][0],"de"));
 order.sort((a,b)=>(pinned.has(list[b][1])?1:0)-(pinned.has(list[a][1])?1:0));
 if(favOnly) order=order.filter(i=>pinned.has(list[i][1]));
 return '<div id="grid">'+order.map((i,j)=>tileMarkup(list,i,j,prefix)).join("")+"</div>";
}

// Ansicht rendern
function render(){
 localSave();
 const u=hist[pos], v=$("#view"), list=tab==="apps"?APPS:SITES, s=list.find(x=>x[1]===u);
 $("#urltxt").innerHTML="SSHN://<b>"+(u||(tab==="apps"?"APPS":"HYPERNET.HUB")).toUpperCase()+"</b>";
 $("#sort").style.display=tab==="apps"?"none":"";
 $("#filter").style.display=tab==="apps"?"none":"";
 $("#toolbar").style.top="20px";
 $("#toolbar").style.left="135px";
 // TEST: URL-Leiste bei APPS probeweise wie bei NET anzeigen (einfach die Zeile unten wieder aktivieren, um die alte 14px-Variante zurückzuholen)
 // ["#back","#fwd","#ref","#url","#menu"].forEach(sel=>$(sel).style.display=tab==="apps"?"none":"");
 $("#bar").style.height="49px";
 v.style.top=tab==="apps"?"0":"";
 v.style.paddingTop=tab==="apps"?(s?"20px":"89px"):"";
 v.style.paddingLeft=v.style.paddingRight=tab==="apps"?"135px":"";
 $("#back").disabled=!pos; $("#fwd").disabled=pos>=hist.length-1;
 const crumbBack=tab==="apps"&&!!s;
 $("#crumb").textContent=crumbBack?"":(tab==="apps"?"APPLICATIONS":"HYPERNETWORK");
 $("#crumb").classList.toggle("back",crumbBack);
 $("#crumb").classList.toggle("ovr",tab==="apps"&&!s);
 if(s&&s[1]==="radio.app"){
  const sc0={v:v.scrollTop,songs:(v.querySelector(".r2-songs")||{}).scrollTop||0,folders:(v.querySelector(".r2-folders")||{}).scrollTop||0};
  v.innerHTML=radioMarkup();
  const bm=barMode();
  $("#radiobar").innerHTML=bm==="local"?localBarMarkup():radioBarMarkup();
  $("#radiobar").style.display="flex";
  $("#frame").classList.add("radiobg-on");
  initToggleUI();
  if(radioTab==="local") initLocalUI(); else initRadioUI();
  if(radioTab==="local"){
   v.scrollTop=sc0.v;
   const so=v.querySelector(".r2-songs"), fo=v.querySelector(".r2-folders");
   if(so) so.scrollTop=sc0.songs;
   if(fo) fo.scrollTop=sc0.folders;
  }
  if(bm==="local") bindLocalBar(); else bindRadioBar();
 } else {
  $("#radiobar").style.display="none";
  $("#radiobar").innerHTML="";
  $("#frame").classList.remove("radiobg-on");
  if(s) v.innerHTML=`<div id="site"><h1>${s[0]}</h1>Loading content from ${s[1]} …</div>`;
  else{ v.scrollTop=0; v.innerHTML=buildGrid(list,tab==="apps"?"app":"net"); }
 }
}
