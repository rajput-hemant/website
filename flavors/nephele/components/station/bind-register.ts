/**
 * Binds the station log's register: pressing an entry marks it (and only
 * it) and shows its remark, the plates it was observed on, in the live
 * region under the table; pressing it again clears the remark. Returns the
 * clean-up.
 */
export function bindRegister(section: HTMLElement): () => void {
  const buttons = [
    ...section.querySelectorAll<HTMLButtonElement>("button[data-entry]"),
  ];
  const remarks = [...section.querySelectorAll<HTMLElement>("[data-remark]")];
  let shown: string | null = null;

  const show = (entry: string | null) => {
    shown = entry;
    for (const b of buttons)
      b.setAttribute(
        "aria-pressed",
        b.dataset.entry === entry ? "true" : "false"
      );
    for (const r of remarks) r.hidden = r.dataset.remark !== (entry ?? "none");
  };
  const press = (e: Event) => {
    const button =
      e.target instanceof Element
        ? e.target.closest<HTMLButtonElement>("button[data-entry]")
        : null;
    if (!button) return;
    const entry = button.dataset.entry ?? null;
    show(entry === shown ? null : entry);
  };
  section.addEventListener("click", press);
  return () => {
    section.removeEventListener("click", press);
    show(null);
  };
}
