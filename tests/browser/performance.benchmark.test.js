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
const MAX_2000_CARD_RENDER_MS = 1000;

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
      const links = Array.from({ length: count }, (_, index) => ({
        id: `perf-${index}`,
        title: `Performance shortcut ${index}`,
        url: `https://example.test/${index}`,
        groupId: "general",
        order: index,
        iconType: "custom",
      }));
      const view = new QuickLinksLinksView({
        documentRef: document,
        iconManager: IconManager,
        dragManager: DragManager,
      });
      const start = performance.now();
      await view.render({
        root: document.querySelector("#linksArea"),
        links,
        renderId: count,
        isCurrentRender: () => true,
        getGroupName: () => "عمومی",
        onEdit() {},
        onOpen() {},
        onReorder() {},
        getCurrentLink: () => null,
        onIconSourceResolved: async () => {},
        onIconError() {},
        onAddLink() {},
      });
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
    if (count === 2000)
      assert.ok(
        result.elapsedMs < MAX_2000_CARD_RENDER_MS,
        `Rendering 2,000 shortcuts exceeded the ${MAX_2000_CARD_RENDER_MS} ms regression guardrail`,
      );
  }

  console.log("QUICKLINKS_PERFORMANCE_BASELINE " + JSON.stringify(results));
});

test("cold-cache icon acquisition keeps network work within the configured concurrency bound", { timeout: 30000 }, async (t) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quicklinks-icon-perf-"));
  const context = await chromium.launchPersistentContext(profile, {
    headless: false,
    args: [
      `--disable-extensions-except=${projectRoot}`,
      `--load-extension=${projectRoot}`,
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });
  t.after(async () => {
    await context.close();
    fs.rmSync(profile, { recursive: true, force: true });
  });
  const page = await context.newPage();
  await page.goto(extensionUrl);
  const result = await page.evaluate(async () => {
    const previousFetch = IconManager.fetchForLink;
    let active = 0;
    let maximum = 0;
    let completed = 0;
    IconManager.fetchForLink = async (link) => {
      active++;
      maximum = Math.max(maximum, active);
      await new Promise((resolve) => setTimeout(resolve, 8));
      active--;
      completed++;
      return link.id;
    };
    const started = performance.now();
    try {
      const links = Array.from({ length: 120 }, (_, index) => ({ id: `cold-${index}` }));
      const values = await Promise.all(links.map((link) => IconManager.scheduleFetch(link)));
      return {
        requested: links.length,
        completed,
        returned: values.length,
        maximumConcurrent: maximum,
        configuredLimit: IconManager.MAX_CONCURRENT_FETCHES,
        elapsedMs: Number((performance.now() - started).toFixed(2)),
      };
    } finally {
      IconManager.fetchForLink = previousFetch;
    }
  });
  console.log("QUICKLINKS_COLD_ICON_QUEUE " + JSON.stringify(result));
  assert.equal(result.completed, 120);
  assert.equal(result.returned, 120);
  assert.ok(result.maximumConcurrent <= result.configuredLimit);
  assert.ok(result.configuredLimit > 0);
});
