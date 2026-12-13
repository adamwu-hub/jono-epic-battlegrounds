import { sfx } from "./audio.js";
import { createPartyPlayerSync } from "./lobby.js";

export function startTycoon({ onBackToMenu }) {
  const root = document.getElementById("tycoon-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  if (!root) return;

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud) hud.classList.add("hidden");
  root.classList.remove("hidden");

  const GRID_W = 28;
  const GRID_H = 22;
  const TILE = 48;
  const ENTRANCE_X = 14;
  const ENTRANCE_Y = 21;

  const STRUCTURES = {
    path: { id: "path", name: "Path", w: 1, h: 1, cost: 20, upkeep: 0, cat: "infra", color: "#8b949e", desc: "Connects rides & facilities" },
    bin: { id: "bin", name: "Trash Bin", w: 1, h: 1, cost: 40, upkeep: 1, cat: "facility", color: "#3fb950", desc: "Keeps paths clean (+Rating)" },
    bench: { id: "bench", name: "Bench", w: 1, h: 1, cost: 50, upkeep: 1, cat: "facility", color: "#d29922", desc: "Restores Energy (+20)" },
    fountain: { id: "fountain", name: "Fountain", w: 1, h: 1, cost: 140, upkeep: 4, cat: "facility", color: "#79c0ff", desc: "Boosts Happiness & Rating" },
    food: { id: "food", name: "Food Stall", w: 1, h: 1, cost: 220, upkeep: 8, price: 12, maxPrice: 30, cat: "facility", color: "#f85149", desc: "Restores Hunger (+65)" },
    drink: { id: "drink", name: "Drink Stall", w: 1, h: 1, cost: 180, upkeep: 6, price: 10, maxPrice: 25, cat: "facility", color: "#58a6ff", desc: "Restores Thirst (+65)" },
    restroom: { id: "restroom", name: "Restroom", w: 1, h: 1, cost: 250, upkeep: 10, price: 2, maxPrice: 10, cat: "facility", color: "#79c0ff", desc: "Restores Energy (+35)" },
    merch: { id: "merch", name: "Merch Shop", w: 1, h: 1, cost: 260, upkeep: 8, price: 18, maxPrice: 45, cat: "facility", color: "#f2cc60", desc: "Sells Souvenirs (+Cash)" },
    arcade: { id: "arcade", name: "Arcade", w: 1, h: 1, tier: 1, cost: 350, upkeep: 12, price: 14, maxPrice: 35, thrill: 30, energyCost: -15, capacity: 6, duration: 4, cat: "ride", color: "#39c5cf", desc: "Indoor Games (+30 Thrill)" },
    carousel: { id: "carousel", name: "Carousel", w: 2, h: 2, tier: 1, cost: 400, upkeep: 18, price: 15, maxPrice: 40, thrill: 35, energyCost: 8, capacity: 8, duration: 5, cat: "ride", color: "#f2cc60", desc: "Tier 1 Ride (+35 Thrill)" },
    tower: { id: "tower", name: "Drop Tower", w: 1, h: 1, tier: 2, cost: 750, upkeep: 30, price: 30, maxPrice: 70, thrill: 68, energyCost: 12, capacity: 8, duration: 5, cat: "ride", color: "#ff7b72", desc: "Tier 2 Thrill Drop (+68)" },
    ferris: { id: "ferris", name: "Ferris Wheel", w: 2, h: 2, tier: 2, cost: 900, upkeep: 35, price: 25, maxPrice: 60, thrill: 55, energyCost: 10, capacity: 12, duration: 7, cat: "ride", color: "#a371f7", desc: "Tier 2 Ride (+55 Thrill)" },
    haunted: { id: "haunted", name: "Haunted House", w: 2, h: 2, tier: 2, cost: 1100, upkeep: 40, price: 34, maxPrice: 75, thrill: 62, energyCost: 14, capacity: 10, duration: 6, cat: "ride", color: "#bc8cff", desc: "Spooky Ride (+62 Thrill)" },
    coaster: { id: "coaster", name: "Roller Coaster", w: 3, h: 3, tier: 3, cost: 1800, upkeep: 65, price: 45, maxPrice: 100, thrill: 85, energyCost: 18, capacity: 16, duration: 8, cat: "ride", color: "#ff7b72", desc: "Tier 3 Ride (+85 Thrill)" },
  };

  const STAFF_DEFS = {
    janitor: { id: "janitor", name: "Janitor", cost: 150, upkeep: 15, color: "#3fb950", icon: "🧹" },
    mechanic: { id: "mechanic", name: "Mechanic", cost: 250, upkeep: 25, color: "#ffa657", icon: "🔧" },
    mascot: { id: "mascot", name: "Mascot", cost: 200, upkeep: 20, color: "#d2a8ff", icon: "🐻" },
  };

  const MISSIONS = [
    { id: "m1", text: "Build 2 Rides", reward: 250, check: () => entities.filter((e) => e.cat === "ride").length >= 2 },
    { id: "m2", text: "Build Food, Drink & Restroom", reward: 350, check: () => ["food", "drink", "restroom"].every((t) => entities.some((e) => e.type === t)) },
    { id: "m3", text: "Reach 450 Park Rating", reward: 450, check: () => state.parkRating >= 450 },
    { id: "m4", text: "Have 20 Guests in Park", reward: 550, check: () => guests.length >= 20 },
    { id: "m5", text: "Hire Janitor & Mechanic", reward: 500, check: () => staff.some((s) => s.role === "janitor") && staff.some((s) => s.role === "mechanic") },
    { id: "m6", text: "Build a Roller Coaster", reward: 800, check: () => entities.some((e) => e.type === "coaster") },
    { id: "m7", text: "Reach Day 8", reward: 700, check: () => state.day >= 8 },
    { id: "m8", text: "Have 40 Guests in Park", reward: 1000, check: () => guests.length >= 40 },
    { id: "m9", text: "Reach 800 Park Rating", reward: 1400, check: () => state.parkRating >= 800 },
    { id: "m10", text: "Reach 920 Rating & 2 Coasters", reward: 2500, check: () => state.parkRating >= 920 && entities.filter((e) => e.type === "coaster").length >= 2 },
  ];

  const GUEST_NAMES = [
    "Alex", "Maya", "Leo", "Chloe", "Sam", "Zoe", "Noah", "Lily", "Ethan", "Mia",
    "Lucas", "Aria", "Owen", "Ella", "Jack", "Nora", "Liam", "Ruby", "Mason", "Eva",
  ];
  const SHIRT_COLORS = ["#58a6ff", "#f85149", "#3fb950", "#f2cc60", "#a371f7", "#ff7b72", "#79c0ff", "#ffa657"];

  // Build UI Shell
  root.innerHTML = `
    <canvas id="ty-canvas" style="display:block;width:100%;height:100%;cursor:crosshair;"></canvas>
    <div id="ty-topbar" style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;pointer-events:none;">
      <div style="display:flex;gap:8px;align-items:center;background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 12px;pointer-events:auto;color:#e6edf3;font-size:13px;flex-wrap:wrap;">
        <strong style="color:#a371f7;font-size:14px;">🎡 THEME PARK TYCOON</strong>
        <span style="color:#30363d;">|</span>
        <span>💵 <strong id="ty-cash" style="color:#3fb950;">$3,500</strong></span>
        <span>⭐ Rating: <strong id="ty-rating" style="color:#f2cc60;">250</strong>/1000</span>
        <span>👥 Guests: <strong id="ty-guests">0</strong></span>
        <span>📅 Day <strong id="ty-day">1</strong></span>
        <span id="ty-net" style="font-size:12px;color:#8b949e;">Net/day: $0</span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:6px 10px;pointer-events:auto;">
        <button data-spd="0" class="tab-btn" style="padding:5px 10px;">⏸ Pause</button>
        <button data-spd="1" class="tab-btn active" style="padding:5px 10px;">▶ 1x</button>
        <button data-spd="2" class="tab-btn" style="padding:5px 10px;">⏩ 2x</button>
        <span style="color:#30363d;">|</span>
        <button id="ty-zoom-out" class="tab-btn" style="padding:5px 9px;">－</button>
        <button id="ty-zoom-in" class="tab-btn" style="padding:5px 9px;">＋</button>
        <button id="ty-3d-btn" class="tab-btn" style="padding:5px 9px;">🧊 3D</button>
        <button id="ty-exit" class="secondary-btn" style="padding:5px 10px;margin:0;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>

    <div id="ty-inspector" class="hidden" style="position:absolute;top:68px;right:12px;width:270px;background:rgba(13,17,23,0.94);border:1px solid #30363d;border-radius:10px;padding:12px;color:#e6edf3;font-size:12px;box-shadow:0 8px 24px rgba(0,0,0,0.45);"></div>

    <div style="position:absolute;top:68px;left:10px;display:flex;flex-direction:column;gap:8px;width:230px;pointer-events:auto;">
      <div style="background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 10px;color:#e6edf3;font-size:11px;">
        <div style="font-weight:800;color:#79c0ff;margin-bottom:6px;">👷 STAFF &amp; MARKETING</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
          <button id="ty-hire-janitor" class="mini-btn" style="padding:5px;font-size:11px;">🧹 Janitor $150</button>
          <button id="ty-hire-mechanic" class="mini-btn" style="padding:5px;font-size:11px;">🔧 Mechanic $250</button>
          <button id="ty-hire-mascot" class="mini-btn" style="padding:5px;font-size:11px;">🐻 Mascot $200</button>
          <button id="ty-ad-btn" class="mini-btn" style="padding:5px;font-size:11px;background:#8957e5;color:#fff;">📣 Ad $300</button>
        </div>
        <div id="ty-staff-counts" style="margin-top:5px;color:#8b949e;font-size:10px;">Staff: 0 Janitor • 0 Mech • 0 Mascot</div>
      </div>
      <div id="ty-mission-box" style="background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 10px;color:#e6edf3;font-size:11px;"></div>
    </div>

    <div id="ty-buildbar" style="position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;align-items:center;background:rgba(13,17,23,0.92);border:1px solid #30363d;border-radius:12px;padding:8px 10px;max-width:96vw;overflow-x:auto;"></div>

    <div style="position:absolute;bottom:78px;left:12px;background:rgba(13,17,23,0.82);border:1px solid #30363d;border-radius:8px;padding:6px 10px;color:#8b949e;font-size:11px;pointer-events:none;">
      Left-Click: Build / Inspect &nbsp;•&nbsp; Right-Drag or WASD: Pan &nbsp;•&nbsp; Scroll: Zoom &nbsp;•&nbsp; Esc: Select Tool
    </div>
  `;

  const canvas = document.getElementById("ty-canvas");
  const ctx = canvas.getContext("2d");
  const cashEl = document.getElementById("ty-cash");
  const ratingEl = document.getElementById("ty-rating");
  const guestsEl = document.getElementById("ty-guests");
  const dayEl = document.getElementById("ty-day");
  const netEl = document.getElementById("ty-net");
  const inspectorEl = document.getElementById("ty-inspector");
  const buildBarEl = document.getElementById("ty-buildbar");
  const missionBoxEl = document.getElementById("ty-mission-box");
  const staffCountsEl = document.getElementById("ty-staff-counts");
  const exitBtn = document.getElementById("ty-exit");

  // World & State
  const grid = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(null));
  const entities = []; // Placed rides, stalls, bins, entrance
  const guests = [];
  const staff = [];
  const litter = [];
  const popups = [];
  let nextId = 1;

  const state = {
    cash: 1900,
    entryFee: 10,
    day: 1,
    dayTimer: 0,
    dayIncome: 0,
    lastDayNet: 0,
    parkRating: 220,
    speed: 1,
    view3d: false,
    tool: "select", // 'select' | 'bulldoze' | structureId
    selectedEntityId: null,
    selectedGuestId: null,
    spawnTimer: 1.5,
    adTimer: 0,
    vipTimer: 40,
    missionIdx: 0,
    hoverTile: null,
    camX: (GRID_W * TILE) / 2,
    camY: (GRID_H * TILE) / 2 + 120,
    zoom: 1.0,
    panning: false,
    panStartX: 0,
    panStartY: 0,
    running: true,
  };

  function placeStructure(type, gx, gy, free = false) {
    if (type === "entrance") {
      const ent = {
        id: nextId++,
        type: "entrance",
        name: "Park Entrance",
        gx,
        gy,
        w: 1,
        h: 1,
        visitors: 0,
        revenue: 0,
        upkeep: 0,
        broken: false,
      };
      grid[gy][gx] = ent;
      entities.push(ent);
      return ent;
    }
    const def = STRUCTURES[type];
    if (!def) return null;
    if (gx < 0 || gy < 0 || gx + def.w > GRID_W || gy + def.h > GRID_H) return null;
    for (let y = gy; y < gy + def.h; y++) {
      for (let x = gx; x < gx + def.w; x++) {
        if (grid[y][x] !== null) return null;
      }
    }
    if (!free && state.cash < def.cost) return null;
    if (!free) state.cash -= def.cost;

    const ent = {
      id: nextId++,
      type,
      name: def.name,
      gx,
      gy,
      w: def.w,
      h: def.h,
      cat: def.cat,
      tier: def.tier || 0,
      cost: def.cost,
      upkeep: def.upkeep,
      price: def.price ?? 0,
      maxPrice: def.maxPrice ?? 0,
      thrill: def.thrill || 0,
      energyCost: def.energyCost || 0,
      capacity: def.capacity || 4,
      duration: def.duration || 2,
      riders: [],
      rideTimer: 0,
      animPhase: Math.random() * Math.PI * 2,
      visitors: 0,
      revenue: 0,
      broken: false,
      wear: 0,
    };
    for (let y = gy; y < gy + def.h; y++) {
      for (let x = gx; x < gx + def.w; x++) {
        grid[y][x] = ent;
      }
    }
    entities.push(ent);
    if (!free) sfx.pickup();
    return ent;
  }

  function addPopup(x, y, text, color = "#3fb950") {
    popups.push({ x, y, text, color, life: 1.4 });
  }

  function hireStaff(roleId) {
    const def = STAFF_DEFS[roleId];
    if (!def || state.cash < def.cost) return;
    state.cash -= def.cost;
    sfx.pickup();
    staff.push({
      id: nextId++,
      role: roleId,
      gx: ENTRANCE_X,
      gy: ENTRANCE_Y - 1,
      x: (ENTRANCE_X + 0.5) * TILE,
      y: (ENTRANCE_Y - 0.5) * TILE,
      path: [],
      waitTimer: 0.3,
    });
    addPopup((ENTRANCE_X + 0.5) * TILE, (ENTRANCE_Y - 1) * TILE, `Hired ${def.name}!`, def.color);
    updateStaffHud();
  }

  function updateStaffHud() {
    if (!staffCountsEl) return;
    const j = staff.filter((s) => s.role === "janitor").length;
    const m = staff.filter((s) => s.role === "mechanic").length;
    const ma = staff.filter((s) => s.role === "mascot").length;
    staffCountsEl.textContent = `Staff: ${j} Janitor • ${m} Mech • ${ma} Mascot`;
  }

  function renderMissionBox() {
    if (!missionBoxEl) return;
    const m = MISSIONS[state.missionIdx];
    if (!m) {
      missionBoxEl.innerHTML = `<div style="font-weight:800;color:#3fb950;">🏆 ALL MISSIONS COMPLETE!</div><div style="color:#8b949e;margin-top:2px;">Keep growing your dream park!</div>`;
      return;
    }
    missionBoxEl.innerHTML = `<div style="font-weight:800;color:#f2cc60;">🎯 MISSION ${state.missionIdx + 1}/${MISSIONS.length}</div><div style="margin-top:3px;color:#e6edf3;">${m.text}</div><div style="color:#3fb950;font-weight:700;margin-top:2px;">Reward: +$${m.reward}</div>`;
  }
  renderMissionBox();

  document.getElementById("ty-hire-janitor").onclick = () => hireStaff("janitor");
  document.getElementById("ty-hire-mechanic").onclick = () => hireStaff("mechanic");
  document.getElementById("ty-hire-mascot").onclick = () => hireStaff("mascot");
  document.getElementById("ty-ad-btn").onclick = () => {
    if (state.cash < 300) return;
    state.cash -= 300;
    state.adTimer = 30;
    sfx.chestOpen();
    addPopup((ENTRANCE_X + 0.5) * TILE, ENTRANCE_Y * TILE, "📣 AD BLITZ (30s)!", "#bc8cff");
  };

  function bulldozeAt(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;
    const ent = grid[gy][gx];
    if (!ent || ent.type === "entrance") return false;
    for (let y = ent.gy; y < ent.gy + ent.h; y++) {
      for (let x = ent.gx; x < ent.gx + ent.w; x++) {
        if (grid[y]?.[x] === ent) grid[y][x] = null;
      }
    }
    const idx = entities.indexOf(ent);
    if (idx !== -1) entities.splice(idx, 1);
    if (ent.cost) state.cash += Math.round(ent.cost * 0.5);
    if (state.selectedEntityId === ent.id) state.selectedEntityId = null;
    return true;
  }

  // Initialize Park Entrance & Starter Path
  placeStructure("entrance", ENTRANCE_X, ENTRANCE_Y, true);
  placeStructure("path", ENTRANCE_X, ENTRANCE_Y - 1, true);
  placeStructure("path", ENTRANCE_X, ENTRANCE_Y - 2, true);
  placeStructure("path", ENTRANCE_X, ENTRANCE_Y - 3, true);

  function isWalkable(gx, gy) {
    if (gx < 0 || gy < 0 || gx >= GRID_W || gy >= GRID_H) return false;
    const ent = grid[gy][gx];
    return ent !== null && (ent.type === "path" || ent.type === "entrance" || ent.type === "bin");
  }

  function getAdjacentWalkableTiles(ent) {
    const res = [];
    const seen = new Set();
    for (let y = ent.gy; y < ent.gy + ent.h; y++) {
      for (let x = ent.gx; x < ent.gx + ent.w; x++) {
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx;
          const ny = y + dy;
          const k = `${nx},${ny}`;
          if (!seen.has(k) && isWalkable(nx, ny)) {
            seen.add(k);
            res.push({ gx: nx, gy: ny });
          }
        }
      }
    }
    return res;
  }

  function findPath(sx, sy, targetTiles) {
    if (targetTiles.length === 0) return null;
    const targetSet = new Set(targetTiles.map((t) => `${t.gx},${t.gy}`));
    if (targetSet.has(`${sx},${sy}`)) return [];
    const queue = [{ gx: sx, gy: sy }];
    const parent = new Map();
    const startKey = `${sx},${sy}`;
    parent.set(startKey, null);

    while (queue.length > 0) {
      const cur = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.gx + dx;
        const ny = cur.gy + dy;
        const nk = `${nx},${ny}`;
        if (parent.has(nk) || !isWalkable(nx, ny)) continue;
        parent.set(nk, cur);
        if (targetSet.has(nk)) {
          const path = [];
          let step = { gx: nx, gy: ny };
          while (step && `${step.gx},${step.gy}` !== startKey) {
            path.push(step);
            step = parent.get(`${step.gx},${step.gy}`);
          }
          return path.reverse();
        }
        queue.push({ gx: nx, gy: ny });
      }
    }
    return null;
  }

  function spawnGuest(isVip = false) {
    if (guests.length >= 85) return;
    const startCash = isVip ? 260 : 85 + Math.floor(Math.random() * 110);
    if (!isVip && startCash < state.entryFee) return;
    state.cash += state.entryFee;
    state.dayIncome += state.entryFee;
    const ent = grid[ENTRANCE_Y][ENTRANCE_X];
    if (ent) {
      ent.visitors += 1;
      ent.revenue += state.entryFee;
    }
    guests.push({
      id: nextId++,
      name: isVip ? "👑 VIP Guest" : GUEST_NAMES[Math.floor(Math.random() * GUEST_NAMES.length)],
      color: isVip ? "#f2cc60" : SHIRT_COLORS[Math.floor(Math.random() * SHIRT_COLORS.length)],
      isVip,
      ridesRidden: 0,
      gx: ENTRANCE_X,
      gy: ENTRANCE_Y,
      x: (ENTRANCE_X + 0.5) * TILE,
      y: (ENTRANCE_Y + 0.5) * TILE,
      cash: startCash - state.entryFee,
      hunger: 60 + Math.random() * 35,
      thirst: 60 + Math.random() * 35,
      energy: 75 + Math.random() * 25,
      thrill: 25 + Math.random() * 35,
      happiness: isVip ? 85 : 78,
      state: "wandering", // 'wandering' | 'moving' | 'riding' | 'leaving'
      thought: isVip ? "Inspecting park!" : "Exploring!",
      path: [],
      targetEntityId: null,
      waitTimer: 0.4,
      age: 0,
    });
  }

  function chooseGuestGoal(g) {
    // Leave if broke, unhappy, or long stay
    if (g.cash <= 2 || g.happiness <= 18 || g.age > 150) {
      const p = findPath(g.gx, g.gy, [{ gx: ENTRANCE_X, gy: ENTRANCE_Y }]);
      if (p) {
        g.path = p;
        g.state = "leaving";
        g.targetEntityId = null;
        g.thought = g.cash <= 2 ? "Out of cash" : g.happiness <= 18 ? "Unhappy, leaving" : "Heading home";
        return;
      }
    }

    // Determine lowest need
    const needs = [
      { key: "hunger", val: g.hunger, types: ["food"] },
      { key: "thirst", val: g.thirst, types: ["drink"] },
      { key: "energy", val: g.energy, types: ["restroom", "bench"] },
      { key: "thrill", val: g.thrill, types: ["coaster", "tower", "haunted", "ferris", "carousel", "arcade", "merch"] },
    ].sort((a, b) => a.val - b.val);

    for (const need of needs) {
      if (need.key !== "thrill" && need.val > 58) continue;
      const candidates = entities.filter(
        (e) => need.types.includes(e.type) && !e.broken && g.cash >= e.price
      );
      candidates.sort(() => Math.random() - 0.5);
      for (const cand of candidates) {
        const adj = getAdjacentWalkableTiles(cand);
        const p = findPath(g.gx, g.gy, adj);
        if (p) {
          g.path = p;
          g.state = "moving";
          g.targetEntityId = cand.id;
          g.thought = `Going to ${cand.name}`;
          return;
        }
      }
    }

    // Fallback: wander to a nearby walkable tile
    const neighbors = [];
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (isWalkable(g.gx + dx, g.gy + dy)) neighbors.push({ gx: g.gx + dx, gy: g.gy + dy });
    }
    if (neighbors.length > 0) {
      const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
      g.path = [pick];
      g.state = "wandering";
      g.thought = "Strolling...";
    }
  }

  function updateRating() {
    const rides = entities.filter((e) => e.cat === "ride");
    const uniqueRideTypes = new Set(rides.map((r) => r.type)).size;
    const facilities = entities.filter((e) => e.cat === "facility").length;
    const brokenCount = rides.filter((r) => r.broken).length;
    const avgHappy =
      guests.length > 0 ? guests.reduce((s, g) => s + g.happiness, 0) / guests.length : 65;

    let score = 120;
    score += Math.min(280, rides.length * 45 + uniqueRideTypes * 55);
    score += Math.min(180, facilities * 24);
    score += Math.round((avgHappy / 100) * 320);
    score += Math.max(0, 100 - litter.length * 8);
    score -= brokenCount * 85;
    state.parkRating = Math.max(0, Math.min(1000, Math.round(score)));
  }

  // Build Bar UI
  const BUILD_TOOLS = [
    { id: "select", label: "👆 Inspect", cost: "" },
    { id: "bulldoze", label: "🧨 Bulldoze", cost: "+50%" },
    ...Object.values(STRUCTURES).map((s) => ({ id: s.id, label: s.name, cost: `$${s.cost}`, color: s.color })),
  ];

  function renderBuildBar() {
    buildBarEl.innerHTML = "";
    for (const tool of BUILD_TOOLS) {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = state.tool === tool.id;
      btn.style.cssText = `padding:6px 10px;border-radius:8px;border:2px solid ${active ? (tool.color || "#58a6ff") : "#30363d"};background:${active ? "rgba(88,166,255,0.18)" : "#161b22"};color:#e6edf3;cursor:pointer;white-space:nowrap;font-size:12px;font-weight:700;`;
      btn.innerHTML = `<div>${tool.label}</div>${tool.cost ? `<div style="font-size:10px;color:${tool.id === "bulldoze" ? "#ffa657" : "#3fb950"};">${tool.cost}</div>` : ""}`;
      btn.onclick = () => {
        state.tool = tool.id;
        renderBuildBar();
      };
      buildBarEl.appendChild(btn);
    }
  }
  renderBuildBar();

  function renderInspector() {
    const ent = state.selectedEntityId ? entities.find((e) => e.id === state.selectedEntityId) : null;
    const guest = state.selectedGuestId ? guests.find((g) => g.id === state.selectedGuestId) : null;
    if (!ent && !guest) {
      inspectorEl.classList.add("hidden");
      return;
    }
    inspectorEl.classList.remove("hidden");

    if (ent) {
      const isEntrance = ent.type === "entrance";
      const hasPrice = isEntrance || ent.cat === "ride" || (ent.cat === "facility" && ent.maxPrice > 0);
      const curPrice = isEntrance ? state.entryFee : ent.price;
      const repairCost = 120 + ent.tier * 60;
      inspectorEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:14px;color:#f2cc60;">${ent.name}</strong>
          <button id="ty-insp-close" style="background:none;border:none;color:#8b949e;cursor:pointer;font-size:14px;">✕</button>
        </div>
        <div style="color:${ent.broken ? "#f85149" : "#3fb950"};font-weight:700;margin-bottom:6px;">
          Status: ${ent.broken ? "⚠ BROKEN (Needs Repair)" : "● OPERATIONAL"}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:8px;color:#c9d1d9;">
          <div>Visitors: <strong>${ent.visitors}</strong></div>
          <div>Revenue: <strong style="color:#3fb950;">$${ent.revenue}</strong></div>
          <div>Upkeep: <strong>$${ent.upkeep}/d</strong></div>
          ${ent.cat === "ride" ? `<div>Riders: <strong>${ent.riders.length}/${ent.capacity}</strong></div>` : ""}
        </div>
        ${hasPrice ? `
          <div style="display:flex;justify-content:space-between;align-items:center;background:#161b22;padding:6px 8px;border-radius:6px;margin-bottom:8px;">
            <span>${isEntrance ? "Park Entry Fee" : "Ticket Price"}: <strong>$${curPrice}</strong></span>
            <div style="display:flex;gap:4px;">
              <button id="ty-price-down" class="mini-btn" style="padding:2px 8px;">-</button>
              <button id="ty-price-up" class="mini-btn" style="padding:2px 8px;">+</button>
            </div>
          </div>
        ` : ""}
        <div style="display:flex;gap:6px;">
          ${ent.broken ? `<button id="ty-repair-btn" class="primary-btn" style="flex:1;margin:0;padding:6px;font-size:12px;background:#d29922;color:#0b0e14;">Repair ($${repairCost})</button>` : ""}
          ${!isEntrance ? `<button id="ty-demo-btn" class="secondary-btn" style="flex:1;margin:0;padding:6px;font-size:12px;background:#da3633;color:#fff;">Bulldoze</button>` : ""}
        </div>
      `;
      document.getElementById("ty-insp-close").onclick = () => {
        state.selectedEntityId = null;
        renderInspector();
      };
      const down = document.getElementById("ty-price-down");
      const up = document.getElementById("ty-price-up");
      if (down && up) {
        down.onclick = () => {
          if (isEntrance) state.entryFee = Math.max(0, state.entryFee - 2);
          else ent.price = Math.max(0, ent.price - 2);
          renderInspector();
        };
        up.onclick = () => {
          if (isEntrance) state.entryFee = Math.min(50, state.entryFee + 2);
          else ent.price = Math.min(ent.maxPrice, ent.price + 2);
          renderInspector();
        };
      }
      const rep = document.getElementById("ty-repair-btn");
      if (rep) {
        rep.onclick = () => {
          if (state.cash >= repairCost) {
            state.cash -= repairCost;
            ent.broken = false;
            ent.wear = 0;
            renderInspector();
          }
        };
      }
      const demo = document.getElementById("ty-demo-btn");
      if (demo) {
        demo.onclick = () => {
          bulldozeAt(ent.gx, ent.gy);
          renderInspector();
        };
      }
      return;
    }

    if (guest) {
      const bar = (label, val, col) => `
        <div style="margin-bottom:5px;">
          <div style="display:flex;justify-content:space-between;font-size:11px;"><span>${label}</span><span>${Math.round(val)}%</span></div>
          <div style="height:6px;background:#21262d;border-radius:3px;overflow:hidden;"><div style="width:${Math.max(0, Math.min(100, val))}%;height:100%;background:${col};"></div></div>
        </div>`;
      inspectorEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
          <strong style="font-size:14px;color:#58a6ff;">🧑 ${guest.name}</strong>
          <button id="ty-insp-close" style="background:none;border:none;color:#8b949e;cursor:pointer;font-size:14px;">✕</button>
        </div>
        <div style="color:#c9d1d9;margin-bottom:6px;">Cash: <strong style="color:#3fb950;">$${guest.cash}</strong> • Status: <em>${guest.thought}</em></div>
        ${bar("Happiness", guest.happiness, "#f2cc60")}
        ${bar("Hunger", guest.hunger, "#f85149")}
        ${bar("Thirst", guest.thirst, "#58a6ff")}
        ${bar("Energy", guest.energy, "#3fb950")}
        ${bar("Thrill", guest.thrill, "#a371f7")}
      `;
      document.getElementById("ty-insp-close").onclick = () => {
        state.selectedGuestId = null;
        renderInspector();
      };
    }
  }

  // Speed & Zoom Buttons
  root.querySelectorAll("[data-spd]").forEach((btn) => {
    btn.onclick = () => {
      state.speed = Number(btn.dataset.spd);
      root.querySelectorAll("[data-spd]").forEach((b) => b.classList.toggle("active", Number(b.dataset.spd) === state.speed));
    };
  });
  document.getElementById("ty-zoom-in").onclick = () => {
    state.zoom = Math.min(2.0, state.zoom + 0.15);
  };
  document.getElementById("ty-zoom-out").onclick = () => {
    state.zoom = Math.max(0.45, state.zoom - 0.15);
  };
  document.getElementById("ty-3d-btn").onclick = (e) => {
    state.view3d = !state.view3d;
    e.currentTarget.classList.toggle("active", state.view3d);
  };

  function screenToWorld(sx, sy) {
    return {
      wx: (sx - canvas.width / 2) / state.zoom + state.camX,
      wy: (sy - canvas.height / 2) / state.zoom + state.camY,
    };
  }

  const keys = {};
  const onKeyDown = (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === "Escape") {
      state.tool = "select";
      renderBuildBar();
    } else if (e.key === " ") {
      state.speed = state.speed === 0 ? 1 : 0;
      root.querySelectorAll("[data-spd]").forEach((b) => b.classList.toggle("active", Number(b.dataset.spd) === state.speed));
    }
  };
  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };
  const onMouseDown = (e) => {
    if (e.button === 2 || e.button === 1) {
      state.panning = true;
      state.panStartX = e.clientX;
      state.panStartY = e.clientY;
      return;
    }
    if (e.button !== 0) return;
    const rect = canvas.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    const gx = Math.floor(wx / TILE);
    const gy = Math.floor(wy / TILE);

    if (state.tool === "select") {
      const clickedGuest = guests.find((g) => g.state !== "riding" && Math.hypot(g.x - wx, g.y - wy) <= 13);
      if (clickedGuest) {
        state.selectedGuestId = clickedGuest.id;
        state.selectedEntityId = null;
        renderInspector();
        return;
      }
      const ent = grid[gy]?.[gx] || null;
      state.selectedEntityId = ent ? ent.id : null;
      state.selectedGuestId = null;
      renderInspector();
      return;
    }
    if (state.tool === "bulldoze") {
      bulldozeAt(gx, gy);
      renderInspector();
      return;
    }
    placeStructure(state.tool, gx, gy, false);
  };
  const onMouseMove = (e) => {
    if (state.panning) {
      state.camX -= (e.clientX - state.panStartX) / state.zoom;
      state.camY -= (e.clientY - state.panStartY) / state.zoom;
      state.panStartX = e.clientX;
      state.panStartY = e.clientY;
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const { wx, wy } = screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
    state.hoverTile = { gx: Math.floor(wx / TILE), gy: Math.floor(wy / TILE) };
  };
  const onMouseUp = () => {
    state.panning = false;
  };
  const onWheel = (e) => {
    e.preventDefault();
    state.zoom = Math.max(0.45, Math.min(2.0, state.zoom - e.deltaY * 0.001));
  };
  const onContextMenu = (e) => e.preventDefault();
  const onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  onResize();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  canvas.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("contextmenu", onContextMenu);
  window.addEventListener("resize", onResize);

  const tySync = createPartyPlayerSync("tycoon");
  let cleanedUp = false;
  function cleanup(silent = false) {
    if (cleanedUp) return;
    cleanedUp = true;
    state.running = false;
    tySync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("resize", onResize);
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
    if (!silent) onBackToMenu();
  }
  exitBtn.onclick = () => cleanup(false);

  function updateSimulation(dt) {
    // Day / Upkeep Cycle
    state.dayTimer += dt;
    if (state.dayTimer >= 12) {
      state.dayTimer = 0;
      state.day += 1;
      const structUpkeep = entities.reduce((s, e) => s + Math.round((e.upkeep || 0) * 1.5), 0);
      const staffUpkeep = staff.reduce((s, st) => s + STAFF_DEFS[st.role].upkeep, 0);
      const totalUpkeep = structUpkeep + staffUpkeep;
      state.cash -= totalUpkeep;
      state.lastDayNet = state.dayIncome - totalUpkeep;
      state.dayIncome = 0;
    }

    updateRating();

    // Check Missions
    const curMission = MISSIONS[state.missionIdx];
    if (curMission && curMission.check()) {
      state.cash += curMission.reward;
      sfx.victory();
      addPopup(state.camX, state.camY - 40, `🎉 MISSION COMPLETE +$${curMission.reward}!`, "#f2cc60");
      state.missionIdx += 1;
      renderMissionBox();
    }

    // Guest Spawning based on Park Rating & Ad Blitz
    if (state.adTimer > 0) state.adTimer -= dt;
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      const baseInt = Math.max(0.7, 4.2 - (state.parkRating / 1000) * 3.3);
      state.spawnTimer = state.adTimer > 0 ? baseInt * 0.4 : baseInt;
      spawnGuest(false);
    }

    // VIP Guest Spawner
    state.vipTimer -= dt;
    if (state.vipTimer <= 0) {
      state.vipTimer = 45;
      if (state.parkRating >= 300) {
        spawnGuest(true);
        addPopup((ENTRANCE_X + 0.5) * TILE, ENTRANCE_Y * TILE, "👑 VIP ARRIVED!", "#f2cc60");
      }
    }

    // Floating Popups
    for (let i = popups.length - 1; i >= 0; i--) {
      popups[i].y -= 28 * dt;
      popups[i].life -= dt;
      if (popups[i].life <= 0) popups.splice(i, 1);
    }

    // Update Staff (Janitors, Mechanics, Mascots)
    for (const st of staff) {
      if (st.path.length > 0) {
        const nxt = st.path[0];
        const tx = (nxt.gx + 0.5) * TILE;
        const ty = (nxt.gy + 0.5) * TILE;
        const dx = tx - st.x;
        const dy = ty - st.y;
        const dist = Math.hypot(dx, dy);
        const spd = 92 * dt;
        if (dist <= spd) {
          st.x = tx;
          st.y = ty;
          st.gx = nxt.gx;
          st.gy = nxt.gy;
          st.path.shift();
        } else {
          st.x += (dx / dist) * spd;
          st.y += (dy / dist) * spd;
        }
      } else {
        if (st.role === "janitor") {
          for (let li = litter.length - 1; li >= 0; li--) {
            if (Math.hypot(litter[li].gx - st.gx, litter[li].gy - st.gy) <= 1.5) litter.splice(li, 1);
          }
          if (litter.length > 0) {
            const p = findPath(st.gx, st.gy, [{ gx: litter[0].gx, gy: litter[0].gy }]);
            if (p) { st.path = p; continue; }
          }
        } else if (st.role === "mechanic") {
          const brokenRide = entities.find((e) => e.cat === "ride" && e.broken);
          if (brokenRide) {
            const adj = getAdjacentWalkableTiles(brokenRide);
            if (adj.some((a) => a.gx === st.gx && a.gy === st.gy)) {
              brokenRide.broken = false;
              brokenRide.wear = 0;
              sfx.pickup();
              addPopup((brokenRide.gx + brokenRide.w / 2) * TILE, brokenRide.gy * TILE, "🔧 REPAIRED!", "#ffa657");
            } else {
              const p = findPath(st.gx, st.gy, adj);
              if (p) { st.path = p; continue; }
            }
          }
        } else if (st.role === "mascot") {
          for (const g of guests) {
            if (Math.hypot(g.x - st.x, g.y - st.y) <= TILE * 3) {
              g.happiness = Math.min(100, g.happiness + 4 * dt);
            }
          }
        }
        st.waitTimer -= dt;
        if (st.waitTimer <= 0) {
          st.waitTimer = 0.6;
          const nbs = [];
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (isWalkable(st.gx + dx, st.gy + dy)) nbs.push({ gx: st.gx + dx, gy: st.gy + dy });
          }
          if (nbs.length > 0) st.path = [nbs[Math.floor(Math.random() * nbs.length)]];
        }
      }
    }

    // Fountains boost nearby guest happiness
    const fountains = entities.filter((e) => e.type === "fountain");
    for (const f of fountains) {
      f.animPhase += dt * 2.5;
      for (const g of guests) {
        if (Math.hypot(g.gx - f.gx, g.gy - f.gy) <= 3) {
          g.happiness = Math.min(100, g.happiness + 2.5 * dt);
        }
      }
    }

    // Update Rides & Occasional Breakdowns
    for (const ent of entities) {
      if (ent.cat !== "ride") continue;
      if (!ent.broken) {
        ent.animPhase += dt * (ent.type === "coaster" ? 2.4 : 1.4);
        ent.wear += dt * 0.015;
        if (ent.riders.length > 0 && Math.random() < dt * 0.008 * (1 + ent.wear)) {
          ent.broken = true;
          for (const g of ent.riders) {
            g.state = "wandering";
            g.happiness = Math.max(0, g.happiness - 12);
          }
          ent.riders = [];
        }
        if (ent.riders.length > 0) {
          ent.rideTimer -= dt;
          if (ent.rideTimer <= 0) {
            for (const g of ent.riders) {
              g.state = "wandering";
              g.ridesRidden += 1;
              g.thrill = Math.min(100, g.thrill + ent.thrill);
              g.energy = Math.max(0, Math.min(100, g.energy - ent.energyCost));
              g.happiness = Math.min(100, g.happiness + 14);
              g.thought = "That was awesome!";
            }
            ent.riders = [];
          }
        }
      }
    }

    // Clean litter near trash bins
    const bins = entities.filter((e) => e.type === "bin");
    for (let i = litter.length - 1; i >= 0; i--) {
      if (bins.some((b) => Math.hypot(b.gx - litter[i].gx, b.gy - litter[i].gy) <= 4)) {
        litter.splice(i, 1);
      }
    }

    // Update Guests
    for (let i = guests.length - 1; i >= 0; i--) {
      const g = guests[i];
      g.age += dt;
      g.hunger = Math.max(0, g.hunger - dt * 1.45);
      g.thirst = Math.max(0, g.thirst - dt * 1.65);
      g.energy = Math.max(0, g.energy - dt * 0.9);
      g.thrill = Math.max(0, g.thrill - dt * 1.05);

      const avgNeed = (g.hunger + g.thirst + g.energy + g.thrill) / 4;
      const nearbyLitter = litter.some((l) => Math.hypot(l.gx - g.gx, l.gy - g.gy) <= 2);
      g.happiness = Math.max(0, Math.min(100, g.happiness + ((avgNeed - 48) * 0.08 - (nearbyLitter ? 1.4 : 0)) * dt));

      if (g.state === "riding") continue;

      if (g.path.length > 0) {
        const nextTile = g.path[0];
        const tx = (nextTile.gx + 0.5) * TILE;
        const ty = (nextTile.gy + 0.5) * TILE;
        const dx = tx - g.x;
        const dy = ty - g.y;
        const dist = Math.hypot(dx, dy);
        const spd = 76 * dt;
        if (dist <= spd) {
          g.x = tx;
          g.y = ty;
          g.gx = nextTile.gx;
          g.gy = nextTile.gy;
          g.path.shift();
        } else {
          g.x += (dx / dist) * spd;
          g.y += (dy / dist) * spd;
        }
      } else {
        if (g.state === "leaving") {
          if (g.isVip && g.ridesRidden >= 1 && g.happiness >= 65) {
            state.cash += 500;
            sfx.victory();
            addPopup(g.x, g.y - 12, "👑 VIP BONUS +$500!", "#f2cc60");
          }
          guests.splice(i, 1);
          if (state.selectedGuestId === g.id) state.selectedGuestId = null;
          continue;
        }
        if (g.state === "moving" && g.targetEntityId) {
          const target = entities.find((e) => e.id === g.targetEntityId);
          if (target && !target.broken && g.cash >= target.price) {
            if (target.cat === "ride") {
              if (target.riders.length < target.capacity) {
                g.cash -= target.price;
                state.cash += target.price;
                state.dayIncome += target.price;
                target.revenue += target.price;
                target.visitors += 1;
                addPopup((target.gx + target.w / 2) * TILE, target.gy * TILE, `+$${target.price}`);
                if (target.riders.length === 0) target.rideTimer = target.duration;
                target.riders.push(g);
                g.state = "riding";
                g.thought = `Riding ${target.name}!`;
              }
            } else {
              g.cash -= target.price;
              state.cash += target.price;
              state.dayIncome += target.price;
              target.revenue += target.price;
              target.visitors += 1;
              if (target.price > 0) addPopup(g.x, g.y - 10, `+$${target.price}`);
              if (target.type === "food") {
                g.hunger = Math.min(100, g.hunger + 65);
                if (Math.random() < 0.25 && !bins.some((b) => Math.hypot(b.gx - g.gx, b.gy - g.gy) <= 4)) {
                  litter.push({ gx: g.gx, gy: g.gy, x: g.x + (Math.random() - 0.5) * 14, y: g.y + (Math.random() - 0.5) * 14 });
                }
              } else if (target.type === "drink") {
                g.thirst = Math.min(100, g.thirst + 65);
              } else if (target.type === "restroom") {
                g.energy = Math.min(100, g.energy + 35);
              } else if (target.type === "bench") {
                g.energy = Math.min(100, g.energy + 20);
              } else if (target.type === "merch") {
                g.thrill = Math.min(100, g.thrill + 15);
                g.happiness = Math.min(100, g.happiness + 12);
              }
              g.happiness = Math.min(100, g.happiness + 8);
              g.state = "wandering";
              g.targetEntityId = null;
            }
          } else {
            g.state = "wandering";
            g.targetEntityId = null;
          }
        }
        g.waitTimer -= dt;
        if (g.waitTimer <= 0) {
          g.waitTimer = 0.5 + Math.random() * 0.6;
          chooseGuestGoal(g);
        }
      }
    }
  }

  function drawEntity(ent) {
    const px = ent.gx * TILE;
    const py = ent.gy * TILE;
    const pw = ent.w * TILE;
    const ph = ent.h * TILE;
    const cx = px + pw / 2;
    const cy = py + ph / 2;

    if (ent.type === "path") {
      ctx.fillStyle = "#6e7681";
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.strokeStyle = "#8b949e";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8);
      return;
    }
    if (ent.type === "entrance") {
      ctx.fillStyle = "#6e7681";
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = "#1f6feb";
      ctx.fillRect(px + 4, py + 8, TILE - 8, 16);
      ctx.fillStyle = "#f2cc60";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ENTRANCE", cx, py + 19);
      return;
    }
    if (ent.type === "bin") {
      ctx.fillStyle = "#6e7681";
      ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
      ctx.fillStyle = "#2ea043";
      ctx.beginPath();
      ctx.arc(cx, cy, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e6edf3";
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    }
    if (ent.type === "food" || ent.type === "drink" || ent.type === "restroom" || ent.type === "merch" || ent.type === "bench" || ent.type === "fountain") {
      if (ent.type === "bench") {
        ctx.fillStyle = "#6e7681";
        ctx.fillRect(px + 2, py + 2, TILE - 4, TILE - 4);
        ctx.fillStyle = "#9e6a3b";
        ctx.fillRect(px + 10, py + 18, TILE - 20, 12);
        return;
      }
      if (ent.type === "fountain") {
        ctx.fillStyle = "#30363d";
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1f6feb";
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
        const rPulse = 5 + ((ent.animPhase * 4) % 10);
        ctx.strokeStyle = "#79c0ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rPulse, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      ctx.fillStyle = "#21262d";
      ctx.fillRect(px + 4, py + 4, pw - 8, ph - 8);
      ctx.fillStyle = STRUCTURES[ent.type].color;
      ctx.fillRect(px + 6, py + 6, pw - 12, 16);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(
        ent.type === "food" ? "🍔 FOOD" : ent.type === "drink" ? "🥤 DRINK" : ent.type === "merch" ? "🎁 MERCH" : "🚻 WC",
        cx,
        cy + 12
      );
      return;
    }

    // Rides
    ctx.fillStyle = "#1c2128";
    ctx.fillRect(px + 3, py + 3, pw - 6, ph - 6);
    ctx.strokeStyle = ent.broken ? "#f85149" : STRUCTURES[ent.type].color;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(px + 3, py + 3, pw - 6, ph - 6);

    if (ent.type === "carousel") {
      const r = pw * 0.38;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ent.animPhase);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ctx.fillStyle = k % 2 === 0 ? "#f2cc60" : "#ff7b72";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, r, a, a + Math.PI / 3);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (ent.type === "ferris") {
      const r = pw * 0.4;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ent.animPhase * 0.7);
      ctx.strokeStyle = "#a371f7";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ctx.strokeStyle = "#d2a8ff";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
        ctx.fillStyle = k % 2 === 0 ? "#58a6ff" : "#f2cc60";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ent.type === "coaster") {
      const rx = pw * 0.38;
      const ry = ph * 0.34;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = "#8b949e";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#ff7b72";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let c = 0; c < 3; c++) {
        const a = ent.animPhase - c * 0.28;
        ctx.fillStyle = c === 0 ? "#f2cc60" : "#58a6ff";
        ctx.beginPath();
        ctx.arc(Math.cos(a) * rx, Math.sin(a) * ry, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (ent.type === "arcade") {
      ctx.fillStyle = "#39c5cf";
      ctx.fillRect(px + 8, py + 8, pw - 16, 12);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 9px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("🕹 ARCADE", cx, cy + 12);
    } else if (ent.type === "tower") {
      ctx.strokeStyle = "#8b949e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx, py + 6);
      ctx.lineTo(cx, py + ph - 6);
      ctx.stroke();
      const dropY = py + 12 + ((Math.sin(ent.animPhase * 1.8) + 1) * 0.5) * (ph - 24);
      ctx.fillStyle = "#ff7b72";
      ctx.fillRect(cx - 12, dropY - 5, 24, 10);
    } else if (ent.type === "haunted") {
      ctx.fillStyle = "#2d1b4e";
      ctx.fillRect(px + 10, py + 10, pw - 20, ph - 20);
      const glow = 0.5 + 0.5 * Math.sin(ent.animPhase * 2);
      ctx.fillStyle = `rgba(57, 211, 83, ${0.4 + glow * 0.6})`;
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 4, 5, 0, Math.PI * 2);
      ctx.arc(cx + 12, cy - 4, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#d2a8ff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("👻 HAUNTED", cx, py + ph - 14);
    }

    if (ent.broken) {
      ctx.fillStyle = "rgba(248,81,73,0.9)";
      ctx.fillRect(cx - 28, cy - 10, 56, 20);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚠ BROKEN", cx, cy + 4);
    }
  }

  function render() {
    ctx.fillStyle = "#0b1912";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(state.zoom, state.zoom);
    ctx.translate(-state.camX, -state.camY);

    // Grass Grid
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? "#245c34" : "#21532f";
        ctx.fillRect(x * TILE, y * TILE, TILE, TILE);
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= GRID_W; x++) {
      ctx.beginPath();
      ctx.moveTo(x * TILE, 0);
      ctx.lineTo(x * TILE, GRID_H * TILE);
      ctx.stroke();
    }
    for (let y = 0; y <= GRID_H; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * TILE);
      ctx.lineTo(GRID_W * TILE, y * TILE);
      ctx.stroke();
    }

    // Structures
    for (const ent of entities) {
      if (state.view3d && ent.type !== "path" && ent.type !== "entrance" && ent.type !== "bench") {
        const px = ent.gx * TILE;
        const py = ent.gy * TILE;
        const pw = ent.w * TILE;
        const ph = ent.h * TILE;
        const h3d = ent.type === "coaster" ? 22 : ent.type === "tower" ? 26 : ent.cat === "ride" ? 16 : 11;
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(px + 7, py + 7, pw - 6, ph - 6);
        ctx.fillStyle = "#11161f";
        ctx.fillRect(px + 3, py + ph - 4, pw - 6, h3d * 0.45);
        ctx.save();
        ctx.translate(0, -h3d * 0.45);
        drawEntity(ent);
        ctx.restore();
      } else {
        drawEntity(ent);
      }
    }

    // Litter
    for (const l of litter) {
      ctx.fillStyle = "#d29922";
      ctx.fillRect(l.x - 3, l.y - 3, 6, 6);
    }

    // Guests
    for (const g of guests) {
      if (g.state === "riding") continue;
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(g.x, g.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f5d0a9";
      ctx.beginPath();
      ctx.arc(g.x, g.y - 3, 4, 0, Math.PI * 2);
      ctx.fill();
      if (g.isVip) {
        ctx.fillStyle = "#f2cc60";
        ctx.font = "11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("👑", g.x, g.y - 10);
      }
      if (state.selectedGuestId === g.id) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(g.x, g.y, 11, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Staff
    for (const st of staff) {
      const def = STAFF_DEFS[st.role];
      ctx.fillStyle = def.color;
      ctx.beginPath();
      ctx.arc(st.x, st.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.font = "10px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(def.icon, st.x, st.y - 10);
    }

    // Floating Popups
    for (const p of popups) {
      ctx.globalAlpha = Math.max(0, p.life / 1.4);
      ctx.fillStyle = p.color;
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    }

    // Selected Entity Highlight
    if (state.selectedEntityId) {
      const sel = entities.find((e) => e.id === state.selectedEntityId);
      if (sel) {
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 3;
        ctx.strokeRect(sel.gx * TILE + 1, sel.gy * TILE + 1, sel.w * TILE - 2, sel.h * TILE - 2);
      }
    }

    // Remote Party Builders
    for (const rp of tySync.getRemotePlayers()) {
      if (!Number.isFinite(rp.x) || !Number.isFinite(rp.y)) continue;
      ctx.save();
      ctx.strokeStyle = "#56d364";
      ctx.lineWidth = 3;
      ctx.strokeRect(rp.x - 16, rp.y - 16, 32, 32);
      ctx.fillStyle = "rgba(13,17,23,0.85)";
      ctx.fillRect(rp.x - 42, rp.y - 38, 84, 18);
      ctx.fillStyle = "#56d364";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(rp.name || "Builder", rp.x, rp.y - 25);
      ctx.restore();
    }

    // Build Placement Ghost
    if (state.hoverTile && state.tool !== "select" && state.tool !== "bulldoze") {
      const def = STRUCTURES[state.tool];
      if (def) {
        const { gx, gy } = state.hoverTile;
        let canPlace = gx >= 0 && gy >= 0 && gx + def.w <= GRID_W && gy + def.h <= GRID_H && state.cash >= def.cost;
        if (canPlace) {
          for (let y = gy; y < gy + def.h; y++) {
            for (let x = gx; x < gx + def.w; x++) {
              if (grid[y][x] !== null) canPlace = false;
            }
          }
        }
        ctx.fillStyle = canPlace ? "rgba(63,185,80,0.35)" : "rgba(248,81,73,0.4)";
        ctx.fillRect(gx * TILE, gy * TILE, def.w * TILE, def.h * TILE);
        ctx.strokeStyle = canPlace ? "#3fb950" : "#f85149";
        ctx.lineWidth = 2;
        ctx.strokeRect(gx * TILE, gy * TILE, def.w * TILE, def.h * TILE);
      }
    }

    ctx.restore();
  }

  let prev = performance.now();
  let hudRefresh = 0;
  function loop(now) {
    if (!state.running) return;
    const realDt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    // Camera WASD Pan
    const panSpd = (450 / state.zoom) * realDt;
    if (keys["w"] || keys["arrowup"]) state.camY -= panSpd;
    if (keys["s"] || keys["arrowdown"]) state.camY += panSpd;
    if (keys["a"] || keys["arrowleft"]) state.camX -= panSpd;
    if (keys["d"] || keys["arrowright"]) state.camX += panSpd;

    if (state.speed > 0) {
      updateSimulation(realDt * state.speed);
    }

    const syncX = state.hoverTile ? state.hoverTile.gx * TILE + TILE / 2 : state.camX;
    const syncY = state.hoverTile ? state.hoverTile.gy * TILE + TILE / 2 : state.camY;
    tySync.sendState({ x: syncX, y: syncY });

    render();

    hudRefresh += realDt;
    if (hudRefresh >= 0.2) {
      hudRefresh = 0;
      cashEl.textContent = `$${state.cash.toLocaleString()}`;
      cashEl.style.color = state.cash >= 0 ? "#3fb950" : "#f85149";
      ratingEl.textContent = String(state.parkRating);
      guestsEl.textContent = String(guests.length);
      dayEl.textContent = String(state.day);
      netEl.textContent = `Last Day Net: ${state.lastDayNet >= 0 ? "+" : ""}$${state.lastDayNet}`;
      netEl.style.color = state.lastDayNet >= 0 ? "#3fb950" : "#f85149";
      if (state.selectedEntityId || state.selectedGuestId) renderInspector();
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return () => cleanup(true);
}
