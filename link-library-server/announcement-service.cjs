"use strict";

const SITES = Object.freeze({
  mini: "https://mini-games-jhpr.onrender.com",
  workshop: "https://workshop-03-ikuh.onrender.com",
  unity: "https://unitywebglplayer.onrender.com",
  library: "https://link-library-xkwa.onrender.com",
});
const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const FILE = "announcements.json";
const MAX_BYTES = 700_000;

function failure(status, message) {
  return Object.assign(new Error(message), { status });
}

function githubStore({ repo, branch, token, request = fetch }) {
  const ready = /^[\w.-]+\/[\w.-]+$/.test(repo || "") && Boolean(branch && token);
  const root = "https://api.github.com/repos/" + repo;
  const url = root + "/contents/" + FILE;
  let privateUntil = 0;
  async function github(path, options = {}) {
    return request(path, {
      ...options,
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "link-library-announcements",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      signal: AbortSignal.timeout(12_000),
    });
  }
  async function checkPrivate() {
    if (!ready) throw failure(503, "お知らせの共有保存先が未設定です");
    if (Date.now() < privateUntil) return;
    const result = await github(root);
    if (!result.ok || (await result.json()).private !== true) {
      throw failure(503, "お知らせの非公開保存先を確認してください");
    }
    privateUntil = Date.now() + 60_000;
  }
  return {
    ready,
    async load() {
      await checkPrivate();
      const result = await github(url + "?ref=" + encodeURIComponent(branch));
      if (result.status === 404) {
        const exists = await github(root + "/branches/" + encodeURIComponent(branch));
        if (exists.ok) return { items: [], sha: null };
      }
      if (!result.ok) throw failure(503, "お知らせを読み込めません");
      const document = await result.json();
      const data = JSON.parse(Buffer.from(document.content, "base64").toString("utf8"));
      if (!Array.isArray(data.items) || typeof document.sha !== "string") {
        throw failure(503, "お知らせの保存データを読み込めません");
      }
      return { items: data.items, sha: document.sha };
    },
    async save(items, sha) {
      await checkPrivate();
      const data = Buffer.from(JSON.stringify({ items }));
      if (data.length > MAX_BYTES) throw failure(413, "お知らせの保存容量を超えています");
      const result = await github(url, {
        method: "PUT",
        body: JSON.stringify({
          branch, ...(sha && { sha }), content: data.toString("base64"),
          message: "Update announcements",
        }),
      });
      if (result.status === 409 || (result.status === 422 && !sha)) return false;
      if (!result.ok) throw failure(503, "お知らせを保存できません");
      return true;
    },
  };
}

function validate(input) {
  const { title = "", body, targets } = input;
  if (typeof title !== "string" || title.length > 100 ||
      typeof body !== "string" || !body.trim() || body.length > 3000 ||
      !Array.isArray(targets) || !targets.length || targets.length > 4 ||
      targets.some(site => !Object.hasOwn(SITES, site)) || new Set(targets).size !== targets.length) {
    throw failure(400, "本文と配信先を確認してください");
  }
  return { title: title.trim(), body: body.trim(), targets };
}

function createAnnouncements({ admin, read, adminOrigin, announcementOrigin, store, loadPublicAnnouncements, sites = SITES }) {
  let cached = null;
  let loading = null;
  let generation = 0;
  const siteFeeds = new Map();

  async function sharedFeed(site) {
    const entry = siteFeeds.get(site);
    if (entry && entry.expires > Date.now()) return entry.items;
    if (entry?.pending) return entry.pending;
    const pending = loadPublicAnnouncements(site).then(items => {
      siteFeeds.set(site, { items, expires: Date.now() + 20_000 });
      return items;
    }, error => {
      siteFeeds.delete(site);
      throw error;
    });
    siteFeeds.set(site, { pending });
    return pending;
  }


  async function publicItems() {
    if (cached && cached.expires > Date.now()) return cached.items;
    if (loading) return loading;
    const version = generation;
    const pending = store.load().then(({ items }) => {
      if (version === generation) cached = { items, expires: Date.now() + 25_000 };
      return items;
    }).finally(() => { if (loading === pending) loading = null; });
    loading = pending;
    return pending;
  }

  async function change(input) {
    if (!input || typeof input.id !== "string" || !ID.test(input.id) ||
        typeof input.requestId !== "string" || !ID.test(input.requestId) ||
        !["publish", "edit", "withdraw"].includes(input.action)) {
      throw failure(400, "操作を確認してください");
    }
    const { id, requestId, action, revision } = input;
    const fields = action === "withdraw" ? null : validate(input);
    for (let attempt = 0; attempt < 4; attempt++) {
      const { items, sha } = await store.load();
      const previous = items.find(item => item.id === id);
      if (previous && (previous.requestId === requestId || action === "publish")) {
        generation++;
        cached = loading = null;
        return previous;
      }
      const now = new Date().toISOString();
      let item;
      if (action === "publish") {
        item = { id, requestId, ...fields, status: "published", publishedAt: now, revision: 1 };
      } else {
        if (!previous || previous.status !== "published" || previous.revision !== revision) {
          throw failure(409, "別の操作で変更されています。履歴を更新して確認してください");
        }
        item = {
          ...previous, ...fields, requestId, revision: revision + 1,
          ...(action === "withdraw" ? { status: "withdrawn", withdrawnAt: now } : { updatedAt: now }),
        };
      }
      const next = previous ? items.map(entry => entry.id === id ? item : entry) : [item, ...items];
      if (await store.save(next, sha)) {
        generation++;
        cached = loading = null;
        return item;
      }
    }
    throw failure(409, "保存が競合しました。同じ内容で再試行してください");
  }

  return async function route(req, res, url) {
    const isPublic = url.pathname === "/announcements";
    const site = url.searchParams.get("site");
    const incomingOrigin = req.headers.origin;
    const allowedOrigin = isPublic && Object.hasOwn(sites, site) ? sites[site] :
      !isPublic && incomingOrigin === announcementOrigin ? announcementOrigin : adminOrigin;
    const headers = {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      Vary: "Origin",
      ...(incomingOrigin === allowedOrigin && {
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Allow-Methods": isPublic ? "GET, OPTIONS" : "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
      }),
    };
    function respond(status, body) {
      res.writeHead(status, headers);
      res.end(JSON.stringify(body));
    }
    try {
      if (incomingOrigin && incomingOrigin !== allowedOrigin) throw failure(403, "許可されていない接続元です");
      if (isPublic && !Object.hasOwn(sites, site)) throw failure(400, "配信先が不明です");
      if (req.method === "OPTIONS") return respond(200, {});
      if (isPublic) {
        if (req.method !== "GET") throw failure(405, "閲覧専用です");
        const feed = await sharedFeed(site);
        if (feed !== null || !store.ready) return respond(200, { items: feed ?? [] });
        const items = (await publicItems())
          .filter(item => item.status === "published" && item.targets.includes(site))
          .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
          .map(({ id, title, body, publishedAt }) => ({ id, title, body, publishedAt }));
        return respond(200, { items });
      }
      if (!await admin(req)) throw failure(401, "配信権限を確認できません。もう一度お試しください");
      if (req.method === "GET") return respond(200, await store.load().then(({ items }) => ({ items })));
      if (req.method === "POST") return respond(200, { item: await change(await read(req)) });
      throw failure(405, "この操作は使えません");
    } catch (error) {
      return respond(error.status || 503, { error: error.status ? error.message : "お知らせの保存先と通信できません" });
    }
  };
}

module.exports = { createAnnouncements, githubStore, SITES };
