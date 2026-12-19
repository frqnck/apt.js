// apt-mcp.js - $.mcp(): build an MCP App view with apt.js, no bundler.
// (c) 2009-2026 Franck Cassedanne (frqnck)
// MIT license.
//
// Speaks the MCP Apps protocol (@modelcontextprotocol/ext-apps, version 2026-01-26):
// JSON-RPC 2.0 over postMessage with the host that renders this page in a sandboxed iframe.
// Covers the essentials: the initialize handshake, host notifications (tool input and result,
// context changes), tools/call, ui/message, ui/open-link, automatic size-changed reports and
// the host theme. For version negotiation, schema validation and the full surface, use the
// official SDK instead.

;(function($){

    /**
     * Connects to the MCP Apps host and returns the app handle.
     *
     * @param {Object} appInfo - { name, version } of this app.
     * @param {Object} [appCapabilities] - Capabilities this app declares, default {}.
     * @return {Object} app: { ready, context, on, request, notify, callTool, message, openLink }
     * @static
     */
    $.mcp = function(appInfo, appCapabilities) {
        var id = 0, pending = {}, handlers = {},
            d = document.documentElement,
            send = function(m) { m.jsonrpc = '2.0'; parent.postMessage(m, '*') },
            theme = function(c) { c && c.theme && (d.dataset.theme = c.theme) },
            app = {
                /** Host context from ui/initialize, kept up to date by host-context-changed. */
                context: {},

                /** Sends a request to the host; resolves with its result, rejects with its error. */
                request: function(method, params) {
                    return new Promise(function(ok, fail) {
                        pending[++id] = [ok, fail];
                        send({ id: id, method: method, params: params || {} });
                    });
                },

                /** Sends a notification to the host. */
                notify: function(method, params) { send({ method: method, params: params || {} }) },

                /** Handles a host notification or request, e.g. 'ui/notifications/tool-result'.
                 *  For requests, the handler's return value (or promise) is the result. */
                on: function(method, fn) { handlers[method] = fn; return app },

                callTool: function(name, args) { return app.request('tools/call', { name: name, arguments: args || {} }) },
                message: function(text) { return app.request('ui/message', { role: 'user', content: [{ type: 'text', text: text }] }) },
                openLink: function(url) { return app.request('ui/open-link', { url: url }) }
            };

        addEventListener('message', function(e) {
            var m = e.data, h;
            if (e.source !== parent || !m || m.jsonrpc !== '2.0') return;

            // A response to one of our requests
            if (!m.method) {
                if (h = pending[m.id]) {
                    delete pending[m.id];
                    m.error ? h[1](m.error) : h[0](m.result);
                }
                return;
            }

            if (m.method == 'ui/notifications/host-context-changed') {
                Object.assign(app.context, m.params);
                theme(m.params);
            }

            h = handlers[m.method];
            if ('id' in m) {
                // A request from the host: answer with the handler's result, or {}.
                // A handler that throws or rejects is answered with an internal error.
                new Promise(function(ok) { ok(h && h(m.params)) }).then(
                    function(r) { send({ id: m.id, result: r || {} }) },
                    function(err) { send({ id: m.id, error: { code: -32603, message: String(err) } }) }
                );
            } else if (h) h(m.params);
        });

        /** Resolves with the host's initialize result once the handshake is done. */
        app.ready = app.request('ui/initialize', {
            appInfo: appInfo,
            appCapabilities: appCapabilities || {},
            protocolVersion: '2026-01-26'
        }).then(function(r) {
            app.context = r.hostContext || {};
            theme(app.context);
            app.notify('ui/notifications/initialized');

            // Report our height whenever it changes, so the host can size the iframe
            new ResizeObserver(function() {
                app.notify('ui/notifications/size-changed', { height: Math.ceil(document.body.getBoundingClientRect().height) });
            }).observe(document.body);
            return r;
        });

        return app;
    };

})(Apt);
