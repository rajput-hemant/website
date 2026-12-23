import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/runout/components/ask/owner-sign-in";
import { Page } from "@/flavors/runout/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/** The staff door: a sign-in card on the mail desk, for the author only. */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto w-full max-w-[40rem] px-gutter pt-[clamp(2rem,1rem+4vw,5rem)]">
          <div className="coupon">
            <p aria-hidden className="coupon-cut mono">
              Staff only
            </p>
            <h1 className="text-h2">Owner</h1>
            <p className="mt-3 text-soft">
              Sign in with your passphrase to answer letters and moderate new
              ones in place.
            </p>
            <div className="mt-6">
              <OwnerSignIn />
            </div>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
