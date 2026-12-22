"use client";

import * as React from "react";
import { printFit, SHEET_PX } from "@/flavors/calibre/lib/print-fit";

const VAR = "--cert-fit";

/**
 * Keeps the certificate on one sheet however long the resume grows. When
 * the page is laid out for print, it measures the certificate and, if it
 * runs past the shorter of A4 and Letter, scales the print type (and the
 * rem spacing with it) down just enough, never below MIN_FIT. Twice, as the
 * lines rewrap. Screen layout is never touched. Renders nothing.
 */
export function PrintFit() {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useEffect(() => {
    const sheet = ref.current?.parentElement?.querySelector(".certificate");
    if (!sheet) return;
    const root = document.documentElement;
    const print = window.matchMedia("print");
    const fit = () => {
      if (!print.matches) {
        root.style.removeProperty(VAR);
        return;
      }
      let scale = 1;
      root.style.setProperty(VAR, "1");
      for (let pass = 0; pass < 2; pass++) {
        scale = printFit(sheet.getBoundingClientRect().height, SHEET_PX, scale);
        root.style.setProperty(VAR, String(scale));
      }
    };
    print.addEventListener("change", fit);
    window.addEventListener("beforeprint", fit);
    window.addEventListener("afterprint", fit);
    return () => {
      print.removeEventListener("change", fit);
      window.removeEventListener("beforeprint", fit);
      window.removeEventListener("afterprint", fit);
      root.style.removeProperty(VAR);
    };
  }, []);
  return <span ref={ref} hidden />;
}
