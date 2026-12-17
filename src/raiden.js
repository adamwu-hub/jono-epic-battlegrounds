import { sfx } from "./audio.js";
import { recordMaxStat } from "./leaderboard.js";
import { getPartyMembers, getPlayerProfile, createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";

const RAIDEN_SAVE_KEY = "eb_raiden_save_v1";

const RD_WEAPONS = [
  { id: "vulcan", name: "Vulcan Cannon", color: "#79c0ff", cost: 0, reqText: "Starter Weapon", canUnlock: () => true, fireRate: 0.11, dmg: 14 },
  { id: "spread", name: "Spread Laser", color: "#56d364", cost: 120, reqText: "Req: Reach Lv.3 + 120 CR", canUnlock: (s) => s.maxLevel >= 3, fireRate: 0.13, dmg: 13 },
  { id: "plasma", name: "Plasma Railgun", color: "#d2a8ff", cost: 300, reqText: "Req: Reach Lv.6 & 150 Kills", canUnlock: (s) => s.maxLevel >= 6 && s.totalKills >= 150, fireRate: 0.22, dmg: 38 },
  { id: "homing", name: "Hyper Homing Missiles", color: "#ffa657", cost: 650, reqText: "Req: Reach Lv.12 & 400 Kills", canUnlock: (s) => s.maxLevel >= 12 && s.totalKills >= 400, fireRate: 0.15, dmg: 26 },
  { id: "omega", name: "Omega Void Beam", color: "#ff7b72", cost: 1200, reqText: "Req: Lv.20 & 2 No-Hit Bosses!", canUnlock: (s) => s.maxLevel >= 20 && s.noHitBossClears >= 2, fireRate: 0.08, dmg: 28 },
];

const BOSS_NAMES = [
  "Iron Dreadnought",
  "Crimson Valkyrie",
  "Solar Leviathan",
  "Cobalt Fortress",
  "Vortex Carrier",
  "Obsidian Wyvern",
  "Nova Sentinel",
  "Omega Singularity",
];

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function distPointToSeg(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * abx + (py - ay) * aby) / lenSq, 0, 1);
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

export function startRaiden({ onBackToMenu }) {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const hud2d = document.getElementById("hud");

  const rdHud = document.getElementById("rd-hud");
  const hpFill = document.getElementById("rd-hp-fill");
  const hpText = document.getElementById("rd-hp-text");
  const weaponText = document.getElementById("rd-weapon-text");
  const bombsText = document.getElementById("rd-bombs-text");
  const levelText = document.getElementById("rd-level-text");
  const creditsText = document.getElementById("rd-credits-text");
  const bossHud = document.getElementById("rd-boss-hud");
  const bossNameEl = document.getElementById("rd-boss-name");
  const bossHpText = document.getElementById("rd-boss-hp-text");
  const bossHpFill = document.getElementById("rd-boss-hp-fill");
  const bannerEl = document.getElementById("rd-banner");

  const coopBtn = document.getElementById("rd-coop-btn");
  const hangarBtn = document.getElementById("rd-hangar-btn");
  const exitBtn = document.getElementById("rd-exit-btn");
  const hangarModal = document.getElementById("rd-hangar-modal");
  if (hangarBtn) hangarBtn.classList.add("hidden");
  if (hangarModal) hangarModal.classList.add("hidden");
  const hangarCloseBtn = document.getElementById("rd-hangar-close");
  const hangarCreditsEl = document.getElementById("rd-hangar-credits");
  const hangarMaxLvlEl = document.getElementById("rd-hangar-maxlvl");
  const hangarNoHitEl = document.getElementById("rd-hangar-nohit");
  const levelGridEl = document.getElementById("rd-level-grid");
  const hangarGridEl = document.getElementById("rd-hangar-grid");
  const nextLvlBtn = document.getElementById("rd-next-lvl-btn");

  hud2d.classList.add("hidden");
  canvas.classList.remove("hidden");
  rdHud.classList.remove("hidden");

  const viewport = { width: window.innerWidth, height: window.innerHeight };
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewport.width = window.innerWidth;
    viewport.height = window.innerHeight;
    canvas.width = Math.floor(viewport.width * dpr);
    canvas.height = Math.floor(viewport.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();

  let save = {
    credits: 0,
    maxLevel: 1,
    totalKills: 0,
    noHitBossClears: 0,
    weaponId: "vulcan",
    unlockedWeapons: ["vulcan"],
    hullLv: 1,
    thrusterLv: 1,
    bombLv: 1,
    droneLv: 0,
  };
  try {
    const raw = localStorage.getItem(RAIDEN_SAVE_KEY);
    if (raw) save = { ...save, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  const wkyMode = isWkyAdmin();
  if (wkyMode) {
    save = {
      ...save,
      credits: 4850,
      maxLevel: Math.max(save.maxLevel || 1, 38),
      totalKills: Math.max(save.totalKills || 0, 18420),
      noHitBossClears: Math.max(save.noHitBossClears || 0, 7),
      unlockedWeapons: RD_WEAPONS.map((w) => w.id),
      weaponId: "omega",
      hullLv: 8,
      thrusterLv: 8,
      bombLv: 6,
      droneLv: 2,
    };
  }
  function persist() {
    if (wkyMode) return;
    localStorage.setItem(RAIDEN_SAVE_KEY, JSON.stringify(save));
    recordMaxStat("raidenMaxLevel", save.maxLevel);
  }

  const RAIDEN_STAGES = [
    { name: "Mission 1: Countryside Farmland", ground: "#1c2d1f", road: "#36383b" },
    { name: "Mission 2: Metropolis City", ground: "#1b2230", road: "#444c56" },
    { name: "Mission 3: Harbor & Ocean", ground: "#13293d", road: "#2b4c65" },
    { name: "Mission 4: Ancient Ruins", ground: "#2b2518", road: "#4a402c" },
    { name: "Mission 5: Enemy Military Base", ground: "#24292e", road: "#484f58" },
    { name: "Mission 6: Stratosphere", ground: "#121a2e", road: "#22304f" },
    { name: "Mission 7: Asteroid Belt", ground: "#161124", road: "#2c2246" },
    { name: "Mission 8: Final Crystal Core", ground: "#220e1c", road: "#3d1832" },
  ];

  let currentLevel = 1;
  let powerLv = 1;
  let missileLv = 0;
  let activeGun = "vulcan"; // "vulcan" (Red) | "laser" (Blue) | "plasma" (Purple)
  let missileCd = 0;
  let wave = 1;
  let waveTimer = 0;
  let spawnTimer = 0;
  let boss = null;
  let tookHitDuringBoss = false;
  let hangarOpen = false;
  let bannerTimer = 0;
  let animId = null;
  let lastTime = performance.now();

  const stars = Array.from({ length: 90 }, () => ({
    x: Math.random() * viewport.width,
    y: Math.random() * viewport.height,
    s: 1 + Math.random() * 2,
    spd: 60 + Math.random() * 140,
  }));

  const player = {
    x: viewport.width / 2,
    y: viewport.height - 110,
    coreR: 5,
    hp: 100,
    maxHp: 100,
    bombs: 3,
    fireCd: 0,
    droneCd: 0,
    invuln: 0,
  };
  let coopEnabled = false;
  const player2 = {
    x: viewport.width / 2 + 80,
    y: viewport.height - 110,
    coreR: 5,
    hp: 100,
    maxHp: 100,
    bombs: 3,
    fireCd: 0,
    invuln: 0,
    deadTimer: 0,
  };

  const pBullets = [];
  const eBullets = [];
  const enemies = [];
  const tanks = [];
  const craters = [];
  const particles = [];
  const pickups = [];
  let terrainScroll = 0;
  let tankSpawnTimer = 1.2;

  function maybeDropShipPart(x, y, forceDrop = false) {
    if (!forceDrop && Math.random() > 0.34) return;
    const roll = Math.random();
    let kind = "vulcan";
    let label = "R";
    let color = "#ff7b72";
    if (roll < 0.28) { kind = "vulcan"; label = "R"; color = "#ff7b72"; }
    else if (roll < 0.54) { kind = "laser"; label = "B"; color = "#58a6ff"; }
    else if (roll < 0.72) { kind = "plasma"; label = "P"; color = "#d2a8ff"; }
    else if (roll < 0.88) { kind = "missile"; label = "M"; color = "#f2cc60"; }
    else if (roll < 0.95) { kind = "repair"; label = "+"; color = "#56d364"; }
    else { kind = "bomb"; label = "★"; color = "#ffa657"; }
    pickups.push({
      x, y,
      vx: (Math.random() - 0.5) * 45,
      vy: 75,
      kind, label, color,
      r: 14,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const partyColors = ["#56d364", "#f2cc60", "#d2a8ff", "#ffa657", "#79c0ff", "#ff7eb6"];
  const rdSync = createPartyPlayerSync("rd");
  const partyAllies = getPartyMembers().map((m, idx) => ({
    id: m.id,
    name: m.username,
    nickname: m.nickname,
    color: partyColors[idx % partyColors.length],
    x: viewport.width / 2 + ((idx % 2 === 0 ? -1 : 1) * (55 + Math.floor(idx / 2) * 38)),
    y: viewport.height - 105 - (idx % 3) * 18,
    hp: 100,
    maxHp: 100,
    fireCd: Math.random() * 0.2,
    invuln: 1.5,
    deadTimer: 0,
    coreR: 5,
  }));

  function getSquadCount() {
    return 1 + (coopEnabled ? 1 : 0) + partyAllies.length;
  }

  const keys = { w: false, a: false, s: false, d: false };
  const p2Keys = { up: false, down: false, left: false, right: false };
  let mouse = { x: player.x, y: player.y, active: false, down: false };

  function showBanner(msg, color = "#f2cc60", dur = 2.6) {
    bannerTimer = dur;
    bannerEl.textContent = msg;
    bannerEl.style.borderColor = color;
    bannerEl.style.color = color;
    bannerEl.classList.remove("hidden");
  }

  function spawnParticles(x, y, color, count = 10, spd = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.7) * spd;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.35 + Math.random() * 0.25, color, r: 2 + Math.random() * 3 });
    }
  }

  function startLevel(lvl) {
    currentLevel = lvl;
    if (lvl > save.maxLevel) {
      save.maxLevel = lvl;
      persist();
    }
    wave = 1;
    waveTimer = 5.5;
    spawnTimer = 0.5;
    boss = null;
    tookHitDuringBoss = false;
    enemies.length = 0;
    tanks.length = 0;
    craters.length = 0;
    eBullets.length = 0;
    pBullets.length = 0;
    pickups.length = 0;
    if (lvl === 1) {
      powerLv = 1;
      missileLv = 0;
      activeGun = "vulcan";
    }
    player.maxHp = 100;
    player.hp = player.maxHp;
    player.bombs = 3;
    player.invuln = 1.2;
    player2.maxHp = 100;
    player2.hp = player2.maxHp;
    player2.bombs = 3;
    player2.deadTimer = 0;
    player2.invuln = 1.2;
    partyAllies.forEach((ally, idx) => {
      ally.maxHp = player.maxHp;
      ally.hp = ally.maxHp;
      ally.deadTimer = 0;
      ally.invuln = 1.5;
      ally.x = clamp(viewport.width / 2 + ((idx % 2 === 0 ? -1 : 1) * (55 + Math.floor(idx / 2) * 34)), 30, viewport.width - 30);
      ally.y = viewport.height - 105 - (idx % 3) * 18;
    });
    bossHud.classList.add("hidden");
    const stg = RAIDEN_STAGES[(currentLevel - 1) % RAIDEN_STAGES.length];
    const sq = getSquadCount();
    showBanner(
      sq > 1
        ? `STAGE ${currentLevel}: ${stg.name.toUpperCase()} — ${sq}P SQUAD (${(1 + (sq - 1) * 1.15).toFixed(1)}x BOSS)`
        : `STAGE ${currentLevel}: ${stg.name.toUpperCase()}! (Collect R/B/P/M Parts!)`,
      sq > 1 ? "#ff7b72" : "#79c0ff",
      3.0
    );
  }

  function spawnEnemyForLevel() {
    const kindPool = currentLevel < 3 ? ["scout", "interceptor"] : currentLevel < 7 ? ["scout", "interceptor", "cruiser"] : ["interceptor", "cruiser", "spiral_drone"];
    const kind = kindPool[Math.floor(Math.random() * kindPool.length)];
    const sq = getSquadCount();
    const hpScale = (1 + (currentLevel - 1) * 0.28) * (1 + (sq - 1) * 0.75);
    const x = 60 + Math.random() * (viewport.width - 120);
    enemies.push({
      kind,
      x,
      y: -30,
      r: kind === "cruiser" ? 24 : 16,
      hp: Math.round((kind === "cruiser" ? 72 : kind === "spiral_drone" ? 50 : 25) * hpScale),
      maxHp: Math.round((kind === "cruiser" ? 72 : kind === "spiral_drone" ? 50 : 25) * hpScale),
      vy: (kind === "scout" ? 130 : kind === "interceptor" ? 95 : 65) + currentLevel * 3 + (sq - 1) * 6,
      vx: (Math.random() - 0.5) * 90,
      cd: 0.8 + Math.random() * 0.8,
      rot: 0,
    });
  }

  function spawnBoss() {
    const name = BOSS_NAMES[(currentLevel - 1) % BOSS_NAMES.length];
    const sq = getSquadCount();
    const totalHp = Math.round(1050 * Math.pow(1.22, currentLevel - 1) * (1 + (sq - 1) * 1.15));
    const wingHp = Math.round(totalHp * 0.28);
    const coreHp = totalHp - wingHp * 2;
    boss = {
      name: `LV.${currentLevel} ${name.toUpperCase()}`,
      x: viewport.width / 2,
      y: -90,
      targetY: 135,
      r: 84,
      hp: totalHp,
      maxHp: totalHp,
      vx: 105 + currentLevel * 6,
      cd: 1.0,
      spiralAng: 0,
      phase2: false,
      parts: [
        { id: "left", label: "L-TURRET", ox: -66, oy: 10, r: 24, hp: wingHp, maxHp: wingHp, cd: 1.1 },
        { id: "right", label: "R-TURRET", ox: 66, oy: 10, r: 24, hp: wingHp, maxHp: wingHp, cd: 1.1 },
        { id: "core", label: "CORE", ox: 0, oy: 0, r: 32, hp: coreHp, maxHp: coreHp, cd: 0.9 },
      ],
    };
    tookHitDuringBoss = false;
    bossHud.classList.remove("hidden");
    bossNameEl.textContent = boss.name;
    sfx.bossRoar();
    showBanner(`⚠️ WARNING: ${boss.name} — BREAK THE WING TURRETS & CORE!`, "#ff7b72", 3.2);
  }

  function triggerBomb() {
    if (player.bombs <= 0 || hangarOpen) return;
    player.bombs--;
    player.invuln = 2.0;
    eBullets.length = 0;
    sfx.kill();
    spawnParticles(player.x, player.y, "#f2cc60", 35, 340);
    for (let i = enemies.length - 1; i >= 0; i--) {
      enemies[i].hp -= 120 + currentLevel * 18;
      if (enemies[i].hp <= 0) {
        save.credits += 12;
        save.totalKills++;
        spawnParticles(enemies[i].x, enemies[i].y, "#ff7b72", 12, 200);
        enemies.splice(i, 1);
      }
    }
    if (boss) {
      for (const part of boss.parts) {
        if (part.hp > 0) part.hp = Math.max(0, part.hp - (80 + currentLevel * 10));
      }
      boss.hp = boss.parts.reduce((s, p) => s + p.hp, 0);
    }
    showBanner("💣 SMART BOMB DETONATED!", "#f2cc60", 1.6);
  }

  function firePlayerWeapon() {
    if (player.fireCd > 0) return;
    const rate = activeGun === "laser" ? 0.10 : activeGun === "plasma" ? 0.17 : 0.12;
    player.fireCd = Math.max(0.06, rate - (powerLv - 1) * 0.008);
    sfx.shoot();

    const baseDmg = (activeGun === "plasma" ? 20 : activeGun === "laser" ? 13 : 11) + Math.floor(save.hullLv * 1.2);
    if (activeGun === "vulcan") {
      // Lv.1 = 1 weak shot, Lv.2 = 2, Lv.3 = 3-way, Lv.4 = 4-way, Lv.5 = 5-way spread!
      const spreads =
        powerLv === 1 ? [0] :
        powerLv === 2 ? [-0.04, 0.04] :
        powerLv === 3 ? [-0.14, 0, 0.14] :
        powerLv === 4 ? [-0.20, -0.07, 0.07, 0.20] :
        [-0.26, -0.13, 0, 0.13, 0.26];
      spreads.forEach((ang) => {
        pBullets.push({ x: player.x, y: player.y - 16, vx: Math.sin(ang) * 760, vy: -Math.cos(ang) * 760, dmg: baseDmg, color: "#ff7b72", r: 3.5 + powerLv * 0.35 });
      });
    } else if (activeGun === "laser") {
      const offsets =
        powerLv === 1 ? [0] :
        powerLv === 2 ? [-7, 7] :
        powerLv === 3 ? [-12, 0, 12] :
        powerLv === 4 ? [-16, -6, 6, 16] :
        [-20, -10, 0, 10, 20];
      offsets.forEach((ox) => {
        pBullets.push({ x: player.x + ox, y: player.y - 20, vx: 0, vy: -920, dmg: baseDmg, color: "#58a6ff", r: 3.5 + powerLv * 0.5 });
      });
    } else {
      // Purple Plasma Cannon
      const angs = powerLv <= 2 ? [0] : powerLv <= 4 ? [-0.1, 0.1] : [-0.16, 0, 0.16];
      angs.forEach((ang) => {
        pBullets.push({ x: player.x, y: player.y - 18, vx: Math.sin(ang) * 820, vy: -Math.cos(ang) * 820, dmg: Math.round(baseDmg * (1 + powerLv * 0.22)), color: "#d2a8ff", r: 5 + powerLv * 0.9 });
      });
    }

    // Auxiliary Homing Missiles from collected [M] parts!
    if (missileLv > 0 && missileCd <= 0) {
      missileCd = Math.max(0.24, 0.52 - missileLv * 0.08);
      const mOffsets = missileLv === 1 ? [-14, 14] : missileLv === 2 ? [-18, 0, 18] : [-24, -10, 10, 24];
      mOffsets.forEach((ox) => {
        pBullets.push({ x: player.x + ox, y: player.y - 10, vx: ox * 4, vy: -640, dmg: 16 + missileLv * 4, color: "#f2cc60", r: 4.5, homing: true });
      });
    }

    // Wingman Drones
    if (save.droneLv > 0 && player.droneCd <= 0) {
      player.droneCd = 0.25;
      pBullets.push({ x: player.x - 30, y: player.y, vx: 0, vy: -680, dmg: 12, color: "#f2cc60", r: 3.5 });
      if (save.droneLv >= 2) {
        pBullets.push({ x: player.x + 30, y: player.y, vx: 0, vy: -680, dmg: 12, color: "#f2cc60", r: 3.5 });
      }
    }
  }

  function openHangar(fromClear = false) {
    hangarOpen = true;
    renderHangar();
    nextLvlBtn.textContent = fromClear ? `LAUNCH LEVEL ${currentLevel}` : "RESUME MISSION";
    hangarModal.classList.remove("hidden");
  }

  function renderHangar() {
    hangarCreditsEl.textContent = String(save.credits);
    hangarMaxLvlEl.textContent = String(save.maxLevel);
    hangarNoHitEl.textContent = String(save.noHitBossClears);

    if (levelGridEl) {
      levelGridEl.innerHTML = "";
      const totalShown = Math.max(24, save.maxLevel + 6);
      for (let lv = 1; lv <= totalShown; lv++) {
        const unlocked = lv <= save.maxLevel;
        const isCurrent = lv === currentLevel;
        const btn = document.createElement("button");
        btn.className = "mini-btn";
        btn.disabled = !unlocked;
        btn.style.cssText = `padding:5px 4px;font-size:11px;border-color:${isCurrent ? "#f2cc60" : unlocked ? "#56d364" : "#30363d"};color:${unlocked ? (isCurrent ? "#f2cc60" : "#e6edf3") : "#8b949e"};opacity:${unlocked ? "1" : "0.4"};`;
        btn.textContent = unlocked ? `Lv.${lv}` : `🔒 ${lv}`;
        btn.onclick = () => {
          if (!unlocked) return;
          hangarOpen = false;
          hangarModal.classList.add("hidden");
          startLevel(lv);
        };
        levelGridEl.appendChild(btn);
      }
    }

    hangarGridEl.innerHTML = "";

    RD_WEAPONS.forEach((w) => {
      const unlocked = save.unlockedWeapons.includes(w.id);
      const equipped = save.weaponId === w.id;
      const reqMet = w.canUnlock(save);
      const card = document.createElement("div");
      card.style.cssText = `background:rgba(255,255,255,0.04);border:1px solid ${equipped ? w.color : "rgba(255,255,255,0.12)"};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:5px;`;
      card.innerHTML = `<strong style="color:${w.color};font-size:13px;">${w.name}</strong><span style="font-size:11px;color:#8b949e;">${w.reqText}</span>`;
      const btn = document.createElement("button");
      btn.className = equipped ? "mini-btn" : unlocked ? "secondary-btn" : "primary-btn";
      btn.style.cssText = "padding:6px;font-size:11px;margin-top:auto;";
      if (equipped) { btn.textContent = "EQUIPPED"; btn.disabled = true; }
      else if (unlocked) {
        btn.textContent = "EQUIP";
        btn.onclick = () => { save.weaponId = w.id; persist(); renderHangar(); };
      } else {
        btn.textContent = `UNLOCK (${w.cost} CR)`;
        btn.disabled = !reqMet || save.credits < w.cost;
        btn.onclick = () => {
          if (reqMet && save.credits >= w.cost) {
            save.credits -= w.cost;
            save.unlockedWeapons.push(w.id);
            save.weaponId = w.id;
            persist();
            sfx.levelUp();
            renderHangar();
          }
        };
      }
      card.appendChild(btn);
      hangarGridEl.appendChild(card);
    });

    const systems = [
      { key: "hullLv", name: "Hull Armor", max: 10, baseCost: 80, desc: "+25 Max HP per level", req: () => true, reqTxt: "Credits only" },
      { key: "thrusterLv", name: "Thrusters", max: 8, baseCost: 90, desc: "+35 Speed per level", req: () => true, reqTxt: "Credits only" },
      { key: "bombLv", name: "Smart Bomb Bay", max: 6, baseCost: 140, desc: "+1 Max Bomb per level", req: (lv) => save.maxLevel >= lv * 2, reqTxt: "Req: Higher Levels" },
      { key: "droneLv", name: "Wingman Drones", max: 2, baseCost: 320, desc: "Autonomous side-pods", req: (lv) => (lv === 0 ? save.maxLevel >= 4 : save.maxLevel >= 8 && save.noHitBossClears >= 1), reqTxt: "Lv.4 (1st) • Lv.8 + No-Hit Boss (2nd)" },
    ];

    systems.forEach((sys) => {
      const lv = save[sys.key];
      const cost = sys.baseCost * (lv + 1);
      const reqOk = lv < sys.max && sys.req(lv);
      const card = document.createElement("div");
      card.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:5px;";
      card.innerHTML = `<strong style="color:#e6edf3;font-size:13px;">${sys.name} (Lv.${lv}/${sys.max})</strong><span style="font-size:11px;color:#8b949e;">${sys.desc} • ${sys.reqTxt}</span>`;
      const btn = document.createElement("button");
      btn.className = "mini-btn";
      btn.style.marginTop = "auto";
      if (lv >= sys.max) { btn.textContent = "MAXED"; btn.disabled = true; }
      else {
        btn.textContent = `UPGRADE (${cost} CR)`;
        btn.disabled = !reqOk || save.credits < cost;
        btn.onclick = () => {
          if (reqOk && save.credits >= cost) {
            save.credits -= cost;
            save[sys.key]++;
            persist();
            sfx.levelUp();
            renderHangar();
          }
        };
      }
      card.appendChild(btn);
      hangarGridEl.appendChild(card);
    });
  }

  function update(dt) {
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    for (const s of stars) {
      s.y += s.spd * dt;
      if (s.y > viewport.height) { s.y = -4; s.x = Math.random() * viewport.width; }
    }
    terrainScroll = (terrainScroll + 85 * dt) % 160;

    if (hangarOpen) return;

    player.fireCd = Math.max(0, player.fireCd - dt);
    player.droneCd = Math.max(0, player.droneCd - dt);
    player.invuln = Math.max(0, player.invuln - dt);

    const prevX = player.x;
    const prevY = player.y;
    const spd = 280 + save.thrusterLv * 35;
    const mx = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    const my = (keys.s ? 1 : 0) - (keys.w ? 1 : 0);
    if (mx !== 0 || my !== 0) {
      const len = Math.hypot(mx, my);
      player.x = clamp(player.x + (mx / len) * spd * dt, 24, viewport.width - 24);
      player.y = clamp(player.y + (my / len) * spd * dt, 60, viewport.height - 40);
      mouse.active = false;
    } else if (mouse.active) {
      // Cap mouse-follow speed so fast mouse flicks cannot teleport through bullets
      const tx = clamp(mouse.x, 24, viewport.width - 24);
      const ty = clamp(mouse.y, 60, viewport.height - 40);
      const dx = tx - player.x;
      const dy = ty - player.y;
      const d = Math.hypot(dx, dy);
      const maxStep = spd * 1.15 * dt;
      if (d > maxStep) {
        player.x += (dx / d) * maxStep;
        player.y += (dy / d) * maxStep;
      } else {
        player.x = tx;
        player.y = ty;
      }
    }

    firePlayerWeapon();

    // Player 2 Co-Op Movement, Auto-Fire & Revive
    let p2PrevX = player2.x;
    let p2PrevY = player2.y;
    if (coopEnabled) {
      player2.fireCd = Math.max(0, player2.fireCd - dt);
      player2.invuln = Math.max(0, player2.invuln - dt);
      if (player2.hp <= 0) {
        player2.deadTimer -= dt;
        if (player2.deadTimer <= 0 && player.hp > 0) {
          player2.hp = player2.maxHp;
          player2.invuln = 2.0;
          player2.x = player.x + 60;
          player2.y = player.y;
          showBanner("PLAYER 2 REDEPLOYED!", "#56d364", 1.8);
        }
      } else {
        const p2mx = (p2Keys.right ? 1 : 0) - (p2Keys.left ? 1 : 0);
        const p2my = (p2Keys.down ? 1 : 0) - (p2Keys.up ? 1 : 0);
        if (p2mx !== 0 || p2my !== 0) {
          const len = Math.hypot(p2mx, p2my);
          player2.x = clamp(player2.x + (p2mx / len) * spd * dt, 24, viewport.width - 24);
          player2.y = clamp(player2.y + (p2my / len) * spd * dt, 60, viewport.height - 40);
        }
        if (player2.fireCd <= 0) {
          player2.fireCd = 0.12;
          pBullets.push({ x: player2.x - 8, y: player2.y - 16, vx: 0, vy: -760, dmg: 16 + save.hullLv * 2, color: "#56d364", r: 4 });
          pBullets.push({ x: player2.x + 8, y: player2.y - 16, vx: 0, vy: -760, dmg: 16 + save.hullLv * 2, color: "#56d364", r: 4 });
        }
      }
    }

    // Party Allies (from Host Party, up to 15 total players!)
    rdSync.sendState({ x: player.x / Math.max(1, viewport.width), y: player.y / Math.max(1, viewport.height), hp: player.hp, maxHp: player.maxHp });
    const remoteById = new Map(rdSync.getRemotePlayers().map((rp) => [rp.id, rp]));
    partyAllies.forEach((ally, idx) => {
      ally.fireCd = Math.max(0, ally.fireCd - dt);
      ally.invuln = Math.max(0, ally.invuln - dt);
      const remote = remoteById.get(ally.id);
      if (remote && typeof remote.x === "number" && typeof remote.y === "number") {
        const rx = remote.x * viewport.width;
        const ry = remote.y * viewport.height;
        ally.x += (rx - ally.x) * Math.min(1, dt * 15);
        ally.y += (ry - ally.y) * Math.min(1, dt * 15);
        if (typeof remote.hp === "number") ally.hp = remote.hp;
        if (ally.fireCd <= 0 && ally.hp > 0) {
          ally.fireCd = 0.19;
          pBullets.push({ x: ally.x, y: ally.y - 14, vx: 0, vy: -720, dmg: 12 + save.hullLv, color: ally.color, r: 3.5 });
        }
        return;
      }
      if (ally.hp <= 0) {
        ally.deadTimer -= dt;
        if (ally.deadTimer <= 0 && player.hp > 0) {
          ally.hp = ally.maxHp;
          ally.invuln = 2.0;
        }
        return;
      }
      const targetX = clamp(
        player.x + Math.sin(performance.now() * 0.002 + idx * 1.4) * (70 + (idx % 4) * 35),
        28,
        viewport.width - 28
      );
      const targetY = clamp(player.y + 18 + (idx % 3) * 16, 80, viewport.height - 45);
      ally.x += (targetX - ally.x) * Math.min(1, dt * 4);
      ally.y += (targetY - ally.y) * Math.min(1, dt * 4);
      if (ally.fireCd <= 0) {
        ally.fireCd = 0.19;
        pBullets.push({ x: ally.x, y: ally.y - 14, vx: 0, vy: -720, dmg: 12 + save.hullLv, color: ally.color, r: 3.5 });
      }
    });

    if (missileCd > 0) missileCd -= dt;
    for (let i = pickups.length - 1; i >= 0; i--) {
      const p = pickups[i];
      p.phase += dt * 4;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 24 || p.x > viewport.width - 24) p.vx *= -1;
      if (p.y > viewport.height + 30) {
        pickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(p.x - player.x, p.y - player.y) < p.r + 24) {
        sfx.pickup();
        spawnParticles(p.x, p.y, p.color, 12, 160);
        if (p.kind === "vulcan" || p.kind === "laser" || p.kind === "plasma") {
          if (activeGun === p.kind) {
            powerLv = Math.min(5, powerLv + 1);
            showBanner(`${p.kind.toUpperCase()} POWER UP! Lv.${powerLv}`, p.color, 1.8);
          } else {
            activeGun = p.kind;
            showBanner(`EQUIPPED ${p.kind.toUpperCase()}! (Lv.${powerLv})`, p.color, 1.8);
          }
        } else if (p.kind === "missile") {
          missileLv = Math.min(3, missileLv + 1);
          showBanner(`HOMING MISSILES Lv.${missileLv}!`, "#f2cc60", 1.8);
        } else if (p.kind === "repair") {
          player.hp = Math.min(player.maxHp, player.hp + 45);
          showBanner("HULL REPAIRED (+45 HP)!", "#56d364", 1.5);
        } else if (p.kind === "bomb") {
          player.bombs = Math.min(9, player.bombs + 1);
          showBanner("+1 SMART BOMB!", "#ffa657", 1.5);
        }
        pickups.splice(i, 1);
      }
    }

    // Wave / Boss Progression (scales aggressively with Squad size!)
    const sq = getSquadCount();
    if (!boss) {
      waveTimer -= dt;
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnEnemyForLevel();
        const rateScale = 1 + (sq - 1) * 0.38;
        spawnTimer = Math.max(0.14, (1.05 - currentLevel * 0.025) / rateScale);
      }
      if (waveTimer <= 0) {
        if (wave < 5) {
          wave++;
          waveTimer = 5.5;
          showBanner(`LEVEL ${currentLevel} — WAVE ${wave} / 5`, "#79c0ff", 1.8);
        } else {
          spawnBoss();
        }
      }
    } else {
      if (boss.y < boss.targetY) boss.y += 90 * dt;
      boss.x += boss.vx * dt;
      if (boss.x < 120 || boss.x > viewport.width - 120) boss.vx *= -1;
      const wingsAlive = boss.parts[0].hp > 0 || boss.parts[1].hp > 0;
      boss.phase2 = !wingsAlive || boss.hp < boss.maxHp * 0.5;

      // Each intact Boss part fires faster & denser with more players!
      const fireScale = 1 + (sq - 1) * 0.16;
      const bulletSpdAdd = (sq - 1) * 18;
      for (const part of boss.parts) {
        if (part.hp <= 0) continue;
        part.cd -= dt;
        if (part.cd <= 0) {
          const px = boss.x + part.ox;
          const py = boss.y + part.oy;
          if (part.id === "core") {
            part.cd = Math.max(0.18, ((boss.phase2 ? 0.42 : 0.72) - currentLevel * 0.01) / fireScale);
            const count = (boss.phase2 ? 10 : 6) + Math.min(8, Math.floor(currentLevel / 3)) + (sq - 1) * 2;
            boss.spiralAng += 0.35;
            for (let i = 0; i < count; i++) {
              const a = boss.spiralAng + (i / count) * Math.PI * 2;
              const bSpd = 190 + currentLevel * 7 + bulletSpdAdd;
              eBullets.push({ x: px, y: py, vx: Math.cos(a) * bSpd, vy: Math.sin(a) * bSpd, r: 5.5 });
            }
          } else {
            part.cd = Math.max(0.35, (1.35 - currentLevel * 0.03) / fireScale);
            const ang = Math.atan2(player.y - py, player.x - px);
            const bSpd = 215 + currentLevel * 6 + bulletSpdAdd;
            [-0.18, 0, 0.18].forEach((off) => {
              eBullets.push({ x: px, y: py, vx: Math.cos(ang + off) * bSpd, vy: Math.sin(ang + off) * bSpd, r: 5 });
            });
          }
        }
      }
    }

    // Player Bullets
    for (let i = pBullets.length - 1; i >= 0; i--) {
      const b = pBullets[i];
      if (b.homing) {
        const target = boss || enemies[0];
        if (target) {
          const ang = Math.atan2(target.y - b.y, target.x - b.x);
          b.vx = b.vx * 0.85 + Math.cos(ang) * 720 * 0.15;
          b.vy = b.vy * 0.85 + Math.sin(ang) * 720 * 0.15;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      let hit = b.y < -20 || b.x < -20 || b.x > viewport.width + 20;

      if (!hit && boss) {
        const wingsAlive = boss.parts[0].hp > 0 || boss.parts[1].hp > 0;
        for (const part of boss.parts) {
          if (part.hp <= 0) continue;
          const px = boss.x + part.ox;
          const py = boss.y + part.oy;
          if (Math.hypot(b.x - px, b.y - py) < part.r + b.r) {
            hit = true;
            const dmgMult = part.id === "core" && wingsAlive ? 0.55 : 1.0;
            part.hp = Math.max(0, part.hp - Math.round(b.dmg * dmgMult));
            spawnParticles(b.x, b.y, b.color, 3, 90);
            if (part.hp <= 0 && part.id !== "core") {
              save.credits += 40;
              sfx.kill();
              spawnParticles(px, py, "#ffa657", 24, 240);
              showBanner(`💥 ${part.label} DESTROYED! (+40 CR)`, "#ffa657", 1.8);
            }
            boss.hp = boss.parts.reduce((s, p) => s + p.hp, 0);
            break;
          }
        }
        if (boss.hp <= 0) {
          const reward = 80 + currentLevel * 25;
          save.credits += reward;
          if (!tookHitDuringBoss) save.noHitBossClears++;
          const clearedLv = currentLevel;
          currentLevel++;
          if (currentLevel > save.maxLevel) save.maxLevel = currentLevel;
          persist();
          sfx.levelUp();
          spawnParticles(boss.x, boss.y, "#f2cc60", 45, 340);
          boss = null;
          bossHud.classList.add("hidden");
          showBanner(`🏆 STAGE ${clearedLv} CLEAR! LAUNCHING STAGE ${currentLevel}!`, "#56d364", 2.8);
          startLevel(currentLevel);
          return;
        }
      }

      if (!hit) {
        for (let j = enemies.length - 1; j >= 0; j--) {
          const e = enemies[j];
          if (Math.hypot(b.x - e.x, b.y - e.y) < e.r + b.r) {
            hit = true;
            e.hp -= b.dmg;
            if (e.hp <= 0) {
              save.credits += 12 + currentLevel * 2;
              save.totalKills++;
              persist();
              sfx.kill();
              spawnParticles(e.x, e.y, "#ffa657", 12, 180);
              maybeDropShipPart(e.x, e.y, e.kind === "cruiser");
              enemies.splice(j, 1);
            }
            break;
          }
        }
      }
      if (!hit) {
        for (let j = tanks.length - 1; j >= 0; j--) {
          const t = tanks[j];
          if (Math.hypot(b.x - t.x, b.y - t.y) < t.r + b.r) {
            hit = true;
            t.hp -= b.dmg;
            if (t.hp <= 0) {
              save.credits += 18 + currentLevel * 3;
              save.totalKills++;
              persist();
              sfx.kill();
              craters.push({ x: t.x, y: t.y, r: t.r });
              spawnParticles(t.x, t.y, "#ffa657", 14, 170);
              maybeDropShipPart(t.x, t.y, t.isHeavy);
              tanks.splice(j, 1);
            }
            break;
          }
        }
      }
      if (hit) pBullets.splice(i, 1);
    }

    // Ground Tanks & Turrets scrolling with terrain
    tankSpawnTimer -= dt;
    if (tankSpawnTimer <= 0 && !boss) {
      tankSpawnTimer = Math.max(0.9, 2.4 - currentLevel * 0.08);
      const isHeavy = currentLevel >= 3 && Math.random() < 0.35;
      const tankHp = Math.round((isHeavy ? 85 : 42) * (1 + (currentLevel - 1) * 0.25));
      tanks.push({
        x: 70 + Math.random() * (viewport.width - 140),
        y: -30,
        r: isHeavy ? 20 : 16,
        hp: tankHp,
        maxHp: tankHp,
        turretAng: Math.PI / 2,
        cd: 1.1 + Math.random() * 0.9,
        isHeavy,
      });
    }
    for (let i = tanks.length - 1; i >= 0; i--) {
      const t = tanks[i];
      t.y += 85 * dt;
      t.turretAng = Math.atan2(player.y - t.y, player.x - t.x);
      t.cd -= dt;
      if (t.cd <= 0 && t.y > 40 && t.y < viewport.height - 100) {
        t.cd = Math.max(0.7, 1.8 - currentLevel * 0.04);
        const bSpd = 185 + currentLevel * 6;
        eBullets.push({ x: t.x, y: t.y, vx: Math.cos(t.turretAng) * bSpd, vy: Math.sin(t.turretAng) * bSpd, r: 5 });
      }
      if (t.y > viewport.height + 40) tanks.splice(i, 1);
    }
    for (let i = craters.length - 1; i >= 0; i--) {
      craters[i].y += 85 * dt;
      if (craters[i].y > viewport.height + 40) craters.splice(i, 1);
    }

    // Enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.x = clamp(e.x + e.vx * dt, 30, viewport.width - 30);
      e.y += e.vy * dt;
      e.cd -= dt;
      if (e.cd <= 0) {
        e.cd = Math.max(0.45, 1.35 - currentLevel * 0.03);
        const ang = Math.atan2(player.y - e.y, player.x - e.x);
        const bSpd = 210 + currentLevel * 7;
        eBullets.push({ x: e.x, y: e.y, vx: Math.cos(ang) * bSpd, vy: Math.sin(ang) * bSpd, r: 5 });
      }
      if (e.y > viewport.height + 40) enemies.splice(i, 1);
    }

    // Enemy Bullets
    for (let i = eBullets.length - 1; i >= 0; i--) {
      const b = eBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < -30 || b.x > viewport.width + 30 || b.y < -30 || b.y > viewport.height + 30) {
        eBullets.splice(i, 1);
        continue;
      }
      if (player.invuln <= 0 && distPointToSeg(b.x, b.y, prevX, prevY, player.x, player.y) < player.coreR + b.r) {
        eBullets.splice(i, 1);
        player.hp -= 22 + currentLevel * 2;
        player.invuln = 0.65;
        if (powerLv > 1) powerLv--;
        if (boss) tookHitDuringBoss = true;
        sfx.playerHurt();
        spawnParticles(player.x, player.y, "#ff7b72", 14, 200);
        if (player.hp <= 0) {
          if (coopEnabled && player2.hp > 0) {
            player.hp = player.maxHp;
            player.invuln = 2.5;
            showBanner("P1 RECOVERED BY CO-OP WINGMAN!", "#f2cc60", 1.8);
          } else {
            showBanner(`💥 SHOT DOWN ON STAGE ${currentLevel}! RESTARTING AT STAGE 1!`, "#ff7b72", 3.2);
            currentLevel = 1;
            powerLv = 1;
            missileLv = 0;
            activeGun = "vulcan";
            startLevel(1);
            return;
          }
        }
      } else if (
        coopEnabled &&
        player2.hp > 0 &&
        player2.invuln <= 0 &&
        distPointToSeg(b.x, b.y, p2PrevX, p2PrevY, player2.x, player2.y) < player2.coreR + b.r
      ) {
        eBullets.splice(i, 1);
        player2.hp -= 22 + currentLevel * 2;
        player2.invuln = 0.65;
        sfx.playerHurt();
        spawnParticles(player2.x, player2.y, "#56d364", 14, 200);
        if (player2.hp <= 0) {
          player2.deadTimer = 4.0;
          showBanner("PLAYER 2 DOWN! REDEPLOYING IN 4s...", "#ffa657", 2.0);
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].x += particles[i].vx * dt;
      particles[i].y += particles[i].vy * dt;
      particles[i].life -= dt;
      if (particles[i].life <= 0) particles.splice(i, 1);
    }

    // Update HUD
    hpFill.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
    hpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
    weaponText.textContent = `${activeGun.toUpperCase()} Lv.${powerLv}${missileLv ? ` + M${missileLv}` : ""}`;
    weaponText.style.color = activeGun === "laser" ? "#58a6ff" : activeGun === "plasma" ? "#d2a8ff" : "#ff7b72";
    bombsText.textContent = `💣 BOMBS: ${player.bombs}`;
    const stg = RAIDEN_STAGES[(currentLevel - 1) % RAIDEN_STAGES.length];
    levelText.textContent = boss
      ? `STAGE ${currentLevel}: ${stg.name} — BOSS!`
      : `STAGE ${currentLevel} (${activeGun.toUpperCase()} Lv.${powerLv}${missileLv ? ` + M${missileLv}` : ""}) — W${wave}/5`;
    creditsText.textContent = `⚡ ${save.credits} CR`;
    if (boss) {
      const pct = Math.max(0, (boss.hp / boss.maxHp) * 100);
      bossHpFill.style.width = `${pct}%`;
      bossHpText.textContent = `${Math.ceil(pct)}%`;
    }
  }

  function render() {
    const stg = RAIDEN_STAGES[(currentLevel - 1) % RAIDEN_STAGES.length];
    // Classic Raiden Arcade Scrolling Terrain
    ctx.fillStyle = stg.ground;
    ctx.fillRect(0, 0, viewport.width, viewport.height);

    // Subtle terrain grid & fields
    ctx.fillStyle = "rgba(255,255,255,0.04)";
    for (let y = terrainScroll - 160; y < viewport.height + 160; y += 160) {
      ctx.fillRect(0, y, viewport.width, 72);
    }

    // Authentic Arcade Trees & Military Bunkers scrolling with terrain
    for (let y = terrainScroll - 160; y < viewport.height + 160; y += 160) {
      ctx.fillStyle = "rgba(18, 44, 22, 0.72)";
      for (const tx of [viewport.width * 0.1, viewport.width * 0.16, viewport.width * 0.86, viewport.width * 0.92]) {
        ctx.beginPath();
        ctx.arc(tx, y + 36, 14, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "rgba(70, 78, 88, 0.75)";
      ctx.fillRect(viewport.width * 0.48, y + 20, 26, 20);
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.strokeRect(viewport.width * 0.48, y + 20, 26, 20);
    }

    // Winding Highway
    const roadX = viewport.width * 0.28;
    ctx.fillStyle = stg.road;
    ctx.fillRect(roadX, 0, 68, viewport.height);
    ctx.fillStyle = "#d29922";
    for (let y = terrainScroll - 160; y < viewport.height + 160; y += 40) {
      ctx.fillRect(roadX + 32, y, 4, 20);
    }

    // River & Bridge
    const riverX = viewport.width * 0.68;
    ctx.fillStyle = "#173c63";
    ctx.fillRect(riverX, 0, 96, viewport.height);
    ctx.fillStyle = "#4b5563";
    for (let y = terrainScroll - 160; y < viewport.height + 320; y += 320) {
      ctx.fillRect(riverX - 8, y, 112, 42);
    }

    // Ground Craters
    for (const c of craters) {
      ctx.fillStyle = "rgba(15, 12, 10, 0.65)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Collectible Ship Parts / Weapon Pods (R/B/P/M/+/★)
    for (const p of pickups) {
      ctx.save();
      ctx.translate(p.x, p.y);
      const pulse = 1 + Math.sin(p.phase) * 0.12;
      ctx.scale(pulse, pulse);
      ctx.fillStyle = "#0d1117";
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-13, -13, 26, 26, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.color;
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.label, 0, 1);
      ctx.restore();
    }

    // Old-Time Military Tanks
    for (const t of tanks) {
      ctx.save();
      ctx.translate(t.x, t.y);
      ctx.fillStyle = t.isHeavy ? "#4a5d38" : "#5d7346";
      ctx.strokeStyle = "#1f2617";
      ctx.lineWidth = 2;
      ctx.fillRect(-t.r, -t.r * 0.8, t.r * 2, t.r * 1.6);
      ctx.strokeRect(-t.r, -t.r * 0.8, t.r * 2, t.r * 1.6);
      // Rotating turret + barrel
      ctx.rotate(t.turretAng);
      ctx.fillStyle = "#364228";
      ctx.fillRect(0, -3, t.r + 8, 6);
      ctx.beginPath();
      ctx.arc(0, 0, t.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Tank HP bar
      ctx.fillStyle = "rgba(0,0,0,0.7)";
      ctx.fillRect(t.x - 16, t.y - t.r - 8, 32, 4);
      ctx.fillStyle = "#ffa657";
      ctx.fillRect(t.x - 16, t.y - t.r - 8, 32 * Math.max(0, t.hp / t.maxHp), 4);
    }

    // Player Bullets
    for (const b of pBullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Real Detailed Military Enemy Planes + Health Bars
    for (const e of enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.kind === "cruiser") {
        // Heavy Twin-Propeller Bomber
        ctx.fillStyle = "#52606d";
        ctx.strokeStyle = "#1f2933";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-e.r * 1.45, -4);
        ctx.lineTo(e.r * 1.45, -4);
        ctx.lineTo(e.r * 1.15, 7);
        ctx.lineTo(-e.r * 1.15, 7);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillRect(-e.r * 0.55, -e.r * 0.9, e.r * 1.1, 6);
        ctx.fillStyle = "#7b8794";
        ctx.fillRect(-7, -e.r, 14, e.r * 2 + 4);
        const propW = 6 + Math.sin(performance.now() * 0.04) * 5;
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(-e.r * 0.65 - propW, 6, propW * 2, 2.5);
        ctx.fillRect(e.r * 0.65 - propW, 6, propW * 2, 2.5);
        ctx.fillStyle = "#ff7b72";
        ctx.fillRect(-3.5, 4, 7, 8);
      } else if (e.kind === "spiral_drone") {
        // Attack Gunship Helicopter
        e.rot += 0.25;
        ctx.fillStyle = "#4c3575";
        ctx.fillRect(-7, -e.r, 14, e.r * 2);
        ctx.fillStyle = "#7c3aed";
        ctx.fillRect(-14, -4, 28, 7);
        ctx.rotate(e.rot);
        ctx.strokeStyle = "#e6edf3";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-e.r * 1.25, 0);
        ctx.lineTo(e.r * 1.25, 0);
        ctx.moveTo(0, -e.r * 1.25);
        ctx.lineTo(0, e.r * 1.25);
        ctx.stroke();
      } else {
        // Real Swept-Wing Fighter Jet / Twin-Engine Interceptor
        const bodyCol = e.kind === "interceptor" ? "#b91c1c" : "#475569";
        const wingCol = e.kind === "interceptor" ? "#dc2626" : "#64748b";
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, -e.r * 0.5);
        ctx.lineTo(-e.r * 0.65, -e.r);
        ctx.lineTo(e.r * 0.65, -e.r);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = wingCol;
        ctx.beginPath();
        ctx.moveTo(0, e.r * 0.3);
        ctx.lineTo(-e.r * 1.35, -e.r * 0.35);
        ctx.lineTo(-e.r * 1.2, -e.r * 0.55);
        ctx.lineTo(0, -e.r * 0.2);
        ctx.lineTo(e.r * 1.2, -e.r * 0.55);
        ctx.lineTo(e.r * 1.35, -e.r * 0.35);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, e.r + 6);
        ctx.lineTo(-5, -e.r * 0.85);
        ctx.lineTo(5, -e.r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(-2.5, 0, 5, 8);
      }
      ctx.restore();

      // Enemy Plane HP Bar
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(e.x - 16, e.y - e.r - 10, 32, 4);
      ctx.fillStyle = "#ff7b72";
      ctx.fillRect(e.x - 16, e.y - e.r - 10, 32 * Math.max(0, e.hp / e.maxHp), 4);
    }

    // Multi-Part Flying Fortress Boss
    if (boss) {
      ctx.save();
      ctx.translate(boss.x, boss.y);

      // Main Armored Wing Span
      ctx.fillStyle = "#374151";
      ctx.strokeStyle = "#111827";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-98, -12);
      ctx.lineTo(98, -12);
      ctx.lineTo(84, 26);
      ctx.lineTo(-84, 26);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center Battleship Fuselage
      ctx.fillStyle = "#4b5563";
      ctx.fillRect(-26, -34, 52, 74);
      ctx.strokeRect(-26, -34, 52, 74);

      // Render Each Breakable Part + Individual HP Bar
      for (const part of boss.parts) {
        if (part.hp > 0) {
          ctx.fillStyle = part.id === "core" ? (boss.phase2 ? "#ef4444" : "#dc2626") : "#d97706";
          ctx.strokeStyle = "#f2cc60";
          ctx.lineWidth = 2.5;
          ctx.fillRect(part.ox - part.r * 0.7, part.oy - part.r * 0.7, part.r * 1.4, part.r * 1.4);
          ctx.strokeRect(part.ox - part.r * 0.7, part.oy - part.r * 0.7, part.r * 1.4, part.r * 1.4);

          // Part mini HP bar
          ctx.fillStyle = "rgba(0,0,0,0.7)";
          ctx.fillRect(part.ox - 20, part.oy - part.r - 8, 40, 5);
          ctx.fillStyle = "#f2cc60";
          ctx.fillRect(part.ox - 20, part.oy - part.r - 8, 40 * (part.hp / part.maxHp), 5);
        } else {
          // Charred broken part crater
          ctx.fillStyle = "#111827";
          ctx.beginPath();
          ctx.arc(part.ox, part.oy, part.r * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Enemy Bullets
    for (const b of eBullets) {
      ctx.fillStyle = "#ff7b72";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    // Classic Raiden Red/White & Blue Jet + Wingman Drones + Tiny Core Hitbox
    if (player.invuln <= 0 || Math.floor(player.invuln * 16) % 2 === 0) {
      // Twin afterburner flames
      ctx.fillStyle = "#f2cc60";
      ctx.fillRect(player.x - 8, player.y + 14, 4, 8 + Math.random() * 5);
      ctx.fillRect(player.x + 4, player.y + 14, 4, 8 + Math.random() * 5);

      // Swept Wings (White/Blue)
      ctx.fillStyle = "#e6edf3";
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 14);
      ctx.lineTo(player.x - 24, player.y + 14);
      ctx.lineTo(player.x + 24, player.y + 14);
      ctx.closePath();
      ctx.fill();

      // Red Center Fuselage
      ctx.fillStyle = "#da3633";
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - 24);
      ctx.lineTo(player.x - 7, player.y + 15);
      ctx.lineTo(player.x + 7, player.y + 15);
      ctx.closePath();
      ctx.fill();

      // Cockpit Canopy
      ctx.fillStyle = "#58a6ff";
      ctx.fillRect(player.x - 3, player.y - 10, 6, 9);

      if (save.droneLv > 0) {
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(player.x - 34, player.y - 4, 8, 10);
        if (save.droneLv >= 2) ctx.fillRect(player.x + 26, player.y - 4, 8, 10);
      }

      // Glowing 5px Danmaku Core Hitbox
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.coreR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Party Allies Jets (with Username & NickName labels)
    for (const ally of partyAllies) {
      if (ally.hp <= 0) continue;
      ctx.fillStyle = ally.color;
      ctx.beginPath();
      ctx.moveTo(ally.x, ally.y - 18);
      ctx.lineTo(ally.x - 16, ally.y + 12);
      ctx.lineTo(ally.x + 16, ally.y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#e6edf3";
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${ally.name} (${ally.nickname})`, ally.x, ally.y + 24);
    }

    // Player 2 Co-Op Jet (Blue/Gold)
    if (coopEnabled && player2.hp > 0 && (player2.invuln <= 0 || Math.floor(player2.invuln * 16) % 2 === 0)) {
      ctx.fillStyle = "#f2cc60";
      ctx.fillRect(player2.x - 8, player2.y + 14, 4, 8 + Math.random() * 5);
      ctx.fillRect(player2.x + 4, player2.y + 14, 4, 8 + Math.random() * 5);
      ctx.fillStyle = "#e6edf3";
      ctx.beginPath();
      ctx.moveTo(player2.x, player2.y - 14);
      ctx.lineTo(player2.x - 24, player2.y + 14);
      ctx.lineTo(player2.x + 24, player2.y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#1f6feb";
      ctx.beginPath();
      ctx.moveTo(player2.x, player2.y - 24);
      ctx.lineTo(player2.x - 7, player2.y + 15);
      ctx.lineTo(player2.x + 7, player2.y + 15);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#56d364";
      ctx.beginPath();
      ctx.arc(player2.x, player2.y, player2.coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(player2.x - 18, player2.y + 24, 36, 4);
      ctx.fillStyle = "#56d364";
      ctx.fillRect(player2.x - 18, player2.y + 24, 36 * (player2.hp / player2.maxHp), 4);
    }

    for (const p of particles) {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    animId = requestAnimationFrame(loop);
  }

  const onKeyDown = (e) => {
    if (rdHud.classList.contains("hidden")) return;
    const k = e.key.toLowerCase();
    if (k === "w") keys.w = true;
    if (k === "s") keys.s = true;
    if (k === "a") keys.a = true;
    if (k === "d") keys.d = true;
    if (e.key === "ArrowUp") { e.preventDefault(); p2Keys.up = true; }
    if (e.key === "ArrowDown") { e.preventDefault(); p2Keys.down = true; }
    if (e.key === "ArrowLeft") { e.preventDefault(); p2Keys.left = true; }
    if (e.key === "ArrowRight") { e.preventDefault(); p2Keys.right = true; }
    if (!coopEnabled) {
      if (e.key === "ArrowUp") keys.w = true;
      if (e.key === "ArrowDown") keys.s = true;
      if (e.key === "ArrowLeft") keys.a = true;
      if (e.key === "ArrowRight") keys.d = true;
    }
    if (e.code === "Space" || k === "b" || (coopEnabled && e.key === "Enter")) {
      e.preventDefault();
      triggerBomb();
    }
  };
  const onKeyUp = (e) => {
    if (rdHud.classList.contains("hidden")) return;
    const k = e.key.toLowerCase();
    if (k === "w") keys.w = false;
    if (k === "s") keys.s = false;
    if (k === "a") keys.a = false;
    if (k === "d") keys.d = false;
    if (e.key === "ArrowUp") { p2Keys.up = false; keys.w = false; }
    if (e.key === "ArrowDown") { p2Keys.down = false; keys.s = false; }
    if (e.key === "ArrowLeft") { p2Keys.left = false; keys.a = false; }
    if (e.key === "ArrowRight") { p2Keys.right = false; keys.d = false; }
  };
  const onMouseMove = (e) => {
    if (rdHud.classList.contains("hidden")) return;
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
  };

  const onRdAdminCmd = (ev) => {
    if (!isAdminAccount()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/maxraiden" || cmd === "/god" || cmd === "/maxgold") {
      save.credits += 9999;
      save.maxLevel = Math.max(save.maxLevel || 1, 50);
      save.unlockedWeapons = RD_WEAPONS.map((w) => w.id);
      save.weaponId = "omega";
      save.hullLv = 8; save.thrusterLv = 8; save.bombLv = 6; save.droneLv = 2;
      if (player) { player.hp = player.maxHp; player.bombs = 9; }
      persist();
      renderHangar?.();
    } else if (cmd === "/heal" && player) {
      player.hp = player.maxHp;
    }
  };
  window.addEventListener("eb-admin-cmd", onRdAdminCmd);

  function cleanup() {
    if (animId) cancelAnimationFrame(animId);
    rdSync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("resize", resize);
    window.removeEventListener("eb-admin-cmd", onRdAdminCmd);
    rdHud.classList.add("hidden");
    bossHud.classList.add("hidden");
    hangarModal.classList.add("hidden");
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("resize", resize);

  if (coopBtn) {
    coopBtn.onclick = () => {
      coopBtn.blur();
      coopEnabled = !coopEnabled;
      coopBtn.textContent = coopEnabled ? "2P Co-Op: ON" : "2P Co-Op: OFF";
      coopBtn.style.background = coopEnabled ? "rgba(86,211,100,0.25)" : "";
      if (coopEnabled) {
        player2.hp = player2.maxHp;
        player2.x = clamp(player.x + 70, 30, viewport.width - 30);
        player2.y = player.y;
        showBanner("2-PLAYER CO-OP ENABLED! P2: ARROWS + ENTER", "#56d364", 2.5);
      }
    };
  }
  hangarBtn.onclick = () => { hangarBtn.blur(); openHangar(false); };
  hangarCloseBtn.onclick = () => { hangarCloseBtn.blur(); hangarOpen = false; hangarModal.classList.add("hidden"); };
  nextLvlBtn.onclick = () => { nextLvlBtn.blur(); hangarOpen = false; hangarModal.classList.add("hidden"); startLevel(currentLevel); };
  exitBtn.onclick = () => { cleanup(); onBackToMenu(); };

  startLevel(currentLevel);
  animId = requestAnimationFrame(loop);
  return cleanup;
}
