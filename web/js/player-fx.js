// ===== Lautsprecher-Effekt (nur Local Files): Tiefen weg, Höhen weg, leichtes Rauschen, Signal schwankt =====
const FX_KEY="hyperterminal.fx.v1";
// Die drei Regler des Equalizers (dB). Hier lässt sich der Klang am einfachsten nachjustieren.
const FX_MACRO={ bass:-12, voice:12, treble:-12 };
// Equalizer-Bänder: Frequenz in Hz, Verstärkung in dB, Güte (Regler-Bänder sind nach der Kurve geschätzt)
const FX_BANDS=[
 {type:"peaking",   f:27,    g:-9.3,  q:.707},
 {type:"peaking",   f:463.9, g:-12,   q:.707},
 {type:"peaking",   f:1600,  g:7.8,   q:.5},
 {type:"peaking",   f:3510,  g:-4.5,  q:.5},
 {type:"peaking",   f:18540, g:-11.9, q:.5},
 {type:"lowshelf",  f:130,   g:FX_MACRO.bass,   q:.7},   // Regler "Bass"
 {type:"peaking",   f:1800,  g:FX_MACRO.voice,  q:1},    // Regler "Stimme"
 {type:"highshelf", f:8000,  g:FX_MACRO.treble, q:.7}    // Regler "Höhe"
];
// An/Aus: ein einziger Modus. trim = Gesamtlautstärke des Effekts, noise = leises Rauschen
const FX_LEVELS=[
 null,
 {name:"FX", k:1, lp:20000, noise:.006, drive:0, wet:1, trim:.55}
];
const FX_FADE=1.0;   // Sekunden für den weichen Übergang beim Ein-/Ausschalten
let fxLevel=0, fxGraph=null, fxTimer=null, fxQ=1;
try{ const v=parseInt(localStorage.getItem(FX_KEY),10); if(v>=0&&v<FX_LEVELS.length) fxLevel=v; }catch(e){}
function fxBuild(){
 if(fxGraph) return fxGraph;
 const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return null;
 try{
  const ctx=new AC();
  const src=ctx.createMediaElementSource(localAudio);
  const master=ctx.createGain(); master.gain.value=masterVolume;
  // Begrenzer am Ausgang: fängt Spitzen ab, damit nichts übersteuert
  const lim=ctx.createDynamicsCompressor();
  lim.threshold.value=-14; lim.knee.value=6; lim.ratio.value=14; lim.attack.value=.003; lim.release.value=.2;
  master.connect(lim); lim.connect(ctx.destination);
  const dry=ctx.createGain(); src.connect(dry); dry.connect(master);
  let node=src;
  const bands=FX_BANDS.map(B=>{
   const f=ctx.createBiquadFilter(); f.type=B.type; f.frequency.value=B.f; f.Q.value=B.q; f.gain.value=B.g;
   node.connect(f); node=f; return f;
  });
  const lp=ctx.createBiquadFilter(); lp.type="lowpass"; lp.Q.value=.7; lp.frequency.value=14000;
  node.connect(lp);
  const shaper=ctx.createWaveShaper();
  const wet=ctx.createGain(); wet.gain.value=0;
  lp.connect(shaper); shaper.connect(wet); wet.connect(master);
  // Rauschen: weißes Rauschen in Schleife, bandbegrenzt
  const len=ctx.sampleRate*2, buf=ctx.createBuffer(1,len,ctx.sampleRate), d=buf.getChannelData(0);
  for(let i=0;i<len;i++) d[i]=Math.random()*2-1;
  const noise=ctx.createBufferSource(); noise.buffer=buf; noise.loop=true;
  const nbp=ctx.createBiquadFilter(); nbp.type="bandpass"; nbp.frequency.value=2200; nbp.Q.value=.5;
  const ng=ctx.createGain(); ng.gain.value=0;
  noise.connect(nbp); nbp.connect(ng); ng.connect(master); noise.start();
  fxGraph={ctx,master,dry,bands,lp,shaper,wet,ng};
  localAudio.volume=1;
  return fxGraph;
 }catch(e){ fxGraph=null; return null; }
}
function fxCurve(drive){
 const n=1024, c=new Float32Array(n), k=drive*40;
 for(let i=0;i<n;i++){ const x=i*2/n-1; c[i]=k?((1+k)*x)/(1+k*Math.abs(x)):x; }
 return c;
}
function fxPlaying(){ return !localAudio.paused&&!localAudio.ended&&localAudio.readyState>=2; }
// Rauschen nur, solange der Effekt an ist UND Musik läuft
function fxNoiseSync(){
 if(!fxGraph) return;
 const L=FX_LEVELS[fxLevel], g=fxGraph, t=g.ctx.currentTime;
 const target=(L&&fxPlaying())?L.noise*(1.9-fxQ*.9):0;
 g.ng.gain.cancelScheduledValues(t);
 g.ng.gain.setValueAtTime(g.ng.gain.value,t);
 g.ng.gain.setTargetAtTime(target,t,target?FX_FADE/3:.12);
 if(!target) g.ng.gain.linearRampToValueAtTime(0,t+.8);
}
function fxApply(){
 const L=FX_LEVELS[fxLevel];
 if(!L&&!fxGraph) return;
 const g=fxBuild(); if(!g) return;
 const t=g.ctx.currentTime, tc=FX_FADE/3;
 if(g.ctx.state==="suspended") g.ctx.resume().catch(()=>{});
 if(!L){
  // weich zurück zum unbearbeiteten Signal
  g.dry.gain.setTargetAtTime(1,t,tc); g.wet.gain.cancelScheduledValues(t); g.wet.gain.setTargetAtTime(0,t,tc);
  fxNoiseSync();
  if(fxTimer){ clearInterval(fxTimer); fxTimer=null; }
  return;
 }
 g.shaper.curve=L.drive?fxCurve(L.drive):null;
 g.dry.gain.setTargetAtTime((1-L.wet)*L.trim,t,tc);
 g.wet.gain.setTargetAtTime(L.wet*L.trim,t,tc);
 fxNoiseSync();
 if(!fxTimer) fxTimer=setInterval(fxDrift,700);
}
// Signalstärke driftet langsam und fällt gelegentlich kurz ein: Tiefpass und Rauschen folgen ihr
function fxDrift(){
 const L=FX_LEVELS[fxLevel]; if(!L||!fxGraph) return;
 fxQ+= (Math.random()-.5)*.3;
 if(Math.random()<.04) fxQ=.3+Math.random()*.2;
 fxQ=Math.min(1,Math.max(.35,fxQ+(1-fxQ)*.08));
 const g=fxGraph, t=g.ctx.currentTime;
 g.lp.frequency.setTargetAtTime(L.lp*(.75+.25*fxQ),t,.35);
 g.wet.gain.setTargetAtTime(L.wet*L.trim*(1-.12*(1-fxQ)),t,.35);
 if(fxPlaying()) g.ng.gain.setTargetAtTime(L.noise*(1.9-fxQ*.9),t,.35);
}
["pause","ended","emptied","playing"].forEach(ev=>localAudio.addEventListener(ev,()=>{ if(fxGraph) fxNoiseSync(); }));
function fxCycle(){
 fxLevel=(fxLevel+1)%FX_LEVELS.length;
 try{ localStorage.setItem(FX_KEY,String(fxLevel)); }catch(e){}
 sfxX(fxLevel?"fxOn":"fxOff");
 fxApply();
 const b=document.getElementById("localFx");
 if(b){ b.textContent=fxLevel?FX_LEVELS[fxLevel].name:"FX"; b.classList.toggle("active",!!fxLevel); }
}
