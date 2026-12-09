const STORAGE_KEY = "windowsill-v1";
const WEATHER_KEY = "windowsill-weather-v1";
const NOTE_LIMIT = 60;
const HOURS_AHEAD = 12;
const DAYS_AHEAD = 5;
const SVG_NS = "http://www.w3.org/2000/svg";
const MOON = { x: 833, y: 102, r: 17 };
const GROW = [0.18, 0.225, 0.283, 0.356, 0.447, 0.562, 0.707, 1];

const SHANGHAI = {
  name: "上海",
  admin1: "上海市",
  country: "中国",
  latitude: 31.22222,
  longitude: 121.45806,
  timezone: "Asia/Shanghai",
};

const QUICK_CITIES = [
  { name: "上海", admin1: "上海市", country: "中国", latitude: 31.22222, longitude: 121.45806, timezone: "Asia/Shanghai" },
  { name: "北京", admin1: "北京市", country: "中国", latitude: 39.9075, longitude: 116.39723, timezone: "Asia/Shanghai" },
  { name: "广州", admin1: "广东省", country: "中国", latitude: 23.11667, longitude: 113.25, timezone: "Asia/Shanghai" },
  { name: "深圳", admin1: "广东省", country: "中国", latitude: 22.54554, longitude: 114.0683, timezone: "Asia/Shanghai" },
  { name: "成都", admin1: "四川省", country: "中国", latitude: 30.66667, longitude: 104.06667, timezone: "Asia/Shanghai" },
  { name: "杭州", admin1: "浙江省", country: "中国", latitude: 30.29365, longitude: 120.16142, timezone: "Asia/Shanghai" },
  { name: "西安", admin1: "陕西省", country: "中国", latitude: 34.25833, longitude: 108.92861, timezone: "Asia/Shanghai" },
  { name: "哈尔滨", admin1: "黑龙江省", country: "中国", latitude: 45.75, longitude: 126.65, timezone: "Asia/Shanghai" },
  { name: "三亚", admin1: "海南省", country: "中国", latitude: 18.24306, longitude: 109.505, timezone: "Asia/Shanghai" },
  { name: "拉萨", admin1: "西藏自治区", country: "中国", latitude: 29.65, longitude: 91.1, timezone: "Asia/Shanghai" },
];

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

const PAINTINGS = {
  dawn: { clear: "破晓", partly: "晨云", overcast: "灰晨", fog: "晨雾", rain: "晨雨", snow: "晨雪", thunder: "晨雷" },
  day: { clear: "晴湖", partly: "云影", overcast: "阴天", fog: "雾锁湖山", rain: "雨意", snow: "雪霁", thunder: "雷雨" },
  dusk: { clear: "落日", partly: "晚云", overcast: "暮霭", fog: "暮雾", rain: "暮雨", snow: "暮雪", thunder: "暮雷" },
  night: { clear: "月夜", partly: "星云", overcast: "夜云", fog: "夜雾", rain: "夜雨", snow: "夜雪", thunder: "夜雷" },
};

const WIND_DIRS = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"];
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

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

export function paintingTitle(phase, kind) {
  return (PAINTINGS[phase] || PAINTINGS.day)[kind] || "窗外";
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
  const progress = (now - rise) / (set - rise);
  const height = Math.sin(progress * Math.PI);
  return {
    left: 12 + progress * 76,
    top: 15 - height * 4.5,
    height,
    progress,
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

const dateFormatterCache = new Map();

function getDateFormatter(timeZone) {
  let zone = timeZone || "Asia/Shanghai";
  let cached = dateFormatterCache.get(zone);
  if (cached) return cached;
  try {
    const format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });
    cached = { zone, format };
    dateFormatterCache.set(zone, cached);
    return cached;
  } catch {
    zone = "Asia/Shanghai";
    cached = dateFormatterCache.get(zone);
    if (!cached) {
      cached = {
        zone,
        format: new Intl.DateTimeFormat("en-US", {
          timeZone: zone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }),
      };
      dateFormatterCache.set(zone, cached);
    }
    return cached;
  }
}

export function cityDateParts(timeZone, date = new Date()) {
  const { zone, format } = getDateFormatter(timeZone);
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

export function windDirection(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return "";
  return WIND_DIRS[Math.round((((Number(deg) % 360) + 360) % 360) / 45) % 8];
}

export function windLevel(kmh) {
  if (kmh == null || Number.isNaN(Number(kmh))) return null;
  const limits = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
  let level = 0;
  while (level < limits.length && Number(kmh) >= limits[level]) level += 1;
  return level;
}

export function shiftDate(dateKey, delta) {
  if (!dateKey || !String(dateKey).includes("-")) return "";
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + delta)).toISOString().slice(0, 10);
}

export function weekdayLabel(dateKey, todayKey) {
  if (!dateKey) return "";
  if (dateKey === todayKey) return "今天";
  if (dateKey === shiftDate(todayKey, 1)) return "明天";
  const [year, month, day] = dateKey.split("-").map(Number);
  return WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

export function hourLabel(iso, index) {
  if (index === 0) return "现在";
  const match = /T(\d{2}):/.exec(iso || "");
  return match ? `${Number(match[1])} 时` : "";
}

export function noteStats(notes, todayKey) {
  const days = new Set(notes.map((note) => note.date).filter(Boolean));
  let cursor = todayKey;
  if (!days.has(cursor)) {
    const yesterday = shiftDate(todayKey, -1);
    if (!days.has(yesterday)) return { total: notes.length, days: days.size, streak: 0 };
    cursor = yesterday;
  }
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return { total: notes.length, days: days.size, streak };
}

function num(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

export function sliceHours(hourly, currentTime, count = HOURS_AHEAD) {
  if (!hourly || !Array.isArray(hourly.time) || !hourly.time.length) return [];
  const times = hourly.time;
  const temps = hourly.temperature_2m || [];
  const codes = hourly.weather_code || [];
  const pops = hourly.precipitation_probability || [];
  let start = typeof currentTime === "string" ? times.findIndex((time) => time >= currentTime) : 0;
  if (typeof currentTime === "string") {
    const exact = times.findIndex((time) => time.slice(0, 13) === currentTime.slice(0, 13));
    if (exact >= 0) start = exact;
  }
  if (start < 0) start = 0;
  return times.slice(start, start + count).map((time, index) => ({
    time,
    temp: num(temps[start + index]),
    code: num(codes[start + index]) ?? 0,
    pop: num(pops[start + index]),
  }));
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

function defaultState() {
  return {
    city: { ...SHANGHAI },
    recent: [],
    curtain: "open",
    sound: false,
    volume: 65,
    lamp: "auto",
    showCat: true,
    draft: "",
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
    const recent = Array.isArray(parsed.recent) ? parsed.recent.filter((city) => city && typeof city.name === "string" && Number.isFinite(Number(city.latitude))).slice(0, 6) : [];
    const volume = Number.isFinite(Number(parsed.volume)) ? Math.min(100, Math.max(0, Number(parsed.volume))) : 65;
    const lamp = parsed.lamp === "on" || parsed.lamp === "off" ? parsed.lamp : "auto";
    return {
      ...base,
      ...parsed,
      city: { ...base.city, ...(parsed.city || {}) },
      plant: { ...base.plant, ...(parsed.plant || {}) },
      recent,
      curtain: parsed.curtain === "closed" ? "closed" : "open",
      sound: Boolean(parsed.sound),
      volume,
      lamp,
      showCat: parsed.showCat !== false,
      draft: typeof parsed.draft === "string" ? parsed.draft.slice(0, 80) : "",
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
    key: "",
    temp: null,
    code: null,
    apparent: null,
    humidity: null,
    wind: null,
    windDir: null,
    pressure: null,
    precip: null,
    sunrise: null,
    sunset: null,
    sunriseIso: null,
    sunsetIso: null,
    currentTime: null,
    hourly: [],
    daily: [],
    failed: false,
    stale: false,
    updated: 0,
    kind: "clear",
    phase: "day",
  };
  const override = {
    phase: "auto",
    code: "auto",
  };
  const audio = { ctx: null, master: null, beds: {}, birdTimer: 0, suspendTimer: 0 };
  const noise = {};
  let searchToken = 0;
  let searchTimer = 0;
  let searchAbort = null;
  let weatherToken = 0;
  let weatherAbort = null;
  let paintingToken = 0;
  let flashTimer = 0;
  let toastTimer = 0;
  let toastHideTimer = 0;
  let cupWarmUntil = 0;
  let cupTimer = 0;
  let shownPainting = "day";
  let viewIndex = 0;
  let drawerTab = "notes";
  let noteFilter = "all";
  let lastOpener = null;
  let plantKey = "";
  let lastKind = "";

  const $ = (selector) => document.querySelector(selector);
  const themeMeta = $('meta[name="theme-color"]');
  const room = $("#room");
  const pane = $("#pane");
  const windowEl = $("#window");
  const sun = $("#sun");
  const moon = $("#moon");
  const stars = $("#stars");
  const rain = $("#rain");
  const snow = $("#snow");
  const flash = $("#flash");
  const bolt = $("#bolt");
  const views = [$("#view-a"), $("#view-b")];
  const notice = $("#notice");
  const plaque = $("#plaque");
  const plaqueTitle = $("#plaque-title");
  const plaqueMeta = $("#plaque-meta");
  const plaqueExtra = $("#plaque-extra");
  const cityButton = $("#city-button");
  const cityBtnText = $("#city-btn-text");
  const sceneButton = $("#scene-button");
  const scenePopover = $("#scene-popover");
  const sceneReset = $("#scene-reset");
  const phasePicker = $("#phase-picker");
  const weatherPicker = $("#weather-picker");
  const volumeSlider = $("#volume-slider");
  const catToggle = $("#cat-toggle");
  const soundButton = $("#sound");
  const focusButton = $("#focus-button");
  const focusExit = $("#focus-exit");
  const lampButton = $("#lamp");
  const form = $("#note-form");
  const note = $("#note");
  const count = $("#count");
  const plantWrap = $("#plant-wrap");
  const plant = $("#plant");
  const plantViewImg = $("#plant-view");
  const meter = $("#plant-meter");
  const meterLeaves = [...meter.querySelectorAll("i")];
  const meterFlower = meter.querySelector("b");
  const plantStatus = $("#plant-status");
  const waterButton = $("#water");
  const waterLabel = $("#water-label");
  const cup = $("#cup");
  const cat = $("#cat");
  const curtainButtons = [$("#curtain-left"), $("#curtain-right")];
  const curtainToggle = $("#curtain-toggle");
  const drawer = $("#drawer");
  const drawerTitle = $("#drawer-title");
  const drawerButton = $("#drawer-button");
  const drawerClose = $("#drawer-close");
  const tabNotes = $("#tab-notes");
  const tabWeather = $("#tab-weather");
  const panelNotes = $("#panel-notes");
  const panelWeather = $("#panel-weather");
  const noteSearch = $("#note-search");
  const noteSearchClear = $("#note-search-clear");
  const filterAll = $("#filter-all");
  const filterStarred = $("#filter-starred");
  const exportButton = $("#export-notes");
  const drawerStat = $("#drawer-stat");
  const drawerList = $("#drawer-list");
  const drawerEmpty = $("#drawer-empty");
  const wxHead = $("#wx-head");
  const wxNow = $("#wx-now");
  const wxHourly = $("#wx-hourly");
  const wxDaily = $("#wx-daily");
  const wxNote = $("#wx-note");
  const wxRetry = $("#wx-retry");
  const scrim = $("#scrim");
  const dialog = $("#city-dialog");
  const cityInput = $("#city-input");
  const cityInputClear = $("#city-input-clear");
  const cityResults = $("#city-results");
  const cityMessage = $("#city-message");
  const cityQuick = $("#city-quick");
  const cityRecent = $("#city-recent");
  const cityRecentBlock = $("#city-recent-block");
  const locateButton = $("#locate");
  const cityClose = $("#city-close");
  const cityX = $("#city-x");
  const live = $("#live");
  const toast = $("#toast");
  const previewFlag = $("#preview-flag");

  makeStars();
  pane.dataset.painting = shownPainting;
  drawer.inert = true;
  if (state.draft) note.value = state.draft;
  volumeSlider.value = String(state.volume);
  applyCache();
  setCurtain(state.curtain !== "closed", false);
  updateSoundButton();
  updateCount();
  syncSceneControls();
  renderScene();
  renderNotes();
  renderCityLists();
  loadWeather(true);

  if (state.sound) {
    const unlockAudio = (event) => {
      window.removeEventListener("pointerdown", unlockAudio, true);
      window.removeEventListener("keydown", unlockAudio, true);
      if (event.target && soundButton.contains(event.target)) return;
      if (state.sound && !audio.ctx) syncAmbient(true);
    };
    window.addEventListener("pointerdown", unlockAudio, { capture: true, passive: true });
    window.addEventListener("keydown", unlockAudio, { capture: true, passive: true });
  }

  setInterval(renderScene, 30000);
  setInterval(() => {
    if (document.visibilityState === "visible" && Date.now() - scene.updated > 9 * 60 * 1000) loadWeather();
  }, 60000);
  document.addEventListener("visibilitychange", () => {
    const hidden = document.visibilityState !== "visible";
    document.body.classList.toggle("is-hidden", hidden);
    if (hidden) {
      window.clearTimeout(flashTimer);
      window.clearTimeout(audio.birdTimer);
      return;
    }
    renderScene();
    scheduleFlash(true);
    scheduleBirds();
    if (Date.now() - scene.updated > 9 * 60 * 1000) loadWeather();
  });
  window.addEventListener("online", () => {
    if (scene.failed || scene.stale) loadWeather(true);
  });

  soundButton.addEventListener("click", toggleSound);
  focusButton.addEventListener("click", () => setFocus(!document.body.classList.contains("is-focus")));
  focusExit.addEventListener("click", () => setFocus(false));
  plaque.addEventListener("click", () => setDrawer(true, "weather"));
  lampButton.addEventListener("click", toggleLamp);
  cup.addEventListener("click", warmCup);

  sceneButton.addEventListener("click", () => setScenePopover(scenePopover.hidden));
  sceneReset.addEventListener("click", resetOverrides);
  previewFlag.addEventListener("click", resetOverrides);
  phasePicker.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-phase]");
    if (!btn) return;
    override.phase = btn.dataset.phase;
    syncSceneControls();
    renderScene();
  });
  weatherPicker.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-code]");
    if (!btn) return;
    override.code = btn.dataset.code;
    syncSceneControls();
    renderScene();
  });
  catToggle.addEventListener("click", () => {
    state.showCat = !state.showCat;
    save();
    syncSceneControls();
    renderScene();
    say(state.showCat ? "小猫跳到热茶上方啦" : "小猫回房间打盹了");
  });
  volumeSlider.addEventListener("input", () => {
    state.volume = Number(volumeSlider.value);
    save();
    if (!state.sound && state.volume > 0) {
      state.sound = true;
      updateSoundButton();
    }
    syncAmbient(true);
  });
  document.addEventListener("click", (event) => {
    if (scenePopover.hidden) return;
    if (scenePopover.contains(event.target) || sceneButton.contains(event.target)) return;
    setScenePopover(false);
  });

  curtainButtons.forEach((button) => button.addEventListener("click", () => setCurtain(state.curtain === "closed")));
  curtainToggle.addEventListener("click", () => setCurtain(state.curtain === "closed"));

  note.addEventListener("input", () => {
    state.draft = note.value.slice(0, 80);
    save();
    updateCount();
  });
  note.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const text = note.value.trim();
    if (!text) {
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
      say("先写一句再飞出去");
      return;
    }
    const today = realParts();
    const item = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      text: text.slice(0, 80),
      date: today.key,
      weather: weatherLabel(scene.kind),
      temp: scene.temp,
      city: state.city.name,
      starred: false,
    };
    state.notes = [item, ...state.notes].slice(0, NOTE_LIMIT);
    state.draft = "";
    save();
    note.value = "";
    updateCount();
    renderNotes();
    say("这句话折成纸飞机飞出去了");
    if (!reduceMotion()) fly(form, pane);
  });

  waterButton.addEventListener("click", () => {
    const today = realParts().key;
    const next = waterPlant(state.plant, today);
    state.plant = { lastWatered: next.lastWatered, streak: next.streak };
    save();
    plantKey = "";
    renderPlant(today);
    if (!next.changed) return;
    drip();
    plantWrap.classList.add("just-watered");
    window.setTimeout(() => plantWrap.classList.remove("just-watered"), 1300);
    say("浇过水了");
  });

  cat.addEventListener("click", () => {
    cat.classList.remove("purr");
    void cat.offsetWidth;
    cat.classList.add("purr");
    window.setTimeout(() => cat.classList.remove("purr"), 500);
    if (state.sound) purr();
    say("小猫蹭了蹭热茶杯，呼噜呼噜的");
  });

  drawerButton.addEventListener("click", () => setDrawer(!drawer.classList.contains("open"), drawerTab));
  drawerClose.addEventListener("click", () => setDrawer(false));
  scrim.addEventListener("click", () => setDrawer(false));
  tabNotes.addEventListener("click", () => setTab("notes"));
  tabWeather.addEventListener("click", () => setTab("weather"));
  drawer.querySelector(".tabs").addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    setTab(drawerTab === "notes" ? "weather" : "notes");
  });
  drawer.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const items = [...drawer.querySelectorAll("button:not([disabled]), input, [tabindex]:not([tabindex='-1'])")].filter((el) => el.offsetParent !== null);
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  noteSearch.addEventListener("input", () => {
    noteSearchClear.hidden = !noteSearch.value;
    renderNotes();
  });
  noteSearchClear.addEventListener("click", () => {
    noteSearch.value = "";
    noteSearchClear.hidden = true;
    renderNotes();
    noteSearch.focus();
  });
  filterAll.addEventListener("click", () => {
    noteFilter = "all";
    filterAll.setAttribute("aria-pressed", "true");
    filterStarred.setAttribute("aria-pressed", "false");
    renderNotes();
  });
  filterStarred.addEventListener("click", () => {
    noteFilter = "starred";
    filterAll.setAttribute("aria-pressed", "false");
    filterStarred.setAttribute("aria-pressed", "true");
    renderNotes();
  });
  exportButton.addEventListener("click", exportNotes);
  wxRetry.addEventListener("click", () => {
    say("正在重新看天气");
    loadWeather(true);
  });

  cityButton.addEventListener("click", openCity);
  cityClose.addEventListener("click", () => dialog.close());
  cityX.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  cityInput.addEventListener("input", () => {
    window.clearTimeout(searchTimer);
    const query = cityInput.value.trim();
    cityInputClear.hidden = !cityInput.value;
    if (!query) {
      cityResults.replaceChildren();
      cityMessage.textContent = "";
      return;
    }
    searchTimer = window.setTimeout(() => searchCities(query), 280);
  });
  cityInputClear.addEventListener("click", () => {
    cityInput.value = "";
    cityInputClear.hidden = true;
    cityResults.replaceChildren();
    cityMessage.textContent = "";
    cityInput.focus();
  });
  cityInput.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      const first = cityResults.querySelector("button");
      if (first) first.click();
    } else if (event.key === "ArrowDown") {
      const first = cityResults.querySelector("button");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  cityResults.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const buttons = [...cityResults.querySelectorAll("button")];
    const index = buttons.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "ArrowDown" ? buttons[index + 1] : buttons[index - 1];
    if (next) next.focus();
    else if (event.key === "ArrowUp") cityInput.focus();
  });
  locateButton.addEventListener("click", locate);

  document.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      if (dialog.open) return;
      if (!scenePopover.hidden) {
        setScenePopover(false);
        sceneButton.focus();
        return;
      }
      if (drawer.classList.contains("open")) setDrawer(false);
      else if (document.body.classList.contains("is-focus")) setFocus(false);
      return;
    }
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || dialog.open) return;
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    const key = event.key.toLowerCase();
    if (key === "n") {
      event.preventDefault();
      note.focus();
    } else if (key === "c") {
      event.preventDefault();
      openCity();
    } else if (key === "d") {
      event.preventDefault();
      setDrawer(!drawer.classList.contains("open") || drawerTab !== "notes", "notes");
    } else if (key === "w") {
      event.preventDefault();
      setDrawer(!drawer.classList.contains("open") || drawerTab !== "weather", "weather");
    } else if (key === "s") {
      event.preventDefault();
      toggleSound();
    } else if (key === "f") {
      event.preventDefault();
      setFocus(!document.body.classList.contains("is-focus"));
    } else if (key === "l") {
      event.preventDefault();
      toggleLamp();
    } else if (key === "v") {
      event.preventDefault();
      setScenePopover(scenePopover.hidden);
    }
  });

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked: keep working in memory */
    }
  }

  function say(text, quiet = false) {
    live.textContent = text;
    if (quiet || !text) return;
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);
    toast.textContent = text;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
      toastHideTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, 240);
    }, 2400);
  }

  function setScenePopover(open) {
    scenePopover.hidden = !open;
    sceneButton.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function hasInteractiveOverride() {
    return override.phase !== "auto" || override.code !== "auto";
  }

  function syncSceneControls() {
    phasePicker.querySelectorAll("button[data-phase]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.phase === override.phase ? "true" : "false");
    });
    weatherPicker.querySelectorAll("button[data-code]").forEach((btn) => {
      btn.setAttribute("aria-pressed", btn.dataset.code === override.code ? "true" : "false");
    });
    catToggle.setAttribute("aria-pressed", state.showCat ? "true" : "false");
    catToggle.textContent = state.showCat ? "小猫在热茶上" : "唤来小猫";
    previewFlag.hidden = !(preview.active || hasInteractiveOverride());
  }

  function resetOverrides() {
    override.phase = "auto";
    override.code = "auto";
    if (preview.active) {
      preview.active = false;
      preview.hour = null;
      preview.minute = 0;
      preview.code = null;
      preview.moon = null;
      preview.cat = false;
      try {
        const url = new URL(location.href);
        ["hour", "minute", "code", "moon", "cat"].forEach((k) => url.searchParams.delete(k));
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch {
        /* ignore history errors */
      }
    }
    syncSceneControls();
    renderScene();
    say("已恢复此刻实时窗景");
  }

  function toggleLamp() {
    const isCurrentlyOn = room.dataset.lamp === "on";
    state.lamp = isCurrentlyOn ? "off" : "on";
    save();
    renderScene();
    say(state.lamp === "on" ? "台灯亮起来了" : "台灯关掉了");
  }

  function warmCup() {
    cupWarmUntil = Date.now() + 18000;
    cup.dataset.steam = "on";
    window.clearTimeout(cupTimer);
    cupTimer = window.setTimeout(() => renderScene(), 18200);
    say("捧起热茶，暖一暖手");
  }

  function setText(el, text) {
    if (el.textContent !== text) el.textContent = text;
  }

  function pad(value) {
    return String(value).padStart(2, "0");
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
    if (override.code !== "auto") return Number(override.code);
    if (preview.code !== null && !Number.isNaN(preview.code)) return preview.code;
    return scene.code == null ? 1 : scene.code;
  }

  function cityKey(city) {
    return `${Number(city.latitude).toFixed(2)},${Number(city.longitude).toFixed(2)}`;
  }

  function renderScene() {
    const parts = viewParts();
    const code = effectiveCode();
    const kind = weatherKind(code);
    let phase = parts.previewTime || scene.sunrise == null
      ? phaseFromClock(parts.hour, parts.minute)
      : phaseFromSun(parts.minutes, scene.sunrise, scene.sunset);
    if (override.phase !== "auto") phase = override.phase;
    scene.kind = kind;
    scene.phase = phase;
    if (document.body.dataset.phase !== phase) {
      document.body.dataset.phase = phase;
      if (themeMeta) {
        const themeColors = { dawn: "#faf1ea", day: "#f7f4ec", dusk: "#faf0e1", night: "#edf3fa" };
        themeMeta.content = themeColors[phase] || "#f7f4ec";
      }
    }
    if (pane.dataset.phase !== phase) pane.dataset.phase = phase;
    if (pane.dataset.weather !== kind) pane.dataset.weather = kind;
    showPainting(paintingName(phase, kind));
    const autoLamp = phase === "night" ? "on" : phase === "dusk" ? "dim" : "off";
    room.dataset.lamp = state.lamp === "auto" ? autoLamp : state.lamp;

    const arc = parts.previewTime || scene.sunrise == null
      ? sunArc(parts.minutes, 6 * 60, 18 * 60)
      : sunArc(parts.minutes, scene.sunrise, scene.sunset);
    const hideSun =
      override.phase === "night" ||
      !arc ||
      kind === "rain" ||
      kind === "thunder" ||
      kind === "fog" ||
      kind === "snow" ||
      kind === "overcast";
    sun.hidden = hideSun;
    if (!hideSun) {
      sun.style.left = `${arc.left.toFixed(1)}%`;
      sun.style.top = `${arc.top.toFixed(1)}%`;
      sun.style.setProperty("--sun-alpha", Math.min(1, arc.height * 2.6).toFixed(2));
    }

    const forcedMoon = preview.moon !== null && !Number.isNaN(preview.moon);
    const moonValue = forcedMoon ? preview.moon : moonPhase(new Date());
    const showMoon = forcedMoon || (phase === "night" && (kind === "clear" || kind === "partly") && moonIllumination(moonValue) > 0.04);
    moon.toggleAttribute("hidden", !showMoon);
    if (showMoon) moon.style.setProperty("--moon-x", (MOON.x + moonShadowShift(moonValue, MOON.r)).toFixed(1));

    ensureWeather(kind);
    if (kind !== lastKind) {
      lastKind = kind;
      scheduleFlash(true);
    }
    const isMorning = phase === "dawn" || (phase === "day" && parts.hour < 10);
    cup.dataset.steam = isMorning || Date.now() < cupWarmUntil ? "on" : "off";
    cat.hidden = !(state.showCat || preview.cat);
    setText(notice, `今日留意：${dailyNotice(parts.key)}`);
    renderPlaque(parts, kind);
    renderCityButton();
    renderPlant(realParts().key);
    document.title = `窗台 · ${state.city.name}`;
    syncAmbient(false);
    if (drawer.classList.contains("open") && drawerTab === "weather") renderWeatherPanel();
  }

  function showPainting(name) {
    if (name === shownPainting) return;
    shownPainting = name;
    const token = ++paintingToken;
    const next = views[1 - viewIndex];
    const current = views[viewIndex];
    const src = asset(`./views/${name}.jpg`);
    const swap = () => {
      if (token !== paintingToken) return;
      next.classList.add("is-shown");
      current.classList.remove("is-shown");
      pane.dataset.painting = name;
      viewIndex = 1 - viewIndex;
    };
    const ready = () => {
      if (typeof next.decode === "function") {
        next.decode().then(swap, swap);
      } else {
        swap();
      }
    };
    if (next.getAttribute("src") === src && next.complete && next.naturalWidth > 0) {
      ready();
      return;
    }
    next.onload = () => {
      next.onload = null;
      ready();
    };
    next.onerror = () => {
      next.onerror = null;
    };
    next.src = src;
  }

  function renderPlaque(parts, kind) {
    setText(plaqueTitle, `《${paintingTitle(scene.phase, kind)}》`);
    const temp = scene.temp == null ? "" : ` ${Math.round(scene.temp)}°`;
    const status = scene.failed && scene.temp == null ? " · 天气未更新" : "";
    setText(plaqueMeta, `${pad(parts.hour)}:${pad(parts.minute)} · ${weatherLabel(kind)}${temp}${status}`);
    const bits = [];
    if (scene.apparent != null) bits.push(`体感 ${Math.round(scene.apparent)}°`);
    if (scene.humidity != null) bits.push(`湿度 ${Math.round(scene.humidity)}%`);
    if (scene.wind != null) {
      const dir = windDirection(scene.windDir);
      bits.push(`${dir ? `${dir}风` : "风"} ${windLevel(scene.wind)} 级`);
    }
    setText(plaqueExtra, bits.join(" · "));
  }

  function renderCityButton() {
    const label = cityLabel(state.city);
    cityButton.setAttribute("aria-label", `更换城市，当前${label}`);
    if (scene.temp == null && scene.failed) {
      setText(cityBtnText, `${label} · 未更新`);
      return;
    }
    if (scene.temp == null) {
      setText(cityBtnText, `${label} · 读取中`);
      return;
    }
    setText(cityBtnText, `${label} ${Math.round(scene.temp)}°`);
  }

  function renderPlant(today) {
    const view = plantView(state.plant, today);
    const key = `${view.leaves}|${view.flower}|${view.droop}|${view.wateredToday}|${view.streak}|${today}`;
    if (key === plantKey) return;
    plantKey = key;
    const drooping = Boolean(view.droop && view.leaves);
    const look = drooping ? "droop" : "grown";
    plant.dataset.look = look;
    plant.style.setProperty("--grow", GROW[view.leaves].toFixed(3));
    plant.classList.toggle("flower", view.flower);
    plant.classList.toggle("droop", drooping);
    plantWrap.classList.toggle("watered", view.wateredToday);
    plantWrap.classList.toggle("droop", drooping);
    if (!plantViewImg.getAttribute("src")?.includes(`plant-${look}.png`)) {
      plantViewImg.src = asset(`./views/plant-${look}.png`);
    }
    meterLeaves.forEach((dot, index) => dot.classList.toggle("on", index < view.leaves));
    meterFlower.classList.toggle("on", view.flower);
    waterButton.disabled = view.wateredToday;
    setText(waterLabel, view.wateredToday ? "今日已浇" : "浇水");
    setText(plantStatus, plantCaption(view));
  }

  function plantCaption(view) {
    if (!view.streak && view.gap === null) return "还没浇过水";
    if (view.flower) return "开花了";
    if (view.droop && view.leaves) return "叶子耷下来了，浇点水";
    if (view.gap === 2) return "该浇水了";
    if (view.gap === 1) return "昨天浇过";
    return `连续 ${view.streak} 天 · ${view.leaves} 片叶`;
  }

  function renderNotes() {
    const today = realParts().key;
    const stats = noteStats(state.notes, today);
    const starredCount = state.notes.filter((item) => item.starred).length;
    setText(
      drawerStat,
      state.notes.length
        ? `已写 ${stats.total} 句 · 记录 ${stats.days} 天${stats.streak > 1 ? ` · 连续 ${stats.streak} 天` : ""}`
        : "",
    );
    setText(filterStarred, starredCount ? `收藏 ${starredCount}` : "收藏");
    const query = noteSearch.value.trim().toLowerCase();
    let list = state.notes;
    if (noteFilter === "starred") list = list.filter((item) => item.starred);
    if (query) {
      list = list.filter((item) => `${item.text} ${item.city || ""} ${item.weather || ""} ${item.date || ""}`.toLowerCase().includes(query));
    }
    drawerList.replaceChildren(...list.map((item) => slip(item, today)));
    drawerEmpty.hidden = list.length > 0;
    const emptyMsg = !state.notes.length
      ? "抽屉还是空的。写一句，让它飞出去。"
      : noteFilter === "starred" && !starredCount
        ? "还没有收藏的句子。点一下星标即可收藏。"
        : "没有找到相关的句子。";
    setText(drawerEmpty, emptyMsg);
    setText(drawerButton, state.notes.length ? `抽屉 ${state.notes.length}` : "抽屉");
  }

  function slip(item, today) {
    const li = document.createElement("li");
    if (item.starred) li.classList.add("is-starred");
    const text = document.createElement("p");
    text.className = "slip-text";
    text.textContent = item.text;
    const meta = document.createElement("p");
    meta.className = "slip-meta";
    const temp = item.temp == null || Number.isNaN(Number(item.temp)) ? "" : ` ${Math.round(Number(item.temp))}°`;
    meta.textContent = [formatNoteDate(item.date, today), item.city, item.weather ? `${item.weather}${temp}` : ""].filter(Boolean).join(" · ");

    const actions = document.createElement("div");
    actions.className = "slip-actions";

    const star = document.createElement("button");
    star.type = "button";
    star.className = "slip-btn slip-star";
    star.textContent = item.starred ? "★" : "☆";
    star.setAttribute("aria-pressed", item.starred ? "true" : "false");
    star.setAttribute("aria-label", item.starred ? "取消收藏" : "收藏这一句");
    star.title = item.starred ? "取消收藏" : "收藏";
    star.addEventListener("click", () => {
      item.starred = !item.starred;
      save();
      renderNotes();
      say(item.starred ? "已收藏这句话" : "已取消收藏");
    });

    const copy = document.createElement("button");
    copy.type = "button";
    copy.className = "slip-btn slip-copy";
    copy.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>`;
    copy.setAttribute("aria-label", "复制这一句");
    copy.title = "复制";
    copy.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(item.text);
        say("已复制到剪贴板");
      } catch {
        say("复制失败，请手动选中复制");
      }
    });

    const del = document.createElement("button");
    del.type = "button";
    del.className = "slip-btn slip-del";
    del.textContent = "×";
    del.setAttribute("aria-label", "删除这一句");
    del.title = "删除";
    del.addEventListener("click", () => {
      if (del.dataset.armed === "true") {
        state.notes = state.notes.filter((note) => note.id !== item.id);
        save();
        renderNotes();
        say("删掉了一句");
        return;
      }
      del.dataset.armed = "true";
      del.textContent = "删除？";
      del.setAttribute("aria-label", "再点一次确认删除");
      window.setTimeout(() => {
        if (!del.isConnected) return;
        delete del.dataset.armed;
        del.textContent = "×";
        del.setAttribute("aria-label", "删除这一句");
      }, 2600);
    });

    actions.append(star, copy, del);
    li.append(text, meta, actions);
    return li;
  }

  function exportNotes() {
    if (!state.notes.length) {
      say("抽屉里还没有句子");
      return;
    }
    const today = realParts().key;
    const lines = [...state.notes].reverse().map((item) => {
      const temp = item.temp == null || Number.isNaN(Number(item.temp)) ? "" : ` ${Math.round(Number(item.temp))}°`;
      const star = item.starred ? "★" : "";
      const head = [star, item.date, item.city, item.weather ? `${item.weather}${temp}` : ""].filter(Boolean).join("  ");
      return `${head}\n${item.text}`;
    });
    const blob = new Blob([`窗台 · 飞出去的句子\n\n${lines.join("\n\n")}\n`], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `窗台句子-${today}.txt`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    say("句子已经导出");
  }

  function setCurtain(open, persist = true) {
    if (persist) {
      state.curtain = open ? "open" : "closed";
      save();
    }
    windowEl.classList.toggle("is-open", open);
    const label = open ? "合上窗帘" : "拉开窗帘";
    setText(curtainToggle, label);
    curtainButtons.forEach((button) => button.setAttribute("aria-label", label));
  }

  function setDrawer(open, tab) {
    if (open && tab) setTab(tab, false);
    if (open === drawer.classList.contains("open")) return;
    drawer.classList.toggle("open", open);
    document.body.classList.toggle("drawer-open", open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    drawerButton.setAttribute("aria-expanded", open ? "true" : "false");
    drawer.inert = !open;
    scrim.hidden = !open;
    if (open) {
      lastOpener = document.activeElement;
      drawerTitle.focus();
    } else if (lastOpener && lastOpener.isConnected) {
      lastOpener.focus();
    }
  }

  function setTab(tab, focus = true) {
    drawerTab = tab;
    const notes = tab === "notes";
    tabNotes.setAttribute("aria-selected", notes ? "true" : "false");
    tabWeather.setAttribute("aria-selected", notes ? "false" : "true");
    tabNotes.tabIndex = notes ? 0 : -1;
    tabWeather.tabIndex = notes ? -1 : 0;
    panelNotes.hidden = !notes;
    panelWeather.hidden = notes;
    if (!notes) renderWeatherPanel();
    if (focus) (notes ? tabNotes : tabWeather).focus();
  }

  function updateCount() {
    const len = note.value.length;
    setText(count, `${len}/80`);
    count.classList.toggle("is-near", len >= 65 && len < 80);
    count.classList.toggle("is-full", len >= 80);
  }

  function toggleSound() {
    state.sound = !state.sound;
    save();
    updateSoundButton();
    syncAmbient(true);
    say(state.sound ? "环境声打开了" : "环境声关掉了");
  }

  function updateSoundButton() {
    soundButton.setAttribute("aria-pressed", state.sound ? "true" : "false");
    soundButton.setAttribute("aria-label", state.sound ? "关闭声音" : "打开声音");
  }

  function setFocus(on) {
    document.body.classList.toggle("is-focus", on);
    focusButton.setAttribute("aria-pressed", on ? "true" : "false");
    focusExit.hidden = !on;
    if (on) {
      setScenePopover(false);
      setDrawer(false);
      focusExit.focus();
      say("只看窗外，按 Esc 回到窗台");
    } else {
      focusButton.focus();
    }
  }

  function ensureWeather(kind) {
    if (pane.dataset.bits === kind) return;
    pane.dataset.bits = kind;
    rain.replaceChildren();
    snow.replaceChildren();
    const quiet = reduceMotion();
    if (kind === "rain" || kind === "thunder") fillDrops(rain, quiet ? 18 : 46, "drop", quiet);
    if (kind === "snow") fillDrops(snow, quiet ? 16 : 38, "flake", quiet);
  }

  function fillDrops(container, amount, className, quiet) {
    for (let i = 0; i < amount; i += 1) {
      const drop = document.createElement("i");
      drop.style.left = `${(Math.random() * 104 - 2).toFixed(1)}%`;
      if (className === "drop") {
        drop.style.setProperty("--w", `${(1.6 + Math.random() * 2.2).toFixed(1)}px`);
        drop.style.setProperty("--h", `${Math.round(30 + Math.random() * 44)}px`);
        drop.style.setProperty("--o", (0.4 + Math.random() * 0.45).toFixed(2));
      } else {
        drop.style.setProperty("--s", `${(4 + Math.random() * 6).toFixed(1)}px`);
        drop.style.setProperty("--dx", `${Math.round(Math.random() * 44 - 22)}px`);
        drop.style.setProperty("--o", (0.6 + Math.random() * 0.4).toFixed(2));
      }
      if (quiet) {
        drop.style.top = `${(Math.random() * 100).toFixed(1)}%`;
        drop.style.animation = "none";
        if (className === "drop") drop.style.transform = "rotate(13deg)";
      } else {
        const duration = className === "flake" ? 7 + Math.random() * 7 : 0.8 + Math.random() * 0.9;
        drop.style.setProperty("--d", `${duration.toFixed(2)}s`);
        drop.style.setProperty("--delay", `${(-Math.random() * 9).toFixed(2)}s`);
      }
      container.appendChild(drop);
    }
  }

  function makeStars() {
    for (let i = 0; i < 16; i += 1) {
      const star = document.createElement("i");
      let left = 4 + Math.random() * 92;
      let top = 3 + Math.random() * 30;
      if (left > 58 && left < 76 && top < 22) top += 20;
      star.style.left = `${left.toFixed(1)}%`;
      star.style.top = `${top.toFixed(1)}%`;
      star.style.setProperty("--s", `${(2.2 + Math.random() * 2).toFixed(1)}px`);
      star.style.setProperty("--o", (0.45 + Math.random() * 0.5).toFixed(2));
      star.style.setProperty("--d", `${(3 + Math.random() * 4).toFixed(1)}s`);
      star.style.setProperty("--delay", `${(-Math.random() * 6).toFixed(1)}s`);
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

  function drip() {
    if (reduceMotion()) return;
    for (let i = 0; i < 7; i += 1) {
      const drop = document.createElement("i");
      drop.className = "drip";
      drop.style.left = `${(22 + Math.random() * 38).toFixed(1)}%`;
      drop.style.animationDelay = `${(i * 0.09 + Math.random() * 0.08).toFixed(2)}s`;
      plantWrap.append(drop);
      window.setTimeout(() => drop.remove(), 1600);
    }
  }

  /* Weather */
  function applyWeather(data, key) {
    const current = data.current || {};
    const daily = data.daily || {};
    scene.key = key;
    scene.currentTime = current.time || null;
    scene.temp = num(current.temperature_2m);
    scene.code = num(current.weather_code) ?? 0;
    scene.apparent = num(current.apparent_temperature);
    scene.humidity = num(current.relative_humidity_2m);
    scene.wind = num(current.wind_speed_10m);
    scene.windDir = num(current.wind_direction_10m);
    scene.pressure = num(current.surface_pressure);
    scene.precip = num(current.precipitation);
    scene.sunriseIso = daily.sunrise?.[0] || null;
    scene.sunsetIso = daily.sunset?.[0] || null;
    scene.sunrise = clockMinutes(scene.sunriseIso);
    scene.sunset = clockMinutes(scene.sunsetIso);
    scene.hourly = sliceHours(data.hourly, current.time);
    scene.daily = (daily.time || []).slice(0, DAYS_AHEAD).map((date, index) => ({
      date,
      code: num(daily.weather_code?.[index]) ?? 0,
      max: num(daily.temperature_2m_max?.[index]),
      min: num(daily.temperature_2m_min?.[index]),
      pop: num(daily.precipitation_probability_max?.[index]),
    }));
  }

  function readWeatherCache(key) {
    try {
      const cached = JSON.parse(localStorage.getItem(WEATHER_KEY) || "null");
      return cached && cached.key === key && cached.data ? cached : null;
    } catch {
      return null;
    }
  }

  function writeWeatherCache() {
    try {
      const data = {
        current: {
          time: scene.currentTime,
          temperature_2m: scene.temp,
          weather_code: scene.code,
          apparent_temperature: scene.apparent,
          relative_humidity_2m: scene.humidity,
          wind_speed_10m: scene.wind,
          wind_direction_10m: scene.windDir,
          surface_pressure: scene.pressure,
          precipitation: scene.precip,
        },
        hourly: {
          time: scene.hourly.map((hour) => hour.time),
          temperature_2m: scene.hourly.map((hour) => hour.temp),
          weather_code: scene.hourly.map((hour) => hour.code),
          precipitation_probability: scene.hourly.map((hour) => hour.pop),
        },
        daily: {
          time: scene.daily.map((day) => day.date),
          sunrise: scene.daily.map((_, i) => (i === 0 ? scene.sunriseIso : null)),
          sunset: scene.daily.map((_, i) => (i === 0 ? scene.sunsetIso : null)),
          weather_code: scene.daily.map((day) => day.code),
          temperature_2m_max: scene.daily.map((day) => day.max),
          temperature_2m_min: scene.daily.map((day) => day.min),
          precipitation_probability_max: scene.daily.map((day) => day.pop),
        },
      };
      localStorage.setItem(WEATHER_KEY, JSON.stringify({ key: scene.key, savedAt: scene.updated, data }));
    } catch {
      /* ignore storage errors */
    }
  }

  function applyCache() {
    const cached = readWeatherCache(cityKey(state.city));
    if (!cached) return;
    applyWeather(cached.data, cached.key);
    scene.updated = cached.savedAt || 0;
    scene.stale = true;
  }

  async function fetchJson(url, controller, timeoutMs = 10000) {
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) throw new Error(String(response.status));
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  }

  async function loadWeather(force = false) {
    const city = state.city;
    const key = cityKey(city);
    if (!force && scene.key === key && scene.updated && Date.now() - scene.updated < 9 * 60 * 1000) return;
    if (weatherAbort) weatherAbort.abort();
    const controller = new AbortController();
    weatherAbort = controller;
    const token = ++weatherToken;
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(city.latitude));
    url.searchParams.set("longitude", String(city.longitude));
    url.searchParams.set("current", "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m");
    url.searchParams.set("hourly", "temperature_2m,weather_code,precipitation_probability");
    url.searchParams.set("daily", "sunrise,sunset,weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max");
    url.searchParams.set("forecast_days", String(DAYS_AHEAD));
    url.searchParams.set("timezone", "auto");
    wxRetry.disabled = true;
    try {
      const data = await fetchJson(url, controller);
      if (token !== weatherToken) return;
      if (data.timezone && data.timezone !== state.city.timezone) {
        state.city = { ...state.city, timezone: data.timezone };
        save();
      }
      applyWeather(data, key);
      scene.failed = false;
      scene.stale = false;
      scene.updated = Date.now();
      writeWeatherCache();
    } catch {
      if (token !== weatherToken) return;
      const cached = readWeatherCache(key);
      if (cached && (scene.key !== key || scene.temp == null)) {
        applyWeather(cached.data, cached.key);
        scene.updated = cached.savedAt || 0;
        scene.stale = true;
      }
      if (scene.code == null) scene.code = 1;
      scene.failed = true;
    } finally {
      if (token === weatherToken) wxRetry.disabled = false;
    }
    renderScene();
    renderWeatherPanel();
  }

  function weatherIcon(kind) {
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(SVG_NS, "use");
    use.setAttribute("href", `#wx-${kind}`);
    svg.append(use);
    return svg;
  }

  function span(className, text) {
    const el = document.createElement("span");
    el.className = className;
    el.textContent = text;
    return el;
  }

  function clockText(minutes) {
    if (minutes == null) return "—";
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  }

  function renderWeatherPanel() {
    const parts = realParts();
    const kind = scene.kind;
    const temp = scene.temp == null ? "" : ` ${Math.round(scene.temp)}°`;
    let head = `${state.city.name} · ${weatherLabel(kind)}${temp} · ${pad(parts.hour)}:${pad(parts.minute)}`;
    if (scene.failed) head = scene.temp == null ? `${state.city.name} · 天气暂时没更新` : `${state.city.name} · 下面还是上次看到的天气`;
    setText(wxHead, head);

    const dir = windDirection(scene.windDir);
    const tiles = [
      ["体感", scene.apparent == null ? "—" : `${Math.round(scene.apparent)}°`],
      ["湿度", scene.humidity == null ? "—" : `${Math.round(scene.humidity)}%`],
      ["风", scene.wind == null ? "—" : `${dir ? `${dir}风` : "风"} ${windLevel(scene.wind)} 级`],
      ["气压", scene.pressure == null ? "—" : `${Math.round(scene.pressure)} hPa`],
      ["降水", scene.precip == null ? "—" : `${scene.precip.toFixed(1)} mm`],
      ["日出日落", scene.sunrise == null ? "—" : `${clockText(scene.sunrise)} / ${clockText(scene.sunset)}`],
    ];
    wxNow.replaceChildren(
      ...tiles.map(([label, value]) => {
        const cell = document.createElement("div");
        const dt = document.createElement("dt");
        dt.textContent = label;
        const dd = document.createElement("dd");
        dd.textContent = value;
        cell.append(dt, dd);
        return cell;
      }),
    );
    renderHourly();
    renderDaily();
    setText(wxNote, scene.failed ? "网络没连上，窗外先按上次看到的样子画着。" : "逐时和逐日预报同样来自 Open-Meteo。");
    wxRetry.hidden = !scene.failed;
  }

  function renderHourly() {
    const hours = scene.hourly;
    if (!hours.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "还没有逐时预报。";
      wxHourly.replaceChildren(empty);
      return;
    }
    const width = 660;
    const height = 178;
    const left = 30;
    const right = 30;
    const top = 72;
    const bottom = 134;
    const validTemps = hours.map((hour) => hour.temp).filter((t) => t != null);
    const fallbackTemp = validTemps.length ? validTemps.reduce((a, b) => a + b, 0) / validTemps.length : 0;
    const temps = hours.map((hour) => hour.temp ?? fallbackTemp);
    const min = Math.min(...temps);
    const max = Math.max(...temps);
    const span = Math.max(2, max - min);
    const step = (width - left - right) / Math.max(1, hours.length - 1);
    const f = (value) => value.toFixed(1);
    const points = temps.map((temp, index) => [left + index * step, bottom - ((temp - min) / span) * (bottom - top)]);
    let line = `M${f(points[0][0])} ${f(points[0][1])}`;
    for (let i = 1; i < points.length; i += 1) {
      const [x0, y0] = points[i - 1];
      const [x1, y1] = points[i];
      const cx = f((x0 + x1) / 2);
      line += ` C${cx} ${f(y0)}, ${cx} ${f(y1)}, ${f(x1)} ${f(y1)}`;
    }
    const first = points[0];
    const last = points[points.length - 1];
    const area = `${line} L${f(last[0])} ${bottom + 24} L${f(first[0])} ${bottom + 24} Z`;
    let marks = "";
    hours.forEach((hour, index) => {
      const [x, y] = points[index];
      const label = hour.temp == null ? "" : `${Math.round(hour.temp)}°`;
      marks += `<use href="#wx-${weatherKind(hour.code)}" x="${f(x - 11)}" y="8" width="22" height="22"/>`;
      if (hour.pop != null && hour.pop >= 20) {
        marks += `<text x="${f(x)}" y="44" text-anchor="middle" font-size="10" fill="#3d6ea6">${Math.round(hour.pop)}%</text>`;
      }
      marks += `<circle cx="${f(x)}" cy="${f(y)}" r="4.2" fill="#fffaf0" stroke="#b8573f" stroke-width="2"/>`;
      marks += `<text x="${f(x)}" y="${f(y - 11)}" text-anchor="middle" font-size="12" fill="#5c3d24">${label}</text>`;
      marks += `<text x="${f(x)}" y="${bottom + 38}" text-anchor="middle" font-size="11" fill="#7a8171">${hourLabel(hour.time, index)}</text>`;
    });
    wxHourly.innerHTML =
      `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="接下来 ${hours.length} 小时的温度与天气">` +
      `<path d="${area}" fill="url(#temp-fill)"/>` +
      `<path d="${line}" fill="none" stroke="#b8573f" stroke-width="3" stroke-linecap="round" filter="url(#rough-fine)"/>` +
      marks +
      "</svg>";
  }

  function renderDaily() {
    const days = scene.daily;
    const today = realParts().key;
    if (!days.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "还没有逐日预报。";
      wxDaily.replaceChildren(empty);
      return;
    }
    const mins = days.map((day) => day.min).filter((v) => v != null);
    const maxs = days.map((day) => day.max).filter((v) => v != null);
    const low = mins.length ? Math.min(...mins) : 0;
    const high = maxs.length ? Math.max(...maxs) : low + 1;
    const range = Math.max(1, high - low);
    wxDaily.replaceChildren(
      ...days.map((day) => {
        const li = document.createElement("li");
        const bar = document.createElement("span");
        bar.className = "d-bar";
        const fill = document.createElement("i");
        fill.style.setProperty("--a", (((day.min ?? low) - low) / range).toFixed(3));
        fill.style.setProperty("--b", (((day.max ?? high) - low) / range).toFixed(3));
        bar.append(fill);
        li.append(
          span("d-day", weekdayLabel(day.date, today)),
          weatherIcon(weatherKind(day.code)),
          span("d-pop", day.pop != null && day.pop >= 20 ? `${Math.round(day.pop)}%` : ""),
          span("d-min", day.min == null ? "—" : `${Math.round(day.min)}°`),
          bar,
          span("d-max", day.max == null ? "—" : `${Math.round(day.max)}°`),
        );
        return li;
      }),
    );
  }

  /* Cities */
  function renderCityLists() {
    const current = cityKey(state.city);
    const chip = (city) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = city.name;
      if (cityKey(city) === current) button.setAttribute("aria-current", "true");
      button.addEventListener("click", () => chooseCity(city));
      return button;
    };
    cityQuick.replaceChildren(...QUICK_CITIES.map(chip));
    const recent = state.recent.filter((city) => cityKey(city) !== current).slice(0, 5);
    cityRecent.replaceChildren(...recent.map(chip));
    cityRecentBlock.hidden = recent.length === 0;
  }

  function openCity() {
    cityInput.value = "";
    cityInputClear.hidden = true;
    cityResults.replaceChildren();
    cityMessage.textContent = "";
    renderCityLists();
    dialog.showModal();
    cityInput.focus();
  }

  async function searchCities(query) {
    if (searchAbort) searchAbort.abort();
    const controller = new AbortController();
    searchAbort = controller;
    const token = ++searchToken;
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("name", query);
    url.searchParams.set("count", "6");
    url.searchParams.set("language", "zh");
    try {
      const data = await fetchJson(url, controller, 8000);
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
    const next = {
      name: city.name,
      admin1: city.admin1 || "",
      country: city.country || "",
      latitude: city.latitude,
      longitude: city.longitude,
      timezone: city.timezone && city.timezone !== "auto" ? city.timezone : "Asia/Shanghai",
    };
    if (cityKey(next) !== cityKey(state.city)) {
      state.recent = [state.city, ...state.recent.filter((item) => cityKey(item) !== cityKey(next))].slice(0, 6);
    }
    state.city = next;
    save();
    if (dialog.open) dialog.close();
    scene.key = "";
    scene.temp = null;
    scene.code = null;
    scene.apparent = null;
    scene.humidity = null;
    scene.wind = null;
    scene.windDir = null;
    scene.pressure = null;
    scene.precip = null;
    scene.sunrise = null;
    scene.sunset = null;
    scene.hourly = [];
    scene.daily = [];
    scene.failed = false;
    scene.stale = false;
    scene.updated = 0;
    pane.dataset.bits = "";
    applyCache();
    renderCityButton();
    say(`现在看着${next.name}的窗外`);
    loadWeather(true);
  }

  function locate() {
    if (!navigator.geolocation) {
      cityMessage.textContent = "这台浏览器不能定位";
      return;
    }
    cityMessage.textContent = "正在看你在哪里…";
    locateButton.disabled = true;
    const done = () => {
      locateButton.disabled = false;
    };
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const url = new URL("https://api.bigdatacloud.net/data/reverse-geocode-client");
          url.searchParams.set("latitude", String(latitude));
          url.searchParams.set("longitude", String(longitude));
          url.searchParams.set("localityLanguage", "zh");
          const data = await fetchJson(url, new AbortController(), 6000);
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
          chooseCity({ name: "我的位置", admin1: "", country: "", latitude, longitude, timezone: "auto" });
        }
        done();
      },
      () => {
        cityMessage.textContent = "没有得到位置许可";
        done();
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  }

  /* Ambient sound */
  function ensureAudio() {
    if (!audio.ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0;
      audio.master.connect(audio.ctx.destination);
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume();
    return audio.ctx;
  }

  function noiseBuffer(brown) {
    const key = brown ? "brown" : "white";
    if (noise[key]) return noise[key];
    const ctx = audio.ctx;
    const length = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = brown ? last * 3.2 : white * 0.6;
    }
    noise[key] = buffer;
    return buffer;
  }

  const BEDS = {
    rain: { brown: false, type: "bandpass", frequency: 1500, q: 0.5 },
    wind: { brown: true, type: "bandpass", frequency: 420, q: 0.9, lfo: 0.07, depth: 180 },
    room: { brown: true, type: "lowpass", frequency: 260, q: 0.3 },
  };

  function makeBed(name) {
    const ctx = audio.ctx;
    const spec = BEDS[name];
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(spec.brown);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = spec.type;
    filter.frequency.value = spec.frequency;
    filter.Q.value = spec.q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start();
    if (spec.lfo) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = spec.lfo;
      const depth = ctx.createGain();
      depth.gain.value = spec.depth;
      lfo.connect(depth);
      depth.connect(filter.frequency);
      lfo.start();
    }
    return { src, gain };
  }

  function bedLevel(name) {
    const { kind, phase } = scene;
    if (name === "rain") {
      if (kind === "rain") return 0.06;
      if (kind === "thunder") return 0.08;
      if (kind === "snow") return 0.01;
      return 0;
    }
    if (name === "wind") {
      if (kind === "rain" || kind === "thunder") return 0.03;
      if (kind === "snow") return 0.05;
      if (kind === "fog") return 0.025;
      return phase === "night" ? 0.02 : 0.035;
    }
    return phase === "night" || phase === "dusk" ? 0.035 : 0.01;
  }

  function syncAmbient(fromGesture) {
    window.clearTimeout(audio.birdTimer);
    window.clearTimeout(audio.suspendTimer);
    if (!state.sound) {
      if (audio.ctx) {
        audio.master.gain.setTargetAtTime(0, audio.ctx.currentTime, 0.35);
        audio.suspendTimer = window.setTimeout(() => {
          if (!state.sound && audio.ctx && audio.ctx.state === "running") audio.ctx.suspend();
        }, 1400);
      }
      return;
    }
    if (!audio.ctx && !fromGesture) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const masterGain = Math.max(0, Math.min(1, state.volume / 100)) * 1.4;
    audio.master.gain.setTargetAtTime(masterGain, now, 0.4);
    for (const name of Object.keys(BEDS)) {
      const level = bedLevel(name);
      let bed = audio.beds[name];
      if (!bed && level > 0) bed = audio.beds[name] = makeBed(name);
      if (bed) bed.gain.gain.setTargetAtTime(level, now, 0.8);
    }
    scheduleBirds();
  }

  function scheduleBirds() {
    if (!state.sound || !audio.ctx) return;
    const { kind, phase } = scene;
    const active = (phase === "dawn" || phase === "day") && (kind === "clear" || kind === "partly");
    if (!active) return;
    audio.birdTimer = window.setTimeout(() => {
      if (document.visibilityState === "visible") chirp();
      scheduleBirds();
    }, 2600 + Math.random() * 6500);
  }

  function chirp() {
    const ctx = audio.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = 2 + Math.floor(Math.random() * 3);
    const base = 2300 + Math.random() * 1300;
    const out = ctx.createGain();
    out.gain.value = 0.02;
    if (ctx.createStereoPanner) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = Math.random() * 1.4 - 0.7;
      out.connect(pan);
      pan.connect(audio.master);
    } else {
      out.connect(audio.master);
    }
    for (let i = 0; i < notes; i += 1) {
      const start = now + i * (0.11 + Math.random() * 0.05);
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * (1 + i * 0.04), start);
      osc.frequency.exponentialRampToValueAtTime(base * 1.32, start + 0.06);
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(1, start + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.09);
      osc.connect(env);
      env.connect(out);
      osc.start(start);
      osc.stop(start + 0.1);
    }
  }

  function rumble() {
    const ctx = audio.ctx;
    if (!ctx || !state.sound) return;
    const start = ctx.currentTime + 0.3;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(true);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 150;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.28, start + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 3.6);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(start, Math.random() * 2);
    src.stop(start + 3.8);
  }

  function purr() {
    const context = ensureAudio();
    if (!context) return;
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
    amp.connect(audio.master || context.destination);
    low.start();
    mid.start();
    low.stop(context.currentTime + 0.45);
    mid.stop(context.currentTime + 0.45);
  }

  /* Lightning */
  function scheduleFlash(first) {
    window.clearTimeout(flashTimer);
    if (scene.kind !== "thunder" || reduceMotion() || document.visibilityState !== "visible") return;
    const wait = first ? 1200 + Math.random() * 2400 : 4500 + Math.random() * 9000;
    flashTimer = window.setTimeout(() => {
      strike();
      scheduleFlash(false);
    }, wait);
  }

  function strike() {
    const x = 16 + Math.random() * 68;
    pane.style.setProperty("--bolt-x", `${x.toFixed(1)}%`);
    flash.classList.remove("on");
    bolt.classList.remove("on");
    void flash.getBoundingClientRect();
    flash.classList.add("on");
    bolt.classList.add("on");
    if (state.sound) rumble();
  }
}
