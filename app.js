import {
  DAYS_AHEAD,
  GROW,
  MOON,
  NOTE_LIMIT,
  PLANE_SVG,
  QUICK_CITIES,
  SHANGHAI,
  STORAGE_KEY,
} from "./src/constants.js";
import {
  cityDateParts,
  cityLabel,
  clockMinutes,
  dailyNotice,
  moonIllumination,
  moonPhase,
  moonPhaseName,
  moonShadowShift,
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
import { createWeatherPanel } from "./src/weather-panel.js";
import { createNotesController } from "./src/notes.js";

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
  const wxHourlyDetail = $("#wx-hourly-detail");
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
  const shortcutsTrigger = $("#shortcuts-trigger");
  const shortcutsDialog = $("#shortcuts-dialog");
  const shortcutsClose = $("#shortcuts-close");
  const shortcutsX = $("#shortcuts-x");
  const live = $("#live");
  const toast = $("#toast");
  const previewFlag = $("#preview-flag");

  const notesCtrl = createNotesController({
    els: { drawerStat, filterStarred, noteSearch, drawerList, drawerEmpty, drawerButton, backupFileInput },
    getState: () => state,
    getFilter: () => noteFilter,
    realParts,
    save,
    say,
    setText,
    onPlantRestored: () => {
      plantKey = "";
      renderPlant(realParts().key);
    },
  });
  const renderNotes = () => notesCtrl.render();

  const weatherPanel = createWeatherPanel({
    els: { wxHead, wxNow, wxSunbar, wxHourly, wxHourlyDetail, wxDaily, wxNote, wxRetry },
    getState: () => state,
    getScene: () => scene,
    realParts,
    setText,
    pad,
  });
  const renderWeatherPanel = () => weatherPanel.render();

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
    say(next.streak === 8 ? "连续 8 天，绿萝开出了一朵小花" : "浇过水了");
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
  exportButton.addEventListener("click", notesCtrl.exportNotes);
  backupExportButton?.addEventListener("click", notesCtrl.exportBackup);
  backupImportButton?.addEventListener("click", () => backupFileInput?.click());
  backupFileInput?.addEventListener("change", notesCtrl.importBackup);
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

  shortcutsTrigger?.addEventListener("click", () => shortcutsDialog?.showModal());
  shortcutsClose?.addEventListener("click", () => shortcutsDialog?.close());
  shortcutsX?.addEventListener("click", () => shortcutsDialog?.close());
  shortcutsDialog?.addEventListener("click", (event) => {
    if (event.target === shortcutsDialog) shortcutsDialog.close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      if (dialog.open || shortcutsDialog?.open) return;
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
    if (event.key === "?" || (event.key === "/" && event.shiftKey)) {
      event.preventDefault();
      if (shortcutsDialog?.open) shortcutsDialog.close();
      else shortcutsDialog?.showModal();
      return;
    }
    if (shortcutsDialog?.open) return;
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
