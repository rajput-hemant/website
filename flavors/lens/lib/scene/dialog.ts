let open = false;
let stale = true;
let observer: MutationObserver | null = null;

/**
 * Whether a dialog (the command menu, Customize) is open. Read on every
 * pointer move and frame, so the document is only searched again after
 * something in it was added or removed.
 */
export function dialogOpen(): boolean {
  if (!observer) {
    observer = new MutationObserver(() => {
      stale = true;
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
  // A change not yet delivered to the callback counts too.
  if (observer.takeRecords().length > 0) stale = true;
  if (stale) {
    open = document.querySelector("[role='dialog']") !== null;
    stale = false;
  }
  return open;
}
