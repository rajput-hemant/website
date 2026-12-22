import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/device/components/ask/owner-sign-in";
import { Page } from "@/flavors/device/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/**
 * Service mode: the hidden menu a unit opens for its maker. One panel in
 * the middle of the page, behind a glass status line.
 */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <section
          aria-labelledby="page-title"
          className="mx-auto grid max-w-[34rem] gap-6 px-gutter pt-[clamp(2rem,1rem+5vw,6rem)] pb-section"
        >
          <p
            aria-hidden
            className="glass flex items-center justify-between rounded-[8px] px-4 py-3 font-mono text-label tracking-[0.08em] text-dot/80 uppercase"
          >
            <span className="flex items-center gap-2">
              <span className="led" data-on="" />
              Service mode
            </span>
            <span>Owner only</span>
          </p>
          <div className="module rounded-[14px] p-5 sm:p-7">
            <h1
              id="page-title"
              className="text-title leading-none tracking-[-0.04em] narrow"
            >
              Owner
            </h1>
            <p className="mt-3 text-soft">
              Sign in with your passphrase to answer tickets in the support log
              and moderate new questions in place.
            </p>
            <div className="mt-6">
              <OwnerSignIn />
            </div>
          </div>
        </section>
      </OwnerProvider>
    </Page>
  );
}
