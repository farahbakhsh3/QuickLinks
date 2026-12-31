(function (global) {
  "use strict";

  class SettingsController {
    #draft = null;
    #backgroundDraftBlob = null;
    #backgroundOriginalImageId = null;
    #backgroundPreviewUrl = null;
    #backgroundGallerySequence = 0;
    #backgroundPresetCategory = "nature";
    #backgroundPresetCategoryTouched = false;
    #systemThemeMedia = null;
    #initialized = false;

    constructor({
      getElementById,
      documentRef = global.document,
      windowRef = global.window,
      appState,
      settingsManager,
      backgroundManager,
      widgetSettingsRegistry,
      commitUpdate,
      toast,
      setInlineStatus,
    } = {}) {
      const required = { getElementById, appState, settingsManager, backgroundManager, widgetSettingsRegistry, commitUpdate, toast, setInlineStatus };
      for (const [name, dependency] of Object.entries(required)) {
        if (!dependency) throw new TypeError(`SettingsController requires ${name}.`);
      }
      this.$ = getElementById;
      this.document = documentRef;
      this.window = windowRef;
      this.appState = appState;
      this.settingsManager = settingsManager;
      this.backgroundManager = backgroundManager;
      this.widgetSettingsRegistry = widgetSettingsRegistry;
      this.commitUpdate = commitUpdate;
      this.toast = toast;
      this.setInlineStatus = setInlineStatus;
    }

    currentSettings() {
      this.appState.data.settings = this.settingsManager.normalize(this.appState.data.settings);
      return this.appState.data.settings;
    }

    getDraftOrCurrentSettings() {
      return this.#draft || this.currentSettings();
    }

    applyTheme(settings = this.currentSettings()) {
      const mode = this.settingsManager.apply(
        settings,
        this.document.documentElement,
        Boolean(this.#systemThemeMedia?.matches),
      );
      this.$("themeBtn").textContent = mode === "dark" ? "☼" : "◐";
      this.$("themeBtn").title = settings.theme === "system"
        ? "پوسته مطابق سیستم‌عامل؛ برای تغییر سریع کلیک کنید"
        : "تغییر پوسته";
      this.backgroundManager.apply(settings);
      if (this.#draft) this.renderBackgroundPalette();
    }

    applyWidgetSettings(settings = this.currentSettings(), restore = false) {
      for (const widget of this.widgetSettingsRegistry.list()) {
        this.$(widget.elementId).hidden = !this.widgetSettingsRegistry.isEnabled(settings, widget.id);
      }
      (restore
        ? this.widgetSettingsRegistry.restoreSettings
        : this.widgetSettingsRegistry.applySettings)(settings);
    }

    renderAccentSelection() {
      if (!this.#draft) return;
      this.document.querySelectorAll(".accent-options [data-accent]").forEach((button) => {
        const selected = button.dataset.accent === this.#draft.accent;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
    }

    renderWidgetSettingsList() {
      const root = this.$("widgetSettingsList");
      root.replaceChildren();
      for (const widget of this.widgetSettingsRegistry.list()) {
        const row = this.document.createElement("div");
        row.className = "settings-widget-row";
        const identity = this.document.createElement("div");
        identity.className = "settings-widget-identity";
        const icon = this.document.createElement("span");
        icon.className = "settings-widget-icon";
        icon.setAttribute("aria-hidden", "true");
        icon.textContent = widget.icon;
        const copy = this.document.createElement("div");
        const title = this.document.createElement("strong");
        const description = this.document.createElement("small");
        title.textContent = widget.title;
        description.textContent = widget.description;
        copy.append(title, description);
        identity.append(icon, copy);

        const actions = this.document.createElement("div");
        actions.className = "settings-widget-actions";
        const label = this.document.createElement("label");
        label.className = "settings-switch";
        const checkbox = this.document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.dataset.widgetEnabled = widget.id;
        checkbox.checked = this.widgetSettingsRegistry.isEnabled(this.#draft, widget.id);
        checkbox.setAttribute("aria-label", "فعال‌سازی " + widget.title);
        const state = this.document.createElement("span");
        state.textContent = checkbox.checked ? "فعال" : "غیرفعال";
        label.append(checkbox, state);
        const configure = this.document.createElement("button");
        configure.type = "button";
        configure.className = "widget-settings-btn";
        configure.dataset.openWidgetSettings = widget.id;
        configure.title = "تنظیمات " + widget.title;
        configure.setAttribute("aria-label", "تنظیمات " + widget.title);
        configure.textContent = "⚙";
        actions.append(label, configure);
        row.append(identity, actions);
        root.append(row);
      }
    }

    async renderBackgroundPreview() {
      const id = this.#draft?.background?.imageId;
      if (!id) return;
      try {
        const record = await this.backgroundManager.get(id);
        if (!record?.blob) throw new Error("تصویر محلی پیدا نشد.");
        if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
        this.#backgroundPreviewUrl = URL.createObjectURL(record.blob);
        this.$("backgroundPreview").style.backgroundImage = 'url("' + this.#backgroundPreviewUrl + '")';
        this.$("backgroundPreview").hidden = false;
        this.$("backgroundImageInfo").textContent = "تصویر ذخیره‌شده — " + (record.size / 1024 / 1024).toFixed(2) + " MB";
      } catch {
        this.$("backgroundImageInfo").textContent = "تصویر پس‌زمینه روی این دستگاه در دسترس نیست؛ از Backup بازیابی کنید یا تصویر دیگری انتخاب کنید.";
      }
    }

    renderBackgroundPalette() {
      const root = this.$("backgroundColorPalette");
      if (!root || !this.#draft) return;
      const theme = this.#draft.theme === "system"
        ? (this.#systemThemeMedia?.matches ? "dark" : "light")
        : this.#draft.theme;
      const presets = this.backgroundManager.presetsForTheme(theme);
      const selected = (this.#draft.background?.color || "").toLowerCase();
      root.replaceChildren();
      for (const preset of presets) {
        const button = this.document.createElement("button");
        button.type = "button";
        button.className = "background-preset";
        button.dataset.backgroundPreset = preset.color;
        button.setAttribute("aria-label", preset.name + " " + preset.color);
        button.title = preset.name + " · " + preset.color;
        button.setAttribute("aria-pressed", String(
          this.#draft.background?.mode === "color" && selected === preset.color.toLowerCase(),
        ));
        const swatch = this.document.createElement("span");
        swatch.className = "background-preset-swatch";
        swatch.style.setProperty("--preset-color", preset.color);
        swatch.setAttribute("aria-hidden", "true");
        const name = this.document.createElement("span");
        name.className = "background-preset-name";
        name.textContent = preset.name;
        button.append(swatch, name);
        button.addEventListener("click", () => {
          if (!this.#draft) return;
          const stagedId = this.#draft.background.imageId;
          if (stagedId && stagedId !== this.#backgroundOriginalImageId)
            this.backgroundManager.remove(stagedId).catch(() => {});
          this.#draft.background.mode = "color";
          this.#draft.background.color = preset.color;
          this.#draft.background.imageId = this.#backgroundOriginalImageId;
          this.#backgroundDraftBlob = null;
          if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
          this.#backgroundPreviewUrl = null;
          this.$("settingsBackgroundFile").value = "";
          this.$("backgroundPreview").style.backgroundImage = "";
          this.$("backgroundPreview").hidden = true;
          this.$("settingsBackgroundMode").value = "color";
          this.$("settingsBackgroundColor").value = preset.color;
          this.$("settingsBackgroundHex").value = preset.color;
          this.applyPreview();
        });
        root.append(button);
      }
    }

    async renderBackgroundPresetGallery() {
      const sequence = ++this.#backgroundGallerySequence;
      const tabs = this.$("backgroundPresetCategoryTabs");
      const gallery = this.$("backgroundPresetGallery");
      const status = this.$("backgroundPresetStatus");
      if (!tabs || !gallery || !status || !this.#draft) return;
      tabs.replaceChildren();
      gallery.replaceChildren();
      status.textContent = "در حال بارگذاری تصاویر آماده…";
      try {
        const [categories, presets] = await Promise.all([
          this.backgroundManager.getCategories(),
          this.backgroundManager.getPresets(),
        ]);
        if (sequence !== this.#backgroundGallerySequence || !this.#draft) return;
        if (!categories.length || !presets.length) throw new Error("تصویری در کتابخانه موجود نیست.");
        const selectedPreset = presets.find((item) => item.id === this.#draft.background.presetId);
        if (this.#draft.background.mode === "preset" && !selectedPreset) {
          this.#draft.background.mode = "default";
          this.#draft.background.presetId = null;
          this.$("settingsBackgroundMode").value = "default";
          this.applyPreview();
          status.textContent = "تصویر قبلی دیگر در دسترس نیست؛ پس‌زمینه به حالت پیش‌فرض برگشت.";
        } else {
          status.textContent = "";
        }
        if (selectedPreset && this.#draft.background.mode === "preset" && !this.#backgroundPresetCategoryTouched)
          this.#backgroundPresetCategory = selectedPreset.category;
        if (!categories.some((item) => item.id === this.#backgroundPresetCategory))
          this.#backgroundPresetCategory = categories[0].id;

        for (const category of categories) {
          const button = this.document.createElement("button");
          button.type = "button";
          button.className = "background-preset-category";
          button.dataset.backgroundPresetCategory = category.id;
          button.textContent = category.title;
          button.setAttribute("aria-pressed", String(category.id === this.#backgroundPresetCategory));
          button.addEventListener("click", () => {
            this.#backgroundPresetCategory = category.id;
            this.#backgroundPresetCategoryTouched = true;
            this.renderBackgroundPresetGallery();
          });
          tabs.append(button);
        }

        const runtime = this.window?.chrome?.runtime;
        if (typeof runtime?.getURL !== "function")
          throw new Error("مسیر تصاویر داخلی افزونه در دسترس نیست.");
        const visiblePresets = presets.filter((item) => item.category === this.#backgroundPresetCategory);
        for (const preset of visiblePresets) {
          const button = this.document.createElement("button");
          button.type = "button";
          button.className = "background-preset-card";
          button.dataset.backgroundPresetId = preset.id;
          button.setAttribute("aria-label", "انتخاب پس‌زمینه " + preset.title);
          button.setAttribute("aria-pressed", String(
            this.#draft.background.mode === "preset" && this.#draft.background.presetId === preset.id,
          ));
          const image = this.document.createElement("img");
          image.src = runtime.getURL(preset.thumbnail);
          image.alt = preset.title;
          image.loading = "lazy";
          image.decoding = "async";
          image.draggable = false;
          const title = this.document.createElement("span");
          title.textContent = preset.title;
          button.append(image, title);
          button.addEventListener("click", () => {
            if (!this.#draft) return;
            const stagedId = this.#draft.background.imageId;
            if (stagedId && stagedId !== this.#backgroundOriginalImageId)
              this.backgroundManager.remove(stagedId).catch(() => {});
            this.#draft.background.mode = "preset";
            this.#draft.background.presetId = preset.id;
            this.#draft.background.imageId = this.#backgroundOriginalImageId;
            this.#draft.background.fit = preset.fit;
            this.#backgroundDraftBlob = null;
            this.#backgroundPresetCategory = preset.category;
            this.#backgroundPresetCategoryTouched = true;
            if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
            this.#backgroundPreviewUrl = null;
            this.$("settingsBackgroundFile").value = "";
            this.$("backgroundPreview").style.backgroundImage = "";
            this.$("backgroundPreview").hidden = true;
            this.$("settingsBackgroundMode").value = "preset";
            this.applyPreview();
            this.renderBackgroundPresetGallery();
          });
          gallery.append(button);
        }
      } catch (error) {
        if (sequence !== this.#backgroundGallerySequence || !this.#draft) return;
        status.textContent = "بارگذاری کتابخانه تصاویر آماده ناموفق بود: " + error.message;
        if (this.#draft.background.mode === "preset") {
          this.#draft.background.mode = "default";
          this.#draft.background.presetId = null;
          this.$("settingsBackgroundMode").value = "default";
          this.applyPreview();
        }
      }
    }

    applyBackgroundFitPreview() {
      if (!this.#draft) return;
      const fit = this.backgroundManager.fitStyle(this.#draft.background?.fit);
      const preview = this.$("backgroundPreview");
      if (!preview) return;
      preview.style.backgroundSize = fit.size;
      preview.style.backgroundRepeat = fit.repeat;
    }

    renderDialog() {
      if (!this.#draft) return;
      this.$("settingsTheme").value = this.#draft.theme;
      this.widgetSettingsRegistry.renderSettings(this.#draft);
      this.renderWidgetSettingsList();
      this.renderAccentSelection();
      const background = this.backgroundManager.normalize(this.#draft).background;
      this.$("settingsBackgroundMode").value = background.mode;
      this.$("settingsBackgroundColor").value = background.color;
      this.$("settingsBackgroundHex").value = background.color;
      this.$("settingsBackgroundFit").value = background.fit;
      this.$("settingsBackgroundShowInLinksPanel").checked = background.showOnLinksPanel;
      this.$("backgroundColorControls").hidden = background.mode !== "color";
      this.$("backgroundImageControls").hidden = background.mode !== "image";
      this.$("backgroundPresetControls").hidden = background.mode !== "preset";
      this.$("backgroundDisplayControls").hidden = !["image", "preset"].includes(background.mode);
      this.$("removeBackgroundImageBtn").hidden = !background.imageId || background.mode !== "image";
      this.renderBackgroundPalette();
      this.renderBackgroundPresetGallery();
      if (background.mode === "image") this.renderBackgroundPreview();
      this.applyBackgroundFitPreview();
      this.$("backgroundImageInfo").textContent = background.imageId
        ? "تصویر انتخاب‌شده؛ برای ثبت، ذخیره تنظیمات را بزنید."
        : "PNG، JPEG یا WebP؛ حداکثر ۵ مگابایت.";
    }

    applyPreview() {
      if (!this.#draft) return;
      this.#draft = this.settingsManager.normalize(this.#draft);
      this.applyTheme(this.#draft);
      this.applyWidgetSettings(this.#draft);
      this.renderAccentSelection();
      this.$("settingsBackgroundMode").value = this.#draft.background.mode;
      this.$("settingsBackgroundFit").value = this.#draft.background.fit;
      this.$("settingsBackgroundShowInLinksPanel").checked = this.#draft.background.showOnLinksPanel;
      this.$("backgroundColorControls").hidden = this.#draft.background.mode !== "color";
      this.$("backgroundImageControls").hidden = this.#draft.background.mode !== "image";
      this.$("backgroundPresetControls").hidden = this.#draft.background.mode !== "preset";
      this.$("backgroundDisplayControls").hidden = !["image", "preset"].includes(this.#draft.background.mode);
      this.$("removeBackgroundImageBtn").hidden = !this.#draft.background.imageId || this.#draft.background.mode !== "image";
      this.applyBackgroundFitPreview();
      this.setInlineStatus("globalSettingsStatus", "تغییرات ذخیره‌نشده؛ برای ثبت آن‌ها ذخیره را انتخاب کنید.", "info");
      this.$("settingsCancelBtn").textContent = "انصراف";
    }

    showOverview(panel = "appearance") {
      this.document.querySelectorAll(".settings-nav-btn").forEach((button) =>
        button.classList.toggle("active", button.dataset.settingsPanel === panel),
      );
      this.$("appearanceSettingsPanel").hidden = panel !== "appearance";
      this.$("backgroundSettingsPanel").hidden = panel !== "background";
      this.$("widgetSettingsPanel").hidden = panel !== "widgets";
      this.$("settingsOverviewView").hidden = false;
      this.document.querySelectorAll(".widget-settings-view").forEach((section) => { section.hidden = true; });
      this.$("settingsDialogTitle").textContent = "تنظیمات کلی";
      this.$("settingsBackBtn").hidden = true;
    }

    showWidgetSettings(widgetId) {
      const widget = this.widgetSettingsRegistry.get(widgetId);
      if (!widget || !this.#draft) return;
      this.renderDialog();
      this.$("settingsOverviewView").hidden = true;
      this.document.querySelectorAll(".widget-settings-view").forEach((section) => {
        section.hidden = section.id !== widget.settingsPanelId;
      });
      this.$("settingsDialogTitle").textContent = "تنظیمات " + widget.title;
      this.$("settingsBackBtn").hidden = false;
      this.widgetSettingsRegistry.openSettings(this.#draft, widgetId, (next) => {
        if (!this.#draft) return;
        this.widgetSettingsRegistry.setWidgetSettings(this.#draft, widgetId, next);
        this.applyPreview();
      });
    }

    open(widgetId = null) {
      this.#draft = JSON.parse(JSON.stringify(this.currentSettings()));
      this.#backgroundOriginalImageId = this.#draft.background?.imageId || null;
      this.#backgroundDraftBlob = null;
      this.#backgroundPresetCategoryTouched = false;
      this.renderDialog();
      this.showOverview(widgetId ? "widgets" : "appearance");
      this.setInlineStatus("globalSettingsStatus", "تغییرات تا زمان ذخیره فقط پیش‌نمایش هستند.", "info");
      this.$("settingsCancelBtn").textContent = "انصراف";
      if (!this.$("globalSettingsDialog").open) this.$("globalSettingsDialog").showModal();
      if (widgetId) this.showWidgetSettings(widgetId);
    }

    lockDialog() {
      const dialog = this.$("globalSettingsDialog");
      const wasInert = dialog.inert;
      dialog.inert = true;
      dialog.setAttribute("aria-busy", "true");
      return () => {
        dialog.inert = wasInert;
        dialog.removeAttribute("aria-busy");
      };
    }

    cancel() {
      this.#backgroundGallerySequence++;
      const saved = JSON.parse(JSON.stringify(this.currentSettings()));
      this.applyTheme(saved);
      this.applyWidgetSettings(saved, true);
      const staged = this.#draft?.background?.imageId;
      if (staged && staged !== this.#backgroundOriginalImageId)
        this.backgroundManager.remove(staged).catch(() => {});
      if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
      this.#backgroundPreviewUrl = null;
      this.#backgroundDraftBlob = null;
      this.#draft = null;
      this.$("globalSettingsDialog").close();
    }

    async save() {
      if (!this.#draft) return;
      if (this.#draft.background?.mode === "image" && !this.#draft.background.imageId) {
        this.setInlineStatus("globalSettingsStatus", "برای استفاده از پس‌زمینه تصویری، ابتدا یک تصویر انتخاب کنید.", "error");
        return false;
      }
      const next = this.settingsManager.normalize(this.#draft);
      if (next.background.mode === "preset") {
        let preset = null;
        try { preset = await this.backgroundManager.getPreset(next.background.presetId); } catch (_) {}
        if (!preset) {
          this.setInlineStatus("globalSettingsStatus", "تصویر آماده انتخاب‌شده در دسترس نیست؛ تصویر دیگری انتخاب کنید.", "error");
          return false;
        }
      }
      const unlock = this.lockDialog();
      this.$("settingsSaveBtn").disabled = true;
      this.setInlineStatus("globalSettingsStatus", "در حال ذخیره تنظیمات…", "info");
      try {
        if (this.#backgroundDraftBlob && next.background.imageId)
          await this.backgroundManager.put(next.background.imageId, this.#backgroundDraftBlob);
        const saved = await this.commitUpdate((data) => ({ ...data, settings: { ...data.settings, ...next } }));
        if (!saved) {
          if (next.background.imageId && next.background.imageId !== this.#backgroundOriginalImageId)
            await this.backgroundManager.remove(next.background.imageId).catch(() => {});
          this.setInlineStatus("globalSettingsStatus", "ذخیره انجام نشد؛ پیش‌نمایش فعلی حفظ شده است. دوباره تلاش کنید.", "error");
          return false;
        }
        if (this.#backgroundOriginalImageId && this.#backgroundOriginalImageId !== next.background.imageId)
          await this.backgroundManager.remove(this.#backgroundOriginalImageId).catch(() => {});
        this.#backgroundOriginalImageId = next.background.imageId;
        this.#backgroundDraftBlob = null;
        this.#draft = JSON.parse(JSON.stringify(next));
        this.applyTheme(next);
        this.applyWidgetSettings(next);
        this.setInlineStatus("globalSettingsStatus", "تنظیمات با موفقیت ذخیره شد.", "success");
        this.$("settingsCancelBtn").textContent = "بستن";
        return true;
      } catch (error) {
        this.setInlineStatus("globalSettingsStatus", "ذخیره پس‌زمینه ناموفق بود: " + error.message, "error");
        return false;
      } finally {
        this.$("settingsSaveBtn").disabled = false;
        unlock();
      }
    }

    async selectBackgroundFile(event) {
      try {
        const file = await this.backgroundManager.validateFile(event.target.files[0]);
        const id = this.backgroundManager.createId();
        if (this.#draft.background.imageId && this.#draft.background.imageId !== this.#backgroundOriginalImageId)
          await this.backgroundManager.remove(this.#draft.background.imageId).catch(() => {});
        this.#backgroundDraftBlob = file;
        this.#draft.background.imageId = id;
        this.#draft.background.mode = "image";
        await this.backgroundManager.put(id, file);
        this.renderDialog();
        this.applyPreview();
        const url = URL.createObjectURL(file);
        if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
        this.#backgroundPreviewUrl = url;
        this.$("backgroundPreview").style.backgroundImage = 'url("' + url + '")';
        this.$("backgroundPreview").hidden = false;
        this.$("backgroundImageInfo").textContent = file.name + " — " + (file.size / 1024 / 1024).toFixed(2) + " MB";
      } catch (error) {
        this.toast(error.message, "error");
        event.target.value = "";
      }
    }

    async removeBackgroundImage() {
      if (!this.#draft) return;
      const id = this.#draft.background.imageId;
      if (id && id !== this.#backgroundOriginalImageId)
        await this.backgroundManager.remove(id).catch(() => {});
      this.#draft.background.imageId = null;
      this.#draft.background.mode = "default";
      this.#backgroundDraftBlob = null;
      if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
      this.#backgroundPreviewUrl = null;
      this.$("backgroundPreview").hidden = true;
      this.applyPreview();
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.#systemThemeMedia = this.window.matchMedia("(prefers-color-scheme: dark)");
      this.#systemThemeMedia.addEventListener?.("change", () => {
        const settings = this.getDraftOrCurrentSettings();
        if (settings.theme === "system") this.applyTheme(settings);
      });
      this.applyTheme();

      this.$("settingsBtn").onclick = () => this.open();
      this.settingsManager.bindControl(this.$("settingsTheme"), (value) => {
        if (!this.#draft) return;
        this.#draft.theme = value;
        this.applyPreview();
      });
      this.$("settingsBackgroundFit").onchange = (event) => {
        if (!this.#draft) return;
        this.#draft.background.fit = event.target.value;
        this.applyPreview();
      };
      this.$("settingsBackgroundShowInLinksPanel").addEventListener("input", (event) => {
        if (!this.#draft) return;
        const enabled = event.currentTarget.checked;
        this.#draft.background.showOnLinksPanel = enabled;
        this.document.documentElement.dataset.backgroundOnLinksPanel = String(enabled);
        this.applyPreview();
      });
      this.$("settingsBackgroundMode").onchange = async (event) => {
        if (!this.#draft) return;
        const mode = event.target.value;
        this.#draft.background.mode = mode;
        if (mode !== "preset") this.#draft.background.presetId = null;
        if (mode !== "image" && this.#draft.background.imageId !== this.#backgroundOriginalImageId) {
          if (this.#draft.background.imageId)
            this.backgroundManager.remove(this.#draft.background.imageId).catch(() => {});
          this.#draft.background.imageId = this.#backgroundOriginalImageId;
        }
        this.#backgroundDraftBlob = null;
        if (mode === "preset") {
          try {
            let preset = this.#draft.background.presetId
              ? await this.backgroundManager.getPreset(this.#draft.background.presetId)
              : null;
            if (!preset) preset = (await this.backgroundManager.getPresets())[0] || null;
            if (!preset) throw new Error("کتابخانه تصویر آماده خالی است.");
            this.#draft.background.presetId = preset.id;
            this.#draft.background.fit = preset.fit;
            this.#backgroundPresetCategory = preset.category;
            this.#backgroundPresetCategoryTouched = true;
          } catch (error) {
            this.#draft.background.mode = "default";
            this.#draft.background.presetId = null;
            event.target.value = "default";
            this.toast("کتابخانه تصاویر آماده در دسترس نیست: " + error.message, "error");
          }
        }
        this.renderDialog();
        this.applyPreview();
      };
      this.$("settingsBackgroundColor").oninput = (event) => {
        if (!this.#draft) return;
        this.#draft.background.color = event.target.value;
        this.$("settingsBackgroundHex").value = event.target.value;
        this.applyPreview();
      };
      this.$("settingsBackgroundHex").onchange = (event) => {
        if (!this.#draft) return;
        const value = event.target.value.trim();
        if (!/^#[0-9a-f]{6}$/i.test(value)) {
          event.target.value = this.#draft.background.color;
          return;
        }
        this.#draft.background.color = value;
        this.$("settingsBackgroundColor").value = value;
        this.applyPreview();
      };
      this.$("settingsBackgroundFile").onchange = (event) => this.selectBackgroundFile(event);
      this.$("removeBackgroundImageBtn").onclick = () => this.removeBackgroundImage();
      this.document.querySelectorAll(".accent-options [data-accent]").forEach((button) => {
        button.addEventListener("click", () => {
          if (!this.#draft) return;
          this.#draft.accent = button.dataset.accent;
          this.applyPreview();
        });
      });
      this.widgetSettingsRegistry.bindControls((id, update) => this.settingsManager.bindControl(this.$(id), (value) => {
        if (!this.#draft) return;
        update(this.#draft, value);
        this.applyPreview();
      }));
      this.$("widgetSettingsList").addEventListener("change", (event) => {
        const control = event.target.closest("[data-widget-enabled]");
        if (!control || !this.#draft) return;
        this.widgetSettingsRegistry.setEnabled(this.#draft, control.dataset.widgetEnabled, control.checked);
        const state = control.closest(".settings-switch")?.querySelector("span");
        if (state) state.textContent = control.checked ? "فعال" : "غیرفعال";
        this.applyPreview();
      });
      this.$("widgetSettingsList").addEventListener("click", (event) => {
        const button = event.target.closest("[data-open-widget-settings]");
        if (button) this.showWidgetSettings(button.dataset.openWidgetSettings);
      });
      this.document.querySelectorAll("[data-settings-panel]").forEach((button) => {
        button.onclick = () => this.showOverview(button.dataset.settingsPanel);
      });
      this.$("settingsBackBtn").onclick = () => this.showOverview("widgets");
      this.$("clockSettingsBtn").onclick = () => this.open("clock");
      this.$("calendarSettingsBtn").onclick = () => this.open("calendar");
      this.$("settingsCancelBtn").onclick = () => this.cancel();
      this.$("settingsSaveBtn").onclick = () => this.save();
      this.$("globalSettingsDialog").addEventListener("cancel", (event) => {
        event.preventDefault();
        this.cancel();
      });
      this.$("themeBtn").onclick = async () => {
        const settings = this.currentSettings();
        const mode = this.settingsManager.resolveTheme(settings.theme, Boolean(this.#systemThemeMedia?.matches));
        const theme = mode === "dark" ? "light" : "dark";
        const saved = await this.commitUpdate((data) => ({ ...data, settings: { ...data.settings, theme } }));
        if (saved) this.applyTheme();
      };
    }

    destroy() {
      this.#backgroundGallerySequence++;
      this.#initialized = false;
      if (this.#backgroundPreviewUrl) URL.revokeObjectURL(this.#backgroundPreviewUrl);
      this.#backgroundPreviewUrl = null;
    }
  }

  global.QuickLinksSettingsController = SettingsController;
})(globalThis);
