import { sfx } from "./audio.js";
import { createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";

const DINO_SAVE_KEY = "eb_dino_save_v1";

const LEVELS = [
  { id: 1, name: "Desert Canyon", goal: 1100, baseSpd: 600, gravity: 2800, sky1: "#f4a261", sky2: "#e9c46a", ground: "#c98a4b", accent: "#2a9d8f", desc: "Blazing cacti, fast swarms & swooping pterodactyls!" },
  { id: 2, name: "Cyber Neon City", goal: 1500, baseSpd: 680, gravity: 2850, sky1: "#0f0c29", sky2: "#302b63", ground: "#1a1a3d", accent: "#00f5d4", desc: "High-speed laser walls & relentless hover-drones!" },
  { id: 3, name: "Lava Volcano", goal: 1900, baseSpd: 750, gravity: 2900, sky1: "#2b0909", sky2: "#7f1d1d", ground: "#3b1717", accent: "#ff7b00", desc: "Double magma spires & diving fireballs!" },
  { id: 4, name: "Ice Glacier", goal: 2400, baseSpd: 820, gravity: 2850, sky1: "#1d3557", sky2: "#a8dadc", ground: "#caf0f8", accent: "#48cae4", desc: "Razor icicle clusters & swift frost owls!" },
  { id: 5, name: "Cosmic Space", goal: 2900, baseSpd: 870, gravity: 1950, sky1: "#03071e", sky2: "#1b1444", ground: "#2b2d42", accent: "#c77dff", desc: "Asteroid storms & hyper-speed UFOs!" },
  { id: 6, name: "Ancient Jungle", goal: 3400, baseSpd: 920, gravity: 2900, sky1: "#132a13", sky2: "#31572c", ground: "#4f772d", accent: "#90a955", desc: "Towering temple totems & giant wasp swarms!" },
  { id: 7, name: "Stormy Sky Temple", goal: 3900, baseSpd: 960, gravity: 2550, sky1: "#1b263b", sky2: "#415a77", ground: "#778da9", accent: "#f2cc60", desc: "Lightning pillars & diving thunderbirds!" },
  { id: 8, name: "Deep Ocean Trench", goal: 4500, baseSpd: 1020, gravity: 2150, sky1: "#03045e", sky2: "#0077b6", ground: "#023e8a", accent: "#48cae4", desc: "Trench geysers & turbo cyber sharks!" },
  { id: 9, name: "Endless Hyper Run", goal: Infinity, baseSpd: 760, gravity: 2850, sky1: "#0b132b", sky2: "#1c2541", ground: "#3a506b", accent: "#f2cc60", desc: "Brutal infinite speed-up survival challenge!" },
];

const SKINS = [
  { id: "classic", name: "Classic Rex", color: "#56d364", belly: "#a7f3d0", cost: 0 },
  { id: "cyber", name: "Cyber Rex", color: "#39c5cf", belly: "#a5f3fc", cost: 20 },
  { id: "magma", name: "Magma Rex", color: "#ff7b72", belly: "#fde68a", cost: 35 },
  { id: "gold", name: "Golden Rex", color: "#f2cc60", belly: "#fef08a", cost: 55 },
  { id: "shadow", name: "Shadow Rex", color: "#a371f7", belly: "#e9d5ff", cost: 75 },
  { id: "galaxy", name: "Galaxy Rex", color: "#58a6ff", belly: "#dbeafe", cost: 95 },
  { id: "emerald", name: "Emerald Rex", color: "#2ea043", belly: "#bbf7d0", cost: 120 },
  { id: "crimson", name: "Crimson Rex", color: "#f85149", belly: "#fecaca", cost: 150 },
];

const UPGRADE_DEFS = [
  { key: "startShield", label: "🛡️ Start with Shield", cost: 15 },
  { key: "startMagnet", label: "🧲 Start with 10s Magnet", cost: 20 },
  { key: "longBoost", label: "⏱️ +3s Boost Duration", cost: 25 },
  { key: "startJetpack", label: "🚀 Start with 4s Jetpack", cost: 25 },
  { key: "tripleJump", label: "🦘 Triple Jump (3 Jumps!)", cost: 30 },
  { key: "doubleCoins", label: "🪙 2x Coin Value", cost: 35 },
  { key: "superMagnet", label: "🌀 Mega Magnet Range (2x)", cost: 40 },
  { key: "fastCooldown", label: "⚡ 2x Powerup Spawns", cost: 45 },
  { key: "tripleCoins", label: "💰 3x Coin Value (Stacks!)", cost: 60 },
  { key: "extraLife", label: "❤️ Second Chance Revive", cost: 75 },
];

function loadSave() {
  try {
    const raw = localStorage.getItem(DINO_SAVE_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      return {
        coins: Number.isFinite(p.coins) ? p.coins : 0,
        unlockedLevel: Number.isFinite(p.unlockedLevel) ? p.unlockedLevel : 1,
        bestDist: p.bestDist && typeof p.bestDist === "object" ? p.bestDist : {},
        skin: p.skin || "classic",
        ownedSkins: Array.isArray(p.ownedSkins) ? p.ownedSkins : ["classic"],
        upgrades: p.upgrades && typeof p.upgrades === "object" ? p.upgrades : {},
      };
    }
  } catch {}
  return {
    coins: 0,
    unlockedLevel: 1,
    bestDist: {},
    skin: "classic",
    ownedSkins: ["classic"],
    upgrades: {},
  };
}

function writeSave(save) {
  if (isWkyAdmin()) return;
  try {
    localStorage.setItem(DINO_SAVE_KEY, JSON.stringify(save));
  } catch {}
}

export function startDino({ onBackToMenu }) {
  const root = document.getElementById("dino-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  if (!root) return;
  const dinoSync = createPartyPlayerSync("dino");

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud) hud.classList.add("hidden");
  root.classList.remove("hidden");

  const save = loadSave();
  if (isWkyAdmin()) {
    save.coins = 1420;
    save.unlockedLevel = LEVELS.length;
    save.ownedSkins = SKINS.map((s) => s.id);
    save.bestDist = { 1: 1180, 2: 1590, 3: 2040, 4: 2510, 5: 3020, 6: 3560, 7: 4080, 8: 4650, 9: 6420 };
    for (const u of UPGRADE_DEFS) save.upgrades[u.key] = true;
  }
  let running = true;
  let mode = "menu"; // 'menu' | 'playing' | 'gameover' | 'victory'
  let curLevel = LEVELS[0];

  root.innerHTML = `
    <canvas id="dn-canvas" style="display:block;width:100%;height:100%;"></canvas>

    <!-- In-Game HUD -->
    <div id="dn-hud" class="hidden" style="position:absolute;top:12px;left:12px;right:12px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;gap:12px;align-items:center;background:rgba(13,17,23,0.86);border:1px solid #30363d;border-radius:10px;padding:8px 14px;color:#e6edf3;font-size:13px;">
        <strong id="dn-lvl-name" style="color:#56d364;">LEVEL 1</strong>
        <span>📏 <strong id="dn-dist">0m</strong> / <span id="dn-goal">800m</span></span>
        <span>🪙 <strong id="dn-coins" style="color:#f2cc60;">0</strong></span>
        <span id="dn-boosts" style="color:#79c0ff;font-weight:700;"></span>
      </div>
      <div style="pointer-events:auto;display:flex;gap:8px;">
        <button id="dn-pause-menu" class="secondary-btn" style="margin:0;padding:6px 12px;">LEVELS</button>
        <button id="dn-exit-hud" class="secondary-btn" style="margin:0;padding:6px 12px;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>

    <!-- Level Select & Upgrade Shop Overlay -->
    <div id="dn-menu" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.82);padding:16px;overflow-y:auto;">
      <div class="panel" style="max-width:740px;width:95%;text-align:left;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <div>
            <h2 style="margin:0;color:#56d364;font-size:22px;">🦖 DINO RUNNER+</h2>
            <div style="font-size:12px;color:#8b949e;">Double-Jump (Space/W), Duck/Slam (S/Down), Collect Boosts &amp; Beat All Worlds!</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span id="dn-total-coins" style="font-weight:800;color:#f2cc60;font-size:15px;">🪙 0</span>
            <button id="dn-exit-menu" class="icon-btn">✕</button>
          </div>
        </div>
        <div style="font-size:12px;color:#79c0ff;font-weight:700;margin-bottom:6px;">SELECT LEVEL</div>
        <div id="dn-levels-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px;"></div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
          <div>
            <div style="font-size:12px;color:#f2cc60;font-weight:700;margin-bottom:6px;">DINO SKINS</div>
            <div id="dn-skins-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:6px;"></div>
          </div>
          <div>
            <div style="font-size:12px;color:#a371f7;font-weight:700;margin-bottom:6px;">PERMANENT UPGRADES (10)</div>
            <div id="dn-upgrades-grid" style="display:flex;flex-direction:column;gap:5px;max-height:190px;overflow-y:auto;padding-right:4px;"></div>
          </div>
        </div>
      </div>
    </div>

    <!-- Result Modal -->
    <div id="dn-result" class="hidden" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.78);">
      <div class="panel" style="max-width:400px;">
        <h2 id="dn-res-title" style="color:#ff7b72;">CRASHED!</h2>
        <p id="dn-res-sub" style="color:#c9d1d9;margin:8px 0 14px;"></p>
        <div style="display:flex;gap:8px;justify-content:center;">
          <button id="dn-retry-btn" class="primary-btn" style="margin:0;">PLAY AGAIN</button>
          <button id="dn-back-levels-btn" class="secondary-btn" style="margin:0;">LEVELS / SHOP</button>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById("dn-canvas");
  const ctx = canvas.getContext("2d");
  const hudEl = document.getElementById("dn-hud");
  const menuEl = document.getElementById("dn-menu");
  const resultEl = document.getElementById("dn-result");
  const lvlNameEl = document.getElementById("dn-lvl-name");
  const distEl = document.getElementById("dn-dist");
  const goalEl = document.getElementById("dn-goal");
  const coinsEl = document.getElementById("dn-coins");
  const boostsEl = document.getElementById("dn-boosts");
  const totalCoinsEl = document.getElementById("dn-total-coins");

  const dino = { x: 130, y: 0, vy: 0, w: 44, h: 52, jumpsLeft: 2, ducking: false, shield: false, extraLife: false, jetpack: 0, magnet: 0, dash: 0, legPhase: 0 };
  let obstacles = [];
  let coins = [];
  let powerups = [];
  let particles = [];
  let dist = 0;
  let runCoins = 0;
  let spawnTimer = 1.0;
  let coinTimer = 0.7;
  let boostTimer = 5.5;
  let speedSurge = 0;

  function groundY() {
    return canvas.height - 90;
  }

  function renderMenu() {
    totalCoinsEl.textContent = `🪙 ${save.coins}`;
    const lg = document.getElementById("dn-levels-grid");
    lg.innerHTML = "";
    for (const lv of LEVELS) {
      const unlocked = lv.id <= save.unlockedLevel;
      const best = Math.floor(save.bestDist[lv.id] || 0);
      const card = document.createElement("button");
      card.type = "button";
      card.style.cssText = `text-align:left;padding:10px;border-radius:8px;border:2px solid ${unlocked ? lv.accent : "#30363d"};background:${unlocked ? "#161b22" : "#0d1117"};color:#e6edf3;cursor:${unlocked ? "pointer" : "not-allowed"};opacity:${unlocked ? 1 : 0.5};`;
      card.innerHTML = `
        <div style="font-weight:800;color:${lv.accent};font-size:13px;">${unlocked ? "" : "🔒 "}LVL ${lv.id}: ${lv.name}</div>
        <div style="font-size:11px;color:#c9d1d9;margin-top:3px;">${lv.desc}</div>
        <div style="font-size:10px;color:#8b949e;margin-top:4px;">Goal: ${lv.goal === Infinity ? "Endless" : lv.goal + "m"} • Best: ${best}m</div>
      `;
      if (unlocked) card.onclick = () => startLevel(lv);
      lg.appendChild(card);
    }

    const sg = document.getElementById("dn-skins-grid");
    sg.innerHTML = "";
    for (const sk of SKINS) {
      const owned = save.ownedSkins.includes(sk.id);
      const eq = save.skin === sk.id;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = `padding:7px;border-radius:7px;border:2px solid ${eq ? "#ffffff" : sk.color};background:#161b22;color:#e6edf3;cursor:pointer;font-size:11px;text-align:left;`;
      btn.innerHTML = `<strong style="color:${sk.color};">${sk.name}</strong><div style="color:#8b949e;">${eq ? "✔ Equipped" : owned ? "Equip" : "🪙 " + sk.cost}</div>`;
      btn.onclick = () => {
        if (owned) {
          save.skin = sk.id;
        } else if (save.coins >= sk.cost) {
          save.coins -= sk.cost;
          save.ownedSkins.push(sk.id);
          save.skin = sk.id;
          sfx.chestOpen();
        }
        writeSave(save);
        renderMenu();
      };
      sg.appendChild(btn);
    }

    const ug = document.getElementById("dn-upgrades-grid");
    ug.innerHTML = "";
    for (const u of UPGRADE_DEFS) {
      const bought = Boolean(save.upgrades[u.key]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.style.cssText = `padding:7px 10px;border-radius:7px;border:1px solid ${bought ? "#56d364" : "#30363d"};background:#161b22;color:#e6edf3;cursor:pointer;font-size:11px;display:flex;justify-content:space-between;`;
      btn.innerHTML = `<span>${u.label}</span><strong style="color:${bought ? "#56d364" : "#f2cc60"};">${bought ? "OWNED" : "🪙 " + u.cost}</strong>`;
      btn.onclick = () => {
        if (!bought && save.coins >= u.cost) {
          save.coins -= u.cost;
          save.upgrades[u.key] = true;
          sfx.chestOpen();
          writeSave(save);
          renderMenu();
        }
      };
      ug.appendChild(btn);
    }
  }

  function startLevel(lv) {
    curLevel = lv;
    mode = "playing";
    menuEl.classList.add("hidden");
    resultEl.classList.add("hidden");
    hudEl.classList.remove("hidden");

    dino.y = groundY() - dino.h;
    dino.vy = 0;
    dino.jumpsLeft = save.upgrades.tripleJump ? 3 : 2;
    dino.ducking = false;
    dino.shield = Boolean(save.upgrades.startShield);
    dino.extraLife = Boolean(save.upgrades.extraLife);
    dino.jetpack = save.upgrades.startJetpack ? 4 : 0;
    dino.magnet = save.upgrades.startMagnet ? 10 : 0;
    dino.dash = 0;
    obstacles = [];
    coins = [];
    powerups = [];
    particles = [];
    dist = 0;
    runCoins = 0;
    spawnTimer = 1.0;
    coinTimer = 0.6;
    boostTimer = 4.5;
    speedSurge = 0;

    lvlNameEl.textContent = `LVL ${lv.id}: ${lv.name.toUpperCase()}`;
    lvlNameEl.style.color = lv.accent;
    goalEl.textContent = lv.goal === Infinity ? "∞" : `${lv.goal}m`;
  }

  function jump() {
    if (mode !== "playing") return;
    if (dino.jetpack > 0) {
      dino.vy = -420;
      return;
    }
    if (dino.jumpsLeft > 0) {
      dino.vy = dino.jumpsLeft === 2 ? -900 : -800;
      dino.jumpsLeft -= 1;
      dino.ducking = false;
      sfx.pickup();
    }
  }

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (k === " " || k === "arrowup" || k === "w") {
      e.preventDefault();
      jump();
    } else if (k === "arrowdown" || k === "s") {
      if (mode === "playing") {
        dino.ducking = true;
        if (dino.y < groundY() - dino.h) dino.vy = Math.max(dino.vy, 950);
      }
    }
  };
  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === "arrowdown" || k === "s") dino.ducking = false;
  };
  const onMouseDown = () => {
    if (mode === "playing") jump();
  };
  const onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  onResize();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("resize", onResize);

  const onDinoAdminCmd = (ev) => {
    if (!running || !isAdminAccount()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/maxgold" || cmd === "/god") {
      save.coins += 5000;
      save.unlockedLevel = LEVELS.length;
      save.ownedSkins = SKINS.map((s) => s.id);
      for (const u of UPGRADE_DEFS) save.upgrades[u.key] = true;
      writeSave(save);
      renderMenu?.();
    }
  };
  window.addEventListener("eb-admin-cmd", onDinoAdminCmd);

  let cleanedUp = false;
  function cleanup(silent = false) {
    if (cleanedUp) return;
    cleanedUp = true;
    running = false;
    dinoSync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("eb-admin-cmd", onDinoAdminCmd);
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
    if (!silent) onBackToMenu();
  }

  document.getElementById("dn-exit-menu").onclick = () => cleanup(false);
  document.getElementById("dn-exit-hud").onclick = () => cleanup(false);
  document.getElementById("dn-pause-menu").onclick = () => {
    mode = "menu";
    hudEl.classList.add("hidden");
    resultEl.classList.add("hidden");
    renderMenu();
    menuEl.classList.remove("hidden");
  };
  document.getElementById("dn-retry-btn").onclick = () => startLevel(curLevel);
  document.getElementById("dn-back-levels-btn").onclick = () => {
    mode = "menu";
    hudEl.classList.add("hidden");
    resultEl.classList.add("hidden");
    renderMenu();
    menuEl.classList.remove("hidden");
  };

  function finishRun(won) {
    mode = won ? "victory" : "gameover";
    const levelBonus = won ? 20 : 0;
    save.coins += runCoins + levelBonus;
    save.bestDist[curLevel.id] = Math.max(save.bestDist[curLevel.id] || 0, Math.floor(dist));
    if (won && curLevel.id >= save.unlockedLevel && curLevel.id < LEVELS.length) {
      save.unlockedLevel = curLevel.id + 1;
    }
    writeSave(save);

    const titleEl = document.getElementById("dn-res-title");
    const subEl = document.getElementById("dn-res-sub");
    titleEl.textContent = won ? `🏆 LEVEL ${curLevel.id} COMPLETE!` : "💥 CRASHED!";
    titleEl.style.color = won ? "#56d364" : "#ff7b72";
    subEl.textContent = won
      ? `Distance: ${Math.floor(dist)}m • Coins: +${runCoins} + ${levelBonus} Level Bonus 🪙`
      : `Distance: ${Math.floor(dist)}m • Coins Earned: +${runCoins} 🪙`;
    resultEl.classList.remove("hidden");
    if (won) sfx.victory();
    else sfx.kill();
  }

  function spawnParticles(x, y, col, count = 8) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 260,
        vy: (Math.random() - 0.8) * 240,
        col,
        life: 0.45,
      });
    }
  }

  renderMenu();

  let prev = performance.now();
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    const gy = groundY();

    if (mode === "playing") {
      if (dino.jetpack > 0) dino.jetpack -= dt;
      if (dino.magnet > 0) dino.magnet -= dt;
      if (dino.dash > 0) dino.dash -= dt;
      if (speedSurge > 0) speedSurge -= dt;

      const mult = dino.jetpack > 0 ? 1.75 : dino.dash > 0 ? 1.55 : speedSurge > 0 ? 1.4 : 1.0;
      const spd = (curLevel.baseSpd + Math.min(460, dist * 0.25)) * mult;
      dist += (spd * dt) / 16;
      dino.legPhase += dt * 16;
      dinoSync.sendState({ dist, dy: dino.y - gy, ducking: dino.ducking, levelId: curLevel.id });

      if (dino.jetpack > 0) {
        dino.vy += 900 * dt;
        dino.y += dino.vy * dt;
        const ceiling = 90;
        const hoverFloor = gy - 190;
        if (dino.y < ceiling) { dino.y = ceiling; dino.vy = 0; }
        if (dino.y > hoverFloor) { dino.y = hoverFloor; dino.vy = 0; }
        spawnParticles(dino.x - 4, dino.y + 34, "#ff7b00", 1);
      } else {
        const curH = dino.ducking ? 30 : dino.h;
        dino.vy += curLevel.gravity * dt;
        dino.y += dino.vy * dt;
        if (dino.y >= gy - curH) {
          dino.y = gy - curH;
          dino.vy = 0;
          dino.jumpsLeft = save.upgrades.tripleJump ? 3 : 2;
        }
      }

      // Spawners (Dense clusters, swooping flyers, & combo traps!)
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnTimer = Math.max(0.28, 0.72 - Math.min(0.36, dist * 0.00025)) + Math.random() * 0.28;
        const r = Math.random();
        if (r < 0.34) {
          // Swooping flying obstacle (low/mid/high + vertical bobbing!)
          const baseFlyY = Math.random() < 0.45 ? gy - 78 : Math.random() < 0.5 ? gy - 128 : gy - 172;
          obstacles.push({ kind: "fly", x: canvas.width + 60, y: baseFlyY, baseY: baseFlyY, w: 48, h: 30, phase: Math.random() * 6, swoop: Math.random() < 0.55 });
        } else if (r < 0.41) {
          // Speed boost pad (risky surge!)
          obstacles.push({ kind: "pad", x: canvas.width + 60, y: gy - 10, w: 54, h: 10 });
        } else if (r < 0.62) {
          // Combo trap: ground spike + trailing mid-air flyer!
          const oh = 64;
          obstacles.push({ kind: "ground", x: canvas.width + 60, y: gy - oh, w: 32, h: oh });
          obstacles.push({ kind: "fly", x: canvas.width + 290, y: gy - 110, baseY: gy - 110, w: 46, h: 28, phase: 0, swoop: false });
          spawnTimer += 0.25;
        } else {
          // Double or triple ground spike cluster
          const count = Math.random() < 0.45 ? 2 : 1;
          for (let c = 0; c < count; c++) {
            const tall = Math.random() < 0.5;
            const oh = tall ? 88 : 54;
            const ow = tall ? 30 : 38;
            obstacles.push({ kind: "ground", x: canvas.width + 60 + c * 42, y: gy - oh, w: ow, h: oh });
          }
        }
      }

      coinTimer -= dt;
      if (coinTimer <= 0) {
        coinTimer = 0.55 + Math.random() * 0.5;
        const cy = gy - 35 - Math.random() * 140;
        for (let k = 0; k < 4; k++) {
          coins.push({ x: canvas.width + 40 + k * 34, y: cy, r: 10 });
        }
      }

      boostTimer -= dt;
      if (boostTimer <= 0) {
        boostTimer = (save.upgrades.fastCooldown ? 5.5 : 10.5) + Math.random() * 4.5;
        const kinds = ["jetpack", "shield", "magnet", "dash"];
        const kind = kinds[Math.floor(Math.random() * kinds.length)];
        powerups.push({ kind, x: canvas.width + 50, y: gy - 70 - Math.random() * 110, r: 16 });
      }

      const dH = dino.ducking && dino.jetpack <= 0 ? 30 : dino.h;
      const dBox = { x: dino.x + 4, y: dino.y + 3, w: dino.w - 8, h: dH - 6 };

      // Move & Collide Obstacles
      for (let i = obstacles.length - 1; i >= 0; i--) {
        const o = obstacles[i];
        o.x -= spd * dt;
        if (o.kind === "fly") {
          o.phase += dt * 8;
          if (o.swoop && typeof o.baseY === "number") {
            o.y = o.baseY + Math.sin(o.phase * 0.55) * 28;
          }
        }
        if (o.x + o.w < -40) { obstacles.splice(i, 1); continue; }

        if (
          dBox.x < o.x + o.w &&
          dBox.x + dBox.w > o.x &&
          dBox.y < o.y + o.h &&
          dBox.y + dBox.h > o.y
        ) {
          if (o.kind === "pad") {
            speedSurge = 2.2;
            runCoins += 5;
            obstacles.splice(i, 1);
            sfx.pickup();
            spawnParticles(dino.x + 20, gy, "#f2cc60", 10);
          } else if (dino.dash > 0) {
            obstacles.splice(i, 1);
            runCoins += 3;
            sfx.hit();
            spawnParticles(o.x + o.w / 2, o.y + o.h / 2, "#ff7b72", 12);
          } else if (dino.shield) {
            dino.shield = false;
            obstacles.splice(i, 1);
            sfx.shieldDrink();
            spawnParticles(dino.x + 22, dino.y + 24, "#58a6ff", 14);
          } else if (dino.extraLife) {
            dino.extraLife = false;
            dino.dash = 2.0;
            obstacles.splice(i, 1);
            sfx.victory();
            spawnParticles(dino.x + 22, dino.y + 24, "#f2cc60", 20);
          } else {
            finishRun(false);
            break;
          }
        }
      }

      // Coins
      const coinVal = 1 * (save.upgrades.doubleCoins ? 2 : 1) * (save.upgrades.tripleCoins ? 3 : 1);
      const magRange = save.upgrades.superMagnet ? 620 : 320;
      for (let i = coins.length - 1; i >= 0; i--) {
        const c = coins[i];
        if (dino.magnet > 0 && Math.hypot(c.x - dino.x, c.y - dino.y) < magRange) {
          c.x += (dino.x + 20 - c.x) * 8 * dt;
          c.y += (dino.y + 24 - c.y) * 8 * dt;
        } else {
          c.x -= spd * dt;
        }
        if (c.x < -30) { coins.splice(i, 1); continue; }
        if (Math.hypot(c.x - (dino.x + 22), c.y - (dino.y + dH / 2)) < 30) {
          runCoins += coinVal;
          coins.splice(i, 1);
          sfx.pickup();
        }
      }

      // Powerups
      const durBonus = save.upgrades.longBoost ? 3 : 0;
      for (let i = powerups.length - 1; i >= 0; i--) {
        const p = powerups[i];
        p.x -= spd * dt;
        if (p.x < -30) { powerups.splice(i, 1); continue; }
        if (Math.hypot(p.x - (dino.x + 22), p.y - (dino.y + dH / 2)) < 36) {
          if (p.kind === "jetpack") dino.jetpack = 5 + durBonus;
          else if (p.kind === "shield") dino.shield = true;
          else if (p.kind === "magnet") dino.magnet = 8 + durBonus;
          else if (p.kind === "dash") dino.dash = 5 + durBonus;
          powerups.splice(i, 1);
          sfx.chestOpen();
          spawnParticles(dino.x + 22, dino.y + 24, "#79c0ff", 12);
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      if (dist >= curLevel.goal) {
        finishRun(true);
      }

      distEl.textContent = `${Math.floor(dist)}m`;
      coinsEl.textContent = String(runCoins);
      const activeTags = [];
      if (dino.shield) activeTags.push("🛡️");
      if (dino.jetpack > 0) activeTags.push(`🚀 ${dino.jetpack.toFixed(1)}s`);
      if (dino.magnet > 0) activeTags.push(`🧲 ${dino.magnet.toFixed(1)}s`);
      if (dino.dash > 0) activeTags.push(`⚡ ${dino.dash.toFixed(1)}s`);
      boostsEl.textContent = activeTags.join(" ");
    }

    // Draw Background
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, curLevel.sky1);
    grad.addColorStop(1, curLevel.sky2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Parallax Hills
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    for (let i = 0; i < 6; i++) {
      const hx = ((i * 340 - (dist * 4) % 340) + canvas.width) % (canvas.width + 340) - 170;
      ctx.beginPath();
      ctx.moveTo(hx - 180, gy);
      ctx.lineTo(hx, gy - 120 - (i % 3) * 40);
      ctx.lineTo(hx + 180, gy);
      ctx.closePath();
      ctx.fill();
    }

    // Ground
    ctx.fillStyle = curLevel.ground;
    ctx.fillRect(0, gy, canvas.width, canvas.height - gy);
    ctx.fillStyle = curLevel.accent;
    ctx.fillRect(0, gy, canvas.width, 4);

    // Coins & Powerups
    for (const c of coins) {
      ctx.fillStyle = "#f2cc60";
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    for (const p of powerups) {
      ctx.fillStyle = "rgba(13,17,23,0.8)";
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#79c0ff";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(p.kind === "jetpack" ? "🚀" : p.kind === "shield" ? "🛡️" : p.kind === "magnet" ? "🧲" : "⚡", p.x, p.y);
    }

    // Obstacles
    for (const o of obstacles) {
      if (o.kind === "pad") {
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(o.x, o.y, o.w, o.h);
      } else if (o.kind === "fly") {
        ctx.fillStyle = curLevel.accent;
        const wing = Math.sin(o.phase) * 10;
        ctx.beginPath();
        ctx.moveTo(o.x, o.y + 15);
        ctx.lineTo(o.x + 22, o.y + wing);
        ctx.lineTo(o.x + o.w, o.y + 15);
        ctx.lineTo(o.x + 22, o.y + 24);
        ctx.closePath();
        ctx.fill();
      } else {
        // Saguaro Cactus
        const trunkW = Math.max(12, o.w * 0.42);
        const trunkX = o.x + (o.w - trunkW) / 2;
        const armW = Math.max(7, trunkW * 0.62);
        ctx.fillStyle = "#2ea043";
        ctx.beginPath();
        ctx.roundRect(trunkX, o.y, trunkW, o.h, trunkW / 2);
        ctx.fill();
        // Left arm
        const lArmY = o.y + o.h * 0.28;
        const lArmH = o.h * 0.34;
        ctx.beginPath();
        ctx.roundRect(o.x, lArmY, trunkX - o.x + 2, armW, armW / 2);
        ctx.roundRect(o.x, lArmY - lArmH * 0.55, armW, lArmH * 0.7, armW / 2);
        ctx.fill();
        // Right arm
        const rArmY = o.y + o.h * 0.42;
        const rArmH = o.h * 0.3;
        ctx.beginPath();
        ctx.roundRect(trunkX + trunkW - 2, rArmY, o.x + o.w - (trunkX + trunkW) + 2, armW, armW / 2);
        ctx.roundRect(o.x + o.w - armW, rArmY - rArmH * 0.55, armW, rArmH * 0.7, armW / 2);
        ctx.fill();
        // Highlight & spines
        ctx.fillStyle = "#56d364";
        ctx.fillRect(trunkX + 3, o.y + 6, 3, o.h - 12);
        ctx.fillStyle = "#e6edf3";
        for (let sy = o.y + 8; sy < o.y + o.h - 6; sy += 11) {
          ctx.fillRect(trunkX - 2, sy, 3, 2);
          ctx.fillRect(trunkX + trunkW - 1, sy + 4, 3, 2);
        }
      }
    }

    // Remote Party Dinos
    for (const rp of dinoSync.getRemotePlayers()) {
      if (!Number.isFinite(rp.dist) || (rp.levelId && rp.levelId !== curLevel.id)) continue;
      const rx = dino.x + (rp.dist - dist) * 16;
      const ry = gy + (Number.isFinite(rp.dy) ? rp.dy : -dino.h);
      const rH = rp.ducking ? 30 : dino.h;
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = "#39c5cf";
      ctx.fillRect(rx, ry + 10, dino.w - 8, rH - 16);
      ctx.fillRect(rx + 16, ry, dino.w - 14, 20);
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(rx + dino.w - 10, ry + 5, 5, 5);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#79c0ff";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(rp.name || "Player", rx + dino.w / 2, ry - 10);
      ctx.restore();
    }

    // Dino Vector Sprite
    const skin = SKINS.find((s) => s.id === save.skin) || SKINS[0];
    const dH = dino.ducking && dino.jetpack <= 0 ? 30 : dino.h;
    ctx.save();
    if (dino.dash > 0) {
      ctx.shadowColor = "#f2cc60";
      ctx.shadowBlur = 18;
    }
    ctx.fillStyle = skin.color;
    ctx.fillRect(dino.x, dino.y + 10, dino.w - 8, dH - 16);
    ctx.fillRect(dino.x + 16, dino.y, dino.w - 14, 20); // Head
    ctx.fillStyle = skin.belly;
    ctx.fillRect(dino.x + 12, dino.y + 18, 12, dH - 28);
    ctx.fillStyle = "#0b0e14";
    ctx.fillRect(dino.x + dino.w - 10, dino.y + 5, 5, 5); // Eye
    // Animated legs
    const step = Math.sin(dino.legPhase) * 6;
    ctx.fillStyle = skin.color;
    ctx.fillRect(dino.x + 6, dino.y + dH - 8 + (step > 0 ? -4 : 0), 8, 8);
    ctx.fillRect(dino.x + 20, dino.y + dH - 8 + (step < 0 ? -4 : 0), 8, 8);
    if (dino.shield) {
      ctx.strokeStyle = "#58a6ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dino.x + dino.w / 2, dino.y + dH / 2, 34, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Particles
    for (const pt of particles) {
      ctx.fillStyle = pt.col;
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return () => cleanup(true);
}
