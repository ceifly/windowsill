import {
  DAYS_AHEAD,
  GROW,
  MOON,
  NOTE_LIMIT,
  PLANE_SVG,
  QUICK_CITIES,
  SHANGHAI,
  STORAGE_KEY,
  SVG_NS,
} from "./src/constants.js";
import {
  cityDateParts,
  cityLabel,
  clockMinutes,
  dailyNotice,
  daylightProgress,
  formatNoteDate,
  hourLabel,
  moonIllumination,
  moonPhase,
  moonPhaseName,
  moonShadowShift,
  noteStats,
  num,
  paintingName,
  paintingTitle,
  phaseFromClock,
  phaseFromSun,
  plantView,
  sliceHours,
  sunArc,
  waterPlant,
  weatherKind,
  weatherLabel,
  weekdayLabel,
  windDirection,
  windLevel,
} from "./src/utils.js";
import { createAmbientAudio } from "./src/audio.js";
import {
  fetchForecast,
  readWeatherCache,
  reverseGeocode,
  searchCitiesApi,
  writeWeatherCache,
} from "./src/weather.js";

export * from "./src/utils.js";

function asset(path) {
  const build = document.querySelector('meta[name="build"]')?.content || "";
  const clean = path.replace(/^\.\//, "").split("?")[0];
  if (!build || build.startsWith("__BUILD")) return `./${clean}`;
  if (location.hostname.indexOf("jsdelivr.net") !== -1) return `./${clean}`;
  return `https://cdn.jsdelivr.net/gh/ceifly/windowsill@${build}/${clean}`;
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

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol !== "https:" && location.protocol !== "http:") return;
  if (location.hostname.indexOf("jsdelivr.net") !== -1) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

if (typeof document !== "undefined") {
  init();
  registerServiceWorker();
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
  const audio = createAmbientAudio({
    getState: () => state,
    getScene: () => scene,
  });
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
  const backupExportButton = $("#backup-export");
  const backupImportButton = $("#backup-import");
  const backupFileInput = $("#backup-file");
  const drawerStat = $("#drawer-stat");
  const drawerList = $("#drawer-list");
  const drawerEmpty = $("#drawer-empty");
  const wxHead = $("#wx-head");
  const wxNow = $("#wx-now");
  const wxSunbar = $("#wx-sunbar");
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
      if (state.sound && !audio.hasContext()) audio.sync(true);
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
      audio.pauseBackground();
      return;
    }
    renderScene();
    scheduleFlash(true);
    audio.scheduleBirds();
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
    audio.sync(true);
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
    audio.playPaperWhoosh();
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
    audio.playWaterDrop();
    plantWrap.classList.add("just-watered");
    window.setTimeout(() => plantWrap.classList.remove("just-watered"), 1300);
    say("浇过水了");
  });

  cat.addEventListener("click", () => {
    cat.classList.remove("purr");
    void cat.offsetWidth;
    cat.classList.add("purr");
    window.setTimeout(() => cat.classList.remove("purr"), 500);
    audio.purr();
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
  backupExportButton?.addEventListener("click", exportBackup);
  backupImportButton?.addEventListener("click", () => backupFileInput?.click());
  backupFileInput?.addEventListener("change", importBackup);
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

  function say(text, options = {}) {
    const opts = typeof options === "boolean" ? { quiet: options } : options;
    live.textContent = text;
    if (opts.quiet || !text) return;
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);
    toast.replaceChildren();
    const label = document.createElement("span");
    label.textContent = text;
    toast.append(label);
    const hasAction = Boolean(opts.actionLabel && typeof opts.onAction === "function");
    toast.classList.toggle("has-action", hasAction);
    if (hasAction) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "toast-action";
      btn.textContent = opts.actionLabel;
      btn.addEventListener("click", () => {
        window.clearTimeout(toastTimer);
        window.clearTimeout(toastHideTimer);
        toast.classList.remove("is-visible");
        toast.hidden = true;
        opts.onAction();
      });
      toast.append(btn);
    }
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add("is-visible"));
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
      toastHideTimer = window.setTimeout(() => {
        toast.hidden = true;
      }, 240);
    }, opts.duration || (hasAction ? 5000 : 2400));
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
    renderPlaque(parts, kind, showMoon ? moonPhaseName(moonValue) : "");
    renderCityButton();
    renderPlant(realParts().key);
    document.title = `窗台 · ${state.city.name}`;
    audio.sync(false);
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

  function renderPlaque(parts, kind, moonLabel) {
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
    if (moonLabel) bits.push(moonLabel);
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
        const idx = state.notes.findIndex((n) => n.id === item.id);
        const removed = idx >= 0 ? state.notes[idx] : item;
        state.notes = state.notes.filter((n) => n.id !== item.id);
        save();
        renderNotes();
        say("删掉了一句", {
          actionLabel: "撤销",
          onAction: () => {
            if (state.notes.some((n) => n.id === removed.id)) return;
            const next = [...state.notes];
            next.splice(Math.min(Math.max(0, idx), next.length), 0, removed);
            state.notes = next.slice(0, NOTE_LIMIT);
            save();
            renderNotes();
            say("已放回抽屉");
          },
        });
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

  function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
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
    downloadFile(`窗台 · 飞出去的句子\n\n${lines.join("\n\n")}\n`, `窗台句子-${today}.txt`, "text/plain;charset=utf-8");
    say("句子已经导出");
  }

  function exportBackup() {
    const today = realParts().key;
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      city: state.city,
      plant: state.plant,
      notes: state.notes,
    };
    downloadFile(JSON.stringify(payload, null, 2) + "\n", `窗台备份-${today}.json`, "application/json;charset=utf-8");
    say("已导出 JSON 备份");
  }

  async function importBackup() {
    const file = backupFileInput?.files?.[0];
    if (!file) return;
    backupFileInput.value = "";
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || (!Array.isArray(parsed.notes) && !parsed.plant)) {
        throw new Error("invalid");
      }
      let added = 0;
      if (Array.isArray(parsed.notes)) {
        const seenIds = new Set(state.notes.map((n) => n.id));
        const seenKeys = new Set(state.notes.map((n) => `${n.date || ""}|${n.text}`));
        const incoming = parsed.notes.filter((n) => n && typeof n.text === "string" && n.text.trim());
        const merged = [...state.notes];
        for (const item of incoming) {
          const cleanText = item.text.trim().slice(0, 80);
          const dedupeKey = `${item.date || ""}|${cleanText}`;
          if ((item.id && seenIds.has(item.id)) || seenKeys.has(dedupeKey)) continue;
          merged.push({
            id: typeof item.id === "string" && item.id ? item.id : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            text: cleanText,
            date: typeof item.date === "string" ? item.date : "",
            weather: typeof item.weather === "string" ? item.weather : "",
            temp: num(item.temp),
            city: typeof item.city === "string" ? item.city : "",
            starred: Boolean(item.starred),
          });
          seenKeys.add(dedupeKey);
          added += 1;
        }
        merged.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
        state.notes = merged.slice(0, NOTE_LIMIT);
      }
      if (parsed.plant && typeof parsed.plant === "object") {
        const inDate = typeof parsed.plant.lastWatered === "string" ? parsed.plant.lastWatered : null;
        const inStreak = Number.isFinite(Number(parsed.plant.streak)) ? Math.max(0, Number(parsed.plant.streak)) : 0;
        const curDate = state.plant.lastWatered || "";
        if (inDate && (!curDate || inDate > curDate || (inDate === curDate && inStreak > (state.plant.streak || 0)))) {
          state.plant = { lastWatered: inDate, streak: inStreak };
        }
      }
      save();
      plantKey = "";
      renderPlant(realParts().key);
      renderNotes();
      say(added ? `已恢复备份，合并了 ${added} 条句子` : "备份已核对，没有新增句子");
    } catch {
      say("备份文件格式不对，无法读取");
    }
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
    audio.sync(true);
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

  function applyCache() {
    const cached = readWeatherCache(cityKey(state.city));
    if (!cached) return;
    applyWeather(cached.data, cached.key);
    scene.updated = cached.savedAt || 0;
    scene.stale = true;
  }

  async function loadWeather(force = false) {
    const city = state.city;
    const key = cityKey(city);
    if (!force && scene.key === key && scene.updated && Date.now() - scene.updated < 9 * 60 * 1000) return;
    if (weatherAbort) weatherAbort.abort();
    const controller = new AbortController();
    weatherAbort = controller;
    const token = ++weatherToken;
    wxRetry.disabled = true;
    try {
      const data = await fetchForecast(city, controller);
      if (token !== weatherToken) return;
      if (data.timezone && data.timezone !== state.city.timezone) {
        state.city = { ...state.city, timezone: data.timezone };
        save();
      }
      applyWeather(data, key);
      scene.failed = false;
      scene.stale = false;
      scene.updated = Date.now();
      writeWeatherCache(scene);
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

  function renderSunbar(parts) {
    if (!wxSunbar) return;
    const prog = daylightProgress(parts.minutes, scene.sunrise, scene.sunset);
    if (!prog) {
      wxSunbar.hidden = true;
      return;
    }
    wxSunbar.hidden = false;
    const pct = (prog.ratio * 100).toFixed(1);
    const statusText =
      prog.state === "before"
        ? "天还没亮"
        : prog.state === "after"
          ? "已经日落"
          : `白昼 ${prog.hours} 小时 ${prog.minutes} 分`;
    wxSunbar.innerHTML =
      `<div class="sunbar-meta"><span>日出 ${clockText(scene.sunrise)}</span><span>${statusText}</span><span>日落 ${clockText(scene.sunset)}</span></div>` +
      `<div class="sunbar-track"><i class="sunbar-fill" style="width:${pct}%"></i><b class="sunbar-dot" data-state="${prog.state}" style="left:${pct}%"></b></div>`;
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
      ["月相", moonPhaseName(moonPhase(new Date()))],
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
    renderSunbar(parts);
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
    try {
      const data = await searchCitiesApi(query, controller);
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
          const data = await reverseGeocode(latitude, longitude);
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
    audio.rumble();
  }
}
