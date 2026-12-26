(function (global) {
  "use strict";

  class LinksView {
    constructor({ documentRef = global.document, iconManager = global.IconManager, dragManager = global.DragManager } = {}) {
      if (!documentRef || !iconManager || !dragManager)
        throw new TypeError("LinksView requires document, icon, and drag dependencies.");
      this.document = documentRef;
      this.iconManager = iconManager;
      this.dragManager = dragManager;
    }

    createEmptyState() {
      const emptyState = this.document.createElement("div");
      emptyState.className = "empty-state";
      const title = this.document.createElement("strong");
      title.textContent = "هنوز لینکی برای نمایش وجود ندارد";
      const description = this.document.createTextNode("برای شروع، یک لینک جدید اضافه کنید یا فیلتر جستجو را تغییر دهید.");
      emptyState.append(title, description);
      return emptyState;
    }

    createAddLinkCard(onAddLink) {
      const button = this.document.createElement("button");
      button.type = "button";
      button.className = "link-card add-link-card";
      button.setAttribute("aria-label", "افزودن لینک جدید");
      button.title = "افزودن لینک جدید";
      const icon = this.document.createElement("span");
      icon.className = "add-link-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = "＋";
      const label = this.document.createElement("span");
      label.className = "add-link-label";
      label.textContent = "افزودن لینک جدید";
      button.append(icon, label);
      button.addEventListener("click", onAddLink);
      return button;
    }

    createLinkCard(link, icon, getGroupName, onEdit, onOpen) {
      const card = this.document.createElement("article");
      card.className = "link-card";
      card.dataset.id = link.id;
      card.tabIndex = 0;
      card.setAttribute("role", "group");
      card.setAttribute("aria-haspopup", "menu");
      card.setAttribute("aria-controls", "linkContextMenu");
      card.setAttribute("aria-expanded", "false");
      card.setAttribute("aria-label", `${link.title}؛ باز کردن لینک`);

      const menuButton = this.document.createElement("button");
      menuButton.type = "button";
      menuButton.className = "card-menu";
      menuButton.title = "ویرایش یا حذف";
      menuButton.textContent = "⋯";

      const iconImage = this.document.createElement("img");
      iconImage.className = "link-icon";
      iconImage.alt = "";

      const title = this.document.createElement("div");
      title.className = "link-title";
      title.textContent = link.title;

      const group = this.document.createElement("div");
      group.className = "link-group";
      group.textContent = getGroupName(link.groupId);

      card.append(menuButton, iconImage, title, group);
      this.iconManager.attachFallback(iconImage, icon);
      menuButton.addEventListener("click", (event) => {
        event.stopPropagation();
        onEdit(link.id);
      });
      card.addEventListener("click", () => onOpen(link));
      return { card, iconImage };
    }

    async render({
      root,
      links,
      renderId,
      isCurrentRender,
      getGroupName,
      onEdit,
      onOpen,
      onReorder,
      getCurrentLink,
      onIconSourceResolved,
      onIconError,
      onAddLink,
    }) {
      root.replaceChildren();
      if (!links.length) root.appendChild(this.createEmptyState());

      const icons = await Promise.all(links.map((link) => this.iconManager.getForLink(link)));
      if (!isCurrentRender()) return;

      for (let index = 0; index < links.length; index++) {
        const link = links[index];
        const { card, iconImage } = this.createLinkCard(
          link,
          icons[index],
          getGroupName,
          onEdit,
          onOpen,
        );

        this.dragManager.attach(card, onReorder);
        root.appendChild(card);

        if (!icons[index] || icons[index] === this.iconManager.defaultIcon()) {
          this.iconManager.ensureForLink(link)
            .then(async (fetched) => {
              if (!fetched || !isCurrentRender() || !iconImage.isConnected) return;
              const current = getCurrentLink(link.id);
              if (!current || current.url !== link.url || current.iconType === "custom") return;
              this.iconManager.attachFallback(iconImage, await this.iconManager.blobToDataUrl(fetched.blob));
              if (fetched.kind === "auto" && fetched.sourceUrl &&
                (current.iconType !== "auto" || current.iconSourceUrl !== fetched.sourceUrl)) {
                await onIconSourceResolved(link, fetched, current);
              }
            })
            .catch((error) => onIconError?.(error, link));
        }
      }

      if (isCurrentRender()) root.appendChild(this.createAddLinkCard(onAddLink));
    }
  }

  global.QuickLinksLinksView = LinksView;
})(globalThis);
