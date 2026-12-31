"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
function load(extra = {}) {
  const context = { Blob, Set, Date, URL, createImageBitmap: async () => ({ width: 10, height: 10, close() {} }), crypto: { randomUUID: () => "12345678-1234-1234-1234-123456789012" }, ...extra };
  context.globalThis = context;
  vm.runInNewContext(fs.readFileSync(path.join(root, "js/background-manager.js"), "utf8"), context);
  return { manager: context.BackgroundManager, context };
}
test("background preferences normalize safely and preserve valid modes", () => {
  const { manager } = load();
  assert.deepEqual(JSON.parse(JSON.stringify(manager.normalize({}))), { background: { mode: "default", color: "#202938", imageId: null, presetId: null, fit: "cover", showOnLinksPanel: false } });
  assert.equal(manager.normalize({ background: { showOnLinksPanel: true } }).background.showOnLinksPanel, true);
  assert.equal(manager.normalize({ background: { showOnLinksPanel: "true" } }).background.showOnLinksPanel, false);
  assert.equal(manager.normalize({ background: { mode: "color", color: "#abcdef" } }).background.color, "#abcdef");
  assert.equal(manager.normalize({ background: { mode: "image", imageId: "bg-12345678" } }).background.mode, "image");
  assert.equal(manager.normalize({ background: { mode: "image", imageId: "bad id" } }).background.mode, "image");
  assert.equal(manager.normalize({ background: { mode: "image", imageId: "bad id" } }).background.imageId, null);
  assert.equal(manager.normalize({ background: { mode: "color", color: "red" } }).background.color, "#202938");
  const preset = manager.normalize({ background: { mode: "preset", presetId: "nature-dawn-ridge", imageId: "bg-12345678" } }).background;
  assert.equal(preset.mode, "preset");
  assert.equal(preset.presetId, "nature-dawn-ridge");
  assert.equal(preset.imageId, "bg-12345678", "The dormant custom image reference must survive preset selection.");
  assert.equal(manager.normalize({ background: { mode: "preset", presetId: "invalid id" } }).background.mode, "default");
});
test("background image fit modes normalize to a safe allowlist and provide CSS styles", () => {
  const { manager } = load();
  const expected = {
    cover: { size: "cover", repeat: "no-repeat" },
    contain: { size: "contain", repeat: "no-repeat" },
    stretch: { size: "100% 100%", repeat: "no-repeat" },
    original: { size: "auto", repeat: "no-repeat" },
    width: { size: "100% auto", repeat: "no-repeat" },
    height: { size: "auto 100%", repeat: "no-repeat" },
    tile: { size: "auto", repeat: "repeat" },
  };
  for (const [fit, style] of Object.entries(expected)) {
    assert.equal(manager.normalize({ background: { mode: "image", fit } }).background.fit, fit);
    assert.deepEqual(JSON.parse(JSON.stringify(manager.fitStyle(fit))), style);
  }
  assert.equal(manager.normalize({ background: { mode: "image", fit: "url(javascript:alert(1))" } }).background.fit, "cover");
  assert.deepEqual(JSON.parse(JSON.stringify(manager.fitStyle("invalid"))), expected.cover);
});
test("background color presets provide separate immutable dark and light palettes", () => {
  const { manager } = load();
  const dark = manager.presetsForTheme("dark");
  const light = manager.presetsForTheme("light");
  assert.equal(dark.length, 8);
  assert.equal(light.length, 8);
  assert.equal(dark[0].color, "#202936");
  assert.equal(light[0].color, "#F5F2EB");
  assert.ok(dark.every(item => /^#[0-9a-f]{6}$/i.test(item.color) && item.name));
  assert.ok(light.every(item => /^#[0-9a-f]{6}$/i.test(item.color) && item.name));
  assert.notDeepEqual(dark.map(item => item.color), light.map(item => item.color));
  dark[0].color = "#000000";
  assert.equal(manager.presetsForTheme("dark")[0].color, "#202936");
  assert.equal(manager.presetsForTheme("system")[0].color, "#202936");
});
test("preset catalog loads once, filters by category, and returns immutable copies", async () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets/backgrounds/presets.json"), "utf8"));
  let fetchCalls = 0;
  const { manager } = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async (url) => {
      fetchCalls++;
      assert.equal(url, "chrome-extension://quicklinks/assets/backgrounds/presets.json");
      return { ok: true, json: async () => catalog };
    },
  });
  const categories = await manager.getCategories();
  assert.deepEqual(categories.map((item) => item.id), ["nature", "abstract", "architecture", "minimal"]);
  const presets = await manager.getPresets();
  assert.equal(presets.length, 74);
  assert.equal((await manager.getPresets("nature")).length, 22);
  const preset = await manager.getPreset("nature-dawn-ridge");
  assert.equal(preset.category, "nature");
  preset.title = "mutated";
  assert.notEqual((await manager.getPreset("nature-dawn-ridge")).title, "mutated");
  assert.equal(fetchCalls, 1);
});

test("preset catalog rejects unsafe or malformed packaged asset paths", async () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets/backgrounds/presets.json"), "utf8"));
  catalog.presets[0].src = "https://example.invalid/background.svg";
  const { manager } = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async () => ({ ok: true, json: async () => catalog }),
  });
  await assert.rejects(manager.getPresets(), /مشخصات یکی از تصاویر آماده معتبر نیست/);
});

test("preset catalog rejects duplicate IDs and unapproved license metadata", async () => {
  const sourceCatalog = JSON.parse(fs.readFileSync(path.join(root, "assets/backgrounds/presets.json"), "utf8"));
  const duplicate = structuredClone(sourceCatalog);
  duplicate.presets[1].id = duplicate.presets[0].id;
  const first = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async () => ({ ok: true, json: async () => duplicate }),
  });
  await assert.rejects(first.manager.getPresets(), /مشخصات یکی از تصاویر آماده معتبر نیست/);

  const unsupportedLicense = structuredClone(sourceCatalog);
  unsupportedLicense.presets[0].license = "UNKNOWN";
  const second = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async () => ({ ok: true, json: async () => unsupportedLicense }),
  });
  await assert.rejects(second.manager.getPresets(), /مشخصات یکی از تصاویر آماده معتبر نیست/);
});

test("preset apply resolves only extension-local URLs and falls back for unknown IDs", async () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets/backgrounds/presets.json"), "utf8"));
  const properties = new Map();
  const rootElement = {
    dataset: {},
    style: {
      setProperty: (key, value) => properties.set(key, value),
      removeProperty: (key) => properties.delete(key),
    },
  };
  const { manager } = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async () => ({ ok: true, json: async () => catalog }),
    document: { documentElement: rootElement },
  });
  await manager.apply({ background: { mode: "preset", presetId: "nature-dawn-ridge", fit: "contain", showOnLinksPanel: true } });
  assert.equal(rootElement.dataset.backgroundMode, "preset");
  assert.equal(rootElement.dataset.backgroundOnLinksPanel, "true");
  assert.match(properties.get("--dashboard-custom-background"), /chrome-extension:\/\/quicklinks\/assets\/backgrounds\/nature\/nature-dawn-ridge\.svg/);
  assert.equal(properties.get("--dashboard-background-size"), "contain");
  assert.equal(properties.get("--dashboard-background-position"), "center");
  await manager.apply({ background: { mode: "preset", presetId: "missing-preset" } });
  assert.equal(rootElement.dataset.backgroundMode, "default");
  const restored = await manager.validatePresetSettings({ background: { mode: "preset", presetId: "missing-preset" } });
  assert.equal(restored.background.mode, "default");
  assert.equal(restored.background.presetId, null);
});

test("background file validation rejects unsupported MIME types and files above 5 MiB", async () => {
  const { manager } = load();
  await assert.rejects(manager.validateFile({ type: "image/svg+xml", size: 20 }), /PNG، JPEG یا WebP/);
  await assert.rejects(manager.validateFile({ type: "image/png", size: 5 * 1024 * 1024 + 1 }), /PNG، JPEG یا WebP/);
});
test("background validation checks decoded image dimensions", async () => {
  const { manager, context } = load();
  context.createImageBitmap = async () => ({ width: 12001, height: 1, close() {} });
  await assert.rejects(manager.validateFile({ type: "image/png", size: 10 }), /ابعاد تصویر/);
});
test("background module is packaged and wired into Settings and Backup", () => {
  const html = fs.readFileSync(path.join(root, "newtab.html"), "utf8");
  const js = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const settings = fs.readFileSync(path.join(root, "js/app/controllers/settings-controller.js"), "utf8");
  const backup = fs.readFileSync(path.join(root, "js/backup-manager.js"), "utf8");
  assert.match(html, /js\/background-manager\.js/);
  assert.match(html, /id="settingsBackgroundMode"/);
  assert.match(html, /id="backgroundColorPalette"/);
  assert.match(html, /id="settingsBackgroundFile"/);
  assert.match(html, /id="settingsBackgroundFit"/);
  assert.match(html, /id="settingsBackgroundShowInLinksPanel"/);
  assert.match(settings, /settingsBackgroundShowInLinksPanel/);
  assert.match(settings, /this\.backgroundManager\.put/);
  assert.match(settings, /this\.backgroundManager\.apply/);
  assert.match(backup, /version: 3/);
  assert.match(backup, /backgroundImage/);
  assert.match(settings, /getPreset/);
  assert.match(settings, /backgroundPresetGallery/);
});

test("version 3 backup includes an inactive custom image while a preset is active", async () => {
  const source = fs.readFileSync(path.join(root, "js/backup-manager.js"), "utf8");
  let exportedBlob = null;
  const requestedIds = [];
  const context = {
    Blob,
    URL: {
      createObjectURL: (blob) => { exportedBlob = blob; return "blob:backup"; },
      revokeObjectURL() {},
    },
    BackgroundManager: {
      get: async (id) => { requestedIds.push(id); return { blob: new Blob(["image"], { type: "image/png" }) }; },
      toDataUrl: async () => "data:image/png;base64,aGVsbG8=",
    },
    StorageService: { getIconRecord: async () => null },
    document: { createElement: () => ({ click() {} }) },
    setTimeout() {},
  };
  vm.runInNewContext(source + ";globalThis.__backup = BackupManager;", context);
  await context.__backup.download({
    links: [],
    settings: { background: { mode: "preset", presetId: "nature-dawn-ridge", imageId: "bg-12345678" } },
  });
  assert.deepEqual(requestedIds, ["bg-12345678"]);
  const payload = JSON.parse(await exportedBlob.text());
  assert.equal(payload.data.settings.background.mode, "preset");
  assert.equal(payload.data.settings.background.presetId, "nature-dawn-ridge");
  assert.equal(payload.backgroundImage, "data:image/png;base64,aGVsbG8=");
});

test("backup export tolerates a missing inactive custom image on another profile", async () => {
  const source = fs.readFileSync(path.join(root, "js/backup-manager.js"), "utf8");
  let exportedBlob = null;
  const context = {
    Blob,
    URL: {
      createObjectURL: (blob) => { exportedBlob = blob; return "blob:backup"; },
      revokeObjectURL() {},
    },
    BackgroundManager: {
      get: async () => null,
      toDataUrl: async () => { throw new Error("Missing records must not be serialized."); },
    },
    StorageService: { getIconRecord: async () => null },
    document: { createElement: () => ({ click() {} }) },
    setTimeout() {},
  };
  vm.runInNewContext(source + ";globalThis.__backup = BackupManager;", context);
  await context.__backup.download({
    links: [],
    settings: { background: { mode: "preset", presetId: "nature-dawn-ridge", imageId: "bg-from-another-profile" } },
  });
  const payload = JSON.parse(await exportedBlob.text());
  assert.equal(payload.data.settings.background.mode, "preset");
  assert.equal(payload.backgroundImage, null);
});

test("backup restore keeps a valid preset and safely defaults an unknown preset", async () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, "assets/backgrounds/presets.json"), "utf8"));
  const { manager } = load({
    chrome: { runtime: { getURL: (asset) => "chrome-extension://quicklinks/" + asset } },
    fetch: async () => ({ ok: true, json: async () => catalog }),
  });
  const context = {
    URL,
    BackgroundManager: manager,
    StorageService: { normalize: (value) => ({ ...value, settings: manager.normalize(value.settings) }) },
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, "js/backup-manager.js"), "utf8") + ";globalThis.__backup = BackupManager;", context);
  const makeFile = (presetId) => new Blob([JSON.stringify({
    format: "QuickLinksBackup",
    version: 3,
    data: {
      links: [],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark", background: { mode: "preset", presetId, imageId: "bg-12345678" } },
    },
    icons: {},
    backgroundImage: null,
  })], { type: "application/json" });
  const valid = await context.__backup.read(makeFile("nature-dawn-ridge"));
  assert.equal(valid.data.settings.background.mode, "preset");
  assert.equal(valid.data.settings.background.presetId, "nature-dawn-ridge");
  assert.equal(valid.data.settings.background.imageId, null, "Missing local custom-image bytes must not leave a dangling ID.");
  const unknown = await context.__backup.read(makeFile("unknown-preset"));
  assert.equal(unknown.data.settings.background.mode, "default");
  assert.equal(unknown.data.settings.background.presetId, null);
});

test("settings and backup controllers preserve dormant custom image references when a preset is active", () => {
  const settings = fs.readFileSync(path.join(root, "js/app/controllers/settings-controller.js"), "utf8");
  const backup = fs.readFileSync(path.join(root, "js/app/controllers/backup-controller.js"), "utf8");
  assert.match(settings, /this\.#draft\.background\.imageId = this\.#backgroundOriginalImageId/);
  assert.match(backup, /\.\.\.background,\s*imageId: importedBackgroundId/);
});

test("version 3 backups preserve icon payloads from version 2", () => {
  const context = {
    URL,
    StorageService: { normalize: (value) => value },
  };
  vm.runInNewContext(
    fs.readFileSync(path.join(root, "js/backup-manager.js"), "utf8") +
      ";globalThis.__backup = BackupManager;",
    context,
  );
  const result = context.__backup.validate({
    format: "QuickLinksBackup",
    version: 3,
    data: {
      links: [{
        id: "link-1",
        title: "Example",
        url: "https://example.com/",
        groupId: "general",
        order: 0,
        iconType: "custom",
      }],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark", background: { mode: "color", color: "#123456", showOnLinksPanel: true } },
    },
    icons: {
      "link-1": {
        data: "data:image/png;base64,aGVsbG8=",
        kind: "custom",
      },
    },
    backgroundImage: null,
  });
  assert.equal(result.icons["link-1"].kind, "custom");
  assert.equal(result.icons["link-1"].data, "data:image/png;base64,aGVsbG8=");
  assert.equal(result.data.settings.background.mode, "color");
  assert.equal(result.data.settings.background.color, "#123456");
  assert.equal(result.data.settings.background.showOnLinksPanel, true);
});
