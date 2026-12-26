(function (global) {
  "use strict";

  class GroupsController {
    #editorMode = null;
    #editorId = null;
    #initialized = false;

    constructor({
      getElementById,
      documentRef = global.document,
      appState,
      groupManager,
      commitUpdate,
      render,
      toast,
      setInlineStatus,
      escapeHtml,
      cssEscape = global.CSS.escape.bind(global.CSS),
    } = {}) {
      const required = { getElementById, appState, groupManager, commitUpdate, render, toast, setInlineStatus, escapeHtml };
      for (const [name, dependency] of Object.entries(required)) {
        if (!dependency) throw new TypeError(`GroupsController requires ${name}.`);
      }
      this.$ = getElementById;
      this.document = documentRef;
      this.appState = appState;
      this.groupManager = groupManager;
      this.commitUpdate = commitUpdate;
      this.render = render;
      this.toast = toast;
      this.setInlineStatus = setInlineStatus;
      this.escapeHtml = escapeHtml;
      this.cssEscape = cssEscape;
      this.handleDocumentClick = this.closeMenus.bind(this);
    }

    groupName(id) {
      return this.appState.data.groups.find((group) => group.id === id)?.name || "عمومی";
    }

    renderFilters() {
      const allGroupsButton = `<button type="button" class="group-chip ${this.appState.activeGroup === "all" ? "active" : ""}" data-group="all">همه گروه‌ها</button>`;
      const groupButtons = this.appState.data.groups.map((group) => {
        const filterButton = `<button type="button" class="group-chip ${this.appState.activeGroup === group.id ? "active" : ""}" data-group="${this.escapeHtml(group.id)}">${this.escapeHtml(group.name)}</button>`;
        if (group.id === "general") return filterButton;
        return `<div class="group-chip-wrap">
          ${filterButton}
          <button type="button" class="group-more-btn" data-group-menu-toggle="${this.escapeHtml(group.id)}" aria-label="مدیریت گروه ${this.escapeHtml(group.name)}" aria-haspopup="true" aria-expanded="false" title="عملیات گروه">...</button>
          <div class="group-actions-menu" data-group-menu="${this.escapeHtml(group.id)}" hidden>
            <button type="button" data-rename-group="${this.escapeHtml(group.id)}">تغییر نام</button>
            <button type="button" class="danger" data-delete-group="${this.escapeHtml(group.id)}">حذف گروه</button>
          </div>
        </div>`;
      }).join("");
      const canCreateGroup = this.appState.data.groups.filter((group) => group.id !== "general").length < this.groupManager.MAX_GROUPS;
      const addButton = `<button type="button" class="add-group-btn" id="addGroupBtn" title="${canCreateGroup ? "ایجاد گروه جدید" : "حداکثر ۷ گروه قابل ایجاد است"}" aria-label="ایجاد گروه جدید" ${canCreateGroup ? "" : "disabled"}>+</button>`;
      this.$("groupsArea").innerHTML = allGroupsButton + groupButtons + addButton;

      this.$("groupsArea").querySelectorAll("[data-group]").forEach((button) => {
        button.onclick = () => {
          this.appState.activeGroup = button.dataset.group;
          this.render();
        };
      });
      this.$("groupsArea").querySelectorAll("[data-group-menu-toggle]").forEach((button) => {
        button.onclick = (event) => {
          event.stopPropagation();
          const groupId = button.dataset.groupMenuToggle;
          const menu = this.$("groupsArea").querySelector(`[data-group-menu="${this.cssEscape(groupId)}"]`);
          const shouldOpen = menu.hidden;
          this.closeMenus();
          menu.hidden = !shouldOpen;
          button.setAttribute("aria-expanded", String(shouldOpen));
        };
      });
      this.$("groupsArea").querySelectorAll("[data-rename-group]").forEach((button) => {
        button.onclick = () => this.renameGroup(button.dataset.renameGroup);
      });
      this.$("groupsArea").querySelectorAll("[data-delete-group]").forEach((button) => {
        button.onclick = () => this.deleteGroup(button.dataset.deleteGroup);
      });
      this.$("addGroupBtn").onclick = () => this.openEditor();
    }

    closeMenus() {
      this.$("groupsArea").querySelectorAll("[data-group-menu]").forEach((menu) => { menu.hidden = true; });
      this.$("groupsArea").querySelectorAll("[data-group-menu-toggle]").forEach((button) => {
        button.setAttribute("aria-expanded", "false");
      });
    }

    createGroup() {
      this.openEditor();
    }

    renameGroup(groupId) {
      const group = this.appState.data.groups.find((item) => item.id === groupId);
      if (!group || groupId === "general") return;
      this.openEditor(group);
    }

    openEditor(group = null) {
      this.#editorMode = group ? "rename" : "create";
      this.#editorId = group?.id || null;
      this.$("groupEditorTitle").textContent = group ? "تغییر نام گروه" : "ایجاد گروه جدید";
      this.$("groupEditorInput").value = group?.name || "";
      this.setInlineStatus("groupEditorStatus", "", "info");
      this.$("groupEditor").hidden = false;
      this.$("groupEditorInput").focus();
    }

    closeEditor() {
      this.$("groupEditor").hidden = true;
      this.#editorMode = null;
      this.#editorId = null;
      this.setInlineStatus("groupEditorStatus", "", "info");
    }

    async saveEditor() {
      const mode = this.#editorMode;
      const name = this.$("groupEditorInput").value;
      try {
        let saved;
        if (mode === "create") {
          const group = this.groupManager.create(name, this.appState.data.groups);
          saved = await this.commitUpdate((data) => ({ ...data, groups: [...data.groups, group] }));
        } else if (mode === "rename" && this.#editorId) {
          saved = await this.commitUpdate((data) => ({
            ...data,
            groups: data.groups.map((item) =>
              item.id === this.#editorId ? this.groupManager.rename(item, name, data.groups) : item,
            ),
          }));
        }
        if (saved) {
          this.closeEditor();
          this.render();
          this.toast(mode === "rename" ? "نام گروه به‌روزرسانی شد." : "گروه جدید ایجاد شد.", "success");
        }
      } catch (error) {
        this.setInlineStatus("groupEditorStatus", error.message, "error");
      }
    }

    async deleteGroup(groupId) {
      if (!groupId || groupId === "general") return;
      let snapshot = null;
      const wasActive = this.appState.activeGroup === groupId;
      const saved = await this.commitUpdate((data) => {
        const index = data.groups.findIndex((item) => item.id === groupId);
        if (index < 0) throw new Error("گروه موردنظر دیگر وجود ندارد.");
        const group = data.groups[index];
        snapshot = {
          group: { ...group },
          index,
          linkIds: data.links.filter((link) => link.groupId === groupId).map((link) => link.id),
        };
        return this.groupManager.remove(data, groupId);
      });
      if (!saved || !snapshot) return;
      if (wasActive) this.appState.activeGroup = "all";
      this.render();
      this.toast(`گروه «${snapshot.group.name}» حذف شد؛ لینک‌های آن به گروه عمومی منتقل شدند.`, "success", async () => {
        const restored = await this.commitUpdate((data) => {
          if (data.groups.some((group) => group.id === groupId))
            throw new Error("گروهی با این شناسه از قبل وجود دارد.");
          data.groups.splice(Math.min(snapshot.index, data.groups.length), 0, { ...snapshot.group });
          const affectedLinkIds = new Set(snapshot.linkIds);
          data.links = data.links.map((link) =>
            affectedLinkIds.has(link.id) && link.groupId === "general" ? { ...link, groupId } : link
          );
          return data;
        });
        if (!restored) return false;
        if (wasActive && this.appState.activeGroup === "all") this.appState.activeGroup = groupId;
        this.render();
        return true;
      });
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.document.addEventListener("click", this.handleDocumentClick);
      this.$("groupEditorSaveBtn").onclick = () => this.saveEditor();
      this.$("groupEditorCancelBtn").onclick = () => this.closeEditor();
    }

    destroy() {
      this.document.removeEventListener("click", this.handleDocumentClick);
      this.#initialized = false;
    }
  }

  global.QuickLinksGroupsController = GroupsController;
})(globalThis);
