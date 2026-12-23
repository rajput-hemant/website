"use client";

import * as React from "react";

import { usePublicPathname } from "@/lib/public-pathname";

/**
 * Wires Experience's folded playbills after idle: a link to a bill (a bar
 * of the season, "Continued from", or the address bar's own hash) unfolds
 * it, and printing unfolds every bill for the paper, folding back the ones
 * that were folded afterwards. Without it the bills are still native
 * disclosures that open by hand.
 */
export function PlaybillLayer() {
  const pathname = usePublicPathname();
  React.useEffect(() => {
    const bills = [
      ...document.querySelectorAll<HTMLDetailsElement>("details[data-bill]"),
    ];
    if (bills.length === 0) return;
    const unfold = (hash: string) => {
      if (!hash || hash === "#") return;
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      const bill =
        target?.querySelector<HTMLDetailsElement>("details[data-bill]");
      if (bill) bill.open = true;
    };
    const click = (e: MouseEvent) => {
      const link =
        e.target instanceof Element
          ? e.target.closest<HTMLAnchorElement>('a[href^="#"]')
          : null;
      if (link) unfold(link.getAttribute("href") ?? "");
    };
    const hash = () => unfold(location.hash);
    let folded: HTMLDetailsElement[] = [];
    const before = () => {
      folded = bills.filter((b) => !b.open);
      for (const b of folded) b.open = true;
    };
    const after = () => {
      for (const b of folded) b.open = false;
      folded = [];
    };
    hash();
    document.addEventListener("click", click, true);
    window.addEventListener("hashchange", hash);
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      document.removeEventListener("click", click, true);
      window.removeEventListener("hashchange", hash);
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, [pathname]);
  return null;
}
