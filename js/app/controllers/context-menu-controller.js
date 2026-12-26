(function (global) {
  "use strict";

  class ContextMenuController {
    #activeLinkId = null;
    #initialized = false;

    constructor({
      getElementById,
      documentRef = global.document,
      windowRef = global.window,
      navigatorRef = global.navigator,
      locationRef = global.location,
      appState,
      linkFormController,
      toast,
      cssEscape = global.CSS.escape.bind(global.CSS),
    } = {}) {
      const required = { getElementById, documentRef, windowRef, locationRef, appState, linkFormController, toast };
      for (const [name, dependency] of Object.entries(required)) {
        if (!dependency) throw new TypeError(`ContextMenuController requires ${name}.`);
      }
      this.$ = getElementById;
      this.document = documentRef;
      this.window = windowRef;
      this.navigator = navigatorRef;
      this.location = locationRef;
      this.appState = appState;
      this.linkFormController = linkFormController;
      this.toast = toast;
      this.cssEscape = cssEscape;

      this.handleContextMenu = this.handleContextMenu.bind(this);
      this.handleCardKeydown = this.handleCardKeydown.bind(this);
      this.handleMenuClick = this.handleMenuClick.bind(this);
      this.handleMenuKeydown = this.handleMenuKeydown.bind(this);
      this.handlePointerDown = this.handlePointerDown.bind(this);
      this.handleDocumentKeydown = this.handleDocumentKeydown.bind(this);
      this.handleWindowBlur = this.close.bind(this, false);
    }

    close(restoreFocus = true) {
      const menu = this.$("linkContextMenu");
      if (!menu || menu.hidden) return;
      const previousId = this.#activeLinkId;
      this.#activeLinkId = null;
      menu.hidden = true;
      const trigger = previousId
        ? this.document.querySelector(`.link-card[data-id="${this.cssEscape(previousId)}"]`)
        : null;
      trigger?.setAttribute("aria-expanded", "false");
      if (restoreFocus) trigger?.focus();
    }

    open(linkId, x, y) {
      const link = this.appState.data.links.find((item) => item.id === linkId);
      const menu = this.$("linkContextMenu");
      if (!link || !menu) return;
      this.close(false);
      this.#activeLinkId = linkId;
      const trigger = this.document.querySelector(`.link-card[data-id="${this.cssEscape(linkId)}"]`);
      trigger?.setAttribute("aria-expanded", "true");
      menu.hidden = false;
      const margin = 8;
      const width = menu.offsetWidth;
      const height = menu.offsetHeight;
      menu.style.left = `${Math.max(margin, Math.min(x, this.window.innerWidth - width - margin))}px`;
      menu.style.top = `${Math.max(margin, Math.min(y, this.window.innerHeight - height - margin))}px`;
      menu.querySelector('[data-link-action="open-current-tab"]').focus();
    }

    async copyLinkAddress(url) {
      try {
        if (this.navigator.clipboard?.writeText) {
          await this.navigator.clipboard.writeText(url);
        } else {
          throw new Error("Clipboard API is unavailable");
        }
      } catch {
        const temporaryInput = this.document.createElement("textarea");
        temporaryInput.value = url;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        this.document.body.append(temporaryInput);
        temporaryInput.select();
        const copied = this.document.execCommand("copy");
        temporaryInput.remove();
        if (!copied) {
          this.toast("کپی آدرس لینک ناموفق بود.", "error");
          return;
        }
      }
      this.toast("آدرس لینک کپی شد.", "success");
    }

    handleContextMenu(event) {
      const area = this.$("linksArea");
      const card = event.target.closest(".link-card:not(.add-link-card)");
      if (!card || !area.contains(card)) return;
      event.preventDefault();
      this.open(card.dataset.id, event.clientX, event.clientY);
    }

    handleCardKeydown(event) {
      const card = event.target.closest(".link-card:not(.add-link-card)");
      if (!card || event.target !== card) return;
      if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
        event.preventDefault();
        const bounds = card.getBoundingClientRect();
        this.open(card.dataset.id, bounds.left, bounds.bottom);
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        const link = this.appState.data.links.find((item) => item.id === card.dataset.id);
        if (link) this.location.assign(link.url);
      }
    }

    async handleMenuClick(event) {
      const button = event.target.closest("[data-link-action]");
      if (!button || !this.#activeLinkId) return;
      event.preventDefault();
      event.stopPropagation();
      const link = this.appState.data.links.find((item) => item.id === this.#activeLinkId);
      const action = button.dataset.linkAction;
      if (!link) {
        this.close(false);
        return;
      }
      this.close(action !== "edit");
      if (action === "open-current-tab") {
        this.location.assign(link.url);
      } else if (action === "open-new-tab") {
        const openedTab = this.window.open(link.url, "_blank");
        if (openedTab) openedTab.opener = null;
        else this.toast("مرورگر اجازه بازکردن تب جدید را نداد.", "error");
      } else if (action === "edit") {
        this.linkFormController.openEdit(link.id);
      } else if (action === "copy") {
        await this.copyLinkAddress(link.url);
      } else if (action === "delete") {
        await this.linkFormController.deleteLink(link.id);
      }
    }

    handleMenuKeydown(event) {
      const menu = this.$("linkContextMenu");
      if (menu.hidden) return;
      const items = [...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')];
      const currentIndex = items.indexOf(this.document.activeElement);
      let nextIndex = currentIndex;
      if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
      else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = items.length - 1;
      else if (event.key === "Escape") {
        event.preventDefault();
        this.close();
        return;
      } else if (event.key === "Tab") {
        this.close(true);
        return;
      } else return;
      event.preventDefault();
      items[nextIndex]?.focus();
    }

    handlePointerDown(event) {
      const menu = this.$("linkContextMenu");
      if (!menu.hidden && !menu.contains(event.target)) this.close(false);
    }

    handleDocumentKeydown(event) {
      const menu = this.$("linkContextMenu");
      if (event.key === "Escape" && !menu.hidden) {
        event.preventDefault();
        this.close();
      }
    }

    initialize() {
      if (this.#initialized) return;
      this.#initialized = true;
      this.$("linksArea").addEventListener("contextmenu", this.handleContextMenu);
      this.$("linksArea").addEventListener("keydown", this.handleCardKeydown);
      this.$("linkContextMenu").addEventListener("click", this.handleMenuClick);
      this.$("linkContextMenu").addEventListener("keydown", this.handleMenuKeydown);
      this.document.addEventListener("pointerdown", this.handlePointerDown);
      this.document.addEventListener("keydown", this.handleDocumentKeydown);
      this.window.addEventListener("blur", this.handleWindowBlur);
    }

    destroy() {
      this.$("linksArea").removeEventListener("contextmenu", this.handleContextMenu);
      this.$("linksArea").removeEventListener("keydown", this.handleCardKeydown);
      this.$("linkContextMenu").removeEventListener("click", this.handleMenuClick);
      this.$("linkContextMenu").removeEventListener("keydown", this.handleMenuKeydown);
      this.document.removeEventListener("pointerdown", this.handlePointerDown);
      this.document.removeEventListener("keydown", this.handleDocumentKeydown);
      this.window.removeEventListener("blur", this.handleWindowBlur);
      this.#activeLinkId = null;
      this.#initialized = false;
    }
  }

  global.QuickLinksContextMenuController = ContextMenuController;
})(globalThis);
