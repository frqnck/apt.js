#!/usr/bin/env node
// Builds dist/apt.js, dist/apt.min.js and dist/apt-utils.min.js from src/.
// Also copies dist/apt.min.js to docs/ and builds docs/index.html from site/index.html:
// sizes injected, inline script and style minified, whitespace between tags removed.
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
const DOCS_INDEX = 'docs/index.html';
const SITE_INDEX = 'site/index.html';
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
  if (start < 0 || end < start) throw new Error(DOCS_INDEX + ': missing size placeholder');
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

async function minified(code) {
  const result = await minify(code, {
    compress: true,
    mangle: true,
    format: { comments: false },
  });
  if (result.error) throw result.error;
  return BANNER + '\n' + result.code + '\n';
}

async function main() {
  const body = buildBody();
  const wrapper = read('src/_amd.js');
  // Use a replacer function so "$" sequences in the source are not interpreted.
  const apt = (BANNER + '\n' + wrapper.replace('{APT_SRC}', () => body)).replace(/\s+$/, '') + '\n';
  write('dist/apt.js', apt);

  const outputs = [
    ['dist/apt.min.js', await minified(apt)],
    ['dist/apt-utils.min.js', await minified(read('src/extra/apt-utils.js'))],
  ];

  console.log('file                      raw   gzip');
  console.log('dist/apt.js          ' + pad(apt.length) + pad(gzipSize(apt)));
  for (const [file, code] of outputs) {
    write(file, code);
    console.log(file.padEnd(22) + pad(code.length) + pad(gzipSize(code)));
  }

  // The site ships its own copy of the minified library and shows its size.
  const lib = outputs[0][1];
  write(DOCS_LIB, lib);
  const page = await minifyPage(injectSizes(read(SITE_INDEX), lib.length, gzipSize(lib)));
  write(DOCS_INDEX, page);
  console.log(DOCS_INDEX.padEnd(22) + pad(page.length) + pad(gzipSize(page)));
  // demo.json is fetched on load, so it counts too.
  const total = page.length + lib.length + read('docs/demo.json').length;
  console.log('page budget: ' + thousands(total) + ' of 15,360 bytes (index.html + apt.min.js + demo.json)');
  if (total >= 15 * 1024) throw new Error('docs/ page is over the 15 KB budget');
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
  html = html.replace(/<style>([\s\S]*?)<\/style>/, (m, css) => '<style>' + css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s*\n\s*/g, '')
    .replace(/\s*([{};,])\s*/g, '$1')
    .replace(/;}/g, '}') + '</style>');
  return html.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').trim() + '\n';
}

function pad(n) {
  return String(n).padStart(7);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
