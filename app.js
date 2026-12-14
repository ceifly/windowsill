import {
  DAYS_AHEAD,
  GROW,
  MOON,
  NOTE_LIMIT,
  NOTICES,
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
import { cityKey, loadState, readPreview, saveState, subscribeStateSync } from "./src/state.js";
import { createAmbientAudio } from "./src/audio.js";
import { fetchForecast, readWeatherCache, writeWeatherCache } from "./src/weather.js";
import { createWeatherPanel } from "./src/weather-panel.js";
import { createNotesController } from "./src/notes.js";
import { createCityController } from "./src/city.js";
import { createWindowEffects } from "./src/effects.js";
import { exportPostcard } from "./src/postcard.js";

export * from "./src/utils.js";

function asset(path) {
  const build = document.querySelector('meta[name="build"]')?.content || "";
  const clean = path.replace(/^\.\//, "").split("?")[0];
  if (!build || build.startsWith("__BUILD")) return `./${clean}`;
  if (location.hostname.indexOf("jsdelivr.net") !== -1) return `./${clean}`;
  return `https://cdn.jsdelivr.net/gh/ceifly/windowsill@${build}/${clean}`;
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
  let weatherToken = 0;
  let weatherAbort = null;
  let paintingToken = 0;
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
  let lastPhase = "";
  let noticeOffset = 0;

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

  const effects = createWindowEffects({
    els: { pane, stars, rain, snow, flash, bolt, plantWrap },
    getScene: () => scene,
    reduceMotion,
    onThunder: () => audio.rumble(),
  });

  const cityCtrl = createCityController({
    els: {
      dialog,
      cityInput,
      cityInputClear,
      cityResults,
      cityMessage,
      cityQuick,
      cityRecent,
      cityRecentBlock,
      locateButton,
      cityClose,
      cityX,
    },
    getState: () => state,
    save,
    onChooseCity: onCityChosen,
  });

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
    onSavePostcard: async (item) => {
      say("正在印制明信片…");
      try {
        await exportPostcard(item, {
          paintingSrc: asset(`./views/${shownPainting}.jpg`),
          paintingTitleText: paintingTitle(scene.phase, scene.kind),
          phase: scene.phase,
        });
        say("明信片已经保存");
      } catch {
        say("明信片导出失败，请稍后重试");
      }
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

  subscribeStateSync((synced) => {
    const cityChanged = cityKey(synced.city) !== cityKey(state.city);
    state = synced;
    plantKey = "";
    volumeSlider.value = String(state.volume);
    setCurtain(state.curtain !== "closed", false);
    updateSoundButton();
    syncSceneControls();
    renderNotes();
    cityCtrl.renderLists();
    renderScene();
    if (cityChanged) loadWeather(true);
  });

  effects.makeStars();
  effects.bindParallax();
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
  cityCtrl.renderLists();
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
      effects.pause();
      audio.pauseBackground();
      return;
    }
    renderScene();
    effects.resume();
    audio.scheduleBirds();
    if (Date.now() - scene.updated > 9 * 60 * 1000) loadWeather();
  });
  window.addEventListener("online", () => {
    if (scene.failed || scene.stale) loadWeather(true);
  });

  notice.title = "点一下换一条留意";
  notice.addEventListener("click", () => {
    noticeOffset = (noticeOffset + 1) % NOTICES.length;
    renderScene();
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
    effects.fly(form, pane);
  });

  waterButton.addEventListener("click", () => {
    const today = realParts().key;
    const next = waterPlant(state.plant, today);
    state.plant = { lastWatered: next.lastWatered, streak: next.streak };
    save();
    plantKey = "";
    renderPlant(today);
    if (!next.changed) return;
    effects.drip();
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

  cityButton.addEventListener("click", cityCtrl.open);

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
      cityCtrl.open();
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
    saveState(state);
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

    effects.ensureWeather(kind);
    if (kind !== lastKind || phase !== lastPhase) {
      lastKind = kind;
      lastPhase = phase;
      effects.scheduleFlash(true);
      effects.scheduleMeteor(true);
    }
    const isMorning = phase === "dawn" || (phase === "day" && parts.hour < 10);
    cup.dataset.steam = isMorning || Date.now() < cupWarmUntil ? "on" : "off";
    cat.hidden = !(state.showCat || preview.cat);
    const noticeBase = dailyNotice(parts.key);
    const baseIdx = NOTICES.indexOf(noticeBase);
    const noticeText = noticeOffset && baseIdx >= 0 ? NOTICES[(baseIdx + noticeOffset) % NOTICES.length] : noticeBase;
    setText(notice, `今日留意：${noticeText}`);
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

  function onCityChosen(next) {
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
}
