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
            ? /in/.test(t.readyState) ? setTimeout('$(' + m + ')', 9) : m()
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
     * @static
     */
    $.ajax = function(url, callback, method, xhrInstance) {
        xhrInstance = new XMLHttpRequest();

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

    // Detects IE <= 8 and IE9 in Quirks Mode
    $.legacy = !$.w.addEventListener && $.w.attachEvent;

    /**
     * Binds the named event type to a listener.
     * @method _eventBind
     * @param {string} t - The event type to handle e.g. 'click'.
     * @param {function(Object)} f - The listener to handle.
     * @return {self}
     * @private
     */
    var _e = function (e, t, f, v, p, l) {
        l = 'EventListener';
        return e.each(function (a) {
            a['add' + l]
                ? a[v + l](t, f, false)
                : a[p + 'tachEvent']('on' + t, f)
        })
    }

    /**
     * Registers an event listener.
     * @method on
     * @param {string} the - The event type to listen e.g. 'click'.
     * @param {function(Object)} f - The listener to call.
     * @return {self}
     * See {@link https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener}
     */
    $.fn.on = function (t, f) {
        return _e(this, t, f, 'add', 'at')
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
        return _e(this, t, f, 'remove', 'de')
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
     * Add a class name.
     * @method addClass
     * @param {string}  n - The class name  to add.
     * @return {self}
     */
    $.fn.addClass = function(n) {
        return this.each(function(e) {
            e.classList
            ? e.classList.add(n)
            : e.n += ' ' + n;
        })
    }

    /**
     * Remove a class name.
     * @method removeClass
     * @param {string}  n - The class name to remove.
     * @return {self}
     */
    $.fn.removeClass = function(n) {
        return this.each(function(e) {
            e.classList
            ? e.classList.remove(n)
            : e.n = e.n.replace(new RegExp('(^|\\b)' + n.split(' ').join('|') + '(\\b|$)', 'gi'), ' ');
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
        k = k + ":";        
        return this.each(function(e) {
            $.legacy // TODO: remove legacy support?
                ? e.style.cssText = k + (v == "inherit" ? "block" : v)
                : e.setAttribute("style", k + v);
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

    // Handler for IE
    var _IE_handler = function(s, _t) {
        _t = s.readyState;

        // See: http://stackoverflow.com/questions/6946631/dynamically-creating-script-readystate-never-complete

        // if (type == 'complete') {
        //   // console.log(type + ": " + s.src + " " + toLoad);
        //   // // insert node only after completing the request,
        //   // // though this is not necessary
        //   $("head")[0].appendChild(s);
        // }

        // ie hack: should changes readyState from loaded to complete
        s.children;
        if (_t == 'loaded' && s.readyState == 'loading')
            s.success = false;

        if ( !/in/.test( s.readyState ) )
            s.success = _t == 'complete' ? true : null;
    };

    /**
     * Source files asynchronously
     * @param {Mix}   arguments - one or many URLs/files to source (css, js, jsonp, ...).
     * @static
     */
    $.src = function() {
        var args = arguments,
            toLoad = args.length,  // load this many scripts
            cb = args[toLoad - 1],
            hasCallback = cb.call, // is the last arg a callback?
            d = document;

        if(hasCallback) toLoad--;

        // Run this once ready...
        var m = function(e) {
            if(e) this.success = e.type !== 'error';
            else _IE_handler(this);

            if ( this.success !== null ) {
                if ( hasCallback && !--toLoad ) {
                    return cb( s.every(function(e){ return e.success }));
                }
            }
        };

        var s=[], success = true;
        for (var i=0; i<toLoad; i++) {
            var x = args[i],
                key = key ? key : x.indexOf(".css") > -1 ? "link" : "script",
                o = {
                    link:{rel:"stylesheet", href:x},
                    script:{type:"text/javascript", src:x, async:true} //, defer:true}
                };

            s[i] = d.createElement(key);
            s[i].success = null;

            // set all the attributes
            for(var k in o[key]) s[i][k]=o[key][k];

            // set the event handlers..
            if (d.attachEvent && !d.addEventListener) {
                // For IE 8 and earlier versions
                // window.attachEvent("onload", func12);
                s[i].onreadystatechange = m;

            } else {
                // For all major browsers, except IE 8 and earlier
                // window.addEventListener("load", func1);

                s[i].onload = s[i].onerror = m;
                $("head")[0].appendChild(s[i]);
            }

        }

        return this;
    }

})(Apt)

}([], 'prototype', document);
