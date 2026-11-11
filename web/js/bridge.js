// Frage das SFSE-Plugin (Hyperterminal Hotkey) nach den Dateien im music/-Ordner. Ohne Plugin/Spiel: null.
function nativeMusicList(name){
 return new Promise(resolve=>{
  const b=window.osfui;
  if(!b||typeof b.postMessage!=="function"){ resolve(null); return; }
  const id="mus"+Date.now()+Math.random().toString(36).slice(2,6);
  const timer=setTimeout(()=>{ nativeWaiters.delete(id); resolve(null); },6000);
  nativeWaiters.set(id,r=>{ clearTimeout(timer); resolve(r); });
  try{
   ensureBridgeHook();
   b.postMessage(JSON.stringify({kind:"request",name:name||"hyperterminal.music.list",id,payload:{}}));
  }catch(e){ clearTimeout(timer); nativeWaiters.delete(id); resolve(null); }
 });
}
const nativeWaiters=new Map(); let nativeHooked=false, nativePending=0, nativePolling=false, nativeFolder="";
// ===== Brücke zum Plugin: eine zentrale Weiche für Antworten und Ereignisse (Terminal geöffnet/geschlossen) =====
function ensureBridgeHook(){
 const b=window.osfui;
 if(!b||typeof b.postMessage!=="function"||nativeHooked) return;
 nativeHooked=true;
 const prev=typeof b.onMessage==="function"?b.onMessage:null;
 b.onMessage=json=>{
  let m=null; try{ m=JSON.parse(json); }catch(e){}
  if(m&&m.type==="hyperterminal.shown"){ uiOpenFx(); return; }
  if(m&&m.type==="hyperterminal.hidden"){ uiHiddenFx(); return; }
  const rid=m&&(m.requestId||m.id);
  const w=rid&&nativeWaiters.get(rid);
  if(w){ nativeWaiters.delete(rid); w(m.type==="ui.result"||m.kind==="reply"?m.payload:null); return; }
  if(prev) prev(json);
 };
}
