/**
 * The ⌘K key hint for a button that is already named by an `aria-label`
 * ("Search"). Same platform switch as `ShortcutLabel`, but the text is
 * generated content (`shortcut-hint.css`), so it is not part of the button's
 * visible text and cannot disagree with its accessible name
 * (`label-content-name-mismatch`).
 */
export function ShortcutHint() {
  return (
    <>
      <span aria-hidden data-hint="other" data-key="Ctrl K" />
      <span aria-hidden data-hint="apple" data-key="⌘K" />
    </>
  );
}
