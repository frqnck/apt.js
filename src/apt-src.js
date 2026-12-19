// apt-src.js - Source any files asynchronously.
// (c) 2009-2019 Franck Cassedanne (frqnck)
// MIT license.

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
