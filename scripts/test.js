#!/usr/bin/env node
// Runs the QUnit suites (src and dist) in headless Chromium through Playwright.
// Serves the repository root over a tiny static HTTP server.
'use strict';

const http = require('http');
const fs = require('fs');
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
