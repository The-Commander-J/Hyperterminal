// Glitch-Retune: RGB-Kanal-Split (per SVG feColorMatrix in reines R/G/B zerlegt,
// additiv per mix-blend-mode:screen wieder zusammengesetzt) + kurzes Zittern/Versatz
// je Kanal - wirkt wie ein kurzes Störsignal beim Einrasten auf eine neue Frequenz.
// Läuft komplett SEQUENZIELL vor radioBgWipe (erst Störung, dann sauberer Wipe).
// runJitterSteps() ist der gemeinsame Kern (reine Timeout-Kette, KEIN CSS-Transition-
// Event nötig - dadurch von Haus aus robust gegen das alte "transitionend feuert nicht"-
// Problem) und wird sowohl vom Hintergrund-Glitch als auch vom Content-Glitch (viewFade)
// genutzt. els ist eine Liste von Elementen (keine Live-NodeList), steps/stepMs steuern
// Anzahl und Tempo der Zitter-Schritte, sig bricht sauber ab, done läuft am Ende einmal.
function runJitterSteps(els, steps, stepMs, sig, done){
 let i=0;
 function step(){
  if(sig.aborted) return;
  els.forEach(c=>{
   const dx=(Math.random()*14-7).toFixed(1);
   const dy=(Math.random()*4-2).toFixed(1);
   c.style.transform=`translate(${dx}px,${dy}px)`;
  });
  i++;
  if(i<steps){
   const t=setTimeout(step, stepMs);
   sig.addEventListener("abort",()=>clearTimeout(t));
  } else {
   els.forEach(c=>{ c.style.transform=""; });
   const t2=setTimeout(()=>{ if(!sig.aborted&&done) done(); }, 30);
   sig.addEventListener("abort",()=>clearTimeout(t2));
  }
 }
 step();
}
let glitchAC=null;
function finishGlitch(){
 if(glitchAC) glitchAC.abort();
 glitchAC=null;
 const gl=$("#glitch");
 gl.style.opacity="0";
 gl.querySelectorAll(".gch").forEach(c=>{ c.style.transform=""; });
}
function glitchBurst(opening, after){
 finishGlitch();
 const ac=new AbortController(), sig=ac.signal;
 glitchAC=ac;
 const gl=$("#glitch");
 const img = opening ? "url(img/bg_sfradio.png)" : "url(img/bg_starware.png)";
 gl.querySelectorAll(".gch").forEach(c=>{ c.style.backgroundImage=img; });
 gl.style.opacity="1";
 runJitterSteps([...gl.querySelectorAll(".gch")], 5, 26, sig, ()=>{
  gl.style.opacity="0";
  glitchAC=null;
  if(after) after();
 });
}

// Scan-Wipe für den Hintergrundwechsel (normaler Frame-Hintergrund <-> Radio-Hintergrund):
// eine Kante baut das Bild von oben nach unten auf (Öffnen) bzw. löst es von oben nach unten
// wieder auf (Schließen). Dafür vor jedem Start ohne Transition auf einen "visuell gleichen"
// Ausgangszustand zurückgesetzt (voll sichtbar/unsichtbar sieht über beide inset-Varianten
// identisch aus), damit kein Sprung entsteht, aber die Richtung trotzdem garantiert stimmt.
// Leuchtende Scanlinie, die synchron zur Wipe-Kante von oben nach unten läuft (in BEIDEN
// Richtungen - Öffnen wie Schließen - wandert die Kante top-down, siehe Kommentar oben).
// Eigene Timeout-Kette statt transitionend (gleiches Prinzip wie überall sonst in diesem
// File), damit ein ausbleibendes Event die Linie nie dauerhaft hängen lässt. scanHideT wird
// bei jedem neuen Aufruf zuerst gecancelt, damit ein alter, noch ausstehender Fade-Out nicht
// verzögert über die gerade NEU gestartete Linie drüberfährt.
let scanHideT=null;
function radioBgWipe(opening){
 // #radiobg (Radio-Hintergrund) und #framebg (normaler Hintergrund) bekommen exakt
 // komplementäre clip-path-Werte, damit sie sich zu jedem Zeitpunkt der Animation lückenlos
 // ergänzen, statt sich zu überlappen (keine Transparenz-/Doppelbelichtungs-Artefakte mehr).
 const bg=$("#radiobg"), base=$("#framebg"), scan=$("#scan");
 bg.style.transition="none";
 base.style.transition="none";
 bg.style.clipPath = opening ? "inset(0 0 100% 0)" : "inset(0 0 0% 0)";
 base.style.clipPath = opening ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)";
 clearTimeout(scanHideT);
 scan.style.transition="none";
 scan.style.opacity="1";
 scan.style.top="0%";
 void bg.offsetWidth; void base.offsetWidth; void scan.offsetWidth;
 requestAnimationFrame(()=>{
  requestAnimationFrame(()=>{
   bg.style.transition="clip-path .6s ease";
   base.style.transition="clip-path .6s ease";
   bg.style.clipPath = opening ? "inset(0 0 0% 0)" : "inset(100% 0 0 0)";
   base.style.clipPath = opening ? "inset(100% 0 0 0)" : "inset(0 0 0% 0)";
   scan.style.transition="top .6s ease";
   scan.style.top="100%";
  });
 });
 // Nachleuchten: kurz nachdem die Linie unten angekommen ist, sanft ausblenden statt
 // abrupt zu verschwinden.
 scanHideT=setTimeout(()=>{
  scan.style.transition="opacity .3s ease";
  scan.style.opacity="0";
 }, 620);
}

// Swipe-Übergang beim Tab-Wechsel (NET<->APPS), mit Fade zum Rand hin
function stripIds(el){ el.removeAttribute("id"); }

// Falls ein Tab-Wechsel mitten in der vorherigen Swipe-Animation ausgelöst wird (schnelles
// Doppelklicken), wird die laufende Animation sofort sauber beendet statt zu überlappen.
// Wichtig: ein per JS unterbrochener Übergang feuert "transitioncancel", NICHT
// "transitionend" - alle Listener der alten Animation müssen daher über einen
// AbortController entfernt werden, sonst bleiben sie "verwaist" hängen und feuern
// später mit veraltetem (falschem) Text/Status, wenn die NÄCHSTE Animation zufällig
// denselben Übergang abschließt.
let swipeState=null;
function finishSwipe(){
 if(!swipeState) return;
 const {ghost,v,tb,sort,filt,ac}=swipeState;
 ac.abort();
 ghost.remove();
 v.style.transition=""; v.style.transform=""; v.style.opacity="";
 // Crumb/Sort/Filter: keine Position im Spiel, nur Opacity - einfach zurücksetzen.
 // Inhalt/Sichtbarkeit werden gleich von render() im neuen tabSwipe-Aufruf korrekt neu gesetzt.
 tb.style.transition=""; tb.style.opacity="";
 sort.style.transition=""; sort.style.opacity="";
 filt.style.transition=""; filt.style.opacity="";
 swipeState=null;
}

// Content-Übergang beim Öffnen/Schließen der Radio-App (kein Slide): statt einem reinen
// Opacity-Crossfade jetzt derselbe RGB-Kanal-Split-Glitch wie beim Hintergrund - der alte
// Inhalt "zerreißt" kurz in drei zitternde Farbkanäle, dann (sauberer Schnitt) glitcht der
// neue Inhalt kurz ein und steht still. Nutzt runJitterSteps() (reine Timeout-Kette, kein
// transitionend nötig - das alte "Inhalt bleibt leer"-Problem kann hier also gar nicht mehr
// auftreten). finishSwipe()/finishViewFade() rufen sich gegenseitig auf, damit nie zwei
// Übergänge gleichzeitig am #view-Element hängen (z.B. Tab-Wechsel mitten im App-Öffnen).
let viewFadeState=null;
function finishViewFade(){
 if(!viewFadeState) return;
 const {clones,ac}=viewFadeState;
 ac.abort();
 clones.forEach(c=>c.remove());
 const v=$("#view");
 v.style.transition=""; v.style.opacity="";
 viewFadeState=null;
}
function makeChannelClones(sourceEl, cs, container){
 return ["R","G","B"].map(ch=>{
  const c=sourceEl.cloneNode(true);
  stripIds(c);
  c.style.position="absolute";
  c.style.inset=cs.inset;
  c.style.padding=cs.padding;
  c.style.margin="0";
  c.style.overflowY=cs.overflowY;
  c.style.zIndex="6";
  c.style.pointerEvents="none";
  c.style.mixBlendMode="screen";
  c.style.filter="url(#gl"+ch+")";
  c.style.opacity="1"; c.style.transition="none"; // Quelle (z.B. #view mit opacity:0) wird per cloneNode() mitkopiert - hier hart zurücksetzen
  container.appendChild(c);
  return c;
 });
}
function viewFade(renderFn){
 finishSwipe();
 finishViewFade();
 const ac=new AbortController(), sig=ac.signal;
 const v=$("#view"), container=v.parentElement;
 const csOld=getComputedStyle(v);
 const oldClone=v.cloneNode(true);
 stripIds(oldClone);
 const oldChannels=makeChannelClones(oldClone, csOld, container);
 viewFadeState={clones:oldChannels, ac};

 renderFn();
 v.style.transition="none";
 v.style.opacity="0";

 runJitterSteps(oldChannels, 4, 24, sig, ()=>{
  if(sig.aborted) return;
  oldChannels.forEach(c=>c.remove());
  const csNew=getComputedStyle(v);
  const newChannels=makeChannelClones(v, csNew, container);
  viewFadeState={clones:newChannels, ac};
  runJitterSteps(newChannels, 3, 22, sig, ()=>{
   if(sig.aborted) return;
   newChannels.forEach(c=>c.remove());
   v.style.transition=""; v.style.opacity="1";
   viewFadeState=null;
  });
 });
}
// Einfacher Einzelstufen-Fade (nur erscheinen ODER verschwinden, kein Inhaltswechsel) -
// für #sort/#filter, die beim Tab-Wechsel nur ein-/ausgeblendet werden.
function setupSimpleFade(el, wasVisible, isVisible){
 if(wasVisible && !isVisible){
  el.style.display=""; // bleibt für den Fade-Out vorerst sichtbar
  el.style.transition="none";
  el.style.opacity="1";
  return "out";
 } else if(!wasVisible && isVisible){
  el.style.transition="none";
  el.style.opacity="0";
  return "in";
 }
 return null;
}
function wireSimpleFade(el, mode, sig){
 if(mode==="out"){
  el.addEventListener("transitionend",function fadeOutDone(e){
   if(e.propertyName!=="opacity") return;
   el.style.display="none";
   el.style.transition=""; el.style.opacity="";
  },{once:true,signal:sig});
 } else if(mode==="in"){
  el.addEventListener("transitionend",function fadeInDone(e){
   if(e.propertyName!=="opacity") return;
   el.style.transition=""; el.style.opacity="";
  },{once:true,signal:sig});
 }
}
function tabSwipe(newTab){
 finishSwipe();
 finishViewFade();
 // Falls die Radio-App offen war und wir per Tab-Klick (statt über den Zurück-Pfeil) in den
 // NET-Bereich wechseln, muss der Hintergrund trotzdem zurückwechseln - sonst bleibt der
 // Radio-Hintergrund hängen, obwohl gar keine Radio-Oberfläche mehr zu sehen ist. hist[pos]
 // wird dabei auf die APPS-Übersicht zurückgesetzt, damit ein späterer Rückwechsel zu APPS
 // nicht automatisch wieder die Radio-App öffnet.
 if(tab==="apps" && hist[pos]==="radio.app" && newTab!=="apps"){
  hist[pos]="";
  glitchBurst(false, ()=>radioBgWipe(false));
 }
 const ac=new AbortController(), sig=ac.signal;
 const dir = newTab==="apps" ? 1 : -1; // 1: neu von rechts, 2: neu von links
 const v=$("#view"), cs=getComputedStyle(v);
 const ghost=v.cloneNode(true);
 stripIds(ghost);
 ghost.style.position="absolute";
 ghost.style.inset=cs.inset;
 ghost.style.padding=cs.padding;
 ghost.style.margin="0";
 ghost.style.overflowY=cs.overflowY;
 ghost.style.zIndex="6";
 v.parentElement.appendChild(ghost);

 // Crumb: nacheinander aus- und wieder einfaden (kein Ghost/Clone, keine Positions- oder
 // Transform-Änderung - nur Opacity am echten Element, Inhalt wird erst nach dem
 // Ausfaden umgeschaltet, damit sich altes/neues nie überschneiden)
 const tb=$("#crumb"), sort=$("#sort"), filt=$("#filter");
 const oldText=tb.textContent, oldClass=tb.className;
 const wasVisible=getComputedStyle(tb).display!=="none";
 const wasSort=getComputedStyle(sort).display!=="none";
 const wasFilt=getComputedStyle(filt).display!=="none";

 tab=newTab; setTab(); render();

 const newText=tb.textContent, newClass=tb.className;
 const isVisible=getComputedStyle(tb).display!=="none";
 const crumbChanged = (oldText!==newText || oldClass!==newClass);
 const isSort=getComputedStyle(sort).display!=="none";
 const isFilt=getComputedStyle(filt).display!=="none";

 v.style.transition="none";
 v.style.transform=`translateX(${dir*100}%)`;
 v.style.opacity="0";
 ghost.style.transition="none";
 ghost.style.transform="translateX(0)";
 ghost.style.opacity="1";

 let crumbMode=null; // "sequential" (aus, dann ein) oder "in" (nur einfaden)
 if(wasVisible && isVisible && crumbChanged){
  // zurück auf alten Inhalt, damit erst der alte Stand ausfadet
  tb.textContent=oldText; tb.className=oldClass;
  tb.style.transition="none";
  tb.style.opacity="1";
  crumbMode="sequential";
 } else if(!wasVisible && isVisible){
  tb.style.transition="none";
  tb.style.opacity="0";
  crumbMode="in";
 }

 const sortMode=setupSimpleFade(sort, wasSort, isSort);
 const filtMode=setupSimpleFade(filt, wasFilt, isFilt);

 void v.offsetWidth;
 requestAnimationFrame(()=>{
  requestAnimationFrame(()=>{
   v.style.transition="transform .3s ease, opacity .3s ease";
   ghost.style.transition="transform .3s ease, opacity .3s ease";
   v.style.transform="translateX(0)";
   v.style.opacity="1";
   ghost.style.transform=`translateX(${-dir*100}%)`;
   ghost.style.opacity="0";
   if(crumbMode==="sequential"){
    tb.style.transition="opacity .15s ease";
    tb.style.opacity="0";
   } else if(crumbMode==="in"){
    tb.style.transition="opacity .15s ease";
    tb.style.opacity="1";
   }
   if(sortMode){
    sort.style.transition="opacity .15s ease";
    sort.style.opacity=sortMode==="out"?"0":"1";
   }
   if(filtMode){
    filt.style.transition="opacity .15s ease";
    filt.style.opacity=filtMode==="out"?"0":"1";
   }
  });
 });
 swipeState={ghost, v, tb, sort, filt, ac};
 ghost.addEventListener("transitionend",()=>{ ghost.remove(); },{once:true,signal:sig});
 v.addEventListener("transitionend",function cleanup(){
  v.style.transition=""; v.style.transform=""; v.style.opacity=""; v.removeEventListener("transitionend",cleanup);
 },{signal:sig});
 if(crumbMode==="sequential"){
  tb.addEventListener("transitionend",function fadeOutDone(e){
   if(e.propertyName!=="opacity") return;
   tb.textContent=newText; tb.className=newClass;
   void tb.offsetWidth;
   tb.style.transition="opacity .15s ease";
   tb.style.opacity="1";
   tb.addEventListener("transitionend",function fadeInDone(e2){
    if(e2.propertyName!=="opacity") return;
    tb.style.transition=""; tb.style.opacity="";
   },{once:true,signal:sig});
  },{once:true,signal:sig});
 } else if(crumbMode==="in"){
  tb.addEventListener("transitionend",function fadeInOnly(e){
   if(e.propertyName!=="opacity") return;
   tb.style.transition=""; tb.style.opacity="";
  },{once:true,signal:sig});
 }
 wireSimpleFade(sort, sortMode, sig);
 wireSimpleFade(filt, filtMode, sig);
}
