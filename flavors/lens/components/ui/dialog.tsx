"use client";

import * as React from "react";
import { cn } from "@/flavors/lens/lib/utils";
import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";

import { IconButton } from "./button";

/**
 * A pane of the bench brought forward: centred on desktop, a sheet from the
 * bottom on mobile. Base UI handles the focus trap, scroll lock and Escape.
 * `instant` skips the open and close motion, for a keyboard open.
 */
export function Dialog({
  title,
  hideTitle,
  children,
  open,
  onOpenChange,
  onOpenChangeComplete,
  initialFocus,
  instant = false,
  className,
}: {
  title: React.ReactNode;
  hideTitle?: boolean;
  children?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Fires once the dialog has finished opening, or has fully left. */
  onOpenChangeComplete?: (open: boolean) => void;
  /** What takes focus on open, e.g. a search field; the first control by default. */
  initialFocus?: React.RefObject<HTMLElement | null>;
  instant?: boolean;
  className?: string;
}) {
  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop
          className={cn(
            "fixed inset-0 z-50 bg-[rgb(10_11_13/0.42)] backdrop-blur-[2px]",
            !instant &&
              "data-ending-style:opacity-0 data-starting-style:opacity-0 motion:transition-opacity motion:duration-(--duration-ui)"
          )}
        />
        <BaseDialog.Popup
          initialFocus={initialFocus}
          className={cn(
            "fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto rounded-t-[14px] bg-raise p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-[0_30px_80px_-30px_rgb(0_0_0/0.45)] ring-1 ring-line outline-none",
            "sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:w-full sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-[14px]",
            !instant &&
              "transition-[opacity,translate,scale,filter] duration-(--duration-ui) ease-out data-ending-style:opacity-0 data-starting-style:opacity-0 motion:data-ending-style:translate-y-4 motion:data-starting-style:translate-y-4 motion:data-starting-style:blur-[3px] motion:sm:data-ending-style:translate-y-[-50%] motion:sm:data-ending-style:scale-[0.98] motion:sm:data-starting-style:translate-y-[-50%] motion:sm:data-starting-style:scale-[0.98]",
            className
          )}
        >
          <div
            className={cn(
              "flex items-start justify-between gap-4",
              hideTitle && "sr-only"
            )}
          >
            <BaseDialog.Title className="text-[1.375rem] leading-tight font-light tracking-[-0.03em]">
              {title}
            </BaseDialog.Title>
            <BaseDialog.Close
              render={
                <IconButton label="Close" className="-mt-2 -mr-2">
                  <X aria-hidden strokeWidth={1.5} />
                </IconButton>
              }
            />
          </div>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
