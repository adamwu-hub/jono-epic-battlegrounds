import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { createPartyPlayerSync } from "./lobby.js";

const GD_PUBLISHED_KEY = "eb_gd_published_v1";
const GRID = 36; // 1 GD block = 36px (1x speed = 374px/s = 10.39 blocks/s; jump = 2.1 blocks high, 3.6 blocks far)

const GD_LEVELS = [
  { id: 1, name: "Stereo Madness", diff: "Easy", bg: "#0d2b6b", ground: "#071840", accent: "#58a6ff", speed: 374, length: 6120 },
  { id: 2, name: "Back On Track", diff: "Easy", bg: "#2b125c", ground: "#170838", accent: "#d2a8ff", speed: 374, length: 6480 },
  { id: 3, name: "Polargeist", diff: "Normal", bg: "#0f4739", ground: "#06261e", accent: "#3fb950", speed: 374, length: 6840 },
  { id: 4, name: "Dry Out", diff: "Normal", bg: "#5e2d0c", ground: "#361804", accent: "#ffa657", speed: 374, length: 7200 },
  { id: 5, name: "Base After Base", diff: "Hard", bg: "#1c2d4a", ground: "#0d1626", accent: "#79c0ff", speed: 374, length: 7560 },
  { id: 6, name: "Can't Let Go", diff: "Hard", bg: "#4a1238", ground: "#29071e", accent: "#ff7b72", speed: 374, length: 7920 },
  { id: 7, name: "Jumper", diff: "Harder", bg: "#4a0e0e", ground: "#290505", accent: "#f2cc60", speed: 374, length: 8280 },
];

// Redone on a strict 36px (1-block) grid calibrated to 3.6-block (130px) jump distance & 2.1-block (77px) jump height
function buildLevelObjects(lvl) {
  if (Array.isArray(lvl.customObjects)) {
    return lvl.customObjects.map((o) => ({ ...o, used: false }));
  }

  const objs = [];
  const spike = (bx, by = 0, flipped = false) =>
    objs.push({ type: "spike", x: bx * GRID, y: by * GRID, size: GRID, flipped });
  const spikes = (bx, count, by = 0, flipped = false) => {
    for (let i = 0; i < count; i++) spike(bx + i, by, flipped);
  };
  const block = (bx, by, bw = 1, bh = 1) =>
    objs.push({ type: "block", x: bx * GRID, y: by * GRID, w: bw * GRID, h: bh * GRID });
  const pad = (bx, by = 0) =>
    objs.push({ type: "pad", x: bx * GRID, y: by * GRID, w: GRID, h: 12 });
  const orb = (bx, by) =>
    objs.push({ type: "orb", x: bx * GRID + GRID / 2, y: by * GRID + GRID / 2, radius: 16, used: false });
  const portal = (type, bx) =>
    objs.push({ type, x: bx * GRID, y: 0 });

  if (lvl.id === 1) {
    // Stereo Madness: 1-block spikes, 1-block stairs (gap 2 blocks), ship corridor, iconic triple spike
    spike(13);
    spike(21);
    spikes(29, 2);
    block(38, 0, 2, 1);
    block(43, 1, 2, 1);
    block(48, 2, 3, 1);
    spikes(56, 2);
    block(64, 0, 5, 1);
    spike(66, 1);
    portal("portal_ship", 76);
    for (let bx = 84; bx < 120; bx += 9) {
      const h = 2 + ((bx / 9) % 2) * 2;
      block(bx, 0, 2, h);
      block(bx, h + 4, 2, 6);
    }
    portal("portal_cube", 126);
    spikes(134, 2);
    block(142, 0, 3, 1);
    block(147, 1, 3, 1);
    spikes(156, 3); // Classic triple spike (3 blocks = 108px)
    spikes(164, 2);
  } else if (lvl.id === 2) {
    // Back On Track: yellow pads launching onto 2-3 block high platforms
    pad(13);
    block(17, 2, 4, 1);
    pad(25);
    block(29, 3, 4, 1);
    spike(38);
    pad(44);
    block(48, 2, 5, 1);
    spike(50, 3);
    spikes(58, 2);
    pad(65);
    portal("portal_ship", 74);
    for (let bx = 82; bx < 124; bx += 8) {
      const h = 2 + (bx % 3);
      block(bx, 0, 2, h);
      block(bx, h + 4, 2, 6);
    }
    portal("portal_cube", 130);
    pad(137);
    block(141, 2, 4, 1);
    spikes(150, 2);
    pad(159);
    block(163, 2, 5, 1);
  } else if (lvl.id === 3) {
    // Polargeist: Yellow Jump Orbs over 3-spike gaps
    spike(13);
    orb(21, 2);
    spikes(20, 3);
    block(28, 0, 3, 1);
    orb(35, 2);
    spikes(34, 3);
    block(41, 1, 4, 1);
    pad(49);
    orb(54, 4);
    spikes(53, 3);
    block(61, 2, 4, 1);
    portal("portal_ship", 74);
    for (let bx = 82; bx < 130; bx += 8) {
      const h = 2 + ((bx * 3) % 4);
      block(bx, 0, 2, h);
      block(bx, h + 4, 2, 6);
    }
    portal("portal_cube", 137);
    orb(145, 2);
    spikes(144, 3);
    block(152, 1, 4, 1);
    orb(160, 2);
    spikes(159, 3);
    spikes(172, 2);
  } else if (lvl.id === 4) {
    // Dry Out: Upside-down gravity portals with ceiling blocks & downward spikes
    spikes(13, 2);
    block(21, 0, 3, 1);
    orb(28, 2);
    spikes(27, 3);
    portal("portal_grav_up", 38);
    block(46, 9, 4, 1);
    spike(54, 9, true);
    block(60, 9, 4, 1);
    orb(68, 7);
    portal("portal_grav_down", 78);
    portal("portal_ship", 88);
    for (let bx = 96; bx < 142; bx += 8) {
      const h = 2 + ((bx * 5) % 4);
      block(bx, 0, 2, h);
      block(bx, h + 4, 2, 6);
    }
    portal("portal_cube", 149);
    spikes(157, 3);
    pad(165);
    block(169, 2, 5, 1);
    spikes(180, 3);
  } else {
    // Levels 5-7 (Base After Base, Can't Let Go, Jumper): grid-aligned combos
    const maxBx = Math.floor(lvl.length / GRID) - 10;
    const shipStart = Math.floor(maxBx * 0.48);
    const shipEnd = Math.floor(maxBx * 0.74);
    const gravUpBx = Math.floor(maxBx * 0.24);
    const gravDownBx = Math.floor(maxBx * 0.42);

    portal("portal_ship", shipStart);
    portal("portal_cube", shipEnd);
    if (lvl.id >= 6) {
      portal("portal_grav_up", gravUpBx);
      portal("portal_grav_down", gravDownBx);
    }

    let bx = 13;
    let i = 0;
    while (bx < maxBx) {
      if (Math.abs(bx - shipStart) < 5 || Math.abs(bx - shipEnd) < 5) {
        bx += 5;
        continue;
      }
      if (bx > shipStart && bx < shipEnd) {
        const h = 2 + ((i * 3) % 4);
        block(bx, 0, 2, h);
        block(bx, h + 4, 2, 6);
        bx += 7;
      } else {
        const flipped = lvl.id >= 6 && bx > gravUpBx && bx < gravDownBx;
        if (flipped) {
          block(bx, 9, 3, 1);
          spike(bx + 5, 9, true);
          bx += 9;
        } else if (i % 3 === 0) {
          spikes(bx, lvl.id >= 6 ? 3 : 2);
          bx += 8;
        } else if (i % 3 === 1) {
          orb(bx + 1, 2);
          spikes(bx, 3);
          bx += 9;
        } else {
          pad(bx);
          block(bx + 4, 2, 4, 1);
          bx += 11;
        }
      }
      i++;
    }
  }
  return objs;
}

function loadPublishedLevels() {
  try {
    const raw = localStorage.getItem(GD_PUBLISHED_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  const starter = [
    {
      id: "pub_sample_1",
      name: "Neon Hop (Sample)",
      author: "BuilderBot",
      diff: "Normal",
      bg: "#122a44",
      ground: "#081424",
      accent: "#58a6ff",
      speed: 374,
      length: 2880,
      customObjects: [
        { type: "spike", x: 12 * 36, y: 0, size: 36 },
        { type: "block", x: 18 * 36, y: 0, w: 36, h: 36 },
        { type: "block", x: 22 * 36, y: 36, w: 36, h: 36 },
        { type: "pad", x: 28 * 36, y: 0, w: 36, h: 12 },
        { type: "block", x: 32 * 36, y: 72, w: 108, h: 36 },
        { type: "orb", x: 40 * 36 + 18, y: 72 + 18, radius: 16, used: false },
        { type: "spike", x: 39 * 36, y: 0, size: 36 },
        { type: "spike", x: 40 * 36, y: 0, size: 36 },
        { type: "spike", x: 41 * 36, y: 0, size: 36 },
        { type: "portal_ship", x: 48 * 36, y: 0 },
        { type: "block", x: 56 * 36, y: 0, w: 36, h: 108 },
        { type: "block", x: 56 * 36, y: 252, w: 36, h: 108 },
        { type: "portal_cube", x: 66 * 36, y: 0 },
      ],
    },
  ];
  localStorage.setItem(GD_PUBLISHED_KEY, JSON.stringify(starter));
  return starter;
}

function savePublishedLevels(list) {
  localStorage.setItem(GD_PUBLISHED_KEY, JSON.stringify(list));
}

export function startGeometryDash({ onBackToMenu }) {
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const hud = document.getElementById("hud");
  const gdModal = document.getElementById("gd-select-modal");
  const gdLevelList = document.getElementById("gd-level-list");
  const gdCancelBtn = document.getElementById("gd-cancel-btn");
  const gdTabOfficial = document.getElementById("gd-tab-official");
  const gdTabPublished = document.getElementById("gd-tab-published");
  const gdTabBuild = document.getElementById("gd-tab-build");
  const gdSearchWrap = document.getElementById("gd-search-wrap");
  const gdSearchInput = document.getElementById("gd-search-input");

  const gdHud = document.getElementById("gd-hud");
  const gdTitle = document.getElementById("gd-title");
  const gdPct = document.getElementById("gd-pct");
  const gdAttemptEl = document.getElementById("gd-attempt");
  const gdBarFill = document.getElementById("gd-bar-fill");
  const gdExitBtn = document.getElementById("gd-exit-btn");

  const edHud = document.getElementById("gd-editor-hud");
  const edPosEl = document.getElementById("gd-ed-pos");
  const edLeftBtn = document.getElementById("gd-ed-left-btn");
  const edRightBtn = document.getElementById("gd-ed-right-btn");
  const edClearBtn = document.getElementById("gd-ed-clear-btn");
  const edTestBtn = document.getElementById("gd-ed-test-btn");
  const edPublishBtn = document.getElementById("gd-ed-publish-btn");
  const edExitBtn = document.getElementById("gd-ed-exit-btn");
  const edToolsEl = document.getElementById("gd-ed-tools");

  const pubModal = document.getElementById("gd-publish-modal");
  const pubNameInput = document.getElementById("gd-pub-name");
  const pubAuthorInput = document.getElementById("gd-pub-author");
  const pubDiffSelect = document.getElementById("gd-pub-diff");
  const pubConfirmBtn = document.getElementById("gd-pub-confirm");
  const pubCancelBtn = document.getElementById("gd-pub-cancel");

  hud.classList.add("hidden");
  canvas.classList.remove("hidden");

  let activeCleanup = null;
  let activeTab = "official";
  let draftObjects = [];

  function renderLevelModal() {
    gdLevelList.innerHTML = "";
    gdTabOfficial.classList.toggle("active", activeTab === "official");
    gdTabPublished.classList.toggle("active", activeTab === "published");

    if (activeTab === "official") {
      gdSearchWrap.classList.add("hidden");
      for (const lvl of GD_LEVELS) {
        const btn = document.createElement("button");
        btn.className = "tele-btn";
        btn.style.borderColor = lvl.accent;
        btn.textContent = `${lvl.id}. ${lvl.name} (${lvl.diff})`;
        btn.onclick = () => {
          gdModal.classList.add("hidden");
          activeCleanup = runLevel(lvl, showLevelSelect);
        };
        gdLevelList.appendChild(btn);
      }
    } else {
      gdSearchWrap.classList.remove("hidden");
      const q = gdSearchInput.value.trim().toLowerCase();
      const published = loadPublishedLevels().filter((lvl) => {
        if (!q) return true;
        return (
          lvl.name.toLowerCase().includes(q) ||
          (lvl.author || "").toLowerCase().includes(q) ||
          (lvl.diff || "").toLowerCase().includes(q)
        );
      });

      if (published.length === 0) {
        const empty = document.createElement("p");
        empty.className = "subtitle";
        empty.textContent = "No matching offline levels found. Click '+ Build Level' to create one!";
        gdLevelList.appendChild(empty);
      } else {
        for (const lvl of published) {
          const row = document.createElement("div");
          row.style.cssText = "display:flex;gap:6px;align-items:center;";
          const btn = document.createElement("button");
          btn.className = "tele-btn";
          btn.style.flex = "1";
          btn.style.borderColor = lvl.accent || "#58a6ff";
          btn.textContent = `${lvl.name} • by ${lvl.author || "Player"} (${lvl.diff})`;
          btn.onclick = () => {
            gdModal.classList.add("hidden");
            activeCleanup = runLevel(lvl, showLevelSelect);
          };

          const delBtn = document.createElement("button");
          delBtn.className = "mini-btn";
          delBtn.style.borderColor = "#ff7b72";
          delBtn.style.color = "#ff7b72";
          delBtn.textContent = "✕";
          delBtn.title = "Delete Level";
          delBtn.onclick = () => {
            const next = loadPublishedLevels().filter((item) => item.id !== lvl.id);
            savePublishedLevels(next);
            renderLevelModal();
          };

          row.appendChild(btn);
          row.appendChild(delBtn);
          gdLevelList.appendChild(row);
        }
      }
    }
  }

  function showLevelSelect() {
    if (activeCleanup) {
      activeCleanup();
      activeCleanup = null;
    }
    gdHud.classList.add("hidden");
    edHud.classList.add("hidden");
    pubModal.classList.add("hidden");
    renderLevelModal();
    gdModal.classList.remove("hidden");
  }

  gdTabOfficial.onclick = () => {
    activeTab = "official";
    renderLevelModal();
  };
  gdTabPublished.onclick = () => {
    activeTab = "published";
    renderLevelModal();
  };
  gdTabBuild.onclick = () => {
    gdModal.classList.add("hidden");
    if (activeCleanup) activeCleanup();
    activeCleanup = runEditor();
  };
  gdSearchInput.oninput = renderLevelModal;

  gdCancelBtn.onclick = () => {
    gdModal.classList.add("hidden");
    onBackToMenu();
  };

  showLevelSelect();

  function drawObjects(objects, camOffset, groundY, viewport, lvlAccent) {
    for (const obj of objects) {
      const sx = obj.x - camOffset;
      if (sx < -120 || sx > viewport.width + 120) continue;

      if (obj.type === "spike") {
        ctx.fillStyle = "#111622";
        ctx.strokeStyle = "#f0f6fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (obj.flipped) {
          ctx.moveTo(sx, groundY - obj.y - obj.size);
          ctx.lineTo(sx + obj.size / 2, groundY - obj.y);
          ctx.lineTo(sx + obj.size, groundY - obj.y - obj.size);
        } else {
          ctx.moveTo(sx, groundY - obj.y);
          ctx.lineTo(sx + obj.size / 2, groundY - obj.y - obj.size);
          ctx.lineTo(sx + obj.size, groundY - obj.y);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (obj.type === "block") {
        ctx.fillStyle = "#101826";
        ctx.strokeStyle = lvlAccent;
        ctx.lineWidth = 2.5;
        ctx.fillRect(sx, groundY - obj.y - obj.h, obj.w, obj.h);
        ctx.strokeRect(sx, groundY - obj.y - obj.h, obj.w, obj.h);
      } else if (obj.type === "pad") {
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(sx, groundY - obj.y - obj.h, obj.w, obj.h);
      } else if (obj.type === "orb") {
        ctx.beginPath();
        ctx.arc(sx, groundY - obj.y, obj.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(242, 204, 96, 0.3)";
        ctx.fill();
        ctx.strokeStyle = "#f2cc60";
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (obj.type.startsWith("portal_")) {
        ctx.strokeStyle =
          obj.type === "portal_ship"
            ? "#ff7b72"
            : obj.type === "portal_wave"
              ? "#58a6ff"
              : obj.type === "portal_grav_up"
                ? "#f2cc60"
                : obj.type === "portal_grav_down"
                  ? "#d2a8ff"
                  : "#56d364";
        ctx.lineWidth = 5;
        ctx.strokeRect(sx - 10, groundY - 260, 20, 260);
      }
    }
  }

  function runEditor() {
    edHud.classList.remove("hidden");
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewport.width = window.innerWidth;
      viewport.height = window.innerHeight;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const tools = [
      { id: "block", label: "Block", color: "#58a6ff" },
      { id: "spike", label: "Spike", color: "#f0f6fc" },
      { id: "spike_flip", label: "Ceil Spike", color: "#ffa657" },
      { id: "pad", label: "Pad", color: "#f2cc60" },
      { id: "orb", label: "Orb", color: "#f2cc60" },
      { id: "portal_ship", label: "Ship", color: "#ff7b72" },
      { id: "portal_cube", label: "Cube", color: "#56d364" },
      { id: "portal_wave", label: "Wave", color: "#58a6ff" },
      { id: "portal_grav_up", label: "Grav Up", color: "#f2cc60" },
      { id: "portal_grav_down", label: "Grav Down", color: "#d2a8ff" },
      { id: "erase", label: "Eraser", color: "#ff7b72" },
    ];
    let selectedTool = "block";
    let camX = 0;
    let running = true;
    const keys = { left: false, right: false, shift: false };

    function renderToolButtons() {
      edToolsEl.innerHTML = "";
      for (const t of tools) {
        const btn = document.createElement("button");
        btn.className = "weapon-slot" + (selectedTool === t.id ? " active" : "");
        btn.style.color = t.color;
        btn.style.cursor = "pointer";
        btn.textContent = t.label;
        btn.onclick = () => {
          selectedTool = t.id;
          renderToolButtons();
        };
        edToolsEl.appendChild(btn);
      }
    }
    renderToolButtons();

    function removeAtCell(gx, gy) {
      draftObjects = draftObjects.filter((o) => {
        if (o.type === "orb") {
          return Math.floor(o.x / GRID) !== Math.floor(gx / GRID) || Math.floor((o.y - GRID / 2) / GRID) !== Math.floor(gy / GRID);
        }
        if (o.type.startsWith("portal_")) {
          return Math.floor(o.x / GRID) !== Math.floor(gx / GRID);
        }
        return o.x !== gx || o.y !== gy;
      });
    }

    function placeAt(clientX, clientY, isRightClick) {
      if (pubModal.classList.contains("hidden") === false) return;
      const groundY = viewport.height - 120;
      const worldX = clientX + camX;
      const worldY = groundY - clientY;
      if (worldX < 108 || worldY < 0 || worldY >= 360) return;

      const gx = Math.floor(worldX / GRID) * GRID;
      const gy = Math.floor(worldY / GRID) * GRID;

      if (isRightClick || selectedTool === "erase") {
        removeAtCell(gx, gy);
        return;
      }

      removeAtCell(gx, gy);
      if (selectedTool === "block") {
        draftObjects.push({ type: "block", x: gx, y: gy, w: GRID, h: GRID });
      } else if (selectedTool === "spike") {
        draftObjects.push({ type: "spike", x: gx, y: gy, size: GRID, flipped: false });
      } else if (selectedTool === "spike_flip") {
        draftObjects.push({ type: "spike", x: gx, y: gy, size: GRID, flipped: true });
      } else if (selectedTool === "pad") {
        draftObjects.push({ type: "pad", x: gx, y: gy, w: GRID, h: 12 });
      } else if (selectedTool === "orb") {
        draftObjects.push({ type: "orb", x: gx + GRID / 2, y: gy + GRID / 2, radius: 16, used: false });
      } else if (selectedTool.startsWith("portal_")) {
        draftObjects.push({ type: selectedTool, x: gx, y: 0 });
      }
    }

    const onMouseDown = (e) => {
      if (e.target !== canvas) return;
      placeAt(e.clientX, e.clientY, e.button === 2);
    };
    const onContext = (e) => {
      if (e.target === canvas) e.preventDefault();
    };
    const onKeyDown = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
      if (e.key === "Shift") keys.shift = true;
    };
    const onKeyUp = (e) => {
      if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
      if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
      if (e.key === "Shift") keys.shift = false;
    };

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("contextmenu", onContext);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("resize", resize);

    edLeftBtn.onclick = () => (camX = Math.max(0, camX - GRID * 6));
    edRightBtn.onclick = () => (camX += GRID * 6);
    edClearBtn.onclick = () => (draftObjects = []);
    edExitBtn.onclick = showLevelSelect;

    edTestBtn.onclick = () => {
      const maxObjX = draftObjects.reduce((m, o) => Math.max(m, o.x), 1800);
      const testLvl = {
        id: "draft_test",
        name: "Editor Test",
        diff: "Custom",
        bg: "#0d2b6b",
        ground: "#071840",
        accent: "#58a6ff",
        speed: 374,
        length: Math.max(2400, maxObjX + 540),
        customObjects: draftObjects,
      };
      if (activeCleanup) activeCleanup();
      activeCleanup = runLevel(testLvl, () => {
        if (activeCleanup) activeCleanup();
        activeCleanup = runEditor();
      });
    };

    edPublishBtn.onclick = () => {
      pubNameInput.value = "";
      pubAuthorInput.value = "Player";
      pubModal.classList.remove("hidden");
    };
    pubCancelBtn.onclick = () => pubModal.classList.add("hidden");
    pubConfirmBtn.onclick = () => {
      const name = pubNameInput.value.trim() || "Custom Level";
      const author = pubAuthorInput.value.trim() || "Player";
      const diff = pubDiffSelect.value || "Normal";
      const maxObjX = draftObjects.reduce((m, o) => Math.max(m, o.x), 1800);
      const newLvl = {
        id: `pub_${Date.now()}`,
        name,
        author,
        diff,
        bg: "#162447",
        ground: "#0a1124",
        accent: "#56d364",
        speed: 374,
        length: Math.max(2400, maxObjX + 540),
        customObjects: draftObjects.map((o) => ({ ...o, used: false })),
      };
      const existing = loadPublishedLevels();
      existing.unshift(newLvl);
      savePublishedLevels(existing);
      pubModal.classList.add("hidden");
      activeTab = "published";
      showLevelSelect();
    };

    let last = performance.now();
    function loop(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const scrollSpeed = keys.shift ? 950 : 480;
      if (keys.left) camX = Math.max(0, camX - scrollSpeed * dt);
      if (keys.right) camX += scrollSpeed * dt;
      edPosEl.textContent = `X: ${Math.floor(camX / GRID)} blks`;

      const groundY = viewport.height - 120;
      ctx.fillStyle = "#0d1a30";
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      // Draw 36px editor grid
      ctx.strokeStyle = "rgba(255,255,255,0.06)";
      ctx.lineWidth = 1;
      const startGx = Math.floor(camX / GRID) * GRID;
      for (let gx = startGx; gx < camX + viewport.width + GRID; gx += GRID) {
        const sx = gx - camX;
        ctx.beginPath();
        ctx.moveTo(sx, groundY - 360);
        ctx.lineTo(sx, groundY);
        ctx.stroke();
      }
      for (let gy = 0; gy <= 360; gy += GRID) {
        ctx.beginPath();
        ctx.moveTo(0, groundY - gy);
        ctx.lineTo(viewport.width, groundY - gy);
        ctx.stroke();
      }

      // Ground
      ctx.fillStyle = "#071020";
      ctx.fillRect(0, groundY, viewport.width, 120);
      ctx.strokeStyle = "#58a6ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(viewport.width, groundY);
      ctx.stroke();

      // Spawn marker
      if (camX < 150) {
        ctx.fillStyle = "rgba(86,211,100,0.3)";
        ctx.fillRect(108 - camX, groundY - 36, 36, 36);
      }

      drawObjects(draftObjects, camX, groundY, viewport, "#58a6ff");
      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    return () => {
      running = false;
      edHud.classList.add("hidden");
      pubModal.classList.add("hidden");
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("contextmenu", onContext);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", resize);
    };
  }

  function runLevel(lvl, onExit) {
    gdHud.classList.remove("hidden");
    gdTitle.textContent = `${lvl.name.toUpperCase()} (${(lvl.diff || "Normal").toUpperCase()})`;
    gdExitBtn.onclick = onExit;

    const viewport = { width: window.innerWidth, height: window.innerHeight };
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewport.width = window.innerWidth;
      viewport.height = window.innerHeight;
      canvas.width = Math.floor(viewport.width * dpr);
      canvas.height = Math.floor(viewport.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    const objects = buildLevelObjects(lvl);
    const groundOffset = 120;
    let attempt = 1;
    let cubeX = 0;
    let cubeY = 0;
    let vy = 0;
    let rot = 0;
    let mode = "cube";
    let gravDir = 1;
    let onGround = true;
    let deadTimer = 0;
    let won = false;
    let holding = false;
    let running = true;
    let raceMode = true;
    let checkpointX = 0;
    const ghosts = [
      { name: "NeonBot", color: "#39c5cf", x: 0, spdMult: 0.94 + Math.random() * 0.1 },
      { name: "BlazeBot", color: "#ff7b72", x: 0, spdMult: 0.96 + Math.random() * 0.12 },
      { name: "GoldBot", color: "#f2cc60", x: 0, spdMult: 0.92 + Math.random() * 0.14 },
    ];

    function resetAttempt() {
      cubeX = checkpointX;
      cubeY = 0;
      vy = 0;
      rot = 0;
      mode = "cube";
      gravDir = 1;
      onGround = true;
      deadTimer = 0;
      won = false;
      if (checkpointX === 0) {
        for (const g of ghosts) g.x = 0;
      }
      for (const o of objects) {
        if (o.type === "orb") o.used = false;
      }
      attempt += 1;
      gdAttemptEl.textContent = `Attempt ${attempt}`;
    }
    gdAttemptEl.textContent = `Attempt 1`;

    const onKeyDown = (e) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        e.preventDefault();
        holding = true;
      }
      if (e.key.toLowerCase() === "p" && !won && deadTimer <= 0) {
        checkpointX = cubeX;
        sfx.pickup();
      }
      if (e.key.toLowerCase() === "r") {
        checkpointX = 0;
        resetAttempt();
      }
      if (e.key === "Escape") onExit();
    };
    const onKeyUp = (e) => {
      if (e.key === " " || e.key === "ArrowUp" || e.key.toLowerCase() === "w") {
        holding = false;
      }
    };
    const onMouseDown = () => {
      holding = true;
    };
    const onMouseUp = () => {
      holding = false;
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    canvas.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mouseup", onMouseUp);
    window.addEventListener("resize", resize);
    const gdSync = createPartyPlayerSync("gd");

    let last = performance.now();
    function loop(now) {
      if (!running) return;
      const dt = Math.min(0.035, (now - last) / 1000);
      last = now;

      const groundY = viewport.height - groundOffset;

      if (deadTimer > 0) {
        deadTimer -= dt;
        if (deadTimer <= 0) resetAttempt();
      } else if (!won) {
        cubeX += (lvl.speed || 374) * dt;
        gdSync.sendState({ x: cubeX, y: cubeY, rot, mode, levelId: lvl.id, dead: deadTimer > 0 });

        if (mode === "cube") {
          // GD 1x physics: ~2.6 blocks height, ~5.15 blocks arc (4-spike doable, 5-spike impossible)
          if (holding && onGround) {
            vy = 760 * gravDir;
            onGround = false;
            sfx.dash();
          }
          vy -= 3050 * gravDir * dt;
          cubeY += vy * dt;
          if (!onGround) rot += dt * 6.3 * gravDir;
          else rot = Math.round(rot / (Math.PI / 2)) * (Math.PI / 2);
        } else if (mode === "wave") {
          vy = (holding ? 374 : -374) * gravDir;
          cubeY += vy * dt;
          rot = -vy * 0.0021;
        } else {
          vy += (holding ? 1450 : -1150) * gravDir * dt;
          vy = Math.max(-460, Math.min(460, vy));
          cubeY += vy * dt;
          rot = -vy * 0.0009;
        }

        if (cubeY <= 0) {
          cubeY = 0;
          vy = 0;
          if (gravDir === 1) onGround = true;
        }
        if (cubeY >= 360) {
          cubeY = 360;
          vy = 0;
          if (gravDir === -1) onGround = true;
        }

        const cSize = GRID;
        let landedOnBlock = false;

        for (const obj of objects) {
          if (Math.abs(obj.x - cubeX) > 150) continue;

          if (obj.type === "portal_ship" && Math.abs(cubeX - obj.x) < 28) {
            if (mode !== "ship") {
              mode = "ship";
              sfx.levelUp();
            }
          } else if (obj.type === "portal_wave" && Math.abs(cubeX - obj.x) < 28) {
            if (mode !== "wave") {
              mode = "wave";
              sfx.levelUp();
            }
          } else if (obj.type === "portal_cube" && Math.abs(cubeX - obj.x) < 28) {
            if (mode !== "cube") {
              mode = "cube";
              sfx.levelUp();
            }
          } else if (obj.type === "portal_grav_up" && Math.abs(cubeX - obj.x) < 28) {
            if (gravDir !== -1) {
              gravDir = -1;
              sfx.levelUp();
            }
          } else if (obj.type === "portal_grav_down" && Math.abs(cubeX - obj.x) < 28) {
            if (gravDir !== 1) {
              gravDir = 1;
              sfx.levelUp();
            }
          } else if (obj.type === "orb" && !obj.used && holding) {
            if (Math.hypot(cubeX + 18 - obj.x, cubeY + 18 - obj.y) <= obj.radius + 26) {
              obj.used = true;
              vy = 760 * gravDir;
              onGround = false;
              sfx.dash();
            }
          } else if (obj.type === "pad") {
            if (cubeX + cSize > obj.x && cubeX < obj.x + obj.w && cubeY >= obj.y && cubeY <= obj.y + obj.h + 12) {
              vy = 1040 * gravDir;
              onGround = false;
              sfx.levelUp();
            }
          } else if (obj.type === "spike") {
            // Real GD-style forgiving spike hitbox + inner player hazard hitbox (allows block-edge clutch jumps)
            const sx = obj.x + 13;
            const sw = obj.size - 26; // 10px wide core
            const sh = obj.size - 20; // 16px tall core
            const sy = obj.flipped ? obj.y + 20 : obj.y;
            const px = cubeX + 5;
            const py = cubeY + 4;
            const pw = cSize - 10;
            const ph = cSize - 8;
            if (px + pw > sx && px < sx + sw && py < sy + sh && py + ph > sy) {
              deadTimer = 0.45;
              sfx.playerHurt();
              break;
            }
          } else if (obj.type === "block") {
            if (cubeX + cSize > obj.x && cubeX < obj.x + obj.w && cubeY < obj.y + obj.h && cubeY + cSize > obj.y) {
              if (gravDir === 1 && vy <= 0 && cubeY >= obj.y + obj.h - 20) {
                cubeY = obj.y + obj.h;
                vy = 0;
                onGround = true;
                landedOnBlock = true;
              } else if (gravDir === -1 && vy >= 0 && cubeY + cSize <= obj.y + 20) {
                cubeY = obj.y - cSize;
                vy = 0;
                onGround = true;
                landedOnBlock = true;
              } else {
                deadTimer = 0.45;
                sfx.playerHurt();
                break;
              }
            }
          }
        }

        if (((gravDir === 1 && cubeY > 0) || (gravDir === -1 && cubeY < 360)) && !landedOnBlock && mode === "cube") {
          onGround = false;
        }

        // Instant buffer-jump on landing for clutch block-edge jumps
        if (mode === "cube" && holding && onGround && deadTimer <= 0) {
          vy = 760 * gravDir;
          onGround = false;
          sfx.dash();
        }

        if (cubeX >= lvl.length) {
          won = true;
          incrementStat("gdClears", 1);
          sfx.levelUp();
        }
      }

      // Render
      ctx.fillStyle = lvl.bg || "#0d2b6b";
      ctx.fillRect(0, 0, viewport.width, viewport.height);

      ctx.fillStyle = lvl.ground || "#071840";
      ctx.fillRect(0, groundY, viewport.width, groundOffset);
      ctx.strokeStyle = lvl.accent || "#58a6ff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, groundY);
      ctx.lineTo(viewport.width, groundY);
      ctx.stroke();

      const screenPlayerX = Math.min(240, viewport.width * 0.25);
      const camOffset = cubeX - screenPlayerX;

      drawObjects(objects, camOffset, groundY, viewport, lvl.accent || "#58a6ff");

      const finX = lvl.length - camOffset;
      if (finX < viewport.width + 60) {
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(finX, groundY - 360, 12, 360);
      }

      // Race Mode AI Ghost Racers & Checkpoint Flag
      if (raceMode) {
        const dtStep = 0.016;
        for (const g of ghosts) {
          if (deadTimer <= 0 && !won) g.x = Math.min(lvl.length, g.x + lvl.speed * g.spdMult * dtStep);
          const gx = g.x - camOffset;
          if (gx > -40 && gx < viewport.width + 40) {
            ctx.globalAlpha = 0.45;
            ctx.fillStyle = g.color;
            ctx.fillRect(gx, groundY - 36 - Math.abs(Math.sin(g.x * 0.02)) * 42, 32, 32);
            ctx.globalAlpha = 1;
          }
        }
        const rank = 1 + ghosts.filter((g) => g.x > cubeX).length;
        ctx.fillStyle = "#f2cc60";
        ctx.font = "bold 14px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(`🏁 RACE POS: #${rank} / 4  •  [P] Checkpoint (${Math.floor(checkpointX)}px)`, 16, 78);
      }
      if (checkpointX > 0) {
        const cpx = checkpointX - camOffset;
        ctx.fillStyle = "#56d364";
        ctx.beginPath();
        ctx.arc(cpx + 18, groundY - 22, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (deadTimer <= 0) {
        ctx.save();
        ctx.translate(screenPlayerX + 18, groundY - cubeY - 18);
        ctx.rotate(rot);
        ctx.fillStyle = mode === "ship" ? "#ff7b72" : mode === "wave" ? "#58a6ff" : "#56d364";
        ctx.strokeStyle = "#f0f6fc";
        ctx.lineWidth = 2.5;
        if (mode === "ship") {
          ctx.save();
          if (gravDir === -1) ctx.scale(1, -1);
          if (holding) {
            ctx.fillStyle = "#f2cc60";
            ctx.beginPath();
            ctx.moveTo(-20, 4);
            ctx.lineTo(-32 - Math.random() * 8, 8);
            ctx.lineTo(-20, 12);
            ctx.closePath();
            ctx.fill();
          }
          ctx.fillStyle = "#56d364";
          ctx.fillRect(-7, -14, 16, 16);
          ctx.strokeRect(-7, -14, 16, 16);
          ctx.fillStyle = "#0b0e14";
          ctx.fillRect(-3, -10, 3, 3);
          ctx.fillRect(3, -10, 3, 3);
          ctx.fillStyle = "#ff7b72";
          ctx.beginPath();
          ctx.moveTo(-20, 2);
          ctx.lineTo(14, 2);
          ctx.lineTo(24, 8);
          ctx.lineTo(14, 16);
          ctx.lineTo(-18, 16);
          ctx.lineTo(-22, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (mode === "wave") {
          ctx.fillStyle = "#58a6ff";
          ctx.beginPath();
          ctx.moveTo(-18, 10);
          ctx.lineTo(20, 0);
          ctx.lineTo(-18, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillRect(-18, -18, 36, 36);
          ctx.strokeRect(-18, -18, 36, 36);
          ctx.fillStyle = "#0b0e14";
          ctx.fillRect(-9, -8, 6, 6);
          ctx.fillRect(3, -8, 6, 6);
          ctx.fillRect(-8, 4, 16, 4);
        }
        ctx.restore();
      }

      // Remote Party Players
      for (const rp of gdSync.getRemotePlayers()) {
        if (rp.dead || !Number.isFinite(rp.x) || (rp.levelId && rp.levelId !== lvl.id)) continue;
        const rpx = rp.x - camX;
        const rpy = groundY - (Number.isFinite(rp.y) ? rp.y : 0) - 18;
        ctx.save();
        ctx.translate(rpx, rpy);
        ctx.rotate(Number.isFinite(rp.rot) ? rp.rot : 0);
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = "#39c5cf";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.fillRect(-18, -18, 36, 36);
        ctx.strokeRect(-18, -18, 36, 36);
        ctx.restore();
        ctx.save();
        ctx.fillStyle = "#79c0ff";
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(rp.name || "Player", rpx, rpy - 26);
        ctx.restore();
      }

      const pct = Math.min(100, Math.floor((cubeX / lvl.length) * 100));
      gdPct.textContent = `${pct}%`;
      gdBarFill.style.width = `${pct}%`;

      if (won) {
        ctx.fillStyle = "rgba(0,0,0,0.55)";
        ctx.fillRect(0, 0, viewport.width, viewport.height);
        ctx.fillStyle = "#f2cc60";
        ctx.font = "800 32px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${lvl.name.toUpperCase()} COMPLETE!`, viewport.width / 2, viewport.height / 2);
      }

      requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);

    return () => {
      running = false;
      gdSync.destroy();
      gdHud.classList.add("hidden");
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      canvas.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("resize", resize);
    };
  }
}
