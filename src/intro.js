export function playIntroCutscene() {
  const overlay = document.getElementById("intro-cutscene-overlay");
  const canvas = document.getElementById("intro-cutscene-canvas");
  const skipBtn = document.getElementById("intro-skip-btn");
  if (!overlay || !canvas) return;

  overlay.classList.remove("hidden");
  const ctx = canvas.getContext("2d");
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const onResize = () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  };
  window.addEventListener("resize", onResize);

  function playSlashSfx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      if (ac.state === "suspended") ac.resume().catch(() => {});
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(1150, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.32);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.35);
    } catch {}
  }

  const stars = Array.from({ length: 150 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    r: 0.7 + Math.random() * 1.9,
    phase: Math.random() * Math.PI * 2,
    spd: 2 + Math.random() * 3.5,
    col: Math.random() < 0.15 ? "#79c0ff" : Math.random() < 0.12 ? "#f2cc60" : "#ffffff",
  }));
  const embers = Array.from({ length: 50 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 28,
    vy: -20 - Math.random() * 42,
    r: 1.2 + Math.random() * 2.4,
    col: Math.random() < 0.5 ? "#39c5cf" : "#f2cc60",
  }));
  const sparks = [];
  let slashTriggered = false;
  let done = false;
  const start = performance.now();

  function finish() {
    if (done) return;
    done = true;
    window.removeEventListener("resize", onResize);
    overlay.style.opacity = "0";
    setTimeout(() => {
      overlay.classList.add("hidden");
      overlay.style.opacity = "1";
    }, 360);
  }

  if (skipBtn) skipBtn.onclick = finish;

  // Crisp ~12-degree cut passing dead-center through "EPIC BATTLEGROUNDS"
  function getCutLine() {
    const dy = h * 0.14;
    return { x1: w + 120, y1: h / 2 - dy, x2: -120, y2: h / 2 + dy };
  }

  function drawTitleHalf(text, ox, oy, rotRad, alpha, side) {
    const { x1, y1, x2, y2 } = getCutLine();
    ctx.save();
    ctx.translate(w / 2 + ox, h / 2 + oy);
    ctx.rotate(rotRad);
    ctx.translate(-w / 2, -h / 2);

    if (side) {
      ctx.beginPath();
      if (side === "top") {
        ctx.moveTo(x2, y2);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, -200);
        ctx.lineTo(x2, -200);
      } else {
        ctx.moveTo(x2, y2);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1, h + 200);
        ctx.lineTo(x2, h + 200);
      }
      ctx.closePath();
      ctx.clip();
    }

    ctx.globalAlpha = alpha;
    const fontSize = Math.max(30, Math.min(78, Math.floor(w * 0.068)));
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const grad = ctx.createLinearGradient(w * 0.2, h * 0.42, w * 0.8, h * 0.58);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, "#79c0ff");
    grad.addColorStop(0.65, "#f2cc60");
    grad.addColorStop(1, "#ff7b72");

    ctx.shadowColor = "rgba(57, 197, 207, 0.75)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = grad;
    ctx.fillText(text, w / 2, h / 2);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.5)";
    ctx.strokeText(text, w / 2, h / 2);

    // Glowing cut edge along the slice
    if (side) {
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = "#39c5cf";
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x2, y2);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function frame(now) {
    if (done) return;
    const t = (now - start) / 1000;
    if (t >= 3.6) {
      finish();
      return;
    }

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.72);
    bg.addColorStop(0, "#151d2e");
    bg.addColorStop(1, "#05070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Twinkling starfield across the entire screen (including behind the cut!)
    for (const st of stars) {
      const tw = 0.45 + 0.55 * Math.sin(t * st.spd + st.phase);
      ctx.fillStyle = st.col;
      ctx.globalAlpha = tw;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const e of embers) {
      e.x += e.vx * 0.016;
      e.y += e.vy * 0.016;
      if (e.y < -10) { e.y = h + 10; e.x = Math.random() * w; }
      ctx.fillStyle = e.col;
      ctx.globalAlpha = 0.65;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    let sx = 0;
    let sy = 0;
    if (t >= 1.25 && t <= 1.75) {
      const mag = (1 - (t - 1.25) / 0.5) * 16;
      sx = (Math.random() - 0.5) * mag;
      sy = (Math.random() - 0.5) * mag;
    }
    ctx.save();
    ctx.translate(sx, sy);

    const { x1, y1, x2, y2 } = getCutLine();
    const cutAng = Math.atan2(y2 - y1, x2 - x1);

    if (t < 1.2) {
      // Phase 1: Title Slam & Sword Charge
      const enter = Math.min(1, t / 0.42);
      const scale = 1.28 - 0.28 * enter;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-w / 2, -h / 2);
      drawTitleHalf("EPIC BATTLEGROUNDS", 0, 0, 0, enter, null);
      ctx.restore();

      if (t > 0.75) {
        const charge = (t - 0.75) / 0.45;
        ctx.fillStyle = `rgba(57, 197, 207, ${charge * 0.65})`;
        ctx.beginPath();
        ctx.arc(w * 0.9, y1 + 10, 8 + charge * 28, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Phase 2: Katana sweeps cleanly across the center of the letters!
      const post = t - 1.2;
      const slashProg = Math.min(1, post / 0.34);

      if (!slashTriggered) {
        slashTriggered = true;
        playSlashSfx();
      }

      // Emit sparks right along the blade tip as it cuts through the text
      if (slashProg < 1) {
        const tipX = x1 + (x2 - x1) * slashProg;
        const tipY = y1 + (y2 - y1) * slashProg;
        for (let i = 0; i < 6; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 110 + Math.random() * 420;
          sparks.push({
            x: tipX,
            y: tipY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.65 + Math.random() * 0.6,
            col: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? "#39c5cf" : "#f2cc60",
          });
        }
      }

      // Split starts right as the blade passes middle (post > 0.22)
      const splitT = Math.max(0, Math.min(1, (post - 0.22) / 1.1));
      const easeSplit = 1 - Math.pow(1 - splitT, 3);
      const fadeOut = t > 2.85 ? Math.max(0, 1 - (t - 2.85) / 0.75) : 1;

      if (post < 0.22) {
        drawTitleHalf("EPIC BATTLEGROUNDS", 0, 0, 0, 1, null);
      } else {
        drawTitleHalf("EPIC BATTLEGROUNDS", -easeSplit * 36, -easeSplit * 32, -easeSplit * 0.055, fadeOut, "top");
        drawTitleHalf("EPIC BATTLEGROUNDS", easeSplit * 44, easeSplit * 46, easeSplit * 0.07, fadeOut, "bottom");
      }

      // Glowing slash trail behind the blade
      const trailAlpha = Math.max(0, 1 - Math.max(0, post - 0.34) / 0.95) * fadeOut;
      if (trailAlpha > 0) {
        const curX = x1 + (x2 - x1) * slashProg;
        const curY = y1 + (y2 - y1) * slashProg;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${trailAlpha})`;
        ctx.shadowColor = "#39c5cf";
        ctx.shadowBlur = 32;
        ctx.lineWidth = Math.max(2, 14 * trailAlpha);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(curX, curY);
        ctx.stroke();
        ctx.restore();
      }

      // Detailed glowing Katana sweeping across
      if (post < 0.6) {
        const bx = x1 + (x2 - x1) * slashProg;
        const by = y1 + (y2 - y1) * slashProg;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(cutAng);
        // Blade
        ctx.fillStyle = "#f8fafc";
        ctx.shadowColor = "#39c5cf";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(-170, -6);
        ctx.lineTo(75, -6);
        ctx.lineTo(95, 0);
        ctx.lineTo(75, 6);
        ctx.lineTo(-170, 6);
        ctx.closePath();
        ctx.fill();
        // Cyan plasma edge
        ctx.fillStyle = "#39c5cf";
        ctx.fillRect(-165, 2, 235, 3);
        // Gold guard + hilt
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(-176, -18, 10, 36);
        ctx.fillStyle = "#1f2937";
        ctx.fillRect(-220, -5, 44, 10);
        ctx.restore();
      }

      // Impact flash at slice completion
      if (post >= 0.22 && post < 0.36) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - (post - 0.22) / 0.14) * 0.48})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * 0.016;
        sp.y += sp.vy * 0.016;
        sp.vy += 280 * 0.016;
        sp.life -= 0.016;
        if (sp.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        ctx.fillStyle = sp.col;
        ctx.globalAlpha = Math.min(1, sp.life * 1.4) * fadeOut;
        ctx.fillRect(sp.x - 2, sp.y - 2, 4.5, 4.5);
      }
      ctx.globalAlpha = 1;
    }

    ctx.restore();
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
