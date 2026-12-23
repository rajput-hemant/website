"use client";

import * as React from "react";
import { PreviewCard } from "@base-ui/react/preview-card";

import { useLinkPreview } from "@/components/semantic/link-preview/use-link-preview";
import { useFinePointer } from "@/components/semantic/use-media-query";

import { LinkPreviewCard } from "./link-preview-card";

const linkPreviewsOn = () =>
  document.documentElement.dataset.linkPreviews !== "off";

/**
 * The link the visitor last pointed at by moving the mouse, or reached with
 * the keyboard. Content scrolled under a resting pointer fires pointerover
 * but moves nothing, so it never counts.
 */
function useIntentLink(enabled: boolean) {
  const [link, setLink] = React.useState<Element | null>(null);
  React.useEffect(() => {
    if (!enabled) return;
    let x = Number.NaN;
    let y = Number.NaN;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (event.screenX === x && event.screenY === y) return;
      x = event.screenX;
      y = event.screenY;
      const element = event.target instanceof Element ? event.target : null;
      setLink(element?.closest("a[href]") ?? null);
    };
    const onFocusIn = (event: FocusEvent) => {
      const element = event.target instanceof Element ? event.target : null;
      if (element?.matches(":focus-visible")) {
        setLink(element.closest("a[href]"));
      }
    };
    document.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [enabled]);
  return link;
}

/**
 * Hover and focus cards for links in the page body. Decoration only: the
 * card is aria-hidden and never takes focus. Fine pointers only, and
 * external links only: a link within the site is described where it
 * stands, and its card would name the server's own host. A card opens on
 * a real pointer move or keyboard focus, never on a scroll, and keeps to
 * the page body so it never lands over the header.
 */
export function LinkPreviewLayer() {
  const fine = useFinePointer();
  const { card, open, setOpen } = useLinkPreview({
    rootId: "main",
    enabled: fine,
    isOn: linkPreviewsOn,
  });
  const intent = useIntentLink(fine);
  if (!fine) return null;
  const shown =
    card?.target.external && card.target.anchor === intent ? card : null;
  const body = shown?.target.anchor.closest("main") ?? undefined;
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
          collisionPadding={24}
          collisionBoundary={body}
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
