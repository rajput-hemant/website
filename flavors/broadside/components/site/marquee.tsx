/**
 * A band of words that slides sideways as the page scrolls past it (a
 * scroll-driven animation, so it never moves on its own). Decoration: the
 * words are real on the pages, so the band is hidden from assistive tech.
 */
export function Marquee({
  words,
  reverse = false,
}: {
  words: readonly string[];
  reverse?: boolean;
}) {
  if (words.length === 0) return null;
  const run = [...words, ...words, ...words];
  return (
    <div
      aria-hidden
      data-print="hide"
      className="overflow-hidden border-y-2 border-ink py-4 select-none"
    >
      <p
        className={`${reverse ? "drift-back" : "drift"} flex w-max items-center gap-x-8 figure text-[length:clamp(3rem,1.5rem+6vw,8rem)] leading-none tracking-[-0.04em] whitespace-nowrap uppercase`}
      >
        {run.map((word, i) => (
          <span key={i} className="flex items-center gap-x-8">
            <span
              className={
                i % 2
                  ? "text-transparent [-webkit-text-stroke:2px_var(--color-ink)]"
                  : ""
              }
            >
              {word}
            </span>
            <span className="size-[0.28em] shrink-0 rounded-full bg-signal shadow-[0_0_0_1px_var(--color-line-strong)]" />
          </span>
        ))}
      </p>
    </div>
  );
}
