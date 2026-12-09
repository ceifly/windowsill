import { HOURS_AHEAD, NOTICES, PAINTINGS, SKY, WEEKDAYS, WIND_DIRS } from "./constants.js";

const dateFormatterCache = new Map();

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

export function paintingName(phase, kind) {
  if (kind === "rain" || kind === "thunder") return "rain";
  if (kind === "snow") return "snow";
  if (kind === "fog") return "fog";
  if (phase === "night") return "night";
  if (phase === "dusk" || phase === "dawn") return "dusk";
  return "day";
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

export function daylightProgress(now, rise, set) {
  if (rise == null || set == null || set <= rise) return null;
  const duration = set - rise;
  const clamped = Math.min(1, Math.max(0, (now - rise) / duration));
  const state = now < rise ? "before" : now > set ? "after" : "during";
  return { ratio: clamped, state, hours: Math.floor(duration / 60), minutes: duration % 60 };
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

export function moonPhaseName(phase) {
  const p = ((phase % 1) + 1) % 1;
  if (p < 0.03 || p >= 0.97) return "新月";
  if (p < 0.22) return "娥眉月";
  if (p < 0.28) return "上弦月";
  if (p < 0.47) return "盈凸月";
  if (p < 0.53) return "满月";
  if (p < 0.72) return "亏凸月";
  if (p < 0.78) return "下弦月";
  return "残月";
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
    if (gap === 0 || gap < 0) return { lastWatered: last, streak, changed: false };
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

export function num(value) {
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
