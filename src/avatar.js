import { sfx } from "./audio.js";
import { loadLeaderboard } from "./leaderboard.js";
import { getPlayerProfile } from "./lobby.js";

const AVATAR_SAVE_PREFIX = "eb_avatar_v1_";

export const AVATAR_ITEMS = {
  skin: [
    { id: "skin_light", name: "Fair", color: "#fbdcc4", cost: 0 },
    { id: "skin_warm", name: "Warm Tan", color: "#e8b48a", cost: 0 },
    { id: "skin_olive", name: "Olive", color: "#c98f63", cost: 0 },
    { id: "skin_brown", name: "Rich Brown", color: "#8d5524", cost: 0 },
    { id: "skin_alien", name: "Cyber Mint", color: "#70e6c8", cost: 180 },
    { id: "skin_galaxy", name: "Starlight", color: "#b8a9ff", cost: 260 },
  ],
  head: [
    { id: "head_spiky", name: "Spiky Hair", icon: "💇", color: "#3b2f2f", cost: 0 },
    { id: "head_bob", name: "Classic Bob", icon: "🧑", color: "#6b4226", cost: 0 },
    { id: "head_cap", name: "Street Cap", icon: "🧢", color: "#1f6feb", cost: 90 },
    { id: "head_beanie", name: "Cozy Beanie", icon: "🧶", color: "#e76f51", cost: 120 },
    { id: "head_wizard", name: "Wizard Hat", icon: "🧙", color: "#6e40c9", cost: 260 },
    { id: "head_crown", name: "Royal Crown", icon: "👑", color: "#f2cc60", cost: 400 },
    { id: "head_halo", name: "Golden Halo", icon: "😇", color: "#ffe066", cost: 480 },
    { id: "head_astro", name: "Astro Helmet", icon: "👩‍🚀", color: "#e6edf3", cost: 550 },
    { id: "head_horns", name: "Dragon Horns", icon: "🐉", color: "#ff7b72", cost: 680 },
  ],
  outfit: [
    { id: "out_tee", name: "Starter Tee", icon: "👕", color: "#58a6ff", cost: 0 },
    { id: "out_hoodie", name: "Neon Hoodie", icon: "🧥", color: "#3fb950", cost: 100 },
    { id: "out_cyber", name: "Cyber Jacket", icon: "⚡", color: "#39c5cf", cost: 220 },
    { id: "out_ninja", name: "Shadow Suit", icon: "🥷", color: "#30363d", cost: 320 },
    { id: "out_cape", name: "Royal Cape", icon: "🦸", color: "#da3633", cost: 460 },
    { id: "out_gold", name: "Golden Armor", icon: "🛡️", color: "#f2cc60", cost: 750 },
  ],
  face: [
    { id: "face_none", name: "Smile", icon: "😊", cost: 0 },
    { id: "face_shades", name: "Cool Shades", icon: "😎", cost: 120 },
    { id: "face_monocle", name: "Fancy Monocle", icon: "🧐", cost: 180 },
    { id: "face_visor", name: "Laser Visor", icon: "🤖", cost: 300 },
    { id: "face_stars", name: "Starry Eyes", icon: "🤩", cost: 360 },
  ],
  pet: [
    { id: "pet_none", name: "No Accessory", icon: "➖", cost: 0 },
    { id: "pet_duck", name: "Mini Duck", icon: "🦆", cost: 240 },
    { id: "pet_jetpack", name: "Jetpack", icon: "🚀", cost: 340 },
    { id: "pet_wings", name: "Angel Wings", icon: "🪽", cost: 520 },
    { id: "pet_dragon", name: "Baby Dragon", icon: "🐲", cost: 800 },
  ],
};

const ACHIEVEMENTS = [
  { id: "ach_first_win", name: "First Victory", desc: "Win 1 game on the Leaderboard", reward: 100, check: (lb) => (lb.brWins + lb.kartWins + lb.gdClears + lb.ctfWins + lb.ekWins) >= 1 },
  { id: "ach_five_wins", name: "Rising Champion", desc: "Win 5 total games", reward: 250, check: (lb) => (lb.brWins + lb.kartWins + lb.gdClears + lb.ctfWins + lb.ekWins) >= 5 },
  { id: "ach_catov_10", name: "Catov Hunter", desc: "Get 10+ Most Kills in Catov", reward: 150, check: (lb) => lb.catovMostKills >= 10 },
  { id: "ach_raiden_5", name: "Sky Ace", desc: "Reach Raiden Level 5+", reward: 200, check: (lb) => lb.raidenMaxLevel >= 5 },
  { id: "ach_pk_3", name: "Gym Challenger", desc: "Earn 3+ Pokémon Arena Badges", reward: 200, check: (lb) => lb.pkBadges >= 3 },
  { id: "ach_legend_20", name: "Epic Legend", desc: "Win 20 total games", reward: 600, check: (lb) => (lb.brWins + lb.kartWins + lb.gdClears + lb.ctfWins + lb.ekWins) >= 20 },
];

function getSaveKey() {
  const uname = (getPlayerProfile().username || "player").toLowerCase();
  return `${AVATAR_SAVE_PREFIX}${uname}`;
}

export function loadAvatarState() {
  const defaults = {
    coins: 120,
    playSeconds: 0,
    equipped: {
      skin: "skin_light",
      head: "head_spiky",
      outfit: "out_tee",
      face: "face_none",
      pet: "pet_none",
    },
    owned: ["skin_light", "skin_warm", "skin_olive", "skin_brown", "head_spiky", "head_bob", "out_tee", "face_none", "pet_none"],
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
  refreshCoinBadges(st.coins);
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

function refreshCoinBadges(coinsVal = null) {
  const c = coinsVal !== null ? coinsVal : getEpicCoins();
  const startBadge = document.getElementById("start-coins-badge");
  const modalBadge = document.getElementById("avatar-coins-val");
  if (startBadge) startBadge.textContent = `🪙 ${c}`;
  if (modalBadge) modalBadge.textContent = `🪙 ${c}`;
}

export function drawAvatarCanvas(canvas, cfg) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Background glow
  const bg = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.65);
  bg.addColorStop(0, "rgba(88,166,255,0.22)");
  bg.addColorStop(1, "rgba(13,17,23,0.9)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const skinItem = AVATAR_ITEMS.skin.find((i) => i.id === cfg.skin) || AVATAR_ITEMS.skin[0];
  const headItem = AVATAR_ITEMS.head.find((i) => i.id === cfg.head) || AVATAR_ITEMS.head[0];
  const outfitItem = AVATAR_ITEMS.outfit.find((i) => i.id === cfg.outfit) || AVATAR_ITEMS.outfit[0];
  const cx = w / 2;

  // Back accessories (wings, cape, jetpack)
  if (cfg.pet === "pet_wings") {
    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.ellipse(cx - 42, h * 0.62, 24, 13, -0.45, 0, Math.PI * 2);
    ctx.ellipse(cx + 42, h * 0.62, 24, 13, 0.45, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.pet === "pet_jetpack") {
    ctx.fillStyle = "#8b949e";
    ctx.fillRect(cx - 32, h * 0.56, 12, 34);
    ctx.fillRect(cx + 20, h * 0.56, 12, 34);
    ctx.fillStyle = "#ffa657";
    ctx.beginPath();
    ctx.moveTo(cx - 30, h * 0.9); ctx.lineTo(cx - 22, h * 0.9); ctx.lineTo(cx - 26, h * 0.98); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 22, h * 0.9); ctx.lineTo(cx + 30, h * 0.9); ctx.lineTo(cx + 26, h * 0.98); ctx.fill();
  }
  if (cfg.outfit === "out_cape") {
    ctx.fillStyle = "#b91c1c";
    ctx.beginPath();
    ctx.moveTo(cx - 28, h * 0.54);
    ctx.lineTo(cx + 28, h * 0.54);
    ctx.lineTo(cx + 44, h * 0.95);
    ctx.lineTo(cx - 44, h * 0.95);
    ctx.closePath();
    ctx.fill();
  }

  // Torso / Outfit
  ctx.fillStyle = outfitItem.color;
  ctx.beginPath();
  ctx.roundRect(cx - 30, h * 0.56, 60, 62, 14);
  ctx.fill();
  if (cfg.outfit === "out_gold") {
    ctx.strokeStyle = "#fff3b0";
    ctx.lineWidth = 3;
    ctx.stroke();
  } else if (cfg.outfit === "out_cyber") {
    ctx.strokeStyle = "#39c5cf";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 14, h * 0.62); ctx.lineTo(cx, h * 0.78); ctx.lineTo(cx + 14, h * 0.62);
    ctx.stroke();
  }

  // Head
  ctx.fillStyle = skinItem.color;
  ctx.beginPath();
  ctx.arc(cx, h * 0.36, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.25)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Face / Eyes
  if (cfg.face === "face_shades") {
    ctx.fillStyle = "#111827";
    ctx.fillRect(cx - 20, h * 0.32, 17, 10);
    ctx.fillRect(cx + 3, h * 0.32, 17, 10);
    ctx.fillRect(cx - 3, h * 0.34, 6, 3);
  } else if (cfg.face === "face_visor") {
    ctx.fillStyle = "#39c5cf";
    ctx.beginPath();
    ctx.roundRect(cx - 21, h * 0.31, 42, 10, 4);
    ctx.fill();
  } else if (cfg.face === "face_stars") {
    ctx.fillStyle = "#f2cc60";
    ctx.font = "13px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("★", cx - 10, h * 0.37);
    ctx.fillText("★", cx + 10, h * 0.37);
  } else {
    ctx.fillStyle = "#0d1117";
    ctx.beginPath();
    ctx.arc(cx - 9, h * 0.35, 3.2, 0, Math.PI * 2);
    ctx.arc(cx + 9, h * 0.35, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (cfg.face === "face_monocle") {
      ctx.strokeStyle = "#f2cc60";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx + 9, h * 0.35, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Smile
  ctx.strokeStyle = "#0d1117";
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, h * 0.40, 8, 0.2, Math.PI - 0.2);
  ctx.stroke();

  // Headgear / Hair
  if (cfg.head === "head_spiky") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.moveTo(cx - 26, h * 0.28);
    ctx.lineTo(cx - 18, h * 0.14);
    ctx.lineTo(cx - 6, h * 0.22);
    ctx.lineTo(cx + 2, h * 0.11);
    ctx.lineTo(cx + 12, h * 0.21);
    ctx.lineTo(cx + 22, h * 0.15);
    ctx.lineTo(cx + 26, h * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (cfg.head === "head_bob") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.arc(cx, h * 0.31, 30, Math.PI, 0);
    ctx.fill();
  } else if (cfg.head === "head_cap") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.arc(cx, h * 0.28, 28, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 4, h * 0.25, 36, 6);
  } else if (cfg.head === "head_beanie") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.arc(cx, h * 0.28, 28, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, h * 0.13, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.head === "head_wizard") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.moveTo(cx - 34, h * 0.26);
    ctx.lineTo(cx + 34, h * 0.26);
    ctx.lineTo(cx, h * 0.04);
    ctx.closePath();
    ctx.fill();
  } else if (cfg.head === "head_crown") {
    ctx.fillStyle = headItem.color;
    ctx.beginPath();
    ctx.moveTo(cx - 20, h * 0.25);
    ctx.lineTo(cx - 20, h * 0.12);
    ctx.lineTo(cx - 8, h * 0.19);
    ctx.lineTo(cx, h * 0.10);
    ctx.lineTo(cx + 8, h * 0.19);
    ctx.lineTo(cx + 20, h * 0.12);
    ctx.lineTo(cx + 20, h * 0.25);
    ctx.closePath();
    ctx.fill();
  } else if (cfg.head === "head_halo") {
    ctx.strokeStyle = "#ffe066";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.16, 22, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (cfg.head === "head_astro") {
    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 3;
    ctx.fillStyle = "rgba(121,192,255,0.22)";
    ctx.beginPath();
    ctx.arc(cx, h * 0.36, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cfg.head === "head_horns") {
    ctx.fillStyle = "#ff7b72";
    ctx.beginPath();
    ctx.moveTo(cx - 18, h * 0.24); ctx.lineTo(cx - 28, h * 0.08); ctx.lineTo(cx - 8, h * 0.21); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 18, h * 0.24); ctx.lineTo(cx + 28, h * 0.08); ctx.lineTo(cx + 8, h * 0.21); ctx.fill();
  }

  // Floating Pet (Duck / Dragon)
  if (cfg.pet === "pet_duck" || cfg.pet === "pet_dragon") {
    ctx.font = "24px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(cfg.pet === "pet_duck" ? "🦆" : "🐲", cx + 46, h * 0.42);
  }
}

export function initAvatarStudio() {
  const openBtn = document.getElementById("start-avatar-btn");
  const modal = document.getElementById("avatar-modal");
  const closeBtn = document.getElementById("avatar-close-btn");
  const canvas = document.getElementById("avatar-preview-canvas");
  const listEl = document.getElementById("avatar-items-list");
  const tabsEl = document.getElementById("avatar-tabs");
  if (!openBtn || !modal) return;

  refreshCoinBadges();
  let activeTab = "head";

  function render() {
    const st = loadAvatarState();
    refreshCoinBadges(st.coins);
    drawAvatarCanvas(canvas, st.equipped);

    tabsEl.querySelectorAll("[data-avtab]").forEach((b) => {
      b.classList.toggle("active", b.dataset.avtab === activeTab);
    });

    listEl.innerHTML = "";
    if (activeTab === "achievements") {
      const lb = loadLeaderboard();
      ACHIEVEMENTS.forEach((ach) => {
        const done = ach.check(lb);
        const claimed = st.claimedAchievements.includes(ach.id);
        const card = document.createElement("div");
        card.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:10px;padding:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;";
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

    const items = AVATAR_ITEMS[activeTab] || [];
    items.forEach((item) => {
      const owned = st.owned.includes(item.id);
      const equipped = st.equipped[activeTab] === item.id;
      const card = document.createElement("div");
      card.style.cssText = `background:rgba(255,255,255,0.04);border:2px solid ${equipped ? "#56d364" : owned ? "rgba(121,192,255,0.35)" : "rgba(255,255,255,0.12)"};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;`;
      const swatch = item.color && activeTab === "skin"
        ? `<span style="width:24px;height:24px;border-radius:50%;background:${item.color};display:inline-block;border:1px solid #fff;"></span>`
        : `<span style="font-size:22px;">${item.icon || "✨"}</span>`;
      card.innerHTML = `${swatch}<strong style="font-size:12px;color:#e6edf3;">${item.name}</strong>`;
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
          st.equipped[activeTab] = item.id;
          saveAvatarState(st);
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
          st.equipped[activeTab] = item.id;
          saveAvatarState(st);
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

  // Earn +10 Epic Coins every 30 seconds while playing any game!
  setInterval(() => {
    const startScreen = document.getElementById("start-screen");
    if (startScreen && startScreen.classList.contains("hidden")) {
      addEpicCoins(10);
    }
  }, 30000);
}
