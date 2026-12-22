import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/broadside/components/ask/owner-sign-in";
import { Page } from "@/flavors/broadside/components/site/page";
import { SheetHead } from "@/flavors/broadside/components/site/sheet-head";
import { Container } from "@/flavors/broadside/components/ui/container";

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
        <Container>
          <SheetHead
            folio="The proof desk · Author only"
            title="Owner"
            lede="Sign in with your passphrase to answer on the sheet and moderate new questions in place."
          />
        </Container>
        <Container className="mt-12">
          <div className="max-w-md border-t-2 border-ink pt-6">
            <p className="mb-6 meta">The proof desk</p>
            <OwnerSignIn />
          </div>
        </Container>
      </OwnerProvider>
    </Page>
  );
}
