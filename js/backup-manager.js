const BackupManager = {
  download(data){
    const blob = new Blob([JSON.stringify({format:"QuickLinksBackup",version:1,exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url; a.download=`quicklinks-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url);
  },
  validate(parsed){
    const fail = message => { throw new Error(message); };
    if (!parsed || parsed.format !== "QuickLinksBackup" || parsed.version !== 1 ||
        !parsed.data || !Array.isArray(parsed.data.links) || !Array.isArray(parsed.data.groups)) {
      fail("ساختار یا نسخه فایل پشتیبان معتبر نیست.");
    }
    const {links,groups} = parsed.data;
    if (links.length > 1000 || groups.length < 1 || groups.length > 100) {
      fail("تعداد لینک‌ها یا گروه‌ها خارج از محدوده مجاز است.");
    }

    const groupIds = new Set();
    const groupNames = new Set();
    for (const group of groups) {
      if (!group || typeof group.id !== "string" || !group.id.trim() || group.id.length > 128 ||
          typeof group.name !== "string" || !group.name.trim() || group.name.trim().length > 35) {
        fail("اطلاعات یکی از گروه‌ها معتبر نیست.");
      }
      const normalizedName = group.name.trim().toLocaleLowerCase();
      if (groupIds.has(group.id) || groupNames.has(normalizedName)) {
        fail("شناسه یا نام گروه تکراری است.");
      }
      groupIds.add(group.id);
      groupNames.add(normalizedName);
    }
    if (!groupIds.has("general")) fail("گروه عمومی در فایل پشتیبان وجود ندارد.");

    const linkIds = new Set();
    const cleanLinks = links.map(link => {
      if (!link || typeof link.id !== "string" || !link.id.trim() || link.id.length > 128 ||
          typeof link.title !== "string" || !link.title.trim() || link.title.trim().length > 70 ||
          typeof link.url !== "string" || !link.url.trim() || link.url.length > 2048 ||
          typeof link.groupId !== "string" || !groupIds.has(link.groupId) ||
          !Number.isFinite(link.order) || link.order < 0) {
        fail("اطلاعات یکی از لینک‌ها معتبر نیست.");
      }
      let parsedUrl;
      try { parsedUrl = new URL(link.url); } catch { fail("آدرس یکی از لینک‌ها معتبر نیست."); }
      if (!["http:","https:"].includes(parsedUrl.protocol)) fail("فقط آدرس‌های HTTP و HTTPS مجاز هستند.");
      if (linkIds.has(link.id)) fail("شناسه لینک تکراری است.");
      linkIds.add(link.id);
      return {id:link.id,title:link.title.trim(),url:parsedUrl.href,groupId:link.groupId,order:link.order};
    });

    const theme = parsed.data.settings?.theme ?? "dark";
    if (!["dark","light"].includes(theme)) fail("پوسته فایل پشتیبان معتبر نیست.");
    const cleanGroups = groups.map(group=>({id:group.id,name:group.name.trim()}));
    return StorageService.normalize({
      links:cleanLinks,
      groups:cleanGroups,
      settings:{theme}
    });
  },
  async read(file){
    const text = await file.text();
    if (text.length > 5 * 1024 * 1024) throw new Error("حجم فایل پشتیبان بیش از ۵ مگابایت است.");
    let parsed;
    try { parsed = JSON.parse(text); }
    catch { throw new Error("محتوای فایل JSON معتبر نیست."); }
    return this.validate(parsed);
  }
};
