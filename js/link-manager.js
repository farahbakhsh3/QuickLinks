const LinkManager = {
  normalizeUrl(value) {
    const url = String(value || "").trim();
    const lowerUrl = url.toLowerCase();
    if (!url || lowerUrl.startsWith("http://") || lowerUrl.startsWith("https://")) return url;
    return "https://" + url;
  },
  create(title, url, groupId) {
    return {
      id: crypto.randomUUID(),
      title: title.trim(),
      url: url.trim(),
      groupId,
      order: Date.now(),
    };
  },
  validateUrl(value) {
    try {
      const u = new URL(value);
      return ["http:", "https:"].includes(u.protocol);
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
