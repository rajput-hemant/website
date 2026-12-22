/**
 * Binds the recto's leaves: a row of pages in a native, snapping
 * horizontal scroller (a finger swipes sideways, the page still scrolls
 * up and down), turned a leaf at a time by its two buttons. The count
 * and the buttons follow wherever the reader leaves it. Returns the
 * clean-up.
 */
export function bindLeaves(scroller: HTMLElement): () => void {
  const recto = scroller.parentElement;
  const back = recto?.querySelector<HTMLButtonElement>('[data-leaf-turn="-1"]');
  const on = recto?.querySelector<HTMLButtonElement>('[data-leaf-turn="1"]');
  const count = recto?.querySelector<HTMLElement>("[data-leaf-count]");
  const leaves = scroller.querySelectorAll<HTMLElement>("[data-leaf]").length;
  if (leaves === 0) return () => {};

  let frame = 0;
  let shown = -1;

  const current = () =>
    Math.max(
      0,
      Math.min(
        leaves - 1,
        Math.round(scroller.scrollLeft / Math.max(1, scroller.clientWidth))
      )
    );

  const update = () => {
    frame = 0;
    const i = current();
    if (i === shown) return;
    shown = i;
    if (count) count.textContent = `Leaf ${i + 1} of ${leaves}`;
    if (back) back.disabled = i === 0;
    if (on) on.disabled = i === leaves - 1;
  };
  const request = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const turn = (dir: number) => {
    const to = Math.max(0, Math.min(leaves - 1, current() + dir));
    scroller.scrollTo({
      left: to * scroller.clientWidth,
      behavior:
        document.documentElement.dataset.motion === "on" ? "smooth" : "auto",
    });
  };
  const turnBack = () => turn(-1);
  const turnOn = () => turn(1);

  scroller.addEventListener("scroll", request, { passive: true });
  back?.addEventListener("click", turnBack);
  on?.addEventListener("click", turnOn);
  update();

  return () => {
    if (frame) cancelAnimationFrame(frame);
    scroller.removeEventListener("scroll", request);
    back?.removeEventListener("click", turnBack);
    on?.removeEventListener("click", turnOn);
  };
}
