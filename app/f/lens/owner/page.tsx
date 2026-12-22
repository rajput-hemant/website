import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/lens/components/ask/owner-sign-in";
import { Page } from "@/flavors/lens/components/site/page";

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
        <div className="mx-auto max-w-[40rem] px-gutter pt-[clamp(2.5rem,1rem+5vw,6rem)]">
          <p className="micro">
            <span className="text-ink">Author only</span> · the lens cap
          </p>
          <h1 className="mt-5 text-title">Owner</h1>
          <p className="mt-5 text-soft">
            Sign in with your passphrase to answer in the correspondence and
            moderate new questions in place.
          </p>
          <div className="slip mt-10">
            <OwnerSignIn />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
