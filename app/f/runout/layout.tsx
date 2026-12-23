import type { Metadata, Viewport } from "next";

import "@/flavors/runout/styles.css";

import { CommandMenu } from "@/flavors/runout/components/command";
import { PrefsSync } from "@/flavors/runout/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/runout/components/site/deferred-shell";
import { Shelf } from "@/flavors/runout/components/site/shelf";
import { SiteFooter } from "@/flavors/runout/components/site/site-footer";
import { SiteHeader } from "@/flavors/runout/components/site/site-header";
import { SkipLink } from "@/flavors/runout/components/site/skip-link";
import { fontVariables } from "@/flavors/runout/lib/fonts";
import { prefsScript } from "@/flavors/runout/lib/prefs";

import { getSiteIdentity } from "@/lib/data";
import { titleTemplate } from "@/lib/metadata";
import { SiteIdentityProvider } from "@/components/semantic/identity/site-identity";
import { PrePaintScript } from "@/components/semantic/prefs/pre-paint-script";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return {
    title: { default: site.name, template: titleTemplate(site) },
    description: site.description,
    metadataBase: new URL(site.url),
  };
}

export const viewport: Viewport = {
  // The ground in each theme; a <meta> tag can't read a CSS variable.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ecebe6" },
    { media: "(prefers-color-scheme: dark)", color: "#121212" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Run-out edition's root layout: fonts, pre-paint prefs, the desk (the
 * record shelf that is the nav, the masthead, the page and the footer), and the client singletons that survive navigations. ⌘K shortcuts
 * are eager; the sheet, sound and preview layers wait for idle.
 */
export default async function RunoutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="runout"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <PrePaintScript html={prefsScript} />
      </head>
      <body className="pb-[env(safe-area-inset-bottom)]">
        <SiteIdentityProvider identity={identity}>
          <SkipLink />
          <PrefsSync />
          <div className="desk">
            <SiteHeader />
            <Shelf />
            <div className="desk-body">
              {children}
              <SiteFooter />
            </div>
          </div>
          <CommandMenu />
          <DeferredShell />
        </SiteIdentityProvider>
      </body>
    </html>
  );
}
