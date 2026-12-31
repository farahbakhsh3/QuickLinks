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
test("background module is packaged and wired into Appearance and Backup", () => {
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
