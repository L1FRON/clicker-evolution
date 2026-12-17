// Clicker Evolution 2.0 — Сучасний Web Audio API синтезатор (без зовнішніх аудіофайлів)
window.CE_AUDIO = (function () {
  const PENTA = [1, 1.06, 1.122, 1.189, 1.26, 1.335, 1.414, 1.498];
  let ctx = null;
  let masterGain = null;
  let musicGain = null;
  let delayNode = null;
  let delayFb = null;
  let delayWet = null;
  let musicTimer = null;
  let chordIdx = 0;

  let settings = { sound: true, music: false, sfxVolume: 0.8, musicVolume: 0.6 };

  function mtof(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      masterGain = ctx.createGain();
      masterGain.gain.value = settings.sfxVolume;

      // М'яка мікрореверберація / відлуння для об'єму
      delayNode = ctx.createDelay(0.5);
      delayNode.delayTime.value = 0.095;
      delayFb = ctx.createGain();
      delayFb.gain.value = 0.24;
      delayWet = ctx.createGain();
      delayWet.gain.value = 0.22;

      delayNode.connect(delayFb);
      delayFb.connect(delayNode);
      delayNode.connect(delayWet);
      delayWet.connect(masterGain);

      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = settings.musicVolume * 0.22;
      musicGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function bell(freq, startTime, dur, vol = 0.25, wet = true) {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = Math.max(c.currentTime, startTime);
    const out = c.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.linearRampToValueAtTime(vol, t + 0.005);
    out.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(5200, freq * 4.5), t);
    lp.frequency.exponentialRampToValueAtTime(Math.max(900, freq * 1.4), t + dur);

    const o1 = c.createOscillator();
    o1.type = "sine";
    o1.frequency.setValueAtTime(freq, t);

    const o2 = c.createOscillator();
    o2.type = "triangle";
    o2.frequency.setValueAtTime(freq * 2.004, t);
    const g2 = c.createGain();
    g2.gain.value = 0.28;

    o1.connect(lp);
    o2.connect(g2);
    g2.connect(lp);
    lp.connect(out);
    out.connect(masterGain);
    if (wet && delayNode) out.connect(delayNode);

    o1.start(t); o2.start(t);
    o1.stop(t + dur + 0.05); o2.stop(t + dur + 0.05);
  }

  function subPunch(f0, f1, startTime, dur, vol = 0.35) {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = Math.max(c.currentTime, startTime);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  function click(combo = 1, crit = 0) {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = c.currentTime;
    const step = Math.min(PENTA.length - 1, Math.max(0, Math.floor((combo - 1) * 2.2)));
    const p = PENTA[step];
    if (crit > 0) {
      subPunch(190, 78, t, 0.12, 0.28);
      bell(mtof(88) * (0.98 + step * 0.02), t, 0.26, 0.22);
      bell(mtof(95) * (0.98 + step * 0.02), t + 0.045, 0.34, 0.22);
    } else {
      subPunch(240, 110, t, 0.045, 0.22);
      bell(940 * p * (0.98 + Math.random() * 0.04), t, 0.065, 0.15, false);
    }
  }

  function playUpgrade() {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = c.currentTime;
    subPunch(200, 320, t, 0.09, 0.18);
    bell(mtof(84), t, 0.18, 0.20);
    bell(mtof(91), t + 0.055, 0.24, 0.20);
  }

  function playRarity(rarity) {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = c.currentTime;
    if (rarity === "Common") {
      subPunch(210, 95, t, 0.08, 0.24);
      bell(mtof(79), t, 0.22, 0.22);
      bell(mtof(84), t + 0.06, 0.28, 0.20);
    } else if (rarity === "Uncommon") {
      subPunch(180, 88, t, 0.10, 0.26);
      [79, 83, 86].forEach((m, i) => bell(mtof(m), t + i * 0.055, 0.32, 0.22));
    } else if (rarity === "Rare") {
      subPunch(150, 68, t, 0.16, 0.30);
      [72, 76, 79, 84].forEach((m, i) => bell(mtof(m), t + i * 0.06, 0.45, 0.22));
      bell(mtof(96), t + 0.19, 0.55, 0.16);
    } else if (rarity === "Epic") {
      subPunch(130, 52, t, 0.26, 0.36);
      [69, 72, 76, 81, 88].forEach((m, i) => bell(mtof(m), t + i * 0.075, 0.62, 0.20));
    } else if (rarity === "Legendary") {
      subPunch(110, 44, t, 0.42, 0.42);
      [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => bell(mtof(m), t + i * 0.065, 0.95, 0.18));
    } else if (rarity === "Mythic") {
      subPunch(98, 36, t, 0.60, 0.46);
      [62, 66, 69, 74, 78, 81, 86, 93].forEach((m, i) => bell(mtof(m), t + i * 0.07, 1.2, 0.16));
    } else if (rarity === "Secret") {
      subPunch(120, 48, t + 0.12, 0.38, 0.36);
      [64, 67, 71, 74, 79, 86].forEach((m, i) => bell(mtof(m), t + 0.14 + i * 0.08, 1.0, 0.19));
    } else {
      playUpgrade();
    }
  }

  function playSfx(name) {
    const c = ensure();
    if (!c || !settings.sound) return;
    const t = c.currentTime;
    if (name === "nav") bell(1350, t, 0.035, 0.09, false);
    else if (name === "swap") { bell(520, t, 0.09, 0.12, false); bell(780, t + 0.05, 0.12, 0.10, false); }
    else if (name === "error") { subPunch(165, 110, t, 0.11, 0.22); subPunch(145, 95, t + 0.12, 0.12, 0.20); }
    else if (name === "ach") { subPunch(140, 70, t, 0.18, 0.22); [72, 76, 79, 84].forEach((m, i) => bell(mtof(m), t + i * 0.09, 0.5, 0.2)); }
    else if (name === "golden") { subPunch(160, 72, t, 0.18, 0.28); [84, 88, 91, 96, 100].forEach((m, i) => bell(mtof(m), t + i * 0.045, 0.35, 0.18)); }
    else if (name === "goldenAppear") { [96, 100, 103].forEach((m, i) => bell(mtof(m), t + i * 0.075, 0.48, 0.14)); }
    else if (name === "rebirth") {
      subPunch(120, 40, t, 0.55, 0.42);
      const ch = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]];
      ch.forEach((arr, ci) => arr.forEach(m => bell(mtof(m), t + ci * 0.26, ci === 3 ? 1.1 : 0.4, 0.14)));
    }
    else if (name === "quest") [76, 83, 88].forEach((m, i) => bell(mtof(m), t + i * 0.08, 0.42, 0.2));
    else if (name === "daily") { subPunch(140, 65, t, 0.2, 0.28); [72, 79, 84, 91].forEach((m, i) => bell(mtof(m), t + i * 0.085, 0.55, 0.2)); }
    else if (name === "event") { subPunch(100, 180, t, 0.26, 0.28); bell(mtof(81), t + 0.08, 0.52, 0.18); bell(mtof(88), t + 0.18, 0.62, 0.18); }
    else if (name === "comboTier") { bell(mtof(84), t, 0.2, 0.16); bell(mtof(91), t + 0.045, 0.24, 0.16); }
    else if (name === "ascend") { subPunch(130, 58, t, 0.24, 0.28); [79, 86, 91].forEach((m, i) => bell(mtof(m), t + i * 0.09, 0.58, 0.2)); }
    else if (name === "offline") [79, 84, 88].forEach((m, i) => bell(mtof(m), t + i * 0.11, 0.5, 0.18));
  }

  // ---- М'яка фонова музика (ембієнт-акорди) ----
  const CHORDS = [
    [57, 60, 64, 67, 71],
    [53, 57, 60, 64, 67],
    [48, 52, 55, 59, 62],
    [55, 59, 62, 66, 69]
  ];

  function playMusicChord() {
    if (!settings.music || !ctx || ctx.state !== "running") return;
    const t = ctx.currentTime;
    const ch = CHORDS[chordIdx % CHORDS.length];
    chordIdx++;
    ch.forEach((m, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 820;
      o.type = "sine";
      o.frequency.value = mtof(m);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 1.4);
      g.gain.linearRampToValueAtTime(0.0001, t + 5.6);
      o.connect(lp);
      lp.connect(g);
      g.connect(musicGain);
      o.start(t);
      o.stop(t + 5.8);
      if (i < 4) {
        const at = t + 0.5 + i * 0.9;
        const ao = ctx.createOscillator();
        const ag = ctx.createGain();
        ao.type = "sine";
        ao.frequency.value = mtof(m + 12);
        ag.gain.setValueAtTime(0.0001, at);
        ag.gain.linearRampToValueAtTime(0.09, at + 0.03);
        ag.gain.exponentialRampToValueAtTime(0.0001, at + 1.4);
        ao.connect(ag);
        ag.connect(musicGain);
        ao.start(at);
        ao.stop(at + 1.5);
      }
    });
  }

  function applySettings(s) {
    settings = Object.assign({}, settings, s);
    if (masterGain && ctx) masterGain.gain.setTargetAtTime(settings.sfxVolume, ctx.currentTime, 0.03);
    if (musicGain && ctx) musicGain.gain.setTargetAtTime(settings.musicVolume * 0.22, ctx.currentTime, 0.05);
    if (settings.music) {
      ensure();
      if (!musicTimer) {
        playMusicChord();
        musicTimer = setInterval(playMusicChord, 4800);
      }
    } else if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return { ensure, click, playUpgrade, playRarity, playSfx, applySettings };
})();
