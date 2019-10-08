# :rocket: Apt.js is an in-browser library just a few bytes long.

Apt.js is a minimalist, fast, rather slim, and pretty concise JavaScript library. It provides the flavour of both *jQuery* and *RequireJS* without the payload. It's ***small enough to be embedded in any first-byte***.

> We have used this in production on Info.com and other properties since early 2009. Apt.js allowed us to reduce the payloads of our pages considerably to a just a few KBs and the number of subsequent includes and requests to just a few. Apt.js gave us immediate page rendering because it is non-blocking and it reduced bandwidth consumption. It's great with mobile traffic. &#8230;

**Apt** stands for Array Prototype Touchdown. :football:

## installation of Apt.js is instructed here.

Ideally, the content of `dist/apt.min.js` would be embedded right into the `<head>`of your page and below your CSS declaration. However, feel free to add it in whichever way you want.

You can also copy and paste the code block below in order to add Apt.js to your page. 

```js
<script>
/*! apt.js v0.1.3-2 | MIT License | github.com/frqnck/apt.js */
!function(a,p,t,$){function s(e,n,s,r){for(r=(s=e&&e.nodeType?[e]:""+e===e?/</.test(e)?((r=t.createElement(n||"Ap")).innerHTML=e,r.children):(n&&$(n)[0]||t).querySelectorAll(e):e||a).length;r--;a.unshift.call(this,s[r]));}$=function(e,n){return/^f/.test(typeof e)?/in/.test(t.readyState)?setTimeout("$("+e+")",9):e():new s(e,n)},s[p]=$[p]=$.fn=Array[p].slice(0),$.fn.each=function(e,n){return a.forEach.call(this,e,n),this},$.type=function(e){return e instanceof $?"$":{}.toString.call(e).match(/\s([a-zA-Z]+)/)[1]},(Apt=$).w=window,$.d=t,void 0===$.w.$&&($.w.$=$),$.ajax=function(e,n,s,r){n=n||function(){};try{r=new XMLHttpRequest}catch(e){for(var a=[6,3],c=0;c<a.length;c++)try{r=new ActiveXObject("Msxml2.XMLHTTP."+a[c]+".0")}catch(e){continue}}return r.open(s&&s.toUpperCase()||"GET",e,!0),r.onreadystatechange=function(){4==(r=this).readyState&&0!=r.status&&n&&(r.parse=function(){return JSON.parse(r.responseText)},n(r.responseText,200<=r.status&&r.status<300,r))},s||r.send(),r},$.legacy=!$.w.addEventListener&&$.w.attachEvent;function n(e,t,n,s,p,r){return r="EventListener",e.each(function(a){a["add"+r]?a[s+r](t,n,!1):a[p+"tachEvent"]("on"+t,n)})}$.fn.on=function(t,e){return n(this,t,e,"add","at")},$.fn.off=function(t,e){return n(this,t,e,"remove","de")},$.fn.html=function(n){return 0 in arguments?this.each(function(e){e.innerHTML=n}):0 in this?this[0].innerHTML:""},$.fn.addClass=function(n){return this.each(function(e){e.classList?e.classList.add(n):e.n+=" "+n})},$.fn.removeClass=function(n){return this.each(function(e){e.classList?e.classList.remove(n):e.n=e.n.replace(new RegExp("(^|\\b)"+n.split(" ").join("|")+"(\\b|$)","gi")," ")})},$.fn.css=function(n,s){return n+=":",this.each(function(e){$.legacy?e.style.cssText=n+("inherit"==s?"block":s):e.setAttribute("style",n+s)})},$.fn.append=function(n){return n="$"==$.type(n)?n[0]:n,this.each(function(e){e.appendChild(n)})};$.src=function(){var e=arguments,n=e.length,s=e[n-1],r=s.call,c=document;r&&n--;function i(e){if(e?this.success="error"!==e.type:function(e,n){n=e.readyState,e.children,"loaded"==n&&"loading"==e.readyState&&(e.success=!1),/in/.test(e.readyState)||(e.success="complete"==n||null)}(this),null!==this.success&&r&&!--n)return s(o.every(function(e){return e.success}))}for(var o=[],u=0;u<n;u++){var f=e[u],l=l||(-1<f.indexOf(".css")?"link":"script"),h={link:{rel:"stylesheet",href:f},script:{type:"text/javascript",src:f,async:!0}};for(var d in o[u]=c.createElement(l),o[u].success=null,h[l])o[u][d]=h[l][d];c.attachEvent&&!c.addEventListener?o[u].onreadystatechange=i:(o[u].onload=o[u].onerror=i,$("head")[0].appendChild(o[u]))}return this}}([],"prototype",document);
</script>
```

Or, you can use UNPKG as a CDN.
```
<script src="https://unpkg.com/apt.js@0.1.3-6/dist/apt.min.js"></script>
```
If possible, please consider making all of the scripts on your page deferred so that the browser can safely download resources together in synchrony.
``` 
<script defer="" src="https://unpkg.com/apt.js@0.1.3-6/dist/apt.min.js"></script>
```

## Usage is explained here. 
```html
<script> // (below $ === Apt)
  $(function(){ // wait for the DOM to ready

    // Apply a native Javascript method to a collection. 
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

In the code snippet above, the shorthand `$` is used to invoke `Apt`. Apt.js does not provide jQuery-like boilerplate methods, but rather exposes the [native JavaScript Array methods](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Array) to keep the code base light and performant. A list of modules provided by Apt.js is described below.

## Apt.js has modules.

### Methods are bundled with Apt.js.

<details><summary>The <b>core</b> of Apt.js provides the `Apt()` core object and selector. If `window.$` has not already been used by another library, then Apt.js will assign `window.$` to be `window.Apt`.</summary><p>

```js
`Apt("CSS selector")`	// The core `Apt` selector function returns a collection of elements.
`Apt(function(){...})`	// Using a callback runs the callback after the DOM has finished loading.
`$`			// $ is an alias of `Apt` if global `$` is free. This behavior mimics jQuery!
`$.fn`			// Fn is used to extend Apt prototype.
```
```js
`$.type()`	// Type returns the constructor's name. $.type($("body")) is "$". $.type([]) is "Array".
`$("ul li").each(...);`	// Each iterates over a collection's items.
```
```js
- `$().push(el)` // Push adds one or more elements to the end and returns the new length.
- `$().pop(el)` // Pop removes and returns the last element from the collection.
- `$().shift(el)` // Shift is the same as pop(), but it concerns the first element.
- `$().unshift(el)` // Unshift is the same as push(), but it concerns the start of the collection.
- `$().slice(0,1)` // Slice extracts and copies a section. SLICE RETURNS A NATIVE ARRAY, NOT APT.
- `$().splice(0,1,el)` // Splice adds or removes from a specific location in the collection.
- `$().reverse()` // Reverse inverses the order of elements in the collection.
- `$().concat()`  // Concat joins two collections together. CONCAT RETURNS A NATIVE ARRAY, NOT APT.
- Apt.js also includes the usual `reduce()`, `indexOf()`, `filter()`, `some()`, `every()`, ...
```
</p></details>

<details><summary><b>$().src</b> load files such as css, js and json asynchronously just like RequireJS does.</summary><p>

```js
$.src("/my_styles.css", "/my_scripts.jss", "...");
$.src("/my_scripts.jsonp");
```
A callback can also be used as the last argument. This callback will be called after the script or stylesheet has finished loading.
```js
$.src("/my_scripts.js", function(success) { console.log("success == true, successfully loaded") } );
$.src("/my_styles.css", "/my_scripts.js", "...", function(success) {} );
```

</p></details>

<details><summary><b>$().on</b> and <b>$.off</b> pertain to event handling.</summary><p>

```js
var callback = function(event){ console.log(event); }
$("div .link").on('mouseover', callback);
$("div .link").off('mouseover', callback);
```
</p></details>

<details><summary><b>DOM</b> methods are provided by Apt.js.</summary><p>

```js
var h = "This is some <b>HTML</b> content.";
$('h1').html(h);
var out =$('h1').html(); // -> out == h
```
```js
$('ul li').addClass('foo');
$('ul li').removeClass('bar');
```
```js
$('.offers').css('diplay', 'none');
```
</p></details>

<details><summary><b>Ajax</b> is offered by Apt.js for easily performing HTTP requests.</summary><p>

```js
var callback = function(data, success, xhr){ console.log(data, success, xhr); }
$.ajax('https://api.github.com/users/frqnck', callback); // GET by default

var api = $.ajax('https://api.github.com/users/frqnck', callback, 'post');
api.send("foo=bar&buz=bar"); 
```
</p></details>

### Here are extra modules and fun stuff.

<details><summary><b>Utils</b> (apt-utils.js) is a collection of small, helpful utilities for common tasks.</summary><p>

```js
$.getUrlVars();			//
$.getCookie('name');		//
$.rmTags(html);			//
```
```js
var tpl = "Template {0} - {1}";
tpl.format(""foo", "bar");  // 
```
</p></details>

<details>
	<summary><b>Shims</b> in apt-utils.js provide ECMAScript 5 compatibility for legacy browsers. These shims bring support to IE8 and below, including IE9 Quirk mode.</summary>

```js
- forEach()	- ForEach applies a callback to all the elements and returns nothing.
- map()		- Map creates new array by calling the callback against each original element.
- every() 	- Every returns true only if every element causes the callback to produce true.
- some()	- Some is the opposite of every(). It stop at the first true and returns true.
- filter()	- Filter creates new array with the elements that pass the callback test. 
- indexOf()	- IndexOf returns the index of first matching element or -1 if none match.
- reduce() 	- Reduce iteratively transforms the array into one value using the callback.
```
</details>

## Apt.js uses a test suite.

The code is covered by an extensive unit testing.

### :arrow_forward: [You can test Apt.js right from your Web browser.](https://frqnck.github.io/apt.js/test/index.html)

### Apt.js offers local automated test.

Apt.js uses headless Chrome and PhantomJS to run automated testing. Installation is straight forward: just run the following code snippet.

~~~ sh
$ yarn install
~~~

To run the automated tests, use the code snippet below.

~~~ sh
$ yarn test
~~~

You can replace `yarn` with `npm` if that is what rocks your boat.

This package is also available at [npm](https://www.npmjs.com/package/apt.js).

## Apt.js encourages contribution.

Apt.js always welcomes ⇄ *[Pull Requests](//github.com/frqnck/apt-js/blob/master/.github/CONTRIBUTING.md)* and ★ *Stars*. For bugs and feature request, please [open an Issue](//github.com/frqnck/apt-js/issues/new) and you will receive my thanks.


## Apt.js is licensed.

This work is licensed under the MIT license. Please see the [LICENSE](MIT-LICENSE) file for the full details.
<br />
This content is under Copyright (c) 2009-2018 by Franck Cassedanne.
