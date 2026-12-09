const BackupManager = {
  download(data){
    const blob = new Blob([JSON.stringify({format:"QuickLinksBackup",version:1,exportedAt:new Date().toISOString(),data},null,2)],{type:"application/json"});
    const url = URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url; a.download=`quicklinks-backup-${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url);
  },
  async read(file){
    const parsed=JSON.parse(await file.text());
    if(parsed.format!=="QuickLinksBackup" || !parsed.data || !Array.isArray(parsed.data.links) || !Array.isArray(parsed.data.groups)) throw new Error("ساختار فایل پشتیبان معتبر نیست.");
    return StorageService.normalize(parsed.data);
  }
};