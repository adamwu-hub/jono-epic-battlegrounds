import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { createPartyPlayerSync } from "./lobby.js";

const STORAGE_COINS_KEY = "eb_ctf_coins_v1";
const STORAGE_UNLOCKS_KEY = "eb_ctf_unlocks_v1";

export const CTF_GUNS = [
  {
    id: "pistol",
    name: "Tactical Pistol",
    cost: 0,
    damage: 24,
    fireRate: 0.24,
    pellets: 1,
    spread: 0.015,
    speed: 145,
    magSize: 12,
    reloadTime: 1.0,
    range: 140,
    color: "#79c0ff",
    hex: 0x79c0ff,
    desc: "Reliable sidearm. Fast reload and steady accuracy.",
  },
  {
    id: "smg",
    name: "Burst SMG",
    cost: 30,
    damage: 15,
    fireRate: 0.09,
    pellets: 1,
    spread: 0.045,
    speed: 140,
    magSize: 30,
    reloadTime: 1.25,
    range: 120,
    color: "#56d364",
    hex: 0x56d364,
    desc: "High fire rate for fast flag-running skirmishes.",
  },
  {
    id: "shotgun",
    name: "Combat Shotgun",
    cost: 55,
    damage: 14,
    fireRate: 0.65,
    pellets: 6,
    spread: 0.11,
    speed: 125,
    magSize: 6,
    reloadTime: 1.5,
    range: 75,
    color: "#ffa657",
    hex: 0xffa657,
    desc: "6-pellet blast that shreds defenders up close.",
  },
  {
    id: "rifle",
    name: "Assault Rifle",
    cost: 85,
    damage: 23,
    fireRate: 0.13,
    pellets: 1,
    spread: 0.025,
    speed: 165,
    magSize: 28,
    reloadTime: 1.4,
    range: 165,
    color: "#58a6ff",
    hex: 0x58a6ff,
    desc: "Balanced mid-range rifle with crisp accuracy.",
  },
  {
    id: "lmg",
    name: "Heavy LMG",
    cost: 120,
    damage: 20,
    fireRate: 0.1,
    pellets: 1,
    spread: 0.04,
    speed: 155,
    magSize: 60,
    reloadTime: 2.0,
    range: 160,
    color: "#d2a8ff",
    hex: 0xd2a8ff,
    desc: "Massive 60-round magazine for suppressive fire.",
  },
  {
    id: "sniper",
    name: "Rail Sniper",
    cost: 160,
    damage: 78,
    fireRate: 0.9,
    pellets: 1,
    spread: 0.003,
    speed: 260,
    magSize: 5,
    reloadTime: 1.7,
    range: 240,
    color: "#f2cc60",
    hex: 0xf2cc60,
    desc: "Ultra-fast precision bolt with massive damage.",
  },
  {
    id: "plasma",
    name: "Plasma Blaster",
    cost: 210,
    damage: 34,
    fireRate: 0.18,
    pellets: 1,
    spread: 0.015,
    speed: 135,
    magSize: 22,
    reloadTime: 1.35,
    splash: 9.0,
    color: "#39d353",
    hex: 0x39d353,
    desc: "Energy bolts that burst with splash damage on impact.",
  },
  {
    id: "minigun",
    name: "Vulcan Minigun",
    cost: 280,
    damage: 16,
    fireRate: 0.055,
    pellets: 1,
    spread: 0.055,
    speed: 160,
    magSize: 90,
    reloadTime: 2.2,
    color: "#ff7b72",
    hex: 0xff7b72,
    desc: "Relentless bullet storm. Clears entire lanes.",
  },
];

// Huge 3D Arena: X in [-320, 320] (640 units), Z in [-175, 175] (350 units)
const HALF_X = 320;
const HALF_Z = 175;
const WIN_SCORE = 3;
const SHIELD_MAX = 80;
const SHIELD_COOLDOWN_SEC = 8.0;

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function startCaptureTheFlag({ onBackToMenu }) {
  const canvas2d = document.getElementById("game-canvas");
  const hud2d = document.getElementById("hud");
  const container = document.getElementById("fps-3d-container");

  const hud = document.getElementById("ctf-hud");
  const hpFill = document.getElementById("ctf-hp-fill");
  const shieldFill = document.getElementById("ctf-shield-fill");
  const hpText = document.getElementById("ctf-hp-text");
  const shieldStatusEl = document.getElementById("ctf-shield-status");
  const gunNameEl = document.getElementById("ctf-gun-name");
  const ammoTextEl = document.getElementById("ctf-ammo-text");
  const blueScoreEl = document.getElementById("ctf-blue-score");
  const redScoreEl = document.getElementById("ctf-red-score");
  const flagStatusEl = document.getElementById("ctf-flag-status");
  const coinsEl = document.getElementById("ctf-coins");
  const killsEl = document.getElementById("ctf-kills");
  const bannerEl = document.getElementById("ctf-banner");
  const hotbarEl = document.getElementById("ctf-hotbar");
  const minimapCanvas = document.getElementById("ctf-minimap");
  const mctx = minimapCanvas.getContext("2d");

  const armoryBtn = document.getElementById("ctf-armory-btn");
  const exitBtn = document.getElementById("ctf-exit-btn");
  const armoryModal = document.getElementById("ctf-armory-modal");
  const armoryCloseBtn = document.getElementById("ctf-armory-close");
  const armoryCoinsEl = document.getElementById("ctf-armory-coins");
  const armoryGridEl = document.getElementById("ctf-armory-grid");

  const gameoverModal = document.getElementById("ctf-gameover-modal");
  const resultTitleEl = document.getElementById("ctf-result-title");
  const resultSubEl = document.getElementById("ctf-result-sub");
  const playAgainBtn = document.getElementById("ctf-play-again-btn");
  const menuBtn = document.getElementById("ctf-menu-btn");

  hud2d.classList.add("hidden");
  canvas2d.classList.add("hidden");
  container.classList.remove("hidden");
  container.innerHTML = "";
  hud.classList.remove("hidden");
  armoryModal.classList.add("hidden");
  gameoverModal.classList.add("hidden");

  let coins = Number(localStorage.getItem(STORAGE_COINS_KEY) || 0);
  let unlockedGuns = new Set(JSON.parse(localStorage.getItem(STORAGE_UNLOCKS_KEY) || '["pistol"]'));
  unlockedGuns.add("pistol");
  function saveProgress() {
    localStorage.setItem(STORAGE_COINS_KEY, String(coins));
    localStorage.setItem(STORAGE_UNLOCKS_KEY, JSON.stringify([...unlockedGuns]));
  }

  // Three.js Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x090d16);
  scene.fog = new THREE.FogExp2(0x090d16, 0.0045);

  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 550);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0x8fa8cc, 0.75));
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
  dirLight.position.set(60, 140, 50);
  scene.add(dirLight);

  // Lava glow light
  const lavaLight = new THREE.PointLight(0xff5500, 3.5, 160);
  lavaLight.position.set(0, 10, 0);
  scene.add(lavaLight);

  // World Geometry: Walls (blocking boxes), Tunnel Walls, & Platforms (jumpable surfaces)
  const walls = []; // { minX, maxX, minZ, maxZ, topY }
  const tunnelWalls = []; // active only when entity.y < -1.0
  const platforms = []; // { minX, maxX, minZ, maxZ, topY }

  function addBox(x, y, z, w, h, d, color, emissive = 0x000000, isPlatform = false, isTunnelWall = false) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive,
      roughness: 0.75,
      metalness: 0.15,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y + h / 2, z);
    scene.add(mesh);

    const box = {
      minX: x - w / 2,
      maxX: x + w / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      topY: y + h,
    };
    if (isTunnelWall) tunnelWalls.push(box);
    else if (isPlatform) platforms.push(box);
    else walls.push(box);
    return mesh;
  }

  function addFloorPlane(x, z, w, d, mat, y = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  }

  // Main Ground Floor (Blue Side X=[-320,-64], Red Side X=[64,320]; cut-outs at X=±[70..115], Z=[-10..10] for Underground Tunnel!)
  const floorMatBlue = new THREE.MeshStandardMaterial({ color: 0x132038, roughness: 0.9 });
  const floorMatRed = new THREE.MeshStandardMaterial({ color: 0x2b141c, roughness: 0.9 });
  const floorMatBridge = new THREE.MeshStandardMaterial({ color: 0x222a3a, roughness: 0.8 });

  // Blue Side around tunnel entrance (tunnel hole X in [-115, -70], Z in [-10, 10])
  addFloorPlane(-217.5, 0, 205, 350, floorMatBlue); // X: -320 to -115
  addFloorPlane(-67, 0, 6, 350, floorMatBlue); // X: -70 to -64
  addFloorPlane(-92.5, -92.5, 45, 165, floorMatBlue); // Z: -175 to -10
  addFloorPlane(-92.5, 92.5, 45, 165, floorMatBlue); // Z: 10 to 175

  // Red Side around tunnel entrance (tunnel hole X in [70, 115], Z in [-10, 10])
  addFloorPlane(217.5, 0, 205, 350, floorMatRed); // X: 115 to 320
  addFloorPlane(67, 0, 6, 350, floorMatRed); // X: 64 to 70
  addFloorPlane(92.5, -92.5, 45, 165, floorMatRed); // Z: -175 to -10
  addFloorPlane(92.5, 92.5, 45, 165, floorMatRed); // Z: 10 to 175

  // Side flank bridges around lava (Z in [-175, -125] and [125, 175])
  for (const bz of [-150, 150]) {
    addFloorPlane(0, bz, 128, 50, floorMatBridge);
  }

  // Lava Pit in midfield (X in [-64, 64], Z in [-125, 125])
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xff4500,
    emissive: 0xff3300,
    emissiveIntensity: 1.4,
    roughness: 0.4,
  });
  addFloorPlane(0, 0, 128, 250, lavaMat, -0.35);

  // === UNDERGROUND TUNNEL (Underneath the Lava Pit at Y = -12) ===
  const tunnelFloorMat = new THREE.MeshStandardMaterial({ color: 0x162235, roughness: 0.85 });
  addFloorPlane(0, 0, 230, 22, tunnelFloorMat, -12);
  // Tunnel Ceiling (visual roof sealing under lava; not in tunnelWalls so players at Y=-12 walk freely underneath)
  const tunnelCeiling = new THREE.Mesh(
    new THREE.BoxGeometry(144, 1.5, 22),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x091326, roughness: 0.85 })
  );
  tunnelCeiling.position.set(0, -3.75, 0);
  scene.add(tunnelCeiling);
  // Tunnel Side Walls
  addBox(0, -12, -10.5, 230, 12, 1.5, 0x1e293b, 0x082032, false, true);
  addBox(0, -12, 10.5, 230, 12, 1.5, 0x1e293b, 0x082032, false, true);
  // Glowing Tunnel Lights
  for (let tx = -75; tx <= 75; tx += 30) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.35, 1.2),
      new THREE.MeshStandardMaterial({ color: 0x39c5cf, emissive: 0x39c5cf, emissiveIntensity: 1.5 })
    );
    strip.position.set(tx, -4.7, 0);
    scene.add(strip);
    const tl = new THREE.PointLight(0x39c5cf, 1.1, 36);
    tl.position.set(tx, -6, 0);
    scene.add(tl);
  }
  // Stepped Tunnel Entry Ramps (Blue X=-115..-70, Red X=70..115)
  const rampSteps = 10;
  for (let i = 0; i < rampSteps; i++) {
    const t = i / (rampSteps - 1);
    const stepY = -12 * t;
    const bx = -113 + i * 4.2;
    const rx = 113 - i * 4.2;
    addBox(bx, stepY - 0.8, 0, 4.6, 0.8, 19, 0x26354d, 0x0a1c30, true);
    addBox(rx, stepY - 0.8, 0, 4.6, 0.8, 19, 0x4d2635, 0x300a1c, true);
  }

  // Outer Arena Boundary Walls
  addBox(0, 0, -HALF_Z - 2, HALF_X * 2 + 8, 14, 4, 0x1f2937);
  addBox(0, 0, HALF_Z + 2, HALF_X * 2 + 8, 14, 4, 0x1f2937);
  addBox(-HALF_X - 2, 0, 0, 4, 14, HALF_Z * 2 + 8, 0x1f2937);
  addBox(HALF_X + 2, 0, 0, 4, 14, HALF_Z * 2 + 8, 0x1f2937);

  // === MAZE ON BOTH SIDES OF THE MAP ===
  const mazeSegments = [
    // Inner maze ring near bases
    { x: -245, z: -55, w: 7, d: 78 },
    { x: -245, z: 55, w: 7, d: 78 },
    { x: -210, z: 0, w: 7, d: 88 },
    { x: -215, z: -108, w: 68, d: 7 },
    { x: -215, z: 108, w: 68, d: 7 },
    // Mid maze corridors
    { x: -165, z: -55, w: 54, d: 7 },
    { x: -165, z: 55, w: 54, d: 7 },
    { x: -158, z: -125, w: 7, d: 54 },
    { x: -158, z: 125, w: 7, d: 54 },
    { x: -130, z: 0, w: 7, d: 62 },
    { x: -96, z: -84, w: 7, d: 54 },
    { x: -96, z: 84, w: 7, d: 54 },
    { x: -78, z: -38, w: 7, d: 34 },
    { x: -78, z: 38, w: 7, d: 34 },
  ];

  for (const m of mazeSegments) {
    addBox(m.x, 0, m.z, m.w, 8.5, m.d, 0x1e2d4a, 0x081630);
    addBox(-m.x, 0, m.z, m.w, 8.5, m.d, 0x421e28, 0x260810);
  }

  // === LAVA OBSTACLE COURSE (Stepping Stones & Jump Platforms) ===
  const lavaCourse = [
    // Center Parkour Route
    { x: -50, y: 0.4, z: 0, w: 11, h: 0.8, d: 13 },
    { x: -32, y: 1.1, z: -12, w: 10, h: 0.9, d: 11 },
    { x: -12, y: 1.8, z: 6, w: 11, h: 1.0, d: 12 },
    { x: 12, y: 1.8, z: -8, w: 11, h: 1.0, d: 12 },
    { x: 32, y: 1.1, z: 10, w: 10, h: 0.9, d: 11 },
    { x: 50, y: 0.4, z: 0, w: 11, h: 0.8, d: 13 },

    // North Lava Obstacle Route
    { x: -48, y: 0.5, z: -80, w: 11, h: 0.8, d: 11 },
    { x: -24, y: 1.2, z: -92, w: 10, h: 0.8, d: 11 },
    { x: 0, y: 1.7, z: -78, w: 12, h: 0.9, d: 12 },
    { x: 24, y: 1.2, z: -92, w: 10, h: 0.8, d: 11 },
    { x: 48, y: 0.5, z: -80, w: 11, h: 0.8, d: 11 },

    // South Lava Obstacle Route
    { x: -48, y: 0.5, z: 80, w: 11, h: 0.8, d: 11 },
    { x: -24, y: 1.2, z: 92, w: 10, h: 0.8, d: 11 },
    { x: 0, y: 1.7, z: 78, w: 12, h: 0.9, d: 12 },
    { x: 24, y: 1.2, z: 92, w: 10, h: 0.8, d: 11 },
    { x: 48, y: 0.5, z: 80, w: 11, h: 0.8, d: 11 },
  ];

  for (const p of lavaCourse) {
    addBox(p.x, p.y - p.h, p.z, p.w, p.h, p.d, 0x3b4252, 0x141820, true);
  }

  // === SKY OBBY (Wide, Easy-to-Jump High-Altitude Parkour at Y = 20..27.5, Z = -45) ===
  const skyObbyPlatforms = [
    { x: -155, y: 20, z: -45, w: 20, h: 1.2, d: 18, col: 0x38bdf8, em: 0x0c4a6e },
    { x: -130, y: 21.5, z: -42, w: 15, h: 1.2, d: 15, col: 0xa78bfa, em: 0x3b0764 },
    { x: -105, y: 23, z: -48, w: 15, h: 1.2, d: 15, col: 0xf472b6, em: 0x500724 },
    { x: -80, y: 24.5, z: -43, w: 15, h: 1.2, d: 15, col: 0x38bdf8, em: 0x0c4a6e },
    { x: -52, y: 26, z: -47, w: 16, h: 1.2, d: 16, col: 0xfbbf24, em: 0x78350f },
    { x: -30, y: 26.8, z: -45, w: 15, h: 1.2, d: 16, col: 0x38bdf8, em: 0x0c4a6e },
    { x: 0, y: 27.5, z: -45, w: 32, h: 1.5, d: 24, col: 0xf2cc60, em: 0x9e6e0a }, // Crown Platform!
    { x: 30, y: 26.8, z: -45, w: 15, h: 1.2, d: 16, col: 0x38bdf8, em: 0x0c4a6e },
    { x: 52, y: 26, z: -47, w: 16, h: 1.2, d: 16, col: 0xfbbf24, em: 0x78350f },
    { x: 80, y: 24.5, z: -43, w: 15, h: 1.2, d: 15, col: 0x38bdf8, em: 0x0c4a6e },
    { x: 105, y: 23, z: -48, w: 15, h: 1.2, d: 15, col: 0xf472b6, em: 0x500724 },
    { x: 130, y: 21.5, z: -42, w: 15, h: 1.2, d: 15, col: 0xa78bfa, em: 0x3b0764 },
    { x: 155, y: 20, z: -45, w: 20, h: 1.2, d: 18, col: 0x38bdf8, em: 0x0c4a6e },
  ];
  for (const sp of skyObbyPlatforms) {
    addBox(sp.x, sp.y - sp.h, sp.z, sp.w, sp.h, sp.d, sp.col, sp.em, true);
  }

  // === ZIPLINES (Press E near any Zipline Tower to ride!) ===
  const ziplines = [
    { start: { x: -165, y: 2.2, z: -145 }, end: { x: 165, y: 2.2, z: -145 }, color: 0x39c5cf, label: "NORTH FLANK ZIPLINE" },
    { start: { x: -165, y: 2.2, z: 145 }, end: { x: 165, y: 2.2, z: 145 }, color: 0x39c5cf, label: "SOUTH FLANK ZIPLINE" },
    { start: { x: -260, y: 2.2, z: -45 }, end: { x: -150, y: 21.5, z: -45 }, color: 0xf2cc60, label: "BLUE -> SKY OBBY ZIPLINE" },
    { start: { x: 260, y: 2.2, z: -45 }, end: { x: 150, y: 21.5, z: -45 }, color: 0xf2cc60, label: "RED -> SKY OBBY ZIPLINE" },
  ];
  for (const zl of ziplines) {
    for (const pt of [zl.start, zl.end]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.6, 0.9, 4.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x475569, emissive: zl.color, emissiveIntensity: 0.35 })
      );
      post.position.set(pt.x, pt.y - 0.5, pt.z);
      scene.add(post);
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.9),
        new THREE.MeshStandardMaterial({ color: zl.color, emissive: zl.color, emissiveIntensity: 1.2 })
      );
      beacon.position.set(pt.x, pt.y + 2.2, pt.z);
      scene.add(beacon);
    }
    const pA = new THREE.Vector3(zl.start.x, zl.start.y + 1.4, zl.start.z);
    const pB = new THREE.Vector3(zl.end.x, zl.end.y + 1.4, zl.end.z);
    const len = pA.distanceTo(pB);
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, len, 8),
      new THREE.MeshStandardMaterial({ color: zl.color, emissive: zl.color, emissiveIntensity: 0.9 })
    );
    cable.position.copy(pA).add(pB).multiplyScalar(0.5);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pB.clone().sub(pA).normalize());
    scene.add(cable);
  }

  // Boost Pads (Flanks + Sky Obby Launchers)
  const boostPads = [
    { x: 0, z: -150, r: 5.5, vy: 0 },
    { x: 0, z: 150, r: 5.5, vy: 0 },
    { x: -165, z: -45, r: 5.0, vy: 32 },
    { x: 165, z: -45, r: 5.0, vy: 32 },
  ];
  for (const bp of boostPads) {
    const padMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(bp.r - 0.3, bp.r, 0.35, 20),
      new THREE.MeshStandardMaterial({
        color: bp.vy > 0 ? 0xa371f7 : 0x3fb950,
        emissive: bp.vy > 0 ? 0x6e40c9 : 0x2ea043,
        emissiveIntensity: 0.95,
      })
    );
    padMesh.position.set(bp.x, 0.18, bp.z);
    scene.add(padMesh);
  }

  // Pickups (Medkits & Bonus Coins on lava platforms, flanks, underground tunnel, & Sky Obby!)
  const pickups = [
    { x: 0, y: 2.6, z: -78, kind: "medkit", active: true, timer: 0 },
    { x: 0, y: 2.6, z: 78, kind: "medkit", active: true, timer: 0 },
    { x: -12, y: 2.8, z: 6, kind: "coins", active: true, timer: 0 },
    { x: 0, y: 1.0, z: -150, kind: "coins", active: true, timer: 0 },
    { x: 0, y: 1.0, z: 150, kind: "coins", active: true, timer: 0 },
    // Underground Tunnel Loot
    { x: 0, y: -11.0, z: 0, kind: "medkit", active: true, timer: 0 },
    { x: -24, y: -11.0, z: 0, kind: "coins", active: true, timer: 0 },
    { x: 24, y: -11.0, z: 0, kind: "coins", active: true, timer: 0 },
    // Sky Obby Crown Platform Mega Loot
    { x: 0, y: 28.7, z: -45, kind: "coins", active: true, timer: 0 },
    { x: -5, y: 28.7, z: -45, kind: "medkit", active: true, timer: 0 },
    { x: 5, y: 28.7, z: -45, kind: "coins", active: true, timer: 0 },
  ];
  for (const p of pickups) {
    const geo = p.kind === "medkit" ? new THREE.BoxGeometry(1.8, 1.8, 1.8) : new THREE.OctahedronGeometry(1.3);
    const mat = new THREE.MeshStandardMaterial({
      color: p.kind === "medkit" ? 0x3fb950 : 0xf2cc60,
      emissive: p.kind === "medkit" ? 0x2ea043 : 0xd29922,
      emissiveIntensity: 0.8,
    });
    p.mesh = new THREE.Mesh(geo, mat);
    p.mesh.position.set(p.x, p.y, p.z);
    scene.add(p.mesh);
  }

  // Team Bases & Flags
  const blueBase = { x: -285, z: 0 };
  const redBase = { x: 285, z: 0 };

  function makeBasePad(x, z, colorHex) {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(7, 7, 0.25, 28),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.45 })
    );
    ring.position.set(x, 0.12, z);
    scene.add(ring);
  }
  makeBasePad(blueBase.x, blueBase.z, 0x1f6feb);
  makeBasePad(redBase.x, redBase.z, 0xda3633);

  function createFlagObject(team, x, z, colorHex) {
    const group = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff })
    );
    pole.position.y = 3;
    group.add(pole);

    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.6, 0.18),
      new THREE.MeshStandardMaterial({ color: colorHex, emissive: colorHex, emissiveIntensity: 0.7 })
    );
    banner.position.set(1.3, 4.9, 0);
    group.add(banner);

    // Tall sky beacon beam
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 0.5, 45, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
    );
    beam.position.y = 22.5;
    group.add(beam);

    group.position.set(x, 0, z);
    scene.add(group);
    return {
      team,
      homeX: x,
      homeZ: z,
      x,
      y: 0,
      z,
      state: "base", // base | carried | dropped
      carrier: null,
      dropTimer: 0,
      mesh: group,
    };
  }

  const flags = {
    blue: createFlagObject("blue", blueBase.x, blueBase.z, 0x58a6ff),
    red: createFlagObject("red", redBase.x, redBase.z, 0xff7b72),
  };

  // First-Person Viewmodel (Gun + Energy Shield)
  const gunPivot = new THREE.Group();
  const gunBodyMat = new THREE.MeshStandardMaterial({ color: 0x30363d, metalness: 0.6, roughness: 0.3 });
  const gunAccentMat = new THREE.MeshStandardMaterial({ color: 0x79c0ff, emissive: 0x79c0ff, emissiveIntensity: 0.5 });
  const gunBody = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.65), gunBodyMat);
  const gunBarrel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.45), gunAccentMat);
  gunBarrel.position.set(0, 0.04, -0.45);
  gunPivot.add(gunBody, gunBarrel);
  gunPivot.position.set(0.32, -0.26, -0.55);
  camera.add(gunPivot);

  const muzzleLight = new THREE.PointLight(0xf2cc60, 0, 14);
  muzzleLight.position.set(0.32, -0.18, -1.1);
  camera.add(muzzleLight);

  // First-Person Energy Shield Mesh
  const fpShieldMat = new THREE.MeshBasicMaterial({
    color: 0x58a6ff,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const fpShieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), fpShieldMat);
  fpShieldMesh.position.set(-0.22, -0.08, -0.78);
  fpShieldMesh.visible = false;
  camera.add(fpShieldMesh);
  scene.add(camera);

  let teamScores = { blue: 0, red: 0 };
  let playerKills = 0;
  let matchOver = false;
  let armoryOpen = false;
  let bannerTimer = 0;
  let animId = null;
  let lastTime = performance.now();
  let recoilKick = 0;

  function showBanner(msg, color = "#f2cc60", duration = 2.6) {
    bannerTimer = duration;
    bannerEl.textContent = msg;
    bannerEl.style.borderColor = color;
    bannerEl.style.color = color;
    bannerEl.classList.remove("hidden");
  }

  function createFighter({ id, name, team, isPlayer = false, role = "attacker", gunId = "pistol" }) {
    const gun = CTF_GUNS.find((g) => g.id === gunId) || CTF_GUNS[0];
    const base = team === "blue" ? blueBase : redBase;
    const oz = (Math.random() - 0.5) * 32;
    const ox = team === "blue" ? 8 : -8;

    let mesh = null;
    let botShieldMesh = null;
    if (!isPlayer) {
      mesh = new THREE.Group();
      const bodyColor = team === "blue" ? 0x1f6feb : 0xda3633;
      const torso = new THREE.Mesh(
        new THREE.BoxGeometry(1.3, 1.8, 0.9),
        new THREE.MeshStandardMaterial({ color: bodyColor })
      );
      torso.position.y = 1.6;
      const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.95, 0.95),
        new THREE.MeshStandardMaterial({ color: 0xe6edf3 })
      );
      head.position.y = 3.0;
      const gMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 1.2),
        new THREE.MeshStandardMaterial({ color: gun.hex, emissive: gun.hex, emissiveIntensity: 0.4 })
      );
      gMesh.position.set(0.6, 1.7, 0.6);

      botShieldMesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 2.3, 0.16),
        new THREE.MeshBasicMaterial({ color: 0x58a6ff, transparent: true, opacity: 0.35 })
      );
      botShieldMesh.position.set(0, 1.8, 1.15);
      botShieldMesh.visible = false;

      mesh.add(torso, head, gMesh, botShieldMesh);
      mesh.position.set(base.x + ox, 0, base.z + oz);
      scene.add(mesh);
    }

    return {
      id,
      name,
      team,
      isPlayer,
      role,
      x: base.x + ox,
      y: 0,
      z: base.z + oz,
      vy: 0,
      onGround: true,
      r: 1.1,
      height: 3.2,
      hp: isPlayer ? 160 : 90,
      maxHp: isPlayer ? 160 : 90,
      shieldHp: SHIELD_MAX,
      shieldMax: SHIELD_MAX,
      shieldActive: false,
      shieldCooldown: 0,
      yaw: team === "blue" ? -Math.PI / 2 : Math.PI / 2,
      pitch: 0,
      gun,
      ammo: gun.magSize,
      reloading: false,
      reloadTimer: 0,
      fireCooldown: 0,
      dashCooldown: 0,
      dashTimer: 0,
      dashVx: 0,
      dashVz: 0,
      boostTimer: 0,
      lavaTick: 0,
      dead: false,
      respawnTimer: 0,
      lane: ["top", "mid", "bottom"][Math.floor(Math.random() * 3)],
      laneTimer: 4 + Math.random() * 5,
      strafeDir: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: 0.6 + Math.random() * 1.1,
      hurtFlash: 0,
      lastX: base.x + ox,
      lastZ: base.z + oz,
      stuckTimer: 0,
      mesh,
      botShieldMesh,
    };
  }

  const player = createFighter({
    id: "player",
    name: "YOU",
    team: "blue",
    isPlayer: true,
    role: "player",
    gunId: "pistol",
  });

  const fighters = [player];
  const blueBotNames = ["Alpha", "Cobalt", "Vanguard", "Striker"];
  const redBotNames = ["Crimson", "Viper", "Blaze", "Reaper", "Phantom"];
  const botGunPool = ["pistol", "smg", "shotgun", "rifle", "lmg"];

  blueBotNames.forEach((name, idx) => {
    const role = idx === 0 ? "defender" : idx === 1 ? "escort" : "attacker";
    fighters.push(createFighter({ id: `b_${idx}`, name, team: "blue", role, gunId: botGunPool[idx % botGunPool.length] }));
  });
  redBotNames.forEach((name, idx) => {
    const role = idx === 0 ? "defender" : idx === 1 ? "escort" : "attacker";
    fighters.push(createFighter({ id: `r_${idx}`, name, team: "red", role, gunId: botGunPool[(idx + 1) % botGunPool.length] }));
  });

  const bullets = [];
  const fxParticles = [];

  function spawnFX(x, y, z, colorHex, count = 10, speed = 14) {
    const geo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      scene.add(m);
      fxParticles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * speed,
        vy: Math.random() * speed * 0.7 + 2,
        vz: (Math.random() - 0.5) * speed,
        life: 0.35 + Math.random() * 0.35,
      });
    }
  }

  function equipGun(gunId) {
    if (!unlockedGuns.has(gunId)) return;
    const gun = CTF_GUNS.find((g) => g.id === gunId);
    if (!gun) return;
    player.gun = gun;
    player.ammo = gun.magSize;
    player.reloading = false;
    player.reloadTimer = 0;
    gunAccentMat.color.setHex(gun.hex);
    gunAccentMat.emissive.setHex(gun.hex);
    renderHotbar();
    if (armoryOpen) renderArmory();
  }

  function renderHotbar() {
    hotbarEl.innerHTML = "";
    CTF_GUNS.forEach((g, idx) => {
      const unlocked = unlockedGuns.has(g.id);
      const active = player.gun.id === g.id;
      const slot = document.createElement("div");
      slot.className = "weapon-slot" + (active ? " active" : "") + (!unlocked ? " locked" : "");
      slot.style.pointerEvents = "auto";
      slot.style.cursor = unlocked ? "pointer" : "default";
      slot.style.opacity = unlocked ? "1" : "0.45";
      slot.innerHTML = `<span class="slot-num">${idx + 1}</span><span style="color:${unlocked ? g.color : "#8b949e"}">${g.name.split(" ").pop()}</span>`;
      slot.onclick = () => {
        if (unlocked) equipGun(g.id);
        else toggleArmory(true);
      };
      hotbarEl.appendChild(slot);
    });
  }

  function renderArmory() {
    armoryCoinsEl.textContent = String(coins);
    armoryGridEl.innerHTML = "";
    CTF_GUNS.forEach((g) => {
      const unlocked = unlockedGuns.has(g.id);
      const equipped = player.gun.id === g.id;
      const canAfford = coins >= g.cost;
      const card = document.createElement("div");
      card.style.cssText = `background:rgba(255,255,255,0.04);border:1px solid ${equipped ? g.color : "rgba(255,255,255,0.12)"};border-radius:10px;padding:10px;display:flex;flex-direction:column;gap:6px;`;
      const dps = Math.round((g.damage * g.pellets) / g.fireRate);
      card.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong style="color:${g.color};font-size:13px;">${g.name}</strong>
          <span style="font-size:11px;color:#8b949e;">DPS ~${dps}</span>
        </div>
        <p style="font-size:11px;color:#c9d1d9;margin:0;">${g.desc}</p>
        <div style="font-size:10px;color:#8b949e;">DMG ${g.damage}${g.pellets > 1 ? "x" + g.pellets : ""} • MAG ${g.magSize} • RNG ${g.range}</div>
      `;
      const btn = document.createElement("button");
      btn.className = equipped ? "mini-btn" : unlocked ? "secondary-btn" : "primary-btn";
      btn.style.cssText = "padding:6px 10px;font-size:11px;margin-top:auto;";
      if (equipped) {
        btn.textContent = "EQUIPPED";
        btn.disabled = true;
      } else if (unlocked) {
        btn.textContent = "EQUIP";
        btn.onclick = () => equipGun(g.id);
      } else {
        btn.textContent = `UNLOCK (${g.cost} COINS)`;
        btn.disabled = !canAfford;
        if (!canAfford) btn.style.opacity = "0.5";
        btn.onclick = () => {
          if (coins >= g.cost) {
            coins -= g.cost;
            unlockedGuns.add(g.id);
            saveProgress();
            sfx.pickup();
            equipGun(g.id);
            renderArmory();
          }
        };
      }
      card.appendChild(btn);
      armoryGridEl.appendChild(card);
    });
  }

  function toggleArmory(forceState) {
    armoryOpen = forceState !== undefined ? forceState : !armoryOpen;
    if (armoryOpen) {
      if (document.pointerLockElement) document.exitPointerLock();
      renderArmory();
      armoryModal.classList.remove("hidden");
    } else {
      armoryModal.classList.add("hidden");
    }
  }

  function resolveWallsXZ(entity) {
    entity.x = clamp(entity.x, -HALF_X + entity.r, HALF_X - entity.r);
    entity.z = clamp(entity.z, -HALF_Z + entity.r, HALF_Z - entity.r);
    const activeWalls = entity.y < -1.0 ? [...walls, ...tunnelWalls] : walls;
    for (const w of activeWalls) {
      if (entity.y >= w.topY - 0.3) continue;
      const cx = clamp(entity.x, w.minX, w.maxX);
      const cz = clamp(entity.z, w.minZ, w.maxZ);
      const dx = entity.x - cx;
      const dz = entity.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < entity.r * entity.r) {
        const d = Math.sqrt(dSq);
        if (d > 0.0001) {
          const overlap = entity.r - d;
          entity.x += (dx / d) * overlap;
          entity.z += (dz / d) * overlap;
        } else {
          entity.z = w.minZ - entity.r;
        }
      }
    }
  }

  function getSupportY(x, z, curY) {
    const inTunnelEntrance = ((x >= -115 && x <= -70) || (x >= 70 && x <= 115)) && z >= -10 && z <= 10;
    const inTunnelMiddle = x > -70 && x < 70 && z >= -10 && z <= 10;
    const inLavaPit = x > -64 && x < 64 && z > -125 && z < 125;
    let bestY = inTunnelEntrance || (inTunnelMiddle && curY < -1.5) ? -12 : inLavaPit ? -0.35 : 0;
    for (const p of platforms) {
      if (x >= p.minX - 0.7 && x <= p.maxX + 0.7 && z >= p.minZ - 0.7 && z <= p.maxZ + 0.7) {
        if (curY >= p.topY - 0.9 && p.topY > bestY) {
          bestY = p.topY;
        }
      }
    }
    return bestY;
  }

  function hasLOS(x1, y1, z1, x2, y2, z2) {
    const steps = 16;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      const pz = z1 + (z2 - z1) * t;
      for (const w of walls) {
        if (px >= w.minX && px <= w.maxX && pz >= w.minZ && pz <= w.maxZ && py <= w.topY) {
          return false;
        }
      }
    }
    return true;
  }

  function dropCarriedFlag(fighter) {
    const enemySide = fighter.team === "blue" ? "red" : "blue";
    const flag = flags[enemySide];
    if (flag.carrier === fighter) {
      flag.carrier = null;
      flag.state = "dropped";
      flag.x = fighter.x;
      flag.y = Math.max(0, fighter.y);
      flag.z = fighter.z;
      flag.dropTimer = 12.0;
      showBanner(`${enemySide.toUpperCase()} FLAG DROPPED!`, enemySide === "red" ? "#ff7b72" : "#58a6ff", 2.0);
    }
  }

  function eliminateFighter(victim, killer) {
    if (victim.dead) return;
    victim.dead = true;
    victim.zipline = null;
    victim.respawnTimer = 3.5;
    victim.shieldActive = false;
    if (victim.mesh) victim.mesh.visible = false;
    dropCarriedFlag(victim);
    spawnFX(victim.x, victim.y + 1.8, victim.z, victim.team === "blue" ? 0x58a6ff : 0xff7b72, 20, 18);

    if (killer && killer.isPlayer) {
      playerKills++;
      coins += 15;
      saveProgress();
      sfx.kill();
    } else if (victim.isPlayer) {
      sfx.playerHurt();
    }
  }

  function applyDamage(target, amount, attacker) {
    if (target.dead) return;
    if (target.shieldActive && target.shieldCooldown <= 0 && target.shieldHp > 0) {
      const absorbed = Math.min(target.shieldHp, amount);
      target.shieldHp -= absorbed;
      amount -= absorbed;
      spawnFX(target.x, target.y + 1.8, target.z, 0x58a6ff, 6, 10);
      if (target.shieldHp <= 0) {
        target.shieldHp = 0;
        target.shieldActive = false;
        target.shieldCooldown = SHIELD_COOLDOWN_SEC;
        spawnFX(target.x, target.y + 1.8, target.z, 0x79c0ff, 18, 16);
        if (target.isPlayer) {
          showBanner("SHIELD SHATTERED! RECHARGING FOR 15s", "#58a6ff", 2.5);
        }
      }
      if (amount <= 0) return;
    }

    target.hp -= amount;
    target.hurtFlash = 0.14;
    if (target.hp <= 0) {
      eliminateFighter(target, attacker);
    }
  }

  function fireGun(shooter, dirVec) {
    if (shooter.dead || shooter.reloading || shooter.fireCooldown > 0) return;
    if (shooter.ammo <= 0) {
      shooter.reloading = true;
      shooter.reloadTimer = shooter.gun.reloadTime;
      if (shooter.isPlayer) sfx.emptyClick();
      return;
    }

    const g = shooter.gun;
    shooter.ammo--;
    shooter.fireCooldown = shooter.isPlayer ? g.fireRate : g.fireRate * 1.7;
    if (shooter.ammo <= 0) {
      shooter.reloading = true;
      shooter.reloadTimer = g.reloadTime;
    }

    if (shooter.isPlayer) {
      sfx.shoot();
      recoilKick = 0.14;
      muzzleLight.intensity = 4.0;
    } else if (Math.hypot(shooter.x - player.x, shooter.z - player.z) < 120) {
      sfx.enemyShoot();
    }

    const originX = shooter.x;
    const originY = shooter.y + (shooter.isPlayer ? 2.5 : 2.0);
    const originZ = shooter.z;

    const bGeo = new THREE.SphereGeometry(0.22, 6, 6);
    const bMat = new THREE.MeshBasicMaterial({ color: g.hex });

    for (let i = 0; i < g.pellets; i++) {
      const d = dirVec.clone();
      d.x += (Math.random() - 0.5) * g.spread;
      d.y += (Math.random() - 0.5) * g.spread;
      d.z += (Math.random() - 0.5) * g.spread;
      d.normalize();

      const mesh = new THREE.Mesh(bGeo, bMat);
      mesh.position.set(originX + d.x * 1.4, originY + d.y * 1.4, originZ + d.z * 1.4);
      scene.add(mesh);

      bullets.push({
        mesh,
        x: mesh.position.x,
        y: mesh.position.y,
        z: mesh.position.z,
        vx: d.x * g.speed,
        vy: d.y * g.speed,
        vz: d.z * g.speed,
        damage: g.damage,
        rangeLeft: g.range,
        team: shooter.team,
        owner: shooter,
        hex: g.hex,
        splash: g.splash || 0,
      });
    }
  }

  function resetMatch() {
    teamScores = { blue: 0, red: 0 };
    playerKills = 0;
    matchOver = false;
    gameoverModal.classList.add("hidden");

    for (const b of bullets) scene.remove(b.mesh);
    bullets.length = 0;

    for (const side of ["blue", "red"]) {
      const f = flags[side];
      f.x = f.homeX;
      f.y = 0;
      f.z = f.homeZ;
      f.state = "base";
      f.carrier = null;
      f.dropTimer = 0;
    }

    fighters.forEach((f) => {
      const base = f.team === "blue" ? blueBase : redBase;
      f.x = base.x + (f.team === "blue" ? 8 : -8);
      f.y = 0;
      f.z = base.z + (Math.random() - 0.5) * 30;
      f.vy = 0;
      f.hp = f.maxHp;
      f.shieldHp = SHIELD_MAX;
      f.shieldCooldown = 0;
      f.shieldActive = false;
      f.dead = false;
      f.ammo = f.gun.magSize;
      f.reloading = false;
      if (f.mesh) f.mesh.visible = true;
    });

    showBanner("NEW 3D MATCH — CROSS THE LAVA & MAZES TO CAPTURE!", "#f2cc60", 3.2);
  }

  function updateBot(bot, dt) {
    if (bot.dead) return;
    const enemySide = bot.team === "blue" ? "red" : "blue";
    const ownSide = bot.team;
    const enemyFlag = flags[enemySide];
    const ownFlag = flags[ownSide];
    const homeBase = bot.team === "blue" ? blueBase : redBase;

    bot.laneTimer -= dt;
    if (bot.laneTimer <= 0) {
      bot.laneTimer = 6 + Math.random() * 6;
      const lanes = ["top", "bottom", "tunnel", "sky"];
      bot.lane = lanes[Math.floor(Math.random() * lanes.length)];
    }

    if (Math.hypot(bot.x - bot.lastX, bot.z - bot.lastZ) < 1.5 * dt) {
      bot.stuckTimer += dt;
      if (bot.stuckTimer > 1.2) {
        bot.strafeDir = -bot.strafeDir;
        const lanes = ["top", "bottom", "tunnel", "sky"];
        bot.lane = lanes[Math.floor(Math.random() * lanes.length)];
        bot.stuckTimer = 0;
      }
    } else {
      bot.stuckTimer = 0;
    }
    bot.lastX = bot.x;
    bot.lastZ = bot.z;

    const laneZ = bot.lane === "top" ? -150 : bot.lane === "bottom" ? 150 : bot.lane === "sky" ? -45 : 0;
    const carryingEnemy = enemyFlag.carrier === bot;

    let tx = homeBase.x;
    let tz = homeBase.z;

    if (carryingEnemy) {
      const pastMid = bot.team === "blue" ? bot.x < -125 : bot.x > 125;
      if (pastMid) {
        tx = homeBase.x;
        tz = homeBase.z;
      } else {
        tx = bot.team === "blue" ? -130 : 130;
        tz = laneZ;
      }
    } else if (ownFlag.state === "dropped") {
      tx = ownFlag.x;
      tz = ownFlag.z;
    } else if (ownFlag.state === "carried" && ownFlag.carrier) {
      tx = ownFlag.carrier.x;
      tz = ownFlag.carrier.z;
    } else if (bot.role === "defender") {
      tx = homeBase.x + (bot.team === "blue" ? 36 : -36);
      tz = Math.sin(performance.now() * 0.0012 + (bot.id.charCodeAt(2) || 0)) * 34;
    } else if (enemyFlag.state !== "carried") {
      const nearEnemy = bot.team === "blue" ? bot.x > 125 : bot.x < -125;
      if (nearEnemy) {
        tx = enemyFlag.x;
        tz = enemyFlag.z;
      } else if (bot.lane === "sky" && bot.y < 15) {
        tx = bot.team === "blue" ? -165 : 165;
        tz = -45;
      } else if (bot.lane === "sky" && bot.y >= 15 && Math.abs(bot.x) > 15) {
        tx = 0;
        tz = -45;
      } else {
        tx = bot.team === "blue" ? 130 : -130;
        tz = laneZ;
      }
    } else if (enemyFlag.carrier) {
      tx = enemyFlag.carrier.x + (bot.team === "blue" ? -12 : 12);
      tz = enemyFlag.carrier.z + bot.strafeDir * 10;
    }

    // Nearest visible enemy
    let nearestEnemy = null;
    let nearestDist = 95;
    for (const other of fighters) {
      if (other.dead || other.team === bot.team) continue;
      const d = Math.hypot(other.x - bot.x, other.z - bot.z);
      if (d < nearestDist && hasLOS(bot.x, bot.y + 2, bot.z, other.x, other.y + 2, other.z)) {
        nearestDist = d;
        nearestEnemy = other;
      }
    }

    bot.strafeTimer -= dt;
    if (bot.strafeTimer <= 0) {
      bot.strafeTimer = 0.5 + Math.random() * 0.9;
      bot.strafeDir = -bot.strafeDir;
    }

    const dx = tx - bot.x;
    const dz = tz - bot.z;
    const dGoal = Math.hypot(dx, dz);
    let mx = dGoal > 1.5 ? dx / dGoal : 0;
    let mz = dGoal > 1.5 ? dz / dGoal : 0;

    // Raise shield briefly when taking fire
    bot.shieldActive = Boolean(
      nearestEnemy && bot.shieldCooldown <= 0 && bot.shieldHp > 0 && bot.hurtFlash > 0
    );

    if (nearestEnemy) {
      const ex = nearestEnemy.x - bot.x;
      const ey = nearestEnemy.y - bot.y;
      const ez = nearestEnemy.z - bot.z;
      const ed = Math.max(1, Math.hypot(ex, ez));
      const px = -ez / ed;
      const pz = ex / ed;

      if (!carryingEnemy) {
        mx = mx * 0.5 + px * bot.strafeDir * 0.75;
        mz = mz * 0.5 + pz * bot.strafeDir * 0.75;
      }
      bot.yaw = Math.atan2(-ex, -ez);

      if (nearestDist <= bot.gun.range * 0.92) {
        const aimDir = new THREE.Vector3(ex, ey, ez).normalize();
        fireGun(bot, aimDir);
      }
    } else if (dGoal > 1.5) {
      bot.yaw = Math.atan2(-mx, -mz);
    }

    // Jump automatically when approaching lava pit or a platform edge (unless walking down into the tunnel!)
    const nextX = bot.x + mx * 3.5;
    const nextZ = bot.z + mz * 3.5;
    const nextSupport = getSupportY(nextX, nextZ, bot.y);
    const goingIntoTunnel = Math.abs(nextZ) <= 10.5 && Math.abs(nextX) <= 116 && bot.lane === "tunnel";
    if (bot.onGround && nextSupport < bot.y - 0.2 && !goingIntoTunnel) {
      bot.vy = 14.2;
      bot.onGround = false;
    }

    const mLen = Math.hypot(mx, mz);
    if (mLen > 0.01) {
      const spd = (carryingEnemy ? 19 : 21) * (bot.boostTimer > 0 ? 1.5 : 1);
      bot.x += (mx / mLen) * spd * dt;
      bot.z += (mz / mLen) * spd * dt;
    }
  }

  const keys = { w: false, a: false, s: false, d: false, space: false, q: false };
  let mouseDownLeft = false;
  let mouseDownRight = false;

  const ctfSync = createPartyPlayerSync("ctf");
  const remoteMeshes = new Map();

  function makeNameSprite(text) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(13, 17, 23, 0.78)";
    g.beginPath();
    g.roundRect(12, 10, 232, 44, 14);
    g.fill();
    g.strokeStyle = "#56d364";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "bold 26px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(text || "Player").slice(0, 16), 128, 33);
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(4.5, 1.15, 1);
    sp.position.set(0, 4.3, 0);
    return sp;
  }

  function update(dt) {
    if (matchOver || armoryOpen) return;

    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) bannerEl.classList.add("hidden");
    }

    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 28);
    recoilKick = Math.max(0, recoilKick - dt * 1.2);
    gunPivot.position.z = -0.55 + recoilKick;

    // Sync remote party players in 3D + floating username tags
    ctfSync.sendState({ x: player.x, y: player.y, z: player.z, yaw: player.yaw, dead: player.dead });
    const activeRemoteIds = new Set();
    for (const rp of ctfSync.getRemotePlayers()) {
      if (!Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
      activeRemoteIds.add(rp.id);
      let entry = remoteMeshes.get(rp.id);
      if (!entry) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.9, 1.5, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0x39c5cf, emissive: 0x0e4429, emissiveIntensity: 0.45 })
        );
        body.position.y = 1.65;
        grp.add(body);
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(1.1, 0.45, 0.6),
          new THREE.MeshStandardMaterial({ color: 0xf2cc60, emissive: 0xd29922, emissiveIntensity: 0.6 })
        );
        visor.position.set(0, 2.35, -0.65);
        grp.add(visor);
        grp.add(makeNameSprite(rp.name));
        scene.add(grp);
        entry = { grp };
        remoteMeshes.set(rp.id, entry);
      }
      entry.grp.visible = !rp.dead;
      entry.grp.position.set(rp.x, Number.isFinite(rp.y) ? rp.y : 0, rp.z);
      entry.grp.rotation.y = Number.isFinite(rp.yaw) ? rp.yaw : 0;
    }
    for (const [id, entry] of remoteMeshes.entries()) {
      if (!activeRemoteIds.has(id)) {
        scene.remove(entry.grp);
        remoteMeshes.delete(id);
      }
    }

    // Ambient lava embers
    if (Math.random() < 0.35) {
      spawnFX((Math.random() - 0.5) * 120, 0, (Math.random() - 0.5) * 230, 0xff5500, 1, 5);
    }

    for (const f of fighters) {
      if (f.hurtFlash > 0) f.hurtFlash = Math.max(0, f.hurtFlash - dt);
      if (f.fireCooldown > 0) f.fireCooldown -= dt;
      if (f.dashCooldown > 0) f.dashCooldown -= dt;
      if (f.boostTimer > 0) f.boostTimer -= dt;

      // Shield 15s cooldown recharge
      if (f.shieldCooldown > 0) {
        f.shieldCooldown -= dt;
        if (f.shieldCooldown <= 0) {
          f.shieldCooldown = 0;
          f.shieldHp = SHIELD_MAX;
          if (f.isPlayer) showBanner("ENERGY SHIELD RECHARGED!", "#58a6ff", 2.0);
        }
      }

      if (f.dead) {
        f.respawnTimer -= dt;
        if (f.respawnTimer <= 0) {
          const base = f.team === "blue" ? blueBase : redBase;
          f.x = base.x + (f.team === "blue" ? 8 : -8);
          f.y = 0;
          f.z = base.z + (Math.random() - 0.5) * 30;
          f.vy = 0;
          f.hp = f.maxHp;
          f.shieldHp = SHIELD_MAX;
          f.shieldCooldown = 0;
          f.dead = false;
          f.ammo = f.gun.magSize;
          f.reloading = false;
          f.lane = ["top", "mid", "bottom"][Math.floor(Math.random() * 3)];
          if (f.mesh) f.mesh.visible = true;
        }
        continue;
      }

      if (f.reloading) {
        f.reloadTimer -= dt;
        if (f.reloadTimer <= 0) {
          f.reloading = false;
          f.ammo = f.gun.magSize;
        }
      }

      if (f.isPlayer) {
        f.shieldActive = (keys.q || mouseDownRight) && f.shieldCooldown <= 0 && f.shieldHp > 0;
        fpShieldMesh.visible = f.shieldActive;

        const forward = new THREE.Vector3(-Math.sin(f.yaw), 0, -Math.cos(f.yaw));
        const right = new THREE.Vector3(Math.cos(f.yaw), 0, -Math.sin(f.yaw));
        const move = new THREE.Vector3();
        if (keys.w) move.add(forward);
        if (keys.s) move.sub(forward);
        if (keys.d) move.add(right);
        if (keys.a) move.sub(right);

        if (f.zipline) {
          const zl = f.zipline;
          const totalDist = Math.max(1, Math.hypot(zl.to.x - zl.from.x, zl.to.y - zl.from.y, zl.to.z - zl.from.z));
          zl.t += (78 / totalDist) * dt;
          if (zl.t >= 1) {
            f.x = zl.to.x;
            f.y = zl.to.y;
            f.z = zl.to.z;
            f.vy = 2;
            f.zipline = null;
          } else {
            f.x = zl.from.x + (zl.to.x - zl.from.x) * zl.t;
            f.y = zl.from.y + (zl.to.y - zl.from.y) * zl.t;
            f.z = zl.from.z + (zl.to.z - zl.from.z) * zl.t;
            f.vy = 0;
          }
        } else if (f.dashTimer > 0) {
          f.dashTimer -= dt;
          f.x += f.dashVx * dt;
          f.z += f.dashVz * dt;
        } else if (move.lengthSq() > 0) {
          move.normalize();
          const carrying = flags.red.carrier === f;
          const spd = (carrying ? 20 : 23.5) * (f.boostTimer > 0 ? 1.5 : 1);
          f.x += move.x * spd * dt;
          f.z += move.z * spd * dt;
        }

        if (keys.space && f.onGround) {
          f.vy = 14.0;
          f.onGround = false;
          sfx.dash();
        }

        if (keys.arrowLeft) f.yaw += 2.4 * dt;
        if (keys.arrowRight) f.yaw -= 2.4 * dt;
        if (keys.arrowUp) f.pitch = clamp(f.pitch + 1.6 * dt, -1.35, 1.35);
        if (keys.arrowDown) f.pitch = clamp(f.pitch - 1.6 * dt, -1.35, 1.35);

        if ((mouseDownLeft || keys.f) && !armoryOpen) {
          const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(f.pitch, f.yaw, 0, "YXZ"));
          fireGun(f, dir);
        }
      } else {
        updateBot(f, dt);
        if (f.botShieldMesh) f.botShieldMesh.visible = f.shieldActive;
      }

      // Gravity & Vertical Platform Physics
      if (!f.zipline) {
        f.vy -= 32 * dt;
        f.y += f.vy * dt;
        const supportY = getSupportY(f.x, f.z, f.y);
        if (f.y <= supportY) {
          f.y = supportY;
          f.vy = 0;
          f.onGround = true;
        } else {
          f.onGround = false;
        }

        // Lava hazard damage (only above ground in lava pit, not in underground tunnel)
        if (supportY < -0.1 && supportY > -1.0 && f.y <= -0.2 && f.y > -1.5) {
          f.lavaTick += dt;
          if (f.lavaTick >= 0.2) {
            f.lavaTick = 0;
            f.hp -= 12;
            spawnFX(f.x, 0.2, f.z, 0xff4500, 6, 10);
            if (f.isPlayer) sfx.playerHurt();
            if (f.hp <= 0) eliminateFighter(f, null);
          }
        }

        resolveWallsXZ(f);
      }

      // Boost Pads & Sky Launchers
      for (const bp of boostPads) {
        if (Math.hypot(f.x - bp.x, f.z - bp.z) < bp.r + f.r && f.y < 1.5) {
          if (f.boostTimer <= 0.2 && f.isPlayer) sfx.dash();
          f.boostTimer = 2.0;
          if (bp.vy > 0 && f.vy < bp.vy * 0.5) {
            f.vy = bp.vy;
            f.onGround = false;
          }
        }
      }

      if (f.mesh) {
        f.mesh.position.set(f.x, f.y, f.z);
        f.mesh.rotation.y = f.yaw + Math.PI;
      }
    }

    // Pickups
    for (const p of pickups) {
      if (!p.active) {
        p.timer -= dt;
        if (p.timer <= 0) {
          p.active = true;
          p.mesh.visible = true;
        }
        continue;
      }
      p.mesh.rotation.y += dt * 2.2;
      for (const f of fighters) {
        if (f.dead) continue;
        if (Math.hypot(f.x - p.x, f.z - p.z) < 2.6 && Math.abs(f.y - (p.y - 0.8)) < 2.5) {
          if (p.kind === "medkit" && f.hp < f.maxHp) {
            f.hp = Math.min(f.maxHp, f.hp + 50);
            p.active = false;
            p.mesh.visible = false;
            p.timer = 10;
            if (f.isPlayer) sfx.pickup();
          } else if (p.kind === "coins" && f.isPlayer) {
            coins += 25;
            saveProgress();
            p.active = false;
            p.mesh.visible = false;
            p.timer = 14;
            sfx.pickup();
            showBanner("+25 BONUS COINS!", "#f2cc60", 1.8);
          }
        }
      }
    }

    // Flags
    for (const rp of ctfSync.getRemotePlayers()) {
      if (rp.dead || typeof rp.x !== "number" || typeof rp.z !== "number") continue;
      mctx.fillStyle = "#56d364";
      mctx.beginPath();
      mctx.arc(toMx(rp.x), toMz(rp.z), 3.2, 0, Math.PI * 2);
      mctx.fill();
    }

    for (const side of ["blue", "red"]) {
      const flag = flags[side];
      const enemySide = side === "blue" ? "red" : "blue";
      const enemyFlag = flags[enemySide];

      if (flag.state === "carried" && flag.carrier) {
        flag.x = flag.carrier.x;
        flag.y = flag.carrier.y + 1.5;
        flag.z = flag.carrier.z;
      } else if (flag.state === "dropped") {
        flag.dropTimer -= dt;
        if (flag.dropTimer <= 0) {
          flag.state = "base";
          flag.x = flag.homeX;
          flag.y = 0;
          flag.z = flag.homeZ;
          showBanner(`${side.toUpperCase()} FLAG RETURNED TO BASE!`, "#79c0ff", 1.8);
        }
      }

      for (const f of fighters) {
        if (f.dead) continue;
        const d = Math.hypot(f.x - flag.x, f.z - flag.z);
        if (f.team !== side && flag.state !== "carried" && d < 3.5) {
          flag.state = "carried";
          flag.carrier = f;
          if (f.isPlayer) {
            coins += 10;
            saveProgress();
            sfx.pickup();
          }
          showBanner(`${f.name} TOOK THE ${side.toUpperCase()} FLAG!`, side === "red" ? "#58a6ff" : "#ff7b72", 2.2);
        }
        if (f.team === side && flag.state === "dropped" && d < 3.5) {
          flag.state = "base";
          flag.x = flag.homeX;
          flag.y = 0;
          flag.z = flag.homeZ;
          if (f.isPlayer) {
            coins += 15;
            saveProgress();
            sfx.pickup();
          }
          showBanner(`${f.name} RETURNED THE ${side.toUpperCase()} FLAG!`, "#56d364", 2.0);
        }
      }

      if (flag.state === "carried" && flag.carrier && enemyFlag.state === "base") {
        const cBase = flag.carrier.team === "blue" ? blueBase : redBase;
        if (Math.hypot(flag.carrier.x - cBase.x, flag.carrier.z - cBase.z) < 6.5) {
          const team = flag.carrier.team;
          teamScores[team]++;
          if (flag.carrier.isPlayer) {
            coins += 50;
            saveProgress();
          }
          sfx.levelUp();
          spawnFX(cBase.x, 3, cBase.z, team === "blue" ? 0x58a6ff : 0xff7b72, 35, 24);
          showBanner(`${team.toUpperCase()} TEAM SCORES! (${teamScores.blue} - ${teamScores.red})`, team === "blue" ? "#58a6ff" : "#ff7b72", 3.0);

          flag.state = "base";
          flag.carrier = null;
          flag.x = flag.homeX;
          flag.y = 0;
          flag.z = flag.homeZ;

          if (teamScores[team] >= WIN_SCORE) {
            matchOver = true;
            if (document.pointerLockElement) document.exitPointerLock();
            if (team === "blue") {
              coins += 60;
              saveProgress();
              incrementStat("ctfWins", 1);
              resultTitleEl.textContent = "BLUE TEAM VICTORY!";
              resultTitleEl.style.color = "#58a6ff";
            } else {
              resultTitleEl.textContent = "RED TEAM VICTORY!";
              resultTitleEl.style.color = "#ff7b72";
            }
            resultSubEl.textContent = `Final Score: ${teamScores.blue} - ${teamScores.red} • Kills: ${playerKills}`;
            gameoverModal.classList.remove("hidden");
          }
        }
      }

      flag.mesh.position.set(flag.x, flag.y, flag.z);
    }

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const sx = b.vx * dt;
      const sy = b.vy * dt;
      const sz = b.vz * dt;
      b.x += sx;
      b.y += sy;
      b.z += sz;
      b.mesh.position.set(b.x, b.y, b.z);
      b.rangeLeft -= Math.hypot(sx, sy, sz);

      const inTunnelBounds = Math.abs(b.x) <= 115 && Math.abs(b.z) <= 10.5;
      const minBulletY = inTunnelBounds ? -12.5 : -0.4;
      let hit = b.rangeLeft <= 0 || b.y < minBulletY || Math.abs(b.x) > HALF_X || Math.abs(b.z) > HALF_Z;
      if (!hit) {
        const bulletWalls = b.y < -1.0 ? [...walls, ...tunnelWalls] : walls;
        for (const w of bulletWalls) {
          if (b.x >= w.minX && b.x <= w.maxX && b.z >= w.minZ && b.z <= w.maxZ && b.y <= w.topY) {
            hit = true;
            spawnFX(b.x, b.y, b.z, 0xf2cc60, 4, 8);
            break;
          }
        }
      }

      if (!hit) {
        for (const f of fighters) {
          if (f.dead || f.team === b.team) continue;
          if (Math.hypot(f.x - b.x, f.z - b.z) < 1.3 && b.y >= f.y && b.y <= f.y + f.height) {
            hit = true;
            if (b.owner && b.owner.isPlayer) sfx.hit();
            applyDamage(f, b.damage, b.owner);
            spawnFX(b.x, b.y, b.z, b.hex, 6, 10);
            if (b.splash > 0) {
              for (const st of fighters) {
                if (st !== f && !st.dead && st.team !== b.team && Math.hypot(st.x - b.x, st.z - b.z) < b.splash) {
                  applyDamage(st, Math.round(b.damage * 0.55), b.owner);
                }
              }
            }
            break;
          }
        }
      }

      if (hit) {
        scene.remove(b.mesh);
        bullets.splice(i, 1);
      }
    }

    // Particles
    for (let i = fxParticles.length - 1; i >= 0; i--) {
      const p = fxParticles[i];
      p.vy -= 18 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        fxParticles.splice(i, 1);
      }
    }

    // First-Person Camera sync
    camera.position.set(player.x, player.y + 2.6, player.z);
    camera.rotation.order = "YXZ";
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch;

    updateHud();
    renderMinimap();
  }

  function updateHud() {
    hpFill.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
    shieldFill.style.width = `${Math.max(0, (player.shieldHp / SHIELD_MAX) * 100)}%`;
    hpText.textContent = player.dead
      ? `RESPAWN ${player.respawnTimer.toFixed(1)}s`
      : `${Math.ceil(player.hp)} HP | ${Math.ceil(player.shieldHp)} SH`;

    if (player.shieldCooldown > 0) {
      shieldStatusEl.textContent = `SHIELD UNAVAILABLE: ${player.shieldCooldown.toFixed(1)}s`;
      shieldStatusEl.style.color = "#ff7b72";
    } else if (player.shieldActive) {
      shieldStatusEl.textContent = `SHIELD ACTIVE (${Math.ceil(player.shieldHp)})`;
      shieldStatusEl.style.color = "#79c0ff";
    } else {
      shieldStatusEl.textContent = "SHIELD READY [Q / R-CLICK]";
      shieldStatusEl.style.color = "#58a6ff";
    }

    gunNameEl.textContent = player.gun.name.toUpperCase();
    gunNameEl.style.color = player.gun.color;
    ammoTextEl.textContent = player.reloading ? "RELOADING..." : `${player.ammo} / ${player.gun.magSize}`;
    blueScoreEl.textContent = `BLUE ${teamScores.blue}`;
    redScoreEl.textContent = `RED ${teamScores.red}`;
    coinsEl.textContent = String(coins);
    killsEl.textContent = String(playerKills);

    const bStat = flags.blue.state === "base" ? "BASE" : flags.blue.state === "carried" ? "TAKEN!" : "DROPPED";
    const rStat = flags.red.state === "base" ? "BASE" : flags.red.state === "carried" ? "TAKEN!" : "DROPPED";
    flagStatusEl.textContent = `BLUE: ${bStat} • RED: ${rStat}`;
  }

  function renderMinimap() {
    const mw = minimapCanvas.width;
    const mh = minimapCanvas.height;
    mctx.clearRect(0, 0, mw, mh);
    mctx.fillStyle = "#0d1117";
    mctx.fillRect(0, 0, mw, mh);

    // Lava zone on minimap
    const toMx = (x) => ((x + HALF_X) / (HALF_X * 2)) * mw;
    const toMz = (z) => ((z + HALF_Z) / (HALF_Z * 2)) * mh;
    mctx.fillStyle = "rgba(255, 69, 0, 0.45)";
    mctx.fillRect(toMx(-64), toMz(-125), toMx(64) - toMx(-64), toMz(125) - toMz(-125));

    // Underground tunnel marker on minimap
    mctx.fillStyle = "rgba(57, 197, 207, 0.35)";
    mctx.fillRect(toMx(-115), toMz(-10), toMx(115) - toMx(-115), Math.max(3, toMz(10) - toMz(-10)));

    // Ziplines on minimap
    mctx.strokeStyle = "#39c5cf";
    mctx.lineWidth = 1.5;
    for (const zl of ziplines) {
      mctx.beginPath();
      mctx.moveTo(toMx(zl.start.x), toMz(zl.start.z));
      mctx.lineTo(toMx(zl.end.x), toMz(zl.end.z));
      mctx.stroke();
    }

    mctx.fillStyle = "#30363d";
    for (const w of walls) {
      mctx.fillRect(toMx(w.minX), toMz(w.minZ), Math.max(2, toMx(w.maxX) - toMx(w.minX)), Math.max(2, toMz(w.maxZ) - toMz(w.minZ)));
    }

    for (const f of fighters) {
      if (f.dead) continue;
      mctx.fillStyle = f.isPlayer ? "#f2cc60" : f.team === "blue" ? "#58a6ff" : "#ff7b72";
      mctx.beginPath();
      mctx.arc(toMx(f.x), toMz(f.z), f.isPlayer ? 3.5 : 2.3, 0, Math.PI * 2);
      mctx.fill();
    }

    for (const rp of ctfSync.getRemotePlayers()) {
      if (rp.dead || typeof rp.x !== "number" || typeof rp.z !== "number") continue;
      mctx.fillStyle = "#56d364";
      mctx.beginPath();
      mctx.arc(toMx(rp.x), toMz(rp.z), 3.2, 0, Math.PI * 2);
      mctx.fill();
    }

    for (const side of ["blue", "red"]) {
      const fl = flags[side];
      mctx.fillStyle = side === "blue" ? "#79c0ff" : "#ffa198";
      mctx.fillRect(toMx(fl.x) - 3, toMz(fl.z) - 3, 6, 6);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    renderer.render(scene, camera);
    animId = requestAnimationFrame(loop);
  }

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    if (k === "w") keys.w = true;
    if (k === "s") keys.s = true;
    if (k === "a") keys.a = true;
    if (k === "d") keys.d = true;
    if (k === "q") keys.q = true;
    if (k === "f" || e.key === "Enter") keys.f = true;
    if (e.key === "ArrowLeft") { e.preventDefault(); keys.arrowLeft = true; }
    if (e.key === "ArrowRight") { e.preventDefault(); keys.arrowRight = true; }
    if (e.key === "ArrowUp") { e.preventDefault(); keys.arrowUp = true; }
    if (e.key === "ArrowDown") { e.preventDefault(); keys.arrowDown = true; }
    if (e.code === "Space") {
      e.preventDefault();
      keys.space = true;
    }
    if (k === "b") toggleArmory();
    if (k === "e" && !player.dead && !armoryOpen) {
      if (player.zipline) {
        player.zipline = null;
      } else {
        for (const zl of ziplines) {
          const dStart = Math.hypot(player.x - zl.start.x, player.y - zl.start.y, player.z - zl.start.z);
          const dEnd = Math.hypot(player.x - zl.end.x, player.y - zl.end.y, player.z - zl.end.z);
          if (dStart < 8.5) {
            player.zipline = { from: zl.start, to: zl.end, t: 0 };
            sfx.dash();
            showBanner(`RIDING ${zl.label}!`, "#39c5cf", 1.8);
            break;
          } else if (dEnd < 8.5) {
            player.zipline = { from: zl.end, to: zl.start, t: 0 };
            sfx.dash();
            showBanner(`RIDING ${zl.label}!`, "#39c5cf", 1.8);
            break;
          }
        }
      }
    }
    if (k === "r" && !player.dead && !player.reloading && player.ammo < player.gun.magSize) {
      player.reloading = true;
      player.reloadTimer = player.gun.reloadTime;
    }
    if (k === "shift" && !player.dead && player.dashCooldown <= 0 && !armoryOpen) {
      const dir = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      player.dashVx = dir.x * 58;
      player.dashVz = dir.z * 58;
      player.dashTimer = 0.16;
      player.dashCooldown = 1.8;
      sfx.dash();
    }
    const num = Number(e.key);
    if (num >= 1 && num <= CTF_GUNS.length) {
      const g = CTF_GUNS[num - 1];
      if (unlockedGuns.has(g.id)) equipGun(g.id);
    }
  };

  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    if (k === "w") keys.w = false;
    if (k === "s") keys.s = false;
    if (k === "a") keys.a = false;
    if (k === "d") keys.d = false;
    if (k === "q") keys.q = false;
    if (k === "f" || e.key === "Enter") keys.f = false;
    if (e.key === "ArrowLeft") keys.arrowLeft = false;
    if (e.key === "ArrowRight") keys.arrowRight = false;
    if (e.key === "ArrowUp") keys.arrowUp = false;
    if (e.key === "ArrowDown") keys.arrowDown = false;
    if (e.code === "Space") keys.space = false;
  };

  let lastMouseX = null;
  let lastMouseY = null;
  const onMouseMove = (e) => {
    if (armoryOpen || matchOver) return;
    if (document.pointerLockElement === renderer.domElement) {
      player.yaw -= e.movementX * 0.0022;
      player.pitch = clamp(player.pitch - e.movementY * 0.0022, -1.35, 1.35);
    } else if (mouseDownLeft || mouseDownRight) {
      const dx = typeof e.movementX === "number" && e.movementX !== 0 ? e.movementX : lastMouseX !== null ? e.clientX - lastMouseX : 0;
      const dy = typeof e.movementY === "number" && e.movementY !== 0 ? e.movementY : lastMouseY !== null ? e.clientY - lastMouseY : 0;
      player.yaw -= dx * 0.004;
      player.pitch = clamp(player.pitch - dy * 0.004, -1.35, 1.35);
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  };

  const onMouseDown = (e) => {
    if (armoryOpen || matchOver) return;
    if (e.target && e.target.closest && e.target.closest("button, #ctf-armory-modal, #ctf-gameover-modal")) return;
    if (document.pointerLockElement !== renderer.domElement) {
      renderer.domElement.requestPointerLock?.();
    }
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    if (e.button === 0) mouseDownLeft = true;
    if (e.button === 2) mouseDownRight = true;
  };

  const onMouseUp = (e) => {
    if (e.button === 0) mouseDownLeft = false;
    if (e.button === 2) mouseDownRight = false;
  };

  const onContext = (e) => e.preventDefault();
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  function cleanup() {
    if (animId) cancelAnimationFrame(animId);
    ctfSync.destroy();
    if (document.pointerLockElement) document.exitPointerLock();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mousedown", onMouseDown);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("contextmenu", onContext);
    window.removeEventListener("resize", onResize);
    armoryBtn.onclick = null;
    armoryCloseBtn.onclick = null;
    exitBtn.onclick = null;
    playAgainBtn.onclick = null;
    menuBtn.onclick = null;
    hud.classList.add("hidden");
    armoryModal.classList.add("hidden");
    gameoverModal.classList.add("hidden");
    renderer.dispose();
    container.classList.add("hidden");
    container.innerHTML = "";
    canvas2d.classList.remove("hidden");
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  window.addEventListener("contextmenu", onContext);
  window.addEventListener("resize", onResize);

  armoryBtn.onclick = () => toggleArmory();
  armoryCloseBtn.onclick = () => toggleArmory(false);
  exitBtn.onclick = () => {
    cleanup();
    onBackToMenu();
  };
  playAgainBtn.onclick = () => resetMatch();
  menuBtn.onclick = () => {
    cleanup();
    onBackToMenu();
  };

  renderHotbar();
  showBanner("CLICK TO LOCK AIM • CROSS THE MAZES & LAVA OBSTACLE COURSE!", "#f2cc60", 3.6);
  animId = requestAnimationFrame(loop);
  return cleanup;
}
