const IconManager = {
  favicon(url){
    return `https://www.google.com/s2/favicons?domain_url=${encodeURIComponent(url)}&sz=64`;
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
    return await StorageService.getIcon(link.id) || this.favicon(link.url);
  }
};