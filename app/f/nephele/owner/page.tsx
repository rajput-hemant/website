import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/nephele/components/ask/owner-sign-in";
import { Page } from "@/flavors/nephele/components/site/page";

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
        <div className="nf-post">
          <header className="nf-post-head">
            <div>
              <p className="label">The observer only</p>
              <h1 className="mt-5 text-title">Owner</h1>
              <p className="mt-5 max-w-[40ch] text-lead text-soft">
                Sign in with your passphrase to answer correspondence and
                moderate new questions in place.
              </p>
            </div>
          </header>
          <div className="nf-post-card mt-10 max-w-[40rem]">
            <OwnerSignIn />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
