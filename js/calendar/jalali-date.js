(function(global){"use strict";
const fmt=new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn",{year:"numeric",month:"numeric",day:"numeric"});
function parts(date){const p={};for(const x of fmt.formatToParts(date))if(["year","month","day"].includes(x.type))p[x.type]=Number(x.value);if(!p.year||!p.month||!p.day)throw new Error("Persian calendar is unavailable.");return{year:p.year,month:p.month,day:p.day};}
function noon(y,m,d){return new Date(y,m,d,12,0,0,0);}
function toGregorian(y,m,d){if(!Number.isInteger(y)||!Number.isInteger(m)||!Number.isInteger(d)||m<1||m>12||d<1||d>31)throw new RangeError("Invalid Jalali date.");const start=noon(y+621,2,18);for(let i=0;i<380;i++){const c=noon(start.getFullYear(),start.getMonth(),start.getDate()+i),p=parts(c);if(p.year===y&&p.month===m&&p.day===d)return c;if(p.year>y||(p.year===y&&p.month>m))break;}throw new RangeError("Jalali date not found.");}
function monthLength(y,m){const n=m===12?{year:y+1,month:1}:{year:y,month:m+1};return Math.round((toGregorian(n.year,n.month,1)-toGregorian(y,m,1))/86400000);}
function monthGrid(y,m){const first=toGregorian(y,m,1),offset=(first.getDay()+1)%7,start=noon(first.getFullYear(),first.getMonth(),first.getDate()-offset);return Array.from({length:42},(_,i)=>{const date=noon(start.getFullYear(),start.getMonth(),start.getDate()+i),p=parts(date);return{date,...p,weekday:date.getDay(),inMonth:p.year===y&&p.month===m};});}
function key(y,m,d){return[y,String(m).padStart(2,"0"),String(d).padStart(2,"0")].join("-");}
function addMonths(y,m,n){const v=y*12+m-1+n;return{year:Math.floor(v/12),month:((v%12)+12)%12+1};}
global.JalaliDate={parts,toGregorian,monthLength,monthGrid,key,addMonths};
})(globalThis);