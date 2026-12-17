// Clicker Evolution 2.0 — Жива 2D/3D-ілюзія сцени на HTML5 Canvas (частинки, зорі, орбіти, спалахи, золотий куб, числа)
window.CE_STAGE = (function () {
  let canvas, ctx, w = 1, h = 1, dpr = 1;
  let rafId = null, lastTs = 0, time = 0;

  let punch = 0, punchVel = 0, shake = 0;
  let bgHue = 46, targetHue = 46;
  let morphT = 0, morphActive = false, morphColor = "#ffc840", morphGrand = false;

  const stars = [];
  const particles = [];
  const floaters = [];
  const shockwaves = [];

  let golden = { active: false, x: 0.5, y: 0.45, r: 28, phase: 0 };
  let callbacks = { getItem: () => null, getEvent: () => null, getLowQ: () => false, getCombo: () => 1, getComboFx: () => true, onClick: () => {}, onGolden: () => {} };

  function init(canvasEl, cbs) {
    canvas = canvasEl;
    ctx = canvas.getContext("2d");
    callbacks = Object.assign(callbacks, cbs);
    resize();
    window.addEventListener("resize", resize);
    canvas.addEventListener("pointerdown", handlePointer);

    for (let i = 0; i < 95; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        s: 0.6 + Math.random() * 1.9,
        a: 0.2 + Math.random() * 0.65,
        sp: 0.008 + Math.random() * 0.025
      });
    }
    lastTs = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function handlePointer(e) {
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    // Перевірка кліку по золотому кубу
    if (golden.active) {
      const gx = golden.x * w;
      const gy = golden.y * h;
      const dist = Math.hypot(px - gx, py - gy);
      if (dist <= golden.r * 1.65) {
        burst(gx, gy, "#ffd452", 34, 240, 5);
        golden.active = false;
        callbacks.onGolden();
        return;
      }
    }
    callbacks.onClick(px, py);
  }

  function onHit(px, py, text, color, crit) {
    punchVel += crit > 0 ? 11 : 7;
    const low = callbacks.getLowQ();
    const comboBoost = callbacks.getComboFx() ? Math.min(1.8, Math.max(1, callbacks.getCombo() / 2)) : 1;
    const count = low ? (crit > 0 ? 8 : 4) : Math.round((crit > 0 ? 18 : 9) * comboBoost);
    burst(px, py, color, count, crit > 0 ? 220 : 145, crit > 0 ? 4.5 : 3.2);
    floaters.push({
      x: px + (Math.random() - 0.5) * 26,
      y: py - 14,
      vy: -88 - Math.random() * 28,
      text,
      color,
      size: crit >= 10 ? 28 : crit >= 5 ? 25 : crit > 0 ? 22 : 19,
      life: crit > 0 ? 1.05 : 0.85,
      max: crit > 0 ? 1.05 : 0.85
    });
    if (floaters.length > 26) floaters.shift();
  }

  function burst(x, y, color, count, speed, size) {
    const cap = callbacks.getLowQ() ? 90 : 280;
    for (let i = 0; i < count; i++) {
      if (particles.length >= cap) break;
      const ang = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      particles.push({
        x, y,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 35,
        g: 170,
        color,
        s: size * (0.6 + Math.random() * 0.8),
        life: 0.45 + Math.random() * 0.45,
        max: 0.9
      });
    }
  }

  function triggerMorph(rarityColor, grand) {
    morphActive = true;
    morphT = 0;
    morphColor = rarityColor;
    morphGrand = !!grand;
    shake = grand ? 12 : 6;
    const cx = w * 0.5;
    const cy = h * 0.47;
    shockwaves.push({ x: cx, y: cy, r: 24, maxR: Math.min(w, h) * (grand ? 0.65 : 0.48), color: rarityColor, life: 0.65, max: 0.65 });
    burst(cx, cy, rarityColor, callbacks.getLowQ() ? 22 : (grand ? 75 : 42), grand ? 320 : 240, grand ? 5.5 : 4.2);
  }

  function confetti(count) {
    if (callbacks.getLowQ()) count = Math.round(count * 0.4);
    const cols = ["#ff4da6", "#ffd452", "#3ce088", "#4da6ff", "#b56bff", "#3af2e0"];
    const cx = w * 0.5;
    const cy = h * 0.35;
    for (let i = 0; i < count; i++) {
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * 1.9;
      const sp = 140 + Math.random() * 240;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * sp,
        vy: Math.sin(ang) * sp - 40,
        g: 240,
        color: cols[i % cols.length],
        s: 4 + Math.random() * 4,
        life: 1.0 + Math.random() * 0.7,
        max: 1.7
      });
    }
  }

  function spawnGolden() {
    golden.active = true;
    golden.phase = 0;
    golden.x = 0.2 + Math.random() * 0.6;
    golden.y = 0.28 + Math.random() * 0.34;
    if (Math.hypot(golden.x - 0.5, golden.y - 0.47) < 0.16) {
      golden.x = golden.x < 0.5 ? 0.2 : 0.8;
    }
  }

  function hideGolden() { golden.active = false; }

  function loop(ts) {
    const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    time += dt;

    const item = callbacks.getItem();
    const ev = callbacks.getEvent();
    if (item) {
      targetHue = ev ? (item.hue * 0.55 + ev.hue * 0.45) : item.hue;
    }
    bgHue += (targetHue - bgHue) * Math.min(1, dt * 3);

    // Пружина від кліку
    punchVel += (-punch * 260 - punchVel * 19) * dt;
    punch += punchVel * dt;
    shake = Math.max(0, shake - dt * 24);

    if (morphActive) {
      morphT += dt;
      if (morphT > 0.75) morphActive = false;
    }

    draw(dt, item);
    rafId = requestAnimationFrame(loop);
  }

  function draw(dt, item) {
    if (!ctx) return;
    ctx.save();

    // Тряска камери
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
    }

    // Космічний фон із м'яким градієнтом кольору предмета
    const cx = w * 0.5;
    const cy = h * 0.47;
    const bgGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.max(w, h) * 0.78);
    bgGrad.addColorStop(0, `hsla(${bgHue}, 58%, 26%, 1)`);
    bgGrad.addColorStop(0.55, `hsla(${(bgHue + 20) % 360}, 45%, 11%, 1)`);
    bgGrad.addColorStop(1, "#070912");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-20, -20, w + 40, h + 40);

    // Далекі зорі
    for (let i = 0; i < stars.length; i++) {
      const st = stars[i];
      const sx = ((st.x + time * st.sp * 0.08) % 1) * w;
      const sy = st.y * h;
      const tw = 0.7 + 0.3 * Math.sin(time * 2.2 + i * 1.7);
      ctx.fillStyle = `rgba(255,255,255,${(st.a * tw).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.s, 0, Math.PI * 2);
      ctx.fill();
    }

    // Центральний предмет
    if (item) {
      const rar = window.CE_DATA.RARITIES[item.rarity] || window.CE_DATA.RARITIES.Common;
      const baseR = Math.min(w, h) * 0.2;
      const hoverY = Math.sin(time * 1.6) * 8;
      const breathe = 1 + Math.sin(time * 2.1) * 0.025;
      const punchScale = Math.max(0.76, 1 - Math.min(0.22, punch * 0.015));
      const morphBoost = morphActive ? 1 + Math.sin(morphT / 0.75 * Math.PI) * 0.22 : 1;
      const scale = breathe * punchScale * morphBoost;

      // Зовнішній ореол
      const glowR = baseR * (1.8 + 0.15 * Math.sin(time * 2.4)) * scale;
      const glow = ctx.createRadialGradient(cx, cy + hoverY, baseR * 0.2, cx, cy + hoverY, glowR);
      glow.addColorStop(0, rar.color + "66");
      glow.addColorStop(0.55, rar.color + "1c");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy + hoverY, glowR, 0, Math.PI * 2);
      ctx.fill();

      // Орбіти для Rare+ предметів
      const ringCount = Math.min(3, Math.max(1, rar.rank));
      ctx.save();
      ctx.translate(cx, cy + hoverY);
      for (let i = 0; i < ringCount; i++) {
        ctx.save();
        ctx.rotate(time * (0.45 + i * 0.22) * (i % 2 === 0 ? 1 : -1));
        ctx.scale(1, 0.36 + i * 0.12);
        ctx.strokeStyle = rar.color + (i === 0 ? "99" : "55");
        ctx.lineWidth = 2.4 - i * 0.4;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * (1.18 + i * 0.18) * scale, 0, Math.PI * 2);
        ctx.stroke();

        // Сяючий супутник на орбіті
        const ang = time * (1.6 - i * 0.3) + i * 2.1;
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * baseR * (1.18 + i * 0.18) * scale, Math.sin(ang) * baseR * (1.18 + i * 0.18) * scale, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Основне ядро / медальйон предмета
      const orbR = baseR * 0.92 * scale;
      const orbGrad = ctx.createRadialGradient(-orbR * 0.32, -orbR * 0.32, orbR * 0.08, 0, 0, orbR);
      orbGrad.addColorStop(0, "#ffffff");
      orbGrad.addColorStop(0.24, rar.color);
      orbGrad.addColorStop(0.75, `hsl(${item.hue}, 62%, 24%)`);
      orbGrad.addColorStop(1, "#0f1224");
      ctx.fillStyle = orbGrad;
      ctx.beginPath();
      ctx.arc(0, 0, orbR, 0, Math.PI * 2);
      ctx.fill();

      // Обідок рідкості
      ctx.strokeStyle = rar.color;
      ctx.lineWidth = 3.5;
      ctx.stroke();

      // Іконка предмета всередині сфери
      ctx.font = `${Math.round(orbR * 1.05)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(item.icon || "✨", 0, 4);
      ctx.restore();
    }

    // Ударні хвилі
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) { shockwaves.splice(i, 1); continue; }
      const k = 1 - sw.life / sw.max;
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 6 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r + (sw.maxR - sw.r) * k, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Частинки
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Золотий куб
    if (golden.active) {
      golden.phase += dt;
      const gx = golden.x * w;
      const gy = golden.y * h + Math.sin(golden.phase * 3.4) * 7;
      const gs = golden.r * (0.95 + 0.09 * Math.sin(golden.phase * 6));
      ctx.save();
      ctx.translate(gx, gy);
      const gg = ctx.createRadialGradient(0, 0, 4, 0, 0, gs * 2.1);
      gg.addColorStop(0, "rgba(255, 224, 92, 0.9)");
      gg.addColorStop(1, "rgba(255, 190, 40, 0)");
      ctx.fillStyle = gg;
      ctx.beginPath(); ctx.arc(0, 0, gs * 2.1, 0, Math.PI * 2); ctx.fill();

      ctx.rotate(golden.phase * 1.4);
      ctx.fillStyle = "#ffd452";
      ctx.strokeStyle = "#fff5c2";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-gs * 0.72, -gs * 0.72, gs * 1.44, gs * 1.44, 8);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Плаваючі числа
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) { floaters.splice(i, 1); continue; }
      const k = 1 - f.life / f.max;
      f.y += f.vy * dt;
      f.vy *= 0.96;
      ctx.globalAlpha = k < 0.65 ? 1 : (1 - k) / 0.35;
      ctx.font = `900 ${f.size}px -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(0,0,0,0.68)";
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  return { init, resize, onHit, triggerMorph, confetti, spawnGolden, hideGolden };
})();
