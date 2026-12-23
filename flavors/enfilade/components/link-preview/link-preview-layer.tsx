"use client";

import * as React from "react";
import { PreviewCard } from "@base-ui/react/preview-card";

import { useLinkPreview } from "@/components/semantic/link-preview/use-link-preview";
import { useFinePointer } from "@/components/semantic/use-media-query";

import { LinkPreviewCard } from "./link-preview-card";

/** A card opens only this soon after the pointer really moved (the open delay is 350 ms). */
const INTENT_MS = 900;

/*
 * The pointer's last real move. A page scrolling under a resting pointer
 * makes the browser re-send hover events with the pointer where it was on
 * the screen, so a move counts only when the screen position changed.
 */
const intent = { x: Number.NaN, y: Number.NaN, at: -Infinity };

function trackIntent(event: PointerEvent) {
  if (event.pointerType !== "mouse") return;
  if (event.screenX === intent.x && event.screenY === intent.y) return;
  intent.x = event.screenX;
  intent.y = event.screenY;
  intent.at = performance.now();
}

/**
 * On when the preference is on, and the reader meant it: the pointer moved
 * a moment ago, or a link has keyboard focus.
 */
const linkPreviewsOn = () => {
  if (document.documentElement.dataset.linkPreviews === "off") return false;
  if (document.activeElement?.matches("a:focus-visible")) return true;
  return performance.now() - intent.at < INTENT_MS;
};

/**
 * Room kept clear at the top of the viewport: the header is 4rem tall, so
 * a card that would flip up near the top of the page stays below it.
 */
const TOP_CLEAR = 80;

/**
 * Hover and focus cards for links in the page body. Decoration only: the
 * card is aria-hidden and never takes focus. Fine pointers only, and
 * external links only: a link within the gallery (a doorway, a room, a
 * page) is described where it stands, and its card would name the server's
 * own host. A card opens on a real pointer move or keyboard focus, never
 * because the page scrolled a link under a resting pointer, and it is
 * never laid over the header.
 */
export function LinkPreviewLayer() {
  const fine = useFinePointer();
  React.useEffect(() => {
    if (!fine) return;
    // Captured on the window, so a pointerover that is a real move is
    // counted before the card's own listener on the document reads it.
    const options = { passive: true, capture: true };
    window.addEventListener("pointermove", trackIntent, options);
    window.addEventListener("pointerover", trackIntent, options);
    return () => {
      window.removeEventListener("pointermove", trackIntent, options);
      window.removeEventListener("pointerover", trackIntent, options);
    };
  }, [fine]);
  const { card, open, setOpen } = useLinkPreview({
    rootId: "main",
    enabled: fine,
    isOn: linkPreviewsOn,
  });
  const shown = card?.target.external ? card : null;
  if (!fine) return null;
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
          collisionPadding={{ top: TOP_CLEAR, right: 24, bottom: 24, left: 24 }}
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
