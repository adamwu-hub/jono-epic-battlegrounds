import { sfx } from "./audio.js";
import { getPlayerProfile, createPartyPlayerSync, getPartyMembers, getRoomContext } from "./lobby.js";

const COLORS = [
  { name: "Red", hex: "#e63946" },
  { name: "Blue", hex: "#1d4ed8" },
  { name: "Green", hex: "#2a9d8f" },
  { name: "Pink", hex: "#f472b6" },
  { name: "Orange", hex: "#f97316" },
  { name: "Yellow", hex: "#eab308" },
  { name: "Cyan", hex: "#06b6d4" },
  { name: "Purple", hex: "#9333ea" },
  { name: "White", hex: "#e5e7eb" },
  { name: "Lime", hex: "#84cc16" },
];

const ROOMS = [
  { id: "cafeteria", name: "CAFETERIA", x: 750, y: 120, w: 460, h: 320, col: "#1e293b" },
  { id: "medbay", name: "MEDBAY", x: 340, y: 200, w: 280, h: 240, col: "#1b2838" },
  { id: "reactor", name: "REACTOR", x: 60, y: 420, w: 240, h: 360, col: "#251c2e" },
  { id: "electrical", name: "ELECTRICAL", x: 340, y: 660, w: 280, h: 280, col: "#2b2418" },
  { id: "storage", name: "STORAGE", x: 760, y: 680, w: 440, h: 320, col: "#242933" },
  { id: "admin", name: "ADMIN", x: 1260, y: 500, w: 260, h: 240, col: "#1d2d2a" },
  { id: "weapons", name: "WEAPONS", x: 1300, y: 140, w: 280, h: 260, col: "#232533" },
  { id: "nav", name: "NAVIGATION", x: 1640, y: 400, w: 260, h: 340, col: "#1b263b" },
  // Hallways connecting rooms
  { id: "h_med_caf", name: "", x: 620, y: 240, w: 130, h: 120, col: "#161e2b" },
  { id: "h_rea_med", name: "", x: 220, y: 280, w: 120, h: 160, col: "#161e2b" },
  { id: "h_rea_ele", name: "", x: 220, y: 720, w: 120, h: 120, col: "#161e2b" },
  { id: "h_ele_sto", name: "", x: 620, y: 760, w: 140, h: 120, col: "#161e2b" },
  { id: "h_caf_sto", name: "", x: 920, y: 440, w: 120, h: 240, col: "#161e2b" },
  { id: "h_caf_wep", name: "", x: 1210, y: 220, w: 90, h: 120, col: "#161e2b" },
  { id: "h_sto_adm", name: "", x: 1200, y: 620, w: 140, h: 100, col: "#161e2b" },
  { id: "h_wep_nav", name: "", x: 1540, y: 280, w: 140, h: 180, col: "#161e2b" },
  { id: "h_adm_nav", name: "", x: 1520, y: 540, w: 120, h: 110, col: "#161e2b" },
];

const VENTS = [
  { id: "v_med", x: 420, y: 270, to: "v_ele", room: "Medbay" },
  { id: "v_ele", x: 420, y: 840, to: "v_rea", room: "Electrical" },
  { id: "v_rea", x: 150, y: 560, to: "v_nav", room: "Reactor" },
  { id: "v_nav", x: 1780, y: 560, to: "v_med", room: "Navigation" },
];

const TASK_SPOTS = [
  { id: "t_card", name: "Admin: Swipe Card", x: 1380, y: 610 },
  { id: "t_wires", name: "Electrical: Fix Wires", x: 480, y: 740 },
  { id: "t_scan", name: "Medbay: Submit Scan", x: 480, y: 310 },
  { id: "t_asteroids", name: "Weapons: Clear Asteroids", x: 1440, y: 260 },
  { id: "t_reactor", name: "Reactor: Start Reactor", x: 160, y: 600 },
  { id: "t_nav", name: "Navigation: Chart Course", x: 1770, y: 500 },
  { id: "t_fuel", name: "Storage: Fuel Engines", x: 960, y: 860 },
];

export function startAmongUs({ onBackToMenu }) {
  const root = document.getElementById("among-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  if (!root) return;
  const amongSync = createPartyPlayerSync("among");

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud) hud.classList.add("hidden");
  root.classList.remove("hidden");

  root.innerHTML = `
    <canvas id="au-canvas" style="display:block;width:100%;height:100%;"></canvas>

    <!-- HUD -->
    <div id="au-hud" class="hidden" style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:flex-start;pointer-events:none;">
      <div style="display:flex;flex-direction:column;gap:6px;pointer-events:auto;">
        <div style="background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:10px;padding:8px 12px;color:#e6edf3;font-size:12px;">
          <div style="display:flex;justify-content:space-between;gap:14px;align-items:center;">
            <strong id="au-role-badge" style="font-size:14px;">CREWMATE</strong>
            <span id="au-sabotage-badge" class="hidden" style="color:#ff7b72;font-weight:800;">⚠ LIGHTS SABOTAGED! (Fix in Electrical)</span>
          </div>
          <div style="margin-top:6px;">
            <div style="font-size:11px;color:#8b949e;margin-bottom:3px;">TASK PROGRESS</div>
            <div style="width:220px;height:10px;background:#21262d;border-radius:5px;overflow:hidden;">
              <div id="au-task-fill" style="width:0%;height:100%;background:#56d364;transition:width 0.2s;"></div>
            </div>
          </div>
          <div id="au-task-list" style="margin-top:6px;font-size:11px;color:#c9d1d9;"></div>
        </div>
      </div>

      <div style="display:flex;gap:8px;align-items:center;pointer-events:auto;">
        <canvas id="au-minimap" width="180" height="115" style="background:rgba(13,17,23,0.85);border:1px solid #30363d;border-radius:8px;"></canvas>
        <button id="au-exit-btn" class="secondary-btn" style="margin:0;padding:7px 12px;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>

    <!-- Action Buttons Bottom-Right -->
    <div id="au-actions" class="hidden" style="position:absolute;bottom:16px;right:16px;display:flex;gap:8px;">
      <button id="au-use-btn" class="primary-btn" style="margin:0;padding:10px 16px;background:#238636;">[E] USE / TASK</button>
      <button id="au-report-btn" class="primary-btn" style="margin:0;padding:10px 16px;background:#d29922;color:#0b0e14;">[R] REPORT</button>
      <button id="au-kill-btn" class="primary-btn hidden" style="margin:0;padding:10px 16px;background:#da3633;">[K] KILL</button>
      <button id="au-vent-btn" class="primary-btn hidden" style="margin:0;padding:10px 16px;background:#6e7681;">[V] VENT</button>
      <button id="au-sab-btn" class="primary-btn hidden" style="margin:0;padding:10px 16px;background:#f85149;">[Q] SABOTAGE</button>
    </div>

    <!-- Role Selection Lobby -->
    <div id="au-lobby" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.88);">
      <div class="panel" style="max-width:460px;">
        <h2 style="color:#ff7b72;font-size:24px;margin-bottom:6px;">🚀 AMONG US</h2>
        <p style="color:#8b949e;font-size:13px;margin-bottom:14px;">10 Players aboard The Skeld! Complete tasks as Crewmate or eliminate everyone as Impostor.</p>
        <div style="display:flex;gap:8px;justify-content:center;margin-bottom:16px;">
          <button data-role="random" class="tab-btn active">🎲 Random</button>
          <button data-role="crew" class="tab-btn">👨‍🚀 Crewmate</button>
          <button data-role="impostor" class="tab-btn">🔪 Impostor</button>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="au-start-btn" class="primary-btn" style="margin:0;flex:1;">START MATCH</button>
          <button id="au-lobby-exit" class="secondary-btn" style="margin:0;">BACK</button>
        </div>
      </div>
    </div>

    <!-- Meeting / Voting Modal -->
    <div id="au-meeting" class="hidden" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.88);z-index:30;">
      <div class="panel" style="max-width:640px;width:94%;text-align:left;">
        <h2 id="au-meet-title" style="color:#f2cc60;margin-bottom:4px;">🚨 EMERGENCY MEETING!</h2>
        <div id="au-meet-chat" style="background:#0d1117;border:1px solid #30363d;border-radius:8px;padding:8px;height:135px;overflow-y:auto;font-size:12px;margin-bottom:8px;display:flex;flex-direction:column;gap:4px;"></div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input id="au-chat-input" type="text" maxlength="120" placeholder="Discuss who is sus (e.g. 'Red is sus', 'Where?', 'Skip')..." style="flex:1;padding:7px 10px;border-radius:7px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:12px;" />
          <button id="au-chat-send" type="button" class="mini-btn" style="background:#1f6feb;color:#fff;border-color:#1f6feb;padding:7px 14px;font-weight:800;">SEND</button>
        </div>
        <div id="au-vote-grid" style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px;"></div>
        <button id="au-skip-vote" class="secondary-btn" style="margin:0;width:100%;">SKIP VOTE</button>
      </div>
    </div>

    <!-- Task Mini-Game Modal -->
    <div id="au-task-modal" class="hidden" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.82);z-index:32;">
      <div class="panel" style="max-width:380px;width:92%;">
        <h3 id="au-task-title" style="color:#f2cc60;margin-bottom:6px;">TASK</h3>
        <p id="au-task-sub" style="color:#8b949e;font-size:12px;margin-bottom:12px;">Click the numbers in order 1 → 6 to complete!</p>
        <div id="au-task-grid" style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px;"></div>
        <button id="au-task-cancel" class="secondary-btn" style="margin:0;width:100%;">CANCEL</button>
      </div>
    </div>

    <!-- Clear Death Notice Modal -->
    <div id="au-death-modal" class="hidden" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(120,10,10,0.68);z-index:33;">
      <div class="panel" style="max-width:420px;border:2px solid #ff7b72;">
        <h2 style="color:#ff7b72;font-size:24px;">💀 YOU WERE KILLED!</h2>
        <p id="au-death-sub" style="color:#e6edf3;margin:8px 0 14px;">The Impostor eliminated you! You are now a Ghost—you can still finish tasks or watch.</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="au-ghost-btn" class="primary-btn" style="margin:0;">👻 WATCH AS GHOST</button>
          <button id="au-death-exit" class="secondary-btn" style="margin:0;">MAIN MENU</button>
        </div>
      </div>
    </div>

    <!-- Game Over Modal -->
    <div id="au-gameover" class="hidden" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,11,16,0.88);z-index:35;">
      <div class="panel" style="max-width:420px;">
        <h2 id="au-end-title" style="font-size:24px;">VICTORY!</h2>
        <p id="au-end-sub" style="color:#c9d1d9;margin:8px 0 16px;"></p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button id="au-again-btn" class="primary-btn" style="margin:0;">PLAY AGAIN</button>
          <button id="au-end-exit" class="secondary-btn" style="margin:0;">MAIN MENU</button>
        </div>
      </div>
    </div>
  `;

  const canvas = document.getElementById("au-canvas");
  const ctx = canvas.getContext("2d");
  const minimap = document.getElementById("au-minimap");
  const mctx = minimap.getContext("2d");
  const hudEl = document.getElementById("au-hud");
  const actionsEl = document.getElementById("au-actions");
  const lobbyEl = document.getElementById("au-lobby");
  const meetingEl = document.getElementById("au-meeting");
  const gameoverEl = document.getElementById("au-gameover");
  const roleBadgeEl = document.getElementById("au-role-badge");
  const sabBadgeEl = document.getElementById("au-sabotage-badge");
  const taskFillEl = document.getElementById("au-task-fill");
  const taskListEl = document.getElementById("au-task-list");

  const useBtn = document.getElementById("au-use-btn");
  const reportBtn = document.getElementById("au-report-btn");
  const killBtn = document.getElementById("au-kill-btn");
  const ventBtn = document.getElementById("au-vent-btn");
  const sabBtn = document.getElementById("au-sab-btn");

  let chosenRolePref = "random";
  let running = true;
  let phase = "lobby"; // 'lobby' | 'playing' | 'meeting' | 'ended'
  let actors = [];
  let bodies = [];
  let myTasks = [];
  let totalCrewTasks = 0;
  let completedTasks = 0;
  let killCooldown = 10;
  let sabCooldown = 15;
  let emergencyCooldown = 22;
  let lightsSabotaged = false;
  let meetingSuspicions = new Map();
  let lastBodyRoom = null;
  let sightingTimer = 0;
  let myIdx = 0;
  const roomCtx = getRoomContext();
  const isGuest = Boolean(roomCtx && !roomCtx.isHost);
  const myName = getPlayerProfile().username || "You";
  const auChan = roomCtx && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(`eb_among_room_${roomCtx.roomId}`) : null;
  let remoteVotes = new Map();
  let meetChatLog = [];
  let lastAppliedChatLen = 0;
  let currentMeetTitle = "";
  let currentEndInfo = null;

  function getMe() {
    return actors[myIdx] || actors[0];
  }

  function sendGuestAction(act) {
    if (!roomCtx || !isGuest) return;
    if (auChan) {
      try { auChan.postMessage({ type: "au_act", act }); } catch {}
    }
    fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "action", action: act }),
    }).catch(() => {});
  }

  function broadcastAuState() {
    if (!roomCtx || !roomCtx.isHost || actors.length === 0) return;
    const payload = {
      phase,
      actors: actors.map((a) => ({
        id: a.id, name: a.name, color: a.color, colorName: a.colorName,
        isRemote: Boolean(a.isRemote), role: a.role, alive: a.alive, x: a.x, y: a.y, lastRoom: a.lastRoom,
      })),
      bodies,
      lightsSabotaged,
      completedTasks,
      totalCrewTasks,
      meetTitle: currentMeetTitle,
      meetChatLog,
      endInfo: currentEndInfo,
    };
    if (auChan) {
      try { auChan.postMessage({ type: "au_state", state: payload }); } catch {}
    }
    fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "state", state: { auState: payload } }),
    }).catch(() => {});
  }

  root.querySelectorAll("[data-role]").forEach((btn) => {
    btn.onclick = () => {
      chosenRolePref = btn.dataset.role;
      root.querySelectorAll("[data-role]").forEach((b) => b.classList.toggle("active", b.dataset.role === chosenRolePref));
    };
  });

  function getRoomAt(x, y) {
    const exact = ROOMS.find((rm) => x >= rm.x && x <= rm.x + rm.w && y >= rm.y && y <= rm.y + rm.h);
    if (exact) return exact;
    let best = ROOMS[0];
    let bestDist = Infinity;
    for (const rm of ROOMS) {
      const cx = Math.max(rm.x, Math.min(x, rm.x + rm.w));
      const cy = Math.max(rm.y, Math.min(y, rm.y + rm.h));
      const d = Math.hypot(x - cx, y - cy);
      if (d < bestDist) {
        bestDist = d;
        best = rm;
      }
    }
    return best;
  }

  function findWaypointPath(fromX, fromY, destRoom) {
    const startRoom = getRoomAt(fromX, fromY);
    if (startRoom.id === destRoom.id) {
      return [{ x: destRoom.x + 30 + Math.random() * Math.max(20, destRoom.w - 60), y: destRoom.y + 30 + Math.random() * Math.max(20, destRoom.h - 60) }];
    }
    const queue = [[startRoom]];
    const visited = new Set([startRoom.id]);
    let roomChain = null;
    while (queue.length > 0) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      if (cur.id === destRoom.id) { roomChain = path; break; }
      for (const nxt of ROOMS) {
        if (visited.has(nxt.id)) continue;
        const ox1 = Math.max(cur.x, nxt.x);
        const ox2 = Math.min(cur.x + cur.w, nxt.x + nxt.w);
        const oy1 = Math.max(cur.y, nxt.y);
        const oy2 = Math.min(cur.y + cur.h, nxt.y + nxt.h);
        const touchesVert = ox2 - ox1 >= -2 && oy2 - oy1 >= 20;
        const touchesHoriz = oy2 - oy1 >= -2 && ox2 - ox1 >= 20;
        if (touchesVert || touchesHoriz) {
          visited.add(nxt.id);
          queue.push([...path, nxt]);
        }
      }
    }
    if (!roomChain) return [{ x: startRoom.x + startRoom.w / 2, y: startRoom.y + startRoom.h / 2 }];
    const pts = [{ x: startRoom.x + startRoom.w / 2, y: startRoom.y + startRoom.h / 2 }];
    for (let i = 0; i < roomChain.length - 1; i++) {
      const a = roomChain[i];
      const b = roomChain[i + 1];
      const ox1 = Math.max(a.x, b.x);
      const ox2 = Math.min(a.x + a.w, b.x + b.w);
      const oy1 = Math.max(a.y, b.y);
      const oy2 = Math.min(a.y + a.h, b.y + b.h);
      const doorX = ox1 <= ox2 ? (ox1 + ox2) / 2 : Math.abs(a.x + a.w - b.x) < Math.abs(b.x + b.w - a.x) ? b.x : a.x;
      const doorY = oy1 <= oy2 ? (oy1 + oy2) / 2 : Math.abs(a.y + a.h - b.y) < Math.abs(b.y + b.h - a.y) ? b.y : a.y;
      pts.push({ x: doorX, y: doorY });
      pts.push({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    }
    pts.push({ x: destRoom.x + 30 + Math.random() * Math.max(20, destRoom.w - 60), y: destRoom.y + 30 + Math.random() * Math.max(20, destRoom.h - 60) });
    return pts;
  }

  function isInsideWalkable(x, y) {
    return ROOMS.some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
  }

  function getRoomName(x, y) {
    const r = ROOMS.find((rm) => rm.name && x >= rm.x && x <= rm.x + rm.w && y >= rm.y && y <= rm.y + rm.h);
    return r ? r.name : "HALLWAY";
  }

  function startMatch() {
    phase = "playing";
    lobbyEl.classList.add("hidden");
    gameoverEl.classList.add("hidden");
    meetingEl.classList.add("hidden");
    hudEl.classList.remove("hidden");
    actionsEl.classList.remove("hidden");

    bodies = [];
    lightsSabotaged = false;
    killCooldown = 10;
    sabCooldown = 12;
    emergencyCooldown = 22;

    const partyMems = !isGuest ? getPartyMembers() : [];
    const totalHumans = 1 + partyMems.length;
    const impIdx =
      chosenRolePref === "impostor" ? 0 :
      chosenRolePref === "crew" ? (totalHumans < 10 ? totalHumans + Math.floor(Math.random() * (10 - totalHumans)) : 1 + Math.floor(Math.random() * 9)) :
      Math.floor(Math.random() * 10);

    actors = COLORS.map((c, idx) => {
      const ang = (idx / 10) * Math.PI * 2;
      const sx = 980 + Math.cos(ang) * 95;
      const sy = 280 + Math.sin(ang) * 75;
      const role = idx === impIdx ? "impostor" : "crew";
      const pm = idx > 0 && idx <= partyMems.length ? partyMems[idx - 1] : null;
      return {
        id: idx,
        name: idx === 0 ? myName : pm ? pm.username : c.name,
        color: c.hex,
        colorName: c.name,
        isPlayer: idx === 0,
        isRemote: Boolean(pm),
        role,
        alive: true,
        x: sx,
        y: sy,
        targetX: sx,
        targetY: sy,
        waitTimer: Math.random() * 1.5,
        aiKillCd: 12 + Math.random() * 8,
        lastRoom: "CAFETERIA",
        sightings: [],
      };
    });
    myIdx = 0;
    currentEndInfo = null;
    meetChatLog = [];
    lastAppliedChatLen = 0;

    const shuffledTasks = [...TASK_SPOTS].sort(() => Math.random() - 0.5).slice(0, 5);
    myTasks = shuffledTasks.map((t) => ({ ...t, done: false }));
    totalCrewTasks = 9 * 4;
    completedTasks = 0;

    const me = actors[0];
    const isImp = me.role === "impostor";
    roleBadgeEl.textContent = isImp ? "🔪 IMPOSTOR" : "👨‍🚀 CREWMATE";
    roleBadgeEl.style.color = isImp ? "#ff7b72" : "#58a6ff";
    killBtn.classList.toggle("hidden", !isImp);
    ventBtn.classList.toggle("hidden", !isImp);
    sabBtn.classList.toggle("hidden", !isImp);
    renderTaskHud();
    sfx.pickup();
    broadcastAuState();
  }

  function renderTaskHud() {
    const pct = Math.min(100, Math.round((completedTasks / totalCrewTasks) * 100));
    taskFillEl.style.width = `${pct}%`;
    sabBadgeEl.classList.toggle("hidden", !lightsSabotaged);
    taskListEl.innerHTML = myTasks
      .map((t) => `<div style="color:${t.done ? "#56d364" : "#c9d1d9"};">${t.done ? "✔" : "•"} ${t.name}</div>`)
      .join("");
  }

  function checkWinConditions() {
    if (phase === "ended" || isGuest) return;
    const aliveCrew = actors.filter((a) => a.alive && a.role === "crew").length;
    const aliveImp = actors.filter((a) => a.alive && a.role === "impostor").length;
    const me = getMe();

    if (aliveImp === 0 || completedTasks >= totalCrewTasks) {
      endMatch("crew", completedTasks >= totalCrewTasks ? "All Tasks Completed!" : "Impostor Ejected!");
    } else if (aliveImp >= aliveCrew) {
      endMatch("impostor", "Impostor Outnumbered the Crew!");
    } else if (!me.alive && phase === "playing") {
      // Player can watch or we still let game run; if player died as crewmate, let them know
    }
  }

  function endMatch(winner, reason) {
    phase = "ended";
    const me = getMe();
    const iWon = me.role === winner;
    const titleEl = document.getElementById("au-end-title");
    const subEl = document.getElementById("au-end-sub");
    titleEl.textContent = iWon ? "🏆 VICTORY!" : "💀 DEFEAT!";
    titleEl.style.color = iWon ? "#56d364" : "#ff7b72";
    const imp = actors.find((a) => a.role === "impostor");
    subEl.textContent = `${reason} (Impostor was ${imp ? imp.name : "?"})`;
    currentEndInfo = { winner, reason, impName: imp ? imp.name : "?" };
    gameoverEl.classList.remove("hidden");
    if (iWon) sfx.victory();
    else sfx.kill();
    broadcastAuState();
  }

  function appendMeetChat(senderName, color, text) {
    const chatEl = document.getElementById("au-meet-chat");
    if (!chatEl) return;
    const line = document.createElement("div");
    const strong = document.createElement("strong");
    strong.style.color = color || "#e6edf3";
    strong.textContent = `${senderName}: `;
    const span = document.createElement("span");
    span.textContent = text;
    line.append(strong, span);
    chatEl.appendChild(line);
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function handleMeetingChatSubmit() {
    if (phase !== "meeting") return;
    const inputEl = document.getElementById("au-chat-input");
    if (!inputEl) return;
    const raw = inputEl.value.trim();
    if (!raw) return;
    inputEl.value = "";
    const me = actors[0];
    appendMeetChat(me ? me.name : "You", me ? me.color : "#58a6ff", raw);

    const lower = raw.toLowerCase();
    const aliveBots = actors.filter((a) => !a.isPlayer && a.alive);
    if (aliveBots.length === 0) return;

    const mentioned = actors.find(
      (a) =>
        !a.isPlayer &&
        (lower.includes(a.name.toLowerCase()) || (a.colorName && lower.includes(a.colorName.toLowerCase())))
    );
    const mentionedRoom = ROOMS.find((rm) => rm.name && lower.includes(rm.name.toLowerCase().slice(0, 5)));
    const isAccusation = /\b(sus|impostor|imp|vent|vented|kill|killed|vote|lying|lie|fake|chase|chasing|self)\b/.test(lower);
    const isClear = /\b(safe|clean|clear|innocent|trust|good|vouch)\b/.test(lower);
    const isWhere = /\b(where|body|report)\b/.test(lower);
    const isWho = /\b(who|proof|why|idea|ideas|think|lead)\b/.test(lower);
    const isSkip = /\b(skip)\b/.test(lower);

    if (mentioned && isAccusation) {
      meetingSuspicions.set(mentioned.id, (meetingSuspicions.get(mentioned.id) || 0) + 3);
      if (mentioned.alive) {
        const witness = aliveBots.find((b) => b.id !== mentioned.id && b.sightings?.some((s) => s.id === mentioned.id));
        const defense =
          mentioned.role === "impostor"
            ? `No way! I was in ${mentioned.lastRoom} doing tasks. Why are you framing me?`
            : witness
            ? `Wait no! I'm crew—${witness.name} literally saw me in ${mentioned.lastRoom}!`
            : `Not me! I was in ${mentioned.lastRoom} the whole round.`;
        setTimeout(() => {
          if (phase === "meeting" && mentioned.alive) appendMeetChat(mentioned.name, mentioned.color, defense);
        }, 320);
      }
      const others = aliveBots.filter((b) => b.id !== mentioned.id);
      if (others.length > 0) {
        const sawMentioned = others.find((b) => b.sightings?.some((s) => s.id === mentioned.id));
        const responder = sawMentioned || others[Math.floor(Math.random() * others.length)];
        const sighting = responder.sightings?.find((s) => s.id === mentioned.id);
        let reply;
        if (sighting && lastBodyRoom && sighting.room === lastBodyRoom) {
          meetingSuspicions.set(mentioned.id, (meetingSuspicions.get(mentioned.id) || 0) + 2);
          reply = `Wait... I actually saw ${mentioned.name} near ${lastBodyRoom} where the body was! Voting ${mentioned.name}.`;
        } else if (sighting && sighting.room !== lastBodyRoom) {
          reply = `Hold on, I saw ${mentioned.name} over in ${sighting.room} earlier. Are you sure?`;
        } else if (Math.random() < 0.55) {
          meetingSuspicions.set(mentioned.id, (meetingSuspicions.get(mentioned.id) || 0) + 2);
          reply = `I didn't see ${mentioned.name} anywhere near tasks, I'll trust ${me ? me.name : "you"} and vote ${mentioned.name}.`;
        } else {
          reply = `Any actual proof on ${mentioned.name}? I don't want to eject a crewmate.`;
        }
        setTimeout(() => {
          if (phase === "meeting" && responder.alive) appendMeetChat(responder.name, responder.color, reply);
        }, 720);
      }
    } else if (mentioned && isClear) {
      meetingSuspicions.set(mentioned.id, Math.max(0, (meetingSuspicions.get(mentioned.id) || 0) - 2));
      const responder = aliveBots.find((b) => b.id !== mentioned.id) || aliveBots[0];
      setTimeout(() => {
        if (phase === "meeting" && responder.alive) {
          appendMeetChat(responder.name, responder.color, `Got it, I'll cross ${mentioned.name} off my sus list.`);
        }
      }, 420);
    } else if (mentionedRoom && /\b(i was|was in|im in|i'm in)\b/.test(lower)) {
      const sawMe = aliveBots.find((b) => b.sightings?.some((s) => s.id === 0 && s.room === mentionedRoom.name));
      const responder = sawMe || aliveBots[Math.floor(Math.random() * aliveBots.length)];
      const reply = sawMe
        ? `Yep, I can vouch! I saw you in ${mentionedRoom.name}.`
        : `Hmm, I passed near ${responder.lastRoom}, didn't see you in ${mentionedRoom.name}.`;
      setTimeout(() => {
        if (phase === "meeting" && responder.alive) appendMeetChat(responder.name, responder.color, reply);
      }, 450);
    } else if (isWhere) {
      if (lastBodyRoom) {
        const responder = aliveBots[0];
        setTimeout(() => {
          if (phase === "meeting" && responder.alive) {
            appendMeetChat(responder.name, responder.color, `Body was found in ${lastBodyRoom}!`);
          }
        }, 280);
      }
      const picks = [...aliveBots].sort(() => Math.random() - 0.5).slice(0, 2);
      picks.forEach((b, idx) => {
        const lastSeen = b.sightings?.[b.sightings.length - 1];
        const msg = lastSeen
          ? `I was in ${b.lastRoom} — I passed ${lastSeen.name} in ${lastSeen.room}.`
          : `I was alone doing tasks in ${b.lastRoom}.`;
        setTimeout(() => {
          if (phase === "meeting" && b.alive) appendMeetChat(b.name, b.color, msg);
        }, 520 + idx * 360);
      });
    } else if (isWho) {
      const suspectBot = aliveBots.find((b) => lastBodyRoom && b.sightings?.some((s) => s.room === lastBodyRoom));
      const responder = suspectBot || aliveBots[Math.floor(Math.random() * aliveBots.length)];
      const lastSeen = responder.sightings?.[responder.sightings.length - 1];
      const msg =
        suspectBot && lastSeen
          ? `I saw ${lastSeen.name} near ${lastBodyRoom} before the meeting, seems kinda sus.`
          : lastSeen
          ? `Only person I saw recently was ${lastSeen.name} in ${lastSeen.room}.`
          : `No solid proof yet—maybe check who was near ${lastBodyRoom || "Electrical"}?`;
      setTimeout(() => {
        if (phase === "meeting" && responder.alive) appendMeetChat(responder.name, responder.color, msg);
      }, 420);
    } else if (isSkip) {
      meetingSuspicions.set("skip", (meetingSuspicions.get("skip") || 0) + 2);
      const responder = aliveBots[Math.floor(Math.random() * aliveBots.length)];
      setTimeout(() => {
        if (phase === "meeting" && responder.alive) {
          appendMeetChat(responder.name, responder.color, `Agreed, skipping for now until we catch someone.`);
        }
      }, 400);
    } else {
      const responder = aliveBots[Math.floor(Math.random() * aliveBots.length)];
      const lastSeen = responder.sightings?.[responder.sightings.length - 1];
      const generic = [
        lastSeen ? `I was in ${responder.lastRoom} and saw ${lastSeen.name} nearby.` : `I was in ${responder.lastRoom}, didn't see anyone.`,
        lastBodyRoom ? `Anyone near ${lastBodyRoom} before the report?` : `Stick together in pairs so the impostor can't pick us off!`,
        `Who do we think is acting sus?`,
      ];
      setTimeout(() => {
        if (phase === "meeting" && responder.alive) {
          appendMeetChat(responder.name, responder.color, generic[Math.floor(Math.random() * generic.length)]);
        }
      }, 420);
    }
  }

  function startMeeting(titleText, bodyRoom = null) {
    if (phase !== "playing") return;
    phase = "meeting";
    lastBodyRoom = bodyRoom;
    bodies = [];
    meetingSuspicions = new Map();
    remoteVotes = new Map();
    currentMeetTitle = titleText;
    meetChatLog = [];
    lastAppliedChatLen = 0;
    sfx.bossRoar();
    document.getElementById("au-meet-title").textContent = titleText;
    const chatEl = document.getElementById("au-meet-chat");
    const voteGrid = document.getElementById("au-vote-grid");
    chatEl.innerHTML = "";

    const aliveNames = actors.filter((a) => a.alive && !a.isPlayer && !a.isRemote);
    for (const a of actors) {
      if (!a.alive || a.isPlayer || a.isRemote) continue;
      let msg;
      if (a.role === "impostor") {
        const alibiLines = [
          `I was in ${a.lastRoom} doing tasks, definitely not me!`,
          `Where was the body? I was in ${a.lastRoom}.`,
          `Everyone check ${a.lastRoom}, I was just there.`,
        ];
        msg = alibiLines[Math.floor(Math.random() * alibiLines.length)];
      } else {
        const randOther = aliveNames.filter((x) => x.id !== a.id);
        const randomPeer = randOther.length > 0 ? randOther[Math.floor(Math.random() * randOther.length)] : null;
        const crewLines = [
          `I was doing tasks in ${a.lastRoom}.`,
          `Did anyone see who was near ${a.lastRoom}?`,
          randomPeer ? `I passed ${randomPeer.name} earlier, not sure if they're safe.` : `Staying with the group after this.`,
        ];
        msg = crewLines[Math.floor(Math.random() * crewLines.length)];
      }
      meetChatLog.push({ sender: a.name, color: a.color, text: msg });
      appendMeetChat(a.name, a.color, msg);
    }

    const chatInput = document.getElementById("au-chat-input");
    const chatSend = document.getElementById("au-chat-send");
    if (chatInput) {
      chatInput.value = "";
      chatInput.onkeydown = (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          if (isGuest) {
            const txt = chatInput.value.trim();
            if (!txt) return;
            chatInput.value = "";
            sendGuestAction({ kind: "chat", name: myName, text: txt });
          } else {
            handleMeetingChatSubmit();
          }
        }
      };
    }
    if (chatSend) {
      chatSend.onclick = () => {
        if (isGuest && chatInput) {
          const txt = chatInput.value.trim();
          if (!txt) return;
          chatInput.value = "";
          sendGuestAction({ kind: "chat", name: myName, text: txt });
        } else {
          handleMeetingChatSubmit();
        }
      };
    }

    const me = getMe();
    voteGrid.innerHTML = "";
    for (const a of actors) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.disabled = !a.alive || !me.alive;
      btn.style.cssText = `padding:8px 10px;border-radius:8px;border:1px solid ${a.alive ? a.color : "#30363d"};background:#161b22;color:#e6edf3;cursor:${a.alive ? "pointer" : "not-allowed"};opacity:${a.alive ? 1 : 0.4};text-align:left;font-size:12px;font-weight:700;`;
      btn.textContent = `${a.alive ? "●" : "💀"} ${a.name}`;
      btn.onclick = () => {
        if (isGuest) {
          sendGuestAction({ kind: "vote", name: myName, targetId: a.id });
          voteGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
          document.getElementById("au-skip-vote").disabled = true;
          appendMeetChat("System", "#79c0ff", `You voted for ${a.name}. Waiting for host...`);
        } else {
          resolveMeeting(a);
        }
      };
      voteGrid.appendChild(btn);
    }
    const skipBtn = document.getElementById("au-skip-vote");
    skipBtn.disabled = !me.alive;
    skipBtn.textContent = "SKIP VOTE";
    skipBtn.style.background = "";
    skipBtn.onclick = () => {
      if (isGuest) {
        sendGuestAction({ kind: "vote", name: myName, targetId: null });
        voteGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
        skipBtn.disabled = true;
        appendMeetChat("System", "#79c0ff", "You skipped vote. Waiting for host...");
      } else {
        resolveMeeting(null);
      }
    };
    meetingEl.classList.remove("hidden");
    broadcastAuState();
  }

  function resolveMeeting(playerVoteTarget) {
    const votesByTarget = new Map();
    const skipVoters = [];
    const alive = actors.filter((a) => a.alive);

    if (actors[0].alive) {
      if (playerVoteTarget) {
        votesByTarget.set(playerVoteTarget.id, [actors[0]]);
      } else {
        skipVoters.push(actors[0]);
      }
    }

    let topSusId = null;
    let topSusScore = 0;
    for (const [id, sc] of meetingSuspicions.entries()) {
      if (id === "skip") continue;
      const target = alive.find((p) => p.id === id);
      if (target && sc > topSusScore) {
        topSusScore = sc;
        topSusId = id;
      }
    }
    const skipBias = (meetingSuspicions.get("skip") || 0) >= 2 ? 0.55 : 0.35;

    for (const a of alive) {
      if (a.isPlayer) continue;
      if (a.isRemote) {
        if (remoteVotes.has(a.id)) {
          const tid = remoteVotes.get(a.id);
          if (tid === null || tid === undefined) {
            skipVoters.push(a);
          } else {
            const list = votesByTarget.get(tid) || [];
            list.push(a);
            votesByTarget.set(tid, list);
          }
        } else {
          skipVoters.push(a);
        }
        continue;
      }
      if (Math.random() < skipBias && topSusScore < 3) {
        skipVoters.push(a);
        continue;
      }
      let pick = null;
      if (topSusId && topSusId !== a.id && Math.random() < 0.65) {
        pick = alive.find((p) => p.id === topSusId) || null;
      } else if (Math.random() < 0.35) {
        skipVoters.push(a);
        continue;
      } else {
        const pool = alive.filter((p) => p !== a);
        pick = pool[Math.floor(Math.random() * pool.length)];
      }
      if (pick) {
        const list = votesByTarget.get(pick.id) || [];
        list.push(a);
        votesByTarget.set(pick.id, list);
      }
    }

    let topId = null;
    let topVotes = 0;
    let tie = false;
    for (const [id, list] of votesByTarget.entries()) {
      if (list.length > topVotes) {
        topVotes = list.length;
        topId = id;
        tie = false;
      } else if (list.length === topVotes) {
        tie = true;
      }
    }

    let ejected = null;
    if (!tie && topId !== null && topVotes > skipVoters.length) {
      ejected = actors.find((a) => a.id === topId) || null;
      if (ejected) ejected.alive = false;
    }

    // Show full voting results in the meeting modal!
    const voteGrid = document.getElementById("au-vote-grid");
    voteGrid.innerHTML = "";
    for (const a of actors) {
      const voters = votesByTarget.get(a.id) || [];
      const row = document.createElement("div");
      const wasEjected = ejected && ejected.id === a.id;
      row.style.cssText = `padding:8px 10px;border-radius:8px;border:2px solid ${wasEjected ? "#ff7b72" : a.alive ? a.color : "#30363d"};background:${wasEjected ? "rgba(248,81,73,0.18)" : "#161b22"};color:#e6edf3;font-size:12px;opacity:${a.alive || wasEjected ? 1 : 0.45};`;
      const pips = voters.map((v) => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${v.color};border:1px solid #fff;margin-right:3px;" title="${v.name}"></span>`).join("");
      row.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;"><strong>${wasEjected ? "🚀" : a.alive ? "●" : "💀"} ${a.name}</strong><span style="color:#f2cc60;font-weight:800;">${voters.length} vote${voters.length === 1 ? "" : "s"}</span></div><div style="margin-top:4px;min-height:12px;">${pips || '<span style="color:#6e7681;font-size:10px;">No votes</span>'}</div>`;
      voteGrid.appendChild(row);
    }

    const skipPips = skipVoters.map((v) => `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${v.color};border:1px solid #fff;margin-right:3px;" title="${v.name}"></span>`).join("");
    const resultSummary = ejected
      ? `🚀 ${ejected.name} was ejected. (${ejected.role === "impostor" ? "They WERE The Impostor!" : "They were NOT The Impostor."})`
      : "No one was ejected. (Tie or Skipped)";
    document.getElementById("au-meet-title").textContent = resultSummary;

    const chatEl = document.getElementById("au-meet-chat");
    const skipLine = document.createElement("div");
    skipLine.style.marginTop = "6px";
    skipLine.innerHTML = `<strong style="color:#8b949e;">Skipped (${skipVoters.length}):</strong> ${skipPips || "None"}`;
    chatEl.appendChild(skipLine);
    chatEl.scrollTop = chatEl.scrollHeight;

    const skipBtn = document.getElementById("au-skip-vote");
    skipBtn.textContent = "CONTINUE";
    skipBtn.style.background = "#238636";
    skipBtn.onclick = () => {
      const stillAlive = actors.filter((a) => a.alive);
      stillAlive.forEach((a, idx) => {
        const ang = (idx / Math.max(1, stillAlive.length)) * Math.PI * 2;
        a.x = 980 + Math.cos(ang) * 90;
        a.y = 280 + Math.sin(ang) * 70;
      });
      meetingEl.classList.add("hidden");
      phase = "playing";
      killCooldown = 10;
      emergencyCooldown = 22;
      checkWinConditions();
      broadcastAuState();
    };
  }

  function tryUse() {
    if (phase !== "playing") return;
    const me = getMe();
    if (!me || !me.alive) return;

    // Fix Sabotage in Electrical
    if (lightsSabotaged && Math.hypot(me.x - 480, me.y - 780) <= 95) {
      if (isGuest) {
        sendGuestAction({ kind: "fix_lights", name: myName });
      } else {
        lightsSabotaged = false;
        broadcastAuState();
      }
      sfx.chestOpen();
      renderTaskHud();
      return;
    }

    // Emergency Button in Cafeteria
    if (Math.hypot(me.x - 980, me.y - 280) <= 70) {
      if (isGuest) sendGuestAction({ kind: "meeting", name: myName });
      else startMeeting(`🚨 EMERGENCY MEETING (${me.name})!`);
      return;
    }

    // Complete nearby task (interactive 1->6 sequence mini-game!)
    if (me.role === "crew") {
      const t = myTasks.find((tk) => !tk.done && Math.hypot(me.x - tk.x, me.y - tk.y) <= 65);
      if (t) {
        openTaskMiniGame(t);
      }
    }
  }

  function openTaskMiniGame(task) {
    const taskModal = document.getElementById("au-task-modal");
    const taskTitle = document.getElementById("au-task-title");
    const taskGrid = document.getElementById("au-task-grid");
    const taskCancel = document.getElementById("au-task-cancel");
    taskTitle.textContent = task.name;
    taskGrid.innerHTML = "";
    let nextNum = 1;
    const nums = [1, 2, 3, 4, 5, 6].sort(() => Math.random() - 0.5);
    nums.forEach((n) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "tab-btn";
      btn.style.cssText = "padding:14px;font-size:16px;font-weight:800;";
      btn.textContent = String(n);
      btn.onclick = () => {
        if (n === nextNum) {
          btn.style.background = "#238636";
          btn.style.color = "#fff";
          btn.disabled = true;
          nextNum++;
          sfx.pickup();
          if (nextNum > 6) {
            task.done = true;
            completedTasks += 1;
            sfx.chestOpen();
            taskModal.classList.add("hidden");
            renderTaskHud();
            checkWinConditions();
          }
        } else {
          sfx.hit();
          nextNum = 1;
          taskGrid.querySelectorAll("button").forEach((b) => {
            b.style.background = "";
            b.disabled = false;
          });
        }
      };
      taskGrid.appendChild(btn);
    });
    taskCancel.onclick = () => taskModal.classList.add("hidden");
    taskModal.classList.remove("hidden");
  }

  function tryReport() {
    if (phase !== "playing") return;
    const me = getMe();
    if (!me || !me.alive) return;
    const nearBody = bodies.find((b) => Math.hypot(me.x - b.x, me.y - b.y) <= 90);
    if (nearBody) {
      if (isGuest) sendGuestAction({ kind: "report", name: myName, bodyName: nearBody.name, room: getRoomName(nearBody.x, nearBody.y) });
      else startMeeting(`💀 DEAD BODY REPORTED (${nearBody.name})!`, getRoomName(nearBody.x, nearBody.y));
    }
  }

  function tryKill() {
    if (phase !== "playing") return;
    const me = getMe();
    if (!me || !me.alive || me.role !== "impostor" || killCooldown > 0) return;
    const target = actors.find((a) => a !== me && a.alive && Math.hypot(me.x - a.x, me.y - a.y) <= 90);
    if (target) {
      if (isGuest) {
        killCooldown = 12;
        sfx.kill();
        sendGuestAction({ kind: "kill", name: myName, targetId: target.id });
      } else {
        target.alive = false;
        bodies.push({ x: target.x, y: target.y, color: target.color, name: target.name });
        me.x = target.x;
        me.y = target.y;
        killCooldown = 12;
        sfx.kill();
        checkWinConditions();
        broadcastAuState();
      }
    }
  }

  function tryVent() {
    if (phase !== "playing") return;
    const me = getMe();
    if (!me || !me.alive || me.role !== "impostor") return;
    const nearVent = VENTS.find((v) => Math.hypot(me.x - v.x, me.y - v.y) <= 55);
    if (nearVent) {
      const dest = VENTS.find((v) => v.id === nearVent.to);
      if (dest) {
        me.x = dest.x;
        me.y = dest.y;
        sfx.pickup();
      }
    }
  }

  function trySabotage() {
    if (phase !== "playing") return;
    const me = getMe();
    if (!me || !me.alive || me.role !== "impostor" || sabCooldown > 0) return;
    if (isGuest) {
      sabCooldown = 20;
      sfx.bossRoar();
      sendGuestAction({ kind: "sabotage", name: myName });
    } else {
      lightsSabotaged = true;
      sabCooldown = 20;
      sfx.bossRoar();
      renderTaskHud();
      broadcastAuState();
    }
  }

  useBtn.onclick = tryUse;
  reportBtn.onclick = tryReport;
  killBtn.onclick = tryKill;
  ventBtn.onclick = tryVent;
  sabBtn.onclick = trySabotage;

  const keys = {};
  const onKeyDown = (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === "e") tryUse();
    if (k === "r") tryReport();
    if (k === "k" || k === " ") tryKill();
    if (k === "v") tryVent();
    if (k === "q") trySabotage();
  };
  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };
  const onResize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  onResize();

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", onResize);

  function applyRemoteAuState(st) {
    if (!st || !Array.isArray(st.actors) || st.actors.length === 0) return;
    const prevPhase = phase;
    const prevMe = actors[myIdx];
    const oldX = prevMe ? prevMe.x : null;
    const oldY = prevMe ? prevMe.y : null;

    actors = st.actors.map((a) => ({
      ...a,
      isPlayer: a.name === myName,
      targetX: a.x,
      targetY: a.y,
    }));
    const foundIdx = actors.findIndex((a) => a.name === myName);
    myIdx = foundIdx !== -1 ? foundIdx : 0;
    if (prevPhase === "playing" && st.phase === "playing" && oldX !== null && actors[myIdx]) {
      actors[myIdx].x = oldX;
      actors[myIdx].y = oldY;
    }

    bodies = Array.isArray(st.bodies) ? st.bodies : [];
    lightsSabotaged = Boolean(st.lightsSabotaged);
    completedTasks = Number(st.completedTasks) || 0;
    totalCrewTasks = Number(st.totalCrewTasks) || 36;

    const me = getMe();
    if (me) {
      const isImp = me.role === "impostor";
      roleBadgeEl.textContent = isImp ? "🔪 IMPOSTOR" : "👨‍🚀 CREWMATE";
      roleBadgeEl.style.color = isImp ? "#ff7b72" : "#58a6ff";
      killBtn.classList.toggle("hidden", !isImp);
      ventBtn.classList.toggle("hidden", !isImp);
      sabBtn.classList.toggle("hidden", !isImp);
    }

    if (prevPhase === "lobby" && st.phase !== "lobby") {
      lobbyEl.classList.add("hidden");
      hudEl.classList.remove("hidden");
      actionsEl.classList.remove("hidden");
      const shuffledTasks = [...TASK_SPOTS].sort(() => Math.random() - 0.5).slice(0, 5);
      myTasks = shuffledTasks.map((t) => ({ ...t, done: false }));
    }

    if (st.phase === "playing") {
      meetingEl.classList.add("hidden");
      gameoverEl.classList.add("hidden");
      if (prevPhase !== "playing") {
        killCooldown = 10;
        emergencyCooldown = 22;
      }
    } else if (st.phase === "meeting") {
      if (prevPhase !== "meeting") {
        sfx.bossRoar();
        document.getElementById("au-meet-title").textContent = st.meetTitle || "MEETING";
        const chatEl = document.getElementById("au-meet-chat");
        chatEl.innerHTML = "";
        lastAppliedChatLen = 0;
        const voteGrid = document.getElementById("au-vote-grid");
        voteGrid.innerHTML = "";
        for (const a of actors) {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.disabled = !a.alive || !me.alive;
          btn.style.cssText = `padding:8px 10px;border-radius:8px;border:1px solid ${a.alive ? a.color : "#30363d"};background:#161b22;color:#e6edf3;cursor:${a.alive ? "pointer" : "not-allowed"};opacity:${a.alive ? 1 : 0.4};text-align:left;font-size:12px;font-weight:700;`;
          btn.textContent = `${a.alive ? "●" : "💀"} ${a.name}`;
          btn.onclick = () => {
            sendGuestAction({ kind: "vote", name: myName, targetId: a.id });
            voteGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
            document.getElementById("au-skip-vote").disabled = true;
            appendMeetChat("System", "#79c0ff", `You voted for ${a.name}.`);
          };
          voteGrid.appendChild(btn);
        }
        const skipBtn = document.getElementById("au-skip-vote");
        skipBtn.disabled = !me.alive;
        skipBtn.textContent = "SKIP VOTE";
        skipBtn.style.background = "";
        skipBtn.onclick = () => {
          sendGuestAction({ kind: "vote", name: myName, targetId: null });
          voteGrid.querySelectorAll("button").forEach((b) => (b.disabled = true));
          skipBtn.disabled = true;
          appendMeetChat("System", "#79c0ff", "You skipped vote.");
        };
        const chatInput = document.getElementById("au-chat-input");
        const chatSend = document.getElementById("au-chat-send");
        if (chatInput) {
          chatInput.value = "";
          chatInput.onkeydown = (ev) => {
            if (ev.key === "Enter") {
              ev.preventDefault();
              const txt = chatInput.value.trim();
              if (!txt) return;
              chatInput.value = "";
              sendGuestAction({ kind: "chat", name: myName, text: txt });
            }
          };
        }
        if (chatSend && chatInput) {
          chatSend.onclick = () => {
            const txt = chatInput.value.trim();
            if (!txt) return;
            chatInput.value = "";
            sendGuestAction({ kind: "chat", name: myName, text: txt });
          };
        }
        meetingEl.classList.remove("hidden");
      }
      const logArr = Array.isArray(st.meetChatLog) ? st.meetChatLog : [];
      for (let i = lastAppliedChatLen; i < logArr.length; i++) {
        appendMeetChat(logArr[i].sender, logArr[i].color, logArr[i].text);
      }
      lastAppliedChatLen = logArr.length;
    } else if (st.phase === "ended" && st.endInfo) {
      meetingEl.classList.add("hidden");
      const iWon = me && me.role === st.endInfo.winner;
      const titleEl = document.getElementById("au-end-title");
      const subEl = document.getElementById("au-end-sub");
      titleEl.textContent = iWon ? "🏆 VICTORY!" : "💀 DEFEAT!";
      titleEl.style.color = iWon ? "#56d364" : "#ff7b72";
      subEl.textContent = `${st.endInfo.reason} (Impostor was ${st.endInfo.impName})`;
      gameoverEl.classList.remove("hidden");
    }

    phase = st.phase;
    renderTaskHud();
  }

  function processAuAction(act) {
    if (!act || isGuest) return;
    const actor = actors.find((a) => a.name === act.name);
    if (!actor) return;
    if (act.kind === "move" && phase === "playing" && actor.alive) {
      actor.x = act.x;
      actor.y = act.y;
      actor.lastRoom = getRoomName(act.x, act.y);
    } else if (act.kind === "kill" && phase === "playing" && actor.alive && actor.role === "impostor") {
      const target = actors.find((a) => a.id === act.targetId && a.alive);
      if (target && Math.hypot(actor.x - target.x, actor.y - target.y) <= 130) {
        target.alive = false;
        bodies.push({ x: target.x, y: target.y, color: target.color, name: target.name });
        sfx.kill();
        checkWinConditions();
        broadcastAuState();
      }
    } else if (act.kind === "report" && phase === "playing" && actor.alive) {
      startMeeting(`💀 DEAD BODY REPORTED (${act.bodyName || "Body"})!`, act.room || null);
    } else if (act.kind === "meeting" && phase === "playing" && actor.alive) {
      startMeeting(`🚨 EMERGENCY MEETING (${actor.name})!`);
    } else if (act.kind === "sabotage" && phase === "playing" && actor.alive && actor.role === "impostor") {
      lightsSabotaged = true;
      sfx.bossRoar();
      renderTaskHud();
      broadcastAuState();
    } else if (act.kind === "fix_lights" && phase === "playing" && actor.alive) {
      lightsSabotaged = false;
      renderTaskHud();
      broadcastAuState();
    } else if (act.kind === "task" && phase === "playing") {
      completedTasks = Math.min(totalCrewTasks, completedTasks + 1);
      renderTaskHud();
      checkWinConditions();
      broadcastAuState();
    } else if (act.kind === "chat" && phase === "meeting" && act.text) {
      meetChatLog.push({ sender: actor.name, color: actor.color, text: act.text });
      appendMeetChat(actor.name, actor.color, act.text);
      broadcastAuState();
    } else if (act.kind === "vote" && phase === "meeting" && actor.alive) {
      remoteVotes.set(actor.id, act.targetId);
      const tName = act.targetId === null ? "Skip" : (actors.find((a) => a.id === act.targetId)?.name || "?");
      const msg = `${actor.name} locked in their vote (${tName}).`;
      meetChatLog.push({ sender: "Vote", color: "#79c0ff", text: msg });
      appendMeetChat("Vote", "#79c0ff", msg);
      broadcastAuState();
    }
  }

  if (auChan) {
    auChan.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg) return;
      if (msg.type === "au_state" && isGuest) applyRemoteAuState(msg.state);
      else if (msg.type === "au_act" && !isGuest) processAuAction(msg.act);
    };
  }

  let auSyncTimer = null;
  if (roomCtx) {
    auSyncTimer = setInterval(async () => {
      if (!running) return;
      try {
        const res = await fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}${roomCtx.isHost ? "&consume=1" : ""}`);
        if (!res.ok) return;
        const data = await res.json();
        if (roomCtx.isHost) {
          if (Array.isArray(data.room?.actions)) {
            for (const act of data.room.actions) processAuAction(act);
          }
          if (phase !== "lobby") broadcastAuState();
        } else if (isGuest && data.room?.state?.auState) {
          applyRemoteAuState(data.room.state.auState);
        }
      } catch {}
    }, 280);
  }

  let cleanedUp = false;
  function cleanup(silent = false) {
    if (cleanedUp) return;
    cleanedUp = true;
    running = false;
    amongSync.destroy();
    if (auSyncTimer) clearInterval(auSyncTimer);
    if (auChan) auChan.close();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
    if (!silent) onBackToMenu();
  }

  document.getElementById("au-start-btn").onclick = startMatch;
  document.getElementById("au-lobby-exit").onclick = () => cleanup(false);
  document.getElementById("au-exit-btn").onclick = () => cleanup(false);
  document.getElementById("au-end-exit").onclick = () => cleanup(false);
  document.getElementById("au-again-btn").onclick = startMatch;

  let prev = performance.now();
  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (phase === "playing") {
      if (killCooldown > 0) killCooldown -= dt;
      if (sabCooldown > 0) sabCooldown -= dt;
      if (emergencyCooldown > 0) emergencyCooldown -= dt;
      killBtn.textContent = killCooldown > 0 ? `[K] KILL (${Math.ceil(killCooldown)}s)` : "[K] KILL";
      sabBtn.textContent = sabCooldown > 0 ? `[Q] SABOTAGE (${Math.ceil(sabCooldown)}s)` : "[Q] SABOTAGE";

      // Player Movement
      const me = getMe();
      const dx = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
      const dy = (keys["s"] || keys["arrowdown"] ? 1 : 0) - (keys["w"] || keys["arrowup"] ? 1 : 0);
      if (me && (dx || dy)) {
        const l = Math.hypot(dx, dy);
        const spd = 230 * dt;
        const nx = me.x + (dx / l) * spd;
        const ny = me.y + (dy / l) * spd;
        if (isInsideWalkable(nx, me.y)) me.x = nx;
        if (isInsideWalkable(me.x, ny)) me.y = ny;
        me.lastRoom = getRoomName(me.x, me.y);
        if (isGuest) sendGuestAction({ kind: "move", name: myName, x: me.x, y: me.y });
      }

      // Track real sightings between nearby actors every 0.8s
      sightingTimer -= dt;
      if (sightingTimer <= 0) {
        sightingTimer = 0.8;
        for (const obs of actors) {
          if (!obs.alive) continue;
          if (!obs.sightings) obs.sightings = [];
          for (const peer of actors) {
            if (peer === obs || !peer.alive) continue;
            if (Math.hypot(peer.x - obs.x, peer.y - obs.y) <= 260) {
              const rm = getRoomName(peer.x, peer.y);
              obs.sightings = obs.sightings.filter((s) => s.id !== peer.id);
              obs.sightings.push({ id: peer.id, name: peer.name, room: rm });
              if (obs.sightings.length > 4) obs.sightings.shift();
            }
          }
        }
      }

      // AI Crewmates & Impostor (BFS Room-Graph Pathfinding + Body Reporting!)
      for (const a of actors) {
        if (isGuest || a.isPlayer || a.isRemote || !a.alive) continue;
        if (!a.waypoints) a.waypoints = [];
        if (a.waypoints.length === 0) {
          a.waitTimer -= dt;
          if (a.waitTimer <= 0) {
            a.waitTimer = 0.8 + Math.random() * 1.6;
            if (a.role === "crew" && Math.random() < 0.08) {
              completedTasks = Math.min(totalCrewTasks, completedTasks + 1);
              renderTaskHud();
              checkWinConditions();
            }
            const namedRooms = ROOMS.filter((r) => r.name);
            const dest = namedRooms[Math.floor(Math.random() * namedRooms.length)];
            a.waypoints = findWaypointPath(a.x, a.y, dest);
          }
        } else {
          const wp = a.waypoints[0];
          const dist = Math.hypot(wp.x - a.x, wp.y - a.y);
          if (dist < 7) {
            a.waypoints.shift();
            a.stuckTimer = 0;
          } else {
            const prevX = a.x;
            const prevY = a.y;
            const spd = 165 * dt;
            const nx = a.x + ((wp.x - a.x) / dist) * spd;
            const ny = a.y + ((wp.y - a.y) / dist) * spd;
            if (isInsideWalkable(nx, a.y)) a.x = nx;
            if (isInsideWalkable(a.x, ny)) a.y = ny;
            a.lastRoom = getRoomName(a.x, a.y);
            if (Math.hypot(a.x - prevX, a.y - prevY) < 15 * dt) {
              a.stuckTimer = (a.stuckTimer || 0) + dt;
              if (a.stuckTimer > 0.45) {
                a.stuckTimer = 0;
                const curRm = getRoomAt(a.x, a.y);
                const namedRooms = ROOMS.filter((r) => r.name);
                const dest = namedRooms[Math.floor(Math.random() * namedRooms.length)];
                a.waypoints = [{ x: curRm.x + curRm.w / 2, y: curRm.y + curRm.h / 2 }, ...findWaypointPath(curRm.x + curRm.w / 2, curRm.y + curRm.h / 2, dest)];
              }
            } else {
              a.stuckTimer = 0;
            }
          }
        }

        // AI Crewmates report dead bodies or call Emergency Meetings in Cafeteria!
        if (a.role === "crew") {
          const seenBody = bodies.find((b) => Math.hypot(b.x - a.x, b.y - a.y) <= 105);
          if (seenBody) {
            startMeeting(`💀 ${a.name} REPORTED ${seenBody.name}'s BODY!`, getRoomName(seenBody.x, seenBody.y));
            break;
          }
          if (emergencyCooldown <= 0 && Math.hypot(a.x - 980, a.y - 280) <= 165) {
            const deadCount = actors.filter((x) => !x.alive).length;
            const callChance = (lightsSabotaged || deadCount > 0 ? 0.14 : 0.05) * dt;
            if (Math.random() < callChance) {
              startMeeting(`🚨 ${a.name} CALLED AN EMERGENCY MEETING!`);
              break;
            }
          }
        }

        // AI Impostor Kill
        if (a.role === "impostor") {
          a.aiKillCd -= dt;
          if (a.aiKillCd <= 0) {
            const victim = actors.find((v) => v !== a && v.alive && v.role === "crew" && Math.hypot(v.x - a.x, v.y - a.y) <= 65);
            if (victim) {
              victim.alive = false;
              bodies.push({ x: victim.x, y: victim.y, color: victim.color, name: victim.name });
              a.aiKillCd = 16;
              if (victim.isPlayer) {
                sfx.kill();
                const dm = document.getElementById("au-death-modal");
                const sub = document.getElementById("au-death-sub");
                if (sub) sub.textContent = `${a.name} (The Impostor) killed you in ${getRoomName(victim.x, victim.y)}!`;
                if (dm) dm.classList.remove("hidden");
                const gb = document.getElementById("au-ghost-btn");
                const de = document.getElementById("au-death-exit");
                if (gb) gb.onclick = () => dm.classList.add("hidden");
                if (de) de.onclick = () => cleanup(false);
              }
              checkWinConditions();
            }
          }
        }
      }

      // Render Ship & Actors
      if (me) {
        amongSync.sendState({ x: me.x, y: me.y, color: me.color, alive: me.alive });
      }
      ctx.fillStyle = "#05070b";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.save();
      ctx.translate(canvas.width / 2 - me.x, canvas.height / 2 - me.y);

      // Draw outer walls first, then room/hallway floors on top so doorways look cleanly open!
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 8;
      for (const r of ROOMS) ctx.strokeRect(r.x, r.y, r.w, r.h);
      for (const r of ROOMS) {
        ctx.fillStyle = r.col;
        ctx.fillRect(r.x, r.y, r.w, r.h);
        if (r.name) {
          ctx.fillStyle = "rgba(255,255,255,0.22)";
          ctx.font = "bold 18px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(r.name, r.x + r.w / 2, r.y + 28);
        }
      }

      // Emergency Table
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(980, 280, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#da3633";
      ctx.beginPath();
      ctx.arc(980, 280, 12, 0, Math.PI * 2);
      ctx.fill();

      // Vents
      for (const v of VENTS) {
        ctx.fillStyle = "#334155";
        ctx.fillRect(v.x - 14, v.y - 10, 28, 20);
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 2;
        ctx.strokeRect(v.x - 14, v.y - 10, 28, 20);
      }

      // Tasks
      for (const t of myTasks) {
        ctx.fillStyle = t.done ? "#56d364" : "#f2cc60";
        ctx.beginPath();
        ctx.arc(t.x, t.y, 12, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dead Bodies
      for (const b of bodies) {
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x - 12, b.y - 6, 24, 14);
        ctx.fillStyle = "#e6edf3";
        ctx.fillRect(b.x + 8, b.y - 3, 7, 5);
      }

      // Crewmates
      for (const a of actors) {
        if (!a.alive) continue;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.roundRect(a.x - 12, a.y - 16, 24, 30, 8);
        ctx.fill();
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(a.x - 6, a.y - 11, 14, 8); // Visor
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(a.name, a.x, a.y - 22);
      }

      // Remote Party Players (fallback only if not already in host-synced actors)
      for (const rp of amongSync.getRemotePlayers()) {
        if (actors.some((a) => a.name === rp.name)) continue;
        if (rp.alive === false || typeof rp.x !== "number" || typeof rp.y !== "number") continue;
        ctx.fillStyle = rp.color || "#38bdf8";
        ctx.beginPath();
        ctx.roundRect(rp.x - 12, rp.y - 16, 24, 30, 8);
        ctx.fill();
        ctx.strokeStyle = "#56d364";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#93c5fd";
        ctx.fillRect(rp.x - 6, rp.y - 11, 14, 8);
        ctx.fillStyle = "#56d364";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(rp.name || "Player", rp.x, rp.y - 22);
      }

      ctx.restore();

      // Vision Fog-of-War
      const visR = me.role === "crew" && lightsSabotaged ? 150 : 340;
      const grad = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, visR * 0.55, canvas.width / 2, canvas.height / 2, visR);
      grad.addColorStop(0, "rgba(0,0,0,0)");
      grad.addColorStop(1, "rgba(5,7,11,0.92)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Minimap
      mctx.clearRect(0, 0, minimap.width, minimap.height);
      const sx = minimap.width / 1960;
      const sy = minimap.height / 1060;
      mctx.fillStyle = "#334155";
      for (const r of ROOMS) mctx.fillRect(r.x * sx, r.y * sy, r.w * sx, r.h * sy);
      for (const t of myTasks) {
        if (t.done) continue;
        mctx.fillStyle = "#f2cc60";
        mctx.fillRect(t.x * sx - 2, t.y * sy - 2, 4, 4);
      }
      mctx.fillStyle = "#58a6ff";
      mctx.beginPath();
      mctx.arc(me.x * sx, me.y * sy, 3.5, 0, Math.PI * 2);
      mctx.fill();
    }

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return () => cleanup(true);
}
