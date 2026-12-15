const LinkManager = {
  MAX_URL_LENGTH: 2048,

  normalizeUrl(value) {
    const url = String(value || "").trim();
    if (!url) return "";
    if (/^https?:\/\//i.test(url)) return url;
    return "https://" + url;
  },

  create(title, url, groupId) {
    const normalizedUrl = this.normalizeUrl(url);
    if (!this.validateUrl(normalizedUrl))
      throw new Error("آدرس لینک معتبر نیست.");
    return {
      id: crypto.randomUUID(),
      title: String(title || "").trim(),
      url: new URL(normalizedUrl).href,
      groupId,
      order: Date.now(),
    };
  },

  validateUrl(value) {
    if (typeof value !== "string" || !value.trim() || value.length > this.MAX_URL_LENGTH)
      return false;
    try {
      const url = new URL(value);
      return (
        ["http:", "https:"].includes(url.protocol) &&
        Boolean(url.hostname) &&
        !url.username &&
        !url.password
      );
    } catch {
      return false;
    }
  },

  reorder(items, draggedId, targetId) {
    const arr = [...items].sort((a, b) => (a.order || 0) - (b.order || 0));
    const from = arr.findIndex((x) => x.id === draggedId),
      to = arr.findIndex((x) => x.id === targetId);
    if (from < 0 || to < 0 || from === to) return items;
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    return arr.map((x, i) => ({ ...x, order: i + 1 }));
  },
};
