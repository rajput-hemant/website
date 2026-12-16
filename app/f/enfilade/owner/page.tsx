import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/enfilade/components/ask/owner-sign-in";
import { Container } from "@/flavors/enfilade/components/primitives/container";
import { PageHeader } from "@/flavors/enfilade/components/primitives/page-header";
import { Page } from "@/flavors/enfilade/components/site/page";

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
          gallery={null}
          room="Staff only"
          title="Owner"
          lede="Sign in with your passphrase to answer in the visitor book and moderate new entries in place."
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
