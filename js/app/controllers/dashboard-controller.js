(function (global) {
  "use strict";

  class DashboardController {
    #initialized = false;

    constructor({
      documentRef = global.document,
      windowRef = global.window,
      navigatorRef = global.navigator,
      locationRef = global.location,
      chromeRef = global.chrome,
    } = {}) {
      if (!documentRef || !windowRef || !locationRef)
        throw new TypeError("DashboardController requires browser document, window, and location objects.");
      this.document = documentRef;
      this.window = windowRef;
      this.navigator = navigatorRef;
      this.location = locationRef;
      this.chrome = chromeRef;
      this.$ = global.QuickLinksDOM.byId;
      this.escapeHtml = global.QuickLinksDOM.escapeHtml;
      this.appState = new global.QuickLinksApplicationState();
      this.renderSequence = 0;

      this.feedback = new global.QuickLinksFeedbackController({
        documentRef: this.document,
        getElementById: this.$,
      });
      this.toast = (message, type = "info", undo = null) => this.feedback.toast(message, type, undo);
      this.setInlineStatus = (id, message, type = "info") => this.feedback.setInlineStatus(id, message, type);

      this.commitUpdate = this.commitUpdate.bind(this);
      this.render = this.render.bind(this);
      this.renderLinks = this.renderLinks.bind(this);
      this.handleSearchInput = this.handleSearchInput.bind(this);
      this.handleCloseButton = this.handleCloseButton.bind(this);

      this.linksView = new global.QuickLinksLinksView({
        documentRef: this.document,
        iconManager: global.IconManager,
        dragManager: global.DragManager,
      });
      this.linkFormController = new global.QuickLinksLinkFormController({
        getElementById: this.$,
        appState: this.appState,
        linkManager: global.LinkManager,
        iconManager: global.IconManager,
        siteTitleFetcher: global.SiteTitleFetcher,
        storageService: global.StorageService,
        commitUpdate: this.commitUpdate,
        render: this.render,
        toast: this.toast,
        setInlineStatus: this.setInlineStatus,
      });
      this.groupsController = new global.QuickLinksGroupsController({
        getElementById: this.$,
        documentRef: this.document,
        appState: this.appState,
        groupManager: global.GroupManager,
        commitUpdate: this.commitUpdate,
        render: this.render,
        toast: this.toast,
        setInlineStatus: this.setInlineStatus,
        escapeHtml: this.escapeHtml,
      });
      this.contextMenuController = new global.QuickLinksContextMenuController({
        getElementById: this.$,
        documentRef: this.document,
        windowRef: this.window,
        navigatorRef: this.navigator,
        locationRef: this.location,
        appState: this.appState,
        linkFormController: this.linkFormController,
        toast: this.toast,
      });
      this.settingsController = new global.QuickLinksSettingsController({
        getElementById: this.$,
        documentRef: this.document,
        windowRef: this.window,
        appState: this.appState,
        settingsManager: global.SettingsManager,
        backgroundManager: global.BackgroundManager,
        widgetSettingsRegistry: global.WidgetSettingsRegistry,
        commitUpdate: this.commitUpdate,
        toast: this.toast,
        setInlineStatus: this.setInlineStatus,
      });
      this.applyTheme = (settings) => this.settingsController.applyTheme(settings);
      this.applyWidgetSettings = (settings, restore = false) =>
        this.settingsController.applyWidgetSettings(settings, restore);
      this.openGlobalSettings = (widgetId = null) => this.settingsController.open(widgetId);

      this.backupController = new global.QuickLinksBackupController({
        getElementById: this.$,
        appState: this.appState,
        backupManager: global.BackupManager,
        backgroundManager: global.BackgroundManager,
        commitUpdate: this.commitUpdate,
        applyTheme: this.applyTheme,
        applyWidgetSettings: this.applyWidgetSettings,
        render: this.render,
        toast: this.toast,
      });
      this.widgetLifecycleController = new global.QuickLinksWidgetLifecycleController({
        googleSearchWidget: global.GoogleSearchWidget,
        calendarWidget: global.CalendarWidget || null,
        weatherWidget: global.WeatherWidget || null,
        settingsController: this.settingsController,
        openSettings: this.openGlobalSettings,
      });
    }

    async commitUpdate(update, iconMutations = null) {
      const result = await this.appState.transactions.commit(update, iconMutations);
      if (result?.error) {
        this.toast("ذخیره اطلاعات ناموفق بود: " + result.error.message, "error");
        return null;
      }
      return result;
    }

    async renderLinks() {
      const renderId = ++this.renderSequence;
      const isCurrentRender = () => renderId === this.renderSequence;
      await this.linksView.render({
        links: this.appState.data.links,
        activeGroup: this.appState.activeGroup,
        searchTerm: this.appState.searchTerm,
        groupName: (id) => this.groupsController.groupName(id),
        isCurrentRender,
        onAddLink: () => this.linkFormController.openAdd(),
        onEdit: (id) => this.linkFormController.openEdit(id),
        onOpen: (url) => { this.location.href = url; },
        onIconSourceResolved: async (id, sourceUrl) => {
          await this.commitUpdate((data) => ({
            ...data,
            links: data.links.map((link) =>
              link.id === id ? { ...link, iconSourceUrl: sourceUrl } : link
            ),
          }));
        },
        onIconError: (error) => this.toast(error.message, "error"),
        onReorder: async (fromId, toId) => {
          const saved = await this.commitUpdate((data) => {
            data.links = global.LinkManager.reorder(data.links, fromId, toId);
            return data;
          });
          if (saved) this.render();
        },
      });
    }

    render() {
      this.groupsController.renderFilters();
      this.renderLinks();
    }

    handleSearchInput(event) {
      this.appState.searchTerm = event.target.value.trim().toLowerCase();
      this.renderLinks();
    }

    handleCloseButton(event) {
      const button = event.currentTarget;
      const dialog = this.$(button.dataset.close);
      if (!dialog) return;
      if (button.dataset.close === "globalSettingsDialog") this.settingsController.cancel();
      else dialog.close();
    }

    async initialize() {
      if (this.#initialized) return;
      this.widgetLifecycleController.initializeSearchWidget();
      this.$("appVersion").textContent = "v" + this.chrome.runtime.getManifest().version;
      this.appState.data = await global.StorageService.load();
      this.appState.data.settings = global.SettingsManager.normalize(this.appState.data.settings);
      this.appState.transactions = new global.DataTransaction({
        storage: global.StorageService,
        icons: global.IconManager,
        backgrounds: global.BackgroundManager,
      });

      this.settingsController.initialize();
      this.widgetLifecycleController.initializeDashboardWidgets();
      this.backupController.initialize();
      this.groupsController.initialize();
      this.contextMenuController.initialize();
      this.linkFormController.initialize();

      this.$("searchInput").oninput = this.handleSearchInput;
      this.document.querySelectorAll("[data-close]").forEach((button) => {
        button.onclick = this.handleCloseButton;
      });

      this.applyTheme();
      this.applyWidgetSettings();
      this.render();
      this.#initialized = true;
    }

    reportError(error) {
      this.toast("خطا در راه‌اندازی QuickLinks: " + error.message, "error");
    }

    destroy() {
      this.renderSequence++;
      this.linkFormController.destroy();
      this.contextMenuController.destroy();
      this.groupsController.destroy();
      this.backupController.destroy();
      this.widgetLifecycleController.destroy();
      this.settingsController.destroy();
      this.feedback.destroy();
      this.$("searchInput").oninput = null;
      this.document.querySelectorAll("[data-close]").forEach((button) => { button.onclick = null; });
      this.#initialized = false;
    }
  }

  global.QuickLinksDashboardController = DashboardController;
})(globalThis);
