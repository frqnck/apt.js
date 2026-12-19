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
const PAGES = ['/test/index.html', '/test/index-min.html'];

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

const DOCS_PAGE = '/docs/index.html';
const SCREENSHOT = process.env.SCREENSHOT === '1';
const SCREENSHOT_DIR = process.env.SCREENSHOT_DIR || os.tmpdir();

// Opens docs/index.html and checks that the page runs cleanly and every demo works.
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

  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  page.on('pageerror', (err) => errors.push('uncaught: ' + err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push('console: ' + msg.text());
  });
  page.on('response', (res) => {
    if (res.status() >= 400) errors.push('HTTP ' + res.status() + ' ' + res.url());
  });

  // External hosts are stubbed so the checks run offline and deterministically.
  const stub = (body, type) => (route) => route.fulfill({ status: 200, contentType: type, headers: { 'Access-Control-Allow-Origin': '*' }, body });
  await page.route('https://api.github.com/**', stub('{"stargazers_count":42}', 'application/json'));
  await page.route('https://api.npmjs.org/**', stub('{"downloads":1234}', 'application/json'));
  await page.route('https://cdn.jsdelivr.net/**/*.css', stub('@font-face{font-family:"Space Grotesk";src:local("Arial")}', 'text/css'));
  await page.route('https://cdn.jsdelivr.net/**/*.js', stub('window.confetti=function(){window.__confetti=(window.__confetti||0)+1}', 'application/javascript'));

  await page.goto(baseUrl + DOCS_PAGE, { waitUntil: 'load' });
  check(await page.evaluate(() => typeof window.Apt === 'function' && window.$ === window.Apt), 'window.Apt is not defined');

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

  // Page weight: the HTML plus apt.min.js on disk stay under the 15 KB budget
  const onDisk = ['index.html', 'apt.min.js'].reduce((s, f) => s + fs.statSync(path.join(ROOT, 'docs', f)).size, 0);
  check(onDisk < 15 * 1024, 'budget: docs/index.html + apt.min.js is ' + onDisk + ' bytes, over 15 KB');

  // SVG chart, count-up stats and live page-weight ring
  check((await page.$$('#chart rect.bar')).length === 6, 'chart: expected 6 bars');
  check(await page.evaluate(() => document.querySelector('#chart').classList.contains('on')), 'chart: bars not animated in');
  await settle(page, () => [...document.querySelectorAll('.stat b')].every((b) => b.textContent === Number(b.dataset.n).toLocaleString('en-US')));
  check(await page.evaluate(() => [...document.querySelectorAll('.stat b')].every((b) => b.textContent === Number(b.dataset.n).toLocaleString('en-US'))), 'stats: count-up did not reach final values');
  await settle(page, () => parseFloat(document.querySelector('#pw').textContent) > 2);
  const kb = await page.evaluate(() => parseFloat(document.querySelector('#pw').textContent));
  check(kb > 2 && kb < 15, 'page weight: live measurement out of range: ' + kb + ' KB');

  // No horizontal overflow on a narrow phone
  await page.setViewportSize({ width: 360, height: 800 });
  check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'layout: horizontal overflow at 360px');

  if (SCREENSHOT) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 800 });
    const desktop = path.join(SCREENSHOT_DIR, 'site.png');
    await page.screenshot({ path: desktop, fullPage: true });
    await page.setViewportSize({ width: 375, height: 800 });
    const mobile = path.join(SCREENSHOT_DIR, 'site-mobile.png');
    await page.screenshot({ path: mobile, fullPage: true });
    console.log('  screenshots: ' + desktop + ', ' + mobile);
  }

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
    console.log('\ndocs/index.html (demos): ' + (d.checks - d.failures.length) + ' passed, ' + d.failures.length + ' failed (' + d.checks + ' checks)');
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
