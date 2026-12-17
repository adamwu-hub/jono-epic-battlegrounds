import * as THREE from "https://unpkg.com/three@0.160.0/build/three.module.js";
import { sfx } from "./audio.js";
import { incrementStat } from "./leaderboard.js";
import { createPartyPlayerSync, getRoomContext } from "./lobby.js";

const CUPS = [
  {
    id: "mushroom",
    name: "Mushroom Cup",
    tracks: [
      { name: "Mario Circuit", sky: 0x66c2ff, ground: 0x328a38, road: 0x2b303a, rx: 190, rz: 130, modA: 0.18, modFreq: 3 },
      { name: "Emerald Meadow", sky: 0x87ceeb, ground: 0x2ea043, road: 0x3b434d, rx: 210, rz: 140, modA: 0.24, modFreq: 2 },
      { name: "Sunset Loop", sky: 0xff9e64, ground: 0x6e5436, road: 0x282c34, rx: 200, rz: 150, modA: 0.22, modFreq: 4 },
      { name: "Toad Harbor", sky: 0x58a6ff, ground: 0x1f6feb, road: 0x484f58, rx: 220, rz: 135, modA: 0.2, modFreq: 3 },
    ],
  },
  {
    id: "star",
    name: "Star Cup",
    tracks: [
      { name: "Twisted Canyon", sky: 0xe3b341, ground: 0x8c5332, road: 0x322b28, rx: 215, rz: 155, modA: 0.28, modFreq: 3 },
      { name: "Frostbite Peak", sky: 0xa5d6ff, ground: 0xdcebf7, road: 0x48566a, rx: 205, rz: 145, modA: 0.25, modFreq: 4 },
      { name: "Starlight Speedway", sky: 0x141b2d, ground: 0x1a2238, road: 0x22293e, rx: 230, rz: 150, modA: 0.22, modFreq: 5 },
      { name: "Neon Circuit", sky: 0x1a1033, ground: 0x241445, road: 0x181828, rx: 220, rz: 165, modA: 0.26, modFreq: 3 },
    ],
  },
  {
    id: "crown",
    name: "Crown Cup",
    tracks: [
      { name: "Lava Fortress", sky: 0x3b1212, ground: 0x521818, road: 0x262222, rx: 225, rz: 160, modA: 0.27, modFreq: 4 },
      { name: "Obsidian Ring", sky: 0x1f192e, ground: 0x2c2440, road: 0x1b1824, rx: 240, rz: 155, modA: 0.22, modFreq: 6 },
      { name: "Sky Garden", sky: 0x79c0ff, ground: 0x3b8c52, road: 0x56606e, rx: 210, rz: 170, modA: 0.3, modFreq: 3 },
      { name: "Rainbow Highway", sky: 0x0b0e1e, ground: 0x12162b, road: 0x302b4f, rx: 250, rz: 175, modA: 0.28, modFreq: 5 },
    ],
  },
  {
    id: "lightning",
    name: "Lightning Cup",
    tracks: [
      { name: "Coconut Mall", sky: 0x87ceeb, ground: 0xe9c46a, road: 0x4b5563, rx: 215, rz: 145, modA: 0.22, modFreq: 4 },
      { name: "DK Summit", sky: 0xbde0fe, ground: 0xf1faee, road: 0x6c757d, rx: 230, rz: 155, modA: 0.29, modFreq: 3 },
      { name: "Wario Shipyard", sky: 0x1b3a4b, ground: 0x0b2545, road: 0x3d405b, rx: 220, rz: 165, modA: 0.25, modFreq: 5 },
      { name: "Electrodrome", sky: 0x10002b, ground: 0x240046, road: 0x3c096c, rx: 240, rz: 160, modA: 0.27, modFreq: 4 },
    ],
  },
  {
    id: "special",
    name: "Special Cup",
    tracks: [
      { name: "Cloudtop Cruise", sky: 0x90e0ef, ground: 0xf8f9fa, road: 0x48cae4, rx: 235, rz: 150, modA: 0.24, modFreq: 4 },
      { name: "Bone-Dry Dunes", sky: 0xf4a261, ground: 0xd4a373, road: 0x6b4423, rx: 225, rz: 160, modA: 0.26, modFreq: 3 },
      { name: "Bowser's Castle", sky: 0x2b0909, ground: 0x4a1515, road: 0x1f1d1d, rx: 245, rz: 170, modA: 0.3, modFreq: 5 },
      { name: "Rainbow Road DX", sky: 0x03071e, ground: 0x0b091a, road: 0x7209b7, rx: 265, rz: 185, modA: 0.3, modFreq: 6 },
    ],
  },
];

const CHARACTERS = [
  { id: "mario", name: "Mario", color: 0xf85149, hat: 0xf85149, spd: 0, acc: 0, hnd: 0 },
  { id: "luigi", name: "Luigi", color: 0x3fb950, hat: 0x3fb950, spd: 1, acc: 0, hnd: -0.05 },
  { id: "peach", name: "Peach", color: 0xff9ec7, hat: 0xf2cc60, spd: -1, acc: 2, hnd: 0.1 },
  { id: "toad", name: "Toad", color: 0x58a6ff, hat: 0xf0f6fc, spd: -2, acc: 4, hnd: 0.15 },
  { id: "yoshi", name: "Yoshi", color: 0x56d364, hat: 0x56d364, spd: 0, acc: 2, hnd: 0.08 },
  { id: "bowser", name: "Bowser", color: 0xd29922, hat: 0xda3633, spd: 3, acc: -4, hnd: -0.12 },
  { id: "wario", name: "Wario", color: 0xf2cc60, hat: 0xf2cc60, spd: 2, acc: -2, hnd: -0.08 },
  { id: "rosalina", name: "Rosalina", color: 0x79c0ff, hat: 0xf2cc60, spd: 1, acc: 1, hnd: 0.05 },
];

const BODIES = [
  { id: "std", name: "Standard Kart (Balanced)", spd: 0, acc: 0, hnd: 0 },
  { id: "pipe", name: "Pipe Frame (+Accel, -Top Spd)", spd: -2, acc: 5, hnd: 0.12 },
  { id: "mach", name: "Mach 8 (+Top Spd, -Handling)", spd: 3, acc: -3, hnd: -0.1 },
  { id: "biddy", name: "Biddybuggy (+Handling, -Top Spd)", spd: -3, acc: 4, hnd: 0.18 },
];

const WHEELS = [
  { id: "std", name: "Standard Tires (Balanced)", spd: 0, acc: 0, hnd: 0 },
  { id: "slick", name: "Slick Tires (+Top Spd, -Handling)", spd: 3, acc: -2, hnd: -0.12 },
  { id: "roller", name: "Roller Tires (+Accel/Hnd, -Spd)", spd: -2, acc: 4, hnd: 0.14 },
];

const WINGS = [
  { id: "super", name: "Super Spoiler (Balanced)", spd: 0, acc: 0, hnd: 0 },
  { id: "para", name: "Parafoil (+Handling, -Spd)", spd: -1, acc: 2, hnd: 0.1 },
  { id: "plane", name: "Aero Wing (+Top Spd, -Accel)", spd: 2, acc: -2, hnd: -0.05 },
];

export function startKartGame({ onBackToMenu }) {
  const setupModal = document.getElementById("kart-setup-modal");
  const cupListEl = document.getElementById("kart-cup-list");
  const charListEl = document.getElementById("kart-char-list");
  const bodySel = document.getElementById("kart-body-sel");
  const wheelSel = document.getElementById("kart-wheel-sel");
  const wingSel = document.getElementById("kart-wing-sel");
  const statsPreview = document.getElementById("kart-stats-preview");
  const raceBtn = document.getElementById("kart-race-btn");
  const cancelBtn = document.getElementById("kart-cancel-btn");

  let selectedCupIdx = 0;
  let selectedCharIdx = 0;

  function populateSelect(sel, arr) {
    sel.innerHTML = "";
    arr.forEach((o, i) => {
      const opt = document.createElement("option");
      opt.value = String(i);
      opt.textContent = o.name;
      sel.appendChild(opt);
    });
  }
  populateSelect(bodySel, BODIES);
  populateSelect(wheelSel, WHEELS);
  populateSelect(wingSel, WINGS);

  function computePlayerStats() {
    const ch = CHARACTERS[selectedCharIdx];
    const bd = BODIES[Number(bodySel.value)];
    const wh = WHEELS[Number(wheelSel.value)];
    const wg = WINGS[Number(wingSel.value)];
    // Balanced cap so no setup is overpowered
    const maxSpeed = Math.max(54, Math.min(64, 58 + ch.spd + bd.spd + wh.spd + wg.spd));
    const accel = Math.max(30, Math.min(46, 38 + ch.acc + bd.acc + wh.acc + wg.acc));
    const handling = Math.max(1.5, Math.min(2.25, 1.82 + ch.hnd + bd.hnd + wh.hnd + wg.hnd));
    return { ch, bd, wh, wg, maxSpeed, accel, handling };
  }

  function renderSetupModal() {
    cupListEl.innerHTML = "";
    CUPS.forEach((c, idx) => {
      const btn = document.createElement("button");
      btn.className = `tab-btn ${selectedCupIdx === idx ? "active" : ""}`;
      btn.textContent = `${c.name} (${c.tracks.map((t) => t.name).join(" • ")})`;
      btn.style.textAlign = "left";
      btn.onclick = () => {
        selectedCupIdx = idx;
        renderSetupModal();
      };
      cupListEl.appendChild(btn);
    });

    charListEl.innerHTML = "";
    CHARACTERS.forEach((ch, idx) => {
      const btn = document.createElement("button");
      btn.className = `tab-btn ${selectedCharIdx === idx ? "active" : ""}`;
      btn.textContent = ch.name;
      btn.onclick = () => {
        selectedCharIdx = idx;
        renderSetupModal();
      };
      charListEl.appendChild(btn);
    });

    const st = computePlayerStats();
    statsPreview.innerHTML = `
      <div><strong>Top Speed:</strong> ${Math.round(st.maxSpeed * 2.2)} km/h (Balanced)</div>
      <div><strong>Acceleration:</strong> ${Math.round(st.accel)}</div>
      <div><strong>Handling:</strong> ${st.handling.toFixed(2)}</div>
    `;
  }

  bodySel.onchange = renderSetupModal;
  wheelSel.onchange = renderSetupModal;
  wingSel.onchange = renderSetupModal;

  setupModal.classList.remove("hidden");
  renderSetupModal();

  const roomCtx = getRoomContext();
  const cupChan = roomCtx && typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(`eb_kart_cup_${roomCtx.roomId}`) : null;
  let cupWaitTimer = null;
  let launchedRace = false;

  function launchSelectedCup(cupIdx) {
    if (launchedRace) return;
    launchedRace = true;
    if (cupWaitTimer) clearInterval(cupWaitTimer);
    if (cupChan) cupChan.close();
    setupModal.classList.add("hidden");
    const cup = CUPS[cupIdx] || CUPS[0];
    const stats = computePlayerStats();
    runGrandPrixCup({ cup, stats, onBackToMenu });
  }

  if (roomCtx && !roomCtx.isHost) {
    if (cupChan) {
      cupChan.onmessage = (ev) => {
        if (ev.data?.type === "cup_start" && typeof ev.data.cupIdx === "number") {
          launchSelectedCup(ev.data.cupIdx);
        }
      };
    }
    cupWaitTimer = setInterval(async () => {
      if (launchedRace || setupModal.classList.contains("hidden")) return;
      try {
        const res = await fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (typeof data.room?.state?.kartCupIdx === "number") {
          launchSelectedCup(data.room.state.kartCupIdx);
        }
      } catch {}
    }, 450);
  }

  cancelBtn.onclick = () => {
    if (cupWaitTimer) clearInterval(cupWaitTimer);
    if (cupChan) cupChan.close();
    setupModal.classList.add("hidden");
    onBackToMenu();
  };

  raceBtn.onclick = () => {
    if (roomCtx && roomCtx.isHost) {
      if (cupChan) {
        try { cupChan.postMessage({ type: "cup_start", cupIdx: selectedCupIdx }); } catch {}
      }
      fetch(`/api/room?roomId=${encodeURIComponent(roomCtx.roomId)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "state", state: { kartCupIdx: selectedCupIdx } }),
      }).catch(() => {});
    }
    launchSelectedCup(selectedCupIdx);
  };
}

function runGrandPrixCup({ cup, stats, onBackToMenu }) {
  const canvas2d = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  const container = document.getElementById("fps-3d-container");
  const kartHud = document.getElementById("kart-hud");
  const posEl = document.getElementById("kart-pos");
  const lapEl = document.getElementById("kart-lap");
  const cupInfoEl = document.getElementById("kart-cup-info");
  const ptsEl = document.getElementById("kart-pts");
  const speedEl = document.getElementById("kart-speed");
  const itemEl = document.getElementById("kart-item");
  const bannerEl = document.getElementById("kart-banner");
  const exitBtn = document.getElementById("kart-exit-btn");

  hud.classList.add("hidden");
  canvas2d.classList.add("hidden");
  container.classList.remove("hidden");
  kartHud.classList.remove("hidden");

  let raceIndex = 0;
  const cupPoints = new Array(12).fill(0);
  let activeCleanup = null;

  function launchRace() {
    if (activeCleanup) activeCleanup();
    const track = cup.tracks[raceIndex];
    cupInfoEl.textContent = `${cup.name.toUpperCase()} • RACE ${raceIndex + 1}/4: ${track.name.toUpperCase()}`;
    ptsEl.textContent = `${cupPoints[0]} PTS`;

    activeCleanup = startSingleRace({
      track,
      stats,
      raceIndex,
      cupPoints,
      posEl,
      lapEl,
      speedEl,
      itemEl,
      bannerEl,
      container,
      onRaceFinished: (standings) => {
        const ptsTable = [15, 12, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
        standings.forEach((r, idx) => {
          cupPoints[r.id] += ptsTable[idx] || 1;
        });
        ptsEl.textContent = `${cupPoints[0]} PTS`;

        setTimeout(() => {
          if (!container || container.classList.contains("hidden")) return;
          raceIndex += 1;
          if (raceIndex < 4) {
            launchRace();
          } else {
            // Cup Complete!
            const finalRank =
              [...cupPoints]
                .map((p, id) => ({ p, id }))
                .sort((a, b) => b.p - a.p)
                .findIndex((x) => x.id === 0) + 1;
            bannerEl.classList.remove("hidden");
            bannerEl.textContent = `${cup.name.toUpperCase()} COMPLETE! FINAL PLACE: #${finalRank} (${cupPoints[0]} PTS) — Click Menu to exit`;
          }
        }, 2800);
      },
    });
  }

  exitBtn.onclick = () => {
    if (activeCleanup) activeCleanup();
    container.classList.add("hidden");
    kartHud.classList.add("hidden");
    canvas2d.classList.remove("hidden");
    onBackToMenu();
  };

  launchRace();
}

function startSingleRace({
  track,
  stats,
  posEl,
  lapEl,
  speedEl,
  itemEl,
  bannerEl,
  container,
  onRaceFinished,
}) {
  container.innerHTML = "";
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(track.sky);
  scene.fog = new THREE.FogExp2(track.sky, 0.0015);

  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1000);
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  renderer.shadowMap.enabled = true;
  container.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xeef8ff, 0x2b5a27, 0.95));
  const sun = new THREE.DirectionalLight(0xfff5d6, 1.3);
  sun.position.set(140, 240, 120);
  scene.add(sun);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshLambertMaterial({ color: track.ground })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.1;
  scene.add(ground);

  const TRACK_WIDTH = 26;
  const WAYPOINTS = [];
  const NUM_WP = 56;
  for (let i = 0; i < NUM_WP; i++) {
    const t = (i / NUM_WP) * Math.PI * 2;
    const rMod = 1 + track.modA * Math.sin(t * track.modFreq);
    WAYPOINTS.push({
      x: Math.cos(t) * track.rx * rMod,
      z: Math.sin(t) * track.rz * rMod,
    });
  }

  // Detailed Track Segments, Curbs & Center Lane Dashes
  const roadMat = new THREE.MeshLambertMaterial({ color: track.road });
  const curbMatRed = new THREE.MeshLambertMaterial({ color: 0xf85149 });
  const curbMatWhite = new THREE.MeshLambertMaterial({ color: 0xf0f6fc });
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf2cc60 });

  for (let i = 0; i < NUM_WP; i++) {
    const a = WAYPOINTS[i];
    const b = WAYPOINTS[(i + 1) % NUM_WP];
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;
    const len = Math.hypot(b.x - a.x, b.z - a.z) + 2.8;
    const ang = Math.atan2(b.x - a.x, b.z - a.z);

    const seg = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH, 0.25, len), roadMat);
    seg.position.set(mx, 0, mz);
    seg.rotation.y = ang;
    scene.add(seg);

    if (i % 2 === 0) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.28, len * 0.5), dashMat);
      dash.position.set(mx, 0.02, mz);
      dash.rotation.y = ang;
      scene.add(dash);
    }

    const cMat = i % 2 === 0 ? curbMatRed : curbMatWhite;
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.36, len), cMat);
      curb.position.set(
        mx + Math.cos(ang) * side * (TRACK_WIDTH / 2 + 0.7),
        0.05,
        mz - Math.sin(ang) * side * (TRACK_WIDTH / 2 + 0.7)
      );
      curb.rotation.y = ang;
      scene.add(curb);
    }
  }

  // Finish Line Arch & Grandstands
  const startWp = WAYPOINTS[0];
  const nextWp = WAYPOINTS[1];
  const startAng = Math.atan2(nextWp.x - startWp.x, nextWp.z - startWp.z);
  const archGroup = new THREE.Group();
  archGroup.add(new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH, 0.34, 3.5), new THREE.MeshBasicMaterial({ color: 0xffffff })));
  const banner = new THREE.Mesh(new THREE.BoxGeometry(TRACK_WIDTH + 3, 2.8, 1.4), new THREE.MeshLambertMaterial({ color: 0xf85149 }));
  banner.position.y = 8.5;
  archGroup.add(banner);
  for (const sx of [-TRACK_WIDTH / 2, TRACK_WIDTH / 2]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 9.5, 8), new THREE.MeshLambertMaterial({ color: 0xf2cc60 }));
    post.position.set(sx, 4.75, 0);
    archGroup.add(post);
  }
  archGroup.position.set(startWp.x, 0.05, startWp.z);
  archGroup.rotation.y = startAng;
  scene.add(archGroup);

  // Boost Pads & Item Boxes
  const boostPads = [];
  const itemBoxes = [];
  for (let i = 7; i < NUM_WP; i += 11) {
    const wp = WAYPOINTS[i];
    const nwp = WAYPOINTS[(i + 1) % NUM_WP];
    const ang = Math.atan2(nwp.x - wp.x, nwp.z - wp.z);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.36, 7.5), new THREE.MeshBasicMaterial({ color: 0x58a6ff }));
    pad.position.set(wp.x, 0.08, wp.z);
    pad.rotation.y = ang;
    scene.add(pad);
    boostPads.push({ x: wp.x, z: wp.z });
  }
  for (let i = 4; i < NUM_WP; i += 9) {
    const wp = WAYPOINTS[i];
    const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 2.5), new THREE.MeshBasicMaterial({ color: 0xf2cc60 }));
    boxMesh.position.set(wp.x, 2.1, wp.z);
    scene.add(boxMesh);
    itemBoxes.push({ x: wp.x, z: wp.z, mesh: boxMesh, respawn: 0 });
  }

  // Scenery Trees & Grandstands
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5c3a21 });
  const leafMat = new THREE.MeshLambertMaterial({ color: 0x226b2a });
  for (let i = 0; i < 140; i++) {
    const tx = (Math.random() - 0.5) * 900;
    const tz = (Math.random() - 0.5) * 900;
    if (WAYPOINTS.some((w) => Math.hypot(tx - w.x, tz - w.z) < TRACK_WIDTH + 12)) continue;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 5, 6), trunkMat);
    trunk.position.set(tx, 2.5, tz);
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.ConeGeometry(4.2, 9.5, 7), leafMat);
    crown.position.set(tx, 8.2, tz);
    scene.add(crown);
  }

  // Detailed Kart Builder with Spinning & Steering Wheels!
  function createDetailedKart(bodyColor, hatColor) {
    const g = new THREE.Group();
    const bodyMat = new THREE.MeshLambertMaterial({ color: bodyColor });
    const darkMat = new THREE.MeshLambertMaterial({ color: 0x21262d });
    const chromeMat = new THREE.MeshLambertMaterial({ color: 0xc9d1d9 });

    // Main Chassis & Nose Cone
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.75, 3.8), bodyMat);
    chassis.position.y = 0.7;
    g.add(chassis);
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.0), bodyMat);
    nose.position.set(0, 0.65, 2.1);
    g.add(nose);

    // Rear Spoiler + Dual Exhaust Pipes
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 0.7), darkMat);
    spoiler.position.set(0, 1.65, -1.7);
    g.add(spoiler);
    for (const ex of [-0.55, 0.55]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.9, 8), chromeMat);
      pipe.rotation.x = Math.PI / 2.6;
      pipe.position.set(ex, 1.15, -2.0);
      g.add(pipe);
    }

    // Driver Seat, Torso, Head & Hat
    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.85, 0.8), bodyMat);
    torso.position.set(0, 1.35, -0.2);
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 10), new THREE.MeshLambertMaterial({ color: 0xf4c7a1 }));
    head.position.set(0, 2.05, -0.2);
    g.add(head);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.58, 0.35, 10), new THREE.MeshLambertMaterial({ color: hatColor }));
    hat.position.set(0, 2.45, -0.2);
    g.add(hat);

    // 4 Spinning Wheels (Front 2 have steering pivots!)
    const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.48, 12);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelMat = new THREE.MeshLambertMaterial({ color: 0x111111 });

    const makeWheel = (x, z) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, 0.54, z);
      const wMesh = new THREE.Mesh(wheelGeo, wheelMat);
      // Rim hubcap so spinning is clearly visible!
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.22), chromeMat);
      wMesh.add(rim);
      pivot.add(wMesh);
      g.add(pivot);
      return { pivot, wMesh };
    };

    const fl = makeWheel(-1.3, 1.35);
    const fr = makeWheel(1.3, 1.35);
    const rl = makeWheel(-1.35, -1.25);
    const rr = makeWheel(1.35, -1.25);

    // Lakitu Rescue Cloud (hidden until rescuing!)
    const lakitu = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lakitu.position.set(0, 4.2, 0);
    lakitu.visible = false;
    g.add(lakitu);

    return { group: g, fl, fr, rl, rr, lakitu };
  }

  // Build 12 Racers (YOU + 11 AI Racers)
  const racers = [];
  for (let i = 0; i < 12; i++) {
    const isPlayer = i === 0;
    const ch = isPlayer ? stats.ch : CHARACTERS[(i + 1) % CHARACTERS.length];
    const kartRig = createDetailedKart(ch.color, ch.hat);
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -4.5 : 4.5;
    const rx = startWp.x - Math.sin(startAng) * (row * 5.5) + Math.cos(startAng) * side;
    const rz = startWp.z - Math.cos(startAng) * (row * 5.5) - Math.sin(startAng) * side;
    kartRig.group.position.set(rx, 0, rz);
    kartRig.group.rotation.y = startAng;
    scene.add(kartRig.group);

    racers.push({
      id: i,
      name: isPlayer ? "YOU" : ch.name,
      isPlayer,
      x: rx,
      y: 0,
      z: rz,
      angle: startAng,
      speed: 0,
      maxSpeed: isPlayer ? stats.maxSpeed : 49 + Math.random() * 7,
      accel: isPlayer ? stats.accel : 35,
      handling: isPlayer ? stats.handling : 2.2,
      boostTimer: 0,
      spinTimer: 0,
      offTrackTimer: 0,
      rescueTimer: 0,
      driftCharge: 0,
      wpIndex: 1,
      lap: 1,
      totalProgress: 0,
      item: null,
      finished: false,
      rig: kartRig,
    });
  }

  const player = racers[0];
  const shells = [];
  const bananas = [];
  const finishedOrder = [];
  const keys = {};
  let running = true;
  let raceDone = false;
  let countdown = 3.2;

  function useItem() {
    if (!player.item || countdown > 0.5) return;
    const it = player.item;
    player.item = null;
    if (it === "Mushroom") {
      player.boostTimer = 1.5;
      sfx.dash();
    } else if (it === "Triple Mushroom") {
      player.boostTimer = 3.2;
      sfx.dash();
    } else if (it === "Super Star") {
      player.boostTimer = 4.2;
      sfx.victory();
    } else if (it === "Lightning") {
      for (const r of racers) {
        if (!r.isPlayer) r.speed *= 0.45;
      }
      sfx.bossRoar();
    } else if (it === "Bob-omb") {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 10), new THREE.MeshBasicMaterial({ color: 0xff7b72 }));
      sm.position.set(player.x + Math.sin(player.angle) * 3.5, 1.0, player.z + Math.cos(player.angle) * 3.5);
      scene.add(sm);
      shells.push({
        x: sm.position.x, z: sm.position.z,
        vx: Math.sin(player.angle) * 105, vz: Math.cos(player.angle) * 105,
        owner: 0, life: 3.5, mesh: sm,
      });
      sfx.kill();
    } else if (it === "Green Shell") {
      const sm = new THREE.Mesh(new THREE.SphereGeometry(0.9, 10, 10), new THREE.MeshBasicMaterial({ color: 0x3fb950 }));
      sm.position.set(player.x + Math.sin(player.angle) * 3.2, 1.0, player.z + Math.cos(player.angle) * 3.2);
      scene.add(sm);
      shells.push({
        x: sm.position.x, z: sm.position.z,
        vx: Math.sin(player.angle) * 95, vz: Math.cos(player.angle) * 95,
        owner: 0, life: 3.5, mesh: sm,
      });
      sfx.shoot();
    } else if (it === "Banana") {
      const bm = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.3, 6), new THREE.MeshBasicMaterial({ color: 0xf2cc60 }));
      bm.position.set(player.x - Math.sin(player.angle) * 3.8, 0.7, player.z - Math.cos(player.angle) * 3.8);
      scene.add(bm);
      bananas.push({ x: bm.position.x, z: bm.position.z, mesh: bm });
      sfx.pickup();
    }
  }

  const onKeyDown = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = true;
    if (k === "e" || k === "f") useItem();
  };
  const onKeyUp = (e) => {
    const k = e.key.toLowerCase();
    keys[k] = false;
    if ((k === "shift" || k === " ") && player.driftCharge >= 0.75) {
      player.boostTimer = Math.max(player.boostTimer, 1.05);
      sfx.dash();
    }
    if (k === "shift" || k === " ") player.driftCharge = 0;
  };
  const onResize = () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  };

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("resize", onResize);

  const kartSync = createPartyPlayerSync("kart");
  const kartRemoteMeshes = new Map();

  function makeKartNameSprite(text) {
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
    sp.scale.set(5.5, 1.4, 1);
    sp.position.set(0, 3.4, 0);
    return sp;
  }

  let prev = performance.now();
  function animate(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;

    kartSync.sendState({
      x: player.x,
      y: player.y,
      z: player.z,
      angle: player.angle,
      totalProgress: player.totalProgress,
      lap: player.lap,
      finished: player.finished,
    });
    const activeKartIds = new Set();
    const remoteStandings = [];
    for (const rp of kartSync.getRemotePlayers()) {
      if (typeof rp.x !== "number" || typeof rp.z !== "number") continue;
      activeKartIds.add(rp.id);
      if (typeof rp.totalProgress === "number") {
        remoteStandings.push({ isPlayer: false, totalProgress: rp.totalProgress, name: rp.name });
      }
      let entry = kartRemoteMeshes.get(rp.id);
      if (!entry) {
        const rig = createDetailedKart(0x39c5cf, "cap");
        rig.group.add(makeKartNameSprite(rp.name));
        scene.add(rig.group);
        entry = { grp: rig.group };
        kartRemoteMeshes.set(rp.id, entry);
      }
      entry.grp.position.set(rp.x, rp.y ?? 0, rp.z);
      entry.grp.rotation.y = rp.angle || 0;
    }
    for (const [id, entry] of kartRemoteMeshes.entries()) {
      if (!activeKartIds.has(id)) {
        scene.remove(entry.grp);
        kartRemoteMeshes.delete(id);
      }
    }

    if (countdown > 0) {
      countdown -= dt;
      bannerEl.classList.remove("hidden");
      bannerEl.textContent = countdown > 0.5 ? `RACE STARTS IN ${Math.ceil(countdown - 0.5)}...` : "GO!";
    } else if (!player.finished && player.rescueTimer <= 0) {
      bannerEl.classList.add("hidden");
    }

    for (const ib of itemBoxes) {
      if (ib.respawn > 0) {
        ib.respawn -= dt;
        ib.mesh.visible = ib.respawn <= 0;
      } else {
        ib.mesh.rotation.y += dt * 2.5;
        ib.mesh.rotation.x += dt * 1.5;
      }
    }

    for (const r of racers) {
      if (countdown > 0.5) continue;

      // Lakitu Rescue Carry Back to Track (prevents grass shortcuts!)
      if (r.rescueTimer > 0) {
        r.rescueTimer -= dt;
        r.rig.lakitu.visible = true;
        r.y = 3.5;
        const safeWp = WAYPOINTS[(r.wpIndex - 1 + NUM_WP) % NUM_WP];
        const nextSafe = WAYPOINTS[r.wpIndex];
        r.x += (safeWp.x - r.x) * Math.min(1, dt * 6);
        r.z += (safeWp.z - r.z) * Math.min(1, dt * 6);
        r.angle = Math.atan2(nextSafe.x - safeWp.x, nextSafe.z - safeWp.z);
        r.speed = 0;
        if (r.rescueTimer <= 0) {
          r.y = 0;
          r.rig.lakitu.visible = false;
        }
        r.rig.group.position.set(r.x, r.y, r.z);
        r.rig.group.rotation.y = r.angle;
        continue;
      }

      if (r.spinTimer > 0) {
        r.spinTimer -= dt;
        r.rig.group.rotation.y += dt * 14;
        r.speed *= 0.92;
        continue;
      }
      if (r.boostTimer > 0) r.boostTimer -= dt;

      let steerVisual = 0;
      if (r.isPlayer && !r.finished) {
        const accel = keys["w"] || keys["arrowup"] ? 1 : keys["s"] || keys["arrowdown"] ? -0.6 : 0;
        const turn = (keys["a"] || keys["arrowleft"] ? 1 : 0) - (keys["d"] || keys["arrowright"] ? 1 : 0);
        steerVisual = turn * 0.42;
        const drifting = (keys["shift"] || keys[" "]) && Math.abs(turn) > 0 && r.speed > 20;

        if (drifting) {
          r.driftCharge += dt;
          r.angle += turn * (r.handling + 0.5) * dt;
        } else {
          r.angle += turn * r.handling * dt * (r.speed >= 0 ? 1 : -1);
        }

        const topSpd = r.boostTimer > 0 ? r.maxSpeed + 18 : r.maxSpeed;
        if (accel > 0) r.speed = Math.min(topSpd, r.speed + r.accel * dt);
        else if (accel < 0) r.speed = Math.max(-22, r.speed - 45 * dt);
        else r.speed *= 0.98;
      } else {
        const targetWp = WAYPOINTS[r.wpIndex];
        const desiredAng = Math.atan2(targetWp.x - r.x, targetWp.z - r.z);
        let diff = desiredAng - r.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        steerVisual = Math.max(-0.4, Math.min(0.4, diff));
        r.angle += Math.max(-2.4 * dt, Math.min(2.4 * dt, diff));
        const topSpd = r.boostTimer > 0 ? r.maxSpeed + 16 : r.maxSpeed;
        r.speed = Math.min(topSpd, r.speed + r.accel * dt);
      }

      r.x += Math.sin(r.angle) * r.speed * dt;
      r.z += Math.cos(r.angle) * r.speed * dt;
      r.rig.group.position.set(r.x, 0, r.z);
      r.rig.group.rotation.y = r.angle;

      // Spin all 4 wheels + steer front 2 wheels!
      const wheelSpin = r.speed * dt * 1.8;
      r.rig.fl.pivot.rotation.y = steerVisual;
      r.rig.fr.pivot.rotation.y = steerVisual;
      r.rig.fl.wMesh.rotation.x += wheelSpin;
      r.rig.fr.wMesh.rotation.x += wheelSpin;
      r.rig.rl.wMesh.rotation.x += wheelSpin;
      r.rig.rr.wMesh.rotation.x += wheelSpin;

      // Check Off-Track (Prevent Grass Shortcuts!)
      let minTrackDist = Infinity;
      for (const w of WAYPOINTS) {
        const d = Math.hypot(r.x - w.x, r.z - w.z);
        if (d < minTrackDist) minTrackDist = d;
      }
      if (minTrackDist > TRACK_WIDTH / 2 + 6) {
        r.offTrackTimer += dt;
        r.speed *= 0.95; // Slow down on grass
        if (r.offTrackTimer >= 0.75 || minTrackDist > TRACK_WIDTH / 2 + 16) {
          r.offTrackTimer = 0;
          r.rescueTimer = 1.05;
          if (r.isPlayer) {
            sfx.playerHurt();
            bannerEl.classList.remove("hidden");
            bannerEl.textContent = "LAKITU RESCUE — STAY ON THE TRACK!";
          }
        }
      } else {
        r.offTrackTimer = 0;
      }

      for (const bp of boostPads) {
        if (Math.hypot(r.x - bp.x, r.z - bp.z) <= 5.5) {
          r.boostTimer = Math.max(r.boostTimer, 1.1);
          if (r.isPlayer) sfx.dash();
        }
      }

      for (const ib of itemBoxes) {
        if (ib.respawn <= 0 && Math.hypot(r.x - ib.x, r.z - ib.z) <= 4.0) {
          ib.respawn = 5.0;
          ib.mesh.visible = false;
          if (r.isPlayer && !r.item) {
            const pool = ["Mushroom", "Triple Mushroom", "Super Star", "Lightning", "Bob-omb", "Green Shell", "Banana"];
            r.item = pool[Math.floor(Math.random() * pool.length)];
            sfx.chestOpen();
          }
        }
      }

      const wp = WAYPOINTS[r.wpIndex];
      if (Math.hypot(r.x - wp.x, r.z - wp.z) <= TRACK_WIDTH + 10) {
        r.wpIndex = (r.wpIndex + 1) % NUM_WP;
        if (r.wpIndex === 1) {
          r.lap += 1;
          if (r.lap > 3 && !r.finished) {
            r.finished = true;
            finishedOrder.push(r);
            r.totalProgress = 1000000 - finishedOrder.length * 1000;
            if (r.isPlayer && !raceDone) {
              raceDone = true;
              sfx.victory();
              const pRank = finishedOrder.indexOf(r) + 1;
              if (pRank === 1) incrementStat("kartWins", 1);
              const suf = pRank === 1 ? "st" : pRank === 2 ? "nd" : pRank === 3 ? "rd" : "th";
              const sorted = [...racers].sort((a, b) => b.totalProgress - a.totalProgress);
              bannerEl.classList.remove("hidden");
              bannerEl.textContent = `FINISHED ${pRank}${suf} / 12! LOADING NEXT RACE...`;
              onRaceFinished(sorted);
            }
          } else if (r.isPlayer && r.lap <= 3) {
            sfx.levelUp();
          }
        }
      }
      if (!r.finished) {
        r.totalProgress = r.lap * 1000 + r.wpIndex * 10 - Math.hypot(r.x - wp.x, r.z - wp.z) * 0.05;
      }
    }

    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.life -= dt;
      s.mesh.position.set(s.x, 1.0, s.z);
      let rem = s.life <= 0;
      for (const r of racers) {
        if (r.id !== s.owner && Math.hypot(r.x - s.x, r.z - s.z) <= 3.0) {
          r.spinTimer = 1.2;
          rem = true;
          sfx.hit();
          break;
        }
      }
      if (rem) {
        scene.remove(s.mesh);
        shells.splice(i, 1);
      }
    }

    for (let i = bananas.length - 1; i >= 0; i--) {
      const b = bananas[i];
      for (const r of racers) {
        if (Math.hypot(r.x - b.x, r.z - b.z) <= 2.6) {
          r.spinTimer = 1.1;
          scene.remove(b.mesh);
          bananas.splice(i, 1);
          sfx.hit();
          break;
        }
      }
    }

    camera.position.set(
      player.x - Math.sin(player.angle) * 11,
      5.8 + player.y,
      player.z - Math.cos(player.angle) * 11
    );
    camera.lookAt(player.x + Math.sin(player.angle) * 8, 1.6 + player.y, player.z + Math.cos(player.angle) * 8);

    const sorted = [...racers, ...remoteStandings].sort((a, b) => b.totalProgress - a.totalProgress);
    const rank = sorted.findIndex((r) => r.isPlayer) + 1;
    const suffix = rank === 1 ? "st" : rank === 2 ? "nd" : rank === 3 ? "rd" : "th";
    posEl.textContent = `${rank}${suffix} / ${sorted.length}`;
    lapEl.textContent = `LAP ${Math.min(3, player.lap)} / 3`;
    speedEl.textContent = `${Math.round(Math.abs(player.speed) * 2.2)} km/h`;
    itemEl.textContent = player.item ? `ITEM: ${player.item.toUpperCase()} (E)` : "NO ITEM";

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);

  return () => {
    running = false;
    kartSync.destroy();
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("keyup", onKeyUp);
    window.removeEventListener("resize", onResize);
    renderer.dispose();
  };
}
