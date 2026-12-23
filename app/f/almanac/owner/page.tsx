import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/almanac/components/ask/owner-sign-in";
import { Page } from "@/flavors/almanac/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/**
 * The observatory's locked door: a single narrow column, the instruction
 * set as a notice, and the passphrase below it. Nothing else on the page.
 */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[34rem] gap-8 px-gutter pt-[clamp(2.5rem,1.5rem+4vw,6rem)]">
          <div className="border-y-2 border-ink py-6 text-center">
            <p className="caps">The observer only</p>
            <h1 className="mt-3 text-title">
              The <em>key</em> to the dome
            </h1>
            <p className="mx-auto mt-4 max-w-[30ch] italic-serif text-lead text-soft">
              Sign in with your passphrase to answer the correspondence and
              moderate new letters in place.
            </p>
          </div>
          <OwnerSignIn />
        </div>
      </OwnerProvider>
    </Page>
  );
}
