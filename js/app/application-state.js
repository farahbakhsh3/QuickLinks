(function (global) {
  "use strict";

  class ApplicationState {
    #data = null;
    #activeGroup = "all";
    #searchTerm = "";
    #transactions = null;

    get data() { return this.#data; }
    set data(value) {
      if (value !== null && (typeof value !== "object" || Array.isArray(value)))
        throw new TypeError("Application data must be an object or null.");
      this.#data = value;
    }

    get activeGroup() { return this.#activeGroup; }
    set activeGroup(value) {
      if (typeof value !== "string" || !value.trim())
        throw new TypeError("Active group must be a non-empty string.");
      this.#activeGroup = value;
    }

    get searchTerm() { return this.#searchTerm; }
    set searchTerm(value) {
      this.#searchTerm = String(value ?? "").trim().toLocaleLowerCase();
    }

    get transactions() { return this.#transactions; }
    set transactions(value) {
      if (value !== null && (typeof value !== "object" || typeof value.commit !== "function"))
        throw new TypeError("Transactions must expose a commit method or be null.");
      this.#transactions = value;
    }
  }

  global.QuickLinksApplicationState = ApplicationState;
})(globalThis);
