(function (g) {
  "use strict";
  const MAX_BYTES = 5 * 1024 * 1024;
  const FIT_STYLES = Object.freeze({
    cover: Object.freeze({ size: "cover", repeat: "no-repeat" }),
    contain: Object.freeze({ size: "contain", repeat: "no-repeat" }),
    stretch: Object.freeze({ size: "100% 100%", repeat: "no-repeat" }),
    original: Object.freeze({ size: "auto", repeat: "no-repeat" }),
    width: Object.freeze({ size: "100% auto", repeat: "no-repeat" }),
    height: Object.freeze({ size: "auto 100%", repeat: "no-repeat" }),
    tile: Object.freeze({ size: "auto", repeat: "repeat" })
  });
  const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
  const PRESETS = Object.freeze({
    dark: Object.freeze([
      { name: "ذغالی", color: "#202936" },
      { name: "سرمه‌ای", color: "#182B49" },
      { name: "آبی نفتی", color: "#173C48" },
      { name: "سبز جنگلی", color: "#203B32" },
      { name: "بنفش تیره", color: "#342747" },
      { name: "قهوه‌ای", color: "#44352E" },
      { name: "خاکستری", color: "#343A46" },
      { name: "زرشکی", color: "#482B37" }
    ]),
    light: Object.freeze([
      { name: "سفید گرم", color: "#F5F2EB" },
      { name: "آبی مه‌آلود", color: "#E7EFF7" },
      { name: "سبز ملایم", color: "#E7F0E9" },
      { name: "کرم", color: "#F2EBDD" },
      { name: "یاسی", color: "#F0EAF7" },
      { name: "صورتی ملایم", color: "#F6E9EB" },
      { name: "طوسی روشن", color: "#E9ECF0" },
      { name: "فیروزه‌ای", color: "#E4F1EF" }
    ])
  });
  const DB_NAME = "quicklinks-backgrounds";
  const STORE = "backgrounds";
  let dbPromise = null;
  let activeUrl = null;
  function openDb() {
    if (!g.indexedDB) return Promise.reject(new Error("IndexedDB در دسترس نیست."));
    if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE))
          request.result.createObjectStore(STORE, { keyPath: "id" });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error("بازکردن پایگاه تصویر ناموفق بود."));
    }).catch(error => { dbPromise = null; throw error; });
    return dbPromise;
  }
  async function request(mode, action) {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode), store = tx.objectStore(STORE);
      let result;
      let req;
      try { req = action(store); } catch (error) { reject(error); return; }
      req.onsuccess = () => { result = req.result; };
      req.onerror = () => reject(req.error || new Error("عملیات تصویر ناموفق بود."));
      tx.oncomplete = () => resolve(result);
      tx.onerror = () => reject(tx.error || new Error("تراکنش تصویر ناموفق بود."));
      tx.onabort = () => reject(tx.error || new Error("تراکنش تصویر لغو شد."));
    });
  }
  function normalize(settings = {}) {
    const source = settings && typeof settings === "object" ? settings : {};
    const bg = source.background && typeof source.background === "object" ? source.background : {};
    const mode = ["default", "color", "image"].includes(bg.mode) ? bg.mode : "default";
    const color = /^#[0-9a-f]{6}$/i.test(bg.color || "") ? bg.color : "#202938";
    const imageId = typeof bg.imageId === "string" && /^[a-z0-9-]{8,80}$/i.test(bg.imageId) ? bg.imageId : null;
    const fit = Object.hasOwn(FIT_STYLES, bg.fit) ? bg.fit : "cover";
    const showOnLinksPanel = typeof bg.showOnLinksPanel === "boolean" ? bg.showOnLinksPanel : false;
    return { ...source, background: { mode, color, imageId: mode === "image" ? imageId : null, fit, showOnLinksPanel } };
  }
  async function validateFile(file) {
    if (!file || !TYPES.has(file.type) || file.size < 1 || file.size > MAX_BYTES)
      throw new Error("فقط تصویر PNG، JPEG یا WebP با حجم حداکثر ۵ مگابایت مجاز است.");
    const bitmap = await createImageBitmap(file);
    try {
      if (!bitmap.width || !bitmap.height || bitmap.width > 12000 || bitmap.height > 12000 || bitmap.width * bitmap.height > 40000000)
        throw new Error("ابعاد تصویر خارج از محدوده مجاز است.");
    } finally { bitmap.close?.(); }
    return file;
  }
  async function put(id, blob) {
    await validateFile(blob);
    await request("readwrite", store => store.put({ id, blob, type: blob.type, size: blob.size, updatedAt: Date.now() }));
  }
  async function get(id) { return id ? request("readonly", store => store.get(id)) : null; }
  async function remove(id) { if (id) await request("readwrite", store => store.delete(id)); }
  async function toDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("خواندن تصویر ناموفق بود."));
      reader.readAsDataURL(blob);
    });
  }
  async function fromDataUrl(value) {
    if (typeof value !== "string" || value.length > 7 * 1024 * 1024) throw new Error("تصویر پشتیبان معتبر نیست.");
    const match = /^data:(image\/(?:png|jpeg|webp));base64,([a-z0-9+/=]+)$/i.exec(value);
    if (!match) throw new Error("قالب تصویر پشتیبان مجاز نیست.");
    const binary = atob(match[2]), bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    const blob = new Blob([bytes], { type: match[1].toLowerCase() });
    await validateFile(blob);
    return blob;
  }
  async function apply(settings) {
    const bg = normalize(settings).background;
    const root = document.documentElement;
    if (activeUrl) { URL.revokeObjectURL(activeUrl); activeUrl = null; }
    root.style.removeProperty("--dashboard-custom-background");
    root.style.removeProperty("--dashboard-custom-color");
    root.style.removeProperty("--dashboard-background-size");
    root.style.removeProperty("--dashboard-background-repeat");
    root.dataset.backgroundMode = bg.mode;
    root.dataset.backgroundOnLinksPanel = bg.showOnLinksPanel ? "true" : "false";
    if (bg.mode === "color") root.style.setProperty("--dashboard-custom-color", bg.color);
    if (bg.mode === "image") {
      if (!bg.imageId) { root.dataset.backgroundMode = "default"; return; }
      try {
        const record = await get(bg.imageId);
        if (!record?.blob) throw new Error("تصویر پس‌زمینه پیدا نشد.");
        activeUrl = URL.createObjectURL(record.blob);
        root.style.setProperty("--dashboard-custom-background", 'url("' + activeUrl + '")');
        const fitStyle = FIT_STYLES[bg.fit];
        root.style.setProperty("--dashboard-background-size", fitStyle.size);
        root.style.setProperty("--dashboard-background-repeat", fitStyle.repeat);
      } catch (_) {
        root.dataset.backgroundMode = "default";
      }
    }
  }
  g.BackgroundManager = {
    MAX_BYTES, fitStyle(fit) { const style = FIT_STYLES[fit] || FIT_STYLES.cover; return { ...style }; }, presetsForTheme(theme) { return PRESETS[theme === "light" ? "light" : "dark"].map(item => ({ ...item })); }, normalize, validateFile, put, get, remove, toDataUrl, fromDataUrl, apply,
    createId() { return "bg-" + crypto.randomUUID(); }
  };
})(globalThis);
