import { SVG_NS } from "./constants.js";
import {
  daylightProgress,
  hourLabel,
  moonPhase,
  moonPhaseName,
  weatherKind,
  weatherLabel,
  weekdayLabel,
  windDirection,
  windLevel,
} from "./utils.js";

export function createWeatherPanel({ els, getState, getScene, realParts, setText, pad }) {
  const { wxHead, wxNow, wxSunbar, wxHourly, wxHourlyDetail, wxDaily, wxNote, wxRetry } = els;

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
    const scene = getScene();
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

  function formatHourDetail(hour, index) {
    const timeText = hourLabel(hour.time, index);
    const kind = weatherKind(hour.code);
    const bits = [timeText, weatherLabel(kind)];
    if (hour.temp != null) bits.push(`${Math.round(hour.temp)}°`);
    if (hour.pop != null && hour.pop > 0) bits.push(`降水 ${Math.round(hour.pop)}%`);
    return bits.filter(Boolean).join(" · ");
  }

  function renderHourly() {
    const hours = getScene().hourly;
    if (!hours.length) {
      const empty = document.createElement("p");
      empty.className = "empty";
      empty.textContent = "还没有逐时预报。";
      wxHourly.replaceChildren(empty);
      if (wxHourlyDetail) setText(wxHourlyDetail, "");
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
    const spanVal = Math.max(2, max - min);
    const step = (width - left - right) / Math.max(1, hours.length - 1);
    const f = (value) => value.toFixed(1);
    const points = temps.map((temp, index) => [left + index * step, bottom - ((temp - min) / spanVal) * (bottom - top)]);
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
      const hitW = Math.max(28, step);
      marks += `<g class="hour-node" data-idx="${index}" tabindex="0" role="button" aria-label="${formatHourDetail(hour, index)}">`;
      marks += `<rect x="${f(x - hitW / 2)}" y="0" width="${f(hitW)}" height="${height}" fill="transparent"/>`;
      marks += `<use href="#wx-${weatherKind(hour.code)}" x="${f(x - 11)}" y="8" width="22" height="22"/>`;
      if (hour.pop != null && hour.pop >= 20) {
        marks += `<text x="${f(x)}" y="44" text-anchor="middle" font-size="10" fill="#3d6ea6">${Math.round(hour.pop)}%</text>`;
      }
      marks += `<circle class="hour-dot" cx="${f(x)}" cy="${f(y)}" r="4.2" fill="#fffaf0" stroke="#b8573f" stroke-width="2"/>`;
      marks += `<text x="${f(x)}" y="${f(y - 11)}" text-anchor="middle" font-size="12" fill="#5c3d24">${label}</text>`;
      marks += `<text x="${f(x)}" y="${bottom + 38}" text-anchor="middle" font-size="11" fill="#7a8171">${hourLabel(hour.time, index)}</text>`;
      marks += "</g>";
    });
    wxHourly.innerHTML =
      `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="接下来 ${hours.length} 小时的温度与天气">` +
      `<path d="${area}" fill="url(#temp-fill)"/>` +
      `<path d="${line}" fill="none" stroke="#b8573f" stroke-width="3" stroke-linecap="round" filter="url(#rough-fine)"/>` +
      marks +
      "</svg>";

    if (wxHourlyDetail) {
      setText(wxHourlyDetail, formatHourDetail(hours[0], 0));
      const nodes = wxHourly.querySelectorAll(".hour-node");
      const select = (node) => {
        const idx = Number(node.dataset.idx);
        if (Number.isNaN(idx) || !hours[idx]) return;
        nodes.forEach((n) => n.classList.toggle("is-active", n === node));
        setText(wxHourlyDetail, formatHourDetail(hours[idx], idx));
      };
      if (nodes[0]) nodes[0].classList.add("is-active");
      nodes.forEach((node) => {
        node.addEventListener("pointerenter", () => select(node));
        node.addEventListener("focus", () => select(node));
        node.addEventListener("click", () => select(node));
      });
    }
  }

  function renderDaily() {
    const days = getScene().daily;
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

  function render() {
    const state = getState();
    const scene = getScene();
    const parts = realParts();
    const kind = scene.kind;
    const temp = scene.temp == null ? "" : ` ${Math.round(scene.temp)}°`;
    let head = `${state.city.name} · ${weatherLabel(kind)}${temp} · ${pad(parts.hour)}:${pad(parts.minute)}`;
    if (scene.failed) {
      head =
        scene.temp == null
          ? `${state.city.name} · 天气暂时没更新`
          : `${state.city.name} · 下面还是上次看到的天气`;
    }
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

  return { render };
}
