(function (global) {
  "use strict";

  class WidgetLifecycleController {
    #searchInitialized = false;
    #dashboardInitialized = false;

    constructor({ googleSearchWidget, calendarWidget, weatherWidget, settingsController, openSettings } = {}) {
      if (!googleSearchWidget || !settingsController || typeof openSettings !== "function")
        throw new TypeError("WidgetLifecycleController requires Google Search, SettingsController, and settings navigation.");
      this.googleSearchWidget = googleSearchWidget;
      this.calendarWidget = calendarWidget || null;
      this.weatherWidget = weatherWidget || null;
      this.settingsController = settingsController;
      this.openSettings = openSettings;
    }

    initializeSearchWidget() {
      if (this.#searchInitialized) return;
      this.#searchInitialized = true;
      this.googleSearchWidget.init();
    }

    initializeDashboardWidgets() {
      if (this.#dashboardInitialized) return;
      this.#dashboardInitialized = true;
      this.calendarWidget?.init({
        getSettings: () => this.settingsController.getDraftOrCurrentSettings().widgets.calendar,
        getClockSettings: () => this.settingsController.getDraftOrCurrentSettings().widgets.clock,
      });
      this.weatherWidget?.init({
        getSettings: () => this.settingsController.getDraftOrCurrentSettings().weather,
        onOpenSettings: () => this.openSettings("weather"),
      });
    }

    initialize() {
      this.initializeSearchWidget();
      this.initializeDashboardWidgets();
    }

    destroy() {
      this.weatherWidget?.destroy?.();
      this.calendarWidget?.destroy?.();
      this.#searchInitialized = false;
      this.#dashboardInitialized = false;
    }
  }

  global.QuickLinksWidgetLifecycleController = WidgetLifecycleController;
})(globalThis);
