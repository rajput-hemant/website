"use client";

import dynamic from "next/dynamic";

import { useFinePointer } from "@/components/semantic/use-media-query";

const LinkPreviewLayer = dynamic(
  () => import("./link-preview-layer").then((mod) => mod.LinkPreviewLayer),
  { ssr: false }
);

/**
 * The hover cards exist only for a fine pointer, so a touch device never
 * fetches or evaluates the popup code. With a mouse it arrives as its own
 * chunk, evaluated in a task of its own rather than inside the deferred
 * layers' one.
 */
export function LazyLinkPreviewLayer() {
  return useFinePointer() ? <LinkPreviewLayer /> : null;
}
