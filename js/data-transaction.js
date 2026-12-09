// Coordinates state changes with durable storage. Updates are serialized so each
// operation is based on the latest committed state, not a stale UI snapshot.
const DataTransaction = {
  create(storage, readData, writeData) {
    let queue = Promise.resolve();

    const clone = value => JSON.parse(JSON.stringify(value));

    function commit(update, iconMutation = null) {
      const execute = async () => {
        const previous = clone(readData());
        const next = update(clone(previous));
        if (!next || !Array.isArray(next.links) || !Array.isArray(next.groups) || !next.settings) {
          throw new Error("ساختار اطلاعات جدید معتبر نیست.");
        }

        let previousIcon = null;
        let iconTouched = false;
        try {
          if (iconMutation) {
            if (typeof iconMutation.id !== "string" || !iconMutation.id) {
              throw new Error("شناسه آیکون معتبر نیست.");
            }
            previousIcon = await storage.getIcon(iconMutation.id);
            iconTouched = true;
            if (iconMutation.data == null) {
              await storage.removeIcon(iconMutation.id);
            } else {
              await storage.setIcon(iconMutation.id, iconMutation.data);
            }
          }

          await storage.save(next);
        } catch (error) {
          if (iconTouched) {
            try {
              if (previousIcon == null) {
                await storage.removeIcon(iconMutation.id);
              } else {
                await storage.setIcon(iconMutation.id, previousIcon);
              }
            } catch (rollbackError) {
              throw new Error(
                error.message + "؛ بازگردانی آیکون نیز ناموفق بود: " + rollbackError.message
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
  }
};
