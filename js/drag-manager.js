const DragManager = {
  draggedId: null,
  attach(card, onDrop) {
    card.draggable = true;
    card.addEventListener("dragstart", (e) => {
      this.draggedId = card.dataset.id;
      card.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });
    card.addEventListener("dragend", () => {
      this.draggedId = null;
      card.classList.remove("dragging");
      document
        .querySelectorAll(".drag-over")
        .forEach((x) => x.classList.remove("drag-over"));
    });
    card.addEventListener("dragover", (e) => {
      e.preventDefault();
      card.classList.add("drag-over");
    });
    card.addEventListener("dragleave", () =>
      card.classList.remove("drag-over"),
    );
    card.addEventListener("drop", (e) => {
      e.preventDefault();
      card.classList.remove("drag-over");
      if (this.draggedId && this.draggedId !== card.dataset.id)
        onDrop(this.draggedId, card.dataset.id);
    });
  },
};

