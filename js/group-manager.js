const GroupManager = {
  MAX_GROUPS: 7,
  MAX_GROUP_NAME_LENGTH: 35,

  create(name, groups = []) {
    const normalizedName = String(name || "").trim();
    if (!normalizedName) throw new Error("نام گروه الزامی است.");
    if (normalizedName.length > this.MAX_GROUP_NAME_LENGTH)
      throw new Error("نام گروه نباید بیشتر از ۳۵ نویسه باشد.");
    if (groups.filter((group) => group.id !== "general").length >= this.MAX_GROUPS)
      throw new Error("حداکثر ۷ گروه قابل ایجاد است.");
    if (groups.some((group) => group.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase()))
      throw new Error("این گروه از قبل وجود دارد.");
    return { id: crypto.randomUUID(), name: normalizedName };
  },

  rename(group, name, groups = []) {
    if (!group || group.id === "general")
      throw new Error("نام گروه عمومی قابل تغییر نیست.");
    const normalizedName = String(name || "").trim();
    if (!normalizedName) throw new Error("نام گروه الزامی است.");
    if (normalizedName.length > this.MAX_GROUP_NAME_LENGTH)
      throw new Error("نام گروه نباید بیشتر از ۳۵ نویسه باشد.");
    if (groups.some((item) =>
      item.id !== group.id &&
      item.name.toLocaleLowerCase() === normalizedName.toLocaleLowerCase()
    ))
      throw new Error("این نام گروه از قبل وجود دارد.");
    return { ...group, name: normalizedName };
  },

  remove(data, groupId) {
    if (groupId === "general")
      throw new Error("گروه عمومی قابل حذف نیست.");
    data.groups = data.groups.filter((group) => group.id !== groupId);
    data.links = data.links.map((link) =>
      link.groupId === groupId ? { ...link, groupId: "general" } : link
    );
    return data;
  },
};
