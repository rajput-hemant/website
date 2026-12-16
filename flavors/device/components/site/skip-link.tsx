/** First focusable element on every page: jumps past the header to `#main`. */
export function SkipLink() {
  return (
    <a
      href="#main"
      data-print="hide"
      className="fixed top-2 left-2 z-[200] -translate-y-[calc(100%+1rem)] rounded-[6px] bg-ink px-4 py-2.5 font-mono text-label-lg tracking-[0.06em] text-ground uppercase transition-transform duration-150 ease-out focus-visible:translate-y-0"
    >
      Skip to content
    </a>
  );
}
