/**
 * The rack's keyboard and pointer help, bound after idle. CSS already
 * brings a focused plate forward; this scrolls the page to that plate's
 * stop so focus is really pulled to it, and lets a press on the focus
 * scale pull focus to the mark under it. Returns the unbind.
 */
export function bindRack(root: ParentNode): () => void {
  const rack = root.querySelector<HTMLElement>("[data-rack]");
  if (!rack) return () => {};
  const live = () =>
    getComputedStyle(rack).viewTimelineName !== "none" &&
    document.documentElement.dataset.motion === "on";
  const stops = Array.from(rack.querySelectorAll<HTMLElement>(".rack-stop"));
  const plates = Array.from(
    rack.querySelectorAll<HTMLElement>("[data-project]")
  );

  const pullTo = (index: number, smooth: boolean) => {
    const stop = stops[index];
    if (!stop) return;
    const top = stop.getBoundingClientRect().top + scrollY;
    scrollTo({ top, behavior: smooth ? "smooth" : "instant" });
  };

  const focusin = (event: FocusEvent) => {
    if (!live() || !(event.target instanceof Element)) return;
    const plate = event.target.closest<HTMLElement>("[data-project]");
    if (!plate) return;
    pullTo(plates.indexOf(plate), false);
  };

  const scale = rack.querySelector<HTMLElement>(".rack-scale");
  const press = (event: PointerEvent) => {
    if (!scale || !live() || stops.length < 2) return;
    const box = scale.getBoundingClientRect();
    const t = Math.min(1, Math.max(0, (event.clientY - box.top) / box.height));
    pullTo(Math.round(t * (stops.length - 1)), true);
  };

  rack.addEventListener("focusin", focusin);
  scale?.addEventListener("pointerdown", press);
  return () => {
    rack.removeEventListener("focusin", focusin);
    scale?.removeEventListener("pointerdown", press);
  };
}
