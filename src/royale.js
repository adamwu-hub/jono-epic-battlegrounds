import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { createPartyPlayerSync, getPartyMembers, isWkyAdmin } from "./lobby.js";
import { WEAPONS } from "./weapons.js";

const ISLAND_HALF = 2500; // 5000 x 5000 3D Island (~10x area)

const BR_SAVE_KEY = "eb_br_sprites_v1";

const BR_SPRITES = [
  { id: "water", name: "Water Sprite", icon: "💧", color: "#58a6ff" },
  { id: "air", name: "Air Sprite", icon: "🌪️", color: "#79c0ff" },
  { id: "earth", name: "Earth Sprite", icon: "🪨", color: "#ffa657" },
  { id: "fire", name: "Fire Sprite", icon: "🔥", color: "#ff7b72" },
  { id: "bat", name: "Bat Sprite", icon: "🦇", color: "#d2a8ff" },
  { id: "shadow", name: "Shadow Sprite", icon: "👻", color: "#8b949e" },
  { id: "storm", name: "Storm Sprite", icon: "⚡", color: "#bc8cff" },
  { id: "slurp", name: "Slurp Sprite", icon: "🧪", color: "#39d353" },
];

const SPRITE_RARITIES = [
  { id: "rare", name: "Rare", color: "#58a6ff", hex: 0x58a6ff, mult: 1.0, respawnCost: 100 },
  { id: "epic", name: "Epic", color: "#a371f7", hex: 0xa371f7, mult: 1.5, respawnCost: 200 },
  { id: "legendary", name: "Legendary", color: "#f2cc60", hex: 0xf2cc60, mult: 2.0, respawnCost: 350 },
  { id: "mythic", name: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 3.0, respawnCost: 500 },
];

function getSpriteDesc(sp, rar) {
  const m = rar.mult;
  if (sp.id === "water") return `Restores +${Math.round(2 * m)} HP & +${Math.round(2 * m)} Shield/s!`;
  if (sp.id === "air") return `+${Math.round(30 * m)}% Sprint Speed & +${Math.round(25 * m)}% Jump Height!`;
  if (sp.id === "earth") return `Generates +${Math.round(4 * m)} Wood every 2s!`;
  if (sp.id === "fire") return `Boosts all weapon damage by +${Math.round(20 * m)}%!`;
  if (sp.id === "bat") return `Lifesteal +${Math.round(6 * m)} HP on every enemy hit!`;
  if (sp.id === "shadow") return `+${Math.round(25 * m)}% faster fire rate & +${Math.round(20 * m)}% strafe!`;
  if (sp.id === "storm") return `-${Math.min(100, Math.round(30 * m))}% Storm DMG & +${Math.round(15 * m)}% Storm power!`;
  return `Restores +${Math.round(4 * m)} Shield/s when Shield < 50%!`;
}

function loadBrSave() {
  try {
    const raw = localStorage.getItem(BR_SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        xp: Number.isFinite(parsed.xp) ? parsed.xp : 150,
        owned: parsed.owned && typeof parsed.owned === "object" ? parsed.owned : {},
        equippedKey: typeof parsed.equippedKey === "string" ? parsed.equippedKey : null,
      };
    }
  } catch {}
  return { xp: 150, owned: {}, equippedKey: null };
}

function saveBrSave(save) {
  try {
    localStorage.setItem(BR_SAVE_KEY, JSON.stringify(save));
  } catch {}
}

const LOOT_TABLE = [
  { id: "makarov", rarity: "Common", color: "#9da5b4", hex: 0x9da5b4, mult: 1.0 },
  { id: "uzi", rarity: "Common", color: "#9da5b4", hex: 0x9da5b4, mult: 1.0 },
  { id: "mp5", rarity: "Uncommon", color: "#3fb950", hex: 0x3fb950, mult: 1.1 },
  { id: "pump_shotgun", rarity: "Uncommon", color: "#3fb950", hex: 0x3fb950, mult: 1.1 },
  { id: "ak47", rarity: "Rare", color: "#58a6ff", hex: 0x58a6ff, mult: 1.25 },
  { id: "m4a1", rarity: "Rare", color: "#58a6ff", hex: 0x58a6ff, mult: 1.25 },
  { id: "scar", rarity: "Epic", color: "#a371f7", hex: 0xa371f7, mult: 1.4 },
  { id: "spas12", rarity: "Epic", color: "#a371f7", hex: 0xa371f7, mult: 1.4 },
  { id: "awm", rarity: "Legendary", color: "#f2cc60", hex: 0xf2cc60, mult: 1.6 },
  { id: "hellfire", rarity: "Legendary", color: "#f2cc60", hex: 0xf2cc60, mult: 1.5 },
];

export function startBattleRoyale({ onBackToMenu }) {
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  const container = document.getElementById("fps-3d-container");
  const brHud = document.getElementById("br-hud");
  const hpFill = document.getElementById("br-hp-fill");
  const shFill = document.getElementById("br-shield-fill");
  const hpText = document.getElementById("br-hp-text");
  const aliveEl = document.getElementById("br-alive");
  const killsEl = document.getElementById("br-kills");
  const matsEl = document.getElementById("br-mats");
  const spritePillEl = document.getElementById("br-sprite-pill");
  const weaponEl = document.getElementById("br-weapon");
  const hotbarEl = document.getElementById("br-hotbar");
  const feedEl = document.getElementById("br-feed");
  const bannerEl = document.getElementById("br-banner");
  const mapBtn = document.getElementById("br-map-btn");
  const exitBtn = document.getElementById("br-exit-btn");
  const minimap = document.getElementById("br-minimap");
  const mctx = minimap.getContext("2d");

  const lobbyModal = document.getElementById("br-lobby-modal");
  const lobbyCancelBtn = document.getElementById("br-lobby-cancel");
  const teamBtnsWrap = document.getElementById("br-team-btns");
  const lobbyXpEl = document.getElementById("br-lobby-xp");
  const spriteGridEl = document.getElementById("br-sprite-grid");
  const dropBtn = document.getElementById("br-drop-btn");

  const mapModal = document.getElementById("br-map-modal");
  const mapCloseBtn = document.getElementById("br-map-close");
  const fullMapCanvas = document.getElementById("br-fullmap");
  const fmctx = fullMapCanvas.getContext("2d");

  const brSave = loadBrSave();
  const initialPartyCount = getPartyMembers().length;
  let teamSize = initialPartyCount > 0 ? Math.min(4, 1 + initialPartyCount) : 1;
  let selectedSprite = null;
  let selectedSpriteRarity = null;
  if (brSave.equippedKey && brSave.owned[brSave.equippedKey] && !brSave.owned[brSave.equippedKey].dropped) {
    const eq = brSave.owned[brSave.equippedKey];
    selectedSprite = BR_SPRITES.find((s) => s.id === eq.spriteId) || null;
    selectedSpriteRarity = SPRITE_RARITIES.find((r) => r.id === eq.rarityId) || null;
  }
  let matchStarted = false;
  let mapOpen = false;
  let spriteWoodTimer = 0;

  hud.classList.add("hidden");
  canvas2d.classList.add("hidden");
  container.classList.remove("hidden");
  brHud.classList.remove("hidden");
  container.innerHTML = "";
  feedEl.innerHTML = "";

  // 3D Scene
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x74c7ff);
  scene.fog = new THREE.FogExp2(0x8fd3f4, 0.0014);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 2200);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.shadowMap.enabled = false;
  container.appendChild(renderer.domElement);

  const hemi = new THREE.HemisphereLight(0xe6f7ff, 0x2b5e2e, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4d2, 1.25);
  sun.position.set(160, 300, 140);
  sun.castShadow = false;
  scene.add(sun);

  function getHeight(x, z) {
    return (
      Math.sin(x * 0.005) * 9.0 +
      Math.cos(z * 0.005) * 9.0 +
      Math.sin((x + z) * 0.003) * 7.5
    );
  }

  // Surrounding 3D Ocean & Winding River
  const ocean = new THREE.Mesh(
    new THREE.PlaneGeometry(ISLAND_HALF * 3.4, ISLAND_HALF * 3.4),
    new THREE.MeshLambertMaterial({ color: 0x0c4a6e })
  );
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -3.5;
  scene.add(ocean);

  const river = new THREE.Mesh(
    new THREE.PlaneGeometry(110, ISLAND_HALF * 2),
    new THREE.MeshLambertMaterial({ color: 0x1d70b8 })
  );
  river.rotation.x = -Math.PI / 2;
  river.position.set(180, -0.5, 0);
  river.rotation.z = 0.18;
  scene.add(river);

  // 3D Island Terrain with Hills
  const groundGeo = new THREE.PlaneGeometry(ISLAND_HALF * 2, ISLAND_HALF * 2, 72, 72);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  const cols = [];
  const cGrass = new THREE.Color(0x3a8c3f);
  const cHill = new THREE.Color(0x52a349);
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getHeight(vx, vz);
    posAttr.setY(i, vy);
    const c = vy > 6 ? cHill : cGrass;
    cols.push(c.r, c.g, c.b);
  }
  groundGeo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  groundGeo.computeVertexNormals();
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  ground.receiveShadow = true;
  scene.add(ground);

  // 12 Named Main POIs / Areas across the 5000 x 5000 3D Island (including Apartments!)
  const pois = [
    { x: 0, z: 0, name: "TILTED APARTMENTS", isApartment: true },
    { x: -1350, z: -1350, name: "PLEASANT PARK" },
    { x: 1350, z: -1350, name: "RETAIL ROW" },
    { x: -1350, z: 1350, name: "CORAL COAST" },
    { x: 1350, z: 1350, name: "SALTY SPRINGS" },
    { x: 0, z: -1650, name: "LOOT LAKE" },
    { x: 1750, z: 0, name: "LAVA PEAK" },
    { x: -1750, z: 0, name: "MEGA MALL", isApartment: true },
    { x: 0, z: 1680, name: "FRENZY FARMS" },
    { x: -750, z: -600, name: "STARK TOWER", isApartment: true },
    { x: 780, z: 650, name: "SHIFTY MINES" },
    { x: -1850, z: -720, name: "FROSTY CITADEL" },
  ];

  const houses = [];
  const houseWalls = [];
  const platforms = []; // 2nd floors & player-built floors
  const ramps = [];     // interior stairs & player-built ramps
  const chests = [];
  const woodWalls = [];
  const houseMat = new THREE.MeshLambertMaterial({ color: 0x6e7681 });
  const floorMat = new THREE.MeshLambertMaterial({ color: 0x8a5a32 });
  const roofMat = new THREE.MeshLambertMaterial({ color: 0x7c3e22 });
  const chestMat = new THREE.MeshLambertMaterial({ color: 0xf2cc60 });

  function addHouseWall(x, y, z, w, h, d) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), houseMat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    scene.add(m);
    houseWalls.push({ x, y, z, hw: w / 2, hh: h, hd: d / 2 });
  }

  // 60 Enterable 2-Story 3D Houses (Doors, Interior Stairs, 1st & 2nd Floor Chests!)
  for (const poi of pois) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const hx = poi.x + Math.cos(a) * (38 + (i % 2) * 20);
      const hz = poi.z + Math.sin(a) * (38 + (i % 2) * 20);
      const hy = getHeight(hx, hz);
      const w = poi.isApartment ? 20 : 16;
      const d = poi.isApartment ? 18 : 14;
      const flrH = 4.2;
      const totalH = poi.isApartment ? flrH * 3 : flrH * 2;
      const wt = 1.2;
      const doorW = 4.4;

      // 1st Floor Slab
      const flr1 = new THREE.Mesh(new THREE.BoxGeometry(w, 0.4, d), floorMat);
      flr1.position.set(hx, hy + 0.2, hz);
      scene.add(flr1);
      platforms.push({ x: hx, z: hz, hw: w / 2, hd: d / 2, y: hy + 0.4 });

      // Back, Left, Right walls (2 stories tall)
      addHouseWall(hx, hy, hz - d / 2, w, totalH, wt);
      addHouseWall(hx - w / 2, hy, hz, wt, totalH, d);
      addHouseWall(hx + w / 2, hy, hz, wt, totalH, d);

      // Front wall with Doorway on 1st floor + solid 2nd floor front wall
      const segW = (w - doorW) / 2;
      addHouseWall(hx - doorW / 2 - segW / 2, hy, hz + d / 2, segW, totalH, wt);
      addHouseWall(hx + doorW / 2 + segW / 2, hy, hz + d / 2, segW, totalH, wt);
      addHouseWall(hx, hy + flrH, hz + d / 2, doorW, flrH, wt); // Above door

      // 2nd Floor Slab (leaving stairwell opening on the right side)
      const flr2W = w - 4.5;
      const flr2X = hx - 2.25;
      const flr2 = new THREE.Mesh(new THREE.BoxGeometry(flr2W, 0.4, d), floorMat);
      flr2.position.set(flr2X, hy + flrH, hz);
      scene.add(flr2);
      platforms.push({ x: flr2X, z: hz, hw: flr2W / 2, hd: d / 2, y: hy + flrH + 0.2 });

      // Interior Stepped 3D Stairs (Right side going from front +z up to back -z)
      const stairX = hx + w / 2 - 2.2;
      const stairLen = 8.0;
      const numSteps = 10;
      const stepGroup = new THREE.Group();
      for (let s = 0; s < numSteps; s++) {
        const t = (s + 0.5) / numSteps;
        const stepH = flrH / numSteps;
        const stepD = stairLen / numSteps;
        const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(3.4, stepH, stepD), floorMat);
        stepMesh.position.set(0, t * flrH, stairLen / 2 - t * stairLen);
        stepGroup.add(stepMesh);
      }
      stepGroup.position.set(stairX, hy + 0.2, hz);
      scene.add(stepGroup);
      ramps.push({
        x: stairX,
        z: hz,
        hw: 1.8,
        hd: stairLen / 2,
        yLow: hy + 0.4,
        yHigh: hy + flrH + 0.2,
        axis: "z",
        dir: -1, // higher at -z
      });

      // Roof
      const roof = new THREE.Mesh(new THREE.ConeGeometry(w * 0.72, 4.2, 4), roofMat);
      roof.position.set(hx, hy + totalH + 2.1, hz);
      roof.rotation.y = Math.PI / 4;
      scene.add(roof);

      houses.push({ x: hx, z: hz, hw: w / 2, hd: d / 2 });

      // Chest on 1st Floor
      const c1x = hx - 3.5;
      const c1z = hz - 2.5;
      const c1y = hy + 0.4;
      const cm1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), chestMat);
      cm1.position.set(c1x, c1y + 0.6, c1z);
      scene.add(cm1);
      chests.push({ x: c1x, y: c1y, z: c1z, opened: false, mesh: cm1 });

      // Chest on 2nd Floor
      const c2x = hx - 3.5;
      const c2z = hz + 1.5;
      const c2y = hy + flrH + 0.2;
      const cm2 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.2), chestMat);
      cm2.position.set(c2x, c2y + 0.6, c2z);
      scene.add(cm2);
      chests.push({ x: c2x, y: c2y, z: c2z, opened: false, mesh: cm2 });
    }
  }

  // 85+ Extra Field Chests
  for (let i = 0; i < 85; i++) {
    const cx = (Math.random() - 0.5) * (ISLAND_HALF * 1.8);
    const cz = (Math.random() - 0.5) * (ISLAND_HALF * 1.8);
    const cy = getHeight(cx, cz);
    const cm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.3, 1.3), chestMat);
    cm.position.set(cx, cy + 0.65, cz);
    scene.add(cm);
    chests.push({ x: cx, y: cy, z: cz, opened: false, mesh: cm });
  }

  // Trees, Rocks & Bushes across the 3D Island
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x246b2c });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x6e7681 });
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x2ea043 });
  for (let i = 0; i < 360; i++) {
    const tx = (Math.random() - 0.5) * (ISLAND_HALF * 1.85);
    const tz = (Math.random() - 0.5) * (ISLAND_HALF * 1.85);
    const ty = getHeight(tx, tz);
    if (i % 5 === 0) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), rockMat);
      rock.position.set(tx, ty + 1.2, tz);
      scene.add(rock);
    } else if (i % 5 === 1) {
      const bush = new THREE.Mesh(new THREE.SphereGeometry(2.0, 8, 8), bushMat);
      bush.position.set(tx, ty + 1.0, tz);
      scene.add(bush);
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, 4.5, 6), trunkMat);
      trunk.position.set(tx, ty + 2.25, tz);
      scene.add(trunk);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(3.6, 8, 7), leafMat);
      crown.position.set(tx, ty + 7.5, tz);
      scene.add(crown);
    }
  }

  // 3D Battle Bus flying across the sky!
  const busGroup = new THREE.Group();
  const busBody = new THREE.Mesh(
    new THREE.BoxGeometry(6, 4, 14),
    new THREE.MeshLambertMaterial({ color: 0x1f6feb })
  );
  const balloon = new THREE.Mesh(
    new THREE.SphereGeometry(5.5, 12, 12),
    new THREE.MeshLambertMaterial({ color: 0xf2cc60 })
  );
  balloon.position.y = 8.5;
  busGroup.add(busBody, balloon);
  scene.add(busGroup);

  const bus = {
    active: true,
    x: -680,
    y: 95,
    z: -680,
    endX: 680,
    endZ: 680,
    speed: 95,
    angle: Math.PI / 4,
  };
  busGroup.position.set(bus.x, bus.y, bus.z);
  busGroup.rotation.y = bus.angle;

  // 3D Character Builder (Legs, Arms, Gun, Backpack, Crown for Bosses, 3D HP Bar)
  function createCharMesh(bodyColor, scale = 1, isBoss = false) {
    const g = new THREE.Group();
    const mat = new THREE.MeshLambertMaterial({ color: bodyColor });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x21262d });
    const skinMat = new THREE.MeshLambertMaterial({ color: 0xf4c7a1 });

    // Legs
    for (const lx of [-0.22, 0.22]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.28 * scale, 0.8 * scale, 0.28 * scale), darkMat);
      leg.position.set(lx * scale, 0.4 * scale, 0);
      g.add(leg);
    }
    // Torso
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.95 * scale, 1.05 * scale, 0.55 * scale), mat);
    body.position.y = 1.3 * scale;
    g.add(body);
    // Two Arms (Left & Right holding gun)
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.85 * scale, 0.26 * scale), mat);
    armL.position.set(0.64 * scale, 1.32 * scale, 0.15 * scale);
    armL.rotation.x = -0.35;
    g.add(armL);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.26 * scale, 0.85 * scale, 0.26 * scale), mat);
    armR.position.set(-0.64 * scale, 1.32 * scale, 0.25 * scale);
    armR.rotation.x = -0.75;
    g.add(armR);
    // Backpack
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.6 * scale, 0.7 * scale, 0.3 * scale), darkMat);
    pack.position.set(0, 1.3 * scale, -0.38 * scale);
    g.add(pack);
    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.68 * scale, 0.68 * scale, 0.68 * scale), skinMat);
    head.position.y = 2.2 * scale;
    g.add(head);
    // Gun in right hand
    const gun = new THREE.Mesh(new THREE.BoxGeometry(0.16 * scale, 0.2 * scale, 1.1 * scale), darkMat);
    gun.position.set(-0.62 * scale, 1.35 * scale, 0.45 * scale);
    g.add(gun);

    if (isBoss) {
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(0.55 * scale, 0.7 * scale, 5),
        new THREE.MeshBasicMaterial({ color: 0xf2cc60 })
      );
      crown.position.y = 2.9 * scale;
      g.add(crown);
    }

    const hpBar = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8 * scale, 0.2),
      new THREE.MeshBasicMaterial({ color: isBoss ? 0xf2cc60 : 0x3fb950, side: THREE.DoubleSide })
    );
    hpBar.position.y = 3.2 * scale;
    g.add(hpBar);

    const glider = new THREE.Mesh(
      new THREE.BoxGeometry(3.2 * scale, 0.1, 1.4 * scale),
      new THREE.MeshLambertMaterial({ color: 0x79c0ff })
    );
    glider.position.y = 3.4 * scale;
    glider.visible = false;
    g.add(glider);
    return { group: g, glider, hpBar };
  }

  const playerChar = createCharMesh(0x1f6feb, 1, false);
  playerChar.hpBar.visible = false;
  scene.add(playerChar.group);

  // 12 3D Vehicles across POIs & Roads (Press E to Drive!)
  const vehicles = [];
  const carColors = [0xd29922, 0x1f6feb, 0xf85149, 0x3fb950, 0x8b949e];
  for (let i = 0; i < pois.length; i++) {
    const poi = pois[i];
    const vx = poi.x + 24;
    const vz = poi.z + 24;
    const vy = getHeight(vx, vz);
    const vg = new THREE.Group();
    const cMat = new THREE.MeshLambertMaterial({ color: carColors[i % carColors.length] });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 4.6), cMat);
    chassis.position.y = 0.85;
    vg.add(chassis);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 2.2), new THREE.MeshLambertMaterial({ color: 0x30363d }));
    cabin.position.set(0, 1.7, -0.2);
    vg.add(cabin);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });
    for (const wx of [-1.25, 1.25]) {
      for (const wz of [-1.4, 1.4]) {
        const w = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 10), wheelMat);
        w.rotation.z = Math.PI / 2;
        w.position.set(wx, 0.5, wz);
        vg.add(w);
      }
    }
    vg.position.set(vx, vy, vz);
    scene.add(vg);
    vehicles.push({ x: vx, y: vy, z: vz, yaw: 0, mesh: vg, occupied: false });
  }

  // Hidden Secret Sky Vault Easter Egg Bunker at (-1880, 1880)
  {
    const vx = -1880;
    const vz = 1880;
    const vy = getTerrainHeight(vx, vz);
    const vaultGrp = new THREE.Group();
    const bunker = new THREE.Mesh(
      new THREE.BoxGeometry(14, 7, 14),
      new THREE.MeshLambertMaterial({ color: 0x1c2541 })
    );
    bunker.position.set(0, 3.5, 0);
    const roofRim = new THREE.Mesh(
      new THREE.BoxGeometry(14.8, 0.7, 14.8),
      new THREE.MeshBasicMaterial({ color: 0xf2cc60 })
    );
    roofRim.position.set(0, 7.2, 0);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 1.4, 24, 8),
      new THREE.MeshBasicMaterial({ color: 0x39c5cf, transparent: true, opacity: 0.25 })
    );
    beacon.position.set(0, 19, 0);
    vaultGrp.add(bunker, roofRim, beacon);
    vaultGrp.position.set(vx, vy, vz);
    scene.add(vaultGrp);

    const scMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.0, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xf2cc60, emissive: 0xffa657, emissiveIntensity: 0.6 })
    );
    scMesh.position.set(vx, vy + 8.5, vz);
    scene.add(scMesh);
    chests.push({ x: vx, y: vy + 7.5, z: vz, opened: false, isSecretVault: true, mesh: scMesh });
  }

  const wkyMode = isWkyAdmin();
  const player = {
    x: bus.x,
    y: bus.y,
    z: bus.z,
    vy: 0,
    yaw: 0,
    pitch: -0.22,
    hp: wkyMode ? 500 : 100,
    maxHp: wkyMode ? 500 : 100,
    shield: wkyMode ? 500 : 50,
    maxShield: wkyMode ? 500 : 100,
    wood: wkyMode ? 9999 : 150,
    kills: 0,
    slots: wkyMode
      ? [
          { kind: "weapon", loot: { id: "scar", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 } },
          { kind: "weapon", loot: { id: "awm", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.9 } },
          { kind: "weapon", loot: { id: "hellfire", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 } },
          { kind: "medkit", val: 75 },
          { kind: "shield", val: 50 },
        ]
      : [{ kind: "weapon", loot: LOOT_TABLE[2] }, null, null, null, null],
    activeSlot: 0,
    fireCooldown: 0,
    inBus: true,
    gliding: false,
    aiming: false,
    vehicle: null,
    zipline: null,
    dead: false,
  };

  // 99 Bots — Realistic Player Names, Skins, Looting, Building, Strafing & Jumping!
  const GAMER_NAMES = [
    "ShadowNinja", "FrostWolf", "PixelSniper", "Kitsune99", "ApexViper", "NovaBuilder",
    "BlazeKing", "StormRider", "HyperFox", "GhostHawk", "NeonTiger", "CyberLynx",
    "VortexPro", "RapidShot", "SkyWalker", "IronClaw", "LunarKnight", "SolarFlare",
    "EchoZero", "CrimsonAce", "TitanRex", "SwiftArrow", "CobaltX", "OmegaWolf",
  ];
  const SKIN_COLORS = [0xf85149, 0x3fb950, 0x58a6ff, 0xa371f7, 0xe3b341, 0xff7b72, 0x79c0ff];

  const bots = [];
  for (let i = 0; i < 99; i++) {
    const dropProgress = 0.04 + Math.random() * 0.9;
    const loot = LOOT_TABLE[Math.floor(Math.random() * 6)];
    const skin = SKIN_COLORS[i % SKIN_COLORS.length];
    const char = createCharMesh(skin, 1, false);
    char.group.visible = false;
    scene.add(char.group);
    const isAlly = i < teamSize - 1;
    if (isAlly) {
      char.group.children.forEach((ch) => {
        if (ch.material && ch.material.color) ch.material.color.setHex(0x56d364);
      });
    }
    bots.push({
      id: i + 1,
      teamId: isAlly ? "player_team" : `squad_${Math.floor(i / Math.max(1, teamSize))}`,
      isAlly,
      name: isAlly ? `ALLY_${GAMER_NAMES[i % GAMER_NAMES.length]}` : `${GAMER_NAMES[i % GAMER_NAMES.length]}${i >= GAMER_NAMES.length ? i : ""}`,
      state: "in_bus",
      dropProgress: isAlly ? 0.42 : dropProgress,
      x: bus.x,
      y: bus.y,
      z: bus.z,
      vy: 0,
      glideOffsetX: (Math.random() - 0.5) * 45,
      glideOffsetZ: (Math.random() - 0.5) * 45,
      hp: 100,
      maxHp: 100,
      shield: Math.random() < 0.4 ? 50 : 0,
      medkits: 1,
      healCooldown: 0,
      wood: 50,
      loot,
      angle: Math.random() * Math.PI * 2,
      strafeDir: Math.random() < 0.5 ? -1 : 1,
      strafeTimer: 1.0 + Math.random(),
      buildCooldown: 0,
      fireCooldown: Math.random(),
      wanderTimer: Math.random() * 2,
      mesh: char.group,
      glider: char.glider,
      hpBar: char.hpBar,
    });
  }

  // 3 Named Fortnite Bosses (drop Mythic weapons with distinct Mythic #ff6d00 color!)
  const bosses = [
    { name: "MEOWSCLES", x: 0, z: 0, hp: 900, maxHp: 900, loot: { id: "scar", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 }, roarPlayed: false },
    { name: "MIDAS", x: 0, z: -1650, hp: 1100, maxHp: 1100, loot: { id: "awm", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.9 }, roarPlayed: false },
    { name: "BRUTUS", x: 1350, z: 1350, hp: 1300, maxHp: 1300, loot: { id: "hellfire", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 }, roarPlayed: false },
  ].map((b) => {
    const by = getHeight(b.x, b.z);
    const char = createCharMesh(0xd29922, 1.55, true);
    char.group.position.set(b.x, by, b.z);
    scene.add(char.group);
    return {
      ...b,
      y: by,
      angle: 0,
      fireCooldown: 1.0,
      mesh: char.group,
      hpBar: char.hpBar,
    };
  });

  // 32 Waddling 3D Sprites across the island (Rare, Epic, Legendary, Mythic)
  const worldSprites = [];
  function spawnWorldSprite(sx, sz, sp, rar) {
    const sy = getHeight(sx, sz) + 1.1;
    const grp = new THREE.Group();
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 12),
      new THREE.MeshBasicMaterial({ color: rar.hex })
    );
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0d1117 });
    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), eyeMat);
    const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), eyeMat);
    eyeL.position.set(-0.22, 0.15, 0.56);
    eyeR.position.set(0.22, 0.15, 0.56);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.08, 8, 20),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.rotation.x = Math.PI / 2;
    grp.add(orb, eyeL, eyeR, ring);
    if (sp.id === "bat") {
      const wingMat = new THREE.MeshBasicMaterial({ color: 0x1c1c2e, side: THREE.DoubleSide });
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.08), wingMat);
      const wR = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.08), wingMat);
      wL.position.set(-0.9, 0.2, 0);
      wR.position.set(0.9, 0.2, 0);
      grp.add(wL, wR);
    }
    grp.position.set(sx, sy, sz);
    scene.add(grp);
    worldSprites.push({
      x: sx,
      y: sy,
      z: sz,
      dir: Math.random() * Math.PI * 2,
      turnTimer: 1 + Math.random() * 3,
      sprite: sp,
      rarity: rar,
      mesh: grp,
      phase: Math.random() * Math.PI * 2,
    });
  }

  for (let i = 0; i < 32; i++) {
    const sp = BR_SPRITES[i % BR_SPRITES.length];
    const rar =
      i < 12 ? SPRITE_RARITIES[0] :
      i < 21 ? SPRITE_RARITIES[1] :
      i < 28 ? SPRITE_RARITIES[2] : SPRITE_RARITIES[3];
    const sx = (Math.random() - 0.5) * (ISLAND_HALF * 1.7);
    const sz = (Math.random() - 0.5) * (ISLAND_HALF * 1.7);
    spawnWorldSprite(sx, sz, sp, rar);
  }

  function addBrXp(amount) {
    brSave.xp += amount;
    saveBrSave(brSave);
  }

  function collectSprite(sp, rar) {
    const key = `${sp.id}:${rar.id}`;
    brSave.owned[key] = { spriteId: sp.id, rarityId: rar.id, dropped: false };
    brSave.equippedKey = key;
    selectedSprite = sp;
    selectedSpriteRarity = rar;
    saveBrSave(brSave);
  }

  function handlePlayerDeathSpriteDrop() {
    if (brSave.equippedKey && brSave.owned[brSave.equippedKey]) {
      const entry = brSave.owned[brSave.equippedKey];
      entry.dropped = true;
      const sp = BR_SPRITES.find((s) => s.id === entry.spriteId);
      const rar = SPRITE_RARITIES.find((r) => r.id === entry.rarityId);
      if (sp && rar) {
        spawnWorldSprite(player.x, player.z, sp, rar);
        addFeed(`DROPPED ${rar.name} ${sp.name}! Spend ${rar.respawnCost} XP in Lobby to respawn.`);
      }
      brSave.equippedKey = null;
      selectedSprite = null;
      selectedSpriteRarity = null;
      saveBrSave(brSave);
    }
  }

  sfx.busHorn();

  // 14 3D Ziplines connecting POIs & crossing the river (Press E to ride!)
  const ziplines = [];
  function createZipline(x1, z1, x2, z2) {
    const y1 = getHeight(x1, z1);
    const y2 = getHeight(x2, z2);
    const pMat = new THREE.MeshLambertMaterial({ color: 0x6e7681 });
    const topMat = new THREE.MeshBasicMaterial({ color: 0xf2cc60 });
    for (const [px, py, pz] of [[x1, y1, z1], [x2, y2, z2]]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 10, 8), pMat);
      pole.position.set(px, py + 5, pz);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.65, 8, 8), topMat);
      beacon.position.set(px, py + 10.2, pz);
      scene.add(pole, beacon);
    }
    const start = new THREE.Vector3(x1, y1 + 9.2, z1);
    const end = new THREE.Vector3(x2, y2 + 9.2, z2);
    const diff = end.clone().sub(start);
    const len = diff.length();
    const cable = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, len, 6),
      new THREE.MeshBasicMaterial({ color: 0xf2cc60 })
    );
    cable.position.copy(start).add(end).multiplyScalar(0.5);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.clone().normalize());
    scene.add(cable);
    ziplines.push({ x1, y1: y1 + 9.2, z1, x2, y2: y2 + 9.2, z2, len });
  }
  for (let i = 0; i < pois.length; i++) {
    const a = pois[i];
    const b = pois[(i + 1) % pois.length];
    createZipline(a.x, a.z, b.x, b.z);
  }
  createZipline(-500, -400, 500, -400);
  createZipline(-500, 500, 500, 500);

  // 12 Launch Pads (Step on to redeploy glider!)
  const launchPads = [];
  for (const poi of pois) {
    const lx = poi.x - 22;
    const lz = poi.z - 22;
    const ly = getHeight(lx, lz);
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(2.3, 2.6, 0.35, 8),
      new THREE.MeshLambertMaterial({ color: 0x30363d })
    );
    base.position.set(lx, ly + 0.18, lz);
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.75, 0.42, 8),
      new THREE.MeshBasicMaterial({ color: 0x39c5cf })
    );
    pad.position.set(lx, ly + 0.22, lz);
    scene.add(base, pad);
    launchPads.push({ x: lx, y: ly, z: lz });
  }

  // 10 Cozy Campfires (+10 HP/s & +5 Shield/s nearby!)
  const campfires = [];
  for (let i = 0; i < 10; i++) {
    const cx = (Math.random() - 0.5) * (ISLAND_HALF * 1.4);
    const cz = (Math.random() - 0.5) * (ISLAND_HALF * 1.4);
    const cy = getHeight(cx, cz);
    const logs = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.2, 0.35, 8),
      new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
    );
    logs.position.set(cx, cy + 0.18, cz);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.65, 1.3, 8),
      new THREE.MeshBasicMaterial({ color: 0xff7b00 })
    );
    flame.position.set(cx, cy + 0.85, cz);
    scene.add(logs, flame);
    campfires.push({ x: cx, y: cy, z: cz, flame });
  }

  // Supply Drops (fall from the sky every 35s!)
  const supplyDrops = [];
  let supplyDropTimer = 18;
  function spawnSupplyDrop() {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * Math.min(storm.radius * 0.65, ISLAND_HALF * 0.75);
    const sx = storm.x + Math.cos(ang) * rad;
    const sz = storm.z + Math.sin(ang) * rad;
    const grp = new THREE.Group();
    const crate = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 2.4, 2.4),
      new THREE.MeshLambertMaterial({ color: 0x1f6feb })
    );
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(2.5, 0.5, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xf2cc60 })
    );
    const chute = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshBasicMaterial({ color: 0xf0f6fc, side: THREE.DoubleSide })
    );
    chute.position.y = 4.2;
    grp.add(crate, band, chute);
    grp.position.set(sx, 145, sz);
    scene.add(grp);
    supplyDrops.push({ x: sx, y: 145, z: sz, landed: false, mesh: grp, chute });
    addFeed("SUPPLY DROP INCOMING! Check your Map!");
    bannerText = "SUPPLY DROP INCOMING!";
    bannerTimer = 2.6;
  }

  // Phased Storm Circle scaled for 5000 x 5000 Island!
  const stormPhases = [3200, 2100, 1200, 620, 260, 75];
  const storm = {
    x: 0,
    z: 0,
    radius: 3200,
    phaseIdx: 0,
    state: "waiting", // 'waiting' | 'shrinking'
    timer: 25,
    shrinkSpeed: 18,
  };
  const stormGeo = new THREE.CylinderGeometry(1, 1, 200, 48, 1, true);
  const stormMat = new THREE.MeshBasicMaterial({
    color: 0xa371f7,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const stormMesh = new THREE.Mesh(stormGeo, stormMat);
  stormMesh.position.set(0, 60, 0);
  scene.add(stormMesh);

  const bullets = [];
  const pickups = [];
  const keys = {};
  let pointerLocked = false;
  let shooting = false;
  let running = true;
  let stormTick = 0;
  let bannerText = "BATTLE BUS — PRESS SPACE TO DROP!";
  let bannerTimer = 4;

  function addFeed(msg) {
    const line = document.createElement("div");
    line.textContent = msg;
    feedEl.prepend(line);
    while (feedEl.children.length > 5) feedEl.lastChild.remove();
  }

  function givePlayerItem(item) {
    const emptyIdx = player.slots.findIndex((s) => s === null);
    if (emptyIdx !== -1) {
      player.slots[emptyIdx] = item;
      player.activeSlot = emptyIdx;
    } else {
      player.slots[player.activeSlot] = item;
    }
  }

  function getSurfaceHeight(x, z, curY) {
    let bestY = getHeight(x, z);
    for (const p of platforms) {
      if (Math.abs(x - p.x) <= p.hw && Math.abs(z - p.z) <= p.hd) {
        if (curY >= p.y - 1.2 && p.y > bestY) bestY = p.y;
      }
    }
    for (const r of ramps) {
      if (Math.abs(x - r.x) <= r.hw && Math.abs(z - r.z) <= r.hd) {
        let t = 0;
        if (r.axis === "z") {
          t = (z - (r.z - r.hd)) / (r.hd * 2);
          if (r.dir === -1) t = 1 - t;
        } else {
          t = (x - (r.x - r.hw)) / (r.hw * 2);
          if (r.dir === -1) t = 1 - t;
        }
        t = Math.max(0, Math.min(1, t));
        const ry = r.yLow + t * (r.yHigh - r.yLow);
        if (curY >= ry - 1.6 && ry > bestY) bestY = ry;
      }
    }
    return bestY;
  }

  const BUILD_GRID = 5.0;
  const BUILD_H = 4.0;
  const occupiedBuilds = new Set();
  let buildPreviewKind = "wall"; // 'wall' | 'ramp' | 'floor'
  let showBuildPreview = true;

  const previewMatOk = new THREE.MeshBasicMaterial({ color: 0x39c5cf, transparent: true, opacity: 0.35, wireframe: false });
  const previewMatBlocked = new THREE.MeshBasicMaterial({ color: 0xf85149, transparent: true, opacity: 0.35, wireframe: false });
  const previewWall = new THREE.Mesh(new THREE.BoxGeometry(5.0, 4.0, 0.5), previewMatOk);
  const previewRamp = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.4, 6.2), previewMatOk);
  const previewFloor = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.3, 5.0), previewMatOk);
  previewWall.visible = false;
  previewRamp.visible = false;
  previewFloor.visible = false;
  scene.add(previewWall, previewRamp, previewFloor);

  function getSnappedBuild(kind) {
    const dirX = -Math.sin(player.yaw);
    const dirZ = -Math.cos(player.yaw);
    const rawX = player.x + dirX * 4.5;
    const rawZ = player.z + dirZ * 4.5;
    const gx = Math.round(rawX / BUILD_GRID) * BUILD_GRID;
    const gz = Math.round(rawZ / BUILD_GRID) * BUILD_GRID;
    const groundAt = getHeight(gx, gz);
    const gy = Math.max(groundAt, Math.round(player.y / BUILD_H) * BUILD_H);
    const useZ = Math.abs(dirZ) >= Math.abs(dirX);
    const sign = useZ ? Math.sign(dirZ) || 1 : Math.sign(dirX) || 1;
    const axis = useZ ? "z" : "x";
    const key = kind === "wall" ? `wall:${gx}:${gy.toFixed(1)}:${gz}:${axis}` : `${kind}:${gx}:${gy.toFixed(1)}:${gz}`;
    return { gx, gy, gz, useZ, sign, axis, key };
  }

  function buildWoodWall() {
    if (player.dead || player.inBus || player.wood < 10) return;
    buildPreviewKind = "wall";
    const s = getSnappedBuild("wall");
    if (occupiedBuilds.has(s.key)) return;
    occupiedBuilds.add(s.key);
    player.wood -= 10;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(s.useZ ? 5.0 : 0.7, 4.0, s.useZ ? 0.7 : 5.0),
      new THREE.MeshLambertMaterial({ color: 0x8a5a32 })
    );
    mesh.position.set(s.gx, s.gy + 2.0, s.gz);
    scene.add(mesh);
    woodWalls.push({ x: s.gx, y: s.gy, z: s.gz, hw: s.useZ ? 2.5 : 0.45, hd: s.useZ ? 0.45 : 2.5, radius: 2.6, hp: 180, key: s.key, mesh });
    sfx.buildWood();
  }

  function buildWoodRamp() {
    if (player.dead || player.inBus || player.wood < 10) return;
    buildPreviewKind = "ramp";
    const s = getSnappedBuild("ramp");
    if (occupiedBuilds.has(s.key)) return;
    occupiedBuilds.add(s.key);
    player.wood -= 10;

    const stairMat = new THREE.MeshLambertMaterial({ color: 0x9e6a3b });
    const stairGroup = new THREE.Group();
    const numSteps = 8;
    const totalH = 4.0;
    const totalLen = 5.0;
    for (let i = 0; i < numSteps; i++) {
      const t = (i + 0.5) / numSteps;
      const sh = totalH / numSteps;
      const sd = totalLen / numSteps;
      const sm = new THREE.Mesh(
        new THREE.BoxGeometry(s.useZ ? 5.0 : sd, sh, s.useZ ? sd : 5.0),
        stairMat
      );
      if (s.useZ) {
        sm.position.set(0, t * totalH, s.sign * (-totalLen / 2 + t * totalLen));
      } else {
        sm.position.set(s.sign * (-totalLen / 2 + t * totalLen), t * totalH, 0);
      }
      stairGroup.add(sm);
    }
    stairGroup.position.set(s.gx, s.gy, s.gz);
    scene.add(stairGroup);

    ramps.push({
      x: s.gx,
      z: s.gz,
      hw: 2.5,
      hd: 2.5,
      yLow: s.gy,
      yHigh: s.gy + 4.0,
      axis: s.axis,
      dir: s.sign,
    });
    sfx.buildWood();
  }

  function buildWoodFloor() {
    if (player.dead || player.inBus || player.wood < 10) return;
    buildPreviewKind = "floor";
    const s = getSnappedBuild("floor");
    if (occupiedBuilds.has(s.key)) return;
    occupiedBuilds.add(s.key);
    player.wood -= 10;

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(5.0, 0.35, 5.0),
      new THREE.MeshLambertMaterial({ color: 0x8a5a32 })
    );
    mesh.position.set(s.gx, s.gy, s.gz);
    scene.add(mesh);
    platforms.push({ x: s.gx, z: s.gz, hw: 2.5, hd: 2.5, y: s.gy + 0.2 });
    sfx.buildWood();
  }

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === " " && player.inBus) {
      e.preventDefault();
      player.inBus = false;
      player.gliding = true;
      player.x = bus.x;
      player.y = bus.y - 2;
      player.z = bus.z;
      playerChar.glider.visible = true;
      sfx.dash();
      bannerText = "GLIDING TO ISLAND!";
      bannerTimer = 2.0;
      return;
    }
    if (k === " ") {
      if (player.zipline) {
        player.zipline = null;
        player.vy = 14;
        return;
      }
      if (!player.inBus && player.y <= getHeight(player.x, player.z) + 0.15) {
        player.vy = selectedSprite?.id === "air" && selectedSpriteRarity ? 13 * (1 + 0.25 * selectedSpriteRarity.mult) : 13;
      }
    }
    if (k === "q") buildWoodWall();
    if (k === "c") buildWoodRamp();
    if (k === "x") buildWoodFloor();
    if (k === "b") showBuildPreview = !showBuildPreview;
    if (k === "f" && !player.inBus && !player.vehicle) {
      player.aiming = !player.aiming;
    }
    if (k === "e" && !player.inBus && !player.gliding && !player.dead) {
      if (player.zipline) {
        player.zipline = null;
        player.vy = 10;
      } else if (player.vehicle) {
        player.vehicle.occupied = false;
        player.vehicle = null;
        player.x += 3;
      } else {
        const nearCar = vehicles.find((v) => Math.hypot(player.x - v.x, player.z - v.z) <= 5.5);
        if (nearCar) {
          player.vehicle = nearCar;
          nearCar.occupied = true;
          player.aiming = false;
          sfx.busHorn();
        } else {
          let bestZl = null;
          let bestT = 0;
          let bestDist = 6.5;
          for (const zl of ziplines) {
            const dx = zl.x2 - zl.x1;
            const dz = zl.z2 - zl.z1;
            const len2 = dx * dx + dz * dz || 1;
            const t = Math.max(0, Math.min(1, ((player.x - zl.x1) * dx + (player.z - zl.z1) * dz) / len2));
            const cx = zl.x1 + dx * t;
            const cz = zl.z1 + dz * t;
            const d = Math.hypot(player.x - cx, player.z - cz);
            if (d < bestDist) {
              bestDist = d;
              bestZl = zl;
              bestT = t;
            }
          }
          if (bestZl) {
            player.zipline = { zl: bestZl, t: bestT, dir: bestT > 0.5 ? -1 : 1 };
            player.aiming = false;
            sfx.pickup();
            bannerText = "RIDING ZIPLINE! (SPACE OR E TO DETACH)";
            bannerTimer = 2.0;
          }
        }
      }
    }
    if (k === "m") {
      mapOpen = !mapOpen;
      if (mapOpen) {
        if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
        mapModal.classList.remove("hidden");
      } else {
        mapModal.classList.add("hidden");
      }
    }
    if (k >= "1" && k <= "5") player.activeSlot = Number(k) - 1;
  };
  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };
  const onWheel = (e) => {
    player.activeSlot = (player.activeSlot + (e.deltaY > 0 ? 1 : -1) + 5) % 5;
  };
  const onMouseMove = (e) => {
    if (!pointerLocked) return;
    player.yaw -= e.movementX * 0.0026;
    player.pitch = Math.max(-0.85, Math.min(0.45, player.pitch - e.movementY * 0.0022));
  };
  const onMouseDown = (e) => {
    if (!pointerLocked) {
      renderer.domElement.requestPointerLock?.();
      return;
    }
    if (e.button === 0) shooting = true;
    if (e.button === 2) buildWoodWall();
  };
  const onMouseUp = (e) => {
    if (e.button === 0) shooting = false;
  };
  const onContextMenu = (e) => e.preventDefault();
  const onPointerLockChange = () => {
    pointerLocked = document.pointerLockElement === renderer.domElement;
  };
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("wheel", onWheel);
  window.addEventListener("mousemove", onMouseMove);
  renderer.domElement.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mouseup", onMouseUp);
  renderer.domElement.addEventListener("contextmenu", onContextMenu);
  document.addEventListener("pointerlockchange", onPointerLockChange);
  window.addEventListener("resize", onResize);

  let cleanedUp = false;
  function cleanup(silent = false) {
    if (cleanedUp) return;
    cleanedUp = true;
    running = false;
    brSync.destroy();
    if (document.pointerLockElement === renderer.domElement) {
      document.exitPointerLock?.();
    }
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    renderer.domElement.removeEventListener("contextmenu", onContextMenu);
    document.removeEventListener("pointerlockchange", onPointerLockChange);
  const onWkyAdminCmd = (ev) => {
    if (!isWkyAdmin()) return;
    const cmd = ev.detail?.cmd;
    if (cmd === "/god") {
      player.maxHp = 9999; player.hp = 9999; player.maxShield = 9999; player.shield = 9999; player.wood = 9999;
      bannerText = "⚡ WKY ADMIN: GOD MODE ENABLED!"; bannerTimer = 2.4;
    } else if (cmd === "/heal") {
      player.hp = player.maxHp; player.shield = player.maxShield;
      bannerText = "⚡ WKY ADMIN: FULL HP & SHIELD!"; bannerTimer = 2.2;
    } else if (cmd === "/allguns") {
      player.slots = [
        { kind: "weapon", loot: { id: "scar", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 } },
        { kind: "weapon", loot: { id: "awm", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.9 } },
        { kind: "weapon", loot: { id: "hellfire", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.85 } },
        { kind: "medkit", val: 75 },
        { kind: "shield", val: 50 },
      ];
      bannerText = "⚡ WKY ADMIN: MYTHIC LOADOUT!"; bannerTimer = 2.2;
    } else if (cmd === "/tp_secret") {
      player.inBus = false; player.gliding = false;
      player.x = -1870; player.z = 1880; player.y = getTerrainHeight(-1870, 1880) + 10;
      bannerText = "⚡ TELEPORTED TO SECRET SKY VAULT!"; bannerTimer = 2.5;
    }
  };
  window.addEventListener("wky-admin-cmd", onWkyAdminCmd);

    window.removeEventListener("resize", onResize);
    window.removeEventListener("wky-admin-cmd", onWkyAdminCmd);
    renderer.dispose();
    container.classList.add("hidden");
    container.innerHTML = "";
    brHud.classList.add("hidden");
    lobbyModal.classList.add("hidden");
    mapModal.classList.add("hidden");
    mapBtn.onclick = null;
    mapCloseBtn.onclick = null;
    dropBtn.onclick = null;
    lobbyCancelBtn.onclick = null;
    canvas2d.classList.remove("hidden");
    if (!silent) onBackToMenu();
  }
  exitBtn.onclick = () => cleanup(false);

  function setMapOpen(open) {
    mapOpen = open;
    if (mapOpen) {
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      mapModal.classList.remove("hidden");
    } else {
      mapModal.classList.add("hidden");
    }
  }
  mapBtn.onclick = () => setMapOpen(!mapOpen);
  mapCloseBtn.onclick = () => setMapOpen(false);
  lobbyCancelBtn.onclick = () => cleanup(false);

  function renderLobbyUI() {
    if (lobbyXpEl) lobbyXpEl.textContent = `XP: ${brSave.xp}`;
    if (teamBtnsWrap) {
      teamBtnsWrap.querySelectorAll("[data-size]").forEach((btn) => {
        const sz = Number(btn.dataset.size);
        btn.classList.toggle("active", sz === teamSize);
        btn.style.outline = sz === teamSize ? "2px solid #f2cc60" : "none";
        btn.style.background = sz === teamSize ? "#2ea043" : "";
      });
    }
    if (spriteGridEl) {
      spriteGridEl.innerHTML = "";
      const noneBtn = document.createElement("button");
      noneBtn.type = "button";
      noneBtn.className = "menu-btn";
      const noneActive = !brSave.equippedKey;
      noneBtn.style.cssText = `text-align:left;padding:10px;border-radius:8px;border:2px solid ${noneActive ? "#8b949e" : "#30363d"};background:${noneActive ? "rgba(255,255,255,0.08)" : "#161b22"};`;
      noneBtn.innerHTML = `<div style="font-weight:800;color:#c9d1d9;font-size:13px;">🚫 No Sprite</div><div style="font-size:11px;color:#8b949e;margin-top:4px;">Drop without risking a sprite!</div>`;
      noneBtn.onclick = () => {
        brSave.equippedKey = null;
        selectedSprite = null;
        selectedSpriteRarity = null;
        saveBrSave(brSave);
        renderLobbyUI();
      };
      spriteGridEl.appendChild(noneBtn);

      const ownedEntries = Object.entries(brSave.owned);
      for (const [key, entry] of ownedEntries) {
        const sp = BR_SPRITES.find((s) => s.id === entry.spriteId);
        const rar = SPRITE_RARITIES.find((r) => r.id === entry.rarityId);
        if (!sp || !rar) continue;
        const card = document.createElement("div");
        card.style.cssText = `text-align:left;padding:10px;border-radius:8px;border:2px solid ${brSave.equippedKey === key ? rar.color : "#30363d"};background:${brSave.equippedKey === key ? "rgba(255,255,255,0.08)" : "#161b22"};cursor:pointer;`;
        if (entry.dropped) {
          const canAfford = brSave.xp >= rar.respawnCost;
          card.innerHTML = `<div style="font-weight:800;color:${rar.color};font-size:13px;">${sp.icon} ${rar.name} ${sp.name}</div><div style="font-size:11px;color:#f85149;margin-top:3px;">💀 DROPPED ON DEATH</div><button type="button" class="mini-btn" style="margin-top:6px;background:${canAfford ? "#238636" : "#30363d"};color:#fff;padding:4px 8px;border-radius:5px;font-size:11px;">RESPAWN (${rar.respawnCost} XP)</button>`;
          const btn = card.querySelector("button");
          btn.onclick = (e) => {
            e.stopPropagation();
            if (brSave.xp < rar.respawnCost) return;
            brSave.xp -= rar.respawnCost;
            entry.dropped = false;
            brSave.equippedKey = key;
            selectedSprite = sp;
            selectedSpriteRarity = rar;
            saveBrSave(brSave);
            renderLobbyUI();
          };
        } else {
          const isEq = brSave.equippedKey === key;
          card.innerHTML = `<div style="font-weight:800;color:${rar.color};font-size:13px;">${sp.icon} ${rar.name} ${sp.name}</div><div style="font-size:11px;color:#c9d1d9;margin-top:3px;line-height:1.25;">${getSpriteDesc(sp, rar)}</div><div style="font-size:10px;color:${isEq ? "#3fb950" : "#8b949e"};margin-top:4px;font-weight:700;">${isEq ? "✔ EQUIPPED" : "KEPT — CLICK TO EQUIP"}</div>`;
          card.onclick = () => {
            brSave.equippedKey = key;
            selectedSprite = sp;
            selectedSpriteRarity = rar;
            saveBrSave(brSave);
            renderLobbyUI();
          };
        }
        spriteGridEl.appendChild(card);
      }

      if (ownedEntries.length === 0) {
        const hint = document.createElement("div");
        hint.style.cssText = "padding:10px;border-radius:8px;border:1px dashed #30363d;color:#8b949e;font-size:11px;line-height:1.35;";
        hint.textContent = "Find Rare, Epic, Legendary & Mythic sprites (Water, Air, Earth, Fire, Bat, Shadow, Storm, Slurp) in Chests or waddling around the island! Once picked up, you keep them.";
        spriteGridEl.appendChild(hint);
      }
    }
  }
  if (teamBtnsWrap) {
    teamBtnsWrap.querySelectorAll("[data-size]").forEach((btn) => {
      btn.onclick = () => {
        teamSize = Number(btn.dataset.size) || 1;
        renderLobbyUI();
      };
    });
  }
  renderLobbyUI();
  if (lobbyModal) lobbyModal.classList.remove("hidden");

  function startMatchDrop() {
    matchStarted = true;
    if (lobbyModal) lobbyModal.classList.add("hidden");
    const aiAlliesNeeded = Math.max(0, teamSize - 1 - getPartyMembers().length);
    for (let i = 0; i < bots.length; i++) {
      const b = bots[i];
      if (i < aiAlliesNeeded) {
        b.isAlly = true;
        b.teamId = "player_team";
        b.name = `ALLY_${i + 1}`;
        b.dropProgress = 0.42;
        b.mesh.traverse((c) => {
          if (c.isMesh && c.material && c.material.color) c.material.color.setHex(0x3fb950);
        });
      } else {
        b.isAlly = false;
        b.teamId = `squad_${Math.floor((i - aiAlliesNeeded) / teamSize)}`;
      }
    }
  }

  if (dropBtn) {
    dropBtn.onclick = () => {
      startMatchDrop();
      brSync.sendState({ x: player.x, y: player.y, z: player.z, yaw: player.yaw, dead: false, matchStarted: true, teamSize });
    };
  }

  function damageTarget(t, dmg) {
    if (t.shield > 0) {
      const ab = Math.min(t.shield, dmg);
      t.shield -= ab;
      dmg -= ab;
    }
    t.hp -= dmg;
  }

  let prev = performance.now();
  const brSync = createPartyPlayerSync("royale");
  const brRemoteMeshes = new Map();

  function makeBrNameSprite(text) {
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
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(5.0, 1.25, 1);
    sp.position.set(0, 4.4, 0);
    return sp;
  }

  function animate(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (!matchStarted) {
      brSync.sendState({ x: player.x, y: player.y, z: player.z, yaw: player.yaw, dead: false, matchStarted: false, teamSize });
      for (const rp of brSync.getRemotePlayers()) {
        if (rp.matchStarted) {
          if (rp.teamSize) teamSize = rp.teamSize;
          startMatchDrop();
          break;
        }
      }
      camera.position.set(bus.x - 18, bus.y + 12, bus.z - 18);
      camera.lookAt(0, 20, 0);
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
      return;
    }

    if (bannerTimer > 0) bannerTimer -= dt;

    brSync.sendState({ x: player.x, y: player.y, z: player.z, yaw: player.yaw, dead: player.hp <= 0, matchStarted: true, teamSize });
    const activeBrIds = new Set();
    for (const rp of brSync.getRemotePlayers()) {
      if (!Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
      activeBrIds.add(rp.id);
      let entry = brRemoteMeshes.get(rp.id);
      if (!entry) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.85, 1.5, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0x39c5cf, emissive: 0x0e4429, emissiveIntensity: 0.45 })
        );
        body.position.y = 1.6;
        grp.add(body);
        grp.add(makeBrNameSprite(rp.name));
        scene.add(grp);
        entry = { grp };
        brRemoteMeshes.set(rp.id, entry);
      }
      entry.grp.visible = !rp.dead;
      entry.grp.position.set(rp.x, Number.isFinite(rp.y) ? rp.y : 0, rp.z);
      entry.grp.rotation.y = Number.isFinite(rp.yaw) ? rp.yaw : 0;
    }
    for (const [id, entry] of brRemoteMeshes.entries()) {
      if (!activeBrIds.has(id)) {
        scene.remove(entry.grp);
        brRemoteMeshes.delete(id);
      }
    }

    // Storm Phase (stops during 'waiting', shrinks during 'shrinking')
    storm.timer -= dt;
    if (storm.state === "waiting") {
      if (storm.timer <= 0 && storm.phaseIdx < stormPhases.length - 1) {
        storm.state = "shrinking";
        storm.phaseIdx += 1;
        storm.timer = 22;
        bannerText = `STORM SHRINKING TO PHASE ${storm.phaseIdx + 1}!`;
        bannerTimer = 2.4;
      }
    } else if (storm.state === "shrinking") {
      const targetR = stormPhases[storm.phaseIdx];
      if (storm.radius > targetR) {
        storm.radius = Math.max(targetR, storm.radius - storm.shrinkSpeed * dt);
      }
      if (storm.timer <= 0 || storm.radius <= targetR) {
        storm.state = "waiting";
        storm.timer = 25;
        bannerText = "STORM STOPPED — NEXT CIRCLE IN 25s";
        bannerTimer = 2.2;
      }
    }
    stormMesh.scale.set(storm.radius, 1, storm.radius);

    // 3D Battle Bus flight
    if (bus.active) {
      bus.x += Math.cos(bus.angle) * bus.speed * dt;
      bus.z += Math.sin(bus.angle) * bus.speed * dt;
      busGroup.position.set(bus.x, bus.y, bus.z);
      if (bus.x >= bus.endX || bus.z >= bus.endZ) {
        bus.active = false;
        if (player.inBus) {
          player.inBus = false;
          player.gliding = true;
          player.x = bus.x;
          player.y = bus.y - 2;
          player.z = bus.z;
          playerChar.glider.visible = true;
        }
      }
    }

    const busProgress = Math.max(0, Math.min(1, (bus.x + 680) / 1360));

    // Player Update
    if (player.inBus) {
      player.x = bus.x;
      player.y = bus.y;
      player.z = bus.z;
      playerChar.group.visible = false;
      camera.position.set(bus.x - 18, bus.y + 12, bus.z - 18);
      camera.lookAt(bus.x, bus.y, bus.z);
      bannerText = "BATTLE BUS — CLICK TO LOCK AIM & PRESS SPACE TO DROP!";
      bannerTimer = 0.2;
    } else if (!player.dead) {
      if (player.fireCooldown > 0) player.fireCooldown -= dt;
      if (selectedSprite && selectedSpriteRarity) {
        const sMult = selectedSpriteRarity.mult;
        if (selectedSprite.id === "water") {
          player.hp = Math.min(player.maxHp, player.hp + 2 * sMult * dt);
          player.shield = Math.min(player.maxShield, player.shield + 2 * sMult * dt);
        } else if (selectedSprite.id === "earth") {
          spriteWoodTimer += dt;
          if (spriteWoodTimer >= 2) {
            spriteWoodTimer = 0;
            player.wood += Math.round(4 * sMult);
          }
        } else if (selectedSprite.id === "slurp" && player.shield < player.maxShield * 0.5) {
          player.shield = Math.min(player.maxShield, player.shield + 4 * sMult * dt);
        }
      }
      for (let wi = worldSprites.length - 1; wi >= 0; wi--) {
        const ws = worldSprites[wi];
        ws.phase += dt * 3;
        ws.turnTimer -= dt;
        if (ws.turnTimer <= 0) {
          ws.turnTimer = 1.5 + Math.random() * 3;
          ws.dir += (Math.random() - 0.5) * 2.2;
        }
        ws.x += Math.cos(ws.dir) * 4.2 * dt;
        ws.z += Math.sin(ws.dir) * 4.2 * dt;
        if (Math.abs(ws.x) > ISLAND_HALF - 40 || Math.abs(ws.z) > ISLAND_HALF - 40) {
          ws.dir += Math.PI;
          ws.x = Math.max(-ISLAND_HALF + 45, Math.min(ISLAND_HALF - 45, ws.x));
          ws.z = Math.max(-ISLAND_HALF + 45, Math.min(ISLAND_HALF - 45, ws.z));
        }
        ws.y = getHeight(ws.x, ws.z) + 1.1;
        ws.mesh.position.set(ws.x, ws.y + Math.abs(Math.sin(ws.phase * 1.4)) * 0.4, ws.z);
        ws.mesh.rotation.y = Math.atan2(Math.cos(ws.dir), Math.sin(ws.dir));
        ws.mesh.rotation.z = Math.sin(ws.phase * 2.5) * 0.25;
        if (!player.inBus && Math.hypot(player.x - ws.x, player.z - ws.z) <= 3.5) {
          collectSprite(ws.sprite, ws.rarity);
          addBrXp(40);
          scene.remove(ws.mesh);
          worldSprites.splice(wi, 1);
          sfx.chestOpen();
          bannerText = `CAUGHT ${ws.rarity.name.toUpperCase()} ${ws.sprite.name.toUpperCase()}! (+40 XP • KEPT!)`;
          bannerTimer = 2.8;
          addFeed(`YOU caught ${ws.rarity.name} ${ws.sprite.name} (+40 XP)`);
        }
      }

      let fwd = (keys["w"] || keys["arrowup"] ? 1 : 0) - (keys["s"] || keys["arrowdown"] ? 1 : 0);
      let strafe = (keys["d"] || keys["arrowright"] ? 1 : 0) - (keys["a"] || keys["arrowleft"] ? 1 : 0);
      const l = Math.hypot(fwd, strafe);

      if (player.zipline) {
        playerChar.group.visible = true;
        const { zl, dir } = player.zipline;
        player.zipline.t += dir * (58 / zl.len) * dt;
        const t = Math.max(0, Math.min(1, player.zipline.t));
        player.x = zl.x1 + (zl.x2 - zl.x1) * t;
        player.y = zl.y1 + (zl.y2 - zl.y1) * t - 1.6;
        player.z = zl.z1 + (zl.z2 - zl.z1) * t;
        player.vy = 0;
        if (player.zipline.t <= 0 || player.zipline.t >= 1) {
          player.zipline = null;
          player.vy = 8;
        }
      } else if (player.vehicle) {
        playerChar.group.visible = false;
        const v = player.vehicle;
        const driveSpd = fwd * 34;
        if (Math.abs(fwd) > 0.1) {
          v.yaw -= strafe * 2.1 * dt * Math.sign(fwd);
        }
        v.x -= Math.sin(v.yaw) * driveSpd * dt;
        v.z -= Math.cos(v.yaw) * driveSpd * dt;
        v.x = Math.max(-ISLAND_HALF + 20, Math.min(ISLAND_HALF - 20, v.x));
        v.z = Math.max(-ISLAND_HALF + 20, Math.min(ISLAND_HALF - 20, v.z));
        v.y = getHeight(v.x, v.z);
        v.mesh.position.set(v.x, v.y, v.z);
        v.mesh.rotation.y = v.yaw;
        player.x = v.x;
        player.y = v.y;
        player.z = v.z;

        // Run over bots with vehicle!
        if (Math.abs(driveSpd) > 12) {
          for (let j = bots.length - 1; j >= 0; j--) {
            const bot = bots[j];
            if (bot.state === "landed" && Math.hypot(bot.x - v.x, bot.z - v.z) <= 3.2) {
              scene.remove(bot.mesh);
              player.kills += 1;
              sfx.kill();
              addFeed(`YOU ran over ${bot.name}`);
              bots.splice(j, 1);
            }
          }
        }
      } else {
        playerChar.group.visible = true;
        if (l > 0) {
          fwd /= l;
          strafe /= l;
          const sprintSpd = selectedSprite?.id === "air" && selectedSpriteRarity ? 22 * (1 + 0.3 * selectedSpriteRarity.mult) : 22;
          const shadowBoost = selectedSprite?.id === "shadow" && selectedSpriteRarity ? 1 + 0.2 * selectedSpriteRarity.mult : 1;
          const spd = (player.gliding ? 28 : player.aiming ? 9.5 : keys["shift"] ? sprintSpd : 14) * shadowBoost;
          const sinY = Math.sin(player.yaw);
          const cosY = Math.cos(player.yaw);
          player.x += (-sinY * fwd + cosY * strafe) * spd * dt;
          player.z += (-cosY * fwd - sinY * strafe) * spd * dt;
          // Solid collision against built wood walls (so players cannot walk through builds)
          for (const ww of woodWalls) {
            if (player.y >= ww.y + 3.6 || player.y + 2.5 <= ww.y) continue;
            const hw = ww.hw || 2.5;
            const hd = ww.hd || 2.5;
            const dx = player.x - ww.x;
            const dz = player.z - ww.z;
            const px = hw + 0.85 - Math.abs(dx);
            const pz = hd + 0.85 - Math.abs(dz);
            if (px > 0 && pz > 0) {
              if (px < pz) player.x += dx >= 0 ? px : -px;
              else player.z += dz >= 0 ? pz : -pz;
            }
          }
        }
      }

      // Update Holographic Grid-Snapped Build Blueprint Preview
      previewWall.visible = false;
      previewRamp.visible = false;
      previewFloor.visible = false;
      if (showBuildPreview && !player.gliding && !player.vehicle && !player.zipline) {
        const s = getSnappedBuild(buildPreviewKind);
        const mat = occupiedBuilds.has(s.key) ? previewMatBlocked : previewMatOk;
        if (buildPreviewKind === "wall") {
          previewWall.visible = true;
          previewWall.material = mat;
          previewWall.position.set(s.gx, s.gy + 2.0, s.gz);
          previewWall.rotation.y = s.useZ ? 0 : Math.PI / 2;
        } else if (buildPreviewKind === "ramp") {
          previewRamp.visible = true;
          previewRamp.material = mat;
          previewRamp.position.set(s.gx, s.gy + 2.0, s.gz);
          previewRamp.rotation.set(s.useZ ? -s.sign * 0.68 : 0, 0, s.useZ ? 0 : s.sign * 0.68);
        } else {
          previewFloor.visible = true;
          previewFloor.material = mat;
          previewFloor.position.set(s.gx, s.gy, s.gz);
        }
      }

      player.x = Math.max(-ISLAND_HALF + 20, Math.min(ISLAND_HALF - 20, player.x));
      player.z = Math.max(-ISLAND_HALF + 20, Math.min(ISLAND_HALF - 20, player.z));

      const gy = getSurfaceHeight(player.x, player.z, player.y);
      if (player.zipline) {
        // Position controlled by zipline cable
      } else if (player.vehicle) {
        player.y = gy;
      } else if (player.gliding) {
        player.y -= 16 * dt;
      } else {
        player.vy -= 28 * dt;
        player.y += player.vy * dt;
      }
      if (!player.zipline && player.y <= gy) {
        player.y = gy;
        player.vy = 0;
        player.gliding = false;
        playerChar.glider.visible = false;
      }

      // Launch Pads
      if (!player.vehicle && !player.zipline && !player.gliding) {
        for (const lp of launchPads) {
          if (Math.hypot(player.x - lp.x, player.z - lp.z) <= 2.6 && Math.abs(player.y - lp.y) <= 1.8) {
            player.vy = 48;
            player.gliding = true;
            playerChar.glider.visible = true;
            sfx.pickup();
            bannerText = "LAUNCH PAD! GLIDER REDEPLOYED!";
            bannerTimer = 2.0;
            break;
          }
        }
      }

      // Campfires
      for (const cf of campfires) {
        cf.flame.scale.y = 0.85 + Math.sin(now * 0.012 + cf.x) * 0.25;
        if (Math.hypot(player.x - cf.x, player.z - cf.z) <= 5.0) {
          player.hp = Math.min(player.maxHp, player.hp + 10 * dt);
          player.shield = Math.min(player.maxShield, player.shield + 5 * dt);
        }
      }

      // Supply Drops
      supplyDropTimer -= dt;
      if (supplyDropTimer <= 0) {
        supplyDropTimer = 35;
        spawnSupplyDrop();
      }
      for (let si = supplyDrops.length - 1; si >= 0; si--) {
        const sd = supplyDrops[si];
        const groundY = getHeight(sd.x, sd.z) + 1.2;
        if (!sd.landed) {
          sd.y -= 14 * dt;
          if (sd.y <= groundY) {
            sd.y = groundY;
            sd.landed = true;
            sd.chute.visible = false;
          }
          sd.mesh.position.y = sd.y;
        } else if (Math.hypot(player.x - sd.x, player.z - sd.z) <= 3.6 && Math.abs(player.y - sd.y) <= 3.2) {
          scene.remove(sd.mesh);
          supplyDrops.splice(si, 1);
          sfx.chestOpen();
          player.wood += 100;
          addBrXp(80);
          const topLoot = LOOT_TABLE[6 + Math.floor(Math.random() * 4)];
          givePlayerItem({ kind: "weapon", loot: topLoot });
          givePlayerItem({ kind: "medkit", val: 75 });
          givePlayerItem({ kind: "shield", val: 50 });
          if (Math.random() < 0.7) {
            const sp = BR_SPRITES[Math.floor(Math.random() * BR_SPRITES.length)];
            const rar = SPRITE_RARITIES[1 + Math.floor(Math.random() * 3)];
            collectSprite(sp, rar);
            bannerText = `SUPPLY DROP: ${topLoot.rarity.toUpperCase()} + ${rar.name.toUpperCase()} ${sp.name.toUpperCase()}!`;
          } else {
            bannerText = `SUPPLY DROP CLAIMED! (+80 XP)`;
          }
          bannerTimer = 3.0;
          addFeed("YOU opened a Supply Drop (+80 XP)!");
        }
      }

      playerChar.group.position.set(player.x, player.y, player.z);
      playerChar.group.rotation.y = player.yaw + Math.PI;

      // Smooth ADS Zoom FOV when aiming (F)
      const targetFov = player.aiming ? 42 : 68;
      if (Math.abs(camera.fov - targetFov) > 0.2) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
        camera.updateProjectionMatrix();
      }

      // 3rd-Person Camera above & slightly behind player so crosshair is clear above your head
      const camDist = player.vehicle ? 12 : player.aiming ? 5.8 : 8.5;
      const camH = (player.vehicle ? 6.2 : 5.2) - player.pitch * 5.0;
      camera.position.set(
        player.x + Math.sin(player.yaw) * camDist,
        player.y + Math.max(2.2, camH),
        player.z + Math.cos(player.yaw) * camDist
      );
      camera.lookAt(player.x, player.y + 3.3, player.z);

      // Shoot or Use Shield
      const curItem = player.slots[player.activeSlot];
      if (shooting && !player.gliding && !player.vehicle && player.fireCooldown <= 0 && curItem) {
        if (curItem.kind === "weapon") {
          const w = WEAPONS[curItem.loot.id];
          player.fireCooldown = w.fireRate;
          sfx.shoot();
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          const aimPoint = camera.position.clone().addScaledVector(camDir, 70);
          const origin = new THREE.Vector3(player.x, player.y + 1.8, player.z);
          const dir = aimPoint.sub(origin).normalize();
          const spreadMult = player.aiming ? 0.35 : 1.0;
          for (let p = 0; p < w.pellets; p++) {
            const bm = new THREE.Mesh(
              new THREE.SphereGeometry(0.22, 6, 6),
              new THREE.MeshBasicMaterial({ color: curItem.loot.hex })
            );
            bm.position.set(player.x, player.y + 1.6, player.z);
            scene.add(bm);
            const spreadA = (Math.random() - 0.5) * w.spread * spreadMult;
            const d2 = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spreadA);
            const inStormNow = Math.hypot(player.x - storm.x, player.z - storm.z) > storm.radius;
            let dmgMult = 1.0;
            if (selectedSprite?.id === "fire" && selectedSpriteRarity) dmgMult = 1 + 0.2 * selectedSpriteRarity.mult;
            else if (selectedSprite?.id === "storm" && selectedSpriteRarity && inStormNow) dmgMult = 1 + 0.15 * selectedSpriteRarity.mult;
            bullets.push({
              pos: bm.position,
              vel: d2.multiplyScalar(85),
              owner: "player",
              damage: Math.round(w.damage * curItem.loot.mult * dmgMult),
              life: 1.4,
              mesh: bm,
            });
          }
        } else if (curItem.kind === "shield" && player.shield < player.maxShield) {
          player.shield = Math.min(player.maxShield, player.shield + curItem.val);
          player.slots[player.activeSlot] = null;
          player.fireCooldown = 0.4;
          sfx.shieldDrink();
        } else if (curItem.kind === "medkit" && player.hp < player.maxHp) {
          player.hp = Math.min(player.maxHp, player.hp + curItem.val);
          player.slots[player.activeSlot] = null;
          player.fireCooldown = 0.5;
          sfx.pickup();
        }
      }
    }

    // Open Chests (Weapons, Shields, Medkits)
    for (const ch of chests) {
      if (ch.opened || player.inBus || player.dead) continue;
      if (Math.hypot(player.x - ch.x, player.z - ch.z) <= 3.5 && Math.abs(player.y - ch.y) <= 2.4) {
        ch.opened = true;
        scene.remove(ch.mesh);
        sfx.chestOpen();
        if (ch.isSecretVault) {
          player.wood += 500;
          player.hp = player.maxHp;
          player.shield = player.maxShield;
          addBrXp(250);
          givePlayerItem({ kind: "weapon", loot: { id: "scar", rarity: "Mythic", color: "#ff6d00", hex: 0xff6d00, mult: 1.9 } });
          bannerText = "🥚 EASTER EGG FOUND: SECRET SKY VAULT! (+500 WOOD & MYTHIC SCAR!)";
          bannerTimer = 4.0;
          addFeed("🥚 Secret Sky Vault discovered!");
          continue;
        }
        player.wood += 30;
        addBrXp(25);
        const dropLoot = LOOT_TABLE[Math.floor(Math.random() * LOOT_TABLE.length)];
        givePlayerItem({ kind: "weapon", loot: dropLoot });
        givePlayerItem(Math.random() < 0.5 ? { kind: "medkit", val: 75 } : { kind: "shield", val: 50 });
        if (Math.random() < 0.35) {
          const sp = BR_SPRITES[Math.floor(Math.random() * BR_SPRITES.length)];
          const roll = Math.random();
          const rar =
            roll < 0.45 ? SPRITE_RARITIES[0] :
            roll < 0.75 ? SPRITE_RARITIES[1] :
            roll < 0.92 ? SPRITE_RARITIES[2] : SPRITE_RARITIES[3];
          collectSprite(sp, rar);
          bannerText = `CHEST SPRITE: ${rar.name.toUpperCase()} ${sp.name.toUpperCase()}! (KEPT!)`;
          bannerTimer = 2.8;
          addFeed(`Chest Sprite: ${rar.name} ${sp.name} (Kept!)`);
        }
      }
    }

    // Update 99 Bots (drop from Battle Bus -> glide -> fight!)
    for (let i = bots.length - 1; i >= 0; i--) {
      const bot = bots[i];
      if (bot.state === "in_bus") {
        if (busProgress >= bot.dropProgress || !bus.active) {
          bot.state = "gliding";
          bot.x = bus.x + (Math.random() - 0.5) * 10;
          bot.y = bus.y - 2;
          bot.z = bus.z + (Math.random() - 0.5) * 10;
          bot.mesh.visible = true;
          bot.glider.visible = true;
        }
        continue;
      }

      if (bot.state === "gliding") {
        bot.x += bot.glideOffsetX * 0.45 * dt;
        bot.z += bot.glideOffsetZ * 0.45 * dt;
        bot.y -= 18 * dt;
        const gy = getHeight(bot.x, bot.z);
        if (bot.y <= gy) {
          bot.y = gy;
          bot.state = "landed";
          bot.glider.visible = false;
        }
        bot.mesh.position.set(bot.x, bot.y, bot.z);
        continue;
      }

      // Landed Bot AI (Healing with Medkits, Building cover, Strafing, Teammates!)
      if (bot.fireCooldown > 0) bot.fireCooldown -= dt;
      if (bot.buildCooldown > 0) bot.buildCooldown -= dt;
      if (bot.healCooldown > 0) bot.healCooldown -= dt;
      if (bot.hp < 55 && bot.medkits > 0 && bot.healCooldown <= 0) {
        bot.medkits--;
        bot.healCooldown = 6.0;
        bot.hp = Math.min(bot.maxHp, bot.hp + 75);
      }
      bot.strafeTimer -= dt;
      if (bot.strafeTimer <= 0) {
        bot.strafeDir *= -1;
        bot.strafeTimer = 0.8 + Math.random() * 1.4;
      }

      const distStorm = Math.hypot(bot.x - storm.x, bot.z - storm.z);
      let target = null;
      let bestDist = 110;

      if (!bot.isAlly && !player.dead && !player.inBus && !player.gliding) {
        const dp = Math.hypot(player.x - bot.x, player.z - bot.z);
        if (dp < bestDist) {
          bestDist = dp;
          target = player;
        }
      }
      for (let j = 0; j < bots.length; j++) {
        if (i === j || bots[j].state !== "landed") continue;
        if (bots[j].teamId === bot.teamId) continue; // never shoot teammates!
        const db = Math.hypot(bots[j].x - bot.x, bots[j].z - bot.z);
        if (db < bestDist) {
          bestDist = db;
          target = bots[j];
        }
      }

      if (distStorm > storm.radius - 15) {
        bot.angle = Math.atan2(storm.x - bot.x, storm.z - bot.z);
        bot.x += Math.sin(bot.angle) * 14 * dt;
        bot.z += Math.cos(bot.angle) * 14 * dt;
      } else if (target) {
        bot.angle = Math.atan2(target.x - bot.x, target.z - bot.z);
        // Strafe & advance like a real player
        const fwdSpd = bestDist > 20 ? 10.5 : bestDist < 10 ? -6 : 0;
        const strafeSpd = 7.5 * bot.strafeDir;
        bot.x += (Math.sin(bot.angle) * fwdSpd + Math.cos(bot.angle) * strafeSpd) * dt;
        bot.z += (Math.cos(bot.angle) * fwdSpd - Math.sin(bot.angle) * strafeSpd) * dt;

        // Jump occasionally in gunfights
        const gy = getHeight(bot.x, bot.z);
        if (bot.y <= gy + 0.1 && Math.random() < 0.015) {
          bot.vy = 11;
        }

        // Build a Wood Wall for cover when in a fight!
        if (bot.wood >= 10 && bot.buildCooldown <= 0 && bestDist < 48 && Math.random() < 0.025) {
          bot.wood -= 10;
          bot.buildCooldown = 3.5;
          const wx = bot.x + Math.sin(bot.angle) * 4.2;
          const wz = bot.z + Math.cos(bot.angle) * 4.2;
          const wy = getHeight(wx, wz);
          const wMesh = new THREE.Mesh(
            new THREE.BoxGeometry(5.5, 4.0, 0.9),
            new THREE.MeshLambertMaterial({ color: 0x8a5a32 })
          );
          wMesh.position.set(wx, wy + 2.0, wz);
          wMesh.rotation.y = bot.angle + Math.PI;
          scene.add(wMesh);
          woodWalls.push({ x: wx, z: wz, radius: 2.8, hp: 180, mesh: wMesh });
        }

        if (bot.fireCooldown <= 0 && bestDist < 68) {
          const bw = WEAPONS[bot.loot.id];
          bot.fireCooldown = bw.fireRate * 1.75;
          const bm = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 6, 6),
            new THREE.MeshBasicMaterial({ color: 0xff7b72 })
          );
          bm.position.set(bot.x, bot.y + 1.6, bot.z);
          scene.add(bm);
          const dir = new THREE.Vector3(target.x - bot.x, 0, target.z - bot.z).normalize();
          bullets.push({
            pos: bm.position,
            vel: dir.multiplyScalar(48),
            owner: bot.id,
            damage: Math.round(bw.damage * 0.72),
            life: 1.6,
            mesh: bm,
          });
        }
      } else {
        // Seek nearest unopened Chest to loot!
        let nearChest = null;
        let nearDist = 75;
        for (const ch of chests) {
          if (ch.opened) continue;
          const dc = Math.hypot(ch.x - bot.x, ch.z - bot.z);
          if (dc < nearDist) {
            nearDist = dc;
            nearChest = ch;
          }
        }
        if (nearChest) {
          bot.angle = Math.atan2(nearChest.x - bot.x, nearChest.z - bot.z);
          bot.x += Math.sin(bot.angle) * 11 * dt;
          bot.z += Math.cos(bot.angle) * 11 * dt;
          if (nearDist <= 3.2) {
            nearChest.opened = true;
            scene.remove(nearChest.mesh);
            bot.wood += 30;
            bot.shield = Math.min(100, bot.shield + 50);
            bot.loot = LOOT_TABLE[Math.floor(Math.random() * LOOT_TABLE.length)];
          }
        } else {
          bot.wanderTimer -= dt;
          if (bot.wanderTimer <= 0) {
            bot.wanderTimer = 1.5 + Math.random() * 2;
            bot.angle += (Math.random() - 0.5) * 2;
          }
          bot.x += Math.sin(bot.angle) * 8 * dt;
          bot.z += Math.cos(bot.angle) * 8 * dt;
        }
      }

      bot.x = Math.max(-ISLAND_HALF + 10, Math.min(ISLAND_HALF - 10, bot.x));
      bot.z = Math.max(-ISLAND_HALF + 10, Math.min(ISLAND_HALF - 10, bot.z));
      const bGroundY = getHeight(bot.x, bot.z);
      bot.vy -= 28 * dt;
      bot.y += bot.vy * dt;
      if (bot.y <= bGroundY) {
        bot.y = bGroundY;
        bot.vy = 0;
      }
      bot.mesh.position.set(bot.x, bot.y, bot.z);
      bot.mesh.rotation.y = bot.angle;
      bot.hpBar.lookAt(camera.position);
      bot.hpBar.scale.x = Math.max(0.01, bot.hp / bot.maxHp);
    }

    // Update 3 Named Bosses
    for (const bs of bosses) {
      bs.hpBar.lookAt(camera.position);
      bs.hpBar.scale.x = Math.max(0.01, bs.hp / bs.maxHp);
      if (player.dead || player.inBus || player.gliding) continue;
      const dx = player.x - bs.x;
      const dz = player.z - bs.z;
      const dist = Math.hypot(dx, dz) || 1;
      if (dist < 75) {
        if (!bs.roarPlayed) {
          bs.roarPlayed = true;
          sfx.bossRoar();
          bannerText = `BOSS ENCOUNTER: ${bs.name}!`;
          bannerTimer = 2.6;
        }
        bs.angle = Math.atan2(dx, dz);
        bs.mesh.rotation.y = bs.angle;
        if (dist > 18) {
          bs.x += (dx / dist) * 10 * dt;
          bs.z += (dz / dist) * 10 * dt;
          bs.y = getHeight(bs.x, bs.z);
          bs.mesh.position.set(bs.x, bs.y, bs.z);
        }
        bs.fireCooldown -= dt;
        if (bs.fireCooldown <= 0) {
          bs.fireCooldown = 0.85;
          for (const off of [-0.12, 0, 0.12]) {
            const bm = new THREE.Mesh(
              new THREE.SphereGeometry(0.28, 6, 6),
              new THREE.MeshBasicMaterial({ color: 0xf2cc60 })
            );
            bm.position.set(bs.x, bs.y + 2.2, bs.z);
            scene.add(bm);
            const dir = new THREE.Vector3(dx, 0, dz).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), off);
            bullets.push({
              pos: bm.position,
              vel: dir.multiplyScalar(52),
              owner: `boss_${bs.name}`,
              damage: 16,
              life: 1.8,
              mesh: bm,
            });
          }
        }
      }
    }

    // Bullets (6-sample zero-alloc swept collision so neither players, bosses, nor bots can shoot through walls)
    for (let i = bullets.length - 1; i >= 0; i--) {
      const b = bullets[i];
      const px0 = b.pos.x;
      const py0 = b.pos.y;
      const pz0 = b.pos.z;
      b.pos.addScaledVector(b.vel, dt);
      const dx = b.pos.x - px0;
      const dy = b.pos.y - py0;
      const dz = b.pos.z - pz0;
      b.life -= dt;
      let remove = b.life <= 0;

      if (!remove) {
        for (let s = 0; s <= 5 && !remove; s++) {
          const t = s * 0.2;
          const sx = px0 + dx * t;
          const sy = py0 + dy * t;
          const sz = pz0 + dz * t;

          for (let wi = woodWalls.length - 1; wi >= 0; wi--) {
            const ww = woodWalls[wi];
            if (Math.hypot(sx - ww.x, sz - ww.z) <= ww.radius + 0.35 && sy >= ww.y && sy <= ww.y + 4.8) {
              remove = true;
              ww.hp -= b.damage;
              if (ww.hp <= 0) {
                scene.remove(ww.mesh);
                woodWalls.splice(wi, 1);
              }
              break;
            }
          }
          if (remove) break;

          for (let hi = 0; hi < houseWalls.length; hi++) {
            const hw = houseWalls[hi];
            if (
              Math.abs(sx - hw.x) <= hw.hw + 0.55 &&
              Math.abs(sz - hw.z) <= hw.hd + 0.55 &&
              sy >= hw.y &&
              sy <= hw.y + hw.hh
            ) {
              remove = true;
              break;
            }
          }
        }
      }
      if (!remove && b.owner !== "player" && !player.dead && !player.inBus) {
        if (Math.hypot(b.pos.x - player.x, b.pos.z - player.z) <= 1.2) {
          remove = true;
          damageTarget(player, b.damage);
          sfx.playerHurt();
          if (player.hp <= 0) {
            player.dead = true;
            handlePlayerDeathSpriteDrop();
            bannerText = `ELIMINATED! PLACEMENT: #${bots.length + 1} / 100`;
            bannerTimer = 8;
          }
        }
      }
      if (!remove && b.owner === "player") {
        for (let bi = bosses.length - 1; bi >= 0; bi--) {
          const bs = bosses[bi];
          if (Math.hypot(b.pos.x - bs.x, b.pos.z - bs.z) <= 2.2) {
            remove = true;
            bs.hp -= b.damage;
            if (selectedSprite?.id === "bat" && selectedSpriteRarity) {
              player.hp = Math.min(player.maxHp, player.hp + 6 * selectedSpriteRarity.mult);
            }
            sfx.hit();
            if (bs.hp <= 0) {
              scene.remove(bs.mesh);
              givePlayerItem({ kind: "weapon", loot: bs.loot });
              player.wood += 100;
              addBrXp(250);
              sfx.victory();
              addFeed(`YOU defeated BOSS ${bs.name}!`);
              bannerText = `BOSS ${bs.name} DEFEATED! CLAIMED MYTHIC ${WEAPONS[bs.loot.id].name.toUpperCase()}!`;
              bannerTimer = 3.5;
              bosses.splice(bi, 1);
            }
            break;
          }
        }
      }
      if (!remove) {
        for (let j = bots.length - 1; j >= 0; j--) {
          const bot = bots[j];
          if (bot.state !== "landed" || b.owner === bot.id) continue;
          if (Math.hypot(b.pos.x - bot.x, b.pos.z - bot.z) <= 1.5 && Math.abs(b.pos.y - (bot.y + 1.5)) <= 2.2) {
            remove = true;
            damageTarget(bot, b.damage);
            if (b.owner === "player" && selectedSprite?.id === "bat" && selectedSpriteRarity) {
              player.hp = Math.min(player.maxHp, player.hp + 6 * selectedSpriteRarity.mult);
            }
            if (bot.hp <= 0) {
              scene.remove(bot.mesh);
              if (b.owner === "player") {
                player.kills += 1;
                player.wood += 20;
                addBrXp(50);
                sfx.kill();
                addFeed(`YOU eliminated ${bot.name}`);
              } else {
                addFeed(`Bot_${b.owner} eliminated ${bot.name}`);
              }
              bots.splice(j, 1);
            }
            break;
          }
        }
      }
      if (remove) {
        scene.remove(b.mesh);
        bullets.splice(i, 1);
      }
    }

    // Storm Tick
    stormTick += dt;
    if (stormTick >= 1.0) {
      stormTick = 0;
      if (!player.dead && !player.inBus && Math.hypot(player.x - storm.x, player.z - storm.z) > storm.radius) {
        const stormRed = selectedSprite?.id === "storm" && selectedSpriteRarity ? Math.min(1, 0.3 * selectedSpriteRarity.mult) : 0;
        player.hp -= 5 * (1 - stormRed);
        if (player.hp <= 0) {
          player.dead = true;
          handlePlayerDeathSpriteDrop();
          bannerText = `LOST IN STORM! #${bots.length + 1} / 100`;
          bannerTimer = 8;
        }
      }
      for (let i = bots.length - 1; i >= 0; i--) {
        if (bots[i].state === "landed" && Math.hypot(bots[i].x - storm.x, bots[i].z - storm.z) > storm.radius) {
          bots[i].hp -= 8;
          if (bots[i].hp <= 0) {
            scene.remove(bots[i].mesh);
            addFeed(`${bots[i].name} lost in the Storm`);
            bots.splice(i, 1);
          }
        }
      }
    }

    if (!player.dead && !bots.some((b) => !b.isAlly)) {
      if (bannerText !== "#1 VICTORY ROYALE!") {
        incrementStat("brWins", 1);
        addBrXp(500);
        sfx.victory();
      }
      bannerText = "#1 VICTORY ROYALE!";
      bannerTimer = 10;
    }

    // HUD & 5-Slot Hotbar
    hpFill.style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
    shFill.style.width = `${Math.max(0, (player.shield / player.maxShield) * 100)}%`;
    hpText.textContent = `${Math.max(0, Math.ceil(player.hp))} HP | ${Math.ceil(player.shield)} SH`;
    aliveEl.textContent = `ALIVE: ${bots.length + (player.dead ? 0 : 1)}`;
    killsEl.textContent = String(player.kills);
    matsEl.textContent = `🪵 ${player.wood}`;

    const activeItem = player.slots[player.activeSlot];
    if (activeItem && activeItem.kind === "weapon") {
      weaponEl.textContent = `${activeItem.loot.rarity.toUpperCase()} ${WEAPONS[activeItem.loot.id].name.toUpperCase()}`;
      weaponEl.style.color = activeItem.loot.color;
    } else if (activeItem && activeItem.kind === "shield") {
      weaponEl.textContent = `SHIELD POT (+${activeItem.val})`;
      weaponEl.style.color = "#58a6ff";
    } else if (activeItem && activeItem.kind === "medkit") {
      weaponEl.textContent = `MEDKIT (+${activeItem.val} HP)`;
      weaponEl.style.color = "#56d364";
    } else {
      weaponEl.textContent = "EMPTY SLOT";
      weaponEl.style.color = "#8b949e";
    }

    if (spritePillEl) {
      if (selectedSprite && selectedSpriteRarity) {
        spritePillEl.textContent = `${selectedSprite.icon} ${selectedSpriteRarity.name.toUpperCase()} ${selectedSprite.name.toUpperCase()}`;
        spritePillEl.style.color = selectedSpriteRarity.color;
      } else {
        spritePillEl.textContent = "NO SPRITE";
        spritePillEl.style.color = "#8b949e";
      }
    }

    hotbarEl.innerHTML = "";
    for (let s = 0; s < 5; s++) {
      const sl = player.slots[s];
      const el = document.createElement("div");
      el.className = `weapon-slot ${player.activeSlot === s ? "active" : ""}`;
      if (!sl) el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:#6e7681">Empty</span>`;
      else if (sl.kind === "weapon") el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:${sl.loot.color}">${WEAPONS[sl.loot.id].name}</span>`;
      else if (sl.kind === "medkit") el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:#56d364">Medkit +${sl.val}</span>`;
      else el.innerHTML = `<span class="slot-num">${s + 1}</span><span class="slot-name" style="color:#58a6ff">Shield +${sl.val}</span>`;
      hotbarEl.appendChild(el);
    }

    if (bannerTimer > 0) {
      bannerEl.textContent = bannerText;
      bannerEl.classList.remove("hidden");
    } else {
      bannerEl.classList.add("hidden");
    }

    // Minimap (shows Storm, POIs, Player, AND all living Bosses!)
    const ms = minimap.width / (ISLAND_HALF * 2);
    mctx.clearRect(0, 0, minimap.width, minimap.height);
    mctx.strokeStyle = "#a371f7";
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.arc((storm.x + ISLAND_HALF) * ms, (storm.z + ISLAND_HALF) * ms, storm.radius * ms, 0, Math.PI * 2);
    mctx.stroke();

    // POIs
    mctx.fillStyle = "rgba(255,255,255,0.45)";
    for (const poi of pois) {
      mctx.fillRect((poi.x + ISLAND_HALF) * ms - 1.5, (poi.z + ISLAND_HALF) * ms - 1.5, 3, 3);
    }

    // Living Bosses on Map
    for (const bs of bosses) {
      const bx = (bs.x + ISLAND_HALF) * ms;
      const bz = (bs.z + ISLAND_HALF) * ms;
      mctx.fillStyle = "#f2cc60";
      mctx.beginPath();
      mctx.arc(bx, bz, 5, 0, Math.PI * 2);
      mctx.fill();
      mctx.strokeStyle = "#f85149";
      mctx.lineWidth = 1.5;
      mctx.stroke();
      mctx.fillStyle = "#f2cc60";
      mctx.font = "bold 9px sans-serif";
      mctx.textAlign = "center";
      mctx.fillText(bs.name, bx, bz - 7);
    }

    // Player
    mctx.fillStyle = "#58a6ff";
    mctx.beginPath();
    mctx.arc((player.x + ISLAND_HALF) * ms, (player.z + ISLAND_HALF) * ms, 3.5, 0, Math.PI * 2);
    mctx.fill();

    if (mapOpen && fmctx) {
      const W = fullMapCanvas.width;
      const H = fullMapCanvas.height;
      const pad = 34;
      const mapSize = W - pad * 2;
      const toMapX = (wx) => pad + ((wx + ISLAND_HALF) / (ISLAND_HALF * 2)) * mapSize;
      const toMapZ = (wz) => pad + ((wz + ISLAND_HALF) / (ISLAND_HALF * 2)) * mapSize;

      fmctx.fillStyle = "#0c3b66";
      fmctx.fillRect(0, 0, W, H);
      fmctx.fillStyle = "#2b6e35";
      fmctx.fillRect(pad, pad, mapSize, mapSize);

      // Winding River
      fmctx.strokeStyle = "#2277bb";
      fmctx.lineWidth = 10;
      fmctx.beginPath();
      for (let rz = -ISLAND_HALF; rz <= ISLAND_HALF; rz += 120) {
        const rx = Math.sin(rz * 0.0018) * 650;
        if (rz === -ISLAND_HALF) fmctx.moveTo(toMapX(rx), toMapZ(rz));
        else fmctx.lineTo(toMapX(rx), toMapZ(rz));
      }
      fmctx.stroke();

      // Storm Circle
      fmctx.strokeStyle = "#a371f7";
      fmctx.lineWidth = 2.5;
      fmctx.beginPath();
      fmctx.arc(toMapX(storm.x), toMapZ(storm.z), (storm.radius / (ISLAND_HALF * 2)) * mapSize, 0, Math.PI * 2);
      fmctx.stroke();

      // Ziplines on Full Map
      fmctx.save();
      fmctx.strokeStyle = "#f2cc60";
      fmctx.lineWidth = 1.5;
      fmctx.setLineDash([4, 4]);
      for (const zl of ziplines) {
        fmctx.beginPath();
        fmctx.moveTo(toMapX(zl.x1), toMapZ(zl.z1));
        fmctx.lineTo(toMapX(zl.x2), toMapZ(zl.z2));
        fmctx.stroke();
      }
      fmctx.restore();

      // Supply Drops on Full Map
      for (const sd of supplyDrops) {
        fmctx.fillStyle = "#39c5cf";
        fmctx.fillRect(toMapX(sd.x) - 4, toMapZ(sd.z) - 4, 8, 8);
      }

      // 12 POIs
      fmctx.font = "bold 10px sans-serif";
      fmctx.textAlign = "center";
      for (const poi of pois) {
        const px = toMapX(poi.x);
        const pz = toMapZ(poi.z);
        fmctx.fillStyle = "rgba(255,255,255,0.75)";
        fmctx.fillRect(px - 3, pz - 3, 6, 6);
        fmctx.fillStyle = "#ffffff";
        fmctx.fillText(poi.name, px, pz - 7);
      }

      // Allies
      for (const b of bots) {
        if (!b.isAlly) continue;
        fmctx.fillStyle = "#3fb950";
        fmctx.beginPath();
        fmctx.arc(toMapX(b.x), toMapZ(b.z), 4.5, 0, Math.PI * 2);
        fmctx.fill();
      }

      // Bosses
      for (const bs of bosses) {
        const bx = toMapX(bs.x);
        const bz = toMapZ(bs.z);
        fmctx.fillStyle = "#f2cc60";
        fmctx.beginPath();
        fmctx.arc(bx, bz, 6, 0, Math.PI * 2);
        fmctx.fill();
        fmctx.strokeStyle = "#f85149";
        fmctx.lineWidth = 2;
        fmctx.stroke();
      }

      // Player
      fmctx.fillStyle = "#58a6ff";
      fmctx.beginPath();
      fmctx.arc(toMapX(player.x), toMapZ(player.z), 6, 0, Math.PI * 2);
      fmctx.fill();
      fmctx.strokeStyle = "#ffffff";
      fmctx.lineWidth = 2;
      fmctx.stroke();
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return () => cleanup(true);
}
