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

async function createAuditPage(t) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quicklinks-a11y-"));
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
  const cdp = await context.newCDPSession(page);
  const axeSource = fs.readFileSync(require.resolve("axe-core"), "utf8");
  const evaluation = await cdp.send("Runtime.evaluate", {
    expression: axeSource,
    awaitPromise: true,
  });
  if (evaluation.exceptionDetails) {
    throw new Error(`Failed to evaluate axe-core: ${evaluation.exceptionDetails.text}`);
  }
  await page.waitForFunction(() => typeof window.axe?.run === "function");
  return page;
}

async function audit(page, surface) {
  const result = await page.evaluate(async () => axe.run(document, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
  }));
  const summary = {
    surface,
    violations: result.violations.map((item) => ({
      id: item.id,
      impact: item.impact,
      description: item.description,
      nodes: item.nodes.length,
    })),
    passes: result.passes.length,
    incomplete: result.incomplete.length,
  };
  console.log("QUICKLINKS_ACCESSIBILITY_AUDIT " + JSON.stringify(summary));
  const blocking = result.violations.filter((item) => ["critical", "serious"].includes(item.impact));
  assert.equal(
    blocking.length,
    0,
    `Serious/critical accessibility violations on ${surface}: ${blocking.map((item) => item.id + " (" + item.nodes.length + ")").join(", ")}`,
  );
  return summary;
}

test("dashboard has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await audit(page, "dashboard");
});

test("Global Settings dialog has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await audit(page, "global-settings-dialog");
});


test("background preset gallery has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.locator('[data-settings-panel="background"]').click();
  await page.locator("#settingsBackgroundMode").selectOption("preset");
  await page.locator("#backgroundPresetGallery [data-background-preset-id]").first().waitFor();
  await audit(page, "background-preset-gallery");
});

test("calendar grid exposes valid rows and supports arrow-key navigation", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  const structure = await page.locator("#calendarDays").evaluate((root) => ({
    rows: root.querySelectorAll(':scope > [role="row"]').length,
    cells: root.querySelectorAll('[role="gridcell"]').length,
    directCells: root.querySelectorAll(':scope > [role="gridcell"]').length,
    tabbableCells: root.querySelectorAll('[role="gridcell"][tabindex="0"]').length,
  }));

  assert.ok(structure.rows > 0, "Calendar grid must contain week rows");
  assert.equal(structure.cells, structure.rows * 7);
  assert.equal(structure.directCells, 0, "Grid cells must be children of rows");
  assert.equal(structure.tabbableCells, 1, "Only the selected calendar day is in the tab order");

  const selected = page.locator('#calendarDays [role="gridcell"][aria-selected="true"]');
  const before = await selected.getAttribute("aria-label");
  await selected.focus();
  await page.keyboard.press("ArrowLeft");
  await page.waitForFunction(() => {
    const active = document.activeElement;
    return active?.getAttribute("role") === "gridcell"
      && active.getAttribute("aria-selected") === "true";
  });
  const after = await page.locator('#calendarDays [role="gridcell"][aria-selected="true"]').getAttribute("aria-label");
  assert.notEqual(after, before, "ArrowLeft must move the selected calendar day");
});

test("shortcut editor has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator(".add-link-card").click();
  await page.locator("#linkDialog").waitFor({ state: "visible" });
  await audit(page, "shortcut-editor");
});

test("backup dialog has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#backupBtn").click();
  await page.locator("#backupDialog").waitFor({ state: "visible" });
  await audit(page, "backup-dialog");
});

test("group editor has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#addGroupBtn").click();
  await page.locator("#groupEditor").waitFor({ state: "visible" });
  await audit(page, "group-editor");
});

test("widget settings view has no serious or critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#weatherSettingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.locator("#weatherWidgetSettingsPanel").waitFor({ state: "visible" });
  await audit(page, "weather-widget-settings");
});
