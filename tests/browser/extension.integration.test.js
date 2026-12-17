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

async function openExtension(t) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quicklinks-chrome-"));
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
  return { context, page };
}

test("Chrome loads the unpacked extension and renders the New Tab dashboard", { timeout: 60000 }, async (t) => {
  const { page } = await openExtension(t);
  assert.equal(await page.title(), "QuickLinks");
  assert.equal(await page.locator(".app-shell").count(), 1);
  assert.equal(await page.locator("#settingsBtn").isVisible(), true);
  assert.equal(await page.locator("#linksArea").isVisible(), true);
});

test("Global Settings Cancel restores the committed theme preview", { timeout: 60000 }, async (t) => {
  const { page } = await openExtension(t);
  const originalTheme = await page.locator("html").getAttribute("data-theme-mode");

  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.locator('[data-settings-panel="appearance"]').click();
  await page.locator("#appearanceSettingsPanel").waitFor({ state: "visible" });
  await page.locator("#settingsTheme").selectOption("light");
  assert.equal(await page.locator("html").getAttribute("data-theme-mode"), "light");

  await page.locator("#settingsCancelBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("html").getAttribute("data-theme-mode"), originalTheme);
});

test("Global Settings Save persists the selected theme after a full page reload", { timeout: 60000 }, async (t) => {
  const { page } = await openExtension(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.locator('[data-settings-panel="appearance"]').click();
  await page.locator("#appearanceSettingsPanel").waitFor({ state: "visible" });
  await page.locator("#settingsTheme").selectOption("light");
  await page.locator("#settingsSaveBtn").click();

  await page.waitForFunction(async () => {
    const all = await chrome.storage.sync.get(null);
    const meta = all.quicklinks_meta;
    const saved = meta?.storageVersion === 2
      ? meta.settings?.theme === "light"
      : all.quicklinksData?.settings?.theme === "light";
    if (saved) {
      window.__quicklinksSyncSnapshot = {
        keys: Object.keys(all),
        meta: meta ?? null,
        legacyTheme: all.quicklinksData?.settings?.theme ?? null,
      };
    }
    return saved;
  });
  await page.waitForFunction(
    () => document.getElementById("globalSettingsStatus")?.textContent.includes("موفقیت")
      && !document.getElementById("settingsSaveBtn")?.disabled,
    null,
    { timeout: 15000 },
  );
  const beforeReload = await page.evaluate(async () => {
    const all = await chrome.storage.sync.get(null);
    return {
      keys: Object.keys(all),
      meta: all.quicklinks_meta,
      legacyTheme: all.quicklinksData?.settings?.theme ?? null,
    };
  });
  const firstSnapshot = await page.evaluate(() => window.__quicklinksSyncSnapshot ?? null);
  console.log("QUICKLINKS_SYNC_FIRST_SNAPSHOT " + JSON.stringify(firstSnapshot));
  console.log("QUICKLINKS_SYNC_BEFORE_RELOAD " + JSON.stringify(beforeReload));
  page.on("pageerror", (error) => console.log("QUICKLINKS_PAGE_ERROR " + error.message));
  await page.reload();
  await page.locator("#linksArea").waitFor();
  await page.waitForTimeout(1000);
  const afterReload = await page.evaluate(async () => {
    const all = await chrome.storage.sync.get(null);
    return {
      keys: Object.keys(all),
      storedTheme: all.quicklinks_meta?.settings?.theme ?? all.quicklinksData?.settings?.theme ?? null,
      meta: all.quicklinks_meta ?? null,
      domTheme: document.documentElement.getAttribute("data-theme-mode"),
      feedback: document.querySelector("#appFeedback")?.textContent ?? null,
    };
  });
  console.log("QUICKLINKS_SYNC_AFTER_RELOAD " + JSON.stringify(afterReload));
  assert.equal(afterReload.domTheme, "light", JSON.stringify(afterReload));

  await page.locator("#settingsBtn").click();
  assert.equal(await page.locator("#settingsTheme").inputValue(), "light");
});

test("Global Settings can be opened and closed with keyboard navigation", { timeout: 60000 }, async (t) => {
  const { page } = await openExtension(t);
  await page.locator("#settingsBtn").focus();
  await page.keyboard.press("Enter");
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#settingsBtn").evaluate((node) => node === document.activeElement), true);
});
