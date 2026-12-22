"use client";

import { useCommandTrigger } from "@/components/semantic/command/use-command-trigger";

/** The diagram's ninth cell: the index of every sheet, behind ⌘K. */
export function SearchCell() {
  const trigger = useCommandTrigger();
  return (
    <button
      type="button"
      {...trigger}
      data-voice="none"
      onPointerEnter={() => void import("../command/command-dialog")}
      className="flex h-full w-full flex-col justify-center text-left leading-tight text-ink transition-colors duration-150 lg:min-h-11 lg:px-2 lg:py-1.5 fine:hover:bg-highlight fine:hover:text-water"
    >
      <span className="text-[0.75rem] font-medium max-lg:sr-only">Search</span>
      <span className="font-serif text-[0.6875rem] text-ink-soft italic max-lg:hidden">
        Index of sheets
      </span>
    </button>
  );
}
