# Unit Testing

## Install and run tests

```sh
$ npm install
$ npm test
```

`npm test` runs the QUnit suites in headless Chromium (via Playwright) twice: once against the sources in `src/` (`test/index.html`) and once against the built `dist/apt.min.js` (`test/index-min.html`). It exits with a non-zero status if any assertion fails.

Playwright needs a Chromium binary. Either run `npx playwright install chromium`, or set `CHROMIUM_PATH` to an existing Chrome/Chromium executable:

```sh
$ CHROMIUM_PATH=/path/to/chrome npm test
```

QUnit and sinon are loaded from `node_modules`. The test pages are served by a small static server started by `scripts/test.js`, so the fixtures in `test/fixtures/` are fetched over HTTP.

## Writing tests

Suites live in `test/suites/`. Each `*.js` file is loaded by both test pages; the `if(from_src)` guards load the source files only when testing `src/`. `apt-mcp.js` loads `fixtures/mcp-view.html` in an iframe (sources or `?min` builds) and plays the MCP Apps host from the test page.

## Building dist files

The `dist/` files used by `test/index-min.html` are built with:

```sh
$ npm run build
```
