/** An inline text link: a hairline under the words that turns signal on hover. */
export const linkClass =
  "underline decoration-line-strong underline-offset-[0.3em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-signal fine:hover:text-ink";

/**
 * A standalone link set as a legend with a square arrow key, 44px tall for
 * touch. The key lights in signal on hover.
 */
export const actionLinkClass =
  "group/action inline-flex min-h-11 items-center gap-3 font-mono text-label-lg uppercase tracking-[0.06em] text-ink transition-colors duration-(--duration-ui) fine:hover:text-signal-ink";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center font-mono text-label-lg uppercase tracking-[0.06em] text-soft underline decoration-line-strong underline-offset-[0.4em] transition-colors duration-(--duration-ui) fine:hover:text-ink fine:hover:decoration-signal";
