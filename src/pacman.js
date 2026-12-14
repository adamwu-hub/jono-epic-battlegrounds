import { sfx } from "./audio.js";
import { createPartyPlayerSync } from "./lobby.js";

const PAC_SAVE_KEY = "eb_pacman_save_v1";

// 21 x 19 Mazes: # = wall, . = dot, O = power pellet, - = ghost gate, P = spawn, G = ghost house
// Special power-ups spawn dynamically on open dot tiles!
const MAZES = [
  {
    name: "Neon Classic",
    wallColor: "#1f6feb",
    glowColor: "#58a6ff",
    ghostCount: 4,
    grid: [
      "#####################",
      "#.........#.........#",
      "#O##.###..#..###.##O#",
      "#...................#",
      "#.##.#.#######.#.##.#",
      "#....#....#....#....#",
      "####.###..#..###.####",
      "   #.#.........#.#   ",
      "####.#.##---##.#.####",
      ".......# GGG #.......",
      "####.#.#######.#.####",
      "   #.#.........#.#   ",
      "####.#.#######.#.####",
      "#.........#.........#",
      "#.##.###..#..###.##.#",
      "#O.#......P......#.O#",
      "##.#.#.#######.#.#.##",
      "#....#....#....#....#",
      "#####################",
    ],
  },
  {
    name: "Cyber Warp Grid",
    wallColor: "#a371f7",
    glowColor: "#d2a8ff",
    ghostCount: 4,
    grid: [
      "#####################",
      "#O........#........O#",
      "#.##.####.#.####.##.#",
      ".....................",
      "#.##.#.#######.#.##.#",
      "#....#.........#....#",
      "####.#.##---##.#.####",
      "#......# GGG #......#",
      "####.#.#######.#.####",
      ".......#     #.......",
      "####.#.#######.#.####",
      "#....#.........#....#",
      "#.##.#.#######.#.##.#",
      "#.........#.........#",
      "#.##.###..#..###.##.#",
      "#O........P........O#",
      "#.##.#.#######.#.##.#",
      "#....#....#....#....#",
      "#####################",
    ],
  },
  {
    name: "Phantom Fortress",
    wallColor: "#da3633",
    glowColor: "#ff7b72",
    ghostCount: 5,
    grid: [
      "#####################",
      "#O..#...........#..O#",
      "#.#.#.#########.#.#.#",
      "#...................#",
      "###.#.##.###.##.#.###",
      "#.....#...#...#.....#",
      "#.###.#.##---##.#.###",
      "........# GGG #......",
      "#.###.#.#######.#.###",
      "#...#.#.........#.#.#",
      "#.#.#.###.###.###.#.#",
      "#...................#",
      "###.###.#.#.#.###.###",
      "#.......#...#.......#",
      "#.##.####.#.####.##.#",
      "#O........P........O#",
      "#.##.#.#######.#.##.#",
      "#....#.........#....#",
      "#####################",
    ],
  },
];

const GHOST_DEFS = [
  { name: "Blinky", color: "#ff4d4d" },
  { name: "Pinky", color: "#ff85c0" },
  { name: "Inky", color: "#39c5cf" },
  { name: "Clyde", color: "#ffa657" },
  { name: "Shadow", color: "#bc8cff" },
];

const SPECIAL_TYPES = [
  { id: "speed", icon: "⚡", color: "#39c5cf", name: "SPEED BOOST" },
  { id: "laser", icon: "🔫", color: "#ffa657", name: "PAC-LASER (3x)" },
  { id: "freeze", icon: "❄️", color: "#79c0ff", name: "GHOST FREEZE" },
  { id: "shield", icon: "🛡️", color: "#56d364", name: "ENERGY SHIELD" },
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
  let highScore = Number(localStorage.getItem(PAC_SAVE_KEY) || 0);

  root.innerHTML = `
    <canvas id="pm-canvas" style="display:block;width:100%;height:100%;"></canvas>
    <div style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;gap:12px;align-items:center;background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 14px;color:#e6edf3;font-size:13px;">
        <strong style="color:#f2cc60;">🟡 PAC-MAN+</strong>
        <span id="pm-stage" style="color:#79c0ff;font-weight:700;">STAGE 1</span>
        <span>SCORE: <strong id="pm-score" style="color:#56d364;">0</strong></span>
        <span>BEST: <strong id="pm-best" style="color:#f2cc60;">${highScore}</strong></span>
        <span id="pm-lives" style="color:#ff7b72;">❤️❤️❤️</span>
        <span id="pm-powers" style="color:#39c5cf;font-weight:700;"></span>
      </div>
      <div style="pointer-events:auto;display:flex;gap:8px;">
        <button id="pm-restart" class="tab-btn" style="padding:6px 12px;">RESTART</button>
        <button id="pm-exit" class="secondary-btn" style="margin:0;padding:6px 12px;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>
    <div id="pm-banner" class="hidden" style="position:absolute;top:64px;left:50%;transform:translateX(-50%);background:rgba(13,17,23,0.92);border:2px solid #f2cc60;border-radius:999px;padding:7px 18px;color:#f2cc60;font-weight:800;font-size:14px;pointer-events:none;"></div>
    <div style="position:absolute;bottom:10px;left:50%;transform:translateX(-50%);background:rgba(13,17,23,0.82);border:1px solid #30363d;border-radius:8px;padding:5px 12px;color:#8b949e;font-size:11px;pointer-events:none;">
      WASD / Arrows: Move • Space / F: Fire Pac-Laser • Shift: Dash
    </div>
  `;

  const canvas = document.getElementById("pm-canvas");
  const ctx = canvas.getContext("2d");
  const stageEl = document.getElementById("pm-stage");
  const scoreEl = document.getElementById("pm-score");
  const bestEl = document.getElementById("pm-best");
  const livesEl = document.getElementById("pm-lives");
  const powersEl = document.getElementById("pm-powers");
  const bannerEl = document.getElementById("pm-banner");

  const COLS = 21;
  const ROWS = 19;
  const TILE = 30;

  let running = true;
  let stageIdx = 0;
  let score = 0;
  let lives = 3;
  let gameOver = false;
  let bannerTimer = 0;

  let grid = [];
  let dotsLeft = 0;
  let pac = { x: 10.5, y: 15.5, dirX: 0, dirY: 0, wantX: 0, wantY: 0, mouth: 0, speedTimer: 0, shield: false, lasers: 0, dashTimer: 0, dashCd: 0 };
  let ghosts = [];
  let specials = [];
  let lasers = [];
  let fruit = null;
  let fruitTimer = 10;
  let frightenedTimer = 0;
  let freezeTimer = 0;
  let ghostCombo = 0;

  function showBanner(txt, sec = 2.2) {
    bannerEl.textContent = txt;
    bannerEl.classList.remove("hidden");
    bannerTimer = sec;
  }

  function loadStage(idx) {
    stageIdx = idx % MAZES.length;
    const maze = MAZES[stageIdx];
    grid = maze.grid.map((row) => row.split(""));
    dotsLeft = 0;
    let px = 10.5;
    let py = 15.5;
    const ghostSpawns = [];
    const openSpots = [];

    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = grid[r][c];
        if (ch === "." || ch === "O") dotsLeft++;
        if (ch === "P") { px = c + 0.5; py = r + 0.5; grid[r][c] = " "; }
        if (ch === "G") { ghostSpawns.push({ x: c + 0.5, y: r + 0.5 }); grid[r][c] = " "; }
        if (ch === ".") openSpots.push({ c, r });
      }
    }

    pac.x = px;
    pac.y = py;
    pac.dirX = 0;
    pac.dirY = 0;
    pac.wantX = 0;
    pac.wantY = 0;
    frightenedTimer = 0;
    freezeTimer = 0;
    lasers = [];
    fruit = null;
    fruitTimer = 9;

    ghosts = [];
    for (let i = 0; i < maze.ghostCount; i++) {
      const def = GHOST_DEFS[i % GHOST_DEFS.length];
      const sp = ghostSpawns[i % Math.max(1, ghostSpawns.length)] || { x: 10.5, y: 9.5 };
      ghosts.push({
        name: def.name,
        color: def.color,
        x: sp.x,
        y: sp.y,
        homeX: sp.x,
        homeY: sp.y,
        dirX: i % 2 === 0 ? 1 : -1,
        dirY: 0,
        deadTimer: 0,
      });
    }

    // Spawn 4 Special Power-Ups on random dot tiles
    specials = [];
    const shuffled = openSpots.sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(4, shuffled.length); i++) {
      const sp = SPECIAL_TYPES[i % SPECIAL_TYPES.length];
      specials.push({ x: shuffled[i].c + 0.5, y: shuffled[i].r + 0.5, ...sp });
    }

    stageEl.textContent = `STAGE ${idx + 1}: ${maze.name.toUpperCase()}`;
    showBanner(`STAGE ${idx + 1}: ${maze.name.toUpperCase()}!`, 2.5);
  }

  function resetAll() {
    score = 0;
    lives = 3;
    gameOver = false;
    pac.speedTimer = 0;
    pac.shield = false;
    pac.lasers = 0;
    pac.dashTimer = 0;
    pac.dashCd = 0;
    loadStage(0);
  }

  function isWall(c, r, allowGate = false) {
    if (c < 0 || c >= COLS) return false; // Warp tunnel!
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

  const onKeyDown = (e) => {
    const tag = e.target?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const k = e.key.toLowerCase();
    if (k === "w" || e.key === "ArrowUp") { pac.wantX = 0; pac.wantY = -1; }
    else if (k === "s" || e.key === "ArrowDown") { pac.wantX = 0; pac.wantY = 1; }
    else if (k === "a" || e.key === "ArrowLeft") { pac.wantX = -1; pac.wantY = 0; }
    else if (k === "d" || e.key === "ArrowRight") { pac.wantX = 1; pac.wantY = 0; }
    else if (k === " " || k === "f") { e.preventDefault(); fireLaser(); }
    else if (k === "shift" && pac.dashCd <= 0 && !gameOver) {
      pac.dashTimer = 0.45;
      pac.dashCd = 4.0;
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

  function cleanup() {
    running = false;
    pacSync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("resize", onResize);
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
      if (pac.dashTimer > 0) pac.dashTimer -= dt;
      if (pac.dashCd > 0) pac.dashCd -= dt;
      pac.mouth += dt * 10;

      // Pac-Man Grid-Snapped Turning & Movement
      const pSpd = 6.2 * (pac.speedTimer > 0 ? 1.45 : 1) * (pac.dashTimer > 0 ? 1.8 : 1);
      const cx = Math.floor(pac.x) + 0.5;
      const cy = Math.floor(pac.y) + 0.5;
      if (pac.wantX !== 0 || pac.wantY !== 0) {
        if (Math.abs(pac.x - cx) < 0.25 && Math.abs(pac.y - cy) < 0.25) {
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
      const lookC = Math.floor(nx + pac.dirX * 0.42);
      const lookR = Math.floor(ny + pac.dirY * 0.42);
      if (!isWall(lookC, lookR)) {
        pac.x = nx;
        pac.y = ny;
      } else {
        pac.x = cx;
        pac.y = cy;
      }
      if (pac.x < 0) pac.x = COLS - 0.1;
      if (pac.x >= COLS) pac.x = 0.1;

      // Eat Dots & Power Pellets
      const tc = Math.floor(pac.x);
      const tr = Math.floor(pac.y);
      if (tr >= 0 && tr < ROWS && tc >= 0 && tc < COLS) {
        if (grid[tr][tc] === ".") {
          grid[tr][tc] = " ";
          score += 10;
          dotsLeft--;
          sfx.pickup();
        } else if (grid[tr][tc] === "O") {
          grid[tr][tc] = " ";
          score += 50;
          dotsLeft--;
          frightenedTimer = 7.5;
          ghostCombo = 0;
          sfx.chestOpen();
          showBanner("🔵 POWER PELLET! EAT THE GHOSTS!", 2.0);
        }
      }

      // Eat Special Power-Ups
      for (let i = specials.length - 1; i >= 0; i--) {
        const sp = specials[i];
        if (Math.hypot(pac.x - sp.x, pac.y - sp.y) < 0.65) {
          if (sp.id === "speed") pac.speedTimer = 6.5;
          else if (sp.id === "laser") pac.lasers += 3;
          else if (sp.id === "freeze") freezeTimer = 4.5;
          else if (sp.id === "shield") pac.shield = true;
          score += 75;
          showBanner(`${sp.icon} ${sp.name}!`, 2.0);
          sfx.chestOpen();
          specials.splice(i, 1);
        }
      }

      // Bonus Fruit
      fruitTimer -= dt;
      if (!fruit && fruitTimer <= 0) {
        const fruits = [
          { icon: "🍒", pts: 150 },
          { icon: "🍓", pts: 250 },
          { icon: "🍈", pts: 350 },
          { icon: "👑", pts: 500 },
        ];
        const f = fruits[Math.floor(Math.random() * fruits.length)];
        fruit = { x: 10.5, y: 11.5, ...f, life: 12 };
      }
      if (fruit) {
        fruit.life -= dt;
        if (Math.hypot(pac.x - fruit.x, pac.y - fruit.y) < 0.7) {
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
        l.x += l.dx * 18 * dt;
        l.y += l.dy * 18 * dt;
        if (isWall(Math.floor(l.x), Math.floor(l.y))) {
          lasers.splice(i, 1);
          continue;
        }
        let hitGhost = false;
        for (const g of ghosts) {
          if (g.deadTimer <= 0 && Math.hypot(l.x - g.x, l.y - g.y) < 0.7) {
            g.deadTimer = 4.0;
            g.x = g.homeX;
            g.y = g.homeY;
            score += 250;
            sfx.kill();
            showBanner(`🔫 ZAPPED ${g.name.toUpperCase()}! +250`, 1.5);
            hitGhost = true;
            break;
          }
        }
        if (hitGhost) lasers.splice(i, 1);
      }

      // Ghosts AI
      const gSpd = (4.2 + stageIdx * 0.45) * (frightenedTimer > 0 ? 0.65 : 1);
      for (const g of ghosts) {
        if (g.deadTimer > 0) {
          g.deadTimer -= dt;
          continue;
        }
        if (freezeTimer <= 0) {
          const gcx = Math.floor(g.x) + 0.5;
          const gcy = Math.floor(g.y) + 0.5;
          const atCenter = Math.hypot(g.x - gcx, g.y - gcy) < 0.16;
          if (atCenter) {
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(
              ([dx, dy]) => !(dx === -g.dirX && dy === -g.dirY) && !isWall(Math.floor(gcx + dx), Math.floor(gcy + dy), true)
            );
            if (dirs.length > 0) {
              // Smart targeting: Blinky chases directly, frightened runs away, others mix chase/random
              let best = dirs[Math.floor(Math.random() * dirs.length)];
              if (frightenedTimer > 0) {
                dirs.sort((a, b) => Math.hypot(gcx + b[0] - pac.x, gcy + b[1] - pac.y) - Math.hypot(gcx + a[0] - pac.x, gcy + a[1] - pac.y));
                best = dirs[0];
              } else if (Math.random() < 0.72) {
                dirs.sort((a, b) => Math.hypot(gcx + a[0] - pac.x, gcy + a[1] - pac.y) - Math.hypot(gcx + b[0] - pac.x, gcy + b[1] - pac.y));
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
        if (Math.hypot(pac.x - g.x, pac.y - g.y) < 0.65) {
          if (frightenedTimer > 0) {
            ghostCombo++;
            const pts = 200 * Math.pow(2, ghostCombo - 1);
            score += pts;
            g.deadTimer = 4.0;
            g.x = g.homeX;
            g.y = g.homeY;
            sfx.kill();
            showBanner(`ATE ${g.name.toUpperCase()}! +${pts}`, 1.6);
          } else if (pac.shield) {
            pac.shield = false;
            g.deadTimer = 3.0;
            g.x = g.homeX;
            g.y = g.homeY;
            sfx.shieldDrink();
            showBanner("🛡️ SHIELD BLOCKED GHOST!", 1.8);
          } else {
            lives -= 1;
            sfx.playerHurt();
            if (lives <= 0) {
              gameOver = true;
              showBanner("💀 GAME OVER! PRESS RESTART", 10);
            } else {
              pac.x = 10.5;
              pac.y = 15.5;
              pac.dirX = 0;
              pac.dirY = 0;
              showBanner(`OUCH! ${lives} LIVES LEFT`, 2.0);
            }
          }
        }
      }

      if (dotsLeft <= 0) {
        score += 500;
        sfx.victory();
        loadStage(stageIdx + 1);
      }

      if (score > highScore) {
        highScore = score;
        try { localStorage.setItem(PAC_SAVE_KEY, String(highScore)); } catch {}
      }

      pacSync.sendState({ x: pac.x, y: pac.y, stageIdx, score });
    }

    scoreEl.textContent = String(score);
    bestEl.textContent = String(highScore);
    livesEl.textContent = "❤️".repeat(Math.max(0, lives));
    const pTags = [];
    if (pac.shield) pTags.push("🛡️");
    if (pac.lasers > 0) pTags.push(`🔫×${pac.lasers}`);
    if (pac.speedTimer > 0) pTags.push(`⚡${pac.speedTimer.toFixed(1)}s`);
    if (freezeTimer > 0) pTags.push(`❄️${freezeTimer.toFixed(1)}s`);
    powersEl.textContent = pTags.join(" ");

    // Render Maze
    ctx.fillStyle = "#070a12";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const maze = MAZES[stageIdx];
    const scale = Math.min((canvas.width - 40) / (COLS * TILE), (canvas.height - 120) / (ROWS * TILE), 1.45);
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
          ctx.lineWidth = 1.5;
          ctx.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
        } else if (ch === "-") {
          ctx.fillStyle = "#ff85c0";
          ctx.fillRect(x, y + TILE / 2 - 2, TILE, 4);
        } else if (ch === ".") {
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 3, 0, Math.PI * 2);
          ctx.fill();
        } else if (ch === "O") {
          ctx.fillStyle = "#58a6ff";
          ctx.beginPath();
          ctx.arc(x + TILE / 2, y + TILE / 2, 6 + Math.sin(now * 0.01) * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // Special Power-Ups & Fruit
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const sp of specials) {
      ctx.fillStyle = "rgba(13,17,23,0.85)";
      ctx.beginPath();
      ctx.arc(sp.x * TILE, sp.y * TILE, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.font = "14px sans-serif";
      ctx.fillText(sp.icon, sp.x * TILE, sp.y * TILE + 1);
    }
    if (fruit) {
      ctx.font = "18px sans-serif";
      ctx.fillText(fruit.icon, fruit.x * TILE, fruit.y * TILE + 1);
    }

    // Lasers
    ctx.fillStyle = "#f2cc60";
    for (const l of lasers) {
      ctx.beginPath();
      ctx.arc(l.x * TILE, l.y * TILE, 5, 0, Math.PI * 2);
      ctx.fill();
    }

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
    ctx.fillStyle = pac.speedTimer > 0 ? "#39c5cf" : "#f2cc60";
    ctx.beginPath();
    ctx.moveTo(pac.x * TILE, pac.y * TILE);
    ctx.arc(pac.x * TILE, pac.y * TILE, TILE * 0.42, ang + chomp, ang + Math.PI * 2 - chomp);
    ctx.closePath();
    ctx.fill();
    if (pac.shield) {
      ctx.strokeStyle = "#56d364";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pac.x * TILE, pac.y * TILE, TILE * 0.52, 0, Math.PI * 2);
      ctx.stroke();
    }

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
