(function(global){"use strict";
const MONTHS=["فروردین","اردیبهشت","خرداد","تیر","مرداد","شهریور","مهر","آبان","آذر","دی","بهمن","اسفند"],WEEK=["ش","ی","د","س","چ","پ","ج"];
const digits=v=>String(v).replace(/[0-9]/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]),$=id=>document.getElementById(id);
let year,month,selected,data=null,clockStop=null,sequence=0,getSettings=()=>({}),getClockSettings=()=>({});
function today(){return JalaliDate.parts(new Date());}
function dateKey(p){return JalaliDate.key(p.year,p.month,p.day);}
function eventsFor(key){return(data?.items||[]).filter(x=>x.date===key);}
function weekdays(){$("calendarWeekdays").replaceChildren(...WEEK.map((x,i)=>{const n=document.createElement("span");n.textContent=x;n.title=["شنبه","یکشنبه","دوشنبه","سه‌شنبه","چهارشنبه","پنجشنبه","جمعه"][i];return n;}));}
function selectedDay(){const [y,m,d]=selected.split("-").map(Number),date=JalaliDate.toGregorian(y,m,d),items=eventsFor(selected),root=$("calendarSelectedDay");root.hidden=getSettings().showDetails===false;root.replaceChildren();if(root.hidden)return;const head=document.createElement("div");head.className="calendar-selected-heading";const title=document.createElement("strong");title.textContent=new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext",{weekday:"long",day:"numeric",month:"long",year:"numeric"}).format(date);head.append(title);root.append(head);if(items.some(x=>x.isHoliday)){const b=document.createElement("span");b.className="calendar-holiday-label";b.textContent="تعطیل رسمی";root.append(b);}if(items.length){const list=document.createElement("ul");list.className="calendar-event-list";for(const item of items){const li=document.createElement("li"),tag=document.createElement("span"),text=document.createElement("span");tag.className="calendar-event-category "+(item.isHoliday?"holiday":"event");tag.textContent=item.isHoliday?"تعطیل":"مناسبت";text.textContent=item.title;li.append(tag,text);list.append(li);}root.append(list);}else{const empty=document.createElement("p");empty.className="calendar-no-events";empty.textContent=data?"برای این روز مناسبتی ثبت نشده است.":"داده مناسبت‌های این سال هنوز در دسترس نیست.";root.append(empty);}}
function status(text,error=false){const n=$("calendarDataStatus");n.textContent=text;n.classList.toggle("error",error);}
function renderMonth(){
  const now=today();
  $("calendarMonthTitle").textContent=MONTHS[month-1]+" "+digits(year);
  const cells=JalaliDate.monthGrid(year,month);
  const fragment=document.createDocumentFragment();

  for(let rowStart=0;rowStart<cells.length;rowStart+=7){
    const row=document.createElement("div");
    row.className="calendar-week-row";
    row.setAttribute("role","row");

    for(let column=0;column<7;column++){
      const cellIndex=rowStart+column;
      const cell=cells[cellIndex];
      const key=dateKey(cell);
      const items=eventsFor(key);
      const button=document.createElement("button");
      button.type="button";
      button.className="calendar-day";
      button.setAttribute("role","gridcell");
      button.setAttribute("aria-label",digits(cell.day)+" "+MONTHS[cell.month-1]+" "+digits(cell.year));
      button.setAttribute("aria-selected",String(key===selected));
      button.tabIndex=key===selected?0:-1;

      if(!cell.inMonth)button.classList.add("outside-month");
      if(cell.weekday===5)button.classList.add("friday");
      if(cell.year===now.year&&cell.month===now.month&&cell.day===now.day){
        button.classList.add("is-today");
        button.setAttribute("aria-current","date");
      }
      if(key===selected)button.classList.add("selected");
      if(items.some(x=>x.isHoliday))button.classList.add("is-holiday");
      button.append(document.createTextNode(digits(cell.day)));

      if(items.length){
        const dot=document.createElement("span");
        dot.className="calendar-day-dot";
        dot.setAttribute("aria-hidden","true");
        button.append(dot);
      }

      button.addEventListener("click",()=>{
        selected=key;
        if(cell.year!==year||cell.month!==month){
          year=cell.year;
          month=cell.month;
          loadVisibleYear();
        }
        renderMonth();
        selectedDay();
      });

      button.addEventListener("keydown",event=>{
        const offset={ArrowLeft:1,ArrowRight:-1,ArrowDown:7,ArrowUp:-7}[event.key];
        if(offset===undefined)return;
        const nextIndex=cellIndex+offset;
        if(nextIndex<0||nextIndex>=cells.length)return;
        event.preventDefault();
        const nextCell=cells[nextIndex];
        selected=dateKey(nextCell);
        if(nextCell.year!==year||nextCell.month!==month){
          year=nextCell.year;
          month=nextCell.month;
          loadVisibleYear();
        }else{
          renderMonth();
        }
        selectedDay();
        requestAnimationFrame(()=>$("calendarDays").querySelector('[role="gridcell"][aria-selected="true"]')?.focus());
      });

      row.append(button);
    }
    fragment.append(row);
  }

  $("calendarDays").replaceChildren(fragment);
}
async function loadVisibleYear(){const id=++sequence;data=null;renderMonth();selectedDay();status("در حال بررسی داده‌های مناسبت‌ها…");try{const result=await CalendarDataManager.loadYear(year,updated=>{if(id!==sequence||updated.year!==year)return;data=updated;renderMonth();selectedDay();});if(id!==sequence)return;data=result;status(result?"داده‌های تقویم آماده است.":"داده مناسبت‌های این سال هنوز منتشر نشده است.",!result);renderMonth();selectedDay();}catch{if(id!==sequence)return;data=null;status("داده مناسبت‌ها در دسترس نیست؛ محاسبات تاریخ همچنان فعال است.",true);renderMonth();selectedDay();}}
function move(amount){const next=JalaliDate.addMonths(year,month,amount);year=next.year;month=next.month;selected=JalaliDate.key(year,month,1);loadVisibleYear();}
function destroy(){if(clockStop)clockStop();clockStop=null;}
function init(options={}){getSettings=options.getSettings||(()=>({}));getClockSettings=options.getClockSettings||(()=>({}));const t=today();year=t.year;month=t.month;selected=dateKey(t);clockStop=ClockManager.start({time:$("calendarClockTime"),jalali:$("calendarClockJalali")},getClockSettings);weekdays();$("calendarPrevMonth").addEventListener("click",()=>move(-1));$("calendarNextMonth").addEventListener("click",()=>move(1));$("calendarTodayBtn").addEventListener("click",()=>{const p=today();year=p.year;month=p.month;selected=dateKey(p);loadVisibleYear();});loadVisibleYear();return destroy;}
function refreshSettings(){clockStop?.refresh?.();renderMonth();selectedDay();}global.CalendarWidget={init,destroy,refreshSettings};
})(globalThis);