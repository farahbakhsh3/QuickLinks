const IconManager = {
  MAX_HTML_BYTES: 256 * 1024,
  MAX_IMAGE_BYTES: 1024 * 1024,
  FETCH_TIMEOUT_MS: 7000,
  IMAGE_TIMEOUT_MS: 8000,
  MAX_CONCURRENT_FETCHES: 3,
  activeFetches: 0,
  fetchQueue: [],
  scheduledFetches: new Map(),
  inflight: new Map(),

  favicon(url) {
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(url)}&sz=64&alt=404`;
  },
  directFavicon(url) {
    try {
      return `${new URL(url).origin}/favicon.ico`;
    } catch {
      return this.defaultIcon();
    }
  },
  defaultIcon() {
    return "assets/default-icons/icon48.png";
  },
  extractFavicon(html, baseUrl) {
    const candidates = [];
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const base = doc.querySelector("base[href]")?.getAttribute("href");
      const documentUrl = base ? new URL(base, baseUrl).href : baseUrl;
      for (const link of doc.querySelectorAll("link[rel][href]")) {
        const rel = (link.getAttribute("rel") || "").toLowerCase().split(/\s+/);
        if (
          !rel.includes("icon") &&
          !rel.includes("apple-touch-icon") &&
          !rel.includes("apple-touch-icon-precomposed")
        )
          continue;
        candidates.push({
          href: link.getAttribute("href"),
          size: Math.max(
            0,
            ...((link.getAttribute("sizes") || "").match(/\d+/g) || []).map(
              Number,
            ),
          ),
        });
      }
      candidates.sort((a, b) => b.size - a.size);
      for (const candidate of candidates) {
        try {
          const resolved = new URL(candidate.href, documentUrl);
          if (["http:", "https:"].includes(resolved.protocol))
            return resolved.href;
        } catch {}
      }
      return null;
    }

    const baseTag = html.match(/<base\b[^>]*>/i)?.[0] || "";
    const baseHref = baseTag.match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2];
    let documentUrl = baseUrl;
    try {
      if (baseHref) documentUrl = new URL(baseHref, baseUrl).href;
    } catch {}
    for (const tag of html.matchAll(/<link\b[^>]*>/gi)) {
      const attrs = {};
      for (const match of tag[0].matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gi))
        attrs[match[1].toLowerCase()] = match[3];
      const rel = (attrs.rel || "").toLowerCase().split(/\s+/);
      if (
        !attrs.href ||
        (!rel.includes("icon") &&
          !rel.includes("apple-touch-icon") &&
          !rel.includes("apple-touch-icon-precomposed"))
      )
        continue;
      const size = Math.max(
        0,
        ...((attrs.sizes || "").match(/\d+/g) || []).map(Number),
      );
      candidates.push({ href: attrs.href, size });
    }
    candidates.sort((a, b) => b.size - a.size);
    for (const candidate of candidates) {
      try {
        const resolved = new URL(candidate.href, documentUrl);
        if (["http:", "https:"].includes(resolved.protocol))
          return resolved.href;
      } catch {}
    }
    return null;
  },
  async fetchDeclaredFavicon(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      return null;
    }
    if (!["http:", "https:"].includes(parsed.protocol)) return null;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.FETCH_TIMEOUT_MS);
    let reader;
    try {
      const response = await fetch(parsed.href, {
        method: "GET",
        credentials: "omit",
        redirect: "follow",
        signal: controller.signal,
        headers: { Accept: "text/html,application/xhtml+xml" },
      });
      if (
        !response.ok ||
        !/text\/html|application\/xhtml\+xml/i.test(
          response.headers.get("content-type") || "",
        ) ||
        !response.body?.getReader
      )
        return null;
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let html = "";
      let bytesRead = 0;
      while (bytesRead < this.MAX_HTML_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        const remaining = this.MAX_HTML_BYTES - bytesRead;
        const chunk =
          value.byteLength > remaining ? value.subarray(0, remaining) : value;
        bytesRead += chunk.byteLength;
        html += decoder.decode(chunk, { stream: true });
        const found = this.extractFavicon(html, response.url || parsed.href);
        if (found) return found;
        if (/<\/head\s*>/i.test(html) || chunk.byteLength < value.byteLength)
          break;
      }
      html += decoder.decode();
      return this.extractFavicon(html, response.url || parsed.href);
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
      if (reader) {
        try {
          await reader.cancel();
        } catch {}
        try {
          reader.releaseLock();
        } catch {}
      }
    }
  },
  async fetchImage(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.IMAGE_TIMEOUT_MS);
    try {
      const response = await fetch(url, {
        method: "GET",
        credentials: "omit",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          Accept: "image/avif,image/webp,image/png,image/svg+xml,image/*",
        },
      });
      if (!response.ok) return null;
      const contentType = (response.headers.get("content-type") || "")
        .split(";")[0]
        .trim()
        .toLowerCase();
      if (!contentType.startsWith("image/")) return null;
      const contentLength = Number(response.headers.get("content-length"));
      if (Number.isFinite(contentLength) && contentLength > this.MAX_IMAGE_BYTES) return null;
      const reader = response.body?.getReader?.();
      if (!reader) return null;
      const chunks = [];
      let totalBytes = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
          totalBytes += chunk.byteLength;
          if (totalBytes > this.MAX_IMAGE_BYTES) {
            await reader.cancel();
            return null;
          }
          chunks.push(chunk);
        }
      } finally {
        reader.releaseLock?.();
      }
      if (!totalBytes) return null;
      return new Blob(chunks, { type: contentType });
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  },
  async fetchForLink(link) {
    if (!link || !link.url) return null;
    const key = link.url;
    if (this.inflight.has(key)) return this.inflight.get(key);
    const task = (async () => {
      const declared = await this.fetchDeclaredFavicon(link.url);
      const preferred = this.isSafeSource(link.iconSourceUrl)
        ? link.iconSourceUrl
        : null;
      const candidates = [
        preferred,
        declared,
        this.directFavicon(link.url),
        this.favicon(link.url),
      ].filter(Boolean);
      for (const candidate of [...new Set(candidates)]) {
        const blob = await this.fetchImage(candidate);
        if (blob)
          return {
            blob,
            kind: "auto",
            sourceUrl: candidate,
          };
      }
      return null;
    })();
    this.inflight.set(key, task);
    try {
      return await task;
    } finally {
      this.inflight.delete(key);
    }
  },
  attachFallback(image, initialSource) {
    if (!image) return;
    image.onerror = () => {
      image.onerror = null;
      image.src = this.defaultIcon();
    };
    image.src = initialSource || this.defaultIcon();
  },
  async readFile(file) {
    if (!file || !file.type.startsWith("image/"))
      throw new Error("فایل انتخاب‌شده تصویر معتبر نیست.");
    if (file.size > this.MAX_IMAGE_BYTES)
      throw new Error("حجم تصویر باید کمتر از ۱ مگابایت باشد.");
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("خواندن تصویر ناموفق بود."));
      reader.readAsDataURL(file);
    });
  },
  async blobToDataUrl(blob) {
    return StorageService.blobToDataUrl(blob);
  },
  isSafeSource(value) {
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  },
  async getForLink(link) {
    return (await StorageService.getIcon(link.id)) || this.defaultIcon();
  },
  scheduleFetch(link) {
    const key = link?.url || link?.id;
    if (this.scheduledFetches.has(key)) return this.scheduledFetches.get(key);
    let resolveTask;
    const task = new Promise((resolve) => {
      resolveTask = resolve;
    });
    this.scheduledFetches.set(key, task);
    this.fetchQueue.push({ link, resolve: resolveTask, key, task });
    this.drainFetchQueue();
    return task;
  },
  drainFetchQueue() {
    const limit = Math.max(1, this.MAX_CONCURRENT_FETCHES || 1);
    while (this.activeFetches < limit && this.fetchQueue.length) {
      const job = this.fetchQueue.shift();
      this.activeFetches++;
      Promise.resolve()
        .then(() => this.fetchForLink(job.link))
        .then(job.resolve, () => job.resolve(null))
        .finally(() => {
          this.activeFetches--;
          if (this.scheduledFetches.get(job.key) === job.task)
            this.scheduledFetches.delete(job.key);
          this.drainFetchQueue();
        });
    }
  },
  async ensureForLink(link) {
    if (!link?.id || !link.url || ["custom", "default"].includes(link.iconType))
      return null;
    const cached = await StorageService.getIconRecord(link.id);
    if (cached) return null;
    const state = await StorageService.getIconFetchState(link.id);
    const sameTarget = state?.url === link.url;
    const retryDelay = 6 * 60 * 60 * 1000;
    if (
      sameTarget &&
      Number.isFinite(state.attemptedAt) &&
      Date.now() - state.attemptedAt < retryDelay
    )
      return null;
    await StorageService.setIconFetchState(link.id, {
      url: link.url,
      attemptedAt: Date.now(),
    });
    try {
      const fetched = await this.scheduleFetch(link);
      if (!fetched) return null;
      await StorageService.setIcon(link.id, fetched.blob, fetched.kind);
      await StorageService.clearIconFetchState(link.id);
      return fetched;
    } catch (_) {
      return null;
    }
  },
};

