"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/flavors/lens/lib/utils";

import type { LinkPreview } from "@/lib/link-previews/types";
import { displayDomain } from "@/lib/link-previews/url";

/**
 * Where a link leads, before you go: its image in a reserved 16:9 window,
 * the title, two lines of description and the domain.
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
    <div className="w-80 max-w-[calc(100vw-2rem)] rounded-[14px] bg-raise p-3 shadow-lift">
      {preview.image && (
        <div className="relative mb-3 aspect-video overflow-hidden rounded-[8px] bg-well">
          {status === "failed" ? (
            <span className="absolute inset-0 grid place-items-center micro">
              {domain}
            </span>
          ) : (
            // Arbitrary external hosts, so the image is shown as it is rather
            // than through the optimizer, which would need each one allowed.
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
                "absolute inset-0 size-full object-cover transition-[opacity,filter] duration-700 ease-(--ease-out)",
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
      <p className="mt-2 truncate micro">{domain}</p>
    </div>
  );
}
