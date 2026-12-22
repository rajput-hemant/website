import type { Metadata } from "next";
import { LetterBook } from "@/flavors/ringdown/components/ask/letter-book";
import { OwnerSignIn } from "@/flavors/ringdown/components/ask/owner-sign-in";
import { Page } from "@/flavors/ringdown/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/** The author's key to the letter book. */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <LetterBook
          part="Correspondence · Author only"
          title="Owner"
          spine={
            <p className="rd-letters-lede">
              Sign in with your passphrase to answer correspondence and moderate
              new questions in place.
            </p>
          }
        >
          <OwnerSignIn />
        </LetterBook>
      </OwnerProvider>
    </Page>
  );
}
