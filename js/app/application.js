(function (global) {
  "use strict";

  class Application {
    constructor({ documentRef = global.document, initialize, onError, destroy = () => {} } = {}) {
      if (!documentRef || typeof initialize !== "function" || typeof onError !== "function" || typeof destroy !== "function")
        throw new TypeError("Application requires a document, initialize function, and error handler.");
      this.document = documentRef;
      this.initialize = initialize;
      this.onError = onError;
      this.destroy = destroy;
      this.started = false;
      this.ready = null;
      this.handleReady = this.handleReady.bind(this);
    }

    handleReady() {
      if (this.started) return this.ready;
      this.started = true;
      this.ready = Promise.resolve()
        .then(() => this.initialize())
        .catch((error) => this.onError(error));
      return this.ready;
    }

    start() {
      if (this.document.readyState === "loading") {
        this.document.addEventListener("DOMContentLoaded", this.handleReady, { once: true });
      } else {
        this.handleReady();
      }
      return this;
    }

    stop() {
      this.document.removeEventListener("DOMContentLoaded", this.handleReady);
      if (this.started) {
        try { this.destroy(); } catch (error) { this.onError(error); }
      }
      this.started = false;
      this.ready = null;
    }
  }

  global.QuickLinksApplication = Application;
})(globalThis);
