import { sfx } from "./audio.js";
import { createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";

const PAC_SAVE_KEY = "eb_pacman_save_v1";

// 31 x 25 Huge Mazes: # = wall, . = dot, O = power pellet, - = ghost gate, P = spawn, G = ghost house, T = teleporter
const MAZES = [
  {
    name: "Mega Neon Labyrinth",
    wallColor: "#1f6feb",
    glowColor: "#58a6ff",
    ghostCount: 6,
    grid: [
      "###############################",
      "#O............###............O#",
      "#.####.######.###.######.####.#",
      "#.#  #.#    #.....#    #.#  #.#",
      "#.####.######.###.######.####.#",
      "#..T.......................T..#",
      "#.####.###.#########.###.####.#",
      "#......###.....#.....###......#",
      "######.#######.#.#######.######",
      "     #.#...............#.#     ",
      "######.#.###--###--###.#.######",
      ".........#  GGGGGGG  #.........",
      "######.#.#############.#.######",
      "     #.#...............#.#     ",
      "######.#.#############.#.######",
      "#..............#..............#",
      "#.####.#######.#.#######.####.#",
      "#O...#.........P.........#...O#",
      "####.#.#.#############.#.#.####",
      "#......#.......#.......#......#",
      "#.############.#.############.#",
      "#..T.......................T..#",
      "#.####.######.###.######.####.#",
      "#O............###............O#",
      "###############################",
    ],
  },
  {
    name: "Cyber Warp Citadel",
    wallColor: "#a371f7",
    glowColor: "#d2a8ff",
    ghostCount: 7,
    grid: [
      "###############################",
      "#O.......#...........#.......O#",
      "#.######.#.#########.#.######.#",
      "#.#..T...................T..#.#",
      "#.#.####.######.######.####.#.#",
      "#.............#.#.............#",
      "####.###.####.#.#.####.###.####",
      "#....###.................###..#",
      "#.######.###--###--###.######.#",
      "#........#  GGGGGGG  #........#",
      "........ # ######### # ........",
      "#........#...........#........#",
      "#.######.#############.######.#",
      "#.#.........................#.#",
      "#.#.####.#############.####.#.#",
      "#........#.....P.....#........#",
      "####.###.#.#########.###.######",
      "#....###.......#.......###....#",
      "#.######.#####.#.#####.######.#",
      "#..T...........#...........T..#",
      "#.######.#####.#.#####.######.#",
      "#O.......#.....#.....#.......O#",
      "#.######.#.#########.#.######.#",
      "#..............#..............#",
      "###############################",
    ],
  },
  {
    name: "Phantom Inferno",
    wallColor: "#da3633",
    glowColor: "#ff7b72",
    ghostCount: 8,
    grid: [
      "###############################",
      "#O..#.....................#..O#",
      "#.#.#.######.#####.######.#.#.#",
      "#.#...T.................T...#.#",
      "#.###.####.#########.####.###.#",
      "#..........#.......#..........#",
      "#.########.#.#####.#.########.#",
      "#.#..........#...#..........#.#",
      "#.#.#####.##--###--##.#####.#.#",
      "#.........# GGGGGGG #.........#",
      "###.#####.# ####### #.#####.###",
      "..........#.........#..........",
      "###.#####.###########.#####.###",
      "#.........#.........#.........#",
      "#.#######.#.#######.#.#######.#",
      "#.#.............P...........#.#",
      "#.#.#####.###########.#####.#.#",
      "#...#..........#..........#...#",
      "###.#.########.#.########.#.###",
      "#..T...........#...........T..#",
      "#.#######.####.#.####.#######.#",
      "#O........#.........#........O#",
      "#.#######.#.#######.#.#######.#",
      "#.............................#",
      "###############################",
    ],
  },
];

const GHOST_DEFS = [
  { name: "Blinky", color: "#ff4d4d", role: "chase" },
  { name: "Pinky", color: "#ff85c0", role: "ambush" },
  { name: "Inky", color: "#39c5cf", role: "flank" },
  { name: "Clyde", color: "#ffa657", role: "wander" },
  { name: "Shadow", color: "#bc8cff", role: "chase" },
  { name: "Viper", color: "#56d364", role: "ambush" },
  { name: "Blaze", color: "#ff7b72", role: "chase" },
  { name: "Frost", color: "#79c0ff", role: "flank" },
];

const SPECIAL_TYPES = [
  { id: "speed", icon: "⚡", color: "#39c5cf", name: "TURBO SPEED" },
  { id: "laser", icon: "🔫", color: "#ffa657", name: "PAC-LASER (5x)" },
  { id: "freeze", icon: "❄️", color: "#79c0ff", name: "GHOST FREEZE" },
  { id: "shield", icon: "🛡️", color: "#56d364", name: "ENERGY SHIELD" },
  { id: "bomb", icon: "💣", color: "#ff7b72", name: "PAC-BOMB (+1)" },
  { id: "magnet", icon: "🧲", color: "#f2cc60", name: "DOT MAGNET" },
];

export function startPacMan({ onBackToMenu }) {
  const root = document.getElementById("pac-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud2d = document.getElementById("hud");
  if (!root) return () => {};

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud2d) hud2d.classList.add("hidden");
  root.classList.remove("hidden");

  const pacSync = createPartyPlayerSync("pac");
  let highScore = Math.max(Number(localStorage.getItem(PAC_SAVE_KEY) || 0), isWkyAdmin() ? 48250 : 0);

  root.innerHTML = `
    <canvas id="pm-canvas" style="display:block;width:100%;height:100%;"></canvas>
    <div style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;gap:12px;align-items:center;background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 14px;color:#e6edf3;font-size:13px;flex-wrap:wrap;">
        <strong style="color:#f2cc60;">🟡 PAC-MAN+</strong>
        <span id="pm-stage" style="color:#79c0ff;font-weight:700;">STAGE 1</span>
        <span>SCORE: <strong id="pm-score" style="color:#56d364;">0</strong></span>
        <span>BEST: <strong id="pm-best" style="color:#f2cc60;">${highScore}</strong></span>
        <span id="pm-combo" style="color:#d2a8ff;font-weight:800;"></span>
        <span id="pm-lives" style="color:#ff7b72;">❤️❤️❤️</span>
        <span id="pm-powers" style="color:#39c5cf;font-weight:700;"></span>
      </div>
      <div style="pointer-events:auto;display:flex;gap:8px;">
        <button id="pm-restart" class="tab-btn" style="padding:6px 12px;">RESTART</button>
        <button id="pm-exit" class="secondary-btn" style="margin:0;padding:6px 12px;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>
    <div id="pm-banner" class="hidden" style="position:absolute;top:64px;left:50%;transform:translateX(-50%);background:rgba(13,17,23,0.92);border:2px solid #f2cc60;border-radius:999px;padding:7px 18px;color:#f2cc60;font-weight:800;font-size:14px;pointer-events:none;"></div>
    <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(13,17,23,0.84);border:1px solid #30363d;border-radius:8px;padding:5px 12px;color:#8b949e;font-size:11px;pointer-events:none;">
      WASD/Arrows: Move • Space/F: Laser • B: Pac-Bomb • Shift: Dash • 🌀: Teleporters
    </div>
  `;

  const canvas = document.getElementById("pm-canvas");
  const ctx = canvas.getContext("2d");
  const stageEl = document.getElementById("pm-stage");
  const scoreEl = document.getElementById("pm-score");
  const bestEl = document.getElementById("pm-best");
  const comboEl = document.getElementById("pm-combo");
  const livesEl = document.getElementById("pm-lives");
  const powersEl = document.getElementById("pm-powers");
  const bannerEl = document.getElementById("pm-banner");

  const COLS = 31;
  const ROWS = 25;
  const TILE = 28;

  let running = true;
  let stageIdx = 0;
  let score = 0;
  let lives = 3;
  let gameOver = false;
  let bannerTimer = 0;

  let grid = [];
  let dotsLeft = 0;
  let totalDots = 1;
  let pac = {
    x: 15.5, y: 17.5, dirX: 0, dirY: 0, wantX: 0, wantY: 0, mouth: 0,
    speedTimer: 0, magnetTimer: 0, giantTimer: 0, feverTimer: 0, shield: false, lasers: 0, bombs: 1, dashTimer: 0, dashCd: 0, tpCd: 0,
  };
  let spawnPos = { x: 15.5, y: 17.5 };
  let ghosts = [];
  let specials = [];
  let mysteryBoxes = [];
  let teleporters = [];
  let lasers = [];
  let particles = [];
  let popups = [];
  let bossGhost = null;
  let bossSpawned = false;
  let fruit = null;
  let fruitTimer = 9;
  let frightenedTimer = 0;
  let freezeTimer = 0;
  let ghostCombo = 0;
  let dotCombo = 1;
  let dotComboTimer = 0;
  let rageShown = false;

  function showBanner(txt, sec = 2.2) {
    bannerEl.textContent = txt;
    bannerEl.classList.remove("hidden");
    bannerTimer = sec;
  }

  function addPopup(x, y, text, color = "#f2cc60") {
    popups.push({ x, y, text, color, life: 1.1 });
  }

  function spawnParticles(gx, gy, color, count = 10) {
    for (let i = 0; i < count; i++) {
      particles.push({
        x: gx,
        y: gy,
        vx: (Math.random() - 0.5) * 9,
        vy: (Math.random() - 0.5) * 9,
        color,
        life: 0.45,
      });
    }
  }

  function loadStage(idx) {
    stageIdx = idx % MAZES.length;
    const maze = MAZES[stageIdx];
    grid = maze.grid.map((row) => row.split(""));
    dotsLeft = 0;
    let px = 15.5;
    let py = 17.5;
    const ghostSpawns = [];
    const openSpots = [];
    teleporters = [];
    rageShown = false;

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        if (ch === "." || ch === "O") dotsLeft++;
        if (ch === "P") { px = c + 0.5; py = r + 0.5; grid[r][c] = " "; }
        if (ch === "G") { ghostSpawns.push({ x: c + 0.5, y: r + 0.5 }); grid[r][c] = " "; }
        if (ch === "T") { teleporters.push({ x: c + 0.5, y: r + 0.5 }); grid[r][c] = " "; }
        if (ch === ".") openSpots.push({ c, r });
      }
    }
    totalDots = Math.max(1, dotsLeft);
    spawnPos = { x: px, y: py };

    pac.x = px;
    pac.y = py;
    pac.dirX = 0;
    pac.dirY = 0;
    pac.wantX = 0;
    pac.wantY = 0;
    frightenedTimer = 0;
    freezeTimer = 0;
    lasers = [];
    particles = [];
    popups = [];
    bossGhost = null;
    bossSpawned = false;
    fruit = null;
    fruitTimer = 8;

    ghosts = [];
    for (let i = 0; i < maze.ghostCount; i++) {
      const def = GHOST_DEFS[i % GHOST_DEFS.length];
      const sp = ghostSpawns[i % Math.max(1, ghostSpawns.length)] || { x: 15.5, y: 11.5 };
      ghosts.push({
        name: def.name,
        color: def.color,
        role: def.role,
        x: sp.x,
        y: sp.y,
        homeX: sp.x,
        homeY: sp.y,
        dirX: i % 2 === 0 ? 1 : -1,
        dirY: 0,
        deadTimer: 0,
      });
    }

    // Spawn 7 Special Power-Ups + 2 Mystery Boxes across the huge maze
    specials = [];
    mysteryBoxes = [];
    const shuffled = openSpots.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(7, shuffled.length); i++) {
      const sp = SPECIAL_TYPES[i % SPECIAL_TYPES.length];
      specials.push({ x: shuffled[i].c + 0.5, y: shuffled[i].r + 0.5, ...sp });
    }
    for (let i = 7; i < Math.min(9, shuffled.length); i++) {
      mysteryBoxes.push({ x: shuffled[i].c + 0.5, y: shuffled[i].r + 0.5 });
    }

    stageEl.textContent = `STAGE ${idx + 1}: ${maze.name.toUpperCase()}`;
    showBanner(`STAGE ${idx + 1}: ${maze.name.toUpperCase()} (${maze.ghostCount} GHOSTS!)`, 2.6);
  }

  function resetAll() {
    score = 0;
    lives = 3;
    gameOver = false;
    dotCombo = 1;
    pac.speedTimer = 0;
    pac.magnetTimer = 0;
    pac.shield = false;
    pac.lasers = 0;
    pac.bombs = 1;
    pac.dashTimer = 0;
    pac.dashCd = 0;
    loadStage(0);
  }

  function isWall(c, r, allowGate = false) {
    if (c < 0 || c >= COLS) return false;
    if (r < 0 || r >= ROWS) return true;
    const ch = grid[r][c];
    if (ch === "#") return true;
    if (ch === "-" && !allowGate) return true;
    return false;
  }

  function fireLaser() {
    if (gameOver || pac.lasers <= 0) return;
    let dx = pac.dirX;
    let dy = pac.dirY;
    if (dx === 0 && dy === 0) dx = 1;
    pac.lasers -= 1;
    lasers.push({ x: pac.x, y: pac.y, dx, dy });
    sfx.shoot();
  }

  function useBomb() {
    if (gameOver || pac.bombs <= 0) return;
    pac.bombs -= 1;
    sfx.kill();
    spawnParticles(pac.x, pac.y, "#ff7b72", 24);
    let blasted = 0;
    for (const g of ghosts) {
      if (g.deadTimer <= 0 && Math.hypot(g.x - pac.x, g.y - pac.y) <= 6.5) {
        g.deadTimer = 5.0;
        g.x = g.homeX;
        g.y = g.homeY;
        score += 300;
        blasted++;
      }
    }
    showBanner(`💣 PAC-BOMB! BLASTED ${blasted} GHOSTS!`, 2.0);
  }

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") { pac.wantX = 0; pac.wantY = -1; }
    else if (k === "s" || e.key === "ArrowDown") { pac.wantX = 0; pac.wantY = 1; }
    else if (k === "a" || e.key === "ArrowLeft") { pac.wantX = -1; pac.wantY = 0; }
    else if (k === "d" || e.key === "ArrowRight") { pac.wantX = 1; pac.wantY = 0; }
    else if (k === " " || k === "f") { e.preventDefault(); fireLaser(); }
    else if (k === "b") useBomb();
    else if (k === "shift" && pac.dashCd <= 0 && !gameOver) {
      pac.dashTimer = 0.48;
      pac.dashCd = 3.5;
      sfx.dash();
    }
  };

  const onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  onResize();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("resize", onResize);

  const onPacAdminCmd = (ev) => {
    if (!running || !isAdminAccount()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/god" || cmd === "/heal") {
      lives = Math.max(lives, 9);
      pac.giantTimer = 15;
      pac.feverTimer = 15;
      showBanner("⚡ ADMIN: GIANT + FEVER + 9 LIVES!", 2.5);
    }
  };
  window.addEventListener("eb-admin-cmd", onPacAdminCmd);

  function cleanup() {
    running = false;
    pacSync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
    window.removeEventListener("eb-admin-cmd", onPacAdminCmd);
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
  }

  document.getElementById("pm-exit").onclick = () => {
    cleanup();
    onBackToMenu();
  };
  document.getElementById("pm-restart").onclick = resetAll;

  resetAll();

  let prev = performance.now();
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    if (!gameOver) {
      if (frightenedTimer > 0) frightenedTimer -= dt;
      if (freezeTimer > 0) freezeTimer -= dt;
      if (pac.speedTimer > 0) pac.speedTimer -= dt;
      if (pac.magnetTimer > 0) pac.magnetTimer -= dt;
      if (pac.giantTimer > 0) pac.giantTimer -= dt;
      if (pac.feverTimer > 0) pac.feverTimer -= dt;
      if (pac.dashTimer > 0) pac.dashTimer -= dt;
      if (pac.dashCd > 0) pac.dashCd -= dt;
      if (pac.tpCd > 0) pac.tpCd -= dt;
      if (dotComboTimer > 0) {
        dotComboTimer -= dt;
        if (dotComboTimer <= 0) dotCombo = 1;
      }
      pac.mouth += dt * 11;

      // Pac-Man Grid-Snapped Turning & Movement
      const pSpd = 6.5 * (pac.speedTimer > 0 ? 1.45 : 1) * (pac.dashTimer > 0 ? 1.85 : 1);
      const cx = Math.floor(pac.x) + 0.5;
      const cy = Math.floor(pac.y) + 0.5;
      if (pac.wantX !== 0 || pac.wantY !== 0) {
        if (Math.abs(pac.x - cx) < 0.28 && Math.abs(pac.y - cy) < 0.28) {
          if (!isWall(Math.floor(cx + pac.wantX), Math.floor(cy + pac.wantY))) {
            pac.dirX = pac.wantX;
            pac.dirY = pac.wantY;
            if (pac.dirX !== 0) pac.y = cy;
            if (pac.dirY !== 0) pac.x = cx;
          }
        }
      }
      const nx = pac.x + pac.dirX * pSpd * dt;
      const ny = pac.y + pac.dirY * pSpd * dt;
      if (!isWall(Math.floor(nx + pac.dirX * 0.42), Math.floor(ny + pac.dirY * 0.42))) {
        pac.x = nx;
        pac.y = ny;
      } else {
        pac.x = cx;
        pac.y = cy;
      }
      if (pac.x < 0) pac.x = COLS - 0.1;
      if (pac.x >= COLS) pac.x = 0.1;

      // Teleporter Pads
      if (pac.tpCd <= 0 && teleporters.length >= 2) {
        const tpIdx = teleporters.findIndex((t) => Math.hypot(pac.x - t.x, pac.y - t.y) < 0.5);
        if (tpIdx !== -1) {
          const dest = teleporters[(tpIdx + 1) % teleporters.length];
          pac.x = dest.x;
          pac.y = dest.y;
          pac.tpCd = 2.5;
          sfx.dash();
          spawnParticles(pac.x, pac.y, "#d2a8ff", 12);
          showBanner("🌀 TELEPORTED!", 1.2);
        }
      }

      // Eat Dots (with Dot Magnet + Combo Multiplier!)
      const eatRadius = pac.magnetTimer > 0 ? 2 : 0;
      for (let dr = -eatRadius; dr <= eatRadius; dr++) {
        for (let dc = -eatRadius; dc <= eatRadius; dc++) {
          const tc = Math.floor(pac.x) + dc;
          const tr = Math.floor(pac.y) + dr;
          if (tr < 0 || tr >= ROWS || tc < 0 || tc >= COLS) continue;
          if (dr === 0 && dc === 0 || Math.hypot(pac.x - (tc + 0.5), pac.y - (tr + 0.5)) <= 2.3) {
              if (grid[tr][tc] === ".") {
              grid[tr][tc] = " ";
              const pts = Math.round(10 * dotCombo * (pac.feverTimer > 0 ? 2 : 1));
              score += pts;
              dotsLeft--;
              dotComboTimer = 1.1;
              dotCombo = Math.min(4, dotCombo + 0.05);
              if (dotCombo >= 3.0 && pac.feverTimer <= 0) {
                pac.feverTimer = 8.0;
                pac.lasers += 3;
                sfx.victory();
                showBanner("🌈 FEVER MODE! 2x SCORE + 3 LASERS!", 2.2);
              }
              if (dr === 0 && dc === 0) sfx.pickup();
            } else if (grid[tr][tc] === "O" && dr === 0 && dc === 0) {
              grid[tr][tc] = " ";
              score += 60;
              dotsLeft--;
              frightenedTimer = Math.max(3.8, 5.8 - stageIdx * 0.5);
              ghostCombo = 0;
              sfx.chestOpen();
              showBanner("🔵 POWER PELLET! HUNT THE GHOSTS!", 2.0);
            }
          }
        }
      }

      // Eat Special Power-Ups
      for (let i = specials.length - 1; i >= 0; i--) {
        const sp = specials[i];
        if (Math.hypot(pac.x - sp.x, pac.y - sp.y) < 0.7) {
          if (sp.id === "speed") pac.speedTimer = 6.5;
          else if (sp.id === "laser") pac.lasers += 5;
          else if (sp.id === "freeze") freezeTimer = 4.5;
          else if (sp.id === "shield") pac.shield = true;
          else if (sp.id === "bomb") pac.bombs += 1;
          else if (sp.id === "magnet") pac.magnetTimer = 6.5;
          score += 100;
          showBanner(`${sp.icon} ${sp.name}!`, 2.0);
          sfx.chestOpen();
          specials.splice(i, 1);
        }
      }

      // Mystery Boxes
      for (let i = mysteryBoxes.length - 1; i >= 0; i--) {
        const mb = mysteryBoxes[i];
        if (Math.hypot(pac.x - mb.x, pac.y - mb.y) < 0.75) {
          mysteryBoxes.splice(i, 1);
          const roll = Math.random();
          sfx.victory();
          if (roll < 0.25) {
            pac.giantTimer = 7.0;
            showBanner("🦖 GIANT PAC-MAN! CRUSH GHOSTS!", 2.2);
            addPopup(pac.x, pac.y, "GIANT MODE!", "#f2cc60");
          } else if (roll < 0.5) {
            pac.feverTimer = 8.0;
            showBanner("🌈 MYSTERY FEVER! 2x POINTS!", 2.2);
            addPopup(pac.x, pac.y, "FEVER 2x!", "#d2a8ff");
          } else if (roll < 0.75) {
            frightenedTimer = 6.5;
            showBanner("🔵 ALL GHOSTS SCARED!", 2.2);
            addPopup(pac.x, pac.y, "SCARE ALL!", "#58a6ff");
          } else {
            pac.bombs += 2;
            pac.lasers += 5;
            score += 300;
            showBanner("🎁 +2 BOMBS, +5 LASERS & +300!", 2.2);
            addPopup(pac.x, pac.y, "+300 MEGA!", "#56d364");
          }
        }
      }

      // Spawn King Phantom Boss Ghost at 50% dots
      if (!bossSpawned && dotsLeft <= totalDots * 0.5) {
        bossSpawned = true;
        bossGhost = { name: "👑 KING PHANTOM", x: 15.5, y: 11.5, hp: 3, maxHp: 3, dirX: 1, dirY: 0, color: "#ffd166" };
        sfx.bossRoar();
        showBanner("👑 BOSS APPEARED: KING PHANTOM! ZAP OR CRUSH IT!", 2.8);
      }
      if (bossGhost) {
        const bSpd = 4.2;
        const bx = Math.floor(bossGhost.x) + 0.5;
        const by = Math.floor(bossGhost.y) + 0.5;
        if (Math.hypot(bossGhost.x - bx, bossGhost.y - by) < 0.2) {
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !isWall(Math.floor(bx + dx), Math.floor(by + dy), true));
          if (dirs.length > 0) {
            dirs.sort((a, b) => Math.hypot(bx + a[0] - pac.x, by + a[1] - pac.y) - Math.hypot(bx + b[0] - pac.x, by + b[1] - pac.y));
            bossGhost.dirX = dirs[0][0];
            bossGhost.dirY = dirs[0][1];
          }
        }
        bossGhost.x += bossGhost.dirX * bSpd * dt;
        bossGhost.y += bossGhost.dirY * bSpd * dt;
        for (let li = lasers.length - 1; li >= 0; li--) {
          if (Math.hypot(lasers[li].x - bossGhost.x, lasers[li].y - bossGhost.y) < 0.9) {
            lasers.splice(li, 1);
            bossGhost.hp -= 1;
            sfx.hit();
            addPopup(bossGhost.x, bossGhost.y, "BOSS HIT!", "#ff7b72");
            if (bossGhost.hp <= 0) {
              score += 1500;
              sfx.victory();
              showBanner("👑 KING PHANTOM DEFEATED! +1500!", 2.5);
              addPopup(bossGhost.x, bossGhost.y, "+1500!", "#f2cc60");
              bossGhost = null;
              break;
            }
          }
        }
        if (bossGhost && Math.hypot(pac.x - bossGhost.x, pac.y - bossGhost.y) < 0.85) {
          if (pac.giantTimer > 0 || frightenedTimer > 0) {
            score += 1500;
            sfx.victory();
            showBanner("👑 CRUSHED KING PHANTOM! +1500!", 2.5);
            bossGhost = null;
          } else if (pac.shield) {
            pac.shield = false;
            bossGhost.x = 15.5;
            bossGhost.y = 11.5;
            sfx.shieldDrink();
          } else {
            lives -= 1;
            sfx.playerHurt();
            pac.x = spawnPos.x;
            pac.y = spawnPos.y;
            if (lives <= 0) { gameOver = true; showBanner("💀 GAME OVER! PRESS RESTART", 10); }
          }
        }
      }

      // Bonus Fruit
      fruitTimer -= dt;
      if (!fruit && fruitTimer <= 0) {
        const fruits = [
          { icon: "🍒", pts: 200 },
          { icon: "🍓", pts: 350 },
          { icon: "🍈", pts: 500 },
          { icon: "👑", pts: 800 },
        ];
        const f = fruits[Math.floor(Math.random() * fruits.length)];
        fruit = { x: spawnPos.x, y: spawnPos.y - 4, ...f, life: 12 };
      }
      if (fruit) {
        fruit.life -= dt;
        if (Math.hypot(pac.x - fruit.x, pac.y - fruit.y) < 0.75) {
          score += fruit.pts;
          showBanner(`${fruit.icon} +${fruit.pts} BONUS!`, 1.8);
          sfx.victory();
          fruit = null;
          fruitTimer = 14;
        } else if (fruit.life <= 0) {
          fruit = null;
          fruitTimer = 12;
        }
      }

      // Lasers
      for (let i = lasers.length - 1; i >= 0; i--) {
        const l = lasers[i];
        l.x += l.dx * 20 * dt;
        l.y += l.dy * 20 * dt;
        if (isWall(Math.floor(l.x), Math.floor(l.y))) {
          lasers.splice(i, 1);
          continue;
        }
        let hitGhost = false;
        for (const g of ghosts) {
          if (g.deadTimer <= 0 && Math.hypot(l.x - g.x, l.y - g.y) < 0.75) {
            g.deadTimer = 4.0;
            g.x = g.homeX;
            g.y = g.homeY;
            score += 250;
            sfx.kill();
            spawnParticles(l.x, l.y, g.color, 14);
            showBanner(`🔫 ZAPPED ${g.name.toUpperCase()}! +250`, 1.5);
            hitGhost = true;
            break;
          }
        }
        if (hitGhost) lasers.splice(i, 1);
      }

      // Ghost Rage when < 25% dots remain!
      const rage = dotsLeft <= totalDots * 0.25;
      if (rage && !rageShown) {
        rageShown = true;
        showBanner("🔥 GHOST RAGE! GHOSTS ARE FASTER!", 2.2);
      }

      // Ghosts AI (Harder + Ambush targeting!)
      const gSpd = (4.85 + stageIdx * 0.55) * (rage ? 1.25 : 1) * (frightenedTimer > 0 ? 0.6 : 1);
      for (const g of ghosts) {
        if (g.deadTimer > 0) {
          g.deadTimer -= dt;
          continue;
        }
        if (freezeTimer <= 0) {
          const gcx = Math.floor(g.x) + 0.5;
          const gcy = Math.floor(g.y) + 0.5;
          if (Math.hypot(g.x - gcx, g.y - gcy) < 0.18) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(
              ([dx, dy]) => !(dx === -g.dirX && dy === -g.dirY) && !isWall(Math.floor(gcx + dx), Math.floor(gcy + dy), true)
            );
            if (dirs.length > 0) {
              const targetX = g.role === "ambush" ? pac.x + pac.dirX * 3.5 : pac.x;
              const targetY = g.role === "ambush" ? pac.y + pac.dirY * 3.5 : pac.y;
              let best = dirs[Math.floor(Math.random() * dirs.length)];
              if (frightenedTimer > 0) {
                dirs.sort((a, b) => Math.hypot(gcx + b[0] - pac.x, gcy + b[1] - pac.y) - Math.hypot(gcx + a[0] - pac.x, gcy + a[1] - pac.y));
                best = dirs[0];
              } else if (Math.random() < (g.role === "wander" ? 0.55 : 0.88)) {
                dirs.sort((a, b) => Math.hypot(gcx + a[0] - targetX, gcy + a[1] - targetY) - Math.hypot(gcx + b[0] - targetX, gcy + b[1] - targetY));
                best = dirs[0];
              }
              g.dirX = best[0];
              g.dirY = best[1];
            } else {
              g.dirX *= -1;
              g.dirY *= -1;
            }
          }
          const gnx = g.x + g.dirX * gSpd * dt;
          const gny = g.y + g.dirY * gSpd * dt;
          if (!isWall(Math.floor(gnx + g.dirX * 0.4), Math.floor(gny + g.dirY * 0.4), true)) {
            g.x = gnx;
            g.y = gny;
          } else {
            g.x = gcx;
            g.y = gcy;
            g.dirX *= -1;
            g.dirY *= -1;
          }
          if (g.x < 0) g.x = COLS - 0.1;
          if (g.x >= COLS) g.x = 0.1;
        }

        // Collision with Pac-Man
        if (Math.hypot(pac.x - g.x, pac.y - g.y) < (pac.giantTimer > 0 ? 1.05 : 0.65)) {
          if (frightenedTimer > 0 || pac.giantTimer > 0) {
            ghostCombo++;
            const pts = (pac.giantTimer > 0 ? 350 : 200 * Math.pow(2, ghostCombo - 1)) * (pac.feverTimer > 0 ? 2 : 1);
            score += pts;
            g.deadTimer = 4.0;
            g.x = g.homeX;
            g.y = g.homeY;
            sfx.kill();
            spawnParticles(pac.x, pac.y, "#58a6ff", 12);
            addPopup(pac.x, pac.y, `+${pts}`, "#58a6ff");
            showBanner(`${pac.giantTimer > 0 ? "CRUSHED" : "ATE"} ${g.name.toUpperCase()}! +${pts}`, 1.6);
          } else if (pac.shield) {
            pac.shield = false;
            g.deadTimer = 3.0;
            g.x = g.homeX;
            g.y = g.homeY;
            sfx.shieldDrink();
            showBanner("🛡️ SHIELD BLOCKED GHOST!", 1.8);
          } else {
            lives -= 1;
            dotCombo = 1;
            sfx.playerHurt();
            if (lives <= 0) {
              gameOver = true;
              showBanner("💀 GAME OVER! PRESS RESTART", 10);
            } else {
              pac.x = spawnPos.x;
              pac.y = spawnPos.y;
              pac.dirX = 0;
              pac.dirY = 0;
              showBanner(`OUCH! ${lives} LIVES LEFT`, 2.0);
            }
          }
        }
      }

      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }
      for (let i = popups.length - 1; i >= 0; i--) {
        popups[i].y -= 1.6 * dt;
        popups[i].life -= dt;
        if (popups[i].life <= 0) popups.splice(i, 1);
      }

      if (dotsLeft <= 0) {
        score += 800;
        sfx.victory();
        loadStage(stageIdx + 1);
      }

      if (score > highScore) {
        highScore = score;
        try { localStorage.setItem(PAC_SAVE_KEY, String(highScore)); } catch {}
      }

      pacSync.sendState({ x: pac.x, y: pac.y, stageIdx, score });
    }

    scoreEl.textContent = String(Math.floor(score));
    bestEl.textContent = String(Math.floor(highScore));
    comboEl.textContent = dotCombo > 1.2 ? `🔥 x${dotCombo.toFixed(1)}` : "";
    livesEl.textContent = "❤️".repeat(Math.max(0, lives));
    const pTags = [];
    if (pac.shield) pTags.push("🛡️");
    if (pac.bombs > 0) pTags.push(`💣×${pac.bombs}`);
    if (pac.lasers > 0) pTags.push(`🔫×${pac.lasers}`);
    if (pac.speedTimer > 0) pTags.push(`⚡${pac.speedTimer.toFixed(1)}s`);
    if (pac.magnetTimer > 0) pTags.push(`🧲${pac.magnetTimer.toFixed(1)}s`);
    if (freezeTimer > 0) pTags.push(`❄️${freezeTimer.toFixed(1)}s`);
    powersEl.textContent = pTags.join(" ");

    // Render Huge Maze
    ctx.fillStyle = "#070a12";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const maze = MAZES[stageIdx];
    const scale = Math.min((canvas.width - 32) / (COLS * TILE), (canvas.height - 110) / (ROWS * TILE), 1.35);
    const ox = (canvas.width - COLS * TILE * scale) / 2;
    const oy = (canvas.height - ROWS * TILE * scale) / 2 + 12;

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        const x = c * TILE;
        const y = r * TILE;
        if (ch === "#") {
          ctx.fillStyle = maze.wallColor;
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = maze.glowColor;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
        } else if (ch === "-") {
          ctx.fillStyle = "#ff85c0";
          ctx.fillRect(x, y + TILE / 2 - 2, TILE, 4);
        } else if (ch === ".") {
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 2.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === "O") {
          ctx.fillStyle = "#58a6ff";
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 6 + Math.sin(now * 0.01) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Teleporters, Special Power-Ups & Fruit
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const tp of teleporters) {
      ctx.strokeStyle = "#d2a8ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(tp.x * TILE, tp.y * TILE, 9 + Math.sin(now * 0.008) * 2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = "13px sans-serif";
      ctx.fillText("🌀", tp.x * TILE, tp.y * TILE + 1);
    }
    for (const sp of specials) {
      ctx.fillStyle = "rgba(13,17,23,0.85)";
      ctx.beginPath();
      ctx.arc(sp.x * TILE, sp.y * TILE, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "13px sans-serif";
      ctx.fillText(sp.icon, sp.x * TILE, sp.y * TILE + 1);
    }
    for (const mb of mysteryBoxes) {
      ctx.fillStyle = "#f2cc60";
      ctx.fillRect(mb.x * TILE - 10, mb.y * TILE - 10, 20, 20);
      ctx.fillStyle = "#0b0e14";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText("?", mb.x * TILE, mb.y * TILE + 1);
    }
    if (fruit) {
      ctx.font = "18px sans-serif";
      ctx.fillText(fruit.icon, fruit.x * TILE, fruit.y * TILE + 1);
    }

    // Lasers & Particles
    ctx.fillStyle = "#f2cc60";
    for (const l of lasers) {
      ctx.beginPath();
      ctx.arc(l.x * TILE, l.y * TILE, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const pt of particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life * 2);
      ctx.fillRect(pt.x * TILE - 3, pt.y * TILE - 3, 6, 6);
    }
    ctx.globalAlpha = 1;

    // Remote Party Players
    for (const rp of pacSync.getRemotePlayers()) {
      if (typeof rp.x !== "number" || typeof rp.y !== "number") continue;
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = "#39c5cf";
      ctx.beginPath();
      ctx.arc(rp.x * TILE, rp.y * TILE, TILE * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#79c0ff";
      ctx.font = "bold 10px sans-serif";
      ctx.fillText(rp.name || "Friend", rp.x * TILE, rp.y * TILE - 16);
    }

    // Pac-Man
    const ang = pac.dirX === -1 ? Math.PI : pac.dirY === -1 ? -Math.PI / 2 : pac.dirY === 1 ? Math.PI / 2 : 0;
    const chomp = 0.1 + Math.abs(Math.sin(pac.mouth)) * 0.45;
    const pacR = TILE * (pac.giantTimer > 0 ? 0.68 : 0.42);
    ctx.fillStyle = pac.feverTimer > 0 ? `hsl(${(now * 0.3) % 360}, 90%, 60%)` : pac.speedTimer > 0 ? "#39c5cf" : "#f2cc60";
    ctx.beginPath();
    ctx.moveTo(pac.x * TILE, pac.y * TILE);
    ctx.arc(pac.x * TILE, pac.y * TILE, pacR, ang + chomp, ang + Math.PI * 2 - chomp);
    ctx.closePath();
    ctx.fill();
    if (pac.shield) {
      ctx.strokeStyle = "#56d364";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pac.x * TILE, pac.y * TILE, pacR + 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // King Phantom Boss Ghost
    if (bossGhost) {
      const bx = bossGhost.x * TILE;
      const by = bossGhost.y * TILE;
      ctx.fillStyle = frightenedTimer > 0 ? "#1f6feb" : "#ffd166";
      ctx.beginPath();
      ctx.arc(bx, by, TILE * 0.56, Math.PI, 0);
      ctx.lineTo(bx + TILE * 0.56, by + TILE * 0.5);
      ctx.lineTo(bx - TILE * 0.56, by + TILE * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.font = "14px sans-serif";
      ctx.fillText("👑", bx, by - 20);
      ctx.fillStyle = "#ff4d4d";
      ctx.fillRect(bx - 16, by - 32, 32 * (bossGhost.hp / bossGhost.maxHp), 4);
    }

    // Popups
    for (const p of popups) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.font = "bold 12px sans-serif";
      ctx.fillText(p.text, p.x * TILE, p.y * TILE);
    }
    ctx.globalAlpha = 1;

    // Ghosts
    for (const g of ghosts) {
      if (g.deadTimer > 0) continue;
      const gx = g.x * TILE;
      const gy = g.y * TILE;
      ctx.fillStyle = freezeTimer > 0 ? "#a5f3fc" : frightenedTimer > 0 ? "#1f6feb" : g.color;
      ctx.beginPath();
      ctx.arc(gx, gy - 2, TILE * 0.38, Math.PI, 0);
      ctx.lineTo(gx + TILE * 0.38, gy + TILE * 0.36);
      ctx.lineTo(gx - TILE * 0.38, gy + TILE * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(gx - 6, gy - 6, 4, 5);
      ctx.fillRect(gx + 2, gy - 6, 4, 5);
    }

    ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return cleanup;
}
