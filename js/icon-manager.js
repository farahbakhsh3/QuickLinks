const IconManager = {
  favicon(url){
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(url)}&sz=64`;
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
  attachFallback(image, url, initialSource){
    if (!image) return;
    if (!url || !initialSource) {
      image.onerror = null;
      image.removeAttribute("src");
      return;
    }
    const candidates = [...new Set([
      initialSource,
      this.directFavicon(url),
      this.favicon(url),
      this.defaultIcon()
    ])];
    let index = 0;
    image.onerror = () => {
      index += 1;
      if (index < candidates.length) {
        image.src = candidates[index];
      } else {
        image.onerror = null;
      }
    };
    image.src = candidates[0];
  },
  async readFile(file){
    if (!file || !file.type.startsWith("image/")) throw new Error("فایل انتخاب‌شده تصویر معتبر نیست.");
    if (file.size > 1024 * 1024) throw new Error("حجم تصویر باید کمتر از ۱ مگابایت باشد.");
    return new Promise((resolve,reject)=>{
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("خواندن تصویر ناموفق بود."));
      reader.readAsDataURL(file);
    });
  },
  async getForLink(link){
    return await StorageService.getIcon(link.id) || this.directFavicon(link.url);
  }
};