"use client";

import { useCopyEmail } from "@/components/semantic/copy-email/use-copy-email";

/**
 * The voices load on first use; DeferredLayers has them in by idle, so this
 * is not in every page's initial chunks.
 */
async function playConfirmLater() {
  const { playConfirm } = await import("@/flavors/survey/lib/sound/voices");
  playConfirm();
}

/** Copies the email; the address is the title, so it stays discoverable without a click. */
export function CopyEmail({
  email,
  className,
}: {
  email: string;
  className?: string;
}) {
  const clipboard = useCopyEmail(email, 1600);
  return (
    <>
      <button
        type="button"
        onClick={() =>
          void clipboard.copy().then(async (ok) => {
            if (ok) await playConfirmLater();
          })
        }
        title={email}
        data-cursor="Copy"
        className={className}
      >
        {/* One cell, two words: confirming swaps them in place, so the page never moves or widens. */}
        <span
          data-shown={clipboard.copied ? "" : undefined}
          className="group/copy inline-grid"
        >
          <span className="col-start-1 row-start-1 transition-opacity duration-150 group-data-[shown]/copy:opacity-0">
            Copy email
          </span>
          <span
            aria-hidden
            className="copied caps pointer-events-none col-start-1 row-start-1 text-wood"
          >
            Copied
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {clipboard.copied ? "Copied" : ""}
      </span>
    </>
  );
}
