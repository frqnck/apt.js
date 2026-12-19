// apt-event.js
// (c) 2009-2019 Franck Cassedanne (frqnck)
// MIT license.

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
