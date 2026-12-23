"use client";

import { PreviewCard } from "@base-ui/react/preview-card";

import { useLinkPreview } from "@/components/semantic/link-preview/use-link-preview";
import { useFinePointer } from "@/components/semantic/use-media-query";

import { LinkPreviewCard } from "./link-preview-card";

const linkPreviewsOn = () =>
  document.documentElement.dataset.linkPreviews !== "off";

/**
 * Hover and focus cards for links in the page body. Decoration only: the
 * card is aria-hidden and never takes focus. Fine pointers only, and
 * external links only: a link within the site is described where it
 * stands, and its card would name the server's own host. The card keeps
 * clear of the header's band at the top of the page.
 */
export function LinkPreviewLayer() {
  const fine = useFinePointer();
  const { card, open, setOpen } = useLinkPreview({
    rootId: "main",
    enabled: fine,
    isOn: linkPreviewsOn,
  });
  if (!fine) return null;
  const shown = card?.target.external ? card : null;
  return (
    <PreviewCard.Root
      open={open && shown !== null}
      onOpenChange={(next) => {
        if (!next) setOpen(false);
      }}
    >
      <PreviewCard.Portal>
        <PreviewCard.Positioner
          anchor={shown?.target.anchor}
          side="bottom"
          align="start"
          sideOffset={16}
          collisionPadding={{ top: 104, right: 24, bottom: 24, left: 24 }}
          className="pointer-events-none z-50"
        >
          <PreviewCard.Popup
            aria-hidden
            data-link-preview
            className="origin-(--transform-origin) transition-[opacity,translate] duration-(--duration-ui) ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion:data-starting-style:-translate-y-1"
          >
            {shown && (
              <LinkPreviewCard
                key={shown.target.key}
                href={shown.target.anchor.href}
                preview={shown.preview}
              />
            )}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  );
}
