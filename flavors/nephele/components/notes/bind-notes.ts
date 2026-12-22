/**
 * Binds the field notes' key: each symbol is a toggle that keeps its kind
 * of entry in the diary; with none pressed every entry shows. A year with
 * nothing left in it folds away, and the count says what is shown.
 * Returns the clean-up.
 */
export function bindNotes(diary: HTMLElement): () => void {
  const toggles = [
    ...diary.querySelectorAll<HTMLButtonElement>("button[data-kind]"),
  ];
  const entries = [...diary.querySelectorAll<HTMLElement>("li[data-category]")];
  const years = [...diary.querySelectorAll<HTMLElement>("[data-year]")];
  const count = diary.querySelector<HTMLElement>("[data-notes-count]");
  const kept = new Set<string>();

  const apply = () => {
    let shown = 0;
    for (const entry of entries) {
      const on = kept.size === 0 || kept.has(entry.dataset.category ?? "");
      entry.hidden = !on;
      if (on) shown++;
    }
    for (const year of years)
      year.hidden = !year.querySelector("li[data-category]:not([hidden])");
    for (const t of toggles)
      t.setAttribute(
        "aria-pressed",
        kept.has(t.dataset.kind ?? "") ? "true" : "false"
      );
    if (count)
      count.textContent =
        kept.size === 0
          ? `All ${entries.length} entries`
          : `${shown} of ${entries.length} entries`;
  };
  const press = (e: Event) => {
    const t =
      e.target instanceof Element
        ? e.target.closest<HTMLButtonElement>("button[data-kind]")
        : null;
    const kind = t?.dataset.kind;
    if (!kind) return;
    if (kept.has(kind)) kept.delete(kind);
    else kept.add(kind);
    apply();
  };
  diary.addEventListener("click", press);
  return () => {
    diary.removeEventListener("click", press);
    kept.clear();
    apply();
  };
}
