const SYNC_QUOTA_BYTES = 102400;
const SYNC_MAX_ITEMS = 512;

const DEFAULT_DATA = {
  links: [],
  groups: [{ id: "general", name: "عمومی" }],
  settings: { theme: "dark" },
};

const IconDatabase = {
  DB_NAME: "quicklinks-icons",
  STORE_NAME: "icons",
  VERSION: 1,
  dbPromise: null,
  open() {
    if (typeof indexedDB === "undefined")
      return Promise.reject(new Error("IndexedDB is not available."));
    if (!this.dbPromise) {
      this.dbPromise = new Promise((resolve, reject) => {
        const request = indexedDB.open(this.DB_NAME, this.VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(this.STORE_NAME))
            db.createObjectStore(this.STORE_NAME, { keyPath: "id" });
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () =>
          reject(
            request.error || new Error("Could not open the icon database."),
          );
        request.onblocked = () =>
          reject(new Error("The icon database upgrade is blocked."));
      }).catch((error) => {
        this.dbPromise = null;
        throw error;
      });
    }
    return this.dbPromise;
  },
  async request(mode, operation) {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction(this.STORE_NAME, mode);
      const store = transaction.objectStore(this.STORE_NAME);
      let result;
      let request;
      try {
        request = operation(store);
      } catch (error) {
        reject(error);
        return;
      }
      request.onsuccess = () => {
        result = request.result;
      };
      request.onerror = () =>
        reject(request.error || new Error("Icon database request failed."));
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () =>
        reject(
          transaction.error || new Error("Icon database transaction failed."),
        );
      transaction.onabort = () =>
        reject(
          transaction.error ||
            new Error("Icon database transaction was aborted."),
        );
    });
  },
  get(id) {
    return this.request("readonly", (store) => store.get(id));
  },
  getAll() {
    return this.request("readonly", (store) => store.getAll());
  },
  put(record) {
    return this.request("readwrite", (store) => store.put(record));
  },
  delete(id) {
    return this.request("readwrite", (store) => store.delete(id));
  },
};

const StorageService = {
  MAX_GROUPS: 100,
  lastLoadedGeneration: undefined,
  async load() {
    const all = await chrome.storage.sync.get(null);
    const meta = all.quicklinks_meta;
    this.lastLoadedGeneration = meta?.storageVersion === 2 ? meta.generation : null;
    if (meta?.storageVersion === 2) {
      if (
        !/^[a-z0-9-]{1,64}$/i.test(meta.generation || "") ||
        !Number.isInteger(meta.chunkCount) ||
        meta.chunkCount < 1 ||
        meta.chunkCount > 1000
      ) {
        throw new Error("اطلاعات ذخیره‌سازی QuickLinks معتبر نیست.");
      }
      const links = [];
      for (let i = 0; i < meta.chunkCount; i++) {
        const chunk = all["quicklinks_v2_" + meta.generation + "_links_" + i];
        if (!Array.isArray(chunk))
          throw new Error("بخشی از اطلاعات لینک‌ها در Chrome Sync موجود نیست.");
        links.push(...chunk);
      }
      return this.normalize({ ...meta, links });
    }
    if (meta) {
      const links = [];
      const keys = Object.keys(all)
        .filter((k) => /^quicklinks_links_\d+$/.test(k))
        .sort(
          (a, b) => Number(a.split("_").pop()) - Number(b.split("_").pop()),
        );
      for (const key of keys)
        if (Array.isArray(all[key])) links.push(...all[key]);
      return this.normalize({ ...meta, links });
    }
    return this.normalize(all.quicklinksData || DEFAULT_DATA);
  },
  normalize(data) {
    const source = data && typeof data === "object" ? data : {};
    const rawGroups =
      Array.isArray(source.groups) && source.groups.length
        ? source.groups
        : DEFAULT_DATA.groups;

    if (rawGroups.length > this.MAX_GROUPS)
      throw new Error("تعداد گروه‌های ذخیره‌شده بیش از حد مجاز است.");

    const groupIds = new Set();
    const groupNames = new Set();
    const groups = rawGroups.map((group) => {
      if (
        !group ||
        typeof group.id !== "string" ||
        !group.id.trim() ||
        group.id.length > 128 ||
        typeof group.name !== "string" ||
        !group.name.trim() ||
        group.name.trim().length > 35
      )
        throw new Error("اطلاعات یکی از گروه‌های ذخیره‌شده معتبر نیست.");

      const id = group.id.trim();
      const name = group.name.trim();
      const normalizedName = name.toLocaleLowerCase();
      if (groupIds.has(id) || groupNames.has(normalizedName))
        throw new Error("شناسه یا نام گروه ذخیره‌شده تکراری است.");

      groupIds.add(id);
      groupNames.add(normalizedName);
      return { id, name };
    });

    if (!groupIds.has("general"))
      throw new Error("گروه عمومی در اطلاعات ذخیره‌شده وجود ندارد.");

    const rawLinks = Array.isArray(source.links) ? source.links : [];
    if (rawLinks.length > 1000)
      throw new Error("تعداد لینک‌های ذخیره‌شده بیش از حد مجاز است.");

    const linkIds = new Set();
    const links = rawLinks.map((link) => {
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
        throw new Error("اطلاعات یکی از لینک‌های ذخیره‌شده معتبر نیست.");

      let url;
      try {
        url = new URL(link.url);
      } catch {
        throw new Error("آدرس یکی از لینک‌های ذخیره‌شده معتبر نیست.");
      }
      if (
        !["http:", "https:"].includes(url.protocol) ||
        !url.hostname ||
        url.username ||
        url.password
      )
        throw new Error("فقط آدرس‌های HTTP و HTTPS معتبر و بدون اطلاعات ورود مجاز هستند.");

      const id = link.id.trim();
      const groupId = link.groupId.trim();
      if (!groupIds.has(groupId))
        throw new Error("اطلاعات یکی از لینک‌های ذخیره‌شده معتبر نیست.");
      if (linkIds.has(id))
        throw new Error("شناسه لینک ذخیره‌شده تکراری است.");
      linkIds.add(id);

      let iconSourceUrl = null;
      if (typeof link.iconSourceUrl === "string" && link.iconSourceUrl.length <= 2048) {
        try {
          const sourceUrl = new URL(link.iconSourceUrl);
          if (
            ["http:", "https:"].includes(sourceUrl.protocol) &&
            sourceUrl.hostname &&
            !sourceUrl.username &&
            !sourceUrl.password
          )
            iconSourceUrl = sourceUrl.href;
        } catch {}
      }

      const normalizedLink = {
        ...link,
        id,
        title: link.title.trim(),
        url: url.href,
        groupId,
      };
      if (Object.hasOwn(link, "iconType")) {
        normalizedLink.iconType = ["auto", "custom", "default"].includes(link.iconType)
          ? link.iconType
          : "auto";
      }
      if (Object.hasOwn(link, "iconSourceUrl"))
        normalizedLink.iconSourceUrl = iconSourceUrl;
      return normalizedLink;
    });

    const settings =
      source.settings && typeof source.settings === "object" && !Array.isArray(source.settings)
        ? source.settings
        : {};

    return {
      links,
      groups,
      settings: { ...DEFAULT_DATA.settings, ...settings },
    };
  },
  async save(data) {
    const clean = this.normalize(data);
    const chunkLimit = 7000;
    const chunks = [];
    let current = [];
    for (const link of clean.links) {
      const candidate = [...current, link];
      if (
        new Blob([JSON.stringify(candidate)]).size > chunkLimit &&
        current.length
      ) {
        chunks.push(current);
        current = [link];
      } else current = candidate;
      if (new Blob([JSON.stringify(current)]).size > chunkLimit) {
        throw new Error("اطلاعات یک لینک بیش از ظرفیت مجاز Chrome Sync است.");
      }
    }
    if (current.length || !chunks.length) chunks.push(current);
    const metaSize = new Blob([
      JSON.stringify({ groups: clean.groups, settings: clean.settings }),
    ]).size;
    if (metaSize > chunkLimit)
      throw new Error("اطلاعات گروه‌ها و تنظیمات بیش از ظرفیت مجاز است.");

    // Snapshot the active generation before writing chunks. The final metadata
    // switch is allowed only if no other extension context has committed since
    // this transaction loaded its source data.
    let expectedGeneration = this.lastLoadedGeneration;
    if (expectedGeneration === undefined) {
      const initial = await chrome.storage.sync.get("quicklinks_meta");
      expectedGeneration = initial.quicklinks_meta?.storageVersion === 2
        ? initial.quicklinks_meta.generation
        : null;
    }

    const generation = crypto.randomUUID();
    const chunkPayload = {};
    chunks.forEach(
      (chunk, i) =>
        (chunkPayload["quicklinks_v2_" + generation + "_links_" + i] = chunk),
    );
    const meta = {
      storageVersion: 2,
      generation,
      chunkCount: chunks.length,
      groups: clean.groups,
      settings: clean.settings,
    };
    const payload = { ...chunkPayload, quicklinks_meta: meta };
    const payloadEntries = Object.entries(payload);
    if (payloadEntries.length > SYNC_MAX_ITEMS)
      throw new Error("تعداد بخش‌های اطلاعات از ظرفیت تعداد آیتم‌های Chrome Sync بیشتر است.");
    const totalBytes = payloadEntries.reduce(
      (total, [key, value]) =>
        total + new Blob([key, JSON.stringify(value)]).size,
      0,
    );
    if (totalBytes > SYNC_QUOTA_BYTES)
      throw new Error("حجم کلی اطلاعات از ظرفیت Chrome Sync بیشتر است. بخشی از لینک‌ها یا تصاویر سفارشی را حذف کنید یا از فایل پشتیبان استفاده کنید.");
    try {
      await chrome.storage.sync.set(chunkPayload);
      const current = await chrome.storage.sync.get("quicklinks_meta");
      const currentGeneration = current.quicklinks_meta?.storageVersion === 2
        ? current.quicklinks_meta.generation
        : null;
      if (currentGeneration !== expectedGeneration)
        throw new Error("اطلاعات در دستگاه یا صفحه دیگری تغییر کرده است. صفحه را تازه‌سازی کنید و دوباره تلاش کنید.");

      await chrome.storage.sync.set({ quicklinks_meta: meta });
      const committed = await chrome.storage.sync.get("quicklinks_meta");
      if (committed.quicklinks_meta?.generation !== generation)
        throw new Error("ذخیره‌سازی با تغییر هم‌زمان اطلاعات تداخل پیدا کرد. صفحه را تازه‌سازی کنید و دوباره تلاش کنید.");
      this.lastLoadedGeneration = generation;
    } catch (error) {
      try {
        const active = await chrome.storage.sync.get("quicklinks_meta");
        if (active.quicklinks_meta?.generation !== generation)
          await chrome.storage.sync.remove(Object.keys(chunkPayload));
      } catch (_) {}
      throw error;
    }
    try {
      const old = await chrome.storage.sync.get(null);
      const obsolete = Object.keys(old).filter(
        (key) =>
          (/^quicklinks_links_\d+$/.test(key) ||
            /^quicklinks_v2_[a-z0-9-]{1,64}_links_\d+$/.test(key)) &&
          !key.startsWith("quicklinks_v2_" + generation + "_links_"),
      );
      if (obsolete.length) await chrome.storage.sync.remove(obsolete);
      if (old.quicklinksData !== undefined)
        await chrome.storage.sync.remove("quicklinksData");
    } catch (_) {}
  },
  dataUrlToBlob(dataUrl) {
    const match = /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i.exec(
      dataUrl || "",
    );
    if (!match) throw new Error("قالب تصویر ذخیره‌شده معتبر نیست.");
    const binary = atob(match[2]);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return new Blob([bytes], { type: match[1].toLowerCase() });
  },
  async blobToDataUrl(blob) {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";
    const step = 0x8000;
    for (let i = 0; i < bytes.length; i += step)
      binary += String.fromCharCode(...bytes.subarray(i, i + step));
    return "data:" + (blob.type || "image/png") + ";base64," + btoa(binary);
  },
  async getIconRecord(id) {
    if (!id) return null;
    if (typeof indexedDB !== "undefined") {
      try {
        const record = await IconDatabase.get(id);
        if (record?.blob instanceof Blob)
          return {
            dataUrl: await this.blobToDataUrl(record.blob),
            kind: record.kind || "auto",
          };
      } catch (_) {}
    }
    const legacy = await chrome.storage.local.get("icon_" + id);
    const dataUrl = legacy["icon_" + id];
    if (!dataUrl) return null;
    if (typeof indexedDB !== "undefined") {
      try {
        await this.setIcon(id, dataUrl, "custom");
        await chrome.storage.local.remove("icon_" + id);
      } catch (_) {}
    }
    return { dataUrl, kind: "custom" };
  },
  async getIcon(id) {
    const record = await this.getIconRecord(id);
    return record?.dataUrl || null;
  },
  async getIconFetchState(id) {
    if (!id) return null;
    const key = "icon_fetch_" + id;
    const stored = await chrome.storage.local.get(key);
    return stored[key] || null;
  },
  async setIconFetchState(id, state) {
    if (!id) return;
    await chrome.storage.local.set({ ["icon_fetch_" + id]: state });
  },
  async clearIconFetchState(id) {
    if (!id) return;
    await chrome.storage.local.remove("icon_fetch_" + id);
  },
  async setIcon(id, image, kind = "auto") {
    if (!id || !image) throw new Error("اطلاعات آیکون معتبر نیست.");
    const blob = image instanceof Blob ? image : this.dataUrlToBlob(image);
    if (
      !/^image\//i.test(blob.type) ||
      blob.size < 1 ||
      blob.size > 1024 * 1024
    ) {
      throw new Error("حجم یا قالب تصویر آیکون معتبر نیست (حداکثر ۱ مگابایت).");
    }
    const safeKind = ["auto", "custom", "default"].includes(kind)
      ? kind
      : "auto";
    if (typeof indexedDB !== "undefined") {
      await IconDatabase.put({
        id,
        blob,
        kind: safeKind,
        updatedAt: Date.now(),
      });
      await chrome.storage.local.remove("icon_" + id);
      return;
    }
    await chrome.storage.local.set({
      ["icon_" + id]: await this.blobToDataUrl(blob),
    });
  },
  async removeIcon(id) {
    if (typeof indexedDB !== "undefined") await IconDatabase.delete(id);
    await chrome.storage.local.remove(["icon_" + id, "icon_fetch_" + id]);
  },
};
