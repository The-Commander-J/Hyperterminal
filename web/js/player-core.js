// Radio-Senderliste
const STATIONS=[
 {name:"Sol Train",freq:"33.3",desc:"Music from the 3rd Rock",key:"sfr_soltrain",cover:"app_radio_tile_sol.png"},
 {name:"Solar Flares",freq:"76.5",desc:"Volii Alpha Electronic",key:"sfr_ra",cover:"app_radio_tile_solar.png"},
 {name:"The Dust",freq:"61.9",desc:"with Sloane Kaelin",key:"sfr_sf_clean",cover:"app_radio_tile_dust.png"},
 {name:"Radio Active",freq:"45.1",desc:"Nuclear Nostalgia",key:"sfr_sf_dirty",cover:"app_radio_tile_radactive.png"},
 {name:"Nocturna",freq:"102.7",desc:"Music of the Ancients",key:"sfr_nocturna",cover:"app_radio_tile_nocturna.png"},
 {name:"The Black Box",freq:"88.3",desc:"with Willy Kino",key:"sfr_ra",eps:["EP 01","EP 02"],cover:"app_radio_tile_blackbox.png"}
];
let radioIdx=0,radioEp=0,radioPlaying=false,radioTab="radio";
const radioAudio=new Audio();
function fmtTime(s){ if(!isFinite(s))return"0:00"; return Math.floor(s/60)+":"+pad(Math.floor(s%60)); }

// Local-Dateien (hochgeladene Audiodateien, Alben/Collections)
let localFiles=[], localAlbums=[], localView="all", localIdx=null, localPlaying=false, localShuffle=false, localIdSeq=1, localAlbumSeq=1, localAddMenuFor=null, localJustDragged=false, localAllOrder=[], localSelMode=false, localSel=new Set();
// welche Quelle zuletzt aktiv gestartet wurde (bleibt beim Pausieren/Stoppen erhalten, wechselt erst wenn die andere Quelle startet)
let activeSource=null;
const localAudio=new Audio();
