(function (global) {
  "use strict";

  class WidgetLifecycleController {
    #initialized = false;

    constructor({ googleSearchWidget, calendarWidget, weatherWidget, settingsController, openSettings } = {}) {
      if (!googleSearchWidget || !settingsController || typeof openSettings !== "function")
        throw new TypeError("WidgetLifecycleController requires Google Search, SettingsController, and settings navigation.");
      this.googleSearchWidget = googleSearchWidget;
      this.calendarWidget = calendarWidget || null;
      this.weatherWidget = weatherWidget || null;
      this.settingsController = settingsController;
      this.openSettings = openSettings;
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.googleSearchWidget.init();
      this.calendarWidget?.init({
        getSettings: () => this.settingsController.getDraftOrCurrentSettings().widgets.calendar,
        getClockSettings: () => this.settingsController.getDraftOrCurrentSettings().widgets.clock,
      });
      this.weatherWidget?.init({
        getSettings: () => this.settingsController.getDraftOrCurrentSettings().weather,
        onOpenSettings: () => this.openSettings("weather"),
      });
    }

    destroy() {
      this.weatherWidget?.destroy?.();
      this.calendarWidget?.destroy?.();
      this.#initialized = false;
    }
  }

  global.QuickLinksWidgetLifecycleController = WidgetLifecycleController;
})(globalThis);
