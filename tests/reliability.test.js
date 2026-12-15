const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");

function load(sourcePath, exportName, globals = {}) {
  const source = fs.readFileSync(path.join(root, sourcePath), "utf8");
  const context = { console, URL, Blob, Date, Intl, Number, String, Array, Object, Map, Set, Error, ...globals };
  vm.runInNewContext(source + "\\n;globalThis.__export = " + exportName + ";", context);
  return context.__export;
}

function fakeElement() {
  const listeners = new Map();
  const classes = new Set();
  return {
    value: "",
    textContent: "",
    className: "",
    hidden: false,
    disabled: false,
    checked: false,
    children: [],
    attributes: {},
    dataset: {},
    classList: {
      add(name) { classes.add(name); },
      remove(name) { classes.delete(name); },
      toggle(name, force) {
        const enabled = force === undefined ? !classes.has(name) : Boolean(force);
        if (enabled) classes.add(name);
        else classes.delete(name);
        return enabled;
      },
      contains(name) { return classes.has(name); },
    },
    append(...items) { this.children.push(...items); },
    appendChild(item) { this.children.push(item); return item; },
    replaceChildren(...items) { this.children = [...items]; },
    addEventListener(type, handler) {
      const current = listeners.get(type) || [];
      current.push(handler);
      listeners.set(type, current);
    },
    dispatch(type, event = {}) {
      for (const handler of listeners.get(type) || []) handler({ target: this, ...event });
    },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    querySelectorAll(selector) {
      return selector === "button" ? this.children.filter(item => item.tagName === "BUTTON") : [];
    },
    focus() {},
  };
}

test("Widget Settings Registry binds real change callbacks to the shared settings draft", () => {
  const elements = new Map([
    "settingsClockShowDate",
    "settingsClockShowSeconds",
    "settingsClockFormat",
    "settingsCalendarDetails",
  ].map(id => [id, fakeElement()]));
  const registry = load("js/widget-settings-registry.js", "WidgetSettingsRegistry", {
    document: { getElementById: id => elements.get(id) || null },
  });
  const handlers = new Map();
  registry.bindControls((id, handler) => handlers.set(id, handler));
  const draft = {
    widgets: {
      clock: { enabled: true, showDate: true, showSeconds: true, hourCycle: "h23" },
      calendar: { enabled: true, showDetails: true },
      weather: { enabled: true },
    },
    weather: { enabled: true },
  };

  handlers.get("settingsClockShowDate")(draft, false);
  handlers.get("settingsClockShowSeconds")(draft, false);
  handlers.get("settingsClockFormat")(draft, "h12");
  handlers.get("settingsCalendarDetails")(draft, false);

  assert.deepEqual(JSON.parse(JSON.stringify(draft.widgets.clock)), {
    enabled: true, showDate: false, showSeconds: false, hourCycle: "h12",
  });
  assert.equal(draft.widgets.calendar.showDetails, false);
  assert.equal(draft.weather.enabled, true);
});

test("Weather city search ignores an older response after a newer query completes", async () => {
  const ids = [
    "weatherStatus", "weatherContent", "weatherWidget", "weatherSettingsBtn",
    "weatherRefreshBtn", "weatherSearchBtn", "weatherCitySearch",
    "weatherTemperatureUnit", "weatherWindUnit", "weatherLocationResults",
    "weatherSelectedLocation", "weatherSettingsStatus", "weatherCityName",
  ];
  const elements = new Map(ids.map(id => [id, fakeElement()]));
  const pending = [];
  const weatherApi = {
    searchLocations(query) {
      return new Promise(resolve => pending.push({ query, resolve }));
    },
  };
  const weather = load("js/weather/weather-widget.js", "WeatherWidget", {
    document: {
      getElementById: id => elements.get(id) || null,
      createElement: tag => Object.assign(fakeElement(), { tagName: String(tag).toUpperCase() }),
    },
    WeatherApi: weatherApi,
    WeatherCache: { async load() { return null; }, async save() {} },
  });
  weather.init({ getSettings: () => ({ enabled: false, location: null }) });
  weather.openSettings({ enabled: false, location: null, temperatureUnit: "celsius", windSpeedUnit: "kmh" });

  const searchInput = elements.get("weatherCitySearch");
  const searchButton = elements.get("weatherSearchBtn");
  searchInput.value = "Old City";
  searchInput.dispatch("input");
  searchButton.onclick();
  searchInput.value = "New City";
  searchInput.dispatch("input");
  searchButton.onclick();

  assert.deepEqual(pending.map(item => item.query), ["Old City", "New City"]);
  pending[1].resolve([{ id: 2, name: "New City", latitude: 10, longitude: 20, country: "Test" }]);
  await new Promise(resolve => setImmediate(resolve));
  pending[0].resolve([{ id: 1, name: "Old City", latitude: 30, longitude: 40, country: "Test" }]);
  await new Promise(resolve => setImmediate(resolve));

  const resultButtons = elements.get("weatherLocationResults").children;
  assert.equal(resultButtons.length, 1);
  assert.equal(resultButtons[0].textContent, "New City، Test");
});

test("StorageService preserves the active generation when the metadata commit fails", async () => {
  const store = {};
  let failMetadata = false;
  let generation = 0;
  const chrome = {
    storage: {
      sync: {
        async get(key) {
          if (key === null) return { ...store };
          return key in store ? { [key]: store[key] } : {};
        },
        async set(values) {
          if (failMetadata && Object.hasOwn(values, "quicklinks_meta"))
            throw new Error("simulated metadata commit failure");
          Object.assign(store, values);
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys]) delete store[key];
        },
      },
      local: { async get() { return {}; }, async set() {}, async remove() {} },
    },
  };
  const storage = load("js/storage.js", "StorageService", {
    chrome,
    crypto: { randomUUID: () => "generation-" + (++generation) },
  });
  const groups = [{ id: "general", name: "General" }];
  const saved = {
    links: [{ id: "stable", title: "Stable", url: "https://stable.example", groupId: "general", order: 1 }],
    groups,
    settings: { theme: "dark" },
  };

  await storage.save(saved);
  const activeGeneration = store.quicklinks_meta.generation;
  failMetadata = true;
  await assert.rejects(
    () => storage.save({
      links: [{ id: "replacement", title: "Replacement", url: "https://replacement.example", groupId: "general", order: 1 }],
      groups,
      settings: { theme: "light" },
    }),
    /simulated metadata commit failure/,
  );

  assert.equal(store.quicklinks_meta.generation, activeGeneration);
  const generations = Object.keys(store).filter(key => /^quicklinks_v2_.*_links_/.test(key));
  assert.equal(generations.length, 1);
  assert.ok(generations[0].includes(activeGeneration));
  const restored = await storage.load();
  assert.equal(restored.links[0].id, "stable");
  assert.equal(restored.settings.theme, "dark");
});
