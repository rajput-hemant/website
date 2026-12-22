import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/ebru/components/ask/owner-sign-in";
import { Page } from "@/flavors/ebru/components/site/page";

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
        <div className="eb-figure pt-[clamp(1.5rem,0.5rem+3vw,3.5rem)]">
          <section className="eb-letter max-w-[40rem]">
            <p className="pt-8 label">Author only · the key to the bench</p>
            <h1 className="mt-3 text-title">Owner</h1>
            <p className="mt-3 max-w-[40ch] text-soft">
              Sign in with your passphrase to answer correspondence and moderate
              new questions in place.
            </p>
            <div className="mt-8">
              <OwnerSignIn />
            </div>
          </section>
        </div>
      </OwnerProvider>
    </Page>
  );
}
