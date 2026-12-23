import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/kiln/components/ask/owner-sign-in";
import { Page } from "@/flavors/kiln/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/**
 * The maker's door: a small card by the kiln room with a keyhole, for the
 * one person who answers the visitors' book.
 */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[60rem] gap-x-12 gap-y-8 px-gutter pt-[clamp(2rem,1rem+3vw,4.5rem)] md:grid-cols-[12rem_minmax(0,1fr)]">
          <div aria-hidden className="door hidden md:block">
            <span className="keyhole" />
          </div>
          <div className="min-w-0">
            <p className="label">
              Kiln Book <span aria-hidden>·</span> the kiln room, the maker only
            </p>
            <h1 className="mt-3 text-title">
              The maker&apos;s <em>door</em>
            </h1>
            <p className="mt-4 max-w-[44ch] text-soft">
              Sign in with your passphrase to answer the visitors&apos; book and
              moderate new entries in place.
            </p>
            <div className="mt-8">
              <OwnerSignIn />
            </div>
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
