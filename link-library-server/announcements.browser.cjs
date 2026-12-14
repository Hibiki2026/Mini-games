"use strict";

const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const { mkdtemp, readFile, rename, rm, stat, writeFile } = require("node:fs/promises");
const http = require("node:http");
const vm = require("node:vm");
const crypto = require("node:crypto");
const os = require("node:os");
const path = require("node:path");
const { chromium, webkit } = require("playwright");
const { SITES } = require("./announcement-service.cjs");

const parent = path.resolve(__dirname, "../..");
const roots = {
  mini: process.env.MINI_TEST_ROOT || path.join(parent, "ann-mini"),
  workshop: process.env.WORKSHOP_TEST_ROOT || path.join(parent, "ann-workshop/factory-hub-dist"),
  unity: process.env.UNITY_TEST_ROOT || path.join(parent, "Unitywebglplayer"),
  library: path.resolve(__dirname, "../link-library"),
};
const port = Number(process.env.ANNOUNCEMENT_TEST_PORT) || 3199;
const backend = "http://127.0.0.1:" + port;
const password = "testing announcements only";
const gasOrigin = "https://gas-admin.fixture.invalid";
const gasTemplate = process.env.GAS_TEST_TEMPLATE || path.join(parent, "shared-admin-message/message-gas/Index.html");
const gasDirectory = path.dirname(gasTemplate);
const gasAdminToken = "a".repeat(64);
const text = "最初の行\n<script>window.executedNotice=true</script>\n最後の行";
const mime = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript",
  ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".svg": "image/svg+xml", ".webp": "image/webp", ".mp4": "video/mp4",
};

async function server(handler) {
  const instance = http.createServer(handler).listen(0, "127.0.0.1");
  await once(instance, "listening");
  return { instance, url: "http://127.0.0.1:" + instance.address().port };
}

async function scriptFixture() {
  const hash = value => crypto.createHash("sha256").update(value).digest("hex");
  const cache = new Map();
  const adminKey = "a:" + hash(gasAdminToken);
  const epoch = "fixture-admin-epoch";
  const records = [];
  const names = [];
  const responses = new Map();
  let failNext = false;
  let sheetCreated = false;
  const sheet = {
    getLastRow: () => records.length,
    getRange(row, column, count) {
      assert.equal(column, 1);
      return {
        getValue: () => records[row - 1] ?? "",
        getValues: () => records.slice(row - 1, row - 1 + count).map(value => [value]),
        setValue: value => { records[row - 1] = value; },
      };
    },
    appendRow([value]) { records.push(value); },
  };
  const book = {
    getSheetByName(name) {
      assert.equal(name, "SiteAnnouncements_v1");
      return sheetCreated ? sheet : null;
    },
    insertSheet(name) {
      assert.equal(name, "SiteAnnouncements_v1");
      assert.equal(sheetCreated, false);
      sheetCreated = true;
      names.push(name);
      return sheet;
    },
  };
  const context = vm.createContext({
    hash_: hash,
    random_: () => crypto.randomBytes(32).toString("hex"),
    secureEq_: (a, b) => a === b,
    P_: { getProperty: key => ({ ADMIN_EPOCH: epoch, DB: "existing-db" })[key] ?? null },
    lock_: callback => callback(),
    need_: () => {},
    admin_(token) {
      if (token !== gasAdminToken || cache.get(adminKey) !== epoch) throw Error("管理者として再ログインしてください。");
    },
    CacheService: { getScriptCache: () => ({
      put: (key, value, ttl) => { assert.equal(ttl, 60); cache.set(key, value); },
      get: key => cache.get(key) ?? null,
      remove: key => cache.delete(key),
    }) },
    SpreadsheetApp: {
      openById: id => { assert.equal(id, "existing-db"); return book; },
      flush() {
        if (!failNext) return;
        failNext = false;
        throw Error("お知らせを保存できません");
      },
    },
    ContentService: {
      createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }),
      MimeType: { JSON: "json" },
    },
  });
  for (const file of ["announcement-grant.gs.txt", "announcement-storage.gs.txt"]) {
    vm.runInContext(await readFile(path.join(gasDirectory, file), "utf8"), context);
  }
  const fixture = {
    failOnce() { failNext = true; },
    issue: token => context.issueAnnouncementGrant(token),
    list: token => context.announcementList(token),
    change: (token, payload) => context.announcementChange(token, payload),
    rows: () => records.slice(1).map(value => JSON.parse(value)),
    createdSheets: () => [...names],
    ...await server(async (req, res) => {
      const send = (status, value) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));
      try {
        const url = new URL(req.url, "http://fixture");
        if (url.pathname === "/fixture-apps-script" && req.method === "POST") {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const payload = context.doPost({ postData: { contents: Buffer.concat(chunks).toString("utf8") } });
          const ticket = crypto.randomUUID();
          responses.set(ticket, payload);
          return res.writeHead(302, {
            Location: "https://script.googleusercontent.com/macros/echo?fixture=" + ticket,
          }).end();
        }
        if (url.pathname === "/fixture-verification-response" && req.method === "GET") {
          const ticket = url.searchParams.get("fixture");
          const payload = responses.get(ticket);
          responses.delete(ticket);
          return payload ? send(200, payload) : send(404, {});
        }
        return send(404, {});
      } catch {
        return send(500, {});
      }
    }),
  };
  assert.throws(() => fixture.list(gasAdminToken));
  assert.throws(() => fixture.change(gasAdminToken, {}));
  assert.throws(() => fixture.issue(gasAdminToken));
  cache.set(adminKey, epoch);
  assert.equal(fixture.list(gasAdminToken).items.length, 0);
  assert.equal(sheetCreated, false);
  return fixture;
}

async function startBackend(directory, scriptUrl, clockFile) {
  const preload = path.join(directory, "test-apps-script.cjs");
  await writeFile(preload, `
    const actualNow = Date.now;
    const { readFileSync } = require("node:fs");
    Date.now = () => actualNow() + Number(readFileSync(process.env.FIXTURE_CLOCK, "utf8"));
    const original = globalThis.fetch;
    globalThis.fetch = (target, options) => original(String(target)
      .replace(/^https:\\/\\/script\\.google\\.com\\/macros\\/s\\/[^/]+\\/exec$/, process.env.FIXTURE_SCRIPT + "/fixture-apps-script")
      .replace(/^https:\\/\\/script\\.googleusercontent\\.com\\/macros\\/echo(?=\\?)/, process.env.FIXTURE_SCRIPT + "/fixture-verification-response"), options);
  `);
  const child = spawn(process.execPath, ["--require", preload, path.resolve(__dirname, "../link-library/admin-server.cjs")], {
    env: {
      ...process.env, PORT: String(port), FRONTEND_ORIGIN: SITES.library, ADMIN_PASSWORD: password,
      ANNOUNCEMENTS_REPO: "", ANNOUNCEMENTS_TOKEN: "",
      ANNOUNCEMENTS_ADMIN_ORIGIN: gasOrigin, CATALOG_REPO: "fixtures/catalog", CATALOG_TOKEN: "fixture-token",
      FIXTURE_SCRIPT: scriptUrl, FIXTURE_CLOCK: clockFile,
    },
    stdio: ["ignore", "ignore", "inherit"],
  });
  for (let retry = 0; retry < 50; retry++) {
    if (child.exitCode !== null) throw Error("Announcement server did not start");
    if (await fetch(backend + "/health").then(r => r.ok).catch(() => false)) return child;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  child.kill();
  throw Error("Announcement server unavailable");
}

async function staticSites(fixture) {
  return server(async (req, res) => {
    const [, site, ...segments] = new URL(req.url, "http://fixture").pathname.split("/");
    if (site === "fixture-rpc" && req.method === "POST") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      res.setHeader("Content-Type", "application/json");
      try {
        const { method, token, payload } = JSON.parse(Buffer.concat(chunks));
        if (method !== "list" && method !== "change") return res.writeHead(404).end();
        const result = fixture[method](token, payload);
        return res.end(JSON.stringify(result));
      } catch (error) {
        return res.writeHead(400).end(JSON.stringify({ error: error.message }));
      }
    }
    if (site === "admin") {
      const values = ["mini", "", true, "", ""];
      let replacements = 0;
      const html = (await readFile(gasTemplate, "utf8")).replace(/<\?!= .*? \?>/g, () =>
        JSON.stringify(values[replacements++]));
      assert.equal(replacements, values.length);
      return res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" }).end(html);
    }
    if (!Object.hasOwn(roots, site)) return res.writeHead(404).end();
    const root = roots[site];
    let file = path.resolve(root, decodeURIComponent(segments.join("/")));
    if (file !== root && !file.startsWith(root + path.sep)) return res.writeHead(404).end();
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, "index.html");
      const data = await readFile(file);
      res.writeHead(200, {
        "Content-Type": mime[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store",
      }).end(data);
    } catch {
      res.writeHead(404).end();
    }
  });
}

async function run(browser, origin, fixture, clockFile) {
  const context = await browser.newContext({
    viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true, serviceWorkers: "block",
  });
  await context.addInitScript(() => {
    window.google = { script: { run: { withSuccessHandler(ok) {
      return { withFailureHandler(no) {
        function call(method, token, payload) {
          fetch("/fixture-rpc", { method: "POST", body: JSON.stringify({ method, token, payload }) })
            .then(async response => {
              const data = await response.json();
              if (!response.ok) throw Error(data.error);
              ok(data);
            }).catch(no);
        }
        return {
        login(value) { value === "gas fixture login" ? ok("a".repeat(64)) : no({ message: "パスワードが違います。" }); },
        logout() { ok(true); },
        announcementList(token) { call("list", token); },
        announcementChange(token, payload) { call("change", token, payload); },
        adminList() { ok([]); },
      }; } };
    } } } };
    if ("ServiceWorkerContainer" in globalThis) {
      ServiceWorkerContainer.prototype.register = () => Promise.reject(Error("Service workers disabled for this test"));
    }
  });
  const pages = {};
  let offline = false;
  try {
    await context.route("**/*", async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin === origin) {
        if (["image", "media", "font"].includes(request.resourceType())) return route.fulfill({ status: 204 });
        return route.continue();
      }
      if (url.origin !== "https://link-library-admin.onrender.com") return route.abort();
      const site = url.searchParams.get("site") || "library";
      if (offline && url.pathname === "/announcements") return route.fulfill({ status: 503 });
      const requestHeaders = await request.allHeaders();
      const expectedOrigin = url.pathname.startsWith("/admin/announcements") ? gasOrigin : SITES[site];
      const headers = { origin: expectedOrigin };
      for (const key of ["authorization", "content-type", "access-control-request-method", "access-control-request-headers"]) {
        if (requestHeaders[key]) headers[key] = requestHeaders[key];
      }
      const response = await fetch(backend + url.pathname + url.search, {
        method: request.method(), headers, body: request.postDataBuffer() || undefined,
      });
      assert.equal(response.headers.get("access-control-allow-origin"), expectedOrigin);
      return route.fulfill({
        status: response.status,
        body: await response.text(),
        headers: { ...Object.fromEntries(response.headers), "access-control-allow-origin": origin },
      });
    });

    for (const site of Object.keys(roots)) {
      const page = pages[site] = await context.newPage();
      await page.goto(origin + "/" + site + "/", { waitUntil: "domcontentloaded" });
    }
    const panel = page => page.locator("[data-announcement-site]");
    const check = async (targets, expected) => {
      const offset = Number(await readFile(clockFile, "utf8"));
      await writeFile(clockFile + ".next", String(offset + 25_000));
      await rename(clockFile + ".next", clockFile);
      for (const [site, page] of Object.entries(pages)) {
        const result = await fetch(backend + "/announcements?site=" + site, { headers: { Origin: SITES[site] } });
        const { items } = await result.json();
        assert.equal(items.length, targets.includes(site) ? 1 : 0, site);
        if (items.length) assert.deepEqual(Object.keys(items[0]).sort(), ["body", "id", "publishedAt", "title"]);
        await page.bringToFront();
        const fetched = page.waitForResponse(response => new URL(response.url()).pathname === "/announcements");
        await page.evaluate(() => {
          Object.defineProperty(document, "hidden", { configurable: true, value: true });
          document.dispatchEvent(new Event("visibilitychange"));
          Object.defineProperty(document, "hidden", { configurable: true, value: false });
          document.dispatchEvent(new Event("visibilitychange"));
          delete document.hidden;
        });
        await (await fetched).finished();
        if (targets.includes(site)) {
          await panel(page).waitFor({ state: "visible" }).catch(async error => {
            const state = await page.evaluate(() => ({
              visibility: document.visibilityState,
              lobbyHidden: document.getElementById("lobby")?.hidden,
              script: performance.getEntriesByType("resource").some(entry => entry.name.includes("announcements.js")),
              requests: performance.getEntriesByType("resource").filter(entry => entry.name.includes("/announcements?")).length,
            }));
            throw Error(site + " " + JSON.stringify(state), { cause: error });
          });
          assert.equal(await panel(page).locator("article p").textContent(), expected);
          assert.equal(await panel(page).locator("script").count(), 0);
          const body = panel(page).locator("article p");
          assert.equal(await body.evaluate(element => getComputedStyle(element).whiteSpace), "pre-wrap");
          await page.setViewportSize({ width: 1024, height: 768 });
          assert(await body.isVisible());
          await page.setViewportSize({ width: 390, height: 844 });
          assert(await body.evaluate(element => element.scrollWidth <= element.clientWidth + 1));
          await page.setViewportSize({ width: 768, height: 1024 });
        } else {
          await panel(page).waitFor({ state: "hidden" });
          assert.equal(await panel(page).locator("article").count(), 0);
        }
      }
    };

    const noAuth = await fetch(backend + "/admin/announcements", { method: "POST", body: "{}" });
    assert.equal(noAuth.status, 401);
    assert.equal((await fetch(backend + "/admin/announcements")).status, 401);
    assert.equal((await fetch(backend + "/announcements?site=unity", { headers: { Origin: SITES.mini } })).status, 403);

    assert.equal(await pages.library.locator("#adminEntry,#notice-open,#notice-dialog").count(), 0);
    const credentials = { method: "POST", body: JSON.stringify({ password }) };
    assert.equal((await fetch(backend + "/admin/announcements/login", {
      ...credentials, headers: { Origin: "https://untrusted.invalid" },
    })).status, 403);
    const auth = await fetch(backend + "/admin/announcements/login", {
      ...credentials, headers: { Origin: gasOrigin },
    });
    assert.equal(auth.status, 200);
    const scoped = { Authorization: "Bearer " + (await auth.json()).token };
    assert.equal((await fetch(backend + "/session", { headers: scoped })).status, 401);
    assert.equal((await fetch(backend + "/catalog", { method: "PUT", headers: scoped, body: "{}" })).status, 401);

    const grant = fixture.issue(gasAdminToken);
    const grantHeaders = { Origin: gasOrigin, Authorization: "AnnouncementGrant " + grant };
    assert.equal((await fetch(backend + "/admin/announcements", { headers: grantHeaders })).status, 503);
    assert.equal((await fetch(backend + "/admin/announcements", { headers: grantHeaders })).status, 401);
    assert.equal((await fetch(backend + "/admin/announcements", {
      headers: { Origin: gasOrigin, Authorization: "AnnouncementGrant " + "0".repeat(64) },
    })).status, 401);

    const page = await context.newPage();
    const passwords = [];
    page.on("request", request => {
      if (new URL(request.url()).pathname === "/admin/announcements/login") passwords.push(request.url());
    });
    await page.goto(origin + "/admin/", { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("#notice-open").isVisible(), false);
    await page.locator("#password").fill("gas fixture login");
    await page.locator("#loginButton").click();
    await page.locator("#notice-open").click();
    await page.locator("#notice-dialog").waitFor({ state: "visible" });
    assert.equal(await page.locator("#notice-password,#notice-login").count(), 0);
    assert.equal(new URL(page.url()).pathname, "/admin/");
    const box = value => page.locator('#notice-form input[value="' + value + '"]');
    const choose = async (...values) => { for (const value of values) await box(value).check(); };
    const count = () => page.locator('#notice-form input:checked').count();
    assert.equal(await count(), 0);
    assert(await page.locator("#notice-review").isDisabled());
    await page.locator("#notice-select-all").click();
    assert.equal(await count(), 4);
    assert(await page.locator("#notice-review").isDisabled());
    await page.locator("#notice-clear-all").click();
    assert.equal(await count(), 0);
    await page.locator("#notice-body").fill(text);
    assert(await page.locator("#notice-review").isDisabled());
    await choose("mini", "unity");
    await page.locator("#notice-review").click();
    assert.match(await page.locator("#notice-count").textContent(), /2件.*ミニゲーム集.*Unity GAME HUB/);
    assert.equal(await page.locator("#notice-preview-body").textContent(), text);
    fixture.failOnce();
    await page.locator("#notice-publish").click();
    await page.getByText("お知らせを保存できません", { exact: true }).waitFor();
    await page.locator("#notice-back").click();
    assert.equal(await page.locator("#notice-body").inputValue(), text);
    assert.equal(await count(), 2);
    await page.locator("#notice-review").click();
    await page.locator("#notice-publish").click();
    await page.getByText("公開しました。", { exact: true }).waitFor();
    assert.equal(fixture.rows().length, 1);
    assert.deepEqual(fixture.createdSheets(), ["SiteAnnouncements_v1"]);
    await check(["mini", "unity"], text);
    console.log("PASS two selected recipients and idempotent retry");

    await page.locator("#notice-history").getByRole("button", { name: "編集" }).click();
    await page.locator("#notice-clear-all").click();
    await choose("workshop", "library");
    await page.locator("#notice-title").fill("更新");
    await page.locator("#notice-body").fill("変更後\n2行目");
    await page.locator("#notice-review").click();
    await page.locator("#notice-publish").click();
    await page.locator("#notice-confirm").waitFor({ state: "hidden" });
    await page.locator("#notice-history").getByText("変更後", { exact: false }).waitFor();
    await check(["workshop", "library"], "変更後\n2行目");

    await page.locator("#notice-history").getByRole("button", { name: "取り下げ", exact: true }).click();
    await page.locator("#notice-publish").click();
    await page.getByText("取り下げ済み", { exact: true }).waitFor();
    assert.match(await page.locator("#notice-history").textContent(), /工場ゲーム集、エロハブ.*日本時間/);
    await check([], "");
    assert.deepEqual(passwords, []);
    console.log("PASS target changes, withdrawal, filtered API and no second password");
    assert.equal(fixture.rows()[0].status, "withdrawn");

    const unity = pages.unity;
    await unity.bringToFront();
    await unity.clock.install();
    let polls = 0;
    unity.on("request", request => {
      if (new URL(request.url()).pathname === "/announcements") polls++;
    });
    const fetchNotice = () => unity.waitForResponse(response => new URL(response.url()).pathname === "/announcements");
    const first = fetchNotice();
    await unity.reload({ waitUntil: "domcontentloaded" });
    await first;
    const next = fetchNotice();
    await unity.clock.fastForward(61_000);
    await next;
    assert.equal(polls, 2);
    await unity.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, value: true });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await unity.clock.fastForward(120_000);
    assert.equal(polls, 2);
    const resumed = fetchNotice();
    await unity.evaluate(() => {
      delete document.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await resumed;
    assert.equal(polls, 3);

    offline = true;
    await pages.mini.bringToFront();
    await pages.mini.reload({ waitUntil: "domcontentloaded" });
    await panel(pages.mini).waitFor({ state: "hidden" });
    await pages.mini.evaluate(() => { location.hash = "2048"; });
    await pages.mini.locator('#stage iframe[data-game-id="2048"]').waitFor({ state: "visible" });
    assert.equal(await panel(pages.mini).isVisible(), false);
    assert.equal(await pages.mini.frameLocator('#stage iframe[data-game-id="2048"]').locator("[data-announcement-site]").count(), 0);
  } finally {
    await context.unrouteAll({ behavior: "ignoreErrors" });
    await context.close();
  }
}

(async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), "announcement-test-"));
  const clockFile = path.join(directory, "clock-offset");
  let fixture;
  let staticServer;
  let service;
  let browser;
  try {
    await writeFile(clockFile, "0");
    fixture = await scriptFixture();
    staticServer = await staticSites(fixture);
    service = await startBackend(directory, fixture.url, clockFile);
    const engine = process.env.TEST_WEBKIT ? webkit : chromium;
    browser = await engine.launch(engine === chromium ? {
      executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
      args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
    } : {});
    await run(browser, staticServer.url, fixture, clockFile);
    console.log("PASS", engine.name(), "four production top pages, scoped delivery, edit, withdrawal, unauthorized rejection, retry and outage");
  } finally {
    await browser?.close();
    if (service) { service.kill(); await once(service, "exit"); }
    staticServer?.instance.close();
    fixture?.instance.close();
    await rm(directory, { recursive: true, force: true });
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
