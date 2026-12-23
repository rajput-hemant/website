/** First focusable element on every page: jumps past the header to `#main`. */
export function SkipLink() {
  return (
    <a
      href="#main"
      data-print="hide"
      className="fixed top-3 left-3 z-[200] -translate-y-[calc(100%+1.5rem)] bg-ink px-4 py-2.5 text-sm font-medium text-ground transition-transform duration-150 ease-out focus-visible:translate-y-0"
    >
      Skip to content
    </a>
  );
}
