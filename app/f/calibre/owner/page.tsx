import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/calibre/components/ask/owner-sign-in";
import { Page } from "@/flavors/calibre/components/site/page";
import { PageHead } from "@/flavors/calibre/components/site/page-head";
import { Container } from "@/flavors/calibre/components/ui/container";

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
        <Container className="pt-10 md:pt-16">
          <PageHead
            kicker="Author only"
            title="Owner"
            lede="Sign in with your passphrase to answer in the request book and moderate new questions in place."
          />
        </Container>
        <Container className="mt-12">
          <p className="spec">
            The caseback opens with the watchmaker&apos;s key
          </p>
          <div className="mt-5">
            <OwnerSignIn />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
