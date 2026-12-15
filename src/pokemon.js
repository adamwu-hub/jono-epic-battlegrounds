import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { getPlayerProfile, createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";

const WORLD_HALF = 2200; // 4400 x 4400 Greater Sydney, NSW 3D Open World
const MAX_POKEMON_STORAGE = 300;
const MAX_ITEM_BAG = 350;

const SYDNEY_SUBURBS = [
  { name: "Sydney CBD / Circular Quay", x: 520, z: -40 },
  { name: "Bondi Beach", x: 1520, z: 220 },
  { name: "Parramatta", x: -720, z: -180 },
  { name: "Chatswood", x: 480, z: -820 },
  { name: "Manly", x: 1350, z: -760 },
  { name: "Newtown", x: 380, z: 260 },
  { name: "Sydney Olympic Park", x: -180, z: -160 },
  { name: "Penrith", x: -1850, z: -320 },
  { name: "Cronulla", x: 620, z: 1520 },
  { name: "Hornsby", x: 260, z: -1580 },
  { name: "Liverpool", x: -1050, z: 740 },
  { name: "Hurstville", x: 180, z: 820 },
  { name: "Randwick", x: 1260, z: 340 },
  { name: "Macquarie Park", x: 80, z: -920 },
  { name: "Blacktown", x: -1320, z: -460 },
  { name: "Bankstown", x: -460, z: 560 },
  { name: "Campbelltown", x: -1250, z: 1540 },
  { name: "Strathfield", x: -120, z: 120 },
  { name: "Sutherland", x: 180, z: 1460 },
];

function resolveSydneyAddress(raw) {
  const txt = (raw || "").trim();
  const lower = txt.toLowerCase();
  let matched = SYDNEY_SUBURBS.find((s) => lower.includes(s.name.split(" /")[0].toLowerCase()));
  if (!matched && (lower.includes("circular quay") || lower.includes("opera house") || lower.includes("george st") || lower.includes("pitt st"))) {
    matched = SYDNEY_SUBURBS[0];
  }
  const base = matched || SYDNEY_SUBURBS[0];
  let hash = 0;
  for (let i = 0; i < lower.length; i++) hash = (hash * 31 + lower.charCodeAt(i)) | 0;
  const offX = txt && (!matched || txt.length > matched.name.length + 2) ? ((hash % 180) - 90) : 0;
  const offZ = txt && (!matched || txt.length > matched.name.length + 2) ? (((hash >> 4) % 180) - 90) : 0;
  return {
    label: txt || base.name,
    x: Math.max(-WORLD_HALF + 80, Math.min(WORLD_HALF - 80, base.x + offX)),
    z: Math.max(-WORLD_HALF + 80, Math.min(WORLD_HALF - 80, base.z + offZ)),
  };
}

const TYPE_COLORS = {
  Electric: { css: "#f2cc60", hex: 0xf2cc60 },
  Fire: { css: "#ff7b72", hex: 0xff7b72 },
  Water: { css: "#58a6ff", hex: 0x58a6ff },
  Grass: { css: "#56d364", hex: 0x56d364 },
  Ghost: { css: "#a371f7", hex: 0xa371f7 },
  Dragon: { css: "#79c0ff", hex: 0x79c0ff },
  Fighting: { css: "#ffa657", hex: 0xffa657 },
  Ground: { css: "#d29922", hex: 0xd29922 },
  Psychic: { css: "#ff7eb6", hex: 0xff7eb6 },
  Dark: { css: "#8b949e", hex: 0x8b949e },
  Rock: { css: "#c9a86a", hex: 0xc9a86a },
  Fairy: { css: "#f7a8e8", hex: 0xf7a8e8 },
  Steel: { css: "#9da5b4", hex: 0x9da5b4 },
  Flying: { css: "#a5d6ff", hex: 0xa5d6ff },
  Ice: { css: "#76e3ea", hex: 0x76e3ea },
  Normal: { css: "#e6edf3", hex: 0xe6edf3 },
};

const TYPE_CHART = {
  Electric: { Water: 2, Flying: 2, Grass: 0.5, Electric: 0.5, Dragon: 0.5, Ground: 0 },
  Fire: { Grass: 2, Ice: 2, Steel: 2, Water: 0.5, Fire: 0.5, Rock: 0.5, Dragon: 0.5 },
  Water: { Fire: 2, Ground: 2, Rock: 2, Water: 0.5, Grass: 0.5, Dragon: 0.5 },
  Grass: { Water: 2, Ground: 2, Rock: 2, Fire: 0.5, Grass: 0.5, Flying: 0.5, Dragon: 0.5, Steel: 0.5 },
  Ghost: { Psychic: 2, Ghost: 2, Dark: 0.5, Normal: 0 },
  Dragon: { Dragon: 2, Steel: 0.5, Fairy: 0 },
  Fighting: { Rock: 2, Dark: 2, Steel: 2, Ice: 2, Normal: 2, Flying: 0.5, Psychic: 0.5, Fairy: 0.5, Ghost: 0 },
  Ground: { Electric: 2, Fire: 2, Rock: 2, Steel: 2, Grass: 0.5, Flying: 0 },
  Psychic: { Fighting: 2, Psychic: 0.5, Steel: 0.5, Dark: 0 },
  Dark: { Psychic: 2, Ghost: 2, Fighting: 0.5, Dark: 0.5, Fairy: 0.5 },
  Rock: { Fire: 2, Ice: 2, Flying: 2, Fighting: 0.5, Ground: 0.5, Steel: 0.5 },
  Fairy: { Fighting: 2, Dragon: 2, Dark: 2, Fire: 0.5, Steel: 0.5 },
  Steel: { Rock: 2, Ice: 2, Fairy: 2, Fire: 0.5, Water: 0.5, Electric: 0.5, Steel: 0.5 },
  Flying: { Grass: 2, Fighting: 2, Electric: 0.5, Rock: 0.5, Steel: 0.5 },
  Ice: { Dragon: 2, Grass: 2, Ground: 2, Flying: 2, Fire: 0.5, Water: 0.5, Ice: 0.5, Steel: 0.5 },
  Normal: { Rock: 0.5, Steel: 0.5, Ghost: 0 },
};

function getEff(moveType, targetTypes) {
  const chart = TYPE_CHART[moveType] || {};
  let mult = 1;
  for (const t of targetTypes) {
    if (chart[t] !== undefined) mult *= chart[t];
  }
  return mult;
}

export const PK_SPECIES = [
  {
    id: "pikachu", name: "Pikachu", icon: "⚡", hex: 0xf2cc60, types: ["Electric"], hp: 145, atk: 24, spd: 34, biome: "meadow",
    moves: [
      { name: "Thunderbolt", type: "Electric", dmg: 24, cd: 0.5, speed: 95, size: 0.7 },
      { name: "Volt Tackle", type: "Electric", dmg: 34, cd: 1.0, speed: 110, size: 1.0 },
      { name: "Quick Attack", type: "Normal", dmg: 16, cd: 0.28, speed: 120, size: 0.55 },
      { name: "Iron Tail", type: "Steel", dmg: 26, cd: 0.75, speed: 85, size: 0.85 },
    ],
  },
  {
    id: "charizard", name: "Charizard", icon: "🔥", hex: 0xff7b72, types: ["Fire", "Flying"], hp: 180, atk: 27, spd: 32, biome: "volcano",
    moves: [
      { name: "Flamethrower", type: "Fire", dmg: 26, cd: 0.5, speed: 90, size: 0.9 },
      { name: "Blast Burn", type: "Fire", dmg: 40, cd: 1.25, speed: 80, size: 1.3 },
      { name: "Air Slash", type: "Flying", dmg: 22, cd: 0.45, speed: 105, size: 0.7 },
      { name: "Dragon Claw", type: "Dragon", dmg: 25, cd: 0.65, speed: 95, size: 0.8 },
    ],
  },
  {
    id: "blastoise", name: "Blastoise", icon: "🐢", hex: 0x58a6ff, types: ["Water"], hp: 200, atk: 24, spd: 28, biome: "lake",
    moves: [
      { name: "Hydro Pump", type: "Water", dmg: 33, cd: 0.85, speed: 95, size: 1.1 },
      { name: "Water Pulse", type: "Water", dmg: 20, cd: 0.4, speed: 90, size: 0.7 },
      { name: "Ice Beam", type: "Ice", dmg: 26, cd: 0.7, speed: 105, size: 0.8 },
      { name: "Flash Cannon", type: "Steel", dmg: 24, cd: 0.65, speed: 100, size: 0.8 },
    ],
  },
  {
    id: "venusaur", name: "Venusaur", icon: "🌿", hex: 0x56d364, types: ["Grass"], hp: 195, atk: 24, spd: 28, biome: "meadow",
    moves: [
      { name: "Solar Beam", type: "Grass", dmg: 36, cd: 1.1, speed: 110, size: 1.2 },
      { name: "Razor Leaf", type: "Grass", dmg: 18, cd: 0.32, speed: 100, size: 0.65 },
      { name: "Earth Power", type: "Ground", dmg: 26, cd: 0.75, speed: 85, size: 0.95 },
      { name: "Energy Ball", type: "Grass", dmg: 25, cd: 0.6, speed: 90, size: 0.85 },
    ],
  },
  {
    id: "gengar", name: "Gengar", icon: "👻", hex: 0xa371f7, types: ["Ghost"], hp: 155, atk: 29, spd: 34, biome: "ruins",
    moves: [
      { name: "Shadow Ball", type: "Ghost", dmg: 28, cd: 0.58, speed: 95, size: 0.95 },
      { name: "Shadow Sneak", type: "Ghost", dmg: 17, cd: 0.28, speed: 120, size: 0.6 },
      { name: "Focus Blast", type: "Fighting", dmg: 34, cd: 1.05, speed: 85, size: 1.1 },
      { name: "Dazzling Gleam", type: "Fairy", dmg: 24, cd: 0.65, speed: 98, size: 0.85 },
    ],
  },
  {
    id: "dragonite", name: "Dragonite", icon: "🐉", hex: 0xffa657, types: ["Dragon", "Flying"], hp: 195, atk: 29, spd: 31, biome: "ruins",
    moves: [
      { name: "Dragon Rush", type: "Dragon", dmg: 34, cd: 0.95, speed: 100, size: 1.1 },
      { name: "Extreme Speed", type: "Normal", dmg: 20, cd: 0.3, speed: 125, size: 0.65 },
      { name: "Earthquake", type: "Ground", dmg: 30, cd: 0.9, speed: 80, size: 1.2 },
      { name: "Thunderbolt", type: "Electric", dmg: 24, cd: 0.6, speed: 95, size: 0.75 },
    ],
  },
  {
    id: "lucario", name: "Lucario", icon: "🥊", hex: 0x79c0ff, types: ["Fighting", "Steel"], hp: 170, atk: 28, spd: 33, biome: "volcano",
    moves: [
      { name: "Aura Sphere", type: "Fighting", dmg: 27, cd: 0.55, speed: 102, size: 0.9 },
      { name: "Meteor Mash", type: "Steel", dmg: 32, cd: 0.9, speed: 92, size: 1.0 },
      { name: "Extreme Speed", type: "Normal", dmg: 19, cd: 0.3, speed: 120, size: 0.65 },
      { name: "Dark Pulse", type: "Dark", dmg: 24, cd: 0.65, speed: 95, size: 0.85 },
    ],
  },
  {
    id: "garchomp", name: "Garchomp", icon: "🦈", hex: 0x58a6ff, types: ["Dragon", "Ground"], hp: 205, atk: 30, spd: 33, biome: "ruins",
    moves: [
      { name: "Earthquake", type: "Ground", dmg: 32, cd: 0.85, speed: 85, size: 1.2 },
      { name: "Dragon Claw", type: "Dragon", dmg: 25, cd: 0.5, speed: 100, size: 0.85 },
      { name: "Stone Edge", type: "Rock", dmg: 30, cd: 0.9, speed: 95, size: 0.95 },
      { name: "Fire Fang", type: "Fire", dmg: 22, cd: 0.48, speed: 98, size: 0.75 },
    ],
  },
  {
    id: "greninja", name: "Greninja", icon: "🥷", hex: 0x1f6feb, types: ["Water", "Dark"], hp: 165, atk: 27, spd: 36, biome: "lake",
    moves: [
      { name: "Water Shuriken", type: "Water", dmg: 19, cd: 0.3, speed: 120, size: 0.65 },
      { name: "Dark Pulse", type: "Dark", dmg: 26, cd: 0.6, speed: 100, size: 0.9 },
      { name: "Ice Beam", type: "Ice", dmg: 27, cd: 0.7, speed: 105, size: 0.85 },
      { name: "Hydro Pump", type: "Water", dmg: 34, cd: 1.0, speed: 95, size: 1.1 },
    ],
  },
  {
    id: "mewtwo", name: "Mewtwo", icon: "🧬", hex: 0xd2a8ff, types: ["Psychic"], hp: 220, atk: 34, spd: 37, biome: "ruins",
    moves: [
      { name: "Psystrike", type: "Psychic", dmg: 36, cd: 0.7, speed: 112, size: 1.1 },
      { name: "Aura Sphere", type: "Fighting", dmg: 28, cd: 0.55, speed: 105, size: 0.9 },
      { name: "Ice Beam", type: "Ice", dmg: 28, cd: 0.65, speed: 108, size: 0.85 },
      { name: "Shadow Ball", type: "Ghost", dmg: 28, cd: 0.6, speed: 100, size: 0.95 },
    ],
  },
];

const POKESTOPS = [
  { id: "stop_opera", x: 640, z: -90, name: "Sydney Opera House", fact: "Opened in 1973, the Sydney Opera House roof is covered with over 1 million self-cleaning Swedish ceramic tiles!" },
  { id: "stop_bridge", x: 520, z: -120, name: "Sydney Harbour Bridge", fact: "Nicknamed 'The Coathanger', the Sydney Harbour Bridge spans 503m across Port Jackson!" },
  { id: "stop_statelib", x: 590, z: 20, name: "State Library of NSW", fact: "Founded in 1826, the State Library of NSW holds over 6 million items including Matthew Flinders' journals!" },
  { id: "stop_hydepark", x: 540, z: 70, name: "Hyde Park Archibald Fountain", fact: "Hyde Park is Australia's oldest public parkland, right in the heart of Sydney CBD!" },
  { id: "stop_qvb", x: 480, z: 30, name: "Queen Victoria Building", fact: "Completed in 1898, the QVB features a famous stained-glass dome and Royal Clock." },
  { id: "stop_darling", x: 410, z: 10, name: "Darling Harbour Pier", fact: "Darling Harbour is home to the Australian National Maritime Museum and SEA LIFE Sydney Aquarium." },
  { id: "stop_botanic", x: 670, z: 10, name: "Royal Botanic Garden", fact: "Established in 1816, the Royal Botanic Garden Sydney wraps around Farm Cove next to the Opera House." },
  { id: "stop_barangaroo", x: 430, z: -80, name: "Barangaroo Reserve", fact: "Barangaroo Reserve features 75,000 native Australian trees and sandstone blocks cut directly from the site." },
  { id: "stop_bondi", x: 1520, z: 220, name: "Bondi Beach Pavilion", fact: "Bondi Beach is patrolled by the world's oldest surf lifesaving club, founded in 1907!" },
  { id: "stop_bondilib", x: 1380, z: 210, name: "Waverley / Bondi Junction Library", fact: "A bustling community library hub serving Sydney's Eastern Suburbs." },
  { id: "stop_coogee", x: 1460, z: 420, name: "Coogee Beach Surf Club", fact: "Connected to Bondi by the scenic 6km Coastal Walk past Tamarama and Bronte!" },
  { id: "stop_centennial", x: 1060, z: 240, name: "Centennial Parklands", fact: "Centennial Park covers 189 hectares of ponds, cycling tracks, and fig-lined avenues." },
  { id: "stop_randwicklib", x: 1220, z: 360, name: "Randwick Lionel Bowen Library", fact: "Randwick's main library and community learning hub near UNSW." },
  { id: "stop_greensq", x: 640, z: 340, name: "Green Square Library", fact: "Green Square Library features a striking sunken garden and underground glass prism!" },
  { id: "stop_newtown", x: 380, z: 260, name: "Newtown King St", fact: "King Street in Newtown is renowned across Sydney for street art, indie shops, and live music." },
  { id: "stop_newtownlib", x: 340, z: 220, name: "Newtown Library", fact: "Located just off King Street, Newtown Library is a cozy Inner West favourite." },
  { id: "stop_marrickville", x: 240, z: 410, name: "Marrickville Pavilion Library", fact: "Built on the historic Marrickville Hospital site with award-winning timber architecture!" },
  { id: "stop_burwoodlib", x: -40, z: 140, name: "Burwood Library & Hub", fact: "Burwood's vibrant community library right near Burwood Park." },
  { id: "stop_strathlib", x: -160, z: 150, name: "Strathfield Library", fact: "A major Inner West study and community spot beside Strathfield Plaza." },
  { id: "stop_olympic", x: -180, z: -160, name: "Sydney Olympic Park", fact: "Built for the 2000 Summer Olympics, Homebush Bay hosts concerts, sports, and mangrove trails." },
  { id: "stop_parra", x: -720, z: -180, name: "Parramatta Square (PHIVE)", fact: "Parramatta is Sydney's second CBD, founded in 1788 along the Parramatta River!" },
  { id: "stop_parralib", x: -760, z: -220, name: "Parramatta City Library", fact: "Housed inside the iconic angular PHIVE building in Parramatta Square!" },
  { id: "stop_blacktownlib", x: -1320, z: -460, name: "Max Webber Library Blacktown", fact: "Blacktown's flagship library and civic plaza serving Western Sydney." },
  { id: "stop_penrith", x: -1850, z: -320, name: "Penrith Nepean River", fact: "Sitting at the foot of the Blue Mountains, Penrith is home to the Nepean River Bridge Walk!" },
  { id: "stop_penrithlib", x: -1790, z: -280, name: "Penrith City Library", fact: "Located next to Joan Sutherland Performing Arts Centre in Penrith." },
  { id: "stop_manly", x: 1350, z: -760, name: "Manly Wharf", fact: "Manly ferries have been crossing Sydney Harbour from Circular Quay since the 1850s!" },
  { id: "stop_manlylib", x: 1310, z: -720, name: "Manly Library", fact: "Right off The Corso between Sydney Harbour and Manly Surf Beach!" },
  { id: "stop_taronga", x: 920, z: -320, name: "Taronga Zoo Lookout", fact: "Overlooking Sydney Harbour, Taronga Zoo cares for over 5,000 animals!" },
  { id: "stop_lunapark", x: 510, z: -240, name: "Luna Park Milsons Point", fact: "Opened in 1935 right under the northern end of the Sydney Harbour Bridge!" },
  { id: "stop_chatswood", x: 480, z: -820, name: "Chatswood Concourse", fact: "Chatswood is the bustling heart of Sydney's Lower North Shore." },
  { id: "stop_chatslib", x: 520, z: -860, name: "Chatswood Library", fact: "A popular multi-level library on The Concourse in Chatswood!" },
  { id: "stop_macquarie", x: 80, z: -920, name: "Macquarie University Library", fact: "Home to Australia's first automated robotic book-retrieval system (ARC)!" },
  { id: "stop_rydelib", x: -140, z: -580, name: "Ryde Library", fact: "Located inside Top Ryde City serving the Ryde & Gladesville area." },
  { id: "stop_hornsby", x: 260, z: -1580, name: "Hornsby Water Clock", fact: "Hornsby is the gateway to Ku-ring-gai Chase National Park and Berowra Valley." },
  { id: "stop_hornsbylib", x: 300, z: -1530, name: "Hornsby Library", fact: "A busy Upper North Shore library right next to Hornsby Mall." },
  { id: "stop_bankstownlib", x: -460, z: 560, name: "Bankstown Library & Knowledge Centre", fact: "Known for its green living wall and bright reading atrium in South-West Sydney!" },
  { id: "stop_liverpoollib", x: -1050, z: 740, name: "Liverpool City Library (Yellamundie)", fact: "Yellamundie means 'storyteller' in Dharug, located at Liverpool Civic Place." },
  { id: "stop_hurstvillelib", x: 180, z: 820, name: "Hurstville Library", fact: "St George's main library hub near Hurstville Station." },
  { id: "stop_sutherlandlib", x: 180, z: 1460, name: "Sutherland Library", fact: "Serving the Sutherland Shire community right beside Peace Park." },
  { id: "stop_cronulla", x: 620, z: 1520, name: "Cronulla Esplanade", fact: "Cronulla is the only Sydney beach accessible directly by train along Bate Bay!" },
  { id: "stop_cronullalib", x: 580, z: 1480, name: "Cronulla Central Library", fact: "A coastal library just steps from Cronulla Beach and Dunningham Park." },
  { id: "stop_campbelltown", x: -1250, z: 1540, name: "Campbelltown Arts Centre", fact: "Campbelltown in Macarthur is one of South-West Sydney's fastest-growing hubs!" },
  { id: "stop_campbelllib", x: -1200, z: 1490, name: "HJ Daley Library Campbelltown", fact: "Macarthur's major public library and local history center." },
  { id: "stop_sydneymuseum", x: 560, z: 45, name: "Australian Museum", fact: "Opened in 1827, the Australian Museum is the oldest museum in Australia!" },
  { id: "stop_artgallery", x: 650, z: 50, name: "Art Gallery of NSW", fact: "Overlooking Woolloomooloo Bay, featuring Sydney Modern and historic sandstone galleries." },
  { id: "stop_surrylib", x: 590, z: 160, name: "Surry Hills Library", fact: "An award-winning sustainable timber-and-glass library in Surry Hills!" },
  { id: "stop_glebelib", x: 350, z: 95, name: "Glebe Library", fact: "Serving the Glebe community along Glebe Point Road since 1897!" },
  { id: "stop_balmainlib", x: 290, z: -20, name: "Balmain Library", fact: "Housed inside the historic 1888 Balmain Town Hall." },
  { id: "stop_leichhardtlib", x: 220, z: 140, name: "Leichhardt Library", fact: "Located in the Italian Forum on Norton Street!" },
  { id: "stop_ashfieldlib", x: 60, z: 180, name: "Ashfield Library", fact: "A busy Inner West civic library near Ashfield Station." },
  { id: "stop_five_dock", x: 70, z: 40, name: "Five Dock Library", fact: "Serving Canada Bay & Five Dock's village strip." },
  { id: "stop_concordlib", x: -30, z: -40, name: "Concord Library", fact: "Community reading and study hub in Concord!" },
  { id: "stop_rhodes", x: -160, z: -280, name: "The Connection Rhodes", fact: "Waterside digital library and plaza overlooking Homebush Bay!" },
  { id: "stop_meadowbank", x: -240, z: -340, name: "Meadowbank Wharf", fact: "Ferry wharf connecting Parramatta River commuters to Circular Quay." },
  { id: "stop_eastwood", x: -260, z: -680, name: "Eastwood Library & Plaza", fact: "Famous for its bustling night markets and community library!" },
  { id: "stop_eppinglib", x: -180, z: -980, name: "Epping Library", fact: "Located right near Epping Station and Boronia Park." },
  { id: "stop_carlingford", x: -460, z: -760, name: "Carlingford Library", fact: "A quiet neighborhood library serving Carlingford & Oatlands." },
  { id: "stop_castlehill", x: -640, z: -1120, name: "Castle Hill Library", fact: "Serving the Hills Shire beside Castle Towers!" },
  { id: "stop_baulkham", x: -780, z: -920, name: "Vinegar Hill Memorial Library", fact: "Rouse Hill & Hills District's flagship modern library." },
  { id: "stop_kellyville", x: -1020, z: -1180, name: "Bella Vista Farm Park", fact: "Historic 1800s hilltop homestead overlooking the Hills District." },
  { id: "stop_epping_lane", x: 240, z: -720, name: "Lane Cove Library", fact: "Nestled in Lane Cove Plaza with bushwalks down to the river." },
  { id: "stop_northsyd", x: 490, z: -340, name: "Stanton Library North Sydney", fact: "North Sydney's flagship library beside St Leonards Park." },
  { id: "stop_mosmanlib", x: 840, z: -460, name: "Barry O'Keefe Library Mosman", fact: "Mosman's community library near Balmoral Beach!" },
  { id: "stop_balmoral", x: 960, z: -440, name: "Balmoral Rotunda", fact: "Iconic harbourside pavilion and calm swimming beach in Mosman." },
  { id: "stop_neutralbay", x: 680, z: -360, name: "Neutral Bay Junction", fact: "Lively Lower North Shore dining and tramway heritage stop." },
  { id: "stop_gordonlib", x: 420, z: -1120, name: "Gordon Library (Ku-ring-gai)", fact: "Surrounded by tall Sydney blue gums on the North Shore rail line." },
  { id: "stop_stives", x: 640, z: -1320, name: "St Ives Showground", fact: "Expansive bushland park, markets, and community green." },
  { id: "stop_monavale", x: 1480, z: -1540, name: "Mona Vale Library", fact: "Northern Beaches library hub near Mona Vale Headland." },
  { id: "stop_deewhy", x: 1460, z: -1120, name: "Dee Why Library", fact: "Just a short stroll from Dee Why Beach and Lagoon!" },
  { id: "stop_warringah", x: 1220, z: -940, name: "Warringah Mall Brookvale", fact: "Major Northern Beaches shopping & transit hub." },
  { id: "stop_bronte", x: 1510, z: 340, name: "Bronte Baths", fact: "Historic ocean rock pool carved into the cliffs south of Bondi." },
  { id: "stop_maroubra", x: 1420, z: 680, name: "Lionel Bowen Library Maroubra", fact: "Serving Maroubra Junction and surf beachgoers!" },
  { id: "stop_laperouse", x: 1360, z: 1020, name: "La Perouse Bare Island", fact: "Historic 1885 coastal fort connected by a wooden bridge to Botany Bay." },
  { id: "stop_brighton", x: 680, z: 840, name: "Brighton-Le-Sands Promenade", fact: "Sandy bayfront boardwalk along Botany Bay!" },
  { id: "stop_rockdale", x: 520, z: 780, name: "Rockdale Library", fact: "Bayside's bright modern library and town hall precinct." },
  { id: "stop_kogarah", x: 420, z: 920, name: "Kogarah Library", fact: "Right beside Kogarah Town Square and Jubilee Oval." },
  { id: "stop_campsie", x: 80, z: 480, name: "Campsie Library", fact: "Serving Canterbury-Bankstown along Beamish Street." },
  { id: "stop_lakemba", x: -120, z: 540, name: "Lakemba Library", fact: "Vibrant multicultural hub in Sydney's inner south-west." },
  { id: "stop_auburn", x: -460, z: -80, name: "Auburn Library & Botanic Gardens", fact: "Famous for its Japanese Garden and annual Cherry Blossom Festival!" },
  { id: "stop_granville", x: -580, z: -140, name: "Granville Library", fact: "Historic railway town just east of Parramatta." },
  { id: "stop_merrylands", x: -760, z: 80, name: "Merrylands Library", fact: "Cumberland Council's central library near Holroyd Gardens." },
  { id: "stop_fairfield", x: -960, z: 340, name: "Whitlam Library Cabramatta/Fairfield", fact: "A major Western Sydney library and tech hub." },
  { id: "stop_wentworthville", x: -940, z: -260, name: "Wentworthville Library", fact: "Cozy local library near Wenty Leagues and Darcy Rd." },
  { id: "stop_sevenhills", x: -1160, z: -380, name: "Seven Hills Plaza", fact: "Transit and shopping hub between Parramatta and Blacktown." },
  { id: "stop_mountdruitt", x: -1560, z: -420, name: "Mount Druitt Hub & Library", fact: "Serving Mount Druitt and Dawson Mall in Greater Western Sydney." },
  { id: "stop_stmarys", x: -1680, z: -360, name: "St Marys Library", fact: "Historic Queen Street library on the way to Penrith." },
  { id: "stop_richmond", x: -1780, z: -1180, name: "Hawkesbury Central Library", fact: "Located in Windsor/Richmond near the Hawkesbury River!" },
  { id: "stop_miranda", x: 420, z: 1440, name: "Miranda Library", fact: "Serving the Shire right beside Westfield Miranda." },
  { id: "stop_engadine", x: 60, z: 1760, name: "Engadine Library", fact: "Gateway to the Royal National Park bushwalks!" },
  { id: "stop_camden", x: -1580, z: 1620, name: "Camden Library", fact: "Historic Macarthur country town library near Argyle Street!" },
  { id: "stop_oranpark", x: -1480, z: 1240, name: "Oran Park Library", fact: "Modern South-West Sydney civic library & town centre!" },
];

const RAID_ARENAS = [
  { id: "cbd_raid", x: 640, z: 30, name: "Sydney CBD / Opera House Gym", trainer: "Raid Boss Mewtwo", tier: 5, cp: "48,000", bossId: "mewtwo", level: 10, color: "#d2a8ff", hex: 0xd2a8ff },
  { id: "bondi_raid", x: 1520, z: 320, name: "Bondi Beach Raid Gym", trainer: "Raid Boss Blastoise", tier: 3, cp: "18,500", bossId: "blastoise", level: 6, color: "#58a6ff", hex: 0x58a6ff },
  { id: "parra_raid", x: -720, z: -60, name: "Parramatta Raid Gym", trainer: "Raid Boss Garchomp", tier: 4, cp: "29,400", bossId: "garchomp", level: 8, color: "#ffa657", hex: 0xffa657 },
  { id: "chatswood_raid", x: 480, z: -740, name: "Chatswood Raid Gym", trainer: "Raid Boss Lucario", tier: 3, cp: "19,200", bossId: "lucario", level: 6, color: "#79c0ff", hex: 0x79c0ff },
  { id: "manly_raid", x: 1350, z: -680, name: "Manly Beach Raid Gym", trainer: "Raid Boss Greninja", tier: 3, cp: "21,000", bossId: "greninja", level: 7, color: "#1f6feb", hex: 0x1f6feb },
  { id: "newtown_raid", x: 380, z: 340, name: "Newtown Raid Gym", trainer: "Raid Boss Gengar", tier: 3, cp: "17,800", bossId: "gengar", level: 6, color: "#a371f7", hex: 0xa371f7 },
  { id: "olympic_raid", x: -180, z: -80, name: "Sydney Olympic Park Gym", trainer: "Raid Boss Dragonite", tier: 4, cp: "31,000", bossId: "dragonite", level: 8, color: "#ffa657", hex: 0xffa657 },
  { id: "penrith_raid", x: -1850, z: -220, name: "Penrith Raid Gym", trainer: "Raid Boss Charizard", tier: 4, cp: "27,500", bossId: "charizard", level: 7, color: "#ff7b72", hex: 0xff7b72 },
  { id: "cronulla_raid", x: 620, z: 1600, name: "Cronulla Beach Raid Gym", trainer: "Raid Boss Blastoise", tier: 3, cp: "18,900", bossId: "blastoise", level: 6, color: "#58a6ff", hex: 0x58a6ff },
  { id: "hornsby_raid", x: 260, z: -1480, name: "Hornsby Raid Gym", trainer: "Raid Boss Venusaur", tier: 3, cp: "17,400", bossId: "venusaur", level: 6, color: "#56d364", hex: 0x56d364 },
  { id: "liverpool_raid", x: -1050, z: 820, name: "Liverpool Raid Gym", trainer: "Raid Boss Charizard", tier: 3, cp: "20,100", bossId: "charizard", level: 7, color: "#ff7b72", hex: 0xff7b72 },
  { id: "hurstville_raid", x: 180, z: 900, name: "Hurstville Raid Gym", trainer: "Raid Boss Pikachu", tier: 2, cp: "12,500", bossId: "pikachu", level: 5, color: "#f2cc60", hex: 0xf2cc60 },
  { id: "randwick_raid", x: 1260, z: 420, name: "Randwick Raid Gym", trainer: "Raid Boss Venusaur", tier: 3, cp: "18,200", bossId: "venusaur", level: 6, color: "#56d364", hex: 0x56d364 },
  { id: "macquarie_raid", x: 80, z: -840, name: "Macquarie Park Raid Gym", trainer: "Raid Boss Pikachu", tier: 2, cp: "13,400", bossId: "pikachu", level: 5, color: "#f2cc60", hex: 0xf2cc60 },
  { id: "blacktown_raid", x: -1320, z: -380, name: "Blacktown Raid Gym", trainer: "Raid Boss Garchomp", tier: 4, cp: "28,600", bossId: "garchomp", level: 8, color: "#ffa657", hex: 0xffa657 },
  { id: "bankstown_raid", x: -460, z: 640, name: "Bankstown Raid Gym", trainer: "Raid Boss Lucario", tier: 3, cp: "19,000", bossId: "lucario", level: 6, color: "#79c0ff", hex: 0x79c0ff },
  { id: "campbell_raid", x: -1250, z: 1620, name: "Campbelltown Raid Gym", trainer: "Raid Boss Dragonite", tier: 4, cp: "30,200", bossId: "dragonite", level: 8, color: "#ffa657", hex: 0xffa657 },
  { id: "strath_raid", x: -120, z: 200, name: "Strathfield Raid Gym", trainer: "Raid Boss Gengar", tier: 3, cp: "17,600", bossId: "gengar", level: 6, color: "#a371f7", hex: 0xa371f7 },
  { id: "suther_raid", x: 180, z: 1540, name: "Sutherland Raid Gym", trainer: "Raid Boss Greninja", tier: 3, cp: "20,500", bossId: "greninja", level: 7, color: "#1f6feb", hex: 0x1f6feb },
];

const MAX_MON_LEVEL = 40;

function calcMonScale(level) {
  return 1 + (clamp(level, 1, MAX_MON_LEVEL) - 1) * 0.08;
}

function powerUpDustCost(level) {
  return 30 + (clamp(level, 1, MAX_MON_LEVEL) - 1) * 20;
}

function calcMonCp(sp, level) {
  const scale = calcMonScale(level);
  return Math.round((sp.hp + sp.atk * 4) * scale * 12);
}

function applyMonLevel(mon, targetLevel) {
  const sp = PK_SPECIES.find((s) => s.id === mon.speciesId) || PK_SPECIES[0];
  const lvl = clamp(targetLevel, 1, MAX_MON_LEVEL);
  const scale = calcMonScale(lvl);
  const prevMax = mon.maxHp || Math.round(sp.hp * scale);
  const newMax = Math.round(sp.hp * scale);
  const hpGain = Math.max(0, newMax - prevMax);
  mon.level = lvl;
  mon.cp = calcMonCp(sp, lvl);
  mon.maxHp = newMax;
  mon.curHp = mon.curHp > 0 ? clamp(mon.curHp + hpGain, 1, newMax) : 0;
  mon.atk = Math.round(sp.atk * scale);
  return mon;
}

function makeMonInstance(speciesId, level = 5) {
  const sp = PK_SPECIES.find((s) => s.id === speciesId) || PK_SPECIES[0];
  const lvl = clamp(level, 1, MAX_MON_LEVEL);
  const scale = calcMonScale(lvl);
  return {
    uid: `${sp.id}_${Math.random().toString(36).slice(2, 7)}`,
    speciesId: sp.id,
    name: sp.name,
    icon: sp.icon,
    hex: sp.hex,
    types: sp.types,
    level: lvl,
    cp: calcMonCp(sp, lvl),
    maxHp: Math.round(sp.hp * scale),
    curHp: Math.round(sp.hp * scale),
    atk: Math.round(sp.atk * scale),
    spd: sp.spd,
    moves: sp.moves,
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function startPokemonChampionships({ onBackToMenu }) {
  const canvas2d = document.getElementById("game-canvas");
  const hud2d = document.getElementById("hud");
  const container = document.getElementById("fps-3d-container");

  const pkHud = document.getElementById("pk-hud");
  const yourLabelEl = document.getElementById("pk-your-label");
  const hpFillEl = document.getElementById("pk-hp-fill");
  const hpTextEl = document.getElementById("pk-hp-text");
  const megaTextEl = document.getElementById("pk-mega-text");
  const ballsTextEl = document.getElementById("pk-balls-text");
  const dustTextEl = document.getElementById("pk-dust-text");
  const zoneTextEl = document.getElementById("pk-zone-text");
  const badgesTextEl = document.getElementById("pk-badges-text");
  const oppHudEl = document.getElementById("pk-opp-hud");
  const oppTitleEl = document.getElementById("pk-opp-title");
  const oppRemEl = document.getElementById("pk-opp-rem");
  const oppHpEl = document.getElementById("pk-opp-hp");
  const bannerEl = document.getElementById("pk-banner");
  const moveBarEl = document.getElementById("pk-move-bar");
  const controlsHintEl = document.getElementById("pk-controls-hint");

  const partyBtn = document.getElementById("pk-party-btn");
  const bagBtn = document.getElementById("pk-bag-btn");
  const factsBtn = document.getElementById("pk-facts-btn");
  const exitBtn = document.getElementById("pk-exit-btn");

  const catchModal = document.getElementById("pk-catch-modal");
  const catchTitleEl = document.getElementById("pk-catch-title");
  const catchSubEl = document.getElementById("pk-catch-sub");
  const catchRingEl = document.getElementById("pk-catch-ring");
  const catchSpriteEl = document.getElementById("pk-catch-sprite");
  const catchItemsEl = document.getElementById("pk-catch-items");
  const throwBtn = document.getElementById("pk-throw-btn");
  const fleeBtn = document.getElementById("pk-flee-btn");

  const partyModal = document.getElementById("pk-party-modal");
  const partyCloseBtn = document.getElementById("pk-party-close");
  const storageCountEl = document.getElementById("pk-storage-count");
  const partyListEl = document.getElementById("pk-party-list");

  const bagModal = document.getElementById("pk-bag-modal");
  const bagCloseBtn = document.getElementById("pk-bag-close");
  const bagCountEl = document.getElementById("pk-bag-count");
  const bagListEl = document.getElementById("pk-bag-list");

  const worldModal = document.getElementById("pk-world-modal");
  const worldCloseBtn = document.getElementById("pk-world-close");
  const worldListEl = document.getElementById("pk-world-list");

  hud2d.classList.add("hidden");
  canvas2d.classList.add("hidden");
  container.classList.remove("hidden");
  container.innerHTML = "";
  pkHud.classList.remove("hidden");

  // Three.js 3D World Setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x101c2e);
  scene.fog = new THREE.FogExp2(0x101c2e, 0.0018);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 900);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x9fb8db, 0.85));
  const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.0);
  sunLight.position.set(150, 260, 120);
  scene.add(sunLight);

  // Greater Sydney NSW 3D Ground Regions (4400 x 4400 total) + Harbour & Coastline
  function addBiomeFloor(x, z, colorHex) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(2200, 2200),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.92 })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0, z);
    scene.add(m);
  }
  addBiomeFloor(-1100, -1100, 0x264b33); // North-West Hills & Blue Mountains
  addBiomeFloor(-1100, 1100, 0x21443a);  // South-West / Liverpool & Campbelltown
  addBiomeFloor(1100, -1100, 0x1e4d3e);  // North Shore & Northern Beaches
  addBiomeFloor(1100, 1100, 0x2a3b4c);   // Sydney CBD, Eastern Suburbs & Sutherland

  // Sydney Harbour & Parramatta River + Pacific Ocean Coast
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x165b8c, roughness: 0.35 });
  const harbour = new THREE.Mesh(new THREE.PlaneGeometry(3600, 120), waterMat);
  harbour.rotation.x = -Math.PI / 2;
  harbour.position.set(-100, 0.03, -120);
  scene.add(harbour);
  const pacific = new THREE.Mesh(new THREE.PlaneGeometry(600, 4400), waterMat);
  pacific.rotation.x = -Math.PI / 2;
  pacific.position.set(1900, 0.03, 0);
  scene.add(pacific);

  // Sydney Harbour Bridge Landmark
  const bridgeArch = new THREE.Mesh(
    new THREE.TorusGeometry(65, 4, 8, 24, Math.PI),
    new THREE.MeshStandardMaterial({ color: 0x8b949e })
  );
  bridgeArch.position.set(520, 0, -120);
  bridgeArch.rotation.y = Math.PI / 2;
  scene.add(bridgeArch);

  // Major Sydney Arterial Roads (M4 / M1 / Pacific Hwy)
  const roadMat = new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.85 });
  const roadX = new THREE.Mesh(new THREE.PlaneGeometry(4400, 26), roadMat);
  roadX.rotation.x = -Math.PI / 2;
  roadX.position.y = 0.05;
  scene.add(roadX);
  const roadZ = new THREE.Mesh(new THREE.PlaneGeometry(26, 4400), roadMat);
  roadZ.rotation.x = -Math.PI / 2;
  roadZ.position.set(520, 0.05, 0);
  scene.add(roadZ);

  // Scenery Props across Greater Sydney
  for (let i = 0; i < 110; i++) {
    const px = (Math.random() - 0.5) * 3800;
    const pz = (Math.random() - 0.5) * 3800;
    if (Math.abs(px) < 25 || Math.abs(pz) < 25) continue;
    if (px < 0 && pz < 0) {
      // Tree in Meadows
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 8, 6), new THREE.MeshStandardMaterial({ color: 0x5c3d2e }));
      trunk.position.set(px, 4, pz);
      const leaves = new THREE.Mesh(new THREE.ConeGeometry(5.5, 12, 7), new THREE.MeshStandardMaterial({ color: 0x2ea043 }));
      leaves.position.set(px, 12, pz);
      scene.add(trunk, leaves);
    } else if (px > 0 && pz < 0) {
      // Volcano Rock Spire
      const rock = new THREE.Mesh(new THREE.ConeGeometry(7, 16, 6), new THREE.MeshStandardMaterial({ color: 0x2b2020 }));
      rock.position.set(px, 8, pz);
      scene.add(rock);
    } else if (px > 0 && pz > 0) {
      // Ancient Obelisk
      const ob = new THREE.Mesh(new THREE.BoxGeometry(4, 18, 4), new THREE.MeshStandardMaterial({ color: 0x393259, emissive: 0x1a1033 }));
      ob.position.set(px, 9, pz);
      scene.add(ob);
    } else {
      // Crystal Pillar in Lake
      const crys = new THREE.Mesh(new THREE.OctahedronGeometry(4.5), new THREE.MeshStandardMaterial({ color: 0x58a6ff, emissive: 0x1f6feb, emissiveIntensity: 0.4 }));
      crys.position.set(px, 4.5, pz);
      scene.add(crys);
    }
  }

  // 3D PokéStops
  const stopMeshes = [];
  for (const s of POKESTOPS) {
    const g = new THREE.Group();
    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 1.6, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x58a6ff, emissive: 0x1f6feb, emissiveIntensity: 0.6 })
    );
    pillar.position.y = 6;
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(4.5, 0.7, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x79c0ff, emissive: 0x58a6ff, emissiveIntensity: 0.9 })
    );
    ring.position.y = 14;
    g.add(pillar, ring);
    g.position.set(s.x, 0, s.z);
    scene.add(g);
    stopMeshes.push({ stop: s, ring, pillar });
  }

  // 3D Raid Boss Gym Towers
  const raidBossVisuals = [];
  for (const a of RAID_ARENAS) {
    const sp = PK_SPECIES.find((p) => p.id === a.bossId) || PK_SPECIES[0];
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(14, 18, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x1f2937, emissive: a.hex, emissiveIntensity: 0.25 })
    );
    tower.position.set(a.x, 6, a.z);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1.5, 1.5, 90, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: a.hex, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    beacon.position.set(a.x, 45, a.z);
    const bossAvatar = new THREE.Mesh(
      new THREE.BoxGeometry(8, 8, 8),
      new THREE.MeshStandardMaterial({ color: sp.hex, emissive: sp.hex, emissiveIntensity: 0.55 })
    );
    bossAvatar.position.set(a.x, 18, a.z);
    scene.add(tower, beacon, bossAvatar);
    raidBossVisuals.push(bossAvatar);
  }

  // 3D Player Trainer & Follower Pokémon
  const trainerGroup = new THREE.Group();
  const tBody = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.3, 3.2, 10), new THREE.MeshStandardMaterial({ color: 0x56d364 }));
  tBody.position.y = 1.6;
  const tHead = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 12), new THREE.MeshStandardMaterial({ color: 0xf2cc60 }));
  tHead.position.y = 3.8;
  const tCap = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.1, 0.7, 10), new THREE.MeshStandardMaterial({ color: 0xff7b72 }));
  tCap.position.y = 4.5;
  trainerGroup.add(tBody, tHead, tCap);
  scene.add(trainerGroup);

  const followerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.2),
    new THREE.MeshStandardMaterial({ color: 0xf2cc60, emissive: 0xf2cc60, emissiveIntensity: 0.35 })
  );
  const followerRing = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 2.5, 24),
    new THREE.MeshBasicMaterial({ color: 0x56d364, side: THREE.DoubleSide })
  );
  followerRing.rotation.x = -Math.PI / 2;
  followerRing.position.y = -0.9;
  followerMesh.add(followerRing);
  scene.add(followerMesh);

  // Pokémon GO Inventory (300 Storage, 350 Item Bag)
  let party = [makeMonInstance("pikachu", 5), makeMonInstance("charizard", 5), makeMonInstance("blastoise", 5)];
  let activePartyIdx = 0;
  let stardust = 150;
  const bag = {
    poke_ball: 15,
    great_ball: 6,
    ultra_ball: 3,
    razz_berry: 5,
    golden_razz: 2,
    pinap_berry: 4,
    potion: 6,
    hyper_potion: 2,
    revive: 3,
    rare_candy: 2,
  };
  const ITEM_META = {
    poke_ball: { name: "Poké Ball", icon: "🔴", kind: "ball", mult: 1.0, desc: "Standard catch ball." },
    great_ball: { name: "Great Ball", icon: "🔵", kind: "ball", mult: 1.5, desc: "1.5x catch rate!" },
    ultra_ball: { name: "Ultra Ball", icon: "🟡", kind: "ball", mult: 2.2, desc: "2.2x catch rate!" },
    razz_berry: { name: "Razz Berry", icon: "🍓", kind: "berry", mult: 1.5, desc: "+50% catch rate on next throw." },
    golden_razz: { name: "Golden Razz Berry", icon: "🍍", kind: "berry", mult: 2.5, desc: "2.5x catch rate on next throw!" },
    pinap_berry: { name: "Pinap Berry", icon: "🍋", kind: "berry", mult: 1.0, dustMult: 2, desc: "2x Stardust on catch!" },
    potion: { name: "Potion", icon: "🧪", kind: "heal", heal: 60, desc: "Restores 60 HP to your lead Pokémon." },
    hyper_potion: { name: "Hyper Potion", icon: "💜", kind: "heal", heal: 200, desc: "Restores 200 HP to your lead Pokémon." },
    revive: { name: "Revive", icon: "💎", kind: "revive", desc: "Revives any fainted party Pokémon." },
    rare_candy: { name: "Rare Candy", icon: "🍬", kind: "candy", desc: "Instantly levels up your lead Pokémon!" },
  };
  function totalBagItems() {
    return Object.values(bag).reduce((a, b) => a + b, 0);
  }
  function addBagItem(id, amt) {
    const space = MAX_ITEM_BAG - totalBagItems();
    if (space <= 0) return 0;
    const add = Math.min(space, amt);
    bag[id] = (bag[id] || 0) + add;
    return add;
  }

  const badges = new Set();
  const discoveredFacts = new Set();
  const stopCooldowns = new Map();

  const wkyMode = isWkyAdmin();
  const pkSaveKey = `eb_pk_save_v1_${getPlayerProfile().username.toLowerCase()}`;
  function savePokemonProgress() {
    if (wkyMode) return;
    try {
      const payload = {
        party: party.map((m) => ({ speciesId: m.speciesId, level: m.level, curHp: m.curHp })),
        activePartyIdx,
        stardust,
        bag: { ...bag },
        badges: [...badges],
        discoveredFacts: [...discoveredFacts],
      };
      localStorage.setItem(pkSaveKey, JSON.stringify(payload));
    } catch {}
  }

  try {
    const rawSave = localStorage.getItem(pkSaveKey);
    if (rawSave) {
      const parsed = JSON.parse(rawSave);
      if (Array.isArray(parsed.party) && parsed.party.length > 0) {
        party = parsed.party.map((m) => {
          const inst = makeMonInstance(m.speciesId, m.level || 5);
          if (Number.isFinite(m.curHp)) inst.curHp = clamp(m.curHp, 0, inst.maxHp);
          return inst;
        });
      }
      if (Number.isFinite(parsed.activePartyIdx)) {
        activePartyIdx = clamp(parsed.activePartyIdx, 0, party.length - 1);
      }
      if (Number.isFinite(parsed.stardust)) stardust = parsed.stardust;
      if (parsed.bag && typeof parsed.bag === "object") {
        for (const [k, v] of Object.entries(parsed.bag)) {
          if (Number.isFinite(v)) bag[k] = v;
        }
      }
      if (Array.isArray(parsed.badges)) parsed.badges.forEach((b) => badges.add(b));
      if (Array.isArray(parsed.discoveredFacts)) parsed.discoveredFacts.forEach((f) => discoveredFacts.add(f));
    }
  } catch {}
  if (wkyMode) {
    stardust = 6420;
    party = [
      makeMonInstance("mewtwo", 40),
      makeMonInstance("dragonite", 40),
      makeMonInstance("garchomp", 39),
      makeMonInstance("charizard", 38),
      makeMonInstance("lucario", 37),
      makeMonInstance("greninja", 36),
    ];
    bag.poke_ball = 32;
    bag.great_ball = 24;
    bag.ultra_ball = 18;
    bag.razz_berry = 14;
    bag.golden_razz = 12;
    bag.pinap_berry = 10;
    bag.potion = 14;
    bag.hyper_potion = 10;
    bag.revive = 8;
    bag.rare_candy = 6;
    RAID_ARENAS.forEach((a) => badges.add(a.id));
  }
  const pkSaveInterval = setInterval(savePokemonProgress, 3000);

  // Secret Sydney Harbour Golden Egg Easter Egg
  const secretEgg = { x: 740, z: 45, found: false };
  const secretEggMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.4, 1),
    new THREE.MeshStandardMaterial({ color: 0xf2cc60, emissive: 0xffa657, emissiveIntensity: 0.7, metalness: 0.5, roughness: 0.2 })
  );
  secretEggMesh.position.set(secretEgg.x, 3.2, secretEgg.z);
  secretEggMesh.scale.set(0.9, 1.35, 0.9);
  scene.add(secretEggMesh);

  // Sydney NSW Starting Address Picker Modal
  const addrOverlay = document.createElement("div");
  addrOverlay.style.cssText = "position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.88);padding:16px;";
  addrOverlay.innerHTML = `
    <div class="panel" style="max-width:520px;width:95%;text-align:left;">
      <h2 style="color:#f2cc60;margin-bottom:4px;">📍 SYDNEY, NSW — CHOOSE YOUR START</h2>
      <p style="color:#8b949e;font-size:12px;margin-bottom:10px;">Enter any Sydney street address or suburb in NSW to start your Pokémon GO adventure!</p>
      <input id="pk-addr-input" type="text" placeholder="e.g. 42 George St, Sydney or Bondi Beach or Parramatta" style="width:100%;padding:9px 12px;border-radius:8px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:13px;margin-bottom:10px;" />
      <div style="font-size:11px;color:#79c0ff;margin-bottom:6px;">QUICK-PICK SYDNEY SUBURBS:</div>
      <div id="pk-suburb-chips" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;"></div>
      <button id="pk-addr-go" class="primary-btn" style="margin:0;width:100%;">SPAWN IN SYDNEY, NSW!</button>
    </div>
  `;
  container.appendChild(addrOverlay);
  const addrInput = addrOverlay.querySelector("#pk-addr-input");
  const chipsWrap = addrOverlay.querySelector("#pk-suburb-chips");
  SYDNEY_SUBURBS.slice(0, 12).forEach((sub) => {
    const ch = document.createElement("button");
    ch.type = "button";
    ch.className = "mini-btn";
    ch.style.fontSize = "11px";
    ch.textContent = sub.name;
    ch.onclick = () => {
      addrInput.value = sub.name + ", NSW";
    };
    chipsWrap.appendChild(ch);
  });
  let modalOpen = true;
  addrOverlay.querySelector("#pk-addr-go").onclick = () => {
    const loc = resolveSydneyAddress(addrInput.value);
    trainer.x = loc.x;
    trainer.z = loc.z;
    follower.x = loc.x - 5;
    follower.z = loc.z - 5;
    for (let i = 0; i < 8; i++) spawnWildMon(loc.x, loc.z);
    addrOverlay.remove();
    modalOpen = false;
    showBanner(`WELCOME TO ${loc.label.toUpperCase()} (SYDNEY, NSW)!`, "#56d364");
    sfx.pickup();
  };

  // Wild 3D Spawns (weighted so pseudo-legendaries & Mewtwo are genuinely rare)
  const WILD_WEIGHTS = {
    pikachu: 18, charizard: 12, blastoise: 12, venusaur: 12,
    gengar: 10, lucario: 9, greninja: 9,
    dragonite: 4, garchomp: 4, mewtwo: 1,
  };
  const TOTAL_WILD_WEIGHT = PK_SPECIES.reduce((sum, sp) => sum + (WILD_WEIGHTS[sp.id] || 8), 0);
  function pickWeightedWildSpecies() {
    let r = Math.random() * TOTAL_WILD_WEIGHT;
    for (const sp of PK_SPECIES) {
      r -= (WILD_WEIGHTS[sp.id] || 8);
      if (r <= 0) return sp;
    }
    return PK_SPECIES[0];
  }

  const wildSpawns = [];
  function spawnWildMon(nearX = null, nearZ = null) {
    const sp = pickWeightedWildSpecies();
    let x = nearX !== null ? nearX + (Math.random() - 0.5) * 260 : (Math.random() - 0.5) * (WORLD_HALF * 1.7);
    let z = nearZ !== null ? nearZ + (Math.random() - 0.5) * 260 : (Math.random() - 0.5) * (WORLD_HALF * 1.7);
    x = clamp(x, -WORLD_HALF + 40, WORLD_HALF - 40);
    z = clamp(z, -WORLD_HALF + 40, WORLD_HALF - 40);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.6, 2.6),
      new THREE.MeshStandardMaterial({ color: sp.hex, emissive: sp.hex, emissiveIntensity: 0.35 })
    );
    mesh.position.set(x, 1.5, z);
    scene.add(mesh);
    wildSpawns.push({ species: sp, level: 3 + Math.floor(Math.random() * 7), x, z, angle: Math.random() * Math.PI * 2, mesh });
  }
  for (let i = 0; i < 70; i++) spawnWildMon();

  // State
  let sceneMode = "overworld"; // overworld | raid
  const trainer = { x: 520, y: 0, z: -40, vy: 0, onGround: true, yaw: 0 };
  const follower = { x: 515, z: -45 };
  let activeWild = null;
  let activeBallId = "poke_ball";
  let activeBerryId = null;
  let ringSize = 140;
  let ringDir = -1;
  let bannerTimer = 0;
  let animId = null;
  let lastTime = performance.now();

  // Raid Boss Arena State
  let activeRaid = null;
  let raidBoss = null;
  let raidTimer = 180;
  let bossMesh = null;
  let playerArena = { x: 0, z: 22, dashCd: 0, dashTimer: 0, dx: 0, dz: 0, megaGauge: 0, megaTimer: 0, moveCds: [0, 0, 0, 0] };
  let bossArena = { x: 0, z: -22, cd: 1.0, strafe: 1, strafeTimer: 1.0 };
  const projectiles = [];

  const keys = { w: false, a: false, s: false, d: false, shift: false, space: false, q: false, eTurn: false };
  let mouseDown = false;

  function showBanner(msg, color = "#f2cc60", dur = 2.8) {
    bannerTimer = dur;
    bannerEl.textContent = msg;
    bannerEl.style.borderColor = color;
    bannerEl.style.color = color;
    bannerEl.classList.remove("hidden");
  }

  function renderCatchItems() {
    catchItemsEl.innerHTML = "";
    ["poke_ball", "great_ball", "ultra_ball"].forEach((id) => {
      const m = ITEM_META[id];
      const count = bag[id] || 0;
      const btn = document.createElement("button");
      btn.className = "mini-btn";
      btn.disabled = count <= 0;
      btn.style.borderColor = activeBallId === id ? "#f2cc60" : "rgba(255,255,255,0.2)";
      btn.textContent = `${m.icon} ${m.name} (${count})`;
      btn.onclick = () => {
        activeBallId = id;
        renderCatchItems();
      };
      catchItemsEl.appendChild(btn);
    });
    ["razz_berry", "golden_razz", "pinap_berry"].forEach((id) => {
      const m = ITEM_META[id];
      const count = bag[id] || 0;
      const btn = document.createElement("button");
      btn.className = "mini-btn";
      btn.disabled = count <= 0 || activeBerryId === id;
      btn.style.borderColor = activeBerryId === id ? "#56d364" : "rgba(255,255,255,0.2)";
      btn.textContent = `${m.icon} ${count}`;
      btn.title = m.desc;
      btn.onclick = () => {
        if (bag[id] > 0 && !activeBerryId) {
          bag[id]--;
          activeBerryId = id;
          sfx.pickup();
          renderCatchItems();
        }
      };
      catchItemsEl.appendChild(btn);
    });
  }

  function openCatchModal(wild, isRaidBoss = false) {
    if (party.length >= MAX_POKEMON_STORAGE) {
      showBanner(`POKÉMON STORAGE FULL (${MAX_POKEMON_STORAGE}/${MAX_POKEMON_STORAGE})!`, "#ff7b72");
      return;
    }
    if (document.pointerLockElement) document.exitPointerLock();
    activeWild = { ...wild, isRaidBoss };
    activeBerryId = null;
    if ((bag[activeBallId] || 0) <= 0) {
      activeBallId = bag.ultra_ball > 0 ? "ultra_ball" : bag.great_ball > 0 ? "great_ball" : "poke_ball";
    }
    modalOpen = true;
    ringSize = 140;
    const wildCp = calcMonCp(wild.species, wild.level);
    catchTitleEl.textContent = isRaidBoss
      ? `RAID BOSS: ${wild.species.name.toUpperCase()} (CP ${wildCp})`
      : `WILD ${wild.species.name.toUpperCase()} (CP ${wildCp})`;
    catchSubEl.textContent = `${wild.species.types.join("/")} • Time the green ring for Great/Excellent!`;
    catchSpriteEl.textContent = wild.species.icon;
    renderCatchItems();
    catchModal.classList.remove("hidden");
  }

  throwBtn.onclick = () => {
    if (!activeWild) return;
    if ((bag[activeBallId] || 0) <= 0) {
      showBanner("No balls of that type left! Spin PokéStops!", "#ff7b72");
      return;
    }
    bag[activeBallId]--;
    const ballMult = ITEM_META[activeBallId].mult;
    const berryMult = activeBerryId ? ITEM_META[activeBerryId].mult : 1.0;
    const dustMult = activeBerryId && ITEM_META[activeBerryId].dustMult ? ITEM_META[activeBerryId].dustMult : 1;
    const ringBonus = ringSize < 40 ? 1.35 : ringSize < 75 ? 1.15 : 0.9;
    const quality = ringSize < 40 ? "EXCELLENT!" : ringSize < 75 ? "GREAT!" : "NICE!";
    const rarityRate =
      activeWild.species.id === "mewtwo" ? 0.10 :
      (activeWild.species.id === "dragonite" || activeWild.species.id === "garchomp") ? 0.16 :
      0.30;
    const baseRate = activeWild.isRaidBoss ? Math.min(0.28, rarityRate + 0.08) : rarityRate;
    const levelPenalty = Math.max(0.55, 1 - (activeWild.level - 3) * 0.03);
    const chance = Math.min(0.88, baseRate * ballMult * berryMult * ringBonus * levelPenalty);

    if (Math.random() < chance) {
      const caught = makeMonInstance(activeWild.species.id, activeWild.level);
      party.push(caught);
      const gainDust = 50 * dustMult;
      stardust += gainDust;
      sfx.levelUp();
      showBanner(`${quality} Caught ${caught.name} CP ${caught.cp}! (+${gainDust} ✨)`, "#56d364", 3.0);
      if (!activeWild.isRaidBoss && activeWild.mesh) {
        scene.remove(activeWild.mesh);
        const idx = wildSpawns.findIndex((w) => w.mesh === activeWild.mesh);
        if (idx !== -1) wildSpawns.splice(idx, 1);
        spawnWildMon();
      }
      activeWild = null;
      modalOpen = false;
      catchModal.classList.add("hidden");
    } else {
      sfx.hit();
      activeBerryId = null;
      renderCatchItems();
      showBanner(`${activeWild.species.name} broke free! Throw again!`, "#ffa657", 1.8);
    }
  };

  fleeBtn.onclick = () => {
    activeWild = null;
    modalOpen = false;
    catchModal.classList.add("hidden");
  };

  function renderPartyModal() {
    storageCountEl.textContent = `${party.length} / ${MAX_POKEMON_STORAGE}`;
    partyListEl.innerHTML = "";
    party.forEach((m, idx) => {
      const isTop3 = idx < 3;
      const isLead = idx === activePartyIdx;
      const card = document.createElement("div");
      card.style.cssText = `background:rgba(255,255,255,0.04);border:2px solid ${isLead ? "#56d364" : isTop3 ? "#79c0ff" : "rgba(255,255,255,0.12)"};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;`;
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${m.icon} ${m.name} • CP ${m.cp || calcMonCp(PK_SPECIES.find(s => s.id === m.speciesId) || PK_SPECIES[0], m.level)}</strong>
          <span style="font-size:10px;color:${isLead ? "#56d364" : isTop3 ? "#79c0ff" : "#8b949e"};">${isLead ? "LEAD" : isTop3 ? "ARENA TEAM" : "STORAGE"}</span>
        </div>
        <div style="font-size:11px;color:#8b949e;">${m.types.join("/")} • HP ${Math.ceil(m.curHp)}/${m.maxHp} • ATK ${m.atk}</div>
      `;
      const row = document.createElement("div");
      row.style.cssText = "display:flex;gap:6px;";
      const lvlBtn = document.createElement("button");
      lvlBtn.className = "mini-btn";
      const isMaxed = m.level >= MAX_MON_LEVEL;
      const cost = powerUpDustCost(m.level);
      lvlBtn.textContent = isMaxed ? `MAX Lv.${MAX_MON_LEVEL}` : `Power Up (${cost} ✨)`;
      lvlBtn.disabled = isMaxed || stardust < cost;
      lvlBtn.onclick = () => {
        if (m.level >= MAX_MON_LEVEL || stardust < cost) return;
        stardust -= cost;
        applyMonLevel(m, m.level + 1);
        sfx.levelUp();
        renderPartyModal();
      };
      const leadBtn = document.createElement("button");
      leadBtn.className = "mini-btn";
      leadBtn.style.borderColor = "#56d364";
      leadBtn.textContent = isTop3 ? "Set Lead" : "Move to Team";
      leadBtn.onclick = () => {
        const [picked] = party.splice(idx, 1);
        party.unshift(picked);
        activePartyIdx = 0;
        followerMesh.material.color.setHex(party[0].hex);
        followerMesh.material.emissive.setHex(party[0].hex);
        renderPartyModal();
      };
      row.append(lvlBtn, leadBtn);
      card.appendChild(row);
      partyListEl.appendChild(card);
    });
  }

  function renderBagModal() {
    bagCountEl.textContent = `${totalBagItems()} / ${MAX_ITEM_BAG}`;
    bagListEl.innerHTML = "";
    Object.entries(ITEM_META).forEach(([id, meta]) => {
      const count = bag[id] || 0;
      const card = document.createElement("div");
      card.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;";
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${meta.icon} ${meta.name}</strong>
          <span style="color:#ffa657;font-weight:700;">x${count}</span>
        </div>
        <p style="font-size:11px;color:#8b949e;margin:0;">${meta.desc}</p>
      `;
      if (meta.kind === "heal" || meta.kind === "revive" || meta.kind === "candy") {
        const useBtn = document.createElement("button");
        useBtn.className = "mini-btn";
        useBtn.disabled = count <= 0;
        useBtn.textContent = "Use on Lead Pokémon";
        useBtn.onclick = () => {
          const lead = party[activePartyIdx];
          if ((bag[id] || 0) <= 0) return;
          if (meta.kind === "heal" && lead.curHp < lead.maxHp) {
            bag[id]--;
            lead.curHp = Math.min(lead.maxHp, lead.curHp + meta.heal);
            sfx.pickup();
          } else if (meta.kind === "revive") {
            const fainted = party.find((p) => p.curHp <= 0);
            if (!fainted) return;
            bag[id]--;
            fainted.curHp = Math.round(fainted.maxHp * 0.6);
            sfx.pickup();
          } else if (meta.kind === "candy") {
            if (lead.level >= MAX_MON_LEVEL) {
              showBanner(`${lead.name} is already at MAX Lv.${MAX_MON_LEVEL}!`, "#ffa657", 2.0);
              return;
            }
            bag[id]--;
            applyMonLevel(lead, lead.level + 1);
            sfx.levelUp();
          }
          renderBagModal();
        };
        card.appendChild(useBtn);
      }
      bagListEl.appendChild(card);
    });
  }

  function renderWorldModal() {
    worldListEl.innerHTML = "";
    POKESTOPS.forEach((s) => {
      const unlocked = discoveredFacts.has(s.id);
      const item = document.createElement("div");
      item.style.cssText = `background:rgba(255,255,255,0.04);border:1px solid ${unlocked ? "#79c0ff" : "rgba(255,255,255,0.1)"};border-radius:10px;padding:10px;`;
      item.innerHTML = unlocked
        ? `<strong style="color:#79c0ff;font-size:13px;">🌍 ${s.name}</strong><p style="font-size:12px;color:#e6edf3;margin:4px 0 0;">${s.fact}</p>`
        : `<strong style="color:#8b949e;font-size:13px;">🔒 ${s.name}</strong><p style="font-size:11px;color:#8b949e;margin:4px 0 0;">Spin this PokéStop on the 3D map to unlock this fact!</p>`;
      worldListEl.appendChild(item);
    });
  }

  function startRaid(arena) {
    const aliveIdx = party.slice(0, 3).findIndex((m) => m.curHp > 0);
    if (aliveIdx === -1) {
      showBanner("Your Raid Team has fainted! Use Revives/Potions in Bag (I)!", "#ff7b72", 2.8);
      return;
    }
    sceneMode = "raid";
    activeRaid = arena;
    raidTimer = 180;
    const sp = PK_SPECIES.find((p) => p.id === arena.bossId) || PK_SPECIES[0];
    raidBoss = makeMonInstance(sp.id, arena.level);
    raidBoss.maxHp = Math.round(raidBoss.maxHp * (3.0 + arena.tier * 1.15));
    raidBoss.curHp = raidBoss.maxHp;
    raidBoss.atk = Math.round(raidBoss.atk * (1.0 + arena.tier * 0.12));
    activePartyIdx = aliveIdx;

    playerArena = { x: arena.x, z: arena.z + 24, dashCd: 0, dashTimer: 0, dx: 0, dz: 0, megaGauge: 0, megaTimer: 0, moveCds: [0, 0, 0, 0] };
    bossArena = { x: arena.x, z: arena.z - 22, cd: 1.1, strafe: 1, strafeTimer: 1.0 };

    bossMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 6.5, 6.5),
      new THREE.MeshStandardMaterial({ color: sp.hex, emissive: sp.hex, emissiveIntensity: 0.45 })
    );
    const bossRing = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xff7b72, side: THREE.DoubleSide })
    );
    bossRing.rotation.x = -Math.PI / 2;
    bossRing.position.y = -3.0;
    bossMesh.add(bossRing);
    bossMesh.position.set(bossArena.x, 3.5, bossArena.z);
    scene.add(bossMesh);

    oppHudEl.classList.remove("hidden");
    moveBarEl.classList.remove("hidden");
    controlsHintEl.textContent = "RAID BATTLE: WASD Move • Space Dodge • Click or 1–4 Attack • F Mega Evolve • Z/X/C Switch";
    renderMoveBar();
    showBanner(`TIER-${arena.tier} RAID BOSS: ${raidBoss.name.toUpperCase()} (CP ${arena.cp})!`, arena.color, 3.2);
  }

  function endRaid(won) {
    sceneMode = "overworld";
    if (bossMesh) {
      scene.remove(bossMesh);
      bossMesh = null;
    }
    for (const p of projectiles) scene.remove(p.mesh);
    projectiles.length = 0;
    oppHudEl.classList.add("hidden");
    moveBarEl.classList.add("hidden");
    controlsHintEl.textContent = "WASD: Walk • Space: Jump • Shift: Sprint • E: Catch / Spin PokéStop / Raid Boss • P: Storage (300) • I: Bag (350) • L: World Facts";

    if (won && activeRaid) {
      if (!badges.has(activeRaid.id)) incrementStat("pkBadges", 1);
      badges.add(activeRaid.id);
      stardust += 120;
      addBagItem("ultra_ball", 3);
      addBagItem("golden_razz", 2);
      addBagItem("rare_candy", 1);
      sfx.levelUp();
      const bossSpecies = PK_SPECIES.find((p) => p.id === activeRaid.bossId) || PK_SPECIES[0];
      openCatchModal({ species: bossSpecies, level: activeRaid.level }, true);
    } else {
      showBanner("Raid Boss defeated your team! Use Potions/Revives or Power Up!", "#ffa657", 2.8);
    }
    activeRaid = null;
  }

  function renderMoveBar() {
    const mon = party[activePartyIdx];
    moveBarEl.innerHTML = "";
    mon.moves.forEach((mv, idx) => {
      const slot = document.createElement("button");
      slot.className = "weapon-slot" + (idx === 0 ? " active" : "");
      slot.style.color = TYPE_COLORS[mv.type]?.css || "#e6edf3";
      slot.style.cursor = "pointer";
      slot.innerHTML = `<span class="slot-num">${idx + 1}</span><span>${mv.name}</span>`;
      slot.onclick = () => firePlayerMove(idx);
      moveBarEl.appendChild(slot);
    });
  }

  function firePlayerMove(moveIdx) {
    if (sceneMode !== "raid" || modalOpen) return;
    const mon = party[activePartyIdx];
    const mv = mon.moves[moveIdx];
    if (!mv || playerArena.moveCds[moveIdx] > 0) return;

    playerArena.moveCds[moveIdx] = mv.cd;
    const ang = Math.atan2(bossArena.z - playerArena.z, bossArena.x - playerArena.x);
    const megaMult = playerArena.megaTimer > 0 ? 1.45 : 1.0;
    const dmg = Math.round((mv.dmg + mon.atk * 0.5) * megaMult);
    sfx.shoot();

    const hex = TYPE_COLORS[mv.type]?.hex || 0xffffff;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(mv.size, 8, 8), new THREE.MeshBasicMaterial({ color: hex }));
    mesh.position.set(playerArena.x, 2.2, playerArena.z);
    scene.add(mesh);

    projectiles.push({
      fromPlayer: true,
      mesh,
      x: playerArena.x,
      z: playerArena.z,
      vx: Math.cos(ang) * mv.speed,
      vz: Math.sin(ang) * mv.speed,
      r: mv.size + 1.2,
      type: mv.type,
      dmg,
      life: 1.8,
    });
  }

  function interactNearby() {
    if (sceneMode !== "overworld" || modalOpen) return;

    for (const w of wildSpawns) {
      if (Math.hypot(trainer.x - w.x, trainer.z - w.z) < 15) {
        openCatchModal(w, false);
        return;
      }
    }

    for (const s of POKESTOPS) {
      if (Math.hypot(trainer.x - s.x, trainer.z - s.z) < 18) {
        const cd = stopCooldowns.get(s.id) || 0;
        if (cd > 0) {
          showBanner(`${s.name} cooling down (${Math.ceil(cd)}s)`, "#79c0ff", 1.8);
          return;
        }
        stopCooldowns.set(s.id, 18);
        addBagItem("poke_ball", 3);
        addBagItem("great_ball", 1);
        addBagItem(Math.random() < 0.5 ? "razz_berry" : "potion", 1);
        stardust += 35;
        discoveredFacts.add(s.id);
        sfx.pickup();
        showBanner(`🌍 ${s.name}: ${s.fact}`, "#79c0ff", 5.5);
        return;
      }
    }

    if (!secretEgg.found && Math.hypot(trainer.x - secretEgg.x, trainer.z - secretEgg.z) < 16) {
      secretEgg.found = true;
      secretEggMesh.visible = false;
      stardust += 500;
      addBagItem("rare_candy", 3);
      sfx.levelUp();
      showBanner("🥚 EASTER EGG FOUND: Secret Sydney Harbour Egg! (+500 ✨ & +3 🍬)", "#f2cc60", 4.5);
      return;
    }

    for (const a of RAID_ARENAS) {
      if (Math.hypot(trainer.x - a.x, trainer.z - a.z) < 24) {
        startRaid(a);
        return;
      }
    }
  }

  function update(dt) {
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    // Spin PokéStops & Raid Boss avatars
    for (const sm of stopMeshes) sm.ring.rotation.y += dt * 1.8;
    for (const rb of raidBossVisuals) rb.rotation.y += dt * 1.1;

    if (activeWild) {
      ringSize += ringDir * 115 * dt;
      if (ringSize <= 26) { ringSize = 26; ringDir = 1; }
      else if (ringSize >= 145) { ringSize = 145; ringDir = -1; }
      catchRingEl.style.width = `${ringSize}px`;
      catchRingEl.style.height = `${ringSize}px`;
      catchRingEl.style.borderColor = ringSize < 50 ? "#f2cc60" : "#56d364";
    }

    if (modalOpen) return;

    for (const [id, cd] of stopCooldowns.entries()) {
      if (cd > 0) stopCooldowns.set(id, Math.max(0, cd - dt));
    }

    if (sceneMode === "overworld") {
      if (keys.q) trainer.yaw += 2.2 * dt;
      if (keys.eTurn) trainer.yaw -= 2.2 * dt;

      const forward = new THREE.Vector3(-Math.sin(trainer.yaw), 0, -Math.cos(trainer.yaw));
      const right = new THREE.Vector3(Math.cos(trainer.yaw), 0, -Math.sin(trainer.yaw));
      const move = new THREE.Vector3();
      if (keys.w) move.add(forward);
      if (keys.s) move.sub(forward);
      if (keys.d) move.add(right);
      if (keys.a) move.sub(right);

      if (move.lengthSq() > 0) {
        move.normalize();
        const spd = keys.shift ? 54 : 36;
        trainer.x = clamp(trainer.x + move.x * spd * dt, -WORLD_HALF + 10, WORLD_HALF - 10);
        trainer.z = clamp(trainer.z + move.z * spd * dt, -WORLD_HALF + 10, WORLD_HALF - 10);
      }

      if (keys.space && trainer.onGround) {
        trainer.vy = 18;
        trainer.onGround = false;
      }
      trainer.vy -= 42 * dt;
      trainer.y += trainer.vy * dt;
      if (trainer.y <= 0) {
        trainer.y = 0;
        trainer.vy = 0;
        trainer.onGround = true;
      }

      trainerGroup.position.set(trainer.x, trainer.y, trainer.z);
      trainerGroup.rotation.y = trainer.yaw;

      // Follower Pokémon
      const fdx = trainer.x - follower.x;
      const fdz = trainer.z - follower.z;
      const fd = Math.hypot(fdx, fdz);
      if (fd > 6.5) {
        follower.x += (fdx / fd) * 34 * dt;
        follower.z += (fdz / fd) * 34 * dt;
      }
      followerMesh.position.set(follower.x, 1.2, follower.z);

      // Wild Pokémon wander
      for (const w of wildSpawns) {
        w.angle += (Math.random() - 0.5) * 1.5 * dt;
        w.x = clamp(w.x + Math.cos(w.angle) * 5 * dt, -WORLD_HALF + 20, WORLD_HALF - 20);
        w.z = clamp(w.z + Math.sin(w.angle) * 5 * dt, -WORLD_HALF + 20, WORLD_HALF - 20);
        w.mesh.position.set(w.x, 1.5, w.z);
        w.mesh.rotation.y += dt;
      }

      // 3rd-Person Overworld Camera
      const camDist = 24;
      camera.position.set(
        trainer.x + Math.sin(trainer.yaw) * camDist,
        trainer.y + 13,
        trainer.z + Math.cos(trainer.yaw) * camDist
      );
      camera.lookAt(trainer.x, trainer.y + 3, trainer.z);

      const biome =
        trainer.x < 0 && trainer.z < 0
          ? "EMERALD MEADOWS"
          : trainer.x < 0
            ? "AZURE LAKE"
            : trainer.z < 0
              ? "VOLCANIC RIDGE"
              : "ANCIENT RUINS";
      zoneTextEl.textContent = `3D WORLD — ${biome}`;
    } else {
      // 3D Raid Boss Arena
      const myMon = party[activePartyIdx];
      raidTimer -= dt;
      if (raidTimer <= 0) {
        endRaid(false);
        return;
      }
      zoneTextEl.textContent = `${activeRaid.name.toUpperCase()} (${Math.ceil(raidTimer)}s)`;

      for (let i = 0; i < 4; i++) playerArena.moveCds[i] = Math.max(0, playerArena.moveCds[i] - dt);
      if (playerArena.dashCd > 0) playerArena.dashCd -= dt;
      if (playerArena.megaTimer > 0) playerArena.megaTimer -= dt;

      if (playerArena.dashTimer > 0) {
        playerArena.dashTimer -= dt;
        playerArena.x += playerArena.dx * dt;
        playerArena.z += playerArena.dz * dt;
      } else {
        const mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
        const mz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
        const len = Math.hypot(mx, mz);
        if (len > 0) {
          const spd = myMon.spd * (playerArena.megaTimer > 0 ? 1.25 : 1.0);
          playerArena.x += (mx / len) * spd * dt;
          playerArena.z += (mz / len) * spd * dt;
        }
      }
      playerArena.x = clamp(playerArena.x, activeRaid.x - 45, activeRaid.x + 45);
      playerArena.z = clamp(playerArena.z, activeRaid.z - 45, activeRaid.z + 45);

      followerMesh.position.set(playerArena.x, playerArena.megaTimer > 0 ? 2.0 : 1.3, playerArena.z);
      followerMesh.scale.setScalar(playerArena.megaTimer > 0 ? 1.45 : 1.0);

      if (mouseDown) firePlayerMove(0);

      // Raid Boss Movement & Attacks
      bossArena.strafeTimer -= dt;
      if (bossArena.strafeTimer <= 0) {
        bossArena.strafeTimer = 0.9 + Math.random() * 1.0;
        bossArena.strafe = -bossArena.strafe;
      }
      const dx = playerArena.x - bossArena.x;
      const dz = playerArena.z - bossArena.z;
      const d = Math.max(1, Math.hypot(dx, dz));
      bossArena.x = clamp(bossArena.x + (-dz / d) * bossArena.strafe * 18 * dt, activeRaid.x - 36, activeRaid.x + 36);
      bossArena.z = clamp(bossArena.z + (dx / d) * 10 * dt, activeRaid.z - 36, activeRaid.z + 36);
      bossMesh.position.set(bossArena.x, 3.5, bossArena.z);
      bossMesh.rotation.y += dt * 0.8;

      bossArena.cd -= dt;
      if (bossArena.cd <= 0) {
        const mv = raidBoss.moves[Math.floor(Math.random() * raidBoss.moves.length)];
        bossArena.cd = mv.cd * 1.35;
        const ang = Math.atan2(dz, dx);
        const hex = TYPE_COLORS[mv.type]?.hex || 0xff7b72;
        const mesh = new THREE.Mesh(new THREE.SphereGeometry(mv.size * 1.2, 8, 8), new THREE.MeshBasicMaterial({ color: hex }));
        mesh.position.set(bossArena.x, 2.5, bossArena.z);
        scene.add(mesh);
        projectiles.push({
          fromPlayer: false,
          mesh,
          x: bossArena.x,
          z: bossArena.z,
          vx: Math.cos(ang) * mv.speed * 0.72,
          vz: Math.sin(ang) * mv.speed * 0.72,
          r: mv.size + 1.5,
          type: mv.type,
          dmg: Math.round((mv.dmg + raidBoss.atk * 0.32) * 0.8),
          life: 2.0,
        });
      }

      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        p.x += p.vx * dt;
        p.z += p.vz * dt;
        p.mesh.position.set(p.x, 2.2, p.z);
        p.life -= dt;
        let remove = p.life <= 0;

        if (!remove && p.fromPlayer && Math.hypot(p.x - bossArena.x, p.z - bossArena.z) < 4.5 + p.r) {
          remove = true;
          const eff = getEff(p.type, raidBoss.types);
          const dmg = Math.max(4, Math.round(p.dmg * eff));
          raidBoss.curHp = Math.max(0, raidBoss.curHp - dmg);
          playerArena.megaGauge = Math.min(100, playerArena.megaGauge + 14);
          sfx.hit();
          if (raidBoss.curHp <= 0) {
            endRaid(true);
            return;
          }
        } else if (!remove && !p.fromPlayer && playerArena.dashTimer <= 0 && Math.hypot(p.x - playerArena.x, p.z - playerArena.z) < 2.2 + p.r) {
          remove = true;
          const eff = getEff(p.type, myMon.types);
          const dmg = Math.max(3, Math.round(p.dmg * eff));
          myMon.curHp = Math.max(0, myMon.curHp - dmg);
          playerArena.megaGauge = Math.min(100, playerArena.megaGauge + 8);
          sfx.playerHurt();
          if (myMon.curHp <= 0) {
            const nextIdx = party.slice(0, 3).findIndex((m) => m.curHp > 0);
            if (nextIdx !== -1) {
              activePartyIdx = nextIdx;
              followerMesh.material.color.setHex(party[activePartyIdx].hex);
              followerMesh.material.emissive.setHex(party[activePartyIdx].hex);
              renderMoveBar();
              showBanner(`Go! ${party[activePartyIdx].name}!`, "#56d364", 2.0);
            } else {
              endRaid(false);
              return;
            }
          }
        }

        if (remove) {
          scene.remove(p.mesh);
          projectiles.splice(i, 1);
        }
      }

      camera.position.set(playerArena.x, 26, playerArena.z + 32);
      camera.lookAt((playerArena.x + bossArena.x) / 2, 2, (playerArena.z + bossArena.z) / 2);
    }

    updateHud();
  }

  function updateHud() {
    const myMon = party[activePartyIdx];
    yourLabelEl.textContent = `YOUR: ${myMon.icon} ${myMon.name.toUpperCase()} Lv.${myMon.level}`;
    hpFillEl.style.width = `${Math.max(0, (myMon.curHp / myMon.maxHp) * 100)}%`;
    hpTextEl.textContent = `${Math.ceil(myMon.curHp)} / ${myMon.maxHp}`;
    megaTextEl.textContent =
      playerArena.megaTimer > 0
        ? `MEGA ACTIVE (${playerArena.megaTimer.toFixed(1)}s)`
        : `MEGA/Z: ${Math.floor(playerArena.megaGauge)}% [F]`;
    ballsTextEl.textContent = `🔴 ${bag.poke_ball + bag.great_ball + bag.ultra_ball}`;
    dustTextEl.textContent = `✨ ${stardust}`;
    badgesTextEl.textContent = `BADGES: ${badges.size} / 3`;

    if (sceneMode === "raid" && raidBoss) {
      oppTitleEl.textContent = `RAID BOSS (TIER ${activeRaid.tier}): ${raidBoss.name.toUpperCase()} • CP ${activeRaid.cp}`;
      oppHpEl.style.width = `${Math.max(0, (raidBoss.curHp / raidBoss.maxHp) * 100)}%`;
      oppRemEl.textContent = `${Math.ceil(raidBoss.curHp)} / ${raidBoss.maxHp}`;
    }
  }

  const pkSync = createPartyPlayerSync("pk");
  const pkRemoteMeshes = new Map();

  function makePkNameSprite(text) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(13, 17, 23, 0.78)";
    g.beginPath();
    g.roundRect(12, 10, 232, 44, 14);
    g.fill();
    g.strokeStyle = "#f2cc60";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "bold 26px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(text || "Trainer").slice(0, 16), 128, 33);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(5.5, 1.4, 1);
    sp.position.set(0, 4.6, 0);
    return sp;
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    pkSync.sendState({ x: trainer.x, y: trainer.y, z: trainer.z, yaw: trainer.yaw, mode: sceneMode });
    const activePkIds = new Set();
    for (const rp of pkSync.getRemotePlayers()) {
      if (!Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
      activePkIds.add(rp.id);
      let entry = pkRemoteMeshes.get(rp.id);
      if (!entry) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.9, 1.6, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0xf2cc60, emissive: 0x78350f, emissiveIntensity: 0.45 })
        );
        body.position.y = 1.7;
        grp.add(body);
        grp.add(makePkNameSprite(rp.name));
        scene.add(grp);
        entry = { grp };
        pkRemoteMeshes.set(rp.id, entry);
      }
      entry.grp.visible = !rp.mode || rp.mode === sceneMode;
      entry.grp.position.set(rp.x, Number.isFinite(rp.y) ? rp.y : 0, rp.z);
      entry.grp.rotation.y = Number.isFinite(rp.yaw) ? rp.yaw : 0;
    }
    for (const [id, entry] of pkRemoteMeshes.entries()) {
      if (!activePkIds.has(id)) {
        scene.remove(entry.grp);
        pkRemoteMeshes.delete(id);
      }
    }
    renderer.render(scene, camera);
    animId = requestAnimationFrame(loop);
  }

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") keys.w = true;
    if (k === "s" || e.key === "ArrowDown") keys.s = true;
    if (k === "a" || e.key === "ArrowLeft") keys.a = true;
    if (k === "d" || e.key === "ArrowRight") keys.d = true;
    if (k === "q") keys.q = true;
    if (k === "shift") keys.shift = true;
    if (e.code === "Space") { e.preventDefault(); keys.space = true; }
    if (k === "e") interactNearby();

    if (k === "p") {
      modalOpen = partyModal.classList.contains("hidden");
      if (modalOpen) { renderPartyModal(); partyModal.classList.remove("hidden"); }
      else partyModal.classList.add("hidden");
    }
    if (k === "i") {
      modalOpen = bagModal.classList.contains("hidden");
      if (modalOpen) { renderBagModal(); bagModal.classList.remove("hidden"); }
      else bagModal.classList.add("hidden");
    }
    if (k === "l") {
      modalOpen = worldModal.classList.contains("hidden");
      if (modalOpen) { renderWorldModal(); worldModal.classList.remove("hidden"); }
      else worldModal.classList.add("hidden");
    }

    if (sceneMode === "raid" && !modalOpen) {
      if (e.code === "Space" && playerArena.dashCd <= 0) {
        const mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
        const mz = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
        const ang = mx !== 0 || mz !== 0 ? Math.atan2(mz, mx) : Math.atan2(bossArena.z - playerArena.z, bossArena.x - playerArena.x);
        playerArena.dx = Math.cos(ang) * 95;
        playerArena.dz = Math.sin(ang) * 95;
        playerArena.dashTimer = 0.14;
        playerArena.dashCd = 1.4;
        sfx.dash();
      }
      if (k === "f" && playerArena.megaGauge >= 100 && playerArena.megaTimer <= 0) {
        playerArena.megaGauge = 0;
        playerArena.megaTimer = 8.0;
        sfx.levelUp();
        showBanner("🌟 MEGA EVOLUTION + Z-MOVE ACTIVATED! (+45% DMG)", "#f2cc60", 2.5);
      }
      if (["1", "2", "3", "4"].includes(e.key)) firePlayerMove(Number(e.key) - 1);
      if (k === "z" && party[0]?.curHp > 0) { activePartyIdx = 0; renderMoveBar(); }
      if (k === "x" && party[1]?.curHp > 0) { activePartyIdx = 1; renderMoveBar(); }
      if (k === "c" && party[2]?.curHp > 0) { activePartyIdx = 2; renderMoveBar(); }
    }
  };

  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") keys.w = false;
    if (k === "s" || e.key === "ArrowDown") keys.s = false;
    if (k === "a" || e.key === "ArrowLeft") keys.a = false;
    if (k === "d" || e.key === "ArrowRight") keys.d = false;
    if (k === "q") keys.q = false;
    if (k === "shift") keys.shift = false;
    if (e.code === "Space") keys.space = false;
  };

  const onMouseMove = (e) => {
    if (document.pointerLockElement === renderer.domElement && sceneMode === "overworld") {
      trainer.yaw -= e.movementX * 0.0025;
    }
  };
  const onMouseDown = (e) => {
    if (modalOpen) return;
    if (e.button === 0 && e.target === renderer.domElement) {
      if (sceneMode === "overworld" && document.pointerLockElement !== renderer.domElement) {
        renderer.domElement.requestPointerLock?.();
      }
      mouseDown = true;
    }
  };
  const onMouseUp = () => (mouseDown = false);
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  const onPkAdminCmd = (ev) => {
    if (!isAdminAccount()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/maxgold" || cmd === "/god") {
      stardust += 50000;
      party.forEach((m) => (m.curHp = m.maxHp));
      showBanner("⚡ ADMIN: +50,000 Stardust & Full Heal!", "#f2cc60", 2.4);
    } else if (cmd === "/heal") {
      party.forEach((m) => (m.curHp = m.maxHp));
      showBanner("⚡ ADMIN: Party Fully Healed!", "#56d364", 2.0);
    } else if (cmd === "/tp_secret") {
      trainer.x = 730;
      trainer.z = 45;
      showBanner("⚡ ADMIN: Teleported to Secret Sydney Harbour Egg!", "#f2cc60", 2.5);
    }
  };
  window.addEventListener("eb-admin-cmd", onPkAdminCmd);

  function cleanup() {
    savePokemonProgress();
    clearInterval(pkSaveInterval);
    pkSync.destroy();
    if (animId) cancelAnimationFrame(animId);
    renderer.dispose();
    if (document.pointerLockElement) document.exitPointerLock();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("eb-admin-cmd", onPkAdminCmd);
    pkHud.classList.add("hidden");
    catchModal.classList.add("hidden");
    partyModal.classList.add("hidden");
    bagModal.classList.add("hidden");
    worldModal.classList.add("hidden");
    oppHudEl.classList.add("hidden");
    moveBarEl.classList.add("hidden");
    container.classList.add("hidden");
    container.innerHTML = "";
    canvas2d.classList.remove("hidden");
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("resize", onResize);

  partyBtn.onclick = () => { modalOpen = true; renderPartyModal(); partyModal.classList.remove("hidden"); };
  partyCloseBtn.onclick = () => { modalOpen = false; partyModal.classList.add("hidden"); };
  bagBtn.onclick = () => { modalOpen = true; renderBagModal(); bagModal.classList.remove("hidden"); };
  bagCloseBtn.onclick = () => { modalOpen = false; bagModal.classList.add("hidden"); };
  factsBtn.onclick = () => { modalOpen = true; renderWorldModal(); worldModal.classList.remove("hidden"); };
  worldCloseBtn.onclick = () => { modalOpen = false; worldModal.classList.add("hidden"); };
  exitBtn.onclick = () => { cleanup(); onBackToMenu(); };

  showBanner("EXPLORE THE 3D WORLD! CATCH POKÉMON, SPIN POKÉSTOPS & BATTLE RAID BOSSES!", "#f2cc60", 3.8);
  animId = requestAnimationFrame(loop);
  return cleanup;
}
