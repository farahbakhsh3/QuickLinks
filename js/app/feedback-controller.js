(function (global) {
  "use strict";

  class FeedbackController {
    constructor({
      documentRef = global.document,
      getElementById = (id) => documentRef.getElementById(id),
      setTimeoutFn = global.setTimeout.bind(global),
      clearTimeoutFn = global.clearTimeout.bind(global),
    } = {}) {
      if (!documentRef || typeof getElementById !== "function")
        throw new TypeError("FeedbackController requires a document and element lookup function.");
      this.document = documentRef;
      this.getElementById = getElementById;
      this.setTimeout = setTimeoutFn;
      this.clearTimeout = clearTimeoutFn;
    }

    dismissToast(item) {
      if (!item) return;
      this.clearTimeout(item.feedbackTimer);
      item.remove();
      const region = this.getElementById("appFeedback");
      if (region && !region.childElementCount) region.hidden = true;
    }

    toast(message, type = "info", undo = null) {
      const region = this.getElementById("appFeedback");
      if (!region) return;
      region.querySelectorAll(".app-feedback-item:not([data-undo-toast])")
        .forEach((item) => this.dismissToast(item));

      const item = this.document.createElement("div");
      item.className = "app-feedback-item " + type;
      item.setAttribute("role", type === "error" ? "alert" : "status");

      const content = this.document.createElement("span");
      content.className = "app-feedback-message";
      content.textContent = String(message);
      item.append(content);

      if (typeof undo === "function") {
        item.dataset.undoToast = "true";
        const button = this.document.createElement("button");
        button.type = "button";
        button.className = "app-feedback-action";
        button.dataset.toastUndo = "true";
        button.textContent = "بازگردانی";
        button.setAttribute("aria-label", "بازگردانی عملیات حذف");
        item.append(button);

        button.addEventListener("click", async () => {
          if (button.disabled) return;
          button.disabled = true;
          this.clearTimeout(item.feedbackTimer);
          try {
            const restored = await undo();
            if (!restored) throw new Error("عملیات بازگردانی تکمیل نشد.");
            this.dismissToast(item);
            this.toast("عملیات حذف بازگردانی شد.", "success");
          } catch (error) {
            button.disabled = false;
            this.toast("بازگردانی ناموفق بود: " + error.message, "error");
            item.feedbackTimer = this.setTimeout(() => this.dismissToast(item), 5000);
          }
        });
      }

      region.append(item);
      region.hidden = false;
      item.feedbackTimer = this.setTimeout(() => this.dismissToast(item), 5000);
      return item;
    }

    destroy() {
      const region = this.getElementById("appFeedback");
      if (!region) return;
      region.querySelectorAll(".app-feedback-item").forEach((item) => this.dismissToast(item));
      region.hidden = true;
    }

    setInlineStatus(id, message, type = "info") {
      const region = this.getElementById(id);
      if (!region) return;
      region.textContent = message || "";
      region.className = region.dataset.baseClass + (message ? " " + type : "");
    }
  }

  global.QuickLinksFeedbackController = FeedbackController;
})(globalThis);
