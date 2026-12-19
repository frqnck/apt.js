// apt-src.js - Source any files asynchronously.
// (c) 2009-2019 Franck Cassedanne (frqnck)
// MIT license.

;(function($){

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
            d = document,
            s = [];

        if(hasCallback) toLoad--;

        // Run this once each file has either loaded or failed.
        var m = function(e) {
            this.success = e.type !== 'error';
            if ( hasCallback && !--toLoad ) {
                cb( s.every(function(e){ return e.success }) );
            }
        };

        for (var i=0; i<toLoad; i++) {
            var x = args[i],
                key = key ? key : x.indexOf(".css") > -1 ? "link" : "script",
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

        return this;
    }

})(Apt)
