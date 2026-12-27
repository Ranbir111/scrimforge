import type { Metadata } from "next";
import { Inter, Rajdhani } from "next/font/google";
import { Providers } from "@/components/providers";
import { getSiteUrl, PRIMARY_KEYWORDS, SITE_NAME } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const rajdhani = Rajdhani({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-rajdhani",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME} — Free Fire Scrim & Free Fire Tournaments Platform`,
    template: `%s | ${SITE_NAME} Free Fire Scrims`,
  },
  description:
    "Join competitive Free Fire scrims and Free Fire tournaments on SCRIMFORGE. Form your 4-player squad, register in one click, access custom rooms, and track verified point tables.",
  keywords: PRIMARY_KEYWORDS,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: `${SITE_NAME} — Free Fire Scrim & Free Fire Tournaments Platform`,
    description:
      "Compete in daily Free Fire scrims and official Free Fire tournaments. Verified squads, private custom room IDs, and live published point tables.",
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} — Free Fire Scrim & Free Fire Tournaments`,
    description:
      "Build your Free Fire squad, join competitive scrims, and climb verified tournament point tables.",
  },
  verification: {
    ...(process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : {}),
    ...(process.env.BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.BING_SITE_VERIFICATION } }
      : {}),
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${rajdhani.variable} dark`}
    >
      <body className="min-h-screen bg-[#07080d] text-[#f4f7fb] antialiased selection:bg-[#00ff88]/25 selection:text-[#00ff88]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
