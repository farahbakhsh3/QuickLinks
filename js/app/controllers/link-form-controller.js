(function (global) {
  "use strict";

  class LinkFormController {
    #iconDraft = null;
    #iconDraftKind = null;
    #iconDraftSourceUrl = null;
    #iconDraftDirty = false;
    #titleFetchSequence = 0;
    #metadataLoading = false;
    #initialized = false;

    constructor({
      getElementById,
      appState,
      linkManager,
      iconManager,
      siteTitleFetcher,
      storageService,
      commitUpdate,
      render,
      toast,
      setInlineStatus,
    } = {}) {
      const required = { getElementById, appState, linkManager, iconManager, siteTitleFetcher, storageService, commitUpdate, render, toast, setInlineStatus };
      for (const [name, dependency] of Object.entries(required)) {
        if (!dependency) throw new TypeError(`LinkFormController requires ${name}.`);
      }
      this.$ = getElementById;
      this.appState = appState;
      this.linkManager = linkManager;
      this.iconManager = iconManager;
      this.siteTitleFetcher = siteTitleFetcher;
      this.storageService = storageService;
      this.commitUpdate = commitUpdate;
      this.render = render;
      this.toast = toast;
      this.setInlineStatus = setInlineStatus;
    }

    resetTitleFetchState() {
      this.#titleFetchSequence++;
      this.setMetadataLoading(false);
      this.$("titleFetchStatus").textContent = "";
      this.$("titleFetchStatus").className = "title-fetch-status";
      this.$("linkTitle").dataset.userEdited = "false";
      this.$("linkTitle").dataset.autoTitle = "false";
      this.$("linkUrl").dataset.originalUrl = "";
      this.$("linkUrl").dataset.fetchingUrl = "";
    }

    setTitleFetchStatus(message, type = "") {
      this.$("titleFetchStatus").textContent = message;
      this.$("titleFetchStatus").className = "title-fetch-status" + (type ? " " + type : "");
    }

    setMetadataLoading(isLoading) {
      this.#metadataLoading = isLoading;
      this.$("saveLinkBtn").disabled = isLoading;
      this.$("saveLinkBtnWrap").classList.toggle("is-loading", isLoading);
    }

    async fetchSiteMetadata() {
      const rawUrl = this.$("linkUrl").value.trim();
      if (!this.linkManager.validateUrl(rawUrl)) return;

      const requestId = ++this.#titleFetchSequence;
      this.$("linkUrl").dataset.fetchingUrl = rawUrl;
      this.setMetadataLoading(true);
      this.setTitleFetchStatus(
        "در حال دریافت عنوان و آیکون سایت هستیم؛ لطفاً منتظر بمانید...",
        "loading",
      );

      try {
        const title = this.$("linkTitle");
        const shouldFetchTitle = title.dataset.userEdited !== "true" && !title.value.trim();
        const titleRequest = shouldFetchTitle
          ? this.siteTitleFetcher.fetchTitle(rawUrl)
          : Promise.resolve(null);
        const iconRequest = this.#iconDraftKind === "custom"
          ? Promise.resolve({ custom: true })
          : this.iconManager.fetchForLink({ url: rawUrl });
        const [titleResult, iconResult] = await Promise.allSettled([titleRequest, iconRequest]);

        if (requestId !== this.#titleFetchSequence || this.$("linkUrl").value.trim() !== rawUrl)
          return;

        const errors = [];
        let fetchedTitle = null;
        let fetchedIcon = null;
        const customIconSelected = this.#iconDraftKind === "custom";

        if (shouldFetchTitle) {
          if (titleResult.status === "fulfilled" && typeof titleResult.value === "string" && titleResult.value.trim()) {
            fetchedTitle = titleResult.value.trim();
          } else {
            errors.push(titleResult.status === "rejected" ? titleResult.reason?.message : "عنوان سایت دریافت نشد.");
          }
        }

        if (!customIconSelected) {
          if (iconResult.status === "fulfilled" && iconResult.value) {
            try {
              fetchedIcon = await this.iconManager.blobToDataUrl(iconResult.value.blob);
            } catch (error) {
              errors.push(error.message || "دریافت آیکون سایت ناموفق بود.");
            }
          } else {
            errors.push(iconResult.status === "rejected" ? iconResult.reason?.message : "آیکون سایت دریافت نشد.");
          }
        }

        if (requestId !== this.#titleFetchSequence || this.$("linkUrl").value.trim() !== rawUrl)
          return;

        if (errors.length) {
          if (shouldFetchTitle && title.dataset.userEdited !== "true") {
            title.value = "";
            title.dataset.autoTitle = "false";
          }
          if (!customIconSelected) {
            this.#iconDraft = null;
            this.#iconDraftKind = "default";
            this.#iconDraftSourceUrl = null;
            this.#iconDraftDirty = true;
            this.iconManager.attachFallback(this.$("iconPreview"), this.iconManager.defaultIcon());
          }
          this.setTitleFetchStatus(errors.find(Boolean) || "دریافت اطلاعات سایت ناموفق بود؛ عنوان را دستی وارد کنید.", "error");
          return;
        }

        if (shouldFetchTitle && title.dataset.userEdited !== "true") {
          title.value = fetchedTitle;
          title.dataset.autoTitle = "true";
          title.dataset.userEdited = "false";
        }
        if (!customIconSelected) {
          this.#iconDraft = fetchedIcon;
          this.#iconDraftKind = iconResult.value.kind || "auto";
          this.#iconDraftSourceUrl = iconResult.value.sourceUrl || null;
          this.#iconDraftDirty = true;
          this.iconManager.attachFallback(this.$("iconPreview"), this.#iconDraft);
        }
        this.setTitleFetchStatus("اطلاعات سایت دریافت شد؛ در صورت نیاز عنوان را ویرایش کنید.", "success");
      } finally {
        if (requestId === this.#titleFetchSequence) this.setMetadataLoading(false);
      }
    }

    getNewLinkGroupSelection() {
      return this.appState.activeGroup === "all" ? "" : this.appState.activeGroup;
    }

    openAdd() {
      this.$("linkForm").reset();
      this.setInlineStatus("linkFormStatus", "", "info");
      this.$("linkId").value = "";
      this.$("linkDialogTitle").textContent = "افزودن لینک";
      this.resetTitleFetchState();
      this.#iconDraft = null;
      this.#iconDraftKind = null;
      this.#iconDraftSourceUrl = null;
      this.#iconDraftDirty = false;
      this.iconManager.attachFallback(this.$("iconPreview"), this.iconManager.defaultIcon());
      this.$("deleteLinkBtn").hidden = true;
      this.fillGroupSelect(this.getNewLinkGroupSelection());
      this.$("linkDialog").showModal();
    }

    async openEdit(id) {
      const link = this.appState.data.links.find((item) => item.id === id);
      if (!link) return;
      this.$("linkForm").reset();
      this.setInlineStatus("linkFormStatus", "", "info");
      this.$("linkId").value = id;
      this.$("linkDialogTitle").textContent = "ویرایش لینک";
      this.resetTitleFetchState();
      this.$("linkTitle").value = link.title;
      this.$("linkTitle").dataset.userEdited = "true";
      this.$("linkUrl").value = link.url;
      this.$("linkUrl").dataset.originalUrl = link.url;
      this.fillGroupSelect(link.groupId);
      const iconRecord = await this.storageService.getIconRecord(id);
      this.#iconDraft = iconRecord?.dataUrl || null;
      this.#iconDraftKind = iconRecord?.kind || link.iconType || null;
      this.#iconDraftSourceUrl = link.iconSourceUrl || null;
      this.#iconDraftDirty = false;
      this.iconManager.attachFallback(this.$("iconPreview"), this.#iconDraft || this.iconManager.defaultIcon());
      this.$("deleteLinkBtn").hidden = false;
      this.$("linkDialog").showModal();
    }

    fillGroupSelect(selected) {
      this.$("linkGroup").replaceChildren();
      const placeholder = this.$("linkGroup").ownerDocument.createElement("option");
      placeholder.value = "";
      placeholder.textContent = "انتخاب گروه...";
      this.$("linkGroup").appendChild(placeholder);
      for (const group of this.appState.data.groups) {
        const option = this.$("linkGroup").ownerDocument.createElement("option");
        option.value = group.id;
        option.textContent = group.name;
        this.$("linkGroup").appendChild(option);
      }
      this.$("linkGroup").value = selected || "";
    }

    async save(event) {
      event.preventDefault();
      this.setInlineStatus("linkFormStatus", "", "info");
      if (this.#metadataLoading) {
        this.setInlineStatus("linkFormStatus", "تا پایان دریافت عنوان و آیکون سایت صبر کنید.", "warning");
        return;
      }
      const title = this.$("linkTitle").value.trim();
      const url = this.linkManager.normalizeUrl(this.$("linkUrl").value);
      const groupId = this.$("linkGroup").value;
      const id = this.$("linkId").value;
      this.$("linkUrl").value = url;

      if (!title) return this.setInlineStatus("linkFormStatus", "عنوان لینک الزامی است.", "error");
      if (!this.linkManager.validateUrl(url)) return this.setInlineStatus("linkFormStatus", "آدرس باید با http:// یا https:// شروع شود.", "error");
      if (!groupId || !this.appState.data.groups.some((group) => group.id === groupId))
        return this.setInlineStatus("linkFormStatus", "لطفاً گروه لینک را انتخاب کنید.", "error");

      const existing = id ? this.appState.data.links.find((item) => item.id === id) : null;
      if (id && !existing) return this.setInlineStatus("linkFormStatus", "لینک موردنظر دیگر وجود ندارد.", "error");

      const link = id ? null : this.linkManager.create(title, url, groupId);
      const targetId = id || link.id;
      let iconMutation = null;
      let iconType = existing?.iconType || "auto";
      let iconSourceUrl = existing?.iconSourceUrl || null;

      if (this.#iconDraftKind === "default" && this.#iconDraftDirty) {
        iconMutation = { id: targetId, data: null };
        iconType = "default";
        iconSourceUrl = null;
      } else if (this.#iconDraft && this.#iconDraftKind === "custom") {
        iconMutation = { id: targetId, data: this.#iconDraft, kind: "custom" };
        iconType = "custom";
        iconSourceUrl = null;
      } else if (this.#iconDraft && this.#iconDraftDirty) {
        iconMutation = { id: targetId, data: this.#iconDraft, kind: this.#iconDraftKind || "auto" };
        iconType = this.#iconDraftKind || "auto";
        iconSourceUrl = iconType === "auto" ? this.#iconDraftSourceUrl : null;
      } else if ((!id && iconType !== "default") ||
        (url !== existing.url && iconType !== "custom" && iconType !== "default") ||
        (!this.#iconDraft && iconType !== "custom" && iconType !== "default")) {
        const fetched = await this.iconManager.fetchForLink({ id: targetId, url });
        iconMutation = fetched ? { id: targetId, data: fetched.blob, kind: fetched.kind } : { id: targetId, data: null };
        iconType = fetched?.kind || "auto";
        iconSourceUrl = fetched?.sourceUrl || null;
      }

      const saved = await this.commitUpdate((data) => {
        if (id) {
          const index = data.links.findIndex((item) => item.id === id);
          if (index < 0) throw new Error("لینک موردنظر دیگر وجود ندارد.");
          data.links[index] = { ...data.links[index], title, url, groupId, iconType, iconSourceUrl };
        } else {
          data.links.push({ ...link, iconType, iconSourceUrl });
        }
        return data;
      }, iconMutation);
      if (!saved) return;
      this.$("linkDialog").close();
      this.render();
    }

    async deleteLink(id) {
      if (!id) return;
      let iconRecord = null;
      try {
        iconRecord = await this.storageService.getIconRecord(id);
      } catch (error) {
        this.toast("دریافت اطلاعات آیکون برای حذف ناموفق بود: " + error.message, "error");
        return;
      }

      let deletedLink = null;
      const saved = await this.commitUpdate((data) => {
        const index = data.links.findIndex((item) => item.id === id);
        if (index < 0) throw new Error("لینک موردنظر دیگر وجود ندارد.");
        deletedLink = { ...data.links[index] };
        return { ...data, links: data.links.filter((item) => item.id !== id) };
      }, { id, data: null });
      if (!saved || !deletedLink) return;

      this.$("linkDialog").close();
      this.render();
      this.toast(`لینک «${deletedLink.title}» حذف شد.`, "success", async () => {
        const restored = await this.commitUpdate((data) => {
          if (data.links.some((item) => item.id === deletedLink.id))
            throw new Error("این لینک از قبل وجود دارد.");
          const groupExists = data.groups.some((group) => group.id === deletedLink.groupId);
          data.links.push({ ...deletedLink, groupId: groupExists ? deletedLink.groupId : "general" });
          return data;
        }, iconRecord ? { id, data: iconRecord.dataUrl, kind: iconRecord.kind } : null);
        if (!restored) return false;
        this.render();
        return true;
      });
    }

    destroy() {
      if (!this.#initialized) return;
      this.#titleFetchSequence++;
      this.setMetadataLoading(false);
      const bindings = [
        ["linkForm", "onsubmit"],
        ["linkTitle", "oninput"],
        ["linkUrl", "oninput"],
        ["linkUrl", "onblur"],
        ["deleteLinkBtn", "onclick"],
        ["iconFile", "onchange"],
        ["autoIconBtn", "onclick"],
      ];
      for (const [id, eventName] of bindings) {
        const element = this.$(id);
        if (element) element[eventName] = null;
      }
      this.#initialized = false;
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.$("linkForm").onsubmit = (event) => this.save(event);
      this.$("linkTitle").oninput = () => {
        this.setInlineStatus("linkFormStatus", "", "info");
        this.$("linkTitle").dataset.userEdited = "true";
        this.$("linkTitle").dataset.autoTitle = "false";
      };
      this.$("linkUrl").oninput = () => {
        this.setInlineStatus("linkFormStatus", "", "info");
        this.#titleFetchSequence++;
        this.setMetadataLoading(false);
        this.$("linkUrl").dataset.fetchingUrl = "";
        const title = this.$("linkTitle");
        if (this.$("linkUrl").value.trim() !== this.$("linkUrl").dataset.originalUrl) {
          title.value = "";
          title.dataset.userEdited = "false";
          title.dataset.autoTitle = "false";
          this.setTitleFetchStatus("");
        }
        if (this.#iconDraftKind !== "custom" &&
          this.$("linkUrl").value.trim() !== this.$("linkUrl").dataset.originalUrl) {
          this.#iconDraft = null;
          this.#iconDraftKind = null;
          this.#iconDraftDirty = false;
          this.iconManager.attachFallback(this.$("iconPreview"), this.iconManager.defaultIcon());
        }
      };
      this.$("linkUrl").onblur = () => {
        const normalizedUrl = this.linkManager.normalizeUrl(this.$("linkUrl").value);
        this.$("linkUrl").value = normalizedUrl;
        if (!this.linkManager.validateUrl(normalizedUrl) ||
          this.$("linkUrl").dataset.fetchingUrl === normalizedUrl) return;
        this.fetchSiteMetadata();
      };
      this.$("deleteLinkBtn").onclick = async () => {
        const button = this.$("deleteLinkBtn");
        button.disabled = true;
        try {
          await this.deleteLink(this.$("linkId").value);
        } finally {
          button.disabled = false;
        }
      };
      this.$("iconFile").onchange = async (event) => {
        try {
          this.#iconDraft = await this.iconManager.readFile(event.target.files[0]);
          this.#iconDraftKind = "custom";
          this.#iconDraftSourceUrl = null;
          this.#iconDraftDirty = true;
          this.iconManager.attachFallback(this.$("iconPreview"), this.#iconDraft);
        } catch (error) {
          this.toast(error.message);
        }
      };
      this.$("autoIconBtn").onclick = async () => {
        this.#iconDraft = null;
        this.#iconDraftKind = null;
        this.#iconDraftDirty = false;
        const url = this.$("linkUrl").value.trim();
        if (!this.linkManager.validateUrl(url)) {
          this.iconManager.attachFallback(this.$("iconPreview"), this.iconManager.defaultIcon());
          return;
        }
        const fetched = await this.iconManager.fetchForLink({ url });
        if (fetched) {
          this.#iconDraft = await this.iconManager.blobToDataUrl(fetched.blob);
          this.#iconDraftKind = fetched.kind;
          this.#iconDraftSourceUrl = fetched.sourceUrl || null;
          this.#iconDraftDirty = true;
        }
        this.iconManager.attachFallback(this.$("iconPreview"), this.#iconDraft || this.iconManager.defaultIcon());
      };
    }
  }

  global.QuickLinksLinkFormController = LinkFormController;
})(globalThis);
