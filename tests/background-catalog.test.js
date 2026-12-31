"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const catalogPath = path.join(root, "assets/backgrounds/presets.json");

function loadCatalog() {
  return JSON.parse(fs.readFileSync(catalogPath, "utf8"));
}

test("background preset catalog defines the four supported categories and twelve presets", () => {
  const catalog = loadCatalog();
  assert.equal(catalog.schemaVersion, 1);
  assert.deepEqual(
    catalog.categories.map((item) => item.id),
    ["nature", "abstract", "architecture", "minimal"],
  );
  assert.equal(catalog.presets.length, 12);
  for (const category of catalog.categories) {
    assert.equal(catalog.presets.filter((item) => item.category === category.id).length, 3);
  }
});

test("background preset IDs, metadata, and asset paths are unique and safe", () => {
  const catalog = loadCatalog();
  const ids = new Set();
  const assets = new Set();
  const categories = new Set(catalog.categories.map((item) => item.id));
  const fitModes = new Set(["cover", "contain", "stretch", "original", "width", "height", "tile"]);

  for (const preset of catalog.presets) {
    assert.match(preset.id, /^[a-z0-9]+(?:-[a-z0-9]+)+$/);
    assert.equal(ids.has(preset.id), false, "Preset IDs must be unique.");
    ids.add(preset.id);
    assert.equal(typeof preset.title, "string");
    assert.ok(preset.title.trim().length > 0);
    assert.ok(categories.has(preset.category));
    assert.ok(fitModes.has(preset.fit));
    assert.equal(preset.position, "center");
    assert.equal(preset.license, "GPL-3.0-only");

    assert.equal(preset.thumbnail, preset.src, "SVG presets reuse the lightweight vector asset as their thumbnail.");
    for (const assetPath of [preset.src]) {
      assert.equal(typeof assetPath, "string");
      assert.match(assetPath, /^assets\/backgrounds\/(nature|abstract|architecture|minimal)\/[a-z0-9-]+\.svg$/);
      assert.ok(assetPath.startsWith("assets/backgrounds/" + preset.category + "/"));
      assert.equal(assetPath.includes(".."), false);
      assert.equal(assetPath.includes("://"), false);
      assert.equal(assets.has(assetPath), false, "Each preset should use a unique asset path.");
      assets.add(assetPath);
      const absolutePath = path.resolve(root, assetPath);
      assert.ok(absolutePath.startsWith(path.join(root, "assets", "backgrounds") + path.sep));
      assert.equal(fs.existsSync(absolutePath), true, "Catalog asset must exist: " + assetPath);
      const svg = fs.readFileSync(absolutePath, "utf8");
      assert.ok(fs.statSync(absolutePath).size <= 32 * 1024, "Each vector preset should stay lightweight.");
      assert.match(svg, /^<svg\s/);
      assert.match(svg, /viewBox="0 0 1920 1080"/);
      assert.doesNotMatch(svg, /<script\b|\bon[a-z]+\s*=|\bhref\s*=|javascript:/i);
      assert.doesNotMatch(svg.replace(/xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, ""), /https?:\/\//i);
    }
  }
});

test("the complete preset library stays within a small offline asset budget", () => {
  const catalog = loadCatalog();
  const totalBytes = catalog.presets.reduce((total, preset) => {
    return total + fs.statSync(path.join(root, preset.src)).size;
  }, 0);
  assert.ok(totalBytes <= 128 * 1024, "Bundled preset artwork must remain under 128 KiB total.");
});

test("background preset artwork declares original offline SVG assets only", () => {
  const attribution = fs.readFileSync(
    path.join(root, "assets/backgrounds/ATTRIBUTION.md"),
    "utf8",
  );
  assert.match(attribution, /original vector illustrations/i);
  assert.match(attribution, /GPL-3\.0-only/);
  assert.match(attribution, /no third-party/i);
});
