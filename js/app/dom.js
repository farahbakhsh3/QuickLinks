(function (global) {
  "use strict";

  function byId(id, documentRef = global.document) {
    if (typeof id !== "string" || !id.trim())
      throw new TypeError("A non-empty element ID is required.");
    return documentRef.getElementById(id);
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[character]);
  }

  global.QuickLinksDOM = Object.freeze({ byId, escapeHtml });
})(globalThis);
