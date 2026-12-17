// Clicker Evolution 2.0 Web — Повна ігрова логіка, економіка, збереження та інтерфейс
(function () {
  const D = window.CE_DATA;
  const A = window.CE_AUDIO;
  const S = window.CE_STAGE;
  const SAVE_KEY = "clicker_evolution_web_v2";
  const UNITS = ["K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc", "Ud", "Dd", "Td", "Qad", "Qid"];

  const $ = id => document.getElementById(id);

  // ---- Форматування ----
  function fmt(n) {
    if (!isFinite(n) || isNaN(n)) return "0";
    if (n < 0) return "-" + fmt(-n);
    if (n < 1000) {
      if (n < 10 && n % 1 !== 0) return n.toFixed(1);
      return Math.floor(n).toString();
    }
    let i = -1;
    while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
    const f = n >= 100 ? 0 : n >= 10 ? 1 : 2;
    return n.toFixed(f) + UNITS[i];
  }

  function hms(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    if (h > 0) return `${h} год ${m} хв`;
    if (m > 0) return `${m} хв`;
    return `${s} с`;
  }

  function todayKey() {
    const d = new Date();
    return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate();
  }

  // ---- Стан ----
  function defaultState() {
    return {
      version: 2,
      coins: 0, total: 0, run: 0, best: 1, clicks: 0,
      rebirths: 0, owned: 0, active: 0, maxItem: 0,
      levels: new Array(D.upgrades.length).fill(0),
      achievements: new Array(D.achievements.length).fill(false),
      essence: 0, essenceSpent: 0,
      essenceLevels: new Array(D.essencePerks.length).fill(0),
      discovered: D.items.map((_, i) => i === 0),
      secretUnlocked: new Array(D.items.length).fill(false),
      lastDailyDay: 0, dailyStreak: 0, dailyClaimed: false,
      questDay: 0, dailyQuests: [], questsCompleted: 0,
      autoBuy: false, autoUpgrade: false, autoRebirth: false,
      sound: true, music: false, musicVolume: 0.6, sfxVolume: 0.8,
      lowQuality: false, rarityPopups: true, comboEffects: true,
      playSeconds: 0, goldenCaught: 0, offlineEarned: 0,
      maxCombo: 1.0, eventsSeen: 0,
      lastSaveMs: Date.now()
    };
  }

  let st = loadState();
  let page = "home";
  let qty = 1;
  let combo = 1.0, comboHold = 0, lastComboTier = 0;
  let frenzyUntil = 0;
  let activeEvent = null, eventUntil = 0, eventTimer = 50;
  let goldenVisible = false, goldenTimer = 14, goldenLeft = 0;
  let clickTimes = [];
  let modalOkCb = null, modalCancelCb = null;
  let toastTimer = null;
  let dirty = true;

  function sanitize(raw) {
    const base = defaultState();
    const s = Object.assign(base, raw || {});
    if (!Array.isArray(s.levels) || s.levels.length !== D.upgrades.length) {
      const nl = new Array(D.upgrades.length).fill(0);
      if (Array.isArray(s.levels)) s.levels.forEach((v, i) => { if (i < nl.length) nl[i] = Math.max(0, Math.min(D.upgrades[i].max, Number(v) || 0)); });
      s.levels = nl;
    }
    if (!Array.isArray(s.essenceLevels) || s.essenceLevels.length !== D.essencePerks.length) {
      const nl = new Array(D.essencePerks.length).fill(0);
      if (Array.isArray(s.essenceLevels)) s.essenceLevels.forEach((v, i) => { if (i < nl.length) nl[i] = Math.max(0, Math.min(D.essencePerks[i].max, Number(v) || 0)); });
      s.essenceLevels = nl;
    }
    if (!Array.isArray(s.achievements) || s.achievements.length !== D.achievements.length) {
      const na = new Array(D.achievements.length).fill(false);
      if (Array.isArray(s.achievements)) s.achievements.forEach((v, i) => { if (i < na.length) na[i] = !!v; });
      s.achievements = na;
    }
    if (!Array.isArray(s.discovered) || s.discovered.length !== D.items.length) {
      const nd = new Array(D.items.length).fill(false);
      if (Array.isArray(s.discovered)) s.discovered.forEach((v, i) => { if (i < nd.length) nd[i] = !!v; });
      s.discovered = nd;
    }
    if (!Array.isArray(s.secretUnlocked) || s.secretUnlocked.length !== D.items.length) {
      const ns = new Array(D.items.length).fill(false);
      if (Array.isArray(s.secretUnlocked)) s.secretUnlocked.forEach((v, i) => { if (i < ns.length) ns[i] = !!v; });
      s.secretUnlocked = ns;
    }
    ["coins", "total", "run", "playSeconds", "offlineEarned"].forEach(k => {
      if (!isFinite(s[k]) || isNaN(s[k]) || s[k] < 0) s[k] = 0;
    });
    s.best = Math.max(1, isFinite(s.best) ? s.best : 1);
    s.rebirths = Math.max(0, Math.min(D.rebirths.length, Number(s.rebirths) || 0));
    s.owned = Math.max(0, Math.min(D.mainItemCount - 1, Number(s.owned) || 0));
    s.maxItem = Math.max(s.owned, Math.min(D.mainItemCount - 1, Number(s.maxItem) || 0));
    for (let i = 0; i <= s.maxItem; i++) s.discovered[i] = true;
    for (let i = 0; i < D.items.length; i++) if (s.secretUnlocked[i]) s.discovered[i] = true;
    if (s.active < 0 || s.active >= D.items.length) s.active = s.owned;
    if (D.items[s.active].isSecret && !s.secretUnlocked[s.active]) s.active = s.owned;
    if (!D.items[s.active].isSecret && s.active > s.owned) s.active = s.owned;
    if (!Array.isArray(s.dailyQuests)) s.dailyQuests = [];
    return s;
  }

  function loadState() {
    try {
      const str = localStorage.getItem(SAVE_KEY);
      if (str) return sanitize(JSON.parse(str));
    } catch (e) {}
    return defaultState();
  }

  function saveState() {
    try {
      st.lastSaveMs = Date.now();
      localStorage.setItem(SAVE_KEY, JSON.stringify(st));
    } catch (e) {}
  }

  // ---- Економіка ----
  const lv = key => {
    const i = D.upgrades.findIndex(u => u.key === key);
    return i >= 0 ? (st.levels[i] || 0) : 0;
  };
  const perkLv = key => {
    const i = D.essencePerks.findIndex(p => p.key === key);
    return i >= 0 ? (st.essenceLevels[i] || 0) : 0;
  };
  function upgradeCost(u, level) {
    if (u.extFrom !== undefined && level > u.extFrom) return Math.ceil(u.extBase * Math.pow(u.extGrowth, level - u.extFrom));
    return Math.ceil(u.baseCost * Math.pow(u.growth, level));
  }
  function batchCost(u, level, q) {
    let count = 0, cost = 0;
    for (let l = level; l < u.max; l++) {
      const c = upgradeCost(u, l);
      if (!isFinite(c)) break;
      if (q === 0 ? cost + c > st.coins : count >= q) break;
      cost += c; count++;
    }
    if (count === 0 && level < u.max) { count = 1; cost = upgradeCost(u, level); }
    return { count, cost };
  }
  const ar = l => (l > 0 ? 5 * Math.pow(2, l - 1) : 0);
  const bonusFactor = () => 1 + lv("Bonus") * D.bonusPerLevel;
  const rebirthMult = () => (st.rebirths <= 0 ? 1 : D.rebirths[Math.min(st.rebirths, D.rebirths.length) - 1].multiplier);
  const itemVal = () => D.items[st.active].value;
  const secretsCount = () => D.items.reduce((a, it, i) => a + (it.isSecret && st.secretUnlocked[i] ? 1 : 0), 0);
  const discoveredCount = () => st.discovered.filter(Boolean).length;
  const relicAura = () => 1 + 0.12 * lv("RelicAura");
  function relicSum(kind) {
    const aura = relicAura();
    let sum = 0;
    D.items.forEach((it, i) => {
      if (it.isSecret && it.bonusKind === kind && st.secretUnlocked[i]) sum += it.bonusAmount * aura;
    });
    return sum;
  }
  const collectionMult = () => 1 + discoveredCount() * (0.01 + 0.03 * perkLv("CollectorGlory"));
  const isFrenzy = () => performance.now() / 1000 < frenzyUntil;
  const frenzyLeft = () => Math.max(0, frenzyUntil - performance.now() / 1000);
  const curEventKind = () => (activeEvent && performance.now() / 1000 < eventUntil ? activeEvent.kind : null);
  const eventLeft = () => (activeEvent ? Math.max(0, eventUntil - performance.now() / 1000) : 0);
  const allIncomeMult = ev => (1 + relicSum("AllIncomePct")) * collectionMult() * (ev === "GoldenRain" ? 2.5 : 1);
  const spawnDelayFactor = () => Math.max(0.35, Math.min(1, 1 / (1 + 0.08 * lv("LuckyMagnet") + 0.12 * perkLv("GoldenMagnet"))));
  const maxCombo = () => 3.0 + 0.25 * lv("ComboFocus") + relicSum("ComboBoost");
  const comboHoldSec = () => 1.6 + 0.12 * lv("ComboFocus") + relicSum("ComboBoost") * 0.8;
  const frenzyDuration = () => D.frenzySeconds + 4 * perkLv("FrenzyMastery");

  function autoRate(fr = isFrenzy(), ev = curEventKind()) {
    const a = lv("Auto");
    if (a <= 0) return 0;
    return ar(a) * itemVal() * bonusFactor() * Math.pow(1.5, lv("DoubleAuto"))
      * (1 + 0.5 * lv("AutoPower")) * rebirthMult()
      * (fr ? D.frenzyMultiplier : 1)
      * (1 + 0.25 * perkLv("EternalEngine"))
      * (1 + relicSum("AutoPct"))
      * (ev === "HyperEngine" ? 3.0 : 1.0)
      * allIncomeMult(ev);
  }

  function clickValue(fr = isFrenzy(), cb = combo, ev = curEventKind()) {
    const mIdx = Math.min(D.clickMultipliers.length - 1, lv("ClickMult"));
    const mult = D.clickMultipliers[mIdx];
    const basePart = itemVal() * bonusFactor() * rebirthMult()
      * (fr ? D.frenzyMultiplier : 1)
      * (1 + 0.25 * perkLv("AncientWisdom"))
      * (ev === "TimeAnomaly" ? 2.5 : 1.0)
      * allIncomeMult(ev);
    const synPart = autoRate(fr, ev) * D.synergyPerLevel * lv("Synergy") / D.synergyReference;
    return mult * (basePart + synPart) * Math.max(1, cb);
  }

  const critChance = (ev = curEventKind()) => Math.min(0.85, 0.05 + 0.03 * lv("Crit") + relicSum("CritChanceFlat") + (ev === "CritStorm" ? 0.25 : 0));
  const offlineCapSec = () => (2 + 2 * lv("OfflineCap")) * 3600;
  const offlineEff = () => Math.min(1.25, 0.25 + 0.05 * lv("OfflineEff") + relicSum("OfflinePct"));
  const itemCap = () => (st.rebirths < D.rebirths.length ? Math.min(D.mainItemCount - 1, D.rebirths[st.rebirths].itemsNeeded - 1) : D.mainItemCount - 1);
  function rebirthsNeededFor(idx) {
    for (let k = 0; k <= D.rebirths.length; k++) {
      const cap = k < D.rebirths.length ? D.rebirths[k].itemsNeeded - 1 : D.mainItemCount - 1;
      if (idx <= cap) return k;
    }
    return D.rebirths.length;
  }
  function canRebirth() {
    if (st.rebirths >= D.rebirths.length) return false;
    const r = D.rebirths[st.rebirths];
    return st.owned + 1 >= r.itemsNeeded && st.run >= r.coinsNeeded;
  }
  function evolutionScore() {
    const logT = st.total > 1 ? Math.log10(st.total) * 180 : 0;
    const achPts = st.achievements.filter(Boolean).length * 100;
    return Math.floor(logT + discoveredCount() * 120 + secretsCount() * 450 + st.rebirths * 1200 + achPts + st.questsCompleted * 150 + st.essenceSpent * 90);
  }
  function leagueName(sc) {
    if (sc >= 16000) return "Архітектор Вічності";
    if (sc >= 12000) return "Космічна Легенда";
    if (sc >= 8500) return "Міфічний Магнат";
    if (sc >= 5500) return "Алмазний Титан";
    if (sc >= 3500) return "Золотий Імператор";
    if (sc >= 2000) return "Срібний Новатор";
    if (sc >= 900) return "Бронзовий Шукач";
    return "Новачок Еволюції";
  }

  function describeRelic(it) {
    if (it.bonusKind === "AllIncomePct") return `+${Math.round(it.bonusAmount * 100)}% до всього доходу`;
    if (it.bonusKind === "AutoPct") return `+${Math.round(it.bonusAmount * 100)}% до автодоходу`;
    if (it.bonusKind === "CritChanceFlat") return `+${Math.round(it.bonusAmount * 100)}% шансу криту`;
    if (it.bonusKind === "OfflinePct") return `+${Math.round(it.bonusAmount * 100)}% до офлайн-доходу`;
    if (it.bonusKind === "ComboBoost") return `+${it.bonusAmount.toFixed(1)} до макс. комбо`;
    return "Унікальний бонус";
  }

  // ---- Сповіщення й модальні вікна ----
  function toast(msg) {
    const el = $("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("hidden"), 2500);
  }

  function flash(color = "#fff", opacity = 0.55) {
    const el = $("flash");
    el.style.transition = "none";
    el.style.background = color;
    el.style.opacity = opacity;
    void el.offsetWidth;
    el.style.transition = "opacity 0.55s ease";
    el.style.opacity = 0;
  }

  function showModal(title, msg, okText, onOk, cancelText = null, onCancel = null, titleColor = "#ffc840") {
    $("modal-title").textContent = title;
    $("modal-title").style.color = titleColor;
    $("modal-msg").textContent = msg;
    const okBtn = $("modal-ok");
    okBtn.textContent = okText;
    const cBtn = $("modal-cancel");
    if (cancelText) { cBtn.textContent = cancelText; cBtn.classList.remove("hidden"); }
    else cBtn.classList.add("hidden");
    modalOkCb = onOk || null;
    modalCancelCb = onCancel || null;
    $("modal-backdrop").classList.remove("hidden");
  }

  function closeModal(ok) {
    $("modal-backdrop").classList.add("hidden");
    const cb = ok ? modalOkCb : modalCancelCb;
    modalOkCb = modalCancelCb = null;
    A.playSfx("nav");
    if (cb) cb();
  }

  // ---- Дії ----
  function addCoins(n, check = true) {
    if (n <= 0 || !isFinite(n) || isNaN(n)) return;
    st.coins += n; st.total += n; st.run += n;
    if (check) { checkSecrets(); checkAchievements(); }
  }

  function handleStageClick(px, py) {
    if (!$("modal-backdrop").classList.contains("hidden")) return;
    const now = performance.now() / 1000;
    clickTimes = clickTimes.filter(t => now - t <= 1);
    if (clickTimes.length >= D.maxClicksPerSecond) return;
    clickTimes.push(now);

    comboHold = comboHoldSec();
    combo = Math.min(maxCombo(), combo + 0.08 + 0.015 * lv("ComboFocus"));
    if (combo > st.maxCombo) st.maxCombo = combo;
    const tier = combo >= 4 ? 5 : combo >= 3 ? 4 : combo >= 2.2 ? 3 : combo >= 1.6 ? 2 : combo >= 1.25 ? 1 : 0;
    if (tier > lastComboTier) { lastComboTier = tier; A.playSfx("comboTier"); }

    let v = clickValue();
    let crit = 0;
    if (Math.random() < critChance()) {
      const r = Math.random();
      crit = r < 0.7 ? 2 : r < 0.95 ? 5 : 10;
      v *= crit;
    }
    if (v < 1e12) v = Math.floor(v * 100 + 0.5) / 100;
    else v = Math.floor(v);

    st.clicks++;
    if (v > st.best) st.best = v;
    addCoins(v, false);
    advanceQuest("Clicks", 1);

    A.click(combo, crit);
    const col = crit >= 10 ? "#ff6eff" : crit >= 5 ? "#ff7d47" : crit > 0 ? "#ffe85c" : "#ffc840";
    const txt = crit > 0 ? `КРИТ ×${crit}! +${fmt(v)}` : `+${fmt(v)}`;
    S.onHit(px, py, txt, col, crit);
    dirty = true;
  }

  function buyNextItem() {
    const next = st.owned + 1;
    if (next >= D.mainItemCount) return false;
    if (next > itemCap()) { switchPage("rebirth"); A.playSfx("nav"); return false; }
    const it = D.items[next];
    if (st.coins < it.cost) {
      A.playSfx("error");
      toast(`Не вистачає монет: потрібно ще ${fmt(it.cost - st.coins)}`);
      return false;
    }
    st.coins -= it.cost;
    st.owned = next; st.active = next; st.maxItem = Math.max(st.maxItem, next);
    st.discovered[next] = true;

    const rar = D.RARITIES[it.rarity];
    A.playRarity(it.rarity);
    S.triggerMorph(rar.color, it.grand);
    if (rar.rank >= 2) S.confetti(it.grand ? 100 : 48);
    toast(`Відкрито: ${it.title}! ×${fmt(it.value)} за клік`);

    if (st.rarityPopups && rar.rank >= 2 && page === "home") {
      flash(rar.color, 0.42);
      showModal(`${rar.name.toUpperCase()} ПРЕДМЕТ!`, `${it.title}\n\n${it.flavor}\n\nБазова сила: ×${fmt(it.value)} за клік`, "Чудово!", null, null, null, rar.color);
    }

    checkSecrets(); checkAchievements(); saveState(); dirty = true;
    return true;
  }

  function buyUpgrade(idx, quiet = false) {
    const u = D.upgrades[idx];
    const level = st.levels[idx];
    if (level >= u.max) return false;
    const { count, cost } = batchCost(u, level, qty);
    if (count <= 0 || st.coins < cost) { if (!quiet) A.playSfx("error"); return false; }
    st.coins -= cost;
    st.levels[idx] += count;
    advanceQuest("UpgradeBuy", count);
    if (!quiet) {
      A.playUpgrade();
      toast(`${u.title}: рівень ${st.levels[idx]}`);
    }
    checkSecrets(); checkAchievements();
    if (!quiet) saveState();
    dirty = true;
    return true;
  }

  function buyPerk(idx) {
    const p = D.essencePerks[idx];
    const L = st.essenceLevels[idx];
    if (L >= p.max) return false;
    const cost = p.baseCost + L * p.stepCost;
    if (st.essence < cost) { A.playSfx("error"); return false; }
    st.essence -= cost; st.essenceSpent += cost;
    st.essenceLevels[idx] = L + 1;
    A.playSfx("ascend");
    toast(`${p.title}: рівень ${L + 1}!`);
    checkAchievements(); saveState(); dirty = true;
    return true;
  }

  function selectItem(i) {
    const it = D.items[i];
    if (!it) return;
    if (it.isSecret) {
      if (!st.secretUnlocked[i]) { A.playSfx("error"); toast(`Умова: ${it.secretHint}`); return; }
    } else if (i > st.owned) return;
    st.active = i;
    A.playSfx("swap");
    saveState(); dirty = true;
  }

  function doRebirth() {
    if (!canRebirth()) return false;
    const r = D.rebirths[st.rebirths];
    st.rebirths++;
    st.essence += r.essenceReward;
    st.coins = 0; st.run = 0; st.owned = 0; st.active = 0;
    st.levels = new Array(D.upgrades.length).fill(0);
    frenzyUntil = 0; combo = 1; comboHold = 0; lastComboTier = 0;
    A.playSfx("rebirth");
    flash("#9964ff", 0.65);
    S.confetti(110);
    toast(`Rebirth ${D.ROMAN[st.rebirths - 1]}! ×${fmt(r.multiplier)} · +${r.essenceReward} Есенції`);
    switchPage("home");
    checkSecrets(); checkAchievements(); saveState(); dirty = true;
    return true;
  }

  function catchGolden() {
    if (!goldenVisible) return;
    goldenVisible = false;
    st.goldenCaught++;
    advanceQuest("Golden", 1);
    A.playSfx("golden");
    if (Math.random() < 0.58) {
      const g = Math.max(clickValue() * 45, autoRate() * 95, 75);
      addCoins(g, false);
      toast(`Золотий бонус: +${fmt(g)} монет!`);
    } else {
      const dur = frenzyDuration();
      frenzyUntil = performance.now() / 1000 + dur;
      S.confetti(65);
      toast(`Шаленство! ×${D.frenzyMultiplier} на ${Math.round(dur)} с`);
    }
    checkSecrets(); checkAchievements(); saveState(); dirty = true;
  }

  function claimDaily() {
    const today = todayKey();
    if (st.lastDailyDay === today && st.dailyClaimed) return;
    st.dailyStreak = (st.lastDailyDay && Math.abs(today - st.lastDailyDay) <= 2) ? st.dailyStreak + 1 : 1;
    const day = ((st.dailyStreak - 1) % 7) + 1;
    const coins = Math.max(250 * day, clickValue() * 30 * day, autoRate() * 60 * day);
    const ess = day === 7 ? 10 : day >= 5 ? 4 : day >= 3 ? 2 : 1;
    st.lastDailyDay = today; st.dailyClaimed = true; st.essence += ess;
    addCoins(coins, false);
    if (day === 7) frenzyUntil = Math.max(frenzyUntil, performance.now() / 1000 + frenzyDuration());
    A.playSfx("daily");
    S.confetti(55);
    toast(`Бонус (День ${day}): +${fmt(coins)} монет, +${ess} Есенції!`);
    checkAchievements(); saveState(); dirty = true;
  }

  function ensureDailyQuests() {
    const today = todayKey();
    if (st.questDay === today && st.dailyQuests.length === 3) return;
    st.questDay = today;
    const scale = Math.max(1, clickValue() * 25, autoRate() * 45);
    st.dailyQuests = [
      { kind: "Clicks", title: "Зроби 150 кліків", target: 150, progress: 0, coinReward: Math.max(500, scale * 1.2), essenceReward: 2, claimed: false },
      { kind: "UpgradeBuy", title: "Купи 3 покращення", target: 3, progress: 0, coinReward: Math.max(800, scale * 1.6), essenceReward: 2, claimed: false },
      { kind: "Golden", title: "Злови 1 золотий куб", target: 1, progress: 0, coinReward: Math.max(1500, scale * 2.5), essenceReward: 3, claimed: false }
    ];
    saveState();
  }

  function advanceQuest(kind, delta) {
    st.dailyQuests.forEach(q => {
      if (!q.claimed && q.kind === kind) q.progress = Math.min(q.target, q.progress + delta);
    });
  }

  function claimQuest(i) {
    const q = st.dailyQuests[i];
    if (!q || q.claimed || q.progress < q.target) return;
    q.claimed = true; st.questsCompleted++; st.essence += q.essenceReward;
    addCoins(q.coinReward, false);
    A.playSfx("quest");
    toast(`Завдання виконано! +${fmt(q.coinReward)} · +${q.essenceReward} Есенції`);
    checkSecrets(); checkAchievements(); saveState(); dirty = true;
  }

  function checkSecrets() {
    D.items.forEach((it, i) => {
      if (!it.isSecret || st.secretUnlocked[i]) return;
      let ok = false;
      if (it.id === 32) ok = st.clicks >= 500;
      else if (it.id === 33) ok = lv("OfflineCap") >= 3;
      else if (it.id === 34) ok = st.rebirths >= 1;
      else if (it.id === 35) ok = st.goldenCaught >= 5;
      else if (it.id === 36) ok = st.maxCombo >= 2.5;
      else if (it.id === 37) ok = st.questsCompleted >= 5;
      if (!ok) return;
      st.secretUnlocked[i] = true; st.discovered[i] = true;
      A.playRarity("Secret");
      S.confetti(90);
      flash("#3af2e0", 0.5);
      showModal("СЕКРЕТНА РЕЛІКВІЯ!", `${it.title}\n\n${it.flavor}\n\nПасивний бонус: ${describeRelic(it)}`, "Неймовірно!", null, null, null, "#3af2e0");
      saveState(); dirty = true;
    });
  }

  function checkAchievements() {
    const secs = secretsCount();
    D.achievements.forEach((a, i) => {
      if (st.achievements[i]) return;
      let ok = false;
      if (a.kind === "Clicks") ok = st.clicks >= a.target;
      else if (a.kind === "TotalEarned") ok = st.total >= a.target;
      else if (a.kind === "OwnedIndex") ok = st.owned >= a.target;
      else if (a.kind === "AutoLevel") ok = lv("Auto") >= a.target;
      else if (a.kind === "BestClick") ok = st.best >= a.target;
      else if (a.kind === "Rebirths") ok = st.rebirths >= a.target;
      else if (a.kind === "AllItems") ok = st.owned >= D.mainItemCount - 1;
      else if (a.kind === "GoldenCaught") ok = st.goldenCaught >= a.target;
      else if (a.kind === "SecretsFound") ok = secs >= a.target;
      else if (a.kind === "MaxCombo") ok = st.maxCombo >= a.target;
      else if (a.kind === "DailyQuests") ok = st.questsCompleted >= a.target;
      if (!ok) return;
      st.achievements[i] = true;
      if (a.reward > 0) { st.coins += a.reward; st.total += a.reward; }
      if (a.ess > 0) st.essence += a.ess;
      A.playSfx("ach");
      S.confetti(40);
      toast(`Досягнення: ${a.title}${a.reward ? " (+" + fmt(a.reward) + ")" : ""}${a.ess ? " (+" + a.ess + " Ес.)" : ""}`);
      dirty = true;
    });
  }

  function claimOffline() {
    const raw = (Date.now() - (st.lastSaveMs || Date.now())) / 1000;
    if (raw <= 30 || raw > 3650 * 86400) return;
    const sec = Math.min(raw, offlineCapSec());
    const r = autoRate(false, null);
    if (r <= 0) return;
    const g = r * sec * offlineEff();
    if (g >= 1) {
      addCoins(g, false);
      st.offlineEarned += g;
      saveState();
      A.playSfx("offline");
      showModal("Поки тебе не було", `Час відсутності: ${hms(raw)}\nЗараховано: ${hms(sec)}\nЕфективність: ${Math.round(offlineEff() * 100)}%\n\n+${fmt(g)} монет`, "Забрати");
    }
  }

  // ---- Навігація та рендер ----
  function switchPage(p) {
    if (p === page) return;
    page = p;
    document.querySelectorAll(".page").forEach(el => el.classList.remove("active"));
    $(`page-${p}`).classList.add("active");
    document.querySelectorAll(".nav-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.page === p));
    if (p === "home") S.resize();
    dirty = true;
    renderPage();
  }

  function renderHud() {
    $("coins-val").textContent = fmt(st.coins);
    $("rate-val").textContent = `+${fmt(autoRate())}/с  ·  ${fmt(clickValue())} за клік`;
    const rbEl = $("rb-badge");
    if (st.rebirths > 0) {
      rbEl.textContent = `RB ${D.ROMAN[st.rebirths - 1]} · ×${fmt(rebirthMult())}`;
      rbEl.classList.remove("hidden");
    } else rbEl.classList.add("hidden");

    const esEl = $("essence-badge");
    if (st.essence > 0 || st.essenceSpent > 0) {
      esEl.textContent = `${st.essence} Есенції`;
      esEl.classList.remove("hidden");
    } else esEl.classList.add("hidden");

    const fp = $("frenzy-pill");
    if (isFrenzy()) {
      fp.textContent = `ШАЛЕНСТВО ×${D.frenzyMultiplier} · ${Math.ceil(frenzyLeft())} с`;
      fp.classList.remove("hidden");
    } else fp.classList.add("hidden");

    const ep = $("event-pill");
    if (activeEvent && curEventKind()) {
      ep.textContent = `${activeEvent.title}: ${activeEvent.desc} (${Math.ceil(eventLeft())} с)`;
      ep.style.background = `hsla(${activeEvent.hue}, 70%, 38%, 0.85)`;
      ep.classList.remove("hidden");
    } else ep.classList.add("hidden");
  }

  function renderHome() {
    const cur = D.items[st.active];
    const rar = D.RARITIES[cur.rarity];
    $("item-title").textContent = cur.title;
    $("item-rarity").textContent = rar.name.toUpperCase() + (cur.isSecret ? ` · ${describeRelic(cur)}` : "");
    $("item-rarity").style.color = rar.color;
    $("item-sub").textContent = `×${fmt(cur.value)} за клік · ${cur.flavor}`;
    $("hint-txt").classList.toggle("hidden", st.clicks >= 15);

    const autos = [];
    if (st.autoBuy && st.rebirths >= 1) autos.push("покупка");
    if (st.autoUpgrade && st.rebirths >= 2) autos.push("прокачка");
    if (st.autoRebirth && st.rebirths >= 3) autos.push("Rebirth");
    $("auto-txt").textContent = autos.length ? `АВТО: ${autos.join(" · ")}` : "";

    const dailyAvail = st.lastDailyDay !== todayKey() || !st.dailyClaimed;
    const readyQ = st.dailyQuests.filter(q => !q.claimed && q.progress >= q.target).length;
    const dq = $("daily-quick-btn");
    if (dailyAvail || readyQ > 0) {
      dq.textContent = dailyAvail ? "Бонус дня!" : `Завдання (${readyQ})`;
      dq.classList.remove("hidden");
    } else dq.classList.add("hidden");

    const cw = $("combo-wrap");
    if (combo > 1.05) {
      $("combo-txt").textContent = `КОМБО ×${combo.toFixed(1)}`;
      $("combo-fill").style.width = `${Math.round(Math.max(0, Math.min(1, comboHold / comboHoldSec())) * 100)}%`;
      cw.classList.remove("hidden");
    } else cw.classList.add("hidden");

    const next = st.owned + 1;
    const fill = $("home-bar-fill"), lbl = $("home-bar-lbl"), btn = $("buy-next-btn");
    if (next >= D.mainItemCount) {
      fill.style.width = "100%"; fill.className = "fill green";
      lbl.textContent = "Усі основні предмети відкрито!";
      btn.textContent = canRebirth() ? "Доступний Rebirth!" : "Колекцію зібрано";
      btn.className = "btn btn-green btn-lg"; btn.disabled = !canRebirth();
    } else if (next > itemCap()) {
      const r = D.rebirths[st.rebirths];
      const prog = r ? Math.min(100, (st.run / r.coinsNeeded) * 100) : 100;
      fill.style.width = `${prog}%`; fill.className = "fill purple";
      lbl.textContent = r ? `До Rebirth ${D.ROMAN[st.rebirths]}: ${fmt(st.run)} / ${fmt(r.coinsNeeded)}` : "";
      btn.textContent = canRebirth() ? `Rebirth ${D.ROMAN[st.rebirths]} доступний!` : `Потрібен Rebirth ${D.ROMAN[rebirthsNeededFor(next) - 1]}`;
      btn.className = "btn btn-purple btn-lg"; btn.disabled = false;
    } else {
      const it = D.items[next];
      const prog = Math.min(100, (st.coins / Math.max(1, it.cost)) * 100);
      fill.style.width = `${prog}%`; fill.className = "fill"; fill.style.background = D.RARITIES[it.rarity].color;
      lbl.textContent = `До «${it.title}»: ${Math.floor(prog)}%`;
      btn.textContent = `Купити «${it.title}» — ${fmt(it.cost)}`;
      btn.className = "btn btn-gold btn-lg"; btn.disabled = st.coins < it.cost;
    }
  }

  function renderItems() {
    const collPct = Math.round((collectionMult() - 1) * 100);
    $("items-header").textContent = `Колекція · ${discoveredCount()}/${D.items.length} (Реліквії ${secretsCount()}/6 · +${collPct}%)`;
    const list = $("items-list");
    list.innerHTML = "";
    const cap = itemCap();

    for (let i = 0; i < D.mainItemCount; i++) {
      const it = D.items[i], rar = D.RARITIES[it.rarity];
      const owned = i <= st.owned, next = i === st.owned + 1, locked = i > cap;
      const div = document.createElement("div");
      div.className = `card item-card ${owned && i === st.active ? "active-card" : ""}`;
      div.style.borderLeftColor = rar.color;

      const btn = document.createElement("button");
      btn.className = "btn";
      let sub = "";
      if (owned) {
        sub = `×${fmt(it.value)} за клік`;
        if (i === st.active) { btn.textContent = "Активний"; btn.classList.add("btn-green"); btn.disabled = true; }
        else { btn.textContent = "Обрати"; btn.classList.add("btn-blue"); btn.onclick = () => selectItem(i); }
      } else if (next && !locked) {
        sub = `×${fmt(it.value)}/клік · ${fmt(it.cost)} монет`;
        btn.textContent = `Купити`; btn.classList.add("btn-gold"); btn.disabled = st.coins < it.cost;
        btn.onclick = () => { if (buyNextItem()) switchPage("home"); };
      } else if (locked) {
        const need = rebirthsNeededFor(i);
        sub = `Після Rebirth ${D.ROMAN[need - 1]}`;
        btn.textContent = next ? `RB ${D.ROMAN[need - 1]}` : "Закрито";
        btn.classList.add("btn-purple"); btn.disabled = !next;
        if (next) btn.onclick = () => switchPage("rebirth");
      } else {
        sub = "Відкрий попередній предмет";
        btn.textContent = "Закрито"; btn.classList.add("btn-muted"); btn.disabled = true;
      }

      div.innerHTML = `<div class="item-icon">${owned || next ? it.icon : "❓"}</div>
        <div class="item-info">
          <div class="card-title">${owned || next ? it.title : "???"}</div>
          <div class="card-rarity" style="color:${rar.color}">${rar.name.toUpperCase()}</div>
          <div class="card-desc">${sub}</div>
        </div>`;
      div.appendChild(btn);
      list.appendChild(div);
    }

    const slist = $("secrets-list");
    slist.innerHTML = "";
    D.items.forEach((it, i) => {
      if (!it.isSecret) return;
      const unl = st.secretUnlocked[i];
      const div = document.createElement("div");
      div.className = `card item-card ${unl ? "done-card" : ""}`;
      div.style.borderLeftColor = D.RARITIES.Secret.color;
      const btn = document.createElement("button");
      btn.className = "btn";
      if (unl) {
        if (i === st.active) { btn.textContent = "Активний"; btn.classList.add("btn-green"); btn.disabled = true; }
        else { btn.textContent = "Обрати"; btn.classList.add("btn-cyan"); btn.onclick = () => selectItem(i); }
      } else {
        btn.textContent = "Таємниця"; btn.classList.add("btn-muted"); btn.disabled = true;
      }
      div.innerHTML = `<div class="item-icon">${unl ? it.icon : "🔒"}</div>
        <div class="item-info">
          <div class="card-title">${unl ? it.title : "Секретна реліквія"}</div>
          <div class="card-rarity" style="color:#3af2e0">СЕКРЕТНИЙ</div>
          <div class="card-desc">${unl ? describeRelic(it) + " · ×" + fmt(it.value) + "/клік" : "Умова: " + it.secretHint}</div>
        </div>`;
      div.appendChild(btn);
      slist.appendChild(div);
    });
  }

  function describeUpgrade(u, L) {
    if (u.key === "Auto") return L > 0 ? `${fmt(ar(L))} → ${fmt(ar(L + 1))} кл/с` : "Вмикає 5 кліків/с";
    if (u.key === "DoubleAuto") return `Автоклікер ×${fmt(Math.pow(1.5, L))} → ×${fmt(Math.pow(1.5, L + 1))}`;
    if (u.key === "ClickMult") return `×${fmt(D.clickMultipliers[Math.min(L, 30)])} → ×${fmt(D.clickMultipliers[Math.min(L + 1, 30)])} до кліків`;
    if (u.key === "Synergy") return `Синергія: рівень ${L} → ${L + 1}`;
    if (u.key === "OfflineCap") return `${2 + 2 * L} → ${2 + 2 * (L + 1)} год офлайн`;
    if (u.key === "AutoPower") return `Сила автокліку +${L * 50}% → +${(L + 1) * 50}%`;
    if (u.key === "Bonus") return `+${L * 25}% → +${(L + 1) * 25}% монет`;
    if (u.key === "Crit") return `Шанс ${5 + 3 * L}% → ${5 + 3 * (L + 1)}%`;
    if (u.key === "OfflineEff") return `${25 + 5 * L}% → ${25 + 5 * (L + 1)}% офлайну`;
    if (u.key === "ComboFocus") return `Макс. комбо ×${(3 + 0.25 * L).toFixed(2)} → ×${(3 + 0.25 * (L + 1)).toFixed(2)}`;
    if (u.key === "LuckyMagnet") return `Куби/події +${L * 8}% → +${(L + 1) * 8}% частіше`;
    if (u.key === "RelicAura") return `Сила реліквій +${L * 12}% → +${(L + 1) * 12}%`;
    return "";
  }

  function renderShop() {
    document.querySelectorAll(".qty-btn").forEach(b => b.classList.toggle("active", Number(b.dataset.qty) === qty));
    const list = $("upgrades-list");
    list.innerHTML = "";
    D.upgrades.forEach((u, i) => {
      const L = st.levels[i];
      const div = document.createElement("div");
      div.className = "card item-card";
      const btn = document.createElement("button");
      btn.className = "btn";
      if (L >= u.max) { btn.textContent = "МАКС"; btn.classList.add("btn-green"); btn.disabled = true; }
      else {
        const { count, cost } = batchCost(u, L, qty);
        btn.innerHTML = `${count > 1 ? "+" + count + " рівн.<br>" : ""}${fmt(cost)}`;
        btn.classList.add("btn-gold");
        btn.disabled = st.coins < cost;
        btn.onclick = () => buyUpgrade(i);
      }
      div.innerHTML = `<div class="up-icon ${u.isNew ? "new-up" : ""}">${u.icon}</div>
        <div class="item-info">
          <div class="card-title">${u.title}</div>
          <div class="card-level">Рівень ${L} / ${u.max}</div>
          <div class="card-desc">${describeUpgrade(u, L)}</div>
        </div>`;
      div.appendChild(btn);
      list.appendChild(div);
    });

    const al = $("automation-list");
    al.innerHTML = "";
    const autoDefs = [
      { key: "autoBuy", req: 1, title: "Автопокупка предметів", desc: "Сама купує наступний предмет" },
      { key: "autoUpgrade", req: 2, title: "Автопрокачка", desc: "Сама купує найдешевше покращення" },
      { key: "autoRebirth", req: 3, title: "Автоматичний Rebirth", desc: "Сама робить Rebirth при готовності" }
    ];
    autoDefs.forEach(a => {
      const unl = st.rebirths >= a.req;
      const div = document.createElement("div");
      div.className = "card setting-row";
      div.innerHTML = `<div><div class="setting-title">${a.title}</div><div class="card-desc">${unl ? a.desc : `Після Rebirth ${D.ROMAN[a.req - 1]}`}</div></div>
        <label class="switch"><input type="checkbox" ${st[a.key] && unl ? "checked" : ""} ${unl ? "" : "disabled"} /><span class="slider"></span></label>`;
      div.querySelector("input").onchange = e => { st[a.key] = e.target.checked; saveState(); A.playSfx("nav"); dirty = true; };
      al.appendChild(div);
    });
  }

  function renderGoals() {
    const avail = st.lastDailyDay !== todayKey() || !st.dailyClaimed;
    const nextDay = (st.dailyStreak % 7) + 1;
    $("daily-title").textContent = avail ? `День ${nextDay} готовий!` : `Стрік: ${st.dailyStreak} дн.`;
    $("daily-desc").textContent = avail ? `Забери монети та Есенцію!${nextDay === 7 ? " (+Шаленство!)" : ""}` : "Повертайся завтра за новою нагородою!";
    const db = $("daily-claim-btn");
    db.textContent = avail ? "Забрати!" : "Отримано";
    db.disabled = !avail;

    const ql = $("quests-list"); ql.innerHTML = "";
    st.dailyQuests.forEach((q, i) => {
      const ready = !q.claimed && q.progress >= q.target;
      const div = document.createElement("div");
      div.className = `card row-between ${q.claimed ? "done-card" : ""}`;
      const btn = document.createElement("button");
      btn.className = `btn ${q.claimed ? "btn-green" : ready ? "btn-gold" : "btn-muted"}`;
      btn.textContent = q.claimed ? "Готово" : ready ? "Забрати!" : "У процесі";
      btn.disabled = !ready;
      btn.onclick = () => claimQuest(i);
      const pct = Math.min(100, (q.progress / q.target) * 100);
      div.innerHTML = `<div style="flex:1;min-width:0">
        <div class="card-title">${q.title}</div>
        <div class="card-desc" style="color:#ffc840">+${fmt(q.coinReward)} · +${q.essenceReward} Есенції</div>
        <div class="progress-bar" style="margin-top:6px"><div class="fill cyan" style="width:${pct}%"></div><span>${fmt(Math.min(q.progress, q.target))} / ${fmt(q.target)}</span></div>
      </div>`;
      div.appendChild(btn);
      ql.appendChild(div);
    });

    const doneCount = st.achievements.filter(Boolean).length;
    $("ach-header").textContent = `Досягнення · ${doneCount} / ${D.achievements.length}`;
    const al = $("ach-list"); al.innerHTML = "";
    D.achievements.forEach((a, i) => {
      const done = st.achievements[i];
      let cur = 0, tgt = a.target;
      if (a.kind === "Clicks") cur = st.clicks;
      else if (a.kind === "TotalEarned") cur = st.total;
      else if (a.kind === "OwnedIndex") { cur = st.owned + 1; tgt = a.target + 1; }
      else if (a.kind === "AutoLevel") cur = lv("Auto");
      else if (a.kind === "BestClick") cur = st.best;
      else if (a.kind === "Rebirths") cur = st.rebirths;
      else if (a.kind === "AllItems") { cur = st.owned + 1; tgt = D.mainItemCount; }
      else if (a.kind === "GoldenCaught") cur = st.goldenCaught;
      else if (a.kind === "SecretsFound") cur = secretsCount();
      else if (a.kind === "MaxCombo") cur = st.maxCombo;
      else if (a.kind === "DailyQuests") cur = st.questsCompleted;
      if (done) cur = tgt;
      const pct = Math.min(100, (cur / Math.max(1, tgt)) * 100);
      const div = document.createElement("div");
      div.className = `card ${done ? "done-card" : ""}`;
      const rw = [a.reward ? `+${fmt(a.reward)}` : "", a.ess ? `+${a.ess} Ес.` : ""].filter(Boolean).join(" · ");
      div.innerHTML = `<div class="row-between" style="display:flex;justify-content:space-between;gap:8px">
          <div class="card-title">${a.title}</div>
          <div class="card-level">${rw}</div>
        </div>
        <div class="card-desc">${a.desc}</div>
        <div class="progress-bar"><div class="fill ${done ? "green" : "blue"}" style="width:${pct}%"></div><span>${done ? "Виконано" : fmt(Math.min(cur, tgt)) + " / " + fmt(tgt)}</span></div>`;
      al.appendChild(div);
    });
  }

  function renderRebirth() {
    $("rb-mult").textContent = `Постійний множник: ×${fmt(rebirthMult())}`;
    const btn = $("rb-btn");
    if (st.rebirths >= D.rebirths.length) {
      $("rb-next").textContent = `Усі ${D.rebirths.length} Rebirth пройдено!`;
      $("rb-req-item").textContent = "Максимальний множник досягнуто.";
      $("rb-req-coins").textContent = "Прокачуй перки Есенції нижче.";
      $("rb-item-fill").style.width = "100%"; $("rb-coin-fill").style.width = "100%";
      $("rb-item-lbl").textContent = ""; $("rb-coin-lbl").textContent = "";
      btn.textContent = "Пройдено"; btn.disabled = true;
    } else {
      const r = D.rebirths[st.rebirths];
      $("rb-next").textContent = `Rebirth ${D.ROMAN[st.rebirths]} → ×${fmt(r.multiplier)} · +${r.essenceReward} Есенції`;
      $("rb-req-item").textContent = `${st.owned + 1 >= r.itemsNeeded ? "✔" : "○"} Відкрий «${D.items[r.itemsNeeded - 1].title}» (${r.itemsNeeded}-й предмет)`;
      $("rb-item-fill").style.width = `${Math.min(100, ((st.owned + 1) / r.itemsNeeded) * 100)}%`;
      $("rb-item-lbl").textContent = `${st.owned + 1} / ${r.itemsNeeded}`;
      $("rb-req-coins").textContent = `${st.run >= r.coinsNeeded ? "✔" : "○"} Зароби за цикл ${fmt(r.coinsNeeded)} монет`;
      $("rb-coin-fill").style.width = `${Math.min(100, (st.run / r.coinsNeeded) * 100)}%`;
      $("rb-coin-lbl").textContent = `${fmt(st.run)} / ${fmt(r.coinsNeeded)}`;
      btn.textContent = `Зробити Rebirth ${D.ROMAN[st.rebirths]}`;
      btn.disabled = !canRebirth();
    }

    $("ess-header").textContent = `Магазин Есенції · Доступно: ${st.essence}`;
    const pl = $("perks-list"); pl.innerHTML = "";
    D.essencePerks.forEach((p, i) => {
      const L = st.essenceLevels[i];
      const cost = p.baseCost + L * p.stepCost;
      const val = p.key === "GoldenMagnet" ? L * 12 : p.key === "CollectorGlory" ? L * 3 : p.key === "FrenzyMastery" ? L * 4 : L * 25;
      const div = document.createElement("div");
      div.className = "card highlight-card row-between";
      const b = document.createElement("button");
      b.className = `btn ${L >= p.max ? "btn-green" : "btn-cyan"}`;
      b.textContent = L >= p.max ? "МАКС" : `${cost} Ес.`;
      b.disabled = L >= p.max || st.essence < cost;
      b.onclick = () => buyPerk(i);
      div.innerHTML = `<div><div class="card-title cyan">${p.title}</div><div class="card-level">Рівень ${L} / ${p.max}</div><div class="card-desc">${p.desc.replace("{0}", val)}</div></div>`;
      div.appendChild(b);
      pl.appendChild(div);
    });

    const sl = $("rb-stages-list"); sl.innerHTML = "";
    D.rebirths.forEach((r, i) => {
      const status = i < st.rebirths ? "пройдено" : i === st.rebirths ? "наступний" : "попереду";
      const div = document.createElement("div");
      div.className = `card ${i < st.rebirths ? "done-card" : i === st.rebirths ? "highlight-card" : ""}`;
      div.innerHTML = `<div class="card-title">Rebirth ${D.ROMAN[i]} · ×${fmt(r.multiplier)} · +${r.essenceReward} Ес. (${status})</div>
        <div class="card-desc">Потрібно: «${D.items[r.itemsNeeded - 1].title}» і ${fmt(r.coinsNeeded)} монет за цикл</div>`;
      sl.appendChild(div);
    });
  }

  function renderStats() {
    const rows = [
      ["Монети зараз", fmt(st.coins)], ["Зароблено всього", fmt(st.total)], ["Зароблено за цикл", fmt(st.run)],
      ["Кліків", st.clicks.toLocaleString("uk-UA")], ["Найкращий клік", fmt(st.best)],
      ["Дохід за клік", fmt(clickValue())], ["Автодохід за с", fmt(autoRate())],
      ["Шанс криту", `${Math.round(critChance() * 100)}%`], ["Макс. комбо", `×${st.maxCombo.toFixed(2)}`],
      ["Колекція", `${discoveredCount()} / ${D.items.length}`], ["Секретні реліквії", `${secretsCount()} / 6`],
      ["Есенція", `${st.essence} (витр. ${st.essenceSpent})`], ["Rebirth", `${st.rebirths} / ${D.rebirths.length}`],
      ["Досягнення", `${st.achievements.filter(Boolean).length} / ${D.achievements.length}`],
      ["Щоденних завдань", st.questsCompleted], ["Золотих кубів", st.goldenCaught],
      ["Випадкових подій", st.eventsSeen], ["Зароблено офлайн", fmt(st.offlineEarned)],
      ["Очки Ліги", fmt(evolutionScore())], ["Час у грі", hms(st.playSeconds)]
    ];
    const el = $("stats-list");
    el.innerHTML = rows.map(r => `<div class="card stat-row"><span class="stat-lbl">${r[0]}</span><span class="stat-val">${r[1]}</span></div>`).join("");
  }

  function renderTop() {
    const sc = evolutionScore();
    $("top-league").textContent = leagueName(sc);
    $("top-score").textContent = `Твої очки еволюції: ${fmt(sc)}`;
    const entries = [{ name: "Ти (твій прогрес)", score: sc, me: true }];
    D.rivals.forEach(r => entries.push({ name: r[0], score: r[1], me: false }));
    entries.sort((a, b) => b.score - a.score);
    const myRank = entries.findIndex(e => e.me) + 1;
    $("top-rank").textContent = `Місце в локальній лізі: #${myRank} з ${entries.length}`;
    $("league-list").innerHTML = entries.map((e, i) =>
      `<div class="card league-row ${e.me ? "me" : ""}"><span class="league-rank">#${i + 1}</span><span class="league-name">${e.name}</span><span class="league-score">${fmt(e.score)}</span></div>`
    ).join("");
  }

  function renderBadges() {
    const next = st.owned + 1;
    const itemReady = next < D.mainItemCount && next <= itemCap() && st.coins >= D.items[next].cost;
    const upReady = D.upgrades.some((u, i) => st.levels[i] < u.max && st.coins >= upgradeCost(u, st.levels[i]));
    const goalsReady = (st.lastDailyDay !== todayKey() || !st.dailyClaimed) || st.dailyQuests.some(q => !q.claimed && q.progress >= q.target);
    const rbReady = canRebirth() || st.essence >= 2;
    const map = { items: itemReady, shop: upReady, goals: goalsReady, rebirth: rbReady };
    Object.keys(map).forEach(k => {
      const b = document.querySelector(`.nav-btn[data-page="${k}"]`);
      if (b) b.classList.toggle("has-dot", map[k] && page !== k);
    });
  }

  function renderPage() {
    if (page === "home") renderHome();
    else if (page === "items") renderItems();
    else if (page === "shop") renderShop();
    else if (page === "goals") renderGoals();
    else if (page === "rebirth") renderRebirth();
    else if (page === "stats") renderStats();
    else if (page === "top") renderTop();
    renderBadges();
  }

  // ---- Ігровий цикл ----
  let lastTick = performance.now();
  let saveAcc = 0, autoAcc = 0, checkAcc = 0, uiAcc = 0;

  function tick() {
    const now = performance.now();
    const dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;

    st.playSeconds += dt;
    const r = autoRate();
    if (r > 0) addCoins(r * dt, false);

    // Комбо
    if (comboHold > 0) comboHold -= dt;
    else if (combo > 1) {
      combo = Math.max(1, combo - dt * 1.45);
      if (combo <= 1.05) { combo = 1; lastComboTier = 0; }
    }

    // Випадкові події
    if (activeEvent) {
      if (now / 1000 >= eventUntil) { activeEvent = null; dirty = true; }
    } else {
      eventTimer -= dt;
      if (eventTimer <= 0) {
        eventTimer = (D.eventMinDelay + Math.random() * (D.eventMaxDelay - D.eventMinDelay)) * spawnDelayFactor();
        activeEvent = D.events[Math.floor(Math.random() * D.events.length)];
        eventUntil = now / 1000 + activeEvent.duration;
        st.eventsSeen++;
        A.playSfx("event");
        flash(`hsl(${activeEvent.hue},80%,60%)`, 0.25);
        toast(`Подія: ${activeEvent.title} — ${activeEvent.desc}`);
        dirty = true;
      }
    }

    // Золотий куб
    if (!goldenVisible) {
      goldenTimer -= dt;
      if (goldenTimer <= 0) {
        goldenTimer = (D.goldenMinDelay + Math.random() * (D.goldenMaxDelay - D.goldenMinDelay)) * spawnDelayFactor();
        if (page === "home") {
          goldenVisible = true; goldenLeft = D.goldenLifetime;
          S.spawnGolden(); A.playSfx("goldenAppear");
        }
      }
    } else {
      goldenLeft -= dt;
      if (goldenLeft <= 0 || page !== "home") { goldenVisible = false; S.hideGolden(); }
    }

    // Автоматизація
    autoAcc += dt;
    if (autoAcc >= 0.3) {
      autoAcc = 0;
      if (st.autoRebirth && st.rebirths >= 3 && canRebirth()) doRebirth();
      else {
        if (st.autoBuy && st.rebirths >= 1) {
          const n = st.owned + 1;
          if (n < D.mainItemCount && n <= itemCap() && st.coins >= D.items[n].cost) buyNextItem();
        }
        if (st.autoUpgrade && st.rebirths >= 2) {
          let bestIdx = -1, bestC = Infinity;
          D.upgrades.forEach((u, i) => {
            if (st.levels[i] >= u.max) return;
            const c = upgradeCost(u, st.levels[i]);
            if (c < bestC) { bestC = c; bestIdx = i; }
          });
          if (bestIdx >= 0 && st.coins >= bestC) buyUpgrade(bestIdx, true);
        }
      }
    }

    checkAcc += dt;
    if (checkAcc >= 0.6) { checkAcc = 0; ensureDailyQuests(); checkSecrets(); checkAchievements(); }

    saveAcc += dt;
    if (saveAcc >= 5) { saveAcc = 0; saveState(); }

    uiAcc += dt;
    if (uiAcc >= 0.1) {
      uiAcc = 0;
      renderHud();
      if (page === "home") renderHome();
      if (dirty) { dirty = false; renderPage(); }
    }

    requestAnimationFrame(tick);
  }

  // ---- Ініціалізація подій ----
  function init() {
    ensureDailyQuests();
    A.applySettings(st);

    S.init($("stage-canvas"), {
      getItem: () => D.items[st.active],
      getEvent: () => (activeEvent && curEventKind() ? activeEvent : null),
      getLowQ: () => st.lowQuality,
      getCombo: () => combo,
      getComboFx: () => st.comboEffects,
      onClick: handleStageClick,
      onGolden: catchGolden
    });

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.onclick = () => { A.playSfx("nav"); switchPage(btn.dataset.page); };
    });
    document.querySelectorAll(".qty-btn").forEach(btn => {
      btn.onclick = () => { qty = Number(btn.dataset.qty); A.playSfx("nav"); dirty = true; };
    });
    $("buy-next-btn").onclick = buyNextItem;
    $("daily-quick-btn").onclick = () => { A.playSfx("nav"); switchPage("goals"); };
    $("daily-claim-btn").onclick = claimDaily;
    $("rb-btn").onclick = () => {
      if (!canRebirth()) { A.playSfx("error"); return; }
      const r = D.rebirths[st.rebirths];
      showModal(`Rebirth ${D.ROMAN[st.rebirths]}?`, `Монети, основні предмети та покращення буде скинуто.\nНатомість отримаєш:\n• Постійний множник ×${fmt(r.multiplier)}\n• +${r.essenceReward} Есенції`, "Переродитися", doRebirth, "Скасувати", null, "#9964ff");
    };
    $("modal-ok").onclick = () => closeModal(true);
    $("modal-cancel").onclick = () => closeModal(false);

    // Налаштування
    $("music-sw").checked = st.music;
    $("sfx-sw").checked = st.sound;
    $("low-sw").checked = st.lowQuality;
    $("popup-sw").checked = st.rarityPopups;
    $("combo-sw").checked = st.comboEffects;
    $("music-vol").value = st.musicVolume;
    $("sfx-vol").value = st.sfxVolume;

    const syncAudio = () => { A.applySettings(st); saveState(); };
    $("music-sw").onchange = e => { st.music = e.target.checked; syncAudio(); };
    $("sfx-sw").onchange = e => { st.sound = e.target.checked; syncAudio(); };
    $("music-vol").oninput = e => { st.musicVolume = Number(e.target.value); syncAudio(); };
    $("sfx-vol").oninput = e => { st.sfxVolume = Number(e.target.value); syncAudio(); };
    $("low-sw").onchange = e => { st.lowQuality = e.target.checked; saveState(); };
    $("popup-sw").onchange = e => { st.rarityPopups = e.target.checked; saveState(); };
    $("combo-sw").onchange = e => { st.comboEffects = e.target.checked; saveState(); };

    $("reset-btn").onclick = () => {
      showModal("Скинути прогрес?", "Буде видалено всі монети, предмети, реліквії, Есенцію, досягнення і статистику.", "Далі", () => {
        showModal("Точно скинути?", "Цю дію не можна скасувати.", "Скинути назавжди", () => {
          const keep = { sound: st.sound, music: st.music, musicVolume: st.musicVolume, sfxVolume: st.sfxVolume, lowQuality: st.lowQuality, rarityPopups: st.rarityPopups, comboEffects: st.comboEffects };
          st = Object.assign(defaultState(), keep);
          combo = 1; comboHold = 0; frenzyUntil = 0; activeEvent = null; goldenVisible = false; S.hideGolden();
          ensureDailyQuests(); saveState(); switchPage("home"); dirty = true; toast("Прогрес скинуто");
        }, "Ні", null, "#f04f5c");
      }, "Скасувати", null, "#f04f5c");
    };

    window.addEventListener("beforeunload", saveState);
    claimOffline();
    renderHud();
    renderPage();
    requestAnimationFrame(tick);
  }

  init();
})();
