const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const projectRoot = path.resolve(__dirname, "..");

function loadModule(relativePath, exportExpression, extra = {}) {
  const source = fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
  const sandbox = {
    console,
    URL,
    Blob,
    JSON,
    Date,
    crypto: { randomUUID: () => "test-uuid" },
    ...extra,
  };
  return vm.runInNewContext(`${source}\n${exportExpression}`, sandbox);
}

test("LinkManager validates only absolute HTTP and HTTPS URLs", () => {
  const manager = loadModule("js/link-manager.js", "LinkManager");
  assert.equal(manager.validateUrl("https://example.com"), true);
  assert.equal(manager.validateUrl("http://localhost:8080/path"), true);
  assert.equal(manager.validateUrl("https://user:pass@example.com"), false);
  assert.equal(manager.validateUrl("https://example.com/" + "x".repeat(2050)), false);
  assert.equal(manager.validateUrl("https://"), false);
  assert.equal(manager.validateUrl("javascript:alert(1)"), false);
  assert.equal(manager.validateUrl("file:///tmp/test"), false);
  assert.equal(manager.validateUrl("not a url"), false);
  assert.equal(manager.validateUrl(""), false);
});

test("SiteTitleFetcher rejects malformed, credentialed, and oversized URLs before network access", async () => {
  let fetchCalls = 0;
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher", {
    fetch: async () => { fetchCalls++; throw new Error("network must not be used"); },
    AbortController,
    setTimeout,
    clearTimeout,
    TextDecoder,
  });
  await assert.rejects(() => fetcher.fetchTitle("javascript:alert(1)"), /آدرس/);
  await assert.rejects(() => fetcher.fetchTitle("https://user:pass@example.com"), /آدرس/);
  await assert.rejects(() => fetcher.fetchTitle("https://" + "a".repeat(2050) + ".com"), /آدرس/);
  await assert.rejects(() => fetcher.fetchTitle("https://"), /آدرس/);
  assert.equal(fetchCalls, 0);
});

test("LinkManager adds HTTPS to bare addresses without duplicating HTTP(S) prefixes", () => {
  const manager = loadModule("js/link-manager.js", "LinkManager");
  assert.equal(manager.normalizeUrl("example.com"), "https://example.com");
  assert.equal(manager.normalizeUrl("  example.com/path  "), "https://example.com/path");
  assert.equal(manager.normalizeUrl("http://example.com"), "http://example.com");
  assert.equal(manager.normalizeUrl("HTTPS://example.com"), "HTTPS://example.com");
  assert.equal(manager.normalizeUrl("example.com:8080/path"), "https://example.com:8080/path");
  assert.equal(manager.normalizeUrl(""), "");
});

test("Add-link form uses a local default icon and guards asynchronous preview results", () => {
  const source = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  assert.match(source, /this\.iconManager\.attachFallback\(this\.\$\("iconPreview"\),\s*this\.iconManager\.defaultIcon\(\)\)/);
  assert.match(source, /async fetchSiteMetadata\(\)/);
  assert.match(source, /requestId !== this\.#titleFetchSequence/);
  assert.match(source, /this\.\$\("linkUrl"\)\.value\.trim\(\) !== rawUrl/);
  assert.match(source, /this\.fetchSiteMetadata\(\)/);
});

test("LinkManager creates a normalized shortcut record", () => {
  const manager = loadModule("js/link-manager.js", "LinkManager");
  const link = manager.create(
    "  Example  ",
    " https://example.com ",
    "general",
  );
  assert.equal(link.id, "test-uuid");
  assert.equal(link.title, "Example");
  assert.equal(link.url, "https://example.com");
  assert.equal(link.groupId, "general");
  assert.equal(typeof link.order, "number");
});

test("LinkManager reorders cards and preserves all records", () => {
  const manager = loadModule("js/link-manager.js", "LinkManager");
  const input = [
    { id: "a", order: 1 },
    { id: "b", order: 2 },
    { id: "c", order: 3 },
  ];
  const result = manager.reorder(input, "a", "c");
  assert.deepEqual(
    JSON.parse(JSON.stringify(result)).map((x) => x.id),
    ["b", "c", "a"],
  );
  assert.deepEqual(
    JSON.parse(JSON.stringify(input)).map((x) => x.id),
    ["a", "b", "c"],
  );
});

test("GroupManager creates a group with a generated id", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const group = manager.create("  Work  ");
  assert.equal(group.id, "test-uuid");
  assert.equal(group.name, "Work");
});

test("GroupManager enforces the seven custom-group limit", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const groups = [{ id: "general", name: "General" },
    ...Array.from({ length: 7 }, (_, index) => ({ id: String(index), name: `Group ${index}` }))];
  assert.equal(manager.MAX_GROUPS, 7);
  assert.throws(() => manager.create("One more", groups), /۷ گروه/);
  assert.equal(manager.create("Seventh", groups.slice(0, 7)).name, "Seventh");
});

test("GroupManager rejects empty and duplicate group names", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const groups = [{ id: "general", name: "General" }, { id: "work", name: "Work" }];
  assert.throws(() => manager.create("  ", groups), /نام گروه/);
  assert.throws(() => manager.create("work", groups), /از قبل/);
});

test("GroupManager enforces the same 35-character name limit as backup import", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const groups = [{ id: "general", name: "General" }, { id: "work", name: "Work" }];
  assert.equal(manager.MAX_GROUP_NAME_LENGTH, 35);
  assert.equal(manager.create("G".repeat(35), groups).name.length, 35);
  assert.throws(() => manager.create("G".repeat(36), groups), /۳۵ نویسه/);
  assert.throws(() => manager.rename(groups[1], "P".repeat(36), groups), /۳۵ نویسه/);
});

test("GroupManager renames a custom group without changing its id", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const groups = [{ id: "general", name: "General" }, { id: "work", name: "Work" }];
  const renamed = manager.rename(groups[1], "  Projects  ", groups);
  assert.deepEqual(JSON.parse(JSON.stringify(renamed)), { id: "work", name: "Projects" });
  assert.throws(() => manager.rename(groups[1], "General", groups), /از قبل/);
  assert.throws(() => manager.rename(groups[0], "Default", groups), /عمومی/);
});

test("Group filter controls provide inline actions and an add-group control", () => {
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  const groups = fs.readFileSync(path.join(projectRoot, "js/app/controllers/groups-controller.js"), "utf8");
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  assert.match(groups, /data-group-menu-toggle/);
  assert.match(groups, /data-rename-group/);
  assert.match(groups, /data-delete-group/);
  assert.match(groups, /id="addGroupBtn"/);
  assert.match(groups, /this\.groupManager\.MAX_GROUPS/);
  assert.match(source, /new QuickLinksGroupsController/);
  assert.doesNotMatch(html, /manageGroupsBtn|groupDialog|groupForm/);
});

test("GroupManager moves links to General when a group is deleted", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  const data = {
    groups: [
      { id: "general", name: "General" },
      { id: "work", name: "Work" },
    ],
    links: [
      { id: "one", groupId: "work" },
      { id: "two", groupId: "general" },
    ],
  };
  const result = manager.remove(data, "work");
  assert.deepEqual(
    result.groups.map((g) => g.id),
    ["general"],
  );
  assert.deepEqual(
    result.links.map((l) => l.groupId),
    ["general", "general"],
  );
});

test("GroupManager prevents deleting the General group", () => {
  const manager = loadModule("js/group-manager.js", "GroupManager");
  assert.throws(
    () => manager.remove({ groups: [{ id: "general" }], links: [] }, "general"),
    /عمومی/,
  );
});

test("StorageService saves and reloads sync data", async () => {
  const store = {};
  const chrome = {
    storage: {
      sync: {
        async get(keys) {
          if (keys === null) return { ...store };
          if (typeof keys === "string")
            return keys in store ? { [keys]: store[keys] } : {};
          if (Array.isArray(keys))
            return Object.fromEntries(
              keys.filter((k) => k in store).map((k) => [k, store[k]]),
            );
          return {};
        },
        async set(values) {
          Object.assign(store, values);
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys])
            delete store[key];
        },
      },
      local: {
        async get(key) {
          return key in store ? { [key]: store[key] } : {};
        },
        async set(values) {
          Object.assign(store, values);
        },
        async remove(key) {
          delete store[key];
        },
      },
    },
  };
  const service = loadModule("js/storage.js", "StorageService", { chrome });
  const expected = {
    links: [
      {
        id: "a",
        title: "A",
        url: "https://a.example/",
        groupId: "general",
        order: 1,
      },
    ],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "light" },
  };
  await service.save(expected);
  const actual = await service.load();
  assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected);
});

test("StorageService rejects unsafe or inconsistent records loaded from Sync", () => {
  const service = loadModule("js/storage.js", "StorageService");
  const groups = [{ id: "general", name: "General" }];
  const link = { id: "one", title: "Example", url: "https://example.com", groupId: "general", order: 1 };
  assert.equal(service.normalize({ links: [link], groups }).links[0].url, "https://example.com/");

  for (const url of ["javascript:alert(1)", "data:text/html,test", "file:///tmp/test", "https://user:pass@example.com", "https://"]) {
    assert.throws(
      () => service.normalize({ links: [{ ...link, url }], groups }),
      /HTTP و HTTPS|آدرس یکی از لینک‌ها/,
    );
  }
  assert.throws(() => service.normalize({ links: [link, { ...link, id: "two", groupId: "missing" }], groups }), /اطلاعات یکی از لینک‌ها/);
  assert.throws(() => service.normalize({ links: [link, { ...link, title: "Duplicate" }], groups }), /شناسه لینک ذخیره‌شده تکراری/);
  assert.throws(() => service.normalize({ links: [link], groups: [{ id: "general", name: "G".repeat(36) }] }), /اطلاعات یکی از گروه‌ها/);
});

test("StorageService enforces the import compatibility cap and normalized link identity", () => {
  const service = loadModule("js/storage.js", "StorageService");
  const groupManager = loadModule("js/group-manager.js", "GroupManager");
  const groups = [
    { id: "general", name: "General" },
    ...Array.from({ length: 99 }, (_, index) => ({ id: `group-${index}`, name: `Group ${index}` })),
  ];
  assert.equal(service.MAX_GROUPS, 100);
  assert.equal(groupManager.MAX_GROUPS, 7);
  assert.equal(service.normalize({ links: [], groups }).groups.length, 100);
  assert.throws(
    () => service.normalize({ links: [], groups: [...groups, { id: "extra", name: "Extra" }] }),
    /تعداد گروه‌های ذخیره‌شده/,
  );

  const link = { id: "item-1", title: "Item", url: "https://item.example", groupId: "general", order: 1 };
  assert.throws(
    () => service.normalize({ links: [link, { ...link, id: " item-1 " }], groups: groups.slice(0, 1) }),
    /شناسه لینک ذخیره‌شده تکراری/,
  );
  assert.equal(
    service.normalize({ links: [{ ...link, groupId: " general " }], groups: groups.slice(0, 1) }).links[0].groupId,
    "general",
  );
  assert.throws(
    () => service.normalize({ links: [], groups: [{ id: "general", name: "General" }, { id: " general ", name: "Other" }] }),
    /شناسه یا نام گروه ذخیره‌شده تکراری/,
  );
});

test("BackupManager enforces the same group and normalized identifier invariants as Sync storage", () => {
  const storage = loadModule("js/storage.js", "StorageService");
  const backup = loadModule("js/backup-manager.js", "BackupManager", { StorageService: storage, URL });
  const groups = [
    { id: "general", name: "General" },
    ...Array.from({ length: 99 }, (_, index) => ({ id: `group-${index}`, name: `Group ${index}` })),
  ];
  const payload = {
    format: "QuickLinksBackup",
    version: 1,
    data: {
      links: [{ id: "item-1", title: "Item", url: "https://item.example", groupId: "general", order: 1 }],
      groups,
      settings: { theme: "dark" },
    },
  };
  assert.equal(backup.MAX_GROUPS, storage.MAX_GROUPS);
  assert.equal(backup.validate(payload).data.groups.length, 100);
  assert.throws(
    () => backup.validate({ ...payload, data: { ...payload.data, groups: [...groups, { id: "extra", name: "Extra" }] } }),
    /تعداد لینک‌ها یا گروه‌ها/,
  );
  assert.throws(
    () => backup.validate({
      ...payload,
      data: { ...payload.data, links: [payload.data.links[0], { ...payload.data.links[0], id: " item-1 " }] },
    }),
    /شناسه لینک تکراری/,
  );
  const normalized = backup.validate({
    ...payload,
    data: {
      ...payload.data,
      groups: [{ id: " general ", name: " General " }],
      links: [{ ...payload.data.links[0], id: " item-1 ", groupId: " general " }],
    },
  });
  assert.equal(normalized.data.groups[0].id, "general");
  assert.equal(normalized.data.links[0].id, "item-1");
  assert.equal(normalized.data.links[0].groupId, "general");
  const unsafeIconSource = backup.validate({
    ...payload,
    data: {
      ...payload.data,
      groups: [{ id: "general", name: "General" }],
      links: [{ ...payload.data.links[0], iconSourceUrl: "https://user:pass@icons.example/favicon.ico" }],
    },
  });
  assert.equal(unsafeIconSource.data.links[0].iconSourceUrl, null);
});

test("StorageService chunks a large link collection across sync records", async () => {
  const store = {};
  const chrome = {
    storage: {
      sync: {
        async get(keys) {
          if (keys === null) return { ...store };
          if (typeof keys === "string")
            return keys in store ? { [keys]: store[keys] } : {};
          return {};
        },
        async set(values) {
          Object.assign(store, values);
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys])
            delete store[key];
        },
      },
      local: {
        async get() {
          return {};
        },
        async set() {},
        async remove() {},
      },
    },
  };
  const service = loadModule("js/storage.js", "StorageService", { chrome });
  const links = Array.from({ length: 45 }, (_, i) => ({
    id: `id-${i}`,
    title: `Link ${i} ${"x".repeat(60)}`,
    url: `https://example.com/${"p".repeat(80)}/${i}`,
    groupId: "general",
    order: i,
  }));
  await service.save({
    links,
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  });
  const keys = Object.keys(store).filter((k) =>
    /^quicklinks_v2_.*_links_\d+$/.test(k),
  );
  assert.ok(keys.length > 1);
  const loaded = await service.load();
  assert.equal(loaded.links.length, links.length);
  assert.equal(loaded.links[44].id, "id-44");
});

test("BackupManager accepts valid backups and normalizes settings", async () => {
  const service = {
    normalize(data) {
      return {
        links: Array.isArray(data.links) ? data.links : [],
        groups:
          Array.isArray(data.groups) && data.groups.length
            ? data.groups
            : [{ id: "general", name: "عمومی" }],
        settings: { theme: "dark", ...(data.settings || {}) },
      };
    },
  };
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: service,
  });
  const file = {
    size: 100,
    async text() {
      return JSON.stringify({
        format: "QuickLinksBackup",
        version: 1,
        data: {
          links: [],
          groups: [{ id: "general", name: "General" }],
          settings: { theme: "light" },
        },
      });
    },
  };
  const result = await backup.read(file);
  assert.equal(result.data.settings.theme, "light");
  assert.equal(result.data.groups.length, 1);
  assert.equal(Object.keys(result.icons).length, 0);
});

test("BackupManager rejects an invalid backup format", async () => {
  const service = { normalize: (x) => x };
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: service,
  });
  await assert.rejects(
    () =>
      backup.read({
        size: 100,
        async text() {
          return JSON.stringify({
            format: "Other",
            data: { links: [], groups: [] },
          });
        },
      }),
    /ساختار یا نسخه فایل پشتیبان معتبر نیست/,
  );
});

test("StorageService keeps the previous generation when the pointer update fails", async () => {
  const store = {};
  let failPointer = false;
  const chrome = {
    storage: {
      sync: {
        async get() {
          return { ...store };
        },
        async set(values) {
          if (failPointer && values.quicklinks_meta?.storageVersion === 2)
            throw new Error("simulated metadata write failure");
          Object.assign(store, values);
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys])
            delete store[key];
        },
      },
      local: {
        async get() {
          return {};
        },
        async set() {},
        async remove() {},
      },
    },
  };
  let generation = 0;
  const service = loadModule("js/storage.js", "StorageService", {
    chrome,
    crypto: { randomUUID: () => `generation-${++generation}` },
  });
  const groups = [{ id: "general", name: "General" }];
  await service.save({
    links: [
      {
        id: "old",
        title: "Old",
        url: "https://old.example",
        groupId: "general",
        order: 1,
      },
    ],
    groups,
    settings: { theme: "dark" },
  });
  failPointer = true;
  await assert.rejects(
    () =>
      service.save({
        links: [
          {
            id: "new",
            title: "New",
            url: "https://new.example",
            groupId: "general",
            order: 1,
          },
        ],
        groups,
        settings: { theme: "light" },
      }),
    /simulated metadata write failure/,
  );
  const loaded = await service.load();
  assert.equal(loaded.links[0].id, "old");
  assert.equal(loaded.settings.theme, "dark");
  const remainingChunks = Object.keys(store).filter((key) =>
    /^quicklinks_v2_.*_links_/.test(key),
  );
  assert.equal(remainingChunks.length, 1);
  assert.ok(remainingChunks[0].includes(store.quicklinks_meta.generation));
});

test("StorageService rejects a missing chunk in the active generation", async () => {
  const chrome = {
    storage: {
      sync: {
        async get() {
          return {
            quicklinks_meta: {
              storageVersion: 2,
              generation: "test-uuid",
              chunkCount: 1,
              groups: [{ id: "general", name: "General" }],
              settings: { theme: "dark" },
            },
          };
        },
        async set() {},
        async remove() {},
      },
      local: {
        async get() {
          return {};
        },
        async set() {},
        async remove() {},
      },
    },
  };
  const service = loadModule("js/storage.js", "StorageService", { chrome });
  await assert.rejects(() => service.load(), /بخشی از اطلاعات لینک‌ها/);
});

test("BackupManager rejects unsafe URLs, duplicate ids and invalid group references", () => {
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: { normalize: (x) => x },
  });
  const base = {
    format: "QuickLinksBackup",
    version: 1,
    data: {
      groups: [{ id: "general", name: "General" }],
      links: [
        {
          id: "one",
          title: "Example",
          url: "https://example.com",
          groupId: "general",
          order: 1,
        },
      ],
      settings: { theme: "dark" },
    },
  };
  const unsafe = structuredClone(base);
  unsafe.data.links[0].url = "javascript:alert(1)";
  assert.throws(() => backup.validate(unsafe), /HTTP و HTTPS/);
  const credentialed = structuredClone(base);
  credentialed.data.links[0].url = "https://user:pass@example.com";
  assert.throws(() => backup.validate(credentialed), /بدون اطلاعات ورود/);
  const missingHost = structuredClone(base);
  missingHost.data.links[0].url = "https://";
  assert.throws(() => backup.validate(missingHost), /آدرس یکی از لینک‌ها معتبر نیست/);
  const duplicate = structuredClone(base);
  duplicate.data.links.push({ ...duplicate.data.links[0], title: "Duplicate" });
  assert.throws(() => backup.validate(duplicate), /شناسه لینک تکراری/);
  const missingGroup = structuredClone(base);
  missingGroup.data.links[0].groupId = "missing";
  assert.throws(() => backup.validate(missingGroup), /اطلاعات یکی از لینک‌ها/);
});

test("BackupManager rejects an unsupported theme and oversized backup", async () => {
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: { normalize: (x) => x },
  });
  const invalidTheme = {
    format: "QuickLinksBackup",
    version: 1,
    data: {
      links: [],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "sepia" },
    },
  };
  assert.throws(() => backup.validate(invalidTheme), /پوسته/);
  await assert.rejects(
    () =>
      backup.read({
        size: 35 * 1024 * 1024 + 1,
        async text() {
          throw new Error("File must be rejected before reading.");
        },
      }),
    /۳۵ مگابایت/,
  );
});

test("link rendering resolves cached icons concurrently and ignores stale render results", () => {
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  const view = fs.readFileSync(path.join(projectRoot, "js/app/views/links-view.js"), "utf8");
  assert.ok(source.includes("const renderId = ++renderSequence;"));
  assert.ok(view.includes("const icons = await Promise.all(links.map((link) => this.iconManager.getForLink(link)));"));
  assert.ok(view.includes("if (!isCurrentRender()) return;"));
  assert.ok(view.indexOf("const icons = await Promise.all") < view.indexOf("if (!isCurrentRender()) return;"));
  assert.match(view, /icons\[index\]/);
});

test("DataTransaction preserves committed state and rolls back an icon when sync save fails", async () => {
  let data = {
    links: [
      {
        id: "old",
        title: "Old",
        url: "https://old.example",
        groupId: "general",
        order: 1,
      },
    ],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  };
  const icons = new Map([["link-1", "old-icon"]]);
  const storage = {
    async getIcon(id) {
      return icons.get(id) ?? null;
    },
    async setIcon(id, value) {
      icons.set(id, value);
    },
    async removeIcon(id) {
      icons.delete(id);
    },
    async save() {
      throw new Error("sync unavailable");
    },
  };
  const coordinator = loadModule(
    "js/data-transaction.js",
    "DataTransaction",
  ).create(
    storage,
    () => data,
    (value) => {
      data = value;
    },
  );
  await assert.rejects(
    () =>
      coordinator.commit(
        (next) => ({
          ...next,
          links: [
            ...next.links,
            {
              id: "new",
              title: "New",
              url: "https://new.example",
              groupId: "general",
              order: 2,
            },
          ],
        }),
        { id: "link-1", data: "new-icon" },
      ),
    /sync unavailable/,
  );
  assert.equal(data.links.length, 1);
  assert.equal(data.links[0].id, "old");
  assert.equal(icons.get("link-1"), "old-icon");
});

test("DataTransaction publishes data and icon changes only after storage succeeds", async () => {
  let data = {
    links: [],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  };
  const icons = new Map();
  const storage = {
    async getIcon(id) {
      return icons.get(id) ?? null;
    },
    async setIcon(id, value) {
      icons.set(id, value);
    },
    async removeIcon(id) {
      icons.delete(id);
    },
    async save() {},
  };
  const coordinator = loadModule(
    "js/data-transaction.js",
    "DataTransaction",
  ).create(
    storage,
    () => data,
    (value) => {
      data = value;
    },
  );
  const result = await coordinator.commit(
    (next) => ({ ...next, settings: { theme: "light" } }),
    { id: "link-2", data: "custom-icon" },
  );
  assert.equal(result.settings.theme, "light");
  assert.equal(data.settings.theme, "light");
  assert.equal(icons.get("link-2"), "custom-icon");
});

test("DataTransaction serializes concurrent updates against the latest committed state", async () => {
  let data = {
    links: [],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  };
  let saveCount = 0;
  const storage = {
    async getIcon() {
      return null;
    },
    async setIcon() {},
    async removeIcon() {},
    async save() {
      saveCount++;
      if (saveCount === 1)
        await new Promise((resolve) => setTimeout(resolve, 20));
    },
  };
  const coordinator = loadModule(
    "js/data-transaction.js",
    "DataTransaction",
  ).create(
    storage,
    () => data,
    (value) => {
      data = value;
    },
  );
  const first = coordinator.commit((next) => ({
    ...next,
    links: [...next.links, { id: "a" }],
  }));
  const second = coordinator.commit((next) => ({
    ...next,
    links: [...next.links, { id: "b" }],
  }));
  await Promise.all([first, second]);
  assert.deepEqual(
    data.links.map((link) => link.id),
    ["a", "b"],
  );
  assert.equal(saveCount, 2);
});

test("DataTransaction reloads the latest persisted state under a cross-page Web Lock", async () => {
  let persisted = {
    links: [],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  };
  let lockQueue = Promise.resolve();
  const locks = {
    request(_name, _options, callback) {
      const task = lockQueue.then(callback, callback);
      lockQueue = task.catch(() => undefined);
      return task;
    },
  };
  const clone = (value) => JSON.parse(JSON.stringify(value));
  const storage = {
    async load() { return clone(persisted); },
    async save(value) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      persisted = clone(value);
    },
    async getIcon() { return null; },
    async setIcon() {},
    async removeIcon() {},
  };
  const createCoordinator = () => {
    let local = clone(persisted);
    return loadModule("js/data-transaction.js", "DataTransaction", {
      navigator: { locks },
    }).create(storage, () => local, (value) => { local = value; });
  };
  const first = createCoordinator();
  const second = createCoordinator();
  await Promise.all([
    first.commit((next) => ({ ...next, links: [...next.links, { id: "first" }] })),
    second.commit((next) => ({ ...next, links: [...next.links, { id: "second" }] })),
  ]);
  assert.deepEqual(persisted.links.map((item) => item.id).sort(), ["first", "second"]);
});

test("StorageService refuses to replace a newer Chrome Sync generation", async () => {
  const store = {
    quicklinks_meta: {
      storageVersion: 2,
      generation: "active",
      chunkCount: 1,
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark" },
    },
    quicklinks_v2_active_links_0: [{
      id: "existing", title: "Existing", url: "https://existing.example",
      groupId: "general", order: 1,
    }],
  };
  const chrome = {
    storage: {
      sync: {
        async get(key) {
          if (key === "quicklinks_meta") return { quicklinks_meta: store.quicklinks_meta };
          return { ...store };
        },
        async set(values) {
          Object.assign(store, values);
          if (Object.keys(values).some((key) => key.startsWith("quicklinks_v2_conflict-test_links_"))) {
            store.quicklinks_meta = {
              storageVersion: 2,
              generation: "other-context",
              chunkCount: 1,
              groups: [{ id: "general", name: "General" }],
              settings: { theme: "light" },
            };
            store.quicklinks_v2_other_context_links_0 = [{
              id: "other", title: "Other", url: "https://other.example",
              groupId: "general", order: 1,
            }];
          }
        },
        async remove(keys) {
          for (const key of Array.isArray(keys) ? keys : [keys]) delete store[key];
        },
      },
      local: { async get() { return {}; }, async set() {}, async remove() {} },
    },
  };
  const service = loadModule("js/storage.js", "StorageService", {
    chrome,
    crypto: { randomUUID: () => "conflict-test" },
  });
  await service.load();
  await assert.rejects(
    () => service.save({
      links: [{ id: "new", title: "New", url: "https://new.example", groupId: "general", order: 1 }],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark" },
    }),
    /اطلاعات در دستگاه یا صفحه دیگری تغییر کرده است/,
  );
  assert.equal(store.quicklinks_meta.generation, "other-context");
  assert.ok(!Object.keys(store).some((key) => key.startsWith("quicklinks_v2_conflict-test_links_")));
});

test("UI data mutations use the transaction coordinator instead of mutating appState.data before save", () => {
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  assert.ok(source.includes("appState.transactions.commit(update, iconMutation)"));
  assert.match(source, /DataTransaction\.create\(\s*StorageService/);
  assert.ok(!source.includes("await persist()"));
  assert.ok(!source.includes("appState.data.links=appState.data.links.filter"));
  assert.ok(!/appState.data\\.settings\\.theme\\s*=(?!=)/.test(source));
});

test("SiteTitleFetcher prefers Open Graph title and decodes HTML entities", () => {
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher");
  const title = fetcher.extractTitle(
    '<html><head><meta property="og:title" content="GitHub &amp; Open Source"><title>Fallback</title></head></html>',
  );
  assert.equal(title, "GitHub & Open Source");
});

test("SiteTitleFetcher falls back to the document title and normalizes whitespace", () => {
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher");
  const title = fetcher.extractTitle(
    "<html><head><title>  Example   Website  </title></head></html>",
  );
  assert.equal(title, "Example Website");
});

test("SiteTitleFetcher reads only the HTML head and cancels the rest of a large response", async () => {
  const encoder = new TextEncoder();
  const firstChunk = encoder.encode(
    "<html><head><title>Fast title</title></head><body>",
  );
  let reads = 0;
  let cancelled = false;
  const response = {
    ok: true,
    headers: { get: () => "text/html; charset=utf-8" },
    body: {
      getReader: () => ({
        async read() {
          reads++;
          if (reads === 1) return { done: false, value: firstChunk };
          return {
            done: false,
            value: encoder.encode("x".repeat(1024 * 1024)),
          };
        },
        async cancel() {
          cancelled = true;
        },
        releaseLock() {},
      }),
    },
  };
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher", {
    fetch: async () => response,
    TextDecoder,
    AbortController,
    setTimeout,
    clearTimeout,
  });
  assert.equal(await fetcher.fetchTitle("https://example.com"), "Fast title");
  assert.equal(reads, 1);
  assert.equal(cancelled, true);
});

test("New link form automatically fetches editable titles with required HTTP/HTTPS host access", () => {
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "manifest.json"), "utf8"),
  );
  const source = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  const urlIndex = html.indexOf('id="linkUrl"');
  const titleIndex = html.indexOf('id="linkTitle"');
  assert.ok(urlIndex >= 0 && titleIndex > urlIndex);
  assert.ok(html.includes('id="titleFetchStatus"'));
  assert.ok(!html.includes('id="fetchTitleBtn"'));
  assert.deepEqual(manifest.host_permissions, ["http://*/*", "https://*/*"]);
  assert.equal(manifest.optional_host_permissions, undefined);
  assert.ok(
    manifest.content_security_policy.extension_pages.includes("connect-src"),
  );
  assert.match(source, /this\.\$\("linkUrl"\)\.onblur\s*=\s*\(\)\s*=>\s*\{/);
  assert.match(source, /this\.fetchSiteMetadata\(\);/);
  assert.ok(!source.includes("chrome.permissions.request"));
  assert.ok(!source.includes("chrome.permissions.contains"));
});

test("New-link metadata loading waits for title and icon and falls back on partial failure", () => {
  const source = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  const css = fs.readFileSync(path.join(projectRoot, "newtab.css"), "utf8");
  assert.match(source, /async fetchSiteMetadata\(\)/);
  assert.match(source, /Promise\.allSettled\(\[titleRequest, iconRequest\]/);
  assert.match(source, /"loading"/);
  assert.match(source, /"error"/);
  assert.match(source, /title\.value = ""/);
  assert.match(source, /this\.iconManager\.defaultIcon\(\)/);
  assert.match(source, /this\.#iconDraftKind = "default"/);
  assert.match(source, /this\.fetchSiteMetadata\(\);/);
  assert.match(css, /\.title-fetch-status\.loading::before/);
  assert.match(css, /@keyframes title-fetch-spin/);
  assert.match(html, /id="titleFetchStatus"[^>]*role="status"[^>]*aria-live="polite"/);
});

test("Group filter UI uses an All Groups button and removes the top-bar group manager", () => {
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  const groups = fs.readFileSync(path.join(projectRoot, "js/app/controllers/groups-controller.js"), "utf8");
  const topActionsStart = html.indexOf('<div class="top-actions">');
  assert.equal(html.includes('id="groupFilter"'), false);
  assert.ok(topActionsStart >= 0);
  assert.equal(html.includes('id="manageGroupsBtn"'), false);
  assert.equal(html.includes('id="groupDialog"'), false);
  assert.match(groups, /data-group-menu-toggle/);
  assert.match(groups, /data-rename-group/);
  assert.match(groups, /data-delete-group/);
  assert.match(groups, /id="addGroupBtn"/);
  assert.equal(html.includes('id="addBtn"'), false);
  assert.ok(groups.includes('data-group="all">همه گروه‌ها</button>'));
  assert.match(groups, /const groupButtons = this\.appState\.data\.groups\.map/);
  assert.ok(groups.includes("this.appState.activeGroup = button.dataset.group"));
  assert.match(source, /groupsController\.renderFilters\(\)/);
  assert.equal(source.includes("groupFilter"), false);
});

test("SiteTitleFetcher extracts a title as soon as its chunk arrives without waiting for the end of head", async () => {
  const encoder = new TextEncoder();
  let reads = 0;
  let cancelled = false;
  const response = {
    ok: true,
    headers: { get: () => "text/html; charset=utf-8" },
    body: {
      getReader: () => ({
        async read() {
          reads++;
          if (reads === 1)
            return {
              done: false,
              value: encoder.encode("<html><head><title>Early title</title>"),
            };
          return { done: false, value: encoder.encode("delayed content") };
        },
        async cancel() {
          cancelled = true;
        },
        releaseLock() {},
      }),
    },
  };
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher", {
    fetch: async () => response,
    TextDecoder,
    AbortController,
    setTimeout,
    clearTimeout,
  });
  assert.equal(await fetcher.fetchTitle("https://example.com"), "Early title");
  assert.equal(reads, 1);
  assert.equal(cancelled, true);
});

test("SiteTitleFetcher uses separate connection and response-body timeout windows", async () => {
  const delays = [];
  let nextTimer = 0;
  const fetcher = loadModule("js/site-title.js", "SiteTitleFetcher", {
    fetch: async () => ({
      ok: true,
      headers: { get: () => "text/html" },
      body: {
        getReader: () => ({
          async read() {
            return {
              done: false,
              value: new TextEncoder().encode("<title>Timed title</title>"),
            };
          },
          async cancel() {},
          releaseLock() {},
        }),
      },
    }),
    TextDecoder,
    AbortController,
    setTimeout: (_callback, delay) => {
      delays.push(delay);
      return ++nextTimer;
    },
    clearTimeout: () => {},
  });
  assert.equal(await fetcher.fetchTitle("https://example.com"), "Timed title");
  assert.deepEqual(delays, [12000, 8000]);
});

test("IconManager uses only the saved image while rendering and falls back locally", async () => {
  let fetchCalls = 0;
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return "data:image/png;base64,YQ==";
      },
    },
    fetch: async () => {
      fetchCalls++;
      throw new Error("network must not be used during rendering");
    },
  });
  const image = { src: "", onerror: null };
  const icon = await manager.getForLink({
    id: "one",
    url: "https://example.com",
  });
  manager.attachFallback(image, icon);
  assert.equal(image.src, "data:image/png;base64,YQ==");
  image.onerror();
  assert.equal(image.src, "assets/default-icons/icon48.png");
  assert.equal(fetchCalls, 0);
});

test("IconManager uses the default icon when the website URL is invalid", () => {
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
  });
  assert.equal(
    manager.directFavicon("not a url"),
    "assets/default-icons/icon48.png",
  );
});

test("Favicon fallback integration is applied to shortcut cards and icon previews", () => {
  const source = fs.readFileSync(path.join(projectRoot, "js/app/views/links-view.js"), "utf8");
  const form = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  const manifest = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "manifest.json"), "utf8"),
  );
  assert.ok(source.includes("this.iconManager.attachFallback(iconImage, icon);"));
  assert.ok(source.includes("this.iconManager.ensureForLink(link)"));
  assert.match(form, /this\.iconManager\.fetchForLink\(\{ id: targetId, url \}\)/);
  assert.ok(
    !source.includes("await IconManager.fetchDeclaredFavicon(link.url)"),
  );
  assert.match(
    form,
    /this\.iconManager\.attachFallback\(this\.\$\("iconPreview"\), this\.#iconDraft \|\| this\.iconManager\.defaultIcon\(\)\)/,
  );
  assert.match(
    manifest.content_security_policy.extension_pages,
    /img-src 'self' data: http: https:/,
  );
});

test("IconManager discovers a declared favicon from HTML and resolves relative paths", () => {
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
  });
  const html =
    '<html><head><base href="/portal/"><link rel="icon" type="image/png" sizes="32x32" href="assets/site-icon.png"><link rel="apple-touch-icon" href="/touch.png"></head></html>';
  assert.equal(
    manager.extractFavicon(html, "https://bustan.tvu.ac.ir/student/home"),
    "https://bustan.tvu.ac.ir/portal/assets/site-icon.png",
  );
});

test("IconManager prefers the largest declared icon and rejects unsafe schemes", () => {
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
  });
  const html =
    '<link rel="icon" sizes="16x16" href="/small.png"><link rel="icon" sizes="128x128" href="/large.png"><link rel="icon" href="javascript:alert(1)">';
  assert.equal(
    manager.extractFavicon(html, "https://example.com/"),
    "https://example.com/large.png",
  );
});

test("IconManager returns null when HTML has no declared favicon", () => {
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
  });
  assert.equal(
    manager.extractFavicon(
      "<html><head><title>Site</title></head></html>",
      "https://example.com/",
    ),
    null,
  );
});

test("IconManager requests HTML to discover the declared favicon and stops after the head", async () => {
  const encoder = new TextEncoder();
  let reads = 0,
    cancelled = false;
  const response = {
    ok: true,
    url: "https://example.com/final/",
    headers: { get: () => "text/html" },
    body: {
      getReader: () => ({
        async read() {
          reads++;
          if (reads === 1)
            return {
              done: false,
              value: encoder.encode(
                '<html><head><link rel="icon" href="/brand.png">',
              ),
            };
          return {
            done: false,
            value: encoder.encode("</head><body>large body"),
          };
        },
        async cancel() {
          cancelled = true;
        },
        releaseLock() {},
      }),
    },
  };
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
    fetch: async () => response,
    AbortController,
    setTimeout,
    clearTimeout,
    TextDecoder,
    URL,
  });
  assert.equal(
    await manager.fetchDeclaredFavicon("https://example.com/start"),
    "https://example.com/brand.png",
  );
  assert.equal(reads, 1);
  assert.equal(cancelled, true);
});

test("Google favicon fallback asks the service to return 404 instead of a generic missing-icon image", () => {
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
  });
  assert.match(manager.favicon("https://example.com/"), /alt=404/);
});

test("IconManager downloads a favicon image as a Blob during icon acquisition", async () => {
  let requests = 0;
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIcon() {
        return null;
      },
    },
    fetch: async () => {
      requests++;
      let read = false;
      return {
        ok: true,
        headers: { get: name => name === "content-type" ? "image/png" : null },
        body: {
          getReader: () => ({
            async read() {
              if (read) return { done: true };
              read = true;
              return { done: false, value: new Uint8Array([1, 2, 3]) };
            },
            async cancel() {},
            releaseLock() {},
          }),
        },
      };
    },
    AbortController,
    setTimeout,
    clearTimeout,
    URL,
  });
  manager.fetchDeclaredFavicon = async () => "https://example.com/brand.png";
  const result = await manager.fetchForLink({ url: "https://example.com" });
  assert.equal(requests, 1);
  assert.equal(result.kind, "auto");
  assert.equal(result.blob.type, "image/png");
  assert.equal(result.blob.size, 3);
});

test("DataTransaction rolls back a batch of icon cache changes if sync save fails", async () => {
  const data = {
    links: [],
    groups: [{ id: "general", name: "General" }],
    settings: { theme: "dark" },
  };
  const icons = new Map([["old", { dataUrl: "old-icon", kind: "custom" }]]);
  const storage = {
    async getIconRecord(id) {
      return icons.get(id) || null;
    },
    async setIcon(id, value, kind) {
      icons.set(id, { dataUrl: value, kind });
    },
    async removeIcon(id) {
      icons.delete(id);
    },
    async save() {
      throw new Error("sync failed");
    },
  };
  const coordinator = loadModule(
    "js/data-transaction.js",
    "DataTransaction",
  ).create(
    storage,
    () => data,
    () => {},
  );
  await assert.rejects(
    () =>
      coordinator.commit(
        (next) => next,
        [
          { id: "old", data: null },
          { id: "new", data: "new-icon", kind: "auto" },
        ],
      ),
    /sync failed/,
  );
  assert.deepEqual(icons.get("old"), { dataUrl: "old-icon", kind: "custom" });
  assert.equal(icons.has("new"), false);
});

test("BackupManager includes cached icon records in version 2 exports and validates them", async () => {
  const service = {
    normalize: (data) => data,
    async getIconRecord(id) {
      return { dataUrl: "data:image/png;base64,YQ==", kind: "auto" };
    },
  };
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: service,
  });
  const payload = {
    format: "QuickLinksBackup",
    version: 2,
    data: {
      links: [
        {
          id: "a",
          title: "A",
          url: "https://a.example",
          groupId: "general",
          order: 1,
        },
      ],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark" },
    },
    icons: { a: { data: "data:image/png;base64,YQ==", kind: "custom" } },
  };
  const result = backup.validate(payload);
  assert.equal(result.icons.a.kind, "custom");
  assert.equal(result.icons.a.data, "data:image/png;base64,YQ==");
});

test("StorageService persists icon Blobs in IndexedDB and migrates legacy custom icons", async () => {
  const records = new Map();
  const local = {};
  let database;
  const indexedDB = {
    open() {
      const request = {};
      queueMicrotask(() => {
        request.result = database;
        request.onupgradeneeded?.();
        request.onsuccess?.();
      });
      return request;
    },
  };
  database = {
    objectStoreNames: { contains: () => true },
    createObjectStore() {},
    transaction() {
      const transaction = {};
      transaction.objectStore = () => ({
        get(id) {
          return makeRequest(() => records.get(id));
        },
        put(record) {
          return makeRequest(() => {
            records.set(record.id, record);
            return record.id;
          });
        },
        delete(id) {
          return makeRequest(() => records.delete(id));
        },
        getAll() {
          return makeRequest(() => Array.from(records.values()));
        },
      });
      function makeRequest(action) {
        const request = {};
        queueMicrotask(() => {
          try {
            request.result = action();
            request.onsuccess?.();
            queueMicrotask(() => transaction.oncomplete?.());
          } catch (error) {
            request.error = error;
            request.onerror?.();
          }
        });
        return request;
      }
      return transaction;
    },
  };
  const chrome = {
    storage: {
      local: {
        async get(key) {
          return key in local ? { [key]: local[key] } : {};
        },
        async set(values) {
          Object.assign(local, values);
        },
        async remove(key) {
          delete local[key];
        },
      },
    },
  };
  const service = loadModule("js/storage.js", "StorageService", {
    indexedDB,
    chrome,
    Blob,
    atob,
    btoa,
  });
  const image = new Blob([new Uint8Array([1, 2, 3])], { type: "image/png" });
  await service.setIcon("automatic", image, "auto");
  const automatic = await service.getIconRecord("automatic");
  assert.equal(automatic.kind, "auto");
  assert.match(automatic.dataUrl, /^data:image\/png;base64,/);

  local.icon_legacy = "data:image/png;base64,AQID";
  const legacy = await service.getIconRecord("legacy");
  assert.equal(legacy.kind, "custom");
  assert.equal(local.icon_legacy, undefined);
  assert.equal(records.get("legacy").kind, "custom");

  await service.removeIcon("automatic");
  assert.equal(await service.getIcon("automatic"), null);
});

test("New-link form selects the active group, and leaves group blank for All groups", () => {
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  const api = vm.runInNewContext(
    `${source}\n({ setActiveGroup(value) { appState.activeGroup = value; }, selectedGroup() { return getNewLinkGroupSelection(); } })`,
    {
      document: { addEventListener() {} },
      QuickLinksApplicationState: loadModule("js/app/application-state.js", "QuickLinksApplicationState"),
      QuickLinksDOM: { byId: () => null, escapeHtml: (value) => String(value) },
      QuickLinksFeedbackController: class { toast() {} setInlineStatus() {} },
      QuickLinksLinksView: class {},
      QuickLinksLinkFormController: class {
        constructor(options) { this.appState = options.appState; }
        getNewLinkGroupSelection() { return this.appState.activeGroup === "all" ? "" : this.appState.activeGroup; }
      },
      QuickLinksGroupsController: class { groupName() { return "عمومی"; } renderFilters() {} initialize() {} },
      QuickLinksContextMenuController: class { initialize() {} },
      QuickLinksSettingsController: class {},
      QuickLinksBackupController: class {},
      QuickLinksWidgetLifecycleController: class {},
      SettingsManager: {},
      BackgroundManager: {},
      WidgetSettingsRegistry: {},
      BackupManager: {},
      GoogleSearchWidget: {},
      QuickLinksApplication: class { start() {} },
      LinkManager: {},
      IconManager: {},
      DragManager: {},
      GroupManager: {},
      SiteTitleFetcher: {},
      StorageService: {},
      CSS: { escape: (value) => value },
      window: {},
      navigator: {},
      location: {},
    },
  );
  api.setActiveGroup("work");
  assert.equal(api.selectedGroup(), "work");
  api.setActiveGroup("all");
  assert.equal(api.selectedGroup(), "");
});

test("Add-link tile is appended after visible links and is clearly identifiable", () => {
  const source = fs.readFileSync(path.join(projectRoot, "newtab.js"), "utf8");
  const view = fs.readFileSync(path.join(projectRoot, "js/app/views/links-view.js"), "utf8");
  const form = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  const css = fs.readFileSync(path.join(projectRoot, "newtab.css"), "utf8");
  assert.match(view, /createAddLinkCard\(onAddLink\)/);
  assert.match(view, /button\.className = "link-card add-link-card"/);
  assert.match(view, /button\.addEventListener\("click", onAddLink\)/);
  assert.match(source, /onAddLink: openAdd/);
  assert.match(form, /this\.fillGroupSelect\(this\.getNewLinkGroupSelection\(\)\)/);
  assert.match(html, /<select id="linkGroup" required>/);
  assert.match(css, /\.add-link-card\s*\{[^}]*border:\s*1px dashed/);
  assert.doesNotMatch(html, /id="addBtn"/);
  assert.match(form, /if\s*\(!groupId\s*\|\|\s*!this\.appState\.data\.groups\.some/);
});

test("Opening an uncached shortcut for editing uses the local default without fetching", () => {
  const source = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");
  const editStart = source.indexOf("async openEdit(id)");
  const editEnd = source.indexOf("fillGroupSelect(selected)", editStart);
  const editSource = source.slice(editStart, editEnd);
  assert.ok(editStart >= 0 && editEnd > editStart);
  assert.match(editSource, /this\.storageService\.getIconRecord\(id\)/);
  assert.doesNotMatch(editSource, /this\.iconManager\.fetchForLink/);
  assert.match(editSource, /this\.#iconDraft\s*=\s*iconRecord\?\.dataUrl\s*\|\|\s*null/);
});

test("IconManager bounds concurrent automatic favicon acquisitions", async () => {
  let active = 0;
  let maximum = 0;
  const manager = loadModule("js/icon-manager.js", "IconManager");
  manager.MAX_CONCURRENT_FETCHES = 3;
  manager.fetchForLink = async (link) => {
    active++;
    maximum = Math.max(maximum, active);
    await Promise.resolve();
    active--;
    return link.id;
  };
  const results = await Promise.all(
    Array.from({ length: 17 }, (_, index) => manager.scheduleFetch({ id: String(index) })),
  );
  assert.equal(results.length, 17);
  assert.equal(maximum, 3);
  await Promise.resolve();
  assert.equal(manager.fetchQueue.length, 0);
});

test("IconManager deduplicates queued favicon acquisition for the same URL", async () => {
  let calls = 0;
  const manager = loadModule("js/icon-manager.js", "IconManager");
  manager.fetchForLink = async () => {
    calls++;
    await Promise.resolve();
    return "shared-result";
  };
  const jobs = Array.from({ length: 5 }, (_, index) =>
    manager.scheduleFetch({ id: `shortcut-${index}`, url: "https://same.example.com" }),
  );
  const results = await Promise.all(jobs);
  assert.deepEqual(results, Array(5).fill("shared-result"));
  assert.equal(calls, 1);
  await Promise.resolve();
  assert.equal(manager.scheduledFetches.size, 0);
});

test("IconManager retries missing automatic icons only after the local six-hour cooldown", async () => {
  let now = 1000000, attempts = 0;
  const states = new Map();
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    Date: { now: () => now },
    StorageService: {
      async getIconRecord() { return null; },
      async getIconFetchState(id) { return states.get(id) || null; },
      async setIconFetchState(id, state) { states.set(id, state); },
      async clearIconFetchState(id) { states.delete(id); },
      async setIcon() {},
    },
  });
  manager.fetchForLink = async () => { attempts++; return null; };
  const link = { id: "retry", url: "https://example.com", iconType: "auto" };
  await manager.ensureForLink(link);
  await manager.ensureForLink(link);
  assert.equal(attempts, 1);
  now += 6 * 60 * 60 * 1000;
  await manager.ensureForLink(link);
  assert.equal(attempts, 2);
});

test("IconManager skips remote acquisition for custom and default icon types", async () => {
  let attempts = 0;
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: {
      async getIconRecord() { return null; },
      async getIconFetchState() { return null; },
      async setIconFetchState() {},
      async clearIconFetchState() {},
    },
  });
  manager.fetchForLink = async () => { attempts++; return null; };
  await manager.ensureForLink({ id: "custom", url: "https://example.com", iconType: "custom" });
  await manager.ensureForLink({ id: "default", url: "https://example.com", iconType: "default" });
  assert.equal(attempts, 0);
});

test("IconManager prefers a synchronized favicon source URL and returns it with the downloaded image", async () => {
  const requested = [];
  const manager = loadModule("js/icon-manager.js", "IconManager", {
    StorageService: { async getIcon() { return null; } },
    fetch: async (url) => {
      requested.push(url);
      let read = false;
      return { ok: true, headers: { get: name => name === "content-type" ? "image/png" : null },
        body: { getReader: () => ({
          async read() { if (read) return { done: true }; read = true; return { done: false, value: new Uint8Array([1]) }; },
          async cancel() {}, releaseLock() {},
        }) } };
    },
    AbortController, setTimeout, clearTimeout, URL,
  });
  manager.fetchDeclaredFavicon = async () => "https://example.com/discovered.png";
  const result = await manager.fetchForLink({ url: "https://example.com",
    iconSourceUrl: "https://cdn.example.com/icon.png" });
  assert.equal(requested[0], "https://cdn.example.com/icon.png");
  assert.equal(result.sourceUrl, "https://cdn.example.com/icon.png");
});


test("BackupManager preserves automatic icon source metadata and custom icon type", () => {
  const service = { normalize: (data) => data };
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: service,
    URL,
  });
  const result = backup.validate({
    format: "QuickLinksBackup",
    version: 2,
    data: {
      links: [
        { id: "auto", title: "Auto", url: "https://auto.example", groupId: "general", order: 1,
          iconType: "auto", iconSourceUrl: "https://cdn.example/auto.png" },
        { id: "custom", title: "Custom", url: "https://custom.example", groupId: "general", order: 2 },
      ],
      groups: [{ id: "general", name: "General" }],
      settings: { theme: "dark" },
    },
    icons: {
      custom: { data: "data:image/png;base64,YQ==", kind: "custom" },
    },
  });
  assert.equal(result.data.links[0].iconSourceUrl, "https://cdn.example/auto.png");
  assert.equal(result.data.links[0].iconType, "auto");
  assert.equal(result.data.links[1].iconType, "custom");
});


test("Manifest pins the stable Chrome extension identity for all unpacked installations", () => {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(projectRoot, "manifest.json"), "utf8"),
  );
  assert.equal(manifest.version, "5.0.5");
  assert.equal(manifest.key, "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEA4kRiSSZn4l8ZJ+NoY2gEIDcWwDNIKSTMQWBLM6oWVS7nRv5Ma6ThOaJksgvqz8hOqZIWOElO9kRwVmLy+bVCfONYSZffFCpBsb5UhCkcPGaIbNLv8vQouyvJcg3c662lT3pK9xyWDOGcsa3AEsnSZoHyIJQ7IJkShbkYLTXXYRLpBAJ7yeUIy/q6ymfCKjVcd6AVDoL631x+FCShHHNA4aafnnIauhnKrQa/ovWAys830BFy1A3hjUmukGJwl//4V1ucCPJ6eR4hGT6SPopI0LotzXernOZvn9eHWBo+08mgVmdzxuR1jphEUsY9DI9UAtaSUTg0lYHpc/YEnuNoqwIDAQAB");
  const digest = require("node:crypto")
    .createHash("sha256")
    .update(Buffer.from(manifest.key, "base64"))
    .digest();
  const extensionId = [...digest.subarray(0, 16)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .replace(/[0-9a-f]/g, (digit) => String.fromCharCode(97 + Number.parseInt(digit, 16)));
  assert.equal(extensionId, "hlemnomoachckgioealmjnlejpinebmb");
});

test("Save Link is disabled during metadata retrieval and explains the wait on hover", () => {
  const html = fs.readFileSync(path.join(projectRoot, "newtab.html"), "utf8");
  const css = fs.readFileSync(path.join(projectRoot, "newtab.css"), "utf8");
  const source = fs.readFileSync(path.join(projectRoot, "js/app/controllers/link-form-controller.js"), "utf8");

  assert.match(html, /id="saveLinkBtnWrap"[^>]*data-tooltip="[^"]+"/);
  assert.match(html, /id="saveLinkBtn" type="submit"[^>]*>ذخیره لینک/);
  assert.match(css, /\.save-link-btn-wrap\.is-loading:hover::after/);
  assert.match(source, /setMetadataLoading\(isLoading\)/);
  assert.match(source, /this\.\$\("saveLinkBtn"\)\.disabled = isLoading/);
  assert.match(source, /this\.\$\("saveLinkBtnWrap"\)\.classList\.toggle\("is-loading", isLoading\)/);
  assert.match(source, /if \(this\.#metadataLoading\)[\s\S]*?return;/);
  assert.match(source, /finally \{[\s\S]*?setMetadataLoading\(false\)/);
});

test("IconManager rejects oversized favicon responses from Content-Length before reading the body",async()=>{
  let readerRequests=0;
  const manager=loadModule("js/icon-manager.js","IconManager",{
    fetch:async()=>({ok:true,headers:{get:name=>name==="content-type"?"image/png":name==="content-length"?"4":null},body:{getReader(){readerRequests++;throw new Error("body must not be read");}}}),
    AbortController,setTimeout,clearTimeout,URL
  });
  manager.MAX_IMAGE_BYTES=3;
  assert.equal(await manager.fetchImage("https://example.com/large.png"),null);
  assert.equal(readerRequests,0);
});
test("IconManager cancels a streamed favicon as soon as the byte limit is exceeded",async()=>{
  let reads=0,cancelled=false;
  const manager=loadModule("js/icon-manager.js","IconManager",{
    fetch:async()=>({ok:true,headers:{get:name=>name==="content-type"?"image/png":null},body:{getReader:()=>({
      async read(){reads++;return reads===1?{done:false,value:new Uint8Array([1,2])}:{done:false,value:new Uint8Array([3,4])};},
      async cancel(){cancelled=true;},releaseLock(){}
    })}}),
    AbortController,setTimeout,clearTimeout,URL
  });
  manager.MAX_IMAGE_BYTES=3;
  assert.equal(await manager.fetchImage("https://example.com/large.png"),null);
  assert.equal(reads,2);assert.equal(cancelled,true);
});

test("StorageService rejects a payload over the total Sync quota before writing and preserves the active generation",async()=>{
  const store={};let writes=0;
  const chrome={storage:{sync:{
    async get(){return {...store};},
    async set(values){writes++;Object.assign(store,values);},
    async remove(keys){for(const key of Array.isArray(keys)?keys:[keys])delete store[key];}
  },local:{async get(){return {};},async set(){},async remove(){}}}};
  const service=loadModule("js/storage.js","StorageService",{chrome});
  const groups=[{id:"general",name:"General"}];
  await service.save({links:[{id:"saved",title:"Saved",url:"https://saved.example",groupId:"general",order:1}],groups,settings:{theme:"dark"}});
  const activeGeneration=store.quicklinks_meta.generation;writes=0;
  const oversized=Array.from({length:100},(_,i)=>({id:"large-"+i,title:"L".repeat(65),url:"https://example.com/"+ "x".repeat(1700) + "/" + i,groupId:"general",order:i}));
  await assert.rejects(()=>service.save({links:oversized,groups,settings:{theme:"dark"}}),/حجم کلی اطلاعات از ظرفیت Chrome Sync/);
  assert.equal(writes,0);assert.equal(store.quicklinks_meta.generation,activeGeneration);
  assert.equal((await service.load()).links[0].id,"saved");
});
test("StorageService removes partially written chunks when a generation write fails",async()=>{
  const store={};let failChunk=false;
  const chrome={storage:{sync:{
    async get(){return {...store};},
    async set(values){
      Object.assign(store,values);
      if(failChunk&&Object.keys(values).some(key=>/^quicklinks_v2_.*_links_/.test(key)))throw new Error("simulated partial chunk write failure");
    },
    async remove(keys){for(const key of Array.isArray(keys)?keys:[keys])delete store[key];}
  },local:{async get(){return {};},async set(){},async remove(){}}}};
  let generation=0;
  const service=loadModule("js/storage.js","StorageService",{chrome,crypto:{randomUUID:()=>"cleanup-"+(++generation)}});
  const groups=[{id:"general",name:"General"}];
  await service.save({links:[{id:"old",title:"Old",url:"https://old.example",groupId:"general",order:1}],groups,settings:{theme:"dark"}});
  const activeGeneration=store.quicklinks_meta.generation;failChunk=true;
  await assert.rejects(()=>service.save({links:[{id:"new",title:"N".repeat(60),url:"https://new.example",groupId:"general",order:1}],groups,settings:{theme:"light"}}),/simulated partial chunk write failure/);
  assert.equal(store.quicklinks_meta.generation,activeGeneration);
  const remaining=Object.keys(store).filter(key=>/^quicklinks_v2_.*_links_/.test(key));
  assert.equal(remaining.length,1);assert.ok(remaining[0].includes(activeGeneration));
  assert.equal((await service.load()).links[0].id,"old");
});


test("BackupManager rejects oversized files before reading their contents", async () => {
  const backup = loadModule("js/backup-manager.js", "BackupManager", {
    StorageService: { normalize: (value) => value },
  });
  let readCalled = false;
  await assert.rejects(
    () => backup.read({
      size: 35 * 1024 * 1024 + 1,
      async text() { readCalled = true; throw new Error("should not read"); },
    }),
    /حجم فایل پشتیبان بیش از ۳۵ مگابایت است/,
  );
  assert.equal(readCalled, false);
});


test("ApplicationState encapsulates shared dashboard data and normalizes search input", () => {
  const ApplicationState = loadModule("js/app/application-state.js", "QuickLinksApplicationState");
  const state = new ApplicationState();
  assert.equal(state.activeGroup, "all");
  assert.equal(state.searchTerm, "");
  state.data = { links: [], groups: [] };
  state.activeGroup = "work";
  state.searchTerm = "  Quick Links  ";
  const transaction = { commit() {} };
  state.transactions = transaction;
  assert.deepEqual(state.data, { links: [], groups: [] });
  assert.equal(state.activeGroup, "work");
  assert.equal(state.searchTerm, "quick links");
  assert.equal(state.transactions, transaction);
  assert.throws(() => { state.activeGroup = ""; }, /non-empty string/);
  assert.throws(() => { state.data = []; }, /object or null/);
  assert.throws(() => { state.transactions = {}; }, /commit method/);
});

test("QuickLinksDOM centralizes ID lookup and HTML escaping", () => {
  const target = { id: "target" };
  const dom = loadModule("js/app/dom.js", "QuickLinksDOM", {
    document: { getElementById: (id) => id === "target" ? target : null },
  });
  assert.equal(dom.byId("target"), target);
  assert.equal(dom.byId("missing"), null);
  assert.equal(dom.escapeHtml(`<&>"'`), "&lt;&amp;&gt;&quot;&#39;");
  assert.throws(() => dom.byId(""), /non-empty element ID/);
});

test("FeedbackController owns inline status updates without coupling callers to DOM mutation", () => {
  const status = { dataset: { baseClass: "status" }, textContent: "", className: "" };
  const FeedbackController = loadModule("js/app/feedback-controller.js", "QuickLinksFeedbackController", {
    document: {},
    setTimeout,
    clearTimeout,
  });
  const feedback = new FeedbackController({ documentRef: {}, getElementById: (id) => id === "status" ? status : null });
  feedback.setInlineStatus("status", "Saved", "success");
  assert.equal(status.textContent, "Saved");
  assert.equal(status.className, "status success");
  feedback.setInlineStatus("status", "", "info");
  assert.equal(status.textContent, "");
  assert.equal(status.className, "status");
});

test("Application starts once after DOM readiness and routes startup errors", async () => {
  const listeners = new Map();
  const documentRef = {
    readyState: "loading",
    addEventListener(name, callback) { listeners.set(name, callback); },
    removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
  };
  const Application = loadModule("js/app/application.js", "QuickLinksApplication", { document: documentRef });
  let initialized = 0;
  const errors = [];
  const application = new Application({
    documentRef,
    initialize: async () => { initialized++; },
    onError: (error) => errors.push(error.message),
  });
  application.start();
  assert.equal(initialized, 0);
  await listeners.get("DOMContentLoaded")();
  await application.ready;
  await application.handleReady();
  assert.equal(initialized, 1);
  assert.deepEqual(errors, []);
  application.stop();
  assert.equal(listeners.has("DOMContentLoaded"), false);
});


test("WidgetLifecycleController initializes search and dashboard widgets once with live settings getters", () => {
  const WidgetLifecycleController = loadModule("js/app/controllers/widget-lifecycle-controller.js", "QuickLinksWidgetLifecycleController");
  let searchInitializations = 0;
  let calendarOptions = null;
  let weatherOptions = null;
  const settingsController = {
    getDraftOrCurrentSettings: () => ({
      widgets: { calendar: { firstDay: 6 }, clock: { format: 24 } },
      weather: { enabled: true, location: { id: 1 } },
    }),
  };
  const controller = new WidgetLifecycleController({
    googleSearchWidget: { init: () => { searchInitializations++; } },
    calendarWidget: { init: (options) => { calendarOptions = options; } },
    weatherWidget: { init: (options) => { weatherOptions = options; } },
    settingsController,
    openSettings: (id) => id,
  });
  controller.initializeSearchWidget();
  controller.initializeDashboardWidgets();
  controller.initialize();
  assert.equal(searchInitializations, 1);
  assert.deepEqual(calendarOptions.getSettings(), { firstDay: 6 });
  assert.deepEqual(calendarOptions.getClockSettings(), { format: 24 });
  assert.deepEqual(weatherOptions.getSettings(), { enabled: true, location: { id: 1 } });
});

test("BackupController confirms, restores, and applies imported dashboard state", async () => {
  const BackupController = loadModule("js/app/controllers/backup-controller.js", "QuickLinksBackupController");
  const elements = new Map();
  const element = (id) => {
    if (!elements.has(id)) elements.set(id, {
      id, value: "", textContent: "", hidden: true, disabled: false,
      focus() { this.focused = true; },
      close() { this.closed = true; },
      showModal() { this.open = true; },
    });
    return elements.get(id);
  };
  const appState = {
    data: { links: [{ id: "old-link" }], settings: { background: { imageId: "old-background" } } },
    activeGroup: "work",
  };
  const imported = {
    data: { links: [{ id: "new-link" }], groups: [{ id: "general", name: "عمومی" }], settings: { background: { mode: "default", imageId: null } } },
    icons: { "new-link": { data: "icon-data", kind: "custom" } },
    backgroundBlob: null,
  };
  const removed = [];
  let appliedTheme = 0;
  let appliedWidgets = 0;
  let rendered = 0;
  let commitArguments = null;
  const backupManager = {
    read: async () => imported,
    download: async () => {},
  };
  const backgroundManager = {
    normalize: () => ({ background: { mode: "default", imageId: null } }),
    remove: async (id) => { removed.push(id); },
    createId: () => "new-background",
    put: async () => {},
  };
  const controller = new BackupController({
    getElementById: element,
    appState,
    backupManager,
    backgroundManager,
    commitUpdate: async (update, icons) => {
      commitArguments = { update, icons };
      appState.data = update(imported.data);
      return true;
    },
    applyTheme: () => { appliedTheme++; },
    applyWidgetSettings: () => { appliedWidgets++; },
    render: () => { rendered++; },
    toast: () => {},
  });
  const inputEvent = { target: { files: [{ name: "backup.json" }], value: "backup.json" } };
  await controller.readImportFile(inputEvent);
  assert.equal(element("backupImportConfirm").hidden, false);
  assert.equal(element("confirmImportBtn").focused, true);
  await controller.confirmImport();
  assert.equal(appState.data.links[0].id, "new-link");
  assert.equal(appState.activeGroup, "all");
  assert.equal(appliedTheme, 1);
  assert.equal(appliedWidgets, 1);
  assert.equal(rendered, 1);
  assert.deepEqual(removed, ["old-background"]);
  assert.deepEqual(JSON.parse(JSON.stringify(commitArguments.icons)), [
    { id: "old-link", data: null },
    { id: "new-link", data: "icon-data", kind: "custom" },
  ]);
  assert.equal(element("backupImportConfirm").hidden, true);
  assert.equal(element("importFile").value, "");
  assert.equal(element("backupDialog").closed, true);
});
