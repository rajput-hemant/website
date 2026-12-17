import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/press/components/ask/owner-sign-in";
import {
  ChasePoster,
  TargetPoster,
} from "@/flavors/press/components/scene/view-posters";
import { ViewSlot } from "@/flavors/press/components/scene/view-slot";
import { Block as Container } from "@/flavors/press/components/sheet/block";
import { InnerSheet } from "@/flavors/press/components/sheet/inner-sheet";
import { SheetHead } from "@/flavors/press/components/sheet/sheet-head";
import { Page } from "@/flavors/press/components/site/page";
import { VIEW } from "@/flavors/press/lib/scene/views";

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
        <InnerSheet
          route="owner"
          sheet={null}
          caption="Fig. 2  The press, locked up until you sign in."
          head={
            <SheetHead
              sheet={null}
              job="Author only"
              title="Owner"
              lede="Sign in with your passphrase to reply on the corrections sheet and moderate new queries in place."
            />
          }
        >
          <Container className="mt-12 grid items-start gap-8 sm:grid-cols-[minmax(0,1fr)_auto]">
            <OwnerSignIn />
            <div className="flex items-center gap-6">
              {/* A chase locked by two quoins, and a target that registers on sign-in. */}
              <ViewSlot
                id={VIEW.chase}
                className="h-28 w-32"
                poster={<ChasePoster />}
              />
              <ViewSlot
                id={VIEW.target}
                className="size-28"
                poster={<TargetPoster />}
              />
            </div>
          </Container>
        </InnerSheet>
      </OwnerProvider>
    </Page>
  );
}
