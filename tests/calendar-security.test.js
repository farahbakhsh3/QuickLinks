const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function loadCalendar(overrides = {}) {
  const source = fs.readFileSync(
    path.join(root, "js/calendar/calendar-data-manager.js"),
    "utf8",
  );
  const sandbox = {
    console,
    chrome: { storage: { local: { async get() { return {}; }, async set() {} } } },
    fetch: async () => { throw new Error("Unexpected network request"); },
    AbortController,
    TextDecoder,
    URL,
    setTimeout,
    clearTimeout,
    ...overrides,
  };
  vm.runInNewContext(source, sandbox);
  return sandbox.CalendarDataManager;
}

test("CalendarDataManager cancels streamed responses that exceed 1 MiB without Content-Length", async () => {
  let cancelled = 0;
  const manager = loadCalendar({
    fetch: async () => ({
      ok: true,
      headers: { get: () => null },
      body: {
        getReader() {
          let sent = false;
          return {
            async read() {
              if (sent) return { done: true };
              sent = true;
              return { done: false, value: new Uint8Array(1024 * 1024 + 1) };
            },
            async cancel() { cancelled++; },
            releaseLock() {},
          };
        },
      },
    }),
  });

  await assert.rejects(() => manager.loadYear(1406), /too large/i);
  assert.equal(cancelled, 2);
});

test("CalendarDataManager applies its timeout to stalled network requests", async () => {
  const manager = loadCalendar({
    setTimeout(callback) {
      callback();
      return 1;
    },
    clearTimeout() {},
    fetch: async (_url, options) => {
      if (options.signal.aborted) {
        const error = new Error("aborted");
        error.name = "AbortError";
        throw error;
      }
      throw new Error("Request should have been aborted");
    },
  });

  await assert.rejects(() => manager.loadYear(1406), /timed out/i);
});
