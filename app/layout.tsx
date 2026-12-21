import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import type { ReactNode } from "react";

import { PublicChrome } from "@/components/layout/PublicChrome";
import { SkipToContent } from "@/components/primitives";
import { HashScroll } from "@/components/sections/HashScroll";
import { SiteHeader } from "@/components/sections/site-header/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPublicResume } from "@/content/resume";
import { site } from "@/content/site";
import { getVerifiedSocialsByIds } from "@/content/socials";
import { getPersonJsonLd, getWebSiteJsonLd } from "@/lib/seo";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#fafafa",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(site.canonicalUrl),
  title: {
    default: site.defaultTitle,
    template: site.titleTemplate,
  },
  description: site.description,
  applicationName: site.name,
  authors: [{ name: site.name, url: site.canonicalUrl }],
  creator: site.name,
  publisher: site.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: site.locale,
    url: site.canonicalUrl,
    siteName: site.name,
    title: site.defaultTitle,
    description: site.description,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: `${site.name} — Software Engineer · Web & Mobile Experiences`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: site.defaultTitle,
    description: site.description,
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
    },
  },
  formatDetection: {
    telephone: false,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  const resume = getPublicResume();
  const utilities = getVerifiedSocialsByIds(site.headerUtilitySocialIds).map(
    (social) => ({
      id: social.id,
      label: social.label,
      href: social.href,
    }),
  );

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-dvh flex-col bg-background font-sans text-foreground">
        <JsonLd data={getPersonJsonLd()} />
        <JsonLd data={getWebSiteJsonLd()} />
        <SkipToContent />
        <PublicChrome
          header={
            <>
              <HashScroll />
              <SiteHeader
                brand={site.name}
                navigation={site.navigation}
                resume={resume}
                utilities={utilities}
              />
            </>
          }
        >
          <div className="flex flex-1 flex-col">{children}</div>
        </PublicChrome>
      </body>
    </html>
  );
}