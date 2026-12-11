import {
  AREA1_ORDER,
  AREA2_ORDER,
  ARMOR,
  EXTRA_ORDER,
  HEADGEAR,
  HEALING_ITEMS,
  MELEE_WEAPONS,
  MYTHIC_ORDER,
  WEAPON_PARTS,
} from "./weapons.js";

const PART_IDS = Object.keys(WEAPON_PARTS);
const HEAD_IDS = Object.keys(HEADGEAR);
const ARMOR_IDS = Object.keys(ARMOR);
const HEAL_IDS = Object.keys(HEALING_ITEMS);
const MELEE_IDS = Object.keys(MELEE_WEAPONS).filter((id) => id !== "knife");

function randomSupplyLoot(areaNum = 1) {
  const r = Math.random();
  if (r < 0.34) {
    return { kind: "part", partId: PART_IDS[Math.floor(Math.random() * PART_IDS.length)] };
  }
  if (r < 0.56) {
    return { kind: "heal", healId: HEAL_IDS[Math.floor(Math.random() * HEAL_IDS.length)] };
  }
  if (r < 0.72) {
    const idx = Math.min(HEAD_IDS.length - 1, Math.floor((areaNum - 1) / 2.5));
    return { kind: "headgear", gearId: HEAD_IDS[Math.floor(Math.random() * (idx + 1))] };
  }
  if (r < 0.86) {
    const idx = Math.min(ARMOR_IDS.length - 1, Math.floor((areaNum - 1) / 2.5));
    return { kind: "armor", gearId: ARMOR_IDS[Math.floor(Math.random() * (idx + 1))] };
  }
  return { kind: "melee", meleeId: MELEE_IDS[Math.floor(Math.random() * MELEE_IDS.length)] };
}

function addExtraChests(crates, count, size, spawnX, spawnY, houses, areaNum) {
  for (let i = 0; i < count; i++) {
    const cx = 300 + Math.random() * (size - 600);
    const cy = 300 + Math.random() * (size - 600);
    if (Math.hypot(cx - spawnX, cy - spawnY) < 260) continue;
    const inside = houses.some(
      (h) => cx > h.x - 40 && cx < h.x + h.w + 40 && cy > h.y - 40 && cy < h.y + h.h + 40
    );
    if (inside) continue;
    crates.push({
      x: cx,
      y: cy,
      radius: 16,
      opened: false,
      loot: randomSupplyLoot(areaNum),
    });
  }
}

function makeHouseWalls(x, y, w, h, doorSide = "bottom", wallThick = 16) {
  const doorW = 46; // Narrower doorways, fewer open sides
  const walls = [];

  if (doorSide === "top") {
    const seg = (w - doorW) / 2;
    walls.push({ x, y, w: seg, h: wallThick });
    walls.push({ x: x + seg + doorW, y, w: seg, h: wallThick });
  } else {
    walls.push({ x, y, w, h: wallThick });
  }

  if (doorSide === "bottom") {
    const seg = (w - doorW) / 2;
    walls.push({ x, y: y + h - wallThick, w: seg, h: wallThick });
    walls.push({ x: x + seg + doorW, y: y + h - wallThick, w: seg, h: wallThick });
  } else {
    walls.push({ x, y: y + h - wallThick, w, h: wallThick });
  }

  if (doorSide === "left") {
    const seg = (h - doorW) / 2;
    walls.push({ x, y, w: wallThick, h: seg });
    walls.push({ x, y: y + seg + doorW, w: wallThick, h: seg });
  } else {
    walls.push({ x, y, w: wallThick, h });
  }

  if (doorSide === "right") {
    const seg = (h - doorW) / 2;
    walls.push({ x: x + w - wallThick, y, w: wallThick, h: seg });
    walls.push({ x: x + w - wallThick, y: y + seg + doorW, w: wallThick, h: seg });
  } else {
    walls.push({ x: x + w - wallThick, y, w: wallThick, h });
  }

  return walls;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function addSandbagCluster(sandbags, cx, cy, horizontal = true) {
  if (horizontal) {
    sandbags.push({ x: cx - 44, y: cy - 10, w: 88, h: 20 });
  } else {
    sandbags.push({ x: cx - 10, y: cy - 44, w: 20, h: 88 });
  }
}

function addHills(hills, count, size, spawnX, spawnY, houses) {
  for (let i = 0; i < count; i++) {
    const hx = 360 + Math.random() * (size - 720);
    const hy = 360 + Math.random() * (size - 720);
    const hr = 150 + Math.random() * 140;
    if (Math.hypot(hx - spawnX, hy - spawnY) < hr + 200) continue;
    const nearHouse = houses.some(
      (h) => hx > h.x - hr && hx < h.x + h.w + hr && hy > h.y - hr && hy < h.y + h.h + hr
    );
    if (nearHouse) continue;
    hills.push({ x: hx, y: hy, radius: hr });
  }
}

export function isOnHill(x, y, hills) {
  if (!hills) return false;
  for (let i = 0; i < hills.length; i++) {
    const h = hills[i];
    if ((x - h.x) ** 2 + (y - h.y) ** 2 <= h.radius * h.radius) return true;
  }
  return false;
}

export function generateBaseWorld() {
  const size = 980;
  const height = 680;
  const t = 20;
  const walls = [
    { x: 0, y: 0, w: size, h: t, isBase: true },
    { x: 0, y: height - t, w: size, h: t, isBase: true },
    { x: 0, y: 0, w: t, h: height, isBase: true },
    { x: size - t, y: 0, w: t, h: height, isBase: true },
  ];

  const deployPads = [];
  for (let i = 1; i <= 7; i++) {
    deployPads.push({
      x: 115 + (i - 1) * 125,
      y: 575,
      radius: 38,
      areaId: `area${i}`,
      label: `AREA ${i}`,
    });
  }

  return {
    id: "base",
    name: "HOME BASE (SAFE)",
    width: size,
    height,
    spawn: { x: 490, y: 310 },
    walls,
    sandbags: [],
    houses: [],
    crates: [],
    trees: [],
    rocks: [],
    hills: [],
    escapes: [],
    tunnel: null,
    stations: {
      healPad: { x: 210, y: 180, radius: 42, label: "+ HEAL PAD" },
      stashPad: { x: 490, y: 180, radius: 42, label: "📦 STASH (E)" },
      bedPad: { x: 770, y: 180, radius: 42, label: "🛏️ SLEEP (E)" },
      deployPads,
    },
    testDummies: [
      { x: 130, y: 310 },
      { x: 130, y: 400 },
      { x: 850, y: 350 },
    ],
  };
}

export function generateArea1World() {
  const size = 12000; // MUCH MUCH larger map
  const walls = [];
  const sandbags = [];
  const houses = [];
  const crates = [];
  const trees = [];
  const rocks = [];
  const hills = [];

  const houseSpecs = [
    { x: 1800, y: 1100, w: 260, h: 200, door: "bottom", name: "North Farm" },
    { x: 4400, y: 950, w: 300, h: 220, door: "bottom", name: "Supply Barn" },
    { x: 7400, y: 1050, w: 280, h: 210, door: "left", name: "Radio Post" },
    { x: 10000, y: 1150, w: 300, h: 240, door: "bottom", name: "NE Bunker" },

    { x: 3100, y: 2800, w: 250, h: 190, door: "right", name: "Cottage" },
    { x: 5800, y: 2600, w: 280, h: 210, door: "bottom", name: "Warehouse" },
    { x: 8600, y: 2700, w: 250, h: 200, door: "left", name: "Watchhouse" },

    { x: 1050, y: 4000, w: 260, h: 210, door: "right", name: "Lumber Cabin" },
    { x: 1100, y: 6000, w: 280, h: 220, door: "right", name: "West Garage" },
    { x: 1150, y: 8600, w: 250, h: 200, door: "top", name: "River Shack" },

    { x: 4000, y: 4600, w: 240, h: 190, door: "right", name: "Outpost W" },
    { x: 7700, y: 4600, w: 240, h: 190, door: "left", name: "Outpost E" },
    { x: 4000, y: 7400, w: 240, h: 190, door: "right", name: "Storehouse" },
    { x: 7700, y: 7400, w: 240, h: 190, door: "left", name: "Clinic" },

    { x: 10200, y: 4000, w: 270, h: 210, door: "left", name: "East Armory" },
    { x: 10100, y: 6200, w: 290, h: 220, door: "left", name: "Diner" },
    { x: 10200, y: 8600, w: 260, h: 210, door: "top", name: "Substation" },

    { x: 3100, y: 9800, w: 280, h: 210, door: "top", name: "Motel" },
    { x: 5850, y: 10200, w: 320, h: 230, door: "top", name: "South Depot" },
    { x: 8700, y: 9900, w: 260, h: 200, door: "top", name: "Tool Shed" },
  ];

  const guns = shuffle([...AREA1_ORDER, ...shuffle(EXTRA_ORDER).slice(0, 8)]);
  const backpacks = ["field", "tactical", "field"];

  houseSpecs.forEach((spec, idx) => {
    const isSealed = idx === 6 || idx === 11 || idx === 16;
    const door = isSealed ? "none" : spec.door;
    houses.push({ x: spec.x, y: spec.y, w: spec.w, h: spec.h, name: spec.name, isSealed });
    walls.push(...makeHouseWalls(spec.x, spec.y, spec.w, spec.h, door));

    addSandbagCluster(sandbags, spec.x + spec.w / 2, spec.y - 55, true);
    addSandbagCluster(sandbags, spec.x + spec.w / 2, spec.y + spec.h + 55, true);

    const loot =
      idx < guns.length
        ? { kind: "weapon", weaponId: guns[idx] }
        : { kind: "medkit" };

    const crateX = isSealed ? spec.x + spec.w / 2 : spec.x + spec.w * 0.5;
    const crateY = isSealed ? spec.y - 90 : spec.y + spec.h * 0.5;
    crates.push({ x: crateX, y: crateY, radius: 17, opened: false, loot });

    if (!isSealed && idx % 6 === 0 && backpacks.length > 0) {
      crates.push({
        x: spec.x + spec.w * 0.25,
        y: spec.y + spec.h * 0.72,
        radius: 16,
        opened: false,
        loot: { kind: "backpack", backpackId: backpacks.shift() },
      });
    } else if (!isSealed && idx % 4 === 1) {
      crates.push({
        x: spec.x + spec.w * 0.75,
        y: spec.y + spec.h * 0.72,
        radius: 15,
        opened: false,
        loot: { kind: "medkit" },
      });
    }
  });

  for (let d = 1200; d <= 10800; d += 1200) {
    if (Math.abs(d - 6000) < 400) continue;
    addSandbagCluster(sandbags, 5910, d, true);
    addSandbagCluster(sandbags, 6090, d, true);
    addSandbagCluster(sandbags, d, 5910, false);
    addSandbagCluster(sandbags, d, 6090, false);
  }

  for (let i = 0; i < 520; i++) {
    const tx = 180 + Math.random() * (size - 360);
    const ty = 180 + Math.random() * (size - 360);
    if (Math.hypot(tx - 6000, ty - 6000) < 260) continue;
    const insideHouse = houses.some(
      (h) => tx > h.x - 60 && tx < h.x + h.w + 60 && ty > h.y - 60 && ty < h.y + h.h + 60
    );
    if (insideHouse) continue;

    if (i % 4 === 0) {
      rocks.push({ x: tx, y: ty, radius: 16 + Math.random() * 14 });
    } else {
      trees.push({ x: tx, y: ty, radius: 18 + Math.random() * 16 });
    }
  }

  addHills(hills, 22, size, 6000, 6000, houses);
  addExtraChests(crates, 36, size, 6000, 6000, houses, 1);

  const stormZone = { x: 2200, y: 2200, radius: 1100, label: "⚡ STORM ZONE" };
  crates.push({
    x: stormZone.x,
    y: stormZone.y,
    radius: 19,
    opened: false,
    loot: { kind: "storm_suit" },
  });

  return {
    id: "area1",
    name: "AREA 1: OUTSKIRTS",
    width: size,
    height: size,
    spawn: { x: 6000, y: 6000 },
    walls,
    sandbags,
    houses,
    crates,
    trees,
    rocks,
    hills,
    stormZone,
    escapes: [
      { x: 360, y: 6000, radius: 86, label: "ESCAPE ZONE" },
      { x: 6000, y: 11640, radius: 86, label: "ESCAPE ZONE" },
      { x: 11640, y: 6000, radius: 86, label: "ESCAPE ZONE" },
    ],
    tunnel: { x: 10150, y: 1270, radius: 38, label: "SECRET TUNNEL (AREA 2)" },
    stations: null,
  };
}

export function generateArea2World() {
  const size = 10000;
  const walls = [];
  const sandbags = [];
  const houses = [];
  const crates = [];
  const trees = [];
  const rocks = [];
  const hills = [];

  const roomSpecs = [
    { x: 4800, y: 4800, w: 400, h: 360, door: "bottom", name: "Teleporter Lab" },
    { x: 1700, y: 1100, w: 280, h: 210, door: "bottom", name: "Reactor A" },
    { x: 4850, y: 950, w: 300, h: 220, door: "bottom", name: "Command" },
    { x: 7900, y: 1100, w: 280, h: 210, door: "bottom", name: "Reactor B" },
    { x: 1000, y: 3000, w: 270, h: 210, door: "right", name: "Barracks" },
    { x: 1000, y: 5000, w: 270, h: 210, door: "right", name: "Storage" },
    { x: 1150, y: 7600, w: 270, h: 210, door: "top", name: "Sub-Bay" },
    { x: 8500, y: 3000, w: 270, h: 210, door: "left", name: "Med Lab" },
    { x: 8500, y: 5000, w: 270, h: 210, door: "left", name: "Vault" },
    { x: 8400, y: 7600, w: 270, h: 210, door: "top", name: "Generator" },
    { x: 3100, y: 8000, w: 260, h: 200, door: "top", name: "Armory A" },
    { x: 6400, y: 8000, w: 260, h: 200, door: "top", name: "Armory B" },
    { x: 2700, y: 2700, w: 230, h: 180, door: "right", name: "Checkpoint N" },
    { x: 6900, y: 2700, w: 230, h: 180, door: "left", name: "Checkpoint E" },
    { x: 2700, y: 6600, w: 230, h: 180, door: "right", name: "Checkpoint W" },
    { x: 6900, y: 6600, w: 230, h: 180, door: "left", name: "Checkpoint S" },
  ];

  const guns = shuffle(AREA2_ORDER);
  let gunIdx = 0;

  roomSpecs.forEach((spec, idx) => {
    houses.push({ x: spec.x, y: spec.y, w: spec.w, h: spec.h, name: spec.name });
    walls.push(...makeHouseWalls(spec.x, spec.y, spec.w, spec.h, spec.door));

    addSandbagCluster(sandbags, spec.x + spec.w / 2, spec.y - 55, true);
    addSandbagCluster(sandbags, spec.x + spec.w / 2, spec.y + spec.h + 55, true);

    if (idx === 0) {
      crates.push({
        x: spec.x + spec.w * 0.5,
        y: spec.y + spec.h * 0.42,
        radius: 20,
        opened: false,
        loot: { kind: "teleporter" },
      });
      crates.push({
        x: spec.x + spec.w * 0.25,
        y: spec.y + spec.h * 0.7,
        radius: 17,
        opened: false,
        loot: { kind: "weapon", weaponId: guns[gunIdx++] },
      });
      return;
    }

    if (gunIdx < guns.length) {
      crates.push({
        x: spec.x + spec.w * 0.5,
        y: spec.y + spec.h * 0.5,
        radius: 17,
        opened: false,
        loot: { kind: "weapon", weaponId: guns[gunIdx++] },
      });
    }

    if (idx === 3 || idx === 8) {
      crates.push({
        x: spec.x + spec.w * 0.25,
        y: spec.y + spec.h * 0.72,
        radius: 16,
        opened: false,
        loot: { kind: "backpack", backpackId: idx === 8 ? "heavy" : "tactical" },
      });
    } else if (idx % 2 === 1) {
      crates.push({
        x: spec.x + spec.w * 0.74,
        y: spec.y + spec.h * 0.72,
        radius: 15,
        opened: false,
        loot: { kind: "medkit" },
      });
    }
  });

  for (let i = 0; i < 320; i++) {
    const tx = 180 + Math.random() * (size - 360);
    const ty = 180 + Math.random() * (size - 360);
    if (Math.hypot(tx - 5000, ty - 9500) < 250) continue;
    const insideRoom = houses.some(
      (h) => tx > h.x - 60 && tx < h.x + h.w + 60 && ty > h.y - 60 && ty < h.y + h.h + 60
    );
    if (insideRoom) continue;
    trees.push({ x: tx, y: ty, radius: 20, isPillar: true });
  }

  addHills(hills, 16, size, 5000, 9500, houses);
  addExtraChests(crates, 30, size, 5000, 9500, houses, 2);

  const stormZone = { x: 7800, y: 2200, radius: 950, label: "⚡ STORM ZONE" };
  crates.push({
    x: stormZone.x,
    y: stormZone.y,
    radius: 19,
    opened: false,
    loot: { kind: "storm_suit" },
  });

  return {
    id: "area2",
    name: "AREA 2: UNDERGROUND LAB",
    width: size,
    height: size,
    spawn: { x: 5000, y: 9500 },
    walls,
    sandbags,
    houses,
    crates,
    trees,
    rocks,
    hills,
    stormZone,
    escapes: [
      { x: 360, y: 5000, radius: 86, label: "ESCAPE ZONE" },
      { x: 9640, y: 5000, radius: 86, label: "ESCAPE ZONE" },
    ],
    tunnel: { x: 5000, y: 360, radius: 38, target: "area3", label: "SECTOR GATE → AREA 3" },
    vaults: [],
    stations: null,
  };
}

const AREA_META = {
  3: { name: "AREA 3: INDUSTRIAL YARD", size: 10400, tint: "#e3b341", next: "area4" },
  4: { name: "AREA 4: MILITARY AIRFIELD", size: 10800, tint: "#ffa657", next: "area5" },
  5: { name: "AREA 5: SCORCHED WASTES", size: 11200, tint: "#ff7b72", next: "area6" },
  6: { name: "AREA 6: OBSIDIAN CITADEL", size: 11600, tint: "#d2a8ff", next: "area7" },
  7: { name: "AREA 7: APEX WASTELAND", size: 12000, tint: "#f85149", next: null },
};

export function generateAreaWorld(areaNum) {
  const meta = AREA_META[areaNum];
  const size = meta.size;
  const walls = [];
  const sandbags = [];
  const houses = [];
  const crates = [];
  const trees = [];
  const rocks = [];
  const hills = [];

  const cols = 4;
  const rows = 4;
  const stepX = (size - 1600) / (cols - 1);
  const stepY = (size - 1600) / (rows - 1);
  const doors = ["bottom", "top", "left", "right"];
  const guns = shuffle([...AREA2_ORDER, ...EXTRA_ORDER.filter((id) => id.includes(`_${["standard","tactical","spec_ops","commando","apex","elite","omega"][areaNum - 1]}`))]);

  let idx = 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (areaNum === 7 && r >= 1 && r <= 2 && c >= 1 && c <= 2 && idx === 5) {
        idx++;
        continue;
      }
      const x = 680 + c * stepX + (Math.random() - 0.5) * 240;
      const y = 680 + r * stepY + (Math.random() - 0.5) * 240;
      const w = 250 + (idx % 3) * 30;
      const h = 200 + (idx % 2) * 25;
      const door = idx % 5 === 3 ? "none" : doors[idx % 4];
      houses.push({ x, y, w, h, name: `Sector ${areaNum}-${idx + 1}` });
      walls.push(...makeHouseWalls(x, y, w, h, door));

      addSandbagCluster(sandbags, x + w / 2, y - 55, true);
      addSandbagCluster(sandbags, x + w / 2, y + h + 55, true);

      const loot =
        idx % 3 === 0
          ? { kind: "medkit" }
          : { kind: "weapon", weaponId: guns[idx % guns.length] };
      crates.push({
        x: door === "none" ? x + w / 2 : x + w * 0.5,
        y: door === "none" ? y - 90 : y + h * 0.5,
        radius: 17,
        opened: false,
        loot,
      });
      idx++;
    }
  }

  for (let i = 0; i < 420; i++) {
    const tx = 180 + Math.random() * (size - 360);
    const ty = 180 + Math.random() * (size - 360);
    if (Math.hypot(tx - size / 2, ty - (size - 380)) < 250) continue;
    const insideHouse = houses.some(
      (h) => tx > h.x - 60 && tx < h.x + h.w + 60 && ty > h.y - 60 && ty < h.y + h.h + 60
    );
    if (insideHouse) continue;
    if (i % 3 === 0) rocks.push({ x: tx, y: ty, radius: 18 + Math.random() * 14 });
    else trees.push({ x: tx, y: ty, radius: 20 + Math.random() * 12, isPillar: areaNum >= 6 });
  }

  addHills(hills, 20, size, size / 2, size - 380, houses);
  addExtraChests(crates, 32, size, size / 2, size - 380, houses, areaNum);

  const vaults =
    areaNum === 7
      ? [
          { x: 1400, y: 1400, radius: 42, vaultIndex: 0, label: "UNDERGROUND VAULT 1" },
          { x: size - 1400, y: 1400, radius: 42, vaultIndex: 1, label: "UNDERGROUND VAULT 2" },
          { x: 1400, y: size - 1400, radius: 42, vaultIndex: 2, label: "UNDERGROUND VAULT 3" },
          { x: size - 1400, y: size - 1400, radius: 42, vaultIndex: 3, label: "UNDERGROUND VAULT 4" },
        ]
      : [];

  const stormZone = { x: size * 0.78, y: size * 0.25, radius: 1050, label: "⚡ STORM ZONE" };
  crates.push({
    x: stormZone.x,
    y: stormZone.y,
    radius: 19,
    opened: false,
    loot: { kind: "storm_suit" },
  });

  return {
    id: `area${areaNum}`,
    areaNum,
    name: meta.name,
    width: size,
    height: size,
    spawn: { x: size / 2, y: size - 380 },
    walls,
    sandbags,
    houses,
    crates,
    trees,
    rocks,
    hills,
    stormZone,
    escapes: [
      { x: 360, y: size / 2, radius: 86, label: "ESCAPE ZONE" },
      { x: size - 360, y: size / 2, radius: 86, label: "ESCAPE ZONE" },
    ],
    tunnel: meta.next
      ? { x: size / 2, y: 360, radius: 40, target: meta.next, label: `SECTOR GATE → AREA ${areaNum + 1}` }
      : null,
    vaults,
    bossLabPortal: areaNum === 7 ? { x: size / 2, y: size / 2, radius: 44, label: "5TH UNDERGROUND LAB (FINAL BOSS)" } : null,
    finalBossSpawn: null,
    stations: null,
  };
}

const PUZZLE_META = [
  {
    beastName: "VAH FELIS",
    type: "ring6",
    title: "6-NODE HEX CONDUIT",
    hint: "Press (E) on a node: flips itself + BOTH neighbors! Light all 6.",
    initial: [true, false, true, false, false, true],
  },
  {
    beastName: "VAH CLAW",
    type: "mirror_laser",
    title: "DIVINE LASER MIRROR RELAY",
    hint: "Press (E) on mirrors to rotate 45°. Bounce the laser into the Crystal!",
  },
  {
    beastName: "VAH FANG",
    type: "chrono_core",
    title: "DUAL-STAGE CHRONO CORE",
    hint: "1) Light Outer Locks 1 & 2 to drop the gate. 2) Light Core 3–5 within 12s!",
    timeLimit: 12.0,
  },
  {
    beastName: "VAH APEX",
    type: "matrix9",
    title: "3×3 ANCIENT MATRIX",
    hint: "Press (E) on any tile: flips itself + orthogonal neighbors. Light all 9!",
    // Solvable 3x3 starting state (toggling center + corners solves it, etc.)
    initial: [false, true, false, true, false, true, false, true, false],
  },
];

export function generateVaultWorld(vaultIndex) {
  const size = 1600;
  const t = 22;
  const walls = [
    { x: 0, y: 0, w: size, h: t },
    { x: 0, y: size - t, w: size, h: t },
    { x: 0, y: 0, w: t, h: size },
    { x: size - t, y: 0, w: t, h: size },
  ];
  const sandbags = [];
  addSandbagCluster(sandbags, size / 2 - 240, size / 2 + 220, true);
  addSandbagCluster(sandbags, size / 2 + 240, size / 2 + 220, true);

  const pMeta = PUZZLE_META[vaultIndex];
  let terminals = [];
  let emitter = null;
  let receiver = null;

  if (pMeta.type === "ring6") {
    const cx = size / 2;
    const cy = size / 2;
    const r = 460;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      terminals.push({
        x: Math.round(cx + Math.cos(a) * r),
        y: Math.round(cy + Math.sin(a) * r),
        index: i,
        label: String(i + 1),
        on: pMeta.initial[i],
      });
    }
  } else if (pMeta.type === "mirror_laser") {
    emitter = { x: 260, y: 260, dir: 2 }; // Fires down (+y) toward Mirror 1
    receiver = { x: 800, y: 680 };
    const mirrorCoords = [
      { x: 260, y: 820, dir: 1, label: "M1" }, // 0=N,1=NE,2=E,3=SE,4=S,5=SW,6=W,7=NW
      { x: 1340, y: 820, dir: 6, label: "M2" },
      { x: 1340, y: 1280, dir: 0, label: "M3" },
      { x: 800, y: 1280, dir: 2, label: "M4" },
    ];
    terminals = mirrorCoords.map((m, i) => ({
      ...m,
      index: i,
      on: false,
      isMirror: true,
    }));
  } else if (pMeta.type === "chrono_core") {
    terminals = [
      { x: 260, y: 1260, index: 0, label: "LOCK 1", on: false, stage: 1 },
      { x: 1340, y: 1260, index: 1, label: "LOCK 2", on: false, stage: 1 },
      { x: 320, y: 320, index: 2, label: "CORE 3", on: false, stage: 2 },
      { x: 1280, y: 320, index: 3, label: "CORE 4", on: false, stage: 2 },
      { x: 800, y: 240, index: 4, label: "CORE 5", on: false, stage: 2 },
    ];
  } else if (pMeta.type === "matrix9") {
    const startX = 560;
    const startY = 820;
    const gap = 240;
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const idx = r * 3 + c;
        terminals.push({
          x: startX + c * gap,
          y: startY + r * gap,
          index: idx,
          label: `${r + 1},${c + 1}`,
          on: pMeta.initial[idx],
        });
      }
    }
  }

  return {
    id: `vault${vaultIndex + 1}`,
    isVault: true,
    vaultIndex,
    name: `DIVINE BEAST ${pMeta.beastName} (VAULT ${vaultIndex + 1})`,
    width: size,
    height: size,
    spawn: { x: size / 2, y: size - 150 },
    walls,
    sandbags,
    houses: [],
    crates: [
      {
        x: size / 2,
        y: 220,
        radius: 18,
        opened: false,
        loot: { kind: "medkit" },
      },
    ],
    trees: [],
    rocks: [
      { x: 420, y: 520, radius: 24 },
      { x: size - 420, y: 520, radius: 24 },
    ],
    escapes: [],
    tunnel: { x: size / 2, y: size - 75, radius: 34, target: "area7_return", label: "LADDER → AREA 7" },
    vaults: [],
    puzzle: {
      ...pMeta,
      terminals,
      emitter,
      receiver,
      laserPath: [],
      stage2Unlocked: false,
      solved: false,
      timer: 0,
    },
    minibossSpawn: { x: size / 2, y: 480, mythicWeaponId: MYTHIC_ORDER[vaultIndex] },
    stations: null,
  };
}

export function generateBossLabWorld() {
  const size = 1800;
  const t = 24;
  const walls = [
    { x: 0, y: 0, w: size, h: t },
    { x: 0, y: size - t, w: size, h: t },
    { x: 0, y: 0, w: t, h: size },
    { x: size - t, y: 0, w: t, h: size },
  ];
  const sandbags = [];
  addSandbagCluster(sandbags, 540, 1150, true);
  addSandbagCluster(sandbags, 1260, 1150, true);
  addSandbagCluster(sandbags, 540, 650, true);
  addSandbagCluster(sandbags, 1260, 650, true);

  return {
    id: "boss_lab",
    isBossLab: true,
    name: "5TH UNDERGROUND LAB — APEX SANCTUM",
    width: size,
    height: size,
    spawn: { x: size / 2, y: size - 190 },
    walls,
    sandbags,
    houses: [],
    crates: [
      { x: 240, y: size - 240, radius: 18, opened: false, loot: { kind: "medkit" } },
      { x: size - 240, y: size - 240, radius: 18, opened: false, loot: { kind: "medkit" } },
    ],
    trees: [],
    rocks: [
      { x: 420, y: 900, radius: 28 },
      { x: size - 420, y: 900, radius: 28 },
    ],
    escapes: [],
    tunnel: { x: size / 2, y: size - 85, radius: 36, target: "area7_return", label: "LADDER → AREA 7" },
    vaults: [],
    finalBossSpawn: { x: size / 2, y: 480 },
    stations: null,
  };
}

export function generateZeldaWorld() {
  const size = 4400;
  const walls = [];
  const sandbags = [];
  const houses = [];
  const crates = [];
  const trees = [];
  const rocks = [];
  const hills = [];

  // Kakariko Dog Village & Temple of Time structures
  const buildings = [
    { x: 1920, y: 420, w: 560, h: 380, door: "bottom", name: "Temple of Woof" },
    { x: 850, y: 2650, w: 280, h: 220, door: "bottom", name: "Link's Doghouse" },
    { x: 1320, y: 2720, w: 260, h: 200, door: "bottom", name: "Rupee Shop" },
    { x: 3000, y: 1200, w: 300, h: 230, door: "left", name: "Deku Kennel" },
    { x: 3100, y: 2800, w: 280, h: 220, door: "left", name: "Stable" },
  ];
  for (const b of buildings) {
    houses.push({ x: b.x, y: b.y, w: b.w, h: b.h, name: b.name });
    walls.push(...makeHouseWalls(b.x, b.y, b.w, b.h, b.door));
  }

  // Temple Chest
  crates.push({
    x: 2200,
    y: 560,
    radius: 20,
    opened: false,
    loot: { kind: "weapon", weaponId: "hyper_rail" },
  });

  // Breakable Zelda Pots & Bushes (slash with Space!)
  const destructibles = [];
  for (let i = 0; i < 65; i++) {
    const dx = 300 + Math.random() * (size - 600);
    const dy = 300 + Math.random() * (size - 600);
    if (Math.hypot(dx - 2200, dy - 3300) < 160) continue;
    destructibles.push({
      x: dx,
      y: dy,
      radius: 14,
      kind: i % 2 === 0 ? "pot" : "bush",
      broken: false,
    });
  }

  // Friendly Zelda Dog NPCs
  const npcs = [
    { x: 2060, y: 3150, name: "Elder Bark", quote: "It's dangerous to go alone! Claim the Master Blade north of here!" },
    { x: 1120, y: 2950, name: "Beedle Dog", quote: "Slash pots & bushes with SPACE for Rupees and Hearts!" },
    { x: 2340, y: 1080, name: "Princess Zelda-Pup", quote: "Hero! Beware the Guardian Dogs guarding the Temple of Woof!" },
  ];

  // Lush Zelda trees & hills
  for (let i = 0; i < 180; i++) {
    const tx = 180 + Math.random() * (size - 360);
    const ty = 180 + Math.random() * (size - 360);
    if (Math.hypot(tx - 2200, ty - 3300) < 240) continue;
    const inside = houses.some(
      (h) => tx > h.x - 50 && tx < h.x + h.w + 50 && ty > h.y - 50 && ty < h.y + h.h + 50
    );
    if (inside) continue;
    trees.push({ x: tx, y: ty, radius: 22 + Math.random() * 14 });
  }
  addHills(hills, 10, size, 2200, 3300, houses);

  return {
    id: "zelda_realm",
    isZelda: true,
    name: "HYRULE KENNEL (ZELDA REALM)",
    width: size,
    height: size,
    spawn: { x: 2200, y: 3300 },
    walls,
    sandbags,
    houses,
    crates,
    trees,
    rocks,
    hills,
    destructibles,
    npcs,
    masterPedestal: { x: 2200, y: 1120, taken: false },
    escapes: [{ x: 2200, y: 4120, radius: 78, label: "RETURN TO BASE" }],
    tunnel: null,
    vaults: [],
    stations: null,
  };
}

export function resolveCircleWalls(entity, walls) {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const closestX = Math.max(w.x, Math.min(entity.x, w.x + w.w));
    const closestY = Math.max(w.y, Math.min(entity.y, w.y + w.h));
    const dx = entity.x - closestX;
    const dy = entity.y - closestY;
    const distSq = dx * dx + dy * dy;
    if (distSq < entity.radius * entity.radius) {
      const dist = Math.sqrt(distSq);
      if (dist > 0.0001) {
        const overlap = entity.radius - dist;
        entity.x += (dx / dist) * overlap;
        entity.y += (dy / dist) * overlap;
      } else {
        entity.y -= entity.radius;
      }
    }
  }
}

export function resolveCircleTrees(entity, trees) {
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    const dx = entity.x - t.x;
    const dy = entity.y - t.y;
    const minDist = entity.radius + t.radius * 0.55;
    const distSq = dx * dx + dy * dy;
    if (distSq < minDist * minDist) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = minDist - dist;
      entity.x += (dx / dist) * overlap;
      entity.y += (dy / dist) * overlap;
    }
  }
}

export function bulletHitsWalls(bx, by, br, walls) {
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const closestX = Math.max(w.x, Math.min(bx, w.x + w.w));
    const closestY = Math.max(w.y, Math.min(by, w.y + w.h));
    const dx = bx - closestX;
    const dy = by - closestY;
    if (dx * dx + dy * dy <= br * br) {
      return true;
    }
  }
  return false;
}
