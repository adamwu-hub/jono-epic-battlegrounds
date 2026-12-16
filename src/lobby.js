import { renderStartLeaderboard } from "./leaderboard.js";
import { addEpicCoins, getEpicCoins, refreshAvatarUi } from "./avatar.js";

const PROFILE_KEY = "eb_player_profile_v1";
const ACCOUNTS_KEY = "eb_accounts_v1";

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveAccounts(accounts) {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {}
}

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

let profile = { username: "", nickname: "" };
try {
  const raw = localStorage.getItem(PROFILE_KEY);
  if (raw) profile = { ...profile, ...JSON.parse(raw) };
} catch {
  // ignore
}

export function isWkyAdmin() {
  return Boolean(profile && profile.username === "WKY");
}

export function isAdminAccount() {
  return Boolean(profile && profile.username === "ADMIN");
}

let isHostingParty = false;
let partyMembers = []; // real invited players (max 14 + host = 15)
let joinedRoom = null; // { roomId, hostId, hostName, hostPreview, members, launchedGame }
let hostPreviewText = "Browsing Game Menu";
let lobbyInitialized = false;
let onLaunchCallback = null;
const livePeers = new Map();
const selfId = "p_" + Math.random().toString(36).slice(2, 9);
let channel = null;

try {
  if (typeof BroadcastChannel !== "undefined") {
    channel = new BroadcastChannel("eb_online_presence");
  }
} catch {
  // ignore
}

export function getPlayerProfile() {
  return {
    id: selfId,
    username: profile.username || "Player",
    nickname: profile.nickname || profile.username || "Player",
    isHostingParty,
  };
}

export function getPartyMembers() {
  if (isHostingParty) return [...partyMembers];
  if (joinedRoom) return (joinedRoom.members || []).filter((m) => m.id !== selfId);
  return [];
}

export function getRoomContext() {
  if (isHostingParty && partyMembers.length > 0) {
    return { roomId: selfId, isHost: true, myId: selfId, members: partyMembers };
  }
  if (joinedRoom) {
    return { roomId: joinedRoom.roomId, isHost: false, myId: selfId, members: joinedRoom.members || [] };
  }
  return null;
}

export function createPartyPlayerSync(gameId) {
  const remotePlayers = new Map();
  let syncChan = null;
  let lastBcSend = 0;
  let lastHttpSend = 0;
  let lastSentState = null;
  let destroyed = false;
  let apiSupported = true;

  try {
    if (typeof BroadcastChannel !== "undefined") {
      syncChan = new BroadcastChannel(`eb_sync_${gameId}`);
      syncChan.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg.id === selfId || msg.type !== "pstate") return;
        remotePlayers.set(msg.id, {
          id: msg.id,
          name: msg.name || "Player",
          ...(msg.state || {}),
          ts: Date.now(),
        });
      };
    }
  } catch {}

  const roomCtx = getRoomContext();
  let pollTimer = null;
  if (roomCtx) {
    pollTimer = setInterval(async () => {
      if (destroyed || !apiSupported) return;
      try {
        const res = await fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`);
        if (!res.ok) {
          if (res.status === 404) apiSupported = false;
          return;
        }
        const data = await res.json();
        const states = data.room?.playerStates || {};
        const now = Date.now();
        for (const [pid, ps] of Object.entries(states)) {
          if (pid === selfId || ps.game !== gameId) continue;
          remotePlayers.set(pid, {
            id: pid,
            name: ps.name || "Player",
            ...(ps.state || {}),
            ts: now,
          });
        }
      } catch {}
    }, 180);
  }

  const keepAliveTimer = setInterval(() => {
    if (destroyed || !lastSentState || (!isHostingParty && !joinedRoom)) return;
    const name = profile.username || "Player";
    if (syncChan) {
      try {
        syncChan.postMessage({ type: "pstate", id: selfId, name, state: lastSentState });
      } catch {}
    }
  }, 1000);

  return {
    isActive() {
      return isHostingParty || Boolean(joinedRoom);
    },
    sendState(state) {
      if (destroyed || (!isHostingParty && !joinedRoom)) return;
      lastSentState = state;
      const now = performance.now();
      const name = profile.username || "Player";
      if (syncChan && now - lastBcSend >= 40) {
        lastBcSend = now;
        try {
          syncChan.postMessage({ type: "pstate", id: selfId, name, state });
        } catch {}
      }
      const ctx = getRoomContext();
      if (ctx && apiSupported && now - lastHttpSend >= 160) {
        lastHttpSend = now;
        fetch(`/api/room?roomId=${encodeURIComponent(ctx.roomId)}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "pstate", id: selfId, name, game: gameId, state }),
        })
          .then((r) => {
            if (r.status === 404) apiSupported = false;
          })
          .catch(() => {});
      }
    },
    getRemotePlayers() {
      const now = Date.now();
      for (const [id, p] of remotePlayers.entries()) {
        if (now - (p.ts || 0) > 15000) remotePlayers.delete(id);
      }
      return [...remotePlayers.values()];
    },
    destroy() {
      destroyed = true;
      lastSentState = null;
      clearInterval(keepAliveTimer);
      if (pollTimer) clearInterval(pollTimer);
      if (syncChan) {
        try {
          syncChan.close();
        } catch {}
      }
      remotePlayers.clear();
    },
  };
}

const GAME_LABELS = {
  catov: "CATOV (Extraction)",
  royale: "Battle Royale 3D",
  kart: "Kart 8 (3D Racing)",
  gd: "Geometry Dash Lite",
  ctf: "Capture The Flag (3D)",
  ek: "Exploding Kittens",
  pk: "Pokémon 3D GO & Raids",
  rd: "Raiden Strike",
  tycoon: "Theme Park Tycoon (2D)",
  town: "Townscaper+ (3D Island)",
  dino: "Dino Runner+",
  among: "Among Us",
};

function buildHostStatePayload() {
  return {
    hostPreview: hostPreviewText,
    members: [{ id: selfId, username: profile.username, nickname: profile.nickname }, ...partyMembers],
  };
}

function broadcastHostState() {
  if (!isHostingParty || !profile.username) return;
  const statePayload = buildHostStatePayload();
  if (channel) {
    channel.postMessage({
      type: "host_state",
      roomId: selfId,
      hostPreview: statePayload.hostPreview,
      members: statePayload.members,
    });
  }
  fetch(`/api/room?roomId=${encodeURIComponent(selfId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      type: "state",
      hostId: selfId,
      state: statePayload,
    }),
  }).catch(() => {});
}

export function notifyPartyLaunch(gameId) {
  if (!isHostingParty) return;
  const label = GAME_LABELS[gameId] || gameId;
  hostPreviewText = `Playing: ${label}`;
  broadcastHostState();
  const launchId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    type: "launch",
    roomId: selfId,
    hostId: selfId,
    game: gameId,
    launchId,
    state: buildHostStatePayload(),
  };
  fetch(`/api/room?roomId=${encodeURIComponent(selfId)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => {});
  if (channel) channel.postMessage(payload);
}

export function notifyPartyMenu() {
  if (isHostingParty) {
    hostPreviewText = "Browsing Game Menu";
    broadcastHostState();
    const payload = {
      type: "menu",
      roomId: selfId,
      hostId: selfId,
      state: buildHostStatePayload(),
    };
    fetch(`/api/room?roomId=${encodeURIComponent(selfId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => {});
    if (channel) channel.postMessage(payload);
  } else if (joinedRoom) {
    joinedRoom.launchedGame = null;
    joinedRoom.lastLaunchId = null;
    const gm = document.getElementById("guest-party-modal");
    if (gm) gm.classList.remove("hidden");
  }
}

export function initLobby(onPartyGameLaunch) {
  onLaunchCallback = onPartyGameLaunch || null;
  if (lobbyInitialized) return;
  lobbyInitialized = true;
  const gateModal = document.getElementById("profile-gate-modal");
  const authTabLogin = document.getElementById("auth-tab-login");
  const authTabSignup = document.getElementById("auth-tab-signup");
  const usernameInput = document.getElementById("profile-username");
  const nicknameWrap = document.getElementById("profile-nickname-wrap");
  const nicknameInput = document.getElementById("profile-nickname");
  const passwordInput = document.getElementById("profile-password");
  const errorEl = document.getElementById("profile-error");
  const singleBtn = document.getElementById("btn-singleplayer");
  const hostBtn = document.getElementById("btn-host-party");

  const partyModal = document.getElementById("party-lobby-modal");
  const partyCloseBtn = document.getElementById("party-close-btn");
  const partyCountEl = document.getElementById("party-count");
  const partyRosterEl = document.getElementById("party-roster-list");
  const partyOnlineEl = document.getElementById("party-online-list");
  const partyBackGateBtn = document.getElementById("party-back-gate-btn");
  const partyLaunchBtn = document.getElementById("party-launch-btn");

  const startScreen = document.getElementById("start-screen");
  const startBannerEl = document.getElementById("start-profile-banner");
  const startOpenPartyBtn = document.getElementById("start-open-party-btn");

  const globalChatToggle = document.getElementById("global-chat-toggle");
  const globalChatPanel = document.getElementById("global-chat-panel");
  const globalChatList = document.getElementById("global-chat-list");
  const globalChatInput = document.getElementById("global-chat-input");
  const globalChatSend = document.getElementById("global-chat-send");
  const globalMessages = [];
  const seenChatIds = new Set();

  function renderGlobalChat() {
    if (!globalChatList) return;
    globalChatList.innerHTML = "";
    if (globalMessages.length === 0) {
      const empty = document.createElement("div");
      empty.style.cssText = "color:#6e7681;font-style:italic;";
      empty.textContent = "No messages yet. Chat with anyone online!";
      globalChatList.appendChild(empty);
      return;
    }
    for (const m of globalMessages) {
      const row = document.createElement("div");
      row.style.cssText = "word-break:break-word;line-height:1.3;";
      const nick = m.nickname && m.nickname !== m.sender ? ` (${m.nickname})` : "";
      const strong = document.createElement("strong");
      if (m.tag && m.tag.gradient) {
        strong.style.cssText = `background:${m.tag.gradient};-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;`;
        strong.textContent = `${m.tag.badge ? m.tag.badge + " " : ""}${m.sender}${nick}: `;
      } else {
        strong.style.color = "#58a6ff";
        strong.textContent = `${m.sender}${nick}: `;
      }
      const span = document.createElement("span");
      span.style.color = "#e6edf3";
      span.textContent = m.text;
      row.append(strong, span);
      globalChatList.appendChild(row);
    }
    globalChatList.scrollTop = globalChatList.scrollHeight;
  }

  function pushGlobalChatMsg(m) {
    if (!m || !m.id || seenChatIds.has(m.id)) return;
    seenChatIds.add(m.id);
    globalMessages.push(m);
    if (globalMessages.length > 60) globalMessages.shift();
    renderGlobalChat();
  }

  function sendGlobalChat() {
    if (!globalChatInput) return;
    const text = globalChatInput.value.trim();
    if (!text) return;
    globalChatInput.value = "";
    const sender = profile.username || "Player";
    const nickname = profile.nickname || sender;
    const msgObj = { id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, sender, nickname, tag: activeTag || null, text, ts: Date.now() };
    pushGlobalChatMsg(msgObj);
    if (channel) channel.postMessage({ type: "global_chat", id: selfId, msg: msgObj });
    fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sender, nickname, tag: activeTag || null, text }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && Array.isArray(d.messages)) d.messages.forEach(pushGlobalChatMsg);
      })
      .catch(() => {});
  }

  if (globalChatToggle && globalChatPanel) {
    globalChatToggle.onclick = () => {
      globalChatToggle.blur();
      globalChatPanel.classList.toggle("hidden");
    };
  }
  if (globalChatSend) globalChatSend.onclick = sendGlobalChat;
  if (globalChatInput) {
    globalChatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        sendGlobalChat();
      }
    });
  }
  renderGlobalChat();

  let authMode = "login";
  function setAuthMode(mode) {
    authMode = mode;
    if (authTabLogin) authTabLogin.classList.toggle("active", mode === "login");
    if (authTabSignup) authTabSignup.classList.toggle("active", mode === "signup");
    if (nicknameWrap) nicknameWrap.classList.toggle("hidden", mode === "login");
    if (errorEl) errorEl.classList.add("hidden");
  }
  if (authTabLogin) authTabLogin.onclick = () => setAuthMode("login");
  if (authTabSignup) authTabSignup.onclick = () => setAuthMode("signup");
  // Default to Create Account if no accounts exist yet
  if (Object.keys(loadAccounts()).length === 0) setAuthMode("signup");

  if (profile.username) usernameInput.value = profile.username;
  if (profile.nickname) nicknameInput.value = profile.nickname;

  function showAuthError(msg) {
    errorEl.textContent = msg;
    errorEl.classList.remove("hidden");
  }

  async function saveProfileFromInputs() {
    const u = usernameInput.value.trim();
    const pw = passwordInput ? passwordInput.value : "";
    if (!u) {
      showAuthError("Please enter a Username!");
      return false;
    }
    if (pw.length < 4) {
      showAuthError("Password must be at least 4 characters!");
      return false;
    }

    const accounts = loadAccounts();
    const key = u.toLowerCase();
    const passHash = await hashPassword(pw, key);

    if (authMode === "signup") {
      if (key === "wky" || key === "admin") {
        showAuthError("Reserved account! Switch to Log In.");
        return false;
      }
      if (accounts[key]) {
        showAuthError("That username is already taken! Switch to Log In.");
        return false;
      }
      const n = nicknameInput.value.trim() || u;
      accounts[key] = { username: u, nickname: n, passHash };
      saveAccounts(accounts);
      profile = { username: u, nickname: n };
    } else {
      if (key === "wky") {
        if (u !== "WKY" || pw !== "192837465") {
          showAuthError("Incorrect WKY credentials!");
          return false;
        }
        accounts[key] = { username: "WKY", nickname: "WKY", passHash };
        saveAccounts(accounts);
        profile = { username: "WKY", nickname: "WKY" };
      } else if (key === "admin") {
        if (u !== "ADMIN" || pw !== "ADMIN") {
          showAuthError("Incorrect ADMIN credentials!");
          return false;
        }
        accounts[key] = { username: "ADMIN", nickname: "ADMIN", passHash };
        saveAccounts(accounts);
        profile = { username: "ADMIN", nickname: "ADMIN" };
      } else {
        const acct = accounts[key];
        if (!acct) {
          showAuthError("Account not found! Switch to Create Account.");
          return false;
        }
        if (acct.passHash !== passHash) {
          showAuthError("Incorrect password! Please try again.");
          return false;
        }
        profile = { username: acct.username, nickname: acct.nickname || acct.username };
      }
    }

    errorEl.classList.add("hidden");
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    localStorage.setItem("eb_ek_username_v1", profile.username);
    sendHeartbeat();
    renderStartLeaderboard();
    const cb = document.getElementById("start-coins-badge");
    if (cb) cb.textContent = `🪙 ${getEpicCoins()}`;
    refreshAvatarUi();
    if (typeof syncAdminPanel === "function") syncAdminPanel();
    return true;
  }

  const CODES_REDEEMED_KEY = "eb_redeemed_codes_v1";
  const NAMETAG_KEY = "eb_nametag_v1";
  let activeTag = null;
  try {
    const rawTag = localStorage.getItem(NAMETAG_KEY);
    if (rawTag) activeTag = JSON.parse(rawTag);
  } catch {}

  function setNameTag(tag) {
    activeTag = tag;
    try { localStorage.setItem(NAMETAG_KEY, JSON.stringify(tag)); } catch {}
    updateStartBanner();
  }
  window.addEventListener("eb-nametag-changed", (ev) => {
    setNameTag(ev.detail?.tag || null);
  });

  function updateStartBanner() {
    const nickPart = profile.nickname ? ` (NickName: ${profile.nickname})` : "";
    const modePart = isHostingParty
      ? `Party Host (${1 + partyMembers.length} / 15 Real Players)`
      : joinedRoom
      ? `In ${joinedRoom.hostName}'s Party`
      : "Singleplayer";
    startBannerEl.innerHTML = "";
    const prefix = document.createTextNode("Playing as ");
    const nameSpan = document.createElement("span");
    if (activeTag && activeTag.gradient) {
      nameSpan.style.cssText = `background:${activeTag.gradient};-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:900;`;
      nameSpan.textContent = `${activeTag.badge ? activeTag.badge + " " : ""}${profile.username}${nickPart}`;
    } else {
      nameSpan.textContent = `${profile.username}${nickPart}`;
    }
    const suffix = document.createTextNode(` • ${modePart}`);
    startBannerEl.append(prefix, nameSpan, suffix);
  }

  // Secret Codes (Case-Sensitive)
  const codeInputEl = document.getElementById("secret-code-input");
  const codeBtnEl = document.getElementById("secret-code-btn");
  const codeMsgEl = document.getElementById("secret-code-msg");

  function spawnMenuConfetti(emojis) {
    const list = Array.isArray(emojis) && emojis.length ? emojis : ["🎉", "✨", "🌈", "⭐"];
    for (let i = 0; i < 24; i++) {
      const el = document.createElement("div");
      el.textContent = list[i % list.length];
      const startX = 10 + Math.random() * 80;
      const dur = 1.4 + Math.random() * 1.1;
      el.style.cssText = `position:fixed;left:${startX}vw;top:85vh;font-size:${18 + Math.random() * 14}px;z-index:999;pointer-events:none;transition:transform ${dur}s ease-out, opacity ${dur}s ease-out;`;
      document.body.appendChild(el);
      requestAnimationFrame(() => {
        el.style.transform = `translate(${(Math.random() - 0.5) * 140}px, -${55 + Math.random() * 35}vh) rotate(${(Math.random() - 0.5) * 360}deg)`;
        el.style.opacity = "0";
      });
      setTimeout(() => el.remove(), dur * 1000 + 100);
    }
  }

  function skipRaidenLevel(amount = 1) {
    try {
      const raw = localStorage.getItem("eb_raiden_save_v1");
      const save = raw ? JSON.parse(raw) : {
        maxLevel: 1, credits: 0, totalKills: 0, noHitBossClears: 0,
        unlockedWeapons: ["vulcan"], equippedWeapon: "vulcan",
        upgrades: { fireRateLv: 0, dmgLv: 0, hpLv: 0, speedLv: 0, bombLv: 0, droneLv: 0 },
      };
      save.maxLevel = Math.max(1, (Number(save.maxLevel) || 1) + amount);
      localStorage.setItem("eb_raiden_save_v1", JSON.stringify(save));
      return save.maxLevel;
    } catch {
      return null;
    }
  }

  function addRaidenCredits(amount) {
    try {
      const raw = localStorage.getItem("eb_raiden_save_v1");
      const save = raw ? JSON.parse(raw) : {
        maxLevel: 1, credits: 0, totalKills: 0, noHitBossClears: 0,
        unlockedWeapons: ["vulcan"], equippedWeapon: "vulcan",
        upgrades: { fireRateLv: 0, dmgLv: 0, hpLv: 0, speedLv: 0, bombLv: 0, droneLv: 0 },
      };
      save.credits = Math.max(0, (Number(save.credits) || 0) + amount);
      localStorage.setItem("eb_raiden_save_v1", JSON.stringify(save));
      return save.credits;
    } catch {
      return null;
    }
  }

  function addDinoCoins(amount) {
    try {
      const raw = localStorage.getItem("eb_dino_save_v1");
      const save = raw ? JSON.parse(raw) : {
        coins: 0, unlockedLevel: 1, bestDist: {}, skin: "classic", ownedSkins: ["classic"], upgrades: {},
      };
      save.coins = Math.max(0, (Number(save.coins) || 0) + amount);
      localStorage.setItem("eb_dino_save_v1", JSON.stringify(save));
      return save.coins;
    } catch {
      return null;
    }
  }

  function addPokemonDust(amount) {
    try {
      const uname = (profile.username || "player").toLowerCase();
      const key = `eb_pk_save_v1_${uname}`;
      const raw = localStorage.getItem(key);
      const save = raw ? JSON.parse(raw) : { stardust: 150, party: [], bag: {} };
      save.stardust = Math.max(0, (Number(save.stardust) || 150) + amount);
      localStorage.setItem(key, JSON.stringify(save));
      return save.stardust;
    } catch {
      return null;
    }
  }

  const SECRET_CODES = {
    YunleOB3tt3r: {
      oneTime: true,
      run: () => {
        const newLv = skipRaidenLevel(3);
        addRaidenCredits(600);
        addPokemonDust(800);
        addDinoCoins(400);
        setNameTag({ badge: "🌈✨", gradient: "linear-gradient(90deg,#ff5e7e,#ffbe0b,#39c5cf,#56d364,#d2a8ff)" });
        spawnMenuConfetti(["🌈", "🚀", "👑", "💎", "✨", "🔥"]);
        return `VIP GIFT! Raiden Lv.${newLv || "?"} (+3 Lvls, +600 CR), +800 ✨Dust, +400 🪙Coins & Rainbow VIP Tag!`;
      },
    },
    K1m1WT00G00D: {
      oneTime: true,
      run: () => {
        const newLv = skipRaidenLevel(3);
        addRaidenCredits(600);
        addPokemonDust(800);
        addDinoCoins(400);
        setNameTag({ badge: "⚡👑", gradient: "linear-gradient(90deg,#ffe066,#f2cc60,#39c5cf,#58a6ff)" });
        spawnMenuConfetti(["⚡", "👑", "🏆", "🚀", "💎", "✨"]);
        return `VIP GIFT! Raiden Lv.${newLv || "?"} (+3 Lvls, +600 CR), +800 ✨Dust, +400 🪙Coins & Cyber Champion Tag!`;
      },
    },
    W1111amLW1nN1ce: {
      oneTime: true,
      run: () => {
        const newLv = skipRaidenLevel(3);
        addRaidenCredits(600);
        addPokemonDust(800);
        addDinoCoins(400);
        setNameTag({ badge: "👑🌸", gradient: "linear-gradient(90deg,#ff7eb3,#ff9a9e,#d2a8ff,#79c0ff)" });
        spawnMenuConfetti(["👑", "🌸", "🚀", "💎", "💫", "✨"]);
        return `VIP GIFT! Raiden Lv.${newLv || "?"} (+3 Lvls, +600 CR), +800 ✨Dust, +400 🪙Coins & Royal Sakura Tag!`;
      },
    },
    "1uca51S83tt3r": {
      oneTime: true,
      run: () => {
        const newLv = skipRaidenLevel(2);
        addRaidenCredits(450);
        addPokemonDust(650);
        addDinoCoins(300);
        setNameTag({ badge: "🔥", gradient: "linear-gradient(90deg,#56d364,#39c5cf,#f2cc60)" });
        spawnMenuConfetti(["🔥", "🚀", "💎", "✨"]);
        return `EPIC GIFT! Raiden Lv.${newLv || "?"} (+2 Lvls, +450 CR), +650 ✨Dust, +300 🪙Coins & Emerald Flame Tag!`;
      },
    },
    B3stFr13nd: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "✨", gradient: "linear-gradient(90deg,#ff9a9e,#fecfef,#a1c4fd)" });
        spawnMenuConfetti(["💖", "✨", "🌟", "🎉"]);
        return "Bestie Sparkle Name Tag unlocked! You're awesome!";
      },
    },
    D1n0Snack: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(150);
        setNameTag({ badge: "🦖", gradient: "linear-gradient(90deg,#56d364,#f2cc60,#ff7b72)" });
        spawnMenuConfetti(["🦖", "🍖", "🍪", "🪙"]);
        return `Dino Snack! +150 Dino Coins (Total: ${coins ?? 150}) + Snack Rex Tag!`;
      },
    },
    M3gaR3x: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(250);
        spawnMenuConfetti(["🦖", "💥", "🪙", "🔥"]);
        return `Mega Rex! +250 Dino Coins (Total: ${coins ?? 250})!`;
      },
    },
    C0sm1cD1n0: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(100);
        setNameTag({ badge: "☄️", gradient: "linear-gradient(90deg,#a371f7,#58a6ff,#39c5cf)" });
        spawnMenuConfetti(["☄️", "🛸", "🦖", "✨"]);
        return `Cosmic Dino! +100 Dino Coins (Total: ${coins ?? 100}) + Comet Tag!`;
      },
    },
    R41d3nB00st: {
      oneTime: true,
      run: () => {
        const cr = addRaidenCredits(250);
        spawnMenuConfetti(["🚀", "⚡", "💥", "🪙"]);
        return `Hangar Boost! +250 Raiden Credits (Total: ${cr ?? 250})!`;
      },
    },
    AceP1l0t: {
      oneTime: true,
      run: () => {
        const cr = addRaidenCredits(350);
        setNameTag({ badge: "🛩️", gradient: "linear-gradient(90deg,#79c0ff,#39c5cf,#56d364)" });
        spawnMenuConfetti(["🛩️", "🎯", "⚡", "🌟"]);
        return `Ace Pilot! +350 Raiden Credits (Total: ${cr ?? 350}) + Ace Tag!`;
      },
    },
    St4rF1ght3r: {
      oneTime: true,
      run: () => {
        const newLv = skipRaidenLevel(1);
        spawnMenuConfetti(["🌌", "🚀", "💥", "⭐"]);
        return `Starfighter! Skipped to Raiden Lv.${newLv || "?"}!`;
      },
    },
    PikaP1ka: {
      oneTime: true,
      run: () => {
        const dust = addPokemonDust(300);
        setNameTag({ badge: "⚡", gradient: "linear-gradient(90deg,#f2cc60,#ffa657,#ff7b72)" });
        spawnMenuConfetti(["⚡", "🟡", "✨", "🎮"]);
        return `Pika Pika! +300 Pokémon Stardust (Total: ${dust ?? 450}) + Electric Tag!`;
      },
    },
    Sydn3yTr4in3r: {
      oneTime: true,
      run: () => {
        const dust = addPokemonDust(500);
        spawnMenuConfetti(["🌏", "⭐", "✨", "🏆"]);
        return `Sydney Trainer! +500 Pokémon Stardust (Total: ${dust ?? 650})!`;
      },
    },
    N3onDr4g0n: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "🐉", gradient: "linear-gradient(90deg,#39c5cf,#56d364,#f2cc60)" });
        spawnMenuConfetti(["🐉", "🔥", "💚", "✨"]);
        return "Neon Dragon Name Tag unlocked!";
      },
    },
    Oc3anWave: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "🌊", gradient: "linear-gradient(90deg,#1f6feb,#58a6ff,#a5f3fc)" });
        spawnMenuConfetti(["🌊", "🐚", "🐬", "💙"]);
        return "Ocean Wave Name Tag unlocked!";
      },
    },
    Suns3tV1b3: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "🌅", gradient: "linear-gradient(90deg,#ff7b72,#ffa657,#f2cc60)" });
        spawnMenuConfetti(["🌅", "🌴", "🧡", "✨"]);
        return "Sunset Vibe Name Tag unlocked!";
      },
    },
    G4laxyK1ng: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "🌌", gradient: "linear-gradient(90deg,#d2a8ff,#ff7eb3,#58a6ff)" });
        spawnMenuConfetti(["🌌", "👑", "💫", "🔮"]);
        return "Galaxy King Name Tag unlocked!";
      },
    },
    Cat0vM30w: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🐱", "🐾", "💗", "😺"]);
        return "Meow! Catov wishes you good luck!";
      },
    },
    Qu4ckDuck: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🦆", "💛", "🌊", "🍞"]);
        return "Quack quack! Duckov approves!";
      },
    },
    P4rtyT1me: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🎊", "🥳", "🎈", "🎆"]);
        return "Party Time! Let's play!";
      },
    },
    GGWP2026: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🏆", "🎮", "🔥", "⭐"]);
        return "GG WP! Good luck in your next match!";
      },
    },
    B0mbS4fe: {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "💣", gradient: "linear-gradient(90deg,#ff7b72,#f2cc60,#ffa657)" });
        spawnMenuConfetti(["💣", "🐱", "🛡️", "✨"]);
        return "Defuse Pro Name Tag unlocked! Stay safe from kittens!";
      },
    },
    Sk7B4se: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(200);
        setNameTag({ badge: "☁️", gradient: "linear-gradient(90deg,#79c0ff,#39c5cf,#ffffff)" });
        spawnMenuConfetti(["☁️", "🏠", "🚁", "✨"]);
        return `Sky Architect Tag unlocked + 200 Dino Coins (Total: ${coins ?? 200})!`;
      },
    },
    P4cF3ver: {
      oneTime: true,
      run: () => {
        const cr = addRaidenCredits(200);
        setNameTag({ badge: "🟡", gradient: "linear-gradient(90deg,#ffe066,#ffa657,#ff5e7e)" });
        spawnMenuConfetti(["🟡", "👻", "🍒", "⚡"]);
        return `Fever Chomper Tag unlocked + 200 Raiden Credits (Total: ${cr ?? 200})!`;
      },
    },
    T0w3rM4st3r: {
      oneTime: true,
      run: () => {
        const dust = addPokemonDust(250);
        setNameTag({ badge: "🏰", gradient: "linear-gradient(90deg,#79c0ff,#d2a8ff,#56d364)" });
        spawnMenuConfetti(["🏰", "🏹", "⚡", "💎"]);
        return `Tower Master Tag unlocked + 250 Pokémon Stardust (Total: ${dust ?? 400})!`;
      },
    },
    Am0ngUsSus: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🚀", "🛸", "👀", "📮"]);
        return "Emergency Meeting! Red looks kinda sus!";
      },
    },
    Ep1cFr1end: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🫶", "💖", "🌟", "🎈"]);
        return "Epic Battlegrounds wishes you & your friends an awesome day!";
      },
    },
    K4rtDr1ft: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(150);
        setNameTag({ badge: "🏎️", gradient: "linear-gradient(90deg,#ff7b72,#f2cc60,#39c5cf)" });
        spawnMenuConfetti(["🏎️", "🏁", "💨", "🪙"]);
        return `Drift King Tag unlocked + 150 Dino Coins (Total: ${coins ?? 150})!`;
      },
    },
    F0rtn1teW: {
      oneTime: true,
      run: () => {
        const dust = addPokemonDust(300);
        setNameTag({ badge: "🪂", gradient: "linear-gradient(90deg,#58a6ff,#39c5cf,#f2cc60)" });
        spawnMenuConfetti(["🪂", "👑", "🏆", "✨"]);
        return `Victory Royale Tag unlocked + 300 Pokémon Stardust (Total: ${dust ?? 450})!`;
      },
    },
    Z0mb1eK1tty: {
      oneTime: true,
      run: () => {
        const cr = addRaidenCredits(200);
        setNameTag({ badge: "🧟", gradient: "linear-gradient(90deg,#56d364,#a371f7,#ff7b72)" });
        spawnMenuConfetti(["🧟", "🐱", "💥", "✨"]);
        return `Undead Kitty Tag unlocked + 200 Raiden Credits (Total: ${cr ?? 200})!`;
      },
    },
    L3gend4ry: {
      oneTime: true,
      run: () => {
        const coins = addDinoCoins(200);
        const cr = addRaidenCredits(200);
        setNameTag({ badge: "🏆", gradient: "linear-gradient(90deg,#ffe066,#ffa657,#ff5e7e)" });
        spawnMenuConfetti(["🏆", "⭐", "💎", "🔥"]);
        return `Living Legend Tag + 200 Coins (${coins ?? 200}) & 200 Credits (${cr ?? 200})!`;
      },
    },
    G0ld3nDuck: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🦆", "✨", "💛", "🏆"]);
        return "Golden Duckov blesses your aim!";
      },
    },
    HypeTr4in: {
      oneTime: false,
      run: () => {
        spawnMenuConfetti(["🚂", "🔥", "⚡", "🎉"]);
        return "Choo choo! All aboard the Hype Train!";
      },
    },
    "X9$kQ!2mZv": {
      oneTime: true,
      run: () => {
        setNameTag({ badge: "💵", gradient: "linear-gradient(90deg,#56d364,#f2cc60,#39c5cf)" });
        spawnMenuConfetti(["💵", "💰", "🪙", "🎉"]);
        return "You've won $2!!";
      },
    },
  };

  function redeemSecretCode() {
    if (!codeInputEl || !codeMsgEl) return;
    const code = codeInputEl.value.trim();
    if (!code) return;
    const entry = Object.prototype.hasOwnProperty.call(SECRET_CODES, code) ? SECRET_CODES[code] : null;
    if (!entry) {
      codeMsgEl.style.color = "#ff7b72";
      codeMsgEl.textContent = "Invalid code! (Check capitals!)";
      return;
    }
    const rKey = `${CODES_REDEEMED_KEY}_${(profile.username || "player").toLowerCase()}`;
    let redeemed = [];
    try {
      const raw = localStorage.getItem(rKey);
      if (raw) redeemed = JSON.parse(raw);
      if (!Array.isArray(redeemed)) redeemed = [];
    } catch { redeemed = []; }

    if (entry.oneTime && redeemed.includes(code)) {
      codeMsgEl.style.color = "#ffa657";
      codeMsgEl.textContent = "Code already redeemed!";
      return;
    }

    const msg = entry.run();
    if (entry.oneTime) {
      redeemed.push(code);
      try { localStorage.setItem(rKey, JSON.stringify(redeemed)); } catch {}
      const bonus =
        (code === "YunleOB3tt3r" || code === "K1m1WT00G00D" || code === "W1111amLW1nN1ce") ? 100 :
        code === "1uca51S83tt3r" ? 70 :
        code === "X9$kQ!2mZv" ? 50 : 20;
      addEpicCoins(bonus);
    }
    codeInputEl.value = "";
    codeMsgEl.style.color = "#56d364";
    codeMsgEl.textContent = msg;
  }

  if (codeBtnEl && codeInputEl) {
    codeBtnEl.onclick = redeemSecretCode;
    codeInputEl.addEventListener("keydown", (e) => {
      if (e.key === "Enter") redeemSecretCode();
    });
  }

  // Exclusive ADMIN Command Panel (only for ADMIN / ADMIN)
  let adminWrap = document.getElementById("eb-admin-wrap");
  if (!adminWrap) {
    adminWrap = document.createElement("div");
    adminWrap.id = "eb-admin-wrap";
    adminWrap.style.cssText = "position:fixed;top:10px;right:12px;z-index:60;display:none;flex-direction:column;align-items:flex-end;gap:6px;";
    adminWrap.innerHTML = `
      <button id="eb-admin-toggle" type="button" class="mini-btn" style="background:linear-gradient(90deg,#f2cc60,#ff7b72);color:#0d1117;border:none;font-weight:900;padding:5px 11px;border-radius:999px;box-shadow:0 4px 14px rgba(0,0,0,0.45);">⚡ ADMIN</button>
      <div id="eb-admin-panel" class="hidden" style="width:270px;background:rgba(13,17,23,0.95);border:1px solid #f2cc60;border-radius:12px;padding:10px;color:#e6edf3;font-size:11px;display:flex;flex-direction:column;gap:7px;box-shadow:0 10px 28px rgba(0,0,0,0.6);">
        <strong style="color:#f2cc60;font-size:12px;">⚡ ADMIN COMMANDS</strong>
        <div style="display:flex;gap:5px;">
          <input id="eb-cmd-input" type="text" placeholder="/god, /heal, /allguns, /maxgold, /tp_secret..." style="flex:1;min-width:0;padding:5px 7px;border-radius:6px;border:1px solid #30363d;background:#0d1117;color:#e6edf3;font-size:11px;" />
          <button id="eb-cmd-run" type="button" class="mini-btn" style="background:#f2cc60;color:#0d1117;border:none;font-weight:800;">Run</button>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
          <button type="button" data-ebcmd="/god" class="mini-btn">🛡️ /god</button>
          <button type="button" data-ebcmd="/heal" class="mini-btn">❤️ /heal</button>
          <button type="button" data-ebcmd="/allguns" class="mini-btn">🔫 /allguns</button>
          <button type="button" data-ebcmd="/tp_secret" class="mini-btn">🥚 /tp_secret</button>
          <button type="button" data-ebcmd="/maxgold" class="mini-btn">💰 /maxgold</button>
          <button type="button" data-ebcmd="/confetti" class="mini-btn">🎉 /confetti</button>
        </div>
        <div id="eb-cmd-status" style="color:#56d364;min-height:14px;"></div>
      </div>
    `;
    document.body.appendChild(adminWrap);
  }
  const adminToggle = document.getElementById("eb-admin-toggle");
  const adminPanel = document.getElementById("eb-admin-panel");
  const adminInput = document.getElementById("eb-cmd-input");
  const adminRun = document.getElementById("eb-cmd-run");
  const adminStatus = document.getElementById("eb-cmd-status");

  function syncAdminPanel() {
    if (adminWrap) adminWrap.style.display = isAdminAccount() ? "flex" : "none";
  }
  syncAdminPanel();

  function runAdminCmd(rawCmd) {
    if (!isAdminAccount()) return;
    const cmd = String(rawCmd || "").trim().toLowerCase();
    if (!cmd) return;
    if (cmd === "/confetti") {
      spawnMenuConfetti(["👑", "⚡", "🎉", "🔥"]);
      if (adminStatus) adminStatus.textContent = "Admin confetti launched!";
      return;
    }
    if (cmd === "/maxraiden") {
      skipRaidenLevel(50);
      addRaidenCredits(99999);
    }
    window.dispatchEvent(new CustomEvent("eb-admin-cmd", { detail: { cmd } }));
    if (adminStatus) adminStatus.textContent = `Executed ${cmd}`;
  }

  if (adminToggle && adminPanel) {
    adminToggle.onclick = () => adminPanel.classList.toggle("hidden");
  }
  if (adminRun && adminInput) {
    adminRun.onclick = () => { runAdminCmd(adminInput.value); adminInput.value = ""; };
    adminInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { runAdminCmd(adminInput.value); adminInput.value = ""; }
    });
  }
  adminWrap?.querySelectorAll("[data-ebcmd]").forEach((btn) => {
    btn.onclick = () => runAdminCmd(btn.dataset.ebcmd);
  });

  function getOrCreateGuestModal() {
    let gm = document.getElementById("guest-party-modal");
    if (!gm) {
      gm = document.createElement("div");
      gm.id = "guest-party-modal";
      gm.className = "overlay hidden";
      gm.style.zIndex = "36";
      gm.innerHTML = `
        <div class="panel" style="max-width:520px;text-align:left;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <h2 id="gp-title" style="color:#58a6ff;margin:0;font-size:20px;">👑 IN PARTY</h2>
            <span style="font-size:11px;color:#56d364;font-weight:800;">● CONNECTED</span>
          </div>
          <div style="background:rgba(88,166,255,0.1);border:1px solid #58a6ff;border-radius:10px;padding:12px;margin-bottom:12px;">
            <div style="font-size:11px;color:#79c0ff;font-weight:700;margin-bottom:4px;">HOST'S SCREEN / NEXT GAME</div>
            <div id="gp-host-screen" style="font-size:15px;font-weight:800;color:#f2cc60;">Browsing Game Menu...</div>
            <div style="font-size:11px;color:#c9d1d9;margin-top:4px;">When the host starts a game, your screen will automatically launch into it!</div>
          </div>
          <div style="font-size:12px;color:#56d364;font-weight:700;margin-bottom:6px;">PARTY MEMBERS</div>
          <div id="gp-members" style="display:flex;flex-direction:column;gap:6px;max-height:160px;overflow-y:auto;margin-bottom:14px;"></div>
          <button id="gp-leave-btn" class="secondary-btn" style="margin:0;width:100%;background:#da3633;color:#fff;">LEAVE PARTY</button>
        </div>
      `;
      document.body.appendChild(gm);
      gm.querySelector("#gp-leave-btn").onclick = () => {
        joinedRoom = null;
        gm.classList.add("hidden");
        updateStartBanner();
      };
    }
    return gm;
  }

  function isAnyGameScreenVisible() {
    const ids = ["ek-game-screen", "ek-setup-modal", "gd-root", "kart-root", "dino-root", "among-root", "pac-root", "td-root", "town-root", "tycoon-root"];
    return ids.some((id) => {
      const el = document.getElementById(id);
      return el && !el.classList.contains("hidden");
    });
  }

  function renderGuestPartyModal() {
    if (!joinedRoom) return;
    const gm = getOrCreateGuestModal();
    if (!joinedRoom.launchedGame && !isAnyGameScreenVisible()) {
      gm.classList.remove("hidden");
    } else {
      gm.classList.add("hidden");
    }
    gm.querySelector("#gp-title").textContent = `👑 IN ${joinedRoom.hostName.toUpperCase()}'S PARTY`;
    gm.querySelector("#gp-host-screen").textContent = joinedRoom.hostPreview || "Browsing Game Menu...";
    const list = gm.querySelector("#gp-members");
    const mems = joinedRoom.members && joinedRoom.members.length > 0 ? joinedRoom.members : [{ username: joinedRoom.hostName, nickname: "Host" }, { username: profile.username, nickname: profile.nickname }];
    list.innerHTML = mems
      .map((m) => `<div style="background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.12);border-radius:7px;padding:6px 10px;font-size:12px;"><strong>${m.username}</strong> <span style="color:#8b949e;">(${m.nickname || m.username})</span></div>`)
      .join("");
  }

  if (startScreen) {
    startScreen.querySelectorAll("button.primary-btn").forEach((btn) => {
      const updatePreview = () => {
        if (isHostingParty) {
          hostPreviewText = `Viewing: ${btn.textContent.trim()}`;
          broadcastHostState();
        }
      };
      btn.addEventListener("mouseenter", updatePreview);
      btn.addEventListener("focus", updatePreview);
    });
  }

  function launchGuestIntoGame(gameId, launchKey) {
    if (!joinedRoom || !gameId) return;
    if (joinedRoom.lastLaunchId === launchKey) return;
    joinedRoom.lastLaunchId = launchKey;
    joinedRoom.launchedGame = gameId;
    const gm = document.getElementById("guest-party-modal");
    if (gm) gm.classList.add("hidden");
    if (gateModal) gateModal.classList.add("hidden");
    if (partyModal) partyModal.classList.add("hidden");
    if (startScreen) startScreen.classList.add("hidden");
    if (onLaunchCallback) onLaunchCallback(gameId);
  }

  function sendHeartbeat() {
    if (!profile.username) return;
    const gameLabel = isHostingParty ? `Hosting: ${hostPreviewText}` : joinedRoom ? `In ${joinedRoom.hostName}'s Party` : "Online";
    if (channel) {
      channel.postMessage({
        type: "presence",
        id: selfId,
        username: profile.username,
        nickname: profile.nickname || profile.username,
        game: gameLabel,
      });
    }
    fetch("/api/lobby", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "heartbeat",
        id: selfId,
        username: profile.username,
        nickname: profile.nickname || profile.username,
        game: gameLabel,
      }),
    }).catch(() => {});
    if (isHostingParty) {
      broadcastHostState();
    }
  }

  async function pollLobby() {
    if (!profile.username) return;
    try {
      const res = await fetch(`/api/lobby?id=${encodeURIComponent(selfId)}`);
      if (res.ok) {
        const data = await res.json();
        const now = Date.now();
        for (const p of data.players || []) {
          if (p.id !== selfId) {
            livePeers.set(p.id, { ...p, seenAt: now });
          }
        }
        // Prune stale peers (> 12s)
        for (const [id, p] of livePeers.entries()) {
          if (now - (p.seenAt || 0) > 12000) livePeers.delete(id);
        }
        if (data.invites && data.invites.length > 0) {
          const inv = data.invites[0];
          handleIncomingInvite(inv.fromId, inv.fromUsername, inv.fromNickname);
        }
        if (Array.isArray(data.acceptedMembers)) {
          let added = false;
          for (const m of data.acceptedMembers) {
            if (m && m.id && !partyMembers.some((x) => x.id === m.id) && 1 + partyMembers.length < 15) {
              partyMembers.push(m);
              added = true;
            }
          }
          if (added) {
            updateStartBanner();
            broadcastHostState();
          }
        }
      }
      if (joinedRoom && !isHostingParty) {
        const rRes = await fetch(`/api/room?roomId=${encodeURIComponent(joinedRoom.roomId)}`);
        if (rRes.ok) {
          const rData = await rRes.json();
          if (rData.room?.state) {
            joinedRoom.hostPreview = rData.room.state.hostPreview || joinedRoom.hostPreview;
            joinedRoom.members = rData.room.state.members || joinedRoom.members;
            renderGuestPartyModal();
          }
          if (rData.room && rData.room.game) {
            const launchKey = rData.room.launchId || rData.room.game;
            launchGuestIntoGame(rData.room.game, launchKey);
          } else if (rData.room && rData.room.game === null && !isAnyGameScreenVisible()) {
            joinedRoom.launchedGame = null;
            joinedRoom.lastLaunchId = null;
          }
        }
      }
      const cRes = await fetch("/api/chat");
      if (cRes.ok) {
        const cData = await cRes.json();
        if (Array.isArray(cData.messages)) cData.messages.forEach(pushGlobalChatMsg);
      }
    } catch {
      // Offline/static fallback uses BroadcastChannel only
    }
    if (!partyModal.classList.contains("hidden")) renderPartyModal();
  }

  let activeInviteKey = null;
  function handleIncomingInvite(fromId, fromUsername, fromNickname) {
    const key = `${fromId}_${fromUsername}`;
    if (activeInviteKey === key || (joinedRoom && joinedRoom.hostId === fromId)) return;
    activeInviteKey = key;

    let invModal = document.getElementById("incoming-invite-modal");
    if (!invModal) {
      invModal = document.createElement("div");
      invModal.id = "incoming-invite-modal";
      invModal.className = "overlay";
      invModal.style.zIndex = "50";
      invModal.innerHTML = `
        <div class="panel" style="max-width:400px;border:2px solid #58a6ff;">
          <h2 style="color:#58a6ff;margin-bottom:6px;">📩 PARTY INVITE!</h2>
          <p id="inv-modal-text" style="color:#e6edf3;font-size:14px;margin-bottom:16px;"></p>
          <div style="display:flex;gap:10px;justify-content:center;">
            <button id="inv-accept-btn" class="primary-btn" style="margin:0;flex:1;background:#238636;">ACCEPT &amp; JOIN</button>
            <button id="inv-decline-btn" class="secondary-btn" style="margin:0;flex:1;">DECLINE</button>
          </div>
        </div>
      `;
      document.body.appendChild(invModal);
    }
    invModal.querySelector("#inv-modal-text").textContent = `${fromUsername} (NickName: ${fromNickname}) invited you to their party!`;
    invModal.classList.remove("hidden");

    invModal.querySelector("#inv-accept-btn").onclick = () => {
      activeInviteKey = null;
      invModal.classList.add("hidden");
      if (gateModal) gateModal.classList.add("hidden");
      if (partyModal) partyModal.classList.add("hidden");
      if (startScreen) startScreen.classList.remove("hidden");
      joinedRoom = { roomId: fromId, hostId: fromId, hostName: fromUsername, hostPreview: "Browsing Game Menu...", members: [], launchedGame: null, lastLaunchId: null };
      isHostingParty = false;
      fetch("/api/lobby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "accept",
          fromId,
          toId: selfId,
          member: { id: selfId, username: profile.username, nickname: profile.nickname },
        }),
      }).catch(() => {});
      if (channel) {
        channel.postMessage({
          type: "accept",
          toId: fromId,
          member: { id: selfId, username: profile.username, nickname: profile.nickname },
        });
      }
      updateStartBanner();
      renderGuestPartyModal();
    };

    invModal.querySelector("#inv-decline-btn").onclick = () => {
      activeInviteKey = null;
      invModal.classList.add("hidden");
    };
  }

  if (channel) {
    channel.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || msg.id === selfId) return;
      if (msg.type === "presence") {
        livePeers.set(msg.id, {
          id: msg.id,
          username: msg.username,
          nickname: msg.nickname,
          game: msg.game || "Online",
          seenAt: Date.now(),
        });
        if (!partyModal.classList.contains("hidden")) renderPartyModal();
      } else if (msg.type === "invite" && msg.toId === selfId) {
        handleIncomingInvite(msg.fromId, msg.fromUsername, msg.fromNickname);
      } else if (msg.type === "accept" && msg.toId === selfId && msg.member) {
        if (!partyMembers.some((m) => m.id === msg.member.id) && 1 + partyMembers.length < 15) {
          partyMembers.push(msg.member);
          if (!partyModal.classList.contains("hidden")) renderPartyModal();
          updateStartBanner();
          broadcastHostState();
        }
      } else if (msg.type === "host_state" && joinedRoom && msg.roomId === joinedRoom.roomId) {
        joinedRoom.hostPreview = msg.hostPreview;
        joinedRoom.members = msg.members;
        renderGuestPartyModal();
      } else if (msg.type === "menu" && joinedRoom && msg.roomId === joinedRoom.roomId) {
        joinedRoom.launchedGame = null;
        joinedRoom.lastLaunchId = null;
        if (msg.state?.hostPreview) joinedRoom.hostPreview = msg.state.hostPreview;
        renderGuestPartyModal();
      } else if (msg.type === "launch" && joinedRoom && msg.roomId === joinedRoom.roomId) {
        const launchKey = msg.launchId || msg.game;
        launchGuestIntoGame(msg.game, launchKey);
      } else if (msg.type === "global_chat" && msg.msg) {
        pushGlobalChatMsg(msg.msg);
      }
    };
  }

  function renderPartyModal() {
    const total = 1 + partyMembers.length;
    partyCountEl.textContent = `${total} / 15`;

    partyRosterEl.innerHTML = "";
    const hostCard = document.createElement("div");
    hostCard.style.cssText = "background:rgba(86,211,100,0.12);border:1px solid #56d364;border-radius:8px;padding:7px 10px;font-size:12px;";
    hostCard.innerHTML = `<strong style="color:#56d364;">👑 ${profile.username} (YOU)</strong><div style="font-size:11px;color:#c9d1d9;">NickName: ${profile.nickname}</div>`;
    partyRosterEl.appendChild(hostCard);

    partyMembers.forEach((m) => {
      const row = document.createElement("div");
      row.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;font-size:12px;";
      row.innerHTML = `<div><strong>${m.username}</strong><div style="font-size:10px;color:#79c0ff;">NickName: ${m.nickname}</div></div>`;
      const kickBtn = document.createElement("button");
      kickBtn.className = "mini-btn";
      kickBtn.style.borderColor = "#ff7b72";
      kickBtn.style.color = "#ff7b72";
      kickBtn.textContent = "Remove";
      kickBtn.onclick = () => {
        partyMembers = partyMembers.filter((x) => x.id !== m.id);
        renderPartyModal();
      };
      row.appendChild(kickBtn);
      partyRosterEl.appendChild(row);
    });

    const onlinePool = [...livePeers.values()];
    partyOnlineEl.innerHTML = "";
    if (onlinePool.length === 0) {
      const empty = document.createElement("p");
      empty.style.cssText = "font-size:11px;color:#8b949e;margin:6px 0;line-height:1.4;";
      empty.textContent =
        "No other real players are online right now. Open another browser tab/window at this URL to see & invite real players!";
      partyOnlineEl.appendChild(empty);
      return;
    }

    onlinePool.forEach((p) => {
      const inParty = partyMembers.some((m) => m.id === p.id);
      const full = 1 + partyMembers.length >= 15;
      const row = document.createElement("div");
      row.style.cssText = "background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;font-size:12px;";
      row.innerHTML = `<div><strong>${p.username}</strong> <span style="font-size:10px;color:#56d364;">• ${p.game}</span><div style="font-size:10px;color:#79c0ff;">NickName: ${p.nickname}</div></div>`;
      const invBtn = document.createElement("button");
      invBtn.className = "mini-btn";
      invBtn.disabled = inParty || full;
      invBtn.style.borderColor = inParty ? "#56d364" : "#58a6ff";
      invBtn.textContent = inParty ? "Joined ✓" : full ? "Full" : "Invite";
      invBtn.onclick = () => {
        if (inParty || full) return;
        fetch("/api/lobby", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "invite",
            toId: p.id,
            fromId: selfId,
            fromUsername: profile.username,
            fromNickname: profile.nickname,
          }),
        }).catch(() => {});
        if (channel) {
          channel.postMessage({
            type: "invite",
            toId: p.id,
            fromId: selfId,
            fromUsername: profile.username,
            fromNickname: profile.nickname,
          });
        }
        invBtn.textContent = "Invited!";
        invBtn.disabled = true;
      };
      row.appendChild(invBtn);
      partyOnlineEl.appendChild(row);
    });
  }

  singleBtn.onclick = async () => {
    if (!(await saveProfileFromInputs())) return;
    isHostingParty = false;
    gateModal.classList.add("hidden");
    updateStartBanner();
    startScreen.classList.remove("hidden");
  };

  hostBtn.onclick = async () => {
    if (!(await saveProfileFromInputs())) return;
    isHostingParty = true;
    hostPreviewText = "In Party Lobby (Inviting Players)";
    gateModal.classList.add("hidden");
    renderPartyModal();
    partyModal.classList.remove("hidden");
    broadcastHostState();
  };

  partyCloseBtn.onclick = () => {
    partyModal.classList.add("hidden");
    hostPreviewText = "Browsing Game Menu";
    updateStartBanner();
    startScreen.classList.remove("hidden");
    broadcastHostState();
  };

  partyLaunchBtn.onclick = () => {
    partyModal.classList.add("hidden");
    hostPreviewText = "Browsing Game Menu";
    updateStartBanner();
    startScreen.classList.remove("hidden");
    broadcastHostState();
  };

  partyBackGateBtn.onclick = () => {
    partyModal.classList.add("hidden");
    gateModal.classList.remove("hidden");
  };

  startOpenPartyBtn.onclick = () => {
    startScreen.classList.add("hidden");
    gateModal.classList.remove("hidden");
  };

  setInterval(() => {
    sendHeartbeat();
    pollLobby();
  }, 1200);
}
