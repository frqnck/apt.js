#!/usr/bin/env node
// Runs the QUnit suites (src and dist) and the docs/ demo page checks in headless
// Chromium through Playwright. Serves the repository root over a tiny static HTTP server.
// Set SCREENSHOT=1 to also save screenshots of docs/index.html to SCREENSHOT_DIR
// (default: the OS temp directory).
'use strict';

const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
// docs/test/ holds the published copies, which load QUnit and Sinon from jsDelivr:
// those requests are answered from node_modules.
const PAGES = ['/test/index.html', '/test/index-min.html', '/docs/test/index.html', '/docs/test/index-min.html'];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function serve() {
  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const file = path.join(ROOT, path.normalize(urlPath));
    if (!file.startsWith(ROOT + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404).end('Not found');
        return;
      }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

async function runPage(browser, baseUrl, pagePath) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (err) => errors.push('uncaught: ' + err.message));
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(qunit|sinon)@[^/]+\//, (route) =>
    route.fulfill({ path: path.join(ROOT, 'node_modules', route.request().url().replace(/^.*\/npm\/(qunit|sinon)@[^/]+\//, '$1/')) }));

  await page.goto(baseUrl + pagePath, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__aptResults && window.__aptResults.done, null, {
    timeout: 120000,
  });
  const result = await page.evaluate(() => ({
    done: window.__aptResults.done,
    failures: window.__aptResults.failures,
  }));
  await page.close();

  return {
    pagePath,
    passed: result.done.passed,
    failed: result.done.failed,
    total: result.done.total,
    failures: result.failures,
    errors,
  };
}

const SITE_PAGES = ['index', 'demos', 'graphics', 'mcp'];
const SCREENSHOT = process.env.SCREENSHOT === '1';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || os.tmpdir();

// Opens each page of the docs/ site and checks that it runs cleanly and every demo works.
async function checkDocsPage(browser, baseUrl) {
  const failures = [];
  const errors = [];
  let checks = 0;
  const check = (ok, msg) => {
    checks++;
    if (!ok) failures.push(msg);
  };
  const text = (page, sel) => page.textContent(sel);
  const settle = (page, fn, arg) =>
    page.waitForFunction(fn, arg, { timeout: 10000 }).catch(() => null);

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1, colorScheme: 'dark' });
  page.on('pageerror', (err) => errors.push('uncaught: ' + err.message));
  // The test suite shown in the modal requests missing files on purpose; those don't count.
  page.on('console', (msg) => {
    if (msg.type() === 'error' && !/never-load/.test(msg.location().url || "")) errors.push('console: ' + msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400 && !/never-load/.test(res.url())) errors.push('HTTP ' + res.status() + ' ' + res.url());
  });

  // External hosts are stubbed so the checks run offline and deterministically.
  const stub = (body, type) => (route) => route.fulfill({ status: 200, contentType: type, headers: { 'Access-Control-Allow-Origin': '*' }, body });
  await page.route('https://api.github.com/**', stub('{"stargazers_count":42}', 'application/json'));
  await page.route('https://api.npmjs.org/**', stub('{"downloads":1234}', 'application/json'));
  await page.route('https://cdn.jsdelivr.net/**/*.css', stub('@font-face{font-family:"Space Grotesk";src:local("Arial")}', 'text/css'));
  await page.route('https://cdn.jsdelivr.net/**/*.js', stub('window.confetti=function(){window.__confetti=(window.__confetti||0)+1}', 'application/javascript'));

  const noOverflow = async (name) => {
    await page.setViewportSize({ width: 360, height: 800 });
    check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), name + ': horizontal overflow at 360px');
    await page.setViewportSize({ width: 1280, height: 800 });
  };
  const shoot = async (name) => {
    if (!SCREENSHOT) return;
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'site-' + name + '.png'), fullPage: true });
    await page.setViewportSize({ width: 375, height: 800 });
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'site-' + name + '-mobile.png'), fullPage: true });
    await page.setViewportSize({ width: 1280, height: 800 });
  };

  // Every page: apt.js loaded, the shared nav marks the current page
  for (const name of SITE_PAGES) {
    await page.goto(baseUrl + '/docs/' + name + '.html', { waitUntil: 'load' });
    check(await page.evaluate(() => typeof window.Apt === 'function' && window.$ === window.Apt), name + ': window.Apt is not defined');
    check((await page.$$('nav a')).length === 6, name + ': nav should have 6 links');
    check((await page.getAttribute('nav a[aria-current]', 'href')) === (name === 'index' ? './' : name + '.html'), name + ': nav does not mark the current page');
  }

  // Theme toggle: dark by default here, flips to light, persists across pages, then back
  const theme = () => page.evaluate(() => document.documentElement.dataset.theme);
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  check((await theme()) === 'dark', 'theme: should default to dark');
  const darkBg = await bg();
  await page.click('#tt');
  await settle(page, () => document.documentElement.dataset.theme === 'light');
  check((await theme()) === 'light', 'theme: toggle did not switch to light');
  await page.waitForTimeout(400);
  check((await bg()) !== darkBg, 'theme: light background not applied');
  await page.goto(baseUrl + '/docs/index.html', { waitUntil: 'load' });
  check((await theme()) === 'light', 'theme: light choice not kept across pages');
  await page.click('#tt');
  await settle(page, () => document.documentElement.dataset.theme === 'dark');
  check((await theme()) === 'dark', 'theme: toggle did not switch back to dark');

  // Footer: README, tests and changelog open in the modal, loaded with $.src() on first click
  await page.route(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(qunit|sinon)@[^/]+\//, (route) =>
    route.fulfill({ path: path.join(ROOT, 'node_modules', route.request().url().replace(/^.*\/npm\/(qunit|sinon)@[^/]+\//, '$1/')) }));
  await page.route('https://badge.fury.io/**', stub('<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/svg+xml'));
  await page.goto(baseUrl + '/docs/index.html', { waitUntil: 'load' });
  check((await text(page, 'footer')).includes('🏈 Array Prototype Touchdown'), 'footer: missing the 🏈 tagline');
  check(await page.evaluate(() => !window.M && !document.querySelector('script[src="modal.js"]')), 'modal: modal.js should not load up front');
  await page.click('footer a[data-m="readme.html"]');
  await settle(page, () => document.querySelector('#md[open] article h2'));
  check(await page.evaluate(() => document.querySelector('#md').open), 'modal: README did not open');
  check((await text(page, '#md article')).includes('MCP Apps quick start'), 'modal: README content missing');
  check((await text(page, '#mt')) === 'README', 'modal: wrong title');
  check(await page.evaluate(() => document.querySelector('#md .mh a').href.endsWith('#readme')), 'modal: new-tab link wrong');
  check(page.url().endsWith('/docs/index.html'), 'modal: the page navigated away');
  await page.click('#md .mh button');
  await settle(page, () => document.querySelector('#md .mb').innerHTML === '');
  check(await page.evaluate(() => !document.querySelector('#md').open && document.querySelector('#md .mb').innerHTML === ''), 'modal: close button did not close and empty it');
  await page.click('footer a[data-m="changelog.html"]');
  await settle(page, () => document.querySelector('#md[open] article h2'));
  check((await text(page, '#md article')).includes('Breaking changes'), 'modal: changelog content missing');
  await page.keyboard.press('Escape');
  check(await page.evaluate(() => !document.querySelector('#md').open), 'modal: Esc did not close it');
  await page.click('footer a[data-m="test/index.html"]');
  check(await page.evaluate(() => document.querySelectorAll('script[src="modal.js"]').length === 1), 'modal: modal.js loaded more than once');
  const suite = page.frameLocator('#md iframe');
  await page.waitForFunction(() => {
    const f = document.querySelector('#md iframe');
    return f && f.contentWindow.__aptResults && f.contentWindow.__aptResults.done;
  }, null, { timeout: 120000 }).catch(() => {});
  const run = await page.evaluate(() => document.querySelector('#md iframe').contentWindow.__aptResults.done);
  check(run && run.failed === 0 && run.passed > 200, 'modal: test suite in the modal did not pass (' + JSON.stringify(run) + ')');
  check((await suite.locator('#qunit-banner').count()) === 1, 'modal: QUnit page not shown');
  if (SCREENSHOT) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'site-modal-tests.png') });
    await page.keyboard.press('Escape');
    await page.click('footer a[data-m="readme.html"]');
    await settle(page, () => document.querySelector('#md[open] article h2'));
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'site-modal-readme.png') });
  }
  await page.unroute(/^https:\/\/cdn\.jsdelivr\.net\/npm\/(qunit|sinon)@[^/]+\//);

  // Home: SVG chart, count-up stats and live page-weight ring
  await page.goto(baseUrl + '/docs/index.html', { waitUntil: 'load' });
  check((await page.$$eval('.ex a', (as) => as.map((x) => x.getAttribute('href')).join())) === 'graphics.html,mcp.html,demos.html', 'home: Explore cards missing or out of order');
  check((await page.$$('#chart rect.bar')).length === 7, 'chart: expected 7 bars');
  await settle(page, () => document.querySelector('#chart').classList.contains('on'));
  check(await page.evaluate(() => document.querySelector('#chart').classList.contains('on')), 'chart: bars not animated in');
  await settle(page, () => [...document.querySelectorAll('.stat b')].every((b) => b.textContent === Number(b.dataset.n).toLocaleString('en-US')));
  check(await page.evaluate(() => [...document.querySelectorAll('.stat b')].every((b) => b.textContent === Number(b.dataset.n).toLocaleString('en-US'))), 'stats: count-up did not reach final values');
  await settle(page, () => parseFloat(document.querySelector('#pw').textContent) > 2);
  const kb = await page.evaluate(() => parseFloat(document.querySelector('#pw').textContent));
  check(kb > 2 && kb < 15, 'page weight: live measurement out of range: ' + kb + ' KB');

  await noOverflow('home');
  await shoot('home');

  // Demos
  await page.goto(baseUrl + '/docs/demos.html', { waitUntil: 'load' });

  // (f) $.ajax rendered demo.json
  await settle(page, () => document.querySelectorAll('#json-list li').length > 0);
  check((await page.$$('#json-list li')).length === 8, 'demo (f): demo.json features not rendered');
  check((await text(page, '#json-status')).includes('Loaded demo.json'), 'demo (f): status not updated');

  // (a) selector + native Array methods
  check((await text(page, '#out-a')) === 'ELDERBERRY, CHERRY, BANANA, APPLE', 'demo (a): wrong filter/map/reverse output');

  // (b) $() creation + append
  check((await text(page, '#created-count')) === '2 items', 'demo (b): initial count wrong');
  await page.click('#add-item');
  check((await text(page, '#created-count')) === '3 items', 'demo (b): append did not add an item');
  check((await text(page, '#created-list li:last-child')).includes('Created with $()'), 'demo (b): created item text missing');

  // (c) several classes at once
  await page.click('#add-classes');
  check((await text(page, '#class-out')) === 'is-active highlight rounded', 'demo (c): addClass with several names failed');
  await page.click('#remove-classes');
  check((await text(page, '#class-out')) === 'is-active', 'demo (c): removeClass with several names failed');

  // (d) css() keeps the other inline styles
  await page.click('#set-colour');
  const style = await text(page, '#css-out');
  check(style.includes('violet') && style.includes('border') && style.includes('padding'), 'demo (d): css() wiped other inline styles: ' + style);

  // (e) on() and off()
  check((await text(page, '#count-out')) === '0', 'demo (e): counter should start at 0');
  await page.click('#count-btn');
  check((await text(page, '#count-out')) === '1', 'demo (e): on() listener did not fire');
  await page.click('#count-toggle');
  await page.click('#count-btn');
  check((await text(page, '#count-out')) === '1', 'demo (e): off() did not detach the listener');
  await page.click('#count-toggle');
  await page.click('#count-btn');
  check((await text(page, '#count-out')) === '2', 'demo (e): on() did not re-attach the listener');

  // (f) live numbers from the GitHub and npm JSON APIs
  await settle(page, () => document.querySelector('#stars').textContent === '42' && document.querySelector('#dl').textContent === '1,234');
  check((await text(page, '#stars')) === '42', 'demo (f): GitHub stars not rendered');
  check((await text(page, '#dl')) === '1,234', 'demo (f): npm downloads not rendered');

  // (g) $.src() loads the external CSS and JS listed in demo.json
  await page.click('#src-btn');
  await settle(page, () => /success/.test(document.querySelector('#src-out').textContent));
  check((await text(page, '#src-out')).startsWith('success'), 'demo (g): $.src() did not report success');
  check(await page.evaluate(() => window.__confetti === 1), 'demo (g): external JS did not run');
  check(await page.evaluate(() => document.body.classList.contains('sg') && [...document.styleSheets].some((x) => /jsdelivr.*\.css/.test(x.href))), 'demo (g): external CSS not applied');

  // (h) $.fn extension
  await page.click('#toggle-btn');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('#toggle-target')).display === 'none'), 'demo (h): $.fn.toggle did not hide the box');
  await page.click('#toggle-btn');
  check(await page.evaluate(() => getComputedStyle(document.querySelector('#toggle-target')).display !== 'none'), 'demo (h): $.fn.toggle did not show the box');

  await noOverflow('demos');
  await shoot('demos');

  // Graphics: SVG playground (namespaced elements via $.fn.attr) and the canvas flow field
  await page.goto(baseUrl + '/docs/graphics.html', { waitUntil: 'load' });
  const nCircles = () => page.evaluate(() => document.querySelectorAll('#svg circle').length);
  check((await nCircles()) === 5, 'graphics: expected 5 starting circles');
  check(await page.evaluate(() => [...document.querySelectorAll('#svg circle')].every((c) => c.namespaceURI === 'http://www.w3.org/2000/svg' && c.getBBox().width > 0)), 'graphics: circles are not rendered SVG elements');
  const box = await page.locator('#svg').boundingBox();
  await page.mouse.click(box.x + 20, box.y + 20);
  check((await nCircles()) === 6, 'graphics: clicking the SVG did not add a circle');
  check((await text(page, '#s-n')) === '6 circles', 'graphics: circle count not updated');
  // Drag the big centre circle (200,150 in a 400x300 viewBox)
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down();
  await page.mouse.move(cx + box.width / 4, cy, { steps: 5 }); await page.mouse.up();
  check(await page.evaluate(() => [...document.querySelectorAll('#svg circle')].some((c) => c.getAttribute('cx') > 280 && c.getAttribute('r') == 60)), 'graphics: dragging did not move the circle');
  check((await nCircles()) === 6, 'graphics: dragging added a circle');
  await page.click('#s-add');
  check((await nCircles()) === 36, 'graphics: Scatter did not add 30 circles');
  const fills = await page.evaluate(() => [...document.querySelectorAll('#svg circle')].map((c) => c.getAttribute('fill')).join());
  await page.click('#s-hue');
  check((await page.evaluate(() => [...document.querySelectorAll('#svg circle')].map((c) => c.getAttribute('fill')).join())) !== fills, 'graphics: Recolor did not change the fills');
  await page.click('#s-pop');
  check(await page.evaluate(() => [...document.querySelectorAll('#svg circle')].every((c) => c.getAttribute('r') >= 15)), 'graphics: Pop small left small circles');
  const [svgFile] = await Promise.all([page.waitForEvent('download'), page.click('#s-dl')]);
  check(svgFile.suggestedFilename() === 'apt-playground.svg', 'graphics: SVG download missing');
  const svgText = fs.readFileSync(await svgFile.path(), 'utf8');
  check(svgText.startsWith('<svg') && svgText.includes('xmlns="http://www.w3.org/2000/svg"') && svgText.includes('<circle'), 'graphics: saved SVG is not a standalone SVG');
  // Canvas: pixels move between frames, the slider and pause work, PNG saves
  const frame = () => page.evaluate(() => { const c = document.querySelector('#cv'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data.reduce((a, v, i) => (a + v * (i % 97)) % 1e9, 0); });
  const f1 = await frame(); await page.waitForTimeout(300);
  check((await frame()) !== f1, 'graphics: canvas is not animating');
  await page.fill('#pc', '1200'); await page.dispatchEvent('#pc', 'input');
  check((await text(page, '#c-n')) === '1200 particles', 'graphics: particle slider did not apply');
  await page.click('#c-go');
  check((await text(page, '#c-go')) === 'Play', 'graphics: pause button label');
  await page.waitForTimeout(100);
  const f2 = await frame(); await page.waitForTimeout(300);
  check((await frame()) === f2, 'graphics: canvas still animating while paused');
  // SVG to canvas: the rasterized playground lands on the canvas
  await page.click('#s-clr');
  check((await nCircles()) === 0, 'graphics: Clear left circles');
  await page.evaluate(() => { const s = document.querySelector('#svg'); s.innerHTML = '<rect width="400" height="300" fill="rgb(255,0,0)"/>'; });
  await page.click('#s-cv');
  await settle(page, () => { const c = document.querySelector('#cv'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[0] > 200 && d[1] < 40; });
  check(await page.evaluate(() => { const c = document.querySelector('#cv'), d = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data; return d[0] > 200 && d[1] < 40; }), 'graphics: Paint into canvas did not draw the SVG');
  const [png] = await Promise.all([page.waitForEvent('download'), page.click('#c-dl')]);
  check(fs.readFileSync(await png.path()).subarray(1, 4).toString() === 'PNG', 'graphics: saved canvas is not a PNG');
  await page.click('#c-go');
  await page.goto(baseUrl + '/docs/graphics.html', { waitUntil: 'load' });
  await page.waitForTimeout(600);
  await shoot('graphics');

  // MCP Apps: the host embeds mcp-app.html and they speak the MCP Apps protocol
  await page.goto(baseUrl + '/docs/mcp.html', { waitUntil: 'load' });
  const app = page.frameLocator('#app');
  await settle(page, () => /tool-result/.test(document.querySelector('#log').textContent));
  const logText = await text(page, '#log');
  for (const m of ['ui/initialize', 'ui/notifications/initialized', 'ui/notifications/tool-input', 'ui/notifications/tool-result', 'ui/notifications/size-changed']) {
    check(logText.includes(m), 'mcp: protocol log is missing ' + m);
  }
  await app.locator('rect').first().waitFor({ timeout: 10000 }).catch(() => null);
  check((await app.locator('rect').count()) === 4, 'mcp: app did not draw 4 bars from the tool result');
  check((await app.locator('#st').textContent()).includes('27× smaller'), 'mcp: app did not show the tool result text');
  check(await page.evaluate(() => parseInt(document.querySelector('#app').style.height, 10) > 150), 'mcp: host did not apply size-changed');
  await page.waitForTimeout(400); // let the iframe finish its height transition
  await app.locator('#gz').click();
  await settle(page, () => /tools\/call/.test(document.querySelector('#log').textContent));
  await page.waitForTimeout(200);
  check((await app.locator('#st').textContent()).includes('minified'), 'mcp: tools/call round trip failed');
  await app.locator('#ask').click();
  await settle(page, () => /Why is apt.js so small/.test(document.querySelector('#chat').textContent));
  check((await text(page, '#chat')).includes('Why is apt.js so small?'), 'mcp: ui/message did not reach the chat');
  check(await app.locator('html[data-theme=light]').count() === 0, 'mcp: app should start in the dark host theme');
  await page.click('#tt');
  await settle(page, () => /host-context-changed/.test(document.querySelector('#log').textContent));
  await page.waitForTimeout(200);
  check(await app.locator('html[data-theme=light]').count() === 1, 'mcp: site theme toggle did not switch the app theme via host-context-changed');
  await noOverflow('mcp');
  await shoot('mcp');
  if (SCREENSHOT) console.log('  screenshots: ' + SCREENSHOT_DIR + '/site-*.png');

  // The single-file template (dist/mcp-app.html: apt.js + $.mcp inlined) in a test host
  await page.goto(baseUrl + '/test/mcp-host.html', { waitUntil: 'load' });
  const tpl = page.frameLocator('#app');
  await tpl.locator('#output:text("hello from the tool")').waitFor({ timeout: 10000 }).catch(() => null);
  const inbound = (method) => page.evaluate((mt) => __log.filter((x) => x[0] === 'in' && x[1].method === mt).map((x) => x[1]), method);
  const init = (await inbound('ui/initialize'))[0];
  check(init && init.params.protocolVersion === '2026-01-26' && init.params.appInfo.name === 'my-mcp-app', 'template: ui/initialize params wrong');
  check((await inbound('ui/notifications/initialized')).length === 1, 'template: no initialized notification');
  check((await tpl.locator('#output').textContent()) === 'hello from the tool', 'template: tool result not shown');
  check((await tpl.locator('#status').textContent()).includes('harness · tool echo'), 'template: host info not shown');
  check((await tpl.locator('html[data-theme=light]').count()) === 1, 'template: host theme not applied');
  check(await page.evaluate(() => __log.some((x) => x[0] === 'in' && x[1].id === 'teardown-1' && x[1].result)), 'template: host request not answered');
  await settle(page, () => __log.some((x) => x[1].method === 'ui/notifications/size-changed'));
  check(await page.evaluate(() => parseInt(document.querySelector('#app').style.height, 10) > 80), 'template: size-changed not sent');
  await tpl.locator('#again').click();
  await tpl.locator('#output:text("called echo")').waitFor({ timeout: 5000 }).catch(() => null);
  check((await tpl.locator('#output').textContent()) === 'called echo {"q":"x"}', 'template: callTool round trip failed');
  await tpl.locator('#tell').click();
  await settle(page, () => __log.some((x) => x[1].method === 'ui/message'));
  const msg = (await inbound('ui/message'))[0];
  check(msg && msg.params.role === 'user' && msg.params.content[0].text.includes('called echo'), 'template: ui/message not sent');

  await page.close();
  return { checks, failures, errors };
}

async function main() {
  const server = await serve();
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  const launchOptions = { headless: true };
  if (process.env.CHROMIUM_PATH) launchOptions.executablePath = process.env.CHROMIUM_PATH;

  let browser;
  let exitCode = 0;
  try {
    browser = await chromium.launch(launchOptions);
    for (const pagePath of PAGES) {
      const r = await runPage(browser, baseUrl, pagePath);
      const label = pagePath.includes('index-min') ? 'min (dist/apt.min.js)' : 'src';
      console.log('\n' + label + ': ' + r.passed + ' passed, ' + r.failed + ' failed (' + r.total + ' assertions)');
      for (const f of r.failures) console.log('  FAIL ' + f);
      for (const e of r.errors) console.log('  ERROR ' + e);
      if (r.failed > 0 || r.errors.length > 0 || r.total === 0) exitCode = 1;
    }

    const d = await checkDocsPage(browser, baseUrl);
    console.log('\nsite + MCP template (home, demos, graphics, MCP Apps, dist/mcp-app.html): ' + (d.checks - d.failures.length) + ' passed, ' + d.failures.length + ' failed (' + d.checks + ' checks)');
    for (const f of d.failures) console.log('  FAIL ' + f);
    for (const e of d.errors) console.log('  ERROR ' + e);
    if (d.failures.length > 0 || d.errors.length > 0) exitCode = 1;
  } catch (err) {
    console.error(err);
    exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.close();
  }
  process.exitCode = exitCode;
}

main();
