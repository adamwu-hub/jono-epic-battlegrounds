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

  // Subtle synthesized sword slash sound (safe if AudioContext blocked before gesture)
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
      osc.frequency.setValueAtTime(980, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.24);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    } catch {}
  }

  const embers = Array.from({ length: 48 }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 28,
    vy: -18 - Math.random() * 40,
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

  function drawTitle(text, ox, oy, alpha, clipSide) {
    ctx.save();
    if (clipSide) {
      ctx.beginPath();
      if (clipSide === "top") {
        ctx.moveTo(0, 0);
        ctx.lineTo(w, 0);
        ctx.lineTo(0, h);
      } else {
        ctx.moveTo(w, 0);
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
      }
      ctx.closePath();
      ctx.clip();
    }
    ctx.globalAlpha = alpha;
    ctx.translate(ox, oy);
    const fontSize = Math.max(30, Math.min(76, Math.floor(w * 0.068)));
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const grad = ctx.createLinearGradient(w * 0.2, h * 0.42, w * 0.8, h * 0.58);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.35, "#79c0ff");
    grad.addColorStop(0.65, "#f2cc60");
    grad.addColorStop(1, "#ff7b72");

    ctx.shadowColor = "rgba(57, 197, 207, 0.75)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = grad;
    ctx.fillText(text, w / 2, h / 2);

    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.strokeText(text, w / 2, h / 2);
    ctx.restore();
  }

  function frame(now) {
    if (done) return;
    const t = (now - start) / 1000;
    if (t >= 3.35) {
      finish();
      return;
    }

    ctx.clearRect(0, 0, w, h);
    const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, "#151d2e");
    bg.addColorStop(1, "#05070c");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Floating embers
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

    // Screen shake right at slash impact (1.45s - 1.78s)
    let sx = 0;
    let sy = 0;
    if (t >= 1.45 && t <= 1.82) {
      const mag = (1 - (t - 1.45) / 0.37) * 14;
      sx = (Math.random() - 0.5) * mag;
      sy = (Math.random() - 0.5) * mag;
    }
    ctx.save();
    ctx.translate(sx, sy);

    if (t < 1.45) {
      // Phase 1: Title slam & charge
      const enter = Math.min(1, t / 0.45);
      const scale = 1.25 - 0.25 * enter;
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.scale(scale, scale);
      ctx.translate(-w / 2, -h / 2);
      drawTitle("EPIC BATTLEGROUNDS", 0, 0, enter, null);
      ctx.restore();

      if (t > 0.9) {
        const charge = (t - 0.9) / 0.55;
        ctx.fillStyle = `rgba(242, 204, 96, ${charge * 0.55})`;
        ctx.beginPath();
        ctx.arc(w * 0.88, h * 0.14, 10 + charge * 26, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // Phase 2: Sword Slash & Split!
      if (!slashTriggered) {
        slashTriggered = true;
        playSlashSfx();
        for (let i = 0; i < 65; i++) {
          const p = Math.random();
          const px = w * (1 - p);
          const py = h * p;
          const ang = Math.random() * Math.PI * 2;
          const spd = 120 + Math.random() * 440;
          sparks.push({
            x: px,
            y: py,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            life: 0.7 + Math.random() * 0.6,
            col: i % 3 === 0 ? "#ffffff" : i % 2 === 0 ? "#39c5cf" : "#f2cc60",
          });
        }
      }

      const post = t - 1.45;
      const splitDist = Math.min(1, post / 0.85) * 44;
      const fadeOut = t > 2.65 ? Math.max(0, 1 - (t - 2.65) / 0.7) : 1;

      drawTitle("EPIC BATTLEGROUNDS", -splitDist * 0.75, -splitDist * 0.55, fadeOut, "top");
      drawTitle("EPIC BATTLEGROUNDS", splitDist * 0.75, splitDist * 0.55, fadeOut, "bottom");

      // Sword blade sweeping diagonally from top-right to bottom-left
      const bladeP = Math.min(1, post / 0.22);
      const bx = w * (1 - bladeP);
      const by = h * bladeP;
      if (post < 0.45) {
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-Math.PI / 4);
        ctx.fillStyle = "#e6edf3";
        ctx.shadowColor = "#39c5cf";
        ctx.shadowBlur = 22;
        ctx.fillRect(-120, -5, 220, 10);
        ctx.fillStyle = "#f2cc60";
        ctx.fillRect(92, -16, 12, 32);
        ctx.fillStyle = "#8b4513";
        ctx.fillRect(104, -5, 36, 10);
        ctx.restore();
      }

      // Blinding diagonal slash line
      const slashAlpha = Math.max(0, 1 - post / 1.1) * fadeOut;
      if (slashAlpha > 0) {
        ctx.save();
        ctx.strokeStyle = `rgba(255, 255, 255, ${slashAlpha})`;
        ctx.shadowColor = "#39c5cf";
        ctx.shadowBlur = 35;
        ctx.lineWidth = Math.max(2, 16 * (1 - post / 1.1));
        ctx.beginPath();
        ctx.moveTo(w, 0);
        ctx.lineTo(0, h);
        ctx.stroke();
        ctx.restore();
      }

      // Impact flash
      if (post < 0.16) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(1 - post / 0.16) * 0.55})`;
        ctx.fillRect(0, 0, w, h);
      }

      // Sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * 0.016;
        sp.y += sp.vy * 0.016;
        sp.vy += 260 * 0.016;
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
