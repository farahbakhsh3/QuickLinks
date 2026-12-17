"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");

test("release metadata is consistent and remains Manifest V3", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, pkg.version);
  assert.equal(pkg.license, "GPL-3.0-only");
});

test("extension page loads only packaged local JavaScript", () => {
  const html = fs.readFileSync(path.join(root, "newtab.html"), "utf8");
  const scriptSources = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((match) => match[1]);
  assert.ok(scriptSources.length > 0);
  assert.ok(scriptSources.every((src) => !/^https?:\/\//i.test(src)), "Remote executable scripts are not permitted");
  assert.ok(scriptSources.every((src) => !src.startsWith("/") && !src.includes("..")), "Script paths must remain inside the extension package");
});

test("extension CSP does not enable eval or remote executable script sources", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const csp = manifest.content_security_policy?.extension_pages || "";
  const scriptDirective = csp.split(";").map((part) => part.trim()).find((part) => part.startsWith("script-src "));
  assert.equal(scriptDirective, "script-src 'self'");
  assert.doesNotMatch(scriptDirective, /unsafe-eval|unsafe-inline|https?:/i);
});

test("host permissions remain limited to HTTP and HTTPS URL patterns", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  assert.deepEqual(manifest.host_permissions, ["http://*/*", "https://*/*"]);
  assert.ok(!manifest.permissions.includes("tabs"));
  assert.ok(!manifest.permissions.includes("history"));
  assert.ok(!manifest.permissions.includes("cookies"));
});

test("development dependencies are locked and CI uses npm ci", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  const workflow = fs.readFileSync(path.join(root, ".github/workflows/tests.yml"), "utf8");
  assert.equal(lock.lockfileVersion, 3);
  assert.equal(lock.version, pkg.version);
  assert.deepEqual(lock.packages[""].devDependencies, pkg.devDependencies);
  for (const [name, version] of Object.entries(pkg.devDependencies))
    assert.equal(lock.packages[`node_modules/${name}`].version, version);
  assert.match(workflow, /npm ci/);
  assert.doesNotMatch(workflow, /npm install --no-package-lock/);
});

test("runtime package dependencies remain empty", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.ok(pkg.devDependencies.playwright);
  assert.ok(pkg.devDependencies["axe-core"]);
});


test("quality documentation and test commands remain synchronized", () => {
  const requiredDocs = [
    "docs/SECURITY_HARDENING_V3.md",
    "docs/RELIABILITY_TESTING_3_1.md",
    "docs/BROWSER_INTEGRATION_TESTING_3_2.md",
    "docs/PERFORMANCE_OPTIMIZATION_3_3.md",
    "docs/ACCESSIBILITY_AUDIT_3_4.md",
    "docs/FINAL_RELEASE_AUDIT_3_5.md",
    "docs/ARCHITECTURE_REVIEW_3_0.md",
    "docs/RELEASE_HISTORY.md",
    "docs/WIDGET_SETTINGS.md",
  ];
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  for (const relativePath of requiredDocs) {
    assert.ok(fs.existsSync(path.join(root, relativePath)), `Missing documentation: ${relativePath}`);
    assert.ok(readme.includes(relativePath), `README must link ${relativePath}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.scripts["test:all"], "npm test && npm run test:browser && npm run test:release");
  assert.ok(pkg.scripts["test:browser"].includes("tests/browser/*.test.js"));
  assert.ok(pkg.scripts["test:release"].includes("tests/release-audit.test.js"));
  assert.match(readme, /npm run test:all/);
  assert.match(fs.readFileSync(path.join(root, "CONTRIBUTING.md"), "utf8"), /npm run test:all/);
});

test("3.9.0 release candidate metadata and release notes are aligned", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  const notesPath = path.join(root, "docs/RELEASE_NOTES_3.9.0.md");
  assert.equal(manifest.version, "3.9.0");
  assert.equal(pkg.version, "3.9.0");
  assert.equal(lock.version, "3.9.0");
  assert.equal(lock.packages[""].version, "3.9.0");
  assert.ok(fs.existsSync(notesPath), "Release notes must be present");
  const notes = fs.readFileSync(notesPath, "utf8");
  assert.match(notes, /QuickLinks 3\.9\.0/);
  assert.match(notes, /Release candidate/);
});
