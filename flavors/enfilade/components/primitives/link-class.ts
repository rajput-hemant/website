/** An inline text link: a hairline under the words, bronze on hover. */
export const linkClass =
  "underline decoration-line-strong underline-offset-[0.3em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-patina fine:hover:text-patina";

/** A standalone link set in small caps over a rule, 44px tall for touch. */
export const actionLinkClass =
  "inline-flex min-h-11 items-center smallcaps text-label-lg text-patina border-b border-current pb-0.5 transition-colors duration-(--duration-ui) fine:hover:text-ink";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center smallcaps text-label-lg text-ink border-b border-line-strong pb-0.5 transition-colors duration-(--duration-ui) fine:hover:border-patina fine:hover:text-patina";
