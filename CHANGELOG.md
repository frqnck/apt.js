# Changelog

## 2.0.0

Apt.js 2.0 targets modern browsers. Internet Explorer (11 and below) is no longer supported; use the 0.1.x releases for old browsers.

### MCP Apps

Apt.js is now positioned as the smallest way to write an MCP App with no bundler.

- New `src/extra/apt-mcp.js` / `dist/apt-mcp.min.js` (0.8 KB gzipped): `$.mcp(appInfo)` speaks the MCP Apps protocol (`2026-01-26`) over `postMessage`: the `ui/initialize` handshake, tool input and results, `callTool`, `message`, `openLink`, host requests such as `ui/resource-teardown` (a handler that throws or rejects is answered with a JSON-RPC internal error), theme changes (`<html data-theme>`) and automatic `size-changed` reports.
- New `dist/mcp-app.html`: a single-file MCP App template with apt.js and `$.mcp` inlined.
- New `examples/node-server`: a minimal Node MCP server that serves the template as a `ui://` resource.

### Modern packaging

- ES modules: `dist/apt.mjs` (`import $ from 'apt.js'`) and `dist/apt-mcp.mjs` (`import mcp from 'apt.js/mcp'`), wired through `package.json` `exports`.
- TypeScript types in `types/`.
- `$.ajax(url)` with no callback returns an awaitable request: it resolves with the response text and rejects with the XHR on an HTTP error.
- `$.src(...files)` with no callback returns a promise that resolves to `true` when every file loaded, `false` otherwise; `.src()` on it chains another load.
- The build keeps the README's inline snippet and sizes in step with `dist/`.

### Breaking changes

- Dropped IE-only code paths: `$.legacy`, `attachEvent`/`detachEvent` fallbacks, and the IE `onreadystatechange` loader in `$.src()`.
- Removed `src/extra/apt-shims.js` and `dist/apt-shims.min.js` (ES5 shims). Use a polyfill if you need them.
- The build is now `npm run build` (Grunt and `build-dist.sh` are removed). `dist/` is still committed.
- Tests run with `npm test` (Playwright + headless Chromium) instead of Grunt/QUnit-on-CDN.

### Bug fixes

- `$.src()`: each file now gets the right element type. Previously, in a single call mixing CSS and JS files, every file took the type of the first one.
- `addClass()` / `removeClass()`: accept several space-separated class names.
- `css()`: sets the property with `style.setProperty()`, so other inline styles are no longer wiped out.
- `$(fn)`: while the document is loading, the function runs on `DOMContentLoaded` instead of being evaluated from a string with `setTimeout`. This works with closures and Content Security Policy.

### Other

- `dist/apt.min.js` is smaller than 0.1.3 despite the new promise support (2724 to 2300 bytes raw, 1395 to 1125 bytes gzip).
- `dist/apt-utils.min.js` is rebuilt with the 2.0.0 banner.
- GitHub Actions CI runs the build, checks that `dist/` is up to date, and runs the tests.
