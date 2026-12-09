const SiteTitleFetcher = {
  MAX_HTML_BYTES: 256 * 1024,

  decodeEntities(value) {
    return value
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
      .replace(/&#x([\da-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)));
  },

  extractTitle(html) {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const candidates = [
        doc.querySelector('meta[property="og:title"]')?.content,
        doc.querySelector('meta[name="twitter:title"]')?.content,
        doc.querySelector("title")?.textContent
      ];
      return candidates.map(value => (value || "").replace(/\s+/g, " ").trim()).find(Boolean) || "";
    }

    const meta = html.match(/<meta\b[^>]*(?:property|name)\s*=\s*["'](?:og:title|twitter:title)["'][^>]*>/i);
    const metaContent = meta?.[0].match(/content\s*=\s*(["'])(.*?)\1/i)?.[2];
    const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    const raw = metaContent || title || "";
    return this.decodeEntities(raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim());
  },

  async readHtmlPrefix(response) {
    if (!response.body?.getReader) {
      throw new Error("مرورگر امکان خواندن جریانی صفحه را فراهم نکرد.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let html = "";
    let bytesRead = 0;
    try {
      while (bytesRead < this.MAX_HTML_BYTES) {
        const { done, value } = await reader.read();
        if (done) break;
        const remaining = this.MAX_HTML_BYTES - bytesRead;
        const chunk = value.byteLength > remaining ? value.subarray(0, remaining) : value;
        bytesRead += chunk.byteLength;
        html += decoder.decode(chunk, { stream: true });
        if (/<\/head\s*>/i.test(html)) break;
        if (chunk.byteLength < value.byteLength) break;
      }
      html += decoder.decode();
      return html;
    } finally {
      try { await reader.cancel(); } catch {}
      reader.releaseLock();
    }
  },

  async fetchTitle(url) {
    let parsed;
    try { parsed = new URL(url); }
    catch { throw new Error("آدرس وب‌سایت معتبر نیست."); }
    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("فقط آدرس‌های HTTP و HTTPS پشتیبانی می‌شوند.");
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(parsed.href, {
        method: "GET",
        credentials: "omit",
        redirect: "follow",
        signal: controller.signal,
        headers: { Accept: "text/html,application/xhtml+xml" }
      });
      if (!response.ok) throw new Error(`دریافت صفحه ناموفق بود (HTTP ${response.status}).`);
      const contentType = response.headers.get("content-type") || "";
      if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        throw new Error("محتوای آدرس، صفحه HTML نیست.");
      }
      const html = await this.readHtmlPrefix(response);
      const title = this.extractTitle(html);
      if (!title) {
        throw new Error("عنوان در ابتدای صفحه پیدا نشد؛ می‌توانی عنوان را دستی وارد کنی.");
      }
      return title.slice(0, 70);
    } catch (error) {
      if (error.name === "AbortError") throw new Error("دریافت عنوان سایت بیش از ۱۰ ثانیه طول کشید.");
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }
};
