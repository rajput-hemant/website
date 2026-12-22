import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/herbarium/components/ask/owner-sign-in";
import { Page } from "@/flavors/herbarium/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[64rem] gap-x-12 gap-y-8 px-gutter pt-[clamp(1.75rem,1rem+2.5vw,3.5rem)] md:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <p className="label">The curator&rsquo;s door</p>
            <h1 className="mt-4 text-title">Owner</h1>
            <p className="mt-4 max-w-[34ch] text-soft">
              Sign in with your passphrase to answer letters and moderate new
              ones in place.
            </p>
          </div>
          <div className="sheet p-[clamp(1rem,0.6rem+1.5vw,2rem)]">
            <OwnerSignIn />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
