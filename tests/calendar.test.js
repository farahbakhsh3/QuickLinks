const test=require("node:test");const assert=require("node:assert/strict");const fs=require("node:fs");const path=require("node:path");const vm=require("node:vm");const root=path.resolve(__dirname,"..");
function load(file,name,extra={}){const src=fs.readFileSync(path.join(root,file),"utf8");const c={...extra,Intl,Date,Array,Number,String,Map,Set,Error,RangeError,RegExp,Math};vm.runInNewContext(src+"\n;globalThis.__result="+name+";",c);return c.__result;}
test("JalaliDate converts Nowruz 1405 and builds a Saturday-first grid",()=>{const j=load("js/calendar/jalali-date.js","JalaliDate");const d=j.toGregorian(1405,1,1);assert.equal(d.getFullYear(),2026);assert.equal(d.getMonth(),2);assert.equal(d.getDate(),21);assert.equal(j.monthLength(1405,1),31);assert.equal(j.monthGrid(1405,1).length,42);assert.equal((j.monthGrid(1405,1)[0].weekday+1)%7,0);});
test("JalaliDate navigates month and year boundaries",()=>{const j=load("js/calendar/jalali-date.js","JalaliDate");assert.deepEqual(JSON.parse(JSON.stringify(j.addMonths(1405,12,1))),{year:1406,month:1});assert.deepEqual(JSON.parse(JSON.stringify(j.addMonths(1405,1,-1))),{year:1404,month:12});});
test("CalendarDataManager validates records and merges same-day events",()=>{const jalali=load("js/calendar/jalali-date.js","JalaliDate"),m=load("js/calendar/calendar-data-manager.js","CalendarDataManager",{JalaliDate:jalali});assert.equal(m.valid({date:"1405-01-01",title:{fa:"نوروز"},isHoliday:true},1405),true);assert.equal(m.valid({date:"1405-13-01",title:{fa:"bad"},isHoliday:true},1405),false);assert.equal(m.valid({date:"1405-01-02",title:"Cached event",isHoliday:false},1405),true);assert.equal(m.valid({date:"1405-07-31",title:"Invalid date",isHoliday:false},1405),false);const x=m.normalize(1405,{dataVersion:"h",items:[{id:"h",date:"1405-01-01",title:{fa:"نوروز"},isHoliday:true}]},{dataVersion:"e",items:[{id:"e",date:"1405-01-01",title:{fa:"رویداد"},isHoliday:false}]});assert.equal(x.items.length,2);});
test("Bundled 1405 dataset contains holiday and observance records",()=>{const d=JSON.parse(fs.readFileSync(path.join(root,"data/calendar/1405.json"),"utf8"));assert.equal(d.year,1405);assert.ok(d.items.length>=200);assert.ok(d.items.some(x=>x.date==="1405-01-01"&&x.isHoliday));assert.ok(d.items.some(x=>x.date==="1405-01-06"&&!x.isHoliday));});

test("ClockManager refresh applies draft settings immediately without waiting for its interval",()=>{
  const source=fs.readFileSync(path.join(root,"js/calendar/clock-manager.js"),"utf8"),formats=[];
  const FakeDateTimeFormat=function(locale,options){formats.push(options||{});this.format=()=>"formatted";};
  const context={Intl:{DateTimeFormat:FakeDateTimeFormat},Date,setInterval:()=>1,clearInterval(){}};
  vm.runInNewContext(source,context);
  const settings={showSeconds:true,hourCycle:"h23"},nodes={time:{textContent:""},jalali:{hidden:false,textContent:""}};
  const stop=context.ClockManager.start(nodes,()=>settings);
  assert.equal(formats.length,2);
  assert.equal(formats[1].second,"2-digit");
  settings.showSeconds=false;settings.hourCycle="h12";
  stop.refresh();
  assert.equal(formats.length,3);
  assert.equal(formats[2].second,undefined);
  assert.equal(formats[2].hourCycle,"h12");
  stop();
});
test("Calendar preview refreshes the clock and reads settings from the active draft",()=>{
  const calendar=fs.readFileSync(path.join(root,"js/calendar/calendar-widget.js"),"utf8"),js=fs.readFileSync(path.join(root,"newtab.js"),"utf8");
  assert.match(calendar,/function refreshSettings\(\)\{clockStop\?\.refresh\?\.\(\);renderMonth\(\);selectedDay\(\);\}/);
  assert.match(js,/getSettings:\(\)=>\s*\(settingsDraft\|\|currentSettings\(\)\)\.widgets\.calendar/);
  assert.match(js,/getClockSettings:\(\)=>\s*\(settingsDraft\|\|currentSettings\(\)\)\.widgets\.clock/);
});

test("CalendarDataManager enforces the streamed response limit without Content-Length", async () => {
  const jalali = load("js/calendar/jalali-date.js", "JalaliDate");
  let cancelled = 0;
  const manager = load("js/calendar/calendar-data-manager.js", "CalendarDataManager", {
    JalaliDate: jalali,
    TextDecoder,
    AbortController,
    setTimeout,
    clearTimeout,
    fetch: async () => ({
      ok: true,
      headers: { get: () => null },
      body: {
        getReader: () => ({
          async read() { return { done: false, value: new Uint8Array(1024 * 1024 + 1) }; },
          async cancel() { cancelled++; },
          releaseLock() {},
        }),
      },
    }),
  });
  await assert.rejects(() => manager.loadYear(1406), /Calendar response too large/);
  assert.ok(cancelled >= 1);
});

test("CalendarDataManager aborts requests that exceed the timeout", async () => {
  const jalali = load("js/calendar/jalali-date.js", "JalaliDate");
  const manager = load("js/calendar/calendar-data-manager.js", "CalendarDataManager", {
    JalaliDate: jalali,
    TextDecoder,
    AbortController,
    setTimeout(callback) { callback(); return 1; },
    clearTimeout() {},
    fetch: async (_url, options) => {
      const error = new Error("aborted");
      error.name = "AbortError";
      if (options.signal.aborted) throw error;
      throw new Error("Expected the request signal to be aborted.");
    },
  });
  await assert.rejects(() => manager.loadYear(1406), /Calendar request timed out/);
});
