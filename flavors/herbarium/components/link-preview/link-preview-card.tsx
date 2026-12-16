"use client";

import * as React from "react";
import { cn } from "@/flavors/herbarium/lib/utils";

import type { LinkPreview } from "@/lib/link-previews/types";
import { displayDomain } from "@/lib/link-previews/url";

/**
 * The destination under the hand lens before you go: its image in a reserved
 * 16:9 window, the title, two lines of description and the domain in
 * small caps.
 */
export function LinkPreviewCard({
  href,
  preview,
}: {
  href: string;
  preview: LinkPreview;
}) {
  const image = preview.image;
  const [loaded, setLoaded] = React.useState<{
    src: string;
    ok: boolean;
  } | null>(null);
  const domain = displayDomain(href);

  // Arbitrary external hosts, so no next/image: the picture is fetched off
  // screen and shown as a background once it has arrived.
  React.useEffect(() => {
    if (!image) return;
    const probe = new Image();
    probe.referrerPolicy = "no-referrer";
    probe.decoding = "async";
    probe.onload = () => setLoaded({ src: image, ok: true });
    probe.onerror = () => setLoaded({ src: image, ok: false });
    probe.src = image;
    return () => {
      probe.onload = null;
      probe.onerror = null;
    };
  }, [image]);

  const status =
    !loaded || loaded.src !== image
      ? "loading"
      : loaded.ok
        ? "loaded"
        : "failed";
  return (
    <div className="w-80 max-w-[calc(100vw-2rem)] bg-raise p-3 shadow-sheet ring-1 ring-line">
      {image && (
        <div className="relative mb-3 aspect-video overflow-hidden bg-well">
          {status === "failed" ? (
            <span className="absolute inset-0 grid place-items-center label">
              {domain}
            </span>
          ) : (
            <span
              aria-hidden="true"
              style={
                status === "loaded"
                  ? { backgroundImage: `url(${JSON.stringify(image)})` }
                  : undefined
              }
              className={cn(
                "absolute inset-0 bg-cover bg-center transition-opacity duration-500 ease-out",
                status === "loaded" ? "opacity-100" : "opacity-0"
              )}
            />
          )}
        </div>
      )}
      <p className="line-clamp-2 leading-snug">{preview.title ?? domain}</p>
      {preview.description && (
        <p className="mt-1 line-clamp-2 text-sm text-soft">
          {preview.description}
        </p>
      )}
      <p className="mt-2 truncate label">▸ {domain}</p>
    </div>
  );
}
