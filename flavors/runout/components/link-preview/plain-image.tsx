import type * as React from "react";

/** Lays the <picture> out as if absent, so the image sizes against the caller's box. */
const transparent: React.CSSProperties = { display: "contents" };

/**
 * An image the browser fetches as written, with no next/image runtime or
 * optimizer: a link preview's og:image comes from any host, and next/image
 * would need every one allow-listed. It renders inside a <picture>, the
 * standard container for a responsive image, so every prop (alt, loading,
 * referrerPolicy, handlers) lands on the <img> unchanged, and `alt` is
 * required by its type.
 */
export function PlainImage({
  alt,
  ...props
}: React.ComponentProps<"img"> & { alt: string }) {
  return (
    <picture style={transparent}>
      <img alt={alt} {...props} />
    </picture>
  );
}
