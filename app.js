const STORAGE_KEY = "windowsill-v1";
const NOTE_LIMIT = 60;

const SHANGHAI = {
  name: "上海",
  admin1: "上海市",
  country: "中国",
  latitude: 31.22222,
  longitude: 121.45806,
  timezone: "Asia/Shanghai",
};

const NOTICES = [
  "找一种你没注意过的绿色",
  "听一下房间里最远的那个声音",
  "看看谁的窗户还亮着",
  "摸一摸今天碰到的第一种温度",
  "把肩放下来，停三秒",
  "找一个圆的东西",
  "闻一闻此刻空气里有什么",
  "给今天起一个只有两个字的名字",
  "留意一阵风从哪边来",
  "看云的边缘，而不是云本身",
  "找出一种重复的节奏",
  "记得喝一口水",
  "看自己的影子落在哪里",
  "找一扇和你这扇不一样的窗",
  "听一句没有说完的话",
  "数到七，只数脚步或雨点",
  "让眼睛在最远处停一会儿",
  "找一个正在慢慢变化的东西",
  "把口袋里的东西拿出来看一眼",
  "注意光落在手上的形状",
  "找一种暖的颜色",
  "听别人笑一声",
  "看看植物的新叶朝向哪",
  "给路过的颜色起个名字",
  "把今天最小的一件好事记住",
  "看天空最高的地方",
  "找一条水平的线",
  "留意谁在等谁",
  "让手指碰一下冰或热",
  "在窗上找一个倒影",
];

const LEAF_COLORS = ["#1f6b45", "#2f8a58", "#17603c", "#3d9a62", "#145438", "#24784a", "#0f4e32"];

const SKY = [
  { t: 0, top: [18, 36, 78], bottom: [28, 48, 92] },
  { t: 5, top: [46, 62, 120], bottom: [232, 168, 132] },
  { t: 6.4, top: [255, 196, 150], bottom: [255, 228, 196] },
  { t: 8.5, top: [58, 112, 186], bottom: [186, 216, 232] },
  { t: 15.5, top: [46, 104, 178], bottom: [168, 206, 226] },
  { t: 17.3, top: [232, 120, 96], bottom: [255, 196, 150] },
  { t: 19, top: [72, 48, 110], bottom: [214, 132, 108] },
  { t: 21, top: [16, 28, 64], bottom: [36, 52, 96] },
  { t: 24, top: [18, 36, 78], bottom: [28, 48, 92] },
];

const PHASE_TINT = {
  dawn: { bldg: "#e4c2b0", far: "#d7b7c4", ground: "#7d9a72", hill: "#c4d2a8", tree: "#3d6a48" },
  day: { bldg: "#efe6d4", far: "#d5e2ee", ground: "#6f9a6e", hill: "#b7d0a4", tree: "#2f6a46" },
  dusk: { bldg: "#e0b09a", far: "#c498b0", ground: "#5c6a58", hill: "#a89078", tree: "#3a4038" },
  night: { bldg: "#24324e", far: "#1a2744", ground: "#152033", hill: "#1c3040", tree: "#143028" },
};

const PLANE_SVG = `<svg viewBox="0 0 64 64" width="48" height="48" aria-hidden="true"><path fill="#f7f1e4" stroke="#c3b29a" stroke-width="1.5" d="M6 32 L58 12 L36 54 L28 36 Z"/><path fill="#efe4d2" stroke="#c3b29a" stroke-width="1" d="M28 36 L58 12 L26 34 Z"/></svg>`;

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function daysBetween(earlier, later) {
  const ms = Date.parse(`${later}T00:00:00Z`) - Date.parse(`${earlier}T00:00:00Z`);
  return Math.round(ms / 86400000);
}

export function weatherKind(code) {
  if (code === 0) return "clear";
  if (code === 1 || code === 2) return "partly";
  if (code === 3) return "overcast";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95 && code <= 99) return "thunder";
  return "overcast";
}

export function weatherLabel(kind) {
  return (
    {
      clear: "晴",
      partly: "多云",
      overcast: "阴",
      fog: "雾",
      rain: "雨",
      snow: "雪",
      thunder: "雷雨",
    }[kind] || "天气"
  );
}

export function phaseFromClock(hour, minute) {
  const t = hour + minute / 60;
  if (t >= 5 && t < 7) return "dawn";
  if (t >= 7 && t < 17) return "day";
  if (t >= 17 && t < 19.5) return "dusk";
  return "night";
}

export function phaseFromSun(now, sunrise, sunset) {
  if (sunrise == null || sunset == null || sunset <= sunrise) {
    const hour = Math.floor(now / 60) % 24;
    return phaseFromClock(hour, now % 60);
  }
  const dawnStart = sunrise - 45;
  const dayStart = sunrise + 35;
  const duskStart = sunset - 35;
  const nightStart = sunset + 50;
  const n = ((now % 1440) + 1440) % 1440;
  const inside = (start, end, t) => {
    const a = ((start % 1440) + 1440) % 1440;
    const b = ((end % 1440) + 1440) % 1440;
    if (a <= b) return t >= a && t < b;
    return t >= a || t < b;
  };
  if (inside(dawnStart, dayStart, n)) return "dawn";
  if (inside(dayStart, duskStart, n)) return "day";
  if (inside(duskStart, nightStart, n)) return "dusk";
  return "night";
}

function mixChannel(a, b, amount) {
  return a.map((value, index) => Math.round(value + (b[index] - value) * amount));
}

export function skyColors(hourFloat) {
  const t = ((hourFloat % 24) + 24) % 24;
  let index = 0;
  while (index < SKY.length - 2 && SKY[index + 1].t <= t) index += 1;
  const from = SKY[index];
  const to = SKY[index + 1];
  const span = to.t - from.t || 1;
  const u = Math.min(1, Math.max(0, (t - from.t) / span));
  return {
    top: mixChannel(from.top, to.top, u),
    bottom: mixChannel(from.bottom, to.bottom, u),
  };
}

export function tintSky(colors, kind) {
  const mix = (color, target, amount) => mixChannel(color, target, amount);
  if (kind === "partly") {
    return { top: mix(colors.top, [150, 170, 186], 0.22), bottom: mix(colors.bottom, [186, 198, 208], 0.18) };
  }
  if (kind === "overcast") {
    return { top: mix(colors.top, [140, 156, 170], 0.55), bottom: mix(colors.bottom, [176, 186, 196], 0.48) };
  }
  if (kind === "rain") {
    return { top: mix(colors.top, [70, 84, 102], 0.58), bottom: mix(colors.bottom, [110, 122, 136], 0.5) };
  }
  if (kind === "thunder") {
    return { top: mix(colors.top, [42, 36, 68], 0.62), bottom: mix(colors.bottom, [72, 64, 96], 0.48) };
  }
  if (kind === "fog") {
    return { top: mix(colors.top, [186, 190, 194], 0.75), bottom: mix(colors.bottom, [210, 212, 214], 0.72) };
  }
  if (kind === "snow") {
    return { top: mix(colors.top, [176, 196, 214], 0.52), bottom: mix(colors.bottom, [226, 234, 240], 0.55) };
  }
  return colors;
}

export function skyHour(parts, phase, sunrise, sunset) {
  if (parts.previewTime || sunrise == null || sunset == null || sunset <= sunrise) {
    return parts.hour + parts.minute / 60;
  }
  if (phase === "dawn") return 6.1;
  if (phase === "dusk") return 18.2;
  if (phase === "day") {
    const start = sunrise + 35;
    const end = sunset - 35;
    const span = Math.max(1, end - start);
    const p = Math.min(1, Math.max(0, (parts.minutes - start) / span));
    return 7.2 + p * 8.2;
  }
  return parts.hour < 12 ? 3 : 22;
}

export function sunArc(now, rise, set) {
  if (rise == null || set == null || set <= rise || now < rise || now > set) return null;
  const p = (now - rise) / (set - rise);
  return {
    left: 10 + p * 80,
    top: 78 - Math.sin(p * Math.PI) * 60,
  };
}

export function moonPhase(date) {
  const synodic = 29.530588853;
  const known = Date.UTC(2000, 0, 6, 18, 14, 0);
  const days = (date.getTime() - known) / 86400000;
  const age = ((days % synodic) + synodic) % synodic;
  return age / synodic;
}

export function moonIllumination(phase) {
  const p = ((phase % 1) + 1) % 1;
  return (1 - Math.cos(p * 2 * Math.PI)) / 2;
}

export function moonShadowShift(phase, radius) {
  const p = ((phase % 1) + 1) % 1;
  if (p === 0) return 0;
  if (p <= 0.5) return -((p / 0.5) * 2) * radius;
  const shift = (1 - (p - 0.5) / 0.5) * 2 * radius;
  return shift === 0 ? 0 : shift;
}

export function waterPlant(state, today) {
  const last = state?.lastWatered || null;
  const streak = state?.streak || 0;
  if (last) {
    const gap = daysBetween(last, today);
    if (gap === 0) return { lastWatered: last, streak, changed: false };
    if (gap < 0) return { lastWatered: last, streak, changed: false };
  }
  const next = last && daysBetween(last, today) === 1 ? streak + 1 : 1;
  return { lastWatered: today, streak: next, changed: true };
}

export function plantView(state, today) {
  const last = state?.lastWatered || null;
  const streak = state?.streak || 0;
  const gap = last ? daysBetween(last, today) : null;
  const droop = gap === null || gap >= 3;
  const leaves = last ? Math.min(7, Math.max(1, streak)) : 0;
  return {
    leaves,
    flower: Boolean(last) && gap !== null && gap < 3 && streak >= 8,
    droop,
    wateredToday: last === today,
    streak: last ? streak : 0,
    gap,
  };
}

export function dailyNotice(dateKey) {
  return NOTICES[hashString(dateKey) % NOTICES.length];
}

export function catVisits(dateKey, phase) {
  if (phase !== "dusk" && phase !== "night") return false;
  return hashString(`cat:${dateKey}`) % 100 < 45;
}

export function clockMinutes(iso) {
  if (!iso) return null;
  const match = /T(\d{2}):(\d{2})/.exec(iso);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatNoteDate(dateKey, todayKey) {
  if (!dateKey || !String(dateKey).includes("-")) return "";
  const [year, month, day] = dateKey.split("-").map(Number);
  const todayYear = todayKey.slice(0, 4);
  if (String(year) !== todayYear) return `${year}年${month}月${day}日`;
  return `${month}月${day}日`;
}

export function cityDateParts(timeZone, date = new Date()) {
  let zone = timeZone || "Asia/Shanghai";
  let format;
  try {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  } catch {
    zone = "Asia/Shanghai";
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
  }
  const parts = Object.fromEntries(
    format
      .formatToParts(date)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  let hour = Number(parts.hour);
  if (hour === 24) hour = 0;
  const minute = Number(parts.minute);
  return {
    key: `${parts.year}-${parts.month}-${parts.day}`,
    hour,
    minute,
    minutes: hour * 60 + minute,
    timeZone: zone,
  };
}

export function cityLabel(city) {
  const name = city?.name || "上海";
  const admin = city?.admin1 || "";
  if (!admin || admin.startsWith(name)) return name;
  return `${name} · ${admin}`;
}

function rgb(channels) {
  return `rgb(${channels[0]}, ${channels[1]}, ${channels[2]})`;
}

function drawMoon(canvas, phase) {
  const context = canvas.getContext("2d");
  const size = canvas.width;
  const center = size / 2;
  const radius = size * 0.42;
  context.clearRect(0, 0, size, size);
  context.save();
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.fillStyle = "#f4e6bc";
  context.fill();
  context.clip();
  context.fillStyle = "rgba(186, 154, 96, 0.28)";
  context.beginPath();
  context.arc(center - radius * 0.22, center - radius * 0.12, radius * 0.16, 0, Math.PI * 2);
  context.arc(center + radius * 0.18, center + radius * 0.2, radius * 0.1, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "rgba(58, 48, 36, 0.55)";
  context.beginPath();
  context.arc(center + moonShadowShift(phase, radius), center, radius, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function asset(path) {
  const build = document.querySelector('meta[name="build"]')?.content || "";
  const clean = path.replace(/^\.\//, "").split("?")[0];
  if (!build || build.startsWith("__BUILD")) return `./${clean}`;
  if (location.hostname.indexOf("jsdelivr.net") !== -1) return `./${clean}`;
  return `https://cdn.jsdelivr.net/gh/ceifly/windowsill@${build}/${clean}`;
}

export function paintingName(phase, kind) {
  if (kind === "rain" || kind === "thunder") return "rain";
  if (kind === "snow") return "snow";
  if (kind === "fog") return "fog";
  if (phase === "night") return "night";
  if (phase === "dusk" || phase === "dawn") return "dusk";
  return "day";
}

function buildWindows(svg) {
  const group = svg.querySelector(".wins");
  if (!group || group.childElementCount) return;
  const ns = "http://www.w3.org/2000/svg";
  const buildings = [
    [[84, 112], 176, 300, 28, 12, 16],
    [[226, 258], 164, 300, 30, 12, 16],
    [[374, 404], 150, 300, 32, 12, 18],
    [[500, 548, 596], 196, 292, 28, 14, 14],
    [[696, 726], 162, 300, 30, 12, 16],
    [[838, 874], 176, 300, 28, 12, 16],
  ];
  for (const [cols, y0, y1, gap, w, h] of buildings) {
    let row = 0;
    for (let y = y0; y < y1; y += gap, row += 1) {
      cols.forEach((x, column) => {
        const rect = document.createElementNS(ns, "rect");
        const off = (row + column) % 4 === 0 || (row % 5 === 1 && column === 0);
        rect.setAttribute("class", off ? "win off" : "win");
        rect.setAttribute("x", String(x));
        rect.setAttribute("y", String(y));
        rect.setAttribute("width", String(w));
        rect.setAttribute("height", String(h));
        rect.setAttribute("rx", "1");
        group.appendChild(rect);
      });
    }
  }
}

function defaultState() {
  return {
    city: { ...SHANGHAI },
    curtain: "open",
    sound: false,
    plant: { lastWatered: null, streak: 0 },
    notes: [],
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    const notes = Array.isArray(parsed.notes) ? parsed.notes.filter((note) => note && typeof note.text === "string").slice(0, NOTE_LIMIT) : [];
    return {
      ...base,
      ...parsed,
      city: { ...base.city, ...(parsed.city || {}) },
      plant: { ...base.plant, ...(parsed.plant || {}) },
      curtain: parsed.curtain === "closed" ? "closed" : "open",
      sound: Boolean(parsed.sound),
      notes,
    };
  } catch {
    return defaultState();
  }
}

function readPreview() {
  const params = new URLSearchParams(location.search);
  const hour = params.has("hour") ? Number(params.get("hour")) : null;
  const minute = params.has("minute") ? Number(params.get("minute")) : 0;
  const code = params.has("code") ? Number(params.get("code")) : null;
  const moon = params.has("moon") ? Number(params.get("moon")) : null;
  const cat = params.get("cat") === "1";
  const active = (hour !== null && !Number.isNaN(hour)) || (code !== null && !Number.isNaN(code)) || (moon !== null && !Number.isNaN(moon)) || cat;
  return { active, hour, minute, code, moon, cat };
}

if (typeof document !== "undefined") {
  init();
}

function init() {
  const preview = readPreview();
  let state = loadState();
  const scene = {
    temp: null,
    code: null,
    sunrise: null,
    sunset: null,
    failed: false,
    updated: 0,
    kind: "clear",
    phase: "day",
  };
  const audio = { ctx: null, rain: null, room: null };
  let searchToken = 0;
  let searchTimer = 0;

  const room = document.querySelector("#room");
  const pane = document.querySelector("#pane");
  const windowEl = document.querySelector("#window");
  const sun = document.querySelector("#sun");
  const moon = document.querySelector("#moon");
  const stars = document.querySelector("#stars");
  const rain = document.querySelector("#rain");
  const snow = document.querySelector("#snow");
  const hud = document.querySelector("#hud");
  const notice = document.querySelector("#notice");
  const cityButton = document.querySelector("#city-button");
  const soundButton = document.querySelector("#sound");
  const form = document.querySelector("#note-form");
  const note = document.querySelector("#note");
  const count = document.querySelector("#count");
  const plant = document.querySelector("#plant");
  const plantStatus = document.querySelector("#plant-status");
  const waterButton = document.querySelector("#water");
  const cup = document.querySelector("#cup");
  const cat = document.querySelector("#cat");
  const curtainButtons = [document.querySelector("#curtain-left"), document.querySelector("#curtain-right")];
  const curtainToggle = document.querySelector("#curtain-toggle");
  const drawer = document.querySelector("#drawer");
  const drawerButton = document.querySelector("#drawer-button");
  const drawerList = document.querySelector("#drawer-list");
  const drawerEmpty = document.querySelector("#drawer-empty");
  const scrim = document.querySelector("#scrim");
  const dialog = document.querySelector("#city-dialog");
  const cityInput = document.querySelector("#city-input");
  const cityResults = document.querySelector("#city-results");
  const cityMessage = document.querySelector("#city-message");
  const locateButton = document.querySelector("#locate");
  const cityClose = document.querySelector("#city-close");
  const live = document.querySelector("#live");
  const previewFlag = document.querySelector("#preview-flag");
  const foliage = plant.querySelector(".foliage");
  const leaves = [...plant.querySelectorAll(".leaf")];

  buildWindows(document.querySelector("#skyline"));
  makeStars();
  drawer.inert = true;
  previewFlag.hidden = !preview.active;
  setCurtain(state.curtain !== "closed", false);
  updateSoundButton();
  updateCount();
  renderScene();
  renderNotes();
  loadWeather();

  setInterval(renderScene, 30000);
  setInterval(() => {
    if (Date.now() - scene.updated > 9 * 60 * 1000) loadWeather();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      renderScene();
      if (Date.now() - scene.updated > 9 * 60 * 1000) loadWeather();
    }
  });

  soundButton.addEventListener("click", () => {
    state.sound = !state.sound;
    save();
    updateSoundButton();
    syncAmbient(true);
  });

  curtainButtons.forEach((button) => button.addEventListener("click", () => setCurtain(state.curtain === "closed")));
  curtainToggle.addEventListener("click", () => setCurtain(state.curtain === "closed"));

  note.addEventListener("input", updateCount);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = note.value.trim();
    if (!text) {
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
      say("先写一句");
      return;
    }
    const today = realParts();
    const item = {
      id: `${Date.now()}`,
      text: text.slice(0, 80),
      date: today.key,
      weather: weatherLabel(scene.kind),
      temp: scene.temp,
      city: state.city.name,
    };
    state.notes = [item, ...state.notes].slice(0, NOTE_LIMIT);
    save();
    note.value = "";
    updateCount();
    renderNotes();
    say("这句话飞出去了");
    if (!reduceMotion()) fly(form, pane);
  });

  waterButton.addEventListener("click", () => {
    const today = realParts().key;
    const next = waterPlant(state.plant, today);
    state.plant = { lastWatered: next.lastWatered, streak: next.streak };
    save();
    renderPlant(today);
    if (next.changed) {
      plant.classList.add("just-watered");
      window.setTimeout(() => plant.classList.remove("just-watered"), 1200);
      say("浇过水了");
    }
  });

  cat.addEventListener("click", () => {
    cat.classList.remove("purr");
    void cat.offsetWidth;
    cat.classList.add("purr");
    window.setTimeout(() => cat.classList.remove("purr"), 500);
    if (state.sound) purr();
  });

  drawerButton.addEventListener("click", () => setDrawer(!drawer.classList.contains("open")));
  scrim.addEventListener("click", () => setDrawer(false));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (dialog.open) dialog.close();
    else setDrawer(false);
  });

  cityButton.addEventListener("click", () => {
    cityInput.value = "";
    cityResults.replaceChildren();
    cityMessage.textContent = "";
    dialog.showModal();
    cityInput.focus();
  });
  cityClose.addEventListener("click", () => dialog.close());
  cityInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    const query = cityInput.value.trim();
    if (!query) {
      cityResults.replaceChildren();
      cityMessage.textContent = "";
      return;
    }
    searchTimer = window.setTimeout(() => searchCities(query), 280);
  });
  cityInput.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    const first = cityResults.querySelector("button");
    if (first) first.click();
  });
  locateButton.addEventListener("click", locate);

  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function say(text) {
    live.textContent = text;
  }

  function reduceMotion() {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function zone() {
    const tz = state.city.timezone;
    return tz && tz !== "auto" ? tz : "Asia/Shanghai";
  }

  function realParts() {
    return cityDateParts(zone());
  }

  function viewParts() {
    const real = realParts();
    if (preview.hour === null || Number.isNaN(preview.hour)) return real;
    const hour = Math.min(23, Math.max(0, preview.hour));
    const minute = Number.isNaN(preview.minute) ? 0 : Math.min(59, Math.max(0, preview.minute || 0));
    return { ...real, hour, minute, minutes: hour * 60 + minute, previewTime: true };
  }

  function effectiveCode() {
    if (preview.code !== null && !Number.isNaN(preview.code)) return preview.code;
    return scene.code == null ? 1 : scene.code;
  }

  function renderScene() {
    const parts = viewParts();
    const code = effectiveCode();
    const kind = weatherKind(code);
    const phase = parts.previewTime || scene.sunrise == null
      ? phaseFromClock(parts.hour, parts.minute)
      : phaseFromSun(parts.minutes, scene.sunrise, scene.sunset);
    scene.kind = kind;
    scene.phase = phase;
    const colors = tintSky(skyColors(skyHour(parts, phase, scene.sunrise, scene.sunset)), kind);
    const tint = PHASE_TINT[phase];
    pane.dataset.phase = phase;
    pane.dataset.weather = kind;
    pane.style.setProperty("--sky-top", rgb(colors.top));
    pane.style.setProperty("--sky-bottom", rgb(colors.bottom));
    pane.style.setProperty("--bldg", tint.bldg);
    pane.style.setProperty("--bldg-far", tint.far);
    pane.style.setProperty("--ground", tint.ground);
    pane.style.setProperty("--hill", tint.hill);
    pane.style.setProperty("--tree", tint.tree);
    const viewName = paintingName(phase, kind);
    const viewEl = document.querySelector("#view");
    if (viewEl) {
      const nextSrc = asset(`./views/${viewName}.jpg`);
      if (!viewEl.getAttribute("src")?.includes(`/${viewName}.jpg`)) viewEl.src = nextSrc;
    }
    room.dataset.lamp = phase === "night" ? "on" : phase === "dusk" ? "dim" : "off";

    const arc = parts.previewTime || scene.sunrise == null
      ? sunArc(parts.minutes, 6 * 60, 18 * 60)
      : sunArc(parts.minutes, scene.sunrise, scene.sunset);
    const hideSun = !arc || kind === "rain" || kind === "thunder" || kind === "fog" || kind === "snow" || kind === "overcast";
    sun.hidden = hideSun;
    if (!hideSun) {
      sun.style.left = `${arc.left}%`;
      sun.style.top = `${arc.top}%`;
    }

    const forcedMoon = preview.moon !== null && !Number.isNaN(preview.moon);
    const showMoon = forcedMoon || ((phase === "night" || phase === "dusk") && (kind === "clear" || kind === "partly") && moonIllumination(moonPhase(new Date())) > 0.04);
    moon.hidden = !showMoon;
    if (showMoon) drawMoon(moon, forcedMoon ? preview.moon : moonPhase(new Date()));

    ensureWeather(kind);
    cup.dataset.steam = parts.hour >= 6 && parts.hour < 11 ? "on" : "off";
    cat.hidden = !(preview.cat || catVisits(parts.key, phase));
    notice.textContent = `今日留意：${dailyNotice(parts.key)}`;
    const hh = String(parts.hour).padStart(2, "0");
    const mm = String(parts.minute).padStart(2, "0");
    const temp = scene.temp == null ? "" : ` ${Math.round(scene.temp)}°`;
    hud.textContent = `${hh}:${mm} · ${weatherLabel(kind)}${temp}`;
    renderCityButton();
    renderPlant(realParts().key);
    document.title = `窗台 · ${state.city.name}`;
    syncAmbient(false);
  }

  function renderCityButton() {
    const label = cityLabel(state.city);
    cityButton.setAttribute("aria-label", `更换城市，当前${label}`);
    if (scene.temp == null && scene.failed) {
      cityButton.textContent = `${label} · 天气未更新`;
      return;
    }
    if (scene.temp == null) {
      cityButton.textContent = `${label} · 正在看天气`;
      return;
    }
    cityButton.textContent = `${label} ${Math.round(scene.temp)}°`;
  }

  function renderPlant(today) {
    const view = plantView(state.plant, today);
    leaves.forEach((leaf, index) => {
      leaf.style.opacity = index < view.leaves ? "1" : "0";
      leaf.setAttribute("fill", view.droop && view.leaves ? "#8a8644" : LEAF_COLORS[index]);
    });
    foliage.setAttribute("transform", view.droop && view.leaves ? "rotate(10 80 140)" : "");
    plant.classList.toggle("has-leaves", view.leaves > 0);
    plant.classList.toggle("flower", view.flower);
    plant.classList.toggle("droop", Boolean(view.droop && view.leaves));
    plant.classList.toggle("watered", view.wateredToday);
    const look = view.droop && view.leaves ? "droop" : "grown";
    plant.dataset.look = look;
    const plantImg = plant.querySelector(".plant-view");
    if (plantImg && !plantImg.getAttribute("src")?.includes(`plant-${look}.png`)) {
      plantImg.src = asset(`./views/plant-${look}.png`);
    }
    waterButton.disabled = view.wateredToday;
    waterButton.textContent = view.wateredToday ? "今天浇过了" : "浇水";
    plantStatus.textContent = plantCaption(view);
  }

  function plantCaption(view) {
    if (!view.streak && view.gap === null) return "还没浇过水";
    if (view.flower) return "开花了";
    if (view.droop && view.leaves) return "叶子耷下来了";
    if (view.gap === 2) return "该浇水了";
    if (view.gap === 1) return "昨天浇过";
    return `连续 ${view.streak} 天`;
  }

  function renderNotes() {
    const today = realParts().key;
    drawerList.replaceChildren();
    drawerEmpty.hidden = state.notes.length > 0;
    for (const item of state.notes) {
      const li = document.createElement("li");
      const text = document.createElement("p");
      text.textContent = item.text;
      const meta = document.createElement("p");
      meta.className = "slip-meta";
      const temp = item.temp == null || Number.isNaN(Number(item.temp)) ? "" : ` ${Math.round(Number(item.temp))}°`;
      meta.textContent = `${formatNoteDate(item.date, today)} · ${item.city || ""} · ${item.weather || ""}${temp}`;
      li.append(text, meta);
      drawerList.append(li);
    }
    drawerButton.textContent = state.notes.length ? `抽屉 ${state.notes.length}` : "抽屉";
  }

  function setCurtain(open, persist = true) {
    if (persist) {
      state.curtain = open ? "open" : "closed";
      save();
    }
    windowEl.classList.toggle("is-open", open);
    const label = open ? "合上窗帘" : "拉开窗帘";
    curtainToggle.textContent = label;
    curtainButtons.forEach((button) => {
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-pressed", open ? "true" : "false");
    });
  }

  function setDrawer(open) {
    drawer.classList.toggle("open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    drawerButton.setAttribute("aria-expanded", open ? "true" : "false");
    drawer.inert = !open;
    scrim.hidden = !open;
    if (open) document.querySelector("#drawer-title").focus();
  }

  function updateCount() {
    count.textContent = `${note.value.trim().length}/80`;
  }

  function updateSoundButton() {
    soundButton.setAttribute("aria-pressed", state.sound ? "true" : "false");
    soundButton.setAttribute("aria-label", state.sound ? "关闭声音" : "打开声音");
  }

  function ensureWeather(kind) {
    if (pane.dataset.bits === kind) return;
    pane.dataset.bits = kind;
    rain.replaceChildren();
    snow.replaceChildren();
    const quiet = reduceMotion();
    if (kind === "rain" || kind === "thunder") {
      fillDrops(rain, quiet ? 16 : 40, "drop", quiet);
      fillStreaks(rain);
    }
    if (kind === "snow") fillDrops(snow, quiet ? 14 : 34, "flake", quiet);
  }

  function fillDrops(container, amount, className, quiet) {
    for (let i = 0; i < amount; i += 1) {
      const drop = document.createElement("i");
      drop.className = className;
      drop.style.left = `${Math.random() * 100}%`;
      if (quiet) {
        drop.style.top = `${Math.random() * 100}%`;
        drop.style.animation = "none";
      } else {
        drop.style.animationDelay = `${-Math.random() * 6}s`;
        drop.style.animationDuration = `${className === "flake" ? 7 + Math.random() * 7 : 0.85 + Math.random() * 1.15}s`;
      }
      container.appendChild(drop);
    }
  }

  function fillStreaks(container) {
    for (let i = 0; i < 10; i += 1) {
      const streak = document.createElement("i");
      streak.className = "streak";
      streak.style.left = `${Math.random() * 100}%`;
      streak.style.top = `${Math.random() * 68}%`;
      streak.style.height = `${28 + Math.random() * 54}px`;
      container.appendChild(streak);
    }
  }

  function makeStars() {
    for (let i = 0; i < 28; i += 1) {
      const star = document.createElement("i");
      star.style.left = `${Math.random() * 100}%`;
      star.style.top = `${Math.random() * 48}%`;
      star.style.opacity = String(0.35 + Math.random() * 0.65);
      const size = Math.random() < 0.18 ? 2.5 : 1.6;
      star.style.width = `${size}px`;
      star.style.height = `${size}px`;
      stars.appendChild(star);
    }
  }

  function fly(fromEl, toEl) {
    const plane = document.createElement("div");
    plane.className = "plane";
    plane.innerHTML = PLANE_SVG;
    document.body.appendChild(plane);
    const from = fromEl.getBoundingClientRect();
    const to = toEl.getBoundingClientRect();
    const animation = plane.animate(
      [
        { transform: `translate(${from.left + from.width / 2}px, ${from.top}px) rotate(-12deg) scale(1)`, opacity: 1 },
        { transform: `translate(${to.left + to.width * 0.42}px, ${to.top + to.height * 0.32}px) rotate(-22deg) scale(0.8)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${to.right - 40}px, ${to.top + 20}px) rotate(18deg) scale(0.3)`, opacity: 0 },
      ],
      { duration: 1200, easing: "ease-in-out", fill: "forwards" },
    );
    animation.onfinish = () => plane.remove();
  }

  async function loadWeather() {
    const city = state.city;
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(city.latitude));
    url.searchParams.set("longitude", String(city.longitude));
    url.searchParams.set("current", "temperature_2m,weather_code,precipitation");
    url.searchParams.set("daily", "sunrise,sunset");
    url.searchParams.set("forecast_days", "1");
    url.searchParams.set("timezone", "auto");
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (data.timezone && data.timezone !== state.city.timezone) {
        state.city = { ...state.city, timezone: data.timezone };
        save();
      }
      scene.temp = data.current?.temperature_2m ?? null;
      scene.code = data.current?.weather_code ?? 0;
      scene.sunrise = clockMinutes(data.daily?.sunrise?.[0]);
      scene.sunset = clockMinutes(data.daily?.sunset?.[0]);
      scene.failed = false;
      scene.updated = Date.now();
    } catch {
      if (scene.code == null) {
        scene.code = 1;
        scene.failed = true;
      }
    }
    renderScene();
  }

  async function searchCities(query) {
    const token = ++searchToken;
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "zh");
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(String(response.status));
      const data = await response.json();
      if (token !== searchToken) return;
      const cities = data.results || [];
      cityResults.replaceChildren();
      cityMessage.textContent = cities.length ? "" : "找不到这座城市";
      for (const result of cities) {
        const button = document.createElement("button");
        button.type = "button";
        const admin = result.admin1 || "";
        const bits = [result.name];
        if (admin && !admin.startsWith(result.name)) bits.push(admin);
        if (result.country) bits.push(result.country);
        button.textContent = bits.join(" · ");
        button.addEventListener("click", () => {
          chooseCity({
            name: result.name,
            admin1: admin,
            country: result.country || "",
            latitude: result.latitude,
            longitude: result.longitude,
            timezone: result.timezone || "auto",
          });
        });
        cityResults.append(button);
      }
    } catch {
      if (token !== searchToken) return;
      cityMessage.textContent = "暂时搜不到城市";
    }
  }

  function chooseCity(city) {
    state.city = {
      name: city.name,
      admin1: city.admin1 || "",
      country: city.country || "",
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone && city.timezone !== "auto" ? city.timezone : "Asia/Shanghai",
    };
    save();
    if (dialog.open) dialog.close();
    scene.temp = null;
    scene.code = null;
    scene.failed = false;
    scene.sunrise = null;
    scene.sunset = null;
    pane.dataset.bits = "";
    renderCityButton();
    say(`现在看着${state.city.name}的窗外`);
    loadWeather();
  }

  function locate() {
    if (!navigator.geolocation) {
      cityMessage.textContent = "这台浏览器不能定位";
      return;
    }
    cityMessage.textContent = "正在看你在哪里…";
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
          url.searchParams.set("latitude", String(latitude));
          url.searchParams.set("longitude", String(longitude));
          url.searchParams.set("localityLanguage", "zh");
          const data = await (await fetch(url)).json();
          const raw = data.city || data.locality || data.principalSubdivision || "我的位置";
          chooseCity({
            name: String(raw).replace(/市$/, "") || "我的位置",
            admin1: data.principalSubdivision || "",
            country: data.countryName || "",
            latitude,
            longitude,
            timezone: "auto",
          });
        } catch {
          chooseCity({
            name: "我的位置",
            admin1: "",
            country: "",
            latitude,
            longitude,
            timezone: "auto",
          });
        }
      },
      () => {
        cityMessage.textContent = "没有得到位置许可";
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  }

  function audioContext() {
    if (!audio.ctx) audio.ctx = new AudioContext();
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }

  function stopLoop(node) {
    if (!node) return;
    try { node.src.stop(); } catch { /* already stopped */ }
    try { node.gain.disconnect(); } catch { /* already disconnected */ }
  }

  function loopNoise(context, { frequency, gain, brown }) {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = brown ? last * 3.2 : white;
    }
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = frequency;
    const amp = context.createGain();
    amp.gain.value = gain;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(context.destination);
    src.start();
    return { src, gain: amp };
  }

  function syncAmbient(fromGesture) {
    const kind = scene.kind;
    const phase = scene.phase;
    if (!state.sound) {
      stopLoop(audio.rain);
      stopLoop(audio.room);
      audio.rain = null;
      audio.room = null;
      return;
    }
    if (!audio.ctx && !fromGesture) return;
    const context = audioContext();
    const wantRain = kind === "rain" || kind === "thunder" || kind === "snow";
    if (wantRain && !audio.rain) {
      audio.rain = loopNoise(context, {
        frequency: kind === "snow" ? 1400 : 900,
        gain: kind === "snow" ? 0.025 : 0.04,
        brown: false,
      });
    }
    if (!wantRain && audio.rain) {
      stopLoop(audio.rain);
      audio.rain = null;
    }
    const wantRoom = !wantRain && (phase === "night" || phase === "dusk");
    if (wantRoom && !audio.room) {
      audio.room = loopNoise(context, { frequency: 280, gain: 0.012, brown: true });
    }
    if (!wantRoom && audio.room) {
      stopLoop(audio.room);
      audio.room = null;
    }
  }

  function purr() {
    const context = audioContext();
    const low = context.createOscillator();
    const mid = context.createOscillator();
    const amp = context.createGain();
    low.type = "sine";
    mid.type = "triangle";
    low.frequency.setValueAtTime(42, context.currentTime);
    low.frequency.linearRampToValueAtTime(68, context.currentTime + 0.08);
    low.frequency.linearRampToValueAtTime(36, context.currentTime + 0.18);
    low.frequency.linearRampToValueAtTime(62, context.currentTime + 0.32);
    mid.frequency.value = 24;
    amp.gain.setValueAtTime(0.0001, context.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.06, context.currentTime + 0.04);
    amp.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.42);
    low.connect(amp);
    mid.connect(amp);
    amp.connect(context.destination);
    low.start();
    mid.start();
    low.stop(context.currentTime + 0.45);
    mid.stop(context.currentTime + 0.45);
  }
}
