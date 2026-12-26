const appState = new QuickLinksApplicationState();
let renderSequence = 0;

const $ = QuickLinksDOM.byId;
const escapeHtml = QuickLinksDOM.escapeHtml;
const feedback = new QuickLinksFeedbackController({ getElementById: $ });
const toast = (message, type = "info", undo = null) => feedback.toast(message, type, undo);
const setInlineStatus = (id, message, type = "info") => feedback.setInlineStatus(id, message, type);
const linksView = new QuickLinksLinksView({ documentRef: document, iconManager: IconManager, dragManager: DragManager });
const linkFormController = new QuickLinksLinkFormController({
  getElementById: $,
  appState,
  linkManager: LinkManager,
  iconManager: IconManager,
  siteTitleFetcher: SiteTitleFetcher,
  storageService: StorageService,
  commitUpdate,
  render,
  toast,
  setInlineStatus,
});
const openAdd = () => linkFormController.openAdd();
const openEdit = (id) => linkFormController.openEdit(id);
const getNewLinkGroupSelection = () => linkFormController.getNewLinkGroupSelection();
const groupsController = new QuickLinksGroupsController({
  getElementById: $,
  documentRef: document,
  appState,
  groupManager: GroupManager,
  commitUpdate,
  render,
  toast,
  setInlineStatus,
  escapeHtml,
});
const contextMenuController = new QuickLinksContextMenuController({
  getElementById: $,
  documentRef: document,
  windowRef: window,
  navigatorRef: navigator,
  locationRef: location,
  appState,
  linkFormController,
  toast,
});
const groupName = (id) => groupsController.groupName(id);
const settingsController = new QuickLinksSettingsController({
  getElementById: $,
  documentRef: document,
  windowRef: window,
  appState,
  settingsManager: SettingsManager,
  backgroundManager: BackgroundManager,
  widgetSettingsRegistry: WidgetSettingsRegistry,
  commitUpdate,
  toast,
  setInlineStatus,
});
const applyTheme = (settings) => settingsController.applyTheme(settings);
const applyWidgetSettings = (settings, restore = false) => settingsController.applyWidgetSettings(settings, restore);
const openGlobalSettings = (widgetId = null) => settingsController.open(widgetId);
const backupController = new QuickLinksBackupController({
  getElementById: $,
  appState,
  backupManager: BackupManager,
  backgroundManager: BackgroundManager,
  commitUpdate,
  applyTheme,
  applyWidgetSettings,
  render,
  toast,
});
const widgetLifecycleController = new QuickLinksWidgetLifecycleController({
  googleSearchWidget: GoogleSearchWidget,
  calendarWidget: typeof CalendarWidget !== "undefined" ? CalendarWidget : null,
  weatherWidget: typeof WeatherWidget !== "undefined" ? WeatherWidget : null,
  settingsController,
  openSettings: openGlobalSettings,
});
async function commitUpdate(update, iconMutation = null) {
  try {
    return await appState.transactions.commit(update, iconMutation);
  } catch (error) {
    toast(error.message);
    return null;
  }
}
async function renderLinks() {
  const renderId = ++renderSequence;
  let links = [...appState.data.links].sort(
    (a, b) => (a.order || 0) - (b.order || 0),
  );
  if (appState.activeGroup !== "all")
    links = links.filter((link) => link.groupId === appState.activeGroup);
  if (appState.searchTerm)
    links = links.filter((link) =>
      (link.title + " " + link.url + " " + groupName(link.groupId))
        .toLowerCase()
        .includes(appState.searchTerm),
    );
  $("itemsCount").textContent = `${links.length.toLocaleString("fa-IR")} لینک`;

  await linksView.render({
    root: $("linksArea"),
    links,
    renderId,
    isCurrentRender: () => renderId === renderSequence,
    getGroupName: groupName,
    onEdit: openEdit,
    onOpen: (link) => { location.href = link.url; },
    onReorder: async (from, to) => {
      const saved = await commitUpdate((data) => ({
        ...data,
        links: LinkManager.reorder(data.links, from, to),
      }));
      if (saved) render();
    },
    getCurrentLink: (id) => appState.data.links.find((item) => item.id === id),
    onIconSourceResolved: (link, fetched) => commitUpdate((data) => ({
      ...data,
      links: data.links.map((item) => item.id === link.id
        ? { ...item, iconType: "auto", iconSourceUrl: fetched.sourceUrl }
        : item),
    })),
    onIconError: (error) => toast("دریافت آیکون لینک ناموفق بود: " + error.message, "error"),
    onAddLink: openAdd,
  });
}
function render() {
  groupsController.renderFilters();
  renderLinks();
}
async function init() {
  widgetLifecycleController.initializeSearchWidget();
  $("appVersion").textContent = `نسخه ${chrome.runtime.getManifest().version}`;
  appState.data = await StorageService.load();
  appState.data.settings = SettingsManager.normalize(appState.data.settings);
  appState.transactions = DataTransaction.create(
    StorageService,
    () => appState.data,
    (data) => {
      appState.data = data;
    },
  );
  settingsController.initialize();
  widgetLifecycleController.initializeDashboardWidgets();
  backupController.initialize();
  groupsController.initialize();
  contextMenuController.initialize();
  $("searchInput").oninput = (e) => {
    appState.searchTerm = e.target.value.trim().toLowerCase();
    renderLinks();
  };
  linkFormController.initialize();
  document.querySelectorAll("[data-close]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.close === "globalSettingsDialog") settingsController.cancel();
      else $(b.dataset.close).close();
    };
  });
  applyTheme();
  applyWidgetSettings();
  render();
}
const application = new QuickLinksApplication({
  initialize: init,
  onError: (error) => toast("خطا در راه‌اندازی: " + error.message, "error"),
});
application.start();
