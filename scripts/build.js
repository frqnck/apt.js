#!/usr/bin/env node
// Builds dist/ from src/: apt.js, apt.min.js, apt.mjs, apt-utils.min.js, apt-mcp.min.js,
// apt-mcp.mjs and the single-file MCP App template mcp-app.html.
// Also copies dist/apt.min.js to docs/ and builds the multi-page site in docs/ from site/:
// nav and footer injected, sizes injected, CSS and inline scripts minified.
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { minify } = require('terser');

const ROOT = path.join(__dirname, '..');
const pkg = require(path.join(ROOT, 'package.json'));
const BANNER = '/*! apt.js v' + pkg.version + ' | ' + pkg.license + ' License | github.com/frqnck/apt.js */';

// Modules concatenated (in order) into the AMD-style wrapper of src/_amd.js.
const MODULES = ['apt-core', 'apt-ajax', 'apt-event', 'apt-dom', 'apt-src'];

const DOCS_LIB = 'docs/apt.min.js';
const SIZE_START = '<!-- size:start -->';
const SIZE_END = '<!-- size:end -->';

const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const write = (f, s) => fs.writeFileSync(path.join(ROOT, f), s);
const gzipSize = (s) => zlib.gzipSync(s, { level: 9 }).length;
const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// Replaces the delimited size region of docs/index.html. Idempotent: the same
// sizes always produce the same file.
function injectSizes(html, raw, gz) {
  const start = html.indexOf(SIZE_START);
  const end = html.indexOf(SIZE_END);
  if (start < 0 || end < start) throw new Error('site/index.html: missing size placeholder');
  const block =
    SIZE_START +
    '<div class="card stat"><b data-n="' + raw + '">' + thousands(raw) + '</b><span>bytes minified</span></div>' +
    '<div class="card stat"><b id="gz" data-n="' + gz + '">' + thousands(gz) + '</b><span>bytes gzipped</span></div>' +
    SIZE_END;
  return html.slice(0, start) + block + html.slice(end + SIZE_END.length);
}

// Drop the leading "//" header comments and blank lines of a module.
function stripHeader(src) {
  const lines = src.split('\n');
  while (lines.length && (lines[0].trim() === '' || /^\/\//.test(lines[0]))) lines.shift();
  return lines.join('\n').replace(/\s+$/, '');
}

// apt-core.js is wrapped in its own IIFE, which is supplied by _amd.js instead.
function unwrapCore(src) {
  const open = /^!function \(a, p, t, \$\) \{\n/;
  const close = /\n\}\(\[\], 'prototype', document\);$/;
  if (!open.test(src) || !close.test(src)) throw new Error('apt-core.js: unexpected wrapper');
  return src.replace(open, '').replace(close, '');
}

function buildBody() {
  return MODULES.map((name) => {
    const src = stripHeader(read('src/' + name + '.js'));
    return name === 'apt-core' ? unwrapCore(src) : src;
  }).join('\n\n');
}

async function minified(code, banner = BANNER, module = false) {
  const result = await minify(code, {
    compress: true,
    mangle: true,
    module,
    format: { comments: false },
  });
  if (result.error) throw result.error;
  return banner + '\n' + result.code + '\n';
}

const banner = (name) => BANNER.replace('apt.js v', name + ' v');

async function main() {
  const body = buildBody();
  const wrapper = read('src/_amd.js');
  // Use a replacer function so "$" sequences in the source are not interpreted.
  const apt = (BANNER + '\n' + wrapper.replace('{APT_SRC}', () => body)).replace(/\s+$/, '') + '\n';
  write('dist/apt.js', apt);

  const mcp = read('src/extra/apt-mcp.js');
  const outputs = [
    ['dist/apt.min.js', await minified(apt)],
    ['dist/apt-utils.min.js', await minified(read('src/extra/apt-utils.js'), banner('apt-utils.js'))],
    ['dist/apt-mcp.min.js', await minified(mcp, banner('apt-mcp.js'))],
    // ES modules: the same code, with Apt as the default export (also set on globalThis,
    // so classic plugins keep working), and $.mcp from apt.js/mcp.
    ['dist/apt.mjs', await minified('var Apt;\n' + apt + '\nglobalThis.Apt = Apt;\nexport default Apt;\nexport { Apt as $ };', BANNER, true)],
    ['dist/apt-mcp.mjs', await minified("import Apt from './apt.mjs';\n" + mcp + '\nexport default Apt.mcp;', banner('apt-mcp.js'), true)],
  ];

  console.log('file                      raw   gzip');
  console.log('dist/apt.js          ' + pad(apt.length) + pad(gzipSize(apt)));
  for (const [file, code] of outputs) {
    write(file, code);
    console.log(file.padEnd(22) + pad(code.length) + pad(gzipSize(code)));
  }

  // The single-file MCP App template, with apt.js and $.mcp inlined.
  const strip = (code) => code.replace(/^\/\*!.*\*\/\n/, '').trim();
  const template = read('src/template/mcp-app.html')
    .replace('<!-- inline:apt -->', () => '<script>/* apt.js ' + pkg.version + ' (MIT) */' + strip(outputs[0][1]) + '</script>')
    .replace('<!-- inline:mcp -->', () => '<script>/* apt-mcp.js ' + pkg.version + ' (MIT) */' + strip(outputs[2][1]) + '</script>');
  write('dist/mcp-app.html', template);
  console.log('dist/mcp-app.html'.padEnd(22) + pad(template.length) + pad(gzipSize(template)));

  // The README carries the inline snippet and the gzipped sizes: keep them in step.
  const kb = (code) => (gzipSize(code) / 1024).toFixed(1) + ' KB gzipped';
  write('README.md', read('README.md')
    .replace(/<!-- snippet:start -->[\s\S]*?<!-- snippet:end -->/, () =>
      '<!-- snippet:start -->\n```html\n<script>\n' + outputs[0][1].trim() + '\n</script>\n```\n<!-- snippet:end -->')
    .replace(/(<!-- size:apt -->)[^<]*/, (m, a) => a + kb(outputs[0][1]))
    .replace(/(<!-- size:mcp -->)[^<]*/, (m, a) => a + kb(outputs[2][1])));

  // The in-browser test pages, published under docs/test/. GitHub Pages serves the
  // repository as it is (no node_modules), so QUnit and Sinon come from jsDelivr, pinned
  // to the installed versions, and the tests, sources and dist/ from the repository root.
  fs.mkdirSync(path.join(ROOT, 'docs/test'), { recursive: true });
  const version = (m) => require(path.join(ROOT, 'node_modules', m, 'package.json')).version;
  for (const page of ['index.html', 'index-min.html']) {
    write('docs/test/' + page, '<!-- Generated from test/' + page + ' by npm run build. -->\n' + read('test/' + page)
      .replace(/\.\.\/node_modules\/(qunit|sinon)\//g, (m, name) => 'https://cdn.jsdelivr.net/npm/' + name + '@' + version(name) + '/')
      .replace(/(src|href)="\.\.\/(src|dist)\//g, '$1="../../$2/')
      .replace(/(src|href)="\.\//g, '$1="../../test/'));
  }

  // The site ships its own copies of the minified library and plugin, and shows the size.
  write('docs/apt-mcp.min.js', outputs[2][1]);
  const lib = outputs[0][1];
  write(DOCS_LIB, lib);
  await buildSite(lib);
}

// The site's pages: source in site/, minified output in docs/. Each page with the
// files it loads straight away (stylesheet, library, data, embedded app) must stay
// under the 15 KB budget.
const SITE_PAGES = [
  ['index', 'Home', ['site.css', 'apt.min.js']],
  ['demos', 'Demos', ['site.css', 'apt.min.js', 'demo.json']],
  ['graphics', 'Graphics', ['site.css', 'apt.min.js']],
  ['mcp', 'MCP Apps', ['site.css', 'apt.min.js', 'mcp-app.html', 'apt-mcp.min.js']],
  ['mcp-app', null, ['apt.min.js', 'apt-mcp.min.js']],
];
const BUDGET = 15 * 1024;

const nav = (current) => '<nav><div><a href="./"><svg width="24" height="24" viewBox="0 0 72 72" aria-hidden="true">' +
  '<defs><linearGradient id="lg" x2="1" y2="1"><stop stop-color="#8b5cf6"/><stop offset="1" stop-color="#22d3ee"/></linearGradient></defs>' +
  '<rect width="72" height="72" rx="18" fill="url(#lg)"/><path d="M21 52l15-32 15 32M27 41h18" stroke="#0b0d17" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>apt.js</a>' +
  SITE_PAGES.filter((p) => p[1]).map(([name, label]) =>
    '<a href="' + (name === 'index' ? './' : name + '.html') + '"' + (name === current ? ' aria-current="page"' : '') + '>' + label + '</a>').join('') +
  '<a href="https://github.com/frqnck/apt.js">GitHub</a>' +
  '<button id="tt" aria-label="Toggle light theme"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">' +
  '<g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/></g>' +
  '<path class="moon" d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg></button></div></nav>';

// Runs in <head> before first paint: applies the saved theme (or the system preference),
// and flips it when the nav toggle is clicked, with a view transition where supported.
// Pages hear about the change through a 'theme' event on window.
const THEME_SCRIPT = `<script>
{
  const d = document.documentElement;
  let saved;
  try { saved = localStorage.theme } catch (e) {}
  d.dataset.theme = saved || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  addEventListener('click', e => {
    // README, tests, changelog: open in the modal, loaded with $.src() on first use
    const m = e.target.closest('[data-m]');
    if (m && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      window.M ? M(m) : $.src('modal.js').then(() => M(m));
    }
    if (!e.target.closest('#tt')) return;
    const t = d.dataset.theme == 'light' ? 'dark' : 'light',
      flip = () => { d.dataset.theme = t; };
    document.startViewTransition ? document.startViewTransition(flip) : flip();
    try { localStorage.theme = t } catch (e) {}
    dispatchEvent(new CustomEvent('theme', { detail: t }));
  });
}
</script>`;

const GH = 'https://github.com/frqnck/apt.js';
// The README, test and changelog links open in the site's modal (site/modal.js); their
// hrefs stay the fallback for a new tab or no JavaScript.
const FOOTER = '<footer><span>apt.js ' + pkg.version + ' · 🏈 Array Prototype Touchdown · MIT · © 2009–2026 Franck Cassedanne</span>' +
  '<span><a data-m="readme.html" href="' + GH + '#readme">README</a> · ' +
  '<a data-m="test/index.html" href="test/index.html">Test in your browser</a> · ' +
  '<a data-m="changelog.html" href="' + GH + '/blob/master/CHANGELOG.md">Changelog</a></span></footer>';

// Renders a Markdown file of the repository to an HTML fragment for the modal: GitHub
// emoji shortcodes become emoji, repository-relative links point at GitHub, and links
// leave the site in a new tab.
const EMOJI = { rocket: '🚀', football: '🏈', arrow_forward: '▶️' };
function markdownFragment(file) {
  const { marked } = require('marked');
  return marked.parse(read(file).replace(/:([a-z_]+):/g, (m, k) => EMOJI[k] || m))
    .replace(/href="(?!https?:|#|mailto:)([^"]+)"/g, (m, url) => 'href="' + GH + '/blob/master/' + url + '"')
    .replace(/<a href="http/g, '<a target="_blank" rel="noopener" href="http');
}

async function buildSite(lib) {
  write('docs/site.css', minifyCss(read('site/site.css')) + '\n');
  // Loaded on demand, so outside the page budgets
  write('docs/modal.js', (await minified(read('site/modal.js'), '/*! apt.js site modal | MIT */')));
  write('docs/readme.html', markdownFragment('README.md'));
  write('docs/changelog.html', markdownFragment('CHANGELOG.md'));
  const pages = {};
  for (const [name] of SITE_PAGES) {
    const src = read('site/' + name + '.html');
    // Pages with the shared nav get the theme script; the embedded MCP app themes itself.
    let html = src
      .replace(/<!-- nav:(\w+) -->/, (m, current) => nav(current))
      .replace('<!-- footer -->', FOOTER)
      .replace('</head>', (m) => (src.includes('<!-- nav:') ? THEME_SCRIPT : '') + m);
    if (name === 'index') html = injectSizes(html, lib.length, gzipSize(lib));
    pages[name] = await minifyPage(html);
    write('docs/' + name + '.html', pages[name]);
  }
  console.log('\nsite page              page  + loads = total   (budget 15,360)');
  for (const [name, , loads] of SITE_PAGES) {
    const own = pages[name].length;
    const total = loads.reduce((sum, f) => sum + fs.statSync(path.join(ROOT, 'docs', f)).size, own);
    console.log(('docs/' + name + '.html').padEnd(22) + pad(own) + pad(total - own) + pad(total));
    if (total >= BUDGET) throw new Error('docs/' + name + '.html is over the 15 KB budget');
  }
}

function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/:\s+/g, ':')
    .replace(/;}/g, '}');
}

// Minifies the site page: inline <script> with terser, <style> by collapsing
// whitespace, then drops HTML comments and whitespace between tags.
async function minifyPage(html) {
  const scripts = [];
  html = html.replace(/<script>([\s\S]*?)<\/script>/g, (m, code) => {
    scripts.push(code);
    return '<script>@@' + (scripts.length - 1) + '@@</script>';
  });
  for (let i = 0; i < scripts.length; i++) {
    const r = await minify(scripts[i], { compress: true, mangle: true, format: { comments: false } });
    html = html.replace('@@' + i + '@@', () => r.code);
  }
  html = html.replace(/<style>([\s\S]*?)<\/style>/, (m, css) => '<style>' + minifyCss(css) + '</style>');
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim() + '\n';
}

function pad(n) {
  return String(n).padStart(7);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
