import { sfx } from "./audio.js";
import { Bullet, Enemy, Particle, Pickup, Player, UPGRADE_DEFS } from "./entities.js";
import { startGeometryDash } from "./gd.js";
import { startKartGame } from "./kart.js";
import { startBattleRoyale } from "./royale.js";
import { startCaptureTheFlag } from "./ctf.js";
import { startExplodingKittens } from "./kittens.js";
import { startPokemonChampionships } from "./pokemon.js";
import { startRaiden } from "./raiden.js";
import { startTycoon } from "./tycoon.js";
import { startTownscaper } from "./townscaper.js";
import { startDino } from "./dino.js";
import { startAmongUs } from "./amongus.js";
import { startPacMan } from "./pacman.js";
import { startTowerDefense } from "./td.js";
import { recordMaxStat, renderStartLeaderboard } from "./leaderboard.js";
import { initLobby, notifyPartyLaunch, notifyPartyMenu, createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";
import { initAvatarStudio } from "./avatar.js";
import { playIntroCutscene } from "./intro.js";
let catovSync = null;
let activeMiniCleanup = null;
import {
  AMMO_ORDER,
  AMMO_TYPES,
  AREA1_ORDER,
  AREA2_ORDER,
  ARMOR,
  BACKPACKS,
  EXTRA_ORDER,
  HEADGEAR,
  HEALING_ITEMS,
  MELEE_WEAPONS,
  MYTHIC_ORDER,
  WEAPON_ORDER,
  WEAPON_PARTS,
  WEAPONS,
} from "./weapons.js";
import {
  bulletHitsWalls,
  generateArea1World,
  generateArea2World,
  generateAreaWorld,
  generateBaseWorld,
  generateBossLabWorld,
  generateVaultWorld,
  generateZeldaWorld,
  isOnHill,
} from "./world.js";

const BEST_SCORE_KEY = "epic_battlegrounds_best_score";
const CYCLE_DURATION = 1440; // 1 game minute = 1 real second (24h = 1440s)
const EXTRACT_TIME = 2.5;

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const minimapCanvas = document.getElementById("minimap");
const mctx = minimapCanvas.getContext("2d");

// HUD & Overlay elements
const hud = document.getElementById("hud");
const hudHpFill = document.getElementById("hud-hp-fill");
const hudHpText = document.getElementById("hud-hp-text");
const hudDashFill = document.getElementById("hud-dash-fill");
const hudLevel = document.getElementById("hud-level");
const hudXpFill = document.getElementById("hud-xp-fill");
const hudZone = document.getElementById("hud-zone");
const hudWeightText = document.getElementById("hud-weight-text");
const hudStorm = document.getElementById("hud-storm");
const hudTimePill = document.getElementById("hud-time-pill");
const hudTimeIcon = document.getElementById("hud-time-icon");
const hudTimeText = document.getElementById("hud-time-text");
const hudPackSlots = document.getElementById("hud-pack-slots");
const hudScore = document.getElementById("hud-score");
const hudWeaponName = document.getElementById("hud-weapon-name");
const hudAmmo = document.getElementById("hud-ammo");
const hudReloadHint = document.getElementById("hud-reload-hint");
const weaponBarEl = document.getElementById("weapon-bar");
const extractBar = document.getElementById("extract-bar");
const extractFill = document.getElementById("extract-fill");
const extractLabel = document.getElementById("extract-label");
const bossHud = document.getElementById("boss-hud");
const bossHudName = document.getElementById("boss-hud-name");
const bossHudHpText = document.getElementById("boss-hud-hp-text");
const bossHpFill = document.getElementById("boss-hp-fill");
const bossShieldTrack = document.getElementById("boss-shield-track");
const bossShieldFill = document.getElementById("boss-shield-fill");
const basePrompt = document.getElementById("base-prompt");
const puzzleHud = document.getElementById("puzzle-hud");
const puzzleTitle = document.getElementById("puzzle-title");
const puzzleHint = document.getElementById("puzzle-hint");
const puzzleStatus = document.getElementById("puzzle-status");
const cutsceneOverlay = document.getElementById("cutscene-overlay");
const cutsceneTitle = document.getElementById("cutscene-title");
const cutsceneText = document.getElementById("cutscene-text");
const muteBtn = document.getElementById("mute-btn");
const invBtn = document.getElementById("inv-btn");

const inventoryScreen = document.getElementById("inventory-screen");
const closeInvBtn = document.getElementById("close-inv-btn");
const sleepDawnBtn = document.getElementById("sleep-dawn-btn");
const sleepNightBtn = document.getElementById("sleep-night-btn");
const invBackpackInfo = document.getElementById("inv-backpack-info");
const invSlotCount = document.getElementById("inv-slot-count");
const invGearRow = document.getElementById("inv-gear-row");
const invAmmoPouch = document.getElementById("inv-ammo-pouch");
const invSlotsGrid = document.getElementById("inv-slots-grid");
const petSlotCount = document.getElementById("pet-slot-count");
const petSlotsGrid = document.getElementById("pet-slots-grid");
const invHint = document.getElementById("inv-hint");
const craftSlotA = document.getElementById("craft-slot-a");
const craftSlotB = document.getElementById("craft-slot-b");
const craftBtn = document.getElementById("craft-btn");
const craftPreview = document.getElementById("craft-preview");
const stashSection = document.getElementById("stash-section");
const stashCount = document.getElementById("stash-count");
const stashGrid = document.getElementById("stash-grid");
const tabArea1 = document.getElementById("tab-area1");
const tabArea2 = document.getElementById("tab-area2");
const tabMythic = document.getElementById("tab-mythic");
const tabUpgrades = document.getElementById("tab-upgrades");
const foundA1 = document.getElementById("found-a1");
const foundA2 = document.getElementById("found-a2");
const foundMythic = document.getElementById("found-mythic");
const invGunsCatalog = document.getElementById("inv-guns-catalog");
const invUpgradesPanel = document.getElementById("inv-upgrades-panel");

const teleporterScreen = document.getElementById("teleporter-screen");
const teleporterList = document.getElementById("teleporter-list");
const closeTeleBtn = document.getElementById("close-tele-btn");

const startScreen = document.getElementById("start-screen");
const pauseScreen = document.getElementById("pause-screen");
const gameoverScreen = document.getElementById("gameover-screen");

const finalScoreEl = document.getElementById("final-score");
const finalKillsEl = document.getElementById("final-kills");
const finalGunsEl = document.getElementById("final-guns");
const finalBestEl = document.getElementById("final-best");

const startBtn = document.getElementById("start-btn");
const startBrBtn = document.getElementById("start-br-btn");
const startKartBtn = document.getElementById("start-kart-btn");
const startGdBtn = document.getElementById("start-gd-btn");
const startCtfBtn = document.getElementById("start-ctf-btn");
const startEkBtn = document.getElementById("start-ek-btn");
const startPkBtn = document.getElementById("start-pk-btn");
const startRdBtn = document.getElementById("start-rd-btn");
const startTycoonBtn = document.getElementById("start-tycoon-btn");
const startTownBtn = document.getElementById("start-town-btn");
const startDinoBtn = document.getElementById("start-dino-btn");
const startAmongBtn = document.getElementById("start-among-btn");
const startPacBtn = document.getElementById("start-pac-btn");
const startTdBtn = document.getElementById("start-td-btn");
const resumeBtn = document.getElementById("resume-btn");
const restartPauseBtn = document.getElementById("restart-pause-btn");
const restartBtn = document.getElementById("restart-btn");
const hudMenuBtn = document.getElementById("hud-menu-btn");
const pauseMenuBtn = document.getElementById("pause-menu-btn");
const gameoverMenuBtn = document.getElementById("gameover-menu-btn");

const viewport = { width: window.innerWidth, height: window.innerHeight };

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewport.width = window.innerWidth;
  viewport.height = window.innerHeight;
  canvas.width = Math.floor(viewport.width * dpr);
  canvas.height = Math.floor(viewport.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener("resize", resize);
resize();

const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  roll: false,
  rollTriggered: false,
  shooting: false,
};
const screenMouse = { x: viewport.width / 2, y: viewport.height / 2 };
const camera = { x: 0, y: 0 };

let state = "start";
let world = null;
let savedArea7World = null;
let savedArea7Pos = null;
let player = null;
let enemies = [];
let bullets = [];
let particles = [];
let pickups = [];

let score = 0;
let kills = 0;
let raidKills = 0;
let timeOfDay = 0.35; // 08:24 morning
let wasNight = false;
let spiderSpawnTimer = 2.0;
let extractProgress = 0;
let screenShake = 0;
let bannerText = "";
let bannerTimer = 0;
let activeCatalogArea = 1;
let craftIdxA = null;
let craftIdxB = null;
let stormTickTimer = 0;
let slowMoTimer = 0;
let cutscene = null;
renderStartLeaderboard();
initLobby((gameId) => enterZone(gameId));
initAvatarStudio();
playIntroCutscene();

function getHour() {
  return (timeOfDay * 24) % 24;
}

function isNightTime() {
  const h = getHour();
  return h >= 20 || h < 5;
}

function populateZoneEnemies(targetWorld) {
  enemies = [];
  if (targetWorld.id === "base") {
    if (targetWorld.testDummies) {
      for (const d of targetWorld.testDummies) {
        enemies.push(new Enemy(d.x, d.y, "test_dummy", 1));
      }
    }
    return;
  }

  if (targetWorld.isVault && targetWorld.minibossSpawn) {
    const mb = new Enemy(
      targetWorld.minibossSpawn.x,
      targetWorld.minibossSpawn.y,
      "miniboss",
      player.level
    );
    mb.mythicWeaponId = targetWorld.minibossSpawn.mythicWeaponId;
    mb.sealed = Boolean(targetWorld.puzzle && !targetWorld.puzzle.solved);
    enemies.push(mb);
    return;
  }

  if (targetWorld.finalBossSpawn) {
    enemies.push(
      new Enemy(
        targetWorld.finalBossSpawn.x,
        targetWorld.finalBossSpawn.y,
        "final_boss",
        player.level
      )
    );
  }

  if (targetWorld.isZelda) {
    const dogTypes = ["bokoblin_dog", "octorok_dog"];
    for (let i = 0; i < 14; i++) {
      const ex = 400 + Math.random() * (targetWorld.width - 800);
      const ey = 400 + Math.random() * (targetWorld.height - 800);
      if (Math.hypot(ex - targetWorld.spawn.x, ey - targetWorld.spawn.y) < 350) continue;
      if (bulletHitsWalls(ex, ey, 22, targetWorld.walls)) continue;
      enemies.push(new Enemy(ex, ey, dogTypes[i % dogTypes.length], player.level));
    }
    enemies.push(new Enemy(1850, 920, "guardian_dog", player.level));
    enemies.push(new Enemy(2550, 920, "guardian_dog", player.level));
    return;
  }

  const areaNum = targetWorld.areaNum || (targetWorld.id === "area1" ? 1 : 2);
  const types =
    areaNum === 1
      ? ["scav", "stray", "watchman"]
      : areaNum <= 4
        ? ["enforcer", "cyborg"]
        : ["enforcer", "cyborg", "warden"];

  for (const h of targetWorld.houses) {
    const spawnChance = areaNum === 1 ? 0.45 : 0.65;
    if (Math.random() > spawnChance) continue;
    const count = areaNum >= 4 && Math.random() < 0.35 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(h.w, h.h) * 0.65 + 50 + Math.random() * 90;
      const ex = Math.max(80, Math.min(targetWorld.width - 80, h.x + h.w / 2 + Math.cos(angle) * dist));
      const ey = Math.max(80, Math.min(targetWorld.height - 80, h.y + h.h / 2 + Math.sin(angle) * dist));
      if (Math.hypot(ex - targetWorld.spawn.x, ey - targetWorld.spawn.y) < 300) continue;
      if (bulletHitsWalls(ex, ey, 22, targetWorld.walls)) continue;
      const typeKey = types[Math.floor(Math.random() * types.length)];
      enemies.push(new Enemy(ex, ey, typeKey, player.level));
    }
  }
}

function enterZone(zoneId, vaultIndex = 0) {
  if (typeof activeMiniCleanup === "function" && ["catov", "kart", "gd", "royale", "tycoon", "town", "dino", "among", "ctf", "ek", "pk", "rd"].includes(zoneId)) {
    try {
      activeMiniCleanup();
    } catch {}
    activeMiniCleanup = null;
  }
  bullets = [];
  particles = [];
  pickups = [];
  extractProgress = 0;
  extractBar.classList.add("hidden");

  if (zoneId === "base") {
    savedArea7World = null;
    world = generateBaseWorld();
    if (!bannerTimer || bannerTimer <= 0) {
      bannerText = "HOME BASE — STORE LOOT, HEAL OR SLEEP";
      bannerTimer = 2.6;
    }
  } else if (zoneId === "area1") {
    raidKills = 0;
    player.unlockedAreas.add("area1");
    world = generateArea1World();
    bannerText = "AREA 1: OUTSKIRTS — EXTRACT AT GREEN ZONES";
    bannerTimer = 3.0;
  } else if (zoneId === "area2") {
    player.unlockedAreas.add("area2");
    world = generateArea2World();
    bannerText = "AREA 2: UNDERGROUND LAB — FIND THE TELEPORTER!";
    bannerTimer = 3.2;
  } else if (zoneId === "vault") {
    savedArea7World = world;
    savedArea7Pos = { x: player.x, y: player.y + 65 };
    world = generateVaultWorld(vaultIndex);
    bannerText = `DIVINE BEAST VAULT ${vaultIndex + 1} — SOLVE THE PUZZLE!`;
    bannerTimer = 3.0;
  } else if (zoneId === "boss_lab") {
    savedArea7World = world;
    savedArea7Pos = { x: player.x, y: player.y + 70 };
    world = generateBossLabWorld();
    player.x = world.spawn.x;
    player.y = world.spawn.y;
    centerCameraImmediate();
    populateZoneEnemies(world);
    updateHud();
    startBossIntroCutscene();
    return;
  } else if (zoneId === "catov") {
    startGame();
    return;
  } else if (zoneId === "kart") {
    notifyPartyLaunch("kart");
    savedArea7World = null;
    state = "kart";
    startScreen.classList.add("hidden");
    startKartGame({
      onBackToMenu: () => {
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "gd") {
    notifyPartyLaunch("gd");
    savedArea7World = null;
    state = "gd";
    startScreen.classList.add("hidden");
    startGeometryDash({
      onBackToMenu: () => {
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "royale") {
    notifyPartyLaunch("royale");
    savedArea7World = null;
    state = "royale";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startBattleRoyale({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "tycoon") {
    notifyPartyLaunch("tycoon");
    savedArea7World = null;
    state = "tycoon";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startTycoon({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "town") {
    notifyPartyLaunch("town");
    savedArea7World = null;
    state = "town";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startTownscaper({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "dino") {
    notifyPartyLaunch("dino");
    savedArea7World = null;
    state = "dino";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startDino({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "among") {
    notifyPartyLaunch("among");
    savedArea7World = null;
    state = "among";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startAmongUs({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "pac") {
    notifyPartyLaunch("pac");
    savedArea7World = null;
    state = "pac";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startPacMan({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "td") {
    notifyPartyLaunch("td");
    savedArea7World = null;
    state = "td";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startTowerDefense({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "ctf") {
    notifyPartyLaunch("ctf");
    savedArea7World = null;
    state = "ctf";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startCaptureTheFlag({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "ek") {
    notifyPartyLaunch("ek");
    savedArea7World = null;
    state = "ek";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startExplodingKittens({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "pk") {
    notifyPartyLaunch("pk");
    savedArea7World = null;
    state = "pk";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startPokemonChampionships({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "rd") {
    notifyPartyLaunch("rd");
    savedArea7World = null;
    state = "rd";
    startScreen.classList.add("hidden");
    activeMiniCleanup = startRaiden({
      onBackToMenu: () => {
        activeMiniCleanup = null;
        state = "start";
        renderStartLeaderboard();
        initLobby((gameId) => enterZone(gameId));
        notifyPartyMenu();
        startScreen.classList.remove("hidden");
      },
    });
    return;
  } else if (zoneId === "area7_return" && savedArea7World) {
    world = savedArea7World;
    savedArea7World = null;
    player.x = savedArea7Pos.x;
    player.y = savedArea7Pos.y;
    centerCameraImmediate();
    populateZoneEnemies(world);
    updateHud();
    return;
  } else if (zoneId.startsWith("area")) {
    const num = Number(zoneId.replace("area", ""));
    player.unlockedAreas.add(zoneId);
    world = generateAreaWorld(num);
    bannerText =
      num === 7
        ? "AREA 7: APEX WASTELAND — 4 VAULTS & THE FINAL BOSS!"
        : `${world.name} — EXPLORE OR ADVANCE`;
    bannerTimer = 3.2;
  }

  player.x = world.spawn.x;
  player.y = world.spawn.y;
  centerCameraImmediate();
  populateZoneEnemies(world);
  updateHud();
}

function centerCameraImmediate() {
  if (world.width <= viewport.width) {
    camera.x = (world.width - viewport.width) / 2;
  } else {
    camera.x = Math.max(0, Math.min(world.width - viewport.width, player.x - viewport.width / 2));
  }
  if (world.height <= viewport.height) {
    camera.y = (world.height - viewport.height) / 2;
  } else {
    camera.y = Math.max(0, Math.min(world.height - viewport.height, player.y - viewport.height / 2));
  }
}

let duckShrineFound = false;

function applyWkyCatovMax() {
  if (!player || !isWkyAdmin()) return;
  for (const wId of WEAPON_ORDER) {
    player.discoveredWeapons.add(wId);
    if (!player.stash.some((it) => it.kind === "weapon" && it.weaponId === wId)) {
      player.stash.push({ kind: "weapon", weaponId: wId });
    }
  }
  const topWeapons = WEAPON_ORDER.slice(-2);
  player.mainSlots = [topWeapons[0] || "makarov", topWeapons[1] || null];
  player.activeSlot = 0;
  player.meleeWeapon = MELEE_WEAPONS.master_sword || player.meleeWeapon;
  const allPacks = Object.values(BACKPACKS);
  if (allPacks.length > 0) player.backpack = allPacks[allPacks.length - 1];
  player.spendableXp = 4280;
  player.teleporterUnlocked = true;
  player.reserveAmmo = { "9mm": 180, "12ga": 64, rifle: 150, heavy: 40, special: 18 };
  if (player.unlockedAreas) {
    ["area1", "area2", "area3", "area4"].forEach((a) => player.unlockedAreas.add(a));
  }
}

window.addEventListener("eb-admin-cmd", (ev) => {
  if (!player || !isAdminAccount() || state !== "playing") return;
  const cmd = ev.detail?.cmd;
  if (cmd === "/god") {
    player.maxHp = 9999; player.hp = 9999;
    bannerText = "⚡ ADMIN: GOD MODE ENABLED!"; bannerTimer = 2.4;
  } else if (cmd === "/heal") {
    player.hp = player.maxHp;
    bannerText = "⚡ ADMIN: FULL HP RESTORED!"; bannerTimer = 2.0;
  } else if (cmd === "/allguns") {
    for (const wId of WEAPON_ORDER) {
      player.discoveredWeapons.add(wId);
      if (!player.stash.some((it) => it.kind === "weapon" && it.weaponId === wId)) {
        player.stash.push({ kind: "weapon", weaponId: wId });
      }
    }
    bannerText = "⚡ ADMIN: ALL GUNS ADDED TO STASH!"; bannerTimer = 2.4;
  } else if (cmd === "/tp_secret") {
    enterZone("base");
    player.x = 110; player.y = 110;
    centerCameraImmediate();
    bannerText = "⚡ TELEPORTED TO DUCKOV GOLDEN SHRINE!"; bannerTimer = 2.4;
  }
});

function resetFullRun() {
  duckShrineFound = false;
  player = new Player(430, 340);
  if (isWkyAdmin()) applyWkyCatovMax();
  score = 0;
  kills = 0;
  timeOfDay = 0.35;
  wasNight = false;
  enterZone("base");
}

function respawnAtBase() {
  // Keep stash, discoveredWeapons, and teleporterUnlocked on respawn
  player.hp = player.maxHp;
  player.inventory = [{ kind: "weapon", weaponId: "makarov" }];
  player.mainSlots = ["makarov", null];
  player.activeSlot = 0;
  player.backpack = BACKPACKS.basic;
  player.headgear = null;
  player.armor = null;
  player.meleeWeapon = MELEE_WEAPONS.knife;
  player.hasStormSuit = false;
  player.ammo.makarov = WEAPONS.makarov.magSize;
  player.reserveAmmo = { "9mm": 36, "12ga": 10, rifle: 20, heavy: 8, special: 3 };
  player.reloadTimer = 0;
  state = "playing";
  gameoverScreen.classList.add("hidden");
  hud.classList.remove("hidden");
  enterZone("base");
  lastTime = performance.now();
}

function startGame() {
  if (typeof activeMiniCleanup === "function") {
    try {
      activeMiniCleanup();
    } catch {}
    activeMiniCleanup = null;
  }
  notifyPartyLaunch("catov");
  if (catovSync) catovSync.destroy();
  catovSync = createPartyPlayerSync("catov");
  resetFullRun();
  state = "playing";
  startScreen.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  inventoryScreen.classList.add("hidden");
  gameoverScreen.classList.add("hidden");
  hud.classList.remove("hidden");
}

function togglePause() {
  if (state === "playing") {
    state = "paused";
    pauseScreen.classList.remove("hidden");
  } else if (state === "paused") {
    state = "playing";
    pauseScreen.classList.add("hidden");
    lastTime = performance.now();
  }
}

function updateCraftUI() {
  if (!player) return;
  const itemA = craftIdxA !== null ? player.inventory[craftIdxA] : null;
  const itemB = craftIdxB !== null ? player.inventory[craftIdxB] : null;
  const defA = itemA && itemA.kind === "weapon" ? player.getWeaponDef(itemA.weaponId) : null;
  const defB = itemB && itemB.kind === "weapon" ? player.getWeaponDef(itemB.weaponId) : null;

  craftSlotA.textContent = defA ? `${defA.name} (${defA.damage})` : "Slot 1: Click ⚒";
  craftSlotB.textContent = defB ? `${defB.name} (${defB.damage})` : "Slot 2: Click ⚒";

  if (defA && defB && craftIdxA !== craftIdxB) {
    if (defA.ammoType === defB.ammoType) {
      const resultName = defA.name.startsWith("Customized ") ? defA.name : `Customized ${defA.name}`;
      craftBtn.disabled = false;
      craftPreview.textContent = `Result: ${resultName} — DMG ${defA.damage} + ${defB.damage} = ${defA.damage + defB.damage}`;
    } else {
      craftBtn.disabled = true;
      craftPreview.textContent = `Ammo mismatch (${AMMO_TYPES[defA.ammoType].name} vs ${AMMO_TYPES[defB.ammoType].name}) — must match!`;
    }
  } else {
    craftBtn.disabled = true;
    craftPreview.textContent = "Select two weapons with the same ammo type to combine them.";
  }
}

function toggleInventory() {
  if (state === "playing") {
    state = "inventory";
    input.shooting = false;
    craftIdxA = null;
    craftIdxB = null;
    renderInventoryModal();
    inventoryScreen.classList.remove("hidden");
  } else if (state === "inventory") {
    state = "playing";
    inventoryScreen.classList.add("hidden");
    lastTime = performance.now();
  }
}

function renderInventoryModal() {
  if (!player) return;
  const inBase = world && world.id === "base";
  const bp = player.backpack;
  invBackpackInfo.textContent = `${bp.name} — ${player.inventory.length}/${bp.slots} Slots • WT ${player.getCurrentWeight()}/${player.maxWeight}kg • XP: ${player.infiniteXp ? "∞" : player.spendableXp}`;
  invBackpackInfo.style.color = bp.color;
  invSlotCount.textContent = `${player.inventory.length} / ${bp.slots}`;

  invGearRow.innerHTML = `
    <span class="gear-chip">🪖 ${player.headgear ? `${player.headgear.name} (${Math.round(player.headgear.defense * 100)}%)` : "No Headgear"}</span>
    <span class="gear-chip">🦺 ${player.armor ? `${player.armor.name} (${Math.round(player.armor.defense * 100)}%)` : "No Armor"}</span>
    <span class="gear-chip">🗡️ ${player.meleeWeapon.name} (${player.meleeWeapon.damage} DMG)</span>
    <span class="gear-chip">🔫 Slot1: ${player.mainSlots[0] ? player.getWeaponDef(player.mainSlots[0]).name : "Empty"}</span>
    <span class="gear-chip">🔫 Slot2: ${player.mainSlots[1] ? player.getWeaponDef(player.mainSlots[1]).name : "Empty"}</span>
  `;

  invAmmoPouch.innerHTML = "";
  for (const aType of AMMO_ORDER) {
    const cfg = AMMO_TYPES[aType];
    const chip = document.createElement("span");
    chip.className = "ammo-chip";
    chip.style.color = cfg.color;
    chip.textContent = `${cfg.name}: ${player.reserveAmmo[aType] || 0}`;
    invAmmoPouch.appendChild(chip);
  }

  sleepDawnBtn.classList.toggle("hidden", !inBase);
  sleepNightBtn.classList.toggle("hidden", !inBase);
  stashSection.classList.toggle("hidden", !inBase);
  invHint.textContent = inBase
    ? "Click gun to equip • Store (→) moves item to Base Stash • ✕ to drop"
    : "Click gun to equip • Medkit to heal • ✕ to drop";

  invSlotsGrid.innerHTML = "";
  for (let i = 0; i < bp.slots; i++) {
    const item = player.inventory[i];
    const slotEl = document.createElement("div");

    if (!item) {
      slotEl.className = "inv-slot empty";
      slotEl.innerHTML = `<span class="item-meta">Empty</span>`;
    } else if (item.kind === "weapon") {
      const w = player.getWeaponDef(item.weaponId);
      const isEquipped = player.activeWeaponId === w.id;
      slotEl.className = `inv-slot ${isEquipped ? "equipped" : ""}`;
      slotEl.innerHTML = `
        <button class="craft-pick-btn" title="Select for Crafting">⚒</button>
        <button class="drop-btn" title="${inBase ? "Store in Stash" : "Drop"}">${inBase ? "→" : "✕"}</button>
        <button class="pet-pick-btn" title="Send to Pet">🐾</button>
        <span class="item-name" style="color:${w.color}">${w.name}</span>
        <span class="item-meta">DMG ${w.damage} • ${player.getItemWeight(item)}kg</span>
      `;
      slotEl.addEventListener("click", (e) => {
        if (e.target.classList.contains("pet-pick-btn")) {
          if (player.moveToPet(i)) {
            renderInventoryModal();
            updateHud();
          }
          return;
        }
        if (e.target.classList.contains("craft-pick-btn")) {
          if (craftIdxA === null || craftIdxA === i) {
            craftIdxA = craftIdxA === i ? null : i;
          } else {
            craftIdxB = craftIdxB === i ? null : i;
          }
          updateCraftUI();
          return;
        }
        if (e.target.classList.contains("drop-btn")) {
          if (inBase) {
            if (player.storeItemInStash(i)) {
              renderInventoryModal();
              updateHud();
            }
          } else {
            const dropped = player.dropItem(i);
            if (dropped) {
              pickups.push(new Pickup(player.x + 28, player.y, "weapon", dropped.weaponId));
              renderInventoryModal();
              updateHud();
            }
          }
          return;
        }
        player.useItem(i);
        renderInventoryModal();
        updateHud();
      });
    } else {
      let title = "Item";
      let color = "#3fb950";
      let meta = `${player.getItemWeight(item)}kg`;
      if (item.kind === "part") {
        const p = WEAPON_PARTS[item.partId];
        title = p.name;
        color = p.color;
        meta = `Attach (${p.slot})`;
      } else if (item.kind === "heal" || item.kind === "medkit") {
        const h = item.kind === "medkit" ? HEALING_ITEMS.medkit : HEALING_ITEMS[item.healId];
        title = h.name;
        color = h.color;
        meta = `+${h.heal} HP`;
      } else if (item.kind === "headgear") {
        const g = HEADGEAR[item.gearId];
        title = g.name;
        color = g.color;
        meta = `${Math.round(g.defense * 100)}% DEF`;
      } else if (item.kind === "armor") {
        const g = ARMOR[item.gearId];
        title = g.name;
        color = g.color;
        meta = `${Math.round(g.defense * 100)}% DEF`;
      } else if (item.kind === "melee") {
        const m = MELEE_WEAPONS[item.meleeId];
        title = m.name;
        color = m.color;
        meta = `${m.damage} DMG`;
      }

      slotEl.className = "inv-slot";
      slotEl.innerHTML = `
        <button class="drop-btn" title="${inBase ? "Store in Stash" : "Drop"}">${inBase ? "→" : "✕"}</button>
        <button class="pet-pick-btn" title="Send to Pet">🐾</button>
        <span class="item-name" style="color:${color}">${title}</span>
        <span class="item-meta">${meta}</span>
      `;
      slotEl.addEventListener("click", (e) => {
        if (e.target.classList.contains("pet-pick-btn")) {
          if (player.moveToPet(i)) {
            renderInventoryModal();
            updateHud();
          }
          return;
        }
        if (e.target.classList.contains("drop-btn")) {
          if (inBase) player.storeItemInStash(i);
          else player.dropItem(i);
          renderInventoryModal();
          updateHud();
          return;
        }
        if (player.useItem(i)) {
          sfx.pickup();
          renderInventoryModal();
          updateHud();
        }
      });
    }
    invSlotsGrid.appendChild(slotEl);
  }

  // Pet 3-slot Inventory
  petSlotCount.textContent = `${player.petInventory.length} / ${player.petMaxSlots}`;
  petSlotsGrid.innerHTML = "";
  for (let pi = 0; pi < player.petMaxSlots; pi++) {
    const pItem = player.petInventory[pi];
    const pEl = document.createElement("div");
    if (!pItem) {
      pEl.className = "inv-slot empty";
      pEl.innerHTML = `<span class="item-meta">Pet Slot</span>`;
    } else {
      const pName =
        pItem.kind === "weapon"
          ? player.getWeaponDef(pItem.weaponId).name
          : pItem.kind === "part"
            ? WEAPON_PARTS[pItem.partId].name
            : pItem.kind === "heal"
              ? HEALING_ITEMS[pItem.healId].name
              : pItem.kind === "headgear"
                ? HEADGEAR[pItem.gearId].name
                : pItem.kind === "armor"
                  ? ARMOR[pItem.gearId].name
                  : pItem.kind === "melee"
                    ? MELEE_WEAPONS[pItem.meleeId].name
                    : "Medkit";
      pEl.className = "inv-slot";
      pEl.innerHTML = `<span class="item-name">${pName}</span><span class="item-meta">← Take</span>`;
      pEl.addEventListener("click", () => {
        if (player.takeFromPet(pi)) {
          sfx.pickup();
          renderInventoryModal();
          updateHud();
        }
      });
    }
    petSlotsGrid.appendChild(pEl);
  }

  // Render Base Stash
  if (inBase) {
    stashCount.textContent = String(player.stash.length);
    stashGrid.innerHTML = "";
    player.stash.forEach((item, sIdx) => {
      const el = document.createElement("div");
      el.className = "inv-slot";
      if (item.kind === "weapon") {
        const w = player.getWeaponDef(item.weaponId);
        el.innerHTML = `
          <span class="item-name" style="color:${w.color}">${w.name}</span>
          <span class="item-meta">DMG ${w.damage} • ← Take</span>
        `;
      } else {
        el.innerHTML = `
          <span class="item-name" style="color:#3fb950">Medkit</span>
          <span class="item-meta">← Take</span>
        `;
      }
      el.addEventListener("click", () => {
        const res = player.takeItemFromStash(sIdx);
        if (res === "taken") {
          sfx.pickup();
          renderInventoryModal();
          updateHud();
        }
      });
      stashGrid.appendChild(el);
    });
  }

  // Arsenal Catalog (Area 1: 15, Area 2: 15, Mythic: 4)
  const a1Found = AREA1_ORDER.filter((id) => player.discoveredWeapons.has(id)).length;
  const a2Found = [...AREA2_ORDER, ...EXTRA_ORDER].filter((id) => player.discoveredWeapons.has(id)).length;
  const mFound = MYTHIC_ORDER.filter((id) => player.discoveredWeapons.has(id)).length;
  foundA1.textContent = String(a1Found);
  foundA2.textContent = String(a2Found);
  foundMythic.textContent = String(mFound);
  tabArea1.classList.toggle("active", activeCatalogArea === 1);
  tabArea2.classList.toggle("active", activeCatalogArea === 2);
  tabMythic.classList.toggle("active", activeCatalogArea === 7);
  tabUpgrades.classList.toggle("active", activeCatalogArea === 99);

  if (activeCatalogArea === 99) {
    invGunsCatalog.classList.add("hidden");
    invUpgradesPanel.classList.remove("hidden");
    invUpgradesPanel.innerHTML = "";
    for (const def of Object.values(UPGRADE_DEFS)) {
      const rank = player.upgrades[def.id];
      const cost = player.getUpgradeCost(def.id);
      const card = document.createElement("div");
      card.className = "upgrade-card";
      card.innerHTML = `
        <div>
          <strong>${def.name} (Rank ${rank})</strong>
          <span>${def.desc}</span>
        </div>
        <button class="mini-btn" ${!player.infiniteXp && player.spendableXp < cost ? "disabled" : ""}>Buy (${player.infiniteXp ? "FREE / ∞ XP" : cost + " XP"})</button>
      `;
      card.querySelector("button").addEventListener("click", () => {
        if (player.buyUpgrade(def.id)) {
          sfx.levelUp();
          renderInventoryModal();
          updateHud();
        }
      });
      invUpgradesPanel.appendChild(card);
    }
  } else {
    invUpgradesPanel.classList.add("hidden");
    invGunsCatalog.classList.remove("hidden");
    const list =
      activeCatalogArea === 1
        ? AREA1_ORDER
        : activeCatalogArea === 2
          ? [...AREA2_ORDER, ...EXTRA_ORDER]
          : MYTHIC_ORDER;
    invGunsCatalog.innerHTML = "";
    for (const id of list) {
      const w = WEAPONS[id];
      const found = player.discoveredWeapons.has(id);
      const card = document.createElement("div");
      card.className = `gun-card ${found ? "found" : ""}`;
      card.style.cursor = "pointer";
      card.title = "Click to spawn & equip this gun";
      card.innerHTML = `
        <div class="gc-top">
          <span style="color:${w.color}">${w.name}</span>
          <span class="gc-status">${found ? "EQUIP" : "LOCKED"}</span>
        </div>
        <div class="gc-cat">${w.category} • DMG ${w.damage}${w.pellets > 1 ? "x" + w.pellets : ""} • MAG ${w.magSize}</div>
      `;
      card.addEventListener("click", () => {
        if (!found) return;
        player.equipWeaponToSlot(id, player.activeSlot);
        sfx.pickup();
        renderInventoryModal();
        updateHud();
      });
      invGunsCatalog.appendChild(card);
    }
  }
  updateCraftUI();
}

function triggerGameOver() {
  state = "gameover";
  hud.classList.add("hidden");
  inventoryScreen.classList.add("hidden");
  gameoverScreen.classList.remove("hidden");

  const lb = recordMaxStat("catovMostKills", kills);

  finalScoreEl.textContent = score.toLocaleString();
  finalKillsEl.textContent = String(kills);
  finalGunsEl.textContent = `${player.discoveredWeapons.size} / ${WEAPON_ORDER.length}`;
  finalBestEl.textContent = String(lb.catovMostKills);
}

function spawnBullet(
  x,
  y,
  angle,
  speed,
  damage,
  fromPlayer,
  color,
  radius,
  explosiveRadius,
  isBossBomb = false,
  isHoming = false,
  isGuardianLaser = false
) {
  bullets.push(
    new Bullet(x, y, angle, speed, damage, fromPlayer, color, radius, explosiveRadius, isBossBomb, isHoming, isGuardianLaser)
  );
  if (!fromPlayer) sfx.enemyShoot();
}

function spawnParticles(x, y, color, count = 10, speed = 150) {
  for (let i = 0; i < count; i++) {
    particles.push(new Particle(x, y, color, speed, 2 + Math.random() * 2.5, 0.25 + Math.random() * 0.25));
  }
}

function spawnNightSpider() {
  if (world.id === "base") return;
  for (let attempt = 0; attempt < 12; attempt++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 360 + Math.random() * 260;
    const x = Math.max(80, Math.min(world.width - 80, player.x + Math.cos(angle) * dist));
    const y = Math.max(80, Math.min(world.height - 80, player.y + Math.sin(angle) * dist));
    if (bulletHitsWalls(x, y, 20, world.walls)) continue;
    enemies.push(new Enemy(x, y, "spider", player.level));
    return;
  }
}

function explodeBossBomb(x, y, radius, damage) {
  screenShake = Math.max(screenShake, 16);
  spawnParticles(x, y, "#ff3b3b", 40, 320);
  spawnParticles(x, y, "#f2cc60", 20, 220);
  sfx.kill();

  // Oneshots anything except God Mode
  if (Math.hypot(player.x - x, player.y - y) <= radius + player.radius) {
    damagePlayer(damage);
  }
  for (let j = enemies.length - 1; j >= 0; j--) {
    const e = enemies[j];
    if (e.typeKey === "final_boss") continue;
    if (Math.hypot(e.x - x, e.y - y) <= radius + e.radius) {
      e.hp -= damage;
      if (e.hp <= 0) handleEnemyKilled(j);
    }
  }
}
function breakBossShield(boss) {
  if (!boss || !boss.shieldActive) return false;
  boss.shieldHp = 0;
  boss.shieldActive = false;
  boss.shieldDownTimer = 60.0;
  sfx.levelUp();
  bannerText = "PERFECT GUARD! BOSS SHIELD DISABLED FOR 60s (+50% DMG)!";
  bannerTimer = 3.4;
  return true;
}

function damageEnemy(index, rawDamage) {
  const e = enemies[index];
  if (!e || e.sealed) return;
  if (e.shieldActive) {
    // Shield reduces 90% of damage; can only be disabled by Perfect Guard (Space)!
    const bleedDmg = Math.max(1, Math.round(rawDamage * 0.1));
    e.hp -= bleedDmg;
    e.hitFlash = 0.06;
    sfx.hit();
    if (e.hp <= 0) handleEnemyKilled(index);
    return;
  }

  const mult = e.typeKey === "final_boss" && e.shieldDownTimer > 0 ? 1.5 : 1;
  e.hp -= Math.round(rawDamage * mult);
  e.hitFlash = 0.08;
  if (e.hp <= 0) handleEnemyKilled(index);
  else sfx.hit();
}

function explodeAt(x, y, radius, damage) {
  screenShake = Math.max(screenShake, 8);
  spawnParticles(x, y, "#ff7b72", 24, 240);
  spawnParticles(x, y, "#f2cc60", 12, 160);
  sfx.kill();

  for (let j = enemies.length - 1; j >= 0; j--) {
    const e = enemies[j];
    const dist = Math.hypot(e.x - x, e.y - y);
    if (dist <= radius + e.radius) {
      const falloff = 1 - (dist / (radius + e.radius)) * 0.45;
      damageEnemy(j, Math.round(damage * falloff));
    }
  }
}

function startCutscene(steps) {
  state = "cutscene";
  input.up = input.down = input.left = input.right = input.roll = input.shooting = false;
  cutscene = { steps, idx: 0, timer: steps[0].duration, beams: [] };
  cutsceneOverlay.classList.remove("hidden");
  applyCutsceneStep(steps[0]);
}

function applyCutsceneStep(step) {
  cutsceneTitle.textContent = step.title;
  cutsceneText.textContent = step.text;
  if (step.onStart) step.onStart();
}

function finishCutscene() {
  if (!cutscene) return;
  for (let i = cutscene.idx + 1; i < cutscene.steps.length; i++) {
    if (cutscene.steps[i].onStart) cutscene.steps[i].onStart();
  }
  cutscene = null;
  cutsceneOverlay.classList.add("hidden");
  state = "playing";
  centerCameraImmediate();
  updateHud();
  lastTime = performance.now();
}

function startBossIntroCutscene() {
  const boss = enemies.find((e) => e.typeKey === "final_boss");
  if (!boss) return;
  const clearedCount = player.divineBeastsCleared.filter(Boolean).length;
  const beastColors = ["#58a6ff", "#f2cc60", "#3fb950", "#d2a8ff"];
  const beastNames = ["VAH FELIS", "VAH CLAW", "VAH FANG", "VAH APEX"];
  const corners = [
    { x: 140, y: 140 },
    { x: world.width - 140, y: 140 },
    { x: 140, y: world.height - 140 },
    { x: world.width - 140, y: world.height - 140 },
  ];

  const steps = [
    {
      title: "5TH UNDERGROUND LAB",
      text: "APEX OVERLORD CAT awakens in the Apex Sanctum!",
      duration: 2.2,
      camX: boss.x - viewport.width / 2,
      camY: boss.y - viewport.height / 2,
    },
  ];

  if (clearedCount > 0) {
    player.divineBeastsCleared.forEach((cleared, i) => {
      if (!cleared) return;
      steps.push({
        title: `DIVINE BEAST ${beastNames[i]}`,
        text: `${beastNames[i]} fires its ancient beam — 7,500 DAMAGE to APEX OVERLORD CAT!`,
        duration: 1.5,
        camX: boss.x - viewport.width / 2,
        camY: boss.y - viewport.height / 2,
        onStart: () => {
          boss.hp = Math.max(1, boss.hp - 7500);
          boss.hitFlash = 0.25;
          screenShake = 14;
          sfx.levelUp();
          spawnParticles(boss.x, boss.y, beastColors[i], 28, 280);
          if (cutscene) {
            cutscene.beams.push({
              x1: corners[i].x,
              y1: corners[i].y,
              x2: boss.x,
              y2: boss.y,
              color: beastColors[i],
              life: 1.1,
            });
          }
          updateHud();
        },
      });
    });
  } else {
    steps.push({
      title: "WARNING",
      text: "No Divine Beasts liberated! Defeat the 4 Vault Minibosses to deal 7,500 DMG each!",
      duration: 2.2,
      camX: boss.x - viewport.width / 2,
      camY: boss.y - viewport.height / 2,
    });
  }

  steps.push({
    title: "FINAL BATTLE",
    text: "Survive the Axe, Bombs, and Guardian Lasers!",
    duration: 1.3,
    camX: player.x - viewport.width / 2,
    camY: player.y - viewport.height / 2,
  });

  startCutscene(steps);
}

function handleEnemyKilled(index) {
  const e = enemies[index];
  if (e.isDummy) {
    e.hp = e.maxHp;
    return;
  }
  kills += 1;
  raidKills += 1;
  score += e.score;
  player.addXp(e.isBoss ? 120 : 20);
  screenShake = Math.max(screenShake, e.isBoss ? 12 : e.isSpider ? 6 : 3);
  sfx.kill();
  spawnParticles(e.x, e.y, e.color, e.isBoss ? 32 : 14, e.isBoss ? 260 : 180);

  if (e.mythicWeaponId) {
    const wCfg = WEAPONS[e.mythicWeaponId];
    const aCfg = AMMO_TYPES[wCfg.ammoType];
    pickups.push(new Pickup(e.x - 16, e.y, "weapon", e.mythicWeaponId));
    pickups.push(new Pickup(e.x + 16, e.y, "ammo", { ammoType: wCfg.ammoType, amount: aCfg.dropAmount * 2 }));

    if (world.isVault && world.vaultIndex !== undefined) {
      player.divineBeastsCleared[world.vaultIndex] = true;
      enemies.splice(index, 1);
      startCutscene([
        {
          title: `DIVINE BEAST ${world.puzzle.beastName} LIBERATED!`,
          text: `Ancient energy locks onto the 5th Underground Lab — 7,500 DMG primed for the Final Boss!`,
          duration: 2.6,
          camX: e.x - viewport.width / 2,
          camY: e.y - viewport.height / 2,
          onStart: () => {
            sfx.levelUp();
            spawnParticles(e.x, e.y, "#f2cc60", 36, 260);
          },
        },
      ]);
      return;
    }
    bannerText = `MINIBOSS DEFEATED! DROPPED ${wCfg.name.toUpperCase()}!`;
    bannerTimer = 3.0;
  } else if (e.typeKey === "final_boss") {
    const lvls = player.addXp(2500);
    player.zeldaUnlocked = true;
    enemies.splice(index, 1);
    startCutscene([
      {
        title: "VICTORY! APEX OVERLORD CAT DEFEATED!",
        text: `You earned +2,500 XP${lvls > 0 ? ` (LVL ${player.level})` : ""}!`,
        duration: 2.6,
        camX: e.x - viewport.width / 2,
        camY: e.y - viewport.height / 2,
        onStart: () => {
          sfx.levelUp();
          spawnParticles(e.x, e.y, "#f2cc60", 45, 320);
        },
      },
      {
        title: "A GOLDEN TRIFORCE PORTAL OPENS...",
        text: "Teleporting to HYRULE KENNEL — A Zelda Realm of Dogs!",
        duration: 2.5,
        camX: e.x - viewport.width / 2,
        camY: e.y - viewport.height / 2,
        onStart: () => {
          sfx.levelUp();
        },
      },
      {
        title: "CATOV VICTORY!",
        text: "You conquered all 7 Areas & the 5th Underground Lab! Returning to Home Base...",
        duration: 0.2,
        onStart: () => {
          enterZone("base");
        },
      },
    ]);
    return;
  } else if (e.weaponId) {
    const aType = WEAPONS[e.weaponId].ammoType;
    const aCfg = AMMO_TYPES[aType];
    pickups.push(new Pickup(e.x - 14, e.y, "weapon", e.weaponId));
    pickups.push(new Pickup(e.x + 14, e.y, "ammo", { ammoType: aType, amount: aCfg.dropAmount }));
  } else if (e.isSpider) {
    const aType = player.weapon.ammoType;
    pickups.push(new Pickup(e.x, e.y, "ammo", { ammoType: aType, amount: AMMO_TYPES[aType].dropAmount }));
    if (Math.random() < 0.45) pickups.push(new Pickup(e.x + 16, e.y, "medkit"));
  } else if (Math.random() < 0.25) {
    pickups.push(new Pickup(e.x, e.y, "medkit"));
  }

  enemies.splice(index, 1);
}

function updateHud() {
  if (!player || !world) return;
  if (player.godMode) {
    hudHpFill.style.width = "100%";
    hudHpFill.style.background = "linear-gradient(90deg, #58a6ff, #d2a8ff)";
    hudHpText.textContent = "∞ HP (GOD)";
  } else {
    const hpRatio = Math.max(0, player.hp / player.maxHp);
    hudHpFill.style.width = `${hpRatio * 100}%`;
    hudHpFill.style.background =
      hpRatio > 0.5
        ? "linear-gradient(90deg, #2ea043, #3fb950)"
        : hpRatio > 0.25
          ? "linear-gradient(90deg, #d29922, #e3b341)"
          : "linear-gradient(90deg, #da3633, #f85149)";
    hudHpText.textContent = `${Math.max(0, Math.ceil(player.hp))} / ${player.maxHp}`;
  }

  const rollReady = 1 - player.rollCooldown / player.rollMaxCooldown;
  hudDashFill.style.width = `${Math.max(0, Math.min(1, rollReady)) * 100}%`;

  hudLevel.textContent = `LVL ${player.level}`;
  hudXpFill.style.width = `${Math.min(100, (player.xp / player.xpToNext) * 100)}%`;

  hudZone.textContent = world.name;
  hudZone.className = `zone-pill ${world.id === "area1" ? "area1" : world.id === "area2" ? "area2" : ""}`;

  const hour = getHour();
  const hh = String(Math.floor(hour)).padStart(2, "0");
  const mm = String(Math.floor((hour % 1) * 60)).padStart(2, "0");
  const night = isNightTime();
  hudTimePill.classList.toggle("night", night);
  hudTimeIcon.textContent = night ? "🌙" : "☀️";
  hudTimeText.textContent = night ? `NIGHT ${hh}:${mm} (SPIDERS)` : `DAY ${hh}:${mm}`;

  const curW = player.getCurrentWeight();
  const maxW = player.maxWeight;
  hudWeightText.textContent = `${curW} / ${maxW} kg`;
  hudWeightText.style.color = curW > maxW ? "#f85149" : "#f0f6fc";

  hudPackSlots.textContent = `${player.inventory.length} / ${player.backpack.slots}`;
  hudScore.textContent = world.isZelda ? `💎 ${player.rupees}` : score.toLocaleString();

  const w = player.weapon;
  hudWeaponName.textContent = w.name.toUpperCase();
  hudWeaponName.style.color = w.color;

  if (player.infiniteAmmo || world.id === "base") {
    hudAmmo.textContent = `∞ [${AMMO_TYPES[w.ammoType].name}]`;
    hudReloadHint.textContent = `Melee: ${player.meleeWeapon.name}`;
  } else if (player.reloadTimer > 0) {
    hudAmmo.textContent = "RELOADING...";
    hudReloadHint.textContent = `${player.reloadTimer.toFixed(1)}s`;
  } else {
    const curAmmo = player.ammo[player.activeWeaponId];
    const resAmmo = player.getActiveReserve();
    const aName = AMMO_TYPES[w.ammoType].name;
    hudAmmo.textContent = `${curAmmo} | ${resAmmo} [${aName}]`;
    if (curAmmo === 0 && resAmmo === 0) {
      hudReloadHint.textContent = `NO ${aName.toUpperCase()} (Space: Melee)`;
    } else if (curAmmo < w.magSize && resAmmo > 0) {
      hudReloadHint.textContent = player.isAiming ? "🎯 AIMING • R to Reload" : "R to Reload";
    } else {
      const hillTag = isOnHill(player.x, player.y, world.hills) ? "⛰️ HIGH GROUND • " : "";
      const aimTag = player.isAiming ? "🎯 AIMING • " : "";
      hudReloadHint.textContent = `${aimTag}${hillTag}Ready`;
    }
  }

  // 2 Main Weapon Slots + Melee in bottom bar
  weaponBarEl.innerHTML = "";
  for (let s = 0; s < 2; s++) {
    const wid = player.mainSlots[s];
    const el = document.createElement("div");
    if (wid) {
      const gw = player.getWeaponDef(wid);
      el.className = `weapon-slot ${player.activeSlot === s ? "active" : ""}`;
      el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:${gw.color}">${gw.name}</span>`;
    } else {
      el.className = "weapon-slot";
      el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:#6e7681">Empty</span>`;
    }
    weaponBarEl.appendChild(el);
  }
  const meleeEl = document.createElement("div");
  meleeEl.className = "weapon-slot";
  meleeEl.innerHTML = `<span class="slot-num">SPACE</span><span class="slot-name" style="color:${player.meleeWeapon.color}">${player.meleeWeapon.name}</span>`;
  weaponBarEl.appendChild(meleeEl);

  // Storm HUD indicator
  const inStorm =
    world.stormZone &&
    Math.hypot(player.x - world.stormZone.x, player.y - world.stormZone.y) <= world.stormZone.radius;
  if (inStorm) {
    hudStorm.classList.remove("hidden");
    hudStorm.classList.toggle("danger", !player.hasStormSuit);
    hudStorm.textContent = player.hasStormSuit ? "🧥 IN STORM (PROTECTED)" : "⚡ IN STORM! TAKING DAMAGE";
  } else if (player.hasStormSuit) {
    hudStorm.classList.remove("hidden", "danger");
    hudStorm.textContent = "🧥 STORM SUIT";
  } else {
    hudStorm.classList.add("hidden");
  }

  // Giant Boss HP & Blue Shield Bar when boss sees you
  const visibleBoss = enemies.find(
    (e) => e.isBoss && Math.hypot(e.x - player.x, e.y - player.y) <= 780
  );
  if (visibleBoss) {
    bossHud.classList.remove("hidden");
    bossHudName.textContent = visibleBoss.displayName;
    bossHudHpText.textContent = `${Math.max(0, Math.ceil(visibleBoss.hp)).toLocaleString()} / ${visibleBoss.maxHp.toLocaleString()}`;
    bossHpFill.style.width = `${Math.max(0, (visibleBoss.hp / visibleBoss.maxHp) * 100)}%`;

    if (visibleBoss.shieldActive) {
      bossShieldTrack.classList.remove("hidden");
      bossShieldFill.style.width = "100%";
      bossHudName.textContent = `${visibleBoss.displayName} (SHIELD: PERFECT GUARD TO BREAK!)`;
    } else {
      bossShieldTrack.classList.add("hidden");
    }
  } else {
    bossHud.classList.add("hidden");
  }
}

function damagePlayer(amount, bypassArmor = false) {
  if (player.godMode || player.invulnTimer > 0 || world.id === "base") return;

  const finalDmg = bypassArmor ? amount : Math.max(1, Math.round(amount * (1 - player.armorDefense)));
  player.hp -= finalDmg;
  player.invulnTimer = 0.45;
  player.hitFlash = 0.14;
  screenShake = Math.max(screenShake, 7);
  sfx.playerHurt();
  spawnParticles(player.x, player.y, "#58a6ff", 10, 170);

  if (player.hp <= 0) {
    player.hp = 0;
    updateHud();
    spawnParticles(player.x, player.y, "#79c0ff", 28, 240);
    triggerGameOver();
  }
}

function tryCollectLoot(loot, x, y) {
  if (loot.kind === "part") {
    const p = WEAPON_PARTS[loot.partId];
    if (player.addItem({ kind: "part", partId: loot.partId }) === "added") {
      bannerText = `FOUND PART: ${p.name.toUpperCase()}!`;
      bannerTimer = 2.0;
      sfx.pickup();
    }
    return true;
  }

  if (loot.kind === "heal") {
    const h = HEALING_ITEMS[loot.healId];
    if (player.addItem({ kind: "heal", healId: loot.healId }) === "added") {
      bannerText = `FOUND: ${h.name.toUpperCase()}!`;
      bannerTimer = 1.8;
      sfx.pickup();
    }
    return true;
  }

  if (loot.kind === "headgear" || loot.kind === "armor" || loot.kind === "melee") {
    if (player.addItem(loot) === "added") {
      const label =
        loot.kind === "headgear"
          ? HEADGEAR[loot.gearId].name
          : loot.kind === "armor"
            ? ARMOR[loot.gearId].name
            : MELEE_WEAPONS[loot.meleeId].name;
      bannerText = `FOUND: ${label.toUpperCase()}!`;
      bannerTimer = 2.0;
      sfx.pickup();
    }
    return true;
  }

  if (loot.kind === "storm_suit") {
    player.hasStormSuit = true;
    bannerText = "EQUIPPED STORM PROTECTION SUIT! IMMUNE TO STORM";
    bannerTimer = 3.2;
    sfx.levelUp();
    return true;
  }

  if (loot.kind === "teleporter") {
    player.teleporterUnlocked = true;
    bannerText = "TELEPORTER ACQUIRED! FAST-TRAVEL TO AREA 2 UNLOCKED AT BASE";
    bannerTimer = 3.4;
    sfx.levelUp();
    return true;
  }

  if (loot.kind === "backpack") {
    if (player.equipBackpack(loot.backpackId)) {
      bannerText = `EQUIPPED ${BACKPACKS[loot.backpackId].name.toUpperCase()} (${BACKPACKS[loot.backpackId].slots} SLOTS)!`;
      bannerTimer = 2.4;
      sfx.levelUp();
      return true;
    }
    return false;
  }

  if (loot.kind === "weapon") {
    const wCfg = WEAPONS[loot.weaponId];
    const aType = wCfg.ammoType;
    const dropAmt = AMMO_TYPES[aType].dropAmount;
    player.reserveAmmo[aType] = (player.reserveAmmo[aType] || 0) + dropAmt;
    const res = player.addItem({ kind: "weapon", weaponId: loot.weaponId });
    if (res === "added") {
      bannerText = `FOUND: ${wCfg.name.toUpperCase()} (+${dropAmt} ${AMMO_TYPES[aType].name})`;
      bannerTimer = 2.2;
      sfx.pickup();
      return true;
    }
    if (res === "already_owned") {
      bannerText = `+${dropAmt} ${AMMO_TYPES[aType].name} (${wCfg.name.toUpperCase()})`;
      bannerTimer = 1.6;
      sfx.pickup();
      return true;
    }
    bannerText = "BACKPACK FULL! PRESS (I) TO DROP AN ITEM";
    bannerTimer = 2.2;
    pickups.push(new Pickup(x, y, "weapon", loot.weaponId));
    return true;
  }

  if (loot.kind === "medkit") {
    if (player.hp < player.maxHp) {
      player.hp = Math.min(player.maxHp, player.hp + 45);
      bannerText = "+45 HP MEDKIT";
      bannerTimer = 1.5;
      sfx.pickup();
      return true;
    }
    if (player.addItem({ kind: "medkit" }) === "added") {
      bannerText = "STORED MEDKIT IN BACKPACK";
      bannerTimer = 1.6;
      sfx.pickup();
      return true;
    }
    pickups.push(new Pickup(x, y, "medkit"));
    return true;
  }
  return false;
}

function getNearbyBaseAction() {
  if (!world || world.id !== "base" || !world.stations) return null;
  const s = world.stations;
  if (Math.hypot(player.x - s.stashPad.x, player.y - s.stashPad.y) <= s.stashPad.radius + 16) {
    return { kind: "stash", text: "Press (E) to Open Stash & Inventory" };
  }
  if (Math.hypot(player.x - s.bedPad.x, player.y - s.bedPad.y) <= s.bedPad.radius + 16) {
    return { kind: "sleep", text: "Press (E) to Sleep (Advance Day/Night)" };
  }
  for (const pad of s.deployPads) {
    if (Math.hypot(player.x - pad.x, player.y - pad.y) <= pad.radius + 16) {
      const unlocked =
        pad.areaId === "area1" ||
        (player.teleporterUnlocked && player.unlockedAreas.has(pad.areaId));
      if (unlocked) {
        return { kind: "deploy", areaId: pad.areaId, text: `Press (E) to Deploy to ${pad.label}` };
      }
      return {
        kind: "locked",
        text: player.teleporterUnlocked
          ? `${pad.label} Locked — Reach via previous Area's Sector Gate!`
          : `${pad.label} Locked — Find Teleporter in Area 2 via Secret Tunnel!`,
      };
    }
  }
  return null;
}

function openTeleporterModal() {
  state = "inventory";
  input.shooting = false;
  teleporterList.innerHTML = "";
  const areaNames = [
    "Area 1: Outskirts",
    "Area 2: Underground Lab",
    "Area 3: Industrial Yard",
    "Area 4: Military Airfield",
    "Area 5: Scorched Wastes",
    "Area 6: Obsidian Citadel",
    "Area 7: Apex Wasteland",
  ];
  for (let i = 1; i <= 7; i++) {
    const id = `area${i}`;
    const btn = document.createElement("button");
    btn.className = "tele-btn";
    const unlocked = player.unlockedAreas.has(id);
    btn.disabled = !unlocked;
    btn.textContent = unlocked ? areaNames[i - 1] : `${areaNames[i - 1]} (Locked — Reach via Gate)`;
    btn.addEventListener("click", () => {
      teleporterScreen.classList.add("hidden");
      state = "playing";
      enterZone(id);
      lastTime = performance.now();
    });
    teleporterList.appendChild(btn);
  }
  teleporterScreen.classList.remove("hidden");
}

function traceMirrorLaser(p) {
  if (!p || !p.emitter || !p.receiver) return false;
  const dirs = [
    { dx: 0, dy: -1 },   // 0: N
    { dx: 0.707, dy: -0.707 }, // 1: NE
    { dx: 1, dy: 0 },    // 2: E
    { dx: 0.707, dy: 0.707 },  // 3: SE
    { dx: 0, dy: 1 },    // 4: S
    { dx: -0.707, dy: 0.707 }, // 5: SW
    { dx: -1, dy: 0 },   // 6: W
    { dx: -0.707, dy: -0.707 }, // 7: NW
  ];
  for (const t of p.terminals) t.on = false;

  const path = [{ x: p.emitter.x, y: p.emitter.y }];
  let cx = p.emitter.x;
  let cy = p.emitter.y;
  let d = dirs[p.emitter.dir];
  const visited = new Set();

  for (let bounce = 0; bounce < 8; bounce++) {
    let bestT = Infinity;
    let hitTarget = null;
    let hitType = null;

    // Check crystal receiver
    const rdx = p.receiver.x - cx;
    const rdy = p.receiver.y - cy;
    const rProj = rdx * d.dx + rdy * d.dy;
    if (rProj > 20) {
      const perp = Math.abs(rdx * d.dy - rdy * d.dx);
      if (perp <= 34 && rProj < bestT) {
        bestT = rProj;
        hitTarget = p.receiver;
        hitType = "receiver";
      }
    }

    // Check mirrors
    for (const m of p.terminals) {
      if (visited.has(m.index)) continue;
      const mdx = m.x - cx;
      const mdy = m.y - cy;
      const mProj = mdx * d.dx + mdy * d.dy;
      if (mProj > 20) {
        const perp = Math.abs(mdx * d.dy - mdy * d.dx);
        if (perp <= 34 && mProj < bestT) {
          bestT = mProj;
          hitTarget = m;
          hitType = "mirror";
        }
      }
    }

    if (hitType === "receiver") {
      path.push({ x: hitTarget.x, y: hitTarget.y });
      p.laserPath = path;
      return true;
    } else if (hitType === "mirror") {
      visited.add(hitTarget.index);
      hitTarget.on = true;
      path.push({ x: hitTarget.x, y: hitTarget.y });
      cx = hitTarget.x;
      cy = hitTarget.y;
      d = dirs[hitTarget.dir];
    } else {
      path.push({ x: cx + d.dx * 1500, y: cy + d.dy * 1500 });
      break;
    }
  }
  p.laserPath = path;
  return false;
}

function interactVaultPuzzle() {
  if (!world || !world.puzzle || world.puzzle.solved) return false;
  const p = world.puzzle;
  for (const term of p.terminals) {
    if (Math.hypot(player.x - term.x, player.y - term.y) <= 58) {
      sfx.pickup();
      const idx = term.index;
      if (p.type === "ring6") {
        p.terminals[(idx + 5) % 6].on = !p.terminals[(idx + 5) % 6].on;
        p.terminals[idx].on = !p.terminals[idx].on;
        p.terminals[(idx + 1) % 6].on = !p.terminals[(idx + 1) % 6].on;
        if (p.terminals.every((t) => t.on)) solveVaultPuzzle();
      } else if (p.type === "mirror_laser") {
        term.dir = (term.dir + 1) % 8;
        if (traceMirrorLaser(p)) solveVaultPuzzle();
      } else if (p.type === "chrono_core") {
        if (term.stage === 1) {
          term.on = true;
          if (p.terminals[0].on && p.terminals[1].on && !p.stage2Unlocked) {
            p.stage2Unlocked = true;
            p.timer = p.timeLimit;
            sfx.levelUp();
            bannerText = "INNER GATE OPEN! LIGHT CORE 3, 4, 5 IN 12s!";
            bannerTimer = 2.2;
          }
        } else if (term.stage === 2) {
          if (!p.stage2Unlocked) {
            sfx.playerHurt();
            bannerText = "OUTER LOCKS 1 & 2 MUST BE LIT FIRST!";
            bannerTimer = 1.6;
          } else {
            term.on = true;
            if (p.terminals.every((t) => t.on)) solveVaultPuzzle();
          }
        }
      } else if (p.type === "matrix9") {
        const r = Math.floor(idx / 3);
        const c = idx % 3;
        const flip = (rr, cc) => {
          if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) {
            p.terminals[rr * 3 + cc].on = !p.terminals[rr * 3 + cc].on;
          }
        };
        flip(r, c);
        flip(r - 1, c);
        flip(r + 1, c);
        flip(r, c - 1);
        flip(r, c + 1);
        if (p.terminals.every((t) => t.on)) solveVaultPuzzle();
      }
      return true;
    }
  }
  return false;
}

function solveVaultPuzzle() {
  if (!world || !world.puzzle) return;
  world.puzzle.solved = true;
  sfx.levelUp();
  screenShake = 10;
  for (const e of enemies) {
    if (e.sealed) e.sealed = false;
  }
  bannerText = `PUZZLE SOLVED! DIVINE BEAST ${world.puzzle.beastName} AWAKENS!`;
  bannerTimer = 3.0;
}

function handleInteract() {
  if (!world) return;
  if (world.puzzle && interactVaultPuzzle()) return;
  if (world.id === "base") {
    if (!duckShrineFound && Math.hypot(player.x - 75, player.y - 75) < 55) {
      duckShrineFound = true;
      player.spendableXp += 500;
      player.hp = player.maxHp;
      const bonusId = AREA1_ORDER[Math.min(AREA1_ORDER.length - 1, 4)] || "makarov";
      player.discoveredWeapons.add(bonusId);
      player.stash.push({ kind: "weapon", weaponId: bonusId });
      sfx.levelUp();
      bannerText = "🥚 EASTER EGG FOUND: SECRET DUCKOV SHRINE! (+500 XP & Rare Gun in Stash!)";
      bannerTimer = 3.8;
      return;
    }
    const act = getNearbyBaseAction();
    if (!act) return;
    if (act.kind === "stash") {
      toggleInventory();
    } else if (act.kind === "sleep") {
      sleepAdvanceTime();
    } else if (act.kind === "deploy") {
      enterZone(act.areaId);
    } else if (act.kind === "locked") {
      sfx.emptyClick();
      bannerText = act.text;
      bannerTimer = 2.4;
    }
  }
}

function sleepAdvanceTime(target = null) {
  if (target === "dawn") {
    timeOfDay = 0.25; // 06:00
  } else if (target === "night") {
    timeOfDay = 0.84; // 20:10
  } else {
    // Toggle between Dawn and Night
    timeOfDay = isNightTime() ? 0.25 : 0.84;
  }
  wasNight = isNightTime();
  sfx.pickup();
  bannerText = isNightTime() ? "SLEPT UNTIL NIGHT (20:10)" : "SLEPT UNTIL DAWN (06:00)";
  bannerTimer = 2.0;
  updateHud();
}

function update(dt) {
  if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);
  if (bannerTimer > 0) bannerTimer -= dt;

  // 1 game minute = 1 real second
  timeOfDay = (timeOfDay + dt / CYCLE_DURATION) % 1;
  const night = isNightTime();
  if (world.id !== "base") {
    if (night && !wasNight) {
      bannerText = "NIGHTFALL — SPIDERS ARE COMING OUT!";
      bannerTimer = 2.6;
      sfx.levelUp();
    } else if (!night && wasNight) {
      bannerText = "DAWN — SPIDERS RETREATING";
      bannerTimer = 2.4;
      enemies = enemies.filter((e) => !e.isSpider);
    }
  }
  wasNight = night;

  if (catovSync && player && world) {
    catovSync.sendState({
      x: player.x,
      y: player.y,
      angle: player.angle,
      hp: player.hp,
      maxHp: player.maxHp,
      zone: world.id,
    });
  }

  if (night && world.id !== "base") {
    spiderSpawnTimer -= dt;
    const spiderCount = enemies.filter((e) => e.isSpider).length;
    if (spiderSpawnTimer <= 0 && spiderCount < 10) {
      spiderSpawnTimer = 3.5;
      spawnNightSpider();
    }
  }

  const worldMouse = {
    x: screenMouse.x + camera.x,
    y: screenMouse.y + camera.y,
  };

  player.update(dt, input, worldMouse, world);
  if (input.rollTriggered) {
    input.rollTriggered = false;
    sfx.dash();
    spawnParticles(player.x, player.y, "#58a6ff", 8, 120);
  }

  // Smooth camera follow
  if (world.width <= viewport.width) {
    camera.x = (world.width - viewport.width) / 2;
  } else {
    const targetCamX = Math.max(0, Math.min(world.width - viewport.width, player.x - viewport.width / 2));
    camera.x += (targetCamX - camera.x) * Math.min(1, dt * 10);
  }
  if (world.height <= viewport.height) {
    camera.y = (world.height - viewport.height) / 2;
  } else {
    const targetCamY = Math.max(0, Math.min(world.height - viewport.height, player.y - viewport.height / 2));
    camera.y += (targetCamY - camera.y) * Math.min(1, dt * 10);
  }

  // Base stations
  if (world.id === "base" && world.stations) {
    const pad = world.stations.healPad;
    if (Math.hypot(player.x - pad.x, player.y - pad.y) <= pad.radius + player.radius) {
      if (player.hp < player.maxHp) {
        player.hp = Math.min(player.maxHp, player.hp + 35 * dt);
      }
    }
    const act = getNearbyBaseAction();
    if (act) {
      basePrompt.textContent = act.text;
      basePrompt.classList.remove("hidden");
    } else {
      basePrompt.classList.add("hidden");
    }
  } else {
    basePrompt.classList.add("hidden");
  }

  // Storm Zone damage tick
  if (world.stormZone) {
    const inStorm =
      Math.hypot(player.x - world.stormZone.x, player.y - world.stormZone.y) <= world.stormZone.radius;
    if (inStorm && !player.hasStormSuit) {
      stormTickTimer += dt;
      if (stormTickTimer >= 0.65) {
        stormTickTimer = 0;
        damagePlayer(7);
      }
    } else {
      stormTickTimer = 0;
    }
  }

  // Divine Beast Puzzle HUD & Timed Puzzle tick
  if (world.puzzle && !world.puzzle.solved) {
    const p = world.puzzle;
    if (p.type === "mirror_laser" && (!p.laserPath || p.laserPath.length === 0)) {
      traceMirrorLaser(p);
    }
    puzzleHud.classList.remove("hidden");
    puzzleTitle.textContent = `DIVINE BEAST ${p.beastName}: ${p.title}`;
    puzzleHint.textContent = p.hint;

    if (p.type === "chrono_core" && p.stage2Unlocked) {
      p.timer -= dt;
      if (p.timer <= 0) {
        p.timer = 0;
        p.stage2Unlocked = false;
        for (const t of p.terminals) t.on = false;
        sfx.playerHurt();
        bannerText = "CORE TIMED OUT! ALL LOCKS RESET";
        bannerTimer = 1.8;
      }
    }

    const onCount = p.terminals.filter((t) => t.on).length;
    puzzleStatus.textContent =
      p.type === "chrono_core" && p.stage2Unlocked
        ? `STAGE 2 ACTIVE: ${onCount}/5 LIT (${p.timer.toFixed(1)}s)`
        : p.type === "mirror_laser"
          ? `Mirrors Lit: ${onCount}/4 → Aim into Crystal`
          : `Nodes Lit: ${onCount} / ${p.terminals.length}`;

    const nearTerm = p.terminals.find((t) => Math.hypot(player.x - t.x, player.y - t.y) <= 58);
    if (nearTerm) {
      basePrompt.textContent = nearTerm.isMirror
        ? `Press (E) to Rotate Mirror ${nearTerm.label} 45°`
        : `Press (E) to Toggle ${nearTerm.label}`;
      basePrompt.classList.remove("hidden");
    }
  } else {
    puzzleHud.classList.add("hidden");
  }

  // Zelda Master Blade Pedestal pickup
  if (world.masterPedestal && !world.masterPedestal.taken) {
    const mp = world.masterPedestal;
    if (Math.hypot(player.x - mp.x, player.y - mp.y) <= 44) {
      mp.taken = true;
      player.meleeWeapon = MELEE_WEAPONS.master_sword;
      sfx.levelUp();
      spawnParticles(mp.x, mp.y, "#79c0ff", 24, 220);
      bannerText = "CLAIMED THE MASTER BLADE! (FIRES SWORD BEAMS ON SPACE!)";
      bannerTimer = 3.5;
    }
  }

  // Secret Tunnel / Sector Gate / Vault Return Ladder
  if (world.tunnel && Math.hypot(player.x - world.tunnel.x, player.y - world.tunnel.y) <= world.tunnel.radius + player.radius) {
    sfx.levelUp();
    enterZone(world.tunnel.target || "area2");
    return;
  }

  // Area 7's 5th Underground Lab (Final Boss)
  if (world.bossLabPortal && Math.hypot(player.x - world.bossLabPortal.x, player.y - world.bossLabPortal.y) <= world.bossLabPortal.radius + player.radius) {
    sfx.levelUp();
    enterZone("boss_lab");
    return;
  }

  // Area 7's 4 Underground Vault Entrances
  if (world.vaults && world.vaults.length > 0) {
    for (const v of world.vaults) {
      if (Math.hypot(player.x - v.x, player.y - v.y) <= v.radius + player.radius) {
        sfx.levelUp();
        enterZone("vault", v.vaultIndex);
        return;
      }
    }
  }

  // Green Escape Areas (Extraction back to Base)
  if (world.escapes && world.escapes.length > 0) {
    const inEscape = world.escapes.some(
      (ez) => Math.hypot(player.x - ez.x, player.y - ez.y) <= ez.radius
    );
    if (inEscape) {
      extractProgress += dt;
      extractBar.classList.remove("hidden");
      extractFill.style.width = `${Math.min(100, (extractProgress / EXTRACT_TIME) * 100)}%`;
      extractLabel.textContent = `EXTRACTING TO BASE... ${(EXTRACT_TIME - extractProgress).toFixed(1)}s`;
      if (extractProgress >= EXTRACT_TIME) {
        const gainedXp = 120 + raidKills * 25;
        const lvls = player.addXp(gainedXp);
        sfx.levelUp();
        bannerText =
          lvls > 0
            ? `EXTRACTED! +${gainedXp} XP — LEVEL UP! LVL ${player.level} (+${Math.round((player.damageMultiplier - 1) * 100)}% DMG)`
            : `EXTRACTED! +${gainedXp} XP`;
        bannerTimer = 3.2;
        enterZone("base");
        return;
      }
    } else {
      extractProgress = 0;
      extractBar.classList.add("hidden");
    }
  }

  // Player shooting (infinite ammo when enabled or in Home Base)
  if (input.shooting && player.fireCooldown <= 0 && player.reloadTimer <= 0) {
    const w = player.weapon;
    const freeAmmo = player.infiniteAmmo || world.id === "base";
    const resAmmo = player.getActiveReserve();
    if (!freeAmmo && player.ammo[w.id] <= 0) {
      if (resAmmo > 0) {
        player.startReload();
      } else {
        player.fireCooldown = 0.25;
        sfx.emptyClick();
        bannerText = `OUT OF ${AMMO_TYPES[w.ammoType].name.toUpperCase()}! PRESS SPACE FOR MELEE`;
        bannerTimer = 1.2;
      }
    } else {
      if (!freeAmmo) player.ammo[w.id] -= 1;
      player.fireCooldown = w.fireRate / player.fireRateMultiplier;
      player.muzzleFlash = 0.05;

      const bx = player.x + Math.cos(player.angle) * (w.barrelLen + 2);
      const by = player.y + Math.sin(player.angle) * (w.barrelLen + 2);
      const onHill = isOnHill(player.x, player.y, world.hills);
      const dmg = Math.round(w.damage * player.damageMultiplier * (onHill ? 1.2 : 1));
      const spd = w.bulletSpeed * player.bulletSpeedMultiplier * (player.isAiming ? 1.2 : 1) * (onHill ? 1.15 : 1);
      const spr = w.spread * (player.isAiming ? 0.4 : 1);

      for (let p = 0; p < w.pellets; p++) {
        const a = player.angle + (Math.random() - 0.5) * spr;
        spawnBullet(bx, by, a, spd, dmg, true, w.color, w.bulletRadius, w.explosiveRadius);
      }
      sfx.shoot();

      if (!freeAmmo && player.ammo[w.id] === 0 && player.getActiveReserve() > 0) {
        player.startReload();
      }
    }
  }

  // Open loot crates on walk-over
  for (const crate of world.crates) {
    if (crate.opened) continue;
    if (Math.hypot(player.x - crate.x, player.y - crate.y) <= player.radius + crate.radius + 8) {
      crate.opened = true;
      spawnParticles(crate.x, crate.y, "#f2cc60", 14, 150);
      tryCollectLoot(crate.loot, crate.x, crate.y);
    }
  }

  // Update enemies
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    e.update(dt, player, world, spawnBullet);

    for (let j = i + 1; j < enemies.length; j++) {
      const o = enemies[j];
      const dx = o.x - e.x;
      const dy = o.y - e.y;
      const dist = Math.hypot(dx, dy);
      const minDist = e.radius + o.radius + 4;
      if (dist > 0 && dist < minDist) {
        const push = (minDist - dist) * 0.5;
        const nx = dx / dist;
        const ny = dy / dist;
        e.x -= nx * push;
        e.y -= ny * push;
        o.x += nx * push;
        o.y += ny * push;
      }
    }

    if (e.typeKey === "final_boss" && e.axeState === "swing" && !e.axeSwingHit && !e.axeParried) {
      if (Math.hypot(player.x - e.x, player.y - e.y) <= 122) {
        e.axeSwingHit = true;
        damagePlayer(100, false); // 100 damage, does NOT bypass armor
      }
    }

    if (!e.isDummy && Math.hypot(player.x - e.x, player.y - e.y) < player.radius + e.radius) {
      damagePlayer(e.isSpider ? 20 : 8);
    }
  }

  // Update bullets
  for (let i = bullets.length - 1; i >= 0; i--) {
    const b = bullets[i];
    if (!b) continue;
    b.update(dt, world, player);

    if (b.expiredHoming) {
      bullets.splice(i, 1);
      damagePlayer(b.damage, true);
      continue;
    }

    const hitWall = bulletHitsWalls(b.x, b.y, b.radius, world.walls);
    // Player shoots OVER sandbags; enemy bullets hit sandbags!
    const hitSandbag = !b.fromPlayer && bulletHitsWalls(b.x, b.y, b.radius, world.sandbags);

    if (b.dead || hitWall || hitSandbag) {
      if (b.isBossBomb) {
        explodeBossBomb(b.x, b.y, b.explosiveRadius, b.damage);
      } else if (b.fromPlayer && b.explosiveRadius > 0) {
        explodeAt(b.x, b.y, b.explosiveRadius, b.damage);
      } else {
        spawnParticles(b.x, b.y, hitSandbag ? "#d2b48c" : b.color, 3, 60);
      }
      bullets.splice(i, 1);
      continue;
    }

    if (b.fromPlayer) {
      let hit = false;
      // Allow player bullets to shoot down boss's small homing bullets
      for (let k = bullets.length - 1; k >= 0; k--) {
        if (k === i) continue;
        const eb = bullets[k];
        if (!eb || eb.fromPlayer || !eb.isHoming) continue;
        const dx = b.x - eb.x;
        const dy = b.y - eb.y;
        if (dx * dx + dy * dy <= (b.radius + eb.radius + 6) ** 2) {
          spawnParticles(eb.x, eb.y, "#ff7b72", 8, 120);
          sfx.hit();
          bullets.splice(k, 1);
          if (k < i) i--;
          hit = true;
          break;
        }
      }
      if (hit) {
        bullets.splice(i, 1);
        continue;
      }

      for (let j = enemies.length - 1; j >= 0; j--) {
        const e = enemies[j];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy <= (b.radius + e.radius) ** 2) {
          hit = true;
          if (b.explosiveRadius > 0) {
            explodeAt(b.x, b.y, b.explosiveRadius, b.damage);
          } else {
            spawnParticles(b.x, b.y, e.accent, 4, 90);
            damageEnemy(j, b.damage);
          }
          break;
        }
      }
      if (hit) bullets.splice(i, 1);
    } else {
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      if (dx * dx + dy * dy <= (b.radius + player.radius) ** 2) {
        bullets.splice(i, 1);
        if (b.isBossBomb) {
          explodeBossBomb(b.x, b.y, b.explosiveRadius, b.damage);
        } else {
          damagePlayer(b.damage, b.isHoming);
        }
      }
    }
  }

  // Ground pickups
  for (let i = pickups.length - 1; i >= 0; i--) {
    const p = pickups[i];
    p.update(dt);
    if (p.life <= 0) {
      pickups.splice(i, 1);
      continue;
    }
    if (Math.hypot(p.x - player.x, p.y - player.y) <= p.radius + player.radius + 6) {
      if (p.kind === "weapon") {
        const res = player.addItem({
          kind: "weapon",
          weaponId: p.weaponId,
          preloaded: Math.ceil(WEAPONS[p.weaponId].magSize * 0.5),
        });
        if (res === "added" || res === "already_owned") {
          sfx.pickup();
          pickups.splice(i, 1);
        }
      } else if (p.kind === "ammo") {
        player.reserveAmmo[p.ammoType] = (player.reserveAmmo[p.ammoType] || 0) + p.amount;
        sfx.pickup();
        pickups.splice(i, 1);
      } else if (p.kind === "medkit") {
        if (player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + 35);
          sfx.pickup();
          pickups.splice(i, 1);
        } else if (player.addItem({ kind: "medkit" }) === "added") {
          sfx.pickup();
          pickups.splice(i, 1);
        }
      } else if (p.kind === "rupee") {
        player.rupees += p.amount;
        score += p.amount * 10;
        sfx.pickup();
        pickups.splice(i, 1);
      } else if (p.kind === "heart") {
        player.hp = Math.min(player.maxHp, player.hp + 25);
        sfx.pickup();
        pickups.splice(i, 1);
      } else if (p.kind === "backpack") {
        if (player.equipBackpack(p.backpackId)) {
          sfx.levelUp();
          pickups.splice(i, 1);
        }
      }
    }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    particles[i].update(dt);
    if (particles[i].life <= 0) particles.splice(i, 1);
  }

  updateHud();
}

function drawWorld() {
  if (world.isZelda) {
    ctx.fillStyle = "#112817";
    ctx.fillRect(camera.x, camera.y, viewport.width, viewport.height);
  }
  const step = 64;
  const startX = Math.max(0, Math.floor(camera.x / step) * step);
  const startY = Math.max(0, Math.floor(camera.y / step) * step);
  const endX = Math.min(world.width, camera.x + viewport.width + step);
  const endY = Math.min(world.height, camera.y + viewport.height + step);

  ctx.strokeStyle = world.id === "area2" ? "rgba(163, 113, 247, 0.05)" : "rgba(255, 255, 255, 0.035)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = startX; x <= endX; x += step) {
    ctx.moveTo(x, startY);
    ctx.lineTo(x, endY);
  }
  for (let y = startY; y <= endY; y += step) {
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
  }
  ctx.stroke();

  if (world.id === "area1") {
    ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
    ctx.fillRect(world.width / 2 - 45, 200, 90, world.height - 400);
    ctx.fillRect(200, world.height / 2 - 45, world.width - 400, 90);
  }

  // Hills (topographic contour plateaus for high-ground bonus)
  if (world.hills) {
    for (const hill of world.hills) {
      if (
        hill.x + hill.radius < camera.x ||
        hill.x - hill.radius > camera.x + viewport.width ||
        hill.y + hill.radius < camera.y ||
        hill.y - hill.radius > camera.y + viewport.height
      ) {
        continue;
      }
      ctx.beginPath();
      ctx.arc(hill.x, hill.y, hill.radius, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(63, 185, 80, 0.09)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(63, 185, 80, 0.28)";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hill.x, hill.y, hill.radius * 0.62, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(63, 185, 80, 0.08)";
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(126, 231, 135, 0.35)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⛰️ HILL (+20% DMG)", hill.x, hill.y + 4);
    }
  }

  ctx.strokeStyle = world.id === "base" ? "#3fb950" : "#f85149";
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, world.width, world.height);

  // Base stations
  if (world.id === "base" && world.stations) {
    const drawPad = (pad, color, labelOverride = null) => {
      ctx.beginPath();
      ctx.arc(pad.x, pad.y, pad.radius, 0, Math.PI * 2);
      ctx.fillStyle = `${color}33`;
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = color;
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(labelOverride || pad.label, pad.x, pad.y + 4);
    };
    drawPad(world.stations.healPad, "#3fb950");
    drawPad(world.stations.stashPad, "#f2cc60");
    drawPad(world.stations.bedPad, "#a371f7");
    for (const pad of world.stations.deployPads) {
      const unlocked =
        pad.areaId === "area1" ||
        (player.teleporterUnlocked && player.unlockedAreas.has(pad.areaId));
      drawPad(pad, unlocked ? "#58a6ff" : "#6e7681", unlocked ? pad.label : `${pad.label} 🔒`);
    }
  }

  // Storm Zone
  if (world.stormZone) {
    const sz = world.stormZone;
    ctx.beginPath();
    ctx.arc(sz.x, sz.y, sz.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(137, 87, 229, 0.14)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.setLineDash([12, 8]);
    ctx.strokeStyle = "#a371f7";
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#d2a8ff";
    ctx.font = "800 14px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(sz.label, sz.x, sz.y - sz.radius + 28);
  }

  // Green Escape Areas
  for (const ez of world.escapes) {
    ctx.beginPath();
    ctx.arc(ez.x, ez.y, ez.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(46, 160, 67, 0.2)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3fb950";
    ctx.stroke();
    ctx.fillStyle = "#56d364";
    ctx.font = "800 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ez.label, ez.x, ez.y + 4);
  }

  // Secret Tunnel / Sector Gate
  if (world.tunnel) {
    const t = world.tunnel;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(163, 113, 247, 0.25)";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#d2a8ff";
    ctx.stroke();
    ctx.fillStyle = "#d2a8ff";
    ctx.font = "800 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(t.label, t.x, t.y - t.radius - 8);
  }

  // Area 7's 4 Underground Vaults
  if (world.vaults) {
    for (const v of world.vaults) {
      const cleared = player.divineBeastsCleared[v.vaultIndex];
      ctx.beginPath();
      ctx.arc(v.x, v.y, v.radius, 0, Math.PI * 2);
      ctx.fillStyle = cleared ? "rgba(63, 185, 80, 0.22)" : "rgba(248, 81, 73, 0.22)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = cleared ? "#3fb950" : "#f2cc60";
      ctx.stroke();
      ctx.fillStyle = cleared ? "#3fb950" : "#f2cc60";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(cleared ? `${v.label} (CLEARED)` : v.label, v.x, v.y - v.radius - 8);
    }
  }

  // Area 7's 5th Underground Lab Portal
  if (world.bossLabPortal) {
    const bp = world.bossLabPortal;
    ctx.beginPath();
    ctx.arc(bp.x, bp.y, bp.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(248, 81, 73, 0.25)";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ff7b72";
    ctx.stroke();
    ctx.fillStyle = "#ff7b72";
    ctx.font = "800 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(bp.label, bp.x, bp.y - bp.radius - 10);
  }

  // Zelda Temple Triforce, Master Blade Pedestal, Pots/Bushes & Dog NPCs
  if (world.isZelda) {
    ctx.save();
    ctx.translate(2200, 620);
    ctx.fillStyle = "rgba(242, 204, 96, 0.25)";
    ctx.strokeStyle = "#f2cc60";
    ctx.lineWidth = 2;
    const drawTri = (tx, ty, s) => {
      ctx.beginPath();
      ctx.moveTo(tx, ty - s);
      ctx.lineTo(tx - s, ty + s);
      ctx.lineTo(tx + s, ty + s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    };
    drawTri(0, -24, 22);
    drawTri(-22, 18, 22);
    drawTri(22, 18, 22);
    ctx.restore();

    if (world.masterPedestal) {
      const mp = world.masterPedestal;
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, 32, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(121, 192, 255, 0.18)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = "#79c0ff";
      ctx.stroke();
      ctx.fillStyle = "#79c0ff";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(mp.taken ? "PEDESTAL" : "🗡️ MASTER BLADE", mp.x, mp.y + 4);
    }

    if (world.destructibles) {
      for (const d of world.destructibles) {
        if (d.broken) continue;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fillStyle = d.kind === "pot" ? "#a46b3e" : "#2ea043";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = d.kind === "pot" ? "#d29922" : "#56d364";
        ctx.stroke();
      }
    }

    if (world.npcs) {
      for (const npc of world.npcs) {
        ctx.beginPath();
        ctx.arc(npc.x, npc.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = "#e3b341";
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = "#f2cc60";
        ctx.stroke();
        ctx.fillStyle = "#f2cc60";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`🐶 ${npc.name}`, npc.x, npc.y - 22);
        if (Math.hypot(player.x - npc.x, player.y - npc.y) <= 130) {
          ctx.fillStyle = "rgba(12, 16, 24, 0.9)";
          ctx.fillRect(npc.x - 160, npc.y - 58, 320, 24);
          ctx.fillStyle = "#f0f6fc";
          ctx.font = "11px sans-serif";
          ctx.fillText(npc.quote, npc.x, npc.y - 42);
        }
      }
    }
  }

  // Vault Puzzle Terminals, Conduits & Mirror Laser
  if (world.puzzle) {
    const p = world.puzzle;
    // Draw glowing conduit lines between ring/matrix nodes
    if (p.type === "ring6") {
      ctx.beginPath();
      for (let i = 0; i < p.terminals.length; i++) {
        const a = p.terminals[i];
        const b = p.terminals[(i + 1) % p.terminals.length];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.strokeStyle = "rgba(210, 168, 255, 0.25)";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    // Draw Mirror Laser Emitter, Crystal Receiver, and live Laser Beam
    if (p.type === "mirror_laser" && p.emitter && p.receiver) {
      if (p.laserPath && p.laserPath.length >= 2) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p.laserPath[0].x, p.laserPath[0].y);
        for (let k = 1; k < p.laserPath.length; k++) {
          ctx.lineTo(p.laserPath[k].x, p.laserPath[k].y);
        }
        ctx.strokeStyle = "#58a6ff";
        ctx.shadowColor = "#58a6ff";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4;
        ctx.stroke();
        ctx.restore();
      }
      // Emitter
      ctx.beginPath();
      ctx.arc(p.emitter.x, p.emitter.y, 24, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(88, 166, 255, 0.3)";
      ctx.fill();
      ctx.strokeStyle = "#58a6ff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#58a6ff";
      ctx.font = "800 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("LASER", p.emitter.x, p.emitter.y + 4);

      // Crystal Receiver
      ctx.beginPath();
      ctx.arc(p.receiver.x, p.receiver.y, 28, 0, Math.PI * 2);
      ctx.fillStyle = p.solved ? "rgba(63, 185, 80, 0.35)" : "rgba(242, 204, 96, 0.22)";
      ctx.fill();
      ctx.strokeStyle = p.solved ? "#3fb950" : "#f2cc60";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "#f2cc60";
      ctx.fillText("CRYSTAL", p.receiver.x, p.receiver.y + 4);
    }

    for (const term of p.terminals) {
      ctx.save();
      ctx.translate(term.x, term.y);
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fillStyle = term.on ? "rgba(63, 185, 80, 0.3)" : "rgba(210, 168, 255, 0.16)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = term.on ? "#3fb950" : "#d2a8ff";
      ctx.stroke();

      if (term.isMirror) {
        const a = (term.dir * Math.PI) / 4 - Math.PI / 2;
        ctx.rotate(a);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(22, 0);
        ctx.strokeStyle = "#58a6ff";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.rotate(-a);
      }

      ctx.fillStyle = "#f0f6fc";
      ctx.font = "800 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(term.label, 0, 4);
      ctx.restore();
    }
  }

  // Houses / Rooms
  for (const h of world.houses) {
    ctx.fillStyle = world.id === "area2" ? "rgba(88, 166, 255, 0.08)" : "rgba(139, 148, 158, 0.11)";
    ctx.fillRect(h.x, h.y, h.w, h.h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.font = "700 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(h.name.toUpperCase(), h.x + h.w / 2, h.y + 28);
  }

  // Secret Golden Duck Shrine in base corner (75, 75)
  if (world.id === "base") {
    ctx.save();
    ctx.translate(75, 75);
    ctx.fillStyle = duckShrineFound ? "#30363d" : "#f2cc60";
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#0d1117";
    ctx.font = "16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🦆", 0, 1);
    ctx.fillStyle = duckShrineFound ? "#8b949e" : "#f2cc60";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText(duckShrineFound ? "SHRINE CLAIMED" : "SECRET SHRINE [E]", 0, -26);
    ctx.restore();
  }

  // Loot crates
  for (const c of world.crates) {
    ctx.save();
    ctx.translate(c.x, c.y);
    const isTele = c.loot.kind === "teleporter";
    ctx.fillStyle = c.opened ? "#21262d" : isTele ? "#6e40c9" : "#9e6a03";
    ctx.strokeStyle = c.opened ? "#30363d" : isTele ? "#d2a8ff" : "#f2cc60";
    ctx.lineWidth = 2;
    ctx.fillRect(-14, -14, 28, 28);
    ctx.strokeRect(-14, -14, 28, 28);
    if (!c.opened) {
      ctx.fillStyle = isTele ? "#d2a8ff" : "#f2cc60";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        isTele ? "TELEPORTER" : c.loot.kind === "backpack" ? "PACK" : "LOOT",
        0,
        -20
      );
    }
    ctx.restore();
  }

  // Walls
  for (const w of world.walls) {
    ctx.fillStyle = w.isBase ? "#2ea043" : world.id === "area2" ? "#30363d" : "#484f58";
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.strokeStyle = w.isBase ? "#56d364" : "#6e7681";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(w.x, w.y, w.w, w.h);
  }

  // Sandbags (player can shoot over them, enemies hit them)
  for (const sb of world.sandbags) {
    ctx.fillStyle = "#b08d57";
    ctx.fillRect(sb.x, sb.y, sb.w, sb.h);
    ctx.strokeStyle = "#d2b48c";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sb.x, sb.y, sb.w, sb.h);
  }

  // Rocks / Boulders
  for (const r of world.rocks) {
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.fillStyle = "#484f58";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#8b949e";
    ctx.stroke();
  }

  // Trees / Pillars
  for (const t of world.trees) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fillStyle = t.isPillar ? "rgba(110, 118, 129, 0.45)" : "rgba(35, 134, 54, 0.38)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = t.isPillar ? "#8b949e" : "rgba(63, 185, 80, 0.5)";
    ctx.stroke();
  }
}

function drawNightOverlay() {
  if (world.id === "base") return;
  const hour = getHour();
  let darkness = world.id === "area2" ? 0.35 : 0; // Underground lab is always dim
  if (hour >= 20 || hour < 5) {
    darkness = Math.max(darkness, 0.65);
  } else if (hour >= 18 && hour < 20) {
    darkness = Math.max(darkness, ((hour - 18) / 2) * 0.65);
  } else if (hour >= 5 && hour < 7) {
    darkness = Math.max(darkness, ((7 - hour) / 2) * 0.65);
  }

  if (darkness <= 0.01) return;

  const px = player.x - camera.x;
  const py = player.y - camera.y;
  const grad = ctx.createRadialGradient(px, py, 95, px, py, 370);
  grad.addColorStop(0, "rgba(6, 10, 22, 0)");
  grad.addColorStop(1, `rgba(6, 10, 22, ${darkness})`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, viewport.width, viewport.height);
}

function drawMinimap() {
  const mw = minimapCanvas.width;
  const mh = minimapCanvas.height;
  const scaleX = mw / world.width;
  const scaleY = mh / world.height;

  mctx.clearRect(0, 0, mw, mh);

  mctx.fillStyle = "rgba(139, 148, 158, 0.55)";
  for (const h of world.houses) {
    mctx.fillRect(h.x * scaleX, h.y * scaleY, h.w * scaleX, h.h * scaleY);
  }

  // Storm Zone on Minimap
  if (world.stormZone) {
    mctx.fillStyle = "rgba(163, 113, 247, 0.28)";
    mctx.beginPath();
    mctx.arc(
      world.stormZone.x * scaleX,
      world.stormZone.y * scaleY,
      world.stormZone.radius * scaleX,
      0,
      Math.PI * 2
    );
    mctx.fill();
  }

  // Green Escape Areas
  mctx.fillStyle = "#3fb950";
  for (const ez of world.escapes) {
    mctx.beginPath();
    mctx.arc(ez.x * scaleX, ez.y * scaleY, 5, 0, Math.PI * 2);
    mctx.fill();
  }

  // Secret Tunnel / Sector Gate
  if (world.tunnel) {
    mctx.fillStyle = "#d2a8ff";
    mctx.beginPath();
    mctx.arc(world.tunnel.x * scaleX, world.tunnel.y * scaleY, 4.5, 0, Math.PI * 2);
    mctx.fill();
  }

  // Area 7 Vaults
  if (world.vaults) {
    mctx.fillStyle = "#ffa657";
    for (const v of world.vaults) {
      mctx.beginPath();
      mctx.arc(v.x * scaleX, v.y * scaleY, 4, 0, Math.PI * 2);
      mctx.fill();
    }
  }

  // Area 7 5th Underground Lab on Minimap
  if (world.bossLabPortal) {
    mctx.fillStyle = "#ff3b3b";
    mctx.beginPath();
    mctx.arc(world.bossLabPortal.x * scaleX, world.bossLabPortal.y * scaleY, 5.5, 0, Math.PI * 2);
    mctx.fill();
  }

  mctx.fillStyle = "#f2cc60";
  for (const c of world.crates) {
    if (!c.opened) mctx.fillRect(c.x * scaleX - 1.5, c.y * scaleY - 1.5, 3, 3);
  }

  for (const e of enemies) {
    mctx.fillStyle = e.isSpider ? "#d2a8ff" : "#f85149";
    mctx.fillRect(e.x * scaleX - 1.5, e.y * scaleY - 1.5, 3, 3);
  }

  mctx.beginPath();
  mctx.arc(player.x * scaleX, player.y * scaleY, 3.5, 0, Math.PI * 2);
  mctx.fillStyle = "#58a6ff";
  mctx.fill();
}

function render() {
  ctx.fillStyle = "#0b0e14";
  ctx.fillRect(0, 0, viewport.width, viewport.height);

  if (!world || !player) return;

  ctx.save();
  let shakeX = 0;
  let shakeY = 0;
  if (screenShake > 0) {
    shakeX = (Math.random() - 0.5) * screenShake;
    shakeY = (Math.random() - 0.5) * screenShake;
  }
  ctx.translate(-camera.x + shakeX, -camera.y + shakeY);

  drawWorld();
  for (const p of pickups) p.draw(ctx);
  for (const p of particles) p.draw(ctx);
  for (const b of bullets) b.draw(ctx);
  for (const e of enemies) e.draw(ctx);
  if (catovSync) {
    for (const rp of catovSync.getRemotePlayers()) {
      if (rp.zone && world && rp.zone !== world.id) continue;
      if (typeof rp.x !== "number" || typeof rp.y !== "number") continue;
      ctx.save();
      ctx.translate(rp.x, rp.y);
      ctx.rotate(rp.angle || 0);
      ctx.fillStyle = "#58a6ff";
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e6edf3";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = "#c9d1d9";
      ctx.fillRect(8, -3.5, 16, 7);
      ctx.restore();
      ctx.save();
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#79c0ff";
      ctx.fillText(rp.name || "Ally", rp.x, rp.y - 24);
      const hpRatio = Math.max(0, Math.min(1, (rp.hp ?? 100) / (rp.maxHp || 100)));
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillRect(rp.x - 18, rp.y - 21, 36, 4);
      ctx.fillStyle = "#56d364";
      ctx.fillRect(rp.x - 18, rp.y - 21, 36 * hpRatio, 4);
      ctx.restore();
    }
  }
  if (state !== "gameover") player.draw(ctx);

  // Draw Divine Beast Cutscene Beams
  if (cutscene && cutscene.beams.length > 0) {
    for (const beam of cutscene.beams) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(beam.x1, beam.y1);
      ctx.lineTo(beam.x2, beam.y2);
      ctx.strokeStyle = beam.color;
      ctx.shadowColor = beam.color;
      ctx.shadowBlur = 20;
      ctx.lineWidth = 10 * Math.max(0.2, beam.life);
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();

  drawNightOverlay();
  if (slowMoTimer > 0) {
    ctx.fillStyle = "rgba(88, 166, 255, 0.14)";
    ctx.fillRect(0, 0, viewport.width, viewport.height);
  }
  drawMinimap();

  if (bannerTimer > 0 && state === "playing") {
    const alpha = Math.min(1, bannerTimer * 1.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = "800 18px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#f2cc60";
    ctx.fillText(bannerText, viewport.width / 2, 118);
    ctx.restore();
  }
}

function performMelee() {
  if (!player || player.meleeCooldown > 0) return;
  const mw = player.meleeWeapon;
  player.meleeCooldown = mw.cooldown;
  player.meleeSwingTimer = 0.16;
  player.meleeAngle = player.angle;
  sfx.melee();

  // Master Blade Sword Beam!
  if (mw.firesBeam) {
    spawnBullet(
      player.x + Math.cos(player.angle) * 24,
      player.y + Math.sin(player.angle) * 24,
      player.angle,
      920,
      Math.round(mw.damage * player.damageMultiplier),
      true,
      "#79c0ff",
      7,
      0
    );
  }

  // Smash Zelda Pots & Bushes with Space!
  if (world.destructibles) {
    for (const d of world.destructibles) {
      if (d.broken) continue;
      if (Math.hypot(d.x - player.x, d.y - player.y) <= mw.range + d.radius + 10) {
        d.broken = true;
        sfx.hit();
        spawnParticles(d.x, d.y, d.kind === "pot" ? "#d29922" : "#3fb950", 10, 120);
        if (Math.random() < 0.7) {
          const val = Math.random() < 0.15 ? 20 : Math.random() < 0.4 ? 5 : 1;
          pickups.push(new Pickup(d.x, d.y, "rupee", val));
        } else {
          pickups.push(new Pickup(d.x, d.y, "heart"));
        }
      }
    }
  }

  // Perfect Guard (Space): deflect enemy projectiles (except Boss Bombs) + Guardian Lasers + Final Boss Axe!
  for (const b of bullets) {
    if (!b.fromPlayer && !b.isBossBomb) {
      const dist = Math.hypot(b.x - player.x, b.y - player.y);
      const parryDist = b.isGuardianLaser ? player.radius + 16 : player.radius + 20;
      if (dist <= parryDist) {
        b.fromPlayer = true;
        b.isHoming = false;
        b.color = "#58a6ff";
        b.life = 2.0;

        if (b.isGuardianLaser) {
          const boss = enemies.find((e) => e.typeKey === "final_boss");
          if (boss) {
            const retAngle = Math.atan2(boss.y - b.y, boss.x - b.x);
            b.vx = Math.cos(retAngle) * 1500;
            b.vy = Math.sin(retAngle) * 1500;
            breakBossShield(boss);
          } else {
            b.vx = -b.vx * 0.75;
            b.vy = -b.vy * 0.75;
          }
          b.damage = 1400;
          slowMoTimer = 0.65;
          screenShake = Math.max(screenShake, 10);
          sfx.levelUp();
          spawnParticles(b.x, b.y, "#58a6ff", 16, 200);
          if (!bannerTimer) {
            bannerText = "PARRY! DEFLECTED GUARDIAN LASER!";
            bannerTimer = 1.8;
          }
        } else {
          b.vx = -b.vx * 1.45;
          b.vy = -b.vy * 1.45;
          sfx.levelUp();
          spawnParticles(b.x, b.y, "#58a6ff", 10, 150);
          bannerText = "PERFECT GUARD!";
          bannerTimer = 1.1;
        }
      }
    }
  }

  // Perfect Guard Final Boss Axe Swing (strict timing)!
  const finalBoss = enemies.find((e) => e.typeKey === "final_boss");
  if (
    finalBoss &&
    ((finalBoss.axeState === "windup" && finalBoss.axeTimer <= 0.11) ||
      (finalBoss.axeState === "swing" && finalBoss.axeTimer >= 0.13)) &&
    Math.hypot(finalBoss.x - player.x, finalBoss.y - player.y) <= 132
  ) {
    finalBoss.axeParried = true;
    finalBoss.axeState = "idle";
    finalBoss.axeCooldown = 3.5;
    slowMoTimer = 0.55;
    screenShake = Math.max(screenShake, 10);
    spawnParticles(finalBoss.x, finalBoss.y, "#f2cc60", 20, 220);
    if (!breakBossShield(finalBoss)) {
      sfx.levelUp();
      bannerText = "PERFECT GUARD! AXE PARRIED!";
      bannerTimer = 1.8;
    }
  }

  for (let j = enemies.length - 1; j >= 0; j--) {
    const e = enemies[j];
    const dx = e.x - player.x;
    const dy = e.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= mw.range + e.radius) {
      const angleToEnemy = Math.atan2(dy, dx);
      let diff = angleToEnemy - player.meleeAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      if (Math.abs(diff) <= 1.05 || dist < player.radius + e.radius + 8) {
        if (!e.isDummy) {
          const nx = dx / (dist || 1);
          const ny = dy / (dist || 1);
          e.x += nx * 16;
          e.y += ny * 16;
        }
        spawnParticles(e.x, e.y, e.accent, 6, 110);
        damageEnemy(j, Math.round(mw.damage * player.damageMultiplier));
      }
    }
  }
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state === "cutscene" && cutscene) {
    const step = cutscene.steps[cutscene.idx];
    if (step.camX !== undefined) {
      camera.x += (step.camX - camera.x) * Math.min(1, dt * 5);
      camera.y += (step.camY - camera.y) * Math.min(1, dt * 5);
    }
    for (let i = cutscene.beams.length - 1; i >= 0; i--) {
      cutscene.beams[i].life -= dt;
      if (cutscene.beams[i].life <= 0) cutscene.beams.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].update(dt);
      if (particles[i].life <= 0) particles.splice(i, 1);
    }
    cutscene.timer -= dt;
    if (cutscene.timer <= 0) {
      cutscene.idx += 1;
      if (cutscene.idx >= cutscene.steps.length) {
        finishCutscene();
      } else {
        cutscene.timer = cutscene.steps[cutscene.idx].duration;
        applyCutsceneStep(cutscene.steps[cutscene.idx]);
      }
    }
  } else if (state === "playing") {
    if (slowMoTimer > 0) {
      slowMoTimer = Math.max(0, slowMoTimer - dt);
      update(dt * 0.22);
    } else {
      update(dt);
    }
  }
  render();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// Input Listeners
window.addEventListener("keydown", (e) => {
  const tag = e.target?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;
  const key = e.key.toLowerCase();
  if (key === "w" || e.key === "ArrowUp") input.up = true;
  if (key === "s" || e.key === "ArrowDown") input.down = true;
  if (key === "a" || e.key === "ArrowLeft") input.left = true;
  if (key === "d" || e.key === "ArrowRight") input.right = true;
  if (key === "shift") input.roll = true;

  if (key === " " && state === "cutscene") {
    e.preventDefault();
    finishCutscene();
    return;
  }

  if (key === " " && state === "playing") {
    e.preventDefault();
    performMelee();
  }

  if (e.key === "Enter" && state === "playing" && player) {
    e.preventDefault();
    player.isAiming = !player.isAiming;
    updateHud();
  }

  if (key === "e" && state === "playing") {
    handleInteract();
  }

  if (key === "g" && state === "playing" && player) {
    player.godMode = !player.godMode;
    bannerText = player.godMode ? "INFINITE HEALTH: ON" : "INFINITE HEALTH: OFF";
    bannerTimer = 1.6;
    updateHud();
  }

  if (key === "/" && state === "playing" && player) {
    e.preventDefault();
    const cmd = window.prompt("Admin Command (/kart, /royale, /boss, /base, /area1 - /area7):");
    if (!cmd) return;
    const c = cmd.trim().toLowerCase();
    if (c === "/kart" || c === "kart") enterZone("kart");
    else if (c === "/royale" || c === "royale") enterZone("royale");
    else if (c === "/boss" || c === "boss") enterZone("boss_lab");
    else if (c === "/base" || c === "base") enterZone("base");
    else if (/^\/?area[1-7]$/.test(c)) enterZone(c.replace("/", ""));
  }

  if (key === "i" || e.key === "Tab") {
    if (state === "playing" || state === "inventory") {
      e.preventDefault();
      toggleInventory();
    }
    return;
  }

  if (key === "r" && state === "playing" && player) {
    player.startReload();
  }

  if ((key === "1" || key === "2") && state === "playing" && player) {
    player.switchSlot(Number(key) - 1);
  }

  if (key === "p" || e.key === "Escape") {
    if (state === "inventory") toggleInventory();
    else if (state === "playing" || state === "paused") togglePause();
  }
  if (key === "m") {
    const muted = sfx.toggleMute();
    muteBtn.textContent = muted ? "🔇" : "🔊";
  }
});

window.addEventListener("keyup", (e) => {
  const key = e.key.toLowerCase();
  if (key === "w" || e.key === "ArrowUp") input.up = false;
  if (key === "s" || e.key === "ArrowDown") input.down = false;
  if (key === "a" || e.key === "ArrowLeft") input.left = false;
  if (key === "d" || e.key === "ArrowRight") input.right = false;
  if (key === "shift") input.roll = false;
});

window.addEventListener("wheel", (e) => {
  if (state !== "playing" || !player) return;
  if (player.mainSlots[0] && player.mainSlots[1]) {
    player.switchSlot(player.activeSlot === 0 ? 1 : 0);
  }
});

window.addEventListener("mousemove", (e) => {
  screenMouse.x = e.clientX;
  screenMouse.y = e.clientY;
});

window.addEventListener("mousedown", (e) => {
  if (e.button === 0 && state === "playing") input.shooting = true;
});

window.addEventListener("mouseup", (e) => {
  if (e.button === 0) input.shooting = false;
});

window.addEventListener("blur", () => {
  input.up = input.down = input.left = input.right = input.roll = input.shooting = false;
});

// UI Buttons
startBtn.addEventListener("click", startGame);
startBrBtn.addEventListener("click", () => enterZone("royale"));
startKartBtn.addEventListener("click", () => enterZone("kart"));
startGdBtn.addEventListener("click", () => enterZone("gd"));
startCtfBtn.addEventListener("click", () => enterZone("ctf"));
startEkBtn.addEventListener("click", () => enterZone("ek"));
startPkBtn.addEventListener("click", () => enterZone("pk"));
startRdBtn.addEventListener("click", () => enterZone("rd"));
startTycoonBtn.addEventListener("click", () => enterZone("tycoon"));
startTownBtn.addEventListener("click", () => enterZone("town"));
startDinoBtn.addEventListener("click", () => enterZone("dino"));
startAmongBtn.addEventListener("click", () => enterZone("among"));
startPacBtn.addEventListener("click", () => enterZone("pac"));
startTdBtn.addEventListener("click", () => enterZone("td"));
function backToMainMenuFromCatov() {
  if (catovSync) {
    catovSync.destroy();
    catovSync = null;
  }
  recordMaxStat("catovMostKills", kills);
  state = "start";
  hud.classList.add("hidden");
  pauseScreen.classList.add("hidden");
  gameoverScreen.classList.add("hidden");
  inventoryScreen.classList.add("hidden");
  teleporterScreen.classList.add("hidden");
  cutsceneOverlay.classList.add("hidden");
  renderStartLeaderboard();
  initLobby((gameId) => enterZone(gameId));
  notifyPartyMenu();
  startScreen.classList.remove("hidden");
}

resumeBtn.addEventListener("click", togglePause);
restartPauseBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", respawnAtBase);
hudMenuBtn.addEventListener("click", backToMainMenuFromCatov);
pauseMenuBtn.addEventListener("click", backToMainMenuFromCatov);
gameoverMenuBtn.addEventListener("click", backToMainMenuFromCatov);
invBtn.addEventListener("click", toggleInventory);
closeInvBtn.addEventListener("click", toggleInventory);
sleepDawnBtn.addEventListener("click", () => {
  sleepAdvanceTime("dawn");
  renderInventoryModal();
});
sleepNightBtn.addEventListener("click", () => {
  sleepAdvanceTime("night");
  renderInventoryModal();
});
tabArea1.addEventListener("click", () => {
  activeCatalogArea = 1;
  renderInventoryModal();
});
tabArea2.addEventListener("click", () => {
  activeCatalogArea = 2;
  renderInventoryModal();
});
tabMythic.addEventListener("click", () => {
  activeCatalogArea = 7;
  renderInventoryModal();
});
tabUpgrades.addEventListener("click", () => {
  activeCatalogArea = 99;
  renderInventoryModal();
});
closeTeleBtn.addEventListener("click", () => {
  teleporterScreen.classList.add("hidden");
  state = "playing";
  lastTime = performance.now();
});
craftBtn.addEventListener("click", () => {
  if (craftIdxA === null || craftIdxB === null) return;
  const crafted = player.craftWeapons(craftIdxA, craftIdxB);
  if (crafted) {
    sfx.levelUp();
    craftIdxA = null;
    craftIdxB = null;
    bannerText = `CRAFTED: ${crafted.name.toUpperCase()} (DMG ${crafted.damage})!`;
    bannerTimer = 2.6;
    renderInventoryModal();
    updateHud();
  }
});
cutsceneOverlay.addEventListener("click", finishCutscene);
muteBtn.addEventListener("click", () => {
  const muted = sfx.toggleMute();
  muteBtn.textContent = muted ? "🔇" : "🔊";
});
