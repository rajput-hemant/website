"use client";

import { Button } from "@/flavors/timetable/components/ui";
import { Printer } from "lucide-react";

/**
 * Opens the print dialog, where "Save as PDF" is the download. The dialog
 * opens two frames later, so the press is painted first.
 */
export function PrintButton() {
  return (
    <span data-print="hide" className="inline-flex items-center gap-2">
      <Button
        variant="ghost"
        size="sm"
        data-printer
        onClick={() =>
          requestAnimationFrame(() => requestAnimationFrame(() => print()))
        }
      >
        <Printer aria-hidden strokeWidth={2} className="size-4" />
        Print / Save as PDF
      </Button>
    </span>
  );
}
