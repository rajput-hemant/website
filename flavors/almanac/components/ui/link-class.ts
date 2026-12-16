/** An inline text link: a hairline under the words, the rubric on hover. */
export const linkClass =
  "underline decoration-line-strong underline-offset-[0.22em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-accent fine:hover:text-accent";

/** A standalone link in small caps with a pointing hand of a rule, 44px tall for touch. */
export const actionLinkClass =
  "group/action inline-flex min-h-11 items-center gap-2 caps text-accent! underline decoration-current/40 underline-offset-[0.35em] transition-[text-decoration-color] duration-(--duration-ui) fine:hover:decoration-current";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center caps text-ink! underline decoration-line-strong underline-offset-[0.35em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-accent fine:hover:text-accent!";
