// apt-ajax.js
// (c) 2009-2019 Franck Cassedanne (frqnck)
// MIT license.

// Source apt-ajax.js
if(from_src) {
  $.src("../../src/apt-ajax.js");
}


// ----------------------------------------------------------------------------
var XMLHttpRequest;

(function() {
  'use strict';

  QUnit.module('apt-ajax', {
    beforeEach: function(){
      this.server = sinon.fakeServer.create();
    },
    afterEach: function(){
      this.server.restore();
      delete this.server;
    }
  });

  // ----------------------------------------------------------------------------

  QUnit.test('GET request method is default', function(assert) {
    var done = assert.async();
    assert.expect(6);

    this.server.respondWith("GET", "/mocked_url", [200, {}, 'foo bar']);

    var ajax_callback = function(data, success, xhr) {
      assert.equal(data, "foo bar");
      assert.equal(success, true);
      assert.equal(xhr.status, 200);
      assert.equal(xhr.method, "GET", "Default method");
      done();
    };

    $.ajax('/mocked_url', ajax_callback);

    this.server.respond();

    assert.ok(this.server.requests.length == 1, "One request was executed");
    assert.ok(this.server.responses.length == 1, "One response received");
  });

  // ----------------------------------------------------------------------------

  QUnit.test('GET request with no callback', function(assert) {
    // var done = assert.async();

    assert.expect(3);
    this.server.respondWith("GET", "/mocked_url", [200, {}, 'foo bar']);

    var xhr = $.ajax('/mocked_url');

    this.server.respond();

    assert.deepEqual( xhr, this.server.requests[0] );

    assert.ok(this.server.requests.length == 1, "One request was executed");
    assert.ok(this.server.responses.length == 1, "One response received");
    // done();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('GET - Error', function(assert) {
    var done = assert.async();
    assert.expect(3);

    var ajax_callback = function(data, success, xhr) {
      assert.equal(data, "");
      assert.equal(success, false);
      assert.equal(xhr.status, 404);

      // try again!
      // setTimeout("$.ajax(u,id,t)",10)
      // console.log(r);

      done();
    };

    $.ajax('/mocked_url', ajax_callback);

    this.server.respond();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('POST request', function(assert) {
    var done = assert.async();
    assert.expect(7);

    var json_str = JSON.stringify('{foo:"bar"}');

    this.server.respondWith("POST", "/mocked_url", [200, {}, "posted"]);

    var ajax_callback = function(data, success, xhr) {
      assert.equal(data, "posted");
      assert.equal(success, true);

      assert.equal(xhr.method, "POST");
      assert.equal(xhr.requestBody, json_str);
      assert.equal(xhr.requestHeaders.foo, 'bar');

      done();
    };

    var xhr = $.ajax('/mocked_url', ajax_callback, 'post');
    xhr.setRequestHeader("Content-type","application/json");
    xhr.setRequestHeader("foo","bar");
    xhr.send( json_str );

    assert.ok(this.server.requests.length == 1, "One request was executed");
    assert.ok(this.server.responses.length == 1, "One response received");

    this.server.respond();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('POST request with no callback', function(assert) {
    var done = assert.async();
    assert.expect( 2 );

    this.server.respondWith("POST", "/mocked_url", [200, {}, ""]);

    var xhr = $.ajax('/mocked_url', null, 'post');
    xhr.setRequestHeader("Content-type","application/x-www-form-urlencoded");
    xhr.send("foo=bar&buz=bar");

    assert.ok(this.server.requests.length == 1, "One request was executed");
    assert.ok(this.server.responses.length == 1, "One response received");

    this.server.respond();
    done();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('Real GET request (no mock) to a local fixture', function(assert) {
    this.server.restore();
    var done = assert.async();
    assert.expect(5);

    var ajax_callback = function(raw_data, success, xhr) {
      assert.equal(JSON.parse(raw_data).name, 'Apt');
      assert.equal(success, true);
      assert.equal(xhr.status, 200);
      assert.equal(xhr.requestBody, null);
      assert.deepEqual(xhr.parse(), { name: 'Apt' });

      done();
    };

    var xhr = $.ajax(basePath + '/fixtures/data.json', ajax_callback, 'GET');
    xhr.setRequestHeader("Content-Type","application/json;charset=UTF-8");
    xhr.send();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('No callback: the returned XHR is awaitable and resolves with the text', function(assert) {
    var done = assert.async();
    assert.expect(2);
    this.server.respondWith("GET", "/mocked_url", [200, {}, 'foo bar']);

    var xhr = $.ajax('/mocked_url');
    assert.equal(typeof xhr.then, 'function', 'XHR is a thenable');
    xhr.then(function(text) {
      assert.equal(text, 'foo bar');
      done();
    });
    this.server.respond();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('No callback: an HTTP error rejects with the XHR', function(assert) {
    var done = assert.async();
    assert.expect(1);
    this.server.respondWith("GET", "/mocked_url", [404, {}, 'nope']);

    $.ajax('/mocked_url').then(null, function(xhr) {
      assert.equal(xhr.status, 404);
      done();
    });
    this.server.respond();
  });

  // ----------------------------------------------------------------------------

  QUnit.test('With a callback, no promise is attached', function(assert) {
    this.server.respondWith("GET", "/mocked_url", [200, {}, '']);
    var xhr = $.ajax('/mocked_url', function() {});
    assert.equal(xhr.then, undefined);
    this.server.respond();
  });

  // ----------------------------------------------------------------------------

}());