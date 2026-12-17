(function (global) {
  "use strict";

  const ROOT = "https://raw.githubusercontent.com/MiladJoodi/FarsiUI/main/calendar/years/";
  const LUNAR_API = "https://www.persian-calendar.com/api/calendar";
  const PREFIX = "quicklinks_calendar_year_";
  const LUNAR_PREFIX = "quicklinks_lunar_month_";
  const INTERVAL = 86400000;
  const MAX_RESPONSE_BYTES = 1024 * 1024;
  const REQUEST_TIMEOUT_MS = 10000;
  let bundled = null;

  function valid(item, year) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.date !== "string" ||
      !(typeof item.title === "string" || typeof item.title?.fa === "string") ||
      typeof item.isHoliday !== "boolean"
    ) return false;

    const match = new RegExp("^" + year + "-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$").exec(item.date);
    if (!match || !global.JalaliDate?.monthLength) return false;

    const month = Number(item.date.slice(5, 7));
    const day = Number(item.date.slice(8, 10));
    return day <= global.JalaliDate.monthLength(year, month);
  }

  function normalize(year, holidays, events) {
    const all = [
      ...(Array.isArray(holidays?.items) ? holidays.items : []),
      ...(Array.isArray(events?.items) ? events.items : []),
    ];
    if (!all.length || all.length > 1000 || !all.every((item) => valid(item, year)))
      throw new Error("Invalid calendar dataset.");

    const map = new Map();
    for (const item of all) {
      const title = typeof item.title === "string" ? item.title : item.title.fa;
      const id = String(item.id || item.date + "-" + title);
      map.set(id, {
        id,
        date: item.date,
        title,
        isHoliday: item.isHoliday,
        categories: Array.isArray(item.categories)
          ? item.categories.filter((value) => typeof value === "string").slice(0, 8)
          : [],
      });
    }

    return {
      schemaVersion: 1,
      year,
      dataVersion: [holidays.dataVersion || "unknown", events.dataVersion || "unknown"].join("+"),
      source: "FarsiUI / University of Tehran Calendar Center",
      items: [...map.values()].sort((a, b) => a.date.localeCompare(b.date)),
    };
  }

  async function json(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let reader;

    try {
      const response = await fetch(url, {
        credentials: "omit",
        cache: "no-cache",
        signal: controller.signal,
      });
      if (!response.ok) throw new Error("HTTP " + response.status);

      const contentLength = Number(response.headers.get("content-length"));
      if (Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES)
        throw new Error("Calendar response too large.");

      if (!response.body?.getReader)
        throw new Error("Calendar response streaming is unavailable.");

      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let text = "";
      let bytesRead = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        bytesRead += value.byteLength;
        if (bytesRead > MAX_RESPONSE_BYTES) {
          await reader.cancel();
          throw new Error("Calendar response too large.");
        }
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();

      try {
        return JSON.parse(text);
      } catch {
        throw new Error("Calendar response contains invalid JSON.");
      }
    } catch (error) {
      if (error?.name === "AbortError")
        throw new Error("Calendar request timed out.");
      throw error;
    } finally {
      clearTimeout(timeout);
      if (reader) {
        try { reader.releaseLock(); } catch {}
      }
    }
  }

  async function bundledYear(year) {
    if (year !== 1405) return null;
    if (bundled) return bundled;

    const data = await json("data/calendar/1405.json");
    if (data.year !== year || !Array.isArray(data.items) || !data.items.every((item) => valid(item, year)))
      throw new Error("Bundled calendar invalid.");

    bundled = {
      schemaVersion: 1,
      year,
      dataVersion: data.sourceVersions ? Object.values(data.sourceVersions).join("+") : "bundled",
      source: data.source || "bundled",
      items: data.items.map((item) => ({
        id: String(item.id),
        date: item.date,
        title: typeof item.title === "string" ? item.title : item.title.fa,
        isHoliday: item.isHoliday,
        categories: Array.isArray(item.categories)
          ? item.categories.filter((value) => typeof value === "string").slice(0, 8)
          : [],
      })),
    };
    return bundled;
  }

  async function cacheRead(year) {
    if (!global.chrome?.storage?.local) return null;
    const result = await chrome.storage.local.get(PREFIX + year);
    const data = result[PREFIX + year];
    return data && data.year === year && Array.isArray(data.items) && data.items.every((item) => valid(item, year))
      ? data
      : null;
  }

  async function cacheWrite(year, data) {
    if (global.chrome?.storage?.local)
      await chrome.storage.local.set({ [PREFIX + year]: { ...data, cachedAt: Date.now() } });
  }

  async function remote(year) {
    const base = ROOT + year + "/";
    const [holidays, events] = await Promise.all([
      json(base + "holidays.json"),
      json(base + "events.json"),
    ]);
    if (holidays.year !== year || events.year !== year)
      throw new Error("Calendar year mismatch.");
    return normalize(year, holidays, events);
  }

  async function loadYear(year, onUpdate) {
    const [base, cached] = await Promise.all([
      bundledYear(year).catch(() => null),
      cacheRead(year).catch(() => null),
    ]);
    let current = cached || base;
    if (current) onUpdate?.(current);

    if (!cached || Date.now() - (cached.cachedAt || 0) >= INTERVAL) {
      try {
        const fresh = await remote(year);
        await cacheWrite(year, fresh);
        current = fresh;
        onUpdate?.(fresh);
      } catch (error) {
        if (!current) throw error;
      }
    }
    return current;
  }

  function validLunarCache(cached, year, month) {
    if (
      !cached ||
      cached.year !== year ||
      cached.month !== month ||
      !Number.isFinite(cached.cachedAt) ||
      !cached.days ||
      typeof cached.days !== "object" ||
      Array.isArray(cached.days)
    ) return false;

    const entries = Object.entries(cached.days);
    if (!entries.length || entries.length > 31) return false;
    return entries.every(([date, value]) => {
      const match = /^(\\d{4})-(\\d{2})-(\\d{2})$/.exec(date);
      if (!match || Number(match[1]) !== year || Number(match[2]) !== month) return false;
      const solarDay = Number(match[3]);
      return (
        solarDay >= 1 &&
        solarDay <= global.JalaliDate.monthLength(year, month) &&
        value &&
        typeof value === "object" &&
        Number.isInteger(value.year) &&
        value.year >= 1 &&
        value.year <= 9999 &&
        Number.isInteger(value.month) &&
        value.month >= 1 &&
        value.month <= 12 &&
        Number.isInteger(value.day) &&
        value.day >= 1 &&
        value.day <= 30 &&
        typeof value.monthName === "string" &&
        typeof value.verified === "boolean" &&
        typeof value.estimate === "boolean"
      );
    });
  }

  async function loadLunarMonth(year, month) {
    if (
      !Number.isInteger(year) ||
      year < 1 ||
      year > 9999 ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) throw new Error("Invalid Jalali year or month.");

    const key = LUNAR_PREFIX + year + "_" + month;
    let cached = null;
    if (global.chrome?.storage?.local) {
      try {
        const result = await chrome.storage.local.get(key);
        const candidate = result[key];
        if (validLunarCache(candidate, year, month)) cached = candidate;
        if (cached && Date.now() - cached.cachedAt < INTERVAL) return cached.days;
      } catch {}
    }

    try {
      const payload = await json(
        LUNAR_API + "?year=" + encodeURIComponent(year) + "&month=" + encodeURIComponent(month),
      );
      if (
        payload.year !== year ||
        payload.month !== month ||
        !Array.isArray(payload.calendar) ||
        payload.calendar.length < 1 ||
        payload.calendar.length > 6 ||
        !payload.calendar.every((week) => Array.isArray(week) && week.length <= 7)
      ) throw new Error("Invalid lunar calendar response.");

      const days = {};
      for (const week of payload.calendar) {
        for (const cell of week) {
          if (!cell || typeof cell !== "object") continue;
          const solar = cell.sh;
          const hijri = cell.hijri;
          if (!solar && !hijri) continue;
          if (
            !solar ||
            !hijri ||
            solar.year !== year ||
            solar.month !== month ||
            !Number.isInteger(solar.day) ||
            solar.day < 1 ||
            solar.day > global.JalaliDate.monthLength(year, month) ||
            !Number.isInteger(hijri.year) ||
            hijri.year < 1 ||
            hijri.year > 9999 ||
            !Number.isInteger(hijri.month) ||
            hijri.month < 1 ||
            hijri.month > 12 ||
            !Number.isInteger(hijri.day) ||
            hijri.day < 1 ||
            hijri.day > 30
          ) throw new Error("Invalid lunar calendar date.");
          const date = [
            year,
            String(month).padStart(2, "0"),
            String(solar.day).padStart(2, "0"),
          ].join("-");
          if (Object.hasOwn(days, date))
            throw new Error("Duplicate solar date in lunar calendar.");
          days[date] = {
            year: hijri.year,
            month: hijri.month,
            day: hijri.day,
            monthName: typeof hijri.month_name_fa === "string"
              ? hijri.month_name_fa.slice(0, 40)
              : "",
            verified: hijri.estimate === false,
            estimate: hijri.estimate === true,
          };
        }
      }
      if (!Object.keys(days).length)
        throw new Error("No valid lunar dates in response.");

      if (global.chrome?.storage?.local) {
        try {
          await chrome.storage.local.set({
            [key]: { year, month, days, cachedAt: Date.now() },
          });
        } catch {}
      }
      return days;
    } catch (error) {
      if (cached) return cached.days;
      throw error;
    }
  }

  global.CalendarDataManager = { loadYear, loadLunarMonth, normalize, valid };
})(globalThis);
