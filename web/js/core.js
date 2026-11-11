const $=s=>document.querySelector(s), pad=n=>String(n).padStart(2,"0");

// Pop-Up-Overlay (ersetzt native Browser-Dialoge, die es im Spiel nicht gibt)
function closeOverlay(){ $("#overlay").style.display="none"; }
function showNotify(title,msg){
 $("#ovTitle").textContent=title; $("#ovMsg").textContent=msg||"";
 const inp=$("#ovInput"); inp.style.display="none";
 $("#ovBtns").innerHTML='<button class="ov-btn ok" id="ovOk">OK</button>';
 $("#overlay").style.display="flex";
 $("#ovOk").onclick=closeOverlay;
 $("#ovOk").focus();
}
function showPrompt(title,msg,defVal,onConfirm){
 $("#ovTitle").textContent=title; $("#ovMsg").textContent=msg||"";
 const inp=$("#ovInput"); inp.style.display="block"; inp.value=defVal||"";
 $("#ovBtns").innerHTML='<button class="ov-btn" id="ovCancel">CANCEL</button><button class="ov-btn ok" id="ovOk">OK</button>';
 $("#overlay").style.display="flex";
 const confirm=()=>{ const v=inp.value.trim(); closeOverlay(); if(v) onConfirm(v); };
 $("#ovOk").onclick=confirm;
 $("#ovCancel").onclick=closeOverlay;
 inp.onkeydown=e=>{ if(e.key==="Enter") confirm(); else if(e.key==="Escape") closeOverlay(); };
 inp.focus();
}
function showConfirm(title,msg,confirmLabel,onConfirm){
 $("#ovTitle").textContent=title; $("#ovMsg").textContent=msg||"";
 const inp=$("#ovInput"); inp.style.display="none";
 $("#ovBtns").innerHTML='<button class="ov-btn" id="ovCancel">CANCEL</button><button class="ov-btn danger" id="ovOk">'+confirmLabel+'</button>';
 $("#overlay").style.display="flex";
 $("#ovOk").onclick=()=>{ closeOverlay(); onConfirm(); };
 $("#ovCancel").onclick=closeOverlay;
 $("#ovCancel").focus();
}
// erzeugt einen stabilen, dekorativen Code je Kachel (unabhängig von Sortierung/Position)
function code(str){let h=0;for(const c of str)h=(h*31+c.charCodeAt(0))>>>0;return String(1000000+h%9000000)+"/"+String(100+h%900);}
// die 8 vorhandenen QR-Grafiken, zyklisch auch für Kacheln ohne eigene Grafik verwendet (bleibt an die Kachel gebunden, nicht an die Position)
const QR=["radio","galbank","combatech","aa","vanguard","chunks","ssnn","encyclopedia"];
const QR_NUM={radio:"01",galbank:"02",combatech:"03",aa:"04",vanguard:"05",chunks:"06",ssnn:"07",encyclopedia:"08"};
// Slug -> tatsächlicher Kachel-Dateiname (mit Kategorie-Präfix: arm_/grp_/misc_/ship_/trvl_)
const TILE_FILE={aa:"arm_aa",arboron:"arm_arboron",combatech:"arm_combatech",kore:"arm_kore",laredo:"arm_laredo",ecliptic:"grp_ecliptic",freestar:"grp_freestar",ryujin:"grp_ryujin",sysdef:"grp_sysdef",uc:"grp_uc",vanguard:"grp_vanguard",galbank:"misc_galbank",deimos:"ship_deimos",hopetech:"ship_hopetech",nova:"ship_nova",stroudeklund:"ship_stroud",taiyo:"ship_taiyo",s3:"trvl_ssss",trident:"trvl_trident"};
let hist=[""],pos=0,tab="net",az=false,pinned=new Set(),favOnly=false;
