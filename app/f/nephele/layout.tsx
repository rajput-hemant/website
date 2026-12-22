import type { Metadata, Viewport } from "next";

import "@/flavors/nephele/styles.css";

import { CommandMenu } from "@/flavors/nephele/components/command";
import { PrefsSync } from "@/flavors/nephele/components/prefs/prefs-sync";
import { DeferredShell } from "@/flavors/nephele/components/site/deferred-shell";
import { Ladder } from "@/flavors/nephele/components/site/nav-links";
import { SiteFooter } from "@/flavors/nephele/components/site/site-footer";
import { SiteHeader } from "@/flavors/nephele/components/site/site-header";
import { SkipLink } from "@/flavors/nephele/components/site/skip-link";
import { fontVariables } from "@/flavors/nephele/lib/fonts";
import { prefsScript } from "@/flavors/nephele/lib/prefs";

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
    { media: "(prefers-color-scheme: light)", color: "#f1efe8" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1014" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

/**
 * The Nephele edition's root layout: fonts, pre-paint prefs, the header and
 * footer, and the client singletons that survive navigations. ⌘K shortcuts
 * are eager; sound, haptics and previews wait for idle.
 */
export default async function NepheleLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const identity = await getSiteIdentity();
  return (
    // The pre-paint script mutates <html> attributes/style before hydration.
    <html
      lang="en"
      data-flavor="nephele"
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
          <Ladder />
          {children}
          <SiteFooter />
          <CommandMenu />
          <DeferredShell />
        </SiteIdentityProvider>
      </body>
    </html>
  );
}
