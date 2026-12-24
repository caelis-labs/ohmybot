import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';

const scriptSource = await readFile(new URL('../public/theme.js', import.meta.url), 'utf8');

function createHarness(initialLocal, { savedTheme = null, prefersDark = false } = {}) {
  let current = new Date(...initialLocal);
  let nextTimerId = 1;
  const timers = new Map();
  let intervalCalls = 0;
  const docListeners = new Map();
  const winListeners = new Map();
  const events = [];
  const classes = new Set();

  class FakeDate extends Date {
    constructor(...args) {
      if (args.length === 0) super(current.getTime());
      else super(...args);
    }
    static now() {
      return current.getTime();
    }
  }

  class FakeCustomEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.detail = init.detail;
    }
  }

  const addListener = (map) => (type, fn) => {
    if (!map.has(type)) map.set(type, new Set());
    map.get(type).add(fn);
  };

  const document = {
    hidden: false,
    documentElement: {
      dataset: {},
      classList: {
        add: (name) => classes.add(name),
        has: (name) => classes.has(name),
      },
    },
    addEventListener: addListener(docListeners),
  };

  const window = {
    addEventListener: addListener(winListeners),
    dispatchEvent(event) {
      events.push(event);
      return true;
    },
  };

  const localStorage = {
    getItem(key) {
      return key === 'starlight-theme' ? savedTheme : null;
    },
  };

  const matchMedia = () => ({ matches: prefersDark });

  const setTimeoutFake = (fn, delay) => {
    const id = nextTimerId++;
    timers.set(id, { fn, delay, targetMs: current.getTime() + delay });
    return id;
  };
  const clearTimeoutFake = (id) => {
    timers.delete(id);
  };
  const setIntervalFake = () => {
    intervalCalls++;
    return 999999;
  };

  const context = vm.createContext({
    Date: FakeDate,
    CustomEvent: FakeCustomEvent,
    document,
    window,
    localStorage,
    matchMedia,
    setTimeout: setTimeoutFake,
    clearTimeout: clearTimeoutFake,
    setInterval: setIntervalFake,
    Number,
    Math,
  });

  const runScript = () => vm.runInContext(scriptSource, context);
  runScript();

  const setLocal = (...parts) => {
    current = new Date(...parts);
  };

  const fireNextTimer = () => {
    assert.equal(timers.size, 1, 'Expected exactly one active boundary timer');
    const [id, entry] = [...timers.entries()][0];
    timers.delete(id);
    current = new Date(entry.targetMs);
    entry.fn();
  };

  const emitDoc = (type) => {
    for (const fn of docListeners.get(type) ?? []) fn();
  };
  const emitWin = (type) => {
    for (const fn of winListeners.get(type) ?? []) fn();
  };

  return {
    document,
    window,
    timers,
    events,
    classes,
    get intervalCalls() {
      return intervalCalls;
    },
    runScript,
    setLocal,
    fireNextTimer,
    emitDoc,
    emitWin,
  };
}

test('activates Christmas theme only on local Dec 25 across boundaries and years while preserving light/dark theme', () => {
  const cases = [
    [[2025, 11, 24, 23, 59, 59, 999], undefined, false, 'light'],
    [[2025, 11, 25, 0, 0, 0, 0], 'christmas', true, 'dark'],
    [[2026, 11, 24, 23, 59, 59, 999], undefined, false, 'light'],
    [[2026, 11, 25, 0, 0, 0, 0], 'christmas', false, 'light'],
    [[2026, 11, 25, 23, 59, 59, 999], 'christmas', true, 'dark'],
    [[2026, 11, 26, 0, 0, 0, 0], undefined, true, 'dark'],
    [[2028, 1, 29, 12, 0, 0, 0], undefined, false, 'light'],
    [[2028, 11, 25, 15, 0, 0, 0], 'christmas', false, 'light'],
    [[2028, 11, 26, 0, 0, 0, 0], undefined, false, 'light'],
    [[2031, 11, 25, 0, 0, 0, 0], 'christmas', true, 'dark'],
    [[2099, 11, 25, 23, 59, 59, 999], 'christmas', false, 'light'],
    [[2099, 11, 26, 0, 0, 0, 0], undefined, false, 'light'],
  ];

  for (const [parts, holiday, prefersDark, expectedTheme] of cases) {
    const h = createHarness(parts, { prefersDark });
    assert.equal(h.document.documentElement.dataset.holiday, holiday, `date ${parts.join('-')}`);
    assert.equal(h.document.documentElement.dataset.theme, expectedTheme);
    assert.ok(h.classes.has('js'));
    assert.equal(h.intervalCalls, 0);
    assert.equal(h.timers.size, 1);
  }
});

test('switches smoothly across Dec 24 -> Dec 25 -> Dec 26 midnights on long-lived pages', () => {
  const h = createHarness([2026, 11, 24, 23, 59, 50, 0], { savedTheme: 'dark' });
  assert.equal(h.document.documentElement.dataset.holiday, undefined);
  assert.equal(h.document.documentElement.dataset.theme, 'dark');
  assert.equal([...h.timers.values()][0].delay, 10000);

  h.fireNextTimer();
  assert.equal(h.document.documentElement.dataset.holiday, 'christmas');
  assert.equal(h.document.documentElement.dataset.theme, 'dark');
  assert.equal(h.events.length, 1);
  assert.equal(h.events[0].detail.holiday, 'christmas');
  assert.equal([...h.timers.values()][0].delay, 24 * 60 * 60 * 1000);

  h.fireNextTimer();
  assert.equal(h.document.documentElement.dataset.holiday, undefined);
  assert.equal(h.events.length, 2);
  assert.equal(h.events[1].detail.holiday, null);
  assert.equal(h.timers.size, 1);
  assert.equal(h.intervalCalls, 0);
});

test('handles sleep recovery, visibilitychange, focus, BFCache pageshow/pagehide, and idempotent reloads', () => {
  const h = createHarness([2026, 11, 24, 21, 0, 0, 0]);
  h.document.hidden = true;
  h.setLocal(2026, 11, 25, 7, 30, 0, 0);
  h.emitDoc('visibilitychange');
  assert.equal(h.document.documentElement.dataset.holiday, undefined);

  h.document.hidden = false;
  h.emitDoc('visibilitychange');
  h.emitWin('focus');
  h.emitWin('online');
  h.runScript();

  assert.equal(h.document.documentElement.dataset.holiday, 'christmas');
  assert.equal(h.timers.size, 1);
  assert.equal(h.events.length, 1);

  h.emitWin('pagehide');
  assert.equal(h.timers.size, 0);

  h.setLocal(2026, 11, 26, 6, 0, 0, 0);
  h.emitWin('pageshow');
  assert.equal(h.document.documentElement.dataset.holiday, undefined);
  assert.equal(h.timers.size, 1);
  assert.equal(h.events.length, 2);
});

test('caps long-horizon setTimeout delay and avoids polling on non-Christmas dates', () => {
  const h = createHarness([2026, 3, 10, 8, 0, 0, 0]);
  assert.equal(h.document.documentElement.dataset.holiday, undefined);
  const firstDelay = [...h.timers.values()][0].delay;
  assert.ok(firstDelay <= 2147483000 && firstDelay > 20 * 24 * 60 * 60 * 1000);

  let hops = 0;
  while (h.document.documentElement.dataset.holiday !== 'christmas' && hops < 20) {
    h.fireNextTimer();
    hops++;
  }
  assert.equal(h.document.documentElement.dataset.holiday, 'christmas');
  assert.ok(hops < 15);
});

test('built site includes static Christmas coastal SVG scenes for both light and dark modes', async () => {
  for (const scene of ['coast-christmas-dawn.svg', 'coast-christmas-dusk.svg']) {
    const svg = await readFile(new URL(`../dist/${scene}`, import.meta.url), 'utf8');
    assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), `${scene}: valid SVG`);
  }
});
