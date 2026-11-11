// ===== UI-Sounds: Dateien in audio/ (wav, mp3 oder ogg) =====
const SFX_VOL=.6;
const SFX_FILES={ terminalOpen:"audio/terminal_open", terminalClose:"audio/terminal_close", click:"audio/click", pageOpen:"audio/page_open", appOpen:"audio/app_open",
 tabSwitch:"audio/tab_switch", remove:"audio/remove", fxOn:"audio/fx_on", fxOff:"audio/fx_off" };
const SFX_EXT=["wav","mp3","ogg"];
const sfxUrl={};
function sfxPreload(name){
 const base=SFX_FILES[name]; let i=0;
 const next=()=>{
  if(i>=SFX_EXT.length){ sfxUrl[name]=false; return; }
  const url=base+"."+SFX_EXT[i++], a=new Audio();
  a.addEventListener("canplaythrough",()=>{ sfxUrl[name]=url; },{once:true});
  a.addEventListener("error",next,{once:true});
  a.preload="auto"; a.src=url;
 };
 next();
}
function sfx(name){
 try{
  const url=sfxUrl[name]; if(!url) return;
  const a=new Audio(url); a.volume=SFX_VOL; a.play().catch(()=>{});
 }catch(e){}
}
Object.keys(SFX_FILES).forEach(sfxPreload);
let sfxOpenAt=0;
// spielt einen besonderen Klang und unterdrückt dabei den allgemeinen Klick-Klang dieser Aktion
function sfxX(name){ sfxOpenAt=Date.now(); sfx(name); }
document.addEventListener("click",e=>{
 if(Date.now()-sfxOpenAt<120) return;
 const el=e.target.closest&&e.target.closest("button,.tab,.t,.r2-card,.r2-song,.r2-folder,.aschip");
 if(!el) return;
 // Tab-Wechsel und das Öffnen einer Kachel (Seite/App) haben eigene Klänge
 if(el.classList.contains("tab")) return;
 if(el.classList.contains("t")&&!e.target.closest(".pin")) return;
 sfx("click");
});
