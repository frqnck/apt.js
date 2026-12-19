// Reports QUnit results back to scripts/test.js (read via window.__aptResults).
QUnit.config.testTimeout = 10000;

window.__aptResults = { failures: [], done: null };

QUnit.log(function (d) {
  if (!d.result) {
    window.__aptResults.failures.push(
      d.module + ' > ' + d.name + ': ' + (d.message || 'assertion failed') +
      ' (actual: ' + JSON.stringify(d.actual) + ', expected: ' + JSON.stringify(d.expected) + ')'
    );
  }
});

QUnit.done(function (d) {
  window.__aptResults.done = d;
});
