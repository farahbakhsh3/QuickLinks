let appData;
let activeGroup = "all";
let searchTerm = "";
let iconDraft = null;
let renderSequence = 0;
let transactions;
let titleFetchSequence = 0;
const $ = id => document.getElementById(id);
const dialogs = ["linkDialog","groupDialog","backupDialog"];

function toast(message){ alert(message); }
function escapeHtml(value){ return String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
async function commitUpdate(update, iconMutation = null){
  try {
    return await transactions.commit(update, iconMutation);
  } catch(error) {
    toast(error.message);
    return null;
  }
}
function applyTheme(){ document.documentElement.dataset.theme=appData.settings.theme; $("themeBtn").textContent=appData.settings.theme==="dark"?"☼":"◐"; }
function groupName(id){ return appData.groups.find(g=>g.id===id)?.name || "عمومی"; }
function renderFilters(){
  $("groupFilter").innerHTML='<option value="all">همه گروه‌ها</option>'+appData.groups.map(g=>`<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("");
  $("groupFilter").value=activeGroup;
  $("groupsArea").innerHTML=appData.groups.map(g=>`<button class="group-chip ${activeGroup===g.id?"active":""}" data-group="${escapeHtml(g.id)}">${escapeHtml(g.name)}</button>`).join("");
  $("groupsArea").querySelectorAll("[data-group]").forEach(b=>b.onclick=()=>{activeGroup=activeGroup===b.dataset.group?"all":b.dataset.group;$("groupFilter").value=activeGroup;render();});
}
async function renderLinks(){
  const renderId = ++renderSequence;
  const area=$("linksArea");
  let links=[...appData.links].sort((a,b)=>(a.order||0)-(b.order||0));
  if(activeGroup!=="all") links=links.filter(l=>l.groupId===activeGroup);
  if(searchTerm) links=links.filter(l=>(l.title+" "+l.url+" "+groupName(l.groupId)).toLowerCase().includes(searchTerm));
  $("itemsCount").textContent=`${links.length.toLocaleString("fa-IR")} لینک`;
  if(!links.length){area.innerHTML='<div class="empty-state"><strong>هنوز لینکی برای نمایش وجود ندارد</strong>برای شروع، یک لینک جدید اضافه کنید یا فیلتر جستجو را تغییر دهید.</div>';return;}
  area.innerHTML="";
  for(const link of links){
    const card=document.createElement("article"); card.className="link-card"; card.dataset.id=link.id;
    const icon=await IconManager.getForLink(link);
    // A newer search/filter render may have started while the icon was loading.
    if (renderId !== renderSequence) return;
    card.innerHTML=`<button class="card-menu" title="ویرایش یا حذف">⋯</button><img class="link-icon" alt="" src="${icon}"><div class="link-title">${escapeHtml(link.title)}</div><div class="link-group">${escapeHtml(groupName(link.groupId))}</div>`;
    card.querySelector(".card-menu").onclick=e=>{e.stopPropagation();openEdit(link.id);};
    card.onclick=()=>{ location.href=link.url; };
    DragManager.attach(card,async(from,to)=>{const saved=await commitUpdate(data=>({...data,links:LinkManager.reorder(data.links,from,to)}));if(saved)render();});
    area.appendChild(card);
  }
}
function render(){renderFilters();renderLinks();}
function resetTitleFetchState(){
  $("titleFetchStatus").textContent="";
  $("titleFetchStatus").className="title-fetch-status";
  $("fetchTitleBtn").disabled=false;
  $("linkTitle").dataset.userEdited="false";
  $("linkTitle").dataset.autoTitle="false";
  $("linkUrl").dataset.originalUrl="";
}
function setTitleFetchStatus(message,type=""){
  $("titleFetchStatus").textContent=message;
  $("titleFetchStatus").className="title-fetch-status"+(type?" "+type:"");
}
async function fetchSiteTitle(requestPermission){
  const rawUrl=$("linkUrl").value.trim();
  if(!LinkManager.validateUrl(rawUrl)){
    setTitleFetchStatus("ابتدا یک آدرس معتبر HTTP یا HTTPS وارد کن.","error");
    return;
  }
  const parsed=new URL(rawUrl);
  const originPattern=`${parsed.protocol}//${parsed.hostname}/*`;
  const permission={origins:[originPattern]};
  const requestId=++titleFetchSequence;
  $("fetchTitleBtn").disabled=true;
  setTitleFetchStatus("در حال دریافت عنوان سایت...");
  try{
    // Request immediately in the click handler so Chrome still recognizes
    // the required user gesture for an optional permission prompt.
    const granted=requestPermission
      ? await chrome.permissions.request(permission)
      : await chrome.permissions.contains(permission);
    if(!granted){
      setTitleFetchStatus("برای دریافت عنوان، روی دکمه دریافت خودکار کلیک و مجوز این سایت را تأیید کن.","error");
      return;
    }
    const title=await SiteTitleFetcher.fetchTitle(rawUrl);
    if(requestId!==titleFetchSequence)return;
    $("linkTitle").value=title;
    $("linkTitle").dataset.autoTitle="true";
    $("linkTitle").dataset.userEdited="false";
    setTitleFetchStatus("عنوان دریافت شد؛ می‌توانی آن را ویرایش کنی.","success");
  }catch(error){
    if(requestId===titleFetchSequence)setTitleFetchStatus(error.message||"دریافت عنوان سایت ناموفق بود.","error");
  }finally{
    if(requestId===titleFetchSequence)$("fetchTitleBtn").disabled=false;
  }
}
function openAdd(){
  $("linkForm").reset();$("linkId").value="";$("linkDialogTitle").textContent="افزودن لینک";
  resetTitleFetchState();
  iconDraft=null;$("iconPreview").src="";$("deleteLinkBtn").hidden=true;fillGroupSelect("general");$("linkDialog").showModal();
}
async function openEdit(id){
  const link=appData.links.find(l=>l.id===id);if(!link)return;
  $("linkForm").reset();$("linkId").value=id;$("linkDialogTitle").textContent="ویرایش لینک";
  resetTitleFetchState();
  $("linkTitle").value=link.title;$("linkTitle").dataset.userEdited="true";
  $("linkUrl").value=link.url;$("linkUrl").dataset.originalUrl=link.url;
  fillGroupSelect(link.groupId);
  iconDraft=await StorageService.getIcon(id);$("iconPreview").src=iconDraft||IconManager.favicon(link.url);$("deleteLinkBtn").hidden=false;
  $("linkDialog").showModal();
}
function fillGroupSelect(selected){
  $("linkGroup").innerHTML=appData.groups.map(g=>`<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join("");
  $("linkGroup").value=selected;
}
async function saveLink(e){
  e.preventDefault();
  const title=$("linkTitle").value.trim(),url=$("linkUrl").value.trim(),groupId=$("linkGroup").value,id=$("linkId").value;
  if(!title){toast("عنوان لینک الزامی است.");return;}
  if(!LinkManager.validateUrl(url)){toast("آدرس باید با http:// یا https:// شروع شود.");return;}
  const link = id ? null : LinkManager.create(title,url,groupId);
  const iconMutation = (iconDraft || id) ? {id:id || link.id,data:iconDraft} : null;
  const saved = await commitUpdate(data=>{
    if(id){
      const index=data.links.findIndex(item=>item.id===id);
      if(index<0) throw new Error("لینک موردنظر دیگر وجود ندارد.");
      data.links[index]={...data.links[index],title,url,groupId};
    } else {
      data.links.push(link);
    }
    return data;
  },iconMutation);
  if(!saved)return;
  $("linkDialog").close();render();
}
function renderGroupList(){
  $("groupList").innerHTML=appData.groups.map(g=>`<div class="group-row"><span>${escapeHtml(g.name)} ${g.id==="general"?"(پیش‌فرض)":""}</span>${g.id==="general"?"":`<button class="delete-group" data-delete-group="${g.id}">حذف</button>`}</div>`).join("");
  $("groupList").querySelectorAll("[data-delete-group]").forEach(b=>b.onclick=async()=>{
    if(!confirm("گروه حذف شود؟ لینک‌های آن به گروه عمومی منتقل می‌شوند."))return;
    const groupId=b.dataset.deleteGroup;
    const saved=await commitUpdate(data=>GroupManager.remove(data,groupId));
    if(!saved)return;
    if(activeGroup===groupId)activeGroup="all";
    renderGroupList();render();
  });
}
async function init(){
  appData=await StorageService.load();
  transactions=DataTransaction.create(StorageService,()=>appData,data=>{appData=data;});
  applyTheme();
  $("todayLabel").textContent=new Intl.DateTimeFormat("fa-IR",{weekday:"long",day:"numeric",month:"long"}).format(new Date());
  $("addBtn").onclick=openAdd;
  $("themeBtn").onclick=async()=>{
    const saved=await commitUpdate(data=>({...data,settings:{...data.settings,theme:data.settings.theme==="dark"?"light":"dark"}}));
    if(saved)applyTheme();
  };
  $("searchInput").oninput=e=>{searchTerm=e.target.value.trim().toLowerCase();renderLinks();};
  $("groupFilter").onchange=e=>{activeGroup=e.target.value;render();};
  $("linkForm").onsubmit=saveLink;
  $("fetchTitleBtn").onclick=()=>fetchSiteTitle(true);
  $("linkTitle").oninput=()=>{
    $("linkTitle").dataset.userEdited="true";
    $("linkTitle").dataset.autoTitle="false";
  };
  $("linkUrl").oninput=()=>{
    const title=$("linkTitle");
    if($("linkUrl").value.trim()!==$("linkUrl").dataset.originalUrl){
      title.value="";
      title.dataset.userEdited="false";
      title.dataset.autoTitle="false";
      setTitleFetchStatus("");
    }
    if(!iconDraft)$("iconPreview").src=LinkManager.validateUrl($("linkUrl").value)?IconManager.favicon($("linkUrl").value):"";
  };
  $("linkUrl").onblur=async()=>{
    const title=$("linkTitle");
    if(title.dataset.userEdited==="true" || title.value.trim())return;
    if(!LinkManager.validateUrl($("linkUrl").value))return;
    const parsed=new URL($("linkUrl").value.trim());
    const granted=await chrome.permissions.contains({origins:[`${parsed.protocol}//${parsed.hostname}/*`]});
    if(granted)await fetchSiteTitle(false);
  };
  $("deleteLinkBtn").onclick=async()=>{
    const id=$("linkId").value;
    const link=appData.links.find(x=>x.id===id);
    if(!link || !confirm(`لینک «${link.title}» حذف شود؟`)) return;
    const saved=await commitUpdate(data=>({...data,links:data.links.filter(x=>x.id!==id)}),{id,data:null});
    if(!saved)return;
    $("linkDialog").close();
    render();
  };
  $("manageGroupsBtn").onclick=()=>{renderGroupList();$("groupDialog").showModal();};
  $("groupForm").onsubmit=async e=>{
    e.preventDefault();
    const name=$("newGroupName").value.trim();
    if(!name)return;
    if(appData.groups.some(g=>g.name.toLowerCase()===name.toLowerCase())){toast("این گروه از قبل وجود دارد.");return;}
    const group=GroupManager.create(name);
    const saved=await commitUpdate(data=>({...data,groups:[...data.groups,group]}));
    if(!saved)return;
    $("newGroupName").value="";
    renderGroupList();render();
  };
  $("iconFile").onchange=async e=>{try{iconDraft=await IconManager.readFile(e.target.files[0]);$("iconPreview").src=iconDraft;}catch(err){toast(err.message);}};
  $("autoIconBtn").onclick=()=>{iconDraft=null;const url=$("linkUrl").value.trim();$("iconPreview").src=LinkManager.validateUrl(url)?IconManager.favicon(url):"";};
  $("backupBtn").onclick=()=>$("backupDialog").showModal();
  $("exportBtn").onclick=()=>BackupManager.download(appData);
  $("importFile").onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try{
      if(!confirm("اطلاعات فعلی با محتوای فایل جایگزین شود؟"))return;
      const imported=await BackupManager.read(file);
      const saved=await commitUpdate(()=>imported);
      if(!saved)return;
      activeGroup="all";render();$("backupDialog").close();toast("بازیابی با موفقیت انجام شد.");
    }catch(err){toast("بازیابی ناموفق بود: "+err.message);}
    finally{e.target.value="";}
  };
  document.querySelectorAll("[data-close]").forEach(b=>b.onclick=()=>$(b.dataset.close).close());
  render();
}
document.addEventListener("DOMContentLoaded",()=>init().catch(e=>toast("خطا در راه‌اندازی: "+e.message)));