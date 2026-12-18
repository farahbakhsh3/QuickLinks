(function(global){"use strict";
const FORECAST="https://api.open-meteo.com/v1/forecast",GEOCODING="https://geocoding-api.open-meteo.com/v1/search",TIMEOUT=12000,MAX_RESPONSE_BYTES=1024*1024;
const CODES={0:["آسمان صاف","☀️"],1:["عمدتاً صاف","🌤️"],2:["نیمه‌ابری","⛅"],3:["ابری","☁️"],45:["مه‌آلود","🌫️"],48:["مه یخ‌زده","🌫️"],51:["نم‌نم باران","🌦️"],53:["باران ریز","🌦️"],55:["باران ریز شدید","🌧️"],56:["نم‌نم یخ‌زده","🌧️"],57:["باران یخ‌زده","🌧️"],61:["باران خفیف","🌧️"],63:["باران","🌧️"],65:["باران شدید","🌧️"],66:["باران یخ‌زده خفیف","🌧️"],67:["باران یخ‌زده شدید","🌧️"],71:["برف خفیف","🌨️"],73:["برف","🌨️"],75:["برف شدید","❄️"],77:["دانه‌های برف","❄️"],80:["رگبار خفیف","🌦️"],81:["رگبار","🌧️"],82:["رگبار شدید","🌧️"],85:["رگبار برف","🌨️"],86:["رگبار برف شدید","❄️"],95:["رعدوبرق","⛈️"],96:["رعدوبرق و تگرگ","⛈️"],99:["رعدوبرق و تگرگ شدید","⛈️"]};
async function requestJson(url){
const controller=new AbortController();let timer,reader;
const operation=(async()=>{
try{
const r=await fetch(url,{method:"GET",credentials:"omit",cache:"no-store",signal:controller.signal});
if(!r.ok)throw new Error("Weather service returned HTTP "+r.status);
const contentLength=Number(r.headers?.get?.("content-length"));
if(Number.isFinite(contentLength)&&contentLength>MAX_RESPONSE_BYTES)throw new Error("Weather response too large.");
if(!r.body?.getReader)throw new Error("Weather response streaming is unavailable.");
reader=r.body.getReader();const decoder=new TextDecoder();let text="",bytesRead=0;
while(true){const{done,value}=await reader.read();if(done)break;bytesRead+=value.byteLength;if(bytesRead>MAX_RESPONSE_BYTES){await reader.cancel();throw new Error("Weather response too large.");}text+=decoder.decode(value,{stream:true});}
text+=decoder.decode();
try{return JSON.parse(text);}catch{throw new Error("Weather response contains invalid JSON.");}
}finally{if(reader){try{reader.releaseLock();}catch{}}}
})();
try{
return await Promise.race([operation,new Promise((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(new Error("درخواست هواشناسی بیش از زمان مجاز طول کشید."));},TIMEOUT);})]);
}catch(e){if(e?.name==="AbortError")throw new Error("درخواست هواشناسی بیش از زمان مجاز طول کشید.");throw e;}
finally{clearTimeout(timer);}
}
const finite=v=>Number.isFinite(v)?v:null;
function describeCode(code){return CODES[code]||["وضعیت نامشخص","🌡️"];}
async function searchLocations(query){const name=String(query||"").trim();if(name.length<2)return[];const p=new URLSearchParams({name,count:"8",language:"fa",format:"json"}),data=await requestJson(GEOCODING+"?"+p);return(Array.isArray(data?.results)?data.results:[]).filter(x=>x&&typeof x.name==="string"&&Number.isFinite(x.latitude)&&x.latitude>=-90&&x.latitude<=90&&Number.isFinite(x.longitude)&&x.longitude>=-180&&x.longitude<=180).map(x=>({id:finite(x.id),name:x.name.slice(0,100),admin1:typeof x.admin1==="string"?x.admin1.slice(0,100):"",country:typeof x.country==="string"?x.country.slice(0,100):"",latitude:x.latitude,longitude:x.longitude,timezone:typeof x.timezone==="string"?x.timezone:"auto"}));}
async function fetchForecast(location,units={}){if(!location||!Number.isFinite(location.latitude)||location.latitude < -90||location.latitude>90||!Number.isFinite(location.longitude)||location.longitude < -180||location.longitude>180)throw new Error("موقعیت شهر انتخاب‌شده معتبر نیست.");const t=units.temperatureUnit==="fahrenheit"?"fahrenheit":"celsius",w=["kmh","ms","mph","kn"].includes(units.windSpeedUnit)?units.windSpeedUnit:"kmh";const p=new URLSearchParams({latitude:String(location.latitude),longitude:String(location.longitude),current:"temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m",hourly:"temperature_2m,precipitation_probability,weather_code",daily:"weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",forecast_days:"5",timezone:location.timezone||"auto",temperature_unit:t,wind_speed_unit:w});const data=await requestJson(FORECAST+"?"+p),c=data?.current;if(!c||!Number.isFinite(c.temperature_2m))throw new Error("پاسخ سرویس هواشناسی کامل یا معتبر نیست.");const times=Array.isArray(data.hourly?.time)?data.hourly.time:[];let start=times.indexOf(c.time);if(start<0){start=times.findIndex(x=>x>=c.time);if(start<0)start=0;}const hourly=times.slice(start,start+4).map((time,i)=>({time,temperature:finite(data.hourly.temperature_2m?.[start+i]),precipitationProbability:finite(data.hourly.precipitation_probability?.[start+i]),weatherCode:finite(data.hourly.weather_code?.[start+i])}));const daily=(Array.isArray(data.daily?.time)?data.daily.time:[]).slice(0,5).map((date,i)=>({date,weatherCode:finite(data.daily.weather_code?.[i]),temperatureMax:finite(data.daily.temperature_2m_max?.[i]),temperatureMin:finite(data.daily.temperature_2m_min?.[i]),precipitationProbability:finite(data.daily.precipitation_probability_max?.[i])}));return{location:{name:location.name,admin1:location.admin1||"",country:location.country||""},units:{temperatureUnit:t,windSpeedUnit:w},current:{time:c.time||"",temperature:finite(c.temperature_2m),apparentTemperature:finite(c.apparent_temperature),humidity:finite(c.relative_humidity_2m),windSpeed:finite(c.wind_speed_10m),precipitation:finite(c.precipitation),precipitationProbability:finite(data.hourly?.precipitation_probability?.[start]),weatherCode:finite(c.weather_code),isDay:c.is_day===1},hourly,daily,fetchedAt:Date.now()};}
global.WeatherApi={searchLocations,fetchForecast,describeCode,requestJson};
})(globalThis);