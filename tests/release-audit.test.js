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

test("runtime package dependencies remain empty", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  assert.deepEqual(pkg.dependencies || {}, {});
  assert.ok(pkg.devDependencies.playwright);
  assert.ok(pkg.devDependencies["axe-core"]);
});
