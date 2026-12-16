import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/almanac/components/ask/owner-sign-in";
import { Page } from "@/flavors/almanac/components/site/page";
import { Container } from "@/flavors/almanac/components/ui/container";
import { PageHeader } from "@/flavors/almanac/components/ui/page-header";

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
          kicker="The observer only"
          title="Owner"
          lede="Sign in with your passphrase to answer the correspondence and moderate new letters in place."
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
