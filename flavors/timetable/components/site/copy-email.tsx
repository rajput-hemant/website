"use client";

import { FlapText } from "@/flavors/timetable/components/ui/flap-text";

import { useCopyEmail } from "@/components/semantic/copy-email/use-copy-email";

/**
 * The voices load on first use; DeferredLayers has them in by idle, so this
 * is not in every page's initial chunks.
 */
async function playChimeLater() {
  const { playChime } = await import("@/flavors/timetable/lib/sound/voices");
  playChime();
}

/** Copies the email; the address itself is the title, so it stays discoverable without a click. */
export function CopyEmail({
  email,
  className,
}: {
  email: string;
  className?: string;
}) {
  const { copied, copy } = useCopyEmail(email, 1600);

  return (
    <>
      <button
        type="button"
        onClick={() =>
          void copy().then(async (ok) => {
            if (ok) await playChimeLater();
          })
        }
        title={email}
        data-cursor="Copy"
        className={className}
      >
        Copy email
        {/* "Copied" lands on the flaps in under 300ms; the chime says the rest. */}
        <span aria-hidden className="ml-2 inline-flex">
          {copied ? <FlapText text="Copied" size="sm" riffle={3} /> : null}
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? "Copied" : ""}
      </span>
    </>
  );
}
