"use client";

import * as React from "react";

/**
 * The notebook's page turner: previous and next buttons and the page
 * count, for the leaves of `#<target>`, a native horizontal scroller with
 * snap points (so a swipe or a trackpad turns pages too). It only scrolls;
 * the leaves turn in 3D by a CSS scroll-driven animation.
 */
export function NotebookTurn({
  target,
  pages,
}: {
  target: string;
  pages: number;
}) {
  const [at, setAt] = React.useState(0);
  const [perView, setPerView] = React.useState(1);

  React.useEffect(() => {
    const book = document.getElementById(target);
    if (!book) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const leaf = book.querySelector<HTMLElement>("[data-leaf]");
      const width = leaf?.offsetWidth ?? book.clientWidth;
      if (!(width > 0)) return;
      setPerView(Math.max(1, Math.round(book.clientWidth / width)));
      setAt(Math.round(book.scrollLeft / width));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    book.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      book.removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [target]);

  const turn = (direction: 1 | -1) => {
    const book = document.getElementById(target);
    const leaf = book?.querySelector<HTMLElement>("[data-leaf]");
    if (!book || !leaf) return;
    const smooth = document.documentElement.dataset.motion === "on";
    book.scrollBy({
      left: direction * leaf.offsetWidth * perView,
      behavior: smooth ? "smooth" : "auto",
    });
  };

  const last = Math.max(0, pages - perView);
  const first = Math.min(at, last) + 1;
  const shown =
    perView > 1
      ? `${first} and ${Math.min(first + perView - 1, pages)}`
      : `${first}`;

  return (
    <div className="flex items-center justify-between gap-4">
      <button
        type="button"
        onClick={() => turn(-1)}
        disabled={at <= 0}
        aria-controls={target}
        className="notebook-turn"
      >
        <span aria-hidden>&larr;</span> Turn back
      </button>
      <p className="label" aria-live="polite">
        {perView > 1 ? "Pages" : "Page"} {shown} of {pages}
      </p>
      <button
        type="button"
        onClick={() => turn(1)}
        disabled={at >= last}
        aria-controls={target}
        className="notebook-turn"
      >
        Turn over <span aria-hidden>&rarr;</span>
      </button>
    </div>
  );
}
