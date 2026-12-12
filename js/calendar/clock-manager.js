(function(global){"use strict";
const timeFmt=new Intl.DateTimeFormat("fa-IR-u-nu-arabext",{hour:"2-digit",minute:"2-digit",second:"2-digit",hourCycle:"h23"});
const jalaliFmt=new Intl.DateTimeFormat("fa-IR-u-ca-persian-u-nu-arabext",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
const gregFmt=new Intl.DateTimeFormat("fa-IR-u-ca-gregory-nu-arabext",{weekday:"long",day:"numeric",month:"long",year:"numeric"});
function start(nodes){let timer=null,last="";function render(){const now=new Date();nodes.time.textContent=timeFmt.format(now);const k=[now.getFullYear(),now.getMonth(),now.getDate()].join("-");if(k!==last){nodes.jalali.textContent=jalaliFmt.format(now);nodes.gregorian.textContent=gregFmt.format(now);last=k;}}render();timer=global.setInterval(render,1000);return()=>{if(timer!==null)global.clearInterval(timer);timer=null;};}
global.ClockManager={start};
})(globalThis);