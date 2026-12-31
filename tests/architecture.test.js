"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(root, "newtab.html"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "manifest.json"), "utf8"));
const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const absolute = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(absolute) : [absolute];
  });
}

function scriptSources() {
  return [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi)].map((match) => match[1]);
}

test("all extension scripts are packaged, unique, and loaded in dependency order", () => {
  const sources = scriptSources();
  assert.ok(sources.length > 0, "The New Tab page must load application scripts");
  assert.equal(new Set(sources).size, sources.length, "A script must not be loaded more than once");

  for (const source of sources) {
    assert.ok(!source.startsWith("/") && !source.includes(".."), `Unsafe script path: ${source}`);
    assert.ok(fs.existsSync(path.join(root, source)), `Missing packaged script: ${source}`);
  }

  const position = new Map(sources.map((source, index) => [source, index]));
  const before = (dependency, consumer) => {
    assert.ok(position.has(dependency), `Missing dependency script: ${dependency}`);
    assert.ok(position.has(consumer), `Missing consumer script: ${consumer}`);
    assert.ok(position.get(dependency) < position.get(consumer), `${dependency} must load before ${consumer}`);
  };

  before("js/widget-settings-registry.js", "js/settings-manager.js");
  before("js/background-manager.js", "js/settings-manager.js");
  before("js/widget-settings-registry.js", "js/google-search-widget.js");
  before("js/google-search-widget.js", "newtab.js");
  before("js/storage.js", "js/data-transaction.js");
  before("js/storage.js", "js/icon-manager.js");
  before("js/link-manager.js", "newtab.js");
  before("js/group-manager.js", "newtab.js");
  before("js/backup-manager.js", "newtab.js");
  before("js/site-title.js", "newtab.js");
  before("js/calendar/jalali-date.js", "js/calendar/calendar-data-manager.js");
  before("js/calendar/clock-manager.js", "js/calendar/calendar-widget.js");
  before("js/calendar/calendar-data-manager.js", "js/calendar/calendar-widget.js");
  before("js/weather/weather-api.js", "js/weather/weather-widget.js");
  before("js/weather/weather-cache.js", "js/weather/weather-widget.js");
  before("js/app/application-state.js", "newtab.js");
  before("js/app/dom.js", "newtab.js");
  before("js/app/feedback-controller.js", "newtab.js");
  before("js/app/application.js", "newtab.js");
  before("js/app/views/links-view.js", "newtab.js");
  before("js/app/controllers/link-form-controller.js", "newtab.js");
  before("js/app/controllers/groups-controller.js", "newtab.js");
  before("js/app/controllers/context-menu-controller.js", "newtab.js");
  before("js/app/controllers/settings-controller.js", "newtab.js");
  before("js/backup-manager.js", "js/app/controllers/backup-controller.js");
  before("js/app/controllers/settings-controller.js", "js/app/controllers/backup-controller.js");
  before("js/google-search-widget.js", "js/app/controllers/widget-lifecycle-controller.js");
  before("js/calendar/calendar-widget.js", "js/app/controllers/widget-lifecycle-controller.js");
  before("js/weather/weather-widget.js", "js/app/controllers/widget-lifecycle-controller.js");
  before("js/app/controllers/backup-controller.js", "newtab.js");
  before("js/app/controllers/widget-lifecycle-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/google-search-widget.js", "js/app/controllers/dashboard-controller.js");
  before("js/link-manager.js", "js/app/controllers/dashboard-controller.js");
  before("js/group-manager.js", "js/app/controllers/dashboard-controller.js");
  before("js/site-title.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/application-state.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/dom.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/feedback-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/views/links-view.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/link-form-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/groups-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/context-menu-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/settings-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/backup-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/widget-lifecycle-controller.js", "js/app/controllers/dashboard-controller.js");
  before("js/app/controllers/dashboard-controller.js", "newtab.js");
  assert.equal(sources.at(-1), "newtab.js", "The application entry point must load after its dependencies");
});

test("HTML IDs are unique and literal JavaScript element references resolve", () => {
  const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((match) => match[1]);
  assert.equal(new Set(ids).size, ids.length, "HTML must not contain duplicate IDs");
  const available = new Set(ids);
  const referenced = new Set();
  const sources = [path.join(root, "newtab.js"), ...walk(path.join(root, "js")).filter((file) => file.endsWith(".js"))];

  for (const file of sources) {
    const source = fs.readFileSync(file, "utf8");
    for (const expression of [
      /\$\(["']([^"']+)["']\)/g,
      /\bel\(["']([^"']+)["']\)/g,
      /getElementById\(["']([^"']+)["']\)/g,
    ]) {
      for (const match of source.matchAll(expression)) referenced.add(match[1]);
    }
  }

  // This control is created dynamically by renderFilters(), not declared in the static markup.
  const dynamicallyCreated = new Set(["addGroupBtn"]);
  const missing = [...referenced].filter((id) => !available.has(id) && !dynamicallyCreated.has(id));
  assert.deepEqual(missing, [], `JavaScript references missing HTML IDs: ${missing.join(", ")}`);

  const labels = [...html.matchAll(/\bfor=["']([^"']+)["']/g)].map((match) => match[1]);
  for (const id of labels) assert.ok(available.has(id), `Label references missing control: ${id}`);
});


test("shortcut and group deletion use undo toasts; full backup replacement remains confirmed", () => {
  const source = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const feedbackSource = fs.readFileSync(path.join(root, "js/app/feedback-controller.js"), "utf8");
  const linkFormSource = fs.readFileSync(path.join(root, "js/app/controllers/link-form-controller.js"), "utf8");
  const groupsSource = fs.readFileSync(path.join(root, "js/app/controllers/groups-controller.js"), "utf8");
  const backupSource = fs.readFileSync(path.join(root, "js/app/controllers/backup-controller.js"), "utf8");
  assert.doesNotMatch(html, /id=["'](?:groupConfirmPanel|linkDeleteConfirm|confirmDeleteGroupBtn|confirmDeleteLinkBtn)["']/);
  assert.match(html, /id=["']backupImportConfirm["']/);
  assert.match(html, /id=["']confirmImportBtn["']/);
  assert.match(linkFormSource, /async deleteLink\(id\)/);
  assert.match(groupsSource, /async deleteGroup\(groupId\)/);
  assert.match(feedbackSource, /item\.dataset\.undoToast = "true"/);
  assert.match(feedbackSource, /setTimeout\(\(\) => this\.dismissToast\(item\), 5000\)/);
  assert.match(feedbackSource, /button\.dataset\.toastUndo = "true"/);
  assert.match(backupSource, /async confirmImport\(\)/);
  assert.match(backupSource, /this\.\$\("confirmImportBtn"\)\.onclick = \(\) => this\.confirmImport\(\)/);
});

test("Manifest resources and package test commands match the project layout", () => {
  assert.equal(manifest.manifest_version, 3);
assert.deepEqual(manifest.permissions, ["storage"], "Preset backgrounds must not add extension permissions.");
  assert.ok(fs.existsSync(path.join(root, manifest.chrome_url_overrides.newtab)));
  for (const iconPath of Object.values(manifest.icons))
    assert.ok(fs.existsSync(path.join(root, iconPath)), `Missing manifest icon: ${iconPath}`);

  assert.equal(packageJson.scripts.test, "node --test tests/design-system.test.js tests/shortcut-card-design.test.js tests/background.test.js tests/background-catalog.test.js tests/architecture.test.js tests/calendar.test.js tests/core.test.js tests/google-search.test.js tests/reliability.test.js tests/settings.test.js tests/weather.test.js");
  assert.ok(packageJson.scripts["test:browser"].includes("tests/browser/*.test.js"));
  assert.ok(packageJson.scripts["test:release"].includes("tests/release-audit.test.js"));
  assert.equal(
    packageJson.scripts["test:all"],
    "npm test && npm run test:browser && npm run test:release",
  );
});

test("dashboard omits the welcome hero and Global Settings defaults to Appearance", () => {
  const source = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const settings = fs.readFileSync(path.join(root, "js/app/controllers/settings-controller.js"), "utf8");
  const styles = fs.readFileSync(path.join(root, "newtab.css"), "utf8");
  assert.doesNotMatch(html, /فضای کاری شخصی شما|امروز از کجا شروع می‌کنید|لینک‌های پراستفاده‌تان/);
  assert.doesNotMatch(html, /class=["']welcome["']/);
  assert.doesNotMatch(styles, /\.welcome|\.subheading/);
  assert.match(settings, /showOverview\(panel = "appearance"\)/);
   assert.match(settings, /backgroundSettingsPanel/);
   assert.match(html, /data-settings-panel="background">پس‌زمینه/);
   assert.match(html, /id="backgroundSettingsPanel"/);
  assert.match(settings, /this\.\$\("settingsBtn"\)\.onclick = \(\) => this\.open\(\)/);
});

test("Google Search widget is independent from the Links-panel filter", () => {
  assert.match(html, /id="googleSearchWidget"/);
  assert.match(html, /id="googleSearchForm"/);
  assert.match(html, /id="googleSearchInput"/);
  assert.match(html, /id="searchInput"/);
  const registry = fs.readFileSync(path.join(root, "js/widget-settings-registry.js"), "utf8");
  assert.match(registry, /id:"googleSearch"/);
  assert.ok(fs.readFileSync(path.join(root, "js/google-search-widget.js"), "utf8").includes("https://www.google.com/search?q="));
});


test("4.2.1 dashboard places utility widgets beside equal-width Google and Links panels", () => {
  const dashboardStart = html.indexOf('<section class="dashboard-content">');
  const menuStart = html.indexOf('<div id="linkContextMenu"', dashboardStart);
  assert.ok(dashboardStart >= 0 && menuStart > dashboardStart, "Dashboard content must be present");
  const content = html.slice(dashboardStart, menuStart);
  const railIndex = content.indexOf('<aside class="widget-rail"');
  const mainIndex = content.indexOf('<div class="dashboard-main">');
  const googleIndex = content.indexOf('id="googleSearchWidget"');
  const linksIndex = content.indexOf('class="links-panel widget-box"');
  assert.ok(railIndex >= 0 && railIndex < mainIndex);
  assert.ok(mainIndex < googleIndex && googleIndex < linksIndex);
  const headingStart = content.indexOf('<div class="google-search-heading">');
  const headingEnd = content.indexOf('</div>', headingStart);
  assert.ok(headingStart >= 0 && headingEnd > headingStart);
  assert.match(content.slice(headingStart, headingEnd), /<span class="google-mark" aria-hidden="true">G<\/span><strong>جستجوی گوگل<\/strong>/);
  const searchFieldStart = content.indexOf('<div class="google-search-field">');
  const searchFieldEnd = content.indexOf("</div>", searchFieldStart);
  assert.ok(searchFieldStart >= 0 && searchFieldEnd > searchFieldStart);
  assert.doesNotMatch(content.slice(searchFieldStart, searchFieldEnd), /google-mark/);
  assert.match(content, /نتایج گوگل در همین زبانه باز می‌شوند/);
  const styles = fs.readFileSync(path.join(root, "newtab.css"), "utf8");
  assert.ok(styles.includes("grid-template-columns: 232px minmax(0, 1fr)"));
  assert.ok(styles.includes("gap: 16px;"));
  assert.ok(styles.includes("margin-top: 16px;"));
  assert.ok(styles.includes(".dashboard-main > .google-search-widget, .dashboard-main > .links-panel"));
  assert.ok(styles.includes("@media (max-width: 760px)"));
});

test("dashboard status footer is nested in the Links panel and displays the manifest version", () => {
  const source = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  const styles = fs.readFileSync(path.join(root, "newtab.css"), "utf8");
  const linksPanelStart = html.indexOf('<section class="links-panel widget-box"');
  const linksAreaEnd = html.indexOf('</section>', html.indexOf('<section id="linksArea"', linksPanelStart));
  const footerStart = html.indexOf('<footer class="footer"', linksPanelStart);
  const linksPanelEnd = html.indexOf('</section>', footerStart);
  assert.ok(linksPanelStart >= 0 && footerStart > linksAreaEnd && linksPanelEnd > footerStart,
    "Status footer must follow the links grid inside the Links panel");
  assert.match(html.slice(footerStart, linksPanelEnd), /id=["']itemsCount["']/);
  assert.match(html.slice(footerStart, linksPanelEnd), /Chrome Sync/);
  assert.match(html.slice(footerStart, linksPanelEnd), /id=["']appVersion["']/);
  assert.match(source, /this\.\$\(["']appVersion["']\)\.textContent = "نسخه " \+ this\.chrome\.runtime\.getManifest\(\)\.version/);
  assert.match(styles, /\.footer-version\s*\{/);
  assert.match(styles, /\.footer\s*\{[^}]*background:\s*var\(--surface2\)/s);
  assert.doesNotMatch(styles.match(/\.footer\s*\{[^}]*\}/s)?.[0] || "", /position:\s*(?:fixed|sticky)/);
});


test("New Tab is a minimal composition root and delegates runtime ownership to DashboardController", () => {
  const source = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const dashboard = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  assert.match(source, /new QuickLinksDashboardController\(\)/);
  assert.match(source, /new QuickLinksApplication\(/);
  assert.match(source, /dashboardController\.initialize\(\)/);
  assert.match(source, /dashboardController\.destroy\(\)/);
  assert.match(source, /dashboardController\.reportError\(error\)/);
  assert.ok(source.trim().split("\n").length <= 12, "newtab.js should remain a small bootstrap entry point");
  assert.match(dashboard, /DataTransaction\.create\(/);
  assert.match(dashboard, /root: this\.\$\("linksArea"\)/);
  assert.match(dashboard, /destroy\(\)\s*\{/);
  assert.doesNotMatch(source, /QuickLinksApplicationState|QuickLinksFeedbackController|QuickLinksLinksView|QuickLinksLinkFormController/);
});


test("Links and link-form responsibilities are delegated to dedicated view and controller modules", () => {
  const source = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  const view = fs.readFileSync(path.join(root, "js/app/views/links-view.js"), "utf8");
  const form = fs.readFileSync(path.join(root, "js/app/controllers/link-form-controller.js"), "utf8");
  assert.match(source, /new global\.QuickLinksLinksView/);
  assert.match(source, /new global\.QuickLinksLinkFormController/);
  assert.match(source, /await this\.linksView\.render\(/);
  assert.match(form, /class LinkFormController/);
  assert.match(form, /#iconDraft/);
  assert.match(form, /#titleFetchSequence/);
  assert.match(form, /initialize\(\)/);
  assert.match(view, /class LinksView/);
  assert.match(view, /createLinkCard\(/);
  assert.match(view, /createAddLinkCard\(/);
  assert.doesNotMatch(source, /^async function saveLink\(/m);
  assert.doesNotMatch(source, /^async function openEdit\(/m);
  assert.doesNotMatch(source, /^async function renderLinks\(\)[\s\S]*?createElement\("article"\)/m);
});


test("Group and shortcut context-menu workflows are owned by dedicated controllers", () => {
  const source = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  const groups = fs.readFileSync(path.join(root, "js/app/controllers/groups-controller.js"), "utf8");
  const context = fs.readFileSync(path.join(root, "js/app/controllers/context-menu-controller.js"), "utf8");
  assert.match(source, /new global\.QuickLinksGroupsController/);
  assert.match(source, /new global\.QuickLinksContextMenuController/);
  assert.match(source, /this\.groupsController\.renderFilters\(\)/);
  assert.match(source, /this\.contextMenuController\.initialize\(\)/);
  assert.match(groups, /class GroupsController/);
  assert.match(groups, /renderFilters\(\)/);
  assert.match(groups, /async deleteGroup\(groupId\)/);
  assert.match(groups, /this\.groupManager\.remove\(data, groupId\)/);
  assert.match(context, /class ContextMenuController/);
  assert.match(context, /handleContextMenu\(event\)/);
  assert.match(context, /handleMenuKeydown\(event\)/);
  assert.match(context, /openedTab\.opener = null/);
  assert.match(context, /this\.linkFormController\.deleteLink\(link\.id\)/);
  assert.doesNotMatch(source, /^function renderFilters\(/m);
  assert.doesNotMatch(source, /^async function deleteGroup\(/m);
  assert.doesNotMatch(source, /^function openLinkContextMenu\(/m);
});


test("Settings state, preview, persistence, and event wiring are owned by SettingsController", () => {
  const source = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  const settings = fs.readFileSync(path.join(root, "js/app/controllers/settings-controller.js"), "utf8");
  const widgets = fs.readFileSync(path.join(root, "js/app/controllers/widget-lifecycle-controller.js"), "utf8");
  assert.match(source, /new global\.QuickLinksSettingsController/);
  assert.match(source, /this\.settingsController\.initialize\(\)/);
  assert.match(widgets, /settingsController\.getDraftOrCurrentSettings\(\)/);
  assert.match(settings, /class SettingsController/);
  assert.match(settings, /#draft/);
  assert.match(settings, /#backgroundDraftBlob/);
  assert.match(settings, /async save\(\)/);
  assert.match(settings, /cancel\(\)/);
  assert.match(settings, /\.accent-options \[data-accent\]/);
  assert.doesNotMatch(source, /^function saveGlobalSettings\(/m);
  assert.doesNotMatch(source, /^function applySettingsPreview\(/m);
  assert.doesNotMatch(source, /^let settingsDraft\s*=/m);
});


test("Backup and widget startup workflows are delegated to dedicated controllers", () => {
  const source = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  const backup = fs.readFileSync(path.join(root, "js/app/controllers/backup-controller.js"), "utf8");
  const widgets = fs.readFileSync(path.join(root, "js/app/controllers/widget-lifecycle-controller.js"), "utf8");
  assert.match(source, /new global\.QuickLinksBackupController/);
  assert.match(source, /this\.backupController\.initialize\(\)/);
  assert.match(source, /new global\.QuickLinksWidgetLifecycleController/);
  assert.match(source, /this\.widgetLifecycleController\.initializeSearchWidget\(\)/);
  assert.match(source, /this\.widgetLifecycleController\.initializeDashboardWidgets\(\)/);
  assert.match(backup, /class BackupController/);
  assert.match(backup, /this\.backupManager\.download/);
  assert.match(backup, /this\.backupManager\.read/);
  assert.match(backup, /this\.commitUpdate\(\(\) => imported\.data, iconMutations\)/);
  assert.match(widgets, /class WidgetLifecycleController/);
  assert.match(widgets, /this\.googleSearchWidget\.init\(\)/);
  assert.match(widgets, /initializeSearchWidget\(\)/);
  assert.match(widgets, /initializeDashboardWidgets\(\)/);
  assert.match(widgets, /this\.calendarWidget\?\.init/);
  assert.match(widgets, /this\.weatherWidget\?\.init/);
  assert.doesNotMatch(source, /^let pendingBackupImport/m);
  assert.doesNotMatch(source, /BackupManager\.download/);
  assert.doesNotMatch(source, /CalendarWidget\.init/);
  assert.doesNotMatch(source, /WeatherWidget\.init/);
});


test("Final composition boundary keeps the New Tab bootstrap free of feature state and persistence", () => {
  const entry = fs.readFileSync(path.join(root, "newtab.js"), "utf8");
  const dashboard = fs.readFileSync(path.join(root, "js/app/controllers/dashboard-controller.js"), "utf8");
  assert.ok(entry.trim().split(/\r?\n/).length <= 12, "newtab.js must remain a minimal bootstrap");
  assert.doesNotMatch(entry, /\b(?:StorageService|DataTransaction|LinkManager|GroupManager|IconManager|BackupManager|appState|appData|activeGroup|searchTerm)\b/);
  assert.equal((dashboard.match(/new global\.QuickLinksApplicationState\(/g) || []).length, 1);
  assert.equal((dashboard.match(/DataTransaction\.create\(/g) || []).length, 1);
  assert.match(dashboard, /this\.linksView\.render\(/);
  assert.match(dashboard, /destroy\(\)\s*\{/);
});
