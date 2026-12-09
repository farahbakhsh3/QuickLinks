const DEFAULT_DATA = {
  links: [],
  groups: [{id:"general", name:"عمومی"}],
  settings: {theme:"dark"}
};
const StorageService = {
  async load(){
    const all = await chrome.storage.sync.get(null);
    if (all.quicklinks_meta) {
      const links = [];
      const keys = Object.keys(all)
        .filter(k => /^quicklinks_links_\d+$/.test(k))
        .sort((a,b) => Number(a.split("_").pop()) - Number(b.split("_").pop()));
      for (const key of keys) if (Array.isArray(all[key])) links.push(...all[key]);
      return this.normalize({...all.quicklinks_meta, links});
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
    const meta = {groups:clean.groups, settings:clean.settings};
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
    const payload = {quicklinks_meta:meta};
    chunks.forEach((chunk,i)=>payload[`quicklinks_links_${i}`]=chunk);
    const metaSize = new Blob([JSON.stringify(meta)]).size;
    if (metaSize > chunkLimit) throw new Error("اطلاعات گروه‌ها و تنظیمات بیش از ظرفیت مجاز است.");
    const old = await chrome.storage.sync.get(null);
    const stale = Object.keys(old).filter(k=>/^quicklinks_links_\d+$/.test(k) && !(k in payload));
    if (stale.length) await chrome.storage.sync.remove(stale);
    await chrome.storage.sync.remove("quicklinksData");
    await chrome.storage.sync.set(payload);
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