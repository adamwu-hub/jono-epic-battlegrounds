import { sfx } from "./audio.js";
import { loadLeaderboard } from "./leaderboard.js";
import { getPlayerProfile } from "./lobby.js";

const AVATAR_SAVE_PREFIX = "eb_avatar_v1_";

export const HAIR_COLORS = [
  { id: "hc_black", name: "Jet Black", color: "#1c1f24" },
  { id: "hc_brown", name: "Chestnut", color: "#5c3a21" },
  { id: "hc_blonde", name: "Golden", color: "#e9c46a" },
  { id: "hc_red", name: "Auburn", color: "#c8553d" },
  { id: "hc_blue", name: "Electric Blue", color: "#58a6ff" },
  { id: "hc_pink", name: "Sakura Pink", color: "#ff7eb3" },
  { id: "hc_white", name: "Silver", color: "#e6edf3" },
];

export const AVATAR_ITEMS = {
  skin: [
    { id: "skin_light", name: "Fair", color: "#fbdcc4", cost: 0 },
    { id: "skin_warm", name: "Warm Tan", color: "#e8b48a", cost: 0 },
    { id: "skin_olive", name: "Olive", color: "#c98f63", cost: 0 },
    { id: "skin_brown", name: "Rich Brown", color: "#8d5524", cost: 0 },
    { id: "skin_alien", name: "Cyber Mint", color: "#70e6c8", cost: 220 },
    { id: "skin_galaxy", name: "Starlight", color: "#b8a9ff", cost: 340 },
    { id: "skin_gold", name: "24K Gold", color: "#f2cc60", cost: 650 },
  ],
  hair: [
    { id: "hair_spiky", name: "Spiky Hair", icon: "💇", cost: 0 },
    { id: "hair_bob", name: "Classic Bob", icon: "🧑", cost: 0 },
    { id: "hair_curly", name: "Curly Afro", icon: "🧑‍🦱", cost: 75 },
    { id: "hair_ponytail", name: "High Ponytail", icon: "👧", cost: 95 },
    { id: "hair_mohawk", name: "Punk Mohawk", icon: "🤘", cost: 140 },
    { id: "hair_long", name: "Flowing Long", icon: "🧝", cost: 160 },
    { id: "hair_anime", name: "Anime Spikes", icon: "⚡", cost: 240 },
  ],
  hat: [
    { id: "hat_none", name: "No Hat", icon: "➖", cost: 0 },
    { id: "hat_cap", name: "Street Cap", icon: "🧢", color: "#1f6feb", cost: 110 },
    { id: "hat_beanie", name: "Cozy Beanie", icon: "🧶", color: "#e76f51", cost: 140 },
    { id: "hat_headphones", name: "Gamer Headset", icon: "🎧", color: "#39c5cf", cost: 220 },
    { id: "hat_ninja", name: "Ninja Headband", icon: "🥷", color: "#da3633", cost: 260 },
    { id: "hat_wizard", name: "Wizard Hat", icon: "🧙", color: "#6e40c9", cost: 360 },
    { id: "hat_crown", name: "Royal Crown", icon: "👑", color: "#f2cc60", cost: 520 },
    { id: "hat_halo", name: "Golden Halo", icon: "😇", color: "#ffe066", cost: 600 },
    { id: "hat_astro", name: "Astro Helmet", icon: "👩‍🚀", color: "#e6edf3", cost: 700 },
    { id: "hat_horns", name: "Dragon Horns", icon: "🐉", color: "#ff7b72", cost: 850 },
  ],
  outfit: [
    { id: "out_tee", name: "Starter Tee", icon: "👕", color: "#58a6ff", cost: 0 },
    { id: "out_hoodie", name: "Neon Hoodie", icon: "🧥", color: "#3fb950", cost: 120 },
    { id: "out_varsity", name: "Varsity Jacket", icon: "🎓", color: "#d29922", cost: 200 },
    { id: "out_cyber", name: "Cyber Jacket", icon: "⚡", color: "#39c5cf", cost: 300 },
    { id: "out_ninja", name: "Shadow Suit", icon: "🥷", color: "#30363d", cost: 400 },
    { id: "out_cape", name: "Royal Cape", icon: "🦸", color: "#da3633", cost: 550 },
    { id: "out_gold", name: "Golden Armor", icon: "🛡️", color: "#f2cc60", cost: 900 },
    { id: "out_galaxy", name: "Galaxy Suit", icon: "🌌", color: "#8957e5", cost: 1100 },
  ],
  face: [
    { id: "face_none", name: "Smile", icon: "😊", cost: 0 },
    { id: "face_blush", name: "Happy Blush", icon: "☺️", cost: 70 },
    { id: "face_shades", name: "Cool Shades", icon: "😎", cost: 150 },
    { id: "face_monocle", name: "Fancy Monocle", icon: "🧐", cost: 220 },
    { id: "face_whiskers", name: "Cat Whiskers", icon: "🐱", cost: 250 },
    { id: "face_visor", name: "Laser Visor", icon: "🤖", cost: 380 },
    { id: "face_stars", name: "Starry Eyes", icon: "🤩", cost: 450 },
  ],
  pet: [
    { id: "pet_none", name: "No Accessory", icon: "➖", cost: 0 },
    { id: "pet_duck", name: "Mini Duck", icon: "🦆", cost: 280 },
    { id: "pet_cat", name: "Shoulder Cat", icon: "🐱", cost: 320 },
    { id: "pet_jetpack", name: "Jetpack", icon: "🚀", cost: 420 },
    { id: "pet_ghost", name: "Friendly Ghost", icon: "👻", cost: 480 },
    { id: "pet_wings", name: "Angel Wings", icon: "🪽", cost: 680 },
    { id: "pet_dragon", name: "Baby Dragon", icon: "🐲", cost: 1000 },
  ],
  aura: [
    { id: "aura_none", name: "No Aura", icon: "➖", cost: 0 },
    { id: "aura_cyan", name: "Cyan Glow", icon: "💠", color: "#39c5cf", cost: 180 },
    { id: "aura_fire", name: "Flame Ring", icon: "🔥", color: "#ff7b72", cost: 350 },
    { id: "aura_gold", name: "Gold Sparkle", icon: "✨", color: "#f2cc60", cost: 500 },
    { id: "aura_rainbow", name: "Rainbow Aura", icon: "🌈", color: "#d2a8ff", cost: 950 },
  ],
  nametag: [
    { id: "tag_default", name: "Classic Blue", icon: "🏷️", badge: "", gradient: "", cost: 0 },
    { id: "tag_bronze", name: "Bronze", icon: "🥉", badge: "🥉", gradient: "linear-gradient(90deg,#cd7f32,#e6a15c)", cost: 100 },
    { id: "tag_silver", name: "Silver", icon: "🥈", badge: "🥈", gradient: "linear-gradient(90deg,#c9d1d9,#ffffff,#8b949e)", cost: 180 },
    { id: "tag_emerald", name: "Emerald", icon: "💚", badge: "💚", gradient: "linear-gradient(90deg,#3fb950,#56d364,#39c5cf)", cost: 260 },
    { id: "tag_gold", name: "Pure Gold", icon: "🥇", badge: "🥇", gradient: "linear-gradient(90deg,#ffe066,#f2cc60,#ffa657)", cost: 320 },
    { id: "tag_fire", name: "Flame", icon: "🔥", badge: "🔥", gradient: "linear-gradient(90deg,#ff5e7e,#ff7b72,#f2cc60)", cost: 380 },
    { id: "tag_cyber", name: "Cyber Neon", icon: "⚡", badge: "⚡", gradient: "linear-gradient(90deg,#39c5cf,#58a6ff,#d2a8ff)", cost: 450 },
    { id: "tag_rainbow", name: "Rainbow", icon: "🌈", badge: "🌈", gradient: "linear-gradient(90deg,#ff5e7e,#ffbe0b,#56d364,#58a6ff,#d2a8ff)", cost: 700 },
    { id: "tag_mythic", name: "Mythic Diamond", icon: "💎", badge: "💎", gradient: "linear-gradient(90deg,#a5f3fc,#79c0ff,#d2a8ff,#ff7eb3)", cost: 1000 },
  ],
};

function totalWins(lb) {
  return (lb.brWins || 0) + (lb.kartWins || 0) + (lb.gdClears || 0) + (lb.ctfWins || 0) + (lb.ekWins || 0);
}

const ACHIEVEMENTS = [
  { id: "ach_first_win", name: "First Victory", desc: "Win 1 game on the Leaderboard", reward: 30, check: (lb) => totalWins(lb) >= 1 },
  { id: "ach_3_wins", name: "Hat Trick", desc: "Win 3 total games", reward: 50, check: (lb) => totalWins(lb) >= 3 },
  { id: "ach_5_wins", name: "Rising Champion", desc: "Win 5 total games", reward: 80, check: (lb) => totalWins(lb) >= 5 },
  { id: "ach_10_wins", name: "Arena Veteran", desc: "Win 10 total games", reward: 140, check: (lb) => totalWins(lb) >= 10 },
  { id: "ach_25_wins", name: "Epic Legend", desc: "Win 25 total games", reward: 300, check: (lb) => totalWins(lb) >= 25 },
  { id: "ach_catov_5", name: "Duckov Rookie", desc: "Reach 5+ Most Kills in Catov", reward: 30, check: (lb) => (lb.catovMostKills || 0) >= 5 },
  { id: "ach_catov_15", name: "Catov Hunter", desc: "Reach 15+ Most Kills in Catov", reward: 65, check: (lb) => (lb.catovMostKills || 0) >= 15 },
  { id: "ach_catov_40", name: "Duckov Destroyer", desc: "Reach 40+ Most Kills in Catov", reward: 150, check: (lb) => (lb.catovMostKills || 0) >= 40 },
  { id: "ach_br_1", name: "Victory Royale", desc: "Win 1 Battle Royale 3D match", reward: 45, check: (lb) => (lb.brWins || 0) >= 1 },
  { id: "ach_br_5", name: "Storm Survivor", desc: "Win 5 Battle Royale 3D matches", reward: 140, check: (lb) => (lb.brWins || 0) >= 5 },
  { id: "ach_kart_1", name: "Pole Position", desc: "Get 1st Place in Kart 8", reward: 35, check: (lb) => (lb.kartWins || 0) >= 1 },
  { id: "ach_kart_5", name: "Drift Master", desc: "Win 5 Kart 8 races", reward: 120, check: (lb) => (lb.kartWins || 0) >= 5 },
  { id: "ach_gd_1", name: "Cube Jumper", desc: "Clear 1 Geometry Dash level", reward: 40, check: (lb) => (lb.gdClears || 0) >= 1 },
  { id: "ach_gd_5", name: "Rhythm Pro", desc: "Clear 5 Geometry Dash levels", reward: 130, check: (lb) => (lb.gdClears || 0) >= 5 },
  { id: "ach_ctf_1", name: "Flag Runner", desc: "Win 1 Capture the Flag 3D match", reward: 35, check: (lb) => (lb.ctfWins || 0) >= 1 },
  { id: "ach_ek_1", name: "Kitten Defuser", desc: "Win 1 Exploding Kittens match", reward: 40, check: (lb) => (lb.ekWins || 0) >= 1 },
  { id: "ach_ek_5", name: "Chaos Tactician", desc: "Win 5 Exploding Kittens matches", reward: 140, check: (lb) => (lb.ekWins || 0) >= 5 },
  { id: "ach_raiden_5", name: "Sky Ace", desc: "Reach Raiden Level 5+", reward: 60, check: (lb) => (lb.raidenMaxLevel || 0) >= 5 },
  { id: "ach_raiden_15", name: "Star Commander", desc: "Reach Raiden Level 15+", reward: 160, check: (lb) => (lb.raidenMaxLevel || 0) >= 15 },
  { id: "ach_pk_3", name: "Gym Challenger", desc: "Earn 3+ Pokémon Arena Badges", reward: 60, check: (lb) => (lb.pkBadges || 0) >= 3 },
  { id: "ach_pk_10", name: "Sydney Champion", desc: "Earn 10+ Pokémon Arena Badges", reward: 180, check: (lb) => (lb.pkBadges || 0) >= 10 },
  { id: "ach_fashion", name: "Fashionista", desc: "Own 15+ Avatar items", reward: 100, check: (_lb, st) => (st?.owned?.length || 0) >= 15 },
  { id: "ach_play_10m", name: "Dedicated Gamer", desc: "Play for 10+ minutes", reward: 75, check: (_lb, st) => (st?.playSeconds || 0) >= 600 },
];

function getSaveKey() {
  const uname = (getPlayerProfile().username || "player").toLowerCase();
  return `${AVATAR_SAVE_PREFIX}${uname}`;
}

export function loadAvatarState() {
  const defaults = {
    coins: 25,
    playSeconds: 0,
    equipped: {
      skin: "skin_light",
      hair: "hair_spiky",
      hairColor: "#1c1f24",
      hat: "hat_none",
      outfit: "out_tee",
      face: "face_none",
      pet: "pet_none",
      aura: "aura_none",
      nametag: "tag_default",
    },
    owned: ["skin_light", "skin_warm", "skin_olive", "skin_brown", "hair_spiky", "hair_bob", "hat_none", "out_tee", "face_none", "pet_none", "aura_none", "tag_default"],
    claimedAchievements: [],
  };
  try {
    const raw = localStorage.getItem(getSaveKey());
    if (raw) {
      const p = JSON.parse(raw);
      return {
        coins: Number.isFinite(p.coins) ? p.coins : defaults.coins,
        playSeconds: Number.isFinite(p.playSeconds) ? p.playSeconds : 0,
        equipped: { ...defaults.equipped, ...(p.equipped || {}) },
        owned: Array.isArray(p.owned) ? [...new Set([...defaults.owned, ...p.owned])] : defaults.owned,
        claimedAchievements: Array.isArray(p.claimedAchievements) ? p.claimedAchievements : [],
      };
    }
  } catch {}
  return defaults;
}

export function saveAvatarState(st) {
  try {
    localStorage.setItem(getSaveKey(), JSON.stringify(st));
  } catch {}
  refreshAvatarUi(st);
}

export function getEpicCoins() {
  return loadAvatarState().coins;
}

export function addEpicCoins(amount) {
  if (!Number.isFinite(amount) || amount === 0) return getEpicCoins();
  const st = loadAvatarState();
  st.coins = Math.max(0, Math.round(st.coins + amount));
  saveAvatarState(st);
  return st.coins;
}

export function refreshAvatarUi(stVal = null) {
  const st = stVal || loadAvatarState();
  const startBadge = document.getElementById("start-coins-badge");
  const modalBadge = document.getElementById("avatar-coins-val");
  if (startBadge) startBadge.textContent = `🪙 ${st.coins}`;
  if (modalBadge) modalBadge.textContent = `🪙 ${st.coins}`;
  const miniCanvas = document.getElementById("start-avatar-mini");
  if (miniCanvas) drawAvatarCanvas(miniCanvas, st.equipped);
}

export function drawAvatarCanvas(canvas, cfg) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.65);
  bg.addColorStop(0, "rgba(88,166,255,0.25)");
  bg.addColorStop(1, "rgba(13,17,23,0.95)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  const sx = w / 168;
  const sy = h / 190;
  ctx.scale(sx, sy);

  const skinItem = AVATAR_ITEMS.skin.find((i) => i.id === cfg.skin) || AVATAR_ITEMS.skin[0];
  const outfitItem = AVATAR_ITEMS.outfit.find((i) => i.id === cfg.outfit) || AVATAR_ITEMS.outfit[0];
  const hairCol = cfg.hairColor || "#1c1f24";
  const cx = 84;

  // Aura ring
  if (cfg.aura && cfg.aura !== "aura_none") {
    const auraItem = AVATAR_ITEMS.aura.find((i) => i.id === cfg.aura);
    ctx.save();
    ctx.strokeStyle = cfg.aura === "aura_rainbow" ? "#d2a8ff" : (auraItem?.color || "#39c5cf");
    ctx.lineWidth = 4;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(cx, 96, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Back accessories
  if (cfg.pet === "pet_wings") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(cx - 42, 118, 24, 13, -0.45, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, 118, 24, 13, 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.pet === "pet_jetpack") {
    ctx.fillStyle = "#8b949e";
    ctx.fillRect(cx - 32, 106, 12, 34);
    ctx.fillRect(cx + 20, 106, 12, 34);
    ctx.fillStyle = "#ffa657";
    ctx.beginPath(); ctx.moveTo(cx - 30, 142); ctx.lineTo(cx - 22, 142); ctx.lineTo(cx - 26, 158); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 22, 142); ctx.lineTo(cx + 30, 142); ctx.lineTo(cx + 26, 158); ctx.fill();
  }
  if (cfg.outfit === "out_cape") {
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath();
    ctx.moveTo(cx - 28, 104); ctx.lineTo(cx + 28, 104);
    ctx.lineTo(cx + 44, 180); ctx.lineTo(cx - 44, 180);
    ctx.closePath();
    ctx.fill();
  }

  // Long / Ponytail back hair layer (behind head)
  if (cfg.hair === "hair_long") {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.roundRect(cx - 32, 60, 64, 68, 16);
    ctx.fill();
  } else if (cfg.hair === "hair_ponytail") {
    ctx.fillStyle = hairCol;
    ctx.beginPath();
    ctx.ellipse(cx + 28, 66, 12, 26, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torso / Outfit
  ctx.fillStyle = outfitItem.color;
  ctx.beginPath();
  ctx.roundRect(cx - 30, 106, 60, 64, 14);
  ctx.fill();
  if (cfg.outfit === "out_gold" || cfg.outfit === "out_galaxy") {
    ctx.strokeStyle = cfg.outfit === "out_gold" ? "#fff3b0" : "#d2a8ff";
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (cfg.outfit === "out_cyber") {
    ctx.strokeStyle = "#39c5cf";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 14, 114); ctx.lineTo(cx, 138); ctx.lineTo(cx + 14, 114);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = skinItem.color;
  ctx.beginPath();
  ctx.arc(cx, 70, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Face
  if (cfg.face === "face_shades") {
    ctx.fillStyle = "#111827";
    ctx.fillRect(cx - 20, 62, 17, 10);
    ctx.fillRect(cx + 3, 62, 17, 10);
    ctx.fillRect(cx - 3, 65, 6, 3);
  } else if (cfg.face === "face_visor") {
    ctx.fillStyle = "#39c5cf";
    ctx.beginPath();
    ctx.roundRect(cx - 21, 61, 42, 10, 4);
    ctx.fill();
  } else if (cfg.face === "face_stars") {
    ctx.fillStyle = "#f2cc60";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", cx - 10, 71);
    ctx.fillText("★", cx + 10, 71);
  } else {
    ctx.fillStyle = "#0d1117";
    ctx.beginPath();
    ctx.arc(cx - 9, 67, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 9, 67, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (cfg.face === "face_monocle") {
      ctx.strokeStyle = "#f2cc60";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 9, 67, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (cfg.face === "face_blush") {
    ctx.fillStyle = "rgba(255,123,114,0.55)";
    ctx.beginPath();
    ctx.arc(cx - 16, 74, 4.5, 0, Math.PI * 2);
    ctx.arc(cx + 16, 74, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.face === "face_whiskers") {
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - 23, 71); ctx.lineTo(cx - 12, 73);
    ctx.moveTo(cx - 23, 76); ctx.lineTo(cx - 12, 76);
    ctx.moveTo(cx + 23, 71); ctx.lineTo(cx + 12, 73);
    ctx.moveTo(cx + 23, 76); ctx.lineTo(cx + 12, 76);
    ctx.stroke();
  }
  ctx.strokeStyle = "#0d1117";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, 77, 8, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Hair (always visible on head!)
  ctx.fillStyle = hairCol;
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 1.5;
  if (cfg.hair === "hair_spiky" || cfg.hair === "hair_anime") {
    const spikeH = cfg.hair === "hair_anime" ? 16 : 24;
    ctx.beginPath();
    ctx.moveTo(cx - 27, 56);
    ctx.lineTo(cx - 20, spikeH + 6);
    ctx.lineTo(cx - 8, 44);
    ctx.lineTo(cx, spikeH);
    ctx.lineTo(cx + 10, 44);
    ctx.lineTo(cx + 22, spikeH + 6);
    ctx.lineTo(cx + 27, 56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.hair === "hair_bob" || cfg.hair === "hair_long") {
    ctx.beginPath();
    ctx.arc(cx, 58, 30, Math.PI, 0);
    ctx.fill();
  } else if (cfg.hair === "hair_curly") {
    for (const [ox, oy, r] of [[-18, 44, 13], [0, 38, 15], [18, 44, 13], [-24, 56, 11], [24, 56, 11]]) {
      ctx.beginPath();
      ctx.arc(cx + ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (cfg.hair === "hair_mohawk") {
    ctx.beginPath();
    ctx.roundRect(cx - 7, 20, 14, 28, 6);
    ctx.fill();
  } else if (cfg.hair === "hair_ponytail") {
    ctx.beginPath();
    ctx.arc(cx, 56, 28, Math.PI, 0);
    ctx.fill();
  }

  // Hat / Headgear (layered cleanly on top of hair!)
  const hat = cfg.hat || "hat_none";
  if (hat === "hat_cap") {
    ctx.fillStyle = "#1f6feb";
    ctx.beginPath(); ctx.arc(cx, 50, 28, Math.PI, 0); ctx.fill();
    ctx.fillRect(cx - 4, 46, 36, 6);
  } else if (hat === "hat_beanie") {
    ctx.fillStyle = "#e76f51";
    ctx.beginPath(); ctx.arc(cx, 50, 28, Math.PI, 0); ctx.fill();
    ctx.beginPath(); ctx.arc(cx, 20, 6, 0, Math.PI * 2); ctx.fill();
  } else if (hat === "hat_headphones") {
    ctx.strokeStyle = "#39c5cf";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, 66, 31, Math.PI, 0); ctx.stroke();
    ctx.fillStyle = "#111827";
    ctx.fillRect(cx - 35, 58, 9, 18);
    ctx.fillRect(cx + 26, 58, 9, 18);
  } else if (hat === "hat_ninja") {
    ctx.fillStyle = "#da3633";
    ctx.fillRect(cx - 28, 48, 56, 8);
    ctx.fillStyle = "#8b949e";
    ctx.fillRect(cx - 10, 49, 20, 6);
  } else if (hat === "hat_wizard") {
    ctx.fillStyle = "#6e40c9";
    ctx.beginPath(); ctx.moveTo(cx - 34, 48); ctx.lineTo(cx + 34, 48); ctx.lineTo(cx, 6); ctx.closePath(); ctx.fill();
  } else if (hat === "hat_crown") {
    ctx.fillStyle = "#f2cc60";
    ctx.beginPath();
    ctx.moveTo(cx - 20, 44); ctx.lineTo(cx - 20, 22); ctx.lineTo(cx - 8, 34);
    ctx.lineTo(cx, 18); ctx.lineTo(cx + 8, 34); ctx.lineTo(cx + 20, 22); ctx.lineTo(cx + 20, 44);
    ctx.closePath(); ctx.fill();
  } else if (hat === "hat_halo") {
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(cx, 24, 22, 6, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (hat === "hat_astro") {
    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 3;
    ctx.fillStyle = "rgba(121,192,255,0.22)";
    ctx.beginPath(); ctx.arc(cx, 70, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (hat === "hat_horns") {
    ctx.fillStyle = "#ff7b72";
    ctx.beginPath(); ctx.moveTo(cx - 18, 44); ctx.lineTo(cx - 28, 16); ctx.lineTo(cx - 8, 40); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 18, 44); ctx.lineTo(cx + 28, 16); ctx.lineTo(cx + 8, 40); ctx.fill();
  }

  // Floating Pets
  if (cfg.pet === "pet_duck" || cfg.pet === "pet_dragon" || cfg.pet === "pet_cat" || cfg.pet === "pet_ghost") {
    const emoji = cfg.pet === "pet_duck" ? "🦆" : cfg.pet === "pet_dragon" ? "🐲" : cfg.pet === "pet_cat" ? "🐱" : "👻";
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(emoji, cx + 46, 80);
  }
  ctx.restore();
}

export function initAvatarStudio() {
  const openBtn = document.getElementById("start-avatar-btn");
  const modal = document.getElementById("avatar-modal");
  const closeBtn = document.getElementById("avatar-close-btn");
  const canvas = document.getElementById("avatar-preview-canvas");
  const listEl = document.getElementById("avatar-items-list");
  const tabsEl = document.getElementById("avatar-tabs");
  if (!openBtn || !modal) return;

  refreshAvatarUi();
  let activeTab = "hair";

  function render() {
    const st = loadAvatarState();
    refreshAvatarUi(st);
    drawAvatarCanvas(canvas, st.equipped);

    tabsEl.querySelectorAll("[data-avtab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.avtab === activeTab);
    });

    listEl.innerHTML = "";
    if (activeTab === "achievements") {
      const lb = loadLeaderboard();
      ACHIEVEMENTS.forEach((ach) => {
        const done = ach.check(lb, st);
        const claimed = st.claimedAchievements.includes(ach.id);
        const card = document.createElement("div");
        card.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;grid-column:span 2;";
        card.innerHTML = `
          <div>
            <strong style="color:${done ? "#56d364" : "#e6edf3"};font-size:12px;">🏆 ${ach.name}</strong>
            <div style="font-size:11px;color:#8b949e;">${ach.desc}</div>
          </div>
        `;
        const btn = document.createElement("button");
        btn.className = "mini-btn";
        btn.disabled = !done || claimed;
        btn.textContent = claimed ? "Claimed" : done ? `Claim +${ach.reward} 🪙` : `Locked (+${ach.reward} 🪙)`;
        btn.style.borderColor = done && !claimed ? "#f2cc60" : "";
        btn.style.color = done && !claimed ? "#f2cc60" : "";
        btn.onclick = () => {
          if (!done || claimed) return;
          st.claimedAchievements.push(ach.id);
          st.coins += ach.reward;
          saveAvatarState(st);
          sfx.levelUp();
          render();
        };
        card.appendChild(btn);
        listEl.appendChild(card);
      });
      return;
    }

    if (activeTab === "hair") {
      const colorBar = document.createElement("div");
      colorBar.style.cssText = "grid-column:1/-1;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;background:rgba(255,255,255,0.04);padding:6px 8px;border-radius:8px;";
      colorBar.innerHTML = `<span style="font-size:11px;color:#79c0ff;font-weight:700;">Hair Color:</span>`;
      HAIR_COLORS.forEach((hc) => {
        const sw = document.createElement("button");
        sw.type = "button";
        sw.title = hc.name;
        sw.style.cssText = `width:22px;height:22px;border-radius:50%;background:${hc.color};border:${st.equipped.hairColor === hc.color ? "3px solid #ffffff" : "1px solid #30363d"};cursor:pointer;`;
        sw.onclick = () => {
          st.equipped.hairColor = hc.color;
          saveAvatarState(st);
          sfx.pickup();
          render();
        };
        colorBar.appendChild(sw);
      });
      listEl.appendChild(colorBar);
    }

    const items = AVATAR_ITEMS[activeTab] || [];
    items.forEach((item) => {
      const owned = st.owned.includes(item.id);
      const equipped = st.equipped[activeTab] === item.id;
      const card = document.createElement("div");
      card.style.cssText = `background:rgba(255,255,255,0.04);border:2px solid ${equipped ? "#56d364" : owned ? "rgba(121,192,255,0.35)" : "rgba(255,255,255,0.12)"};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;`;
      const swatch = item.color && activeTab === "skin"
        ? `<span style="width:24px;height:24px;border-radius:50%;background:${item.color};display:inline-block;border:1px solid #fff;"></span>`
        : activeTab === "nametag"
        ? `<span style="font-size:13px;font-weight:900;${item.gradient ? `background:${item.gradient};-webkit-background-clip:text;background-clip:text;color:transparent;` : "color:#79c0ff;"}">${item.badge ? item.badge + " " : ""}${item.name}</span>`
        : `<span style="font-size:22px;">${item.icon || "✨"}</span>`;
      card.innerHTML = activeTab === "nametag"
        ? `${swatch}<span style="font-size:10px;color:#8b949e;">Name Tag</span>`
        : `${swatch}<strong style="font-size:12px;color:#e6edf3;">${item.name}</strong>`;
      const applyEquip = () => {
        st.equipped[activeTab] = item.id;
        saveAvatarState(st);
        if (activeTab === "nametag") {
          const tagObj = item.gradient ? { badge: item.badge, gradient: item.gradient } : null;
          window.dispatchEvent(new CustomEvent("eb-nametag-changed", { detail: { tag: tagObj } }));
        }
      };
      const btn = document.createElement("button");
      btn.className = "mini-btn";
      if (equipped) {
        btn.textContent = "Equipped";
        btn.disabled = true;
        btn.style.color = "#56d364";
      } else if (owned) {
        btn.textContent = "Wear";
        btn.style.borderColor = "#58a6ff";
        btn.onclick = () => {
          applyEquip();
          sfx.pickup();
          render();
        };
      } else {
        btn.textContent = `Buy (${item.cost} 🪙)`;
        btn.disabled = st.coins < item.cost;
        btn.style.borderColor = "#f2cc60";
        btn.style.color = "#f2cc60";
        btn.onclick = () => {
          if (st.coins < item.cost) return;
          st.coins -= item.cost;
          st.owned.push(item.id);
          applyEquip();
          sfx.levelUp();
          render();
        };
      }
      card.appendChild(btn);
      listEl.appendChild(card);
    });
  }

  tabsEl.querySelectorAll("[data-avtab]").forEach((btn) => {
    btn.onclick = () => {
      activeTab = btn.dataset.avtab;
      render();
    };
  });

  openBtn.onclick = () => {
    render();
    modal.classList.remove("hidden");
  };
  closeBtn.onclick = () => modal.classList.add("hidden");

  // Track playing time & award +4 Epic Coins per minute of active play
  setInterval(() => {
    const startScreen = document.getElementById("start-screen");
    if (startScreen && startScreen.classList.contains("hidden")) {
      const st = loadAvatarState();
      st.playSeconds = (st.playSeconds || 0) + 30;
      if (st.playSeconds % 60 === 0) st.coins += 4;
      saveAvatarState(st);
    }
  }, 30000);
}
