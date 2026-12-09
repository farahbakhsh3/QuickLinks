const DEFAULT_DATA = {
  links: [],
  groups: [{id:"general", name:"عمومی"}],
  settings: {theme:"dark"}
};
const StorageService = {
  async load(){
    const all = await chrome.storage.sync.get(null);
    const meta = all.quicklinks_meta;
    if (meta?.storageVersion === 2) {
      if (!/^[a-z0-9-]{1,64}$/i.test(meta.generation || "") ||
          !Number.isInteger(meta.chunkCount) || meta.chunkCount < 1 || meta.chunkCount > 1000) {
        throw new Error("اطلاعات ذخیره‌سازی QuickLinks معتبر نیست.");
      }
      const links = [];
      for (let i = 0; i < meta.chunkCount; i++) {
        const chunk = all[`quicklinks_v2_${meta.generation}_links_${i}`];
        if (!Array.isArray(chunk)) {
          throw new Error("بخشی از اطلاعات لینک‌ها در Chrome Sync موجود نیست.");
        }
        links.push(...chunk);
      }
      return this.normalize({...meta, links});
    }
    if (meta) {
      const links = [];
      const keys = Object.keys(all)
        .filter(k => /^quicklinks_links_\d+$/.test(k))
        .sort((a,b) => Number(a.split("_").pop()) - Number(b.split("_").pop()));
      for (const key of keys) if (Array.isArray(all[key])) links.push(...all[key]);
      return this.normalize({...meta, links});
    }
    // Migrate data saved by the first prototype format.
    return this.normalize(all.quicklinksData || DEFAULT_DATA);
  },
  normalize(data){
    return {
      links: Array.isArray(data.links) ? data.links : [],
      groups: Array.isArray(data.groups) && data.groups.length ? data.groups : DEFAULT_DATA.groups,
      settings: {...DEFAULT_DATA.settings, ...(data.settings || {})}
    };
  },
  async save(data){
    const clean = this.normalize(data);
    const chunkLimit = 7000;
    const chunks = [];
    let current = [];
    for (const link of clean.links) {
      const candidate = [...current, link];
      if (new Blob([JSON.stringify(candidate)]).size > chunkLimit && current.length) {
        chunks.push(current);
        current = [link];
      } else {
        current = candidate;
      }
      if (new Blob([JSON.stringify(current)]).size > chunkLimit) {
        throw new Error("اطلاعات یک لینک بیش از ظرفیت مجاز Chrome Sync است.");
      }
    }
    if (current.length || !chunks.length) chunks.push(current);
    const metaSize = new Blob([JSON.stringify({groups:clean.groups,settings:clean.settings})]).size;
    if (metaSize > chunkLimit) throw new Error("اطلاعات گروه‌ها و تنظیمات بیش از ظرفیت مجاز است.");

    // Write immutable chunks first. The metadata pointer is switched only after
    // every chunk has been accepted, so a failed write leaves the old dataset live.
    const generation = crypto.randomUUID();
    const chunkPayload = {};
    chunks.forEach((chunk,i)=>chunkPayload[`quicklinks_v2_${generation}_links_${i}`]=chunk);
    await chrome.storage.sync.set(chunkPayload);
    const meta = {
      storageVersion: 2,
      generation,
      chunkCount: chunks.length,
      groups: clean.groups,
      settings: clean.settings
    };
    await chrome.storage.sync.set({quicklinks_meta:meta});

    // Cleanup is deliberately best-effort and happens only after the pointer switch.
    // A cleanup failure must not report a failed save when the new data is already live.
    try {
      const old = await chrome.storage.sync.get(null);
      const obsolete = Object.keys(old).filter(key =>
        (/^quicklinks_links_\d+$/.test(key) ||
         /^quicklinks_v2_[a-z0-9-]{1,64}_links_\d+$/.test(key)) &&
        !key.startsWith(`quicklinks_v2_${generation}_links_`)
      );
      if (obsolete.length) await chrome.storage.sync.remove(obsolete);
      if (old.quicklinksData !== undefined) await chrome.storage.sync.remove("quicklinksData");
    } catch (_) {
      // Stale records are harmless; the active generation remains authoritative.
    }
  },
  async getIcon(id){
    const result = await chrome.storage.local.get(`icon_${id}`);
    return result[`icon_${id}`] || null;
  },
  async setIcon(id, dataUrl){
    await chrome.storage.local.set({[`icon_${id}`]: dataUrl});
  },
  async removeIcon(id){ await chrome.storage.local.remove(`icon_${id}`); }
};