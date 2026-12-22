import type { Metadata, Viewport } from "next";

import "@/flavors/benchlight/styles.css";

import { CommandMenu } from "@/flavors/benchlight/components/command";
import { PrefsSync } from "@/flavors/benchlight/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/benchlight/components/site/deferred-shell";
import { SiteFooter } from "@/flavors/benchlight/components/site/site-footer";
import { SiteHeader } from "@/flavors/benchlight/components/site/site-header";
import { SkipLink } from "@/flavors/benchlight/components/site/skip-link";
import { fontVariables } from "@/flavors/benchlight/lib/fonts";
import { prefsScript } from "@/flavors/benchlight/lib/prefs";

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
    { media: "(prefers-color-scheme: light)", color: "#e8e5df" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1012" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Benchlight edition's root layout: fonts, pre-paint prefs, the header and
 * footer, and the client singletons that survive navigations. ⌘K shortcuts
 * are eager; sound, haptics and previews wait for idle.
 */
export default async function BenchlightLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="benchlight"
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
