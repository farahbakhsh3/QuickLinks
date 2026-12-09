const IconManager = {
  MAX_HTML_BYTES: 256 * 1024,
  FETCH_TIMEOUT_MS: 7000,

  favicon(url){
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(url)}&sz=64&alt=404`;
  },
  directFavicon(url){
    try {
      const parsed = new URL(url);
      return `${parsed.origin}/favicon.ico`;
    } catch {
      return this.defaultIcon();
    }
  },
  defaultIcon(){
    return "assets/default-icons/icon48.png";
  },
  extractFavicon(html, baseUrl){
    const candidates = [];
    if (typeof DOMParser !== "undefined") {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const base = doc.querySelector("base[href]")?.getAttribute("href");
      const documentUrl = base ? new URL(base, baseUrl).href : baseUrl;
      for (const link of doc.querySelectorAll("link[rel][href]")) {
        const rel = (link.getAttribute("rel") || "").toLowerCase().split(/\\s+/);
        if (!rel.includes("icon") && !rel.includes("apple-touch-icon") && !rel.includes("apple-touch-icon-precomposed")) continue;
        candidates.push({
          href: link.getAttribute("href"),
          size: Math.max(0, ...((link.getAttribute("sizes") || "").match(/\\d+/g) || []).map(Number))
        });
      }
      candidates.sort((a,b)=>b.size-a.size);
      for (const candidate of candidates) {
        try {
          const resolved = new URL(candidate.href, documentUrl);
          if (["http:","https:"].includes(resolved.protocol)) return resolved.href;
        } catch {}
      }
      return null;
    }

    const baseTag = html.match(/<base\\b[^>]*>/i)?.[0] || "";
    const baseHref = baseTag.match(/\\bhref\\s*=\\s*(["'])(.*?)\\1/i)?.[2];
    let documentUrl = baseUrl;
    try { if (baseHref) documentUrl = new URL(baseHref, baseUrl).href; } catch {}
    for (const tag of html.matchAll(/<link\\b[^>]*>/gi)) {
      const attrs = {};
      for (const match of tag[0].matchAll(/([\\w:-]+)\\s*=\\s*(["'])(.*?)\\2/gi)) attrs[match[1].toLowerCase()] = match[3];
      const rel = (attrs.rel || "").toLowerCase().split(/\\s+/);
      if (!attrs.href || (!rel.includes("icon") && !rel.includes("apple-touch-icon") && !rel.includes("apple-touch-icon-precomposed"))) continue;
      const size = Math.max(0, ...((attrs.sizes || "").match(/\\d+/g) || []).map(Number));
      candidates.push({href:attrs.href,size});
    }
    candidates.sort((a,b)=>b.size-a.size);
    for (const candidate of candidates) {
      try {
        const resolved = new URL(candidate.href, documentUrl);
        if (["http:","https:"].includes(resolved.protocol)) return resolved.href;
      } catch {}
    }
    return null;
  },
  async fetchDeclaredFavicon(url){
    let parsed;
    try { parsed = new URL(url); } catch { return null; }
    if (!["http:","https:"].includes(parsed.protocol)) return null;

    const controller = new AbortController();
    const timeout = setTimeout(()=>controller.abort(), this.FETCH_TIMEOUT_MS);
    let reader;
    try {
      const response = await fetch(parsed.href, {
        method:"GET",
        credentials:"omit",
        redirect:"follow",
        signal:controller.signal,
        headers:{Accept:"text/html,application/xhtml+xml"}
      });
      if (!response.ok || !/text\\/html|application\\/xhtml\\+xml/i.test(response.headers.get("content-type") || "") || !response.body?.getReader) return null;
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let html = "";
      let bytesRead = 0;
      while (bytesRead < this.MAX_HTML_BYTES) {
        const {done,value} = await reader.read();
        if (done) break;
        const remaining = this.MAX_HTML_BYTES - bytesRead;
        const chunk = value.byteLength > remaining ? value.subarray(0,remaining) : value;
        bytesRead += chunk.byteLength;
        html += decoder.decode(chunk,{stream:true});
        const found = this.extractFavicon(html,response.url || parsed.href);
        if (found) return found;
        if (/<\\/head\\s*>/i.test(html) || chunk.byteLength < value.byteLength) break;
      }
      html += decoder.decode();
      return this.extractFavicon(html,response.url || parsed.href);
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
      if (reader) {
        try { await reader.cancel(); } catch {}
        try { reader.releaseLock(); } catch {}
      }
    }
  },
  attachFallback(image,url,initialSource){
    if (!image) return;
    if (!url || !initialSource) {
      image.onerror=null;
      image.removeAttribute("src");
      return;
    }
    const candidates=[...new Set([initialSource,this.directFavicon(url),this.favicon(url),this.defaultIcon()])];
    let index=0;
    image.onerror=()=>{
      index++;
      if(index<candidates.length) image.src=candidates[index];
      else image.onerror=null;
    };
    image.src=candidates[0];
  },
  async readFile(file){
    if (!file || !file.type.startsWith("image/")) throw new Error("فایل انتخاب‌شده تصویر معتبر نیست.");
    if (file.size > 1024 * 1024) throw new Error("حجم تصویر باید کمتر از ۱ مگابایت باشد.");
    return new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(new Error("خواندن تصویر ناموفق بود."));
      reader.readAsDataURL(file);
    });
  },
  async getForLink(link){
    const saved=await StorageService.getIcon(link.id);
    if(saved) return saved;
    return await this.fetchDeclaredFavicon(link.url) || this.directFavicon(link.url);
  }
};