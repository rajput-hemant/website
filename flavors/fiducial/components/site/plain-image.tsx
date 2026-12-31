import type * as React from "react";

/** Lays the <picture> out as if absent, so the image sizes against the caller's box. */
const transparent: React.CSSProperties = { display: "contents" };

/**
 * An image the browser fetches as written, so the project route ships no
 * next/image runtime (it is near its budget). It renders inside a <picture>,
 * the standard container for a responsive image, so every prop lands on the
 * <img> unchanged.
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
