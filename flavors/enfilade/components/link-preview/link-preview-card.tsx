"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/flavors/enfilade/lib/utils";

import type { LinkPreview } from "@/lib/link-previews/types";
import { displayDomain } from "@/lib/link-previews/url";

/**
 * The destination under the loupe before you go: its image in a reserved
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
  const [status, setStatus] = React.useState<"loading" | "loaded" | "failed">(
    "loading"
  );
  const domain = displayDomain(href);
  return (
    <div className="w-80 max-w-[calc(100vw-2rem)] rounded-[2px] bg-raise p-3 shadow-lift ring-1 ring-line">
      {preview.image && (
        <div className="relative mb-3 aspect-video overflow-hidden bg-sunk">
          {status === "failed" ? (
            <span className="absolute inset-0 grid place-items-center smallcaps">
              {domain}
            </span>
          ) : (
            // Arbitrary external hosts: served as-is, never through the optimizer.
            <Image
              src={preview.image}
              alt=""
              fill
              unoptimized
              sizes="20rem"
              referrerPolicy="no-referrer"
              onLoad={() => setStatus("loaded")}
              onError={() => setStatus("failed")}
              className={cn(
                "absolute inset-0 size-full object-cover transition-[opacity,filter] duration-700 ease-(--ease-enter)",
                status === "loaded"
                  ? "opacity-100"
                  : "opacity-30 brightness-200 contrast-[0.2]"
              )}
            />
          )}
        </div>
      )}
      <p className="line-clamp-2 leading-snug font-medium">
        {preview.title ?? domain}
      </p>
      {preview.description && (
        <p className="mt-1 line-clamp-2 text-sm text-soft">
          {preview.description}
        </p>
      )}
      <p className="mt-2 truncate smallcaps">▸ {domain}</p>
    </div>
  );
}
