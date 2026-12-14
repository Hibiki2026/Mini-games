"use strict";

window.setupAnnouncementAdmin = ({ api, getToken }) => {
  const el = id => document.getElementById("notice-" + id);
  const dialog = el("dialog");
  const form = el("form");
  const sites = [...form.querySelectorAll('input[type="checkbox"]')];
  const names = Object.fromEntries(sites.map(input => [input.value, input.labels[0].textContent.trim()]));
  const clock = new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  let editing = null;
  let request = null;
  let historyRequest = 0;
  let busy = false;

  const chosen = () => sites.filter(input => input.checked).map(input => input.value);
  const describe = targets => targets.map(site => names[site]).join("、");
  const message = text => { el("status").textContent = text; };
  function validate() {
    el("review").disabled = busy || !chosen().length || !el("body").value.trim();
  }

  async function call(payload) {
    const token = getToken();
    if (!token) throw Error("管理者として再ログインしてください");
    const response = await fetch(api + "/admin/announcements", {
      method: payload ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, ...(payload && { "Content-Type": "application/json" }) },
      ...(payload && { body: JSON.stringify(payload) }),
      cache: "no-store",
      credentials: "omit",
      signal: AbortSignal.timeout(30_000),
    });
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "お知らせを処理できません");
    return result;
  }

  function reset() {
    form.reset();
    editing = request = null;
    el("review").textContent = "確認する";
    el("reset").hidden = true;
    validate();
  }

  function startEdit(item) {
    reset();
    editing = item;
    el("title").value = item.title;
    el("body").value = item.body;
    sites.forEach(input => { input.checked = item.targets.includes(input.value); });
    el("review").textContent = "変更を確認する";
    el("reset").hidden = false;
    validate();
    el("title").focus();
  }

  function button(text, callback) {
    const element = document.createElement("button");
    element.type = "button";
    element.textContent = text;
    element.onclick = () => { if (!busy) callback(); };
    return element;
  }

  async function history() {
    const sequence = ++historyRequest;
    const { items } = await call();
    if (sequence !== historyRequest || !getToken()) return;
    el("history").replaceChildren();
    if (!items.length) el("history").textContent = "配信履歴はありません。";
    for (const item of items) {
      const row = document.createElement("article");
      row.className = "notice-history-item";
      const label = document.createElement("strong");
      label.textContent = item.status === "published" ? "公開中" : "取り下げ済み";
      const target = document.createElement("p");
      target.textContent = describe(item.targets) + " ｜ " + clock.format(new Date(item.publishedAt)) + "（日本時間）";
      const text = document.createElement("p");
      text.className = "notice-text";
      text.textContent = [item.title, item.body].filter(Boolean).join("\n");
      row.append(label, target, text);
      if (item.status === "published") {
        row.append(button("編集", () => startEdit(item)),
          button("取り下げ", () => confirm({
            action: "withdraw", id: item.id, revision: item.revision,
          }, item)));
      }
      el("history").append(row);
    }
  }

  function confirm(payload, preview) {
    if (busy) return;
    const key = JSON.stringify(payload);
    if (!request || request.key !== key) {
      const requestId = crypto.randomUUID();
      request = { key, payload: { ...payload, id: payload.id || requestId, requestId } };
    }
    el("count").textContent = preview.targets.length + "件 ｜ " + describe(preview.targets);
    el("preview-title").textContent = preview.title;
    el("preview-title").hidden = !preview.title;
    el("preview-body").textContent = preview.body;
    el("publish").textContent = payload.action === "withdraw" ? "取り下げる" :
      payload.action === "edit" ? "変更を公開する" : "公開する";
    el("confirm-error").textContent = "";
    el("confirm").showModal();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!form.reportValidity() || !chosen().length || !el("body").value.trim()) return;
    const fields = { title: el("title").value, body: el("body").value, targets: chosen() };
    confirm(editing ? { action: "edit", id: editing.id, revision: editing.revision, ...fields } :
      { action: "publish", ...fields }, fields);
  });
  form.addEventListener("input", validate);
  el("select-all").onclick = () => { sites.forEach(input => { input.checked = true; }); validate(); };
  el("clear-all").onclick = () => { sites.forEach(input => { input.checked = false; }); validate(); };
  el("reset").onclick = reset;
  el("back").onclick = () => { if (!busy) el("confirm").close(); };
  el("confirm").addEventListener("cancel", event => { if (busy) event.preventDefault(); });
  el("close").onclick = () => dialog.close();
  el("refresh-history").onclick = () => history().catch(error => message(error.message));
  el("open").onclick = () => {
    if (!getToken()) return;
    message("");
    dialog.showModal();
    history().catch(error => message(error.message));
  };
  el("publish").onclick = async () => {
    if (busy || !request) return;
    busy = true;
    validate();
    el("publish").disabled = el("back").disabled = true;
    el("confirm-error").textContent = "";
    const { payload } = request;
    try {
      await call(payload);
      if (!getToken()) return;
      el("confirm").close();
      message(payload.action === "withdraw" ? "取り下げました。" : "公開しました。");
      if (payload.action === "withdraw") {
        request = null;
        if (editing?.id === payload.id) reset();
      } else {
        reset();
      }
      history().catch(error => message(error.message));
    } catch (error) {
      el("confirm-error").textContent = error.message;
    } finally {
      busy = false;
      el("publish").disabled = el("back").disabled = false;
      validate();
    }
  };

  reset();
  return () => {
    ++historyRequest;
    el("confirm").close();
    dialog.close();
    el("history").replaceChildren();
    reset();
  };
};
