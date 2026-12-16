/** An inline text link: a moss underline that turns into a lime highlight on hover. */
export const linkClass =
  "underline decoration-signal-ink decoration-2 underline-offset-[0.22em] transition-colors duration-(--duration-ui) fine:hover:bg-signal fine:hover:text-on-signal fine:hover:decoration-transparent";

/** A standalone link in tracked capitals, underlined in the second colour; 44px tall for touch. */
export const actionLinkClass =
  "-mx-1 inline-flex min-h-11 items-center px-1 meta text-meta-lg text-ink underline decoration-signal-ink decoration-2 underline-offset-[0.55em] transition-colors duration-(--duration-ui) fine:hover:bg-signal fine:hover:text-on-signal fine:hover:decoration-transparent";

/** The second, quieter call beside an action link. */
export const quietLinkClass =
  "inline-flex min-h-11 items-center meta text-meta-lg text-ink border-b border-line-strong pb-0.5 transition-colors duration-(--duration-ui) fine:hover:border-ink";
