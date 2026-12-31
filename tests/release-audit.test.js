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

test("source and published release metadata stay consistent before and after publication", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(fs.readFileSync(path.join(root, "package-lock.json"), "utf8"));
  const sourceVersion = manifest.version;
  const readme = fs.readFileSync(path.join(root, "README.md"), "utf8");
  const docsIndex = fs.readFileSync(path.join(root, "docs/README.md"), "utf8");
  const changelog = fs.readFileSync(path.join(root, "CHANGELOG.md"), "utf8");
  const latestMatch = readme.match(/\*\*Latest stable release:\*\* \[QuickLinks v(\d+\.\d+\.\d+)\]/);
  const indexLatestMatch = docsIndex.match(/\*\*Latest published release:\*\* \[v(\d+\.\d+\.\d+)\]/);
  assert.ok(latestMatch, "README must identify the latest stable release.");
  assert.ok(indexLatestMatch, "Documentation index must identify the latest published release.");
  const latestPublishedVersion = latestMatch[1];
  assert.equal(indexLatestMatch[1], latestPublishedVersion);
  const versionParts = (value) => value.split(".").map(Number);
  const sourceParts = versionParts(sourceVersion);
  const publishedParts = versionParts(latestPublishedVersion);
  const comparison = sourceParts[0] - publishedParts[0] ||
    sourceParts[1] - publishedParts[1] ||
    sourceParts[2] - publishedParts[2];
  assert.ok(comparison >= 0, "The source version cannot be older than the latest published release.");

  const notesPath = path.join(root, \`docs/RELEASE_NOTES_\${sourceVersion}.md\`);
  const latestPublishedNotesPath = path.join(root, \`docs/RELEASE_NOTES_\${latestPublishedVersion}.md\`);
  const previousNotesPath = path.join(root, "docs/RELEASE_NOTES_4.2.2.md");
  const olderNotesPath = path.join(root, "docs/RELEASE_NOTES_4.0.0.md");
  const contextMenuGuide = path.join(root, "docs/LINK_CONTEXT_MENU_4.1.0.md");
  const googleSearchGuide = path.join(root, "docs/GOOGLE_SEARCH_WIDGET_4.2.0.md");
  const dashboardLayoutGuide = path.join(root, "docs/DASHBOARD_LAYOUT_4.2.1.md");
  const googleHeadingGuide = path.join(root, "docs/GOOGLE_SEARCH_HEADING_4.2.2.md");
  assert.equal(pkg.version, sourceVersion);
  assert.equal(lock.version, sourceVersion);
  assert.equal(lock.packages[""].version, sourceVersion);
  for (const requiredPath of [
    notesPath, latestPublishedNotesPath, previousNotesPath, olderNotesPath,
    contextMenuGuide, googleSearchGuide, dashboardLayoutGuide, googleHeadingGuide,
  ]) assert.ok(fs.existsSync(requiredPath), \`Missing release or feature document: \${path.basename(requiredPath)}\`);

  const notes = fs.readFileSync(notesPath, "utf8");
  const latestPublishedNotes = fs.readFileSync(latestPublishedNotesPath, "utf8");
  assert.match(notes, new RegExp(\`QuickLinks v\${sourceVersion.replaceAll(".", "\\\\.")}\`));
  assert.match(latestPublishedNotes, new RegExp(\`QuickLinks v\${latestPublishedVersion.replaceAll(".", "\\\\.")}\`));
  assert.match(latestPublishedNotes, /Status:\*\* Published/);
  assert.match(latestPublishedNotes, /Release date:\*\* \d{4}-\d{2}-\d{2}/);
  assert.match(latestPublishedNotes, new RegExp(\`releases/tag/v\${latestPublishedVersion.replaceAll(".", "\\\\.")}\`));

  if (sourceVersion === latestPublishedVersion) {
    assert.match(notes, /Status:\*\* Published/);
    assert.match(notes, /Release date:\*\* \d{4}-\d{2}-\d{2}/);
    assert.match(notes, new RegExp(\`releases/tag/v\${sourceVersion.replaceAll(".", "\\\\.")}\`));
    assert.match(readme, /Release status:.*Officially published/);
    assert.match(docsIndex, new RegExp(\`Publication status:\\\\*\\\\* v\${sourceVersion.replaceAll(".", "\\\\.")} is officially published\`));
  } else {
    assert.match(notes, /Status:\*\* Release candidate; publication pending/);
    assert.match(notes, /Git tag:\*\* Pending/);
    assert.match(notes, /GitHub Release:\*\* Pending/);
    assert.match(readme, /Release status:.*Officially published/);
    assert.match(docsIndex, new RegExp(\`Publication status:\\\\*\\\\* v\${sourceVersion.replaceAll(".", "\\\\.")} is a release candidate\`));
  }
  assert.match(readme, new RegExp(\`Source baseline.*QuickLinks \${sourceVersion.replaceAll(".", "\\\\.")}\`));
  assert.match(readme, new RegExp(\`Latest stable release:.*v\${latestPublishedVersion.replaceAll(".", "\\\\.")}\`));
  assert.match(docsIndex, new RegExp(\`Current source baseline:\\\\*\\\\* QuickLinks \${sourceVersion.replaceAll(".", "\\\\.")}\`));

  const sourceVersionPattern = sourceVersion.replaceAll(".", "\\\\.");
  assert.match(changelog, new RegExp(\`## \\\\[ \${sourceVersionPattern} \\\\] - \\\\d{4}-\\\\d{2}-\\\\d{2}\`.replaceAll(" ", "")));
  assert.match(changelog, /## \[5\.2\.1\] - Unreleased/);
  assert.match(changelog, /## \[5\.2\.0\] - Unreleased/);
  assert.match(changelog, /## \[5\.1\.0\] - 2026-12-26/);
  assert.match(changelog, /## \[4\.0\.0\] - 2026-12-18/);
  assert.match(changelog, /## \[4\.2\.2\] - 2026-12-24/);

  const previousNotes = fs.readFileSync(previousNotesPath, "utf8");
  assert.match(previousNotes, /QuickLinks 4\.2\.2/);
  assert.match(previousNotes, /Status:\*\* Published/);
  assert.match(previousNotes, /Release date:\*\* 2026-12-24/);
  assert.match(previousNotes, /releases\/tag\/v4\.2\.2/);
  const olderNotes = fs.readFileSync(olderNotesPath, "utf8");
  assert.match(olderNotes, /QuickLinks 4\.0\.0/);
  assert.match(olderNotes, /75da50bc7d06f8c07415ac9f94f1bbdc43c8273e/);
  const previousRelease = fs.readFileSync(path.join(root, "docs/RELEASE_NOTES_3.9.0.md"), "utf8");
  assert.match(previousRelease, /Status:\*\* Published/);
});
