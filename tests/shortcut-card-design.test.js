"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const css = fs.readFileSync(path.join(__dirname, "..", "newtab.css"), "utf8");
const cardStyles = css.slice(css.lastIndexOf("/* QuickLinks 5.2.1"));

test("shortcut cards use compact shared dimensions and a clear visual hierarchy", () => {
  assert.match(cardStyles, /--card-min-height:\s*126px/);
  assert.match(cardStyles, /--card-icon-size:\s*44px/);
  assert.match(cardStyles, /grid-template-columns:\s*repeat\(auto-fill,\s*minmax\(124px,\s*1fr\)\)/);
  assert.match(cardStyles, /\.link-card\s*\{[^}]*min-height:\s*var\(--card-min-height\)/s);
  assert.match(cardStyles, /\.link-icon\s*\{[^}]*border:\s*1px solid var\(--line\)/s);
  assert.match(cardStyles, /\.link-group\s*\{[^}]*border-radius:\s*var\(--radius-pill\)/s);
  assert.match(cardStyles, /\.link-group\s*\{[^}]*text-overflow:\s*ellipsis/s);
});

test("shortcut card actions and drag states retain visible affordances", () => {
  assert.match(cardStyles, /\.card-menu\s*\{[^}]*width:\s*28px/s);
  assert.match(cardStyles, /\.add-link-card:hover\s*\{[^}]*border-style:\s*solid/s);
  assert.match(cardStyles, /\.link-card\.dragging\s*\{[^}]*cursor:\s*grabbing/s);
  assert.match(cardStyles, /\.link-card\.drag-over\s*\{[^}]*background:\s*var\(--accent-soft\)/s);
  assert.match(cardStyles, /@media\s*\(prefers-reduced-motion:\s*reduce\)[\s\S]*\.link-card:active:not\(\.add-link-card\)\s*\{\s*transform:\s*none/s);
});

test("narrow screens use a smaller card and icon without changing grid ownership", () => {
  assert.match(cardStyles, /@media\s*\(max-width:\s*480px\)/);
  assert.match(cardStyles, /\.link-card\s*\{[^}]*min-height:\s*118px/s);
  assert.match(cardStyles, /\.link-icon\s*\{[^}]*width:\s*40px/s);
});
