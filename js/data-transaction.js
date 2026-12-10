// Coordinates state changes with durable storage. Updates are serialized so each
// operation is based on the latest committed state, not a stale UI snapshot.
const DataTransaction = {
  create(storage, readData, writeData) {
    let queue = Promise.resolve();
    const clone = (value) => JSON.parse(JSON.stringify(value));

    function commit(update, iconMutations = null) {
      const execute = async () => {
        const previous = clone(readData());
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

      const task = queue.then(execute, execute);
      queue = task.catch(() => undefined);
      return task;
    }
    return { commit };
  },
};
