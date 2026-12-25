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
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "quicklinks-flows-"));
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
  await page.locator("#linksArea .add-link-card").waitFor({ state: "visible" });
  await page.evaluate(() => {
    SiteTitleFetcher.fetchTitle = async () => "Fetched website title";
    IconManager.fetchForLink = async () => null;
    IconManager.ensureForLink = async () => null;
  });
  return page;
}

async function createLink(page, { title, url, groupId = "general" }) {
  await page.locator(".add-link-card").click();
  await page.locator("#linkUrl").fill(url);
  await page.locator("#linkTitle").fill(title);
  await page.locator("#linkGroup").selectOption(groupId);
  await page.waitForFunction(() => !document.querySelector("#saveLinkBtn").disabled);
  await page.locator("#saveLinkBtn").click();
  await page.locator("#linkDialog").waitFor({ state: "hidden" });
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: title }).waitFor();
}

test("shortcut create, edit, and delete flows persist the expected records", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await createLink(page, {
    title: "First shortcut",
    url: "https://example.test/first",
  });

  assert.equal(await page.locator("#linksArea .link-card:not(.add-link-card)").count(), 1);
  await page.locator("#linksArea .link-card:not(.add-link-card) .card-menu").click();
  await page.locator("#linkDialog").waitFor({ state: "visible" });
  await page.locator("#linkTitle").fill("Updated shortcut");
  await page.locator("#saveLinkBtn").click();
  await page.locator("#linkDialog").waitFor({ state: "hidden" });
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Updated shortcut" }).waitFor();

  const linkId = await page.evaluate(async () => (await StorageService.load()).links[0].id);
  const iconDataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";
  await page.evaluate(async ({ id, dataUrl }) => StorageService.setIcon(id, dataUrl, "custom"), {
    id: linkId,
    dataUrl: iconDataUrl,
  });

  await page.locator("#linksArea .link-card:not(.add-link-card) .card-menu").click();
  await page.locator("#deleteLinkBtn").click();
  await page.locator("#linkDialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#linksArea .link-card:not(.add-link-card)").count(), 0);
  const linkUndo = page.locator("#appFeedback [data-undo-toast] [data-toast-undo]").last();
  await linkUndo.waitFor({ state: "visible" });

  const deletedData = await page.evaluate(async () => StorageService.load());
  assert.equal(deletedData.links.length, 0);
  assert.equal(await page.evaluate(async (id) => StorageService.getIconRecord(id), linkId), null);
  await linkUndo.click();
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Updated shortcut" }).waitFor();
  const restoredData = await page.evaluate(async () => StorageService.load());
  assert.equal(restoredData.links.length, 1);
  assert.equal(restoredData.links[0].title, "Updated shortcut");
  const restoredIcon = await page.evaluate(async (id) => StorageService.getIconRecord(id), linkId);
  assert.equal(restoredIcon.kind, "custom");
  assert.equal(restoredIcon.dataUrl, iconDataUrl);

  const stored = await page.evaluate(async () => chrome.storage.sync.get(null));
  assert.equal(stored.quicklinks_meta.storageVersion, 2);
  assert.equal(stored.quicklinks_meta.chunkCount, 1);
});

test("group create, rename, and delete preserve shortcut assignments", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await page.locator("#addGroupBtn").click();
  await page.locator("#groupEditorInput").fill("Work");
  await page.locator("#groupEditorSaveBtn").click();
  await page.locator("#groupsArea [data-group]").filter({ hasText: "Work" }).waitFor();

  const groupButton = page.locator("#groupsArea [data-group]").filter({ hasText: "Work" });
  const groupId = await groupButton.getAttribute("data-group");
  await page.locator(`#groupsArea [data-group-menu-toggle="${groupId}"]`).click();
  await page.locator(`#groupsArea [data-rename-group="${groupId}"]`).click();
  await page.locator("#groupEditorInput").fill("Projects");
  await page.locator("#groupEditorSaveBtn").click();
  await page.locator("#groupsArea [data-group]").filter({ hasText: "Projects" }).waitFor();

  const renamedButton = page.locator("#groupsArea [data-group]").filter({ hasText: "Projects" });
  const renamedId = await renamedButton.getAttribute("data-group");
  await createLink(page, {
    title: "Project shortcut",
    url: "https://example.test/project",
    groupId: renamedId,
  });

  await page.locator(`#groupsArea [data-group-menu-toggle="${renamedId}"]`).click();
  await page.locator(`#groupsArea [data-delete-group="${renamedId}"]`).click();
  await page.locator("#groupsArea [data-group]").filter({ hasText: "Projects" }).waitFor({ state: "detached" });
  assert.equal(
    await page.locator("#linksArea .link-card:not(.add-link-card) .link-group").textContent(),
    "عمومی",
  );

  const groupUndo = page.locator("#appFeedback [data-undo-toast] [data-toast-undo]").last();
  await groupUndo.waitFor({ state: "visible" });
  await groupUndo.click();
  await page.locator("#groupsArea [data-group]").filter({ hasText: "Projects" }).waitFor();
  assert.equal(
    await page.locator("#linksArea .link-card:not(.add-link-card) .link-group").textContent(),
    "Projects",
  );
});


test("consecutive shortcut deletions keep independent five-second undo actions", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await createLink(page, { title: "Undo first", url: "https://example.test/undo-first" });
  await createLink(page, { title: "Undo second", url: "https://example.test/undo-second" });

  for (const title of ["Undo first", "Undo second"]) {
    const card = page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: title });
    await card.locator(".card-menu").click();
    await page.locator("#linkDialog").waitFor({ state: "visible" });
    await page.locator("#deleteLinkBtn").click();
    await page.locator("#linkDialog").waitFor({ state: "hidden" });
  }

  const undoButtons = page.locator("#appFeedback [data-undo-toast] [data-toast-undo]");
  assert.equal(await undoButtons.count(), 2, "each deletion must retain its own Undo toast");
  await undoButtons.nth(0).click();
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Undo first" }).waitFor();
  assert.equal(await undoButtons.count(), 1);
  await undoButtons.first().click();
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Undo second" }).waitFor();
  assert.equal(await page.locator("#linksArea .link-card:not(.add-link-card)").count(), 2);
});

test("backup restore replaces the current dashboard only after confirmation", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await createLink(page, {
    title: "Existing shortcut",
    url: "https://existing.example",
  });

  const backup = {
    format: "QuickLinksBackup",
    version: 2,
    exportedAt: "2026-12-17T00:00:00.000Z",
    data: {
      links: [{
        id: "restored-link",
        title: "Restored shortcut",
        url: "https://restored.example/",
        groupId: "general",
        order: 1,
        iconType: "default",
      }],
      groups: [{ id: "general", name: "عمومی" }],
      settings: { theme: "dark" },
    },
    icons: {},
  };

  await page.locator("#backupBtn").click();
  await page.locator("#backupDialog").waitFor({ state: "visible" });
  await page.locator("#importFile").setInputFiles({
    name: "quicklinks-test-backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  });
  await page.locator("#backupImportConfirm").waitFor({ state: "visible" });
  await page.locator("#confirmImportBtn").click();
  await page.locator("#backupDialog").waitFor({ state: "hidden" });
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Restored shortcut" }).waitFor();
  assert.equal(
    await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Existing shortcut" }).count(),
    0,
  );
});

test("widget visibility settings persist across a full dashboard reload", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await page.locator("#settingsBtn").click();
  await page.locator('[data-settings-panel="widgets"]').click();
  const weatherToggle = page.locator('#widgetSettingsList input[data-widget-enabled="weather"]');
  assert.equal(await weatherToggle.isChecked(), true);
  await weatherToggle.uncheck();
  await page.locator("#settingsSaveBtn").click();
  await page.locator("#settingsCancelBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });
  assert.equal(await page.locator("#weatherWidget").isVisible(), false);

  await page.reload();
  await page.locator("#linksArea").waitFor();
  assert.equal(await page.locator("#weatherWidget").isVisible(), false);
  await page.locator("#settingsBtn").click();
  await page.locator('[data-settings-panel="widgets"]').click();
  assert.equal(
    await page.locator('#widgetSettingsList input[data-widget-enabled="weather"]').isChecked(),
    false,
  );
});

test("Global Settings opens on Appearance and the welcome hero is absent", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  assert.equal(await page.locator(".welcome").count(), 0);
  assert.equal(await page.getByText("امروز از کجا شروع می‌کنید؟").count(), 0);

  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  assert.equal((await page.locator('[data-settings-panel="appearance"]').getAttribute("class")).includes("active"), true);
  assert.equal(await page.locator("#appearanceSettingsPanel").isVisible(), true);
  assert.equal(await page.locator("#widgetSettingsPanel").isVisible(), false);
});


test("shortcut context menu supports keyboard navigation, edit, copy, delete, and undo", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await createLink(page, {
    title: "Context menu shortcut",
    url: "https://example.test/context-menu",
  });
  const card = page.locator("#linksArea .link-card:not(.add-link-card)").first();

  await card.click({ button: "right" });
  const menu = page.locator("#linkContextMenu");
  await menu.waitFor({ state: "visible" });
  assert.deepEqual(
    await menu.locator('[role="menuitem"]').allTextContents(),
    ["باز کردن در همین تب", "باز کردن در تب جدید", "ویرایش لینک", "کپی آدرس لینک", "حذف لینک"],
  );

  await menu.locator('[data-link-action="copy"]').click();
  await page.getByText("آدرس لینک کپی شد.").waitFor();

  await card.focus();
  await card.press("Shift+F10");
  await menu.waitFor({ state: "visible" });
  assert.equal(await page.evaluate(() => document.activeElement.dataset.linkAction), "open-current-tab");
  await page.keyboard.press("ArrowDown");
  assert.equal(await page.evaluate(() => document.activeElement.dataset.linkAction), "open-new-tab");
  await page.keyboard.press("Escape");
  await menu.waitFor({ state: "hidden" });
  assert.equal(await card.evaluate((element) => element === document.activeElement), true);

  await card.click({ button: "right" });
  await menu.locator('[data-link-action="edit"]').click();
  await page.locator("#linkDialog").waitFor({ state: "visible" });
  assert.equal(await page.locator("#linkTitle").inputValue(), "Context menu shortcut");
  await page.locator('.secondary-btn[data-close="linkDialog"]').click();
  await page.locator("#linkDialog").waitFor({ state: "hidden" });

  await card.click({ button: "right" });
  await menu.locator('[data-link-action="delete"]').click();
  await page.locator("#linksArea .link-card:not(.add-link-card)").waitFor({ state: "detached" });
  const undo = page.locator("#appFeedback [data-undo-toast] [data-toast-undo]");
  await undo.click();
  await page.locator("#linksArea .link-card:not(.add-link-card)").filter({ hasText: "Context menu shortcut" }).waitFor();
});

test("context menu opens a shortcut in a new browser tab without navigating the current tab", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  const targetUrl = "https://example.test/new-tab-target";
  await page.context().route("https://example.test/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>New tab target</title>" }));
  await createLink(page, { title: "New tab target", url: targetUrl });
  const originalUrl = page.url();
  await page.locator("#linksArea .link-card:not(.add-link-card)").click({ button: "right" });
  const openedPagePromise = page.context().waitForEvent("page");
  await page.locator('#linkContextMenu [data-link-action="open-new-tab"]').click();
  const openedPage = await openedPagePromise;
  await openedPage.waitForURL(targetUrl, { waitUntil: "commit" });
  assert.equal(openedPage.url(), targetUrl);
  assert.equal(page.url(), originalUrl);
  await openedPage.close();
});

test("context menu opens a shortcut in the current tab when requested", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  const targetUrl = "https://example.test/current-tab-target";
  await page.context().route("https://example.test/**", (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<title>Current tab target</title>" }));
  await createLink(page, { title: "Current tab target", url: targetUrl });
  await page.locator("#linksArea .link-card:not(.add-link-card)").click({ button: "right" });
  await Promise.all([
    page.waitForURL(targetUrl),
    page.locator('#linkContextMenu [data-link-action="open-current-tab"]').click(),
  ]);
  assert.equal(page.url(), targetUrl);
});


test("version 3 backup restores solid-color and image dashboard backgrounds", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";
  const importBackup = async (backup, name) => {
    await page.locator("#backupBtn").click();
    await page.locator("#backupDialog").waitFor({ state: "visible" });
    await page.locator("#importFile").setInputFiles({
      name,
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(backup)),
    });
    await page.waitForFunction(() => {
      const confirmation = document.querySelector("#backupImportConfirm");
      return (confirmation && !confirmation.hidden) ||
        Boolean(document.querySelector("#appFeedback .app-feedback-item.error"));
    });
    if (await page.locator("#backupImportConfirm").isHidden()) {
      throw new Error("Backup import validation failed: " + await page.locator("#appFeedback").innerText());
    }
    await page.locator("#confirmImportBtn").click();
    await page.locator("#backupDialog").waitFor({ state: "hidden" });
  };
  const baseData = {
    links: [],
    groups: [{ id: "general", name: "عمومی" }],
    settings: { theme: "dark" },
  };

  await importBackup({
    format: "QuickLinksBackup",
    version: 3,
    exportedAt: new Date().toISOString(),
    data: {
      ...baseData,
      settings: {
        ...baseData.settings,
        background: { mode: "color", color: "#123456", imageId: null },
      },
    },
    icons: {},
    backgroundImage: null,
  }, "solid-background.json");

  await page.waitForFunction(() =>
    document.documentElement.dataset.backgroundMode === "color" &&
    document.documentElement.style.getPropertyValue("--dashboard-custom-color") === "#123456"
  );
  await page.reload();
  await page.locator("#linksArea").waitFor();
  await page.waitForFunction(() =>
    document.documentElement.dataset.backgroundMode === "color" &&
    document.documentElement.style.getPropertyValue("--dashboard-custom-color") === "#123456"
  );

  await importBackup({
    format: "QuickLinksBackup",
    version: 3,
    exportedAt: new Date().toISOString(),
    data: {
      ...baseData,
      settings: {
        ...baseData.settings,
        background: { mode: "image", color: "#202938", imageId: "bg-from-backup", fit: "contain" },
      },
    },
    icons: {},
    backgroundImage: "data:image/png;base64," + png,
  }, "image-background.json");

  await page.waitForFunction(() =>
    document.documentElement.dataset.backgroundMode === "image" &&
    Boolean(document.documentElement.style.getPropertyValue("--dashboard-custom-background"))
  );
  const restored = await page.evaluate(async () => {
    const settings = await StorageService.load();
    const record = await BackgroundManager.get(settings.settings.background.imageId);
    return {
      mode: settings.settings.background.mode,
      hasBlob: Boolean(record?.blob),
      type: record?.type,
      fit: settings.settings.background.fit,
    };
  });
  assert.equal(restored.mode, "image");
  assert.equal(restored.hasBlob, true);
  assert.equal(restored.type, "image/png");
  assert.equal(restored.fit, "contain", "Version 3 backups preserve the selected image fit mode.");
});


test("Appearance image mode exposes upload controls and persists the selected image", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/iZk9HQAAAABJRU5ErkJggg==";

  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  await page.locator("#settingsBackgroundMode").selectOption("image");
  await page.locator("#backgroundImageControls").waitFor({ state: "visible" });
  await assert.equal(await page.locator("#settingsBackgroundFit option").count(), 7);
  await page.locator("#settingsBackgroundFit").selectOption("contain");
  assert.equal(await page.locator("#settingsBackgroundMode").inputValue(), "image");

  await page.evaluate(() => {
    window.__settingsSaveClicked = false;
    document.getElementById("settingsSaveBtn").addEventListener("click", () => {
      window.__settingsSaveClicked = true;
    }, { once: true });
  });
  await page.locator("#settingsSaveBtn").click();
  await page.waitForFunction(() => document.getElementById("globalSettingsStatus")?.textContent.includes("برای استفاده از پس‌زمینه تصویری"));
  const saveGuard = await page.evaluate(() => ({
    mode: settingsDraft?.background?.mode,
    imageId: settingsDraft?.background?.imageId,
    status: document.getElementById("globalSettingsStatus")?.textContent,
    clicked: window.__settingsSaveClicked,
    handler: document.getElementById("settingsSaveBtn").onclick?.toString().slice(0, 250),
    disabled: document.getElementById("settingsSaveBtn").disabled,
  }));
  assert.match(saveGuard.status, /برای استفاده از پس‌زمینه تصویری، ابتدا یک تصویر انتخاب کنید\./,
    "Saving image mode without selecting a file must be blocked: " + JSON.stringify(saveGuard));

  await page.locator("#settingsBackgroundFile").setInputFiles({
    name: "dashboard.png",
    mimeType: "image/png",
    buffer: Buffer.from(png, "base64"),
  });
  await page.locator("#backgroundPreview").waitFor({ state: "visible" });
  await page.waitForFunction(() =>
    document.documentElement.dataset.backgroundMode === "image" &&
    Boolean(document.documentElement.style.getPropertyValue("--dashboard-custom-background"))
  );
  const fitCases = [
    ["cover", "cover", "no-repeat"],
    ["contain", "contain", "no-repeat"],
    ["stretch", "100% 100%", "no-repeat"],
    ["original", "auto", "no-repeat"],
    ["width", "100% auto", "no-repeat"],
    ["height", "auto 100%", "no-repeat"],
    ["tile", "auto", "repeat"],
  ];
  for (const [fit, size, repeat] of fitCases) {
    await page.locator("#settingsBackgroundFit").selectOption(fit);
    await page.waitForFunction(({ size, repeat }) =>
      document.documentElement.style.getPropertyValue("--dashboard-background-size") === size &&
      document.documentElement.style.getPropertyValue("--dashboard-background-repeat") === repeat,
      { size, repeat }
    );
    const previewFit = await page.locator("#backgroundPreview").evaluate(el => ({
      size: el.style.backgroundSize,
      repeat: el.style.backgroundRepeat,
    }));
    assert.deepEqual(previewFit, { size, repeat });
  }
  await page.locator("#settingsBackgroundFit").selectOption("contain");
  await page.locator("#settingsBackgroundShowInLinksPanel").check();

  await page.locator("#settingsSaveBtn").click();
  await page.waitForFunction(() =>
    document.getElementById("globalSettingsStatus")?.textContent.includes("موفقیت") &&
    !document.getElementById("settingsSaveBtn")?.disabled
  );
  await page.locator("#settingsCancelBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });

  const stored = await page.evaluate(async () => {
    const data = await StorageService.load();
    const record = await BackgroundManager.get(data.settings.background.imageId);
    return {
      mode: data.settings.background.mode,
      hasBlob: Boolean(record?.blob),
      type: record?.type,
      fit: data.settings.background.fit,
      showOnLinksPanel: data.settings.background.showOnLinksPanel,
    };
  });
  assert.equal(stored.mode, "image");
  assert.equal(stored.hasBlob, true);
  assert.equal(stored.type, "image/png");
  assert.equal(stored.fit, "contain");
  assert.equal(stored.showOnLinksPanel, true);

  await page.reload();
  await page.locator("#linksArea").waitFor();
  await page.waitForFunction(() =>
    document.documentElement.dataset.backgroundMode === "image" &&
    Boolean(document.documentElement.style.getPropertyValue("--dashboard-custom-background"))
  );
  await page.waitForFunction(() => document.documentElement.dataset.backgroundOnLinksPanel === "true");
  const imagePanelBackground = await page.locator(".links-panel").evaluate(element => getComputedStyle(element).backgroundImage);
  assert.match(imagePanelBackground, /url\(/, "The selected image must also be painted on the Links panel.");
  await assert.equal(await page.evaluate(() => document.documentElement.style.getPropertyValue("--dashboard-background-size")), "contain");

});

test("Appearance offers theme-aware solid background presets without overwriting a selected color", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });

  await page.locator("#settingsTheme").selectOption("dark");
  await page.locator("#settingsBackgroundMode").selectOption("color");
  const darkPresets = page.locator("#backgroundColorPalette [data-background-preset]");
  await assert.equal(await darkPresets.count(), 8);
  await page.locator('#backgroundColorPalette [data-background-preset="#182B49"]').click();
  await assert.equal(await page.locator("#settingsBackgroundColor").inputValue(), "#182b49");
  await assert.equal(await page.locator("#settingsBackgroundHex").inputValue(), "#182B49");
  await assert.equal(await page.locator('#backgroundColorPalette [aria-pressed="true"]').count(), 1);

  await page.locator("#settingsTheme").selectOption("light");
  const lightPresets = page.locator("#backgroundColorPalette [data-background-preset]");
  await assert.equal(await lightPresets.count(), 8);
  await assert.equal(await page.locator("#settingsBackgroundColor").inputValue(), "#182b49");
  await assert.equal(await page.locator('#backgroundColorPalette [aria-pressed="true"]').count(), 0,
    "A dark-theme color remains selected as a custom color when the light palette is shown.");

  await page.locator('#backgroundColorPalette [data-background-preset="#E7EFF7"]').click();
  await assert.equal(await page.locator("#settingsBackgroundColor").inputValue(), "#e7eff7");
  await assert.equal(await page.locator("#settingsBackgroundMode").inputValue(), "color");
  await assert.equal(await page.locator('#backgroundColorPalette [aria-pressed="true"]').count(), 1);

  const preview = await page.evaluate(() => ({
    mode: document.documentElement.dataset.backgroundMode,
    color: document.documentElement.style.getPropertyValue("--dashboard-custom-color"),
  }));
  assert.equal(preview.mode, "color");
  assert.equal(preview.color, "#E7EFF7");

  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator("#settingsTheme").selectOption("system");
  await assert.equal(await page.locator('#backgroundColorPalette [data-background-preset="#182B49"]').count(), 1);
  await assert.equal(await page.locator("#settingsBackgroundColor").inputValue(), "#e7eff7");

  await page.emulateMedia({ colorScheme: "light" });
  await page.waitForFunction(() => document.querySelectorAll('#backgroundColorPalette [data-background-preset="#E7EFF7"]').length === 1);
  await assert.equal(await page.locator('#backgroundColorPalette [data-background-preset="#E7EFF7"]').count(), 1);
  await assert.equal(await page.locator("#settingsBackgroundColor").inputValue(), "#e7eff7");

  await page.locator("#settingsCancelBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });
});


test("Appearance toggles dashboard background visibility behind the links panel in every mode", { timeout: 60000 }, async (t) => {
  const page = await openExtension(t);
  await page.locator("#settingsBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "visible" });
  const toggle = page.locator("#settingsBackgroundShowInLinksPanel");
  await toggle.waitFor({ state: "visible" });

  // Temporary diagnostics: capture the real browser event path and settings state.
  await page.evaluate(() => {
    const input = document.getElementById("settingsBackgroundShowInLinksPanel");
    const log = window.__backgroundToggleTrace = [];
    const snapshot = (stage, event) => {
      let draft;
      try { draft = typeof settingsDraft === "undefined" ? "<unavailable>" : settingsDraft?.background?.showOnLinksPanel; }
      catch (error) { draft = "snapshot-error: " + error.message; }
      log.push({
        stage, event: event?.type || null, phase: event?.eventPhase || null,
        target: event?.target?.id || event?.target?.tagName || null,
        checked: input.checked, draft,
        dataset: document.documentElement.dataset.backgroundOnLinksPanel,
        defaultPrevented: event?.defaultPrevented ?? null,
      });
    };
    for (const type of ["pointerdown", "mousedown", "click", "input", "change"]) {
      document.addEventListener(type, event => {
        if (event.target === input || event.target?.closest?.("label")?.contains(input)) snapshot("capture", event);
      }, true);
      document.addEventListener(type, event => {
        if (event.target === input || event.target?.closest?.("label")?.contains(input)) snapshot("bubble", event);
      });
    }
    window.addEventListener("error", event => log.push({ stage: "window-error", message: event.message }));
    window.addEventListener("unhandledrejection", event => log.push({ stage: "unhandled-rejection", message: String(event.reason) }));
    if (typeof window.applySettingsPreview === "function") {
      const original = window.applySettingsPreview;
      window.applySettingsPreview = function (...args) {
        snapshot("applySettingsPreview:begin");
        log.push({ stage: "applySettingsPreview:callsite", stack: new Error("applySettingsPreview callsite").stack });
        try { return original.apply(this, args); }
        finally { snapshot("applySettingsPreview:end"); }
      };
    } else {
      log.push({ stage: "applySettingsPreview-not-global" });
    }
    if (window.SettingsManager?.normalize) {
      const original = window.SettingsManager.normalize;
      window.SettingsManager.normalize = function (...args) {
        snapshot("SettingsManager.normalize:begin");
        const result = original.apply(this, args);
        log.push({ stage: "SettingsManager.normalize:end", normalized: result?.background?.showOnLinksPanel });
        return result;
      };
    }
    if (window.BackgroundManager?.normalize) {
      const original = window.BackgroundManager.normalize;
      window.BackgroundManager.normalize = function (...args) {
        const result = original.apply(this, args);
        log.push({ stage: "BackgroundManager.normalize", normalized: result?.background?.showOnLinksPanel });
        return result;
      };
    }
    snapshot("instrumentation-ready");
  });

  for (const mode of ["default", "color"]) {
    await page.locator("#settingsBackgroundMode").selectOption(mode);
    await assert.equal(await toggle.isVisible(), true, `The background visibility option must remain available in ${mode} mode.`);
    try {
      await toggle.check();
    } catch (error) {
      const diagnostic = await page.evaluate(() => ({
        trace: window.__backgroundToggleTrace,
        state: (() => {
          const input = document.getElementById("settingsBackgroundShowInLinksPanel");
          const rect = input.getBoundingClientRect();
          const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
          const hit = document.elementFromPoint(x, y);
          let draft;
          try { draft = typeof settingsDraft === "undefined" ? "<unavailable>" : settingsDraft?.background?.showOnLinksPanel; }
          catch (cause) { draft = "snapshot-error: " + cause.message; }
          return {
            checked: input.checked, disabled: input.disabled, draft,
            dataset: document.documentElement.dataset.backgroundOnLinksPanel,
            rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
            pointerEvents: getComputedStyle(input).pointerEvents,
            visibility: getComputedStyle(input).visibility,
            display: getComputedStyle(input).display,
            hitTarget: hit?.id || hit?.tagName || null,
            hitHtml: hit?.outerHTML?.slice(0, 300) || null,
          };
        })(),
      }));
      throw new Error(error.message + "\\nBACKGROUND TOGGLE DIAGNOSTICS: " + JSON.stringify(diagnostic, null, 2));
    }
    await page.waitForFunction(() => document.documentElement.dataset.backgroundOnLinksPanel === "true");
    assert.equal(await toggle.isChecked(), true, `The visibility checkbox must remain checked in ${mode} mode.`);

    const panelBackground = await page.locator(".links-panel").evaluate(element => {
      const style = getComputedStyle(element);
      return { image: style.backgroundImage, color: style.backgroundColor };
    });
    if (mode === "default") {
      assert.equal(panelBackground.color, "rgba(0, 0, 0, 0)", "Default mode should reveal the normal dashboard surface.");
    } else {
      assert.equal(panelBackground.color, "rgb(32, 41, 54)", "Color mode should paint the selected solid color on the Links panel.");
    }

    await toggle.uncheck();
    await page.waitForFunction(() => document.documentElement.dataset.backgroundOnLinksPanel === "false");
    const restoredSurface = await page.locator(".links-panel").evaluate(element => getComputedStyle(element).backgroundImage !== "none");
    assert.equal(restoredSurface, true, `The normal links-panel surface must be restored in ${mode} mode.`);
  }

  await page.locator("#settingsBackgroundMode").selectOption("color");
  await page.locator("#settingsBackgroundShowInLinksPanel").check();
  await page.locator("#settingsSaveBtn").click();
  await page.waitForFunction(() =>
    document.getElementById("globalSettingsStatus")?.textContent.includes("موفقیت") &&
    !document.getElementById("settingsSaveBtn")?.disabled
  );
  await page.locator("#settingsCancelBtn").click();
  await page.locator("#globalSettingsDialog").waitFor({ state: "hidden" });
  await page.reload();
  await page.locator("#linksArea").waitFor();
  await page.waitForFunction(() => document.documentElement.dataset.backgroundOnLinksPanel === "true");
  assert.equal(await page.locator("#settingsBtn").isVisible(), true);
  const persistedColor = await page.locator(".links-panel").evaluate(element => getComputedStyle(element).backgroundColor);
  assert.equal(persistedColor, "rgb(32, 41, 54)", "The selected color must persist on the Links panel after reload.");
});
