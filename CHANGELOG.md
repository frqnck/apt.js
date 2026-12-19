# Changelog

## 2.0.0

Apt.js 2.0 targets modern browsers. Internet Explorer (11 and below) is no longer supported; use the 0.1.x releases for old browsers.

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

- `dist/apt.min.js` is smaller (2724 to 2088 bytes raw, 1395 to 1043 bytes gzip).
- `dist/apt-utils.min.js` is rebuilt with the 2.0.0 banner.
- GitHub Actions CI runs the build, checks that `dist/` is up to date, and runs the tests.
