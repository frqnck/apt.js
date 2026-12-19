/*! apt.js v2.0.0 | MIT License | github.com/frqnck/apt.js */
!function (a, p, t, $) {


    /**
     *  Private _
     * 
     * @param {Object | String | Function} m - Mixed value can be either CSS selector/DOM element or a function.
     * @param {Object | String | Null} c - Context.
     * @param {Private} e - The matched elements
     * @param {internal} i - Index of the matched elements
     * @private
     * @static
     */
    function _(m, c, e, i) {
        e = m && m.nodeType
            ? [m]
            : '' + m === m // is string!

                // http://stackoverflow.com/questions/494143/creating-a-new-dom-element-from-an-html-string-using-built-in-dom-methods-or-pro
                ? /</.test(m)
                    ? (
                        (i = t.createElement(c || 'Ap')).innerHTML = m, i.children
                    )
                    : (c && $(c)[0] || t).querySelectorAll(m)

                // ? t.querySelectorAll(m)
                : m || a;

        // c.push.apply(this, e);
        for (
            e, i = e.length; i--;
            a.unshift.call(this, e[i])
        );
    }

    /**
     * Main
     * 
     * @param {Object | String | Function} m - Mixed value either a CSS selector, string, a DOM element, or a function.
     * @param {Object | String | Null} c - Context.
     * @return {} A new base class instance or, if DOMready, run the function.
     * @see {@link _} for base class.
     * @see {@link http://www.dustindiaz.com/smallest-domready-ever} and
     * {@link https://twitter.com/ded/status/40685635933048832} for cross browser DOMready.
     */
    $ = function (m, c) {
        return /^f/.test(typeof m)
            ? (t.readyState === 'loading'
                ? t.addEventListener('DOMContentLoaded', m)
                : m())
            : new _(m, c)
    }

    _[p] =              // adds a base prototype
    $[p] =              // allows to wrap DOM elements
    $.fn =              // creates the `fn` alias to `prototype` property
    Array[p].slice(0);  // inherits by cloning the native Array

    /**
     * Each -- use native forEach to iterate a collection.
     * 
     * @method each
     * @param {function(Object)} f - The function to call on each iteration.
     * @param {Mixed} m - The value for that function.
     * @return {self}
     */
    $.fn.each = function (f, m) {
        a.forEach.call(this, f, m)
        return this
    }

    /**
     * type - Return the type as '$' (for Apt objects) or as String, Number, Boolean,
     * Null, Undefined, Array, Object, Function, Error, Regexp.
     * 
     * @method type
     * @param {Mixed} m - Mixed value.
     * @return {String}
     */
    $.type = function (m) {
        return m instanceof $
            ? '$'
            : ({}).toString.call(m).match(/\s([a-zA-Z]+)/)[1]
    }

    // Expose as Apt
    Apt = $;

    // Shortcuts
    $.w = window;
    $.d = t;

    // If global `$` is free, let's use it -- jQuery like!
    $.w.$ === undefined && ($.w.$ = $);


;(function($){
    /**
     * Apt Ajax.
     * @param {String}   url - URL to request.
     * @param {Function} callback - Call back function.
     * @param {String}   method - The request Method, default GET (passing this value will cancelsend(), manual overide).
     * @param {internal} xhrInstance - Holds XMLHttpRequest()
     * @param {internal} promise - With no callback and no method, the returned XHR is also
     *   awaitable: it resolves with the response text, or rejects with the XHR on an HTTP error.
     * @return {XMLHttpRequest}
     * @static
     */
    $.ajax = function(url, callback, method, xhrInstance, promise) {
        xhrInstance = new XMLHttpRequest();

        if (!callback && !method) {
            promise = new Promise(function(ok, fail) {
                callback = function(text, success, xhr) { success ? ok(text) : fail(xhr) };
            });
            xhrInstance.then = promise.then.bind(promise);
        }

        xhrInstance.open(method && method.toUpperCase()||'GET', url);
        xhrInstance.onloadend = function(text, status) {
            xhrInstance.parse = JSON.parse.bind(0, text = xhrInstance.response);
            status = xhrInstance.status;
            
            if (callback) callback(text, !status || status > 199 && status < 400, xhrInstance);
        };
        
        if (!method) xhrInstance.send(); // Send the request when the argument `method` is not explicitly passed.
        
        return xhrInstance;
    };
    
})(Apt);

;(function($){

    /**
     * Registers an event listener.
     * @method on
     * @param {string} the - The event type to listen e.g. 'click'.
     * @param {function(Object)} f - The listener to call.
     * @return {self}
     * See {@link https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener}
     */
    $.fn.on = function (t, f) {
        return this.each(function (e) { e.addEventListener(t, f, false) })
    }

    /**
     * Removes a previously registered event listener.
     * @method off
     * @param {string} t - The event type being removed e.g. 'mouseout'.
     * @param {function(Object)} f - The listener to remove.
     * @return {self}
     * See {@link https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/removeEventListener}
     */
    $.fn.off = function (t, f) {
        return this.each(function (e) { e.removeEventListener(t, f, false) })
    }

})(Apt)

;(function($){

    /**
     * Get or set inner HTML.
     * @method html
     * @param {string|null}  h - The html string to set.
     */
    $.fn.html = function(h) {
        return 0 in arguments
        ? this.each(function(e) {
            e.innerHTML = h
          })
        : 0 in this ? this[0].innerHTML : ''
    }

    /**
     * Add one or more space-separated class names.
     * @method addClass
     * @param {string}  n - The class name(s) to add.
     * @return {self}
     */
    $.fn.addClass = function(n) {
        return this.each(function(e) {
            e.classList.add.apply(e.classList, n.split(/\s+/).filter(Boolean));
        })
    }

    /**
     * Remove one or more space-separated class names.
     * @method removeClass
     * @param {string}  n - The class name(s) to remove.
     * @return {self}
     */
    $.fn.removeClass = function(n) {
        return this.each(function(e) {
            e.classList.remove.apply(e.classList, n.split(/\s+/).filter(Boolean));
        })
    }

    /**
     * Set a style.
     * @method css
     * @param {string}  k -
     * @param {string}  v -
     * @return {self}
     */
    $.fn.css = function(k, v) {
        return this.each(function(e) {
            e.style.setProperty(k, v);
        })
    }

    /**
     * Append (TODO)
     * 
     * @method append
     * @param {mixed}  m
     */
    $.fn.append = function (m) {
        m = $.type(m)=='$' ? m[0] : m;
        return this.each(function (e) {
            e.appendChild(m);
        });
    }

})(Apt)

;(function($){

    /**
     * Source files asynchronously
     * @param {Mix}   arguments - one or many URLs/files to source (css, js, jsonp, ...),
     *   optionally followed by a callback(success) run once every file has loaded or failed.
     * @return {Apt|Promise} With a callback: Apt, for chaining. Without: a promise of
     *   success (true when every file loaded) that can still chain .src().
     * @static
     */
    $.src = function() {
        var args = arguments,
            toLoad = args.length,  // load this many scripts
            cb = args[toLoad - 1],
            hasCallback = cb.call, // is the last arg a callback?
            d = document,
            s = [];

        if(hasCallback) toLoad--;

        // No callback: return a promise of the overall success that can still chain .src()
        var promise = hasCallback ? 0 : new Promise(function(ok) { cb = ok; hasCallback = 1; });
        if (promise) promise.src = function() { return $.src.apply($, arguments) };

        // Run this once each file has either loaded or failed.
        var m = function(e) {
            this.success = e.type !== 'error';
            if ( hasCallback && !--toLoad ) {
                cb( s.every(function(e){ return e.success }) );
            }
        };

        for (var i=0; i<toLoad; i++) {
            var x = args[i],
                key = x.indexOf(".css") > -1 ? "link" : "script",
                o = {
                    link:{rel:"stylesheet", href:x},
                    script:{type:"text/javascript", src:x, async:true}
                };

            s[i] = d.createElement(key);

            // set all the attributes
            for(var k in o[key]) s[i][k]=o[key][k];

            s[i].onload = s[i].onerror = m;
            d.head.appendChild(s[i]);
        }

        return promise || this;
    }

})(Apt)

}([], 'prototype', document);
