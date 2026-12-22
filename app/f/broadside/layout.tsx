import type { Metadata, Viewport } from "next";

import "@/flavors/broadside/styles.css";

import { CommandMenu } from "@/flavors/broadside/components/command";
import { PrefsSync } from "@/flavors/broadside/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/broadside/components/site/deferred-shell";
import { Frame } from "@/flavors/broadside/components/site/frame";
import { SiteFooter } from "@/flavors/broadside/components/site/site-footer";
import {
  SheetNav,
  SiteHeader,
} from "@/flavors/broadside/components/site/site-header";
import { SkipLink } from "@/flavors/broadside/components/site/skip-link";
import { fontVariables } from "@/flavors/broadside/lib/fonts";
import { prefsScript } from "@/flavors/broadside/lib/prefs";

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
    { media: "(prefers-color-scheme: light)", color: "#e5e3d9" },
    { media: "(prefers-color-scheme: dark)", color: "#0b0c0a" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Broadside edition's root layout: fonts, pre-paint prefs, the header,
 * the trim marks and footer, and the client singletons that survive
 * navigations. ⌘K shortcuts are eager; the motion stack, cursor, sound and
 * preview layers wait for idle.
 */
export default async function BroadsideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="broadside"
      className={fontVariables}
      suppressHydrationWarning
    >
      <head>
        <PrePaintScript html={prefsScript} />
      </head>
      <body className="pb-[env(safe-area-inset-bottom)]">
        <SiteIdentityProvider identity={identity}>
          <SkipLink />
          <Frame />
          <PrefsSync />
          <SiteHeader />
          <SheetNav />
          {children}
          <SiteFooter />
          <CommandMenu />
          <DeferredShell />
        </SiteIdentityProvider>
      </body>
    </html>
  );
}
