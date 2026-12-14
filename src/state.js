import { NOTE_LIMIT, SHANGHAI, STORAGE_KEY } from "./constants.js";

export function cityKey(city) {
  return `${Number(city.latitude).toFixed(2)},${Number(city.longitude).toFixed(2)}`;
}

export function defaultState() {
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

export function normalizeState(parsed) {
  const base = defaultState();
  if (!parsed || typeof parsed !== "object") return base;
  const notes = Array.isArray(parsed.notes)
    ? parsed.notes.filter((note) => note && typeof note.text === "string").slice(0, NOTE_LIMIT)
    : [];
  const recent = Array.isArray(parsed.recent)
    ? parsed.recent
        .filter((city) => city && typeof city.name === "string" && Number.isFinite(Number(city.latitude)))
        .slice(0, 6)
    : [];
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
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalizeState(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
}

export function subscribeStateSync(onSync) {
  const handler = (event) => {
    if (event.key !== STORAGE_KEY || !event.newValue) return;
    try {
      onSync(normalizeState(JSON.parse(event.newValue)));
    } catch {
      /* ignore malformed cross-tab data */
    }
  };
  window.addEventListener("storage", handler);
  return () => window.removeEventListener("storage", handler);
}

export function readPreview() {
  const params = new URLSearchParams(location.search);
  const hour = params.has("hour") ? Number(params.get("hour")) : null;
  const minute = params.has("minute") ? Number(params.get("minute")) : 0;
  const code = params.has("code") ? Number(params.get("code")) : null;
  const moon = params.has("moon") ? Number(params.get("moon")) : null;
  const cat = params.get("cat") === "1";
  const active =
    (hour !== null && !Number.isNaN(hour)) ||
    (code !== null && !Number.isNaN(code)) ||
    (moon !== null && !Number.isNaN(moon)) ||
    cat;
  return { active, hour, minute, code, moon, cat };
}
