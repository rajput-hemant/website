"use client";

import * as React from "react";

/**
 * The notebook's page turner: previous and next buttons and the page
 * count, for the leaves of `#<target>`, a native horizontal scroller with
 * snap points (so a swipe or a trackpad turns pages too). It only scrolls;
 * the leaves turn in 3D by a CSS scroll-driven animation. With one leaf in
 * view the book takes the height of the leaf open (of the two in view while
 * it turns), and a turn brings the book's top back into view.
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
    const leaves = book.querySelectorAll<HTMLElement>("[data-leaf]");
    let frame = 0;
    const read = () => {
      frame = 0;
      const width = leaves[0]?.offsetWidth ?? book.clientWidth;
      if (!(width > 0)) return;
      const view = Math.max(1, Math.round(book.clientWidth / width));
      const position = book.scrollLeft / width;
      setPerView(view);
      setAt(Math.round(position));
      if (view > 1) {
        book.style.height = "";
        return;
      }
      const tall = Math.max(
        leaves[Math.floor(position)]?.offsetHeight ?? 0,
        leaves[Math.ceil(position)]?.offsetHeight ?? 0
      );
      if (tall > 0) {
        const border = book.offsetHeight - book.clientHeight;
        book.style.height = `${tall + border}px`;
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    // A late font or a resize changes a leaf's height: only then, never per frame.
    const sizes = new ResizeObserver(onScroll);
    for (const leaf of leaves) sizes.observe(leaf);
    book.addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      book.removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
      book.style.height = "";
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
    // The new leaf is read from its top: bring the book's head into view
    // when the page has been scrolled past it to reach the turner.
    if (book.getBoundingClientRect().top < 0) {
      book.scrollIntoView({
        block: "start",
        behavior: smooth ? "smooth" : "auto",
      });
    }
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
