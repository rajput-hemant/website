import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/lens/components/ask/owner-sign-in";
import { Page } from "@/flavors/lens/components/site/page";
import { Container } from "@/flavors/lens/components/ui/container";
import { PageHeader } from "@/flavors/lens/components/ui/page-header";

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
        <PageHeader
          plate={null}
          kicker="Author only"
          title="Owner"
          lede="Sign in with your passphrase to answer in the correspondence and moderate new questions in place."
        />
        <Container className="mt-14 pb-section">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
