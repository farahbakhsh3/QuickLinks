const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm"),root=path.resolve(__dirname,"..");
function load(file,name,extra={}){const src=fs.readFileSync(path.join(root,file),"utf8"),ctx={console,URL,URLSearchParams,Blob,TextDecoder,TextEncoder,Date,Intl,Number,String,Array,Object,Map,Set,Error,AbortController,setTimeout,clearTimeout,...extra};vm.runInNewContext(src+"\n;globalThis.__result="+name+";",ctx);return ctx.__result;}
function jsonResponse(data,headers={}){const bytes=new TextEncoder().encode(JSON.stringify(data));let sent=false;return{ok:true,headers:{get:name=>headers[name.toLowerCase()]??null},body:{getReader:()=>({async read(){if(sent)return{done:true};sent=true;return{done:false,value:bytes};},async cancel(){},releaseLock(){}})}};}
test("WeatherApi maps WMO codes to Persian descriptions",()=>{const a=load("js/weather/weather-api.js","WeatherApi");assert.deepEqual(JSON.parse(JSON.stringify(a.describeCode(0))),["آسمان صاف","☀️"]);assert.equal(a.describeCode(61)[0],"باران خفیف");assert.equal(a.describeCode(999)[0],"وضعیت نامشخص");});
test("WeatherApi searches cities and filters invalid coordinates",async()=>{let url="";const a=load("js/weather/weather-api.js","WeatherApi",{fetch:async u=>{url=String(u);return jsonResponse({results:[{id:1,name:"Kassel",admin1:"Hesse",country:"Germany",latitude:51.31,longitude:9.49,timezone:"Europe/Berlin"},{name:"Bad",latitude:100,longitude:0}]});}});const r=await a.searchLocations("Kassel");assert.match(url,/geocoding-api\.open-meteo\.com/);assert.equal(r.length,1);assert.equal(r[0].name,"Kassel");});
test("WeatherApi normalizes current, hourly and five-day forecast data",async()=>{let url="";const a=load("js/weather/weather-api.js","WeatherApi",{fetch:async u=>{url=String(u);return jsonResponse({current:{time:"2026-12-14T10:00",temperature_2m:8,relative_humidity_2m:72,apparent_temperature:6,is_day:1,precipitation:0,weather_code:2,wind_speed_10m:14},hourly:{time:["2026-12-14T10:00","2026-12-14T11:00","2026-12-14T12:00","2026-12-14T13:00","2026-12-14T14:00"],temperature_2m:[8,9,9,7,6],precipitation_probability:[20,10,15,40,50],weather_code:[2,2,3,61,61]},daily:{time:["2026-12-14","2026-12-15","2026-12-16","2026-12-17","2026-12-18","2026-12-19"],weather_code:[2,3,61,0,71,0],temperature_2m_max:[9,8,7,10,2,4],temperature_2m_min:[3,2,1,4,-1,0],precipitation_probability_max:[20,30,80,0,60,0]}});}});const d=await a.fetchForecast({id:1,name:"Kassel",country:"Germany",latitude:51.31,longitude:9.49,timezone:"Europe/Berlin"},{temperatureUnit:"celsius",windSpeedUnit:"kmh"});assert.match(url,/forecast_days=5/);assert.equal(d.current.temperature,8);assert.equal(d.current.precipitationProbability,20);assert.equal(d.hourly.length,4);assert.equal(d.daily.length,5);assert.equal(d.daily[2].temperatureMax,7);});
test("WeatherApi rejects invalid coordinates and incomplete responses",async()=>{const a=load("js/weather/weather-api.js","WeatherApi",{fetch:async()=>jsonResponse({current:{}})});await assert.rejects(()=>a.fetchForecast({latitude:100,longitude:0}),/موقعیت/);await assert.rejects(()=>a.fetchForecast({latitude:0,longitude:0}),/کامل یا معتبر/);});
test("WeatherCache stores and clears local forecast data",async()=>{const store={},c=load("js/weather/weather-cache.js","WeatherCache",{chrome:{storage:{local:{async get(k){return k in store?{[k]:store[k]}:{};},async set(v){Object.assign(store,v);},async remove(k){delete store[k];}}}}}),record={key:"Kassel|celsius",data:{fetchedAt:123}};assert.equal(await c.save(record),true);assert.deepEqual(JSON.parse(JSON.stringify(await c.load())),record);await c.clear();assert.equal(await c.load(),null);});
test("Weather preferences survive StorageService normalization",()=>{const s=load("js/storage.js","StorageService"),w={enabled:false,location:{name:"Kassel",latitude:51.31,longitude:9.49},temperatureUnit:"fahrenheit"};const d=s.normalize({settings:{theme:"dark",weather:w}});assert.deepEqual(JSON.parse(JSON.stringify(d.settings.weather)),w);});
test("Weather UI is in the side rail and exposes accessible settings",()=>{const h=fs.readFileSync(path.join(root,"newtab.html"),"utf8"),c=fs.readFileSync(path.join(root,"newtab.css"),"utf8"),a=fs.readFileSync(path.join(root,"js/app/controllers/widget-lifecycle-controller.js"),"utf8"),m=JSON.parse(fs.readFileSync(path.join(root,"manifest.json"),"utf8")),i=h.indexOf('<aside class="widget-rail"'),w=h.indexOf('id="weatherWidget"'),z=h.indexOf("</aside>",i);assert.ok(i>=0&&w>i&&w<z);assert.match(h,/id="weatherCitySearch" type="search"/);assert.match(h,/id="weatherTemperatureUnit"/);assert.match(h,/id="weatherWindUnit"/);assert.match(h,/id="weatherWidgetSettingsPanel"/);assert.doesNotMatch(h,/id="weatherSettingsDialog"/);assert.match(h,/id="weatherSettingsBtn"/);assert.match(c,/\.weather-widget\[hidden\]/);assert.match(c,/\.weather-hourly/);assert.match(a,/this\.weatherWidget\?\.init/);assert.ok(!m.permissions.includes("geolocation"));assert.match(h,/js\/weather\/weather-api\.js[\s\S]*js\/weather\/weather-widget\.js[\s\S]*newtab\.js/);});
test("Weather rendering avoids injecting API text as HTML",()=>{const s=fs.readFileSync(path.join(root,"js/weather/weather-widget.js"),"utf8");assert.match(s,/textContent/);assert.doesNotMatch(s,/innerHTML/);assert.match(s,/TTL=1800000/);});

test("WeatherApi rejects streamed responses above its one-megabyte limit",async()=>{
 let cancelled=0;
 const a=load("js/weather/weather-api.js","WeatherApi",{fetch:async()=>({ok:true,headers:{get:()=>null},body:{getReader:()=>({async read(){return{done:false,value:new Uint8Array(1024*1024+1)};},async cancel(){cancelled++;},releaseLock(){}})}})});
 await assert.rejects(()=>a.requestJson("https://weather.example/data"),/Weather response too large/);
 assert.equal(cancelled,1);
});
test("WeatherApi rejects invalid JSON and declared oversized responses",async()=>{
 const invalid=load("js/weather/weather-api.js","WeatherApi",{fetch:async()=>({ok:true,headers:{get:()=>null},body:{getReader:()=>{let sent=false;return{async read(){if(sent)return{done:true};sent=true;return{done:false,value:new TextEncoder().encode("{")};},async cancel(){},releaseLock(){}};}}})});
 await assert.rejects(()=>invalid.requestJson("https://weather.example/data"),/invalid JSON/);
 const oversized=load("js/weather/weather-api.js","WeatherApi",{fetch:async()=>({ok:true,headers:{get:()=> "1048577"},body:{getReader:()=>{throw new Error("reader should not be opened");}}})});
 await assert.rejects(()=>oversized.requestJson("https://weather.example/data"),/Weather response too large/);
});
test("WeatherApi translates aborted requests into a timeout error",async()=>{
 const a=load("js/weather/weather-api.js","WeatherApi",{setTimeout(callback){callback();return 1;},clearTimeout(){},fetch:async(_url,options)=>{assert.equal(options.signal.aborted,true);const error=new Error("aborted");error.name="AbortError";throw error;}});
 await assert.rejects(()=>a.requestJson("https://weather.example/data"),/بیش از زمان مجاز/);
});

test("Weather startup refresh survives reapplying unchanged settings",async()=>{
 let resolveCache,fetchCalls=0;
 const nodes=new Map();
 const makeNode=()=>({children:[],classList:{add(){},remove(){}},addEventListener(){},setAttribute(){},replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},querySelectorAll(){return[];}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},createElement(){return makeNode();}};
 const settings={enabled:true,location:{id:1,name:"Kassel",country:"Germany",latitude:51.31,longitude:9.49},temperatureUnit:"celsius",windSpeedUnit:"kmh"};
 const forecast={location:{name:"Kassel",country:"Germany"},current:{temperature:8,apparentTemperature:6,humidity:72,precipitationProbability:20,windSpeed:14,weatherCode:2},hourly:[],daily:[],fetchedAt:Date.now()};
 const widget=load("js/weather/weather-widget.js","WeatherWidget",{document,WeatherApi:{describeCode:()=>["نیمه‌ابری","⛅"],async fetchForecast(){fetchCalls++;return forecast;}},WeatherCache:{load:()=>new Promise(resolve=>{resolveCache=resolve;}),async save(){return true;}}});
 widget.init({getSettings:()=>settings});
 widget.applySettings({...settings,location:{...settings.location}});
 resolveCache(null);
 await new Promise(resolve=>setTimeout(resolve,0));
 assert.equal(fetchCalls,1,"unchanged settings must not invalidate the startup request");
 assert.ok(nodes.get("weatherContent").children.length>0,"the forecast must render without a manual refresh");
});


test("WeatherApi enforces its timeout when response streaming never completes",async()=>{
  const a=load("js/weather/weather-api.js","WeatherApi",{
    fetch:async()=>({ok:true,headers:{get:()=>null},body:{getReader:()=>({read:()=>new Promise(()=>{}),releaseLock(){}})}}),
    setTimeout:(callback)=>global.setTimeout(callback,0),
    clearTimeout:global.clearTimeout,
  });
  await assert.rejects(a.searchLocations("Kassel"),/درخواست هواشناسی بیش از زمان مجاز طول کشید/);
});


test("Weather city search remains active when settings preview reapplies widget settings",async()=>{
 let resolveSearch,searchCalls=0;
 const nodes=new Map();
 const makeNode=()=>({children:[],value:"",disabled:false,textContent:"",className:"",hidden:false,classList:{add(){},remove(){},toggle(){}},addEventListener(){},setAttribute(){},replaceChildren(...items){this.children=items;},append(...items){this.children.push(...items);},querySelectorAll(){return[];}});
 const document={getElementById(id){if(!nodes.has(id))nodes.set(id,makeNode());return nodes.get(id);},createElement(){return makeNode();}};
 const settings={enabled:true,location:null,temperatureUnit:"celsius",windSpeedUnit:"kmh"};
 const widget=load("js/weather/weather-widget.js","WeatherWidget",{
  document,
  WeatherApi:{describeCode:()=>["نیمه‌ابری","⛅"],searchLocations(query){searchCalls++;assert.equal(query,"Kassel");return new Promise(resolve=>{resolveSearch=resolve;});}},
  WeatherCache:{async load(){return null;},async save(){return true;}}
 });
 widget.init({getSettings:()=>settings});
 widget.openSettings(settings);
 nodes.get("weatherCitySearch").value="Kassel";
 const pendingSearch=nodes.get("weatherSearchBtn").onclick();
 await Promise.resolve();
 assert.equal(searchCalls,1,"the city lookup must have started");
 widget.applySettings({...settings});
 resolveSearch([{id:1,name:"Kassel",admin1:"Hesse",country:"Germany",latitude:51.31,longitude:9.49,timezone:"Europe/Berlin"}]);
 await pendingSearch;
 assert.equal(nodes.get("weatherLocationResults").children.length,1,"the result must render after an unrelated settings preview");
 assert.equal(nodes.get("weatherSearchBtn").disabled,false,"the search button must leave its loading state");
 assert.equal(nodes.get("weatherSettingsStatus").textContent,"شهر موردنظر را انتخاب کنید.");
});
