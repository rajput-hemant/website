import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/darkroom/components/ask/owner-sign-in";
import { Page } from "@/flavors/darkroom/components/site/page";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { TitleRow } from "@/flavors/darkroom/components/site/title-row";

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
        <TitleRow
          frame={null}
          kicker="Author only"
          title="Owner"
          lede="Sign in with your passphrase to answer in the sleeves and moderate new questions in place."
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
