const GroupManager = {
  create(name) {
    return { id: crypto.randomUUID(), name: name.trim() };
  },
  remove(data, groupId) {
    if (groupId === "general") throw new Error("گروه عمومی قابل حذف نیست.");
    data.groups = data.groups.filter((g) => g.id !== groupId);
    data.links = data.links.map((l) =>
      l.groupId === groupId ? { ...l, groupId: "general" } : l,
    );
    return data;
  },
};

