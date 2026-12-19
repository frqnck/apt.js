# :rocket: Apt.js – a few bytes long in-browser library
[![npm version](https://badge.fury.io/js/apt.js.svg)](https://badge.fury.io/js/apt.js)

### :arrow_forward: [Live site](https://frqnck.github.io/apt.js/docs/) · [Demos](https://frqnck.github.io/apt.js/docs/demos.html) · [MCP Apps example](https://frqnck.github.io/apt.js/docs/mcp.html)

Minimalist, fast, rather-slim and pretty concise JavaScript library. Provides the flavour of both *jQuery* and *RequireJS* without the payload. ***Small enough to be embedded in any first-byte***.

> We have used this in production on Info.com and other properties since early 2009. It allowed us to reduce the payloads of our pages considerably to a just a few KBs and the number of subsequent includes/requests to just a few. Gave us immediate page rendering as it is non-blocking, reduced bandwidth consumption, and is great with mobile traffic...

**Apt** stands for "Array Prototype Touchdown" :football:

## Installation

> Apt.js 2.0 targets modern browsers and no longer supports Internet Explorer (IE 11 and below). For older browsers use the 0.1.x releases.

Ideally, the content of `dist/apt.min.js` would be embedded right into the `<head>` of your page, below your CSS declaration however feel free to add it whichever way you want.

You can also copy & paste the code block below:

```html
<script>
/*! apt.js v2.0.0 | MIT License | github.com/frqnck/apt.js */
!function(n,t,e,r){function i(t,i,s,c){for(s=t&&t.nodeType?[t]:""+t===t?/</.test(t)?((c=e.createElement(i||"Ap")).innerHTML=t,c.children):(i&&r(i)[0]||e).querySelectorAll(t):t||n,c=s.length;c--;n.unshift.call(this,s[c]));}r=function(n,t){return/^f/.test(typeof n)?"loading"===e.readyState?e.addEventListener("DOMContentLoaded",n):n():new i(n,t)},i[t]=r[t]=r.fn=Array[t].slice(0),r.fn.each=function(t,e){return n.forEach.call(this,t,e),this},r.type=function(n){return n instanceof r?"$":{}.toString.call(n).match(/\s([a-zA-Z]+)/)[1]},Apt=r,r.w=window,r.d=e,void 0===r.w.$&&(r.w.$=r),Apt.ajax=function(n,t,e,r){return(r=new XMLHttpRequest).open(e&&e.toUpperCase()||"GET",n),r.onloadend=function(n,e){r.parse=JSON.parse.bind(0,n=r.response),e=r.status,t&&t(n,!e||e>199&&e<400,r)},e||r.send(),r},function(n){n.fn.on=function(n,t){return this.each(function(e){e.addEventListener(n,t,!1)})},n.fn.off=function(n,t){return this.each(function(e){e.removeEventListener(n,t,!1)})}}(Apt),function(n){n.fn.html=function(n){return 0 in arguments?this.each(function(t){t.innerHTML=n}):0 in this?this[0].innerHTML:""},n.fn.addClass=function(n){return this.each(function(t){t.classList.add.apply(t.classList,n.split(/\s+/).filter(Boolean))})},n.fn.removeClass=function(n){return this.each(function(t){t.classList.remove.apply(t.classList,n.split(/\s+/).filter(Boolean))})},n.fn.css=function(n,t){return this.each(function(e){e.style.setProperty(n,t)})},n.fn.append=function(t){return t="$"==n.type(t)?t[0]:t,this.each(function(n){n.appendChild(t)})}}(Apt),Apt.src=function(){var n=arguments,t=n.length,e=n[t-1],r=e.call,i=document,s=[];r&&t--;for(var c=function(n){this.success="error"!==n.type,r&&! --t&&e(s.every(function(n){return n.success}))},o=0;o<t;o++){var a=n[o],f=a.indexOf(".css")>-1?"link":"script",u={link:{rel:"stylesheet",href:a},script:{type:"text/javascript",src:a,async:!0}};for(var l in s[o]=i.createElement(f),u[f])s[o][l]=u[f][l];s[o].onload=s[o].onerror=c,i.head.appendChild(s[o])}return this}}([],"prototype",document);
</script>
```

Or, you can source it via unpkg CDN:
```
<script src="https://unpkg.com/apt.js/dist/apt.min.js"></script>
```

## Usage
```html
<script> // (below $ === Apt)
  $(function(){ // wait for the DOM to ready

    // Apply a native JavaScript method to a collection. 
    $('ul li').push($('<li class="bar"/>')[0]);

    // Load some files asynchronously then run a callback
    $.src('my.css', 'my.js', function(success){});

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

This writes `dist/apt.js`, `dist/apt.min.js` (the file `unpkg` and `main` point to) and `dist/apt-utils.min.js`, and prints their sizes. It also copies `dist/apt.min.js` to `docs/` and builds the site (home, demos, and an MCP Apps example with an embedded app) from its readable source in `site/`: shared nav and footer injected, sizes injected, CSS and inline JS minified. The build fails if any page plus the files it loads straight away reaches 15 KB. CI fails if the committed `dist/` or `docs/` is out of date.

This package is also available as a [![npm version](https://badge.fury.io/js/apt.js.svg)](https://badge.fury.io/js/apt.js)

## Contribution

⇄ *[Pull requests](//github.com/frqnck/apt-js/blob/master/.github/CONTRIBUTING.md)* and ★ *Stars* are always welcome. For bugs and feature request, please [open an issue](//github.com/frqnck/apt-js/issues/new).


## License

This work is licensed under the MIT license – see the [LICENSE](MIT-LICENSE) for the full details.<br>Copyright (c) 2009-2019 Franck Cassedanne
