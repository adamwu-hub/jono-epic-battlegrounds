import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { sfx } from "./audio.js";
import { createPartyPlayerSync, getRoomContext } from "./lobby.js";

const SAVE_KEY = "eb_townscaper_v1";

const PALETTE = [
  { name: "Coral", hex: 0xe76f51, css: "#e76f51" },
  { name: "Cream", hex: 0xf4ebd0, css: "#f4ebd0" },
  { name: "Sky", hex: 0x6ec1e4, css: "#6ec1e4" },
  { name: "Mint", hex: 0x70c1b3, css: "#70c1b3" },
  { name: "Mustard", hex: 0xe9c46a, css: "#e9c46a" },
  { name: "Terracotta", hex: 0xc8553d, css: "#c8553d" },
  { name: "Lavender", hex: 0xb39cd0, css: "#b39cd0" },
  { name: "Sage", hex: 0x8ab17d, css: "#8ab17d" },
  { name: "Rose", hex: 0xe5989b, css: "#e5989b" },
  { name: "Teal", hex: 0x2a9d8f, css: "#2a9d8f" },
  { name: "Slate", hex: 0x5c6b73, css: "#5c6b73" },
  { name: "Brick", hex: 0x9b2226, css: "#9b2226" },
];

const TOOLS = [
  { id: "house", label: "🏠 House", desc: "Stackable homes & towers" },
  { id: "skycore", label: "☁️ Sky Core", desc: "Floating anti-gravity skybase deck" },
  { id: "plaza", label: "⛲ Plaza", desc: "Trees, fountain & benches" },
  { id: "dock", label: "⛵ Dock", desc: "Wooden pier + sailboat" },
  { id: "lighthouse", label: "🗼 Lighthouse", desc: "Coastal rotating beacon" },
  { id: "bridge", label: "🌉 Bridge", desc: "Arched walkway over water" },
  { id: "paint", label: "🎨 Paint", desc: "Recolor existing block" },
  { id: "inspect", label: "🔍 Inspect", desc: "View building details" },
  { id: "erase", label: "🧨 Erase", desc: "Remove clicked block" },
];

export function startTownscaper({ onBackToMenu }) {
  const root = document.getElementById("town-root");
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  if (!root) return;

  if (canvas2d) canvas2d.classList.add("hidden");
  if (hud) hud.classList.add("hidden");
  root.classList.remove("hidden");

  const SIZE = 22;
  const CELL = 4.0;
  const STORY_H = 3.1;
  const MAX_H = 14;

  root.innerHTML = `
    <div id="ts-canvas-wrap" style="position:absolute;inset:0;"></div>

    <!-- Top Stats & Time HUD -->
    <div style="position:absolute;top:10px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;gap:8px;pointer-events:none;flex-wrap:wrap;">
      <div style="display:flex;gap:10px;align-items:center;background:rgba(13,17,23,0.88);border:1px solid #30363d;border-radius:10px;padding:7px 12px;color:#e6edf3;font-size:12px;pointer-events:auto;flex-wrap:wrap;">
        <strong style="color:#39c5cf;font-size:14px;">🏘️ TOWNSCAPER+</strong>
        <span style="color:#30363d;">|</span>
        <span>👥 Pop: <strong id="ts-pop" style="color:#58a6ff;">0</strong></span>
        <span>🏠 Homes: <strong id="ts-homes">0</strong></span>
        <span>✨ Beauty: <strong id="ts-beauty" style="color:#f2cc60;">0</strong>/1000</span>
        <span>😊 Happy: <strong id="ts-happy" style="color:#3fb950;">100%</strong></span>
        <span>🧱 Blocks: <strong id="ts-blocks">0</strong></span>
      </div>
      <div style="display:flex;gap:6px;align-items:center;background:rgba(13,17,23,0.88);border:1px solid #30363d;border-radius:10px;padding:6px 10px;pointer-events:auto;">
        <button data-tod="day" class="tab-btn active" style="padding:5px 9px;">☀️ Day</button>
        <button data-tod="sunset" class="tab-btn" style="padding:5px 9px;">🌅 Sunset</button>
        <button data-tod="night" class="tab-btn" style="padding:5px 9px;">🌙 Night</button>
        <span style="color:#30363d;">|</span>
        <span style="color:#79c0ff;font-size:11px;font-weight:700;">☁️ Layer:</span>
        <button id="ts-layer-down" class="tab-btn" style="padding:4px 8px;">−</button>
        <strong id="ts-layer-val" style="color:#39c5cf;min-width:18px;text-align:center;">0</strong>
        <button id="ts-layer-up" class="tab-btn" style="padding:4px 8px;">+</button>
        <span style="color:#30363d;">|</span>
        <button id="ts-walk-btn" class="tab-btn" style="padding:5px 9px;">🚶 Walk</button>
        <button id="ts-gen-btn" class="tab-btn" style="padding:5px 9px;">🏝️ Generate</button>
        <button id="ts-save-btn" class="tab-btn" style="padding:5px 9px;">💾 Save</button>
        <button id="ts-clear-btn" class="tab-btn" style="padding:5px 9px;">🗑 Clear</button>
        <button id="ts-exit-btn" class="secondary-btn" style="padding:5px 10px;margin:0;background:#da3633;color:#fff;">EXIT</button>
      </div>
    </div>

    <!-- Left Color Palette -->
    <div id="ts-palette" style="position:absolute;top:68px;left:10px;background:rgba(13,17,23,0.88);border:1px solid #30363d;border-radius:10px;padding:8px;display:grid;grid-template-columns:repeat(2,28px);gap:6px;"></div>

    <!-- Right Inspector Panel -->
    <div id="ts-inspector" class="hidden" style="position:absolute;top:68px;right:10px;width:255px;background:rgba(13,17,23,0.92);border:1px solid #30363d;border-radius:10px;padding:12px;color:#e6edf3;font-size:12px;"></div>

    <!-- Bottom Tool Bar -->
    <div id="ts-toolbar" style="position:absolute;bottom:12px;left:50%;transform:translateX(-50%);display:flex;gap:6px;background:rgba(13,17,23,0.9);border:1px solid #30363d;border-radius:12px;padding:8px 10px;max-width:95vw;overflow-x:auto;"></div>

    <div id="ts-hint" style="position:absolute;bottom:76px;left:12px;background:rgba(13,17,23,0.8);border:1px solid #30363d;border-radius:8px;padding:6px 10px;color:#8b949e;font-size:11px;pointer-events:none;">
      Left-Click: Place (on sides to build skybases!) &nbsp;•&nbsp; [ / ]: Sky Layer &nbsp;•&nbsp; Right-Click: Remove Block &nbsp;•&nbsp; Right-Drag / WASD: Orbit
    </div>
  `;

  const wrap = document.getElementById("ts-canvas-wrap");
  const popEl = document.getElementById("ts-pop");
  const homesEl = document.getElementById("ts-homes");
  const beautyEl = document.getElementById("ts-beauty");
  const happyEl = document.getElementById("ts-happy");
  const blocksEl = document.getElementById("ts-blocks");
  const paletteEl = document.getElementById("ts-palette");
  const toolbarEl = document.getElementById("ts-toolbar");
  const inspectorEl = document.getElementById("ts-inspector");
  const hintEl = document.getElementById("ts-hint");
  const walkBtn = document.getElementById("ts-walk-btn");

  // Three.js Setup
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87ceeb);
  scene.fog = new THREE.Fog(0x87ceeb, 90, 260);

  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.2, 400);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  wrap.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b5b70, 0.85);
  scene.add(hemiLight);
  const sunLight = new THREE.DirectionalLight(0xfff5e4, 0.95);
  sunLight.position.set(55, 80, 45);
  scene.add(sunLight);

  // Ocean Plane + Clickable Grid Plane
  const oceanGeo = new THREE.PlaneGeometry(500, 500, 32, 32);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = new THREE.MeshLambertMaterial({ color: 0x2b7a9b });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.y = -0.15;
  scene.add(oceanMesh);

  // Subtle grid helper over buildable area
  const gridHelper = new THREE.GridHelper(SIZE * CELL, SIZE, 0x5ca4bd, 0x3f88a3);
  gridHelper.position.y = 0.01;
  gridHelper.material.transparent = true;
  gridHelper.material.opacity = 0.28;
  scene.add(gridHelper);

  const clickPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(SIZE * CELL, SIZE * CELL),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  clickPlane.rotation.x = -Math.PI / 2;
  scene.add(clickPlane);

  // Town Data
  const columns = Array.from({ length: SIZE }, () => Array.from({ length: SIZE }, () => []));
  const colMeshes = Array.from({ length: SIZE }, () => Array(SIZE).fill(null));
  const animatedProps = []; // sailboats, lighthouse beacons, water ripples, townfolk
  const seagulls = [];
  const smokePuffs = [];
  const windowMats = [];
  const beaconMats = [];

  let activeColorIdx = 0;
  let activeTool = "house";
  let tod = "day";
  let walkMode = false;
  let running = true;
  let buildLayer = 0;

  const layerValEl = document.getElementById("ts-layer-val");
  function setBuildLayer(next) {
    buildLayer = Math.max(0, Math.min(MAX_H - 1, next));
    if (layerValEl) layerValEl.textContent = String(buildLayer);
    const planeY = buildLayer === 0 ? 0.01 : 0.55 + buildLayer * STORY_H;
    gridHelper.position.y = planeY;
    clickPlane.position.y = buildLayer === 0 ? 0 : planeY;
    gridHelper.material.opacity = buildLayer === 0 ? 0.28 : 0.42;
  }
  document.getElementById("ts-layer-down")?.addEventListener("click", () => setBuildLayer(buildLayer - 1));
  document.getElementById("ts-layer-up")?.addEventListener("click", () => setBuildLayer(buildLayer + 1));

  // Orbit Camera State
  const orbit = { targetX: 0, targetZ: 0, yaw: 0.75, pitch: 0.62, dist: 56 };
  // Walk Mode State
  const walker = { x: 0, y: 4, z: 24, yaw: 0, pitch: -0.1, vy: 0 };

  function toWorld(gx, gz) {
    return {
      x: (gx - SIZE / 2 + 0.5) * CELL,
      z: (gz - SIZE / 2 + 0.5) * CELL,
    };
  }

  function toGrid(wx, wz) {
    return {
      gx: Math.floor(wx / CELL + SIZE / 2),
      gz: Math.floor(wz / CELL + SIZE / 2),
    };
  }

  function inBounds(gx, gz) {
    return gx >= 0 && gz >= 0 && gx < SIZE && gz < SIZE;
  }

  function getH(gx, gz) {
    return inBounds(gx, gz) ? columns[gz][gx].length : 0;
  }

  function hasBlock(gx, gy, gz) {
    return inBounds(gx, gz) && gy >= 0 && gy < columns[gz][gx].length && Boolean(columns[gz][gx][gy]);
  }

  function trimColumn(gx, gz) {
    const st = columns[gz][gx];
    while (st.length > 0 && !st[st.length - 1]) st.pop();
  }

  function addFloatingPropeller(grp, cy, phase) {
    const under = new THREE.Mesh(
      new THREE.CylinderGeometry(CELL * 0.44, CELL * 0.24, 0.5, 8),
      new THREE.MeshLambertMaterial({ color: 0x495057 })
    );
    under.position.y = cy - 0.25;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 0),
      new THREE.MeshBasicMaterial({ color: 0x39c5cf })
    );
    crystal.position.y = cy - 0.72;
    const rotorPivot = new THREE.Group();
    rotorPivot.position.y = cy - 0.55;
    const blade1 = new THREE.Mesh(
      new THREE.BoxGeometry(CELL * 0.92, 0.09, 0.24),
      new THREE.MeshLambertMaterial({ color: 0xf2cc60 })
    );
    const blade2 = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.09, CELL * 0.92),
      new THREE.MeshLambertMaterial({ color: 0xf2cc60 })
    );
    rotorPivot.add(blade1, blade2);
    grp.add(under, crystal, rotorPivot);
    animatedProps.push({ type: "propeller", mesh: rotorPivot, phase });
  }

  function rebuildColumn(gx, gz) {
    if (!inBounds(gx, gz)) return;
    if (colMeshes[gz][gx]) {
      scene.remove(colMeshes[gz][gx]);
      colMeshes[gz][gx] = null;
    }
    const stack = columns[gz][gx];
    const hasAny = stack.some(Boolean);
    if (!hasAny) return;

    const grp = new THREE.Group();
    const { x, z } = toWorld(gx, gz);
    grp.position.set(x, 0, z);
    grp.userData = { gx, gz };

    const winMat = new THREE.MeshBasicMaterial({ color: tod === "day" ? 0xdbeafe : 0xffd166 });
    windowMats.push(winMat);

    // Stone seawall foundation at water level only if ground layer has a block
    if (stack[0]) {
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(CELL * 0.98, 0.7, CELL * 0.98),
        new THREE.MeshLambertMaterial({ color: 0x6c757d })
      );
      base.position.y = 0.2;
      base.userData = { gx, gy: 0, gz };
      grp.add(base);
    }

    const h = stack.length;

    for (let y = 0; y < h; y++) {
      const blk = stack[y];
      if (!blk) continue;
      const pal = PALETTE[blk.colorIdx] || PALETTE[0];
      const cy = 0.55 + y * STORY_H;
      const isFloating = y > 0 && !stack[y - 1];

      if (isFloating || blk.kind === "skycore") {
        addFloatingPropeller(grp, cy, gx + gz + y);
      }

      if (blk.kind === "skycore") {
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.98, 0.6, CELL * 0.98),
          new THREE.MeshLambertMaterial({ color: pal.hex })
        );
        deck.position.y = cy + 0.3;
        deck.userData = { gx, gy: y, gz };
        const rim = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 1.0, 0.14, CELL * 1.0),
          new THREE.MeshBasicMaterial({ color: 0x39c5cf })
        );
        rim.position.y = cy + 0.62;
        rim.userData = { gx, gy: y, gz };
        grp.add(deck, rim);
        for (const [px, pz] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) {
          const pylon = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.85, 0.24),
            new THREE.MeshLambertMaterial({ color: 0xe6edf3 })
          );
          pylon.position.set(px, cy + 1.0, pz);
          pylon.userData = { gx, gy: y, gz };
          grp.add(pylon);
        }
        continue;
      }

      if (blk.kind === "dock" && y === 0) {
        const deck = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.96, 0.45, CELL * 0.96),
          new THREE.MeshLambertMaterial({ color: 0x9c6644 })
        );
        deck.position.y = 0.5;
        deck.userData = { gx, gy: y, gz };
        grp.add(deck);
        for (const px of [-1.5, 1.5]) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.15, 0.15, 1.4, 6),
            new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
          );
          post.position.set(px, 1.0, 1.5);
          grp.add(post);
        }
        // Moored Sailboat if adjacent to open water
        const nEmpty = !hasBlock(gx, 0, gz - 1);
        const sEmpty = !hasBlock(gx, 0, gz + 1);
        const wEmpty = !hasBlock(gx - 1, 0, gz);
        const eEmpty = !hasBlock(gx + 1, 0, gz);
        if (nEmpty || sEmpty || wEmpty || eEmpty) {
          const boat = new THREE.Group();
          const hull = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.45, 2.2),
            new THREE.MeshLambertMaterial({ color: pal.hex })
          );
          const mast = new THREE.Mesh(
            new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6),
            new THREE.MeshLambertMaterial({ color: 0x5c3a21 })
          );
          mast.position.y = 1.2;
          const sail = new THREE.Mesh(
            new THREE.ConeGeometry(0.85, 1.8, 3),
            new THREE.MeshLambertMaterial({ color: 0xffffff })
          );
          sail.position.set(0, 1.3, 0.15);
          boat.add(hull, mast, sail);
          const offX = eEmpty ? 3.2 : wEmpty ? -3.2 : 0;
          const offZ = sEmpty ? 3.2 : nEmpty ? -3.2 : 0;
          boat.position.set(offX, 0.15, offZ);
          grp.add(boat);
          animatedProps.push({ type: "boat", mesh: boat, baseY: 0.15, phase: gx + gz });
        }
        continue;
      }

      if (blk.kind === "plaza") {
        const floor = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.96, 0.55, CELL * 0.96),
          new THREE.MeshLambertMaterial({ color: 0xadb5bd })
        );
        floor.position.y = cy + 0.3;
        floor.userData = { gx, gy: y, gz };
        grp.add(floor);
        // Tree
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.24, 1.3, 6),
          new THREE.MeshLambertMaterial({ color: 0x6b4423 })
        );
        trunk.position.set(-0.9, cy + 1.1, -0.8);
        const leaves = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.95, 0),
          new THREE.MeshLambertMaterial({ color: 0x40916c })
        );
        leaves.position.set(-0.9, cy + 2.1, -0.8);
        grp.add(trunk, leaves);
        // Fountain or Bench
        const fBase = new THREE.Mesh(
          new THREE.CylinderGeometry(0.85, 0.95, 0.45, 10),
          new THREE.MeshLambertMaterial({ color: 0xdee2e6 })
        );
        fBase.position.set(0.7, cy + 0.75, 0.6);
        const fWater = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65, 0.65, 0.5, 10),
          new THREE.MeshBasicMaterial({ color: 0x48cae4 })
        );
        fWater.position.set(0.7, cy + 0.78, 0.6);
        grp.add(fBase, fWater);
        continue;
      }

      if (blk.kind === "bridge") {
        const span = new THREE.Mesh(
          new THREE.BoxGeometry(CELL * 0.98, 0.55, CELL * 0.98),
          new THREE.MeshLambertMaterial({ color: 0x8d99ae })
        );
        span.position.y = cy + STORY_H * 0.4;
        span.userData = { gx, gy: y, gz };
        grp.add(span);
        for (const sx of [-1.7, 1.7]) {
          const rail = new THREE.Mesh(
            new THREE.BoxGeometry(0.2, 0.7, CELL * 0.94),
            new THREE.MeshLambertMaterial({ color: pal.hex })
          );
          rail.position.set(sx, cy + STORY_H * 0.4 + 0.55, 0);
          grp.add(rail);
        }
        continue;
      }

      // House / Lighthouse story body
      const isLighthouse = blk.kind === "lighthouse";
      const bodyColor = isLighthouse ? (y % 2 === 0 ? 0xf8f9fa : 0xd62828) : pal.hex;
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(CELL * 0.92, STORY_H, CELL * 0.92),
        new THREE.MeshLambertMaterial({ color: bodyColor })
      );
      wall.position.y = cy + STORY_H / 2;
      wall.userData = { gx, gy: y, gz };
      grp.add(wall);

      // Windows on exposed sides
      const sides = [
        { exposed: !hasBlock(gx, y, gz - 1), x: 0, z: -CELL * 0.47, ry: 0 },
        { exposed: !hasBlock(gx, y, gz + 1), x: 0, z: CELL * 0.47, ry: 0 },
        { exposed: !hasBlock(gx - 1, y, gz), x: -CELL * 0.47, z: 0, ry: Math.PI / 2 },
        { exposed: !hasBlock(gx + 1, y, gz), x: CELL * 0.47, z: 0, ry: Math.PI / 2 },
      ];
      for (const s of sides) {
        if (!s.exposed) continue;
        for (const wx of [-0.9, 0.9]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.95, 0.1), winMat);
          win.position.set(s.ry === 0 ? wx : s.x, cy + STORY_H * 0.55, s.ry === 0 ? s.z : wx);
          win.rotation.y = s.ry;
          grp.add(win);
          if (y === 0) {
            const box = new THREE.Mesh(
              new THREE.BoxGeometry(0.78, 0.25, 0.24),
              new THREE.MeshLambertMaterial({ color: 0x52b788 })
            );
            box.position.set(s.ry === 0 ? wx : s.x * 1.04, cy + STORY_H * 0.25, s.ry === 0 ? s.z * 1.04 : wx);
            box.rotation.y = s.ry;
            grp.add(box);
          }
        }
      }

      // Top of block/stack: Lighthouse Beacon, Rooftop Garden, Spire, or Pitched Roof
      if (!hasBlock(gx, y + 1, gz)) {
        const topY = cy + STORY_H;
        const surrounded =
          hasBlock(gx, y, gz - 1) &&
          hasBlock(gx, y, gz + 1) &&
          hasBlock(gx - 1, y, gz) &&
          hasBlock(gx + 1, y, gz);
        if (isLighthouse) {
          const lantern = new THREE.Mesh(
            new THREE.CylinderGeometry(1.1, 1.1, 1.4, 10),
            new THREE.MeshBasicMaterial({ color: 0xffe066 })
          );
          lantern.position.y = topY + 0.7;
          const cap = new THREE.Mesh(
            new THREE.ConeGeometry(1.35, 1.4, 10),
            new THREE.MeshLambertMaterial({ color: 0x1d3557 })
          );
          cap.position.y = topY + 2.0;
          const beam = new THREE.Mesh(
            new THREE.ConeGeometry(2.5, 11, 12, 1, true),
            new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.26, side: THREE.DoubleSide })
          );
          beam.rotation.z = Math.PI / 2;
          beam.position.set(5.5, topY + 0.7, 0);
          const pivot = new THREE.Group();
          pivot.add(beam);
          grp.add(lantern, cap, pivot);
          animatedProps.push({ type: "beacon", mesh: pivot, phase: gx });
          beaconMats.push(lantern.material);
        } else if (surrounded) {
          const grass = new THREE.Mesh(
            new THREE.BoxGeometry(CELL * 0.88, 0.2, CELL * 0.88),
            new THREE.MeshLambertMaterial({ color: 0x52b788 })
          );
          grass.position.y = topY + 0.1;
          const tree = new THREE.Mesh(
            new THREE.SphereGeometry(0.95, 8, 8),
            new THREE.MeshLambertMaterial({ color: 0x2d6a4f })
          );
          tree.position.set(0.4, topY + 1.1, -0.3);
          grp.add(grass, tree);
        } else if (h >= 5) {
          const spire = new THREE.Mesh(
            new THREE.ConeGeometry(CELL * 0.56, 3.6, 4),
            new THREE.MeshLambertMaterial({ color: 0x2b2d42 })
          );
          spire.rotation.y = Math.PI / 4;
          spire.position.y = topY + 1.8;
          grp.add(spire);
        } else {
          const roof = new THREE.Mesh(
            new THREE.ConeGeometry(CELL * 0.72, 2.0, 4),
            new THREE.MeshLambertMaterial({ color: h % 2 === 0 ? 0x9b2226 : 0xb5651d })
          );
          roof.rotation.y = Math.PI / 4;
          roof.position.y = topY + 1.0;
          const chim = new THREE.Mesh(
            new THREE.BoxGeometry(0.55, 1.2, 0.55),
            new THREE.MeshLambertMaterial({ color: 0x6c757d })
          );
          chim.position.set(0.85, topY + 1.1, 0.65);
          grp.add(roof, chim);
          smokePuffs.push({ x: x + 0.85, baseY: topY + 1.8, z: z + 0.65, phase: Math.random() * 10 });
        }
      }
    }

    scene.add(grp);
    colMeshes[gz][gx] = grp;
  }

  function rebuildWithNeighbors(gx, gz) {
    animatedProps.length = 0;
    smokePuffs.length = 0;
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) {
        // Only rebuild target + 4 neighbors for speed, or collect props cleanly
      }
    }
    const targets = [[gx, gz], [gx - 1, gz], [gx + 1, gz], [gx, gz - 1], [gx, gz + 1]];
    for (const [tx, tz] of targets) rebuildColumn(tx, tz);
  }

  function rebuildAll() {
    animatedProps.length = 0;
    smokePuffs.length = 0;
    windowMats.length = 0;
    beaconMats.length = 0;
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) rebuildColumn(x, z);
    }
    updateStats();
  }

  function updateStats() {
    let totalBlocks = 0;
    let homes = 0;
    let plazas = 0;
    let docks = 0;
    let towers = 0;
    let gardens = 0;
    let skybases = 0;
    const usedColors = new Set();

    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) {
        const st = columns[z][x];
        if (st.length === 0) continue;
        for (let y = 0; y < st.length; y++) {
          const b = st[y];
          if (!b) continue;
          totalBlocks++;
          usedColors.add(b.colorIdx);
          if (b.kind === "house") homes++;
          else if (b.kind === "plaza") plazas++;
          else if (b.kind === "dock") docks++;
          else if (b.kind === "lighthouse") towers++;
          if (b.kind === "skycore" || (y > 0 && !st[y - 1])) skybases++;
          if (
            !hasBlock(x, y + 1, z) &&
            hasBlock(x, y, z - 1) &&
            hasBlock(x, y, z + 1) &&
            hasBlock(x - 1, y, z) &&
            hasBlock(x + 1, y, z)
          ) {
            gardens++;
          }
        }
      }
    }

    const pop = homes * 4 + towers * 2 + skybases * 2;
    const beauty = Math.min(
      1000,
      Math.round(totalBlocks * 4 + usedColors.size * 28 + plazas * 45 + docks * 35 + towers * 65 + gardens * 55 + skybases * 40)
    );
    const happy = Math.min(100, Math.max(60, 72 + plazas * 4 + gardens * 5 + docks * 2 + Math.min(10, skybases)));

    popEl.textContent = String(pop);
    homesEl.textContent = String(homes);
    beautyEl.textContent = String(beauty);
    happyEl.textContent = `${happy}%`;
    blocksEl.textContent = String(totalBlocks);
  }

  function generateSampleTown() {
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) columns[z][x] = [];
    }
    const center = Math.floor(SIZE / 2);
    for (let z = center - 4; z <= center + 4; z++) {
      for (let x = center - 4; x <= center + 4; x++) {
        const d = Math.hypot(x - center, z - center);
        if (d > 4.6) continue;
        if (x === center && z === center) {
          columns[z][x].push({ colorIdx: 1, kind: "plaza" });
          continue;
        }
        if (d > 3.6 && Math.random() < 0.45) {
          columns[z][x].push({ colorIdx: Math.floor(Math.random() * PALETTE.length), kind: "dock" });
          continue;
        }
        const stories = d < 1.8 ? 3 + Math.floor(Math.random() * 3) : 1 + Math.floor(Math.random() * 2);
        const col = Math.floor(Math.random() * PALETTE.length);
        for (let s = 0; s < stories; s++) columns[z][x].push({ colorIdx: col, kind: "house" });
      }
    }
    // Coastal Lighthouse
    for (let s = 0; s < 5; s++) columns[center - 4][center + 4].push({ colorIdx: 0, kind: "lighthouse" });
    rebuildAll();
  }

  // Seagulls & Smoke Particle Meshes
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 1.1, 3),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    g.rotation.x = Math.PI / 2;
    scene.add(g);
    seagulls.push({ mesh: g, rad: 18 + Math.random() * 24, spd: 0.25 + Math.random() * 0.2, ang: Math.random() * Math.PI * 2, h: 16 + Math.random() * 10 });
  }
  const smokeMeshes = [];
  for (let i = 0; i < 12; i++) {
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(0.32, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xe9ecef, transparent: true, opacity: 0.45 })
    );
    scene.add(m);
    smokeMeshes.push(m);
  }

  // UI Rendering
  function renderPalette() {
    paletteEl.innerHTML = "";
    PALETTE.forEach((p, idx) => {
      const sw = document.createElement("button");
      sw.type = "button";
      sw.title = p.name;
      sw.style.cssText = `width:28px;height:28px;border-radius:6px;background:${p.css};border:${idx === activeColorIdx ? "3px solid #ffffff" : "1px solid #30363d"};cursor:pointer;`;
      sw.onclick = () => {
        activeColorIdx = idx;
        renderPalette();
      };
      paletteEl.appendChild(sw);
    });
  }

  function renderToolbar() {
    toolbarEl.innerHTML = "";
    for (const t of TOOLS) {
      const btn = document.createElement("button");
      btn.type = "button";
      const active = activeTool === t.id;
      btn.style.cssText = `padding:6px 10px;border-radius:8px;border:2px solid ${active ? "#39c5cf" : "#30363d"};background:${active ? "rgba(57,197,207,0.18)" : "#161b22"};color:#e6edf3;cursor:pointer;white-space:nowrap;font-size:12px;font-weight:700;`;
      btn.textContent = t.label;
      btn.title = t.desc;
      btn.onclick = () => {
        activeTool = t.id;
        renderToolbar();
      };
      toolbarEl.appendChild(btn);
    }
  }

  function inspectPlot(gx, gz) {
    if (!inBounds(gx, gz) || columns[gz][gx].length === 0) {
      inspectorEl.classList.add("hidden");
      return;
    }
    const st = columns[gz][gx];
    const topIdx = st.findLastIndex(Boolean);
    if (topIdx === -1) {
      inspectorEl.classList.add("hidden");
      return;
    }
    const top = st[topIdx];
    const isFloating = st.some((b, i) => b && i > 0 && !st[i - 1]);
    const pal = PALETTE[top.colorIdx] || PALETTE[0];
    const label =
      top.kind === "skycore" ? "Anti-Gravity Skybase Deck" :
      isFloating ? "Floating Skybase Structure" :
      top.kind === "lighthouse" ? "Coastal Lighthouse" :
      top.kind === "plaza" ? "Town Plaza & Fountain" :
      top.kind === "dock" ? "Harbor Pier & Boat" :
      top.kind === "bridge" ? "Arched Water Bridge" :
      st.length >= 5 ? "Grand Spire Tower" :
      st.length >= 3 ? "Townhouse Apartments" : "Seaside Cottage";

    inspectorEl.classList.remove("hidden");
    inspectorEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <strong style="color:#39c5cf;font-size:13px;">${label}</strong>
        <button id="ts-insp-close" style="background:none;border:none;color:#8b949e;cursor:pointer;">✕</button>
      </div>
      <div style="color:#c9d1d9;line-height:1.5;">
        <div>Plot: <strong>(${gx}, ${gz})</strong></div>
        <div>Stories: <strong>${st.length} / ${MAX_H}</strong></div>
        <div>Primary Color: <strong style="color:${pal.css};">${pal.name}</strong></div>
        <div>Residents: <strong>${top.kind === "house" ? st.length * 4 : top.kind === "lighthouse" ? 2 : 0}</strong></div>
      </div>
    `;
    document.getElementById("ts-insp-close").onclick = () => inspectorEl.classList.add("hidden");
  }

  renderPalette();
  renderToolbar();

  // Load saved town or generate starter island town
  let loaded = false;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === SIZE) {
        for (let z = 0; z < SIZE; z++) {
          for (let x = 0; x < SIZE; x++) columns[z][x] = parsed[z][x] || [];
        }
        rebuildAll();
        loaded = true;
      }
    }
  } catch {}
  if (!loaded) generateSampleTown();

  // Time of Day Controls
  root.querySelectorAll("[data-tod]").forEach((btn) => {
    btn.onclick = () => {
      tod = btn.dataset.tod;
      root.querySelectorAll("[data-tod]").forEach((b) => b.classList.toggle("active", b.dataset.tod === tod));
      if (tod === "day") {
        scene.background.setHex(0x87ceeb);
        scene.fog.color.setHex(0x87ceeb);
        sunLight.intensity = 0.95;
        sunLight.color.setHex(0xfff5e4);
        hemiLight.intensity = 0.85;
      } else if (tod === "sunset") {
        scene.background.setHex(0xf4a261);
        scene.fog.color.setHex(0xf4a261);
        sunLight.intensity = 0.8;
        sunLight.color.setHex(0xff9f1c);
        hemiLight.intensity = 0.55;
      } else {
        scene.background.setHex(0x0b132b);
        scene.fog.color.setHex(0x0b132b);
        sunLight.intensity = 0.25;
        sunLight.color.setHex(0x8ecae6);
        hemiLight.intensity = 0.32;
      }
      for (const m of windowMats) m.color.setHex(tod === "day" ? 0xdbeafe : 0xffd166);
    };
  });

  walkBtn.onclick = () => {
    walkMode = !walkMode;
    walkBtn.classList.toggle("active", walkMode);
    if (walkMode) {
      walker.x = orbit.targetX;
      walker.z = orbit.targetZ + 12;
      walker.y = 4;
      renderer.domElement.requestPointerLock?.();
      hintEl.textContent = "WALK MODE: WASD Move • Mouse Look • Space Jump • Click Walk or Esc to Exit";
    } else {
      if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
      hintEl.textContent = "Left-Click: Place/Use Tool • Right-Click: Remove • Right-Drag / WASD: Orbit/Pan • Scroll: Zoom";
    }
  };
  document.getElementById("ts-gen-btn").onclick = () => {
    generateSampleTown();
    sfx.chestOpen();
    sendTownEdit({ op: "replace", cols: columns });
  };
  document.getElementById("ts-save-btn").onclick = () => {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(columns));
      sfx.pickup();
    } catch {}
  };
  document.getElementById("ts-clear-btn").onclick = () => {
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) columns[z][x] = [];
    }
    rebuildAll();
    sendTownEdit({ op: "clear" });
  };

  // Raycasting & Input
  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  const keys = {};
  let draggingOrbit = false;
  let downX = 0;
  let downY = 0;

  let walkerOnGround = false;
  const onKeyDown = (e) => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === "[" && !walkMode) setBuildLayer(buildLayer - 1);
    if (e.key === "]" && !walkMode) setBuildLayer(buildLayer + 1);
    if (e.key === " " && walkMode && walkerOnGround) {
      walker.vy = 12;
      walkerOnGround = false;
    }
  };
  const onKeyUp = (e) => {
    keys[e.key.toLowerCase()] = false;
  };
  const onMouseDown = (e) => {
    if (walkMode) {
      if (document.pointerLockElement !== renderer.domElement) renderer.domElement.requestPointerLock?.();
      return;
    }
    downX = e.clientX;
    downY = e.clientY;
    if (e.button === 2 || e.button === 1) draggingOrbit = true;
  };
  const onMouseMove = (e) => {
    if (walkMode) {
      if (document.pointerLockElement === renderer.domElement) {
        walker.yaw -= e.movementX * 0.0024;
        walker.pitch = Math.max(-0.8, Math.min(0.6, walker.pitch - e.movementY * 0.002));
      }
      return;
    }
    if (draggingOrbit) {
      orbit.yaw -= e.movementX * 0.006;
      orbit.pitch = Math.max(0.22, Math.min(1.35, orbit.pitch + e.movementY * 0.005));
    }
  };
  const onMouseUp = (e) => {
    if (walkMode) return;
    if (e.button === 2 || e.button === 1) draggingOrbit = false;
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    if (moved > 6) return;

    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);

    const targets = [...colMeshes.flat().filter(Boolean), clickPlane];
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length === 0) return;

    let gx = -1;
    let gy = buildLayer;
    let gz = -1;
    let hitExistingBlock = false;
    const hit = hits[0];
    let obj = hit.object;
    while (obj && obj.userData?.gx === undefined) obj = obj.parent;
    if (obj && obj.userData?.gx !== undefined) {
      gx = obj.userData.gx;
      gz = obj.userData.gz;
      gy = obj.userData.gy !== undefined ? obj.userData.gy : Math.max(0, columns[gz][gx].findLastIndex(Boolean));
      hitExistingBlock = true;
    } else {
      const g = toGrid(hit.point.x, hit.point.z);
      gx = g.gx;
      gz = g.gz;
      gy = buildLayer;
    }
    if (!inBounds(gx, gz)) return;

    if (e.button === 2 || activeTool === "erase") {
      if (hitExistingBlock && columns[gz][gx][gy]) {
        columns[gz][gx][gy] = null;
        trimColumn(gx, gz);
        rebuildWithNeighbors(gx, gz);
        updateStats();
        sfx.hit();
        sendTownEdit({ op: "erase", gx, gy, gz });
      } else if (columns[gz][gx].length > 0) {
        const topIdx = columns[gz][gx].findLastIndex(Boolean);
        if (topIdx !== -1) {
          columns[gz][gx][topIdx] = null;
          trimColumn(gx, gz);
          rebuildWithNeighbors(gx, gz);
          updateStats();
          sfx.hit();
          sendTownEdit({ op: "erase", gx, gy: topIdx, gz });
        }
      }
      return;
    }
    if (e.button !== 0) return;

    if (activeTool === "inspect") {
      inspectPlot(gx, gz);
      return;
    }
    if (activeTool === "paint") {
      const st = columns[gz][gx];
      if (hitExistingBlock && st[gy]) {
        st[gy].colorIdx = activeColorIdx;
        rebuildWithNeighbors(gx, gz);
        updateStats();
        sfx.pickup();
        sendTownEdit({ op: "paint", gx, gy, gz, colorIdx: activeColorIdx });
      } else {
        const topIdx = st.findLastIndex(Boolean);
        if (topIdx !== -1) {
          st[topIdx].colorIdx = activeColorIdx;
          rebuildWithNeighbors(gx, gz);
          updateStats();
          sfx.pickup();
          sendTownEdit({ op: "paint", gx, gy: topIdx, gz, colorIdx: activeColorIdx });
        }
      }
      return;
    }

    // Place block: if clicking an existing block face, place adjacent to that face (supports sideways skybases!)
    let tx = gx;
    let ty = gy;
    let tz = gz;
    if (hitExistingBlock && hit.face) {
      const n = hit.face.normal.clone();
      if (hit.object?.matrixWorld) {
        const normalMatrix = new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld);
        n.applyMatrix3(normalMatrix).normalize();
      }
      const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z);
      if (ay >= ax && ay >= az) {
        ty = gy + (n.y >= 0 ? 1 : -1);
      } else if (ax >= az) {
        tx = gx + (n.x >= 0 ? 1 : -1);
      } else {
        tz = gz + (n.z >= 0 ? 1 : -1);
      }
    }
    if (!inBounds(tx, tz) || ty < 0 || ty >= MAX_H) return;
    while (columns[tz][tx].length <= ty) columns[tz][tx].push(null);
    if (!columns[tz][tx][ty]) {
      columns[tz][tx][ty] = { colorIdx: activeColorIdx, kind: activeTool };
      rebuildWithNeighbors(tx, tz);
      updateStats();
      sfx.pickup();
      sendTownEdit({ op: "place", gx: tx, gy: ty, gz: tz, colorIdx: activeColorIdx, kind: activeTool });
    }
  };
  const onWheel = (e) => {
    if (walkMode) return;
    orbit.dist = Math.max(16, Math.min(115, orbit.dist + e.deltaY * 0.04));
  };
  const onContextMenu = (e) => e.preventDefault();
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  renderer.domElement.addEventListener("mousedown", onMouseDown);
  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("mouseup", onMouseUp);
  renderer.domElement.addEventListener("wheel", onWheel, { passive: true });
  renderer.domElement.addEventListener("contextmenu", onContextMenu);
  window.addEventListener("resize", onResize);

  const tsSync = createPartyPlayerSync("town");
  const tsRemoteMeshes = new Map();
  const roomCtx = getRoomContext();
  const townChan = roomCtx && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(`eb_town_world_${roomCtx.roomId}`) : null;
  let townVer = 1;
  let lastAppliedVer = 0;

  function applyRemoteTownState(cols, ver) {
    if (!Array.isArray(cols) || cols.length !== SIZE) return;
    if (typeof ver === "number" && ver <= lastAppliedVer) return;
    if (typeof ver === "number") lastAppliedVer = ver;
    for (let z = 0; z < SIZE; z++) {
      for (let x = 0; x < SIZE; x++) columns[z][x] = Array.isArray(cols[z]?.[x]) ? cols[z][x] : [];
    }
    rebuildAll();
  }

  function applyTownEdit(act) {
    if (!act || !act.op) return;
    if (act.op === "clear") {
      for (let z = 0; z < SIZE; z++) {
        for (let x = 0; x < SIZE; x++) columns[z][x] = [];
      }
      rebuildAll();
    } else if (act.op === "replace" && Array.isArray(act.cols)) {
      for (let z = 0; z < SIZE; z++) {
        for (let x = 0; x < SIZE; x++) columns[z][x] = Array.isArray(act.cols[z]?.[x]) ? act.cols[z][x] : [];
      }
      rebuildAll();
    } else if (inBounds(act.gx, act.gz) && act.gy >= 0 && act.gy < MAX_H) {
      const { gx, gy, gz } = act;
      if (act.op === "place") {
        while (columns[gz][gx].length <= gy) columns[gz][gx].push(null);
        columns[gz][gx][gy] = { colorIdx: act.colorIdx || 0, kind: act.kind || "house" };
        rebuildWithNeighbors(gx, gz);
        updateStats();
      } else if (act.op === "erase") {
        if (columns[gz][gx][gy]) {
          columns[gz][gx][gy] = null;
          trimColumn(gx, gz);
          rebuildWithNeighbors(gx, gz);
          updateStats();
        }
      } else if (act.op === "paint" && columns[gz][gx][gy]) {
        columns[gz][gx][gy].colorIdx = act.colorIdx || 0;
        rebuildWithNeighbors(gx, gz);
        updateStats();
      }
    }
  }

  function broadcastTownState() {
    if (!roomCtx || !roomCtx.isHost) return;
    townVer++;
    lastAppliedVer = townVer;
    const payload = { townCols: columns, townVer };
    if (townChan) {
      try { townChan.postMessage({ type: "tstate", ...payload }); } catch {}
    }
    fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "state", state: payload }),
    }).catch(() => {});
  }

  function sendTownEdit(act) {
    if (!roomCtx) return;
    if (roomCtx.isHost) {
      broadcastTownState();
    } else {
      if (townChan) {
        try { townChan.postMessage({ type: "tact", act }); } catch {}
      }
      fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "action", action: act }),
      }).catch(() => {});
    }
  }

  if (townChan) {
    townChan.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || !roomCtx) return;
      if (msg.type === "tstate" && !roomCtx.isHost) {
        applyRemoteTownState(msg.townCols, msg.townVer);
      } else if (msg.type === "tact" && roomCtx.isHost && msg.act) {
        applyTownEdit(msg.act);
        broadcastTownState();
      }
    };
  }

  let townSyncInterval = null;
  if (roomCtx) {
    if (roomCtx.isHost) broadcastTownState();
    townSyncInterval = setInterval(async () => {
      if (!running) return;
      try {
        const res = await fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}${roomCtx.isHost ? "&consume=1" : ""}`);
        if (!res.ok) return;
        const data = await res.json();
        if (roomCtx.isHost && Array.isArray(data.room?.actions) && data.room.actions.length > 0) {
          for (const act of data.room.actions) applyTownEdit(act);
          broadcastTownState();
        } else if (!roomCtx.isHost && data.room?.state?.townCols) {
          applyRemoteTownState(data.room.state.townCols, data.room.state.townVer);
        }
      } catch {}
    }, 450);
  }

  function makeTsNameSprite(text) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 64;
    const g = c.getContext("2d");
    g.fillStyle = "rgba(13, 17, 23, 0.78)";
    g.beginPath();
    g.roundRect(12, 10, 232, 44, 14);
    g.fill();
    g.strokeStyle = "#39c5cf";
    g.lineWidth = 3;
    g.stroke();
    g.fillStyle = "#ffffff";
    g.font = "bold 26px system-ui, sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(String(text || "Builder").slice(0, 16), 128, 33);
    const tex = new THREE.CanvasTexture(c);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sp.scale.set(4.5, 1.15, 1);
    sp.position.set(0, 3.8, 0);
    return sp;
  }

  let cleanedUp = false;
  function cleanup(silent = false) {
    if (cleanedUp) return;
    cleanedUp = true;
    running = false;
    tsSync.destroy();
    if (townSyncInterval) clearInterval(townSyncInterval);
    if (townChan) townChan.close();
    if (document.pointerLockElement === renderer.domElement) document.exitPointerLock?.();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("mouseup", onMouseUp);
    window.removeEventListener("resize", onResize);
    renderer.dispose();
    root.classList.add("hidden");
    root.innerHTML = "";
    if (canvas2d) canvas2d.classList.remove("hidden");
    if (!silent) onBackToMenu();
  }
  document.getElementById("ts-exit-btn").onclick = () => cleanup(false);

  let prev = performance.now();
  function animate(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    if (walkMode) {
      const fwd = (keys["w"] ? 1 : 0) - (keys["s"] ? 1 : 0);
      const str = (keys["d"] ? 1 : 0) - (keys["a"] ? 1 : 0);
      const canWalkAt = (wx, wz, wy) => {
        const g = toGrid(wx, wz);
        if (!inBounds(g.gx, g.gz)) return true;
        const st = columns[g.gz][g.gx];
        for (let y = 0; y < st.length; y++) {
          const b = st[y];
          if (!b) continue;
          if (b.kind === "plaza" || b.kind === "dock" || b.kind === "bridge" || b.kind === "skycore") continue;
          const bBot = 0.55 + y * STORY_H;
          const bTop = bBot + STORY_H;
          if (wy - 1.4 < bTop && wy + 0.4 > bBot) return false;
        }
        return true;
      };
      if (fwd || str) {
        const l = Math.hypot(fwd, str);
        const spd = 16 * dt;
        const nx = walker.x + ((-Math.sin(walker.yaw) * fwd + Math.cos(walker.yaw) * str) / l) * spd;
        const nz = walker.z + ((-Math.cos(walker.yaw) * fwd - Math.sin(walker.yaw) * str) / l) * spd;
        if (canWalkAt(nx, walker.z, walker.y)) walker.x = nx;
        if (canWalkAt(walker.x, nz, walker.y)) walker.z = nz;
      }
      walker.vy -= 26 * dt;
      walker.y += walker.vy * dt;
      const g = toGrid(walker.x, walker.z);
      let floorY = 2.2;
      if (inBounds(g.gx, g.gz)) {
        const st = columns[g.gz][g.gx];
        for (let y = 0; y < st.length; y++) {
          const b = st[y];
          if (!b) continue;
          const cy = 0.55 + y * STORY_H;
          const surf =
            b.kind === "skycore" ? cy + 0.7 + 1.6 :
            (b.kind === "plaza" || b.kind === "dock" || b.kind === "bridge") ? cy + 0.7 + 1.5 :
            cy + STORY_H + 1.6;
          if (surf <= walker.y + 1.8 && surf > floorY) floorY = surf;
        }
      }
      if (walker.y <= floorY) {
        walker.y = floorY;
        walker.vy = 0;
        walkerOnGround = true;
      } else {
        walkerOnGround = false;
      }
      camera.position.set(walker.x, walker.y, walker.z);
      camera.lookAt(
        walker.x - Math.sin(walker.yaw) * 10,
        walker.y + Math.sin(walker.pitch) * 10,
        walker.z - Math.cos(walker.yaw) * 10
      );
    } else {
      const panSpd = 28 * dt;
      if (keys["w"] || keys["arrowup"]) {
        orbit.targetX -= Math.sin(orbit.yaw) * panSpd;
        orbit.targetZ -= Math.cos(orbit.yaw) * panSpd;
      }
      if (keys["s"] || keys["arrowdown"]) {
        orbit.targetX += Math.sin(orbit.yaw) * panSpd;
        orbit.targetZ += Math.cos(orbit.yaw) * panSpd;
      }
      if (keys["a"] || keys["arrowleft"]) {
        orbit.targetX -= Math.cos(orbit.yaw) * panSpd;
        orbit.targetZ += Math.sin(orbit.yaw) * panSpd;
      }
      if (keys["d"] || keys["arrowright"]) {
        orbit.targetX += Math.cos(orbit.yaw) * panSpd;
        orbit.targetZ -= Math.sin(orbit.yaw) * panSpd;
      }
      camera.position.set(
        orbit.targetX + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist,
        Math.sin(orbit.pitch) * orbit.dist,
        orbit.targetZ + Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist
      );
      camera.lookAt(orbit.targetX, 2, orbit.targetZ);
    }

    // Animate sailboats, lighthouse beacons, seagulls, & chimney smoke
    const t = now * 0.001;
    for (const p of animatedProps) {
      if (p.type === "boat") {
        p.mesh.position.y = p.baseY + Math.sin(t * 2 + p.phase) * 0.14;
        p.mesh.rotation.z = Math.sin(t * 1.5 + p.phase) * 0.08;
      } else if (p.type === "beacon") {
        p.mesh.rotation.y += dt * 1.6;
      } else if (p.type === "propeller") {
        p.mesh.rotation.y += dt * 7.5;
      }
    }
    for (const sg of seagulls) {
      sg.ang += sg.spd * dt;
      sg.mesh.position.set(Math.cos(sg.ang) * sg.rad, sg.h + Math.sin(t * 3 + sg.ang) * 0.8, Math.sin(sg.ang) * sg.rad);
      sg.mesh.rotation.y = -sg.ang;
    }
    for (let i = 0; i < smokeMeshes.length; i++) {
      const m = smokeMeshes[i];
      if (smokePuffs.length === 0) {
        m.visible = false;
      } else {
        const src = smokePuffs[i % smokePuffs.length];
        m.visible = true;
        const cycle = (t * 0.7 + src.phase + i * 0.3) % 1;
        m.position.set(src.x + Math.sin(cycle * 4) * 0.3, src.baseY + cycle * 4.5, src.z);
        m.scale.setScalar(0.6 + cycle * 1.1);
        m.material.opacity = (1 - cycle) * 0.45;
      }
    }

    const px = walkMode ? walker.x : camera.position.x;
    const py = walkMode ? walker.y : camera.position.y;
    const pz = walkMode ? walker.z : camera.position.z;
    tsSync.sendState({ x: px, y: py, z: pz, yaw: walkMode ? walker.yaw : 0 });
    const activeTsIds = new Set();
    for (const rp of tsSync.getRemotePlayers()) {
      if (!Number.isFinite(rp.x) || !Number.isFinite(rp.z)) continue;
      activeTsIds.add(rp.id);
      let entry = tsRemoteMeshes.get(rp.id);
      if (!entry) {
        const grp = new THREE.Group();
        const body = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.75, 1.3, 4, 8),
          new THREE.MeshStandardMaterial({ color: 0x39c5cf, emissive: 0x0e4429, emissiveIntensity: 0.45 })
        );
        body.position.y = 1.4;
        grp.add(body);
        grp.add(makeTsNameSprite(rp.name));
        scene.add(grp);
        entry = { grp };
        tsRemoteMeshes.set(rp.id, entry);
      }
      entry.grp.position.set(rp.x, Number.isFinite(rp.y) ? rp.y : 0, rp.z);
      entry.grp.rotation.y = Number.isFinite(rp.yaw) ? rp.yaw : 0;
    }
    for (const [id, entry] of tsRemoteMeshes.entries()) {
      if (!activeTsIds.has(id)) {
        scene.remove(entry.grp);
        tsRemoteMeshes.delete(id);
      }
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
  return () => cleanup(true);
}
