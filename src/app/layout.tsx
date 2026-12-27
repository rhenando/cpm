import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { JsonLd } from "@/components/json-ld";
import { Analytics } from "@/components/analytics";
import { getSiteSettings, getNavigation } from "@/lib/cms";
import { SiteChrome } from "@/components/site-chrome";
import { DEFAULT_SOCIAL_IMAGE, organizationJsonLd, SITE_URL, websiteJsonLd } from "@/lib/seo";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"]
});

export const metadata: Metadata = {
  title: {
    default: "Property Management Dubai | Cordova",
    template: "%s | Cordova"
  },
  description:
    "Expert property management in Dubai, from tenant screening and maintenance to leasing, inspections, and landlord support.",
  metadataBase: new URL(SITE_URL),
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined },
  alternates: { canonical: "/" },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png"
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "Cordova Property Management",
    title: "Cordova Property Management",
    description:
      "Expert property management in Dubai for landlords, tenants, and premium rental homes.",
    images: [
      DEFAULT_SOCIAL_IMAGE
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Property Management Dubai | Cordova",
    description: "Expert property management in Dubai for landlords, tenants, and premium rental homes.",
    images: [DEFAULT_SOCIAL_IMAGE]
  },
  robots: { index: true, follow: true }
};

export default async function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();
  const navigation = await getNavigation();
  return (
    <html lang="en">
      <body className={montserrat.variable}>
        <JsonLd data={[organizationJsonLd(settings), websiteJsonLd()]} />
        <SiteChrome><Header settings={settings} navigation={navigation} /></SiteChrome>
        {/* Keep the footer below the viewport while streamed page content loads. */}
        <div id="site-content" className="min-h-screen">{children}</div>
        <SiteChrome><Footer settings={settings} /></SiteChrome>
        <Analytics />
      </body>
    </html>
  );
}
