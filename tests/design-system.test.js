"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "..", "newtab.css"), "utf8");

test("shared design tokens cover spacing, shape, elevation, motion, and focus", () => {
  for (const token of [
    "--space-1", "--space-2", "--space-3", "--space-4", "--space-5", "--space-6", "--space-7",
    "--radius-xs", "--radius-sm", "--radius-md", "--radius-lg", "--radius-xl", "--radius-pill",
    "--shadow-panel", "--shadow-card", "--shadow-card-hover",
    "--motion-fast", "--motion-base", "--motion-slow",
    "--focus-outline", "--focus-offset", "--control-height",
  ]) {
    assert.ok(css.includes(token + ":"), "Missing design token: " + token);
  }
});

test("primary dashboard surfaces consume shared shape and elevation tokens", () => {
  assert.match(css, /\.link-card\s*\{[^}]*border-radius:\s*var\(--radius-lg\)/s);
  assert.match(css, /\.link-card\s*\{[^}]*box-shadow:\s*var\(--shadow-card\)/s);
  assert.match(css, /\.widget-box\s*\{[^}]*border-radius:\s*var\(--radius-md\)/s);
  assert.match(css, /\.widget-box\s*\{[^}]*box-shadow:\s*var\(--shadow-panel\)/s);
  assert.match(css, /\.links-panel\s*\{[^}]*border-radius:\s*var\(--radius-md\)/s);
});

test("motion is reduced when the operating system requests reduced motion", () => {
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(css, /transition-duration:\s*0\.01ms\s*!important/);
  assert.match(css, /\.link-card:hover\s*\{\s*transform:\s*none/s);
});

test("shortcut action menu remains visible to touch and keyboard users", () => {
  assert.match(css, /\.link-card:focus-within\s+\.card-menu/);
  assert.match(css, /@media\s*\(hover:\s*hover\)\s+and\s+\(pointer:\s*fine\)/);
  assert.match(css, /\.card-menu:focus-visible/);
});
