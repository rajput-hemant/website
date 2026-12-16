/** An inline text link: a hairline under the words, celadon on hover. */
export const linkClass =
  "underline decoration-line-strong underline-offset-[0.3em] transition-[text-decoration-color,color] duration-(--duration-ui) fine:hover:decoration-accent fine:hover:text-accent";

/** A standalone link set in small caps over a rule, 44px tall for touch. */
export const actionLinkClass =
  "inline-flex min-h-11 items-center label text-label-lg text-accent border-b border-current pb-0.5 transition-colors duration-(--duration-ui) fine:hover:text-ink";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center label text-label-lg text-ink border-b border-line-strong pb-0.5 transition-colors duration-(--duration-ui) fine:hover:border-accent fine:hover:text-accent";
