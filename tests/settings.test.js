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
test("Global settings UI exposes theme, accent and independent widget controls",()=>{const html=fs.readFileSync(path.join(root,"newtab.html"),"utf8"),js=fs.readFileSync(path.join(root,"newtab.js"),"utf8"),css=fs.readFileSync(path.join(root,"newtab.css"),"utf8");assert.match(html,/id="settingsBtn"/);assert.match(html,/id="globalSettingsDialog"/);assert.match(html,/id="settingsTheme"/);assert.match(html,/value="system"/);assert.match(html,/data-accent="blue"/);assert.match(html,/id="settingsClockEnabled"/);assert.match(html,/id="settingsCalendarEnabled"/);assert.match(html,/id="settingsWeatherEnabled"/);assert.match(js,/SettingsManager\.apply/);assert.match(js,/async function saveGlobalSettings/);assert.match(css,/\.settings-dialog/);});
test("Clock and calendar widget settings are wired to their renderers",()=>{const clock=fs.readFileSync(path.join(root,"js/calendar/clock-manager.js"),"utf8"),calendar=fs.readFileSync(path.join(root,"js/calendar/calendar-widget.js"),"utf8"),js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");assert.match(clock,/showSeconds/);assert.match(clock,/hourCycle/);assert.match(calendar,/showDetails/);assert.match(js,/CalendarWidget\.refreshSettings/);assert.match(js,/WeatherWidget\.applyEnabled/);});

test("Modified application scripts are syntactically valid JavaScript",()=>{
  for(const file of ["newtab.js","js/settings-manager.js","js/calendar/clock-manager.js","js/calendar/calendar-widget.js","js/weather/weather-widget.js","js/backup-manager.js"]){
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
  const js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");
  const weather=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8");
  assert.doesNotMatch(js,/\b(?:alert|confirm|prompt)\s*\(/);
  assert.doesNotMatch(weather,/\b(?:alert|confirm|prompt)\s*\(/);
  assert.match(js,/function toast\(message, type = "info"\)/);
  assert.match(js,/appFeedback/);
  assert.match(js,/groupEditor/);
  assert.match(js,/backupImportConfirm/);
  assert.match(js,/linkDeleteConfirm/);
});
test("Settings success feedback remains visible inside each settings surface",()=>{
  const js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");
  const weather=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8");
  assert.match(js,/تنظیمات با موفقیت ذخیره شد/);
  assert.match(weather,/تنظیمات آب‌وهوا با موفقیت ذخیره شد/);
  assert.doesNotMatch(weather,/weatherSettingsDialog"\)\.close\(\)/);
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
  const js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");
  const preview=js.match(/function applySettingsPreview\(\)\{([^}]+)\}/)?.[1]||"";
  assert.match(js,/const bindSetting=\(id,update\)=>SettingsManager\.bindControl\(\$\(id\)/);
  assert.match(js,/bindSetting\("settingsClockEnabled"/);
  assert.match(js,/bindSetting\("settingsWeatherEnabled"/);
  assert.doesNotMatch(preview,/renderSettingsDialog\(/);
  assert.match(preview,/renderAccentSelection\(/);
});
