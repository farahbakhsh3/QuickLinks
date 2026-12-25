let appData;
let activeGroup = "all";
let searchTerm = "";
let iconDraft = null;
let iconDraftKind = null;
let iconDraftSourceUrl = null;
let iconDraftDirty = false;
let renderSequence = 0;
let transactions;
let titleFetchSequence = 0;
let metadataLoading = false;
let settingsDraft = null;
let backgroundDraftBlob = null;
let backgroundOriginalImageId = null;
let backgroundPreviewUrl = null;
let systemThemeMedia = null;
let groupEditorMode = null;
let groupEditorId = null;
let pendingBackupImport = null;
let activeContextLinkId = null;
const $ = (id) => document.getElementById(id);
const dialogs = ["linkDialog", "backupDialog"];

function dismissToast(item) {
  if (!item) return;
  clearTimeout(item.feedbackTimer);
  item.remove();
  const region = $("appFeedback");
  if (region && !region.childElementCount) region.hidden = true;
}
function toast(message, type = "info", undo = null) {
  const region = $("appFeedback");
  if (!region) return;
  region.querySelectorAll(".app-feedback-item:not([data-undo-toast])").forEach(dismissToast);
  const item = document.createElement("div");
  item.className = "app-feedback-item " + type;
  item.setAttribute("role", type === "error" ? "alert" : "status");
  const content = document.createElement("span");
  content.className = "app-feedback-message";
  content.textContent = String(message);
  item.append(content);
  if (typeof undo === "function") {
    item.dataset.undoToast = "true";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "app-feedback-action";
    button.dataset.toastUndo = "true";
    button.textContent = "بازگردانی";
    button.setAttribute("aria-label", "بازگردانی عملیات حذف");
    item.append(button);
    button.addEventListener("click", async () => {
      if (button.disabled) return;
      button.disabled = true;
      clearTimeout(item.feedbackTimer);
      try {
        const restored = await undo();
        if (!restored) throw new Error("عملیات بازگردانی تکمیل نشد.");
        dismissToast(item);
        toast("عملیات حذف بازگردانی شد.", "success");
      } catch (error) {
        button.disabled = false;
        toast("بازگردانی ناموفق بود: " + error.message, "error");
        item.feedbackTimer = setTimeout(() => dismissToast(item), 5000);
      }
    });
  }
  region.append(item);
  region.hidden = false;
  item.feedbackTimer = setTimeout(() => dismissToast(item), 5000);
  return item;
}
function setInlineStatus(id, message, type = "info") {
  const region = $(id);
  if (!region) return;
  region.textContent = message || "";
  region.className = region.dataset.baseClass + (message ? " " + type : "");
}
function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
}
async function commitUpdate(update, iconMutation = null) {
  try {
    return await transactions.commit(update, iconMutation);
  } catch (error) {
    toast(error.message);
    return null;
  }
}
function currentSettings(){appData.settings=SettingsManager.normalize(appData.settings);return appData.settings;}
function applyTheme(settings=currentSettings()){const mode=SettingsManager.apply(settings,document.documentElement,Boolean(systemThemeMedia?.matches));$("themeBtn").textContent=mode==="dark"?"☼":"◐";$("themeBtn").title=settings.theme==="system"?"پوسته مطابق سیستم‌عامل؛ برای تغییر سریع کلیک کنید":"تغییر پوسته";BackgroundManager?.apply(settings);if(settingsDraft)renderBackgroundPalette();}
function applyWidgetSettings(settings=currentSettings(),restore=false){for(const widget of WidgetSettingsRegistry.list())$(widget.elementId).hidden=!WidgetSettingsRegistry.isEnabled(settings,widget.id);(restore?WidgetSettingsRegistry.restoreSettings:WidgetSettingsRegistry.applySettings)(settings);}
function renderAccentSelection(){if(!settingsDraft)return;document.querySelectorAll("[data-accent]").forEach(button=>{const selected=button.dataset.accent===settingsDraft.accent;button.classList.toggle("selected",selected);button.setAttribute("aria-pressed",String(selected));});}
function widgetEnabled(settings,id){return WidgetSettingsRegistry.isEnabled(settings,id);}
function setWidgetEnabled(settings,id,enabled){WidgetSettingsRegistry.setEnabled(settings,id,enabled);}
function renderWidgetSettingsList(){const root=$("widgetSettingsList");root.replaceChildren();for(const widget of WidgetSettingsRegistry.list()){const row=document.createElement("div");row.className="settings-widget-row";const identity=document.createElement("div");identity.className="settings-widget-identity";const icon=document.createElement("span");icon.className="settings-widget-icon";icon.setAttribute("aria-hidden","true");icon.textContent=widget.icon;const copy=document.createElement("div"),title=document.createElement("strong"),description=document.createElement("small");title.textContent=widget.title;description.textContent=widget.description;copy.append(title,description);identity.append(icon,copy);const actions=document.createElement("div");actions.className="settings-widget-actions";const label=document.createElement("label");label.className="settings-switch";const checkbox=document.createElement("input");checkbox.type="checkbox";checkbox.dataset.widgetEnabled=widget.id;checkbox.checked=widgetEnabled(settingsDraft,widget.id);checkbox.setAttribute("aria-label","فعال‌سازی "+widget.title);const state=document.createElement("span");state.textContent=checkbox.checked?"فعال":"غیرفعال";label.append(checkbox,state);const configure=document.createElement("button");configure.type="button";configure.className="widget-settings-btn";configure.dataset.openWidgetSettings=widget.id;configure.title="تنظیمات "+widget.title;configure.setAttribute("aria-label","تنظیمات "+widget.title);configure.textContent="⚙";actions.append(label,configure);row.append(identity,actions);root.append(row);}}
async function renderBackgroundPreview(){const id=settingsDraft?.background?.imageId;if(!id)return;try{const record=await BackgroundManager.get(id);if(!record?.blob)throw new Error("تصویر محلی پیدا نشد.");if(backgroundPreviewUrl)URL.revokeObjectURL(backgroundPreviewUrl);backgroundPreviewUrl=URL.createObjectURL(record.blob);$("backgroundPreview").style.backgroundImage='url("'+backgroundPreviewUrl+'")';$("backgroundPreview").hidden=false;$("backgroundImageInfo").textContent="تصویر ذخیره‌شده — "+(record.size/1024/1024).toFixed(2)+" MB";}catch(error){$("backgroundImageInfo").textContent="تصویر پس‌زمینه روی این دستگاه در دسترس نیست؛ از Backup بازیابی کنید یا تصویر دیگری انتخاب کنید.";}}
function renderBackgroundPalette(){
  const root=$("backgroundColorPalette");
  if(!root||!settingsDraft)return;
  const theme=settingsDraft.theme==="system"?(systemThemeMedia?.matches?"dark":"light"):settingsDraft.theme;
  const presets=BackgroundManager.presetsForTheme(theme);
  const selected=(settingsDraft.background?.color||"").toLowerCase();
  root.replaceChildren();
  for(const preset of presets){
    const button=document.createElement("button");
    button.type="button";
    button.className="background-preset";
    button.dataset.backgroundPreset=preset.color;
    button.setAttribute("aria-label",preset.name+" "+preset.color);
    button.title=preset.name+" · "+preset.color;
    button.setAttribute("aria-pressed",String(settingsDraft.background?.mode==="color"&&selected===preset.color.toLowerCase()));
    const swatch=document.createElement("span");
    swatch.className="background-preset-swatch";
    swatch.style.setProperty("--preset-color",preset.color);
    swatch.setAttribute("aria-hidden","true");
    const name=document.createElement("span");
    name.className="background-preset-name";
    name.textContent=preset.name;
    button.append(swatch,name);
    button.addEventListener("click",()=>{
      if(!settingsDraft)return;
      const stagedId=settingsDraft.background.imageId;
      if(stagedId&&stagedId!==backgroundOriginalImageId)BackgroundManager.remove(stagedId).catch(()=>{});
      settingsDraft.background.mode="color";
      settingsDraft.background.color=preset.color;
      settingsDraft.background.imageId=null;
      backgroundDraftBlob=null;
      if(backgroundPreviewUrl)URL.revokeObjectURL(backgroundPreviewUrl);
      backgroundPreviewUrl=null;
      $("settingsBackgroundFile").value="";
      $("backgroundPreview").style.backgroundImage="";
      $("backgroundPreview").hidden=true;
      $("settingsBackgroundMode").value="color";
      $("settingsBackgroundColor").value=preset.color;
      $("settingsBackgroundHex").value=preset.color;
      applySettingsPreview();
    });
    root.append(button);
  }
}
function applyBackgroundFitPreview(){
  if(!settingsDraft)return;
  const fit=BackgroundManager.fitStyle(settingsDraft.background?.fit);
  const preview=$("backgroundPreview");
  if(!preview)return;
  preview.style.backgroundSize=fit.size;
  preview.style.backgroundRepeat=fit.repeat;
}
function renderSettingsDialog(){if(!settingsDraft)return;$("settingsTheme").value=settingsDraft.theme;WidgetSettingsRegistry.renderSettings(settingsDraft);renderWidgetSettingsList();renderAccentSelection();const bg=BackgroundManager.normalize(settingsDraft).background;$("settingsBackgroundMode").value=bg.mode;$("settingsBackgroundColor").value=bg.color;$("settingsBackgroundHex").value=bg.color;$("settingsBackgroundFit").value=bg.fit;$("settingsBackgroundShowInLinksPanel").checked=bg.showOnLinksPanel;$("backgroundColorControls").hidden=bg.mode!=="color";$("backgroundImageControls").hidden=bg.mode!=="image";$("removeBackgroundImageBtn").hidden=!bg.imageId;renderBackgroundPalette();applyBackgroundFitPreview();$("backgroundImageInfo").textContent=bg.imageId?"تصویر انتخاب‌شده؛ برای ثبت، ذخیره تنظیمات را بزنید.":"PNG، JPEG یا WebP؛ حداکثر ۵ مگابایت.";};
function applySettingsPreview(){if(!settingsDraft)return;settingsDraft=SettingsManager.normalize(settingsDraft);applyTheme(settingsDraft);applyWidgetSettings(settingsDraft);renderAccentSelection();$("settingsBackgroundMode").value=settingsDraft.background.mode;$("settingsBackgroundFit").value=settingsDraft.background.fit;$("settingsBackgroundShowInLinksPanel").checked=settingsDraft.background.showOnLinksPanel;$("backgroundColorControls").hidden=settingsDraft.background.mode!=="color";$("backgroundImageControls").hidden=settingsDraft.background.mode!=="image";$("removeBackgroundImageBtn").hidden=!settingsDraft.background.imageId;applyBackgroundFitPreview();setInlineStatus("globalSettingsStatus","تغییرات ذخیره‌نشده؛ برای ثبت آن‌ها ذخیره را انتخاب کنید.","info");$("settingsCancelBtn").textContent="انصراف";}
function showSettingsOverview(panel="appearance"){document.querySelectorAll(".settings-nav-btn").forEach(button=>button.classList.toggle("active",button.dataset.settingsPanel===panel));$("appearanceSettingsPanel").hidden=panel!=="appearance";$("widgetSettingsPanel").hidden=panel!=="widgets";$("settingsOverviewView").hidden=false;document.querySelectorAll(".widget-settings-view").forEach(section=>section.hidden=true);$("settingsDialogTitle").textContent="تنظیمات کلی";$("settingsBackBtn").hidden=true;}
function showWidgetSettings(widgetId){const widget=WidgetSettingsRegistry.get(widgetId);if(!widget||!settingsDraft)return;renderSettingsDialog();$("settingsOverviewView").hidden=true;document.querySelectorAll(".widget-settings-view").forEach(section=>section.hidden=section.id!==widget.settingsPanelId);$("settingsDialogTitle").textContent="تنظیمات "+widget.title;$("settingsBackBtn").hidden=false;WidgetSettingsRegistry.openSettings(settingsDraft,widgetId,next=>{if(!settingsDraft)return;WidgetSettingsRegistry.setWidgetSettings(settingsDraft,widgetId,next);applySettingsPreview();});}
function openGlobalSettings(widgetId=null){settingsDraft=JSON.parse(JSON.stringify(currentSettings()));backgroundOriginalImageId=settingsDraft.background?.imageId||null;backgroundDraftBlob=null;renderSettingsDialog();renderBackgroundPreview();showSettingsOverview(widgetId?"widgets":"appearance");setInlineStatus("globalSettingsStatus","تغییرات تا زمان ذخیره فقط پیش‌نمایش هستند.","info");$("settingsCancelBtn").textContent="انصراف";if(!$("globalSettingsDialog").open)$("globalSettingsDialog").showModal();if(widgetId)showWidgetSettings(widgetId);}
function lockSettingsDialog(){const dialog=$("globalSettingsDialog"),wasInert=dialog.inert;dialog.inert=true;dialog.setAttribute("aria-busy","true");return()=>{dialog.inert=wasInert;dialog.removeAttribute("aria-busy");};}
function cancelGlobalSettings(){const saved=JSON.parse(JSON.stringify(currentSettings()));applyTheme(saved);applyWidgetSettings(saved,true);const staged=settingsDraft?.background?.imageId;if(staged&&staged!==backgroundOriginalImageId)BackgroundManager.remove(staged).catch(()=>{});if(backgroundPreviewUrl)URL.revokeObjectURL(backgroundPreviewUrl);backgroundPreviewUrl=null;backgroundDraftBlob=null;settingsDraft=null;$("globalSettingsDialog").close();}
async function saveGlobalSettings(){if(!settingsDraft)return;if(settingsDraft.background?.mode==="image"&&!settingsDraft.background.imageId){setInlineStatus("globalSettingsStatus","برای استفاده از پس‌زمینه تصویری، ابتدا یک تصویر انتخاب کنید.","error");return false;}const next=SettingsManager.normalize(settingsDraft),unlock=lockSettingsDialog();$("settingsSaveBtn").disabled=true;setInlineStatus("globalSettingsStatus","در حال ذخیره تنظیمات…","info");try{if(backgroundDraftBlob&&next.background.imageId)await BackgroundManager.put(next.background.imageId,backgroundDraftBlob);const saved=await commitUpdate(data=>({...data,settings:{...data.settings,...next}}));if(!saved){if(next.background.imageId&&next.background.imageId!==backgroundOriginalImageId)await BackgroundManager.remove(next.background.imageId).catch(()=>{});setInlineStatus("globalSettingsStatus","ذخیره انجام نشد؛ پیش‌نمایش فعلی حفظ شده است. دوباره تلاش کنید.","error");return false;}if(backgroundOriginalImageId&&backgroundOriginalImageId!==next.background.imageId)await BackgroundManager.remove(backgroundOriginalImageId).catch(()=>{});backgroundOriginalImageId=next.background.imageId;backgroundDraftBlob=null;settingsDraft=JSON.parse(JSON.stringify(next));applyTheme(next);applyWidgetSettings(next);setInlineStatus("globalSettingsStatus","تنظیمات با موفقیت ذخیره شد.","success");$("settingsCancelBtn").textContent="بستن";return true;}catch(error){setInlineStatus("globalSettingsStatus","ذخیره پس‌زمینه ناموفق بود: "+error.message,"error");return false;}finally{$("settingsSaveBtn").disabled=false;unlock();}}
function groupName(id) {
  return appData.groups.find((g) => g.id === id)?.name || "عمومی";
}
function renderFilters() {
  const allGroupsButton = `<button type="button" class="group-chip ${activeGroup === "all" ? "active" : ""}" data-group="all">همه گروه‌ها</button>`;
  const groupButtons = appData.groups
    .map((group) => {
      const filterButton = `<button type="button" class="group-chip ${activeGroup === group.id ? "active" : ""}" data-group="${escapeHtml(group.id)}">${escapeHtml(group.name)}</button>`;
      if (group.id === "general") return filterButton;
      return `<div class="group-chip-wrap">
        ${filterButton}
        <button type="button" class="group-more-btn" data-group-menu-toggle="${escapeHtml(group.id)}" aria-label="مدیریت گروه ${escapeHtml(group.name)}" aria-haspopup="true" aria-expanded="false" title="عملیات گروه">...</button>
        <div class="group-actions-menu" data-group-menu="${escapeHtml(group.id)}" hidden>
          <button type="button" data-rename-group="${escapeHtml(group.id)}">تغییر نام</button>
          <button type="button" class="danger" data-delete-group="${escapeHtml(group.id)}">حذف گروه</button>
        </div>
      </div>`;
    })
    .join("");
  const canCreateGroup = appData.groups.filter((group) => group.id !== "general").length < GroupManager.MAX_GROUPS;
  const addButton = `<button type="button" class="add-group-btn" id="addGroupBtn" title="${canCreateGroup ? "ایجاد گروه جدید" : "حداکثر ۷ گروه قابل ایجاد است"}" aria-label="ایجاد گروه جدید" ${canCreateGroup ? "" : "disabled"}>+</button>`;
  $("groupsArea").innerHTML = allGroupsButton + groupButtons + addButton;

  $("groupsArea").querySelectorAll("[data-group]").forEach((button) => {
    button.onclick = () => {
      activeGroup = button.dataset.group;
      render();
    };
  });
  $("groupsArea").querySelectorAll("[data-group-menu-toggle]").forEach((button) => {
    button.onclick = (event) => {
      event.stopPropagation();
      const groupId = button.dataset.groupMenuToggle;
      const menu = $("groupsArea").querySelector(`[data-group-menu="${CSS.escape(groupId)}"]`);
      const shouldOpen = menu.hidden;
      closeGroupMenus();
      menu.hidden = !shouldOpen;
      button.setAttribute("aria-expanded", String(shouldOpen));
    };
  });
  $("groupsArea").querySelectorAll("[data-rename-group]").forEach((button) => {
    button.onclick = () => renameGroup(button.dataset.renameGroup);
  });
  $("groupsArea").querySelectorAll("[data-delete-group]").forEach((button) => {
    button.onclick = () => deleteGroup(button.dataset.deleteGroup);
  });
  $("addGroupBtn").onclick = createGroup;
}
function closeGroupMenus() {
  $("groupsArea").querySelectorAll("[data-group-menu]").forEach((menu) => {
    menu.hidden = true;
  });
  $("groupsArea").querySelectorAll("[data-group-menu-toggle]").forEach((button) => {
    button.setAttribute("aria-expanded", "false");
  });
}
function createGroup() { openGroupEditor(); }
function renameGroup(groupId) {
  const group = appData.groups.find((item) => item.id === groupId);
  if (!group || groupId === "general") return;
  openGroupEditor(group);
}
function openGroupEditor(group = null) {
  groupEditorMode = group ? "rename" : "create";
  groupEditorId = group?.id || null;
  $("groupEditorTitle").textContent = group ? "تغییر نام گروه" : "ایجاد گروه جدید";
  $("groupEditorInput").value = group?.name || "";
  setInlineStatus("groupEditorStatus", "", "info");
  $("groupEditor").hidden = false;
  $("groupEditorInput").focus();
}
function closeGroupEditor() {
  $("groupEditor").hidden = true;
  groupEditorMode = null;
  groupEditorId = null;
  setInlineStatus("groupEditorStatus", "", "info");
}
async function saveGroupEditor() {
  const mode = groupEditorMode;
  const name = $("groupEditorInput").value;
  try {
    let saved;
    if (mode === "create") {
      const group = GroupManager.create(name, appData.groups);
      saved = await commitUpdate((data) => ({ ...data, groups: [...data.groups, group] }));
    } else if (mode === "rename" && groupEditorId) {
      saved = await commitUpdate((data) => ({
        ...data,
        groups: data.groups.map((item) =>
          item.id === groupEditorId ? GroupManager.rename(item, name, data.groups) : item,
        ),
      }));
    }
    if (saved) {
      closeGroupEditor();
      render();
      toast(mode === "rename" ? "نام گروه به‌روزرسانی شد." : "گروه جدید ایجاد شد.", "success");
    }
  } catch (error) {
    setInlineStatus("groupEditorStatus", error.message, "error");
  }
}
async function deleteGroup(groupId) {
  if (!groupId || groupId === "general") return;
  let snapshot = null;
  const wasActive = activeGroup === groupId;
  const saved = await commitUpdate((data) => {
    const index = data.groups.findIndex((item) => item.id === groupId);
    if (index < 0) throw new Error("گروه موردنظر دیگر وجود ندارد.");
    const group = data.groups[index];
    snapshot = {
      group: { ...group },
      index,
      linkIds: data.links.filter((link) => link.groupId === groupId).map((link) => link.id),
    };
    return GroupManager.remove(data, groupId);
  });
  if (!saved || !snapshot) return;
  if (wasActive) activeGroup = "all";
  render();
  toast(`گروه «${snapshot.group.name}» حذف شد؛ لینک‌های آن به گروه عمومی منتقل شدند.`, "success", async () => {
    const restored = await commitUpdate((data) => {
      if (data.groups.some((group) => group.id === groupId))
        throw new Error("گروهی با این شناسه از قبل وجود دارد.");
      data.groups.splice(Math.min(snapshot.index, data.groups.length), 0, { ...snapshot.group });
      const affectedLinkIds = new Set(snapshot.linkIds);
      data.links = data.links.map((link) =>
        affectedLinkIds.has(link.id) && link.groupId === "general" ? { ...link, groupId } : link
      );
      return data;
    });
    if (!restored) return false;
    if (wasActive && activeGroup === "all") activeGroup = groupId;
    render();
    return true;
  });
}
function closeLinkContextMenu(restoreFocus = true) {
  const menu = $("linkContextMenu");
  if (!menu || menu.hidden) return;
  const previousId = activeContextLinkId;
  activeContextLinkId = null;
  menu.hidden = true;
  const trigger = previousId
    ? document.querySelector(`.link-card[data-id="${CSS.escape(previousId)}"]`)
    : null;
  trigger?.setAttribute("aria-expanded", "false");
  if (restoreFocus) trigger?.focus();
}
function openLinkContextMenu(linkId, x, y) {
  const link = appData.links.find((item) => item.id === linkId);
  const menu = $("linkContextMenu");
  if (!link || !menu) return;
  closeLinkContextMenu(false);
  activeContextLinkId = linkId;
  const trigger = document.querySelector(`.link-card[data-id="${CSS.escape(linkId)}"]`);
  trigger?.setAttribute("aria-expanded", "true");
  menu.hidden = false;
  const margin = 8;
  const width = menu.offsetWidth;
  const height = menu.offsetHeight;
  menu.style.left = `${Math.max(margin, Math.min(x, window.innerWidth - width - margin))}px`;
  menu.style.top = `${Math.max(margin, Math.min(y, window.innerHeight - height - margin))}px`;
  menu.querySelector('[data-link-action="open-current-tab"]').focus();
}
async function copyLinkAddress(url) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
    } else {
      throw new Error("Clipboard API is unavailable");
    }
  } catch {
    const temporaryInput = document.createElement("textarea");
    temporaryInput.value = url;
    temporaryInput.setAttribute("readonly", "");
    temporaryInput.style.position = "fixed";
    temporaryInput.style.opacity = "0";
    document.body.append(temporaryInput);
    temporaryInput.select();
    const copied = document.execCommand("copy");
    temporaryInput.remove();
    if (!copied) {
      toast("کپی آدرس لینک ناموفق بود.", "error");
      return;
    }
  }
  toast("آدرس لینک کپی شد.", "success");
}
function handleLinkContextMenuKeydown(event) {
  const menu = $("linkContextMenu");
  if (menu.hidden) return;
  const items = [...menu.querySelectorAll('[role="menuitem"]:not(:disabled)')];
  const currentIndex = items.indexOf(document.activeElement);
  let nextIndex = currentIndex;
  if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % items.length;
  else if (event.key === "ArrowUp") nextIndex = (currentIndex - 1 + items.length) % items.length;
  else if (event.key === "Home") nextIndex = 0;
  else if (event.key === "End") nextIndex = items.length - 1;
  else if (event.key === "Escape") {
    event.preventDefault();
    closeLinkContextMenu();
    return;
  } else if (event.key === "Tab") {
    closeLinkContextMenu(true);
    return;
  } else return;
  event.preventDefault();
  items[nextIndex]?.focus();
}
async function renderLinks() {
  const renderId = ++renderSequence;
  const area = $("linksArea");
  let links = [...appData.links].sort(
    (a, b) => (a.order || 0) - (b.order || 0),
  );
  if (activeGroup !== "all")
    links = links.filter((l) => l.groupId === activeGroup);
  if (searchTerm)
    links = links.filter((l) =>
      (l.title + " " + l.url + " " + groupName(l.groupId))
        .toLowerCase()
        .includes(searchTerm),
    );
  $("itemsCount").textContent = `${links.length.toLocaleString("fa-IR")} لینک`;
  area.innerHTML = "";
  if (!links.length) {
    const emptyState = document.createElement("div");
    emptyState.className = "empty-state";
    emptyState.innerHTML =
      '<strong>هنوز لینکی برای نمایش وجود ندارد</strong>برای شروع، یک لینک جدید اضافه کنید یا فیلتر جستجو را تغییر دهید.';
    area.appendChild(emptyState);
  }
  const icons = await Promise.all(links.map((link) => IconManager.getForLink(link)));
  if (renderId !== renderSequence) return;
  for (let index = 0; index < links.length; index++) {
    const link = links[index];
    const icon = icons[index];
    const card = document.createElement("article");
    card.className = "link-card";
    card.dataset.id = link.id;
    card.tabIndex = 0;
    card.setAttribute("role", "group");
    card.setAttribute("aria-haspopup", "menu");
    card.setAttribute("aria-controls", "linkContextMenu");
    card.setAttribute("aria-expanded", "false");
    card.setAttribute("aria-label", `${link.title}؛ باز کردن لینک`);
    card.innerHTML = `<button class="card-menu" title="ویرایش یا حذف">⋯</button><img class="link-icon" alt=""><div class="link-title">${escapeHtml(link.title)}</div><div class="link-group">${escapeHtml(groupName(link.groupId))}</div>`;
    const iconImage = card.querySelector(".link-icon");
    IconManager.attachFallback(iconImage, icon);
    card.querySelector(".card-menu").onclick = (e) => {
      e.stopPropagation();
      openEdit(link.id);
    };
    card.onclick = () => {
      location.href = link.url;
    };
    DragManager.attach(card, async (from, to) => {
      const saved = await commitUpdate((data) => ({
        ...data,
        links: LinkManager.reorder(data.links, from, to),
      }));
      if (saved) render();
    });
    area.appendChild(card);
    if (!icon || icon === IconManager.defaultIcon()) {
      IconManager.ensureForLink(link).then(async (fetched) => {
        if (!fetched || renderId !== renderSequence || !iconImage.isConnected) return;
        const current = appData.links.find((item) => item.id === link.id);
        if (!current || current.url !== link.url || current.iconType === "custom") return;
        IconManager.attachFallback(iconImage, await IconManager.blobToDataUrl(fetched.blob));
        if (fetched.kind === "auto" && fetched.sourceUrl &&
          (current.iconType !== "auto" || current.iconSourceUrl !== fetched.sourceUrl)) {
          await commitUpdate((data) => ({
            ...data,
            links: data.links.map((item) => item.id === link.id
              ? { ...item, iconType: "auto", iconSourceUrl: fetched.sourceUrl }
              : item),
          }));
        }
      });
    }
  }
  if (renderId === renderSequence) area.appendChild(createAddLinkCard());
}
function createAddLinkCard() {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "link-card add-link-card";
  button.setAttribute("aria-label", "افزودن لینک جدید");
  button.title = "افزودن لینک جدید";
  button.innerHTML =
    '<span class="add-link-icon" aria-hidden="true">＋</span><span class="add-link-label">افزودن لینک جدید</span>';
  button.onclick = openAdd;
  return button;
}
function render() {
  renderFilters();
  renderLinks();
}
function resetTitleFetchState() {
  titleFetchSequence++;
  setMetadataLoading(false);
  $("titleFetchStatus").textContent = "";
  $("titleFetchStatus").className = "title-fetch-status";
  $("linkTitle").dataset.userEdited = "false";
  $("linkTitle").dataset.autoTitle = "false";
  $("linkUrl").dataset.originalUrl = "";
  $("linkUrl").dataset.fetchingUrl = "";
}
function setTitleFetchStatus(message, type = "") {
  $("titleFetchStatus").textContent = message;
  $("titleFetchStatus").className =
    "title-fetch-status" + (type ? " " + type : "");
}
function setMetadataLoading(isLoading) {
  metadataLoading = isLoading;
  $("saveLinkBtn").disabled = isLoading;
  $("saveLinkBtnWrap").classList.toggle("is-loading", isLoading);
}
async function fetchSiteMetadata() {
  const rawUrl = $("linkUrl").value.trim();
  if (!LinkManager.validateUrl(rawUrl)) return;

  const requestId = ++titleFetchSequence;
  $("linkUrl").dataset.fetchingUrl = rawUrl;
  setMetadataLoading(true);
  setTitleFetchStatus(
    "در حال دریافت عنوان و آیکون سایت هستیم؛ لطفاً منتظر بمانید...",
    "loading",
  );

  try {
    const title = $("linkTitle");
    const shouldFetchTitle =
      title.dataset.userEdited !== "true" && !title.value.trim();
    const titleRequest = shouldFetchTitle
      ? SiteTitleFetcher.fetchTitle(rawUrl)
      : Promise.resolve(null);
    const iconRequest =
      iconDraftKind === "custom"
        ? Promise.resolve({ custom: true })
        : IconManager.fetchForLink({ url: rawUrl });

    const [titleResult, iconResult] = await Promise.allSettled([
      titleRequest,
      iconRequest,
    ]);

    if (
      requestId !== titleFetchSequence ||
      $("linkUrl").value.trim() !== rawUrl
    )
      return;

    const errors = [];
    let fetchedTitle = null;
    let fetchedIcon = null;
    const customIconSelected = iconDraftKind === "custom";

    if (shouldFetchTitle) {
      if (
        titleResult.status === "fulfilled" &&
        typeof titleResult.value === "string" &&
        titleResult.value.trim()
      ) {
        fetchedTitle = titleResult.value.trim();
      } else {
        errors.push(
          titleResult.status === "rejected"
            ? titleResult.reason?.message
            : "عنوان سایت دریافت نشد.",
        );
      }
    }

    if (!customIconSelected) {
      if (iconResult.status === "fulfilled" && iconResult.value) {
        try {
          fetchedIcon = await IconManager.blobToDataUrl(iconResult.value.blob);
        } catch (error) {
          errors.push(error.message || "دریافت آیکون سایت ناموفق بود.");
        }
      } else {
        errors.push(
          iconResult.status === "rejected"
            ? iconResult.reason?.message
            : "آیکون سایت دریافت نشد.",
        );
      }
    }

    if (
      requestId !== titleFetchSequence ||
      $("linkUrl").value.trim() !== rawUrl
    )
      return;

    if (errors.length) {
      if (shouldFetchTitle && title.dataset.userEdited !== "true") {
        title.value = "";
        title.dataset.autoTitle = "false";
      }
      if (!customIconSelected) {
        iconDraft = null;
        iconDraftKind = "default";
        iconDraftSourceUrl = null;
        iconDraftDirty = true;
        IconManager.attachFallback($("iconPreview"), IconManager.defaultIcon());
      }
      setTitleFetchStatus(
        errors.find(Boolean) ||
          "دریافت اطلاعات سایت ناموفق بود؛ عنوان را دستی وارد کنید.",
        "error",
      );
      return;
    }

    if (shouldFetchTitle && title.dataset.userEdited !== "true") {
      title.value = fetchedTitle;
      title.dataset.autoTitle = "true";
      title.dataset.userEdited = "false";
    }

    if (!customIconSelected) {
      iconDraft = fetchedIcon;
      iconDraftKind = iconResult.value.kind || "auto";
      iconDraftSourceUrl = iconResult.value.sourceUrl || null;
      iconDraftDirty = true;
      IconManager.attachFallback($("iconPreview"), iconDraft);
    }

    setTitleFetchStatus(
      "اطلاعات سایت دریافت شد؛ در صورت نیاز عنوان را ویرایش کنید.",
      "success",
    );
  } finally {
    if (requestId === titleFetchSequence) {
      setMetadataLoading(false);
    }
  }
}
function getNewLinkGroupSelection() {
  return activeGroup === "all" ? "" : activeGroup;
}
function openAdd() {
  $("linkForm").reset();
  setInlineStatus("linkFormStatus", "", "info");
  $("linkId").value = "";
  $("linkDialogTitle").textContent = "افزودن لینک";
  resetTitleFetchState();
  iconDraft = null;
  iconDraftKind = null;
  iconDraftSourceUrl = null;
  iconDraftDirty = false;
  IconManager.attachFallback($("iconPreview"), IconManager.defaultIcon());
  $("deleteLinkBtn").hidden = true;
  fillGroupSelect(getNewLinkGroupSelection());
  $("linkDialog").showModal();
}
async function openEdit(id) {
  const link = appData.links.find((l) => l.id === id);
  if (!link) return;
  $("linkForm").reset();
  setInlineStatus("linkFormStatus", "", "info");
  $("linkId").value = id;
  $("linkDialogTitle").textContent = "ویرایش لینک";
  resetTitleFetchState();
  $("linkTitle").value = link.title;
  $("linkTitle").dataset.userEdited = "true";
  $("linkUrl").value = link.url;
  $("linkUrl").dataset.originalUrl = link.url;
  fillGroupSelect(link.groupId);
  const iconRecord = await StorageService.getIconRecord(id);
  iconDraft = iconRecord?.dataUrl || null;
  iconDraftKind = iconRecord?.kind || link.iconType || null;
  iconDraftSourceUrl = link.iconSourceUrl || null;
  iconDraftDirty = false;
  IconManager.attachFallback(
    $("iconPreview"),
    iconDraft || IconManager.defaultIcon(),
  );
  $("deleteLinkBtn").hidden = false;
  $("linkDialog").showModal();
}
function fillGroupSelect(selected) {
  $("linkGroup").innerHTML =
    '<option value="">انتخاب گروه...</option>' +
    appData.groups
      .map(
        (g) =>
          `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`,
      )
      .join("");
  $("linkGroup").value = selected || "";
}
async function saveLink(e) {
  e.preventDefault();
  setInlineStatus("linkFormStatus", "", "info");
  if (metadataLoading) {
    setInlineStatus("linkFormStatus", "تا پایان دریافت عنوان و آیکون سایت صبر کنید.","warning");
    return;
  }
  const title = $("linkTitle").value.trim(),
    url = LinkManager.normalizeUrl($("linkUrl").value),
    groupId = $("linkGroup").value,
    id = $("linkId").value;
  $("linkUrl").value = url;
  if (!title) {
    setInlineStatus("linkFormStatus", "عنوان لینک الزامی است.","error");
    return;
  }
  if (!LinkManager.validateUrl(url)) {
    setInlineStatus("linkFormStatus", "آدرس باید با http:// یا https:// شروع شود.","error");
    return;
  }
  if (!groupId || !appData.groups.some((group) => group.id === groupId)) {
    setInlineStatus("linkFormStatus", "لطفاً گروه لینک را انتخاب کنید.","error");
    return;
  }
  const existing = id ? appData.links.find((item) => item.id === id) : null;
  if (id && !existing) {
    setInlineStatus("linkFormStatus", "لینک موردنظر دیگر وجود ندارد.","error");
    return;
  }
  const link = id ? null : LinkManager.create(title, url, groupId);
  const targetId = id || link.id;
  let iconMutation = null;
  let iconType = existing?.iconType || "auto";
  let iconSourceUrl = existing?.iconSourceUrl || null;
  if (iconDraftKind === "default" && iconDraftDirty) {
    iconMutation = { id: targetId, data: null };
    iconType = "default";
    iconSourceUrl = null;
  } else if (iconDraft && iconDraftKind === "custom") {
    iconMutation = { id: targetId, data: iconDraft, kind: "custom" };
    iconType = "custom";
    iconSourceUrl = null;
  } else if (iconDraft && iconDraftDirty) {
    iconMutation = { id: targetId, data: iconDraft, kind: iconDraftKind || "auto" };
    iconType = iconDraftKind || "auto";
    iconSourceUrl = iconType === "auto" ? iconDraftSourceUrl : null;
  } else if ((!id && iconType !== "default") || (url !== existing.url && iconType !== "custom" && iconType !== "default") ||
    (!iconDraft && iconType !== "custom" && iconType !== "default")) {
    const fetched = await IconManager.fetchForLink({ id: targetId, url });
    iconMutation = fetched ? { id: targetId, data: fetched.blob, kind: fetched.kind } : { id: targetId, data: null };
    iconType = fetched?.kind || "auto";
    iconSourceUrl = fetched?.sourceUrl || null;
  }
  const saved = await commitUpdate((data) => {
    if (id) {
      const index = data.links.findIndex((item) => item.id === id);
      if (index < 0) throw new Error("لینک موردنظر دیگر وجود ندارد.");
      data.links[index] = { ...data.links[index], title, url, groupId, iconType, iconSourceUrl };
    } else data.links.push({ ...link, iconType, iconSourceUrl });
    return data;
  }, iconMutation);
  if (!saved) return;
  $("linkDialog").close();
  render();
}
async function deleteLink(id) {
  if (!id) return;
  let iconRecord = null;
  try {
    iconRecord = await StorageService.getIconRecord(id);
  } catch (error) {
    toast("دریافت اطلاعات آیکون برای حذف ناموفق بود: " + error.message, "error");
    return;
  }
  let deletedLink = null;
  const saved = await commitUpdate((data) => {
    const index = data.links.findIndex((item) => item.id === id);
    if (index < 0) throw new Error("لینک موردنظر دیگر وجود ندارد.");
    deletedLink = { ...data.links[index] };
    return { ...data, links: data.links.filter((item) => item.id !== id) };
  }, { id, data: null });
  if (!saved || !deletedLink) return;
  $("linkDialog").close();
  render();
  toast(`لینک «${deletedLink.title}» حذف شد.`, "success", async () => {
    const restored = await commitUpdate((data) => {
      if (data.links.some((item) => item.id === deletedLink.id))
        throw new Error("این لینک از قبل وجود دارد.");
      const groupExists = data.groups.some((group) => group.id === deletedLink.groupId);
      data.links.push({ ...deletedLink, groupId: groupExists ? deletedLink.groupId : "general" });
      return data;
    }, iconRecord ? { id, data: iconRecord.dataUrl, kind: iconRecord.kind } : null);
    if (!restored) return false;
    render();
    return true;
  });
}

async function init() {
  GoogleSearchWidget.init();
  $("appVersion").textContent = `نسخه ${chrome.runtime.getManifest().version}`;
  appData = await StorageService.load();
  appData.settings = SettingsManager.normalize(appData.settings);
  transactions = DataTransaction.create(
    StorageService,
    () => appData,
    (data) => {
      appData = data;
    },
  );
  systemThemeMedia=window.matchMedia("(prefers-color-scheme: dark)");
  applyTheme();
  document.addEventListener("click", closeGroupMenus);
  const linkContextMenu = $("linkContextMenu");
  $("linksArea").addEventListener("contextmenu", (event) => {
    const card = event.target.closest(".link-card:not(.add-link-card)");
    if (!card || !$("linksArea").contains(card)) return;
    event.preventDefault();
    openLinkContextMenu(card.dataset.id, event.clientX, event.clientY);
  });
  $("linksArea").addEventListener("keydown", (event) => {
    const card = event.target.closest(".link-card:not(.add-link-card)");
    if (!card || event.target !== card) return;
    if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
      event.preventDefault();
      const bounds = card.getBoundingClientRect();
      openLinkContextMenu(card.dataset.id, bounds.left, bounds.bottom);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      const link = appData.links.find((item) => item.id === card.dataset.id);
      if (link) location.assign(link.url);
    }
  });
  linkContextMenu.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-link-action]");
    if (!button || !activeContextLinkId) return;
    event.preventDefault();
    event.stopPropagation();
    const link = appData.links.find((item) => item.id === activeContextLinkId);
    const action = button.dataset.linkAction;
    if (!link) {
      closeLinkContextMenu(false);
      return;
    }
    closeLinkContextMenu(action !== "edit");
    if (action === "open-current-tab") {
      location.assign(link.url);
    } else if (action === "open-new-tab") {
      const openedTab = window.open(link.url, "_blank");
      if (openedTab) openedTab.opener = null;
      else toast("مرورگر اجازه بازکردن تب جدید را نداد.", "error");
    } else if (action === "edit") {
      openEdit(link.id);
    } else if (action === "copy") {
      await copyLinkAddress(link.url);
    } else if (action === "delete") {
      await deleteLink(link.id);
    }
  });
  linkContextMenu.addEventListener("keydown", handleLinkContextMenuKeydown);
  document.addEventListener("pointerdown", (event) => {
    if (!linkContextMenu.hidden && !linkContextMenu.contains(event.target)) closeLinkContextMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !linkContextMenu.hidden) {
      event.preventDefault();
      closeLinkContextMenu();
    }
  });
  window.addEventListener("blur", () => closeLinkContextMenu(false));
  if (typeof CalendarWidget !== "undefined") CalendarWidget.init({getSettings:()=> (settingsDraft||currentSettings()).widgets.calendar,getClockSettings:()=> (settingsDraft||currentSettings()).widgets.clock});
  if (typeof WeatherWidget !== "undefined") WeatherWidget.init({getSettings:()=>appData.settings.weather,onOpenSettings:()=>openGlobalSettings("weather")});
  systemThemeMedia.addEventListener?.("change",()=>{const settings=settingsDraft||currentSettings();if(settings.theme==="system")applyTheme(settings);});
  $("settingsBtn").onclick=()=>openGlobalSettings();
  SettingsManager.bindControl($("settingsTheme"),value=>{if(!settingsDraft)return;settingsDraft.theme=value;applySettingsPreview();});
  $("settingsBackgroundFit").onchange=event=>{if(!settingsDraft)return;settingsDraft.background.fit=event.target.value;applySettingsPreview();};
  $("settingsBackgroundShowInLinksPanel").addEventListener("input",event=>{if(!settingsDraft)return;const enabled=event.currentTarget.checked;settingsDraft.background.showOnLinksPanel=enabled;document.documentElement.dataset.backgroundOnLinksPanel=String(enabled);applySettingsPreview();});
  $("settingsBackgroundMode").onchange=event=>{if(!settingsDraft)return;settingsDraft.background.mode=event.target.value;if(event.target.value!=="image"&&settingsDraft.background.imageId&&settingsDraft.background.imageId!==backgroundOriginalImageId)BackgroundManager.remove(settingsDraft.background.imageId).catch(()=>{});if(event.target.value!=="image")settingsDraft.background.imageId=null;backgroundDraftBlob=null;applySettingsPreview();};
  $("settingsBackgroundColor").oninput=event=>{if(!settingsDraft)return;settingsDraft.background.color=event.target.value;$("settingsBackgroundHex").value=event.target.value;applySettingsPreview();};
  $("settingsBackgroundHex").onchange=event=>{if(!settingsDraft)return;const value=event.target.value.trim();if(!/^#[0-9a-f]{6}$/i.test(value)){event.target.value=settingsDraft.background.color;return;}settingsDraft.background.color=value; $("settingsBackgroundColor").value=value;applySettingsPreview();};
  $("settingsBackgroundFile").onchange=async event=>{try{const file=await BackgroundManager.validateFile(event.target.files[0]);const id=BackgroundManager.createId();if(settingsDraft.background.imageId&&settingsDraft.background.imageId!==backgroundOriginalImageId)await BackgroundManager.remove(settingsDraft.background.imageId).catch(()=>{});backgroundDraftBlob=file;settingsDraft.background.imageId=id;settingsDraft.background.mode="image";await BackgroundManager.put(id,file);renderSettingsDialog();applySettingsPreview();const url=URL.createObjectURL(file);if(backgroundPreviewUrl)URL.revokeObjectURL(backgroundPreviewUrl);backgroundPreviewUrl=url;$("backgroundPreview").style.backgroundImage='url("'+url+'")';$("backgroundPreview").hidden=false;$("backgroundImageInfo").textContent=file.name+" — "+(file.size/1024/1024).toFixed(2)+" MB";}catch(error){toast(error.message,"error");event.target.value="";}};
  $("removeBackgroundImageBtn").onclick=async()=>{if(!settingsDraft)return;const id=settingsDraft.background.imageId;if(id&&id!==backgroundOriginalImageId)await BackgroundManager.remove(id).catch(()=>{});settingsDraft.background.imageId=null;settingsDraft.background.mode="default";backgroundDraftBlob=null;if(backgroundPreviewUrl)URL.revokeObjectURL(backgroundPreviewUrl);backgroundPreviewUrl=null;$("backgroundPreview").hidden=true;applySettingsPreview();};
  document.querySelectorAll(".accent-options [data-accent]").forEach(button=>button.addEventListener("click",()=>{if(!settingsDraft)return;settingsDraft.accent=button.dataset.accent;applySettingsPreview();}));
  WidgetSettingsRegistry.bindControls((id,update)=>SettingsManager.bindControl($(id),value=>{if(!settingsDraft)return;update(settingsDraft,value);applySettingsPreview();}));
  $("widgetSettingsList").addEventListener("change",event=>{const control=event.target.closest("[data-widget-enabled]");if(!control||!settingsDraft)return;setWidgetEnabled(settingsDraft,control.dataset.widgetEnabled,control.checked);const state=control.closest(".settings-switch")?.querySelector("span");if(state)state.textContent=control.checked?"فعال":"غیرفعال";applySettingsPreview();});
  $("widgetSettingsList").addEventListener("click",event=>{const button=event.target.closest("[data-open-widget-settings]");if(button)showWidgetSettings(button.dataset.openWidgetSettings);});
  document.querySelectorAll("[data-settings-panel]").forEach(button=>button.onclick=()=>showSettingsOverview(button.dataset.settingsPanel));
  $("settingsBackBtn").onclick=()=>showSettingsOverview("widgets");
  $("clockSettingsBtn").onclick=()=>openGlobalSettings("clock");
  $("calendarSettingsBtn").onclick=()=>openGlobalSettings("calendar");
  $("settingsCancelBtn").onclick=cancelGlobalSettings;$("settingsSaveBtn").onclick=saveGlobalSettings;
  $("groupEditorSaveBtn").onclick=saveGroupEditor;
  $("groupEditorCancelBtn").onclick=closeGroupEditor;
  $("globalSettingsDialog").addEventListener("cancel",e=>{e.preventDefault();cancelGlobalSettings();});
  $("themeBtn").onclick=async()=>{const s=currentSettings(),mode=SettingsManager.resolveTheme(s.theme,Boolean(systemThemeMedia?.matches)),theme=mode==="dark"?"light":"dark";const saved=await commitUpdate(data=>({...data,settings:{...data.settings,theme}}));if(saved)applyTheme();};
  $("searchInput").oninput = (e) => {
    searchTerm = e.target.value.trim().toLowerCase();
    renderLinks();
  };
  $("linkForm").onsubmit = saveLink;
  $("linkTitle").oninput = () => {
    setInlineStatus("linkFormStatus", "", "info");
    $("linkTitle").dataset.userEdited = "true";
    $("linkTitle").dataset.autoTitle = "false";
  };
  $("linkUrl").oninput = () => {
    setInlineStatus("linkFormStatus", "", "info");
    titleFetchSequence++;
    setMetadataLoading(false);
    $("linkUrl").dataset.fetchingUrl = "";
    const title = $("linkTitle");
    if ($("linkUrl").value.trim() !== $("linkUrl").dataset.originalUrl) {
      title.value = "";
      title.dataset.userEdited = "false";
      title.dataset.autoTitle = "false";
      setTitleFetchStatus("");
    }
    if (
      iconDraftKind !== "custom" &&
      $("linkUrl").value.trim() !== $("linkUrl").dataset.originalUrl
    ) {
      iconDraft = null;
      iconDraftKind = null;
      iconDraftDirty = false;
      IconManager.attachFallback($("iconPreview"), IconManager.defaultIcon());
    }
  };
  $("linkUrl").onblur = () => {
    const normalizedUrl = LinkManager.normalizeUrl($("linkUrl").value);
    $("linkUrl").value = normalizedUrl;
    if (
      !LinkManager.validateUrl(normalizedUrl) ||
      $("linkUrl").dataset.fetchingUrl === normalizedUrl
    )
      return;
    fetchSiteMetadata();
  };
  $("deleteLinkBtn").onclick = async () => {
    const button = $("deleteLinkBtn");
    button.disabled = true;
    try {
      await deleteLink($("linkId").value);
    } finally {
      button.disabled = false;
    }
  };
  $("iconFile").onchange = async (e) => {
    try {
      iconDraft = await IconManager.readFile(e.target.files[0]);
      iconDraftKind = "custom";
      iconDraftSourceUrl = null;
      iconDraftDirty = true;
      IconManager.attachFallback($("iconPreview"), iconDraft);
    } catch (err) {
      toast(err.message);
    }
  };
  $("autoIconBtn").onclick = async () => {
    iconDraft = null;
    iconDraftKind = null;
    iconDraftDirty = false;
    const url = $("linkUrl").value.trim();
    if (!LinkManager.validateUrl(url)) {
      IconManager.attachFallback($("iconPreview"), IconManager.defaultIcon());
      return;
    }
    const fetched = await IconManager.fetchForLink({ url });
    if (fetched) {
      iconDraft = await IconManager.blobToDataUrl(fetched.blob);
      iconDraftKind = fetched.kind;
      iconDraftSourceUrl = fetched.sourceUrl || null;
      iconDraftDirty = true;
    }
    IconManager.attachFallback(
      $("iconPreview"),
      iconDraft || IconManager.defaultIcon(),
    );
  };
  $("backupBtn").onclick = () => $("backupDialog").showModal();
  $("exportBtn").onclick = async () => {
    try {
      await BackupManager.download(appData);
    } catch (error) {
      toast("ساخت فایل پشتیبان ناموفق بود: " + error.message);
    }
  };
  $("importFile").onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      pendingBackupImport = await BackupManager.read(file);
      $("backupImportConfirmMessage").textContent =
        "بازیابی، اطلاعات فعلی را با محتوای فایل جایگزین می‌کند. قبل از ادامه مطمئن شوید نسخه پشتیبان دیگری از اطلاعات فعلی دارید.";
      $("backupImportConfirm").hidden = false;
      $("confirmImportBtn").focus();
    } catch (error) {
      toast("خواندن فایل پشتیبان ناموفق بود: " + error.message, "error");
      e.target.value = "";
    }
  };
  $("cancelImportBtn").onclick = () => {
    pendingBackupImport = null;
    $("backupImportConfirm").hidden = true;
    $("importFile").value = "";
  };
  $("confirmImportBtn").onclick = async () => {
    if (!pendingBackupImport) return;
    const button = $("confirmImportBtn");
    if (button.disabled) return;
    button.disabled = true;
    let importedBackgroundId = null;
    try {
      const imported = pendingBackupImport;
      const iconMutations = appData.links.map((link) => ({ id: link.id, data: null }));
      for (const [id, entry] of Object.entries(imported.icons))
        iconMutations.push({ id, data: entry.data, kind: entry.kind });

      const previousBackgroundId = appData.settings?.background?.imageId || null;
      if (imported.backgroundBlob) {
        importedBackgroundId = BackgroundManager.createId();
        await BackgroundManager.put(importedBackgroundId, imported.backgroundBlob);
        imported.data.settings.background = {
          ...(imported.data.settings.background || {}),
          mode: "image",
          imageId: importedBackgroundId,
        };
      } else {
        const background = BackgroundManager.normalize(imported.data.settings).background;
        imported.data.settings.background = background.mode === "image"
          ? { ...background, mode: "default", imageId: null }
          : background;
      }

      const saved = await commitUpdate(() => imported.data, iconMutations);
      if (!saved) {
        if (importedBackgroundId) await BackgroundManager.remove(importedBackgroundId).catch(() => {});
        return;
      }

      if (previousBackgroundId && previousBackgroundId !== importedBackgroundId)
        await BackgroundManager.remove(previousBackgroundId).catch(() => {});
      applyTheme();
      pendingBackupImport = null;
      $("backupImportConfirm").hidden = true;
      $("importFile").value = "";
      activeGroup = "all";
      render();
      $("backupDialog").close();
      toast("بازیابی با موفقیت انجام شد.", "success");
    } catch (error) {
      if (importedBackgroundId) await BackgroundManager.remove(importedBackgroundId).catch(() => {});
      toast("بازیابی ناموفق بود: " + error.message, "error");
    } finally {
      button.disabled = false;
    }
  };
  document.querySelectorAll("[data-close]").forEach((b) => {
    b.onclick = () => {
      if (b.dataset.close === "globalSettingsDialog") cancelGlobalSettings();
      else $(b.dataset.close).close();
    };
  });
  applyTheme();
  applyWidgetSettings();
  render();
}
document.addEventListener("DOMContentLoaded", () =>
  init().catch((e) => toast("خطا در راه‌اندازی: " + e.message)),
);
