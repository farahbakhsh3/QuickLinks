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
  const CATALOG_PATH = "assets/backgrounds/presets.json";
  const CATEGORY_IDS = new Set(["nature", "abstract", "architecture", "minimal"]);
  let dbPromise = null;
  let activeUrl = null;
  let catalogPromise = null;
  let applySequence = 0;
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
  function isValidPresetId(id) {
    return typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id);
  }
  function isSafeAssetPath(value, category) {
    return typeof value === "string" &&
      /^assets\/backgrounds\/(nature|abstract|architecture|minimal)\/[a-z0-9-]+\.svg$/.test(value) &&
      value.startsWith("assets/backgrounds/" + category + "/") &&
      !value.includes("..") && !value.includes("://");
  }
  function validateCatalog(catalog) {
    if (!catalog || catalog.schemaVersion !== 1 ||
      !Array.isArray(catalog.categories) || !Array.isArray(catalog.presets) ||
      catalog.presets.length < 1 || catalog.presets.length > 100)
      throw new Error("کاتالوگ پس‌زمینه معتبر نیست.");
    const categories = new Set();
    for (const item of catalog.categories) {
      if (!item || !CATEGORY_IDS.has(item.id) || categories.has(item.id) ||
        typeof item.title !== "string" || !item.title.trim())
        throw new Error("دسته‌بندی کاتالوگ پس‌زمینه معتبر نیست.");
      categories.add(item.id);
    }
    if (categories.size !== CATEGORY_IDS.size)
      throw new Error("دسته‌بندی‌های کاتالوگ پس‌زمینه کامل نیستند.");
    const ids = new Set();
    const normalized = catalog.presets.map((item) => {
      if (!item || !isValidPresetId(item.id) || ids.has(item.id) ||
        !categories.has(item.category) || typeof item.title !== "string" || !item.title.trim() ||
        !isSafeAssetPath(item.src, item.category) ||
        !isSafeAssetPath(item.thumbnail, item.category) ||
        !Object.hasOwn(FIT_STYLES, item.fit) ||
        !["center", "top", "bottom", "left", "right", "center top", "center bottom"].includes(item.position) ||
        item.license !== "GPL-3.0-only")
        throw new Error("مشخصات یکی از تصاویر آماده معتبر نیست.");
      ids.add(item.id);
      return Object.freeze({
        id: item.id, title: item.title.trim(), category: item.category,
        src: item.src, thumbnail: item.thumbnail, fit: item.fit,
        position: item.position, license: item.license,
      });
    });
    return Object.freeze({
      schemaVersion: 1,
      categories: Object.freeze(catalog.categories.map((item) => Object.freeze({ id: item.id, title: item.title.trim() }))),
      presets: Object.freeze(normalized),
    });
  }
  async function loadCatalog() {
    if (!catalogPromise) {
      catalogPromise = (async () => {
        const runtime = g.chrome?.runtime;
        if (typeof runtime?.getURL !== "function" || typeof g.fetch !== "function")
          throw new Error("کتابخانه تصاویر آماده در این محیط در دسترس نیست.");
        const response = await g.fetch(runtime.getURL(CATALOG_PATH), { cache: "no-store" });
        if (!response?.ok) throw new Error("بارگذاری کاتالوگ تصاویر آماده ناموفق بود.");
        return validateCatalog(await response.json());
      })().catch((error) => {
        catalogPromise = null;
        throw error;
      });
    }
    return catalogPromise;
  }
  async function getCategories() {
    const catalog = await loadCatalog();
    return catalog.categories.map((item) => ({ ...item }));
  }
  async function getPresets(category) {
    const catalog = await loadCatalog();
    return catalog.presets.filter((item) => !category || item.category === category).map((item) => ({ ...item }));
  }
  async function getPreset(id) {
    if (!isValidPresetId(id)) return null;
    const catalog = await loadCatalog();
    const preset = catalog.presets.find((item) => item.id === id);
    return preset ? { ...preset } : null;
  }
  async function validatePresetSettings(settings = {}) {
    const normalized = normalize(settings);
    if (normalized.background.mode !== "preset") return normalized;
    try {
      if (await getPreset(normalized.background.presetId)) return normalized;
    } catch (_) {}
    return normalize({ ...normalized, background: { ...normalized.background, mode: "default", presetId: null } });
  }
  function normalize(settings = {}) {
    const source = settings && typeof settings === "object" ? settings : {};
    const bg = source.background && typeof source.background === "object" ? source.background : {};
    const requestedMode = ["default", "color", "image", "preset"].includes(bg.mode) ? bg.mode : "default";
    const color = /^#[0-9a-f]{6}$/i.test(bg.color || "") ? bg.color : "#202938";
    const imageId = typeof bg.imageId === "string" && /^[a-z0-9-]{8,80}$/i.test(bg.imageId) ? bg.imageId : null;
    const presetId = isValidPresetId(bg.presetId) ? bg.presetId : null;
    const mode = requestedMode === "preset" && !presetId ? "default" : requestedMode;
    const fit = Object.hasOwn(FIT_STYLES, bg.fit) ? bg.fit : "cover";
    const showOnLinksPanel = typeof bg.showOnLinksPanel === "boolean" ? bg.showOnLinksPanel : false;
    return { ...source, background: { mode, color, imageId, presetId: mode === "preset" ? presetId : null, fit, showOnLinksPanel } };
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
    const sequence = ++applySequence;
    const bg = normalize(settings).background;
    const root = g.document?.documentElement;
    if (!root) return;
    if (activeUrl) { g.URL.revokeObjectURL(activeUrl); activeUrl = null; }
    root.style.removeProperty("--dashboard-custom-background");
    root.style.removeProperty("--dashboard-custom-color");
    root.style.removeProperty("--dashboard-background-size");
    root.style.removeProperty("--dashboard-background-repeat");
    root.style.removeProperty("--dashboard-background-position");
    root.dataset.backgroundMode = bg.mode;
    root.dataset.backgroundOnLinksPanel = bg.showOnLinksPanel ? "true" : "false";
    if (bg.mode === "color") root.style.setProperty("--dashboard-custom-color", bg.color);
    if (bg.mode === "preset") {
      try {
        const preset = await getPreset(bg.presetId);
        if (sequence !== applySequence) return;
        if (!preset) throw new Error("تصویر آماده پیدا نشد.");
        const url = g.chrome.runtime.getURL(preset.src);
        root.style.setProperty("--dashboard-custom-background", 'url("' + url + '")');
        const fitStyle = FIT_STYLES[bg.fit || preset.fit];
        root.style.setProperty("--dashboard-background-size", fitStyle.size);
        root.style.setProperty("--dashboard-background-repeat", fitStyle.repeat);
        root.style.setProperty("--dashboard-background-position", preset.position);
      } catch (_) {
        if (sequence === applySequence) root.dataset.backgroundMode = "default";
      }
      return;
    }
    if (bg.mode === "image") {
      if (!bg.imageId) { root.dataset.backgroundMode = "default"; return; }
      try {
        const record = await get(bg.imageId);
        if (sequence !== applySequence) return;
        if (!record?.blob) throw new Error("تصویر پس‌زمینه پیدا نشد.");
        activeUrl = g.URL.createObjectURL(record.blob);
        root.style.setProperty("--dashboard-custom-background", 'url("' + activeUrl + '")');
        const fitStyle = FIT_STYLES[bg.fit];
        root.style.setProperty("--dashboard-background-size", fitStyle.size);
        root.style.setProperty("--dashboard-background-repeat", fitStyle.repeat);
        root.style.setProperty("--dashboard-background-position", "center");
      } catch (_) {
        if (sequence === applySequence) root.dataset.backgroundMode = "default";
      }
    }
  }
  g.BackgroundManager = {
    MAX_BYTES,
    CATALOG_PATH,
    fitStyle(fit) { const style = FIT_STYLES[fit] || FIT_STYLES.cover; return { ...style }; },
    presetsForTheme(theme) { return PRESETS[theme === "light" ? "light" : "dark"].map(item => ({ ...item })); },
    normalize,
    getCategories,
    getPresets,
    getPreset,
    validatePresetSettings,
    validateFile,
    put,
    get,
    remove,
    toDataUrl,
    fromDataUrl,
    apply,
    createId() { return "bg-" + crypto.randomUUID(); }
  };
})(globalThis);
