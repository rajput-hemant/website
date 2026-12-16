import * as React from "react";

/** Lays the <picture> out as if absent, so the image sizes against the caller's box. */
const transparent: React.CSSProperties = { display: "contents" };

/**
 * An image the browser fetches as written, with no next/image runtime or
 * optimizer: for link-preview og:images from hosts next/image can't
 * allow-list, and project images that carry their own CDN srcset on pages
 * whose script budget can't take the image component. It renders inside a
 * <picture>, the standard container for a responsive image, so every prop
 * (alt, loading, srcSet, sizes, referrerPolicy, handlers) lands on the <img>
 * unchanged.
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
