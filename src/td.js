import { sfx } from "./audio.js";
import { createPartyPlayerSync, isWkyAdmin, isAdminAccount } from "./lobby.js";

const TD_SAVE_KEY = "eb_td_save_v1";

const TOWERS = {
  archer: { id: "archer", name: "Archer", icon: "🏹", cost: 75, range: 135, dmg: 18, rate: 0.48, color: "#56d364", splash: 0, slow: 0, chain: 0, desc: "Fast single-target arrows" },
  cannon: { id: "cannon", name: "Cannon", icon: "💣", cost: 130, range: 120, dmg: 42, rate: 1.25, color: "#ffa657", splash: 55, slow: 0, chain: 0, desc: "Explosive splash damage" },
  frost: { id: "frost", name: "Frost", icon: "❄️", cost: 110, range: 115, dmg: 10, rate: 0.85, color: "#79c0ff", splash: 50, slow: 0.5, chain: 0, desc: "Slows enemies by 50%" },
  tesla: { id: "tesla", name: "Tesla", icon: "⚡", cost: 160, range: 130, dmg: 26, rate: 0.78, color: "#d2a8ff", splash: 0, slow: 0, chain: 3, desc: "Chain lightning (3 targets)" },
  sniper: { id: "sniper", name: "Sniper", icon: "🎯", cost: 200, range: 260, dmg: 95, rate: 1.65, color: "#f2cc60", splash: 0, slow: 0, chain: 0, desc: "Extreme range & armor pierce" },
  inferno: { id: "inferno", name: "Inferno", icon: "🔥", cost: 240, range: 125, dmg: 12, rate: 0.14, color: "#ff7b72", splash: 0, slow: 0, chain: 0, desc: "Rapid melting laser beam" },
};

const MAPS = [
  {
    id: "meadow",
    name: "Meadow Winding Path",
    bg: "#132a1b",
    road: "#5c4d3c",
    accent: "#3fb950",
    paths: [
      [
        { x: 0, y: 140 }, { x: 260, y: 140 }, { x: 260, y: 420 }, { x: 520, y: 420 },
        { x: 520, y: 140 }, { x: 780, y: 140 }, { x: 780, y: 380 }, { x: 980, y: 380 },
      ],
    ],
  },
  {
    id: "split",
    name: "Twin Split Lanes",
    bg: "#121f2e",
    road: "#3b4252",
    accent: "#58a6ff",
    paths: [
      [{ x: 0, y: 120 }, { x: 360, y: 120 }, { x: 540, y: 280 }, { x: 980, y: 280 }],
      [{ x: 0, y: 440 }, { x: 360, y: 440 }, { x: 540, y: 280 }, { x: 980, y: 280 }],
    ],
  },
  {
    id: "volcano",
    name: "Volcano Spiral",
    bg: "#261010",
    road: "#4a2c2a",
    accent: "#ff7b72",
    paths: [
      [
        { x: 0, y: 90 }, { x: 860, y: 90 }, { x: 860, y: 490 }, { x: 120, y: 490 },
        { x: 120, y: 210 }, { x: 720, y: 210 }, { x: 720, y: 370 }, { x: 420, y: 370 },
      ],
    ],
  },
];

export function startTowerDefense({ onBackToMenu }) {
  const root = document.getElementById("td-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud2d = document.getElementById("hud");
  if (!root) return () => {};

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud2d) hud2d.classList.add("hidden");
  root.classList.remove("hidden");

  const tdSync = createPartyPlayerSync("td");
  let bestWave = Math.max(Number(localStorage.getItem(TD_SAVE_KEY) || 0), isWkyAdmin() ? 42 : 0);

  root.innerHTML = `
    <canvas id="td-canvas" style="display:block;width:100%;height:100%;cursor:crosshair;"></canvas>
    <div style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;gap:8px;flex-wrap:wrap;">
      <div style="display:flex;gap:12px;align-items:center;background:rgba(13,17,23,0.92);border:1px solid #30363d;border-radius:10px;padding:8px 14px;color:#e6edf3;font-size:13px;pointer-events:auto;flex-wrap:wrap;">
        <strong style="color:#79c0ff;">🏰 TOWER DEFENSE+</strong>
        <span>💰 <strong id="td-gold" style="color:#f2cc60;">280</strong></span>
        <span>❤️ <strong id="td-lives" style="color:#ff7b72;">20</strong></span>
        <span>🌊 Wave <strong id="td-wave" style="color:#56d364;">0</strong> (Best: <span id="td-best">${bestWave}</span>)</span>
        <span id="td-party" style="font-size:11px;color:#39c5cf;"></span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;background:rgba(13,17,23,0.92);border:1px solid #30363d;border-radius:10px;padding:6px 10px;pointer-events:auto;">
        <select id="td-map-sel" style="background:#161b22;color:#e6edf3;border:1px solid #30363d;border-radius:6px;padding:4px 8px;font-size:12px;"></select>
        <button id="td-wave-btn" class="primary-btn" style="margin:0;padding:5px 12px;font-size:12px;">▶ SEND WAVE</button>
        <button id="td-auto-btn" class="tab-btn" style="padding:5px 9px;font-size:12px;">AUTO: OFF</button>
        <button id="td-spd-btn" class="tab-btn" style="padding:5px 9px;font-size:12px;">1x</button>
        <button id="td-exit-btn" class="secondary-btn" style="margin:0;padding:5px 10px;background:#da3633;color:#fff;font-size:12px;">EXIT</button>
      </div>
    </div>

    <div id="td-inspector" class="hidden" style="position:absolute;top:68px;right:12px;width:240px;background:rgba(13,17,23,0.94);border:1px solid #30363d;border-radius:10px;padding:12px;color:#e6edf3;font-size:12px;"></div>
    <div id="td-buildbar" style="position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:8px;background:rgba(13,17,23,0.92);border:1px solid #30363d;border-radius:12px;padding:8px 10px;max-width:95vw;overflow-x:auto;"></div>
  `;

  const canvas = document.getElementById("td-canvas");
  const ctx = canvas.getContext("2d");
  const goldEl = document.getElementById("td-gold");
  const livesEl = document.getElementById("td-lives");
  const waveEl = document.getElementById("td-wave");
  const bestEl = document.getElementById("td-best");
  const partyEl = document.getElementById("td-party");
  const mapSel = document.getElementById("td-map-sel");
  const waveBtn = document.getElementById("td-wave-btn");
  const autoBtn = document.getElementById("td-auto-btn");
  const spdBtn = document.getElementById("td-spd-btn");
  const inspectorEl = document.getElementById("td-inspector");
  const buildBarEl = document.getElementById("td-buildbar");

  MAPS.forEach((m, i) => {
    const opt = document.createElement("option");
    opt.value = String(i);
    opt.textContent = m.name;
    mapSel.appendChild(opt);
  });

  const WORLD_W = 980;
  const WORLD_H = 580;

  let running = true;
  let mapIdx = 0;
  let gold = 280;
  let lives = 20;
  const onTdAdminCmd = (ev) => {
    if (!running || !isAdminAccount()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/maxgold" || cmd === "/god") {
      gold = 99999;
      lives = 999;
      updateHud();
    }
  };
  window.addEventListener("eb-admin-cmd", onTdAdminCmd);
  let wave = 0;
  let speed = 1;
  let autoWave = false;
  let selectedTool = "archer";
  let selectedTower = null;
  let hoverPos = null;

  let towers = [];
  let enemies = [];
  let projectiles = [];
  let arcs = [];
  let particles = [];
  let spawnQueue = [];
  let spawnTimer = 0;

  function renderBuildBar() {
    buildBarEl.innerHTML = "";
    const selBtn = document.createElement("button");
    selBtn.type = "button";
    selBtn.style.cssText = `padding:6px 10px;border-radius:8px;border:2px solid ${selectedTool === "inspect" ? "#ffffff" : "#30363d"};background:#161b22;color:#e6edf3;cursor:pointer;font-size:12px;font-weight:700;`;
    selBtn.textContent = "👆 Inspect";
    selBtn.onclick = () => { selectedTool = "inspect"; renderBuildBar(); };
    buildBarEl.appendChild(selBtn);

    for (const t of Object.values(TOWERS)) {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = selectedTool === t.id;
      btn.style.cssText = `padding:6px 10px;border-radius:8px;border:2px solid ${active ? t.color : "#30363d"};background:${active ? "rgba(255,255,255,0.1)" : "#161b22"};color:#e6edf3;cursor:pointer;font-size:12px;font-weight:700;white-space:nowrap;`;
      btn.innerHTML = `<div>${t.icon} ${t.name}</div><div style="font-size:10px;color:#f2cc60;">$${t.cost}</div>`;
      btn.title = t.desc;
      btn.onclick = () => {
        selectedTool = t.id;
        selectedTower = null;
        inspectorEl.classList.add("hidden");
        renderBuildBar();
      };
      buildBarEl.appendChild(btn);
    }
  }
  renderBuildBar();

  function renderInspector() {
    if (!selectedTower) {
      inspectorEl.classList.add("hidden");
      return;
    }
    const t = selectedTower;
    const def = TOWERS[t.type];
    const upCost = Math.round(def.cost * 0.75 * t.level);
    const sellVal = Math.round(t.totalSpent * 0.7);
    inspectorEl.classList.remove("hidden");
    inspectorEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="color:${def.color};font-size:14px;">${def.icon} ${def.name} (Lv.${t.level})</strong>
        <button id="td-insp-close" style="background:none;border:none;color:#8b949e;cursor:pointer;">✕</button>
      </div>
      <div style="color:#c9d1d9;margin-bottom:8px;line-height:1.45;">
        <div>Damage: <strong>${Math.round(t.dmg)}</strong> • Range: <strong>${Math.round(t.range)}</strong></div>
        <div>Kills: <strong>${t.kills}</strong></div>
      </div>
      <div style="display:flex;gap:6px;">
        ${t.level < 5 ? `<button id="td-up-btn" class="primary-btn" style="flex:1;margin:0;padding:6px;font-size:11px;">Upgrade ($${upCost})</button>` : `<button disabled class="tab-btn" style="flex:1;">MAX LVL</button>`}
        <button id="td-sell-btn" class="secondary-btn" style="margin:0;padding:6px 10px;font-size:11px;background:#da3633;color:#fff;">Sell +$${sellVal}</button>
      </div>
    `;
    document.getElementById("td-insp-close").onclick = () => {
      selectedTower = null;
      renderInspector();
    };
    const upBtn = document.getElementById("td-up-btn");
    if (upBtn) {
      upBtn.onclick = () => {
        if (gold >= upCost && t.level < 5) {
          gold -= upCost;
          t.totalSpent += upCost;
          t.level += 1;
          t.dmg *= 1.45;
          t.range *= 1.08;
          t.rate *= 0.9;
          sfx.chestOpen();
          renderInspector();
        }
      };
    }
    document.getElementById("td-sell-btn").onclick = () => {
      gold += sellVal;
      towers = towers.filter((x) => x !== t);
      selectedTower = null;
      sfx.pickup();
      renderInspector();
    };
  }

  function startWave() {
    if (lives <= 0) return;
    if (spawnQueue.length > 0 || enemies.length > 0) gold += 20; // Early send bonus!
    wave += 1;
    if (wave > bestWave) {
      bestWave = wave;
      try { localStorage.setItem(TD_SAVE_KEY, String(bestWave)); } catch {}
    }
    const count = 8 + wave * 3;
    const isBossWave = wave % 5 === 0;
    for (let i = 0; i < count; i++) {
      let kind = "grunt";
      if (wave >= 2 && i % 4 === 1) kind = "swift";
      if (wave >= 3 && i % 5 === 2) kind = "tank";
      if (wave >= 4 && i % 6 === 3) kind = "healer";
      spawnQueue.push(kind);
    }
    if (isBossWave) spawnQueue.push("boss");
    sfx.pickup();
  }

  function spawnEnemy(kind) {
    const map = MAPS[mapIdx];
    const path = map.paths[Math.floor(Math.random() * map.paths.length)];
    const hpScale = Math.pow(1.22, wave - 1);
    const stats =
      kind === "boss" ? { hp: 750 * hpScale, spd: 44, r: 17, col: "#d2a8ff", reward: 90, dmg: 5 } :
      kind === "tank" ? { hp: 170 * hpScale, spd: 52, r: 13, col: "#ffa657", reward: 22, dmg: 2 } :
      kind === "swift" ? { hp: 55 * hpScale, spd: 118, r: 9, col: "#39c5cf", reward: 14, dmg: 1 } :
      kind === "healer" ? { hp: 95 * hpScale, spd: 68, r: 11, col: "#56d364", reward: 20, dmg: 1 } :
      { hp: 75 * hpScale, spd: 76, r: 10, col: "#ff7b72", reward: 12, dmg: 1 };

    enemies.push({
      kind,
      path,
      wpIdx: 1,
      x: path[0].x,
      y: path[0].y,
      hp: stats.hp,
      maxHp: stats.hp,
      spd: stats.spd,
      r: stats.r,
      col: stats.col,
      reward: stats.reward,
      dmg: stats.dmg,
      slowTimer: 0,
    });
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function canBuildAt(wx, wy) {
    if (wx < 24 || wx > WORLD_W - 24 || wy < 24 || wy > WORLD_H - 24) return false;
    const map = MAPS[mapIdx];
    for (const path of map.paths) {
      for (let i = 0; i < path.length - 1; i++) {
        if (distToSegment(wx, wy, path[i].x, path[i].y, path[i + 1].x, path[i + 1].y) < 32) return false;
      }
    }
    if (towers.some((t) => Math.hypot(t.x - wx, t.y - wy) < 34)) return false;
    return true;
  }

  function getTransform() {
    const scale = Math.min((canvas.width - 24) / WORLD_W, (canvas.height - 140) / WORLD_H, 1.35);
    const ox = (canvas.width - WORLD_W * scale) / 2;
    const oy = (canvas.height - WORLD_H * scale) / 2 + 12;
    return { scale, ox, oy };
  }

  function screenToWorld(sx, sy) {
    const { scale, ox, oy } = getTransform();
    return { wx: (sx - ox) / scale, wy: (sy - oy) / scale };
  }

  const onMouseDown = (e) => {
    if (e.button !== 0 || lives <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);

    const clickedTower = towers.find((t) => Math.hypot(t.x - wx, t.y - wy) <= 18);
    if (clickedTower) {
      selectedTower = clickedTower;
      renderInspector();
      return;
    }

    if (selectedTool === "inspect") {
      selectedTower = null;
      renderInspector();
      return;
    }

    const def = TOWERS[selectedTool];
    if (def && gold >= def.cost && canBuildAt(wx, wy)) {
      gold -= def.cost;
      const tw = {
        type: def.id,
        x: wx,
        y: wy,
        level: 1,
        totalSpent: def.cost,
        dmg: def.dmg,
        range: def.range,
        rate: def.rate,
        cd: 0,
        angle: 0,
        kills: 0,
      };
      towers.push(tw);
      selectedTower = tw;
      sfx.pickup();
      renderInspector();
    }
  };

  const onMouseMove = (e) => {
    const rect = canvas.getBoundingClientRect();
    hoverPos = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
  };

  const onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  onResize();

  canvas.addEventListener("mousedown", onMouseDown);
  canvas.addEventListener("mousemove", onMouseMove);
  window.addEventListener("resize", onResize);

  mapSel.onchange = () => {
    mapIdx = Number(mapSel.value) || 0;
    gold = 280;
    lives = 20;
    wave = 0;
    towers = [];
    enemies = [];
    projectiles = [];
    spawnQueue = [];
    selectedTower = null;
    renderInspector();
  };
  waveBtn.onclick = startWave;
  autoBtn.onclick = () => {
    autoWave = !autoWave;
    autoBtn.textContent = `AUTO: ${autoWave ? "ON" : "OFF"}`;
    autoBtn.classList.toggle("active", autoWave);
  };
  spdBtn.onclick = () => {
    speed = speed === 1 ? 2 : 1;
    spdBtn.textContent = `${speed}x`;
    spdBtn.classList.toggle("active", speed === 2);
  };

  function cleanup() {
    running = false;
    tdSync.destroy();
    window.removeEventListener("resize", onResize);
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
  }
  document.getElementById("td-exit-btn").onclick = () => {
    cleanup();
    onBackToMenu();
  };

  function damageEnemy(e, dmg, srcTower) {
    e.hp -= dmg;
    if (e.hp <= 0) {
      const idx = enemies.indexOf(e);
      if (idx !== -1) {
        enemies.splice(idx, 1);
        gold += e.reward;
        if (srcTower) srcTower.kills += 1;
        for (let k = 0; k < 8; k++) {
          particles.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, col: e.col, life: 0.35 });
        }
      }
    }
  }

  let prev = performance.now();
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000) * speed;
    prev = now;

    if (lives > 0) {
      if (spawnQueue.length > 0) {
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          spawnTimer = 0.52;
          spawnEnemy(spawnQueue.shift());
        }
      } else if (autoWave && enemies.length === 0 && wave > 0) {
        startWave();
      }

      // Enemies
      for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (e.slowTimer > 0) e.slowTimer -= dt;
        if (e.kind === "healer") {
          for (const ally of enemies) {
            if (Math.hypot(ally.x - e.x, ally.y - e.y) < 75) {
              ally.hp = Math.min(ally.maxHp, ally.hp + 12 * dt);
            }
          }
        }
        const target = e.path[e.wpIdx];
        if (!target) {
          lives = Math.max(0, lives - e.dmg);
          enemies.splice(i, 1);
          sfx.playerHurt();
          continue;
        }
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const d = Math.hypot(dx, dy);
        const step = e.spd * (e.slowTimer > 0 ? 0.5 : 1) * dt;
        if (d <= step) {
          e.x = target.x;
          e.y = target.y;
          e.wpIdx++;
        } else {
          e.x += (dx / d) * step;
          e.y += (dy / d) * step;
        }
      }

      // Towers
      for (const t of towers) {
        if (t.cd > 0) t.cd -= dt;
        const def = TOWERS[t.type];
        const target = enemies.find((e) => Math.hypot(e.x - t.x, e.y - t.y) <= t.range);
        if (!target) continue;
        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        if (t.cd > 0) continue;
        t.cd = t.rate;

        if (t.type === "tesla") {
          const hitSet = new Set([target]);
          let cur = target;
          arcs.push({ x1: t.x, y1: t.y, x2: cur.x, y2: cur.y, col: def.color, life: 0.14 });
          damageEnemy(cur, t.dmg, t);
          for (let c = 1; c < def.chain; c++) {
            const nxt = enemies.find((e) => !hitSet.has(e) && Math.hypot(e.x - cur.x, e.y - cur.y) <= 95);
            if (!nxt) break;
            hitSet.add(nxt);
            arcs.push({ x1: cur.x, y1: cur.y, x2: nxt.x, y2: nxt.y, col: def.color, life: 0.14 });
            damageEnemy(nxt, t.dmg * 0.75, t);
            cur = nxt;
          }
        } else if (t.type === "inferno") {
          arcs.push({ x1: t.x, y1: t.y, x2: target.x, y2: target.y, col: "#ff7b72", life: 0.12 });
          damageEnemy(target, t.dmg, t);
        } else {
          projectiles.push({
            x: t.x,
            y: t.y,
            target,
            spd: t.type === "sniper" ? 640 : 380,
            dmg: t.dmg,
            splash: def.splash,
            slow: def.slow,
            col: def.color,
            src: t,
          });
        }
      }

      // Projectiles
      for (let i = projectiles.length - 1; i >= 0; i--) {
        const p = projectiles[i];
        const dx = p.target.x - p.x;
        const dy = p.target.y - p.y;
        const d = Math.hypot(dx, dy);
        const step = p.spd * dt;
        if (d <= step + 8) {
          if (p.splash > 0) {
            for (let ei = enemies.length - 1; ei >= 0; ei--) {
              const e = enemies[ei];
              if (Math.hypot(e.x - p.target.x, e.y - p.target.y) <= p.splash) {
                if (p.slow > 0) e.slowTimer = 2.2;
                damageEnemy(e, p.dmg, p.src);
              }
            }
            particles.push({ x: p.target.x, y: p.target.y, vx: 0, vy: 0, col: p.col, life: 0.2, ring: p.splash });
          } else {
            damageEnemy(p.target, p.dmg, p.src);
          }
          projectiles.splice(i, 1);
        } else {
          p.x += (dx / d) * step;
          p.y += (dy / d) * step;
        }
      }

      for (let i = arcs.length - 1; i >= 0; i--) {
        arcs[i].life -= dt;
        if (arcs[i].life <= 0) arcs.splice(i, 1);
      }
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(i, 1);
      }

      tdSync.sendState({ wave, lives });
    }

    goldEl.textContent = String(Math.floor(gold));
    livesEl.textContent = String(lives);
    waveEl.textContent = String(wave);
    bestEl.textContent = String(bestWave);
    const rps = tdSync.getRemotePlayers();
    partyEl.textContent = rps.length > 0 ? `• ${rps.map((r) => `${r.name}: W${r.wave || 0}`).join(", ")}` : "";

    // Render Map
    const map = MAPS[mapIdx];
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const { scale, ox, oy } = getTransform();
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = map.bg;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Paths
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const path of map.paths) {
      ctx.strokeStyle = map.road;
      ctx.lineWidth = 42;
      ctx.beginPath();
      ctx.moveTo(path[0].x, path[0].y);
      for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
      ctx.stroke();
    }

    // Towers
    for (const t of towers) {
      const def = TOWERS[t.type];
      if (selectedTower === t) {
        ctx.strokeStyle = "rgba(255,255,255,0.28)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.range, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "#161b22";
      ctx.beginPath();
      ctx.arc(t.x, t.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.font = "15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(def.icon, t.x, t.y + 1);
    }

    // Enemies
    for (const e of enemies) {
      ctx.fillStyle = e.slowTimer > 0 ? "#79c0ff" : e.col;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0b0e14";
      ctx.fillRect(e.x - 14, e.y - e.r - 8, 28, 4);
      ctx.fillStyle = "#56d364";
      ctx.fillRect(e.x - 14, e.y - e.r - 8, 28 * Math.max(0, e.hp / e.maxHp), 4);
    }

    // Projectiles, Arcs, Particles
    for (const p of projectiles) {
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const a of arcs) {
      ctx.strokeStyle = a.col;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(a.x1, a.y1);
      ctx.lineTo(a.x2, a.y2);
      ctx.stroke();
    }
    for (const pt of particles) {
      if (pt.ring) {
        ctx.strokeStyle = pt.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.ring * (1 - pt.life * 3), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      }
    }

    // Placement Preview
    if (hoverPos && selectedTool !== "inspect") {
      const def = TOWERS[selectedTool];
      if (def) {
        const ok = gold >= def.cost && canBuildAt(hoverPos.wx, hoverPos.wy);
        ctx.fillStyle = ok ? "rgba(86,211,100,0.22)" : "rgba(248,81,73,0.25)";
        ctx.beginPath();
        ctx.arc(hoverPos.wx, hoverPos.wy, def.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ok ? "#56d364" : "#f85149";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    if (lives <= 0) {
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      ctx.fillStyle = "#ff7b72";
      ctx.font = "bold 42px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("DEFEATED! SWITCH MAP TO RETRY", WORLD_W / 2, WORLD_H / 2);
    }

    ctx.restore();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  return cleanup;
}
