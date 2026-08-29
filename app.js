(() => {
  "use strict";

  const canvas = document.getElementById("garden");
  const ctx = canvas.getContext("2d");
  const seedCountEl = document.getElementById("seed-count");
  const oracleText = document.getElementById("oracle-text");
  const oracleBtn = document.getElementById("oracle-btn");

  let W, H, DPR;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // --- gnarly pseudo-noise (smooth, deterministic-ish wander) ---
  function makeNoise(seed) {
    const a = Math.sin(seed * 12.9898) * 43758.5453;
    const b = Math.sin(seed * 78.233) * 12543.123;
    const s1 = a - Math.floor(a);
    const s2 = b - Math.floor(b);
    return (t) => {
      const x = t * 0.012 + s1 * 6.28;
      return (
        Math.sin(x) * 0.6 +
        Math.sin(x * 2.3 + s2 * 6.28) * 0.3 +
        Math.sin(x * 5.1 + s1 * 12.56) * 0.1
      );
    };
  }

  // global breathing wind, drifts over time
  let windPhase = Math.random() * 100;

  const tips = [];
  let seedCount = 0;

  function spawnSeed(x, y, angle, opts = {}) {
    seedCount++;
    seedCountEl.textContent = seedCount + " seed" + (seedCount === 1 ? "" : "s") + " incepted";
    const n = makeNoise(Math.random() * 9999);
    tips.push({
      x, y,
      angle: angle ?? -Math.PI / 2 + (Math.random() - 0.5) * 0.4,
      length: opts.length ?? (60 + Math.random() * 120),
      width: opts.width ?? (1.6 + Math.random() * 2.4),
      depth: opts.depth ?? 9,
      traveled: 0,
      hue: opts.hue ?? 44 + (Math.random() - 0.5) * 14,
      noise: n,
      noiseSeed: Math.random() * 1000,
      curl: (Math.random() - 0.5) * 0.9,   // tendency to spiral
      wobble: 0.12 + Math.random() * 0.22,  // gnarl amplitude
    });
  }

  function stepTip(tip, speed) {
    const step = Math.min(speed, tip.length - tip.traveled);
    if (step <= 0) return branch(tip);

    const wind = Math.sin(windPhase + tip.noiseSeed) * 0.06;
    const gnarl =
      tip.noise(tip.traveled + tip.noiseSeed) * tip.wobble + tip.curl * 0.04 + wind;
    tip.angle += gnarl;

    const nx = tip.x + Math.cos(tip.angle) * step;
    const ny = tip.y + Math.sin(tip.angle) * step;

    const life = tip.traveled / tip.length;          // 0..1 grown
    const alpha = 0.85 * (1 - life * 0.35);
    const light = 58 + (1 - life) * 14;              // brighter at the tip

    ctx.strokeStyle = `hsla(${tip.hue}, 78%, ${light}%, ${alpha})`;
    ctx.lineWidth = Math.max(0.4, tip.width * (1 - life * 0.7));
    ctx.lineCap = "round";
    ctx.shadowColor = `hsla(${tip.hue}, 90%, 60%, 0.5)`;
    ctx.shadowBlur = 8;

    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    tip.x = nx;
    tip.y = ny;
    tip.traveled += step;
    if (tip.traveled >= tip.length) return branch(tip);
  }

  function branch(tip) {
    if (tip.depth <= 0) return null;
    const children = 1 + (Math.random() < 0.55 ? 1 : 0) + (Math.random() < 0.18 ? 1 : 0);
    const out = [];
    for (let i = 0; i < children; i++) {
      const spread = (i - (children - 1) / 2) * (0.4 + Math.random() * 0.5);
      out.push({
        x: tip.x,
        y: tip.y,
        angle: tip.angle + spread + (Math.random() - 0.5) * 0.3,
        length: tip.length * (0.62 + Math.random() * 0.22),
        width: tip.width * 0.72,
        depth: tip.depth - 1,
        traveled: 0,
        hue: tip.hue + (Math.random() - 0.5) * 10,
        noise: tip.noise,
        noiseSeed: tip.noiseSeed + Math.random() * 50,
        curl: tip.curl * 0.7 + (Math.random() - 0.5) * 0.3,
        wobble: tip.wobble * 0.9 + 0.02,
      });
    }
    return out;
  }

  function frame() {
    windPhase += 0.004;

    // occasional faint ember so the void never goes fully black
    ctx.shadowBlur = 0;
    const fade = ctx.createRadialGradient(W / 2, H * 0.92, 10, W / 2, H * 0.92, Math.max(W, H));
    fade.addColorStop(0, "rgba(20, 14, 30, 0.025)");
    fade.addColorStop(1, "rgba(7, 6, 10, 0.04)");
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, W, H);

    const speed = 3.2;
    const next = [];
    for (const tip of tips) {
      const spawned = stepTip(tip, speed);
      if (spawned) next.push(...spawned);
      else next.push(tip);
    }
    tips.length = 0;
    tips.push(...next);

    requestAnimationFrame(frame);
  }

  // --- interaction ---
  canvas.addEventListener("pointerdown", (e) => {
    const r = canvas.getBoundingClientRect();
    spawnSeed(e.clientX - r.left, e.clientY - r.top);
  });

  window.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      for (let i = 0; i < 5; i++) {
        spawnSeed(Math.random() * W, H - 4, -Math.PI / 2 + (Math.random() - 0.5) * 0.6);
      }
    }
  });

  // --- the inauration oracle ---
  const OPENERS = [
    "My fellow gnarls,", "Honored tangles,", "Citizens of the burl,",
    "Knotted brethren,", "We, the twisted,", "O patient thicket,",
  ];
  const SUBJECTS = [
    "the gnarl", "this crooked hour", "our knotted inheritance",
    "the gilded bramble", "every wayward branch", "the ceremony of knots",
    "the wound that learned to bloom",
  ];
  const VERBS = [
    "is hereby inaururated", "shall twist toward the sun", "is crowned in quiet gold",
    "ascends the spiral throne", "is woven into the common root", "takes its crooked oath",
    "bends the horizon to its will",
  ];
  const TAILS = [
    "and no straight thing shall govern us.", "for the crooked are the only honest.",
    "until the last clean line is forgiven.", "that the forest may remember its name.",
    "and the wind shall write the rest.", "so that beauty need not apologize.",
    "and the gold shall not ask permission.",
  ];

  function confer() {
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const line = `${pick(OPENERS)} ${pick(SUBJECTS)} ${pick(VERBS)} ${pick(TAILS)}`;
    oracleText.style.opacity = 0;
    setTimeout(() => {
      oracleText.textContent = line;
      oracleText.style.opacity = 1;
    }, 280);
  }
  oracleBtn.addEventListener("click", confer);
  confer();

  // --- seed the first garden ---
  for (let i = 0; i < 3; i++) {
    spawnSeed(W / 2 + (Math.random() - 0.5) * 120, H - 6,
      -Math.PI / 2 + (Math.random() - 0.5) * 0.5, { depth: 10, length: 140 });
  }

  requestAnimationFrame(frame);
})();
