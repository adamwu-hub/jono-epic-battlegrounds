const LB_KEY = "eb_leaderboard_v1";

const DEFAULT_LB = {
  catovMostKills: 0,
  brWins: 0,
  kartWins: 0,
  gdClears: 0,
  ctfWins: 0,
  ekWins: 0,
  pkBadges: 0,
  raidenMaxLevel: 0,
};

export function loadLeaderboard() {
  try {
    const raw = localStorage.getItem(LB_KEY);
    if (raw) return { ...DEFAULT_LB, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return { ...DEFAULT_LB };
}

function saveLeaderboard(lb) {
  localStorage.setItem(LB_KEY, JSON.stringify(lb));
}

export function recordMaxStat(key, value) {
  const lb = loadLeaderboard();
  if (value > (lb[key] || 0)) {
    lb[key] = value;
    saveLeaderboard(lb);
  }
  return lb;
}

export function incrementStat(key, amount = 1) {
  const lb = loadLeaderboard();
  lb[key] = (lb[key] || 0) + amount;
  saveLeaderboard(lb);
  return lb;
}

export function renderStartLeaderboard() {
  const container = document.getElementById("start-leaderboard");
  if (!container) return;
  const lb = loadLeaderboard();
  const totalWins = lb.brWins + lb.kartWins + lb.gdClears + lb.ctfWins + lb.ekWins;

  const rows = [
    { label: "Total Game Wins", val: totalWins, color: "#f2cc60" },
    { label: "Catov Most Kills", val: lb.catovMostKills, color: "#3fb950" },
    { label: "Battle Royale Wins", val: lb.brWins, color: "#58a6ff" },
    { label: "Kart 8 1st Places", val: lb.kartWins, color: "#f2cc60" },
    { label: "GD Levels Cleared", val: lb.gdClears, color: "#56d364" },
    { label: "CTF 3D Wins", val: lb.ctfWins, color: "#ff7b72" },
    { label: "Exploding Kittens Wins", val: lb.ekWins, color: "#ffa657" },
    { label: "Pokémon Arena Badges", val: lb.pkBadges, color: "#d2a8ff" },
    { label: "Raiden Highest Level", val: lb.raidenMaxLevel, color: "#79c0ff" },
  ];

  container.innerHTML = rows
    .map(
      (r) =>
        `<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);border-radius:8px;padding:6px 10px;display:flex;justify-content:space-between;align-items:center;font-size:11px;"><span style="color:#c9d1d9;">${r.label}</span><strong style="color:${r.color};">${r.val}</strong></div>`
    )
    .join("");
}
