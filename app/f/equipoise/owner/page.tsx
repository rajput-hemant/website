import type { Metadata } from "next";
import { Correspondence } from "@/flavors/equipoise/components/ask/correspondence";
import { OwnerSignIn } from "@/flavors/equipoise/components/ask/owner-sign-in";
import { Page } from "@/flavors/equipoise/components/site/page";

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
        <Correspondence
          part="Author only"
          title="Owner"
          lede="Sign in with your passphrase to answer correspondence and moderate new questions in place."
        >
          <div className="eq-paper eq-letterpaper p-[clamp(1rem,0.6rem+1.6vw,2rem)]">
            <OwnerSignIn />
          </div>
        </Correspondence>
      </OwnerProvider>
    </Page>
  );
}
