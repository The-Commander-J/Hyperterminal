// Seiten: [Name, Adresse, Bilddatei]
const SITES=[
 // Sonstiges (title_net_misc_<name>)
 ["GalBank","galbank.net","galbank"],
 // Fraktionen (title_net_grp_<name>)
 ["Ecliptic","ecliptic.net","ecliptic"],
 ["Freestar Collective","freestar.net","freestar"],
 ["Ryujin Industries","ryujin.net","ryujin"],
 ["SysDef","sysdef.net","sysdef"],
 ["United Colonies","uc.net","uc"],
 ["Vanguard","vanguard.net","vanguard"],
 // Waffenhändler (title_net_arm_<name>)
 ["Allied Armaments","alliedarmaments.net","aa"],
 ["Arboron","arboron.net","arboron"],
 ["Combatech","combatech.net","combatech"],
 ["Kore Kinetics","korekinetics.net","kore"],
 ["Laredo","laredo.net","laredo"],
 // Schiffswerften (title_net_ship_<name>)
 ["Deimos","deimos.net","deimos"],
 ["HopeTech","hopetech.net","hopetech"],
 ["Nova Galactic","novagalactic.net","nova"],
 ["Stroud-Eklund","stroudeklund.net","stroudeklund"],
 ["Taiyo Astroneering","taiyo.net","taiyo"],
 // Reise/Luxus (title_net_trvl_<name>)
 ["Settled Systems Shuttle Service","s3.net","s3"],
 ["Trident Luxury Lines","trident.net","trident"]
];
// Apps: [Name, Adresse, Bilddatei] – Grafiken (title_app_<name>) folgen später
const APPS=[
 ["Starfield Radio","radio.app","misc_radio"],
 ["Starcade OS","starcade.app","misc_starcade"]
];
// Externe Apps: öffnen kein Seitenfenster im Terminal, sondern starten die eigene Oberfläche eines anderen Mods
// (über das Plugin) und schließen danach das Terminal.
const EXTERNAL_APPS={ "starcade.app":{ request:"hyperterminal.starcade.open", name:"Starcade OS", hint:"Starcade OS konnte nicht geöffnet werden. Ist der Mod installiert und aktiv? Alternativ: Taste F9 (oder die im OSF-UI-Menü eingestellte Taste)." } };
