import {
  AMMO_TYPES,
  ARMOR,
  BACKPACKS,
  getWeaponWeight,
  HEADGEAR,
  HEALING_ITEMS,
  MELEE_WEAPONS,
  WEAPON_PARTS,
  WEAPONS,
} from "./weapons.js";
import { isOnHill, resolveCircleTrees, resolveCircleWalls } from "./world.js";

export const ENEMY_TYPES = {
  test_dummy: {
    name: "Test Dummy",
    radius: 18,
    hp: 5000,
    speed: 0,
    color: "#6e7681",
    accent: "#f2cc60",
    fireInterval: 999,
    bulletSpeed: 0,
    bulletDamage: 0,
    preferredDist: 0,
    score: 0,
    isDummy: true,
  },
  scav: {
    name: "Scavenger Cat",
    radius: 14,
    hp: 48,
    speed: 98,
    color: "#c9613a",
    accent: "#ffa657",
    fireInterval: 2.1,
    bulletSpeed: 245,
    bulletDamage: 8,
    preferredDist: 190,
    score: 80,
    weaponPool: ["makarov", "glock", "uzi", "pump_shotgun", "revolver"],
  },
  stray: {
    name: "Stray Cat",
    radius: 12,
    hp: 36,
    speed: 138,
    color: "#b08820",
    accent: "#f2cc60",
    fireInterval: 1.85,
    bulletSpeed: 260,
    bulletDamage: 7,
    preferredDist: 130,
    score: 65,
    weaponPool: ["makarov", "uzi", "mp5", "p90"],
  },
  watchman: {
    name: "Watchman Cat",
    radius: 16,
    hp: 75,
    speed: 88,
    color: "#9e4a47",
    accent: "#ff7b72",
    fireInterval: 2.1,
    bulletSpeed: 270,
    bulletDamage: 11,
    preferredDist: 230,
    score: 110,
    weaponPool: ["ak47", "m4a1", "scar", "dmr", "auto_shotgun"],
  },
  enforcer: {
    name: "Enforcer Cat",
    radius: 16,
    hp: 185,
    speed: 130,
    color: "#8957e5",
    accent: "#d2a8ff",
    fireInterval: 1.2,
    bulletSpeed: 345,
    bulletDamage: 20,
    preferredDist: 210,
    score: 220,
    weaponPool: ["deagle", "vector", "bizon", "ak12", "hk416"],
  },
  cyborg: {
    name: "Lab Guard Cat",
    radius: 17,
    hp: 265,
    speed: 118,
    color: "#1f6feb",
    accent: "#79c0ff",
    fireInterval: 1.05,
    bulletSpeed: 375,
    bulletDamage: 24,
    preferredDist: 240,
    score: 270,
    weaponPool: ["spas12", "aa12", "fal", "aug", "vss", "plasma"],
  },
  warden: {
    name: "Lab Warden Cat",
    radius: 22,
    hp: 460,
    speed: 92,
    color: "#b62324",
    accent: "#ffa198",
    fireInterval: 1.25,
    bulletSpeed: 330,
    bulletDamage: 28,
    preferredDist: 230,
    score: 420,
    spread: 2,
    weaponPool: ["m249", "awm", "railgun", "rpg7"],
  },
  spider: {
    name: "Night Spider-Cat",
    radius: 16,
    hp: 260,
    speed: 240,
    color: "#2b163d",
    accent: "#7ee787",
    fireInterval: 0.85,
    bulletSpeed: 390,
    bulletDamage: 26,
    preferredDist: 75,
    score: 320,
    isSpider: true,
    spread: 2,
  },
  miniboss: {
    name: "Vault Boss Cat",
    radius: 26,
    hp: 14000,
    speed: 120,
    color: "#8957e5",
    accent: "#f2cc60",
    fireInterval: 0.95,
    bulletSpeed: 390,
    bulletDamage: 28,
    preferredDist: 200,
    score: 1200,
    spread: 3,
    isBoss: true,
  },
  final_boss: {
    name: "APEX OVERLORD CAT",
    radius: 38,
    hp: 52000,
    speed: 32, // Moves very slowly
    color: "#b62324",
    accent: "#ff7b72",
    fireInterval: 0.95,
    bulletSpeed: 390,
    bulletDamage: 44,
    preferredDist: 240,
    score: 5000,
    spread: 5,
    isBoss: true,
  },
  bokoblin_dog: {
    name: "Bokoblin Pup",
    radius: 15,
    hp: 160,
    speed: 135,
    color: "#d2691e",
    accent: "#ffa657",
    fireInterval: 1.8,
    bulletSpeed: 280,
    bulletDamage: 14,
    preferredDist: 120,
    score: 180,
    isDog: true,
  },
  octorok_dog: {
    name: "Octorok Hound",
    radius: 15,
    hp: 140,
    speed: 95,
    color: "#c93c37",
    accent: "#ff7b72",
    fireInterval: 1.9,
    bulletSpeed: 320,
    bulletDamage: 16,
    preferredDist: 260,
    score: 210,
    isDog: true,
  },
  guardian_dog: {
    name: "Guardian Dog",
    radius: 24,
    hp: 950,
    speed: 65,
    color: "#484f58",
    accent: "#58a6ff",
    fireInterval: 2.6,
    bulletSpeed: 350,
    bulletDamage: 24,
    preferredDist: 280,
    score: 650,
    isDog: true,
    isGuardianDog: true,
  },
};

export const UPGRADE_DEFS = {
  muscles: { id: "muscles", name: "Stronger Muscles", desc: "+15% Weapon & Melee DMG", baseCost: 60 },
  weight: { id: "weight", name: "Less Weight", desc: "+8 kg Carry Limit", baseCost: 50 },
  speed: { id: "speed", name: "Sprint Training", desc: "+8% Move Speed", baseCost: 50 },
  bulletTime: { id: "bulletTime", name: "Bullet Time", desc: "+15% Bullet Speed & +10% Fire Rate", baseCost: 70 },
  ironSkin: { id: "ironSkin", name: "Iron Skin", desc: "+25 Max HP", baseCost: 55 },
  quickHands: { id: "quickHands", name: "Quick Hands", desc: "+15% Faster Reload", baseCost: 50 },
};

export class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.petX = x - 34;
    this.petY = y + 20;
    this.radius = 16;
    this.angle = 0;
    this.baseSpeed = 295;
    this.baseMaxHp = 150;
    this.hp = 150;
    this.godMode = false;
    this.infiniteAmmo = false;

    this.level = 1;
    this.xp = 0;
    this.xpToNext = 100;
    this.spendableXp = 0;
    this.infiniteXp = false;
    this.upgrades = {
      muscles: 0,
      weight: 0,
      speed: 0,
      bulletTime: 0,
      ironSkin: 0,
      quickHands: 0,
    };

    // Wearable Gear & 2 Main Weapons + Melee
    this.backpack = BACKPACKS.basic;
    this.headgear = null;
    this.armor = null;
    this.meleeWeapon = MELEE_WEAPONS.knife;
    this.hasStormSuit = false;

    // 2 Main Weapon Slots + Active Slot (0 or 1)
    this.mainSlots = ["makarov", null];
    this.activeSlot = 0;

    // Backpack inventory + Pet (3 slots)
    this.inventory = [{ kind: "weapon", weaponId: "makarov" }];
    this.petInventory = [];
    this.petMaxSlots = 3;
    this.stash = [];

    this.customWeapons = {};
    this.weaponParts = {}; // weaponId -> { barrel, optic, grip, mag }
    this.nextCustomId = 1;

    this.discoveredWeapons = new Set(["makarov"]);
    this.unlockedAreas = new Set(["area1"]);
    this.divineBeastsCleared = [false, false, false, false];
    this.zeldaUnlocked = false;
    this.rupees = 0;
    this.teleporterUnlocked = false;

    this.ammo = {};
    for (const id of Object.keys(WEAPONS)) {
      this.ammo[id] = 0;
    }
    this.ammo.makarov = WEAPONS.makarov.magSize;

    this.reserveAmmo = {
      "9mm": 40,
      "12ga": 12,
      rifle: 24,
      heavy: 10,
      special: 4,
    };

    this.fireCooldown = 0;
    this.reloadTimer = 0;
    this.isAiming = false;
    this.cokeBoostTimer = 0;

    this.meleeCooldown = 0;
    this.meleeSwingTimer = 0;
    this.meleeAngle = 0;

    this.rollCooldown = 0;
    this.rollMaxCooldown = 1.25;
    this.rollTimer = 0;
    this.rollDirX = 0;
    this.rollDirY = 0;

    this.invulnTimer = 0;
    this.hitFlash = 0;
    this.muzzleFlash = 0;
  }

  get maxHp() {
    return this.baseMaxHp + this.upgrades.ironSkin * 25;
  }

  get activeWeaponId() {
    return this.mainSlots[this.activeSlot] || this.mainSlots[0] || "makarov";
  }

  getWeaponDef(id) {
    const base = this.customWeapons[id] || WEAPONS[id];
    if (!base) return WEAPONS.makarov;
    const attached = this.weaponParts[id];
    if (!attached) return base;

    let dmgMult = 1;
    let speedMult = 1;
    let spreadMult = 1;
    let rateMult = 1;
    let magMult = 1;
    for (const partId of Object.values(attached)) {
      const p = WEAPON_PARTS[partId];
      if (!p) continue;
      dmgMult += p.dmgMult;
      speedMult += p.speedMult;
      spreadMult += p.spreadMult;
      rateMult += p.rateMult;
      magMult += p.magMult;
    }

    return {
      ...base,
      damage: Math.round(base.damage * dmgMult),
      bulletSpeed: Math.round(base.bulletSpeed * speedMult),
      spread: Math.max(0.001, base.spread * Math.max(0.2, spreadMult)),
      fireRate: Math.max(0.035, base.fireRate / Math.max(0.5, rateMult)),
      magSize: Math.round(base.magSize * magMult),
      attachedParts: attached,
    };
  }

  get weapon() {
    return this.getWeaponDef(this.activeWeaponId);
  }

  get damageMultiplier() {
    return (1 + (this.level - 1) * 0.12) * (1 + this.upgrades.muscles * 0.15);
  }

  get bulletSpeedMultiplier() {
    return 1 + this.upgrades.bulletTime * 0.15;
  }

  get fireRateMultiplier() {
    return 1 + this.upgrades.bulletTime * 0.1;
  }

  get armorDefense() {
    const head = this.headgear ? this.headgear.defense : 0;
    const body = this.armor ? this.armor.defense : 0;
    return Math.min(0.75, head + body);
  }

  get maxWeight() {
    return 32 + this.backpack.weightBonus + this.upgrades.weight * 8;
  }

  getItemWeight(item) {
    if (!item) return 0;
    if (item.kind === "weapon") return getWeaponWeight(this.getWeaponDef(item.weaponId));
    if (item.kind === "part") return WEAPON_PARTS[item.partId]?.weight || 0.5;
    if (item.kind === "heal") return HEALING_ITEMS[item.healId]?.weight || 0.4;
    if (item.kind === "medkit") return 1.0;
    if (item.kind === "headgear") return HEADGEAR[item.gearId]?.weight || 1.0;
    if (item.kind === "armor") return ARMOR[item.gearId]?.weight || 2.5;
    if (item.kind === "melee") return MELEE_WEAPONS[item.meleeId]?.weight || 1.0;
    return 0.5;
  }

  getCurrentWeight() {
    let w = 0;
    for (const item of this.inventory) w += this.getItemWeight(item);
    if (this.headgear) w += this.headgear.weight;
    if (this.armor) w += this.armor.weight;
    if (this.meleeWeapon) w += this.meleeWeapon.weight;
    for (const amt of Object.values(this.reserveAmmo)) {
      w += amt * 0.012;
    }
    return Math.round(w * 10) / 10;
  }

  getUpgradeCost(key) {
    const def = UPGRADE_DEFS[key];
    return def.baseCost * (this.upgrades[key] + 1);
  }

  buyUpgrade(key) {
    const cost = this.getUpgradeCost(key);
    if (!this.infiniteXp && this.spendableXp < cost) return false;
    if (!this.infiniteXp) this.spendableXp -= cost;
    this.upgrades[key] += 1;
    if (key === "ironSkin") {
      this.hp = Math.min(this.maxHp, this.hp + 25);
    }
    return true;
  }

  addXp(amount) {
    this.xp += amount;
    this.spendableXp += amount;
    let leveledUp = 0;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      this.xpToNext = Math.round(100 * this.level);
      leveledUp += 1;
    }
    return leveledUp;
  }

  getWeaponItems() {
    return this.inventory.filter((item) => item.kind === "weapon");
  }

  hasWeapon(weaponId) {
    return this.inventory.some((item) => item.kind === "weapon" && item.weaponId === weaponId);
  }

  equipWeaponToSlot(weaponId, slotIdx = null) {
    if (!this.hasWeapon(weaponId)) return;
    const existingSlot = this.mainSlots.indexOf(weaponId);
    if (existingSlot !== -1) {
      this.activeSlot = existingSlot;
      this.reloadTimer = 0;
      return;
    }
    const target = slotIdx !== null ? slotIdx : this.mainSlots[1] === null ? 1 : this.activeSlot;
    this.mainSlots[target] = weaponId;
    this.activeSlot = target;
    this.reloadTimer = 0;
  }

  switchSlot(slotIdx) {
    if (slotIdx < 0 || slotIdx > 1) return;
    if (!this.mainSlots[slotIdx]) return;
    this.activeSlot = slotIdx;
    this.reloadTimer = 0;
    this.fireCooldown = 0.08;
  }

  attachPartFromInventory(invIndex) {
    const item = this.inventory[invIndex];
    if (!item || item.kind !== "part") return null;
    const part = WEAPON_PARTS[item.partId];
    const wId = this.activeWeaponId;
    if (!this.weaponParts[wId]) this.weaponParts[wId] = {};
    this.weaponParts[wId][part.slot] = part.id;
    this.inventory.splice(invIndex, 1);
    return part;
  }

  craftWeapons(indexA, indexB) {
    if (indexA === indexB) return null;
    const itemA = this.inventory[indexA];
    const itemB = this.inventory[indexB];
    if (!itemA || !itemB || itemA.kind !== "weapon" || itemB.kind !== "weapon") {
      return null;
    }
    const defA = this.getWeaponDef(itemA.weaponId);
    const defB = this.getWeaponDef(itemB.weaponId);
    if (defA.ammoType !== defB.ammoType) {
      return null;
    }

    const customId = `custom_${this.nextCustomId++}`;
    const customName = defA.name.startsWith("Customized ")
      ? defA.name
      : `Customized ${defA.name}`;

    const newDef = {
      ...defA,
      id: customId,
      name: customName,
      damage: defA.damage + defB.damage,
      isCustom: true,
    };
    this.customWeapons[customId] = newDef;
    this.ammo[customId] = newDef.magSize;

    const hi = Math.max(indexA, indexB);
    const lo = Math.min(indexA, indexB);
    this.inventory.splice(hi, 1);
    this.inventory.splice(lo, 1);

    this.inventory.push({ kind: "weapon", weaponId: customId });
    this.equipWeaponToSlot(customId, this.activeSlot);
    return newDef;
  }

  addItem(item) {
    if (item.kind === "weapon" && this.hasWeapon(item.weaponId)) {
      this.discoveredWeapons.add(item.weaponId);
      return "already_owned";
    }
    if (this.inventory.length >= this.backpack.slots) {
      return "full";
    }
    this.inventory.push(item);
    if (item.kind === "weapon") {
      this.discoveredWeapons.add(item.weaponId);
      if (!this.ammo[item.weaponId]) {
        const def = this.getWeaponDef(item.weaponId);
        this.ammo[item.weaponId] = Math.min(def.magSize, item.preloaded ?? def.magSize);
      }
      if (this.mainSlots[1] === null) {
        this.equipWeaponToSlot(item.weaponId, 1);
      }
    }
    return "added";
  }

  moveToPet(invIndex) {
    if (this.petInventory.length >= this.petMaxSlots) return false;
    const item = this.inventory[invIndex];
    if (!item) return false;
    if (item.kind === "weapon" && this.getWeaponItems().length <= 1) return false;
    this.inventory.splice(invIndex, 1);
    this.petInventory.push(item);
    if (item.kind === "weapon") {
      const s = this.mainSlots.indexOf(item.weaponId);
      if (s !== -1) {
        const fallback = this.getWeaponItems()[0]?.weaponId || null;
        this.mainSlots[s] = fallback;
        if (this.activeSlot === s) this.activeSlot = 0;
      }
    }
    return true;
  }

  takeFromPet(petIndex) {
    if (this.inventory.length >= this.backpack.slots) return false;
    const item = this.petInventory[petIndex];
    if (!item) return false;
    this.petInventory.splice(petIndex, 1);
    this.inventory.push(item);
    return true;
  }

  dropItem(index) {
    const item = this.inventory[index];
    if (!item) return null;
    if (item.kind === "weapon" && this.getWeaponItems().length <= 1) {
      return null;
    }
    this.inventory.splice(index, 1);
    if (item.kind === "weapon") {
      const s = this.mainSlots.indexOf(item.weaponId);
      if (s !== -1) {
        const nextW = this.getWeaponItems()[0]?.weaponId || null;
        this.mainSlots[s] = nextW;
        if (this.activeSlot === s && !this.mainSlots[0]) this.activeSlot = 1;
      }
    }
    return item;
  }

  storeItemInStash(index) {
    const item = this.inventory[index];
    if (!item) return false;
    if (item.kind === "weapon" && this.getWeaponItems().length <= 1) {
      return false;
    }
    this.inventory.splice(index, 1);
    this.stash.push(item);
    if (item.kind === "weapon") {
      const s = this.mainSlots.indexOf(item.weaponId);
      if (s !== -1) {
        this.mainSlots[s] = this.getWeaponItems()[0]?.weaponId || null;
      }
    }
    return true;
  }

  takeItemFromStash(stashIndex) {
    const item = this.stash[stashIndex];
    if (!item) return "missing";
    if (item.kind === "weapon" && this.hasWeapon(item.weaponId)) {
      return "already_owned";
    }
    if (this.inventory.length >= this.backpack.slots) {
      return "full";
    }
    this.stash.splice(stashIndex, 1);
    this.inventory.push(item);
    return "taken";
  }

  useItem(index) {
    const item = this.inventory[index];
    if (!item) return false;
    if (item.kind === "weapon") {
      this.equipWeaponToSlot(item.weaponId);
      return true;
    }
    if (item.kind === "part") {
      return Boolean(this.attachPartFromInventory(index));
    }
    if (item.kind === "headgear") {
      const prev = this.headgear;
      this.headgear = HEADGEAR[item.gearId];
      this.inventory.splice(index, 1);
      if (prev) this.inventory.push({ kind: "headgear", gearId: prev.id });
      return true;
    }
    if (item.kind === "armor") {
      const prev = this.armor;
      this.armor = ARMOR[item.gearId];
      this.inventory.splice(index, 1);
      if (prev) this.inventory.push({ kind: "armor", gearId: prev.id });
      return true;
    }
    if (item.kind === "melee") {
      const prev = this.meleeWeapon;
      this.meleeWeapon = MELEE_WEAPONS[item.meleeId];
      this.inventory.splice(index, 1);
      if (prev) this.inventory.push({ kind: "melee", meleeId: prev.id });
      return true;
    }
    if (item.kind === "heal" || item.kind === "medkit") {
      const cfg = item.kind === "medkit" ? HEALING_ITEMS.medkit : HEALING_ITEMS[item.healId];
      if (this.hp >= this.maxHp && !cfg.speedBoost) return false;
      this.hp = Math.min(this.maxHp, this.hp + cfg.heal);
      if (cfg.speedBoost) this.cokeBoostTimer = Math.max(this.cokeBoostTimer, cfg.speedBoost);
      this.inventory.splice(index, 1);
      return true;
    }
    return false;
  }

  equipBackpack(backpackId) {
    const bp = BACKPACKS[backpackId];
    if (!bp) return false;
    if (bp.slots <= this.backpack.slots) return false;
    this.backpack = bp;
    return true;
  }

  getActiveReserve() {
    return this.reserveAmmo[this.weapon.ammoType] || 0;
  }

  startReload() {
    if (this.reloadTimer > 0) return;
    if (this.getActiveReserve() <= 0) return;
    if (this.ammo[this.activeWeaponId] >= this.weapon.magSize) return;
    const reloadMult = 1 / (1 + this.upgrades.quickHands * 0.15);
    this.reloadTimer = this.weapon.reloadTime * reloadMult;
  }

  update(dt, input, worldMouse, world) {
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.meleeCooldown > 0) this.meleeCooldown = Math.max(0, this.meleeCooldown - dt);
    if (this.meleeSwingTimer > 0) this.meleeSwingTimer = Math.max(0, this.meleeSwingTimer - dt);
    if (this.rollCooldown > 0) this.rollCooldown = Math.max(0, this.rollCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.muzzleFlash > 0) this.muzzleFlash -= dt;
    if (this.cokeBoostTimer > 0) this.cokeBoostTimer = Math.max(0, this.cokeBoostTimer - dt);

    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloadTimer = 0;
        const aType = this.weapon.ammoType;
        const avail = this.reserveAmmo[aType] || 0;
        const needed = this.weapon.magSize - this.ammo[this.activeWeaponId];
        const loaded = Math.min(needed, avail);
        this.ammo[this.activeWeaponId] += loaded;
        this.reserveAmmo[aType] = avail - loaded;
      }
    }

    let moveX = 0;
    let moveY = 0;
    if (input.up) moveY -= 1;
    if (input.down) moveY += 1;
    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;

    const len = Math.hypot(moveX, moveY);
    if (len > 0) {
      moveX /= len;
      moveY /= len;
    }

    if (input.roll && this.rollCooldown <= 0 && this.rollTimer <= 0) {
      this.rollTimer = 0.17;
      this.rollCooldown = this.rollMaxCooldown;
      this.invulnTimer = Math.max(this.invulnTimer, 0.25);
      if (len > 0) {
        this.rollDirX = moveX;
        this.rollDirY = moveY;
      } else {
        this.rollDirX = Math.cos(this.angle);
        this.rollDirY = Math.sin(this.angle);
      }
      input.rollTriggered = true;
    }

    if (this.rollTimer > 0) {
      this.rollTimer -= dt;
      this.x += this.rollDirX * 740 * dt;
      this.y += this.rollDirY * 740 * dt;
    } else {
      let spd = this.baseSpeed * (1 + this.upgrades.speed * 0.08);
      if (this.cokeBoostTimer > 0) spd *= 1.22;
      if (this.isAiming) spd *= 0.72;
      if (isOnHill(this.x, this.y, world.hills)) spd *= 0.9;

      const curW = this.getCurrentWeight();
      const maxW = this.maxWeight;
      if (curW > maxW) {
        spd *= Math.max(0.48, maxW / curW);
      }

      this.x += moveX * spd * dt;
      this.y += moveY * spd * dt;
    }

    this.x = Math.max(this.radius, Math.min(world.width - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(world.height - this.radius, this.y));

    resolveCircleWalls(this, world.walls);
    resolveCircleWalls(this, world.sandbags);
    resolveCircleTrees(this, world.trees);
    resolveCircleTrees(this, world.rocks);

    // Pet companion smoothly follows player
    const targetPetX = this.x - Math.cos(this.angle) * 34 + 14;
    const targetPetY = this.y - Math.sin(this.angle) * 34 + 14;
    this.petX += (targetPetX - this.petX) * Math.min(1, dt * 6);
    this.petY += (targetPetY - this.petY) * Math.min(1, dt * 6);

    this.angle = Math.atan2(worldMouse.y - this.y, worldMouse.x - this.x);
  }

  draw(ctx) {
    // Draw Pet companion
    ctx.save();
    ctx.translate(this.petX, this.petY);
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fillStyle = "#f2cc60";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#9e6a03";
    ctx.stroke();
    // Pet ears
    ctx.fillStyle = "#d29922";
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.lineTo(-9, -13);
    ctx.lineTo(-2, -8);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(7, -5);
    ctx.lineTo(9, -13);
    ctx.lineTo(2, -8);
    ctx.fill();
    ctx.fillStyle = "#0b0e14";
    ctx.beginPath();
    ctx.arc(-3, -1, 1.5, 0, Math.PI * 2);
    ctx.arc(3, -1, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.meleeSwingTimer > 0) {
      const progress = 1 - this.meleeSwingTimer / 0.16;
      ctx.save();
      ctx.rotate(this.meleeAngle);
      ctx.beginPath();
      ctx.arc(0, 0, this.meleeWeapon.range, -0.85, 0.85);
      ctx.strokeStyle = this.meleeWeapon.color;
      ctx.lineWidth = 8 * (1 - progress * 0.5);
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.restore();
    }

    if (this.rollTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 8, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(88, 166, 255, 0.25)";
      ctx.fill();
    }

    ctx.rotate(this.angle);

    const w = this.weapon;
    if (this.isAiming) {
      ctx.beginPath();
      ctx.moveTo(w.barrelLen, 0);
      ctx.lineTo(w.barrelLen + 260, 0);
      ctx.strokeStyle = "rgba(255, 80, 80, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "#8b949e";
    ctx.fillRect(6, -4, w.barrelLen - 6, 8);
    ctx.fillStyle = w.color;
    ctx.fillRect(w.barrelLen - 7, -3, 7, 6);

    if (this.muzzleFlash > 0) {
      ctx.beginPath();
      ctx.arc(w.barrelLen + 5, 0, 7, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 220, 120, 0.85)";
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.armor ? this.armor.color : "#1f6feb";
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = this.headgear ? this.headgear.color : "#79c0ff";
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(4, 0, 6, -Math.PI * 0.45, Math.PI * 0.45);
    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.restore();
  }
}

export class Enemy {
  constructor(x, y, typeKey, playerLevel = 1) {
    const cfg = ENEMY_TYPES[typeKey];
    this.typeKey = typeKey;
    this.isSpider = Boolean(cfg.isSpider);
    this.isDog = Boolean(cfg.isDog);
    this.isGuardianDog = Boolean(cfg.isGuardianDog);
    this.isBoss = Boolean(cfg.isBoss);
    this.isDummy = Boolean(cfg.isDummy);
    this.sealed = false;
    this.displayName = cfg.name;
    this.radius = cfg.radius;
    this.x = x;
    this.y = y;
    this.homeX = x;
    this.homeY = y;

    const hpMult = this.isDummy ? 1 : 1 + (playerLevel - 1) * 0.15;
    this.maxHp = Math.round(cfg.hp * hpMult);
    this.hp = this.maxHp;
    this.speed = cfg.speed;
    this.color = cfg.color;
    this.accent = cfg.accent;
    this.fireInterval = cfg.fireInterval;
    this.fireTimer = 0.6 + Math.random() * this.fireInterval;
    this.bulletSpeed = cfg.bulletSpeed;
    this.bulletDamage = cfg.bulletDamage;
    this.preferredDist = cfg.preferredDist;
    this.score = cfg.score;
    this.spread = cfg.spread || 1;

    if (cfg.weaponPool && cfg.weaponPool.length > 0) {
      this.weaponId = cfg.weaponPool[Math.floor(Math.random() * cfg.weaponPool.length)];
    } else {
      this.weaponId = null;
    }

    this.angle = Math.random() * Math.PI * 2;
    this.hitFlash = 0;
    this.strafeDir = Math.random() < 0.5 ? -1 : 1;
    this.strafeTimer = 1.5 + Math.random() * 2;
    this.legPhase = Math.random() * Math.PI * 2;

    // Final Boss shield, homing orbs & Guardian laser
    this.shieldActive = false;
    this.shieldTriggered = false;
    this.shieldHp = 0;
    this.maxShieldHp = 5000;
    this.shieldDownTimer = 0;
    this.homingTimer = 3.2;
    this.laserState = "idle"; // 'idle' | 'charging'
    this.laserTimer = 5.0;
    this.laserAngle = 0;

    // Final Boss Battleaxe (100 dmg, pulled back telegraph)
    this.axeState = "idle"; // 'idle' | 'windup' | 'swing'
    this.axeTimer = 0;
    this.axeCooldown = 2.0;
    this.axeSwingHit = false;
    this.axeParried = false;
  }

  update(dt, player, world, spawnBullet) {
    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.sealed) return;
    if (this.isDummy) {
      // Test dummy regenerates slowly if damaged
      if (this.hp < this.maxHp) {
        this.hp = Math.min(this.maxHp, this.hp + 250 * dt);
      }
      return;
    }

    this.legPhase += dt * (this.isSpider ? 22 : 12);
    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir *= -1;
      this.strafeTimer = 1.5 + Math.random() * 2;
    }

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy) || 1;
    const aggroRange = this.isSpider ? 780 : 480;

    if (dist > aggroRange) {
      const hdx = this.homeX - this.x;
      const hdy = this.homeY - this.y;
      if (Math.hypot(hdx, hdy) > 120) {
        this.angle = Math.atan2(hdy, hdx);
      } else if (Math.random() < 0.015) {
        this.angle += (Math.random() - 0.5) * 1.4;
      }
      this.x += Math.cos(this.angle) * this.speed * 0.28 * dt;
      this.y += Math.sin(this.angle) * this.speed * 0.28 * dt;
    } else {
      this.angle = Math.atan2(dy, dx);
      const nx = dx / dist;
      const ny = dy / dist;

      let vx = 0;
      let vy = 0;
      if (dist > this.preferredDist + 15) {
        vx = nx * this.speed;
        vy = ny * this.speed;
      } else if (dist < this.preferredDist - 20) {
        vx = -nx * this.speed * 0.55 + -ny * this.strafeDir * this.speed * 0.5;
        vy = -ny * this.speed * 0.55 + nx * this.strafeDir * this.speed * 0.5;
      } else {
        vx = -ny * this.strafeDir * this.speed * 0.65;
        vy = nx * this.strafeDir * this.speed * 0.65;
      }

      this.x += vx * dt;
      this.y += vy * dt;

      const shootRange = this.isSpider ? 560 : this.isBoss ? 760 : 450;
      if (dist < shootRange) {
        if (this.isGuardianDog) {
          this.laserTimer -= dt;
          if (this.laserState === "idle" && this.laserTimer <= 0) {
            this.laserState = "charging";
            this.laserTimer = 1.6;
            this.laserAngle = this.angle;
          } else if (this.laserState === "charging") {
            if (this.laserTimer > 0.2) {
              this.laserAngle = Math.atan2(player.y - this.y, player.x - this.x);
            }
            if (this.laserTimer <= 0) {
              this.laserState = "idle";
              this.laserTimer = 4.8;
              spawnBullet(
                this.x + Math.cos(this.laserAngle) * (this.radius + 10),
                this.y + Math.sin(this.laserAngle) * (this.radius + 10),
                this.laserAngle,
                2200,
                40,
                false,
                "#ff2e63",
                7,
                0,
                false,
                false,
                true
              );
            }
          }
        }
        if (this.typeKey === "final_boss") {
          // Activate 5000 HP shield at <= 50% health
          if (!this.shieldTriggered && this.hp <= this.maxHp * 0.5) {
            this.shieldTriggered = true;
            this.shieldActive = true;
            this.shieldHp = this.maxShieldHp;
          }
          // Shield cooldown (1 minute = 60s)
          if (!this.shieldActive && this.shieldDownTimer > 0) {
            this.shieldDownTimer -= dt;
            if (this.shieldDownTimer <= 0) {
              this.shieldDownTimer = 0;
              this.shieldActive = true;
              this.shieldHp = this.maxShieldHp;
            }
          }

          // Small homing bullets while shield is ON (20s to shoot them or 75 base dmg)
          if (this.shieldActive) {
            this.homingTimer -= dt;
            if (this.homingTimer <= 0) {
              this.homingTimer = 3.8;
              spawnBullet(
                this.x + Math.cos(this.angle) * (this.radius + 10),
                this.y + Math.sin(this.angle) * (this.radius + 10),
                this.angle,
                115,
                75,
                false,
                "#ff7b72",
                4.5,
                0,
                false,
                true, // isHoming
                false
              );
            }
          }

          // Zelda Guardian-style Laser (charge -> fire, deflectable with Space melee!)
          this.laserTimer -= dt;
          if (this.laserState === "idle" && this.laserTimer <= 0) {
            this.laserState = "charging";
            this.laserTimer = 1.65;
            this.laserAngle = this.angle;
          } else if (this.laserState === "charging") {
            if (this.laserTimer > 0.18) {
              this.laserAngle = Math.atan2(player.y - this.y, player.x - this.x);
            }
            if (this.laserTimer <= 0) {
              this.laserState = "idle";
              this.laserTimer = 5.5;
              spawnBullet(
                this.x + Math.cos(this.laserAngle) * (this.radius + 12),
                this.y + Math.sin(this.laserAngle) * (this.radius + 12),
                this.laserAngle,
                3000,
                65,
                false,
                "#ff2e63",
                8,
                0,
                false,
                false,
                true // isGuardianLaser
              );
            }
          }

          // Final Boss Battleaxe (pulls axe back, then swings for 100 armor-affected dmg)
          if (this.axeCooldown > 0) this.axeCooldown -= dt;
          if (this.axeState === "idle" && dist < 145 && this.axeCooldown <= 0) {
            this.axeState = "windup";
            this.axeTimer = 0.85;
            this.axeSwingHit = false;
            this.axeParried = false;
          } else if (this.axeState === "windup") {
            this.axeTimer -= dt;
            if (this.axeTimer <= 0) {
              this.axeState = "swing";
              this.axeTimer = 0.22;
            }
          } else if (this.axeState === "swing") {
            this.axeTimer -= dt;
            if (this.axeTimer <= 0) {
              this.axeState = "idle";
              this.axeCooldown = 2.6;
            }
          }

          this.bombTimer = (this.bombTimer ?? 3.5) - dt;
          if (this.bombTimer <= 0) {
            this.bombTimer = 4.2;
            spawnBullet(
              this.x + Math.cos(this.angle) * (this.radius + 10),
              this.y + Math.sin(this.angle) * (this.radius + 10),
              this.angle,
              250,
              99999,
              false,
              "#ff3b3b",
              12,
              140,
              true
            );
          }
        }
        this.fireTimer -= dt;
        if (this.fireTimer <= 0) {
          this.fireTimer = this.fireInterval * (0.85 + Math.random() * 0.3);
          if (this.spread >= 2) {
            const count = this.spread;
            const arc = 0.16;
            const start = -((count - 1) * arc) / 2;
            for (let s = 0; s < count; s++) {
              const a = this.angle + start + s * arc;
              spawnBullet(
                this.x + Math.cos(a) * (this.radius + 6),
                this.y + Math.sin(a) * (this.radius + 6),
                a,
                this.bulletSpeed,
                this.bulletDamage,
                false,
                this.accent,
                this.isBoss ? 6 : 5,
                0
              );
            }
          } else {
            spawnBullet(
              this.x + Math.cos(this.angle) * (this.radius + 5),
              this.y + Math.sin(this.angle) * (this.radius + 5),
              this.angle,
              this.bulletSpeed,
              this.bulletDamage,
              false,
              this.accent,
              4.5,
              0
            );
          }
        }
      }
    }

    this.x = Math.max(this.radius, Math.min(world.width - this.radius, this.x));
    this.y = Math.max(this.radius, Math.min(world.height - this.radius, this.y));

    resolveCircleWalls(this, world.walls);
    resolveCircleWalls(this, world.sandbags);
    resolveCircleTrees(this, world.trees);
    resolveCircleTrees(this, world.rocks);
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.isDummy) {
      // Target Dummy
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : "#484f58";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#f2cc60";
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 0.55, 0, Math.PI * 2);
      ctx.strokeStyle = "#f85149";
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.save();
      ctx.rotate(this.angle);

      // Cat tail swaying behind
      const tailWag = Math.sin(this.legPhase * 0.4) * 5;
      ctx.beginPath();
      ctx.moveTo(-this.radius * 0.7, 0);
      ctx.quadraticCurveTo(-this.radius * 1.4, tailWag, -this.radius * 1.8, tailWag * 0.6);
      ctx.strokeStyle = this.hitFlash > 0 ? "#ffffff" : this.color;
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.stroke();

      if (this.isSpider) {
        // Spider-Cat legs
        ctx.strokeStyle = this.hitFlash > 0 ? "#ffffff" : "#9e8bb8";
        ctx.lineWidth = 2.2;
        for (const side of [-1, 1]) {
          for (let i = 0; i < 4; i++) {
            const a = side * (0.45 + i * 0.42) + Math.sin(this.legPhase + i * 1.3 + side) * 0.16;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * (this.radius + 12), Math.sin(a) * (this.radius + 12));
            ctx.stroke();
          }
        }
      } else {
        const gunColor = this.weaponId ? WEAPONS[this.weaponId].color : "#6e7681";
        ctx.fillStyle = gunColor;
        ctx.fillRect(this.radius * 0.35, -3.5, this.radius * 0.9, 7);
      }

      // Final Boss Battleaxe (visibly pulled back during windup!)
      if (this.typeKey === "final_boss") {
        ctx.save();
        let axeRot = 0.45; // resting at side
        if (this.axeState === "windup") {
          const pull = 1 - Math.max(0, this.axeTimer / 0.85);
          axeRot = -1.6 - pull * 0.85; // pulled way back!
          // Danger swing arc telegraph
          ctx.beginPath();
          ctx.arc(0, 0, 118, -1.0, 1.0);
          ctx.strokeStyle = this.axeTimer < 0.28 ? "rgba(255, 255, 255, 0.75)" : "rgba(248, 81, 73, 0.45)";
          ctx.lineWidth = this.axeTimer < 0.28 ? 4 : 2;
          ctx.stroke();
        } else if (this.axeState === "swing") {
          const sw = 1 - Math.max(0, this.axeTimer / 0.22);
          axeRot = -2.2 + sw * 3.4;
          ctx.beginPath();
          ctx.arc(0, 0, 118, -1.0, 1.0);
          ctx.strokeStyle = "rgba(255, 123, 114, 0.85)";
          ctx.lineWidth = 8;
          ctx.stroke();
        }
        ctx.rotate(axeRot);
        // Axe handle
        ctx.fillStyle = "#8b949e";
        ctx.fillRect(10, -3, 62, 6);
        // Axe blade
        ctx.fillStyle = "#e6edf3";
        ctx.beginPath();
        ctx.moveTo(56, -2);
        ctx.lineTo(74, -22);
        ctx.quadraticCurveTo(86, 0, 74, 22);
        ctx.lineTo(56, 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#ff7b72";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      // Cat head/body
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.accent;
      ctx.stroke();

      // Pointy Cat Ears vs Floppy Dog Ears
      ctx.fillStyle = this.hitFlash > 0 ? "#ffffff" : this.color;
      if (this.isDog) {
        ctx.beginPath();
        ctx.ellipse(-2, -this.radius * 0.95, 7, 4, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-2, this.radius * 0.95, 7, 4, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Dog snout
        ctx.fillStyle = "#e6edf3";
        ctx.beginPath();
        ctx.arc(this.radius * 0.75, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0b0e14";
        ctx.beginPath();
        ctx.arc(this.radius * 0.95, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(2, -this.radius * 0.65);
        ctx.lineTo(this.radius * 0.6, -this.radius * 1.25);
        ctx.lineTo(this.radius * 0.75, -this.radius * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(2, this.radius * 0.65);
        ctx.lineTo(this.radius * 0.6, this.radius * 1.25);
        ctx.lineTo(this.radius * 0.75, this.radius * 0.4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Cat Eyes + Whiskers
      ctx.fillStyle = this.isSpider ? "#ff3b3b" : "#f2cc60";
      ctx.beginPath();
      ctx.arc(this.radius * 0.45, -this.radius * 0.3, 2.3, 0, Math.PI * 2);
      ctx.arc(this.radius * 0.45, this.radius * 0.3, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "rgba(255,255,255,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(this.radius * 0.5, -4);
      ctx.lineTo(this.radius * 0.85, -10);
      ctx.moveTo(this.radius * 0.5, 4);
      ctx.lineTo(this.radius * 0.85, 10);
      ctx.stroke();

      ctx.restore();
    }

    // Health bar above head
    const barW = Math.max(32, this.radius * 2.2);
    const barH = 5;
    const barX = -barW / 2;
    const barY = -this.radius - 13;
    const ratio = Math.max(0, this.hp / this.maxHp);

    ctx.fillStyle = "rgba(10, 14, 20, 0.85)";
    ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);

    let fillColor = "#3fb950";
    if (ratio < 0.35) fillColor = "#f85149";
    else if (ratio < 0.65) fillColor = "#d29922";

    ctx.fillStyle = fillColor;
    ctx.fillRect(barX, barY, barW * ratio, barH);

    // Puzzle Seal Barrier for Vault Minibosses
    if (this.sealed) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 18, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(210, 168, 255, 0.14)";
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "#d2a8ff";
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Final Boss Shield bubble + Shield bar
    if (this.shieldActive) {
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 14, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(88, 166, 255, 0.16)";
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = "#58a6ff";
      ctx.stroke();

      const sRatio = Math.max(0, this.shieldHp / this.maxShieldHp);
      ctx.fillStyle = "rgba(10, 14, 20, 0.85)";
      ctx.fillRect(barX - 1, barY - 9, barW + 2, 6);
      ctx.fillStyle = "#58a6ff";
      ctx.fillRect(barX, barY - 8, barW * sRatio, 4);
    }

    // Zelda Guardian Laser Telegraph
    if (this.laserState === "charging") {
      const locked = this.laserTimer <= 0.18;
      ctx.save();
      ctx.rotate(this.laserAngle);
      ctx.beginPath();
      ctx.moveTo(this.radius, 0);
      ctx.lineTo(900, 0);
      ctx.strokeStyle = locked ? "rgba(255, 255, 255, 0.9)" : "rgba(255, 46, 99, 0.65)";
      ctx.lineWidth = locked ? 4 : 2;
      ctx.stroke();
      ctx.restore();
    }

    if (this.isBoss || this.isDummy) {
      ctx.fillStyle = "#f2cc60";
      ctx.font = "800 11px sans-serif";
      ctx.textAlign = "center";
      const labelY = this.shieldActive ? barY - 14 : barY - 6;
      ctx.fillText(this.isDummy ? `DUMMY (${Math.ceil(this.hp)})` : this.displayName, 0, labelY);
    }

    ctx.restore();
  }
}

export class Bullet {
  constructor(
    x,
    y,
    angle,
    speed,
    damage,
    fromPlayer,
    color,
    radius = 4.5,
    explosiveRadius = 0,
    isBossBomb = false,
    isHoming = false,
    isGuardianLaser = false
  ) {
    this.x = x;
    this.y = y;
    this.speed = speed;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.radius = radius;
    this.damage = damage;
    this.fromPlayer = fromPlayer;
    this.color = color;
    this.explosiveRadius = explosiveRadius;
    this.isBossBomb = isBossBomb;
    this.isHoming = isHoming;
    this.isGuardianLaser = isGuardianLaser;
    this.life = isHoming ? 20.0 : isBossBomb ? 2.4 : 1.6;
    this.dead = false;
    this.expiredHoming = false;
  }

  update(dt, world, player = null) {
    if (this.isHoming && player && !this.fromPlayer) {
      const targetAngle = Math.atan2(player.y - this.y, player.x - this.x);
      this.vx = Math.cos(targetAngle) * this.speed;
      this.vy = Math.sin(targetAngle) * this.speed;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    if (this.life <= 0) {
      this.dead = true;
      if (this.isHoming) this.expiredHoming = true;
    } else if (
      this.x < 0 ||
      this.x > world.width ||
      this.y < 0 ||
      this.y > world.height
    ) {
      this.dead = true;
    }
  }

  draw(ctx) {
    ctx.save();
    if (this.isBossBomb) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 59, 59, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    if (this.isHoming) {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius + 4, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(255, 123, 114, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    if (this.isGuardianLaser) {
      const a = Math.atan2(this.vy, this.vx);
      ctx.translate(this.x, this.y);
      ctx.rotate(a);
      ctx.fillStyle = this.color;
      ctx.shadowColor = this.color;
      ctx.shadowBlur = 16;
      ctx.fillRect(-18, -4, 36, 8);
      ctx.restore();
      return;
    }
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = this.isBossBomb ? 16 : 8;
    ctx.fill();
    ctx.restore();
  }
}

export class Particle {
  constructor(x, y, color, speed = 120, size = 3, life = 0.35) {
    const a = Math.random() * Math.PI * 2;
    const s = speed * (0.35 + Math.random() * 0.8);
    this.x = x;
    this.y = y;
    this.vx = Math.cos(a) * s;
    this.vy = Math.sin(a) * s;
    this.color = color;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.94;
    this.vy *= 0.94;
    this.life -= dt;
  }

  draw(ctx) {
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export class Pickup {
  constructor(x, y, kind, payload = null) {
    this.x = x;
    this.y = y;
    this.kind = kind; // 'medkit' | 'weapon' | 'backpack' | 'ammo' | 'storm_suit' | 'rupee' | 'heart'
    this.weaponId = kind === "weapon" ? payload : null;
    this.backpackId = kind === "backpack" ? payload : null;
    this.ammoType = kind === "ammo" ? (payload?.ammoType || "9mm") : null;
    this.amount = kind === "ammo" ? (payload?.amount || 20) : kind === "rupee" ? (payload || 5) : 0;
    this.radius = kind === "medkit" || kind === "ammo" ? 12 : 15;
    this.life = 45;
    this.pulse = 0;
  }

  update(dt) {
    this.life -= dt;
    this.pulse += dt * 4;
  }

  draw(ctx) {
    const alpha = this.life < 3 ? (Math.sin(this.pulse * 3) > 0 ? 0.95 : 0.35) : 0.95;
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = alpha;

    const r = this.radius + Math.sin(this.pulse) * 1.5;
    let color = "#3fb950";
    let bg = "rgba(46, 160, 67, 0.25)";
    let icon = "+";
    let label = "";

    if (this.kind === "weapon") {
      color = WEAPONS[this.weaponId].color;
      bg = "rgba(88, 166, 255, 0.22)";
      icon = "🔫";
      label = WEAPONS[this.weaponId].name;
    } else if (this.kind === "backpack") {
      color = BACKPACKS[this.backpackId].color;
      bg = "rgba(163, 113, 247, 0.22)";
      icon = "🎒";
      label = `${BACKPACKS[this.backpackId].name} (${BACKPACKS[this.backpackId].slots})`;
    } else if (this.kind === "ammo") {
      const aCfg = AMMO_TYPES[this.ammoType];
      color = aCfg.color;
      bg = "rgba(210, 153, 34, 0.22)";
      icon = "▪";
      label = `+${this.amount} ${aCfg.name}`;
    } else if (this.kind === "storm_suit") {
      color = "#79c0ff";
      bg = "rgba(88, 166, 255, 0.28)";
      icon = "🧥";
      label = "Storm Suit";
    } else if (this.kind === "rupee") {
      color = this.amount >= 20 ? "#f85149" : this.amount >= 5 ? "#58a6ff" : "#3fb950";
      bg = "rgba(63, 185, 80, 0.2)";
      icon = "💎";
      label = `+${this.amount}`;
    } else if (this.kind === "heart") {
      color = "#ff4d6d";
      bg = "rgba(255, 77, 109, 0.25)";
      icon = "❤️";
      label = "+Heart";
    }

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(icon, 0, 1);

    if (label) {
      ctx.font = "bold 11px sans-serif";
      ctx.fillText(label, 0, -r - 8);
    }

    ctx.restore();
  }
}
