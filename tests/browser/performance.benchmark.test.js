"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");

const projectRoot = path.resolve(__dirname, "../..");
const extensionId = "hlemnomoachckgioealmjnlejpinebmb";
const extensionUrl = `chrome-extension://${extensionId}/newtab.html`;
const tinyImage = "data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=";

test("dashboard rendering benchmark covers 500, 1000, and 2000 shortcuts without network noise", { timeout: 60000 }, async (t) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quicklinks-perf-"));
  const context = await chromium.launchPersistentContext(profile, {
    headless: false,
    args: [
      `--disable-extensions-except=${projectRoot}`,
      `--load-extension=${projectRoot}`,
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });
  context.setDefaultTimeout(15000);
  context.setDefaultNavigationTimeout(15000);
  context.setDefaultTimeout(15000);
  context.setDefaultNavigationTimeout(15000);
  t.after(async () => {
    await context.close();
    fs.rmSync(profile, { recursive: true, force: true });
  });

  const page = await context.newPage();
  await page.goto(extensionUrl);
  await page.locator("#linksArea").waitFor();
  await page.evaluate(async () => {
    await chrome.storage.sync.clear();
    await chrome.storage.local.clear();
  });
  await page.reload();
  await page.locator("#linksArea").waitFor();

  const results = [];
  for (const count of [500, 1000, 2000]) {
    const result = await page.evaluate(async ({ count, tinyImage }) => {
      IconManager.getForLink = async () => tinyImage;
      IconManager.ensureForLink = async () => null;
      appData = {
        links: Array.from({ length: count }, (_, index) => ({
          id: `perf-${index}`,
          title: `Performance shortcut ${index}`,
          url: `https://example.test/${index}`,
          groupId: "general",
          order: index,
          iconType: "custom",
        })),
        groups: [{ id: "general", name: "General" }],
        settings: { theme: "dark" },
      };
      const start = performance.now();
      await renderLinks();
      const elapsedMs = performance.now() - start;
      return {
        requested: count,
        rendered: document.querySelectorAll("#linksArea .link-card:not(.add-link-card)").length,
        elapsedMs: Number(elapsedMs.toFixed(2)),
        domContentNodes: document.querySelector("#linksArea").querySelectorAll("*").length,
      };
    }, { count, tinyImage });
    results.push(result);
    assert.equal(result.rendered, count, `Expected ${count} shortcut cards`);
  }

  console.log("QUICKLINKS_PERFORMANCE_BASELINE " + JSON.stringify(results));
});
