import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/mission/components/ask/owner-sign-in";
import { ManualHead } from "@/flavors/mission/components/site/manual-head";
import { Page } from "@/flavors/mission/components/site/page";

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
        <ManualHead
          section="FD"
          numbered={false}
          job="Flight director only"
          title="Owner"
          lede="Sign in with your passphrase to answer on the capcom loop and moderate new questions in place."
        />
        <div className="mx-auto mt-12 grid w-full max-w-[90rem] gap-x-6 px-gutter md:grid-cols-12">
          <div className="ptt min-w-0 md:col-span-7 md:col-start-3 xl:col-span-6 xl:col-start-3">
            <p aria-hidden className="ptt-head">
              <b>Console locked</b>
              <span>Flight director</span>
            </p>
            <OwnerSignIn />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
