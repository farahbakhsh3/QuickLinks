(function (global) {
  "use strict";

  class BackupController {
    #pendingImport = null;
    #initialized = false;

    constructor({
      getElementById,
      appState,
      backupManager,
      backgroundManager,
      commitUpdate,
      applyTheme,
      applyWidgetSettings,
      render,
      toast,
    } = {}) {
      const required = { getElementById, appState, backupManager, backgroundManager, commitUpdate, applyTheme, applyWidgetSettings, render, toast };
      for (const [name, dependency] of Object.entries(required)) {
        if (!dependency) throw new TypeError(`BackupController requires ${name}.`);
      }
      this.$ = getElementById;
      this.appState = appState;
      this.backupManager = backupManager;
      this.backgroundManager = backgroundManager;
      this.commitUpdate = commitUpdate;
      this.applyTheme = applyTheme;
      this.applyWidgetSettings = applyWidgetSettings;
      this.render = render;
      this.toast = toast;
    }

    async exportBackup() {
      try {
        await this.backupManager.download(this.appState.data);
      } catch (error) {
        this.toast("ساخت فایل پشتیبان ناموفق بود: " + error.message, "error");
      }
    }

    async readImportFile(event) {
      const file = event.target.files[0];
      if (!file) return;
      try {
        this.#pendingImport = await this.backupManager.read(file);
        this.$("backupImportConfirmMessage").textContent =
          "بازیابی، اطلاعات فعلی را با محتوای فایل جایگزین می‌کند. قبل از ادامه مطمئن شوید نسخه پشتیبان دیگری از اطلاعات فعلی دارید.";
        this.$("backupImportConfirm").hidden = false;
        this.$("confirmImportBtn").focus();
      } catch (error) {
        this.toast("خواندن فایل پشتیبان ناموفق بود: " + error.message, "error");
        event.target.value = "";
      }
    }

    cancelImport() {
      this.#pendingImport = null;
      this.$("backupImportConfirm").hidden = true;
      this.$("importFile").value = "";
    }

    async confirmImport() {
      if (!this.#pendingImport) return;
      const button = this.$("confirmImportBtn");
      if (button.disabled) return;
      button.disabled = true;
      let importedBackgroundId = null;
      try {
        const imported = this.#pendingImport;
        const iconMutations = this.appState.data.links.map((link) => ({ id: link.id, data: null }));
        for (const [id, entry] of Object.entries(imported.icons))
          iconMutations.push({ id, data: entry.data, kind: entry.kind });

        const previousBackgroundId = this.appState.data.settings?.background?.imageId || null;
        if (imported.backgroundBlob) {
          importedBackgroundId = this.backgroundManager.createId();
          await this.backgroundManager.put(importedBackgroundId, imported.backgroundBlob);
          const background = this.backgroundManager.normalize(imported.data.settings).background;
          imported.data.settings.background = {
            ...background,
            imageId: importedBackgroundId,
          };
        } else {
          const background = this.backgroundManager.normalize(imported.data.settings).background;
          imported.data.settings.background = background.mode === "image"
            ? { ...background, mode: "default", imageId: null }
            : background;
        }

        const saved = await this.commitUpdate(() => imported.data, iconMutations);
        if (!saved) {
          if (importedBackgroundId) await this.backgroundManager.remove(importedBackgroundId).catch(() => {});
          return;
        }

        if (previousBackgroundId && previousBackgroundId !== importedBackgroundId)
          await this.backgroundManager.remove(previousBackgroundId).catch(() => {});
        this.applyTheme();
        this.applyWidgetSettings();
        this.#pendingImport = null;
        this.$("backupImportConfirm").hidden = true;
        this.$("importFile").value = "";
        this.appState.activeGroup = "all";
        this.render();
        this.$("backupDialog").close();
        this.toast("بازیابی با موفقیت انجام شد.", "success");
      } catch (error) {
        if (importedBackgroundId) await this.backgroundManager.remove(importedBackgroundId).catch(() => {});
        this.toast("بازیابی ناموفق بود: " + error.message, "error");
      } finally {
        button.disabled = false;
      }
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.$("backupBtn").onclick = () => this.$("backupDialog").showModal();
      this.$("exportBtn").onclick = () => this.exportBackup();
      this.$("importFile").onchange = (event) => this.readImportFile(event);
      this.$("cancelImportBtn").onclick = () => this.cancelImport();
      this.$("confirmImportBtn").onclick = () => this.confirmImport();
    }

    destroy() {
      this.$("backupBtn").onclick = null;
      this.$("exportBtn").onclick = null;
      this.$("importFile").onchange = null;
      this.$("cancelImportBtn").onclick = null;
      this.$("confirmImportBtn").onclick = null;
      this.#pendingImport = null;
      this.#initialized = false;
    }
  }

  global.QuickLinksBackupController = BackupController;
})(globalThis);
