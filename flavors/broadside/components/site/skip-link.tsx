/** First focusable element on every page: jumps past the header to `#main`. */
export function SkipLink() {
  return (
    <a
      href="#main"
      data-print="hide"
      className="fixed top-2 left-2 z-[300] -translate-y-[calc(100%+1rem)] rounded-full bg-signal px-5 py-2.5 font-medium text-on-signal transition-transform duration-150 ease-out focus-visible:translate-y-0"
    >
      Skip to content
    </a>
  );
}
