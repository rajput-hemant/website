import type { Metadata } from "next";
import { OwnerSignIn } from "@/flavors/enfilade/components/ask/owner-sign-in";
import { Page } from "@/flavors/enfilade/components/site/page";

import { OwnerProvider } from "@/components/semantic/ask/owner-provider";

export const metadata: Metadata = {
  title: "Owner",
  description: "Sign in to reply and moderate on the site.",
  robots: { index: false, follow: false },
};

/** The door marked staff only: a sign on the door, the key pad beside it. */
export default function OwnerPage() {
  return (
    <Page>
      <OwnerProvider>
        <div className="mx-auto grid w-full max-w-[100rem] gap-10 px-gutter pt-[clamp(2.5rem,1.5rem+4vw,6rem)] pb-8 lg:grid-cols-12 lg:items-start">
          <div className="staff-door grid content-start gap-5 p-8 lg:col-span-5">
            <p className="smallcaps">Behind the visitor book</p>
            <h1 className="font-display text-[clamp(2.75rem,2rem+3vw,5rem)] leading-[0.95]">
              Staff only
            </h1>
            <p className="text-soft">
              Sign in with your passphrase to answer in the visitor book and
              moderate new entries in place.
            </p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <OwnerSignIn />
          </div>
        </div>
      </OwnerProvider>
    </Page>
  );
}
