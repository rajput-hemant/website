/** An inline text link: a hairline under the words, the beam on hover. */
export const linkClass =
  "underline decoration-line-strong underline-offset-[0.28em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-beam fine:hover:text-beam";

/** A standalone link: the words and a short ray, 44px tall for touch. */
export const actionLinkClass =
  "group/action inline-flex min-h-11 items-center gap-2.5 text-[0.9375rem] font-medium text-ink transition-colors duration-(--duration-ui) fine:hover:text-beam";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center gap-2 text-[0.9375rem] text-soft underline decoration-line-strong underline-offset-[0.28em] transition-colors duration-(--duration-ui) fine:hover:text-ink";
