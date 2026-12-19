# :rocket: Apt.js: the smallest way to write an MCP App with no bundler
[![npm version](https://badge.fury.io/js/apt.js.svg)](https://badge.fury.io/js/apt.js)

### :arrow_forward: [Live site](https://frqnck.github.io/apt.js/docs/) · [Demos](https://frqnck.github.io/apt.js/docs/demos.html) · [Canvas & SVG](https://frqnck.github.io/apt.js/docs/graphics.html) · [MCP Apps example](https://frqnck.github.io/apt.js/docs/mcp.html)

An [MCP App](https://github.com/modelcontextprotocol/ext-apps) is a small HTML page that an MCP server hands to a chat host (Claude, ChatGPT, VS Code…), which renders it in a sandboxed iframe next to a tool's result. Apt.js lets you write that page as **one HTML file, by hand, with no build step**:

- **`apt.min.js`** (<!-- size:apt -->1.1 KB gzipped<!-- /size -->): DOM selection and changes, events, a promise-friendly `$.ajax`, and a CSS/JS loader.
- **`apt-mcp.min.js`** (<!-- size:mcp -->0.8 KB gzipped<!-- /size -->): `$.mcp()`, a client for the MCP Apps protocol (`2026-01-26`): the handshake, tool input and results, calling tools, posting messages, opening links, theme changes and auto-resize.
- **`dist/mcp-app.html`**: a ready-to-edit single-file app with both inlined (about 7 KB). A server written in any language can return it as a string.

For comparison, the official `@modelcontextprotocol/ext-apps` view SDK is about 12 KB gzipped plus its dependencies (70 KB gzipped as its self-contained bundle).

## When not to use apt.js

Be honest with yourself about the size of what you are building:

- **A complex app** (lots of state, many views, forms, charts): use the official [`@modelcontextprotocol/ext-apps`](https://www.npmjs.com/package/@modelcontextprotocol/ext-apps) SDK with React, Svelte or Vue and a bundler. You get schema validation, older protocol versions, display modes, streaming tool input and a tested host bridge. `$.mcp()` covers the core protocol only, and you will have to follow spec changes yourself.
- **A general web page**: modern browsers already give you `querySelectorAll`, `fetch`, `classList` and `addEventListener`. Plain JavaScript is fine; apt.js only makes it shorter.

Apt.js fits the gap between the two: a small view for a tool result, written in minutes, served by a Python, Go or Node server that has no JavaScript toolchain.

## MCP Apps quick start

1. Copy [`dist/mcp-app.html`](dist/mcp-app.html) (or `node_modules/apt.js/dist/mcp-app.html`) and edit the markup and the script at the bottom.
2. Serve it from your MCP server as a `ui://` resource with the MIME type `text/html;profile=mcp-app`, and point your tool at it with `_meta.ui.resourceUri`. See [`examples/node-server`](examples/node-server) for a complete Node server in 30 lines.
3. Call the tool from an MCP Apps host: the host renders the page and sends it the tool's input and result.

The app side, inside the page:

```html
<script>/* apt.min.js + apt-mcp.min.js, inlined */</script>
<pre id="out">Waiting for the host…</pre>
<button id="again">Run again</button>
<script>
  var app = $.mcp({ name: 'my-app', version: '1.0.0' });

  app.on('ui/notifications/tool-result', function (result) {
    $('#out').html(JSON.stringify(result.structuredContent, null, 2));
  });

  $('#again').on('click', function () {
    app.callTool('echo', { text: 'again' }).then(function (result) {
      $('#out').html(result.content[0].text);
    });
  });

  app.ready.then(function (init) { console.log('connected to', init.hostInfo.name) });
</script>
```

| `$.mcp(appInfo, capabilities?)` returns | |
|---|---|
| `app.ready` | Promise of the host's `ui/initialize` result (host info, capabilities, context). |
| `app.context` | The host context, kept up to date. Its theme is applied as `<html data-theme="light\|dark">`. |
| `app.on(method, fn)` | Handles a host notification (`ui/notifications/tool-input`, `tool-result`, `tool-cancelled`…) or request (`ui/resource-teardown`); a request's reply is `fn`'s return value or promise. Chainable. |
| `app.callTool(name, args)` | `tools/call` through the host. Returns a promise of the tool result. |
| `app.message(text)` | `ui/message`: adds a user message to the conversation. |
| `app.openLink(url)` | `ui/open-link`: asks the host to open a URL. |
| `app.request(method, params)` / `app.notify(method, params)` | Any other JSON-RPC request or notification. |

The page also reports its height to the host (`ui/notifications/size-changed`) whenever it changes.

## Modern packaging

```sh
npm install apt.js
```

```js
import $ from 'apt.js';           // ES module; also sets globalThis.Apt
import mcp from 'apt.js/mcp';     // the $.mcp client

const text = await $.ajax('/data.json');            // no callback: awaitable, rejects on HTTP errors
const ok = await $.src('theme.css', 'chart.js');    // no callback: resolves true when all files loaded
```

TypeScript types ship in `types/`. Classic `<script>` tags, the inline snippet below and the callback forms of `$.ajax(url, fn)` and `$.src(..., fn)` work as before.

## Installation

> Apt.js 2.0 targets modern browsers and no longer supports Internet Explorer (IE 11 and below). For older browsers use the 0.1.x releases.

Embed `dist/apt.min.js` in the `<head>` of your page, below your CSS, or load it however you like. You can copy and paste this block:

<!-- snippet:start -->
```html
<script>
/*! apt.js v2.0.0 | MIT License | github.com/frqnck/apt.js */
!function(n,t,e,i){function r(t,r,s,c){for(s=t&&t.nodeType?[t]:""+t===t?/</.test(t)?((c=e.createElement(r||"Ap")).innerHTML=t,c.children):(r&&i(r)[0]||e).querySelectorAll(t):t||n,c=s.length;c--;n.unshift.call(this,s[c]));}i=function(n,t){return/^f/.test(typeof n)?"loading"===e.readyState?e.addEventListener("DOMContentLoaded",n):n():new r(n,t)},r[t]=i[t]=i.fn=Array[t].slice(0),i.fn.each=function(t,e){return n.forEach.call(this,t,e),this},i.type=function(n){return n instanceof i?"$":{}.toString.call(n).match(/\s([a-zA-Z]+)/)[1]},Apt=i,i.w=window,i.d=e,void 0===i.w.$&&(i.w.$=i),Apt.ajax=function(n,t,e,i,r){return i=new XMLHttpRequest,t||e||(r=new Promise(function(n,e){t=function(t,i,r){i?n(t):e(r)}}),i.then=r.then.bind(r)),i.open(e&&e.toUpperCase()||"GET",n),i.onloadend=function(n,e){i.parse=JSON.parse.bind(0,n=i.response),e=i.status,t&&t(n,!e||e>199&&e<400,i)},e||i.send(),i},function(n){n.fn.on=function(n,t){return this.each(function(e){e.addEventListener(n,t,!1)})},n.fn.off=function(n,t){return this.each(function(e){e.removeEventListener(n,t,!1)})}}(Apt),function(n){n.fn.html=function(n){return 0 in arguments?this.each(function(t){t.innerHTML=n}):0 in this?this[0].innerHTML:""},n.fn.addClass=function(n){return this.each(function(t){t.classList.add.apply(t.classList,n.split(/\s+/).filter(Boolean))})},n.fn.removeClass=function(n){return this.each(function(t){t.classList.remove.apply(t.classList,n.split(/\s+/).filter(Boolean))})},n.fn.css=function(n,t){return this.each(function(e){e.style.setProperty(n,t)})},n.fn.append=function(t){return t="$"==n.type(t)?t[0]:t,this.each(function(n){n.appendChild(t)})}}(Apt),function(n){n.src=function(){var t=arguments,e=t.length,i=t[e-1],r=i.call,s=document,c=[];r&&e--;var o=r?0:new Promise(function(n){i=n,r=1});o&&(o.src=function(){return n.src.apply(n,arguments)});for(var a=function(n){this.success="error"!==n.type,r&&! --e&&i(c.every(function(n){return n.success}))},f=0;f<e;f++){var u=t[f],l=u.indexOf(".css")>-1?"link":"script",p={link:{rel:"stylesheet",href:u},script:{type:"text/javascript",src:u,async:!0}};for(var h in c[f]=s.createElement(l),p[l])c[f][h]=p[l][h];c[f].onload=c[f].onerror=a,s.head.appendChild(c[f])}return o||this}}(Apt)}([],"prototype",document);
</script>
```
<!-- snippet:end -->

Or source it from the unpkg CDN:
```
<script src="https://unpkg.com/apt.js/dist/apt.min.js"></script>
```

> Apt.js started in 2009 at Info.com, where it kept page payloads to a few KBs with non-blocking loading. **Apt** stands for "Array Prototype Touchdown" :football:

## Usage
```html
<script> // (below $ === Apt)
  $(function(){ // wait for the DOM to ready

    // Apply a native JavaScript method to a collection. 
    $('ul li').push($('<li class="bar"/>')[0]);

    // Load some files asynchronously then run a callback
    $.src('my.css', 'my.js', function(success){});
    // ...or, without a callback, await it
    $.src('my.css', 'my.js').then(function(success){});

    // Extend/add a new method using `Apt.fn`
    $.fn.toggle = function () {
      return this.each(function (e) {
        e.style.display=e.style.display=='none'?'':'none';
      })
    }
  
  // then use as follow..
  $('ul li.bar').toggle();
});
</script>
```

Above we use the shorthand `$` to invoke `Apt`. Apt does not provide jQuery-like boilerplate methods, but rather exposes the [native JavaScript Array methods](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array) to keep the code base light, speedy and portable.

### Canvas and SVG

### :arrow_forward: [Live: Canvas and SVG](https://frqnck.github.io/apt.js/docs/graphics.html)

Apt.js works the same on SVG and canvas elements. The [Graphics page](https://frqnck.github.io/apt.js/docs/graphics.html) has an SVG playground (tap to add circles, drag to move them, save as `.svg`) and an animated canvas flow field (pointer interaction, save as `.png`), and can paint the SVG into the canvas. Its source is [`site/graphics.html`](site/graphics.html). The key points:

```js
// SVG elements need their namespace: $('<circle>') would make an HTML element.
// Create them with createElementNS and wrap them; a 3-line plugin adds attr().
$.fn.attr = function (a) {
  return this.each(function (e) { for (var k in a) e.setAttribute(k, a[k]) });
};
var svgEl = function (tag, a) {
  return $(document.createElementNS('http://www.w3.org/2000/svg', tag)).attr(a);
};

$('#svg').append(svgEl('circle', { cx: 50, cy: 50, r: 20, fill: 'tomato' }));

// SVG collections are Arrays too
$('#svg circle').filter(function (c) { return c.getAttribute('r') < 15 })
  .forEach(function (c) { c.remove() });

// Canvas: apt.js wires the events, the 2D context does the drawing
var g = $('#cv')[0].getContext('2d');
$('#cv').on('pointermove', function (e) { g.fillRect(e.offsetX, e.offsetY, 2, 2) });
```

## Apt modules

### Bundle with `apt.js`

<details><summary><b>Core</b> - Provides the `Apt()` core objet/selector (and if free, it will also use the `$` shortand).</summary><p>

```js
`Apt()`	// Core `Apt` selector object returns a collection.
`$`	// Alias of `Apt` if global `$` is free - jQuery like!
`$.fn`	// to extend Apt prototype.
```
```js
`$.type()`	// Returns type
`$("ul li").each(...);`	// Iterare over the collection of items.
```
```js
- `$().push(el)` // Adds one or more elements to the end, and returns the new length of the collection.
- `$().pop(el)` // Removes and returns the last element from the collection.
- `$().shift(el)` // Same as pop() but from the beginning.
- `$().unshift(el)` // Same as push() but from the beginning.
- `$().slice(0,1)` // Extracts a section, returns a new.
- `$().slice(0,1,el)` // Add/remove from specific location.
- `$().sort()`  // Sorts
- `$().reverse()` // Reverses
- `$().concat()`  // Joins 2 or more
- `$().join()`  // Joins all elements into a string
- and the usual `unique()`, `reduce()`, `indexOf()`, `filter()`, `some()`, `map()`, `every()`, ...
```
</p></details>

<details><summary><b>Src</b> - Load any files (e.g. CSS, JS and JSON/JSONP) asynchronously – just like RequireJS</summary><p>

```js
$.src("/my_styles.css", "/my_scripts.js", "...");
$.src("/my_scripts.jsonp");
```
A callback can also be used as the last argument. This will be run after the script/stylesheet has finished loading.
```js
$.src("/my_scripts.js", function(success) { console.log("success == true, successfully loaded") } );
$.src("/my_styles.css", "/my_scripts.js", "...", function(success) {} );
```

</p></details>

<details><summary><b>Event</b> - Event handling.</summary><p>

```js
var callback = function(event){ console.log(event); }
$("div .link").on('mouseover', callback);
$("div .link").off('mouseover', callback);
```
</p></details>

<details><summary><b>DOM</b> - DOM methods.</summary><p>

```js
var h = "Some <b>HTML</b>";
$('h1').html(h);
var out =$('h1').html(); // -> out == h
```
```js
$('ul li').addClass('foo');
$('ul li').removeClass('bar');
```
```js
$('.offers').css('display', 'none');
$('.offers').css('background-color', 'red'); // hyphenated CSS property names
```
`css()` sets inline styles only and keeps any other inline style already on the element.
</p></details>

<details><summary><b>Ajax</b> - Ajax/XMLHttpRequest loader.</summary><p>

```js
var callback = function(data, success, xhr){ console.log(data, success, xhr); }
$.ajax('https://api.github.com/users/frqnck', callback); // GET by default

var api = $.ajax('https://api.github.com/users/frqnck', callback, 'post');
api.send("foo=bar&buz=bar"); 
```
</p></details>

### Additional extras

<details><summary><b>Utils</b> (apt-utils.js, `dist/apt-utils.min.js`) - collection of small, helpful utilities for common tasks.</summary><p>

```js
$.getUrlVars();     	//
$.getCookie('name');	//
$.rmTags(html);		//
```
```js
var tpl = "Template {0} - {1}";
tpl.format("foo", "bar");  // 
```
</p></details>


## Test suite

The code is covered by extensive unit testing.

### :arrow_forward: [Test right from your Web browser](https://frqnck.github.io/apt.js/docs/test/index.html)

### Local automated test

The tests run QUnit in headless Chromium via [Playwright](https://playwright.dev), against both `src/` and `dist/apt.min.js`.

~~~ sh
$ npm install
$ npm test
~~~

`npm test` also needs a Chromium binary. Run `npx playwright install chromium` to fetch one, or point `CHROMIUM_PATH` at an existing Chromium/Chrome executable:

~~~ sh
$ CHROMIUM_PATH=/path/to/chrome npm test
~~~

### Build

`dist/` is generated from `src/` and committed to the repository. After changing `src/`, run:

~~~ sh
$ npm run build
~~~

This writes `dist/apt.js`, `dist/apt.min.js` (the file `unpkg` and `main` point to), `dist/apt-utils.min.js`, `dist/apt-mcp.min.js`, the ES modules `dist/apt.mjs` and `dist/apt-mcp.mjs`, and the MCP App template `dist/mcp-app.html`, and prints their sizes. It also keeps this README's inline snippet and sizes in step, and builds the site in `docs/` from its readable source in `site/`: the home page, the DOM demos, the Canvas and SVG page and the MCP Apps example, with the shared nav and footer injected, sizes injected, and CSS and inline JS minified. The README and changelog are rendered for the site's modal, and the in-browser test pages are generated in `docs/test/`. The build fails if any page plus the files it loads straight away reaches 15 KB. CI fails if the committed `dist/`, `docs/` or README is out of date.

This package is also available as a [![npm version](https://badge.fury.io/js/apt.js.svg)](https://badge.fury.io/js/apt.js)

## Contribution

⇄ *[Pull requests](//github.com/frqnck/apt-js/blob/master/.github/CONTRIBUTING.md)* and ★ *Stars* are always welcome. For bugs and feature request, please [open an issue](//github.com/frqnck/apt-js/issues/new).


## License

This work is licensed under the MIT license – see the [LICENSE](MIT-LICENSE) for the full details.<br>Copyright (c) 2009-2019 Franck Cassedanne
