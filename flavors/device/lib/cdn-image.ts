/** Widths the photograph is offered at, px. */
const WIDTHS = [640, 960, 1280, 1920, 2560];

/**
 * A srcset for an image on the Sanity CDN, which resizes by query (`w`)
 * and picks the format (`auto=format`); any other host is used as written.
 */
export function cdnSrcSet(url: string): { srcSet?: string } {
  let base: URL;
  try {
    base = new URL(url);
  } catch {
    return {};
  }
  if (base.hostname !== "cdn.sanity.io") return {};
  const at = (w: number) => {
    const u = new URL(base);
    u.searchParams.set("w", String(w));
    u.searchParams.set("auto", "format");
    return `${u.href} ${w}w`;
  };
  return { srcSet: WIDTHS.map(at).join(", ") };
}
