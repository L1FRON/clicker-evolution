// Clicker Evolution 2.0 — Повна база даних (38 предметів, 7 рідкостей, 12 покращень, 8 Rebirth, 5 перків Есенції, 30 досягнень)
window.CE_DATA = (function () {
  const RARITIES = {
    Common:    { name: "Звичайний",   color: "#b8c2d6", rank: 0 },
    Uncommon:  { name: "Незвичайний", color: "#3ce088", rank: 1 },
    Rare:      { name: "Рідкісний",   color: "#4da6ff", rank: 2 },
    Epic:      { name: "Епічний",     color: "#b56bff", rank: 3 },
    Legendary: { name: "Легендарний", color: "#ffb833", rank: 4 },
    Mythic:    { name: "Міфічний",    color: "#ff4da6", rank: 5 },
    Secret:    { name: "Секретний",   color: "#3af2e0", rank: 6 }
  };

  const mainItemsRaw = [
    ["Монета", "Стартова іскра твоєї імперії", 0, 1, 46, "Common", "🪙"],
    ["Кубик", "Перша геометрія багатства", 100, 2, 22, "Common", "🎲"],
    ["Золотий злиток", "Чисте лиття, теплий блиск", 250, 3, 50, "Common", "🧱"],
    ["Кишеньковий годинник", "Відміряє ритм великої еволюції", 550, 4, 190, "Common", "⌚"],
    ["Кристал", "Сяючий уламок магічної породи", 1200, 6, 280, "Uncommon", "🔮"],
    ["Діамант", "Огранована досконалість", 2000, 8, 340, "Uncommon", "💎"],
    ["Перстень", "Знак обраних колекціонерів", 10000, 16, 28, "Uncommon", "💍"],
    ["Корона", "Символ влади над часом", 42500, 32, 200, "Uncommon", "👑"],
    ["Скриня скарбів", "Сховище забутих скарбів", 95000, 45, 300, "Rare", "🧰"],
    ["Яйце дракона", "Всередині дрімає давня сила", 210000, 64, 46, "Rare", "🥚"],
    ["Квантове ядро", "Пульсує квантовою енергією", 850000, 128, 140, "Rare", "⚛️"],
    ["Ракета", "Крок за межі атмосфери", 1.9e6, 180, 210, "Rare", "🚀"],
    ["Супутник", "Око, що бачить усі горизонти", 3.2e6, 240, 170, "Rare", "🛰️"],
    ["Метеорит", "Гість із глибокого космосу", 9.9e6, 340, 12, "Epic", "☄️"],
    ["Комета", "Хвіст із зоряного пилу", 6.8e7, 512, 255, "Epic", "🌠"],
    ["Планета", "Цілий світ у твоїх руках", 6.1e8, 1024, 0, "Epic", "🪐"],
    ["Зірка", "Світить крізь вічність", 5.2e9, 2048, 25, "Epic", "⭐"],
    ["Сонячна система", "Гармонія орбіт і світла", 1.7e10, 2600, 280, "Epic", "🌞"],
    ["Сфера Дайсона", "Енергія цілого сонця", 5.4e10, 3400, 46, "Legendary", "🔆"],
    ["Галактика", "Спіраль мільярдів історій", 1.7e11, 4500, 44, "Legendary", "🌌"],
    ["Всесвіт", "Межі уяви зникають тут", 1.4e12, 8192, 42, "Legendary", "✨"],
    ["Нескінченність", "Петля без початку й кінця", 1.3e13, 16384, 28, "Legendary", "♾️"],
    ["Абсолют", "Чиста форма могутності", 1.2e14, 32768, 0, "Legendary", "💠"],
    ["Сингулярність", "Гравітація згинає саме буття", 3.2e15, 65536, 40, "Mythic", "🌀"],
    ["Мультивсесвіт", "Незліченні паралельні світи", 6.9e16, 131072, 265, "Mythic", "🧿"],
    ["Тесеракт Творіння", "Вища геометрія реальності", 1.7e18, 262144, 40, "Mythic", "🧊"],
    ["Колиска Галактик", "Місце народження зірок", 9.4e18, 524288, 38, "Mythic", "🌠"],
    ["Портал Вічності", "Брама у невідоме", 2.5e24, 2e6, 280, "Mythic", "🚪"],
    ["Хроно-Сфера", "Керує потоком секунд", 8.0e25, 5e6, 195, "Mythic", "🌐"],
    ["Архітектор Реальності", "Проєктує закони космосу", 4.5e27, 1.4e7, 315, "Mythic", "🔺"],
    ["Ткач Часу", "Переплітає минуле й майбутнє", 3.2e29, 4e7, 165, "Mythic", "🧬"],
    ["Серце Еволюції", "Живе ядро твоєї легенди", 2.5e31, 1.5e8, 35, "Mythic", "❤️‍🔥"]
  ];

  const items = mainItemsRaw.map((row, idx) => ({
    id: idx,
    title: row[0],
    flavor: row[1],
    cost: row[2],
    value: row[3],
    hue: row[4],
    rarity: row[5],
    icon: row[6],
    isSecret: false,
    grand: row[5] === "Legendary" || row[5] === "Mythic"
  }));

  const secrets = [
    { id: 32, title: "Загублений Медальйон", flavor: "Стародавній амулет невтомного шукача", value: 250, hue: 175, icon: "🏅", secretHint: "Зроби 500 кліків", bonusKind: "AllIncomePct", bonusAmount: 0.15 },
    { id: 33, title: "Годинник Хроноса", flavor: "Зберігає багатство навіть у тиші", value: 1200, hue: 190, icon: "⏳", secretHint: "Досягни 3-го рівня «Тривалості накопичення»", bonusKind: "OfflinePct", bonusAmount: 0.25 },
    { id: 34, title: "Фенікс Попелу", flavor: "Відроджується сильнішим після Rebirth", value: 5000, hue: 18, icon: "🔥", secretHint: "Виконай Rebirth I", bonusKind: "AutoPct", bonusAmount: 0.20 },
    { id: 35, title: "Око Комети", flavor: "Бачить спалахи удачі на горизонті", value: 12000, hue: 205, icon: "👁️", secretHint: "Злови 5 золотих кубів", bonusKind: "CritChanceFlat", bonusAmount: 0.05 },
    { id: 36, title: "Призма Комбо", flavor: "Розщеплює швидкі дотики на золото", value: 35000, hue: 290, icon: "🔷", secretHint: "Досягни комбо ×2.5", bonusKind: "ComboBoost", bonusAmount: 0.50 },
    { id: 37, title: "Ключ Творця", flavor: "Відмикає приховані множники Всесвіту", value: 250000, hue: 52, icon: "🗝️", secretHint: "Виконай 5 щоденних завдань", bonusKind: "AllIncomePct", bonusAmount: 0.50 }
  ];

  secrets.forEach(s => items.push(Object.assign({}, s, { cost: 0, rarity: "Secret", isSecret: true, grand: true })));

  const upgrades = [
    { key: "Auto",       title: "Автоклікер",             icon: "A",  max: 30, baseCost: 187.5, growth: 11 },
    { key: "DoubleAuto", title: "Подвійний автоклікер",   icon: "AA", max: 20, baseCost: 1125,  growth: 22 },
    { key: "ClickMult",  title: "Множник кліків",         icon: "×",  max: 30, baseCost: 57.5,  growth: 14, extFrom: 10, extBase: 57.5 * Math.pow(14, 10), extGrowth: 2.5 },
    { key: "Synergy",    title: "Синергія кліку",         icon: "S",  max: 20, baseCost: 2500,  growth: 8 },
    { key: "OfflineCap", title: "Тривалість накопичення", icon: "T",  max: 12, baseCost: 300,   growth: 4.5 },
    { key: "AutoPower",  title: "Сила автокліку",         icon: "P",  max: 20, baseCost: 375,   growth: 10.5 },
    { key: "Bonus",      title: "Бонусний дохід",         icon: "%",  max: 30, baseCost: 150,   growth: 2.8 },
    { key: "Crit",       title: "Критичний клік",         icon: "!",  max: 10, baseCost: 225,   growth: 2.1 },
    { key: "OfflineEff", title: "Офлайн-дохід",           icon: "Z",  max: 10, baseCost: 300,   growth: 2.3 },
    { key: "ComboFocus", title: "Фокус Комбо",            icon: "C",  max: 15, baseCost: 400,   growth: 3.2, isNew: true },
    { key: "LuckyMagnet",title: "Магніт Удачі",           icon: "L",  max: 12, baseCost: 900,   growth: 4.8, isNew: true },
    { key: "RelicAura",  title: "Реліквійна Аура",        icon: "R",  max: 15, baseCost: 1500,  growth: 6.2, isNew: true }
  ];

  const clickMultipliers = [1, 2, 3, 5, 10, 20, 40, 80, 160, 320, 640];
  while (clickMultipliers.length < 31) clickMultipliers.push(Math.round(clickMultipliers[clickMultipliers.length - 1] * 1.25));

  const rebirths = [
    { itemsNeeded: 14, coinsNeeded: 1.5e7,  multiplier: 3,   essenceReward: 5 },
    { itemsNeeded: 17, coinsNeeded: 5e11,   multiplier: 6,   essenceReward: 10 },
    { itemsNeeded: 20, coinsNeeded: 1e14,   multiplier: 12,  essenceReward: 18 },
    { itemsNeeded: 23, coinsNeeded: 1.3e18, multiplier: 25,  essenceReward: 30 },
    { itemsNeeded: 25, coinsNeeded: 4.5e21, multiplier: 50,  essenceReward: 45 },
    { itemsNeeded: 27, coinsNeeded: 1.2e24, multiplier: 100, essenceReward: 70 },
    { itemsNeeded: 29, coinsNeeded: 5.0e26, multiplier: 250, essenceReward: 110 },
    { itemsNeeded: 31, coinsNeeded: 8.0e29, multiplier: 600, essenceReward: 180 }
  ];

  const essencePerks = [
    { key: "GoldenMagnet",   title: "Золотий Магніт",         desc: "Золоті куби й події частіше на +{0}%", max: 10, baseCost: 2, stepCost: 2 },
    { key: "AncientWisdom",  title: "Мудрість Віків",         desc: "Постійний дохід за клік +{0}%",        max: 15, baseCost: 2, stepCost: 3 },
    { key: "EternalEngine",  title: "Вічний Двигун",          desc: "Постійний автодохід +{0}%",            max: 15, baseCost: 2, stepCost: 3 },
    { key: "CollectorGlory", title: "Слава Колекціонера",     desc: "+{0}% доходу за кожен предмет",        max: 10, baseCost: 3, stepCost: 4 },
    { key: "FrenzyMastery",  title: "Майстерність Шаленства", desc: "Тривалість Шаленства +{0} с",          max: 10, baseCost: 3, stepCost: 3 }
  ];

  const events = [
    { kind: "GoldenRain",  title: "Золотий Дощ",     desc: "×2.5 до всього доходу!",  duration: 30, hue: 48 },
    { kind: "CritStorm",   title: "Критична Буря",   desc: "+25% шанс криту!",       duration: 26, hue: 12 },
    { kind: "HyperEngine", title: "Гіпер-Двигун",    desc: "×3 до автодоходу!",      duration: 30, hue: 185 },
    { kind: "TimeAnomaly", title: "Часова Аномалія", desc: "×2.5 до сили кліків!",   duration: 25, hue: 278 }
  ];

  const achievements = [
    { title: "100 кліків", desc: "Зроби 100 кліків", kind: "Clicks", target: 100, reward: 50, ess: 1 },
    { title: "1 000 кліків", desc: "Зроби 1 000 кліків", kind: "Clicks", target: 1000, reward: 2e3, ess: 2 },
    { title: "10 000 кліків", desc: "Зроби 10 000 кліків", kind: "Clicks", target: 10000, reward: 5e4, ess: 4 },
    { title: "1 000 монет", desc: "Зароби 1 000 монет", kind: "TotalEarned", target: 1e3, reward: 100, ess: 1 },
    { title: "10 000 монет", desc: "Зароби 10 000 монет", kind: "TotalEarned", target: 1e4, reward: 500, ess: 1 },
    { title: "Мільйонер", desc: "Зароби 1M монет", kind: "TotalEarned", target: 1e6, reward: 5e4, ess: 2 },
    { title: "Мільярдер", desc: "Зароби 1B монет", kind: "TotalEarned", target: 1e9, reward: 5e6, ess: 5 },
    { title: "Трильйонер", desc: "Зароби 1T монет", kind: "TotalEarned", target: 1e12, reward: 5e9, ess: 8 },
    { title: "5 предметів", desc: "Відкрий 5 предметів", kind: "OwnedIndex", target: 4, reward: 1e3, ess: 1 },
    { title: "10 предметів", desc: "Відкрий 10 предметів", kind: "OwnedIndex", target: 9, reward: 5e5, ess: 2 },
    { title: "20 предметів", desc: "Відкрий 20 предметів", kind: "OwnedIndex", target: 19, reward: 1e11, ess: 6 },
    { title: "Перший автоклікер", desc: "Купи автоклікер", kind: "AutoLevel", target: 1, reward: 200, ess: 1 },
    { title: "Фабрика кліків", desc: "Автоклікер 5-го рівня", kind: "AutoLevel", target: 5, reward: 1e5, ess: 3 },
    { title: "100 за клік", desc: "100 монет за клік", kind: "BestClick", target: 100, reward: 2e3, ess: 1 },
    { title: "1 000 за клік", desc: "1 000 монет за клік", kind: "BestClick", target: 1e3, reward: 2e4, ess: 2 },
    { title: "1 000 000 за клік", desc: "1M монет за клік", kind: "BestClick", target: 1e6, reward: 5e6, ess: 4 },
    { title: "Rebirth I", desc: "Зроби Rebirth 1", kind: "Rebirths", target: 1, reward: 0, ess: 2 },
    { title: "Rebirth II", desc: "Зроби Rebirth 2", kind: "Rebirths", target: 2, reward: 0, ess: 4 },
    { title: "Rebirth III", desc: "Зроби Rebirth 3", kind: "Rebirths", target: 3, reward: 0, ess: 6 },
    { title: "Rebirth IV", desc: "Зроби Rebirth 4", kind: "Rebirths", target: 4, reward: 0, ess: 8 },
    { title: "Rebirth V", desc: "Зроби Rebirth 5", kind: "Rebirths", target: 5, reward: 0, ess: 12 },
    { title: "Rebirth VI", desc: "Зроби Rebirth 6", kind: "Rebirths", target: 6, reward: 0, ess: 16 },
    { title: "Rebirth VII", desc: "Зроби Rebirth 7", kind: "Rebirths", target: 7, reward: 0, ess: 22 },
    { title: "Rebirth VIII", desc: "Зроби Rebirth 8", kind: "Rebirths", target: 8, reward: 0, ess: 35 },
    { title: "Мисливець за золотом", desc: "Злови 5 золотих кубів", kind: "GoldenCaught", target: 5, reward: 5e4, ess: 3 },
    { title: "Король комбо", desc: "Досягни комбо ×3.0", kind: "MaxCombo", target: 3.0, reward: 2e4, ess: 3 },
    { title: "Шукач таємниць", desc: "Відкрий 1 секретну реліквію", kind: "SecretsFound", target: 1, reward: 1e4, ess: 3 },
    { title: "Хранитель реліквій", desc: "Відкрий 3 секретні реліквії", kind: "SecretsFound", target: 3, reward: 5e6, ess: 8 },
    { title: "Невтомний мандрівник", desc: "Виконай 5 щоденних завдань", kind: "DailyQuests", target: 5, reward: 1e5, ess: 5 },
    { title: "Колекціонер", desc: "Відкрий усі 32 основні предмети", kind: "AllItems", target: 0, reward: 1e18, ess: 25 }
  ];

  const rivals = [
    ["Архітектор Зірок", 18500], ["Квантовий Лицар", 14200], ["Імператор Космосу", 11000],
    ["Ткач Нескінченності", 8800], ["Володар Галактик", 6700], ["Алмазний Магнат", 5100],
    ["Мисливець за Кометами", 3800], ["Золотий Монарх", 2700], ["Хранитель Часу", 1900],
    ["Зоряний Мандрівник", 1200], ["Колекціонер Вічності", 650], ["Шукач Іскор", 250]
  ];

  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

  return {
    RARITIES,
    items,
    mainItemCount: 32,
    upgrades,
    clickMultipliers,
    rebirths,
    essencePerks,
    events,
    achievements,
    rivals,
    ROMAN,
    bonusPerLevel: 0.25,
    synergyPerLevel: 0.05,
    synergyReference: 640,
    frenzyMultiplier: 7,
    frenzySeconds: 20,
    goldenMinDelay: 38,
    goldenMaxDelay: 82,
    goldenLifetime: 10,
    eventMinDelay: 70,
    eventMaxDelay: 125,
    maxClicksPerSecond: 20
  };
})();
