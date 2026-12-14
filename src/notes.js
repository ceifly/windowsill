import { NOTE_LIMIT } from "./constants.js";
import { formatNoteDate, noteStats, num } from "./utils.js";

function appendHighlighted(parent, text, query) {
  if (!query) {
    parent.textContent = text;
    return;
  }
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  let cursor = 0;
  while (cursor < text.length) {
    const idx = lower.indexOf(q, cursor);
    if (idx < 0) {
      parent.append(document.createTextNode(text.slice(cursor)));
      break;
    }
    if (idx > cursor) parent.append(document.createTextNode(text.slice(cursor, idx)));
    const mark = document.createElement("mark");
    mark.textContent = text.slice(idx, idx + query.length);
    parent.append(mark);
    cursor = idx + query.length;
  }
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

export function createNotesController({
  els,
  getState,
  getFilter,
  realParts,
  save,
  say,
  setText,
  onPlantRestored,
  onSavePostcard,
}) {
  const { drawerStat, filterStarred, noteSearch, drawerList, drawerEmpty, drawerButton, backupFileInput } = els;
  let editingId = null;

  function render() {
    const state = getState();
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
    const query = noteSearch.value.trim();
    const qLower = query.toLowerCase();
    let list = state.notes;
    if (getFilter() === "starred") list = list.filter((item) => item.starred);
    if (qLower) {
      list = list.filter((item) =>
        `${item.text} ${item.city || ""} ${item.weather || ""} ${item.date || ""}`.toLowerCase().includes(qLower),
      );
    }
    drawerList.replaceChildren(...list.map((item) => slip(item, today, query)));
    drawerEmpty.hidden = list.length > 0;
    const emptyMsg = !state.notes.length
      ? "抽屉还是空的。写一句，让它飞出去。"
      : getFilter() === "starred" && !starredCount
        ? "还没有收藏的句子。点一下星标即可收藏。"
        : "没有找到相关的句子。";
    setText(drawerEmpty, emptyMsg);
    setText(drawerButton, state.notes.length ? `抽屉 ${state.notes.length}` : "抽屉");
  }

  function slip(item, today, query) {
    const state = getState();
    const li = document.createElement("li");
    if (item.starred) li.classList.add("is-starred");
    const isEditing = editingId === item.id;
    if (isEditing) li.classList.add("is-editing");

    const meta = document.createElement("p");
    meta.className = "slip-meta";
    const temp = item.temp == null || Number.isNaN(Number(item.temp)) ? "" : ` ${Math.round(Number(item.temp))}°`;
    const metaText = [formatNoteDate(item.date, today), item.city, item.weather ? `${item.weather}${temp}` : ""]
      .filter(Boolean)
      .join(" · ");
    appendHighlighted(meta, metaText, query);

    if (isEditing) {
      const editWrap = document.createElement("div");
      editWrap.className = "slip-edit";
      const input = document.createElement("input");
      input.type = "text";
      input.maxLength = 80;
      input.value = item.text;
      input.className = "slip-edit-input";
      input.setAttribute("aria-label", "修改这一句");

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "slip-edit-btn is-save";
      saveBtn.textContent = "保存";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "slip-edit-btn";
      cancelBtn.textContent = "取消";

      const commit = () => {
        const nextText = input.value.trim().slice(0, 80);
        if (!nextText) {
          say("句子不能为空");
          input.focus();
          return;
        }
        item.text = nextText;
        editingId = null;
        save();
        render();
        say("已经改好了");
      };

      const cancel = () => {
        editingId = null;
        render();
      };

      saveBtn.addEventListener("click", commit);
      cancelBtn.addEventListener("click", cancel);
      input.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          commit();
        } else if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          cancel();
        }
      });

      editWrap.append(input, saveBtn, cancelBtn);
      li.append(editWrap, meta);
      requestAnimationFrame(() => {
        input.focus();
        input.setSelectionRange(input.value.length, input.value.length);
      });
      return li;
    }

    const text = document.createElement("p");
    text.className = "slip-text";
    appendHighlighted(text, item.text, query);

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
      render();
      say(item.starred ? "已收藏这句话" : "已取消收藏");
    });

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "slip-btn slip-edit-trigger";
    edit.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4 11.5-11.5Z"/></svg>`;
    edit.setAttribute("aria-label", "编辑这一句");
    edit.title = "编辑";
    edit.addEventListener("click", () => {
      editingId = item.id;
      render();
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
        render();
        say("删掉了一句", {
          actionLabel: "撤销",
          onAction: () => {
            if (state.notes.some((n) => n.id === removed.id)) return;
            const next = [...state.notes];
            next.splice(Math.min(Math.max(0, idx), next.length), 0, removed);
            state.notes = next.slice(0, NOTE_LIMIT);
            save();
            render();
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

    const postcard = document.createElement("button");
    postcard.type = "button";
    postcard.className = "slip-btn slip-postcard";
    postcard.innerHTML = `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="m4 16 5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9.5" r="1.2" fill="currentColor"/></svg>`;
    postcard.setAttribute("aria-label", "保存为明信片图片");
    postcard.title = "存为明信片";
    postcard.addEventListener("click", () => {
      if (typeof onSavePostcard === "function") onSavePostcard(item);
    });

    actions.append(star, edit, postcard, copy, del);
    li.append(text, meta, actions);
    return li;
  }

  function exportNotes() {
    const state = getState();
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
    const state = getState();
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
    const state = getState();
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
      onPlantRestored();
      render();
      say(added ? `已恢复备份，合并了 ${added} 条句子` : "备份已核对，没有新增句子");
    } catch {
      say("备份文件格式不对，无法读取");
    }
  }

  return {
    render,
    exportNotes,
    exportBackup,
    importBackup,
  };
}
