const appState = new QuickLinksApplicationState();
let renderSequence = 0;

let systemThemeMedia = null;
let pendingBackupImport = null;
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
const deleteLink = (id) => linkFormController.deleteLink(id);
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
const currentSettings = () => settingsController.currentSettings();
const applyTheme = (settings) => settingsController.applyTheme(settings);
const applyWidgetSettings = (settings, restore = false) => settingsController.applyWidgetSettings(settings, restore);
const openGlobalSettings = (widgetId = null) => settingsController.open(widgetId);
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
  GoogleSearchWidget.init();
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
  groupsController.initialize();
  contextMenuController.initialize();
  if (typeof CalendarWidget !== "undefined") CalendarWidget.init({getSettings:()=>settingsController.getDraftOrCurrentSettings().widgets.calendar,getClockSettings:()=>settingsController.getDraftOrCurrentSettings().widgets.clock});
  if (typeof WeatherWidget !== "undefined") WeatherWidget.init({getSettings:()=>settingsController.getDraftOrCurrentSettings().weather,onOpenSettings:()=>openGlobalSettings("weather")});
  $("searchInput").oninput = (e) => {
    appState.searchTerm = e.target.value.trim().toLowerCase();
    renderLinks();
  };
  linkFormController.initialize();
  $("backupBtn").onclick = () => $("backupDialog").showModal();
  $("exportBtn").onclick = async () => {
    try {
      await BackupManager.download(appState.data);
    } catch (error) {
      toast("ساخت فایل پشتیبان ناموفق بود: " + error.message);
    }
  };
  $("importFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pendingBackupImport = await BackupManager.read(file);
      $("backupImportConfirmMessage").textContent =
        "بازیابی، اطلاعات فعلی را با محتوای فایل جایگزین می‌کند. قبل از ادامه مطمئن شوید نسخه پشتیبان دیگری از اطلاعات فعلی دارید.";
      $("backupImportConfirm").hidden = false;
      $("confirmImportBtn").focus();
    } catch (error) {
      toast("خواندن فایل پشتیبان ناموفق بود: " + error.message, "error");
      e.target.value = "";
    }
  };
  $("cancelImportBtn").onclick = () => {
    pendingBackupImport = null;
    $("backupImportConfirm").hidden = true;
    $("importFile").value = "";
  };
  $("confirmImportBtn").onclick = async () => {
    if (!pendingBackupImport) return;
    const button = $("confirmImportBtn");
    if (button.disabled) return;
    button.disabled = true;
    let importedBackgroundId = null;
    try {
      const imported = pendingBackupImport;
      const iconMutations = appState.data.links.map((link) => ({ id: link.id, data: null }));
      for (const [id, entry] of Object.entries(imported.icons))
        iconMutations.push({ id, data: entry.data, kind: entry.kind });

      const previousBackgroundId = appState.data.settings?.background?.imageId || null;
      if (imported.backgroundBlob) {
        importedBackgroundId = BackgroundManager.createId();
        await BackgroundManager.put(importedBackgroundId, imported.backgroundBlob);
        imported.data.settings.background = {
          ...(imported.data.settings.background || {}),
          mode: "image",
          imageId: importedBackgroundId,
        };
      } else {
        const background = BackgroundManager.normalize(imported.data.settings).background;
        imported.data.settings.background = background.mode === "image"
          ? { ...background, mode: "default", imageId: null }
          : background;
      }

      const saved = await commitUpdate(() => imported.data, iconMutations);
      if (!saved) {
        if (importedBackgroundId) await BackgroundManager.remove(importedBackgroundId).catch(() => {});
        return;
      }

      if (previousBackgroundId && previousBackgroundId !== importedBackgroundId)
        await BackgroundManager.remove(previousBackgroundId).catch(() => {});
      applyTheme();
      pendingBackupImport = null;
      $("backupImportConfirm").hidden = true;
      $("importFile").value = "";
      appState.activeGroup = "all";
      render();
      $("backupDialog").close();
      toast("بازیابی با موفقیت انجام شد.", "success");
    } catch (error) {
      if (importedBackgroundId) await BackgroundManager.remove(importedBackgroundId).catch(() => {});
      toast("بازیابی ناموفق بود: " + error.message, "error");
    } finally {
      button.disabled = false;
    }
  };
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
