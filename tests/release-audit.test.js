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
    "docs/ARCHITECTURE.md",
    "docs/FEATURES.md",
    "docs/DATA_STORAGE_AND_RECOVERY.md",
    "docs/SECURITY_AND_PRIVACY.md",
    "docs/TESTING.md",
    "docs/RELEASING.md",
    "docs/EXTENSION_ID.md",
    "docs/WEATHER_CITY_SEARCH_LIFECYCLE.md",
    "docs/LINK_CONTEXT_MENU_4.1.0.md",
    "docs/GOOGLE_SEARCH_WIDGET_4.2.0.md",
    "docs/DASHBOARD_LAYOUT_4.2.1.md",
    "docs/GOOGLE_SEARCH_HEADING_4.2.2.md",
    "docs/BACKGROUND_LINK_PANEL_4.3.3.md",
    "docs/RELEASE_NOTES_5.1.0.md",
    "docs/VISUAL_DESIGN_SYSTEM_5.2.0.md",
    "docs/SHORTCUT_CARD_DESIGN_5.2.1.md",
    "docs/BACKGROUND_SETTINGS_5.3.0.md",
    "docs/RELEASE_NOTES_5.3.0.md",
    "docs/RELEASE_NOTES_4.2.2.md",
    "docs/RELEASE_NOTES_4.0.0.md",
    "docs/RELEASE_READINESS_4.0.0.md",
  ];
  const docsIndex = fs.readFileSync(path.join(root, "docs/README.md"), "utf8");
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  for (const relativePath of requiredDocs) {
    assert.ok(fs.existsSync(path.join(root, relativePath)), `Missing documentation: ${relativePath}`);
    assert.ok(docsIndex.includes(relativePath.slice("docs/".length)), `Documentation index must link ${relativePath}`);
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.equal(pkg.scripts["test:all"], "npm test && npm run test:browser && npm run test:release");
  assert.ok(pkg.scripts["test:browser"].includes("tests/browser/*.test.js"));
  assert.ok(pkg.scripts["test:release"].includes("tests/release-audit.test.js"));
  assert.match(readme, /npm run test:all/);
  assert.match(fs.readFileSync(path.join(root, "CONTRIBUTING.md"), "utf8"), /npm run test:all/);
});

test("5.3.0 release candidate metadata remains distinct from the latest published release", () => {
  const sourceVersion = "5.3.0";
  const latestPublishedVersion = "5.1.0";
  assert.equal(latestPublishedVersion, "5.1.0");
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  const notesPath = path.join(root, "docs/RELEASE_NOTES_5.3.0.md");
  const latestPublishedNotesPath = path.join(root, "docs/RELEASE_NOTES_5.1.0.md");
  const previousNotesPath = path.join(root, "docs/RELEASE_NOTES_4.2.2.md");
  const olderNotesPath = path.join(root, "docs/RELEASE_NOTES_4.0.0.md");
  const contextMenuGuide = path.join(root, "docs/LINK_CONTEXT_MENU_4.1.0.md");
  const googleSearchGuide = path.join(root, "docs/GOOGLE_SEARCH_WIDGET_4.2.0.md");
  const dashboardLayoutGuide = path.join(root, "docs/DASHBOARD_LAYOUT_4.2.1.md");
  const googleHeadingGuide = path.join(root, "docs/GOOGLE_SEARCH_HEADING_4.2.2.md");
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const docsIndex = fs.readFileSync(path.join(root, "docs/README.md"), "utf8");
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  assert.equal(manifest.version, sourceVersion);
  assert.equal(pkg.version, sourceVersion);
  assert.equal(lock.version, sourceVersion);
  assert.equal(lock.packages[""].version, sourceVersion);
  assert.ok(fs.existsSync(notesPath), "Current release-candidate notes must be present");
  assert.ok(fs.existsSync(latestPublishedNotesPath), "Latest published release notes must be present");
  assert.ok(fs.existsSync(previousNotesPath), "Previous published release notes must remain available");
  assert.ok(fs.existsSync(contextMenuGuide), "The 4.1.0 context-menu guide must be present");
  assert.ok(fs.existsSync(googleSearchGuide), "The 4.2.0 Google Search guide must be present");
  assert.ok(fs.existsSync(dashboardLayoutGuide), "The 4.2.1 dashboard layout guide must be present");
  assert.ok(fs.existsSync(googleHeadingGuide), "The 4.2.2 Google heading guide must be present");
  const notes = fs.readFileSync(notesPath, "utf8");
  assert.match(notes, /QuickLinks v5\.3\.0/);
  assert.match(notes, /Status:\*\* Release candidate; publication pending/);
  assert.match(notes, /Git tag:\*\* Pending/);
  assert.match(notes, /GitHub Release:\*\* Pending/);
  const latestPublishedNotes = fs.readFileSync(latestPublishedNotesPath, "utf8");
  assert.match(latestPublishedNotes, /QuickLinks v5\.1\.0/);
  assert.match(latestPublishedNotes, /Status:\*\* Published/);
  assert.match(latestPublishedNotes, /Release date:\*\* 2026-12-26/);
  assert.match(latestPublishedNotes, /releases\/tag\/v5\.1\.0/);
  const previousNotes = fs.readFileSync(previousNotesPath, "utf8");
  assert.match(previousNotes, /QuickLinks 4\.2\.2/);
  assert.match(previousNotes, /Status:\*\* Published/);
  assert.match(previousNotes, /Release date:\*\* 2026-12-24/);
  assert.match(previousNotes, /releases\/tag\/v4\.2\.2/);
  const olderNotes = fs.readFileSync(olderNotesPath, "utf8");
  assert.match(olderNotes, /QuickLinks 4\.0\.0/);
  assert.match(olderNotes, /75da50bc7d06f8c07415ac9f94f1bbdc43c8273e/);
  assert.match(readme, /Source baseline.*QuickLinks 5\.3\.0/);\n  assert.match(readme, /Latest stable release:.*v5\.1\.0/);
  assert.match(readme, /Release status:.*Officially published on 26 December 2026/);
  assert.match(docsIndex, /Current source baseline:\*\* QuickLinks 5\.3\.0/);
  assert.match(docsIndex, /Latest published release:\*\* \[v5\.1\.0\]/);
  assert.match(docsIndex, /Publication status:\*\* v5\.3\.0 is a release candidate; its tag and GitHub Release are pending/);
  assert.match(changelog, /## \[5\.3\.0\] - 2026-12-31/);
  assert.match(changelog, /## \[5\.2\.1\] - Unreleased/);
  assert.match(changelog, /## \[5\.2\.0\] - Unreleased/);
  assert.match(changelog, /## \[5\.1\.0\] - 2026-12-26/);
  assert.match(changelog, /## \[4\.0\.0\] - 2026-12-18/);
  assert.match(changelog, /## \[4\.2\.2\] - 2026-12-24/);
  const previousRelease = fs.readFileSync(path.join(root, "docs/RELEASE_NOTES_3.9.0.md"), "utf8");
  assert.match(previousRelease, /Status:\*\* Published/);
});
