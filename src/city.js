import { QUICK_CITIES } from "./constants.js";
import { cityKey } from "./state.js";
import { reverseGeocode, searchCitiesApi } from "./weather.js";

export function createCityController({ els, getState, save, onChooseCity }) {
  const {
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
  } = els;

  let searchToken = 0;
  let searchTimer = 0;
  let searchAbort = null;

  function renderLists() {
    const state = getState();
    const current = cityKey(state.city);
    const chip = (city) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "chip";
      button.textContent = city.name;
      if (cityKey(city) === current) button.setAttribute("aria-current", "true");
      button.addEventListener("click", () => choose(city));
      return button;
    };
    cityQuick.replaceChildren(...QUICK_CITIES.map(chip));
    const recent = state.recent.filter((city) => cityKey(city) !== current).slice(0, 5);
    cityRecent.replaceChildren(...recent.map(chip));
    cityRecentBlock.hidden = recent.length === 0;
  }

  function open() {
    cityInput.value = "";
    cityInputClear.hidden = true;
    cityResults.replaceChildren();
    cityMessage.textContent = "";
    renderLists();
    dialog.showModal();
    cityInput.focus();
  }

  async function search(query) {
    if (searchAbort) searchAbort.abort();
    const controller = new AbortController();
    searchAbort = controller;
    const token = ++searchToken;
    cityMessage.textContent = "正在搜索…";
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
          choose({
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

  function choose(city) {
    const state = getState();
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
    onChooseCity(next);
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
          choose({
            name: String(raw).replace(/市$/, "") || "我的位置",
            admin1: data.principalSubdivision || "",
            country: data.countryName || "",
            latitude,
            longitude,
            timezone: "auto",
          });
        } catch {
          choose({ name: "我的位置", admin1: "", country: "", latitude, longitude, timezone: "auto" });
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
    searchTimer = window.setTimeout(() => search(query), 280);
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

  return {
    open,
    renderLists,
  };
}
