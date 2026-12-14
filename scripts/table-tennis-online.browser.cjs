'use strict';

const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');

const gameUrl = new URL('/games/table-tennis/', process.env.TEST_URL || 'http://127.0.0.1:3000').href;
const backend = process.env.TEST_ONLINE_URL || 'http://127.0.0.1:3102';

async function openPlayer(browser, viewport, useStream, errors) {
  const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true });
  await context.addInitScript(() => localStorage.setItem('tutorial.hide.v2.table-tennis', '1'));
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.route(gameUrl, async route => {
    const response = await route.fetch();
    const html = await response.text();
    const endpoint = 'https://hibiki-table-tennis-online.onrender.com';
    assert(html.includes(endpoint));
    await route.fulfill({ response, body: html.replace(endpoint, backend) });
  });
  if (!useStream) {
    await page.route(backend + '/api/stream?*', route => route.abort());
  }
  await page.goto(gameUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelector('#onlineCount').textContent.includes('人（自分を含む）'));
  return page;
}

async function serve(page, viewport) {
  const startX = viewport.width * 0.35;
  const startY = viewport.height * 0.70;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  try {
    await Promise.all([
      page.locator('#shotLogList').getByText(/rpm/).first().waitFor(),
      page.mouse.move(startX + viewport.height * 0.075, startY - viewport.height * 0.025, { steps: 3 }),
    ]);
  } finally {
    await page.mouse.up();
  }
}

async function checkMatch(browser, viewport, useStream) {
  const errors = [];
  const host = await openPlayer(browser, viewport, useStream, errors);
  const guest = await openPlayer(browser, viewport, useStream, errors);
  try {
    await host.locator('#onlineMatch').click();
    await host.waitForFunction(() => document.querySelector('#onlineStatus').textContent.includes('待っています'));
    const leave = host.waitForResponse(response =>
      response.url() === backend + '/api/exchange' &&
      response.request().postDataJSON()?.messages?.some(message => message.type === 'leave'));
    await host.locator('#onlineCancel').click();
    await host.locator('#onlineCancel').waitFor({ state: 'hidden' });
    assert((await leave).ok());
    assert.equal(await host.locator('#onlineStatus').textContent(), '');
    await host.locator('#onlineMatch').click();
    await host.waitForFunction(() => document.querySelector('#onlineStatus').textContent.includes('待っています'));
    const stream = guest.waitForRequest(backend + '/api/stream?*');
    const transport = guest.waitForRequest(request =>
      request.url() === backend + '/api/exchange' && request.postDataJSON()?.stream === useStream);
    await guest.locator('#onlineMatch').click();
    await Promise.all([stream, transport]);
    await host.getByText('固定されたボールをラケットで打つ', { exact: true }).waitFor();
    await guest.getByText('相手のサーブを待っています', { exact: true }).waitFor();
    await Promise.all([
      guest.getByText('指・マウスで前後左右に移動', { exact: true }).waitFor(),
      serve(host, viewport),
    ]);
    await Promise.all([
      host.waitForFunction(() => document.querySelector('#score').textContent !== '0 : 0'),
      guest.waitForFunction(() => document.querySelector('#score').textContent !== '0 : 0'),
    ]);
    const hostScore = await host.locator('#score').textContent();
    const guestScore = await guest.locator('#score').textContent();
    assert.equal(hostScore, guestScore.split(' : ').reverse().join(' : '));
    await guest.locator('#back').click();
    await host.getByText('相手が退出しました。', { exact: true }).waitFor();
    assert.deepEqual(errors, []);
  } finally {
    await Promise.all([host.context().close(), guest.context().close()]);
  }
}

(async () => {
  const engine = process.env.TEST_WEBKIT ? webkit : chromium;
  const browser = await engine.launch(engine === chromium ? {
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--disable-features=LocalNetworkAccessChecks'],
  } : {});
  try {
    await checkMatch(browser, { width: 1024, height: 768 }, true);
    console.log('PASS desktop online table tennis with streaming');
    await checkMatch(browser, { width: 390, height: 844 }, false);
    console.log('PASS online table tennis: queue, cancel, match, stream and polling, manual serve, scores and exit');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
