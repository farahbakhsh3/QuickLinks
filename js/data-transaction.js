// Coordinates state changes with durable storage. Updates are serialized so each
// operation is based on the latest committed state, not a stale UI snapshot.
const DataTransaction = {
  create(storage, readData, writeData) {
    let queue = Promise.resolve();
    const clone = (value) => JSON.parse(JSON.stringify(value));

    function commit(update, iconMutations = null) {
      const execute = async () => {
        // Reload after acquiring the cross-tab lock. A page's in-memory snapshot
        // may be stale when another New Tab page committed while this one was open.
        const latest = typeof storage.load === "function"
          ? await storage.load()
          : readData();
        const previous = clone(latest);
        const next = update(clone(previous));
        if (
          !next ||
          !Array.isArray(next.links) ||
          !Array.isArray(next.groups) ||
          !next.settings
        ) {
          throw new Error("ساختار اطلاعات جدید معتبر نیست.");
        }

        const mutations = !iconMutations
          ? []
          : Array.isArray(iconMutations)
            ? iconMutations
            : [iconMutations];
        const previousIcons = [];
        try {
          for (const mutation of mutations) {
            if (!mutation || typeof mutation.id !== "string" || !mutation.id) {
              throw new Error("شناسه آیکون معتبر نیست.");
            }
            const record = storage.getIconRecord
              ? await storage.getIconRecord(mutation.id)
              : { dataUrl: await storage.getIcon(mutation.id), kind: "custom" };
            previousIcons.push({ id: mutation.id, record });
            if (mutation.data == null) await storage.removeIcon(mutation.id);
            else
              await storage.setIcon(
                mutation.id,
                mutation.data,
                mutation.kind || "auto",
              );
          }
          await storage.save(next);
        } catch (error) {
          for (const previousIcon of previousIcons.reverse()) {
            try {
              if (!previousIcon.record?.dataUrl)
                await storage.removeIcon(previousIcon.id);
              else
                await storage.setIcon(
                  previousIcon.id,
                  previousIcon.record.dataUrl,
                  previousIcon.record.kind || "custom",
                );
            } catch (rollbackError) {
              throw new Error(
                error.message +
                  "؛ بازگردانی آیکون نیز ناموفق بود: " +
                  rollbackError.message,
              );
            }
          }
          throw error;
        }

        writeData(next);
        return next;
      };

      const run = () => {
        const locks = typeof navigator !== "undefined" ? navigator.locks : null;
        if (locks?.request)
          return locks.request("quicklinks-sync-data-transaction", { mode: "exclusive" }, execute);
        return execute();
      };
      const task = queue.then(run, run);
      queue = task.catch(() => undefined);
      return task;
    }
    return { commit };
  },
};
