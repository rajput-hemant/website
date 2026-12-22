import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/benchlight/components/ask/owner-sign-in";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { Page } from "@/flavors/benchlight/components/site/page";
import { Container } from "@/flavors/benchlight/components/ui/container";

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
        <ShopHead
          line={["Behind the counter", "Author only"]}
          title="Owner"
          lede="Sign in with your passphrase to answer correspondence and moderate new questions in place."
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
