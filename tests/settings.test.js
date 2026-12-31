const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
function loadSettingsManager(){const source=fs.readFileSync(path.join(root,"js/settings-manager.js"),"utf8");const context={Object,Boolean,String};vm.runInNewContext(source,context);return context.SettingsManager;}
function luminance(hex){const values=hex.slice(1).match(/.{2}/g).map(part=>parseInt(part,16)/255);const linear=values.map(value=>value<=0.04045?value/12.92:((value+0.055)/1.055)**2.4);return 0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2];}
function contrast(a,b){const values=[luminance(a),luminance(b)].sort((x,y)=>y-x);return(values[0]+0.05)/(values[1]+0.05);}
test("SettingsManager preserves legacy settings and supplies safe defaults",()=>{const m=loadSettingsManager(),s=m.normalize({theme:"dark",weather:{enabled:false,temperatureUnit:"celsius"}});assert.equal(s.theme,"dark");assert.equal(s.accent,"blue");assert.equal(s.widgets.clock.enabled,true);assert.equal(s.widgets.calendar.showDetails,true);assert.equal(s.widgets.weather.enabled,false);assert.equal(s.weather.temperatureUnit,"celsius");});
test("SettingsManager normalizes invalid values and supports all theme modes",()=>{const m=loadSettingsManager(),s=m.normalize({theme:"unknown",accent:"not-a-color",widgets:{clock:{enabled:false,hourCycle:"h12"},calendar:{showDetails:false},weather:{enabled:true}}});assert.equal(s.theme,"dark");assert.equal(s.accent,"blue");assert.equal(s.widgets.clock.enabled,false);assert.equal(s.widgets.clock.hourCycle,"h12");assert.equal(s.widgets.calendar.showDetails,false);assert.equal(s.weather.enabled,true);assert.equal(m.resolveTheme("system",true),"dark");assert.equal(m.resolveTheme("system",false),"light");assert.equal(m.resolveTheme("light",true),"light");});
test("SettingsManager applies semantic theme and accessible accent tokens",()=>{const m=loadSettingsManager(),values={},root={dataset:{},style:{setProperty(k,v){values[k]=v;}}};m.apply({theme:"system",accent:"green"},root,true);assert.equal(root.dataset.theme,"dark");assert.equal(root.dataset.themeMode,"system");assert.equal(values["--accent"],"#34D399");assert.equal(values["--on-accent"],"#10131b");assert.equal(values["--accent-soft"],"#34D39922");});
test("All accent presets meet WCAG AA contrast for their button foregrounds",()=>{const m=loadSettingsManager();for(const a of Object.values(m.ACCENTS)){assert.ok(contrast(a.light,"#ffffff")>=4.5,a.label+" light contrast");assert.ok(contrast(a.dark,"#10131b")>=4.5,a.label+" dark contrast");}});
test("Global settings UI exposes theme, accent and independent widget controls",()=>{
  const html=fs.readFileSync(path.join(root,"newtab.html"),"utf8"),controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8"),css=fs.readFileSync(path.join(root,"newtab.css"),"utf8");
  assert.match(html,/id="settingsBtn"/);assert.match(html,/id="globalSettingsDialog"/);assert.match(html,/id="settingsTheme"/);assert.match(html,/value="system"/);assert.match(html,/data-accent="blue"/);assert.match(html,/id="widgetSettingsList"/);assert.match(html,/id="clockWidgetSettingsPanel"/);assert.match(html,/id="calendarWidgetSettingsPanel"/);assert.match(html,/id="weatherWidgetSettingsPanel"/);
  assert.match(controller,/this\.widgetSettingsRegistry\.list\(\)/);assert.match(controller,/this\.settingsManager\.apply/);assert.match(controller,/async save\(\)/);assert.match(css,/\.settings-dialog/);
});
test("Clock and calendar widget settings are wired to their renderers",()=>{const clock=fs.readFileSync(path.join(root,"js/calendar/clock-manager.js"),"utf8"),calendar=fs.readFileSync(path.join(root,"js/calendar/calendar-widget.js"),"utf8"),js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");assert.match(clock,/showSeconds/);assert.match(clock,/hourCycle/);assert.match(calendar,/showDetails/);assert.match(calendar,/clockStop\?\.refresh\?\.\(\)/);const registry=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8");assert.match(registry,/CalendarWidget\?\.refreshSettings/);assert.match(registry,/WeatherWidget\?\.applySettings/);});

test("Modified application scripts are syntactically valid JavaScript",()=>{
  for(const file of ["newtab.js","js/app/controllers/settings-controller.js","js/background-manager.js","js/settings-manager.js","js/calendar/clock-manager.js","js/calendar/calendar-widget.js","js/weather/weather-widget.js","js/backup-manager.js"]){
    const source=fs.readFileSync(path.join(root,file),"utf8");
    assert.doesNotThrow(()=>new vm.Script(source),file+" syntax");
  }
});
test("Backup restore accepts System theme and preserves version 2 settings",()=>{
  const source=fs.readFileSync(path.join(root,"js/backup-manager.js"),"utf8");
  const context={StorageService:{normalize:value=>value},URL};
  vm.runInNewContext(source+";globalThis.__backup=BackupManager;",context);
  const result=context.__backup.validate({format:"QuickLinksBackup",version:1,data:{
    links:[],groups:[{id:"general",name:"General"}],
    settings:{theme:"system",accent:"rose",widgets:{clock:{enabled:false}}}
  }});
  assert.equal(result.data.settings.theme,"system");
  assert.equal(result.data.settings.accent,"rose");
  assert.equal(result.data.settings.widgets.clock.enabled,false);
});

test("Application feedback avoids blocking browser alert, confirm, and prompt calls",()=>{
  const js=fs.readFileSync(path.join(root,"js/app/controllers/dashboard-controller.js"),"utf8");
  const groups=fs.readFileSync(path.join(root,"js/app/controllers/groups-controller.js"),"utf8");
  const backup=fs.readFileSync(path.join(root,"js/app/controllers/backup-controller.js"),"utf8");
  const feedback=fs.readFileSync(path.join(root,"js/app/feedback-controller.js"),"utf8");
  const weather=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8");
  assert.doesNotMatch(js,/\b(?:alert|confirm|prompt)\s*\(/);
  assert.doesNotMatch(feedback,/\b(?:alert|confirm|prompt)\s*\(/);
  assert.doesNotMatch(weather,/\b(?:alert|confirm|prompt)\s*\(/);
  assert.match(js,/this\.toast = \(message, type = "info", undo = null\) => this\.feedback\.toast/);
  assert.match(feedback,/getElementById\("appFeedback"\)/);
  assert.match(groups,/groupEditor/);
  assert.match(backup,/backupImportConfirm/);
  assert.doesNotMatch(js,/linkDeleteConfirm|groupConfirmPanel|confirmDeleteLinkBtn|confirmDeleteGroupBtn/);
});
test("Settings success feedback remains visible inside each settings surface",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  const weather=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8");
  assert.match(controller,/تنظیمات با موفقیت ذخیره شد/);
  assert.match(controller,/تنظیمات با موفقیت ذخیره شد/);
  assert.match(weather,/weatherSettingsStatus/);
  assert.doesNotMatch(weather,/showModal\(/);
});

test("SettingsManager binds checkbox input and select change events without replacing native state",()=>{
  const manager=loadSettingsManager();
  function control(type,initial){
    const listeners={};
    return {
      type,
      ...(type==="checkbox"?{checked:initial}:{value:initial}),
      addEventListener(name,handler){listeners[name]=handler;},
      dispatch(name){listeners[name]?.();},
      listeners,
    };
  }
  const checkbox=control("checkbox",false);
  const select=control("select","dark");
  let checkboxValue=null,selectValue=null;
  assert.equal(manager.bindControl(checkbox,value=>{checkboxValue=value;}),"input");
  assert.equal(manager.bindControl(select,value=>{selectValue=value;}),"change");
  checkbox.checked=true;
  checkbox.dispatch("input");
  select.value="light";
  select.dispatch("change");
  assert.equal(checkboxValue,true);
  assert.equal(selectValue,"light");
  assert.equal(checkbox.checked,true);
});
test("Settings preview does not re-render checkbox controls after each input event",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  const preview=controller.match(/applyPreview\(\)\s*\{([\s\S]*?)\n    \}/)?.[1]||"";
  assert.match(controller,/this\.widgetSettingsRegistry\.bindControls\(/);assert.match(controller,/this\.settingsManager\.bindControl\(/);assert.match(controller,/data-widget-enabled/);assert.match(controller,/data-open-widget-settings/);
  assert.doesNotMatch(preview,/renderDialog\(/);assert.match(preview,/renderAccentSelection\(\)/);
});
test("Widget Settings Registry declares independent settings panels for all dashboard widgets",()=>{
  const source=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8"),context={Object};
  vm.runInNewContext(source,context);
  const widgets=context.WidgetSettingsRegistry.list();
  assert.deepEqual(Array.from(widgets,widget=>widget.id),["googleSearch","clock","calendar","weather"]);
  assert.equal(new Set(widgets.map(widget=>widget.settingsPanelId)).size,widgets.length);
  for(const widget of widgets){assert.ok(widget.title);assert.ok(widget.enabledPath.length>=2);assert.ok(widget.settingsPanelId.endsWith("WidgetSettingsPanel"));}
});
test("Global Settings uses one dialog and keeps widget settings inside its own view",()=>{
  const html=fs.readFileSync(path.join(root,"newtab.html"),"utf8"),js=fs.readFileSync(path.join(root,"js/app/controllers/dashboard-controller.js"),"utf8"),controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  assert.match(html,/id="globalSettingsDialog"/);assert.doesNotMatch(html,/id="weatherSettingsDialog"/);assert.match(html,/id="widgetSettingsList"/);
  for(const id of ["googleSearch","clock","calendar","weather"])assert.match(html,new RegExp('id="'+id+'WidgetSettingsPanel"'));
  assert.match(controller,/showWidgetSettings\(widgetId\)/);assert.match(controller,/open\(widgetId = null\)/);assert.match(controller,/this\.widgetSettingsRegistry\.openSettings\(this\.#draft, widgetId/);
  assert.match(js,/new global\.QuickLinksSettingsController/);assert.doesNotMatch(controller,/this\.#draft&&!await this\.save\(\)/);
});
test("All dashboard widgets expose an accessible shared settings gear",()=>{
  const html=fs.readFileSync(path.join(root,"newtab.html"),"utf8"),controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  for(const id of ["clockSettingsBtn","calendarSettingsBtn","weatherSettingsBtn"]){assert.match(html,new RegExp('id="'+id+'"[^>]*class="[^"]*widget-settings-btn'));assert.match(html,new RegExp('id="'+id+'"[^>]*aria-label="تنظیمات'));}
  assert.match(controller,/this\.\$\("clockSettingsBtn"\)[\s\S]*?this\.open\("clock"\)/);assert.match(controller,/this\.\$\("calendarSettingsBtn"\)[\s\S]*?this\.open\("calendar"\)/);
});
test("Weather settings editor collects a draft without opening or persisting a second dialog",()=>{
  const source=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8"),html=fs.readFileSync(path.join(root,"newtab.html"),"utf8");
  assert.match(source,/function openSettings\(draft=settings,onChange=\(\)=>\{\}\)/);assert.match(source,/function collectSettings\(\)/);assert.match(source,/function applySettings\(next\)/);
  assert.doesNotMatch(source,/weatherSettingsDialog/);assert.doesNotMatch(source,/function persist\(/);
  assert.match(source,/if\(editingSettings\)editingSettings\.enabled=nextEnabled/);
  assert.match(html,/id="weatherWidgetSettingsPanel"/);assert.match(html,/id="settingsSaveBtn"/);assert.doesNotMatch(html,/id="weatherSaveBtn"/);
});
test("Weather settings editor returns edited measurement units and keeps the selected city in its draft",()=>{
  const source=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8"),elements=new Map(),listeners={};
  const ids=["weatherTemperatureUnit","weatherWindUnit","weatherCitySearch","weatherLocationResults","weatherSelectedLocation","weatherSettingsStatus","weatherWidget","weatherCityName","weatherContent","weatherSettingsBtn","weatherRefreshBtn","weatherSearchBtn"];
  for(const id of ids)elements.set(id,{value:"",textContent:"",className:"",hidden:false,replaceChildren(){},addEventListener(type,handler){listeners[id+":"+type]=handler;},setAttribute(){},append(){}});
  const context={document:{getElementById:id=>elements.get(id)||null,createElement:()=>({className:"",textContent:"",append(){},setAttribute(){}})},Intl,Date,URL,AbortController,setTimeout,clearTimeout};
  vm.runInNewContext(source,context);
  const location={id:12,name:"Tehran",latitude:35.7,longitude:51.4,country:"Iran"};
  const draft={enabled:false,location,temperatureUnit:"celsius",windSpeedUnit:"kmh"};
  let changed=null;
  context.WeatherWidget.init({getSettings:()=>draft});
  context.WeatherWidget.openSettings(draft,value=>{changed=value;});
  elements.get("weatherTemperatureUnit").value="fahrenheit";
  listeners["weatherTemperatureUnit:change"]();
  const collected=context.WeatherWidget.collectSettings();
  assert.equal(collected.temperatureUnit,"fahrenheit");
  assert.equal(changed.temperatureUnit,"fahrenheit");
  assert.equal(collected.location.name,"Tehran");
  assert.equal(collected.windSpeedUnit,"kmh");
});
test("Weather settings collection reads the draft, not uninitialized or stale form controls",()=>{
  const source=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8"),elements=new Map(),listeners={};
  const ids=["weatherTemperatureUnit","weatherWindUnit","weatherCitySearch","weatherLocationResults","weatherSelectedLocation","weatherSettingsStatus","weatherWidget","weatherCityName","weatherContent","weatherSettingsBtn","weatherRefreshBtn","weatherSearchBtn"];
  for(const id of ids)elements.set(id,{value:"",textContent:"",className:"",hidden:false,replaceChildren(){},addEventListener(type,handler){listeners[id+":"+type]=handler;},setAttribute(){},append(){}});
  const context={document:{getElementById:id=>elements.get(id)||null,createElement:()=>({className:"",textContent:"",append(){},setAttribute(){}})},Intl,Date,URL,AbortController,setTimeout,clearTimeout};
  vm.runInNewContext(source,context);
  const location={id:12,name:"Tehran",latitude:35.7,longitude:51.4,country:"Iran"};
  const initial={enabled:false,location,temperatureUnit:"fahrenheit",windSpeedUnit:"mph"};
  let changed=null;
  context.WeatherWidget.init({getSettings:()=>initial});
  context.WeatherWidget.openSettings(initial,value=>{changed=value;});
  // A form that has not emitted an input event must not overwrite the current draft.
  elements.get("weatherTemperatureUnit").value="celsius";
  assert.equal(context.WeatherWidget.collectSettings().temperatureUnit,"fahrenheit");
  // A real change event updates the draft through the form-input path.
  elements.get("weatherTemperatureUnit").value="celsius";
  listeners["weatherTemperatureUnit:change"]();
  assert.equal(changed.temperatureUnit,"celsius");
  assert.equal(context.WeatherWidget.collectSettings().temperatureUnit,"celsius");
  // Restore must replace the module state and its draft, not only the visible checkbox.
  context.WeatherWidget.applySettings(initial);
  assert.equal(context.WeatherWidget.collectSettings().temperatureUnit,"fahrenheit");
  assert.equal(context.WeatherWidget.collectSettings().windSpeedUnit,"mph");
  assert.equal(context.WeatherWidget.collectSettings().location.name,"Tehran");
});
test("Global Settings saves the shared weather draft and restores complete weather settings on cancel",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  const save=controller.match(/async save\(\)\s*\{([\s\S]*?)\n    async selectBackgroundFile/)?.[1]||"";
  const cancel=controller.match(/cancel\(\)\s*\{([\s\S]*?)\n    async save/)?.[1]||"";
  const apply=controller.match(/applyWidgetSettings\(settings = this\.currentSettings\(\), restore = false\)\s*\{([\s\S]*?)\n    \}/)?.[1]||"";
  assert.doesNotMatch(save,/WeatherWidget\.collectSettings\(/);assert.match(save,/this\.settingsManager\.normalize\(this\.#draft\)/);
  assert.match(cancel,/this\.currentSettings\(\)/);assert.match(cancel,/this\.applyWidgetSettings\(saved, true\)/);
  assert.match(apply,/restore\s*\?\s*this\.widgetSettingsRegistry\.restoreSettings\s*:\s*this\.widgetSettingsRegistry\.applySettings/);
});
test("Widget Settings Registry exposes the shared lifecycle contract for every widget",()=>{
  const source=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8"),context={};
  vm.runInNewContext(source,context);
  const registry=context.WidgetSettingsRegistry,widgets=registry.list();
  for(const widget of widgets){
    for(const method of ["getDefaults","normalizeSettings","renderSettings","bindControls","openSettings","applySettings","restoreSettings"])assert.equal(typeof widget[method],"function",widget.id+"."+method);
    assert.ok(widget.settingsPath.length>=1);assert.ok(widget.enabledPath.length>=2);
  }
  const normalized=registry.normalizeSettings({widgets:{clock:{showSeconds:false},calendar:{showDetails:false}},weather:{enabled:false,temperatureUnit:"invalid",windSpeedUnit:"invalid"}});
  assert.equal(normalized.widgets.clock.showSeconds,false);assert.equal(normalized.widgets.calendar.showDetails,false);
  assert.equal(normalized.weather.temperatureUnit,"celsius");assert.equal(normalized.weather.windSpeedUnit,"kmh");
  assert.equal(normalized.widgets.weather.enabled,false);registry.setEnabled(normalized,"weather",true);
  assert.equal(normalized.weather.enabled,true);assert.equal(normalized.widgets.weather.enabled,true);
});
test("SettingsManager delegates widget-specific normalization to the registry contract",()=>{
  const source=fs.readFileSync(path.join(root,"js/settings-manager.js"),"utf8"),registrySource=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8"),context={};
  vm.runInNewContext(registrySource,context);vm.runInNewContext(source,context);
  const normalized=context.SettingsManager.normalize({weather:{temperatureUnit:"invalid",windSpeedUnit:"mph"}});
  assert.equal(normalized.weather.temperatureUnit,"celsius");assert.equal(normalized.weather.windSpeedUnit,"mph");
});
test("Settings coordinator delegates widget rendering, binding, application and restoration to the registry",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  assert.match(controller,/this\.widgetSettingsRegistry\.renderSettings\(this\.#draft\)/);assert.match(controller,/this\.widgetSettingsRegistry\.bindControls\(/);
  assert.match(controller,/this\.widgetSettingsRegistry\.openSettings\(this\.#draft, widgetId/);assert.match(controller,/this\.widgetSettingsRegistry\.restoreSettings/);assert.match(controller,/this\.applyWidgetSettings\(saved, true\)/);
  assert.doesNotMatch(controller,/if\(widgetId==="weather"\)/);
});
test("Weather canonical enabled state takes precedence over its legacy mirror",()=>{
  const registrySource=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8"),managerSource=fs.readFileSync(path.join(root,"js/settings-manager.js"),"utf8"),context={};
  vm.runInNewContext(registrySource,context);vm.runInNewContext(managerSource,context);
  const normalized=context.SettingsManager.normalize({weather:{enabled:false},widgets:{weather:{enabled:true}}});
  assert.equal(normalized.weather.enabled,false);
  assert.equal(normalized.widgets.weather.enabled,false);
  const enabled=context.SettingsManager.normalize({widgets:{weather:{enabled:false}}});
  assert.equal(enabled.weather.enabled,false);
  assert.equal(enabled.widgets.weather.enabled,false);
});
test("Manifest and package metadata identify the same 5.3.10 source version",()=>{
  const manifest=JSON.parse(fs.readFileSync(path.join(root,"manifest.json"),"utf8")),pkg=JSON.parse(fs.readFileSync(path.join(root,"package.json"),"utf8"));
  assert.equal(manifest.version,"5.3.10");assert.equal(pkg.version,"5.3.10");
});

test("Global Settings locks the dialog during async persistence and always unlocks it",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  const lock=controller.match(/lockDialog\(\)\s*\{([\s\S]*?)\n    \}/)?.[1]||"";
  const save=controller.match(/async save\(\)\s*\{([\s\S]*?)\n    async selectBackgroundFile/)?.[1]||"";
  assert.match(lock,/dialog\.inert = true/);assert.match(lock,/aria-busy/);
  assert.match(save,/this\.lockDialog\(\)/);assert.match(save,/finally\s*\{/);assert.match(save,/unlock\(\)/);
});
test("Weather city search ignores stale results after the query changes",async()=>{
  const source=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8"),elements=new Map(),pending={};
  class Node{
    constructor(tag="div"){this.tagName=tag;this.children=[];this.listeners={};this.classList={add(){},remove(){}};this.value="";this.textContent="";this.disabled=false;this.hidden=false;}
    addEventListener(type,handler){this.listeners[type]=handler;}
    replaceChildren(...nodes){this.children=[...nodes];}
    append(...nodes){this.children.push(...nodes);}
    querySelectorAll(selector){return selector==="button"?this.children.filter(node=>node.tagName==="button"):[];}
    setAttribute(){}
  }
  const ids=["weatherTemperatureUnit","weatherWindUnit","weatherCitySearch","weatherLocationResults","weatherSelectedLocation","weatherSettingsStatus","weatherWidget","weatherCityName","weatherContent","weatherSettingsBtn","weatherRefreshBtn","weatherSearchBtn"];
  for(const id of ids)elements.set(id,new Node(id==="weatherSearchBtn"?"button":"div"));
  const context={document:{getElementById:id=>elements.get(id)||null,createElement:tag=>new Node(tag)},Intl,Date,URL,AbortController,setTimeout,clearTimeout,WeatherApi:{searchLocations:q=>new Promise(resolve=>{pending[q]=resolve;})}};
  vm.runInNewContext(source,context);
  context.WeatherWidget.init({getSettings:()=>({enabled:false,location:null,temperatureUnit:"celsius",windSpeedUnit:"kmh"})});
  const input=elements.get("weatherCitySearch"),button=elements.get("weatherSearchBtn"),results=elements.get("weatherLocationResults");
  input.value="Old";const oldRequest=button.onclick();
  input.value="New";input.listeners.input();const newRequest=button.onclick();
  pending.New([{name:"New City",country:"Example"}]);await newRequest;
  assert.equal(results.children.length,1);assert.match(results.children[0].textContent,/New City/);
  pending.Old([{name:"Old City",country:"Example"}]);await oldRequest;
  assert.equal(results.children.length,1);assert.match(results.children[0].textContent,/New City/);
});

test("Widget Settings Registry rejects malformed Weather locations during normalization",()=>{
  const source=fs.readFileSync(path.join(root,"js/widget-settings-registry.js"),"utf8"),context={};
  vm.runInNewContext(source,context);
  const valid={name:" Tehran ",latitude:35.7,longitude:51.4},invalid={name:"Bad",latitude:120,longitude:0};
  const normalized=context.WidgetSettingsRegistry.normalizeSettings({weather:{location:valid}});
  assert.equal(normalized.weather.location.name,"Tehran");
  assert.equal(context.WidgetSettingsRegistry.normalizeSettings({weather:{location:invalid}}).weather.location,null);
});

test("Widget enablement status text reflects the current checkbox state",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  assert.match(controller,/state\.textContent = checkbox\.checked \? "فعال" : "غیرفعال"/);
  assert.match(controller,/state\.textContent = control\.checked \? "فعال" : "غیرفعال"/);
});
test("Weather gear uses the same dimensions as other widget settings buttons",()=>{
  const css=fs.readFileSync(path.join(root,"newtab.css"),"utf8");
  assert.match(css,/\.widget-settings-btn\{[^}]*width:30px;height:30px/);
  assert.match(css,/\.weather-actions \.widget-settings-btn\{width:30px;height:30px;flex-basis:30px/);
});

test("Global Settings opens on Appearance and ignores the settings button click event",()=>{
  const controller=fs.readFileSync(path.join(root,"js/app/controllers/settings-controller.js"),"utf8");
  const html=fs.readFileSync(path.join(root,"newtab.html"),"utf8");
  assert.match(controller,/showOverview\(panel = "appearance"\)/);
  assert.match(controller,/backgroundSettingsPanel/);
  assert.match(html,/data-settings-panel="background">پس‌زمینه/);
  assert.match(html,/id="backgroundSettingsPanel"/);
  assert.match(html,/option value="preset">تصویر آماده از کتابخانه/);
  assert.match(html,/id="backgroundPresetCategoryTabs"/);
  assert.match(html,/id="backgroundPresetGallery"/);
  assert.match(controller,/async renderBackgroundPresetGallery\(\)/);
  assert.match(controller,/image\.loading = "lazy"/);
  assert.match(controller,/this\.\$\("settingsBtn"\)\.onclick = \(\) => this\.open\(\)/);
});
