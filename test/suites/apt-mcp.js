// apt-mcp.js tests: $.mcp(), the MCP Apps view client.
// Each test loads test/fixtures/mcp-view.html in an iframe and plays the host from here:
// the view's parent is this page, so its postMessage calls arrive on this window.
// MIT license.

(function() {
  'use strict';

  var INIT_RESULT = {
    protocolVersion: '2026-01-26',
    hostInfo: { name: 'qunit-host', version: '1.0.0' },
    hostCapabilities: { openLinks: {} },
    hostContext: { theme: 'light', displayMode: 'inline' }
  };

  // Opens the view and answers its requests with handlers[method](params, message).
  // A handler may return { error: {...} } to answer with a JSON-RPC error.
  function openHost(handlers) {
    handlers = handlers || {};
    return new Promise(function(ok) {
      var frame = document.createElement('iframe'), log = [];
      frame.style.cssText = 'position:absolute;left:-9999px;top:0;width:300px;height:200px';
      frame.src = basePath + '/fixtures/mcp-view.html' + (from_src ? '' : '?min');

      var post = function(m) { m.jsonrpc = '2.0'; frame.contentWindow.postMessage(m, '*'); };
      var onMessage = function(e) {
        if (e.source !== frame.contentWindow) return;
        var m = e.data, h = handlers[m.method];
        log.push(m);
        if (m.method && 'id' in m) {
          var r = h ? h(m.params, m) : m.method === 'ui/initialize' ? INIT_RESULT : {};
          post(r && r.error ? { id: m.id, error: r.error } : { id: m.id, result: r });
        } else if (h) {
          h(m.params, m);
        }
      };
      addEventListener('message', onMessage);

      frame.onload = function() {
        ok({
          win: frame.contentWindow,
          log: log,
          post: post,
          sent: function(method) { return log.filter(function(m) { return m.method === method; }); },
          close: function() { removeEventListener('message', onMessage); frame.remove(); }
        });
      };
      document.body.appendChild(frame);
    });
  }

  // Resolves after the messages already posted have been delivered.
  function settle(ms) { return new Promise(function(ok) { setTimeout(ok, ms || 50); }); }

  // Objects from the view live in another realm, so compare their JSON.
  function same(assert, actual, expected, msg) {
    assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, msg);
  }

  function connect(host, caps) {
    return host.win.Apt.mcp({ name: 'test-app', version: '1.2.3' }, caps);
  }

  QUnit.module('apt-mcp');

  QUnit.test('$.mcp is defined and returns the app API', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      assert.equal(typeof host.win.Apt.mcp, 'function');
      var app = connect(host);
      ['on', 'request', 'notify', 'callTool', 'message', 'openLink'].forEach(function(k) {
        assert.equal(typeof app[k], 'function', 'app.' + k);
      });
      assert.equal(typeof app.ready.then, 'function', 'app.ready is a promise');
      return app.ready.then(function() { host.close(); done(); });
    });
  });

  QUnit.test('Handshake: ui/initialize, then initialized; context and theme from the host', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var app = connect(host);
      app.ready.then(function(result) {
        var init = host.sent('ui/initialize')[0];
        assert.equal(host.log[0].method, 'ui/initialize', 'initialize is the first message');
        assert.equal(init.jsonrpc, '2.0');
        same(assert, init.params, {
          appInfo: { name: 'test-app', version: '1.2.3' },
          appCapabilities: {},
          protocolVersion: '2026-01-26'
        }, 'initialize params, with default capabilities');
        same(assert, result, INIT_RESULT, 'ready resolves with the initialize result');
        same(assert, app.context, INIT_RESULT.hostContext, 'context is the host context');
        assert.equal(host.win.document.documentElement.dataset.theme, 'light', 'host theme applied');
        return settle();
      }).then(function() {
        var initialized = host.sent('ui/notifications/initialized');
        assert.equal(initialized.length, 1, 'one initialized notification');
        assert.notOk('id' in initialized[0], 'initialized is a notification (no id)');
        host.close();
        done();
      });
    });
  });

  QUnit.test('App capabilities are passed through', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      connect(host, { availableDisplayModes: ['inline'] }).ready.then(function() {
        same(assert, host.sent('ui/initialize')[0].params.appCapabilities, { availableDisplayModes: ['inline'] });
        host.close();
        done();
      });
    });
  });

  QUnit.test('Reports size-changed with the body height after the handshake', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var app = connect(host);
      app.ready.then(function() { return settle(150); }).then(function() {
        var sizes = host.sent('ui/notifications/size-changed');
        var first = function(method) { return host.log.map(function(m) { return m.method; }).indexOf(method); };
        assert.ok(first('ui/notifications/size-changed') > first('ui/notifications/initialized'), 'only after initialized');
        assert.ok(sizes.length >= 1, 'size-changed sent');
        assert.equal(typeof sizes[0].params.height, 'number');
        assert.ok(sizes[0].params.height > 0, 'height is positive');
        var before = sizes.length;
        host.win.document.body.appendChild(host.win.document.createElement('div')).style.height = '120px';
        return settle(150).then(function() {
          var after = host.sent('ui/notifications/size-changed');
          assert.ok(after.length > before, 'reported again when the content grows');
          assert.ok(after[after.length - 1].params.height >= sizes[0].params.height + 120, 'new height');
          host.close();
          done();
        });
      });
    });
  });

  QUnit.test('callTool, message and openLink send their requests and resolve with the result', function(assert) {
    var done = assert.async();
    openHost({
      'tools/call': function(p) { return { content: [{ type: 'text', text: 'ran ' + p.name }], structuredContent: p.arguments }; },
      'ui/message': function() { return {}; },
      'ui/open-link': function() { return { isError: false }; }
    }).then(function(host) {
      var app = connect(host);
      app.ready.then(function() {
        return Promise.all([app.callTool('echo', { q: 1 }), app.callTool('noargs'), app.message('hello'), app.openLink('https://example.com/')]);
      }).then(function(r) {
        assert.equal(r[0].content[0].text, 'ran echo');
        same(assert, r[0].structuredContent, { q: 1 });
        same(assert, host.sent('tools/call')[1].params, { name: 'noargs', arguments: {} }, 'arguments default to {}');
        same(assert, host.sent('ui/message')[0].params, { role: 'user', content: [{ type: 'text', text: 'hello' }] });
        same(assert, host.sent('ui/open-link')[0].params, { url: 'https://example.com/' });
        same(assert, r[3], { isError: false });
        var ids = host.log.filter(function(m) { return 'id' in m; }).map(function(m) { return m.id; });
        assert.equal(ids.length, new Set(ids).size, 'request ids are unique');
        host.close();
        done();
      });
    });
  });

  QUnit.test('request rejects with the JSON-RPC error from the host', function(assert) {
    var done = assert.async();
    openHost({
      'tools/call': function() { return { error: { code: -32602, message: 'Unknown tool' } }; }
    }).then(function(host) {
      var app = connect(host);
      app.ready.then(function() { return app.callTool('nope'); }).then(function() {
        assert.ok(false, 'should have rejected');
      }, function(err) {
        same(assert, err, { code: -32602, message: 'Unknown tool' });
      }).then(function() { host.close(); done(); });
    });
  });

  QUnit.test('request and notify send any method; params default to {}', function(assert) {
    var done = assert.async();
    openHost({ 'custom/ping': function(p) { return { pong: p.n }; } }).then(function(host) {
      var app = connect(host);
      app.ready.then(function() {
        app.notify('custom/note', { a: 1 });
        app.notify('custom/bare');
        return app.request('custom/ping', { n: 7 });
      }).then(function(r) {
        same(assert, r, { pong: 7 });
        var note = host.sent('custom/note')[0], bare = host.sent('custom/bare')[0];
        same(assert, note.params, { a: 1 });
        assert.notOk('id' in note, 'notify sends no id');
        same(assert, bare.params, {}, 'params default to {}');
        host.close();
        done();
      });
    });
  });

  QUnit.test('on() is chainable and receives host notifications', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var app = connect(host), got = {};
      assert.strictEqual(app.on('ui/notifications/tool-input', function(p) { got.input = p; }), app, 'on() returns app');
      app.on('ui/notifications/tool-result', function(p) { got.result = p; });
      app.ready.then(function() {
        host.post({ method: 'ui/notifications/tool-input', params: { arguments: { q: 'x' } } });
        host.post({ method: 'ui/notifications/tool-result', params: { content: [{ type: 'text', text: 'ok' }] } });
        host.post({ method: 'ui/notifications/unhandled', params: {} });
        return settle();
      }).then(function() {
        same(assert, got.input, { arguments: { q: 'x' } });
        same(assert, got.result, { content: [{ type: 'text', text: 'ok' }] });
        assert.equal(host.sent('ui/notifications/unhandled').length, 0, 'an unhandled notification gets no reply');
        assert.equal(host.log.filter(function(m) { return !m.method; }).length, 0, 'notifications get no reply');
        host.close();
        done();
      });
    });
  });

  QUnit.test('Host requests are answered with the handler result, a promise, {} or an error', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var app = connect(host)
        .on('host/value', function(p) { return { echo: p.v }; })
        .on('host/async', function() { return new host.win.Promise(function(ok) { setTimeout(function() { ok({ later: true }); }, 20); }); })
        .on('host/throws', function() { throw new Error('boom'); })
        .on('host/rejects', function() { return host.win.Promise.reject('nope'); });
      app.ready.then(function() {
        host.post({ id: 'a', method: 'host/value', params: { v: 3 } });
        host.post({ id: 'b', method: 'host/async', params: {} });
        host.post({ id: 'c', method: 'ui/resource-teardown', params: {} });
        host.post({ id: 'd', method: 'host/throws', params: {} });
        host.post({ id: 'e', method: 'host/rejects', params: {} });
        return settle(150);
      }).then(function() {
        var reply = function(id) { return host.log.filter(function(m) { return m.id === id && !m.method; })[0]; };
        same(assert, reply('a').result, { echo: 3 }, 'handler return value');
        same(assert, reply('b').result, { later: true }, 'handler promise');
        same(assert, reply('c').result, {}, 'no handler: {}');
        assert.equal(reply('d').error.code, -32603, 'throwing handler: internal error');
        assert.ok(/boom/.test(reply('d').error.message), 'error message');
        assert.equal(reply('e').error.code, -32603, 'rejected promise: internal error');
        assert.equal(reply('a').jsonrpc, '2.0');
        host.close();
        done();
      });
    });
  });

  QUnit.test('host-context-changed merges into context, switches the theme and reaches on()', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var seen, app = connect(host).on('ui/notifications/host-context-changed', function(p) { seen = p; });
      app.ready.then(function() {
        host.post({ method: 'ui/notifications/host-context-changed', params: { theme: 'dark' } });
        return settle();
      }).then(function() {
        same(assert, app.context, { theme: 'dark', displayMode: 'inline' }, 'merged, other keys kept');
        assert.equal(host.win.document.documentElement.dataset.theme, 'dark');
        same(assert, seen, { theme: 'dark' }, 'handler called');
        host.post({ method: 'ui/notifications/host-context-changed', params: { displayMode: 'fullscreen' } });
        return settle();
      }).then(function() {
        assert.equal(app.context.displayMode, 'fullscreen');
        assert.equal(host.win.document.documentElement.dataset.theme, 'dark', 'theme kept when not sent');
        host.close();
        done();
      });
    });
  });

  QUnit.test('Ignores messages not from the host, not JSON-RPC, or answering unknown ids', function(assert) {
    var done = assert.async();
    openHost().then(function(host) {
      var calls = 0, app = connect(host).on('ui/notifications/tool-result', function() { calls++; });
      app.ready.then(function() {
        host.win.selfPost({ jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: {} });
        host.win.postMessage({ jsonrpc: '1.0', method: 'ui/notifications/tool-result', params: {} }, '*');
        host.win.postMessage('just a string', '*');
        host.win.postMessage(null, '*');
        host.post({ id: 9999, result: { stray: true } });
        return settle();
      }).then(function() {
        assert.equal(calls, 0, 'nothing reached the handler');
        host.post({ method: 'ui/notifications/tool-result', params: {} });
        return settle();
      }).then(function() {
        assert.equal(calls, 1, 'a real host notification still does');
        host.close();
        done();
      });
    });
  });

})();
