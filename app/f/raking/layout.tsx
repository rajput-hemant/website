import type { Metadata, Viewport } from "next";

import "@/flavors/raking/styles.css";

import { CommandMenu } from "@/flavors/raking/components/command";
import { PrefsSync } from "@/flavors/raking/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/raking/components/site/deferred-shell";
import { SiteFooter } from "@/flavors/raking/components/site/site-footer";
import { SiteHeader } from "@/flavors/raking/components/site/site-header";
import { SkipLink } from "@/flavors/raking/components/site/skip-link";
import { fontVariables } from "@/flavors/raking/lib/fonts";
import { prefsScript } from "@/flavors/raking/lib/prefs";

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
    { media: "(prefers-color-scheme: light)", color: "#f4f1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#141412" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Raking Light edition's root layout: fonts, pre-paint prefs, the header and
 * footer, and the client singletons that survive navigations. ⌘K shortcuts
 * are eager; sound, haptics and previews wait for idle.
 */
export default async function RakingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="raking"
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
          <div className="rl-body">
            {children}
            <SiteFooter />
          </div>
          <CommandMenu />
          <DeferredShell />
        </SiteIdentityProvider>
      </body>
    </html>
  );
}
