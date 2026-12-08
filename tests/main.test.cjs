const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const script = fs.readFileSync(path.join(__dirname, '../assets/js/main.js'), 'utf8');

function loadComponents({ alert = null, incomplete = false } = {}) {
  const listeners = {};
  const timers = [];
  const document = {
    querySelectorAll(selector) {
      if (incomplete && ['.accordion', '.flames-select'].includes(selector)) {
        return [{ querySelector: () => null }];
      }
      return [];
    },
    getElementsByClassName: () => [],
    getElementById: () => alert,
    addEventListener: (type, listener) => { listeners[type] = listener; },
  };
  vm.runInNewContext(script, {
    document,
    setTimeout: (callback, delay) => { timers.push({ callback, delay }); },
  });
  listeners.DOMContentLoaded();
  return timers;
}

test('pages without an optional alert initialize without an exception', () => {
  assert.deepEqual(loadComponents(), []);
});

test('incomplete optional accordions and selects do not stop initialization', () => {
  assert.doesNotThrow(() => loadComponents({ incomplete: true }));
});

test('an existing alert is shown and dismissed after four seconds', () => {
  const replaced = [];
  const alert = {
    style: {},
    classList: { replace: (...args) => replaced.push(args) },
  };
  const timers = loadComponents({ alert });
  assert.equal(alert.style.display, 'block');
  assert.equal(timers.length, 1);
  assert.equal(timers[0].delay, 4000);
  timers[0].callback();
  assert.equal(alert.style.display, 'none');
  assert.deepEqual(replaced, [['slideIn', 'fadeOut']]);
});
