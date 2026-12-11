export const BACKPACKS = {
  basic: { id: "basic", name: "Basic Backpack", slots: 15, weightBonus: 0, color: "#8b949e" },
  field: { id: "field", name: "Field Backpack", slots: 20, weightBonus: 10, color: "#3fb950" },
  tactical: { id: "tactical", name: "Tactical Pack", slots: 24, weightBonus: 18, color: "#58a6ff" },
  heavy: { id: "heavy", name: "Heavy Rucksack", slots: 30, weightBonus: 28, color: "#d2a8ff" },
};

export const MELEE_WEAPONS = {
  knife: { id: "knife", name: "Combat Knife", damage: 36, range: 62, cooldown: 0.4, weight: 0.5, color: "#8b949e" },
  crowbar: { id: "crowbar", name: "Crowbar", damage: 55, range: 72, cooldown: 0.48, weight: 1.6, color: "#f2cc60" },
  machete: { id: "machete", name: "Machete", damage: 72, range: 76, cooldown: 0.42, weight: 1.2, color: "#58a6ff" },
  katana: { id: "katana", name: "Cyber Katana", damage: 105, range: 90, cooldown: 0.34, weight: 1.4, color: "#d2a8ff" },
  master_sword: { id: "master_sword", name: "Master Blade", damage: 160, range: 98, cooldown: 0.28, weight: 1.0, color: "#79c0ff", firesBeam: true },
};

export const HEADGEAR = {
  cap: { id: "cap", name: "Scout Cap", defense: 0.1, weight: 0.4, color: "#8b949e" },
  helmet: { id: "helmet", name: "Tactical Helmet", defense: 0.22, weight: 1.3, color: "#58a6ff" },
  altyn: { id: "altyn", name: "Altyn Helmet", defense: 0.34, weight: 2.4, color: "#d2a8ff" },
};

export const ARMOR = {
  vest: { id: "vest", name: "Light Vest", defense: 0.15, weight: 2.2, color: "#3fb950" },
  plate: { id: "plate", name: "Plate Carrier", defense: 0.28, weight: 4.5, color: "#58a6ff" },
  juggernaut: { id: "juggernaut", name: "Juggernaut Armor", defense: 0.42, weight: 7.5, color: "#ff7b72" },
};

export const HEALING_ITEMS = {
  coke: { id: "coke", name: "Coke", heal: 22, speedBoost: 5.0, weight: 0.4, color: "#ff7b72" },
  bandage: { id: "bandage", name: "Bandage", heal: 32, speedBoost: 0, weight: 0.3, color: "#a5d6ff" },
  medkit: { id: "medkit", name: "Medkit", heal: 65, speedBoost: 0, weight: 1.0, color: "#3fb950" },
};

export const WEAPON_PARTS = {
  heavy_barrel: { id: "heavy_barrel", name: "Heavy Barrel", slot: "barrel", dmgMult: 0.2, speedMult: 0.15, spreadMult: 0, rateMult: 0, magMult: 0, weight: 0.7, color: "#ffa657" },
  long_barrel: { id: "long_barrel", name: "Extended Barrel", slot: "barrel", dmgMult: 0.1, speedMult: 0.3, spreadMult: -0.25, rateMult: 0, magMult: 0, weight: 0.8, color: "#58a6ff" },
  suppressor: { id: "suppressor", name: "Suppressor Barrel", slot: "barrel", dmgMult: 0.15, speedMult: 0.1, spreadMult: -0.35, rateMult: 0, magMult: 0, weight: 0.6, color: "#3fb950" },
  red_dot: { id: "red_dot", name: "Red Dot Sight", slot: "optic", dmgMult: 0, speedMult: 0, spreadMult: -0.3, rateMult: 0.08, magMult: 0, weight: 0.3, color: "#ff7b72" },
  acog: { id: "acog", name: "ACOG Scope", slot: "optic", dmgMult: 0.12, speedMult: 0.15, spreadMult: -0.45, rateMult: 0, magMult: 0, weight: 0.5, color: "#d2a8ff" },
  grip: { id: "grip", name: "Tactical Grip", slot: "grip", dmgMult: 0, speedMult: 0, spreadMult: -0.2, rateMult: 0.18, magMult: 0, weight: 0.4, color: "#f2cc60" },
  ext_mag: { id: "ext_mag", name: "Extended Mag", slot: "mag", dmgMult: 0, speedMult: 0, spreadMult: 0, rateMult: 0, magMult: 0.45, weight: 0.6, color: "#79c0ff" },
};

export function getWeaponWeight(w) {
  if (!w) return 1.5;
  if (w.weight) return w.weight;
  const catWeights = {
    Pistol: 1.2, SMG: 2.4, Shotgun: 3.6, Rifle: 3.8, DMR: 4.4,
    Sniper: 5.5, LMG: 6.8, Energy: 4.5, Explosive: 6.2,
  };
  return catWeights[w.category] || 3.0;
}

export const AMMO_TYPES = {
  "9mm": { id: "9mm", name: "9mm", color: "#58a6ff", dropAmount: 24 },
  "12ga": { id: "12ga", name: "12-Gauge", color: "#ffa657", dropAmount: 10 },
  rifle: { id: "rifle", name: "Rifle 5.56/7.62", color: "#3fb950", dropAmount: 24 },
  heavy: { id: "heavy", name: "Heavy .338", color: "#d2a8ff", dropAmount: 10 },
  special: { id: "special", name: "Energy / Explosive", color: "#ff7b72", dropAmount: 6 },
};

export const AMMO_ORDER = Object.keys(AMMO_TYPES);

export const AREA1_WEAPONS = {
  makarov: {
    id: "makarov", name: "Makarov", category: "Pistol", area: 1, ammoType: "9mm",
    damage: 20, fireRate: 0.28, bulletSpeed: 680, pellets: 1, spread: 0.04,
    magSize: 8, reloadTime: 1.0, color: "#8b949e", bulletRadius: 4, explosiveRadius: 0, barrelLen: 20,
  },
  glock: {
    id: "glock", name: "Glock 19", category: "Pistol", area: 1, ammoType: "9mm",
    damage: 22, fireRate: 0.2, bulletSpeed: 740, pellets: 1, spread: 0.03,
    magSize: 15, reloadTime: 0.95, color: "#58a6ff", bulletRadius: 4.2, explosiveRadius: 0, barrelLen: 21,
  },
  revolver: {
    id: "revolver", name: "Magnum .357", category: "Pistol", area: 1, ammoType: "heavy",
    damage: 46, fireRate: 0.48, bulletSpeed: 860, pellets: 1, spread: 0.015,
    magSize: 6, reloadTime: 1.35, color: "#f2cc60", bulletRadius: 5, explosiveRadius: 0, barrelLen: 24,
  },
  uzi: {
    id: "uzi", name: "Micro Uzi", category: "SMG", area: 1, ammoType: "9mm",
    damage: 13, fireRate: 0.08, bulletSpeed: 720, pellets: 1, spread: 0.12,
    magSize: 32, reloadTime: 1.25, color: "#e3b341", bulletRadius: 3.5, explosiveRadius: 0, barrelLen: 22,
  },
  mp5: {
    id: "mp5", name: "MP5", category: "SMG", area: 1, ammoType: "9mm",
    damage: 17, fireRate: 0.1, bulletSpeed: 780, pellets: 1, spread: 0.07,
    magSize: 30, reloadTime: 1.2, color: "#79c0ff", bulletRadius: 3.8, explosiveRadius: 0, barrelLen: 25,
  },
  p90: {
    id: "p90", name: "P90", category: "SMG", area: 1, ammoType: "9mm",
    damage: 16, fireRate: 0.085, bulletSpeed: 820, pellets: 1, spread: 0.06,
    magSize: 50, reloadTime: 1.55, color: "#56d364", bulletRadius: 3.8, explosiveRadius: 0, barrelLen: 24,
  },
  pump_shotgun: {
    id: "pump_shotgun", name: "Pump Shotgun", category: "Shotgun", area: 1, ammoType: "12ga",
    damage: 16, fireRate: 0.72, bulletSpeed: 660, pellets: 6, spread: 0.25,
    magSize: 6, reloadTime: 1.5, color: "#ffa657", bulletRadius: 3.8, explosiveRadius: 0, barrelLen: 28,
  },
  auto_shotgun: {
    id: "auto_shotgun", name: "Saiga-12", category: "Shotgun", area: 1, ammoType: "12ga",
    damage: 14, fireRate: 0.34, bulletSpeed: 680, pellets: 5, spread: 0.28,
    magSize: 10, reloadTime: 1.7, color: "#ff7b72", bulletRadius: 3.8, explosiveRadius: 0, barrelLen: 28,
  },
  ak47: {
    id: "ak47", name: "AK-47", category: "Rifle", area: 1, ammoType: "rifle",
    damage: 30, fireRate: 0.15, bulletSpeed: 880, pellets: 1, spread: 0.055,
    magSize: 30, reloadTime: 1.45, color: "#d29922", bulletRadius: 4.5, explosiveRadius: 0, barrelLen: 30,
  },
  m4a1: {
    id: "m4a1", name: "M4A1", category: "Rifle", area: 1, ammoType: "rifle",
    damage: 26, fireRate: 0.12, bulletSpeed: 920, pellets: 1, spread: 0.035,
    magSize: 30, reloadTime: 1.3, color: "#3fb950", bulletRadius: 4.2, explosiveRadius: 0, barrelLen: 30,
  },
  scar: {
    id: "scar", name: "SCAR-H", category: "Rifle", area: 1, ammoType: "rifle",
    damage: 36, fireRate: 0.17, bulletSpeed: 950, pellets: 1, spread: 0.03,
    magSize: 20, reloadTime: 1.4, color: "#f2cc60", bulletRadius: 4.8, explosiveRadius: 0, barrelLen: 31,
  },
  dmr: {
    id: "dmr", name: "SKS Marksman", category: "DMR", area: 1, ammoType: "heavy",
    damage: 54, fireRate: 0.38, bulletSpeed: 1120, pellets: 1, spread: 0.012,
    magSize: 10, reloadTime: 1.4, color: "#a5d6ff", bulletRadius: 4.8, explosiveRadius: 0, barrelLen: 33,
  },
  sniper: {
    id: "sniper", name: "Mosin Sniper", category: "Sniper", area: 1, ammoType: "heavy",
    damage: 95, fireRate: 0.92, bulletSpeed: 1380, pellets: 1, spread: 0.004,
    magSize: 5, reloadTime: 1.75, color: "#d2a8ff", bulletRadius: 5, explosiveRadius: 0, barrelLen: 37,
  },
  lmg: {
    id: "lmg", name: "RPK LMG", category: "LMG", area: 1, ammoType: "rifle",
    damage: 25, fireRate: 0.11, bulletSpeed: 870, pellets: 1, spread: 0.075,
    magSize: 60, reloadTime: 2.1, color: "#ffa198", bulletRadius: 4.5, explosiveRadius: 0, barrelLen: 33,
  },
  launcher: {
    id: "launcher", name: "GL-40 Launcher", category: "Explosive", area: 1, ammoType: "special",
    damage: 80, fireRate: 1.05, bulletSpeed: 560, pellets: 1, spread: 0.02,
    magSize: 4, reloadTime: 1.9, color: "#f85149", bulletRadius: 7, explosiveRadius: 95, barrelLen: 27,
  },
};

export const AREA2_WEAPONS = {
  deagle: {
    id: "deagle", name: "Desert Eagle", category: "Pistol", area: 2, ammoType: "heavy",
    damage: 64, fireRate: 0.36, bulletSpeed: 980, pellets: 1, spread: 0.015,
    magSize: 7, reloadTime: 1.2, color: "#f2cc60", bulletRadius: 5.5, explosiveRadius: 0, barrelLen: 25,
  },
  vector: {
    id: "vector", name: "KRISS Vector", category: "SMG", area: 2, ammoType: "9mm",
    damage: 22, fireRate: 0.065, bulletSpeed: 860, pellets: 1, spread: 0.055,
    magSize: 35, reloadTime: 1.1, color: "#79c0ff", bulletRadius: 4, explosiveRadius: 0, barrelLen: 25,
  },
  bizon: {
    id: "bizon", name: "PP-19 Bizon", category: "SMG", area: 2, ammoType: "9mm",
    damage: 21, fireRate: 0.085, bulletSpeed: 840, pellets: 1, spread: 0.06,
    magSize: 64, reloadTime: 1.5, color: "#56d364", bulletRadius: 4, explosiveRadius: 0, barrelLen: 26,
  },
  spas12: {
    id: "spas12", name: "SPAS-12", category: "Shotgun", area: 2, ammoType: "12ga",
    damage: 22, fireRate: 0.45, bulletSpeed: 760, pellets: 7, spread: 0.22,
    magSize: 8, reloadTime: 1.45, color: "#ffa657", bulletRadius: 4.2, explosiveRadius: 0, barrelLen: 29,
  },
  aa12: {
    id: "aa12", name: "AA-12 Auto", category: "Shotgun", area: 2, ammoType: "12ga",
    damage: 19, fireRate: 0.22, bulletSpeed: 740, pellets: 6, spread: 0.26,
    magSize: 20, reloadTime: 1.75, color: "#ff7b72", bulletRadius: 4.2, explosiveRadius: 0, barrelLen: 30,
  },
  ak12: {
    id: "ak12", name: "AK-12", category: "Rifle", area: 2, ammoType: "rifle",
    damage: 38, fireRate: 0.12, bulletSpeed: 980, pellets: 1, spread: 0.035,
    magSize: 30, reloadTime: 1.25, color: "#e3b341", bulletRadius: 4.6, explosiveRadius: 0, barrelLen: 31,
  },
  hk416: {
    id: "hk416", name: "HK416", category: "Rifle", area: 2, ammoType: "rifle",
    damage: 35, fireRate: 0.105, bulletSpeed: 1020, pellets: 1, spread: 0.025,
    magSize: 30, reloadTime: 1.15, color: "#3fb950", bulletRadius: 4.5, explosiveRadius: 0, barrelLen: 31,
  },
  fal: {
    id: "fal", name: "FN FAL", category: "Rifle", area: 2, ammoType: "rifle",
    damage: 48, fireRate: 0.16, bulletSpeed: 1060, pellets: 1, spread: 0.028,
    magSize: 20, reloadTime: 1.35, color: "#d29922", bulletRadius: 5, explosiveRadius: 0, barrelLen: 33,
  },
  aug: {
    id: "aug", name: "AUG A3", category: "Rifle", area: 2, ammoType: "rifle",
    damage: 36, fireRate: 0.11, bulletSpeed: 1040, pellets: 1, spread: 0.022,
    magSize: 36, reloadTime: 1.25, color: "#a5d6ff", bulletRadius: 4.5, explosiveRadius: 0, barrelLen: 30,
  },
  vss: {
    id: "vss", name: "VSS Vintorez", category: "DMR", area: 2, ammoType: "heavy",
    damage: 66, fireRate: 0.24, bulletSpeed: 1180, pellets: 1, spread: 0.008,
    magSize: 20, reloadTime: 1.3, color: "#7ee787", bulletRadius: 4.8, explosiveRadius: 0, barrelLen: 34,
  },
  awm: {
    id: "awm", name: "AWM Magnum", category: "Sniper", area: 2, ammoType: "heavy",
    damage: 145, fireRate: 0.85, bulletSpeed: 1550, pellets: 1, spread: 0.002,
    magSize: 5, reloadTime: 1.65, color: "#d2a8ff", bulletRadius: 5.5, explosiveRadius: 0, barrelLen: 39,
  },
  m249: {
    id: "m249", name: "M249 SAW", category: "LMG", area: 2, ammoType: "rifle",
    damage: 32, fireRate: 0.085, bulletSpeed: 960, pellets: 1, spread: 0.06,
    magSize: 80, reloadTime: 2.2, color: "#ffa198", bulletRadius: 4.6, explosiveRadius: 0, barrelLen: 34,
  },
  plasma: {
    id: "plasma", name: "Plasma Rifle", category: "Energy", area: 2, ammoType: "special",
    damage: 44, fireRate: 0.13, bulletSpeed: 1120, pellets: 1, spread: 0.015,
    magSize: 40, reloadTime: 1.4, color: "#58a6ff", bulletRadius: 5.5, explosiveRadius: 0, barrelLen: 32,
  },
  railgun: {
    id: "railgun", name: "Gauss Railgun", category: "Energy", area: 2, ammoType: "special",
    damage: 175, fireRate: 1.0, bulletSpeed: 1850, pellets: 1, spread: 0,
    magSize: 4, reloadTime: 1.8, color: "#79c0ff", bulletRadius: 6, explosiveRadius: 0, barrelLen: 40,
  },
  rpg7: {
    id: "rpg7", name: "RPG-7", category: "Explosive", area: 2, ammoType: "special",
    damage: 135, fireRate: 1.15, bulletSpeed: 640, pellets: 1, spread: 0.01,
    magSize: 3, reloadTime: 2.0, color: "#f85149", bulletRadius: 8, explosiveRadius: 130, barrelLen: 34,
  },
};

export const MYTHIC_WEAPONS = {
  omega_minigun: {
    id: "omega_minigun", name: "Omega Vulcan", category: "Mythic LMG", area: 7, ammoType: "rifle",
    damage: 28, fireRate: 0.06, bulletSpeed: 1050, pellets: 1, spread: 0.055,
    magSize: 120, reloadTime: 2.0, color: "#ff6d00", bulletRadius: 5, explosiveRadius: 0, barrelLen: 38,
  },
  hyper_rail: {
    id: "hyper_rail", name: "Hyperion Rail", category: "Mythic Energy", area: 7, ammoType: "special",
    damage: 155, fireRate: 0.9, bulletSpeed: 1900, pellets: 1, spread: 0,
    magSize: 6, reloadTime: 1.6, color: "#ff6d00", bulletRadius: 6.5, explosiveRadius: 0, barrelLen: 42,
  },
  hellfire: {
    id: "hellfire", name: "Hellfire RPG", category: "Mythic Explosive", area: 7, ammoType: "special",
    damage: 105, fireRate: 0.85, bulletSpeed: 680, pellets: 2, spread: 0.14,
    magSize: 6, reloadTime: 1.9, color: "#ff6d00", bulletRadius: 7.5, explosiveRadius: 120, barrelLen: 36,
  },
  void_shredder: {
    id: "void_shredder", name: "Void Shredder", category: "Mythic Shotgun", area: 7, ammoType: "12ga",
    damage: 20, fireRate: 0.3, bulletSpeed: 820, pellets: 8, spread: 0.24,
    magSize: 16, reloadTime: 1.5, color: "#ff6d00", bulletRadius: 4.5, explosiveRadius: 0, barrelLen: 32,
  },
};

// Procedural tactical arsenal expansion to reach 250 total guns across Areas 1-7
const EXTRA_BASES = [
  { name: "M1911", cat: "Pistol", ammo: "9mm", dmg: 24, rate: 0.25, spd: 720, pel: 1, spr: 0.03, mag: 8, rel: 1.0, col: "#8b949e", rad: 4, exp: 0, len: 21 },
  { name: "USP-45", cat: "Pistol", ammo: "9mm", dmg: 26, rate: 0.22, spd: 750, pel: 1, spr: 0.025, mag: 12, rel: 1.0, col: "#58a6ff", rad: 4.2, exp: 0, len: 21 },
  { name: "CZ-75", cat: "Pistol", ammo: "9mm", dmg: 21, rate: 0.17, spd: 740, pel: 1, spr: 0.035, mag: 16, rel: 0.95, col: "#79c0ff", rad: 4, exp: 0, len: 20 },
  { name: "P226", cat: "Pistol", ammo: "9mm", dmg: 25, rate: 0.21, spd: 760, pel: 1, spr: 0.025, mag: 15, rel: 1.0, col: "#a5d6ff", rad: 4, exp: 0, len: 21 },
  { name: "MP7", cat: "SMG", ammo: "9mm", dmg: 18, rate: 0.075, spd: 830, pel: 1, spr: 0.055, mag: 40, rel: 1.2, col: "#58a6ff", rad: 3.8, exp: 0, len: 24 },
  { name: "UMP-45", cat: "SMG", ammo: "9mm", dmg: 23, rate: 0.12, spd: 790, pel: 1, spr: 0.05, mag: 25, rel: 1.25, col: "#e3b341", rad: 4, exp: 0, len: 25 },
  { name: "Scorpion Evo", cat: "SMG", ammo: "9mm", dmg: 19, rate: 0.07, spd: 820, pel: 1, spr: 0.065, mag: 30, rel: 1.15, col: "#56d364", rad: 3.8, exp: 0, len: 24 },
  { name: "MAC-10", cat: "SMG", ammo: "9mm", dmg: 15, rate: 0.06, spd: 740, pel: 1, spr: 0.11, mag: 32, rel: 1.2, col: "#f2cc60", rad: 3.6, exp: 0, len: 21 },
  { name: "M870 Tactical", cat: "Shotgun", ammo: "12ga", dmg: 18, rate: 0.62, spd: 700, pel: 6, spr: 0.24, mag: 8, rel: 1.5, col: "#ffa657", rad: 4, exp: 0, len: 29 },
  { name: "Benelli M4", cat: "Shotgun", ammo: "12ga", dmg: 20, rate: 0.36, spd: 740, pel: 6, spr: 0.22, mag: 8, rel: 1.45, col: "#ff7b72", rad: 4, exp: 0, len: 29 },
  { name: "KSG-12", cat: "Shotgun", ammo: "12ga", dmg: 21, rate: 0.55, spd: 720, pel: 7, spr: 0.23, mag: 14, rel: 1.7, col: "#d29922", rad: 4, exp: 0, len: 28 },
  { name: "FAMAS", cat: "Rifle", ammo: "rifle", dmg: 27, rate: 0.1, spd: 940, pel: 1, spr: 0.04, mag: 25, rel: 1.25, col: "#3fb950", rad: 4.3, exp: 0, len: 29 },
  { name: "Galil ACE", cat: "Rifle", ammo: "rifle", dmg: 33, rate: 0.135, spd: 920, pel: 1, spr: 0.04, mag: 35, rel: 1.35, col: "#d29922", rad: 4.5, exp: 0, len: 31 },
  { name: "G36C", cat: "Rifle", ammo: "rifle", dmg: 29, rate: 0.115, spd: 950, pel: 1, spr: 0.032, mag: 30, rel: 1.25, col: "#58a6ff", rad: 4.4, exp: 0, len: 29 },
  { name: "TAR-21", cat: "Rifle", ammo: "rifle", dmg: 31, rate: 0.11, spd: 960, pel: 1, spr: 0.035, mag: 30, rel: 1.25, col: "#7ee787", rad: 4.4, exp: 0, len: 28 },
  { name: "MK18", cat: "Rifle", ammo: "rifle", dmg: 32, rate: 0.11, spd: 980, pel: 1, spr: 0.028, mag: 30, rel: 1.2, col: "#79c0ff", rad: 4.4, exp: 0, len: 29 },
  { name: "G3A3", cat: "Rifle", ammo: "rifle", dmg: 44, rate: 0.18, spd: 1020, pel: 1, spr: 0.03, mag: 20, rel: 1.4, col: "#e3b341", rad: 4.8, exp: 0, len: 33 },
  { name: "SR-25", cat: "DMR", ammo: "heavy", dmg: 62, rate: 0.3, spd: 1200, pel: 1, spr: 0.01, mag: 20, rel: 1.35, col: "#a5d6ff", rad: 4.8, exp: 0, len: 35 },
  { name: "M14 EBR", cat: "DMR", ammo: "heavy", dmg: 58, rate: 0.28, spd: 1180, pel: 1, spr: 0.012, mag: 20, rel: 1.4, col: "#f2cc60", rad: 4.8, exp: 0, len: 34 },
  { name: "Dragunov SVD", cat: "DMR", ammo: "heavy", dmg: 68, rate: 0.34, spd: 1240, pel: 1, spr: 0.008, mag: 10, rel: 1.45, col: "#d29922", rad: 5, exp: 0, len: 36 },
  { name: "M24 SWS", cat: "Sniper", ammo: "heavy", dmg: 115, rate: 0.85, spd: 1480, pel: 1, spr: 0.003, mag: 5, rel: 1.65, col: "#d2a8ff", rad: 5.2, exp: 0, len: 38 },
  { name: "Barrett .50", cat: "Sniper", ammo: "heavy", dmg: 160, rate: 1.05, spd: 1650, pel: 1, spr: 0.002, mag: 10, rel: 2.0, col: "#ff7b72", rad: 6, exp: 0, len: 41 },
  { name: "M60E4", cat: "LMG", ammo: "rifle", dmg: 34, rate: 0.1, spd: 940, pel: 1, spr: 0.06, mag: 100, rel: 2.3, col: "#ffa198", rad: 4.6, exp: 0, len: 35 },
  { name: "PKM", cat: "LMG", ammo: "rifle", dmg: 36, rate: 0.105, spd: 950, pel: 1, spr: 0.055, mag: 100, rel: 2.2, col: "#f2cc60", rad: 4.6, exp: 0, len: 35 },
  { name: "Negev NG7", cat: "LMG", ammo: "rifle", dmg: 30, rate: 0.075, spd: 960, pel: 1, spr: 0.065, mag: 120, rel: 2.2, col: "#56d364", rad: 4.5, exp: 0, len: 34 },
  { name: "Pulse Carbine", cat: "Energy", ammo: "special", dmg: 42, rate: 0.12, spd: 1150, pel: 1, spr: 0.015, mag: 40, rel: 1.35, col: "#58a6ff", rad: 5, exp: 0, len: 31 },
  { name: "Ion Blaster", cat: "Energy", ammo: "special", dmg: 52, rate: 0.18, spd: 1220, pel: 1, spr: 0.01, mag: 30, rel: 1.35, col: "#79c0ff", rad: 5.5, exp: 0, len: 32 },
  { name: "Cryo Cannon", cat: "Energy", ammo: "special", dmg: 48, rate: 0.15, spd: 1080, pel: 1, spr: 0.02, mag: 35, rel: 1.4, col: "#a5d6ff", rad: 5.5, exp: 0, len: 32 },
  { name: "M79 Thumper", cat: "Explosive", ammo: "special", dmg: 90, rate: 1.0, spd: 580, pel: 1, spr: 0.02, mag: 2, rel: 1.6, col: "#f85149", rad: 7, exp: 100, len: 28 },
  { name: "AT4 Rocket", cat: "Explosive", ammo: "special", dmg: 125, rate: 1.2, spd: 650, pel: 1, spr: 0.01, mag: 2, rel: 1.9, col: "#ff7b72", rad: 8, exp: 120, len: 35 },
  { name: "Panzerschreck", cat: "Explosive", ammo: "special", dmg: 140, rate: 1.25, spd: 620, pel: 1, spr: 0.015, mag: 2, rel: 2.0, col: "#ffa657", rad: 8, exp: 130, len: 36 },
];

const VARIANTS = [
  { suffix: "Standard", mult: 1.0, areaMin: 1 },
  { suffix: "Tactical", mult: 1.12, areaMin: 2 },
  { suffix: "Spec-Ops", mult: 1.25, areaMin: 3 },
  { suffix: "Commando", mult: 1.38, areaMin: 4 },
  { suffix: "Apex", mult: 1.52, areaMin: 5 },
  { suffix: "Elite", mult: 1.68, areaMin: 6 },
  { suffix: "Omega", mult: 1.85, areaMin: 7 },
];

export const EXTRA_WEAPONS = {};
// 31 bases * 7 variants = 217 guns -> 34 + 216 = 250 total guns!
let extraCount = 0;
for (const b of EXTRA_BASES) {
  for (const v of VARIANTS) {
    if (extraCount >= 216) break;
    const id = `${b.name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${v.suffix.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
    EXTRA_WEAPONS[id] = {
      id,
      name: `${b.name} ${v.suffix}`,
      category: b.cat,
      area: v.areaMin,
      ammoType: b.ammo,
      damage: Math.round(b.dmg * v.mult),
      fireRate: b.rate,
      bulletSpeed: Math.round(b.spd * (1 + (v.areaMin - 1) * 0.03)),
      pellets: b.pel,
      spread: b.spr,
      magSize: b.mag,
      reloadTime: b.rel,
      color: b.col,
      bulletRadius: b.rad,
      explosiveRadius: b.exp,
      barrelLen: b.len,
    };
    extraCount++;
  }
}

export const WEAPONS = { ...AREA1_WEAPONS, ...AREA2_WEAPONS, ...EXTRA_WEAPONS, ...MYTHIC_WEAPONS };
export const AREA1_ORDER = Object.keys(AREA1_WEAPONS); // 15 guns
export const AREA2_ORDER = Object.keys(AREA2_WEAPONS); // 15 guns
export const EXTRA_ORDER = Object.keys(EXTRA_WEAPONS); // 216 guns
export const MYTHIC_ORDER = Object.keys(MYTHIC_WEAPONS); // 4 best guns
export const WEAPON_ORDER = [...AREA1_ORDER, ...AREA2_ORDER, ...EXTRA_ORDER, ...MYTHIC_ORDER]; // 250 guns total
