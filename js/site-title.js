const SiteTitleFetcher = {
  MAX_HTML_BYTES: 256 * 1024,
  MAX_URL_LENGTH: 2048,
  CONNECTION_TIMEOUT_MS: 12000,
  BODY_TIMEOUT_MS: 8000,

  decodeEntities(value) {
    return value
      .replace(/&amp;/gi, "&")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
      .replace(/&#x([\da-f]+);/gi, (_, code) =>
        String.fromCodePoint(parseInt(code, 16)),
      );
  },

  extractTitle(html) {
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const candidates = [
        doc.querySelector('meta[property="og:title"]')?.content,
        doc.querySelector('meta[name="twitter:title"]')?.content,
        doc.querySelector("title")?.textContent,
      ];
      return (
        candidates
          .map((value) => (value || "").replace(/\s+/g, " ").trim())
          .find(Boolean) || ""
      );
    }

    const meta = html.match(
      /<meta\b[^>]*(?:property|name)\s*=\s*["'](?:og:title|twitter:title)["'][^>]*>/i,
    );
    const metaContent = meta?.[0].match(/content\s*=\s*(["'])(.*?)\1/i)?.[2];
    const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1];
    const raw = metaContent || title || "";
    return this.decodeEntities(
      raw
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim(),
    );
  },

  async readHtmlTitle(response) {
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
        const chunk =
          value.byteLength > remaining ? value.subarray(0, remaining) : value;
        bytesRead += chunk.byteLength;
        html += decoder.decode(chunk, { stream: true });

        // Parse after every chunk. Do not wait for the entire head or page.
        const title = this.extractTitle(html);
        if (title) return title;
        if (/<\/head\s*>/i.test(html) || chunk.byteLength < value.byteLength)
          break;
      }
      html += decoder.decode();
      return this.extractTitle(html);
    } finally {
      try {
        await reader.cancel();
      } catch {}
      reader.releaseLock();
    }
  },

  async fetchTitle(url) {
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      throw new Error("آدرس وب‌سایت معتبر نیست.");
    }
    if (
      url.length > this.MAX_URL_LENGTH ||
      !["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      throw new Error("آدرس وب‌سایت معتبر نیست؛ فقط HTTP/HTTPS بدون اطلاعات ورود و حداکثر ۲۰۴۸ نویسه مجاز است.");
    }
    if (!NetworkTargetPolicy.isSafeRemoteUrl(parsed.href)) {
      throw new Error("برای دریافت خودکار عنوان، نشانی باید یک میزبان عمومی اینترنتی باشد.");
    }

    const controller = new AbortController();
    let phase = "connection";
    let timeout = setTimeout(
      () => controller.abort(),
      this.CONNECTION_TIMEOUT_MS,
    );
    try {
      const response = await fetch(parsed.href, {
        method: "GET",
        credentials: "omit",
        // Do not follow redirects: the final destination cannot be checked before the request.\n        redirect: "error",
        signal: controller.signal,
        headers: { Accept: "text/html,application/xhtml+xml" },
      });

      clearTimeout(timeout);
      phase = "body";
      timeout = setTimeout(() => controller.abort(), this.BODY_TIMEOUT_MS);

      if (!response.ok)
        throw new Error(`دریافت صفحه ناموفق بود (HTTP ${response.status}).`);
      const contentType = response.headers.get("content-type") || "";
      if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
        throw new Error("محتوای آدرس، صفحه HTML نیست.");
      }

      const title = await this.readHtmlTitle(response);
      if (!title) {
        throw new Error(
          "عنوان در ابتدای صفحه پیدا نشد؛ می‌توانی عنوان را دستی وارد کنی.",
        );
      }
      return title.slice(0, 70);
    } catch (error) {
      if (error.name === "AbortError") {
        if (phase === "connection")
          throw new Error("اتصال به سایت بیش از ۱۲ ثانیه طول کشید.");
        throw new Error("دریافت محتوای صفحه بیش از ۸ ثانیه طول کشید.");
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  },
};
