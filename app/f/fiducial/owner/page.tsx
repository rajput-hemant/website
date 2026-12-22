import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/fiducial/components/ask/owner-sign-in";
import { FrameTitle } from "@/flavors/fiducial/components/site/frame-title";
import { Page } from "@/flavors/fiducial/components/site/page";
import { Container } from "@/flavors/fiducial/components/ui/container";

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
        <FrameTitle
          path="/owner"
          part="Author only"
          title="Owner"
          lede={
            <p>
              Sign in with your passphrase to answer correspondence and
              moderate new questions in place.
            </p>
          }
        />
        <Container className="mt-12">
          <OwnerSignIn />
        </Container>
      </OwnerProvider>
    </Page>
  );
}
