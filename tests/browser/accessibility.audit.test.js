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
  const critical = result.violations.filter((item) => item.impact === "critical");
  assert.equal(critical.length, 0, `Critical accessibility violations on ${surface}: ${critical.map((item) => item.id).join(", ")}`);
  return summary;
}

test("dashboard has no critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await audit(page, "dashboard");
});

test("Global Settings dialog has no critical automated WCAG 2.1 A/AA violations", { timeout: 60000 }, async (t) => {
  const page = await createAuditPage(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await audit(page, "global-settings-dialog");
});
