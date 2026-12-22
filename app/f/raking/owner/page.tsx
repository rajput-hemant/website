import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/raking/components/ask/owner-sign-in";
import { Page } from "@/flavors/raking/components/site/page";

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
        <header className="rl-room-head">
          <div className="min-w-0">
            <p className="label">Author only</p>
            <h1 className="mt-6 text-title">Owner</h1>
          </div>
          <p className="max-w-[38ch] text-lead text-soft">
            Sign in with your passphrase to answer correspondence and moderate
            new questions in place.
          </p>
        </header>
        <div className="mt-12 px-gutter">
          <OwnerSignIn />
        </div>
      </OwnerProvider>
    </Page>
  );
}
