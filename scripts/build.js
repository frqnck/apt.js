#!/usr/bin/env node
// Builds dist/apt.js, dist/apt.min.js and dist/apt-utils.min.js from src/.
// Also copies dist/apt.min.js to docs/ and writes its sizes into docs/index.html.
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
    '<span class="badge">' + thousands(raw) + ' B minified</span>' +
    '<span class="badge">' + thousands(gz) + ' B gzip</span>' +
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
  write(DOCS_INDEX, injectSizes(read(DOCS_INDEX), lib.length, gzipSize(lib)));
  console.log('docs/apt.min.js and docs/index.html sizes updated');
}

function pad(n) {
  return String(n).padStart(7);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
