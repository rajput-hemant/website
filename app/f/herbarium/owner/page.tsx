import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/herbarium/components/ask/owner-sign-in";
import { Page } from "@/flavors/herbarium/components/site/page";
import { Container } from "@/flavors/herbarium/components/ui/container";
import { PageHeader } from "@/flavors/herbarium/components/ui/page-header";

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
          label="Collector only"
          title="Owner"
          lede="Sign in with your passphrase to answer letters and moderate new ones in place."
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
