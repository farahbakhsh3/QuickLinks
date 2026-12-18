# سند انتقال دانش پروژه QuickLinks

> **هدف سند:** انتقال دانش فنی و عملیاتی به مهندس یا AI Agent جدید، به‌گونه‌ای که بتواند بدون اتکا به حدس و بدون تغییر ناخواسته در رفتار محصول، کدبیس را بررسی، اشکال‌زدایی و توسعه دهد.
>
> **تاریخ تهیه:** 2026-12-18  
> **مخزن:** `farahbakhsh3/QuickLinks`  
> **شاخه مبنای بررسی:** `main`  
> **Commit مبنا:** `32391a4f66f24f58de80dd87c5131842843f0c17`  
> **نسخه منتشرشده فعلی:** `3.9.0`  
> **وضعیت این سند:** مبتنی بر بررسی ایستای کد، تنظیمات، مستندات، تست‌ها و متادیتای GitHub. این سند ادعای اجرای محلی Chrome یا آزمون دستی روی چند دستگاه را ندارد.

---

## ۱. معرفی پروژه (Project Overview)

### ۱.۱ نام پروژه
**QuickLinks** — افزونه Google Chrome برای جایگزینی صفحه New Tab با داشبورد شخصی لینک‌ها و ویجت‌ها.

- Repository: https://github.com/farahbakhsh3/QuickLinks
- License: GNU GPL v3.0، شناسه SPDX برابر `GPL-3.0-only`
- Manifest: Chrome Extension Manifest V3
- Published version: `3.9.0`

### ۱.۲ هدف اصلی و ارزش پیشنهادی
QuickLinks یک داشبورد سبک و قابل تنظیم در صفحه New Tab فراهم می‌کند تا کاربر بتواند:
- میانبرهای وب‌سایت‌ها را ثبت، گروه‌بندی، جست‌وجو و مرتب کند؛
- ظاهر، تم و رنگ تأکیدی را تنظیم کند؛
- ساعت، تقویم شمسی و آب‌وهوا را به‌صورت ویجت استفاده کند؛
- از داده‌ها و آیکون‌ها نسخه پشتیبان JSON بگیرد و آن را بازیابی کند.

ارزش اصلی محصول، دسترسی سریع و یکپارچه به لینک‌ها و اطلاعات روزمره در صفحه New Tab است. محصول یک سرویس ابری یا سامانه مدیریت bookmark سازمانی نیست.

### ۱.۳ دامنه پروژه

**In-Scope**
- صفحه New Tab و داشبورد سمت کاربر؛
- مدیریت Shortcut و Group؛
- جست‌وجو، Drag & Drop و فیلتر گروه؛
- تم Light/Dark/System و Accent؛
- ویجت Clock، Calendar و Weather؛
- دریافت عنوان و Favicon وب‌سایت؛
- ذخیره‌سازی محلی و همگام‌سازی پشتیبانی‌شده توسط Chrome Sync؛
- Export/Import فایل JSON؛
- تست‌های واحد، مرورگر Chromium، دسترس‌پذیری خودکار، کارایی و Release Integrity؛
- مستندات توسعه، معماری، امنیت، انتشار و نگهداری.

**Out-of-Scope / قابلیت تضمین‌نشده**
- Backend اختصاصی، حساب کاربری یا پایگاه داده سروری؛
- تضمین همگام‌سازی آنی یا بدون تعارض بین دستگاه‌ها؛
- همگام‌سازی Blob آیکون‌های سفارشی از طریق Chrome Sync؛
- تضمین در دسترس بودن سرویس‌های خارجی؛
- تضمین امنیت کامل درخواست‌های شبکه به URLهای خصوصی یا جلوگیری قطعی از SSRF؛
- پشتیبانی تضمین‌شده از مرورگرهای غیر Chromium؛
- انتشار خودکار در Chrome Web Store (روش انتشار و وضعیت آن در این بررسی **نامشخص** است؛ مستند فعلی نصب Unpacked را توضیح می‌دهد).

### ۱.۴ کاربران و ذی‌نفعان
- **کاربران هدف:** کاربران Chrome که صفحه New Tab شخصی و قابل تنظیم می‌خواهند.
- **مالک محصول/مخزن:** مالک GitHub repository.
- **توسعه‌دهنده/نگه‌دارنده:** هر مشارکت‌کننده‌ای که کد، تست‌ها، مستندات و Release را نگهداری می‌کند.
- **تأمین‌کنندگان بیرونی داده:** وب‌سایت‌های مقصد، Google Favicon Service، Open-Meteo و منابع داده تقویم.

### ۱.۵ وضعیت فعلی پروژه و درصد پیشرفت
- نسخه `3.9.0` به‌عنوان Release منتشرشده ثبت شده است.
- مستندات جاری در PR #42 بازسازی و در `main` ادغام شده‌اند.
- آخرین commit مبنای این سند `32391a4f66f24f58de80dd87c5131842843f0c17` است.
- پروژه در وضعیت **Maintenance / Production Hardening** قرار دارد؛ نه یک پروژه صفر تا صد در حال ساخت.
- **درصد پیشرفت کلی: نامشخص.** برای پروژه نرم‌افزاری چندبعدی، درصد واحد بدون تعریف وزن قابلیت‌ها، ریسک‌ها و معیار اتمام، عدد معناداری نیست. وضعیت هر حوزه باید جداگانه ارزیابی شود.
- در زمان بررسی، CI روی commit مبنا سه Job داشته است: Unit و Browser موفق، Release Integrity ناموفق. جزئیات در بخش ۷ و ۸ آمده است.

---

## ۲. اهداف و معیارهای موفقیت

### ۲.۱ اهداف کسب‌وکاری (Business Goals)
1. کاهش زمان دسترسی کاربر به وب‌سایت‌های پرتکرار.
2. فراهم کردن تجربه New Tab ساده، قابل تنظیم و پایدار.
3. حفظ داده‌های کاربر در محدوده مرورگر و کاهش نیاز به حساب یا Backend اختصاصی.
4. امکان انتقال/بازیابی اطلاعات از طریق Backup.
5. نگهداری محصول با هزینه عملیاتی پایین و بدون وابستگی Runtime به پکیج‌های npm.

### ۲.۲ اهداف فنی (Technical Goals)
- سازگاری با Manifest V3؛
- اجرای سمت کلاینت و عدم نیاز به Backend؛
- حداقل سطح وابستگی Runtime؛
- کنترل اعتبارسنجی ورودی، اندازه پاسخ شبکه و Timeout؛
- ذخیره‌سازی مقاوم‌تر با محدودیت‌های Chrome Sync؛
- تفکیک Metadata همگام‌شونده از Blobهای محلی؛
- تست Regression برای رفتارهای حساس؛
- مستندسازی دقیق مرزهای امنیت، داده و همگام‌سازی.

### ۲.۳ KPIها و معیارهای پذیرش

| حوزه | معیار قابل سنجش | وضعیت/محدودیت |
|---|---|---|
| نصب | بارگذاری موفق پوشه افزونه در `chrome://extensions` | روی Chrome/Chromium؛ آزمون هر نسخه باید ثبت شود |
| داده | عدم از دست رفتن داده در عملیات عادی و خطاهای قابل شبیه‌سازی | پوشش تستی موجود؛ بازیابی کامل بین دو سیستم ذخیره‌سازی هنوز نیازمند Fault Injection است |
| Sync | همگرایی داده بین دو پروفایل | تضمین Conflict-free وجود ندارد؛ آزمون واقعی دو پروفایل لازم است |
| عملکرد | جلوگیری از Regression در رندر تعداد زیاد Shortcut | تست Benchmark موجود؛ اعداد CI تضمین عملکرد روی همه دستگاه‌ها نیست |
| آیکون | محدود کردن هم‌زمانی و Deduplicate درخواست‌ها | در سابقه PR #34 سقف concurrency برابر 3 ثبت شده است |
| دسترس‌پذیری | نبود Serious/Critical violation در سطوح تست‌شده | آزمون axe در Chromium؛ معادل ممیزی دستی کامل نیست |
| امنیت | عدم اجرای Remote Script و عدم استفاده از eval | با CSP و Release test بررسی می‌شود |
| انتشار | تطابق نسخه در Manifest/Package/Lock و ثبت SHA تگ | Release Integrity باید سبز باشد؛ اکنون یک شکست مشخص وجود دارد |

### ۲.۴ محدودیت‌ها و مفروضات
- Chrome Storage Sync دارای Quota و انتشار غیرهم‌زمان است.
- IndexedDB برای هر پروفایل محلی است.
- URLهای HTTP و HTTPS برای مقصد Shortcut پشتیبانی می‌شوند؛ دامنه‌های خصوصی/Intranet عمداً در تصمیم محصول حذف نشده‌اند.
- دریافت Metadata و Icon از URL کاربر می‌تواند درخواست شبکه به مقصدهای خصوصی ایجاد کند؛ این موضوع مرز امنیتی مهمی است.
- Open-Meteo بدون API Key استفاده می‌شود.
- منطقه زمانی و زمان محلی از محیط مرورگر/سیستم گرفته می‌شود؛ جزئیات رفتار همه Localeها باید با تست بررسی شود.
- نسخه Node مورد استفاده در CI برابر 22 است.
- Runtime به npm package نیاز ندارد؛ npm فقط برای ابزارهای توسعه و تست است.

---

## ۳. معماری و طراحی سیستم

### ۳.۱ نمای کلی معماری (High-Level Architecture)

QuickLinks یک افزونه Client-side با ساختار کلاسیک HTML/CSS/JavaScript است:

```text
Chrome Browser
  └── New Tab override (manifest.json)
       └── newtab.html
            ├── UI markup / dialogs
            ├── newtab.css
            └── Classic JavaScript modules
                 ├── UI coordinator: newtab.js
                 ├── Managers: links, groups, drag, settings, backup
                 ├── StorageService + DataTransaction
                 ├── Icon / Site Metadata
                 ├── Calendar modules + bundled dataset
                 └── Weather modules
                      └── External HTTP(S) providers
```

هیچ Server/API اختصاصی متعلق به QuickLinks در معماری جاری وجود ندارد. APIهای شبکه، سرویس‌های بیرونی هستند.

### ۳.۲ جریان داده و رویداد

**راه‌اندازی صفحه**
1. Chrome، `newtab.html` را به‌عنوان New Tab باز می‌کند.
2. HTML اسکریپت‌های کلاسیک را با ترتیب مشخص بارگذاری می‌کند.
3. `newtab.js` هماهنگ‌کننده اصلی راه‌اندازی است.
4. تنظیمات و داده‌های ذخیره‌شده خوانده و Normalize می‌شوند.
5. Dashboard و Widgetها Render و Event Handlerها متصل می‌شوند.

**ایجاد/ویرایش Shortcut**
1. کاربر URL را وارد می‌کند.
2. URL به HTTP(S) معتبر Normalization می‌شود؛ در صورت ورود دامنه خام، در Blur ممکن است `https://` افزوده شود.
3. دریافت عنوان و Favicon به‌صورت Async شروع می‌شود.
4. در مدت انتظار Metadata، Save غیرفعال است.
5. پس از تکمیل یا شکست Metadata، کاربر می‌تواند اطلاعات را اصلاح و ذخیره کند.
6. عملیات تغییر داده از مسیر Manager/Transaction/Storage انجام می‌شود.

**Backup**
1. داده‌های داشبورد و در نسخه 2 داده تصویری آیکون‌ها Serialize می‌شوند.
2. فایل JSON در زمان Import اعتبارسنجی می‌شود.
3. Import عملیات Replacement است، نه Merge.
4. کاربر باید قبل از Import از داده موجود Backup بگیرد؛ داده‌های دو Backup جداگانه به‌صورت خودکار ادغام نمی‌شوند.

### ۳.۳ ترتیب بارگذاری اسکریپت‌ها — قرارداد اجرایی
اسکریپت‌ها در `newtab.html` از نوع Classic هستند و از Global Objectها استفاده می‌کنند. ترتیب فعلی مستندشده:

1. `js/widget-settings-registry.js`
2. `js/settings-manager.js`
3. `js/storage.js`
4. `js/data-transaction.js`
5. `js/icon-manager.js`
6. `js/link-manager.js`
7. `js/group-manager.js`
8. `js/drag-manager.js`
9. `js/backup-manager.js`
10. `js/site-title.js`
11. Calendar: `jalali-date.js`, `clock-manager.js`, `calendar-data-manager.js`, `calendar-widget.js`
12. Weather: `weather-api.js`, `weather-cache.js`, `weather-widget.js`
13. `newtab.js`

**قانون حیاتی:** ترتیب اسکریپت‌ها را بدون بررسی وابستگی Globalها و به‌روزرسانی تست‌های Browser/Architecture تغییر ندهید. تبدیل به ES Modules یا Bundler یک Refactor معماری است، نه تغییر ظاهری.

### ۳.۴ الگوهای طراحی و سازوکارهای استفاده‌شده
- **Manager/Service modules:** مسئولیت‌های لینک، گروه، تنظیمات، ذخیره‌سازی و Backup در ماژول‌های جداگانه.
- **Registry:** `WidgetSettingsRegistry` برای ثبت Lifecycle ویجت‌ها؛ این ساختار Plugin Framework عمومی نیست.
- **Repository-like persistence boundary:** `StorageService` دسترسی اصلی داده‌های کاربردی را کپسوله می‌کند، اما تمام Cacheها از آن عبور نمی‌کنند.
- **Transaction/serialized mutation:** `DataTransaction` برای هماهنگی تغییرات داده و جلوگیری از بعضی Raceها.
- **Normalization:** تنظیمات، داده آب‌وهوا، تقویم و Backup قبل از استفاده اعتبارسنجی/Normalize می‌شوند.
- **Cache-aside / stale fallback:** در Weather و داده‌های تقویم، Cache محلی و در برخی مسیرها داده قدیمی معتبر برای زمان عدم دسترسی شبکه استفاده می‌شود.
- **Undo compensation:** حذف لینک/گروه با Toast پنج‌ثانیه‌ای Undo؛ بازیابی با عملیات جبرانی، نه نگه‌داشتن یک تراکنش ACID سراسری.
- **Bounded concurrency / request deduplication:** دریافت Favicon برای جلوگیری از فشار شبکه محدود و درخواست تکراری همسان Deduplicate شده است.

### ۳.۵ ساختار پوشه‌ها و فایل‌ها

| مسیر | مسئولیت |
|---|---|
| `manifest.json` | Manifest V3، permissions، New Tab override، CSP، extension key |
| `newtab.html` | ساختار UI، Dialogها و ترتیب Scriptها |
| `newtab.css` | ظاهر و Layout داشبورد |
| `newtab.js` | Orchestration، Event Wiring، Rendering و تعامل بین ماژول‌ها |
| `js/storage.js` | Chrome Storage، IndexedDB و مکانیزم Persistence |
| `js/data-transaction.js` | هماهنگی/Serialization تغییرات |
| `js/backup-manager.js` | Export، اعتبارسنجی و Restore |
| `js/link-manager.js` | عملیات Shortcut |
| `js/group-manager.js` | عملیات Group |
| `js/drag-manager.js` | Drag & Drop |
| `js/settings-manager.js` | Normalize و Apply تنظیمات عمومی |
| `js/widget-settings-registry.js` | تنظیمات و Lifecycle ویجت‌ها |
| `js/site-title.js` | دریافت و استخراج عنوان وب‌سایت |
| `js/icon-manager.js` | Resolve، Fetch و Cache آیکون |
| `js/calendar/` | تاریخ شمسی، ساعت، داده و ویجت تقویم |
| `js/weather/` | API آب‌وهوا، Cache و UI ویجت |
| `data/calendar/` | Dataset تقویم همراه افزونه |
| `assets/` | آیکون‌ها و منابع UI |
| `tests/` | Unit، Architecture، Reliability، Browser و Release tests |
| `docs/` | مستندات جاری و آرشیو گزارش‌های تاریخی |
| `.github/workflows/tests.yml` | CI |
| `package.json` و `package-lock.json` | ابزارهای توسعه و تست |

### ۳.۶ وابستگی‌های اصلی
- Chrome Extension APIs: `chrome.storage` و `chrome.runtime`/محیط Extension در بخش‌های مربوط.
- Browser APIs: Fetch، URL، URLSearchParams، AbortController، IndexedDB، DOM، File و Blob.
- Node.js built-in test runner برای تست.
- Playwright برای Browser Automation.
- axe-core برای Automated Accessibility.
- سرویس‌های بیرونی: Open-Meteo، Google Favicon Service و منابع داده تقویم.

فهرست کامل نسخه پکیج‌ها در `package-lock.json` مرجع قطعی است. نسخه‌های مستقیم فعلی در `package.json`: Playwright `1.58.2` و axe-core `4.11.0`. وابستگی Runtime در npm خالی است.

---

## ۴. پشته فناوری (Tech Stack)

| لایه | فناوری |
|---|---|
| Browser Extension | Chrome Manifest V3 |
| Frontend | HTML، CSS، Vanilla JavaScript |
| Runtime | Chrome Extension Page؛ Classic Scripts |
| Persistence | chrome.storage.sync، chrome.storage.local، IndexedDB |
| Network | Fetch API روی HTTP(S) |
| Weather | Open-Meteo Forecast و Geocoding |
| Calendar | Dataset همراه افزونه + منابع بیرونی Refresh |
| Package tooling | npm، package-lock v3 |
| Test runtime | Node.js 22 در CI |
| Unit/Architecture | `node:test` و `node:assert/strict` |
| Browser tests | Playwright + Chromium |
| Accessibility | axe-core |
| CI/CD | GitHub Actions |
| Source control | Git/GitHub |
| License | GPL-3.0-only |

**Framework فرانت‌اند:** وجود ندارد.  
**Build/Bundler:** در معماری فعلی وجود ندارد.  
**Backend/Database server:** وجود ندارد.  
**Docker:** در مسیر اصلی توسعه/CI مستند نشده است.  
**Environment variables:** متغیر محیطی Runtime اختصاصی در مستندات/فایل‌های بررسی‌شده مشخص نشده است.

---

## ۵. جزئیات پیاده‌سازی

### ۵.۱ Dashboard و UI
- Entry document: `newtab.html`.
- Coordinator: `newtab.js`.
- ساختار فعلی تک‌صفحه‌ای و مبتنی بر DOM است.
- `newtab.js` همچنان مسئولیت‌های هماهنگی زیادی دارد؛ این یک محدودیت Maintainability شناخته‌شده است. هر استخراج ماژول باید تدریجی و با تست رفتاری همراه باشد.
- پیام‌ها و حذف‌ها از Inline Notice/Toast استفاده می‌کنند؛ حذف Shortcut و Group دارای Undo پنج‌ثانیه‌ای است.

### ۵.۲ Shortcut و Group
- Shortcut دارای اطلاعاتی مانند شناسه، عنوان، URL، Group assignment، ترتیب و Metadata آیکون است.
- جزئیات دقیق Schema canonical باید از توابع Normalize/Validation در `js/storage.js` و `js/backup-manager.js` استخراج شود؛ در این سند تمام نام فیلدهای داخلی که از سند مرجع به‌طور قطعی قابل احراز نبودند **نامشخص** گذاشته شده‌اند.
- URLهای مقصد HTTP و HTTPS هستند.
- فیلتر All Groups یک Filter است و Group ذخیره‌شده نیست.
- General گروه داخلی و غیرقابل حذف/تغییرنام است.
- حداکثر 7 گروه سفارشی.
- نام گروه باید غیرخالی و یکتا باشد.
- Rename شناسه گروه را حفظ می‌کند.
- حذف گروه سفارشی Shortcutهای آن را به General منتقل می‌کند؛ Undo گروه و Assignmentهای قابل بازیابی را برمی‌گرداند.

### ۵.۳ Settings و Widget Registry
- `SettingsManager.normalize()` مقادیر معتبر را Normalize می‌کند.
- Themeهای پشتیبانی‌شده: `light`, `dark`, `system`.
- Accent presetهای فعلی: blue، violet، green، teal، orange، rose، amber، slate.
- Registry فعلی سه Widget دارد: Clock، Calendar و Weather.
- Global Settings یک Draft مشترک دارد؛ تغییرات قبل از Save صرفاً Draft/Preview هستند؛ Save Commit می‌کند و Cancel Snapshot ذخیره‌شده را بازمی‌گرداند.
- تنظیمات Clock: نمایش تاریخ، نمایش ثانیه، چرخه 12/24 ساعته.
- Calendar: نمایش جزئیات روز انتخاب‌شده.
- Weather: شهر، واحد دما، واحد سرعت باد، Enabled.
- نکته سازگاری: مسیر canonical فعال‌بودن Weather برابر `settings.weather.enabled` است و Registry یک Mirror سازگار در `settings.widgets.weather.enabled` دارد. تغییر این ساختار بدون Migration و تست Backup/Restore ممنوع است.

### ۵.۴ Storage و مدل داده
سیستم دو فضای ذخیره‌سازی اصلی و یک Cache محلی دارد:

| داده | محل |
|---|---|
| Shortcut records، گروه‌ها و تنظیمات همگام‌شونده | `chrome.storage.sync` |
| Blob آیکون‌های اتوماتیک/سفارشی | IndexedDB |
| Retry state دریافت آیکون | `chrome.storage.local` |
| Cache تقویم و Lunar | `chrome.storage.local` |
| Cache پیش‌بینی Weather | `chrome.storage.local` |
| Dataset همراه تقویم 1405 | `data/calendar/1405.json` |

نکات مهم:
- Chrome Sync فقط داده‌هایی را همگام می‌کند که در Storage Sync قرار دارند؛ Blobهای IndexedDB به دستگاه دیگر Sync نمی‌شوند.
- دستگاه دوم ممکن است با Metadata همگام‌شده، آیکون خودکار را مجدداً دریافت کند؛ اما تصویر Blob سفارشی به‌صورت خودکار منتقل نمی‌شود.
- Backup نسخه 2 داده تصویری آیکون را نیز شامل می‌شود.
- Cacheهای Calendar و Weather مسیرهای محلی مستقل دارند؛ ادعای اینکه تمام Persistence از StorageService مرکزی عبور می‌کند دقیق نیست.
- ذخیره‌سازی Chrome Sync به محدودیت Quota وابسته است. کد از ساختار Generation/Chunk و بررسی محدودیت‌ها استفاده می‌کند.
- قفل Web Locks و Queue فقط هماهنگی در همان پروفایل مرورگر را تقویت می‌کند؛ قفل توزیع‌شده بین دستگاه‌ها نیست.
- Chrome Sync API تضمین Compare-and-Swap در سطح Application را فراهم نمی‌کند.

### ۵.۵ DataTransaction
`js/data-transaction.js` مرز مشترک برای هماهنگی برخی Mutationهای داده است. هدف آن کاهش Race در چند صفحه New Tab یک پروفایل و اطمینان از کار روی آخرین Snapshot در زمان قفل است.

**تفسیر صحیح:** این سازوکار یک Application-level serialized update/compensation mechanism است؛ نباید آن را ACID transaction یا Distributed Transaction نامید. دامنه دقیق Rollback برای همه خطاهای چندمرحله‌ای باید با خواندن مسیر کامل فراخوانی و Fault Injection تأیید شود.

### ۵.۶ Backup و Restore
- فایل Backup از نوع JSON است.
- نسخه‌های پشتیبانی‌شده: v1 قدیمی و v2.
- v2 شامل Icon image data است.
- اعتبارسنجی شامل نسخه فرمت، اندازه، Groupها، ID یکتا، فیلدهای Link، ارجاع گروه، Scheme URL، ترتیب و Theme است.
- محدودیت‌های مستندشده در Audit: سقف فایل ورودی 25 MiB و سقف مجموع Iconها 18 MiB؛ پیش از اتکا به این اعداد در تغییرات، مقدار را در `js/backup-manager.js` مجدداً بررسی کنید.
- Restore جایگزینی کامل Dataset فعال است، نه Merge.
- رفتار Atomic/rollback کامل بین Chrome Sync و IndexedDB در تمام نقاط شکست **تضمین‌شده/اثبات‌شده نیست**؛ تست Fault Injection لازم است.

### ۵.۷ Site Title و Favicon
- `js/site-title.js` URL را Parse و HTTP(S) را مجاز می‌کند؛ Credential داخل URL را رد می‌کند؛ درخواست را بدون Credential انجام می‌دهد؛ Timeout و محدودیت اندازه Body و Content-Type دارد.
- Redirect ممکن است دنبال شود؛ اعتبارسنجی URL اولیه به‌تنهایی مقصد Redirect را امن نمی‌کند.
- درخواست به مقصد سایت می‌تواند URL درخواستی و IP شبکه کاربر را برای آن سایت آشکار کند.
- `js/icon-manager.js` آیکون‌های اعلام‌شده توسط وب‌سایت و Fallbackها را بررسی می‌کند.
- Google Favicon endpoint در کد استفاده می‌شود: `https://www.google.com/s2/favicons?domain_url=...`. بنابراین در مسیر Fallback، دامنه/URL مقصد به Google ارسال می‌شود.
- Iconها محتوای Remote و Untrusted هستند؛ محدودیت فرمت و حجم و عدم اجرای SVG به‌عنوان Document فعال باید حفظ شود.
- سقف هم‌زمانی دریافت آیکون در سوابق سخت‌سازی 3 درخواست است؛ تست Regression مربوطه را بررسی کنید.

### ۵.۸ Calendar
- ماژول‌ها در `js/calendar/` قرار دارند.
- `jalali-date.js`: تبدیل/محاسبات تاریخ شمسی.
- `clock-manager.js`: ساعت و نمایش تاریخ.
- `calendar-data-manager.js`: بارگیری Dataset، Cache و اعتبارسنجی.
- `calendar-widget.js`: Render و تعامل UI تقویم.
- Dataset همراه افزونه برای سال 1405 در `data/calendar/1405.json` موجود است.
- Refresh بیرونی از منابع FarsiUI/University of Tehran Calendar Center و Lunar API پشتیبانی می‌شود؛ نام/URL دقیق در کد منبع است.
- پاسخ‌ها با Timeout و سقف اندازه و اعتبارسنجی تاریخ/ساختار بررسی می‌شوند.
- Cache محلی در `chrome.storage.local` است.
- تقویم نباید مناسبت سال آینده را از روی حدس تولید کند.

### ۵.۹ Weather
- `js/weather/weather-api.js`: Geocoding و Forecast با Open-Meteo.
- `js/weather/weather-cache.js`: Cache محلی در `chrome.storage.local`.
- `js/weather/weather-widget.js`: نمایش و تعامل.
- کاربر شهر را دستی انتخاب می‌کند؛ Geolocation مرورگر درخواست نمی‌شود.
- Geocoding، متن جست‌وجوی شهر را به Open-Meteo می‌فرستد؛ Forecast مختصات شهر انتخاب‌شده را ارسال می‌کند.
- درخواست‌ها Timeout و سقف حجم پاسخ دارند؛ داده Cache می‌تواند هنگام خطای شبکه نمایش داده شود.
- واحد دما Celsius/Fahrenheit و واحد باد kmh/ms/mph/kn است.
- باگ Startup refresh در PR #38 رفع شده: اعمال مجدد Settings بدون تغییر مؤثر نباید درخواست اولیه در جریان را بی‌جهت Invalidate کند.

### ۵.۱۰ Entry Points و APIها
**Entry points داخلی**
- Browser entry: `manifest.json → chrome_url_overrides.newtab → newtab.html`
- Application coordinator: `newtab.js`
- Test entry points: اسکریپت‌های npm در `package.json`.

**API سروری اختصاصی QuickLinks:** وجود ندارد.

**External endpoints**
- Open-Meteo Forecast: `https://api.open-meteo.com/v1/forecast`
- Open-Meteo Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Google Favicon: `https://www.google.com/s2/favicons`
- Calendar: URLهای ثابت در `js/calendar/calendar-data-manager.js`.

### ۵.۱۱ Configuration و Environment
- تنظیمات محصول در داده Settings ذخیره می‌شوند، نه در فایل .env.
- Manifest در `manifest.json`.
- نسخه در `manifest.json`, `package.json`, `package-lock.json` باید همسان باشد.
- CI روی Node 22 اجرا می‌شود.
- متغیرهای محیطی موردنیاز: **نامشخص/در مسیر اصلی مستند نشده**.
- کلید عمومی Extension در Manifest قرار دارد؛ کلید خصوصی CRX نباید در Git قرار گیرد. وجود یا محل فعلی کلید خصوصی در اختیار Agent از روی repository قابل احراز نیست.

---

## ۶. تصمیمات فنی کلیدی (Key Technical Decisions)

| تصمیم | دلیل/ارزش | Trade-off یا محدودیت |
|---|---|---|
| Manifest V3 و New Tab override | ادغام طبیعی در Chrome | وابستگی به API و سیاست‌های Chrome |
| Vanilla JS و Classic scripts | بدون Build و Runtime framework؛ بسته‌بندی ساده | Global namespace و ترتیب بارگذاری شکننده‌تر |
| بدون Backend | کاهش هزینه و نگهداری سرور | داده/Sync تابع قابلیت‌های مرورگر است |
| Chrome Sync برای Metadata و Settings | استفاده از زیرساخت مرورگر | Quota، propagation غیرآنی و تعارض چند دستگاه |
| IndexedDB برای Icon Blob | مناسب‌تر از Sync برای داده باینری | تصویر سفارشی به دستگاه دیگر منتقل نمی‌شود |
| Cacheهای محلی برای Weather/Calendar | عملکرد بهتر و کارکرد هنگام قطع شبکه | داده ممکن است Stale شود؛ چند مسیر Persistence وجود دارد |
| پشتیبانی HTTP و HTTPS | سازگاری با سایت‌های عمومی و Intranet | سطح دسترسی Host گسترده و ریسک Metadata fetch به شبکه خصوصی |
| دریافت عنوان/Favicon خودکار | کاهش ورود دستی اطلاعات | درخواست شبکه به دامنه‌های کاربر و Provider ثالث |
| Backup JSON نسخه‌دار | مهاجرت و بازیابی | Restore از نوع Replacement است |
| Registry تنظیمات Widget | یکپارچه‌سازی Lifecycle ویجت‌ها | Registry کوچک و داخلی است، نه Plugin System |
| Playwright و axe-core | تست رفتاری و دسترس‌پذیری خودکار | جایگزین تست دستی و واقعی دستگاه نیست |

**گزینه‌های ردشده/استفاده‌نشده**
- Backend اختصاصی: در معماری فعلی وجود ندارد؛ علت تاریخی دقیق انتخاب در ADR ثبت نشده و **نامشخص** است.
- Framework/Bundler: استفاده نمی‌شود؛ تصمیم عملی فعلی حفظ سادگی و عدم نیاز Build است؛ مستند تصمیم رسمی ADR موجود نیست.
- انتقال Blob آیکون با Chrome Sync: انجام نمی‌شود؛ محدودیت و مدل داده فعلی آن را جدا نگه داشته است.
- ادعای Sync توزیع‌شده بدون تعارض: رد شده و با محدودیت‌های Chrome Sync سازگار نیست.

**نکته:** مجموعه ADR رسمی برای تمام تصمیم‌ها در مخزن مشاهده نشده است. برای تغییرات معماری مهم، ADR جدید با Context، Decision، Alternatives و Consequences ثبت کنید.

---

## ۷. راهکارها و حل مسائل (Solutions & Approaches)

### ۷.۱ چالش‌ها و راهکارهای ثبت‌شده
- **محدودیت حجم Chrome Sync:** ذخیره‌سازی Generation/Chunk و بررسی Quota.
- **Race بین چند صفحه New Tab:** Queue و Web Locks در محدوده پروفایل و Reload آخرین داده پس از گرفتن Lock.
- **آیکون‌های حجیم:** IndexedDB برای Blobها، سقف هم‌زمانی Fetch و Deduplication.
- **خطای شبکه Metadata:** Timeout، محدودیت اندازه پاسخ و Fallback.
- **Weather خالی در شروع صفحه:** اصلاح Race بین Initial Fetch و Re-apply تنظیمات در PR #38.
- **حذف ناخواسته:** Toast پنج‌ثانیه‌ای Undo برای Link و Group در PR #39؛ Backup replacement همچنان Confirmation دارد.
- **شناسه Extension در نصب Unpacked:** public key ثابت در Manifest؛ مهاجرت از ID قبلی نیازمند Backup/Restore است.
- **آلودگی تست‌های Release پس از بازطراحی Docs:** این مورد در وضعیت فعلی همچنان باز/شکست‌خورده است؛ جزئیات پایین.

### ۷.۲ Workaroundها و رفتارهای موقت
- هنگام قطع شبکه، Weather و برخی داده‌های تقویم می‌توانند از Cache استفاده کنند.
- اگر دریافت عنوان سایت شکست بخورد، کاربر می‌تواند عنوان را دستی وارد کند.
- اگر آیکون دریافت نشود، Fallback پیش‌فرض/جایگزین وجود دارد.
- برای انتقال تصویر آیکون سفارشی به دستگاه دیگر، JSON Backup/Restore لازم است.
- برای انتقال بین Extension IDهای قدیمی و ثابت، Backup از نصب قدیمی و Import در نصب جدید لازم است.

### ۷.۳ Known Issues / Risks
1. **Release Integrity CI شکست می‌خورد:** Job مربوط به Release روی commit مبنا ناموفق است. فایل `tests/release-audit.test.js` هنوز مسیرهای قدیمی مستندات را الزام می‌کند و وضعیت Release Candidate را بررسی می‌کند، درحالی‌که مستندات جدید فایل‌ها را به `docs/archive/` منتقل کرده و نسخه 3.9.0 را Published می‌دانند. تست باید با قرارداد جدید Docs/Release همسو شود. تا رفع این مورد، CI کامل سبز نیست.
2. **CSP documentation mismatch:** `manifest.json` دارای `object-src 'self'` است؛ متن امنیتی فعلی آن را به‌صورت disallow object content توصیف می‌کند. این توصیف دقیق نیست؛ Manifest را بدون بررسی Compatibility تغییر ندهید.
3. **Privacy disclosure ناقص:** Google Favicon endpoint باید در Data Flow/Privacy guide با ذکر دامنه ارسالی و Trigger شفاف باشد.
4. **Persistence boundary غیرمتمرکز:** Calendar و Weather cache مستقیماً از `chrome.storage.local` استفاده می‌کنند.
5. **Transaction semantics:** ACID یا Distributed transaction نیست.
6. **Restore atomicity:** شکست میانه عملیات بین Sync و IndexedDB باید Fault-injection شود.
7. **Private-network metadata fetch:** پشتیبانی Intranet حفظ شده؛ دفاع کامل SSRF اثبات نشده است.
8. **Cross-profile Sync:** همزمانی مستقل دو پروفایل توسط Web Locks کنترل نمی‌شود.
9. **دسترس‌پذیری دستی:** Screen reader، Keyboard-only، Zoom/Reflow، Contrast و Reduced motion نیازمند بررسی انسانی هستند.
10. **کارایی دستگاه واقعی:** اعداد CI جایگزین سنجش دستگاه‌های ضعیف و پروفایلینگ Memory/Long Task نیستند.
11. **Extension ID key handling:** فایل کلید خصوصی در repository نیست و دسترسی/نگهداری امن آن باید خارج از Git بررسی شود.
12. **مستندات تصمیمات:** ADR و ماتریس Stage-to-current implementation/evidence کامل نیستند.

---

## ۸. تست و کیفیت

### ۸.۱ استراتژی تست
1. **Unit / Architecture / Reliability:** Node built-in test runner.
2. **Browser Integration / User Flow:** Playwright با Chromium.
3. **Accessibility:** axe-core در سطوح UI مشخص.
4. **Performance:** Benchmarkهای Browser برای Regression.
5. **Release Integrity:** نسخه، Manifest، Lockfile، CSP، Scriptها و قراردادهای مخزن.

### ۸.۲ فایل‌های تست
- `tests/architecture.test.js`
- `tests/core.test.js`
- `tests/reliability.test.js`
- `tests/settings.test.js`
- `tests/calendar.test.js`
- `tests/weather.test.js`
- `tests/browser/extension.integration.test.js`
- `tests/browser/user-flows.test.js`
- `tests/browser/accessibility.audit.test.js`
- `tests/browser/performance.benchmark.test.js`
- `tests/release-audit.test.js`

### ۸.۳ دستورات تست
```bash
npm ci
npm test
npm run test:browser
npm run test:release
npm run test:all
npm run test:accessibility
npm run test:performance
```

`test:all` به ترتیب Unit، Browser و Release را اجرا می‌کند.

### ۸.۴ وضعیت CI روی commit مبنا
در GitHub Actions، run شماره `966` با شناسه `50281074258` برای commit `32391a4f66f24f58de80dd87c5131842843f0c17` مشاهده شد:

| Job | نتیجه |
|---|---|
| unit | Success |
| browser | Success |
| release | Failure |

بنابراین **کل CI ناموفق است**؛ دو Job اول موفق‌اند اما این به معنی پاس شدن Release Integrity نیست. برای جزئیات خطا، Logs همان Run را بررسی کنید. در زمان تهیه سند، نتیجه دقیق تعداد تست‌های موفق/ناموفق از Summary قابل احراز نبود و **نامشخص** ثبت می‌شود.

### ۸.۵ پوشش تست و محدودیت‌ها
درصد Line/Branch Coverage در داده‌های بررسی‌شده مشخص نشده است؛ **نامشخص**.
وجود تست در یک فایل به معنی پوشش تمام Edge Caseها نیست.
موارد زیر نیازمند تست واقعی/دستی‌اند:
- Chrome Sync بین دو پروفایل مستقل و Concurrent Edit؛
- Permission prompt و رفتار سایت‌های عمومی/خصوصی/Redirect؛
- قطع عملیات Restore در مراحل مختلف و بازیابی؛
- Keyboard-only و Screen reader؛
- عملکرد روی سخت‌افزار ضعیف؛
- نصب و مهاجرت Extension ID.

### ۸.۶ قانون گزارش تست
هر گزارش باید Commit SHA، دستور/روش، نتیجه، Environment، موارد Skip و محدودیت‌ها را ذکر کند. هرگز نتیجه یک Commit را به Commit دیگری تعمیم ندهید.

---

## ۹. استقرار و اجرا (Deployment & Running)

### ۹.۱ پیش‌نیازها
- Google Chrome یا Chromium سازگار با Manifest V3.
- برای اجرای تست‌ها: Node.js 22 و npm.
- برای تست Browser: Playwright و Chromium نصب‌شده طبق workflow.
- برای توسعه: Git و دسترسی به repository.

### ۹.۲ نصب و راه‌اندازی توسعه
```bash
git clone https://github.com/farahbakhsh3/QuickLinks.git
cd QuickLinks
npm ci
```

برای اجرای خود افزونه:
1. Chrome را باز کنید و به `chrome://extensions` بروید.
2. Developer mode را فعال کنید.
3. روی Load unpacked کلیک کنید.
4. پوشه‌ای را انتخاب کنید که `manifest.json` در ریشه آن است.
5. New Tab جدید باز کنید.

نصب Runtime به `npm ci` وابسته نیست؛ این دستور برای ابزارهای تست است.

### ۹.۳ اجرای تست‌ها
```bash
npm test
npm run test:browser
npm run test:release
```

### ۹.۴ استقرار/انتشار
فرآیند Release در `docs/RELEASING.md` تعریف شده است:
- نسخه `manifest.json`, `package.json`, `package-lock.json` باید همسان باشد.
- CHANGELOG و README و Topic Guides به‌روزرسانی شوند.
- تست‌های Unit، Browser و Release روی Commit دقیق اجرا شوند.
- Tag روی Commit اعتبارسنجی‌شده ایجاد و SHA آن ثبت شود.
- GitHub Release از همان Tag ساخته شود.
- پس از انتشار URL، Tag، Commit و Release Notes بررسی شوند.

نسخه منتشرشده در تاریخ سند `3.9.0` است. Tag و Release URL دقیق در مستند `docs/RELEASE_NOTES_3.9.0.md` آمده است. تغییرات پس از Tag جزو محتوای Release قبلی محسوب نمی‌شوند.

### ۹.۵ دستورات مهم
```bash
# Unit + architecture
npm test

# Browser integration
npm run test:browser

# Release integrity
npm run test:release

# All CI suites locally
npm run test:all

# Optional performance/accessibility
npm run test:performance
npm run test:accessibility
```

---

## ۱۰. وضعیت فعلی و گام‌های بعدی

### ۱۰.۱ انجام‌شده
- توسعه داشبورد New Tab و مدیریت Shortcut/Group.
- تنظیمات Theme/Accent و Widget Registry.
- Clock، تقویم شمسی و Weather.
- Chrome Sync برای داده‌های منتخب و IndexedDB برای Blob آیکون‌ها.
- Backup/Restore نسخه‌دار.
- سخت‌سازی دریافت Metadata و Favicon و محدودسازی درخواست‌ها.
- Undo حذف Link/Group.
- تست‌های Unit، Browser، Reliability، Accessibility و Performance.
- انتشار نسخه 3.9.0.
- بازطراحی مستندات پروژه و انتقال گزارش‌های قدیمی به آرشیو در PR #42 (ادغام‌شده).

### ۱۰.۲ در حال انجام
- در زمان بررسی، PR #42 بسته و Merge شده است؛ PR باز فعال مرتبط با این سند در خروجی جست‌وجوی اخیر مشخص نشد.
- هیچ ادعایی درباره اجرای محلی یا انتشار نسخه جدید در این سند وجود ندارد.

### ۱۰.۳ اولویت‌های بعدی پیشنهادی
**P0 — قبل از اعلام CI سبز**
1. اصلاح `tests/release-audit.test.js` برای ساختار جدید `docs/` و وضعیت Published نسخه 3.9.0.
2. اجرای `npm run test:release` و سپس `npm run test:all` روی Commit جدید.
3. ثبت Run URL و SHA دقیق در PR/گزارش.

**P1 — امنیت و حریم خصوصی**
1. اصلاح متن CSP در `docs/SECURITY_AND_PRIVACY.md` یا پس از بررسی سازگاری، تصمیم جداگانه برای `object-src 'none'`.
2. مستندسازی صریح Google Favicon endpoint و Data Flow همه Providerها.
3. تست Redirect، Private IP، DNS rebinding و URLهای IP غیرمعمول برای Metadata fetch؛ با حفظ تصمیم محصول درباره Intranet، نتیجه باید آگاهانه ثبت شود.
4. Fault Injection برای Backup Restore بین Sync و IndexedDB.

**P2 — معماری و نگهداری**
1. اصلاح معماری مستندشده Storage برای Cacheهای Calendar/Weather.
2. ثبت ADR برای تصمیمات مهم و گزینه‌های جایگزین.
3. ایجاد ماتریس Stage/PR → Source → Test → Evidence → Residual Risk.
4. کاهش تدریجی مسئولیت‌های `newtab.js` فقط با تست رفتاری و بدون Refactor گسترده بی‌دلیل.
5. افزودن تست خودکار لینک‌های داخلی Markdown و Code Pathهای مستندات.

**P3 — تأیید عملیاتی**
1. تست واقعی Sync دو پروفایل و ثبت سناریوهای تعارض.
2. ممیزی دستی Accessibility.
3. Profiling روی دستگاه واقعی و بررسی Memory/Long Tasks.
4. بررسی فرآیند نگهداری و بازیابی امن کلید خصوصی CRX خارج از Git.

### ۱۰.۴ ریسک‌ها و موانع
- CI فعلی سبز نیست؛ Release job شکست دارد.
- Host permissions گسترده‌اند.
- Metadata fetch می‌تواند به Private/Intranet URL برسد.
- Sync بین پروفایل‌ها تراکنش توزیع‌شده نیست.
- Blob آیکون سفارشی محلی است.
- Restore جایگزینی کامل است.
- تست‌های خودکار همه سناریوهای واقعی را پوشش نمی‌دهند.

---

## ۱۱. نکات مهم برای ایجنت جدید

### ۱۱.۱ ترتیب پیشنهادی مطالعه
1. `README.md` — معرفی و نقطه شروع.
2. `docs/README.md` — نقشه مستندات.
3. `manifest.json` — مرزهای Extension و Permissionها.
4. `newtab.html` — ساختار UI و ترتیب Scriptها.
5. `newtab.js` — جریان اصلی برنامه.
6. `docs/ARCHITECTURE.md` — نقشه معماری.
7. `js/storage.js` و `js/data-transaction.js` — Persistence و Mutation.
8. `js/backup-manager.js` — Backup/Restore.
9. `js/site-title.js` و `js/icon-manager.js` — مرز شبکه و امنیت.
10. `js/settings-manager.js` و `js/widget-settings-registry.js` — Settings.
11. پوشه‌های `js/calendar/` و `js/weather/`.
12. تست متناظر هر تغییری که قصد انجام آن را دارید.
13. `docs/SECURITY_AND_PRIVACY.md`, `docs/DATA_STORAGE_AND_RECOVERY.md`, `docs/TESTING.md`, `docs/RELEASING.md`.

### ۱۱.۲ هشدارها و Gotchas
- **ترتیب Scriptها قرارداد است.** جابه‌جایی می‌تواند Global dependency را بشکند.
- **هیچ Remote JavaScript اضافه نکنید.** CSP و Release tests این مرز را کنترل می‌کنند.
- **Host permissions گسترده‌اند.** Permission جدید یا تغییر آن نیازمند Threat Review و توضیح کاربرمحور است.
- **Private/Intranet URLها بخشی از تصمیم فعلی محصول‌اند.** حذف آن‌ها بدون تصمیم محصول مجاز نیست؛ اما این پشتیبانی ریسک SSRF/Network access را حذف نمی‌کند.
- **Web Locks فقط محلی‌اند.** درباره Cross-device atomicity ادعا نکنید.
- **IndexedDB با Chrome Sync همگام نمی‌شود.** Blob آیکون سفارشی را Sync فرض نکنید.
- **Backup Import Merge نیست.** قبل از Restore، Backup بگیرید.
- **Settings Weather دو مسیر Enabled سازگار دارد.** ساختار را بدون Migration تغییر ندهید.
- **Cache داده مرجع نیست.** داده Cache می‌تواند Stale باشد.
- **تست سبز روی Commit قبلی، Commit فعلی را تأیید نمی‌کند.**
- **تغییر مستندات باید با کد و تست هم‌زمان باشد.** گزارش تاریخی را به‌عنوان وضعیت فعلی معرفی نکنید.
- **کلید خصوصی CRX هرگز وارد Repository نشود.**
- **تغییرات بعد از Tag در Release منتشرشده قبلی نیستند.**

### ۱۱.۳ قواعد و Conventionهای توسعه
- تغییر را کوچک و متمرکز نگه دارید؛ از Refactor نامرتبط خودداری کنید.
- پیش از تغییر رفتار، تست موجود و مسیر فراخوانی را بخوانید.
- برای Bug، ابتدا Regression test اضافه کنید؛ سپس Fix.
- برای تغییر Schema، Backup v1/v2 و سازگاری داده‌های موجود را بررسی کنید.
- برای تغییر نسخه، هر سه فایل Manifest/Package/Lockfile را همسان کنید.
- در هر تغییر محصولی، CHANGELOG و README/Topic docs مرتبط را به‌روز کنید.
- تست‌ها را روی SHA نهایی اجرا و نتیجه را با SHA گزارش کنید.
- برای تغییر معماری، ADR یا سند تصمیم ثبت کنید.
- حذف/بازنویسی داده کاربر، تغییر Permission و تغییر فرمت ذخیره‌سازی را High Impact تلقی کنید.
- تست دستی انجام‌نشده را Pass گزارش نکنید.

### ۱۱.۴ مستندات مرجع
- `README.md`
- `CONTRIBUTING.md`
- `CHANGELOG.md`
- `docs/README.md`
- `docs/ARCHITECTURE.md`
- `docs/FEATURES.md`
- `docs/DATA_STORAGE_AND_RECOVERY.md`
- `docs/SECURITY_AND_PRIVACY.md`
- `docs/TESTING.md`
- `docs/RELEASING.md`
- `docs/EXTENSION_ID.md`
- `docs/RELEASE_NOTES_3.9.0.md`
- `docs/DOCUMENTATION_ENGINEERING_AUDIT_2026-12-18.md`
- `docs/PRODUCTION_HARDENING_AUDIT.md`
- `docs/archive/` برای اسناد تاریخی؛ محتوای آرشیو را با وضعیت جاری اشتباه نگیرید.

---

## پیوست A — متادیتای Repository در زمان تهیه سند

| مشخصه | مقدار |
|---|---|
| Repository | `farahbakhsh3/QuickLinks` |
| Default branch | `main` |
| Base commit | `32391a4f66f24f58de80dd87c5131842843f0c17` |
| آخرین Merge مرتبط | PR #42 — بازسازی مستندات |
| نسخه Manifest/Package | `3.9.0` |
| License | `GPL-3.0-only` |
| Workflow | `.github/workflows/tests.yml` |
| CI run مبنا | `50281074258` — Failure در Release job |

## پیوست B — مواردی که Agent باید پیش از تغییر حساس دوباره بررسی کند

این سند Snapshot وضعیت در تاریخ درج‌شده است و جایگزین بررسی کد جاری نیست. قبل از هر تغییر در موارد زیر، فایل و تست مرتبط را از همان Branch/Commit دوباره بخوانید:
- Schema ذخیره‌سازی و Migration؛
- منطق Lock/Transaction و ترتیب Commit؛
- محدودیت‌های دقیق Backup و رفتار Rollback؛
- مجوزها و CSP؛
- مسیرهای Network Fetch و Redirect؛
- نسخه‌ها، Release tag و CI؛
- Extension ID و نگهداری کلید خصوصی.

**اصل نهایی:** اگر رفتار از کد و تست قابل اثبات نیست، آن را به‌عنوان واقعیت قطعی بیان نکنید؛ آن را «نامشخص»، «فرضیه» یا «نیازمند آزمون» ثبت کنید.
