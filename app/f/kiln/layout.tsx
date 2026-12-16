import type { Metadata, Viewport } from "next";

import "@/flavors/kiln/styles.css";

import { CommandMenu } from "@/flavors/kiln/components/command";
import { PrefsSync } from "@/flavors/kiln/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/kiln/components/site/deferred-shell";
import { SiteFooter } from "@/flavors/kiln/components/site/site-footer";
import { SiteHeader } from "@/flavors/kiln/components/site/site-header";
import { SkipLink } from "@/flavors/kiln/components/site/skip-link";
import { fontVariables } from "@/flavors/kiln/lib/fonts";
import { prefsScript } from "@/flavors/kiln/lib/prefs";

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
    { media: "(prefers-color-scheme: light)", color: "#ebe5db" },
    { media: "(prefers-color-scheme: dark)", color: "#1a1714" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Kiln Book edition's root layout: fonts, pre-paint prefs, the header and
 * footer, and the client singletons that survive navigations. ⌘K shortcuts
 * are eager; the sheet, sound and preview layers wait for idle.
 */
export default async function KilnLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="kiln"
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
          <SiteHeader />
          {children}
          <SiteFooter />
          <CommandMenu />
          <DeferredShell />
        </SiteIdentityProvider>
      </body>
    </html>
  );
}
