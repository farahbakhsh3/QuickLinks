const BackupManager = {
  MAX_GROUPS: 100,
  async download(data) {
    const icons = {};
    let backgroundImage = null;
    const background = data.settings?.background;
    if (background?.imageId) {
      const record = await BackgroundManager.get(background.imageId);
      if (record?.blob) {
        backgroundImage = await BackgroundManager.toDataUrl(record.blob);
      } else if (background.mode === "image") {
        throw new Error("تصویر پس‌زمینه برای تهیه نسخه پشتیبان پیدا نشد.");
      }
    }
    let iconBytes = 0;
    for (const link of data.links) {
      const record = await StorageService.getIconRecord(link.id);
      if (record?.dataUrl) {
        iconBytes += Math.floor((record.dataUrl.length * 3) / 4);
        if (iconBytes > 18 * 1024 * 1024)
          throw new Error(
            "حجم کل آیکون‌ها برای فایل پشتیبان بیش از حد مجاز است.",
          );
        icons[link.id] = { data: record.dataUrl, kind: record.kind || "auto" };
      }
    }
    const payload = {
      format: "QuickLinksBackup",
      version: 3,
      exportedAt: new Date().toISOString(),
      data,
      icons,
      backgroundImage,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download =
      "quicklinks-backup-" + new Date().toISOString().slice(0, 10) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
  validate(parsed) {
    const fail = (message) => {
      throw new Error(message);
    };
    if (
      !parsed ||
      parsed.format !== "QuickLinksBackup" ||
      ![1, 2, 3].includes(parsed.version) ||
      !parsed.data ||
      !Array.isArray(parsed.data.links) ||
      !Array.isArray(parsed.data.groups)
    ) {
      fail("ساختار یا نسخه فایل پشتیبان معتبر نیست.");
    }
    const { links, groups } = parsed.data;
    if (links.length > 1000 || groups.length < 1 || groups.length > this.MAX_GROUPS)
      fail("تعداد لینک‌ها یا گروه‌ها خارج از محدوده مجاز است.");
    const groupIds = new Set(),
      groupNames = new Set();
    for (const group of groups) {
      if (
        !group ||
        typeof group.id !== "string" ||
        !group.id.trim() ||
        group.id.length > 128 ||
        typeof group.name !== "string" ||
        !group.name.trim() ||
        group.name.trim().length > 35
      )
        fail("اطلاعات یکی از گروه‌ها معتبر نیست.");
      const id = group.id.trim();
      const name = group.name.trim().toLocaleLowerCase();
      if (groupIds.has(id) || groupNames.has(name))
        fail("شناسه یا نام گروه تکراری است.");
      groupIds.add(id);
      groupNames.add(name);
    }
    if (!groupIds.has("general"))
      fail("گروه عمومی در فایل پشتیبان وجود ندارد.");
    const linkIds = new Set();
    const cleanLinks = links.map((link) => {
      if (
        !link ||
        typeof link.id !== "string" ||
        !link.id.trim() ||
        link.id.length > 128 ||
        typeof link.title !== "string" ||
        !link.title.trim() ||
        link.title.trim().length > 70 ||
        typeof link.url !== "string" ||
        !link.url.trim() ||
        link.url.length > 2048 ||
        typeof link.groupId !== "string" ||
        !Number.isFinite(link.order) ||
        link.order < 0
      )
        fail("اطلاعات یکی از لینک‌ها معتبر نیست.");
      let parsedUrl;
      try {
        parsedUrl = new URL(link.url);
      } catch {
        fail("آدرس یکی از لینک‌ها معتبر نیست.");
      }
      if (
        !["http:", "https:"].includes(parsedUrl.protocol) ||
        !parsedUrl.hostname ||
        parsedUrl.username ||
        parsedUrl.password
      )
        fail("فقط آدرس‌های HTTP و HTTPS معتبر و بدون اطلاعات ورود مجاز هستند.");
      const id = link.id.trim();
      const groupId = link.groupId.trim();
      if (!groupIds.has(groupId)) fail("اطلاعات یکی از لینک‌ها معتبر نیست.");
      if (linkIds.has(id)) fail("شناسه لینک تکراری است.");
      linkIds.add(id);
      let iconSourceUrl = null;
      if (typeof link.iconSourceUrl === "string" && link.iconSourceUrl.length <= 2048) {
        try {
          const source = new URL(link.iconSourceUrl);
          if (
            ["http:", "https:"].includes(source.protocol) &&
            source.hostname &&
            !source.username &&
            !source.password
          )
            iconSourceUrl = source.href;
        } catch {}
      }
      return {
        id,
        title: link.title.trim(),
        url: parsedUrl.href,
        groupId,
        order: link.order,
        iconType: ["auto", "custom", "default"].includes(link.iconType)
          ? link.iconType
          : null,
        iconSourceUrl,
      };
    });
    const theme = parsed.data.settings?.theme ?? "dark";
    if (!["dark", "light", "system"].includes(theme))
      fail("پوسته فایل پشتیبان معتبر نیست.");

    const cleanIcons = {};
    let iconBytes = 0;
    if (parsed.version >= 2) {
      if (
        !parsed.icons ||
        typeof parsed.icons !== "object" ||
        Array.isArray(parsed.icons)
      )
        fail("ساختار آیکون‌های فایل پشتیبان معتبر نیست.");
      for (const [id, entry] of Object.entries(parsed.icons)) {
        if (
          !linkIds.has(id) ||
          !entry ||
          typeof entry.data !== "string" ||
          !/^data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]+$/i.test(entry.data) ||
          !["auto", "custom", "default"].includes(entry.kind || "auto")
        )
          fail("اطلاعات یکی از آیکون‌ها معتبر نیست.");
        const size = Math.floor((entry.data.length * 3) / 4);
        if (size > 1024 * 1024)
          fail("حجم یکی از آیکون‌ها بیش از ۱ مگابایت است.");
        iconBytes += size;
        if (iconBytes > 18 * 1024 * 1024)
          fail("حجم کل آیکون‌های فایل پشتیبان بیش از حد مجاز است.");
        cleanIcons[id] = { data: entry.data, kind: entry.kind || "auto" };
      }
    }
    for (const link of cleanLinks) {
      if (!link.iconType)
        link.iconType = cleanIcons[link.id]?.kind || "auto";
    }
    const cleanData = StorageService.normalize({
      links: cleanLinks,
      groups: groups.map((group) => ({
        id: group.id.trim(),
        name: group.name.trim(),
      })),
      settings: { ...(parsed.data.settings || {}), theme },
    });
    if (parsed.version === 3 && parsed.backgroundImage != null && typeof parsed.backgroundImage !== "string") fail("تصویر پس‌زمینه فایل پشتیبان معتبر نیست.");
    if (parsed.version < 3 && cleanData.settings.background?.mode === "image") cleanData.settings.background = { mode: "default", color: "#202938", imageId: null, fit: "cover" };
    return { data: cleanData, icons: cleanIcons, backgroundImage: parsed.version === 3 ? parsed.backgroundImage || null : null };
  },
  async read(file) {
    const maxBytes = 35 * 1024 * 1024;
    if (!file || typeof file.size !== "number" || !Number.isFinite(file.size) || file.size < 0)
      throw new Error("فایل پشتیبان معتبر نیست.");
    if (file.size > maxBytes)
      throw new Error("حجم فایل پشتیبان بیش از ۳۵ مگابایت است.");

    const text = await file.text();
    if (text.length > maxBytes)
      throw new Error("حجم فایل پشتیبان بیش از ۲۵ مگابایت است.");
    let parsed;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error("محتوای فایل JSON معتبر نیست.");
    }
    const result = this.validate(parsed);
    result.data.settings = await BackgroundManager.validatePresetSettings(result.data.settings);
    if (result.backgroundImage) {
      result.backgroundBlob = await BackgroundManager.fromDataUrl(result.backgroundImage);
      delete result.backgroundImage;
    } else {
      const background = result.data.settings.background;
      if (background.mode === "image") {
        result.data.settings.background = { ...background, mode: "default", imageId: null };
      } else if (background.imageId) {
        result.data.settings.background = { ...background, imageId: null };
      }
    }
    return result;
  },
};
